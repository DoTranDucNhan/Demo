/* ==========================================================================
   THIÊN THƯ THẦN QUYỀN — MENU ADMIN & SANDBOX (ui_sandbox.js)
   Bao gồm: Chỉnh Tài nguyên, Bảo vật, 144 Thành trì, 105+ Danh tướng,
   Tạo tướng mới, Nhảy thời gian / Giai đoạn & 6 Chế độ Bất tử (God-Mode).
   ========================================================================== */

(function initSandboxModule() {
  const origSpendGold = GameEngine.spendGold.bind(GameEngine);
  const origSpendFood = GameEngine.spendFood.bind(GameEngine);
  const origWandererQuest = GameEngine.doWandererQuest.bind(GameEngine);
  const origVassalMission = GameEngine.doVassalMission.bind(GameEngine);
  const origRecruitGeneral = GameEngine.recruitGeneral.bind(GameEngine);
  const origTickEconomy = GameEngine.tickCitiesAndEconomy.bind(GameEngine);
  const origTickNewYear = GameEngine.tickNewYearAgingAndSpawns.bind(GameEngine);
  const origTickAI = GameEngine.tickAIWarlords.bind(GameEngine);

  Object.assign(GameEngine, {
    getSandboxFlags() {
      if (!this.state) return {};
      if (!this.state.sandbox) {
        this.state.sandbox = {
          infiniteGoldFood: false,
          unlimitedActions: false,
          hundredLoyaltyOrder: false,
          immortalPlayer: false,
          instantRecruit: false,
          freezeAI: false
        };
      }
      return this.state.sandbox;
    },

    hasAnySandboxToggle() {
      const sb = this.getSandboxFlags();
      return Object.values(sb).some(Boolean);
    },

    ensurePlayerFactionForSandbox(capitalId) {
      const cap = capitalId || this.state.playerLoc || "lac_duong";
      if (this.state.playerFactionId !== "player_faction" || !this.state.factions.player_faction) {
        const p = this.getPlayer();
        const sName = p?.surname || p?.name?.split(" ")[0] || "Đại Hán";
        this.establishPlayerFaction(cap, `Đại ${sName}`, sName.slice(0, 4).toUpperCase(), "#b91c1c");
      }
      return this.state.factions.player_faction;
    },

    spendGold(amount) {
      if (this.getSandboxFlags().infiniteGoldFood) return;
      origSpendGold(amount);
    },

    spendFood(amount) {
      if (this.getSandboxFlags().infiniteGoldFood) return;
      origSpendFood(amount);
    },

    doWandererQuest(questId) {
      if (this.getSandboxFlags().unlimitedActions) this.state.monthlyActionsLeft = 99;
      const r = origWandererQuest(questId);
      if (this.getSandboxFlags().unlimitedActions) this.state.monthlyActionsLeft = 99;
      return r;
    },

    doVassalMission() {
      if (this.getSandboxFlags().unlimitedActions) this.state.monthlyActionsLeft = 99;
      const r = origVassalMission();
      if (this.getSandboxFlags().unlimitedActions) this.state.monthlyActionsLeft = 99;
      return r;
    },

    recruitGeneral(targetId, envoyId = null) {
      if (this.getSandboxFlags().instantRecruit) {
        const t = this.getChar(targetId);
        if (t && t.id !== this.state.playerId) {
          return this.sandboxSummonGeneral(targetId);
        }
      }
      return origRecruitGeneral(targetId, envoyId);
    },

    tickCitiesAndEconomy() {
      origTickEconomy();
      this.applySandboxPassiveEffects();
    },

    tickNewYearAgingAndSpawns() {
      if (this.getSandboxFlags().immortalPlayer) {
        for (const g of this.getPlayerGenerals(true)) {
          g.health = 100;
          g.wounded = false;
          const age = this.getAge(g) + 1;
          if (age >= g.lifespan - 5) g.lifespan = age + 20;
        }
      }
      origTickNewYear();
      this.applySandboxPassiveEffects();
    },

    tickAIWarlords() {
      if (this.getSandboxFlags().freezeAI) return;
      origTickAI();
    },

    applySandboxPassiveEffects() {
      if (!this.state) return;
      const sb = this.getSandboxFlags();
      if (sb.infiniteGoldFood) {
        this.state.resources.gold = Math.max(this.state.resources.gold, 999999);
        this.state.resources.food = Math.max(this.state.resources.food, 999999);
        if (this.state.factions.player_faction) {
          this.state.factions.player_faction.gold = Math.max(this.state.factions.player_faction.gold, 999999);
          this.state.factions.player_faction.food = Math.max(this.state.factions.player_faction.food, 999999);
        }
      }
      if (sb.unlimitedActions) {
        this.state.monthlyActionsLeft = 99;
      }
      if (sb.hundredLoyaltyOrder) {
        for (const c of this.getPlayerCities()) {
          c.publicOrder = 100;
          c.security = 100;
        }
        for (const g of this.getPlayerGenerals(true)) {
          g.loyalty = 100;
        }
      }
      if (sb.immortalPlayer) {
        for (const g of this.getPlayerGenerals(true)) {
          g.health = 100;
          g.wounded = false;
          const age = this.getAge(g);
          if (age >= g.lifespan - 5) g.lifespan = age + 20;
        }
      }
    },

    sandboxSetCityOwner(cityId, newOwnerId) {
      const city = this.getCity(cityId);
      if (!city) return { ok: false, msg: "Thành không tồn tại." };
      const oldOwner = city.owner;
      if (newOwnerId === "player_faction") {
        this.ensurePlayerFactionForSandbox(cityId);
      }
      if (city.governorId) {
        const oldGov = this.getChar(city.governorId);
        if (oldGov && oldGov.faction !== newOwnerId) city.governorId = null;
      }
      if (city.viceGovernorId) {
        const oldVice = this.getChar(city.viceGovernorId);
        if (oldVice && oldVice.faction !== newOwnerId) city.viceGovernorId = null;
      }
      city.owner = newOwnerId;
      city.publicOrder = Math.max(80, city.publicOrder);
      this.normalizeCityNavalUnits(city);
      if (oldOwner && oldOwner !== newOwnerId) {
        this.relocateFactionCapitalIfLost(oldOwner);
        this.checkFactionElimination(oldOwner, newOwnerId);
      }
      if (this.state.factions[newOwnerId]) this.state.factions[newOwnerId].alive = true;
      this.updatePlayerTitle();
      return { ok: true, msg: `Đã chuyển chủ sở hữu ${city.name} sang ${this.state.factions[newOwnerId]?.name || newOwnerId}!` };
    },

    sandboxMaxCity(cityId) {
      const city = this.getCity(cityId);
      if (!city) return { ok: false, msg: "Thành không hợp lệ." };
      for (const bk of Object.keys(BUILDINGS_META)) {
        city.buildings[bk] = 10;
      }
      city.maxDefense = 2000;
      city.defense = 2000;
      city.publicOrder = 100;
      city.security = 100;
      return { ok: true, msg: `🌟 Đã nâng tối đa 6 công trình Cấp 10, Tường thành 2000 & 100% Dân tâm cho ${city.name}!` };
    },

    sandboxSummonGeneral(charId) {
      const ch = this.getChar(charId);
      if (!ch) return { ok: false, msg: "Nhân vật không tồn tại." };
      for (const c of Object.values(this.state.cities)) {
        if (c.governorId === ch.id && c.owner !== "player_faction") c.governorId = null;
        if (c.viceGovernorId === ch.id && c.owner !== "player_faction") c.viceGovernorId = null;
      }
      ch.appeared = true;
      ch.alive = true;
      ch.deathYear = null;
      ch.deathCause = null;
      ch.isPrisonerOf = null;
      ch.wounded = false;
      ch.health = 100;
      ch.loyalty = 100;
      ch.intimacy = 100;
      ch.visitCount = ch.difficulty || 1;
      ch.courtTitle = null;
      ch.faction = this.state.playerFactionId === "player_faction" ? "player_faction" : "player_retinue";
      ch.cityId = this.state.playerLoc || "lac_duong";
      this.addChronicle("hero", `⚡ Thiên Thư triệu hồi: Danh nhân ${ch.name} (${ch.courtesy}) quy tụ dưới trướng!`);
      return { ok: true, msg: `⚡ ${ch.name} (${ch.courtesy}) đã xuất thế và gia nhập phe ngài với 100 Trung thành!` };
    },

    sandboxSpawnHeir(adult = true) {
      const p = this.getPlayer();
      const gender = Math.random() < 0.55 ? "M" : "F";
      const surname = p.surname || p.name.split(" ")[0] || "Lý";
      const given = this.pick(gender === "M" ? NAME_POOL.maleGiven : NAME_POOL.femaleGiven);
      const courtesy = this.pick(gender === "M" ? NAME_POOL.maleCourtesy : NAME_POOL.femaleCourtesy);
      const cid = `sb_heir_${Date.now().toString(36).slice(-4)}_${this.randInt(10, 99)}`;
      const spouseId = p.spouses[0] || null;
      const bYear = adult ? this.state.year - 16 : this.state.year;

      this.state.characters[cid] = {
        id: cid,
        name: `${surname} ${given}`,
        surname,
        courtesy,
        gender,
        role: gender === "M" ? "war" : "scholar",
        birthYear: bYear,
        appearYear: bYear,
        lifespan: 82,
        appeared: true,
        alive: true,
        deathYear: null,
        deathCause: null,
        province: p.province,
        cityId: p.cityId,
        faction: this.state.playerFactionId || "player_retinue",
        isPrisonerOf: null,
        quality: "legendary",
        difficulty: 1,
        visitCount: 1,
        intimacy: 100,
        war: this.randInt(86, 98),
        int: this.randInt(86, 98),
        pol: this.randInt(84, 96),
        lead: this.randInt(88, 99),
        cha: this.randInt(88, 98),
        loyalty: 100,
        health: 100,
        wounded: false,
        equipped: { weapon: null, horse: null, book: null },
        skill: { name: "Thiên Mệnh Kỳ Tài", desc: "Kỳ tài văn võ song toàn mang mệnh chân long." },
        bio: `Hậu duệ kiệt xuất của ${p.name}, tư chất thông thiên bẩm sinh.`,
        courtTitle: gender === "M" ? "Hoàng Thái Tử" : "Trưởng Công Chúa",
        fatherId: p.gender === "M" ? p.id : spouseId,
        motherId: p.gender === "F" ? p.id : spouseId,
        spouses: [],
        consortRank: null,
        children: [],
        swornIds: [],
        mentorId: null,
        pregnantMonths: 0,
        pregnantFatherId: null,
        pregnantGeneBonus: 0
      };
      p.children.push(cid);
      if (spouseId && this.getChar(spouseId)) this.getChar(spouseId).children.push(cid);
      this.state.crownPrinceId = cid;
      return { ok: true, child: this.state.characters[cid] };
    }
  });
})();

/* ---------------- GIAO DIỆN MODAL ADMIN & SANDBOX (5 PHÂN KHU) ---------------- */
Object.assign(GameUI, {
  sandboxTab: "resources",
  sandboxCityId: null,
  sandboxCharId: null,
  sandboxCharSearch: "",

  syncSandboxHudBadge() {
    const btn = document.getElementById("btn-open-sandbox");
    if (!btn || !GameEngine.state) return;
    const active = GameEngine.hasAnySandboxToggle();
    btn.classList.toggle("god-active", active);
    const lbl = btn.querySelector("span");
    if (lbl) lbl.textContent = active ? "GOD ON" : "ADMIN";
    else btn.textContent = active ? "⚡ GOD ON" : "⚡ ADMIN";
  },

  openSandboxModal(tab = null) {
    if (!GameEngine.state) return;
    if (tab) this.sandboxTab = tab;
    if (!this.sandboxCityId || !GameEngine.getCity(this.sandboxCityId)) {
      this.sandboxCityId = MapRenderer.selectedCityId || GameEngine.state.playerLoc || "lac_duong";
    }
    if (!this.sandboxCharId || !GameEngine.getChar(this.sandboxCharId)) {
      this.sandboxCharId = GameEngine.state.playerId;
    }

    const modal = document.getElementById("sandbox-modal");
    modal.classList.remove("hidden");
    this.renderSandboxBody();
  },

  renderSandboxBody() {
    const body = document.getElementById("sandbox-modal-body");
    if (!body || !GameEngine.state) return;

    const tabs = [
      { id: "resources", label: "💰 Tài Nguyên & Bảo Vật" },
      { id: "cities", label: "🏯 Thành Trì & 13 Châu" },
      { id: "characters", label: "🎎 Danh Tướng & Nhân Vật" },
      { id: "world", label: "👑 Thế Lực, Thời Gian & Sự Kiện" },
      { id: "cheats", label: "🛡️ Bất Tử / God-Mode" }
    ];

    const navHtml = tabs
      .map(
        (t) =>
          `<button type="button" class="sb-tab-btn ${this.sandboxTab === t.id ? "active" : ""}" data-sb-tab="${t.id}">${t.label}</button>`
      )
      .join("");

    let contentHtml = "";
    if (this.sandboxTab === "resources") contentHtml = this.buildSandboxResourcesTab();
    else if (this.sandboxTab === "cities") contentHtml = this.buildSandboxCitiesTab();
    else if (this.sandboxTab === "characters") contentHtml = this.buildSandboxCharsTab();
    else if (this.sandboxTab === "world") contentHtml = this.buildSandboxWorldTab();
    else contentHtml = this.buildSandboxCheatsTab();

    body.innerHTML = `<div class="sb-tabs">${navHtml}</div><div class="sb-pane">${contentHtml}</div>`;
    this.bindSandboxPaneEvents(body);
  },

  buildSandboxResourcesTab() {
    const st = GameEngine.state;
    const gold = GameEngine.getActiveGold();
    const food = GameEngine.getActiveFood();
    const treasureOpts = TREASURES_DATA.map((t) => `<option value="${t.id}">[${t.slot}] ${this.esc(t.name)} (${t.quality})</option>`).join(
      ""
    );

    return `
      <div class="sb-grid-2">
        <div class="sb-card">
          <h4>🪙 Ngân Lượng, Lương Thảo, Uy Danh & Khoa Kỹ</h4>
          <div class="sb-row">
            <span>Vàng hiện có: <strong style="color:#fde047">${gold.toLocaleString("en-US")}</strong></span>
            <div class="sb-btn-group">
              <button type="button" class="btn-gold btn-xs" data-sb-res="gold" data-amt="10000">+10,000</button>
              <button type="button" class="btn-gold btn-xs" data-sb-res="gold" data-amt="100000">+100,000</button>
              <button type="button" class="btn-wood-plaque btn-xs" data-sb-res="gold" data-amt="1000000">+1 Triệu</button>
            </div>
          </div>
          <div class="sb-row">
            <span>Lương thảo: <strong style="color:#86efac">${food.toLocaleString("en-US")}</strong></span>
            <div class="sb-btn-group">
              <button type="button" class="btn-jade btn-xs" data-sb-res="food" data-amt="20000">+20,000</button>
              <button type="button" class="btn-jade btn-xs" data-sb-res="food" data-amt="200000">+200,000</button>
              <button type="button" class="btn-wood-plaque btn-xs" data-sb-res="food" data-amt="1000000">+1 Triệu</button>
            </div>
          </div>
          <div class="sb-row">
            <span>Uy danh thiên hạ: <strong>${st.resources.prestige.toLocaleString("en-US")}</strong></span>
            <div class="sb-btn-group">
              <button type="button" class="btn-wood-plaque btn-xs" data-sb-res="prestige" data-amt="500">+500</button>
              <button type="button" class="btn-gold btn-xs" data-sb-res="prestige" data-amt="5000">+5,000</button>
            </div>
          </div>
          <div class="sb-row">
            <span>Điểm Khoa kỹ: <strong>${st.resources.techPoints.toLocaleString("en-US")}</strong></span>
            <div class="sb-btn-group">
              <button type="button" class="btn-wood-plaque btn-xs" data-sb-res="tech" data-amt="500">+500</button>
              <button type="button" class="btn-jade btn-xs" data-sb-res="tech" data-amt="5000">+5,000</button>
            </div>
          </div>
          <div class="sb-row">
            <span>Lượt hành động tháng: <strong>${st.monthlyActionsLeft}</strong></span>
            <button type="button" class="btn-wood-plaque btn-xs" data-sb-act="refill-ap">⚡ Hồi 20 Lượt Ngay</button>
          </div>
        </div>

        <div class="sb-card">
          <h4>🗡️ Quốc Bảo, Thần Binh, Chiến Mã & Khoa Kỹ</h4>
          <p style="margin:0;font-size:12px;color:var(--text-muted)">Đang giữ trong túi đồ: <strong>${st.resources.inventory.length}</strong> bảo vật • Đã mở <strong>${st.unlockedTechs.length}/${TECH_TREE_DATA.length}</strong> Khoa kỹ.</p>
          <div style="display:flex;gap:6px">
            <select id="sb-sel-treasure" class="ink-select">${treasureOpts}</select>
            <button type="button" class="btn-gold btn-sm" data-sb-act="add-one-treasure">+ Nhận</button>
          </div>
          <div class="sb-btn-group" style="margin-top:4px">
            <button type="button" class="btn-imperial btn-sm" data-sb-act="give-seal">🐉 Nhận Ngọc Tỷ Truyền Quốc</button>
            <button type="button" class="btn-gold btn-sm" data-sb-act="give-all-treasures">🎁 Nhận Trọn Bộ 28 Bảo Vật</button>
          </div>
          <div class="sb-btn-group" style="margin-top:4px">
            <button type="button" class="btn-jade btn-sm" data-sb-act="unlock-all-techs">🔬 Mở Toàn Bộ 16 Khoa Kỹ</button>
            <button type="button" class="btn-wood-plaque btn-sm" data-sb-act="add-retinue-army">🛡️ +5,000 Thân Binh Cá Nhân</button>
          </div>
        </div>
      </div>
    `;
  },

  buildSandboxCitiesTab() {
    const st = GameEngine.state;
    const city = GameEngine.getCity(this.sandboxCityId) || Object.values(st.cities)[0];
    const allCities = Object.values(st.cities).sort((a, b) => a.province.localeCompare(b.province) || a.tier - b.tier);
    const cityOpts = allCities
      .map((c) => {
        const pName = GameEngine.getProvinceMeta(c.province).name;
        const ownerName = st.factions[c.owner]?.name || c.owner;
        return `<option value="${c.id}" ${c.id === city.id ? "selected" : ""}>[${pName}] ${this.esc(c.name)} (Cấp ${c.tier} • ${this.esc(ownerName)})</option>`;
      })
      .join("");

    const facOpts = [
      `<option value="player_faction" ${city.owner === "player_faction" ? "selected" : ""}>🚩 Phe Người Chơi (${this.esc(st.factions.player_faction?.name || "Tự Lập Phe Mới")})</option>`,
      ...Object.values(st.factions)
        .filter((f) => f.id !== "player_faction")
        .map((f) => `<option value="${f.id}" ${city.owner === f.id ? "selected" : ""}>${this.esc(f.name)}</option>`)
    ].join("");

    const provOpts = PROVINCES_DATA.map(
      (p) => `<option value="${p.id}" ${p.id === city.province ? "selected" : ""}>${p.name} (${p.hanzi})</option>`
    ).join("");

    return `
      <div class="sb-grid-2">
        <div class="sb-card">
          <h4>🏰 Chỉnh Sửa Trực Tiếp Thành Trì / Quan Ải</h4>
          <label style="font-size:11.5px;color:var(--text-muted)">Chọn trong 144 Thành trì / Quan ải:</label>
          <select id="sb-sel-city" class="ink-select">${cityOpts}</select>

          <div style="display:flex;gap:6px;align-items:center">
            <select id="sb-sel-city-owner" class="ink-select">${facOpts}</select>
            <button type="button" class="btn-imperial btn-sm" data-sb-act="set-city-owner">Đổi Chủ</button>
          </div>

          <div class="sb-stat-inputs">
            <div class="sb-stat-field"><span>Dân số</span><input type="number" id="sb-city-pop" value="${city.population}" step="10000" /></div>
            <div class="sb-stat-field"><span>Bộ binh</span><input type="number" id="sb-u-inf" value="${city.units.infantry || 0}" step="1000" /></div>
            <div class="sb-stat-field"><span>Kỵ binh</span><input type="number" id="sb-u-cav" value="${city.units.cavalry || 0}" step="1000" /></div>
            <div class="sb-stat-field"><span>Cung thủ</span><input type="number" id="sb-u-arc" value="${city.units.archer || 0}" step="1000" /></div>
            <div class="sb-stat-field"><span>Thủy quân</span><input type="number" id="sb-u-nav" value="${city.units.navy || 0}" step="500" /></div>
            <div class="sb-stat-field"><span>Công thành</span><input type="number" id="sb-u-sie" value="${city.units.siege || 0}" step="200" /></div>
          </div>

          <div class="sb-btn-group">
            <button type="button" class="btn-gold btn-sm" data-sb-act="save-city-nums">💾 Lưu Quân Số & Dân Số</button>
            <button type="button" class="btn-jade btn-sm" data-sb-act="max-this-city">🌟 Max Cấp 10 Công Trình & 100% Dân Tâm</button>
            <button type="button" class="btn-wood-plaque btn-sm" data-sb-act="teleport-city">🐎 Dịch Chuyển Tới Thành Này</button>
          </div>
        </div>

        <div class="sb-card">
          <h4>🗺️ Đại Quyền Bản Đồ 13 Châu</h4>
          <label style="font-size:11.5px;color:var(--text-muted)">Thu phục nhanh trọn vẹn 1 Châu về Phe Ta:</label>
          <div style="display:flex;gap:6px">
            <select id="sb-sel-prov" class="ink-select">${provOpts}</select>
            <button type="button" class="btn-gold btn-sm" data-sb-act="capture-province">🚩 Chiếm Châu Này</button>
          </div>

          <div class="sb-btn-group" style="margin-top:6px">
            <button type="button" class="btn-jade btn-sm" data-sb-act="max-all-my-cities">🏯 Max Mọi Thành Của Phe Ta</button>
            <button type="button" class="btn-wood-plaque btn-sm" data-sb-act="reveal-fog">👁️ Mở Sương Mù Do Thám Toàn Bản Đồ</button>
          </div>

          <div style="border-top:1px solid var(--border-gold-subtle);padding-top:10px;margin-top:auto">
            <button type="button" class="btn-imperial" style="width:100%" data-sb-act="unify-all-13">
              🐉 THỐNG NHẤT TỨC THÌ TOÀN BỘ 13 CHÂU (144 THÀNH TRÌ)
            </button>
          </div>
        </div>
      </div>
    `;
  },

  buildSandboxCharsTab() {
    const st = GameEngine.state;
    const q = this.sandboxCharSearch.trim().toLowerCase();
    const chars = Object.values(st.characters)
      .filter((c) => !q || c.name.toLowerCase().includes(q) || (c.courtesy || "").toLowerCase().includes(q))
      .sort((a, b) => (a.id === st.playerId ? -1 : b.id === st.playerId ? 1 : b.war + b.int - (a.war + a.int)));

    const cur = GameEngine.getChar(this.sandboxCharId) || chars[0] || GameEngine.getPlayer();
    const charOpts = chars
      .map((c) => {
        const stTag = !c.alive
          ? "Đã mất"
          : !c.appeared
            ? `Chưa xuất (${c.appearYear})`
            : c.faction
              ? st.factions[c.faction]?.name || "Phe Ta"
              : "Tại dã";
        return `<option value="${c.id}" ${c.id === cur.id ? "selected" : ""}>${this.esc(c.name)} (${this.esc(c.courtesy)}) — ${stTag}</option>`;
      })
      .join("");

    return `
      <div class="sb-grid-2">
        <div class="sb-card">
          <h4>⚡ Triệu Hồi & Chỉnh Chỉ Số Danh Nhân</h4>
          <div style="display:flex;gap:6px">
            <input type="text" id="sb-char-filter" value="${this.esc(this.sandboxCharSearch)}" placeholder="🔍 Lọc tên danh tướng (VD: Lữ Bố, Gia Cát, Triệu Vân)..." />
          </div>
          <select id="sb-sel-char" class="ink-select">${charOpts}</select>

          <div class="sb-stat-inputs">
            <div class="sb-stat-field"><span>Võ lực</span><input type="number" id="sb-c-war" min="1" max="120" value="${cur.war}" /></div>
            <div class="sb-stat-field"><span>Trí tuệ</span><input type="number" id="sb-c-int" min="1" max="120" value="${cur.int}" /></div>
            <div class="sb-stat-field"><span>Chính trị</span><input type="number" id="sb-c-pol" min="1" max="120" value="${cur.pol}" /></div>
            <div class="sb-stat-field"><span>Thống soái</span><input type="number" id="sb-c-lead" min="1" max="120" value="${cur.lead}" /></div>
            <div class="sb-stat-field"><span>Mị lực</span><input type="number" id="sb-c-cha" min="1" max="120" value="${cur.cha}" /></div>
            <div class="sb-stat-field"><span>Thọ mệnh</span><input type="number" id="sb-c-life" min="25" max="150" value="${cur.lifespan}" /></div>
          </div>

          <div class="sb-btn-group">
            <button type="button" class="btn-gold btn-xs" data-sb-act="save-char-stats">💾 Lưu Chỉ Số</button>
            <button type="button" class="btn-jade btn-xs" data-sb-act="god-char-100">🌟 Thần Tướng (Tất cả 100)</button>
            <button type="button" class="btn-wood-plaque btn-xs" data-sb-act="heal-revive-char">💚 Hồi Sinh / Khỏe 100%</button>
          </div>

          <div class="sb-btn-group">
            <button type="button" class="btn-imperial btn-xs" data-sb-act="summon-char" ${cur.id === st.playerId ? "disabled" : ""}>⚡ Triệu Hồi Gia Nhập Phe Ta</button>
            <button type="button" class="btn-wood-plaque btn-xs" data-sb-act="instant-marry" ${cur.id === st.playerId ? "disabled" : ""}>💍 Kết Hôn Ngay</button>
            <button type="button" class="btn-wood-plaque btn-xs" data-sb-act="instant-sworn" ${cur.id === st.playerId ? "disabled" : ""}>🍑 Kết Nghĩa Ngay</button>
          </div>
        </div>

        <div class="sb-card">
          <h4>🎎 Triệu Hồi Hàng Loạt, Sinh Con & Tạo Thần Tướng</h4>
          <div class="sb-btn-group">
            <button type="button" class="btn-gold btn-sm" data-sb-act="summon-legendaries">🌟 Triệu Hồi Mọi Tướng Huyền Thoại</button>
            <button type="button" class="btn-jade btn-sm" data-sb-act="summon-all-105">🎎 Triệu Hồi Toàn Bộ 105 Danh Tướng</button>
          </div>
          <div class="sb-btn-group">
            <button type="button" class="btn-wood-plaque btn-sm" data-sb-act="spawn-baby">👶 Sinh Con (0 tuổi)</button>
            <button type="button" class="btn-gold btn-sm" data-sb-act="spawn-adult-heir">👑 Sinh Kỳ Tài Kế Vị (16 tuổi)</button>
            <button type="button" class="btn-imperial btn-sm" data-sb-act="test-inheritance">🕯️ Mở Truyền Ngôi Đời Kế</button>
          </div>

          <div style="border-top:1px solid var(--border-gold-subtle);padding-top:8px;display:flex;flex-direction:column;gap:6px">
            <strong style="font-size:12px;color:var(--border-gold)">✨ Tạo Danh Tướng Tùy Chỉnh Mới:</strong>
            <div class="form-row-2">
              <input type="text" id="sb-new-name" placeholder="Họ Tên (VD: Hàn Tín)" value="Độc Cô Cầu Bại" />
              <input type="text" id="sb-new-courtesy" placeholder="Biểu Tự" value="Vô Địch" />
            </div>
            <div class="form-row-2">
              <select id="sb-new-gender" class="ink-select">
                <option value="M">Nam Thần Tướng</option>
                <option value="F">Nữ Tuyệt Sắc</option>
              </select>
              <button type="button" class="btn-jade btn-sm" data-sb-act="create-custom-hero">➕ Tạo & Đưa Vào Phe Ta</button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  buildSandboxWorldTab() {
    const st = GameEngine.state;
    const aiFacs = Object.values(st.factions).filter((f) => f.id !== "player_faction" && f.id !== "han_trieu" && f.alive);
    const aiOpts = aiFacs.map((f) => `<option value="${f.id}">${this.esc(f.name)}</option>`).join("");
    const evOpts = HISTORICAL_EVENTS_DATA.map((e) => `<option value="${e.id}">[${e.year}] ${this.esc(e.title)}</option>`).join("");

    return `
      <div class="sb-grid-2">
        <div class="sb-card">
          <h4>👑 Nhảy Giai Đoạn Đế Nghiệp & Dòng Thời Gian</h4>
          <div class="sb-btn-group">
            <button type="button" class="btn-wood-plaque btn-sm" data-sb-act="jump-warlord">🚩 Lập Thế Lực Chư Hầu Ngay</button>
            <button type="button" class="btn-gold btn-sm" data-sb-act="jump-king">👑 Sắc Phong Xưng Vương Ngay</button>
            <button type="button" class="btn-imperial btn-sm" data-sb-act="jump-emperor">🐉 Đăng Cơ Hoàng Đế Ngay</button>
          </div>

          <div style="border-top:1px solid var(--border-gold-subtle);padding-top:8px">
            <label style="font-size:11.5px;color:var(--text-muted)">Đặt Năm / Tháng hoặc Tua nhanh lịch sử:</label>
            <div style="display:flex;gap:6px;margin-top:4px">
              <input type="number" id="sb-inp-year" min="189" max="280" value="${st.year}" style="width:95px" />
              <input type="number" id="sb-inp-month" min="1" max="12" value="${st.month}" style="width:75px" />
              <button type="button" class="btn-gold btn-sm" data-sb-act="set-date">⏳ Đặt Thời Gian</button>
              <button type="button" class="btn-wood-plaque btn-sm" data-sb-act="skip-1-year">⏩ Qua 1 Năm</button>
            </div>
          </div>

          ${
            st.activeBattle && !st.activeBattle.finished
              ? `<button type="button" class="btn-imperial" data-sb-act="instant-win-battle">⚔️ TOÀN THẮNG NGAY TRẬN CHIẾN ĐANG DIỄN RA!</button>`
              : ""
          }
        </div>

        <div class="sb-card">
          <h4>📜 Thao Túng Chư Hầu AI & Sự Kiện Lịch Sử</h4>
          <label style="font-size:11.5px;color:var(--text-muted)">Chọn Thế lực Chư hầu AI:</label>
          <select id="sb-sel-aifac" class="ink-select">${aiOpts || `<option value="">Không còn AI chư hầu</option>`}</select>
          <div class="sb-btn-group">
            <button type="button" class="btn-jade btn-xs" data-sb-act="ally-ai">🤝 Quan Hệ +100 & Liên Minh</button>
            <button type="button" class="btn-gold btn-xs" data-sb-act="annex-ai">🚩 Sáp Nhập Toàn Bộ Phe Này</button>
            <button type="button" class="btn-wood-plaque btn-xs" data-sb-act="buff-ai">💰 Buff AI +30,000 Quân/Lương</button>
          </div>

          <div style="border-top:1px solid var(--border-gold-subtle);padding-top:8px;margin-top:4px">
            <label style="font-size:11.5px;color:var(--text-muted)">Kích hoạt ngay Sự kiện Lịch sử Tam Quốc:</label>
            <div style="display:flex;gap:6px;margin-top:4px">
              <select id="sb-sel-event" class="ink-select">${evOpts}</select>
              <button type="button" class="btn-imperial btn-sm" data-sb-act="trigger-hist-event">📜 Phát Sự Kiện</button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  buildSandboxCheatsTab() {
    const sb = GameEngine.getSandboxFlags();
    const items = [
      {
        key: "infiniteGoldFood",
        title: "🪙 Vô Hạn Quốc Khố & Lương Thảo (999,999+)",
        desc: "Mọi chi tiêu Vàng & Lương đều miễn phí, quân đội không bao giờ thiếu lương đào ngũ."
      },
      {
        key: "unlimitedActions",
        title: "⚡ Vô Hạn Lượt Hành Động Hàng Tháng",
        desc: "Làm nhiệm vụ Quan phủ, Quân vụ thuộc hạ không giới hạn số lần trong tháng."
      },
      {
        key: "hundredLoyaltyOrder",
        title: "🏮 Tuyệt Đối Trung Thành & 100% Dân Tâm",
        desc: "Toàn bộ thành trì phe ta luôn giữ 100% Dân tâm/Trị an, tướng lĩnh 100 Trung thành không phản bội."
      },
      {
        key: "immortalPlayer",
        title: "🐉 Trường Sinh Bất Lão (Nhân Vật Chính & Tướng Phe Ta)",
        desc: "Tự động miễn nhiễm trọng thương/bệnh tật và gia hạn thọ mệnh không bao giờ qua đời vì tuổi già."
      },
      {
        key: "instantRecruit",
        title: "🎎 Chiêu Hiền Bách Phát Bách Trúng",
        desc: "Mời bất kỳ danh tướng tại dã nào cũng lập tức quy thuận ngay lần đầu (bỏ qua Tam Cố Thảo Lư)."
      },
      {
        key: "freezeAI",
        title: "🕊️ Đóng Băng AI Chư Hầu Tiến Công",
        desc: "Tạm dừng các cuộc hành quân đánh chiếm của AI để thoải mái xây dựng giang sơn."
      }
    ];

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span style="font-size:12.5px;color:var(--text-muted)">Bấm vào từng thẻ để Bật / Tắt tự động (được lưu kèm trong File Save):</span>
        <div class="sb-btn-group">
          <button type="button" class="btn-gold btn-xs" data-sb-act="enable-all-god">⚡ Bật Tất Cả God-Mode</button>
          <button type="button" class="btn-wood-plaque btn-xs" data-sb-act="disable-all-god">Tắt Tất Cả</button>
        </div>
      </div>
      <div class="sb-grid-2">
        ${items
          .map(
            (it) => `
          <div class="sb-toggle-card ${sb[it.key] ? "enabled" : ""}" data-sb-toggle="${it.key}">
            <div>
              <strong style="color:var(--text-ivory);font-size:13.5px">${it.title}</strong>
              <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px">${it.desc}</div>
            </div>
            <span class="sb-switch-pill">${sb[it.key] ? "ĐANG BẬT" : "ĐANG TẮT"}</span>
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }
});

/* ---------------- XỬ LÝ SỰ KIỆN TƯƠNG TÁC TRONG MENU SANDBOX ---------------- */
Object.assign(GameUI, {
  bindSandboxPaneEvents(body) {
    const st = GameEngine.state;

    body.querySelectorAll("[data-sb-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundEngine.playClick();
        this.sandboxTab = btn.dataset.sbTab;
        this.renderSandboxBody();
      });
    });

    // Cộng tài nguyên nhanh
    body.querySelectorAll("[data-sb-res]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.dataset.sbRes;
        const amt = Number(btn.dataset.amt) || 0;
        if (type === "gold") GameEngine.addGold(amt);
        else if (type === "food") GameEngine.addFood(amt);
        else if (type === "prestige") st.resources.prestige += amt;
        else if (type === "tech") st.resources.techPoints += amt;
        SoundEngine.playCoin();
        this.toast(`⚡ Sandbox: Đã cộng +${amt.toLocaleString("en-US")}!`, "gold");
        this.refreshAll();
        this.renderSandboxBody();
      });
    });

    // Chọn thành trong tab Thành trì
    const selCity = body.querySelector("#sb-sel-city");
    if (selCity) {
      selCity.addEventListener("change", () => {
        this.sandboxCityId = selCity.value;
        MapRenderer.selectCity(this.sandboxCityId, true);
        this.renderSandboxBody();
      });
    }

    // Lọc & chọn nhân vật trong tab Danh tướng
    const charFilter = body.querySelector("#sb-char-filter");
    if (charFilter) {
      charFilter.addEventListener("input", () => {
        this.sandboxCharSearch = charFilter.value;
        const pos = charFilter.selectionStart;
        this.renderSandboxBody();
        const nextInp = body.querySelector("#sb-char-filter");
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    const selChar = body.querySelector("#sb-sel-char");
    if (selChar) {
      selChar.addEventListener("change", () => {
        this.sandboxCharId = selChar.value;
        this.renderSandboxBody();
      });
    }

    // Công tắc God-Mode
    body.querySelectorAll("[data-sb-toggle]").forEach((card) => {
      card.addEventListener("click", () => {
        const key = card.dataset.sbToggle;
        const sb = GameEngine.getSandboxFlags();
        sb[key] = !sb[key];
        GameEngine.applySandboxPassiveEffects();
        SoundEngine.playCourtBell();
        this.syncSandboxHudBadge();
        this.refreshAll();
        this.renderSandboxBody();
      });
    });

    // Các nút hành động Sandbox [data-sb-act]
    body.querySelectorAll("[data-sb-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.sbAct;
        this.handleSandboxAction(act, body);
      });
    });
  },

  handleSandboxAction(act, body) {
    const st = GameEngine.state;
    const p = GameEngine.getPlayer();

    if (act === "refill-ap") {
      st.monthlyActionsLeft = 20;
      this.toast("⚡ Đã hồi 20 lượt hành động tháng!", "jade");
    } else if (act === "add-one-treasure") {
      const tid = body.querySelector("#sb-sel-treasure")?.value;
      const meta = GameEngine.getTreasureMeta(tid);
      if (meta) {
        st.resources.inventory.push(tid);
        if (tid === "ngoc_ty") st.imperialSealOwnerFaction = "player_faction";
        SoundEngine.playCoin();
        this.toast(`⚡ Đã nhận bảo vật "${meta.name}" vào túi đồ!`, "gold");
      }
    } else if (act === "give-seal") {
      if (!st.resources.inventory.includes("ngoc_ty")) st.resources.inventory.push("ngoc_ty");
      st.imperialSealOwnerFaction = "player_faction";
      SoundEngine.playCourtBell();
      this.toast("🐉 Đã nhận Quốc Bảo: Ngọc Tỷ Truyền Quốc!", "gold");
    } else if (act === "give-all-treasures") {
      for (const t of TREASURES_DATA) {
        if (!st.resources.inventory.includes(t.id)) st.resources.inventory.push(t.id);
      }
      st.imperialSealOwnerFaction = "player_faction";
      SoundEngine.playCoin();
      this.toast("🎁 Đã nhận trọn bộ 28 Bảo vật, Thần binh, Chiến mã & Linh dược!", "gold");
    } else if (act === "unlock-all-techs") {
      for (const t of TECH_TREE_DATA) {
        if (!st.unlockedTechs.includes(t.id)) st.unlockedTechs.push(t.id);
      }
      SoundEngine.playCourtBell();
      this.toast("🔬 Đã mở khóa toàn bộ 16 Quốc sách Khoa kỹ!", "jade");
    } else if (act === "add-retinue-army") {
      st.resources.personalUnits.infantry += 3000;
      st.resources.personalUnits.cavalry += 1200;
      st.resources.personalUnits.archer += 800;
      SoundEngine.playWarDrum();
      this.toast("🛡️ Đã bổ sung +5,000 Thân binh tinh nhuệ đi theo!", "jade");
    } else if (act === "set-city-owner") {
      const ownerId = body.querySelector("#sb-sel-city-owner")?.value;
      const r = GameEngine.sandboxSetCityOwner(this.sandboxCityId, ownerId);
      SoundEngine.playWarDrum();
      this.toast(r.msg, "gold");
    } else if (act === "save-city-nums") {
      const city = GameEngine.getCity(this.sandboxCityId);
      if (city) {
        city.population = Math.max(5000, Number(body.querySelector("#sb-city-pop")?.value) || city.population);
        city.units.infantry = Math.max(0, Number(body.querySelector("#sb-u-inf")?.value) || 0);
        city.units.cavalry = Math.max(0, Number(body.querySelector("#sb-u-cav")?.value) || 0);
        city.units.archer = Math.max(0, Number(body.querySelector("#sb-u-arc")?.value) || 0);
        city.units.navy = Math.max(0, Number(body.querySelector("#sb-u-nav")?.value) || 0);
        city.units.siege = Math.max(0, Number(body.querySelector("#sb-u-sie")?.value) || 0);
        SoundEngine.playCoin();
        this.toast(`💾 Đã cập nhật Dân số & Quân đồn trú cho ${city.name}!`, "jade");
      }
    } else if (act === "max-this-city") {
      const r = GameEngine.sandboxMaxCity(this.sandboxCityId);
      SoundEngine.playCourtBell();
      this.toast(r.msg, "gold");
    } else if (act === "teleport-city") {
      st.playerLoc = this.sandboxCityId;
      p.cityId = this.sandboxCityId;
      MapRenderer.selectCity(this.sandboxCityId, true);
      this.toast(`🐎 Đã dịch chuyển tức thời tới ${GameEngine.getCity(this.sandboxCityId)?.name}!`, "jade");
    } else if (act === "capture-province") {
      const pid = body.querySelector("#sb-sel-prov")?.value;
      const pMeta = GameEngine.getProvinceMeta(pid);
      const pCities = Object.values(st.cities).filter((c) => c.province === pid);
      GameEngine.ensurePlayerFactionForSandbox(pCities[0]?.id);
      for (const c of pCities) GameEngine.sandboxSetCityOwner(c.id, "player_faction");
      SoundEngine.playWarDrum();
      this.toast(`🚩 Đã thu phục trọn vẹn ${pCities.length} thành trì thuộc ${pMeta.name}!`, "gold");
    } else if (act === "max-all-my-cities") {
      const mine = GameEngine.getPlayerCities();
      for (const c of mine) GameEngine.sandboxMaxCity(c.id);
      SoundEngine.playCourtBell();
      this.toast(`🏯 Đã nâng tối đa Cấp 10 công trình cho toàn bộ ${mine.length} thành phe ta!`, "gold");
    } else if (act === "reveal-fog") {
      const farTurn = GameEngine.getTurnIndex() + 240;
      for (const c of Object.values(st.cities)) c.scoutedUntil = farTurn;
      this.toast("👁️ Đã mở toàn bộ sương mù tình báo trên 144 thành trì trong 20 năm!", "jade");
    } else if (act === "unify-all-13") {
      GameEngine.ensurePlayerFactionForSandbox("lac_duong");
      for (const c of Object.values(st.cities)) {
        c.owner = "player_faction";
        c.publicOrder = 100;
      }
      for (const f of Object.values(st.factions)) {
        if (f.id !== "player_faction" && f.id !== "han_trieu") f.alive = false;
      }
      GameEngine.updatePlayerTitle();
      SoundEngine.playCourtBell();
      document.getElementById("sandbox-modal").classList.add("hidden");
      GameEngine.checkUnificationVictory();
      this.refreshAll();
      return;
    } else if (act === "save-char-stats") {
      const ch = GameEngine.getChar(this.sandboxCharId);
      if (ch) {
        ch.war = GameEngine.clamp(Number(body.querySelector("#sb-c-war")?.value) || ch.war, 1, 120);
        ch.int = GameEngine.clamp(Number(body.querySelector("#sb-c-int")?.value) || ch.int, 1, 120);
        ch.pol = GameEngine.clamp(Number(body.querySelector("#sb-c-pol")?.value) || ch.pol, 1, 120);
        ch.lead = GameEngine.clamp(Number(body.querySelector("#sb-c-lead")?.value) || ch.lead, 1, 120);
        ch.cha = GameEngine.clamp(Number(body.querySelector("#sb-c-cha")?.value) || ch.cha, 1, 120);
        ch.lifespan = GameEngine.clamp(Number(body.querySelector("#sb-c-life")?.value) || ch.lifespan, 25, 160);
        this.toast(`💾 Đã cập nhật chỉ số & thọ mệnh của ${ch.name}!`, "jade");
      }
    } else if (act === "god-char-100") {
      const ch = GameEngine.getChar(this.sandboxCharId);
      if (ch) {
        ch.war = 100;
        ch.int = 100;
        ch.pol = 100;
        ch.lead = 100;
        ch.cha = 100;
        ch.loyalty = 100;
        ch.quality = "legendary";
        SoundEngine.playCourtBell();
        this.toast(`🌟 ${ch.name} đã hóa Thần Tướng Huyền Thoại (toàn bộ chỉ số 100)!`, "gold");
      }
    } else if (act === "heal-revive-char") {
      const ch = GameEngine.getChar(this.sandboxCharId);
      if (ch) {
        ch.alive = true;
        ch.appeared = true;
        ch.deathYear = null;
        ch.deathCause = null;
        ch.wounded = false;
        ch.health = 100;
        ch.lifespan = Math.max(ch.lifespan, GameEngine.getAge(ch) + 25);
        this.toast(`💚 Đã hồi phục 100% sinh lực & gia hạn thọ mệnh cho ${ch.name}!`, "jade");
      }
    } else if (act === "summon-char") {
      const r = GameEngine.sandboxSummonGeneral(this.sandboxCharId);
      SoundEngine.playCourtBell();
      this.toast(r.msg, "gold");
    } else if (act === "instant-marry") {
      const target = GameEngine.getChar(this.sandboxCharId);
      if (target && target.id !== p.id) {
        GameEngine.sandboxSummonGeneral(target.id);
        if (!p.spouses.includes(target.id)) p.spouses.push(target.id);
        if (!target.spouses.includes(p.id)) target.spouses.push(p.id);
        target.consortRank = p.spouses.length === 1 ? "Chính Thất" : "Quý Phi";
        SoundEngine.playCourtBell();
        this.toast(`💍 Đã kết duyên vợ chồng cùng ${target.name}!`, "gold");
      }
    } else if (act === "instant-sworn") {
      const target = GameEngine.getChar(this.sandboxCharId);
      if (target && target.id !== p.id) {
        GameEngine.sandboxSummonGeneral(target.id);
        if (!p.swornIds.includes(target.id)) p.swornIds.push(target.id);
        if (!target.swornIds.includes(p.id)) target.swornIds.push(p.id);
        SoundEngine.playCourtBell();
        this.toast(`🍑 Đã kết nghĩa Kim Lan sinh tử cùng ${target.name}!`, "gold");
      }
    } else if (act === "summon-legendaries") {
      let cnt = 0;
      for (const c of Object.values(st.characters)) {
        if (c.id !== st.playerId && c.quality === "legendary") {
          GameEngine.sandboxSummonGeneral(c.id);
          cnt++;
        }
      }
      SoundEngine.playCourtBell();
      this.toast(`🌟 Đã triệu hồi toàn bộ ${cnt} Danh tướng Huyền Thoại về dưới trướng!`, "gold");
    } else if (act === "summon-all-105") {
      let cnt = 0;
      for (const c of Object.values(st.characters)) {
        if (c.id !== st.playerId) {
          GameEngine.sandboxSummonGeneral(c.id);
          cnt++;
        }
      }
      SoundEngine.playCourtBell();
      this.toast(`🎎 Đã triệu hồi toàn bộ ${cnt} nhân vật Tam Quốc về dưới trướng!`, "gold");
    } else if (act === "spawn-baby" || act === "spawn-adult-heir") {
      const r = GameEngine.sandboxSpawnHeir(act === "spawn-adult-heir");
      SoundEngine.playCourtBell();
      this.toast(`👶 Đã sinh kỳ tài kế tự: ${r.child.name} (${GameEngine.getAge(r.child)} tuổi)!`, "gold");
    } else if (act === "test-inheritance") {
      if (GameEngine.getEligibleHeirs().length === 0) GameEngine.sandboxSpawnHeir(true);
      document.getElementById("sandbox-modal").classList.add("hidden");
      st.pendingInheritance = true;
      this.refreshAll();
      return;
    } else if (act === "create-custom-hero") {
      const fullName = (body.querySelector("#sb-new-name")?.value || "Vô Danh Hiệp").trim();
      const courtesy = (body.querySelector("#sb-new-courtesy")?.value || "Thiên Hạ").trim();
      const gender = body.querySelector("#sb-new-gender")?.value || "M";
      const cid = `custom_${Date.now().toString(36)}`;
      st.characters[cid] = {
        id: cid,
        name: fullName,
        surname: fullName.split(" ")[0],
        courtesy,
        gender,
        role: "war",
        birthYear: st.year - 22,
        appearYear: st.year,
        lifespan: 85,
        appeared: true,
        alive: true,
        deathYear: null,
        deathCause: null,
        province: p.province,
        cityId: st.playerLoc,
        faction: st.playerFactionId === "player_faction" ? "player_faction" : "player_retinue",
        isPrisonerOf: null,
        quality: "legendary",
        difficulty: 1,
        visitCount: 1,
        intimacy: 100,
        war: 98,
        int: 96,
        pol: 92,
        lead: 98,
        cha: 96,
        loyalty: 100,
        health: 100,
        wounded: false,
        equipped: { weapon: null, horse: null, book: null },
        skill: { name: "Thiên Thư Thần Kỹ", desc: "Thần tướng bước ra từ Thiên Thư, bách chiến bách thắng." },
        bio: "Tuyệt thế danh tướng được triệu hồi từ Thiên Thư Admin.",
        courtTitle: "Đại Đô Đốc",
        fatherId: null,
        motherId: null,
        spouses: [],
        consortRank: null,
        children: [],
        swornIds: [],
        mentorId: null,
        pregnantMonths: 0,
        pregnantFatherId: null
      };
      this.sandboxCharId = cid;
      SoundEngine.playCourtBell();
      this.toast(`✨ Đã tạo Thần tướng "${fullName} (${courtesy})" gia nhập phe ta!`, "gold");
    } else if (act === "jump-warlord") {
      GameEngine.ensurePlayerFactionForSandbox(st.playerLoc);
      SoundEngine.playWarDrum();
      this.toast("🚩 Đã lập Thế lực Chư hầu độc lập ngay tại thành hiện tại!", "gold");
    } else if (act === "jump-king") {
      const fac = GameEngine.ensurePlayerFactionForSandbox(st.playerLoc);
      st.stage = "king";
      fac.imperialTitle = "Tần Vương";
      GameEngine.updatePlayerTitle();
      SoundEngine.playCourtBell();
      this.toast("👑 Đã sắc phong tiến vị Tần Vương!", "gold");
    } else if (act === "jump-emperor") {
      const fac = GameEngine.ensurePlayerFactionForSandbox("lac_duong");
      st.cities.lac_duong.owner = "player_faction";
      if (!st.resources.inventory.includes("ngoc_ty")) st.resources.inventory.push("ngoc_ty");
      st.imperialSealOwnerFaction = "player_faction";
      fac.imperialTitle = "Hoàng Đế";
      fac.eraName = "Thiên Mệnh";
      st.stage = "emperor";
      GameEngine.updatePlayerTitle();
      SoundEngine.playCourtBell();
      this.toast(`🐉 Đã đăng cơ Hoàng Đế triều đại ${fac.name} (Niên hiệu Thiên Mệnh)!`, "gold");
    } else if (act === "set-date") {
      const y = GameEngine.clamp(Number(body.querySelector("#sb-inp-year")?.value) || st.year, 189, 280);
      const m = GameEngine.clamp(Number(body.querySelector("#sb-inp-month")?.value) || st.month, 1, 12);
      st.year = y;
      st.month = m;
      GameEngine.tickNewYearAgingAndSpawns();
      this.toast(`⏳ Đã chuyển dòng thời gian tới Năm ${y} • Tháng ${m}!`, "jade");
    } else if (act === "skip-1-year") {
      for (let i = 0; i < 12; i++) {
        if (st.pendingInheritance || st.activeBattle) break;
        st.pendingEvent = null;
        GameEngine.advanceMonth();
      }
      SoundEngine.playCourtBell();
      this.toast(`⏩ Đã tua nhanh sang Năm ${st.year} • Tháng ${st.month}!`, "jade");
    } else if (act === "instant-win-battle") {
      if (st.activeBattle && !st.activeBattle.finished) {
        const winSide = st.activeBattle.playerIsDefender ? "defender" : "attacker";
        GameEngine.finishBattle(winSide, false);
        st.activeBattle = null;
        document.getElementById("battle-modal")?.classList.add("hidden");
        document.getElementById("sandbox-modal")?.classList.add("hidden");
        SoundEngine.playCourtBell();
        this.toast("⚔️ Đã toàn thắng trận chiến ngay lập tức!", "gold");
        this.refreshAll();
        return;
      }
    } else if (act === "ally-ai") {
      const fid = body.querySelector("#sb-sel-aifac")?.value;
      if (fid && st.factions[fid]) {
        const myFac = GameEngine.ensurePlayerFactionForSandbox(st.playerLoc);
        myFac.relations[fid] = 100;
        st.factions[fid].relations.player_faction = 100;
        myFac.allies[fid] = GameEngine.getTurnIndex() + 60;
        st.factions[fid].allies.player_faction = GameEngine.getTurnIndex() + 60;
        this.toast(`🤝 Đã đặt Quan hệ +100 & Liên minh 5 năm với ${st.factions[fid].name}!`, "jade");
      }
    } else if (act === "annex-ai") {
      const fid = body.querySelector("#sb-sel-aifac")?.value;
      if (fid && st.factions[fid]) {
        GameEngine.ensurePlayerFactionForSandbox(st.playerLoc);
        for (const c of Object.values(st.cities)) {
          if (c.owner === fid) c.owner = "player_faction";
        }
        for (const ch of Object.values(st.characters)) {
          if (ch.alive && ch.faction === fid) {
            ch.faction = "player_faction";
            ch.loyalty = 95;
          }
        }
        st.factions[fid].alive = false;
        GameEngine.updatePlayerTitle();
        SoundEngine.playWarDrum();
        this.toast(`🚩 Đã sáp nhập toàn bộ lãnh thổ & tướng sĩ của ${st.factions[fid].name}!`, "gold");
      }
    } else if (act === "buff-ai") {
      const fid = body.querySelector("#sb-sel-aifac")?.value;
      if (fid && st.factions[fid]) {
        st.factions[fid].gold += 30000;
        st.factions[fid].food += 50000;
        for (const c of Object.values(st.cities)) {
          if (c.owner === fid) c.units.infantry += 4000;
        }
        this.toast(`💰 Đã buff mạnh kinh tế & quân lực cho ${st.factions[fid].name}!`, "jade");
      }
    } else if (act === "trigger-hist-event") {
      const eid = body.querySelector("#sb-sel-event")?.value;
      const ev = HISTORICAL_EVENTS_DATA.find((x) => x.id === eid);
      if (ev) {
        GameEngine.executeHistoricalWorldMutation(ev.id);
        st.pendingEvent = {
          id: ev.id,
          title: ev.title,
          desc: ev.desc,
          choices: ev.choices
        };
        document.getElementById("sandbox-modal").classList.add("hidden");
        this.refreshAll();
        return;
      }
    } else if (act === "enable-all-god" || act === "disable-all-god") {
      const val = act === "enable-all-god";
      const sb = GameEngine.getSandboxFlags();
      for (const k of Object.keys(sb)) sb[k] = val;
      GameEngine.applySandboxPassiveEffects();
      SoundEngine.playCourtBell();
      this.syncSandboxHudBadge();
      this.toast(val ? "⚡ Đã BẬT toàn bộ 6 quyền năng God-Mode!" : "Đã tắt toàn bộ chế độ God-Mode.", "gold");
    }

    this.syncSandboxHudBadge();
    this.refreshAll();
    this.renderSandboxBody();
  }
});

/* ---------------- GẮN NÚT TOP HUD & PHÍM TẮT F2 ---------------- */
window.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btn-open-sandbox")?.addEventListener("click", () => {
    SoundEngine.playClick();
    GameUI.openSandboxModal();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "F2") {
      e.preventDefault();
      if (!GameEngine.state) return;
      const modal = document.getElementById("sandbox-modal");
      if (modal?.classList.contains("hidden")) {
        SoundEngine.playClick();
        GameUI.openSandboxModal();
      } else {
        modal?.classList.add("hidden");
      }
    }
  });
});
