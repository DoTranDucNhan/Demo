/* Tam Quốc Đế Vương — ui_core.js: GameUI lõi (HUD, Sidebar, Thông tin thành, Gia tộc, Nội chính) */

const GameUI = {
  currentTab: "map",
  chronicleFilter: "all",
  recruitSubTab: "free", // free | tavern | prisoner | enemy | mine
  recruitFilters: { province: "all", quality: "all", sort: "war", ageGroup: "all", q: "" },
  govSelectedCityId: null,
  milFromCityId: null,

  esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  toast(msg, tone = "gold") {
    const box = document.getElementById("toast-container");
    if (!box) return;
    const el = document.createElement("div");
    el.className = `toast-msg ${tone}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      setTimeout(() => el.remove(), 220);
    }, 3400);
  },

  qualityLabel(q) {
    const map = { legendary: "Huyền Thoại", epic: "Danh Tướng", rare: "Tinh Anh", common: "Thường" };
    return map[q] || "Thường";
  },

  healthLabel(char) {
    if (!char.alive) return { text: `Đã mất (${char.deathYear})`, color: "#9ca3af" };
    if (char.wounded) return { text: `Trọng thương (${char.health}%)`, color: "#f87171" };
    if (char.health < 45) return { text: `Lâm bệnh nặng (${char.health}%)`, color: "#ef4444" };
    if (char.health < 78) return { text: `Suy nhược (${char.health}%)`, color: "#fbbf24" };
    return { text: `Khỏe mạnh (${char.health}%)`, color: "#4ade80" };
  },

  renderAvatarBox(char, size = "md", clickable = true) {
    if (!char) return `<div class="portrait-frame quality-common size-${size}"></div>`;
    const attr = clickable ? `data-char-id="${char.id}"` : "";
    return `<div class="portrait-frame quality-${char.quality || "common"} size-${size}" ${attr} title="${this.esc(char.name)} (${this.esc(char.courtesy)})">${PortraitRenderer.renderSVG(char)}</div>`;
  },

  /* ---------------- KHỞI ĐẦU GAME (START SCREEN) ---------------- */
  initStartScreen() {
    const selProv = document.getElementById("sel-start-province");
    const selCity = document.getElementById("sel-start-city");

    selProv.innerHTML = PROVINCES_DATA.map((p) => `<option value="${p.id}">${p.name} (${p.hanzi})</option>`).join("");

    const populateCities = () => {
      const pid = selProv.value;
      const list = CITIES_DATA.filter((c) => c.province === pid);
      selCity.innerHTML = list
        .map((c) => {
          const tName = c.tier === 1 ? "★ Hoàng thành" : c.tier === 2 ? "◆ Châu phủ" : c.isPass ? "⛩ Quan ải" : "● Quận/Huyện";
          return `<option value="${c.id}">${c.name} — ${tName}</option>`;
        })
        .join("");
    };
    selProv.addEventListener("change", populateCities);
    populateCities();

    let chosenGender = "M";
    let chosenOrigin = "wanderer";

    const updateStartPreview = () => {
      const surname = document.getElementById("inp-surname").value.trim() || "Lý";
      const given = document.getElementById("inp-givenname").value.trim() || "Thiên Mệnh";
      const courtesy = document.getElementById("inp-courtesy").value.trim() || "Tử Minh";
      const birthYear = Number(document.getElementById("inp-birthyear").value) || 169;
      const startAge = 189 - birthYear;

      document.getElementById("lbl-birthyear").textContent = `${birthYear} SCN`;
      document.getElementById("lbl-start-age").textContent = String(startAge);

      const tpl = GameEngine.getOriginTemplate(chosenOrigin);
      const mockChar = {
        id: `preview_${surname}_${given}_${chosenGender}_${chosenOrigin}`,
        name: `${surname} ${given}`,
        courtesy,
        gender: chosenGender,
        role: chosenOrigin === "scholar" || chosenOrigin === "merchant" ? "scholar" : "war",
        quality: "epic",
        birthYear
      };

      document.getElementById("start-portrait-preview").innerHTML = PortraitRenderer.renderSVG(mockChar, startAge);
      document.getElementById("start-preview-fullname").textContent = `${mockChar.name} • Tự ${courtesy}`;
      document.getElementById("start-preview-age-role").textContent = `${startAge} tuổi • ${tpl.title}`;
      document.getElementById("start-preview-stats").innerHTML = `
        <span class="stat-chip">Võ ${tpl.war}</span>
        <span class="stat-chip">Trí ${tpl.int}</span>
        <span class="stat-chip">Chính ${tpl.pol}</span>
        <span class="stat-chip">Thống ${tpl.lead}</span>
        <span class="stat-chip">Mị ${tpl.cha}</span>
      `;
    };

    ["inp-surname", "inp-givenname", "inp-courtesy", "inp-birthyear"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateStartPreview);
    });

    document.querySelectorAll("#gender-selector .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundEngine.playClick();
        document.querySelectorAll("#gender-selector .seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        chosenGender = btn.dataset.gender;
        updateStartPreview();
      });
    });

    document.querySelectorAll("#origin-cards .origin-card").forEach((card) => {
      card.addEventListener("click", () => {
        SoundEngine.playClick();
        document.querySelectorAll("#origin-cards .origin-card").forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
        chosenOrigin = card.dataset.origin;
        updateStartPreview();
      });
    });

    document.getElementById("btn-random-name").addEventListener("click", () => {
      SoundEngine.playClick();
      document.getElementById("inp-surname").value = GameEngine.pick(NAME_POOL.surnames);
      document.getElementById("inp-givenname").value = GameEngine.pick(chosenGender === "M" ? NAME_POOL.maleGiven : NAME_POOL.femaleGiven);
      document.getElementById("inp-courtesy").value = GameEngine.pick(
        chosenGender === "M" ? NAME_POOL.maleCourtesy : NAME_POOL.femaleCourtesy
      );
      updateStartPreview();
    });

    document.getElementById("btn-start-game").addEventListener("click", () => {
      SoundEngine.playCourtBell();
      const startCityId = selCity.value || "lac_duong";
      GameEngine.initNewGame({
        surname: document.getElementById("inp-surname").value,
        givenName: document.getElementById("inp-givenname").value,
        courtesy: document.getElementById("inp-courtesy").value,
        gender: chosenGender,
        birthYear: Number(document.getElementById("inp-birthyear").value),
        origin: chosenOrigin,
        startCityId
      });
      this.enterGameWorkspace(startCityId);
    });

    const btnCont = document.getElementById("btn-continue-save");
    btnCont.disabled = !SaveManager.hasAnySave();
    btnCont.addEventListener("click", () => {
      if (SaveManager.loadLatest()) {
        SoundEngine.playCourtBell();
        this.enterGameWorkspace(GameEngine.state.playerLoc);
        this.toast("Đã khôi phục tiến trình Bá Nghiệp gần nhất!", "jade");
      }
    });

    document.getElementById("btn-open-load-start").addEventListener("click", () => {
      this.openSaveModal();
    });

    updateStartPreview();
  },

  enterGameWorkspace(focusCityId) {
    document.getElementById("start-screen").classList.add("hidden");
    document.getElementById("game-app").classList.remove("hidden");
    MapRenderer.resize();
    const targetId = focusCityId || GameEngine.state.playerLoc || "lac_duong";
    MapRenderer.selectedCityId = targetId;
    MapRenderer.centerOnCity(targetId, 0.88);
    this.switchTab("map");
    this.refreshAll();
  },

  /* ---------------- CẬP NHẬT TOÀN BỘ HUD & PANELS ---------------- */
  refreshAll() {
    if (!GameEngine.state) return;
    this.renderHUD();
    this.renderSidebarStatus();
    this.renderCityInspector();
    this.renderQuickActionDock();
    this.renderChronicles();

    if (this.currentTab !== "map") {
      this.renderSubpage(this.currentTab);
    }

    // Kiểm tra các Modal ưu tiên tự động bật: Kế thừa -> Trận chiến -> Sự kiện lịch sử
    if (GameEngine.state.pendingInheritance) {
      this.openInheritanceModal();
    } else if (GameEngine.state.activeBattle && !GameEngine.state.activeBattle.finished) {
      this.openBattleModal();
    } else if (GameEngine.state.pendingEvent) {
      this.openEventModal(GameEngine.state.pendingEvent);
    }
  },

  renderHUD() {
    const st = GameEngine.state;
    const p = GameEngine.getPlayer();
    if (!p) return;

    const portraitHost = document.getElementById("hud-ruler-portrait");
    portraitHost.className = `portrait-frame quality-${p.quality || "epic"} size-sm`;
    portraitHost.innerHTML = PortraitRenderer.renderSVG(p);

    document.getElementById("hud-ruler-name").textContent = `${p.name} (${p.courtesy})`;
    document.getElementById("hud-generation-badge").textContent = `Đời ${st.generation}`;
    document.getElementById("hud-ruler-title").textContent = p.courtTitle || "Bạch Y Du Hiệp";
    document.getElementById("hud-ruler-age").textContent = `${GameEngine.getAge(p)} tuổi`;

    const myCities = GameEngine.getPlayerCities();
    const isLord = st.playerFactionId === "player_faction";
    const facName = isLord
      ? `${st.factions.player_faction.name} (${myCities.length} thành)`
      : st.stage === "vassal"
        ? `Thuộc hạ ${st.factions[st.playerFactionId]?.name || ""}`
        : "Tự Do Lãng Khách";
    document.getElementById("hud-faction-label").textContent = facName;

    document.getElementById("lbl-gold-type").textContent = isLord ? "Quốc Khố" : "Ngân Lượng";
    document.getElementById("hud-gold").textContent = GameEngine.getActiveGold().toLocaleString("vi-VN");
    document.getElementById("hud-food").textContent = GameEngine.getActiveFood().toLocaleString("vi-VN");

    const totalArmy = isLord
      ? myCities.reduce((sum, c) => sum + GameEngine.getTotalUnits(c.units), 0)
      : GameEngine.getTotalUnits(st.resources.personalUnits);
    document.getElementById("lbl-troop-type").textContent = isLord ? "Quân Số" : "Thân Binh";
    document.getElementById("hud-troops").textContent = totalArmy.toLocaleString("vi-VN");

    const avgOrder =
      myCities.length > 0
        ? Math.round(myCities.reduce((s, c) => s + c.publicOrder, 0) / myCities.length)
        : st.cities[st.playerLoc]?.publicOrder || 70;
    document.getElementById("hud-order").textContent = `${avgOrder}/100`;
    document.getElementById("hud-prestige").textContent = st.resources.prestige.toLocaleString("vi-VN");
    document.getElementById("hud-tech").textContent = st.resources.techPoints.toLocaleString("vi-VN");

    const season = GameEngine.getSeason();
    const eraPrefix = isLord && st.stage === "emperor" ? `${st.factions.player_faction.eraName} • ` : "";
    document.getElementById("hud-date-text").textContent = `${eraPrefix}Năm ${st.year} • Tháng ${st.month}`;
    document.getElementById("hud-season-text").textContent = `${season.icon} ${season.name} (${season.note})`;

    // Badges thông báo trên Sidebar
    const prisonersCount = Object.values(st.characters).filter((c) => c.alive && c.isPrisonerOf === "player").length;
    const badgeRec = document.getElementById("badge-recruit");
    if (prisonersCount > 0) {
      badgeRec.textContent = String(prisonersCount);
      badgeRec.classList.remove("hidden");
    } else {
      badgeRec.classList.add("hidden");
    }

    const badgeCourt = document.getElementById("badge-court");
    if (GameEngine.canProclaimKing() || GameEngine.canProclaimEmperor()) {
      badgeCourt.classList.remove("hidden");
    } else {
      badgeCourt.classList.add("hidden");
    }

    const unmentoredChild = (p.children || []).some((cid) => {
      const ch = GameEngine.getChar(cid);
      return ch && ch.alive && GameEngine.getAge(ch) < 16 && !ch.mentorId;
    });
    document.getElementById("badge-family").classList.toggle("hidden", !unmentoredChild);
  },

  renderSidebarStatus() {
    const st = GameEngine.state;
    const locCity = GameEngine.getCity(st.playerLoc);
    document.getElementById("sidebar-player-loc").textContent = locCity ? locCity.name : "Lạc Dương";

    const stTitle = document.getElementById("sidebar-stage-title");
    const stDesc = document.getElementById("sidebar-stage-desc");
    if (st.stage === "wanderer") {
      stTitle.textContent = "Giai đoạn 1: Bạch Y Lãng Khách";
      stDesc.textContent = `Còn ${st.monthlyActionsLeft} lượt việc tháng này. Làm nhiệm vụ, buôn hàng chênh giá, kết giao tướng hoặc chiêu nghĩa quân dựng cờ!`;
    } else if (st.stage === "vassal") {
      stTitle.textContent = `Giai đoạn 1B: ${st.vassalRank} (${st.vassalMerit} công)`;
      stDesc.textContent = st.governedCityId
        ? "Ngài đã nắm ấn Thái thú! Có thể tiếp tục phò chúa hoặc Tạo Phản Cát Cứ lập phe riêng!"
        : "Lập công trạng đạt 520 điểm để được Chúa công phong làm Thái Thú một thành!";
    } else if (st.stage === "warlord") {
      const provs = GameEngine.getControlledProvinces("player_faction").length;
      stTitle.textContent = "Giai đoạn 2: Chư Hầu Cát Cứ";
      stDesc.textContent = `Đang kiểm soát ${GameEngine.getPlayerCities().length} thành (${provs}/3 Châu trọn vẹn để Xưng Vương).`;
    } else if (st.stage === "king") {
      stTitle.textContent = `Giai đoạn 3A: ${st.factions.player_faction?.imperialTitle}`;
      stDesc.textContent = "Chiếm Lạc Dương/Trường An + Ngọc Tỷ Truyền Quốc (hoặc >= 60% bản đồ) để Xưng Hoàng Đế!";
    } else {
      stTitle.textContent = "Giai đoạn 3B: Cửu Ngũ Chí Tôn";
      stDesc.textContent = `Đã nắm ${GameEngine.getPlayerCities().length}/${Object.keys(st.cities).length} thành trì 13 Châu!`;
    }
  },

  /* ---------------- BẢNG BÊN PHẢI: CHI TIẾT THÀNH TRÌ & SỬ KÝ ---------------- */
  renderCityInspector() {
    const host = document.getElementById("city-inspector-content");
    const city = GameEngine.getCity(MapRenderer.selectedCityId);
    if (!city || !host) return;

    const fac = GameEngine.state.factions[city.owner];
    const prov = GameEngine.getProvinceMeta(city.province);
    const gov = GameEngine.getChar(city.governorId);
    const tierLbl =
      city.tier === 1
        ? "Hoàng Thành Cấp 1"
        : city.tier === 2
          ? "Châu Phủ Cấp 2"
          : city.tier === 3
            ? "Quận Thành Cấp 3"
            : city.isPass
              ? "Quan Ải Cấp 4"
              : "Huyện Thành Cấp 4";

    const isMine = GameEngine.canManageCity(city.id);
    const canSee = isMine || city.scoutedUntil >= GameEngine.getTurnIndex() || GameEngine.state.stage === "wanderer";
    const totalTroops = GameEngine.getTotalUnits(city.units);
    const isHere = GameEngine.state.playerLoc === city.id;

    let actionBtns = "";
    if (GameEngine.state.stage === "wanderer" || GameEngine.state.stage === "vassal") {
      if (!isHere) {
        actionBtns += `<button type="button" class="btn-jade btn-sm" data-act="travel" data-city="${city.id}">🐎 Hành Tẩu Tới Đây</button>`;
      } else {
        actionBtns += `
          <button type="button" class="btn-gold btn-sm" data-act="open-quests">📋 Quan Phủ Nhiệm Vụ</button>
          <button type="button" class="btn-jade btn-sm" data-act="open-market">⚖️ Chợ Buôn 13 Châu</button>
          <button type="button" class="btn-ink btn-sm" data-act="tavern-visit">🍶 Vào Tửu Quán</button>
        `;
      }
      if (GameEngine.state.stage === "wanderer") {
        if (city.owner !== "han_trieu") {
          actionBtns += `<button type="button" class="btn-ink btn-sm" data-act="join-lord" data-fac="${city.owner}">🙇 Đầu Quân ${this.esc(fac?.name)}</button>`;
        }
        actionBtns += `<button type="button" class="btn-imperial btn-sm" data-act="open-uprising" data-city="${city.id}">🚩 Dựng Cờ Khởi Nghĩa!</button>`;
      } else if (GameEngine.state.stage === "vassal" && GameEngine.state.governedCityId === city.id) {
        actionBtns += `<button type="button" class="btn-imperial btn-sm" data-act="rebel-gov">🔥 Tạo Phản Độc Lập!</button>`;
      }
    }

    if (isMine) {
      actionBtns += `
        <button type="button" class="btn-gold btn-sm" data-act="goto-gov" data-city="${city.id}">🏗️ Quản Lý Nội Chính</button>
        <button type="button" class="btn-jade btn-sm" data-act="goto-mil" data-city="${city.id}">⚔️ Tuyển Quân / Xuất Chinh</button>
      `;
    } else if (GameEngine.state.playerFactionId === "player_faction") {
      actionBtns += `
        <button type="button" class="btn-imperial btn-sm" data-act="attack-city-prompt" data-city="${city.id}">⚔️ Xuất Quân Tiến Đánh</button>
        <button type="button" class="btn-ink btn-sm" data-act="spy-scout" data-city="${city.id}">🕵️ Do Thám (60 Vàng)</button>
      `;
    }

    host.innerHTML = `
      <div class="inspector-header">
        <div>
          <div class="inspector-city-title">
            <span>${city.isPass ? "⛩️" : city.tier === 1 ? "🏯" : "🏰"} ${this.esc(city.name)}</span>
          </div>
          <div class="inspector-meta-sub">${tierLbl} • ${prov.name} (${prov.hanzi})${city.isNaval ? " • ⚓ Thủy Cảng" : ""}</div>
        </div>
        <span class="faction-pill" style="background:${fac?.color || "#444"};color:${fac?.textColor || "#fff"}">${this.esc(fac?.name || "Tự trị")}</span>
      </div>

      <div class="gov-row">
        ${gov ? this.renderAvatarBox(gov, "xs") : `<div class="portrait-frame quality-common size-xs">🏯</div>`}
        <div style="flex:1;min-width:0">
          <div style="font-size:11px;color:var(--text-muted)">Thái Thú Trấn Thủ</div>
          <div style="font-weight:700;font-size:13px">${gov ? `<span class="char-card-name" data-char-id="${gov.id}">${this.esc(gov.name)} (${this.esc(gov.courtesy)})</span>` : "Khuyết chức (Huyện nha tạm quản)"}</div>
        </div>
        ${isMine && city.autoMode !== "off" ? `<span class="origin-badge jade">Ủy nhiệm: ${city.autoMode}</span>` : ""}
      </div>

      <div class="stat-grid-2">
        <div class="mini-stat"><span>Dân số</span><strong>${(city.population / 1000).toFixed(1)} vạn</strong></div>
        <div class="mini-stat"><span>Dân tâm</span><strong>${city.publicOrder}/100</strong></div>
        <div class="mini-stat"><span>Trị an</span><strong>${city.security}/100</strong></div>
        <div class="mini-stat"><span>Tường thành</span><strong>${city.defense}/${city.maxDefense}</strong></div>
        <div class="mini-stat"><span>Quân đồn trú</span><strong>${canSee ? totalTroops.toLocaleString("vi-VN") : "???"}</strong></div>
        <div class="mini-stat"><span>Đặc sản Châu</span><strong>${TRADE_GOODS.find((g) => g.id === prov.specialty)?.icon || "🌾"} ${TRADE_GOODS.find((g) => g.id === prov.specialty)?.name.split(" ")[0] || ""}</strong></div>
      </div>

      ${
        canSee
          ? `
        <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px">
          Binh chủng: 🛡️${city.units.infantry} • 🐎${city.units.cavalry} • 🏹${city.units.archer} • ⛵${city.units.navy} • 🛞${city.units.siege}
        </div>
      `
          : ""
      }

      <div class="building-mini-grid">
        <div class="b-chip">🌾 Nông điền<strong>Cấp ${city.buildings.farm}</strong></div>
        <div class="b-chip">🏮 Thương phố<strong>Cấp ${city.buildings.market}</strong></div>
        <div class="b-chip">⛺ Doanh trại<strong>Cấp ${city.buildings.barracks}</strong></div>
        <div class="b-chip">🏯 Tường thành<strong>Cấp ${city.buildings.wall}</strong></div>
        <div class="b-chip">📚 Học viện<strong>Cấp ${city.buildings.academy}</strong></div>
        <div class="b-chip">⚒️ Xưởng rèn<strong>Cấp ${city.buildings.forge}</strong></div>
      </div>

      <div class="inspector-actions">${actionBtns}</div>
    `;
  },

  renderQuickActionDock() {
    const dock = document.getElementById("quick-action-dock");
    if (!dock || !GameEngine.state) return;
    const st = GameEngine.state;
    const curCity = GameEngine.getCity(st.playerLoc);

    if (st.stage === "wanderer") {
      dock.innerHTML = `
        <button type="button" class="btn-gold btn-sm" data-act="open-quests">📋 Nhiệm Vụ Tại ${this.esc(curCity?.name)}</button>
        <button type="button" class="btn-jade btn-sm" data-act="open-market">⚖️ Buôn Hàng 13 Châu</button>
        <button type="button" class="btn-ink btn-sm" data-act="tavern-visit">🍶 Tửu Quán Kết Giao</button>
        <button type="button" class="btn-ink btn-sm" data-act="open-militia">🛡️ Chiêu Mộ Nghĩa Quân (${GameEngine.getTotalUnits(st.resources.personalUnits)})</button>
        <button type="button" class="btn-imperial btn-sm" data-act="open-uprising" data-city="${curCity?.id}">🚩 Khởi Nghĩa Chiếm Thành</button>
      `;
    } else if (st.stage === "vassal") {
      dock.innerHTML = `
        <button type="button" class="btn-gold btn-sm" data-act="vassal-duty">⚔️ Làm Quân Vụ Lập Công (${st.vassalMerit}/520)</button>
        <button type="button" class="btn-jade btn-sm" data-act="open-market">⚖️ Chợ Giao Thương</button>
        <button type="button" class="btn-ink btn-sm" data-act="tavern-visit">🍶 Tửu Quán</button>
        ${st.governedCityId ? `<button type="button" class="btn-imperial btn-sm" data-act="rebel-gov">🔥 Thái Thú Tạo Phản Cát Cứ!</button>` : ""}
        <button type="button" class="btn-ink btn-sm" data-act="leave-lord">🚪 Treo Ấn Rời Phe</button>
      `;
    } else {
      dock.innerHTML = `
        <button type="button" class="btn-ink btn-sm" data-nav="governance">⚖️ Nội Chính (${GameEngine.getPlayerCities().length} thành)</button>
        <button type="button" class="btn-ink btn-sm" data-nav="recruit">🎎 Chiêu Mộ Danh Tướng</button>
        <button type="button" class="btn-ink btn-sm" data-nav="military">🚩 Quân Sự & Chinh Phạt</button>
        ${GameEngine.canProclaimKing() ? `<button type="button" class="btn-gold btn-sm" data-nav="court">👑 Đủ Điều Kiện Xưng Vương!</button>` : ""}
        ${GameEngine.canProclaimEmperor() ? `<button type="button" class="btn-imperial btn-sm" data-nav="court">🐉 Đăng Cơ Hoàng Đế!</button>` : ""}
      `;
    }
  },

  renderChronicles() {
    const listEl = document.getElementById("chronicle-list");
    if (!listEl || !GameEngine.state) return;
    const items = GameEngine.state.chronicles.filter((c) => this.chronicleFilter === "all" || c.category === this.chronicleFilter);
    listEl.innerHTML = items
      .slice(0, 60)
      .map(
        (item) => `
        <div class="chronicle-entry ${item.category}">
          <span class="chronicle-time">[${item.year}•T${item.month}]</span>
          <span>${this.esc(item.text)}</span>
        </div>
      `
      )
      .join("");
  },

  /* ---------------- CHUYỂN TAB SIDEBAR ---------------- */
  switchTab(tabId) {
    this.currentTab = tabId;
    document.querySelectorAll("#left-sidebar .nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabId);
    });

    const mapView = document.getElementById("map-view");
    const subContainer = document.getElementById("subpage-container");

    if (tabId === "map") {
      subContainer.classList.add("hidden");
      mapView.classList.remove("hidden");
      MapRenderer.resize();
    } else {
      mapView.classList.add("hidden");
      subContainer.classList.remove("hidden");
      this.renderSubpage(tabId);
    }
  },

  renderSubpage(tabId) {
    const titleEl = document.getElementById("subpage-title");
    const bodyEl = document.getElementById("subpage-body");
    if (!bodyEl) return;

    const titles = {
      family: "🏯 Bản Thân, Bảo Vật, Hậu Cung & Gia Tộc Kế Thừa",
      governance: "⚖️ Nội Chính Châu Quận & Ủy Nhiệm Thái Thú",
      recruit: "🎎 Chiêu Mộ Danh Tướng Lịch Sử (189 – 245+)",
      military: "🚩 Quân Sự, 5 Binh Chủng & Đường Tiếp Tế Hành Quân",
      diplomacy: "🕵️ Ngoại Giao Chư Hầu & Mật Thám Tế Tác",
      court: "🐉 Triều Chính, Khoa Kỹ & Đại Điển Xưng Vương / Hoàng Đế"
    };
    titleEl.textContent = titles[tabId] || "Điều Hành Thiên Hạ";

    if (tabId === "family") this.renderFamilyPage(bodyEl);
    else if (tabId === "governance") this.renderGovernancePage(bodyEl);
    else if (tabId === "recruit") this.renderRecruitPage(bodyEl);
    else if (tabId === "military") this.renderMilitaryPage(bodyEl);
    else if (tabId === "diplomacy") this.renderDiplomacyPage(bodyEl);
    else if (tabId === "court") this.renderCourtPage(bodyEl);
  },

  /* ---------------- SUBPAGE 1: BẢN THÂN & GIA TỘC ---------------- */
  renderFamilyPage(container) {
    const st = GameEngine.state;
    const p = GameEngine.getPlayer();
    const eff = GameEngine.getEffectiveStats(p);
    const spouses = (p.spouses || []).map((id) => GameEngine.getChar(id)).filter(Boolean);
    const children = (p.children || []).map((id) => GameEngine.getChar(id)).filter(Boolean);
    const sworn = (p.swornIds || []).map((id) => GameEngine.getChar(id)).filter(Boolean);
    const mentors = GameEngine.getPlayerGenerals().filter((g) => GameEngine.getAge(g) >= 20);

    const invCounts = {};
    for (const tid of st.resources.inventory) invCounts[tid] = (invCounts[tid] || 0) + 1;

    container.innerHTML = `
      <div class="cards-grid" style="margin-bottom:16px">
        <div class="ink-card">
          <div class="char-card-head">
            ${this.renderAvatarBox(p, "lg")}
            <div class="char-card-info">
              <div class="char-card-name" data-char-id="${p.id}">${this.esc(p.name)} • Tự ${this.esc(p.courtesy)}</div>
              <div style="color:var(--accent-emperor);font-size:12.5px;font-weight:700">${this.esc(p.courtTitle)} • Đời thứ ${st.generation}</div>
              <div style="font-size:12px;color:var(--text-muted)">Tuổi: ${GameEngine.getAge(p)} (Thọ mệnh ước tính ~${eff.lifespan}) • ${this.healthLabel(p).text}</div>
              <div style="margin-top:6px">
                <button type="button" class="btn-gold btn-xs" data-char-id="${p.id}">📜 Mở Hồ Sơ & Trang Bị</button>
                ${GameEngine.getAge(p) >= 50 && (children.length > 0 || sworn.length > 0) ? `<button type="button" class="btn-ink btn-xs" id="btn-manual-abdicate">🕯️ Thoái Vị Nhường Ngôi</button>` : ""}
              </div>
            </div>
          </div>
          <div class="char-mini-bars">
            <div><span>Võ lực</span><strong>${eff.war}</strong></div>
            <div><span>Trí tuệ</span><strong>${eff.int}</strong></div>
            <div><span>Chính trị</span><strong>${eff.pol}</strong></div>
            <div><span>Thống soái</span><strong>${eff.lead}</strong></div>
            <div><span>Mị lực</span><strong>${eff.cha}</strong></div>
            <div><span>Uy danh</span><strong>${st.resources.prestige}</strong></div>
          </div>
          <div style="font-size:12px;color:var(--text-muted)">
            Huynh đệ kết nghĩa (${sworn.length}/3): ${sworn.length ? sworn.map((s) => `<span class="kin-link" data-char-id="${s.id}">${this.esc(s.name)}</span>`).join("") : "Chưa kết nghĩa (Mời rượu ở Tửu quán/Chiêu mộ đạt Thân mật >= 75)"}
          </div>
        </div>

        <div class="ink-card">
          <h4>💎 Kho Bảo Vật, Chiến Mã & Linh Dược (${st.resources.inventory.length})</h4>
          <div style="font-size:11.5px;color:var(--text-muted)">Mở Hồ Sơ của bất kỳ tướng nào dưới trướng để ban thưởng Vũ khí / Chiến mã / Binh thư hoặc dùng Linh chi kéo dài thọ mệnh.</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;max-height:145px;overflow-y:auto">
            ${
              Object.keys(invCounts).length === 0
                ? `<span style="color:var(--text-dim);font-size:12px">Kho đang trống. Có thể mua từ Thương nhân Tây Vực (mục Triều Chính) hoặc bắt/chém tướng địch đoạt bảo vật!</span>`
                : Object.entries(invCounts)
                    .map(([tid, cnt]) => {
                      const m = GameEngine.getTreasureMeta(tid);
                      return `<span class="quality-tag ${m?.quality || "common"}" title="${this.esc(m?.desc)}">${this.esc(m?.name || tid)} ×${cnt}</span>`;
                    })
                    .join("")
            }
          </div>
        </div>
      </div>

      <h3 class="panel-heading" style="margin-bottom:10px"><span>壹</span> Thê Thiếp & Hậu Cung (${spouses.length})</h3>
      <div class="cards-grid" style="margin-bottom:18px">
        ${
          spouses.length === 0
            ? `<div class="ink-card"><p style="margin:0;color:var(--text-muted)">Ngài chưa lập gia thất. Hãy vào mục <strong>Chiêu Mộ</strong> tìm các danh nữ Tam Quốc (Điêu Thuyền, Đại Kiều, Tiểu Kiều, Chân Lạc, Tôn Thượng Hương, Hoàng Nguyệt Anh...) mời rượu tặng quà đạt Thân mật >= 70 rồi Cầu Hôn, hoặc dùng <strong>Ngoại Giao -> Thông Gia</strong>!</p></div>`
            : spouses
                .map(
                  (sp) => `
            <div class="ink-card">
              <div class="char-card-head">
                ${this.renderAvatarBox(sp, "md")}
                <div class="char-card-info">
                  <div class="char-card-name" data-char-id="${sp.id}">${this.esc(sp.name)} (${this.esc(sp.courtesy)})</div>
                  <div style="font-size:12px;color:var(--accent-emperor)">${this.esc(sp.consortRank || "Phối Ngẫu")} • ${GameEngine.getAge(sp)} tuổi</div>
                  <div style="font-size:11.5px;color:#5eead4">${sp.pregnantMonths > 0 ? `🤰 Đang mang thai (${sp.pregnantMonths} tháng nữa sinh)` : p.pregnantMonths > 0 && p.gender === "F" ? `🤰 Chủ công đang mang thai (${p.pregnantMonths} tháng)` : "Sức khỏe tốt"}</div>
                </div>
              </div>
              <div class="card-footer-btns">
                <button type="button" class="btn-jade btn-sm" data-spouse-visit="${sp.id}">🌸 Thăm Hỏi Bầu Bạn (Sinh con)</button>
                <button type="button" class="btn-ink btn-sm" data-char-id="${sp.id}">Hồ Sơ</button>
              </div>
            </div>
          `
                )
                .join("")
        }
      </div>

      <h3 class="panel-heading" style="margin-bottom:10px"><span>貳</span> Con Cái Nối Dõi, Chọn Thầy Dạy & Lập Người Kế Thừa (${children.length})</h3>
      <div class="cards-grid">
        ${
          children.length === 0
            ? `<div class="ink-card"><p style="margin:0;color:var(--text-muted)">Chưa có con nối dõi. Sau khi kết hôn, hãy bấm "Thăm Hỏi Bầu Bạn" cùng phối ngẫu để sớm sinh quý tử/ái nữ kế thừa đại nghiệp!</p></div>`
            : children
                .map((ch) => {
                  const age = GameEngine.getAge(ch);
                  const isHeir = st.crownPrinceId === ch.id;
                  return `
                <div class="ink-card">
                  <div class="char-card-head">
                    ${this.renderAvatarBox(ch, "md")}
                    <div class="char-card-info">
                      <div class="char-card-name" data-char-id="${ch.id}">${this.esc(ch.name)} ${isHeir ? "👑" : ""}</div>
                      <div style="font-size:12px;color:var(--border-gold)">${age} tuổi (${age < 16 ? "Đang thụ giáo" : "Đã trưởng thành"}) • ${isHeir ? "Thái Tử / Người Kế Vị" : this.esc(ch.courtTitle || "Công tử/Quận chúa")}</div>
                      <div style="font-size:11px;color:var(--text-muted)">Võ ${ch.war} • Trí ${ch.int} • Chính ${ch.pol} • Thống ${ch.lead} • Mị ${ch.cha}</div>
                    </div>
                  </div>
                  ${
                    age < 16
                      ? `
                    <div class="form-group">
                      <label>Chọn Thầy Dạy Kèm (Tăng chỉ số mỗi Tết):</label>
                      <select class="ink-select sel-child-mentor" data-child="${ch.id}">
                        <option value="">-- Chọn danh tướng / mưu sĩ dạy học --</option>
                        ${mentors.map((m) => `<option value="${m.id}" ${ch.mentorId === m.id ? "selected" : ""}>${this.esc(m.name)} (Võ ${m.war}/Trí ${m.int}/Chính ${m.pol})</option>`).join("")}
                      </select>
                    </div>
                  `
                      : ""
                  }
                  <div class="card-footer-btns">
                    ${!isHeir ? `<button type="button" class="btn-gold btn-sm" data-set-heir="${ch.id}">👑 Lập Làm Người Kế Vị</button>` : `<span class="origin-badge gold">Đích Thống Kế Thừa</span>`}
                    <button type="button" class="btn-ink btn-sm" data-char-id="${ch.id}">Xem Hồ Sơ</button>
                  </div>
                </div>
              `;
                })
                .join("")
        }
      </div>
    `;

    container.querySelectorAll("[data-spouse-visit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.interactWithChar(btn.dataset.spouseVisit, "spend_time_spouse");
        SoundEngine.playCourtBell();
        this.toast(res.msg, res.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll(".sel-child-mentor").forEach((sel) => {
      sel.addEventListener("change", () => {
        if (!sel.value) return;
        const res = GameEngine.assignChildMentor(sel.dataset.child, sel.value);
        this.toast(res.msg, "jade");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-set-heir]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.designateHeir(btn.dataset.setHeir);
        SoundEngine.playCourtBell();
        this.toast(res.msg, "gold");
        this.refreshAll();
      });
    });

    const btnAbdicate = container.querySelector("#btn-manual-abdicate");
    if (btnAbdicate) {
      btnAbdicate.addEventListener("click", () => {
        GameEngine.state.pendingInheritance = true;
        this.openInheritanceModal();
      });
    }
  },

  /* ---------------- SUBPAGE 2: NỘI CHÍNH & ỦY NHIỆM THÁI THÚ ---------------- */
  renderGovernancePage(container) {
    const myCities = GameEngine.getPlayerCities();
    if (myCities.length === 0) {
      container.innerHTML = `
        <div class="ink-card">
          <h3>Ngài Hiện Chưa Nắm Giữ Thành Trì Nào</h3>
          <p style="color:var(--text-muted)">Ở Giai đoạn 1 (Bạch Y Lãng Khách), ngài có thể chọn 1 trong 2 con đường để bước vào Nội Chính:</p>
          <ul style="color:var(--text-warm)">
            <li><strong>Con đường 1 (Tự Khởi Nghĩa):</strong> Làm nhiệm vụ & buôn hàng tích lũy Vàng, chiêu mộ Nghĩa Quân rồi đánh chiếm 1 Huyện thành nhỏ (Cấp 4) trên Bản Đồ!</li>
            <li><strong>Con đường 2 (Đầu Quân Chư Hầu):</strong> Chọn 1 thành của Chư hầu -> bấm Đầu Quân -> làm quân vụ đạt 520 Công trạng để được phong Thái Thú 1 thành!</li>
          </ul>
        </div>
      `;
      return;
    }

    if (!this.govSelectedCityId || !myCities.some((c) => c.id === this.govSelectedCityId)) {
      this.govSelectedCityId = myCities[0].id;
    }
    const city = GameEngine.getCity(this.govSelectedCityId);
    const generals = GameEngine.getPlayerGenerals().filter((g) => GameEngine.getAge(g) >= 16);

    container.innerHTML = `
      <div class="filter-strip">
        <strong>Chọn Thành Quản Lý (${myCities.length} thành):</strong>
        <select id="sel-gov-city" class="ink-select">
          ${myCities.map((c) => `<option value="${c.id}" ${c.id === city.id ? "selected" : ""}>${this.esc(c.name)} (${GameEngine.getProvinceMeta(c.province).name}) — Dân tâm ${c.publicOrder}</option>`).join("")}
        </select>

        <div style="margin-left:auto;display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <span style="font-size:12px;color:var(--border-gold)">Ủy Nhiệm Toàn Quốc (${myCities.length} thành):</span>
          <button type="button" class="btn-ink btn-xs" data-batch-auto="economy">🌾 Ưu Tiên Kinh Tế</button>
          <button type="button" class="btn-ink btn-xs" data-batch-auto="military">⚔️ Ưu Tiên Quân Sự</button>
          <button type="button" class="btn-jade btn-xs" data-batch-auto="balanced">⚖️ Cân Bằng</button>
          <button type="button" class="btn-ink btn-xs" data-batch-auto="off">Tắt Auto</button>
        </div>
      </div>

      <div class="cards-grid" style="margin-bottom:16px">
        <div class="ink-card">
          <h4>🏛️ Phủ Thái Thú — ${this.esc(city.name)}</h4>
          <div class="form-group">
            <label>Bổ nhiệm Thái Thú (Chính trị cao giảm phí xây & tăng sản lượng):</label>
            <select id="sel-assign-gov" class="ink-select">
              <option value="">-- Không bổ nhiệm --</option>
              ${generals.map((g) => `<option value="${g.id}" ${city.governorId === g.id ? "selected" : ""}>${this.esc(g.name)} (Chính ${g.pol} • Thống ${g.lead} • Trung ${g.loyalty})</option>`).join("")}
            </select>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label>Thuế Suất Thành Trì:</label>
              <select id="sel-city-tax" class="ink-select">
                <option value="low" ${city.taxRate === "low" ? "selected" : ""}>Thấp (+2 Dân tâm/tháng)</option>
                <option value="normal" ${city.taxRate === "normal" ? "selected" : ""}>Trung Bình (Chuẩn)</option>
                <option value="high" ${city.taxRate === "high" ? "selected" : ""}>Cao (+45% Vàng, -3 Dân tâm)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Ủy Nhiệm Thái Thú (Auto-Manage):</label>
              <select id="sel-city-auto" class="ink-select">
                <option value="off" ${city.autoMode === "off" ? "selected" : ""}>Thủ Công (Tắt)</option>
                <option value="economy" ${city.autoMode === "economy" ? "selected" : ""}>Ưu Tiên Kinh Tế</option>
                <option value="military" ${city.autoMode === "military" ? "selected" : ""}>Ưu Tiên Quân Sự</option>
                <option value="balanced" ${city.autoMode === "balanced" ? "selected" : ""}>Phát Triển Cân Bằng</option>
              </select>
            </div>
          </div>
          <div class="card-footer-btns">
            <button type="button" class="btn-jade btn-sm" id="btn-gov-patrol">🛡️ Tuần Tra Trị An (-60 Vàng)</button>
            <button type="button" class="btn-gold btn-sm" id="btn-gov-relief">🍚 Mở Kho Cứu Tế (-250 Lương)</button>
          </div>
        </div>

        <div class="ink-card">
          <h4>📊 Thống Kê Thành ${this.esc(city.name)}</h4>
          <div class="stat-grid-2">
            <div class="mini-stat"><span>Dân số</span><strong>${city.population.toLocaleString("vi-VN")}</strong></div>
            <div class="mini-stat"><span>Dân tâm</span><strong>${city.publicOrder}/100</strong></div>
            <div class="mini-stat"><span>Trị an</span><strong>${city.security}/100</strong></div>
            <div class="mini-stat"><span>Phòng thủ</span><strong>${city.defense}/${city.maxDefense}</strong></div>
            <div class="mini-stat"><span>Đồn trú</span><strong>${GameEngine.getTotalUnits(city.units).toLocaleString("vi-VN")}</strong></div>
            <div class="mini-stat"><span>Cấp thành</span><strong>Cấp ${city.tier}${city.isPass ? " (Ải)" : ""}</strong></div>
          </div>
        </div>
      </div>

      <h3 class="panel-heading" style="margin-bottom:10px"><span>🏗️</span> Nâng Cấp 6 Công Trình Trọng Yếu Tại ${this.esc(city.name)}</h3>
      <div class="cards-grid">
        ${Object.values(BUILDINGS_META)
          .map((bm) => {
            const lv = city.buildings[bm.id] || 1;
            const gov = GameEngine.getChar(city.governorId) || GameEngine.getPlayer();
            const disc = Math.min(0.28, GameEngine.getEffectiveStats(gov).pol * 0.0022);
            const nextCost = Math.round(bm.baseCost * (1 + lv * 0.55) * (1 - disc));
            return `
            <div class="ink-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong style="font-size:15px;color:var(--border-gold)">${bm.icon} ${bm.name}</strong>
                <span class="origin-badge gold">Cấp ${lv} / 10</span>
              </div>
              <p style="margin:0;font-size:12px;color:var(--text-muted)">${bm.desc}</p>
              <div class="card-footer-btns">
                ${
                  lv < 10
                    ? `<button type="button" class="btn-gold btn-sm" data-up-b="${bm.id}">⬆️ Nâng Lên Cấp ${lv + 1} (${nextCost} Vàng)</button>`
                    : `<span class="origin-badge jade">Đã Đạt Đỉnh Cấp</span>`
                }
              </div>
            </div>
          `;
          })
          .join("")}
      </div>
    `;

    container.querySelector("#sel-gov-city").addEventListener("change", (e) => {
      this.govSelectedCityId = e.target.value;
      this.renderGovernancePage(container);
    });
    container.querySelector("#sel-assign-gov").addEventListener("change", (e) => {
      const r = GameEngine.assignGovernor(city.id, e.target.value);
      this.toast(r.msg, r.ok ? "jade" : "crimson");
      this.refreshAll();
    });
    container.querySelector("#sel-city-tax").addEventListener("change", (e) => {
      const r = GameEngine.setCityTax(city.id, e.target.value);
      this.toast(r.msg, "gold");
      this.refreshAll();
    });
    container.querySelector("#sel-city-auto").addEventListener("change", (e) => {
      const r = GameEngine.setCityAutoMode(city.id, e.target.value);
      this.toast(r.msg, "jade");
      this.refreshAll();
    });
    container.querySelector("#btn-gov-patrol").addEventListener("click", () => {
      const r = GameEngine.patrolCity(city.id);
      SoundEngine.playClick();
      this.toast(r.msg, r.ok ? "jade" : "crimson");
      this.refreshAll();
    });
    container.querySelector("#btn-gov-relief").addEventListener("click", () => {
      const r = GameEngine.reliefCity(city.id);
      SoundEngine.playCoin();
      this.toast(r.msg, r.ok ? "jade" : "crimson");
      this.refreshAll();
    });
    container.querySelectorAll("[data-up-b]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.upgradeBuilding(city.id, btn.dataset.upB);
        if (r.ok) SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });
    container.querySelectorAll("[data-batch-auto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.setBatchAutoMode(btn.dataset.batchAuto);
        SoundEngine.playCourtBell();
        this.toast(r.msg, "jade");
        this.refreshAll();
      });
    });
  }

  /* ---------------- SUBPAGE 3: CHIÊU MỘ TƯỚNG LĨNH (4 TAB + TƯỚNG DƯỚI TRƯỚNG) ---------------- */
};
