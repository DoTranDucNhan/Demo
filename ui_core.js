/* Tam Quốc Đế Vương — ui_core.js: GameUI lõi (HUD, Sidebar, Thông tin thành, Gia tộc, Nội chính) */

const GameUI = {
  currentTab: "map",
  chronicleFilter: "all",
  recruitSubTab: "free", // free | tavern | prisoner | enemy | mine
  recruitFilters: { province: "all", quality: "all", sort: "war", ageGroup: "all", role: "all", q: "" },
  govSelectedCityId: null,
  milFromCityId: null,
  milTargetCityId: null,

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
    const active = box.querySelectorAll(".toast-msg:not(.leaving)");
    if (active.length >= 3) {
      const oldest = active[0];
      oldest.classList.add("leaving");
      setTimeout(() => oldest.remove(), 180);
    }
    const el = document.createElement("div");
    el.className = `toast-msg ${tone}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.classList.add("leaving");
      setTimeout(() => el.remove(), 220);
    }, 3200);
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
    let startMode = "custom"; // custom | historical
    let chosenHistFaction = "tao_thao";

    const histPanel = document.getElementById("start-historical-panel");
    const originCardsBox = document.getElementById("origin-cards");
    const modeHeading = document.getElementById("start-mode-heading");
    const playableFactions = FACTIONS_DATA.filter((f) => f.id !== "han_trieu" && f.rulerId && !["dong_trac", "han_phuc", "luu_yen", "luu_do", "dao_khiem", "khong_dung"].includes(f.id));
    playableFactions.push({ id: "lu_bu", name: "Lữ Bố", banner: "LỮ", color: "#a21caf", textColor: "#fdf4ff", rulerId: "lu_bo", capital: "ha_bi", desc: "Lữ Bố chiếm Hạ Bì vào mùa thu 196; lựa chọn này bắt đầu từ tháng 9." });

    const renderHistCards = () => {
      if (!histPanel) return;
      histPanel.innerHTML = playableFactions
        .map((f) => {
          const rulerDef = HISTORICAL_GENERALS.find((g) => g.id === f.rulerId);
          const capCity = CITIES_DATA.find((c) => c.id === f.capital);
          const cCount = CITIES_DATA.filter((c) => c.owner === f.id || (f.id === "lu_bu" && c.id === "ha_bi") || (f.id === "ton_kien" && c.owner === "luu_do")).length;
          const officers = HISTORICAL_GENERALS.filter((g) => g.faction === f.id && g.appearYear <= GAME_START_YEAR && g.id !== f.rulerId)
            .slice(0, 3)
            .map((g) => g.name)
            .join(", ");
          return `
            <div class="hist-lord-card ${f.id === chosenHistFaction ? "selected" : ""}" data-hist-fac="${f.id}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong style="color:#fef08a;font-size:13.5px">${this.esc(rulerDef?.name || f.name)}</strong>
                <span class="faction-pill" style="background:${f.color};color:${f.textColor};padding:1px 7px;font-size:10.5px">${this.esc(f.banner)} • ${cCount} thành</span>
              </div>
              <div style="font-size:11px;color:var(--border-gold);margin:2px 0">Thủ phủ: ${this.esc(capCity?.name || "-")} (${this.esc(GameEngine.getProvinceMeta(capCity?.province).name)})</div>
              <div style="font-size:11px;color:var(--text-muted);line-height:1.35">${officers ? `Danh tướng: ${this.esc(officers)}` : this.esc(f.desc)}</div>
            </div>
          `;
        })
        .join("");

      histPanel.querySelectorAll("[data-hist-fac]").forEach((card) => {
        card.addEventListener("click", () => {
          SoundEngine.playClick();
          chosenHistFaction = card.dataset.histFac;
          renderHistCards();
          updateStartPreview();
        });
      });
    };

    const updateStartPreview = () => {
      if (startMode === "historical") {
        const facDef = playableFactions.find((f) => f.id === chosenHistFaction) || playableFactions[0];
        const rulerDef = HISTORICAL_GENERALS.find((g) => g.id === facDef.rulerId) || (facDef.id === "lu_bu" ? HISTORICAL_GENERALS.find((g) => g.id === "lu_bo") : null);
        if (rulerDef) {
            const age = GAME_START_YEAR - rulerDef.birthYear;
          const capCity = CITIES_DATA.find((c) => c.id === facDef.capital);
          const cCount = CITIES_DATA.filter((c) => c.owner === facDef.id || (facDef.id === "lu_bu" && c.id === "ha_bi") || (facDef.id === "ton_kien" && c.owner === "luu_do")).length;
          document.getElementById("start-portrait-preview").innerHTML = PortraitRenderer.renderSVG(rulerDef, age);
          document.getElementById("start-preview-fullname").textContent = `${rulerDef.name} • Tự ${rulerDef.courtesy}`;
          document.getElementById("start-preview-age-role").textContent = `${age} tuổi • Quân chủ ${facDef.name} (${cCount} thành • ${capCity?.name || ""})`;
          document.getElementById("start-preview-stats").innerHTML = `
            <span class="stat-chip">Võ ${rulerDef.war}</span>
            <span class="stat-chip">Trí ${rulerDef.int}</span>
            <span class="stat-chip">Chính ${rulerDef.pol}</span>
            <span class="stat-chip">Thống ${rulerDef.lead}</span>
            <span class="stat-chip">Mị ${rulerDef.cha}</span>
          `;
          return;
        }
      }

      const surname = document.getElementById("inp-surname").value.trim() || "Lý";
      const given = document.getElementById("inp-givenname").value.trim() || "Thiên Mệnh";
      const courtesy = document.getElementById("inp-courtesy").value.trim() || "Tử Minh";
      const birthYear = Number(document.getElementById("inp-birthyear").value) || 169;
      const startAge = GAME_START_YEAR - birthYear;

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

      document.querySelectorAll("#start-mode-selector .seg-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          SoundEngine.playClick();
          document.querySelectorAll("#start-mode-selector .seg-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          startMode = btn.dataset.startMode;
          if (startMode === "historical") {
            originCardsBox?.classList.add("hidden");
            histPanel?.classList.remove("hidden");
            if (modeHeading) modeHeading.innerHTML = `<span>貳</span> Chọn Chư Hầu Lịch Sử (${GAME_START_YEAR} SCN)`;
            renderHistCards();
          } else {
            histPanel?.classList.add("hidden");
            originCardsBox?.classList.remove("hidden");
            if (modeHeading) modeHeading.innerHTML = `<span>貳</span> Chọn Xuất Thân Tay Trắng`;
          }
          updateStartPreview();
        });
      });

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
      const historicalStartConfig = {
        tao_thao: { cityId: "hua_xuong", month: 1 }, luu_bi: { cityId: "tieu_bai", month: 1 },
        lu_bu: { cityId: "ha_bi", month: 9 }, ton_kien: { cityId: "kien_nghiep", month: 1 },
        vien_thieu: { cityId: "nam_pi", month: 1 }, vien_thuat: { cityId: "nam_duong", month: 1 },
        luu_bieu: { cityId: "tuong_duong", month: 1 }, ma_dang: { cityId: "vu_uy", month: 1 },
        cong_ton_toan: { cityId: "bac_binh", month: 1 }, truong_lo: { cityId: "han_trung", month: 1 }, si_nhiep: { cityId: "long_bien", month: 1 }
      }[chosenHistFaction] || { cityId: "hua_xuong", month: 1 };
      if (startMode === "historical") {
        GameEngine.initNewGame({ historicalFactionId: chosenHistFaction, startCityId: historicalStartConfig.cityId, startMonth: historicalStartConfig.month });
        this.enterGameWorkspace(GameEngine.state.playerLoc);
        return;
      }
      const startCityId = selCity.value || "lac_duong";
      const customStart = {
        surname: document.getElementById("inp-surname").value,
        givenName: document.getElementById("inp-givenname").value,
        courtesy: document.getElementById("inp-courtesy").value,
        gender: chosenGender,
        birthYear: Number(document.getElementById("inp-birthyear").value),
        origin: chosenOrigin,
        startCityId
      };
      GameEngine.initNewGame(customStart);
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

  estimateMonthlyNet() {
    const st = GameEngine.state;
    if (!st) return { netGold: 0, netFood: 0, capTroops: 200 };
    if (st.playerFactionId !== "player_faction") {
      const wage = st.stage === "vassal" ? (st.vassalRank === "Thái Thú" ? 90 : st.vassalRank === "Hiệu Úy" ? 55 : 35) : 0;
      const foodWage = st.stage === "vassal" ? 30 : 0;
      return { netGold: wage, netFood: foodWage, capTroops: 800 };
    }
    const sum = GameEngine.getEconomySummary();
    let capTroops = 0;
    for (const c of GameEngine.getPlayerCities()) {
      capTroops += GameEngine.getCityMaxGarrison ? GameEngine.getCityMaxGarrison(c) : 50000;
    }
    return { netGold: sum.netGold, netFood: sum.netFood, capTroops };
  },

  renderCityCastleSVG(city) {
    const roofMain = city.tier === 1 ? "#c2780c" : city.tier === 2 ? "#475569" : city.isPass ? "#7c2d12" : "#57534e";
    const roofTrim = city.tier === 1 ? "#fde047" : "#c8a45d";
    const hallFill = city.tier === 1 ? "#991b1b" : "#7f1d1d";
    return `
      <svg class="castle-showcase-svg" viewBox="0 0 220 116" aria-hidden="true">
        <defs>
          <radialGradient id="castleGlow" cx="50%" cy="62%" r="52%">
            <stop offset="0%" stop-color="#eab308" stop-opacity="${city.tier === 1 ? "0.35" : "0.18"}"/>
            <stop offset="100%" stop-color="#eab308" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="84" rx="88" ry="26" fill="url(#castleGlow)"/>
        <ellipse cx="110" cy="88" rx="76" ry="20" fill="rgba(12, 10, 8, 0.55)"/>
        <!-- Nền cỏ đồi -->
        <polygon points="110,44 184,74 110,104 36,74" fill="#4f563b" stroke="#2d3122" stroke-width="1.5"/>
        <!-- Tường thành đá hậu -->
        <polygon points="110,36 174,64 110,92 46,64" fill="#6b5e4f" stroke="#292118" stroke-width="1.5"/>
        <!-- Tường đá bên trái -->
        <polygon points="46,64 110,92 110,107 46,79" fill="#9c8d79" stroke="#292118" stroke-width="1.5"/>
        <!-- Tường đá bên phải -->
        <polygon points="174,64 110,92 110,107 174,79" fill="#756756" stroke="#292118" stroke-width="1.5"/>
        <!-- Răng cưa tường thành -->
        <path d="M52 67 l8 3.5 v-4 l8 3.5 v4 l8 3.5 v-4 l8 3.5 v4 l8 3.5 v-4 l8 3.5" stroke="#dfd3bd" stroke-width="1.4" fill="none" opacity="0.65"/>
        <!-- Cổng vòm thành -->
        <path d="M72 91 v-8 a6 6 0 0 1 12 0 v8 z" fill="#181310" stroke="#c8a45d" stroke-width="1"/>
        <!-- Điện chính giữa thành -->
        <rect x="84" y="38" width="52" height="27" fill="${hallFill}" stroke="#292118" stroke-width="1.5"/>
        <line x1="97" y1="38" x2="97" y2="65" stroke="#c8a45d" stroke-width="1.2"/>
        <line x1="110" y1="38" x2="110" y2="65" stroke="#c8a45d" stroke-width="1.2"/>
        <line x1="123" y1="38" x2="123" y2="65" stroke="#c8a45d" stroke-width="1.2"/>
        <!-- Mái hiên tầng 1 -->
        <path d="M70 43 Q110 22 150 43 L142 47 Q110 30 78 47 Z" fill="${roofMain}" stroke="${roofTrim}" stroke-width="1.4"/>
        <!-- Lầu thượng tầng 2 -->
        <rect x="92" y="24" width="36" height="14" fill="${hallFill}" stroke="#292118" stroke-width="1.3"/>
        <path d="M80 27 Q110 8 140 27 L133 31 Q110 15 87 31 Z" fill="${roofMain}" stroke="${roofTrim}" stroke-width="1.5"/>
        <!-- Đỉnh bảo tháp mạ vàng -->
        <circle cx="110" cy="14" r="3" fill="#fde047"/>
      </svg>
    `;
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
    const myProvs = GameEngine.getControlledProvinces("player_faction");
    const totalCitiesCount = Object.keys(st.cities).length;
    const isLord = st.playerFactionId === "player_faction";
    const facName = isLord
      ? `${st.factions.player_faction.name} (${myCities.length} thành)`
      : st.stage === "vassal"
        ? `Thuộc hạ ${st.factions[st.playerFactionId]?.name || ""}`
        : "Tự Do Lãng Khách";
    document.getElementById("hud-faction-label").textContent = facName;

    // Dòng tước vị dưới biển hiệu rồng TAM QUỐC ĐẾ VƯƠNG (giống hệt ảnh mẫu)
    const progEl = document.getElementById("hud-imperial-progress");
    if (progEl) {
      if (st.stage === "emperor") {
        progEl.textContent = `Hoàng Đế ${st.factions.player_faction?.name || "Hoàng Triều"} (Thống nhất: ${myCities.length}/${totalCitiesCount} Thành • ${myProvs.length}/13 Châu)`;
      } else if (st.stage === "king") {
        const kTitle = st.factions.player_faction?.imperialTitle || st.factions.player_faction?.kingTitle || p.courtTitle || "Quốc Vương";
        progEl.textContent = `Tước vị: ${kTitle} (Xưng Đế: ${myCities.length}/${Math.ceil(totalCitiesCount * 0.6)} Thành • ${myProvs.length}/13 Châu)`;
      } else if (isLord) {
        progEl.textContent = `Tước vị: Chư Hầu — ${p.courtTitle || "Thái Thú"} (Xưng Vương: ${myProvs.length}/3 Châu • ${myCities.length}/22 Thành)`;
      } else if (st.stage === "vassal") {
        progEl.textContent = `Tước vị: ${st.vassalRank} dưới trướng ${st.factions[st.playerFactionId]?.name || ""} (Công trạng: ${st.vassalMerit}/520)`;
      } else {
        progEl.textContent = `Tước vị: ${p.courtTitle || "Bạch Y Du Hiệp"} (Khởi nghiệp từ tay trắng • 13 Châu Trung Nguyên)`;
      }
    }

    const est = this.estimateMonthlyNet();
    document.getElementById("lbl-gold-type").textContent = "VÀNG:";
    document.getElementById("hud-gold").textContent = GameEngine.fmtGold(GameEngine.getActiveGold());
    const goldRateEl = document.getElementById("hud-gold-rate");
    if (goldRateEl) {
      goldRateEl.textContent = `(${est.netGold >= 0 ? "+" : ""}${GameEngine.fmtGold(est.netGold)}/tháng)`;
      goldRateEl.className = `res-delta ${est.netGold >= 0 ? "pos" : "neg"}`;
    }

    document.getElementById("hud-food").textContent = GameEngine.fmtFood(GameEngine.getActiveFood());
    const foodRateEl = document.getElementById("hud-food-rate");
    if (foodRateEl) {
      foodRateEl.textContent = `(${est.netFood >= 0 ? "+" : ""}${GameEngine.fmtFood(est.netFood)}/tháng)`;
      foodRateEl.className = `res-delta ${est.netFood >= 0 ? "pos" : "neg"}`;
    }

    const totalArmy = isLord
      ? myCities.reduce((sum, c) => sum + GameEngine.getTotalUnits(c.units), 0)
      : GameEngine.getTotalUnits(st.resources.personalUnits);
    document.getElementById("lbl-troop-type").textContent = isLord ? "QUÂN SỐ:" : "THÂN BINH:";
    document.getElementById("hud-troops").textContent = isLord
      ? `${GameEngine.fmtTroops(totalArmy)} / ${GameEngine.formatVan(est.capTroops)}`
      : GameEngine.fmtTroops(totalArmy);

    const avgOrder =
      myCities.length > 0
        ? Math.round(myCities.reduce((s, c) => s + c.publicOrder, 0) / myCities.length)
        : st.cities[st.playerLoc]?.publicOrder || 70;
    document.getElementById("hud-order").textContent = `${avgOrder}%`;
    document.getElementById("hud-prestige").textContent = st.resources.prestige.toLocaleString("en-US");
    document.getElementById("hud-tech").textContent = st.resources.techPoints.toLocaleString("en-US");

    const season = GameEngine.getSeason();
    const eraPrefix = isLord && st.stage === "emperor" ? `${st.factions.player_faction.eraName.toUpperCase()} • ` : "";
    document.getElementById("hud-date-text").textContent = `${eraPrefix}NĂM ${st.year} • THÁNG ${st.month} (${season.name.toUpperCase()})`;
    document.getElementById("hud-season-text").textContent = `${season.icon} ${season.note}`;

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
      stTitle.textContent = "Bạch Y Du Hiệp";
      stDesc.textContent = `Còn ${st.monthlyActionsLeft}/4 lượt tháng này.`;
    } else if (st.stage === "vassal") {
      stTitle.textContent = `${st.vassalRank} (${st.vassalMerit} công)`;
      stDesc.textContent = st.governedCityId ? "Có thể Tạo phản lập phe!" : "Đạt 520 công lên Thái Thú.";
    } else if (st.stage === "warlord") {
      const provs = GameEngine.getControlledProvinces("player_faction").length;
      stTitle.textContent = "Chư Hầu Cát Cứ";
      stDesc.textContent = `Giữ ${GameEngine.getPlayerCities().length} thành (${provs}/3 Châu).`;
    } else if (st.stage === "king") {
      stTitle.textContent = st.factions.player_faction?.imperialTitle || "Quốc Vương";
      stDesc.textContent = "Đoạt Kinh Đô + Ngọc Tỷ để Xưng Đế.";
    } else {
      stTitle.textContent = "Hoàng Đế";
      stDesc.textContent = `Thống lĩnh ${GameEngine.getPlayerCities().length}/${Object.keys(st.cities).length} thành!`;
    }
  },

  /* ---------------- BẢNG BÊN PHẢI: KHUNG THÀNH TRÌ ĐẾ VƯƠNG & CUỘN GIẤY SỬ KÝ ---------------- */
  renderCityInspector() {
    const host = document.getElementById("city-inspector-content");
    const city = GameEngine.getCity(MapRenderer.selectedCityId);
    if (!city || !host) return;

    const fac = GameEngine.state.factions[city.owner];
    const prov = GameEngine.getProvinceMeta(city.province);
    const rawGov = GameEngine.getChar(city.governorId);
    const gov =
      rawGov &&
      rawGov.alive &&
      (rawGov.faction === city.owner ||
        (GameEngine.state.stage === "vassal" && GameEngine.state.governedCityId === city.id && rawGov.id === GameEngine.state.playerId))
        ? rawGov
        : null;
    const wallLv = city.buildings.wall || 1;
    const tierBadge =
      city.tier === 1
        ? `(Hoàng Thành • Tường Cấp ${wallLv})`
        : city.tier === 2
          ? `(Châu Phủ • Tường Cấp ${wallLv})`
          : city.isPass
            ? `(Quan Ải • Tường Cấp ${wallLv})`
            : `(Cấp ${5 - city.tier} • ${prov.name})`;

    const taxLabel = city.taxRate === "high" ? "Cao (22%)" : city.taxRate === "low" ? "Thấp (10%)" : "Vừa (15%)";
    const isMine = GameEngine.canManageCity(city.id);
    const canSee = isMine || city.scoutedUntil >= GameEngine.getTurnIndex() || GameEngine.state.stage === "wanderer";
    const totalTroops = GameEngine.getTotalUnits(city.units);
    const isHere = GameEngine.state.playerLoc === city.id;

    const maxGarrison = GameEngine.getCityMaxGarrison ? GameEngine.getCityMaxGarrison(city) : 50000;

    let actionBtns = "";
    if (isMine) {
      actionBtns = `
        <button type="button" class="btn-wood-plaque" data-act="goto-gov" data-city="${city.id}">Nội chính</button>
        <button type="button" class="btn-wood-plaque" data-act="goto-mil" data-city="${city.id}">Tuyển binh</button>
        ${
          GameEngine.state.playerFactionId === "player_faction"
            ? `
          <button type="button" class="btn-imperial btn-xs" data-act="quick-march-city" data-city="${city.id}" title="Hoặc nhấp đúp (Double-click) trực tiếp vào thành trên bản đồ">⚡ Kéo quân</button>
          <button type="button" class="btn-jade btn-xs" data-act="quick-rally-city" data-city="${city.id}" title="Gom binh các thành lân cận (2 chặng, để lại 1.000 quân/thành)">📯 Gom binh</button>
          ${!isHere ? `<button type="button" class="btn-wood-plaque btn-xs" data-act="move-ruler" data-city="${city.id}" title="Chúa công ngự giá tuần thú tới thành này theo cầu nối lãnh thổ">🐎 Ngự giá</button>` : ""}
        `
            : ""
        }
        <button type="button" class="btn-gold btn-xs" style="flex:1 1 100%" data-act="quick-upgrade-city" data-city="${city.id}">⚡ Nâng Nhanh +1 Cả 6 Công Trình</button>
      `;
    } else if (GameEngine.state.stage === "wanderer" || GameEngine.state.stage === "vassal") {
      if (!isHere) {
        actionBtns += `<button type="button" class="btn-wood-plaque" data-act="travel" data-city="${city.id}">Hành tẩu tới đây</button>`;
      } else {
        actionBtns += `
          <button type="button" class="btn-wood-plaque" data-act="open-quests">Quan phủ</button>
          <button type="button" class="btn-wood-plaque" data-act="open-market">Chợ buôn</button>
        `;
      }
      if (GameEngine.state.stage === "wanderer") {
        if (city.owner !== "han_trieu") {
          actionBtns += `<button type="button" class="btn-wood-plaque" data-act="join-lord" data-fac="${city.owner}">Đầu quân</button>`;
        }
        actionBtns += `<button type="button" class="btn-imperial btn-sm" data-act="open-uprising" data-city="${city.id}">🚩 Khởi nghĩa</button>`;
      } else if (GameEngine.state.stage === "vassal" && GameEngine.state.governedCityId === city.id) {
        actionBtns += `<button type="button" class="btn-imperial btn-sm" data-act="rebel-gov">🔥 Tạo phản</button>`;
      }
    } else {
      actionBtns = `
        <button type="button" class="btn-imperial btn-sm" data-act="attack-city-prompt" data-city="${city.id}">⚔ Xuất chinh</button>
        <button type="button" class="btn-wood-plaque" data-act="spy-scout" data-city="${city.id}">🕵 Do thám</button>
      `;
    }

    host.innerHTML = `
      <div class="royal-city-card">
        <div class="royal-city-head">
          <div class="royal-city-title">THÀNH TRÌ: ${this.esc(city.name.toUpperCase())}</div>
          <div class="royal-city-sub">${tierBadge}</div>
          <span class="royal-fac-tag" style="border-color:${fac?.color || "#888"}">${this.esc(fac?.name || "Tự trị")}${isMine && city.autoMode !== "off" ? ` • Auto` : ""}</span>
        </div>

        <div class="castle-showcase-box">
          ${this.renderCityCastleSVG(city)}
        </div>

        <div class="royal-kv-table">
          <div class="r-kv">
            <span>Dân số:</span>
            <strong>${GameEngine.fmtPop(city.population)}</strong>
          </div>
          <div class="r-kv">
            <span>Thuế suất:</span>
            <strong>${taxLabel} • Dân tâm ${city.publicOrder}%</strong>
          </div>
          <div class="r-kv">
            <span>Thái thú:</span>
            <strong>${gov ? `<span class="char-card-name" data-char-id="${gov.id}">${this.esc(gov.name.toUpperCase())}</span>` : "KHUYẾT CHỨC"}${
              city.viceGovernorId && GameEngine.getChar(city.viceGovernorId)
                ? ` <small style="color:#5eead4">(Phó: ${this.esc(GameEngine.getChar(city.viceGovernorId).name)})</small>`
                : ""
            }</strong>
          </div>
          <div class="r-kv">
            <span>Đồn trú:</span>
            <strong>${
              canSee
                ? `${GameEngine.fmtTroops(totalTroops)}${isMine ? ` / ${GameEngine.formatVan(maxGarrison)}` : ""} <small style="color:var(--text-muted)">(Thủ ${city.defense})</small>`
                : "??? (Cần Do thám)"
            }</strong>
          </div>
          <div class="r-kv r-kv-buildings">
            <span>Công trình:</span>
            <div class="r-b-list">
              <div>Nông Điền cấp ${city.buildings.farm} • Thương Phố cấp ${city.buildings.market}</div>
              <div>Doanh Trại cấp ${city.buildings.barracks} • Học Viện cấp ${city.buildings.academy}</div>
              <div>Tường Thành cấp ${city.buildings.wall} • Xưởng Rèn cấp ${city.buildings.forge}</div>
            </div>
          </div>
        </div>

        <div class="inspector-actions">${actionBtns}</div>
      </div>
    `;
  },

  renderQuickActionDock() {
    const dock = document.getElementById("quick-action-dock");
    if (!dock || !GameEngine.state) return;
    const st = GameEngine.state;
    const curCity = GameEngine.getCity(st.playerLoc);

    if (st.stage === "wanderer") {
      dock.innerHTML = `
        <button type="button" class="btn-wood-plaque btn-sm" data-act="open-quests">📋 Nhiệm Vụ ${this.esc(curCity?.name)}</button>
        <button type="button" class="btn-wood-plaque btn-sm" data-act="open-market">⚖️ Chợ 13 Châu</button>
        <button type="button" class="btn-wood-plaque btn-sm" data-act="tavern-visit">🍶 Tửu Quán</button>
        <button type="button" class="btn-wood-plaque btn-sm" data-act="open-militia">🛡️ Nghĩa Quân (${GameEngine.getTotalUnits(st.resources.personalUnits)})</button>
        <button type="button" class="btn-imperial btn-sm" data-act="open-uprising" data-city="${curCity?.id}">🚩 Dựng Cờ Khởi Nghĩa</button>
      `;
    } else if (st.stage === "vassal") {
      dock.innerHTML = `
        <button type="button" class="btn-wood-plaque btn-sm" data-act="vassal-duty">⚔️ Quân Vụ (${st.vassalMerit}/520)</button>
        <button type="button" class="btn-wood-plaque btn-sm" data-act="open-market">⚖️ Chợ Buôn</button>
        <button type="button" class="btn-wood-plaque btn-sm" data-act="tavern-visit">🍶 Tửu Quán</button>
        ${st.governedCityId ? `<button type="button" class="btn-imperial btn-sm" data-act="rebel-gov">🔥 Thái Thú Tạo Phản!</button>` : ""}
        <button type="button" class="btn-wood-plaque btn-sm" data-act="leave-lord">🚪 Treo Ấn</button>
      `;
    } else {
      const alerts = GameEngine.getStrategicAlerts ? GameEngine.getStrategicAlerts() : [];
      const btnClsMap = { imperial: "btn-imperial", crimson: "btn-imperial", gold: "btn-gold", jade: "btn-jade" };
      dock.innerHTML = `
        <button type="button" class="btn-wood-plaque btn-sm" data-act="open-rankings">🏆 Thiên Hạ Bá Đồ</button>
        ${alerts
          .slice(0, 4)
          .map(
            (a) =>
              `<button type="button" class="${btnClsMap[a.tone] || "btn-wood-plaque"} btn-sm" data-nav="${a.tab}" ${a.cityId ? `data-alert-city="${a.cityId}"` : ""}>${this.esc(a.label)}</button>`
          )
          .join("")}
      `;
    }
  },

  renderChronicles() {
    const listEl = document.getElementById("chronicle-list");
    if (!listEl || !GameEngine.state) return;
    const curYear = GameEngine.state.year;
    const items = GameEngine.state.chronicles.filter((c) => this.chronicleFilter === "all" || c.category === this.chronicleFilter);
    listEl.innerHTML = items
      .slice(0, 60)
      .map((item) => {
        const tag = item.year === curYear ? `[Tháng ${item.month}]` : `[Năm ${item.year}•T${item.month}]`;
        return `
          <div class="chronicle-entry ${item.category}">
            <strong class="chronicle-time">${tag}</strong>
            <span>${this.esc(item.text)}</span>
          </div>
        `;
      })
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
      if (MapRenderer.quickMarch) MapRenderer.exitQuickMarch();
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
      family: "👑 Gia Tộc, Kết Hôn, Hậu Cung & Bồi Dưỡng Kế Thừa",
      governance: "⚖️ Nội Chính Châu Quận & Ủy Nhiệm Thái Thú",
      recruit: "🎎 Chiêu Mộ Danh Tướng Lịch Sử (196 – 245+)",
      military: "⚔️ Quân Sự, Đại Doanh 10 Vạn Quân & Gom Binh Khu Vực",
      diplomacy: "🤝 Ngoại Giao Chư Hầu & Mật Thám Tế Tác",
      court: "🐉 Triều Chính, Bổ Nhiệm Nhanh Nội Các & Đại Điển Đế Vương",
      tech: "🛠 Viện Quốc Sách & Cây Khoa Kỹ Đại Chiến Lược"
    };
    titleEl.textContent = titles[tabId] || "Điều Hành Thiên Hạ";

    if (tabId === "family") this.renderFamilyPage(bodyEl);
    else if (tabId === "governance") this.renderGovernancePage(bodyEl);
    else if (tabId === "recruit") this.renderRecruitPage(bodyEl);
    else if (tabId === "military") this.renderMilitaryPage(bodyEl);
    else if (tabId === "diplomacy") this.renderDiplomacyPage(bodyEl);
    else if (tabId === "court") this.renderCourtPage(bodyEl, false);
    else if (tabId === "tech") this.renderTechPage(bodyEl);
  },

  /* ---------------- SUBPAGE 1: BẢN THÂN, KẾT HÔN, SINH CON & GIA TỐC GIA TỘC ---------------- */
  renderFamilyPage(container) {
    const st = GameEngine.state;
    const p = GameEngine.getPlayer();
    const eff = GameEngine.getEffectiveStats(p);
    const spouses = (p.spouses || []).map((id) => GameEngine.getChar(id)).filter(Boolean);
    const children = (p.children || []).map((id) => GameEngine.getChar(id)).filter(Boolean);
    const sworn = (p.swornIds || []).map((id) => GameEngine.getChar(id)).filter(Boolean);
    const mentors = GameEngine.getPlayerGenerals().filter((g) => GameEngine.getAge(g) >= 20);
    const maxSpouses = GameEngine.getMaxSpouseLimit ? GameEngine.getMaxSpouseLimit() : 2;
    const candidates = GameEngine.getMarriageCandidates ? GameEngine.getMarriageCandidates().slice(0, 6) : [];

    const invCounts = {};
    for (const tid of st.resources.inventory) invCounts[tid] = (invCounts[tid] || 0) + 1;

    container.innerHTML = `
      <!-- Thanh Tổng Quan Gia Tộc -->
      <div class="section-kpi-strip">
        <div class="kpi-item"><span>Thế Hệ Gia Tộc</span><strong>Đời thứ ${st.generation}</strong></div>
        <div class="kpi-item"><span>Phối Ngẫu Hậu Cung</span><strong>${spouses.length} / ${maxSpouses} vị</strong></div>
        <div class="kpi-item"><span>Con Cái Nối Dõi</span><strong>${children.length} người</strong></div>
        <div class="kpi-item"><span>Huynh Đệ Kết Nghĩa</span><strong>${sworn.length} / 3 vị</strong></div>
        <div class="kpi-item"><span>Kho Bảo Vật Gia Truyền</span><strong>${st.resources.inventory.length} món</strong></div>
      </div>

      <div class="cards-grid" style="margin-bottom:18px">
        <div class="ink-card">
          <div class="char-card-head">
            ${this.renderAvatarBox(p, "lg")}
            <div class="char-card-info">
              <div class="char-card-name" data-char-id="${p.id}">${this.esc(p.name)} • Tự ${this.esc(p.courtesy)}</div>
              <div style="color:var(--accent-emperor);font-size:12.5px;font-weight:700">${this.esc(p.courtTitle)} • Đời thứ ${st.generation}</div>
              <div style="font-size:12px;color:var(--text-muted)">Tuổi: ${GameEngine.getAge(p)} (Thọ mệnh ~${eff.lifespan}) • ${this.healthLabel(p).text}</div>
              <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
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
            Huynh đệ kết nghĩa (${sworn.length}/3): ${sworn.length ? sworn.map((s) => `<span class="kin-link" data-char-id="${s.id}">${this.esc(s.name)}</span>`).join("") : "Chưa kết nghĩa (Mời rượu đạt Thân mật >= 75)"}
          </div>
        </div>

        <div class="ink-card">
          <h4>💎 Kho Bảo Vật, Chiến Mã & Linh Dược (${st.resources.inventory.length})</h4>
          <div style="font-size:12px;color:var(--text-muted)">Mở Hồ Sơ của bất kỳ tướng hay con cái nào để ban thưởng Vũ khí / Chiến mã / Binh thư hoặc dùng Linh chi kéo dài thọ mệnh.</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;max-height:145px;overflow-y:auto">
            ${
              Object.keys(invCounts).length === 0
                ? `<span style="color:var(--text-dim);font-size:12px">Kho đang trống. Có thể mua từ Thương đoàn Tây Vực (mục Triều Chính) hoặc bắt/chém tướng địch đoạt bảo vật!</span>`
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

      <!-- MỤC 1: THÊ THIẾP, DƯỠNG THAI & GIA TỐC SINH CON -->
      <div class="section-header-bar">
        <h3 class="panel-heading"><span>壹</span> Thê Thiếp, Hậu Cung &amp; Gia Tốc Sinh Con (${spouses.length}/${maxSpouses})</h3>
        <span class="section-sub-hint">Xưng Vương mở 4 thê thiếp • Xưng Đế mở Lục Cung (6 vị)</span>
      </div>
      <div class="cards-grid" style="margin-bottom:20px">
        ${
          spouses.length === 0
            ? `<div class="ink-card"><p style="margin:0;color:var(--text-muted)">Ngài chưa lập gia thất. Hãy chọn giai nhân/tuấn kiệt ngay tại <strong>Lễ Đài Cầu Thân &amp; Gia Tốc Đại Hôn</strong> bên dưới hoặc bấm <strong>Mở Yến Tiệc Tuyển Tú</strong> để kết lương duyên!</p></div>`
            : spouses
                .map((sp, idx) => {
                  const mother = p.gender === "F" ? p : sp;
                  const pregLeft = mother.pregnantMonths || 0;
                  const pregDone = pregLeft > 0 ? Math.max(1, 9 - pregLeft) : 0;
                  const pregPct = pregLeft > 0 ? Math.round((pregDone / 9) * 100) : 0;
                  const spKids = children.filter((k) => k.motherId === sp.id || k.fatherId === sp.id).length;
                  return `
            <div class="ink-card">
              <div class="char-card-head">
                ${this.renderAvatarBox(sp, "md")}
                <div class="char-card-info">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <span class="char-card-name" data-char-id="${sp.id}">${this.esc(sp.name)} (${this.esc(sp.courtesy)})</span>
                    <span class="origin-badge ${idx === 0 ? "gold" : "jade"}">${this.esc(sp.consortRank || "Phối Ngẫu")}</span>
                  </div>
                  <div style="font-size:12px;color:var(--text-muted);margin-top:2px">
                    ${GameEngine.getAge(sp)} tuổi • Đã sinh: <strong>${spKids}</strong> con • Trí ${sp.int} / Chính ${sp.pol} / Mị ${sp.cha}
                  </div>
                </div>
              </div>

              ${
                pregLeft > 0
                  ? `
                <div class="pregnancy-progress-box">
                  <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px">
                    <strong style="color:#99f6e4">🤰 Đang mang thai tháng thứ ${pregDone}/9</strong>
                    <span style="color:#fde68a">Còn ${pregLeft} tháng lâm bồn</span>
                  </div>
                  <div class="garrison-bar-track"><div class="garrison-bar-fill jade" style="width:${pregPct}%"></div></div>
                </div>
                <div class="card-footer-btns">
                  <button type="button" class="btn-jade btn-xs" data-preg-care="${sp.id}">🍵 An Thai Dược (-3 tháng, -120V)</button>
                  <button type="button" class="btn-gold btn-xs" data-preg-instant="${sp.id}">⚡ Gia Tốc Lâm Bồn (-240V)</button>
                  <button type="button" class="btn-ink btn-xs" data-char-id="${sp.id}">Hồ Sơ</button>
                </div>
              `
                  : `
                <div style="font-size:11.5px;color:var(--text-muted)">
                  Nội trợ gia phong: Sức khỏe ${sp.health}% • Sẵn sàng cầu tự nối dõi tông đường.
                </div>
                <div class="card-footer-btns">
                  <button type="button" class="btn-jade btn-xs" data-spouse-visit="${sp.id}">🌸 Bầu Bạn</button>
                  <button type="button" class="btn-gold btn-xs" data-spouse-pray="${sp.id}" title="Đảm bảo 100% thụ thai ngay và +6 tư chất tiên thiên cho con">🕯️ Cầu Tự 100% (-180V)</button>
                  ${idx > 0 ? `<button type="button" class="btn-ink btn-xs" data-spouse-primary="${sp.id}">👑 Lập Chính Thất</button>` : ""}
                  <button type="button" class="btn-ink btn-xs" data-char-id="${sp.id}">Hồ Sơ</button>
                </div>
              `
              }
            </div>
          `;
                })
                .join("")
        }
      </div>

      <!-- MỤC 2: LỄ ĐÀI CẦU THÂN, KẾT HÔN NHANH & TUYỂN TÚ GIA TỘC -->
      <div class="section-header-bar">
        <h3 class="panel-heading"><span>貳</span> Lễ Đài Cầu Thân &amp; Gia Tốc Đại Hôn (${candidates.length} ứng viên tiêu biểu)</h3>
        <button type="button" class="btn-gold btn-xs" id="btn-hold-matchmaking" ${spouses.length >= maxSpouses ? "disabled" : ""}>
          🎐 Mở Yến Tiệc Tuyển Tú / Kén Duyên (-220V)
        </button>
      </div>
      <div class="cards-grid" style="margin-bottom:20px">
        ${
          spouses.length >= maxSpouses
            ? `<div class="ink-card"><p style="margin:0;color:var(--text-muted)">Hậu cung đã đủ ${spouses.length}/${maxSpouses} vị phối ngẫu theo lễ chế hiện tại. Khi tiến vị <strong>Xưng Vương</strong> hoặc <strong>Xưng Hoàng Đế</strong> sẽ mở rộng thêm hạn ngạch sắc lập phi tần!</p></div>`
            : candidates.length === 0
              ? `<div class="ink-card"><p style="margin:0;color:var(--text-muted)">Hiện chưa có giai nhân/tuấn kiệt độc thân nào xuất thế ở tại dã. Hãy nhấn <strong>🎐 Mở Yến Tiệc Tuyển Tú (-220V)</strong> ở góc phải để tìm kiếm lương duyên danh môn!</p></div>`
              : candidates
                  .map((c) => {
                    const isOurs = c.faction === "player_faction" || c.faction === "player_retinue";
                    const inti = c.intimacy || 15;
                    const canDirectMarry = isOurs || inti >= 70;
                    const fastCost = canDirectMarry ? 150 : 300;
                    return `
              <div class="ink-card">
                <div class="char-card-head">
                  ${this.renderAvatarBox(c, "md")}
                  <div class="char-card-info">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <span class="char-card-name" data-char-id="${c.id}">${this.esc(c.name)} (${this.esc(c.courtesy)})</span>
                      <span class="quality-tag ${c.quality}">${this.qualityLabel(c.quality)}</span>
                    </div>
                    <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px">
                      ${GameEngine.getAge(c)} tuổi • ${isOurs ? `<span style="color:#86efac">Thuộc phe ta</span>` : `Tại dã (${GameEngine.getProvinceMeta(c.province).name})`}
                    </div>
                    <div style="font-size:11.5px;color:var(--text-warm)">
                      Võ ${c.war} • Trí ${c.int} • Chính ${c.pol} • Mị ${c.cha} • Thân mật: <strong style="color:${inti >= 70 ? "#86efac" : "#fde047"}">${inti}/100</strong>
                    </div>
                  </div>
                </div>
                <div class="card-footer-btns">
                  ${
                    canDirectMarry
                      ? `<button type="button" class="btn-imperial btn-xs" data-fast-marry="${c.id}">💒 Thành Hôn Ngay (-150V)</button>`
                      : `
                        <button type="button" class="btn-jade btn-xs" data-court-gift="${c.id}">🎁 Tặng Lễ (+22, -120V)</button>
                        <button type="button" class="btn-gold btn-xs" data-fast-marry="${c.id}">⚡ Gia Tốc Đại Hôn (-${fastCost}V)</button>
                      `
                  }
                  <button type="button" class="btn-ink btn-xs" data-char-id="${c.id}">Hồ Sơ</button>
                </div>
              </div>
            `;
                  })
                  .join("")
        }
      </div>

      <!-- MỤC 3: CON CÁI NỐI DÕI, ĐẶC HUẤN & GIA TỐC TRƯỞNG THÀNH -->
      <div class="section-header-bar">
        <h3 class="panel-heading"><span>參</span> Hậu Duệ Nối Dõi, Đặc Huấn &amp; Gia Tốc Trưởng Thành (${children.length})</h3>
        ${
          children.some((c) => GameEngine.getAge(c) < 16)
            ? `<button type="button" class="btn-gold btn-xs" id="btn-auto-mentors">⚡ Tự Chọn Danh Sư Tối Ưu</button>`
            : ""
        }
      </div>
      <div class="cards-grid">
        ${
          children.length === 0
            ? `<div class="ink-card"><p style="margin:0;color:var(--text-muted)">Chưa có con nối dõi. Sau khi kết hôn, hãy dùng <strong>🕯️ Cầu Tự 100%</strong> và <strong>⚡ Gia Tốc Lâm Bồn</strong> ở mục Thê Thiếp phía trên để sớm có quý tử/ái nữ kế thừa đại nghiệp!</p></div>`
            : children
                .map((ch) => {
                  const age = GameEngine.getAge(ch);
                  const isHeir = st.crownPrinceId === ch.id;
                  return `
                <div class="ink-card">
                  <div class="char-card-head">
                    ${this.renderAvatarBox(ch, "md")}
                    <div class="char-card-info">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="char-card-name" data-char-id="${ch.id}">${this.esc(ch.name)} ${isHeir ? "👑" : ""}</span>
                        <span class="quality-tag ${ch.quality || "epic"}">${this.qualityLabel(ch.quality || "epic")}</span>
                      </div>
                      <div style="font-size:12px;color:var(--border-gold-bright)">${age} tuổi (${age < 16 ? "Đang thụ giáo" : "Đã trưởng thành xuất sĩ"}) • ${isHeir ? "Thái Tử / Người Kế Vị" : this.esc(ch.courtTitle || "Công tử/Quận chúa")}</div>
                      <div style="font-size:11.5px;color:var(--text-muted)">Võ ${ch.war} • Trí ${ch.int} • Chính ${ch.pol} • Thống ${ch.lead} • Mị ${ch.cha}</div>
                    </div>
                  </div>
                  ${
                    age < 16
                      ? `
                    <div class="form-group">
                      <label>Thầy Dạy Kèm (Tăng chỉ số mỗi Tết &amp; truyền kỹ năng năm 14 tuổi):</label>
                      <select class="ink-select sel-child-mentor" data-child="${ch.id}">
                        <option value="">-- Chọn danh tướng / mưu sĩ dạy học --</option>
                        ${mentors.map((m) => `<option value="${m.id}" ${ch.mentorId === m.id ? "selected" : ""}>${this.esc(m.name)} (Võ ${m.war}/Trí ${m.int}/Chính ${m.pol})</option>`).join("")}
                      </select>
                    </div>
                  `
                      : ""
                  }
                  <div class="card-footer-btns">
                    <button type="button" class="btn-jade btn-xs" data-child-train="${ch.id}" data-focus="war" title="Tăng +3 Võ lực, +3 Thống soái, +1 Mị lực">⚔️ Rèn Võ (-100V)</button>
                    <button type="button" class="btn-jade btn-xs" data-child-train="${ch.id}" data-focus="scholar" title="Tăng +3 Trí tuệ, +3 Chính trị, +1 Mị lực">📜 Dạy Văn (-100V)</button>
                    ${age < 16 ? `<button type="button" class="btn-gold btn-xs" data-child-grow="${ch.id}" title="Du học lịch luyện tăng +4 tuổi kinh nghiệm & +3 toàn bộ chỉ số">🎓 Gia Tốc Trưởng Thành (-220V)</button>` : ""}
                    ${!isHeir ? `<button type="button" class="btn-gold btn-xs" data-set-heir="${ch.id}">👑 Lập Kế Vị</button>` : `<span class="origin-badge gold">Đích Thống Kế Thừa</span>`}
                    <button type="button" class="btn-ink btn-xs" data-char-id="${ch.id}">Hồ Sơ</button>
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

    container.querySelectorAll("[data-spouse-pray]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.prayForHeir(btn.dataset.spousePray);
        if (res.ok) SoundEngine.playCourtBell();
        this.toast(res.msg, res.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-preg-care]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.acceleratePregnancy(btn.dataset.pregCare, false);
        if (res.ok) SoundEngine.playCoin();
        this.toast(res.msg, res.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-preg-instant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.acceleratePregnancy(btn.dataset.pregInstant, true);
        if (res.ok) SoundEngine.playCourtBell();
        this.toast(res.msg, res.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-spouse-primary]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.promotePrimarySpouse(btn.dataset.spousePrimary);
        SoundEngine.playCourtBell();
        this.toast(res.msg, res.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelector("#btn-hold-matchmaking")?.addEventListener("click", () => {
      const res = GameEngine.holdMarriageSelectionEvent();
      if (res.ok) SoundEngine.playCourtBell();
      this.toast(res.msg, res.ok ? "gold" : "crimson");
      this.refreshAll();
    });

    container.querySelectorAll("[data-court-gift]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.interactWithChar(btn.dataset.courtGift, "gift_gold");
        if (res.ok) SoundEngine.playCoin();
        this.toast(res.msg, res.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-fast-marry]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.fastMarryChar(btn.dataset.fastMarry);
        if (res.ok) SoundEngine.playCourtBell();
        this.toast(res.msg, res.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelector("#btn-auto-mentors")?.addEventListener("click", () => {
      const res = GameEngine.autoAssignAllChildMentors();
      SoundEngine.playClick();
      this.toast(res.msg, res.ok ? "jade" : "crimson");
      this.refreshAll();
    });

    container.querySelectorAll("[data-child-train]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.trainChildSpecial(btn.dataset.childTrain, btn.dataset.focus);
        if (res.ok) SoundEngine.playCoin();
        this.toast(res.msg, res.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-child-grow]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.accelerateChildComingOfAge(btn.dataset.childGrow);
        if (res.ok) SoundEngine.playCourtBell();
        this.toast(res.msg, res.ok ? "gold" : "crimson");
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

  /* ---------------- SUBPAGE 2: NỘI CHÍNH, BỔ NHIỆM & CHÍNH SÁCH QUỐC GIA ---------------- */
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
    const adm = GameEngine.getCityAdminStats(city);
    const discPct = Math.round(Math.min(35, adm.pol * 0.24));
    const eco = GameEngine.getEconomySummary();

    const busyMap = {};
    for (const c of myCities) {
      if (c.governorId) busyMap[c.governorId] = `Thái thú ${c.name}`;
      if (c.viceGovernorId) busyMap[c.viceGovernorId] = `Phó tướng ${c.name}`;
    }

    const buildGeneralOpts = (selectedId) =>
      generals
        .map((g) => {
          const eff = GameEngine.getEffectiveStats(g);
          const tag = busyMap[g.id] && g.id !== selectedId ? ` [${busyMap[g.id]}]` : "";
          return `<option value="${g.id}" ${selectedId === g.id ? "selected" : ""}>${this.esc(g.name)} (Chính ${eff.pol} • Thống ${eff.lead} • Trí ${eff.int})${this.esc(tag)}</option>`;
        })
        .join("");

    container.innerHTML = `
      <!-- Bảng Tổng Quan Thu - Chi Quốc Khố -->
      <div class="ink-card" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <h4 style="color:var(--border-gold);margin:0">📊 Ngân Khố & Thu – Chi Toàn Quốc (${myCities.length} thành trì)</h4>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-gold btn-xs" id="btn-auto-assign-govs">⚡ Tự Động Bổ Nhiệm Tối Ưu Toàn Quốc</button>
            <button type="button" class="btn-ink btn-xs" data-batch-tax="low">Thuế Thấp Toàn Quốc</button>
            <button type="button" class="btn-ink btn-xs" data-batch-tax="normal">Thuế Vừa</button>
            <button type="button" class="btn-ink btn-xs" data-batch-tax="high">Thuế Cao</button>
          </div>
        </div>
        <div class="stat-grid-2" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr));margin-bottom:0">
          <div class="mini-stat"><span>Thu thuế / tháng</span><strong style="color:#fde047">+${GameEngine.fmtGold(eco.grossGold)}</strong></div>
          <div class="mini-stat" title="Quân hướng (${GameEngine.fmtGold(eco.troopGoldCost)}) + Hành chính dân sự (${GameEngine.fmtGold(eco.popGoldCost)}) + Bổng lộc (${GameEngine.fmtGold(eco.salaryCost)})"><span>Chi vàng (Binh + Dân + Quan)</span><strong style="color:#fca5a5">-${GameEngine.fmtGold(eco.totalGoldOut)}/th • -${GameEngine.fmtGold(eco.annualGoldOut)}/năm</strong></div>
          <div class="mini-stat"><span>Vàng ròng / tháng</span><strong style="color:${eco.netGold >= 0 ? "#86efac" : "#f87171"}">${eco.netGold >= 0 ? "+" : ""}${GameEngine.fmtGold(eco.netGold)}</strong></div>
          <div class="mini-stat"><span>Thu lương / tháng</span><strong style="color:#86efac">+${GameEngine.fmtFood(eco.grossFood)}</strong></div>
          <div class="mini-stat" title="Quân lương (${GameEngine.fmtFood(eco.troopFoodCost)}) + Dân thực (${GameEngine.fmtFood(eco.popFoodCost)})"><span>Tiêu lương (Binh + Dân)</span><strong style="color:#fca5a5">-${GameEngine.fmtFood(eco.totalUpkeep)}/th • -${GameEngine.fmtFood(eco.annualFoodOut)}/năm</strong></div>
          <div class="mini-stat"><span>Lương ròng / tháng</span><strong style="color:${eco.netFood >= 0 ? "#86efac" : "#f87171"}">${eco.netFood >= 0 ? "+" : ""}${GameEngine.fmtFood(eco.netFood)}</strong></div>
          <div class="mini-stat"><span>Tổng Dân &amp; Binh</span><strong style="color:#e7cba0">${GameEngine.fmtPop(eco.totalPop)} • ${GameEngine.fmtTroops(eco.totalTroops)}</strong></div>
          <div class="mini-stat"><span>Khoa kỹ / tháng</span><strong style="color:#5eead4">+${eco.totalTech} điểm</strong></div>
        </div>
      </div>

      <div class="filter-strip">
        <strong>Chọn Thành Quản Lý:</strong>
        <select id="sel-gov-city" class="ink-select">
          ${myCities.map((c) => `<option value="${c.id}" ${c.id === city.id ? "selected" : ""}>${this.esc(c.name)} (${GameEngine.getProvinceMeta(c.province).name}) — Dân tâm ${c.publicOrder}%</option>`).join("")}
        </select>

        <div style="margin-left:auto;display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <span style="font-size:12px;color:var(--border-gold)">Ủy Nhiệm Toàn Quốc:</span>
          <button type="button" class="btn-ink btn-xs" data-batch-auto="economy">🌾 Kinh Tế</button>
          <button type="button" class="btn-ink btn-xs" data-batch-auto="military">⚔️ Quân Sự</button>
          <button type="button" class="btn-jade btn-xs" data-batch-auto="balanced">⚖️ Cân Bằng</button>
          <button type="button" class="btn-ink btn-xs" data-batch-auto="off">Tắt Auto</button>
        </div>
      </div>

      <div class="cards-grid" style="margin-bottom:16px">
        <div class="ink-card">
          <h4>🏛️ Phủ Thái Thú & Phó Tướng — ${this.esc(city.name)}</h4>
          <div class="form-group">
            <label>Thái Thú Trấn Thành (Chính trị tăng Thuế/Lương & giảm phí xây dựng):</label>
            <select id="sel-assign-gov" class="ink-select">
              <option value="">-- Khuyết chức Thái Thú --</option>
              ${buildGeneralOpts(city.governorId)}
            </select>
          </div>
          <div class="form-group">
            <label>Phó Tướng / Quân Sư Hiệp Trợ (+35% chỉ số nội chính, khoa kỹ & phòng thủ):</label>
            <select id="sel-assign-vice" class="ink-select">
              <option value="">-- Không bổ nhiệm Phó Tướng --</option>
              ${buildGeneralOpts(city.viceGovernorId)}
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
              <label>Ủy Nhiệm Tự Động:</label>
              <select id="sel-city-auto" class="ink-select">
                <option value="off" ${city.autoMode === "off" ? "selected" : ""}>Thủ Công (Tắt)</option>
                <option value="economy" ${city.autoMode === "economy" ? "selected" : ""}>Ưu Tiên Kinh Tế</option>
                <option value="military" ${city.autoMode === "military" ? "selected" : ""}>Ưu Tiên Quân Sự</option>
                <option value="balanced" ${city.autoMode === "balanced" ? "selected" : ""}>Phát Triển Cân Bằng</option>
              </select>
            </div>
          </div>
        </div>

        <div class="ink-card">
          <h4>📜 Chính Sách Nội Chính & Hiệu Suất ${this.esc(city.name)}</h4>
          <div class="stat-grid-2">
            <div class="mini-stat"><span>Dân số</span><strong>${city.population.toLocaleString("en-US")}</strong></div>
            <div class="mini-stat"><span>Dân tâm / Trị an</span><strong>${city.publicOrder}% / ${city.security}%</strong></div>
            <div class="mini-stat"><span>Tường thành</span><strong>${city.defense}/${city.maxDefense}</strong></div>
            <div class="mini-stat"><span>Hiệu suất Chính trị</span><strong style="color:#fde047">${adm.pol} (-${discPct}% phí xây)</strong></div>
          </div>
          <div class="card-footer-btns" style="margin-top:4px">
            <button type="button" class="btn-jade btn-xs" id="btn-gov-patrol">🛡️ Tuần Tra Trị An (-60V)</button>
            <button type="button" class="btn-gold btn-xs" id="btn-gov-relief">🍚 Cứu Tế Phát Chẩn (-250L)</button>
            <button type="button" class="btn-wood-plaque btn-xs" id="btn-gov-reclaim">🌾 Khẩn Hoang Đồn Điền (-120V)</button>
            <button type="button" class="btn-wood-plaque btn-xs" id="btn-gov-trade">🏮 Hội Chợ Chiêu Thương (-180L)</button>
            <button type="button" class="btn-ink btn-xs" id="btn-gov-repair" ${city.defense >= city.maxDefense ? "disabled" : ""}>🏯 Gia Cố Tường (-90V)</button>
          </div>
        </div>
      </div>

      <div class="cards-grid" style="margin-bottom:14px">
        <div class="ink-card" style="border-color:rgba(234,179,8,0.45)">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <strong style="color:#fde047;font-size:13.5px">⚡ Chấn Hưng Toàn Quốc &amp; Nâng Cấp Đồng Loạt (${myCities.length} thành)</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn-gold btn-xs" id="btn-quick-up-city">⚡ +1 Cả 6 Công Trình (${this.esc(city.name)})</button>
              <button type="button" class="btn-jade btn-xs" id="btn-quick-dev-city">✨ Chấn Hưng ${this.esc(city.name)}</button>
              <button type="button" class="btn-jade btn-xs" data-batch-civic="stabilize" title="Tự động Cứu tế, Tuần tra & Tu sửa tường cho các thành Dân tâm / Trị an thấp">🛡️ An Dân Toàn Quốc</button>
              <button type="button" class="btn-wood-plaque btn-xs" data-batch-civic="reclaim" title="Tổ chức Khẩn hoang đồn điền đồng loạt tại các thành chưa thực hiện trong tháng">🌾 Khẩn Hoang Toàn Quốc</button>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span style="font-size:11.5px;color:var(--text-muted)">Nâng +1 Toàn Quốc:</span>
            ${Object.values(BUILDINGS_META)
              .map((bm) => `<button type="button" class="btn-wood-plaque btn-xs" data-quick-all="${bm.id}">${bm.icon} +1 ${bm.name}</button>`)
              .join("")}
          </div>
        </div>

        ${(() => {
          const gr = GameEngine.getGrainMarketRates();
          return `
        <div class="ink-card" style="border-color:rgba(45,212,191,0.38)">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
            <strong style="color:#99f6e4;font-size:13.5px">⚖️ Thường Bình Thương — Giao Dịch Quân Lương (${this.esc(gr.seasonName)})</strong>
            <span class="origin-badge jade">100V mua ${gr.foodPer100Gold} thạch • 1.000 thạch bán ${gr.goldPer1000Food}V</span>
          </div>
          <div style="font-size:11.5px;color:var(--text-muted)">
            Cân đối quốc khố: Mùa Thu thu mua quân lương giá rẻ tích trữ viễn chinh • Mùa Đông xuất bán lương dư thu về ngân lượng cao.
          </div>
          <div class="card-footer-btns">
            <button type="button" class="btn-jade btn-xs" data-grain-trade="buy" data-grain-amt="5000">🌾 Mua +5.000 thạch</button>
            <button type="button" class="btn-jade btn-xs" data-grain-trade="buy" data-grain-amt="20000">🌾 Mua +2 vạn thạch</button>
            <button type="button" class="btn-gold btn-xs" data-grain-trade="sell" data-grain-amt="5000">🪙 Bán 5.000 thạch</button>
            <button type="button" class="btn-gold btn-xs" data-grain-trade="sell" data-grain-amt="20000">🪙 Bán 2 vạn thạch</button>
          </div>
        </div>
          `;
        })()}
      </div>

      <h3 class="panel-heading" style="margin-bottom:10px"><span>🏗️</span> Nâng Cấp 6 Công Trình Trọng Yếu Tại ${this.esc(city.name)}</h3>
      <div class="cards-grid">
        ${Object.values(BUILDINGS_META)
          .map((bm) => {
            const lv = city.buildings[bm.id] || 1;
            const disc = Math.min(0.35, adm.pol * 0.0024);
            const nextCost = Math.round(bm.baseCost * (1 + lv * 0.55) * (1 - disc));
            return `
            <div class="ink-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong style="font-size:15px;color:var(--border-gold)">${bm.icon} ${bm.name}</strong>
                <span class="origin-badge gold">Cấp ${lv} / 10</span>
              </div>
              <div class="stat-bar-track" style="height:6px"><div class="stat-bar-fill lead" style="width:${lv * 10}%"></div></div>
              <p style="margin:0;font-size:12px;color:var(--text-muted)">${bm.desc}</p>
              <div class="card-footer-btns">
                ${
                  lv < 10
                    ? `
                      <button type="button" class="btn-gold btn-sm" data-up-b="${bm.id}">⬆️ Nâng Cấp ${lv + 1} (${nextCost} V)</button>
                      <button type="button" class="btn-wood-plaque btn-sm" data-up-max="${bm.id}" title="Nâng liên tiếp tới cấp cao nhất có thể với số Vàng hiện có">⚡ Nâng Max</button>
                    `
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
    container.querySelector("#sel-assign-vice").addEventListener("change", (e) => {
      const r = GameEngine.assignViceGovernor(city.id, e.target.value);
      this.toast(r.msg, r.ok ? "jade" : "crimson");
      this.refreshAll();
    });
    container.querySelector("#btn-auto-assign-govs").addEventListener("click", () => {
      const r = GameEngine.autoAssignAllGovernors();
      SoundEngine.playCourtBell();
      this.toast(r.msg, r.ok ? "gold" : "crimson");
      this.refreshAll();
    });
    container.querySelectorAll("[data-batch-tax]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.setAllCitiesTax(btn.dataset.batchTax);
        SoundEngine.playClick();
        this.toast(r.msg, "gold");
        this.refreshAll();
      });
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
    container.querySelector("#btn-gov-reclaim").addEventListener("click", () => {
      const r = GameEngine.reclaimLand(city.id);
      SoundEngine.playCoin();
      this.toast(r.msg, r.ok ? "jade" : "crimson");
      this.refreshAll();
    });
    container.querySelector("#btn-gov-trade").addEventListener("click", () => {
      const r = GameEngine.promoteTrade(city.id);
      SoundEngine.playCoin();
      this.toast(r.msg, r.ok ? "gold" : "crimson");
      this.refreshAll();
    });
    container.querySelector("#btn-gov-repair").addEventListener("click", () => {
      const r = GameEngine.repairCityWalls(city.id);
      SoundEngine.playClick();
      this.toast(r.msg, r.ok ? "jade" : "crimson");
      this.refreshAll();
    });
    container.querySelector("#btn-quick-up-city")?.addEventListener("click", () => {
      const r = GameEngine.quickUpgradeCityAll(city.id);
      if (r.ok) SoundEngine.playCoin();
      this.toast(r.msg, r.ok ? "gold" : "crimson");
      this.refreshAll();
    });
    container.querySelector("#btn-quick-dev-city")?.addEventListener("click", () => {
      const r = GameEngine.quickDevelopCityPackage(city.id);
      if (r.ok) SoundEngine.playCourtBell();
      this.toast(r.msg, r.ok ? "jade" : "crimson");
      this.refreshAll();
    });
    container.querySelectorAll("[data-batch-civic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.batchCivicPolicyAllCities(btn.dataset.batchCivic);
        if (r.ok) SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });
    container.querySelectorAll("[data-grain-trade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.tradeTreasuryGrain(btn.dataset.grainTrade, Number(btn.dataset.grainAmt));
        if (r.ok) SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });
    container.querySelectorAll("[data-quick-all]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.quickUpgradeAllCitiesByType(btn.dataset.quickAll);
        if (r.ok) SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });
    container.querySelectorAll("[data-up-b]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.upgradeBuilding(city.id, btn.dataset.upB);
        if (r.ok) SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });
    container.querySelectorAll("[data-up-max]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.quickUpgradeBuildingToMax(city.id, btn.dataset.upMax);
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
};
