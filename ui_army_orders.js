/* Multi-source/multi-destination army order panel. */
Object.assign(GameUI, {
  renderArmyOrders(container) {
    const cities = GameEngine.getPlayerCities();
    const sourceCandidates = cities.filter((city) => GameEngine.getTotalUnits(city.units) > 200);
    if (cities.length < 2 || sourceCandidates.length === 0) return `<div class="ink-card">Cần ít nhất hai thành phe ta và thành nguồn có quân để lập lệnh điều binh.</div>`;
    const targetOptions = cities;
    const enemyOptions = Object.values(GameEngine.state.cities).filter((city) => city.owner !== "player_faction");
    const rows = sourceCandidates.slice(0, 4).map((city, index) => {
      const total = GameEngine.getTotalUnits(city.units);
      const defaultUnits = Object.fromEntries(Object.keys(UNIT_TYPES).map((key) => [key, Math.floor((city.units[key] || 0) * 0.15)]));
      return `<div class="army-order-row" data-order-row="${index}">
        <label><input type="checkbox" data-order-enabled ${index < 2 ? "checked" : ""} /> <strong>${this.esc(city.name)}</strong> <small>có ${GameEngine.fmtTroops(total)} (giữ ≥ 200)</small></label>
        <select data-order-target aria-label="Thành nhận quân">${targetOptions.filter((target) => target.id !== city.id).map((target) => `<option value="${target.id}">${this.esc(target.name)}</option>`).join("")}</select>
        <div class="army-order-units">${Object.keys(UNIT_TYPES).map((key) => `<label>${UNIT_TYPES[key].icon}<input type="number" min="0" max="${city.units[key] || 0}" step="100" data-order-unit="${key}" value="${defaultUnits[key]}" aria-label="${UNIT_TYPES[key].name}" /></label>`).join("")}</div>
      </div>`;
    }).join("");

    const enemies = enemyOptions.map((city) => {
      const candidates = sourceCandidates.map((source) => ({ source, path: GameEngine.getAttackPathToEnemy(source.id, city.id, 3) })).filter((entry) => entry.path);
      return candidates.length ? `<option value="${city.id}">${this.esc(city.name)} — ${candidates.length} nguồn có đường</option>` : "";
    }).filter(Boolean).join("");
    return `<section class="ink-card army-orders-panel">
      <header><h3>📯 Điều binh nhiều thành</h3><p>Chọn nhiều thành nguồn, đặt đích nhận riêng cho từng nguồn, chỉnh số quân rồi xác nhận một lần. Tất cả lệnh sẽ được kiểm tra trước khi trừ quân.</p></header>
      <div class="army-order-list">${rows}</div>
      <div class="army-order-actions"><label>Quân dự phòng mỗi thành <input type="number" id="army-order-keep" min="200" step="100" value="1000" /></label><button type="button" class="btn-imperial btn-sm" id="btn-execute-multi-transfer">🚚 Thực hiện điều binh đã chọn</button></div>
      <div class="army-order-divider"></div>
      <header><h3>⚔️ Hợp kích công thành</h3><p>Chọn một thành địch; mọi nguồn đã chọn phải có đường tiến quân hợp lệ. Trận đánh gom quân thành một chiến dịch.</p></header>
      <div class="army-order-actions"><label>Mục tiêu <select id="army-siege-target">${enemies || "<option value=\"\">Không có mục tiêu có đường</option>"}</select></label><label>Chủ soái <select id="army-siege-commander">${GameEngine.getPlayerGenerals().filter((g) => GameEngine.getAge(g) >= 16).map((g) => `<option value="${g.id}">${this.esc(g.name)} (Thống ${g.lead})</option>`).join("")}</select></label></div>
      <div class="army-order-actions"><label>Quân dự phòng mỗi thành <input type="number" id="army-siege-keep" min="200" step="100" value="1000" /></label><button type="button" class="btn-imperial btn-sm" id="btn-execute-coordinated-siege" ${enemies ? "" : "disabled"}>🥁 Phát lệnh hợp kích</button></div>
      <p class="army-order-note">Giới hạn hiện tại: mỗi lượt mở một trận chiến với một mục tiêu; có thể huy động nhiều thành làm nguồn quân.</p>
    </section>`;
  },

  bindArmyOrders(container) {
    const readOrders = (selector, getSourceCity, targetSelector) => Array.from(container.querySelectorAll(selector)).filter((row) => row.querySelector("[data-order-enabled]")?.checked).map((row) => {
      const city = getSourceCity(row.dataset.orderRow);
      return { city, targetId: row.querySelector(targetSelector)?.value, units: Object.fromEntries(Object.keys(UNIT_TYPES).map((key) => [key, Math.max(0, Math.floor(Number(row.querySelector(`[data-order-unit="${key}"]`)?.value) || 0))])) };
    });
    const sourceCandidates = GameEngine.getPlayerCities().filter((city) => GameEngine.getTotalUnits(city.units) > 200).slice(0, 4);
    container.querySelector("#btn-execute-multi-transfer")?.addEventListener("click", () => {
      const orders = readOrders(".army-order-row", (index) => sourceCandidates[Number(index)], "[data-order-target]").map((item) => ({ fromCityId: item.city?.id, toCityId: item.targetId, units: item.units }));
      const keep = Math.max(200, Math.floor(Number(container.querySelector("#army-order-keep")?.value) || 1000));
      const result = GameEngine.executeCoordinatedTransfers(orders, keep);
      if (result.ok) SoundEngine.playWarDrum();
      this.toast(result.msg, result.ok ? "jade" : "crimson");
      this.refreshAll();
    });
    container.querySelector("#btn-execute-coordinated-siege")?.addEventListener("click", () => {
      const targetId = container.querySelector("#army-siege-target")?.value;
      const srcRows = Array.from(container.querySelectorAll(".army-order-row"));
      const sources = srcRows.filter((row) => row.querySelector("[data-order-enabled]")?.checked).map((row) => {
        const city = sourceCandidates[Number(row.dataset.orderRow)];
        return { cityId: city?.id, units: Object.fromEntries(Object.keys(UNIT_TYPES).map((key) => [key, Math.max(0, Math.floor(Number(row.querySelector(`[data-order-unit="${key}"]`)?.value) || 0))])) };
      });
      const keep = Math.max(200, Math.floor(Number(container.querySelector("#army-siege-keep")?.value) || 1000));
      const commanderId = container.querySelector("#army-siege-commander")?.value;
      const result = GameEngine.startCoordinatedSiege(targetId, sources, commanderId, null, keep);
      if (!result.ok) return this.toast(result.msg, "crimson");
      SoundEngine.playWarDrum();
      this.toast(result.msg, "gold");
      this.openBattleModal();
      this.refreshAll();
    });
  }
});
