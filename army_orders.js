/* Coordinated orders: batch transfers and multi-source siege against one target. */
Object.assign(GameEngine, {
  executeCoordinatedTransfers(orders, keepPerCity = 200) {
    if (!Array.isArray(orders) || orders.length === 0) return { ok: false, msg: "Chưa có lệnh điều binh nào." };
    const normalized = [];
    const outgoingBySource = new Map();
    const outgoingUnitsBySource = new Map();
    const incomingByTarget = new Map();
    const incomingUnitsByTarget = new Map();
    const unitsKeys = Object.keys(UNIT_TYPES);

    for (const order of orders) {
      const from = this.getCity(order?.fromCityId);
      const to = this.getCity(order?.toCityId);
      if (!from || !to || from.id === to.id || from.owner !== "player_faction" || to.owner !== "player_faction") {
        return { ok: false, msg: "Mỗi lệnh phải nối hai thành khác nhau cùng thuộc phe ta." };
      }
      const path = this.getFriendlyTransitPath(from.id, to.id, "player_faction", true);
      if (!path) return { ok: false, msg: `Không có đường tiếp tế thông suốt từ ${from.name} tới ${to.name}.` };
      const units = {};
      let total = 0;
      for (const key of unitsKeys) {
        const requested = Math.max(0, Math.floor(Number(order.units?.[key]) || 0));
        const available = Math.max(0, Math.floor(Number(from.units[key]) || 0));
        const previous = outgoingUnitsBySource.get(from.id) || Object.fromEntries(unitsKeys.map((unitKey) => [unitKey, 0]));
        if (requested > available - previous[key]) return { ok: false, msg: `${from.name} không đủ ${UNIT_TYPES[key].name} cho tổng các lệnh đã chọn.` };
        previous[key] += requested;
        outgoingUnitsBySource.set(from.id, previous);
        if (key === "navy" && !to.isNaval && requested > 0) return { ok: false, msg: `Không thể điều Thủy quân vào thành nội địa ${to.name}.` };
        units[key] = requested;
        total += requested;
      }
      if (total <= 0) continue;
      outgoingBySource.set(from.id, (outgoingBySource.get(from.id) || 0) + total);
      incomingByTarget.set(to.id, (incomingByTarget.get(to.id) || 0) + total);
      const incomingUnits = incomingUnitsByTarget.get(to.id) || Object.fromEntries(unitsKeys.map((key) => [key, 0]));
      for (const key of unitsKeys) incomingUnits[key] += units[key];
      incomingUnitsByTarget.set(to.id, incomingUnits);
      normalized.push({ from, to, path, units, total });
    }

    for (const [cityId, total] of outgoingBySource) {
      const city = this.getCity(cityId);
      const byType = Object.fromEntries(unitsKeys.map((key) => [key, normalized.filter((item) => item.from.id === cityId).reduce((sum, item) => sum + item.units[key], 0)]));
      if (unitsKeys.some((key) => byType[key] > (city.units[key] || 0))) return { ok: false, msg: `${city.name} không đủ quân theo từng binh chủng cho tổng các lệnh.` };
      if (this.getTotalUnits(city.units) - total < keepPerCity) {
        return { ok: false, msg: `${city.name} phải giữ lại tối thiểu ${this.fmtTroops(keepPerCity)}.` };
      }
    }
    for (const [cityId, total] of incomingByTarget) {
      const city = this.getCity(cityId);
      const outgoing = outgoingUnitsBySource.get(cityId) || Object.fromEntries(unitsKeys.map((key) => [key, 0]));
      const incoming = incomingUnitsByTarget.get(cityId) || Object.fromEntries(unitsKeys.map((key) => [key, 0]));
      const projected = unitsKeys.reduce((sum, key) => sum + (city.units[key] || 0) - outgoing[key] + incoming[key], 0);
      if (projected > this.getCityMaxGarrison(city)) {
        return { ok: false, msg: `${city.name} vượt sức chứa doanh trại sau khi nhận quân.` };
      }
    }
    const foodCost = normalized.reduce((sum, item) => sum + this.calculateMarchFoodCost(item.total, item.path.length - 1), 0);
    if (this.getActiveFood() < foodCost) return { ok: false, msg: `Thiếu lương tiếp tế: cần ${this.fmtFood(foodCost)}.` };

    for (const item of normalized) {
      for (const key of unitsKeys) {
        item.from.units[key] -= item.units[key];
        item.to.units[key] = (item.to.units[key] || 0) + item.units[key];
      }
      if (!Array.isArray(this.state.recentBattles)) this.state.recentBattles = [];
      this.state.recentBattles.push({ fromId: item.from.id, toId: item.to.id, path: item.path, color: "#2dd4bf", isTransfer: true, turn: this.getTurnIndex() });
    }
    this.spendFood(foodCost);
    return { ok: true, orders: normalized.length, movedTotal: normalized.reduce((sum, item) => sum + item.total, 0), foodCost,
      msg: `Đã thực hiện ${normalized.length} lệnh, điều ${this.fmtTroops(normalized.reduce((sum, item) => sum + item.total, 0))} tới ${incomingByTarget.size} thành; tiếp tế ${this.fmtFood(foodCost)}.` };
  },

  startCoordinatedSiege(targetCityId, sourceOrders, commanderId, viceId = null, keepPerCity = 200) {
    if (this.state.activeBattle) return { ok: false, msg: "Hãy hoàn tất trận chiến đang diễn ra trước khi phát lệnh hợp kích mới." };
    const target = this.getCity(targetCityId);
    if (!target || target.owner === "player_faction") return { ok: false, msg: "Mục tiêu phải là thành/quan ải chưa thuộc phe ta." };
    if (!Array.isArray(sourceOrders) || sourceOrders.length === 0) return { ok: false, msg: "Chọn ít nhất một thành xuất quân." };
    const allyUntil = this.state.factions.player_faction?.allies?.[target.owner] || 0;
    if (allyUntil > this.getTurnIndex()) return { ok: false, msg: "Mục tiêu đang có minh ước với phe ta; hãy tuyên chiến trước." };
    const commander = this.getChar(commanderId || this.state.playerId);
    if (!commander || !commander.alive || this.getAge(commander) < 16 || (commander.wounded && commander.health < 25)) {
      return { ok: false, msg: "Chủ soái phải là tướng trưởng thành, còn đủ sức khỏe." };
    }

    const unitsKeys = Object.keys(UNIT_TYPES);
    const validated = [];
    const totalAttack = Object.fromEntries(unitsKeys.map((key) => [key, 0]));
    let maxHops = 0;
    for (const sourceOrder of sourceOrders) {
      const source = this.getCity(sourceOrder?.cityId);
      if (!source || source.owner !== "player_faction") return { ok: false, msg: "Nguồn quân không thuộc phe ta." };
      const path = this.getAttackPathToEnemy(source.id, target.id, 8);
      if (!path) return { ok: false, msg: `Không có đường tiến quân hợp lệ từ ${source.name} tới ${target.name}.` };
      const units = {};
      let sent = 0;
      for (const key of unitsKeys) {
        const requested = Math.max(0, Math.floor(Number(sourceOrder.units?.[key]) || 0));
        const available = Math.max(0, Math.floor(Number(source.units[key]) || 0));
        if (requested > available) return { ok: false, msg: `${source.name} không đủ ${UNIT_TYPES[key].name}.` };
        units[key] = requested;
        sent += requested;
        totalAttack[key] += requested;
      }
      if (sent < 1) continue;
      if (this.getTotalUnits(source.units) - sent < keepPerCity) return { ok: false, msg: `${source.name} phải giữ lại tối thiểu ${this.fmtTroops(keepPerCity)}.` };
      maxHops = Math.max(maxHops, path.length - 1);
      validated.push({ source, path, units, sent });
    }
    const totalSent = this.getTotalUnits(totalAttack);
    if (!validated.length || totalSent < 200) return { ok: false, msg: "Tổng quân hợp kích phải đạt ít nhất 200." };
    const foodCost = this.calculateMarchFoodCost(totalSent, maxHops);
    if (this.getActiveFood() < foodCost) return { ok: false, msg: `Thiếu lương tiếp tế: cần ${this.fmtFood(foodCost)}.` };

    // All validation is complete; mutate source garrisons and launch exactly one existing battle instance.
    for (const entry of validated) {
      for (const key of unitsKeys) entry.source.units[key] -= entry.units[key];
      if (!Array.isArray(this.state.recentBattles)) this.state.recentBattles = [];
      this.state.recentBattles.push({ fromId: entry.source.id, toId: target.id, path: entry.path, color: this.state.factions.player_faction?.color || "#b91c1c", turn: this.getTurnIndex() });
    }
    this.spendFood(foodCost);
    const result = this.createBattleInstance({ mode: "campaign", fromCityId: validated[0].source.id, targetCityId: target.id,
      commanderId: commander.id, viceId: viceId && viceId !== commander.id ? viceId : null, atkUnits: totalAttack, supplyPaid: foodCost });
      if (!result?.ok) {
      // Restore armies and supply if the battle engine rejects the assembled expedition.
      for (const entry of validated) for (const key of unitsKeys) entry.source.units[key] += entry.units[key];
      if (this.state.playerFactionId === "player_faction") this.state.factions.player_faction.food += foodCost;
      else this.state.resources.food += foodCost;
      this.state.activeBattle = null;
      return result || { ok: false, msg: "Không thể khởi tạo trận đánh." };
    }
    result.coordinatedSources = validated.length;
    result.msg = `Hợp kích ${target.name} từ ${validated.length} thành với ${this.fmtTroops(totalSent)}; tiếp tế ${this.fmtFood(foodCost)}.`;
    return result;
  }
});
