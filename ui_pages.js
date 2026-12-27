/* Tam Quốc Đế Vương — ui_pages.js: mở rộng GameUI
   Trang Chiêu mộ, Quân sự, Ngoại giao & Triều chính */

Object.assign(GameUI, {
  renderRecruitPage(container) {
    const st = GameEngine.state;
    const allAppeared = Object.values(st.characters).filter((c) => c.alive && c.appeared);

    const freeList = allAppeared.filter(
      (c) => c.id !== st.playerId && c.faction === null && !c.isPrisonerOf && !GameEngine.isFactionRuler(c.id)
    );
    const prisonerList = allAppeared.filter((c) => c.isPrisonerOf === "player");
    const enemyList = allAppeared.filter(
      (c) => c.id !== st.playerId && c.faction && c.faction !== "player_faction" && c.faction !== "player_retinue" && !c.isPrisonerOf
    );
    const myList = GameEngine.getPlayerGenerals();

    let source = freeList;
    if (this.recruitSubTab === "prisoner") source = prisonerList;
    else if (this.recruitSubTab === "enemy") source = enemyList;
    else if (this.recruitSubTab === "mine") source = myList;

    // Áp dụng bộ lọc Châu, Phẩm chất, Văn/Võ, Tuổi tác, Từ khóa & Sắp xếp Võ/Trí/Chính
    const f = this.recruitFilters;
    const filtered = source.filter((c) => {
      if (f.province !== "all" && c.province !== f.province) return false;
      if (f.quality !== "all" && c.quality !== f.quality) return false;
      if (f.role === "war" && !GameEngine.isMilitaryGeneral(c)) return false;
      if (f.role === "scholar" && GameEngine.isMilitaryGeneral(c)) return false;
      const age = GameEngine.getAge(c);
      if (f.ageGroup === "young" && age >= 30) return false;
      if (f.ageGroup === "prime" && (age < 30 || age >= 50)) return false;
      if (f.ageGroup === "old" && age < 50) return false;
      if (f.q && !`${c.name} ${c.courtesy}`.toLowerCase().includes(f.q.toLowerCase())) return false;
      return true;
    });

    filtered.sort((a, b) => (b[f.sort] || 0) - (a[f.sort] || 0));

    const warList = filtered.filter((c) => GameEngine.isMilitaryGeneral(c));
    const scholarList = filtered.filter((c) => !GameEngine.isMilitaryGeneral(c));
    const myEnvoys = myList.filter((g) => GameEngine.getAge(g) >= 16);

    const renderDualSections = () => {
      if (filtered.length === 0) {
        return `<div class="ink-card"><p style="margin:0;color:var(--text-muted)">Không có nhân vật nào khớp bộ lọc hiện tại. Khi qua các mốc năm lịch sử (190–245+), danh tướng thế hệ mới sẽ liên tục xuất thế!</p></div>`;
      }
      let html = "";
      if (warList.length > 0) {
        html += `
          <div class="role-section-banner war">
            <span>⚔️ VÕ TƯỚNG CHINH CHIẾN (${warList.length})</span>
            <small>Xung phong hãm trận • Dẫn binh công thành • Đấu tướng</small>
          </div>
          <div class="cards-grid" style="margin-bottom:16px">
            ${warList.slice(0, 36).map((c) => this.renderGeneralRecruitCard(c)).join("")}
          </div>
        `;
      }
      if (scholarList.length > 0) {
        html += `
          <div class="role-section-banner scholar">
            <span>📜 VĂN THẦN MƯU SĨ (${scholarList.length})</span>
            <small>Trị quốc an dân • Mưu lược quân sư • Ngoại giao & Gián điệp</small>
          </div>
          <div class="cards-grid">
            ${scholarList.slice(0, 36).map((c) => this.renderGeneralRecruitCard(c)).join("")}
          </div>
        `;
      }
      return html;
    };

    container.innerHTML = `
      <div class="tabs-bar">
        <button type="button" class="tab-pill ${this.recruitSubTab === "free" ? "active" : ""}" data-rtab="free">🌿 Tướng Tự Do / Tại Dã (${freeList.length})</button>
        <button type="button" class="tab-pill ${this.recruitSubTab === "tavern" ? "active" : ""}" data-rtab="tavern">🍶 Tửu Quán Tìm Kiếm</button>
        <button type="button" class="tab-pill ${this.recruitSubTab === "prisoner" ? "active" : ""}" data-rtab="prisoner">⛓️ Tù Binh Đang Giam (${prisonerList.length})</button>
        <button type="button" class="tab-pill ${this.recruitSubTab === "enemy" ? "active" : ""}" data-rtab="enemy">🕵️ Tướng Phe Địch (${enemyList.length})</button>
        <button type="button" class="tab-pill ${this.recruitSubTab === "mine" ? "active" : ""}" data-rtab="mine">👑 Tướng Dưới Trướng (${myList.length})</button>
      </div>

      ${
        this.recruitSubTab === "mine" && myList.length > 1
          ? (() => {
              const gensCnt = Math.max(0, myList.length - 1);
              const gCost = 140 + gensCnt * 14;
              const fCost = 180 + gensCnt * 18;
              const cdLeft = Math.max(0, 3 - (GameEngine.getTurnIndex() - (st.lastBanquetTurn || 0)));
              const onCd = (st.lastBanquetTurn || 0) > 0 && cdLeft > 0;
              return `
          <div class="ink-card" style="margin-bottom:12px;flex-direction:row;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;border-color:rgba(234,179,8,0.4)">
            <div>
              <strong style="color:#fde047;font-size:13.5px">🍶 Đại Yến Khao Quân Toàn Triều (${gensCnt} thuộc tướng)</strong>
              <div style="font-size:12px;color:var(--text-muted)">Đãi tiệc toàn bộ văn thần võ tướng: đồng loạt tăng <strong>+10 Trung thành, +12 Sức khỏe, +12 Thân mật</strong> (+25 Uy danh, 3 tháng/lần).</div>
            </div>
            <button type="button" id="btn-banquet-all" class="btn-gold btn-sm" ${onCd ? "disabled" : ""}>
              ${onCd ? `⏳ Chờ ${cdLeft} tháng` : `🍶 Mở Đại Yến (-${GameEngine.fmtGold(gCost)}, -${GameEngine.fmtFood(fCost)})`}
            </button>
          </div>
              `;
            })()
          : ""
      }

      ${
        this.recruitSubTab === "tavern"
          ? this.renderTavernSubView()
          : `
        <div class="filter-strip">
          <input type="text" id="flt-q" placeholder="🔍 Tên / Tự tướng..." value="${this.esc(f.q)}" />
          <select id="flt-role" class="ink-select">
            <option value="all" ${f.role === "all" ? "selected" : ""}>Tất cả (⚔️ Võ &amp; 📜 Văn)</option>
            <option value="war" ${f.role === "war" ? "selected" : ""}>⚔️ Võ Tướng (${warList.length})</option>
            <option value="scholar" ${f.role === "scholar" ? "selected" : ""}>📜 Văn Thần (${scholarList.length})</option>
          </select>
          <select id="flt-prov" class="ink-select">
            <option value="all">Tất cả 13 Châu</option>
            ${PROVINCES_DATA.map((p) => `<option value="${p.id}" ${f.province === p.id ? "selected" : ""}>${p.name}</option>`).join("")}
          </select>
          <select id="flt-qual" class="ink-select">
            <option value="all">Mọi Phẩm chất</option>
            <option value="legendary" ${f.quality === "legendary" ? "selected" : ""}>Huyền Thoại (Vàng)</option>
            <option value="epic" ${f.quality === "epic" ? "selected" : ""}>Danh Tướng (Tím)</option>
            <option value="rare" ${f.quality === "rare" ? "selected" : ""}>Tinh Anh (Lam)</option>
            <option value="common" ${f.quality === "common" ? "selected" : ""}>Thường (Xám)</option>
          </select>
          <select id="flt-sort" class="ink-select">
            <option value="war" ${f.sort === "war" ? "selected" : ""}>Xếp theo Võ Lực</option>
            <option value="int" ${f.sort === "int" ? "selected" : ""}>Xếp theo Trí Tuệ</option>
            <option value="pol" ${f.sort === "pol" ? "selected" : ""}>Xếp theo Chính Trị</option>
            <option value="lead" ${f.sort === "lead" ? "selected" : ""}>Xếp theo Thống Soái</option>
            <option value="cha" ${f.sort === "cha" ? "selected" : ""}>Xếp theo Mị Lực</option>
          </select>
          <select id="flt-age" class="ink-select">
            <option value="all">Mọi Độ tuổi</option>
            <option value="young" ${f.ageGroup === "young" ? "selected" : ""}>Trẻ tuổi (&lt; 30)</option>
            <option value="prime" ${f.ageGroup === "prime" ? "selected" : ""}>Tráng niên (30–49)</option>
            <option value="old" ${f.ageGroup === "old" ? "selected" : ""}>Lão tướng (50+)</option>
          </select>
          <div style="margin-left:auto;font-size:12px;color:var(--text-muted)">
            Sứ giả thuyết khách:
            <select id="sel-recruiter-envoy" class="ink-select">
              ${myEnvoys.map((e) => `<option value="${e.id}">${this.esc(e.name)} (Mị ${e.cha}/Trí ${e.int})</option>`).join("")}
            </select>
          </div>
        </div>

        ${renderDualSections()}
      `
      }
    `;

    container.querySelectorAll("[data-rtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundEngine.playClick();
        this.recruitSubTab = btn.dataset.rtab;
        this.renderRecruitPage(container);
      });
    });

    container.querySelector("#btn-banquet-all")?.addEventListener("click", () => {
      const r = GameEngine.banquetAllGenerals();
      if (r.ok) SoundEngine.playCourtBell();
      this.toast(r.msg, r.ok ? "gold" : "crimson");
      this.refreshAll();
    });

    const bindFlt = (id, key) => {
      const el = container.querySelector(id);
      if (!el) return;
      el.addEventListener(el.tagName === "INPUT" ? "input" : "change", () => {
        this.recruitFilters[key] = el.value;
        this.renderRecruitPage(container);
      });
    };
    bindFlt("#flt-q", "q");
    bindFlt("#flt-role", "role");
    bindFlt("#flt-prov", "province");
    bindFlt("#flt-qual", "quality");
    bindFlt("#flt-sort", "sort");
    bindFlt("#flt-age", "ageGroup");

    // Nút hành động trên từng thẻ tướng
    container.querySelectorAll("[data-rec-free]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const envoyId = container.querySelector("#sel-recruiter-envoy")?.value || GameEngine.state.playerId;
        const r = GameEngine.recruitGeneral(btn.dataset.recFree, envoyId);
        SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok && !r.partial ? "jade" : "gold");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-drink-char]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.interactWithChar(btn.dataset.drinkChar, "drink");
        SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-pris-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.handlePrisoner(btn.dataset.char, btn.dataset.prisAct);
        SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-enemy-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const spyId = container.querySelector("#sel-recruiter-envoy")?.value || GameEngine.state.playerId;
        const targetChar = GameEngine.getChar(btn.dataset.char);
        const r = GameEngine.runSpyMission(spyId, targetChar.cityId, btn.dataset.enemyAct, targetChar.id);
        SoundEngine.playClick();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    const btnSearchTavern = container.querySelector("#btn-do-tavern-search");
    if (btnSearchTavern) {
      btnSearchTavern.addEventListener("click", () => {
        const cityId = container.querySelector("#sel-tavern-city")?.value || GameEngine.state.playerLoc;
        const r = GameEngine.tavernSearch(cityId);
        SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    }
  },

  renderTavernSubView() {
    const myCities = GameEngine.getPlayerCities();
    const curCity = GameEngine.getCity(GameEngine.state.playerLoc);
    const searchCities = myCities.length > 0 ? myCities : [curCity];
    const localHeroes = Object.values(GameEngine.state.characters).filter(
      (c) =>
        c.id !== GameEngine.state.playerId &&
        c.alive &&
        c.appeared &&
        c.faction === null &&
        !c.isPrisonerOf &&
        !GameEngine.isFactionRuler(c.id) &&
        c.province === curCity?.province
    );

    return `
      <div class="ink-card" style="margin-bottom:14px">
        <h4>🍶 Tửu Lầu Anh Hùng Hội — Tìm Kiếm Hiền Tài Ẩn Dật</h4>
        <p style="margin:0;font-size:12.5px;color:var(--text-muted)">
          Đãi rượu hỏi thăm bô lão địa phương để phát hiện các danh sĩ ở ẩn (chưa theo phe nào) và tăng mạnh Thân mật giúp chiêu mộ / Kết nghĩa Kim Lan dễ dàng hơn.
        </p>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <select id="sel-tavern-city" class="ink-select" style="max-width:260px">
            ${searchCities
              .filter(Boolean)
              .map((c) => `<option value="${c.id}">${this.esc(c.name)} (${GameEngine.getProvinceMeta(c.province).name})</option>`)
              .join("")}
          </select>
          <button type="button" id="btn-do-tavern-search" class="btn-gold">🍶 Mở Tiệc Tìm Nhân Tài (-50 Vàng)</button>
        </div>
      </div>
      <h4 style="color:var(--border-gold);margin-bottom:10px">Danh Sĩ Tại Dã Đang Có Mặt Ở ${GameEngine.getProvinceMeta(curCity?.province).name} (${localHeroes.length}):</h4>
      <div class="cards-grid">
        ${localHeroes.map((c) => this.renderGeneralRecruitCard(c)).join("") || `<div class="ink-card"><p style="margin:0;color:var(--text-muted)">Chưa thấy danh sĩ tại châu này, hãy bấm "Mở Tiệc Tìm Nhân Tài" để dò hỏi tung tích ẩn sĩ!</p></div>`}
      </div>
    `;
  },

  renderGeneralRecruitCard(c) {
    const eff = GameEngine.getEffectiveStats(c);
    const prov = GameEngine.getProvinceMeta(c.province);
    const fac = c.faction ? GameEngine.state.factions[c.faction] : null;
    const cost = c.quality === "legendary" ? 260 : c.quality === "epic" ? 180 : 100;
    const isMil = GameEngine.isMilitaryGeneral(c);
    const isRuler = GameEngine.isFactionRuler(c.id);
    const isOtherRuler = isRuler && c.id !== GameEngine.state.playerId;

    let footer = "";
    if (isOtherRuler && this.recruitSubTab !== "prisoner") {
      footer = `
        <span class="badge-tag" style="color:#fcd34d;border-color:#d4af37;background:rgba(212,175,55,0.12)">👑 Quân Chủ Một Phương (Không bị mua chuộc)</span>
        <button type="button" class="btn-ink btn-xs" data-char-id="${c.id}">Hồ Sơ</button>
      `;
    } else if (this.recruitSubTab === "free" || this.recruitSubTab === "tavern") {
      const visitTag = (c.difficulty || 1) >= 2 ? ` (${c.visitCount || 0}/${c.difficulty} lần mời)` : "";
      footer = `
        <button type="button" class="btn-gold btn-xs" data-rec-free="${c.id}">📜 Chiêu Mộ${visitTag} (-${cost}V)</button>
        <button type="button" class="btn-jade btn-xs" data-drink-char="${c.id}">🍶 Mời Rượu (-35V)</button>
        <button type="button" class="btn-ink btn-xs" data-char-id="${c.id}">Hồ Sơ</button>
      `;
    } else if (this.recruitSubTab === "prisoner") {
      const ransomVal = c.quality === "legendary" ? 460 : c.quality === "epic" ? 320 : c.quality === "rare" ? 220 : 140;
      footer = isOtherRuler
        ? `
          <button type="button" class="btn-gold btn-xs" data-pris-act="recruit" data-char="${c.id}">🏳️ Bức Toàn Phe Quy Hàng</button>
          <button type="button" class="btn-imperial btn-xs" data-pris-act="execute" data-char="${c.id}">⚔️ Xử Trảm Đoạt Bảo</button>
          <button type="button" class="btn-jade btn-xs" data-pris-act="release" data-char="${c.id}">🕊️ Thả Về (+30 Uy)</button>
        `
        : `
          <button type="button" class="btn-gold btn-xs" data-pris-act="recruit" data-char="${c.id}">🤝 Cho Quy Hàng</button>
          <button type="button" class="btn-wood-plaque btn-xs" data-pris-act="ransom" data-char="${c.id}">💰 Đòi Chuộc (+${ransomVal}V)</button>
          <button type="button" class="btn-jade btn-xs" data-pris-act="release" data-char="${c.id}">🕊️ Thả Về (+30 Uy)</button>
          <button type="button" class="btn-imperial btn-xs" data-pris-act="execute" data-char="${c.id}">⚔️ Chém Đoạt Bảo</button>
        `;
    } else if (this.recruitSubTab === "enemy") {
      footer = `
        <button type="button" class="btn-ink btn-xs" data-enemy-act="sow_discord" data-char="${c.id}">🗣️ Ly Gián (-150V)</button>
        <button type="button" class="btn-gold btn-xs" data-enemy-act="entice" data-char="${c.id}">💰 Chiêu Hàng (-240V)</button>
        <button type="button" class="btn-ink btn-xs" data-char-id="${c.id}">Hồ Sơ</button>
      `;
    } else {
      footer = `
        <button type="button" class="btn-gold btn-xs" data-char-id="${c.id}">📜 Hồ Sơ / Ban Bảo Vật / Thuốc</button>
        ${c.id !== GameEngine.state.playerId ? `<button type="button" class="btn-jade btn-xs" data-drink-char="${c.id}">🍶 Ban Yến (+Trung)</button>` : ""}
      `;
    }

    return `
      <div class="ink-card">
        <div class="char-card-head">
          ${this.renderAvatarBox(c, "md")}
          <div class="char-card-info">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="char-card-name" data-char-id="${c.id}">${isRuler ? "👑 " : ""}${this.esc(c.name)} (${this.esc(c.courtesy)})</span>
              <span class="quality-tag ${c.quality}">${this.qualityLabel(c.quality)}</span>
              <span class="badge-tag" style="font-size:11px;padding:1px 6px;border-color:${isMil ? "#b91c1c" : "#1d4ed8"};color:${isMil ? "#fca5a5" : "#93c5fd"}">${isMil ? "⚔️ Võ" : "📜 Văn"}</span>
            </div>
            <div style="font-size:11.5px;color:var(--text-muted)">
              ${GameEngine.getAge(c)} tuổi • ${prov.name} • ${fac ? `<strong style="color:${fac.color}">${this.esc(fac.name)}</strong>${isRuler ? " (Chủ soái)" : ""}` : "Tại Dã"}
            </div>
            <div style="font-size:11px;color:#fcd34d">✨ ${this.esc(c.skill?.name || "Võ học")} • Thân mật: ${c.intimacy || 15}</div>
          </div>
        </div>
        <div class="char-mini-bars">
          <div><span>Võ</span><strong>${eff.war}</strong></div>
          <div><span>Trí</span><strong>${eff.int}</strong></div>
          <div><span>Chính</span><strong>${eff.pol}</strong></div>
          <div><span>Thống</span><strong>${eff.lead}</strong></div>
          <div><span>Mị</span><strong>${eff.cha}</strong></div>
          <div><span>Trung</span><strong>${eff.loyalty}</strong></div>
        </div>
        <div class="card-footer-btns">${footer}</div>
      </div>
    `;
  },

  /* ---------------- SUBPAGE 4: QUÂN SỰ, 5 BINH CHỦNG & HÀNH QUÂN ---------------- */
  renderMilitaryPage(container) {
    const st = GameEngine.state;
    const myCities = GameEngine.getPlayerCities();

    if (st.stage === "wanderer") {
      const pu = st.resources.personalUnits;
      container.innerHTML = `
        <div class="ink-card" style="margin-bottom:14px">
          <h3>🛡️ Thân Binh & Nghĩa Quân Lãng Khách (${GameEngine.getTotalUnits(pu)} người)</h3>
          <p style="margin:0;color:var(--text-muted)">Chiêu mộ nghĩa dũng đi theo dưới trướng. Khi đủ lực lượng (>= 80 quân), hãy chọn một Huyện thành nhỏ (Cấp 4) trên Bản Đồ để <strong>Dựng Cờ Khởi Nghĩa</strong>!</p>
          <div class="stat-grid-2" style="margin-top:8px">
            <div class="mini-stat"><span>🛡️ Bộ Binh</span><strong>${pu.infantry}</strong></div>
            <div class="mini-stat"><span>🐎 Kỵ Binh</span><strong>${pu.cavalry}</strong></div>
            <div class="mini-stat"><span>🏹 Cung Binh</span><strong>${pu.archer}</strong></div>
            <div class="mini-stat"><span>⛵ Thủy Quân</span><strong>${pu.navy}</strong></div>
          </div>
          <div class="card-footer-btns">
            <button type="button" class="btn-gold btn-sm" data-militia-buy="infantry">Tuyển +60 Bộ Binh</button>
            <button type="button" class="btn-gold btn-sm" data-militia-buy="archer">Tuyển +40 Cung Binh</button>
            <button type="button" class="btn-gold btn-sm" data-militia-buy="cavalry">Tuyển +30 Kỵ Binh</button>
            <button type="button" class="btn-imperial btn-sm" data-act="open-uprising" data-city="${st.playerLoc}">🚩 Dựng Cờ Khởi Nghĩa Tại ${this.esc(GameEngine.getCity(st.playerLoc)?.name)}</button>
          </div>
        </div>
      `;
      container.querySelectorAll("[data-militia-buy]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ut = btn.dataset.militiaBuy;
          const amt = ut === "infantry" ? 60 : ut === "archer" ? 40 : 30;
          const r = GameEngine.recruitPersonalMilitia(ut, amt);
          SoundEngine.playCoin();
          this.toast(r.msg, r.ok ? "jade" : "crimson");
          this.refreshAll();
        });
      });
      return;
    }

    if (myCities.length === 0) {
      container.innerHTML = `<div class="ink-card"><p style="margin:0">Ngài đang làm thuộc tướng, hãy tích lũy công trạng lên chức Thái Thú để nắm binh quyền một thành!</p></div>`;
      return;
    }

    if (!this.milFromCityId || !myCities.some((c) => c.id === this.milFromCityId)) {
      this.milFromCityId = myCities[0].id;
    }
    const fromCity = GameEngine.getCity(this.milFromCityId);
    const generals = GameEngine.getPlayerGenerals().filter((g) => GameEngine.getAge(g) >= 16);

    // Các thành địch trong phạm vi xuất chinh hợp lệ (đi qua thành phe ta/đồng minh, KHÔNG nhảy cóc qua thành/quan ải địch)
    const enemyTargets = [];
    for (const ec of Object.values(st.cities)) {
      if (ec.owner === "player_faction") continue;
      const path = GameEngine.getAttackPathToEnemy(fromCity.id, ec.id, 3);
      if (path) {
        enemyTargets.push({ city: ec, hops: path.length - 1, path });
      }
    }
    enemyTargets.sort((a, b) => a.hops - b.hops);
    const selectedTargetId =
      this.milTargetCityId && enemyTargets.some((t) => t.city.id === this.milTargetCityId)
        ? this.milTargetCityId
        : enemyTargets[0]?.city.id || "";
    this.milTargetCityId = selectedTargetId || null;

    const fromTotalTroops = GameEngine.getTotalUnits(fromCity.units);
    const gBreak = GameEngine.getCityGarrisonBreakdown(fromCity);
    const gPct = Math.min(100, Math.round((fromTotalTroops / Math.max(1, gBreak.max)) * 100));
    if (this.rallyScope === undefined) this.rallyScope = "2";
    if (this.rallyKeepPerCity === undefined) this.rallyKeepPerCity = 1000;

    container.innerHTML = `
      ${this.renderArmyOrders ? this.renderArmyOrders(container) : ""}
      <div class="filter-strip">
        <strong>Căn Cứ Quân Sự Đang Chọn:</strong>
        <select id="sel-mil-city" class="ink-select">
          ${myCities
            .map(
              (c) =>
                `<option value="${c.id}" ${c.id === fromCity.id ? "selected" : ""}>${this.esc(c.name)} — ${GameEngine.fmtTroops(GameEngine.getTotalUnits(c.units))} / ${GameEngine.formatVan(GameEngine.getCityMaxGarrison(c))}</option>`
            )
            .join("")}
        </select>
        <button type="button" class="btn-imperial btn-xs" id="btn-mil-open-quick-march" title="Chuyển ra Bản đồ để nhấn vào thành liền kề điều quân / đánh nhanh">
          ⚡ Kéo Quân Nhanh Trên Bản Đồ
        </button>
        <span style="font-size:12px;color:var(--text-muted);margin-left:auto">
          Khắc chế: 🐎 Kỵ &gt; 🛡️ Bộ &gt; 🏹 Cung &gt; 🐎 Kỵ • ⛵ Thủy x1.45 vùng sông • 🛞 Công thành x3 phá tường/ải
        </span>
      </div>

      <!-- Thanh Sức Chứa Đại Doanh (Tối Đa 10 Vạn Quân) -->
      <div class="garrison-capacity-card">
        <div class="garrison-cap-top">
          <div>
            <strong>⛺ Quy Mô Đại Doanh ${this.esc(fromCity.name)}:</strong>
            <span class="garrison-cap-nums">${GameEngine.fmtTroops(fromTotalTroops)} / ${GameEngine.fmtTroops(gBreak.max)}</span>
            ${gBreak.reached10Van ? `<span class="origin-badge gold">★ ĐẠT ĐẠI DOANH 10 VẠN QUÂN</span>` : `<small style="color:var(--text-muted)">(Tối đa có thể mở tới 10 vạn quân khi đủ điều kiện)</small>`}
          </div>
          <span style="font-size:12px;color:var(--text-warm)">Còn trống: <strong>${GameEngine.fmtTroops(Math.max(0, gBreak.max - fromTotalTroops))}</strong> • Dân số: <strong>${GameEngine.fmtPop(fromCity.population)}</strong></span>
        </div>
        <div class="garrison-bar-track">
          <div class="garrison-bar-fill ${gPct >= 92 ? "crimson" : gPct >= 70 ? "gold" : "jade"}" style="width:${gPct}%"></div>
        </div>
        <div class="garrison-cond-pills">
          <span class="cond-pill ok">🏯 Nền cấp ${fromCity.tier}: +${GameEngine.formatVan(gBreak.baseTier)}</span>
          <span class="cond-pill ${gBreak.barracksLv >= 10 ? "ok" : ""}">⛺ Doanh Trại Lv.${gBreak.barracksLv}/10: +${GameEngine.formatVan(gBreak.barracksCap)} ${gBreak.barracksLv < 10 ? "(Lv.10 mở 5,2 vạn)" : "✓"}</span>
          <span class="cond-pill ${gBreak.wallLv >= 8 ? "ok" : ""}">🧱 Tường Lv.${gBreak.wallLv}/10: +${GameEngine.formatVan(gBreak.wallCap)}</span>
          <span class="cond-pill ${gBreak.popCap >= 15000 ? "ok" : ""}">👥 Dân số: +${GameEngine.formatVan(gBreak.popCap)}/1,8 vạn</span>
          <span class="cond-pill ${gBreak.orderCap > 0 ? "ok" : ""}">❤️ Dân tâm ${fromCity.publicOrder}%: ${gBreak.orderCap > 0 ? "+5.000 ✓" : "cần >=80% (+5.000)"}</span>
          <span class="cond-pill ${gBreak.govCap > 0 ? "ok" : ""}">🎖️ Thái thú Thống ${gBreak.govLead}: ${gBreak.govCap > 0 ? `+${GameEngine.formatVan(gBreak.govCap)} ✓` : "cần >=82 (+5.000~9.000)"}</span>
          ${gBreak.stageCap > 0 ? `<span class="cond-pill ok">👑 Tước vị Vương/Đế: +${GameEngine.formatVan(gBreak.stageCap)} ✓</span>` : `<span class="cond-pill">👑 Xưng Vương/Đế: +5.000~1 vạn</span>`}
        </div>
      </div>

      <div class="section-header-bar">
        <h3 class="panel-heading"><span>壹</span> Tuyển Mộ 5 Binh Chủng Tại ${this.esc(fromCity.name)}</h3>
        <span class="section-sub-hint">Mùa Xuân giảm 20% phí mộ binh • Xưởng Rèn Lv.${fromCity.buildings.forge} giảm thêm ${Math.min(25, (fromCity.buildings.forge - 1) * 3)}%</span>
      </div>
      <div class="cards-grid unit-recruit-grid" style="margin-bottom:18px">
        ${Object.values(UNIT_TYPES)
          .map((ut) => {
            const disabledNavy = ut.id === "navy" && !fromCity.isNaval;
            return `
          <div class="ink-card ${disabledNavy ? "card-muted" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="color:var(--border-gold-bright)">${ut.icon} ${ut.name}</strong>
              <span class="stat-chip">${GameEngine.fmtTroops(fromCity.units[ut.id] || 0)}</span>
            </div>
            <p style="margin:0;font-size:11.5px;color:var(--text-muted)">${ut.desc}${disabledNavy ? " (Thành không giáp sông/biển)" : ""}</p>
            <div class="card-footer-btns">
              <button type="button" class="btn-ink btn-xs" data-rec-unit="${ut.id}" data-amt="250" ${disabledNavy ? "disabled" : ""}>+250</button>
              <button type="button" class="btn-gold btn-xs" data-rec-unit="${ut.id}" data-amt="1000" ${disabledNavy ? "disabled" : ""}>+1.000</button>
              <button type="button" class="btn-jade btn-xs" data-rec-unit="${ut.id}" data-amt="5000" ${disabledNavy ? "disabled" : ""}>+5.000</button>
              <button type="button" class="btn-wood-plaque btn-xs" data-rec-max="${ut.id}" ${disabledNavy ? "disabled" : ""} title="Tuyển tối đa theo Vàng, Lương, Dân số và sức chứa Đại doanh (mỗi đợt tới 2,5 vạn)">⚡ Tối đa</button>
            </div>
          </div>
        `;
          })
          .join("")}
      </div>

      <div class="military-command-grid">
        <div class="ink-card">
          <h4>⚔️ Xuất Chinh Phạt Địch (Từ ${this.esc(fromCity.name)})</h4>
          ${
            st.playerFactionId !== "player_faction"
              ? `<p style="color:var(--text-muted)">Hãy Tạo Phản Cát Cứ trước để tự mình phát động chiến tranh mở cõi!</p>`
              : enemyTargets.length === 0
                ? `<p style="color:var(--text-muted);margin:0">Chưa có thành địch nào nối đường hợp lệ từ <strong>${this.esc(fromCity.name)}</strong> (quân đội chỉ được hành quân qua đất phe ta/đồng minh, không thể nhảy cóc vượt qua thành hay quan ải địch đang chắn đường).</p>`
                : `
            <div class="form-group">
              <label>Mục tiêu thành / quan ải địch (đường hành quân hợp lệ, không vượt qua thành địch):</label>
              <select id="sel-atk-target" class="ink-select">
                ${enemyTargets
                  .map(
                    ({ city: ec, hops }) =>
                      `<option value="${ec.id}" ${ec.id === selectedTargetId ? "selected" : ""}>${this.esc(ec.name)} (${GameEngine.state.factions[ec.owner]?.name || "Vô chủ"}) — ${hops} chặng${ec.isPass ? " [Quan ải]" : ""}${ec.isNaval ? " [Thủy chiến]" : ""}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label>Chủ Soái Thống Binh:</label>
                <select id="sel-atk-cmd" class="ink-select">
                  ${generals.map((g) => `<option value="${g.id}">${this.esc(g.name)} (Thống ${g.lead}/Võ ${g.war}${g.health < 25 ? " — Trọng thương" : ""})</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label>Phó Tướng / Quân Sư:</label>
                <select id="sel-atk-vice" class="ink-select">
                  <option value="">-- Không cử Phó tướng --</option>
                  ${generals.map((g) => `<option value="${g.id}">${this.esc(g.name)} (Trí ${g.int}/Võ ${g.war})</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="form-group">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px">
                <label style="margin:0">Tự chỉnh số binh xuất chinh từ ${this.esc(fromCity.name)} (giữ tối thiểu 200 quân thủ thành):</label>
                <div style="display:flex;gap:5px;flex-wrap:wrap">
                  <button type="button" class="btn-gold btn-xs" data-deploy-preset="max">⚡ Tối đa (giữ 200)</button>
                  <button type="button" class="btn-ink btn-xs" data-deploy-preset="half">⚖️ Chia đôi</button>
                  <button type="button" class="btn-ink btn-xs" data-deploy-preset="zero">🔄 Đặt về 0</button>
                </div>
              </div>
              <div class="deploy-unit-grid">
                ${Object.values(UNIT_TYPES)
                  .map((ut) => {
                    const avail = Math.max(0, Math.floor(fromCity.units[ut.id] || 0));
                    const initRatio = fromTotalTroops > 200 ? Math.min(0.75, (fromTotalTroops - 200) / fromTotalTroops) : 0;
                    const initVal = Math.floor(avail * initRatio);
                    return `
                      <div class="deploy-unit-row">
                        <span class="deploy-unit-name">${ut.icon} ${ut.name} <small>(có ${avail.toLocaleString("vi-VN")})</small></span>
                        <input type="range" class="deploy-unit-range" id="rng-deploy-${ut.id}" data-unit="${ut.id}" min="0" max="${avail}" step="10" value="${initVal}" ${avail === 0 ? "disabled" : ""} />
                        <input type="number" class="deploy-unit-num" id="inp-deploy-${ut.id}" data-unit="${ut.id}" min="0" max="${avail}" step="10" value="${initVal}" ${avail === 0 ? "disabled" : ""} />
                      </div>
                    `;
                  })
                  .join("")}
              </div>
            </div>
            <div id="mil-campaign-forecast" class="campaign-forecast-box"></div>
            <button type="button" id="btn-launch-campaign" class="btn-imperial">🥁 Nổi Trống Xuất Chinh!</button>
          `
          }
        </div>

        <div style="display:flex;flex-direction:column;gap:12px">
          <!-- KHỐI GOM BINH NHANH TRONG VÙNG KỀ CẬN -->
          <div class="ink-card">
            <h4>📯 Gom Binh Nhanh Vùng Phụ Cận Về ${this.esc(fromCity.name)}</h4>
            <div style="font-size:12px;color:var(--text-muted)">
              Hội quân từ các thành phe ta nối liền quanh <strong>${this.esc(fromCity.name)}</strong>, tự động để lại đúng định mức quân phòng thủ ở từng thành sau khi gom.
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label>Phạm vi vùng gom binh:</label>
                <select id="sel-rally-scope" class="ink-select">
                  <option value="1" ${this.rallyScope === "1" ? "selected" : ""}>1 chặng (Các thành liền kề)</option>
                  <option value="2" ${this.rallyScope === "2" ? "selected" : ""}>2 chặng (Vùng phụ cận)</option>
                  <option value="3" ${this.rallyScope === "3" ? "selected" : ""}>3 chặng (Đại quân khu)</option>
                  <option value="province" ${this.rallyScope === "province" ? "selected" : ""}>Cùng Châu nối liền (${this.esc(GameEngine.getProvinceMeta(fromCity.province).name)})</option>
                </select>
              </div>
              <div class="form-group">
                <label>Số binh để lại mỗi thành sau khi gom (tối thiểu 200):</label>
                <input type="number" id="inp-rally-keep" min="200" max="50000" step="100" value="${this.rallyKeepPerCity}" />
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
              <small style="color:var(--text-muted)">Mức giữ lại nhanh:</small>
              ${[200, 500, 1000, 2000, 3000, 5000]
                .map(
                  (kv) =>
                    `<button type="button" class="btn-ink btn-xs" data-rally-keep="${kv}">${kv.toLocaleString("vi-VN")}</button>`
                )
                .join("")}
            </div>
            <div id="mil-rally-preview" class="campaign-forecast-box" style="margin-bottom:4px"></div>
            <button type="button" id="btn-exec-rally" class="btn-jade" ${myCities.length < 2 ? "disabled" : ""}>
              📯 Phát Lệnh Gom Binh Về ${this.esc(fromCity.name)}
            </button>
          </div>

          <!-- KHỐI ĐIỀU ĐỘNG ĐƠN LẺ GIỮA 2 THÀNH -->
          <div class="ink-card">
            <h4>🚚 Điều Động Tiếp Viện Giữa 2 Thành</h4>
            <div class="form-row-2">
              <div class="form-group">
                <label>Thành nhận tiếp viện (theo cầu nối lãnh thổ):</label>
                <select id="sel-transfer-dst" class="ink-select">
                  ${myCities
                    .filter((c) => c.id !== fromCity.id)
                    .map((c) => ({
                      c,
                      path: GameEngine.getFriendlyTransitPath(fromCity.id, c.id, "player_faction", true)
                    }))
                    .sort((a, b) => {
                      const ha = a.path ? a.path.length : 999;
                      const hb = b.path ? b.path.length : 999;
                      return ha - hb;
                    })
                    .map(({ c, path }) => {
                      const hopLbl = path ? `— ${path.length - 1} chặng` : "— [Bị chia cắt]";
                      return `<option value="${c.id}" ${!path ? "disabled" : ""}>${this.esc(c.name)} (${GameEngine.fmtTroops(GameEngine.getTotalUnits(c.units))}) ${hopLbl}</option>`;
                    })
                    .join("")}
                </select>
              </div>
              <div class="form-group">
                <label>Tỷ lệ điều động từ ${this.esc(fromCity.name)}:</label>
                <select id="sel-transfer-ratio" class="ink-select">
                  <option value="0.25">25% binh lực</option>
                  <option value="0.5" selected>50% binh lực</option>
                  <option value="0.75">75% binh lực</option>
                  <option value="0.95">Tối đa (giữ 200 quân)</option>
                </select>
              </div>
            </div>
            <div id="mil-transfer-preview" class="campaign-forecast-box" style="margin-bottom:6px"></div>
            <button type="button" id="btn-transfer-troops" class="btn-ink" ${myCities.length < 2 ? "disabled" : ""}>🚩 Điều Động Tiếp Viện</button>
          </div>
        </div>
      </div>
    `;

    const readDeployUnits = () => {
      const units = {};
      for (const k of Object.keys(UNIT_TYPES)) {
        const inp = container.querySelector(`#inp-deploy-${k}`);
        const avail = Math.max(0, Math.floor(fromCity.units[k] || 0));
        units[k] = Math.max(0, Math.min(avail, Math.floor(Number(inp?.value) || 0)));
      }
      return units;
    };

    const setDeployUnits = (unitsMap) => {
      for (const k of Object.keys(UNIT_TYPES)) {
        const avail = Math.max(0, Math.floor(fromCity.units[k] || 0));
        const val = Math.max(0, Math.min(avail, Math.floor(unitsMap[k] || 0)));
        const inp = container.querySelector(`#inp-deploy-${k}`);
        const rng = container.querySelector(`#rng-deploy-${k}`);
        if (inp) inp.value = String(val);
        if (rng) rng.value = String(val);
      }
    };

    const updateForecast = () => {
      const box = container.querySelector("#mil-campaign-forecast");
      if (!box) return;
      const targetId = container.querySelector("#sel-atk-target")?.value;
      const entry = enemyTargets.find((t) => t.city.id === targetId);
      if (!entry) {
        box.innerHTML = "";
        return;
      }
      const ec = entry.city;
      const hops = entry.hops;
      const deployUnits = readDeployUnits();
      const sentTroops = GameEngine.getTotalUnits(deployUnits);
      const keptTroops = Math.max(0, fromTotalTroops - sentTroops);
      const enemyTroops = GameEngine.getTotalUnits(ec.units);
      const isWinter = st.month >= 11 || st.month <= 1;
      const foodCost = GameEngine.calculateMarchFoodCost(Math.max(0, sentTroops), hops);
      const routeNames = entry.path.map((cid) => GameEngine.getCity(cid)?.name || cid).join(" → ");
      const activeFood = GameEngine.getActiveFood();
      const alerts = [];
      if (sentTroops < 200) alerts.push("⚠️ Cần tự chọn xuất kích tối thiểu 200 quân.");
      if (keptTroops < 200) alerts.push(`⚠️ Phải giữ lại tối thiểu 200 quân thủ thành ${fromCity.name} (hiện giữ ${GameEngine.fmtTroops(keptTroops)}).`);
      if (activeFood < foodCost) alerts.push(`⚠️ Thiếu lương thảo (cần ${GameEngine.fmtFood(foodCost)}, hiện có ${GameEngine.fmtFood(activeFood)}).`);
      if (ec.isPass) alerts.push("🏰 Quan ải kiên cố: phòng thủ rất mạnh, nên mang theo 🛞 Xe Công Thành.");
      if (ec.isNaval) alerts.push("⛵ Vùng sông nước: ⛵ Thủy Quân được nhân x1.45 chiến lực.");
      if (isWinter) alerts.push("❄️ Mùa Đông giá rét: hao phí lương thảo tiếp tế x2!");

      box.innerHTML = `
        <div style="font-weight:700;color:var(--border-gold-bright);margin-bottom:4px">📋 Dự Báo Chiến Dịch (${hops} chặng tiếp tế)</div>
        <div style="color:var(--text-muted);margin-bottom:4px">Tuyến hành quân: <strong style="color:var(--text-ivory)">${this.esc(routeNames)}</strong></div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:4px">
          <span>⚔️ Xuất kích: <strong style="color:${sentTroops >= 200 ? "#86efac" : "#f87171"}">${GameEngine.fmtTroops(sentTroops)}</strong></span>
          <span>🛡️ Giữ thành: <strong style="color:${keptTroops >= 200 ? "var(--text-ivory)" : "#f87171"}">${GameEngine.fmtTroops(keptTroops)}</strong></span>
          <span>🏯 Quân địch: <strong style="color:#fca5a5">${GameEngine.fmtTroops(enemyTroops)}</strong> (Tường Lv.${ec.buildings?.wall || 1})</span>
          <span>🌾 Lương cần: <strong style="color:${activeFood >= foodCost ? "#fcd34d" : "#f87171"}">${GameEngine.fmtFood(foodCost)}</strong></span>
        </div>
        ${alerts.length ? `<div style="color:#fca5a5;margin-top:4px;line-height:1.45">${alerts.join("<br/>")}</div>` : `<div style="color:#86efac">✅ Điều kiện hành quân, binh lực &amp; lương thảo đều sẵn sàng!</div>`}
      `;
    };

    const updateRallyPreview = () => {
      const rBox = container.querySelector("#mil-rally-preview");
      if (!rBox) return;
      const scope = container.querySelector("#sel-rally-scope")?.value || "2";
      const keep = Math.max(200, Math.floor(Number(container.querySelector("#inp-rally-keep")?.value) || 1000));
      this.rallyScope = scope;
      this.rallyKeepPerCity = keep;
      const plan = GameEngine.previewRegionalRally(fromCity.id, scope, keep);
      const activeFood = GameEngine.getActiveFood();
      if (plan.neighborsCount === 0) {
        rBox.innerHTML = `<span style="color:var(--text-muted)">Chưa có thành phe ta nào nối liền trong phạm vi này quanh ${this.esc(fromCity.name)}.</span>`;
        return;
      }
      if (plan.totalMove <= 0) {
        rBox.innerHTML = `<span style="color:var(--text-muted)">Có ${plan.neighborsCount} thành lân cận trong vùng, nhưng chưa thành nào dư quân trên mức giữ lại <strong>${GameEngine.fmtTroops(plan.keep)}</strong>/thành (hoặc ${this.esc(fromCity.name)} đã đầy doanh trại).</span>`;
        return;
      }
      const srcListTxt = plan.sources
        .slice(0, 5)
        .map((s) => `${this.esc(s.city.name)} (+${GameEngine.formatVan(s.moveCount)}, giữ ${GameEngine.formatVan(s.leftAfter)})`)
        .join(" • ");
      rBox.innerHTML = `
        <div style="font-weight:700;color:#99f6e4;margin-bottom:3px">
          📯 Dự kiến gom: +${GameEngine.fmtTroops(plan.totalMove)} từ ${plan.sources.length}/${plan.neighborsCount} thành trong vùng
        </div>
        <div style="color:var(--text-warm);margin-bottom:3px">
          Sau khi gom tại ${this.esc(fromCity.name)}: <strong>${GameEngine.fmtTroops(plan.afterTarget)} / ${GameEngine.fmtTroops(plan.maxCap)}</strong> • Lương tiếp tế: <strong style="color:${activeFood >= plan.foodCost ? "#fde047" : "#f87171"}">${GameEngine.fmtFood(plan.foodCost)}</strong>
        </div>
        <div style="font-size:11.5px;color:var(--text-muted)">Chi tiết: ${srcListTxt}${plan.sources.length > 5 ? ` và ${plan.sources.length - 5} thành khác` : ""}</div>
      `;
    };

    const updateTransferPreview = () => {
      const tBox = container.querySelector("#mil-transfer-preview");
      if (!tBox) return;
      const dstId = container.querySelector("#sel-transfer-dst")?.value;
      const ratio = Number(container.querySelector("#sel-transfer-ratio")?.value) || 0.5;
      const dstCity = dstId ? GameEngine.getCity(dstId) : null;
      if (!dstCity) {
        tBox.innerHTML = `<span style="color:var(--text-muted)">Chưa có thành nhận tiếp viện nào có cầu nối thông suốt với ${this.esc(fromCity.name)}.</span>`;
        return;
      }
      const path = GameEngine.getFriendlyTransitPath(fromCity.id, dstCity.id, "player_faction", true);
      if (!path) {
        tBox.innerHTML = `<span style="color:#f87171">⚠️ Đường tiếp tế từ ${this.esc(fromCity.name)} tới ${this.esc(dstCity.name)} đang bị lãnh thổ địch chia cắt!</span>`;
        return;
      }
      const hops = path.length - 1;
      const maxRatio = fromTotalTroops > 200 ? Math.min(ratio, (fromTotalTroops - 200) / fromTotalTroops) : 0;
      const dstCap = GameEngine.getCityMaxGarrison(dstCity);
      const room = Math.max(0, dstCap - GameEngine.getTotalUnits(dstCity.units));
      let estMove = 0;
      for (const k of Object.keys(UNIT_TYPES)) {
        if (k === "navy" && !dstCity.isNaval) continue;
        estMove += Math.floor((fromCity.units[k] || 0) * maxRatio);
      }
      estMove = Math.min(estMove, room);
      const foodNeed = estMove > 0 ? GameEngine.calculateMarchFoodCost(estMove, hops) : 0;
      const routeTxt = path.map((cid) => GameEngine.getCity(cid)?.name || cid).join(" → ");
      const activeFood = GameEngine.getActiveFood();
      tBox.innerHTML = `
        <div style="color:var(--text-muted);margin-bottom:3px">Tuyến vận binh (${hops} chặng): <strong style="color:var(--text-ivory)">${this.esc(routeTxt)}</strong></div>
        <div>Dự kiến chuyển: <strong style="color:#99f6e4">${GameEngine.fmtTroops(estMove)}</strong> • Lương tiếp tế: <strong style="color:${activeFood >= foodNeed ? "#fde047" : "#f87171"}">${GameEngine.fmtFood(foodNeed)}</strong></div>
      `;
    };

    this.bindArmyOrders(container);
    updateForecast();
    updateRallyPreview();
    updateTransferPreview();

    container.querySelector("#sel-mil-city").addEventListener("change", (e) => {
      this.milFromCityId = e.target.value;
      this.renderMilitaryPage(container);
    });

    container.querySelector("#sel-transfer-dst")?.addEventListener("change", updateTransferPreview);
    container.querySelector("#sel-transfer-ratio")?.addEventListener("change", updateTransferPreview);

    container.querySelector("#btn-mil-open-quick-march")?.addEventListener("click", () => {
      this.switchTab("map");
      MapRenderer.centerOnCity(fromCity.id);
      MapRenderer.enterQuickMarch(fromCity.id);
    });

    container.querySelector("#sel-rally-scope")?.addEventListener("change", updateRallyPreview);
    container.querySelector("#inp-rally-keep")?.addEventListener("input", updateRallyPreview);
    container.querySelectorAll("[data-rally-keep]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = container.querySelector("#inp-rally-keep");
        if (inp) inp.value = btn.dataset.rallyKeep;
        updateRallyPreview();
      });
    });

    container.querySelector("#btn-exec-rally")?.addEventListener("click", () => {
      const scope = container.querySelector("#sel-rally-scope")?.value || "2";
      const keep = Math.max(200, Math.floor(Number(container.querySelector("#inp-rally-keep")?.value) || 1000));
      const r = GameEngine.rallyRegionalTroops(fromCity.id, scope, keep);
      if (r.ok) SoundEngine.playWarDrum();
      this.toast(r.msg, r.ok ? "jade" : "crimson");
      this.refreshAll();
    });

    const selTarget = container.querySelector("#sel-atk-target");
    if (selTarget) {
      selTarget.addEventListener("change", (e) => {
        this.milTargetCityId = e.target.value;
        updateForecast();
      });
    }

    container.querySelectorAll(".deploy-unit-range").forEach((rng) => {
      rng.addEventListener("input", () => {
        const u = rng.dataset.unit;
        const inp = container.querySelector(`#inp-deploy-${u}`);
        if (inp) inp.value = rng.value;
        updateForecast();
      });
    });
    container.querySelectorAll(".deploy-unit-num").forEach((inp) => {
      inp.addEventListener("input", () => {
        const u = inp.dataset.unit;
        const avail = Math.max(0, Math.floor(fromCity.units[u] || 0));
        const clamped = Math.max(0, Math.min(avail, Math.floor(Number(inp.value) || 0)));
        const rng = container.querySelector(`#rng-deploy-${u}`);
        if (rng) rng.value = String(clamped);
        updateForecast();
      });
    });
    container.querySelectorAll("[data-deploy-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.deployPreset;
        const next = {};
        if (mode === "zero") {
          for (const k of Object.keys(UNIT_TYPES)) next[k] = 0;
        } else if (mode === "half") {
          const ratio = fromTotalTroops > 200 ? Math.min(0.5, (fromTotalTroops - 200) / fromTotalTroops) : 0;
          for (const k of Object.keys(UNIT_TYPES)) next[k] = Math.floor((fromCity.units[k] || 0) * ratio);
        } else if (mode === "max") {
          let keepLeft = 200;
          for (const k of Object.keys(UNIT_TYPES)) {
            const avail = Math.max(0, Math.floor(fromCity.units[k] || 0));
            const keepHere = Math.min(avail, keepLeft);
            keepLeft -= keepHere;
            next[k] = avail - keepHere;
          }
        }
        setDeployUnits(next);
        updateForecast();
      });
    });

    container.querySelectorAll("[data-rec-unit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.recruitCityTroops(fromCity.id, btn.dataset.recUnit, Number(btn.dataset.amt));
        if (r.ok) SoundEngine.playWarDrum();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-rec-max]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.recruitCityTroopsMax(fromCity.id, btn.dataset.recMax);
        if (r.ok) SoundEngine.playWarDrum();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    const btnAtk = container.querySelector("#btn-launch-campaign");
    if (btnAtk) {
      btnAtk.addEventListener("click", () => {
        const targetId = container.querySelector("#sel-atk-target")?.value;
        const cmdId = container.querySelector("#sel-atk-cmd")?.value;
        const viceId = container.querySelector("#sel-atk-vice")?.value || null;
        const customUnits = readDeployUnits();
        if (!targetId) return this.toast("Không có mục tiêu lân cận hợp lệ.", "crimson");
        const r = GameEngine.startCampaignBattle(fromCity.id, targetId, cmdId, viceId, customUnits);
        if (!r.ok) return this.toast(r.msg, "crimson");
        SoundEngine.playWarDrum();
        this.refreshAll();
      });
    }

    const btnTr = container.querySelector("#btn-transfer-troops");
    if (btnTr) {
      btnTr.addEventListener("click", () => {
        const dstId = container.querySelector("#sel-transfer-dst")?.value;
        if (!dstId) return this.toast("Không có thành nhận tiếp viện hợp lệ.", "crimson");
        const ratio = Number(container.querySelector("#sel-transfer-ratio")?.value) || 0.5;
        const r = GameEngine.transferCityTroops(fromCity.id, dstId, ratio);
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    }
  },

  /* ---------------- SUBPAGE 5: NGOẠI GIAO & MẬT THÁM ---------------- */
  renderDiplomacyPage(container) {
    const st = GameEngine.state;
    const myFac = st.factions.player_faction;
    const activeFactions = Object.values(st.factions).filter((f) => f.alive && f.id !== "player_faction");
    const spies = GameEngine.getPlayerGenerals().filter((g) => GameEngine.getAge(g) >= 16);
    const enemyCities = Object.values(st.cities).filter((c) => c.owner !== "player_faction");

    container.innerHTML = `
      <div class="ink-card" style="margin-bottom:16px">
        <h4>🕵️ Phái Mật Thám Tế Tác Sang Thành Địch</h4>
        <div class="form-row-2">
          <div class="form-group">
            <label>Mật thám thực thi (Trí tuệ / Võ lực cao):</label>
            <select id="sel-spy-agent" class="ink-select">
              ${spies.map((s) => `<option value="${s.id}">${this.esc(s.name)} (Trí ${s.int} • Võ ${s.war})</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Thành địch mục tiêu:</label>
            <select id="sel-spy-city" class="ink-select">
              ${enemyCities.map((c) => `<option value="${c.id}" ${c.id === MapRenderer.selectedCityId ? "selected" : ""}>${this.esc(c.name)} (${st.factions[c.owner]?.name})</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="card-footer-btns">
          <button type="button" class="btn-jade btn-sm" data-spy-m="scout">👁️ Do Thám Quân Số (60V)</button>
          <button type="button" class="btn-ink btn-sm" data-spy-m="rumor">🗣️ Phao Tin Đồn Giảm Dân Tâm (120V)</button>
          <button type="button" class="btn-gold btn-sm" data-spy-m="burn_food">🔥 Đốt Kho Lương Địch (160V)</button>
          <button type="button" class="btn-imperial btn-sm" data-spy-m="assassinate">🗡️ Ám Sát Thái Thú Địch (280V - Rủi ro cao)</button>
        </div>
      </div>

      <div class="section-header-bar" style="margin-bottom:10px">
        <h3 class="panel-heading"><span>🌐</span> Bang Giao Chư Hầu Thiên Hạ (${activeFactions.length} Thế Lực)</h3>
        <button type="button" class="btn-gold btn-sm" data-act="open-rankings">🏆 Xem Thiên Hạ Bá Đồ</button>
      </div>
      ${!myFac ? `<p style="color:var(--text-muted)">Khi dựng cờ trở thành Chư hầu độc lập, ngài có thể Kết minh, Thông thương, Thông gia, Hợp kích và Bức hàng các thế lực dưới đây.</p>` : ""}
      <table class="ink-table">
        <thead>
          <tr>
            <th>Thế Lực</th>
            <th>Thành Trì</th>
            <th>Quốc Khố / Lương</th>
            <th>Quan Hệ</th>
            <th>Trạng Thái</th>
            <th>Mưu Lược Ngoại Giao</th>
          </tr>
        </thead>
        <tbody>
          ${activeFactions
            .map((f) => {
              const cCount = Object.values(st.cities).filter((c) => c.owner === f.id).length;
              const rel = myFac ? (myFac.relations[f.id] ?? 0) : 0;
              const nowT = GameEngine.getTurnIndex();
              const isAllied = myFac && (myFac.allies[f.id] || 0) > nowT;
              const hasTrade = myFac && (st.tradePacts?.[f.id] || 0) > nowT;
              const statusBadges = [];
              if (isAllied) statusBadges.push(`<span style="color:#5eead4">🤝 Đồng minh (${myFac.allies[f.id] - nowT}th)</span>`);
              if (hasTrade) statusBadges.push(`<span style="color:#fde047">🐪 Thông thương (+45V/th)</span>`);
              if (statusBadges.length === 0) {
                statusBadges.push(rel <= -50 ? `<span style="color:#f87171">⚔️ Thù địch</span>` : "Trung lập");
              }
              return `
              <tr>
                <td><span class="faction-pill" style="background:${f.color};color:${f.textColor}">${this.esc(f.name)}</span></td>
                <td><strong>${cCount}</strong> thành</td>
                <td>${GameEngine.fmtGold(f.gold)} / ${GameEngine.fmtFood(f.food)}</td>
                <td style="color:${rel >= 30 ? "#4ade80" : rel <= -30 ? "#f87171" : "#dfd3bd"}"><strong>${rel}</strong></td>
                <td style="font-size:11.5px;line-height:1.4">${statusBadges.join("<br/>")}</td>
                <td>
                  ${
                    myFac
                      ? `
                    <div style="display:flex;gap:4px;flex-wrap:wrap">
                      <button type="button" class="btn-ink btn-xs" data-dip="gift" data-fac="${f.id}">🎁 Tặng Lễ (250V)</button>
                      ${f.id !== "han_trieu" ? `<button type="button" class="btn-wood-plaque btn-xs" data-dip="trade_pact" data-fac="${f.id}">🐪 Thông Thương (150V)</button>` : ""}
                      <button type="button" class="btn-jade btn-xs" data-dip="ally" data-fac="${f.id}">🤝 Kết Minh</button>
                      <button type="button" class="btn-gold btn-xs" data-dip="marriage_ally" data-fac="${f.id}">💒 Thông Gia</button>
                      ${isAllied ? `<button type="button" class="btn-gold btn-xs" data-dip="joint_attack" data-fac="${f.id}">📯 Mời Hợp Kích</button>` : ""}
                      <button type="button" class="btn-ink btn-xs" data-dip="demand_surrender" data-fac="${f.id}">📜 Bức Hàng</button>
                      <button type="button" class="btn-imperial btn-xs" data-dip="declare_war" data-fac="${f.id}">⚔️ Tuyên Chiến</button>
                    </div>
                  `
                      : st.stage === "wanderer" && f.id !== "han_trieu"
                        ? `
                    <button type="button" class="btn-jade btn-xs" data-act="join-lord" data-fac="${f.id}">🙇 Đầu Quân</button>
                  `
                        : "-"
                  }
                </td>
              </tr>
            `;
            })
            .join("")}
        </tbody>
      </table>
    `;

    container.querySelectorAll("[data-spy-m]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const spyId = container.querySelector("#sel-spy-agent")?.value;
        const cityId = container.querySelector("#sel-spy-city")?.value;
        const r = GameEngine.runSpyMission(spyId, cityId, btn.dataset.spyM);
        SoundEngine.playSwordClash();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-dip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.diplomacyAction(btn.dataset.fac, btn.dataset.dip);
        SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });
  },

  /* ---------------- SUBPAGE 6: TRIỀU CHÍNH, KHOA KỸ & XƯNG VƯƠNG / ĐẾ ---------------- */
  renderCourtPage(container) {
    const st = GameEngine.state;
    const p = GameEngine.getPlayer();
    const myProvs = GameEngine.getControlledProvinces("player_faction");
    const myCities = GameEngine.getPlayerCities();
    const hasSeal = GameEngine.playerHasImperialSeal();
    const spouses = (p.spouses || []).map((id) => GameEngine.getChar(id)).filter(Boolean);
    const children = (p.children || []).map((id) => GameEngine.getChar(id)).filter(Boolean);
    const ministers = GameEngine.getPlayerGenerals().filter((g) => g.id !== p.id && GameEngine.getAge(g) >= 16);

    container.innerHTML = `
      <div class="cards-grid" style="margin-bottom:18px">
        <div class="ink-card">
          <h4>👑 Đại Điển Xưng Vương & Đăng Cơ Hoàng Đế</h4>
          <div style="font-size:12px;color:var(--text-muted)">
            • Châu trọn vẹn đang giữ: <strong>${myProvs.length} / 13 Châu</strong> (${myCities.length}/${Object.keys(st.cities).length} thành)<br/>
            • Lạc Dương / Trường An: <strong>${st.cities.lac_duong?.owner === "player_faction" || st.cities.truong_an?.owner === "player_faction" ? "Đã kiểm soát ✅" : "Chưa nắm giữ"}</strong><br/>
            • Ngọc Tỷ Truyền Quốc: <strong>${hasSeal ? "Đang sở hữu ✅" : st.imperialSealOwnerFaction ? `Đang ở phe ${st.factions[st.imperialSealOwnerFaction]?.name || "chư hầu"}` : "Xuất hiện năm 191"}</strong>
          </div>

          ${
            st.stage === "warlord"
              ? `
            <div class="form-row-2" style="margin-top:6px">
              <input type="text" id="inp-king-title" value="Tần Vương" placeholder="Vương hiệu (VD: Hán Trung Vương)" />
              <button type="button" id="btn-proclaim-king" class="btn-gold" ${GameEngine.canProclaimKing() ? "" : "disabled"}>👑 Tế Đàn Xưng Vương</button>
            </div>
            <small style="color:var(--text-dim)">Cần >= 3 Châu trọn vẹn (hoặc >= 22 thành trì) để Xưng Vương.</small>
          `
              : ""
          }

          ${
            st.stage !== "emperor"
              ? `
            <div style="border-top:1px solid var(--border-gold-subtle);padding-top:8px;margin-top:4px;display:flex;flex-direction:column;gap:6px">
              <div class="form-row-2">
                <input type="text" id="inp-dynasty-name" value="Đại Việt" placeholder="Quốc hiệu (VD: Đại Hán, Đại Đường)" />
                <input type="text" id="inp-era-name" value="Thiên Mệnh" placeholder="Niên hiệu (VD: Kiến An)" />
              </div>
              <div class="form-row-2">
                <select id="sel-empress" class="ink-select">
                  <option value="">-- Sắc phong Hoàng Hậu --</option>
                  ${spouses.map((s) => `<option value="${s.id}">${this.esc(s.name)}</option>`).join("")}
                </select>
                <select id="sel-crown-prince" class="ink-select">
                  <option value="">-- Sắc lập Hoàng Thái Tử --</option>
                  ${children.map((c) => `<option value="${c.id}">${this.esc(c.name)}</option>`).join("")}
                </select>
              </div>
              <button type="button" id="btn-proclaim-emperor" class="btn-imperial" ${GameEngine.canProclaimEmperor() ? "" : "disabled"}>🐉 Lập Quốc Hiệu — Xưng Hoàng Đế!</button>
            </div>
          `
              : `<div class="origin-badge gold" style="padding:8px;font-size:13px;text-align:center">🐉 Đương Kim Thiên Tử Hoàng Triều ${this.esc(st.factions.player_faction?.name)} • Niên Hiệu ${this.esc(st.factions.player_faction?.eraName)}</div>`
          }
        </div>

        <div class="ink-card">
          <h4>🐪 Thương Đoàn Tây Vực & Thần Dược Hoa Đà (Làm mới mỗi năm)</h4>
          <div style="font-size:11.5px;color:var(--text-muted)">Mua Thần binh, Chiến mã, Binh thư hoặc Linh chi kéo dài thọ mệnh cho danh tướng.</div>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:190px;overflow-y:auto">
            ${
              st.merchantStock
                .map((tid) => {
                  const m = GameEngine.getTreasureMeta(tid);
                  if (!m) return "";
                  return `
                <div style="display:flex;justify-content:space-between;align-items:center;background:#161310;padding:6px 8px;border-radius:4px;border:1px solid rgba(200,164,93,0.18)">
                  <div>
                    <span class="quality-tag ${m.quality}">${this.esc(m.name)}</span>
                    <div style="font-size:11px;color:var(--text-muted)">${this.esc(m.desc)}</div>
                  </div>
                  <button type="button" class="btn-gold btn-xs" data-buy-tr="${m.id}">Mua (${m.price}V)</button>
                </div>
              `;
                })
                .join("") || `<span style="color:var(--text-dim)">Đã mua hết hàng năm nay.</span>`
            }
          </div>
        </div>
      </div>

      ${
        st.playerFactionId === "player_faction"
          ? (() => {
              const cab = GameEngine.getCourtCabinetBonuses();
              const availTitles = GameEngine.getAvailableCourtTitles();
              const stageLabels = { warlord: "Quan Chế Quân Phiệt", king: "Quan Chế Vương Phủ", emperor: "Tam Công Hoàng Triều" };
              const curRank = STAGE_ORDER[st.stage] || 1;
              const decrees = GameEngine.getNationalDecreesMeta ? GameEngine.getNationalDecreesMeta() : [];
              const nowT = GameEngine.getTurnIndex();
              return `
        <div class="ink-card" style="margin-bottom:18px">
          <div class="section-header-bar" style="margin:0 0 8px">
            <h4 style="margin:0;color:#fef08a">📜 Tứ Đại Chiếu Lệnh Thiên Hạ (Sắc Chỉ Quốc Gia • Hồi Chiêu 6 Tháng)</h4>
            <span class="section-sub-hint">Ban hành chiếu lệnh đại quy mô để chiêu hiền, tích lương, duyệt binh hoặc an dân toàn cõi</span>
          </div>
          <div class="decrees-grid">
            ${decrees
              .map((d) => {
                const cdRem = Math.max(0, (st.decreeCooldowns?.[d.id] || 0) - nowT);
                const costTxt = `${d.goldCost} Vàng${d.foodCost ? ` + ${d.foodCost} Lương` : ""}`;
                const canAfford = GameEngine.getActiveGold() >= d.goldCost && GameEngine.getActiveFood() >= d.foodCost;
                return `
                  <div class="decree-card ${cdRem > 0 ? "cooldown" : ""}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <strong style="color:#fef08a;font-size:13.5px">${this.esc(d.name)}</strong>
                      <span class="origin-badge ${cdRem > 0 ? "" : "gold"}">${cdRem > 0 ? `⏳ Hồi ${cdRem} tháng` : `Chi phí: ${costTxt}`}</span>
                    </div>
                    <p style="margin:0;font-size:11.5px;color:var(--text-muted);line-height:1.45">${this.esc(d.desc)}</p>
                    <button type="button" class="${cdRem > 0 ? "btn-ink" : "btn-gold"} btn-xs" style="margin-top:auto" data-decree="${d.id}" ${cdRem > 0 || !canAfford ? "disabled" : ""}>
                      ${cdRem > 0 ? `Đang hồi (${cdRem} tháng)` : `📜 Ban Chiếu Lệnh (${costTxt})`}
                    </button>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>

        <div class="ink-card" style="margin-bottom:18px">
          <div class="court-cabinet-head">
            <div>
              <h4>🎖️ Quan Chế Nội Các — Cấp hiện tại: <span style="color:#fde047">${stageLabels[st.stage] || "Chư Hầu"}</span></h4>
              <div style="font-size:12px;color:var(--text-muted);margin-top:2px">
                Sắc phong văn thần võ tướng đúng sở trường để kích hoạt đại buff toàn quốc (${ministers.length} đại thần khả dụng).
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px">
              <span class="stat-chip">🪙 +${Math.round(cab.goldRate * 100)}% Vàng</span>
              <span class="stat-chip">🌾 +${Math.round(cab.foodRate * 100)}% Lương</span>
              <span class="stat-chip">⚔️ +${Math.round(cab.combatBonus * 100)}% Chiến lực</span>
              <span class="stat-chip">📚 +${Math.round(cab.techRate * 100)}% Khoa kỹ</span>
              <span class="stat-chip">💰 Bổng: -${cab.totalSalary} lượng/tháng</span>
            </div>
          </div>

          ${
            ministers.length > 0
              ? `
            <div class="court-quick-toolbar">
              <div class="court-quick-btns">
                <button type="button" id="btn-court-auto-opt" class="btn-gold btn-xs" title="Tự động phân bổ lại toàn bộ các ghế Nội các cho văn võ tối ưu nhất theo tước vị hiện tại">
                  ⚡ Bổ Nhiệm Nhanh Tối Ưu Toàn Nội Các
                </button>
                <button type="button" id="btn-court-auto-fill" class="btn-jade btn-xs" title="Chỉ điền tướng chưa có chức quan vào các ghế đang khuyết, giữ nguyên người cũ">
                  📜 Lấp Đầy Chức Khuyết
                </button>
                <button type="button" id="btn-court-revoke-all" class="btn-ink btn-xs">
                  🔄 Thu Hồi Toàn Bộ Ấn Tín
                </button>
              </div>
              <div class="court-manual-assign">
                <select id="sel-title-char" class="ink-select" style="min-width:205px">
                  ${ministers.map((m) => `<option value="${m.id}">${this.esc(m.name)} (Võ ${m.war}•Trí ${m.int}•Chính ${m.pol} • ${this.esc(m.courtTitle || "Tự do")})</option>`).join("")}
                </select>
                <select id="sel-title-name" class="ink-select" style="min-width:225px">
                  ${availTitles.map((ct) => `<option value="${ct.id}">[${stageLabels[ct.minStage].replace("Quan Chế ", "")}] ${ct.name} (Tối đa ${ct.maxSlots})</option>`).join("")}
                </select>
                <button type="button" id="btn-grant-title" class="btn-wood-plaque btn-xs">📜 Sắc Phong Thủ Công</button>
              </div>
            </div>
          `
              : `<p style="margin:4px 0;font-size:12px;color:var(--text-muted)">Hãy chiêu mộ thêm danh tướng để bổ nhiệm vào các chức vụ Nội các.</p>`
          }

          <div class="court-office-grid">
            ${COURT_TITLES.map((ct) => {
              const unlocked = (STAGE_ORDER[ct.minStage] || 1) <= curRank;
              const holders = ministers.filter((m) => m.courtTitle === ct.name);
              const hasOpenSlot = unlocked && holders.length < (ct.maxSlots || 1);
              const recChar = hasOpenSlot && GameEngine.getRecommendedMinisterForTitle ? GameEngine.getRecommendedMinisterForTitle(ct.id) : null;
              const lockTag =
                ct.minStage === "emperor" ? "🔒 Mở khi Xưng Đế" : ct.minStage === "king" ? "🔒 Mở khi Xưng Vương" : "Quân Phiệt";
              return `
                <div class="court-office-card ${unlocked ? (holders.length ? "filled" : "open") : "locked"}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                    <strong style="color:${unlocked ? "#fef08a" : "#9e907d"};font-size:13px">${ct.name}</strong>
                    <span class="origin-badge ${unlocked ? (holders.length >= ct.maxSlots ? "jade" : "gold") : ""}">${unlocked ? `${holders.length}/${ct.maxSlots} ghế` : lockTag}</span>
                  </div>
                  <div style="font-size:11.5px;color:var(--text-muted)">${ct.desc} <small style="color:var(--text-dim)">(-${ct.salary}V/th)</small></div>
                  <div class="court-holders-row">
                    ${
                      holders.length > 0
                        ? holders
                            .map(
                              (h) =>
                                `<span class="holder-chip"><span class="kin-link" data-char-id="${h.id}">${this.esc(h.name)}</span><button type="button" class="btn-ink btn-xs" style="padding:1px 6px;font-size:11px" data-revoke-title="${h.id}" title="Bãi miễn">✕</button></span>`
                            )
                            .join("")
                        : `<span style="color:var(--text-dim);font-size:11.5px">Đang khuyết chức</span>`
                    }
                  </div>
                  ${
                    recChar
                      ? `<button type="button" class="btn-jade btn-xs court-rec-btn" data-quick-title="${ct.id}" data-quick-char="${recChar.id}">
                          ⚡ Đề cử: ${this.esc(recChar.name)} (${ct.category === "military" ? `Thống ${recChar.lead}/Võ ${recChar.war}` : `Chính ${recChar.pol}/Trí ${recChar.int}`})
                        </button>`
                      : ""
                  }
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
            })()
          : ""
      }

      <div class="section-header-bar">
        <h3 class="panel-heading"><span>📜</span> Tóm Lược Quốc Sách Khoa Kỹ (Điểm hiện có: ${st.resources.techPoints})</h3>
        <button type="button" class="btn-wood-plaque btn-sm" data-nav="tech">Mở Toàn Bộ Cây Khoa Kỹ ▶</button>
      </div>
      <div class="cards-grid">
        ${TECH_TREE_DATA.slice(0, 6)
          .map((t) => {
            const unlocked = st.unlockedTechs.includes(t.id);
            const canUnlock = !unlocked && (!t.req || st.unlockedTechs.includes(t.req));
            return `
            <div class="ink-card" style="${unlocked ? "border-color:#2dd4bf" : ""}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong style="color:var(--border-gold)">[${t.branch}] ${t.name}</strong>
                ${unlocked ? `<span class="origin-badge jade">Đã Ban Hành</span>` : `<span class="origin-badge">${t.cost} Khoa kỹ</span>`}
              </div>
              <p style="margin:0;font-size:12px;color:var(--text-muted)">${t.desc}</p>
              ${!unlocked ? `<button type="button" class="btn-gold btn-xs" data-tech="${t.id}" ${canUnlock ? "" : "disabled"}>🔬 Nghiên Cứu Quốc Sách</button>` : ""}
            </div>
          `;
          })
          .join("")}
      </div>
    `;

    const btnKing = container.querySelector("#btn-proclaim-king");
    if (btnKing) {
      btnKing.addEventListener("click", () => {
        const title = container.querySelector("#inp-king-title")?.value;
        const r = GameEngine.proclaimKing(title);
        SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    }

    const btnEmp = container.querySelector("#btn-proclaim-emperor");
    if (btnEmp) {
      btnEmp.addEventListener("click", () => {
        const dyn = container.querySelector("#inp-dynasty-name")?.value;
        const era = container.querySelector("#inp-era-name")?.value;
        const empId = container.querySelector("#sel-empress")?.value || null;
        const cpId = container.querySelector("#sel-crown-prince")?.value || null;
        const r = GameEngine.proclaimEmperor(dyn, era, empId, cpId);
        SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    }

    container.querySelectorAll("[data-buy-tr]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.buyMerchantItem(btn.dataset.buyTr);
        if (r.ok) SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-decree]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.issueNationalDecree(btn.dataset.decree);
        if (r.ok) SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelector("#btn-court-auto-opt")?.addEventListener("click", () => {
      const r = GameEngine.autoAssignCourtTitles("reoptimize");
      if (r.ok) SoundEngine.playCourtBell();
      this.toast(r.msg, r.ok ? "gold" : "crimson");
      this.refreshAll();
    });

    container.querySelector("#btn-court-auto-fill")?.addEventListener("click", () => {
      const r = GameEngine.autoAssignCourtTitles("fill_empty");
      if (r.ok) SoundEngine.playCourtBell();
      this.toast(r.msg, r.ok ? "jade" : "crimson");
      this.refreshAll();
    });

    container.querySelector("#btn-court-revoke-all")?.addEventListener("click", () => {
      const r = GameEngine.revokeAllCourtTitles();
      SoundEngine.playClick();
      this.toast(r.msg, r.ok ? "gold" : "crimson");
      this.refreshAll();
    });

    container.querySelectorAll("[data-quick-title]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.grantCourtTitle(btn.dataset.quickChar, btn.dataset.quickTitle);
        if (r.ok) SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });

    const btnTitle = container.querySelector("#btn-grant-title");
    if (btnTitle) {
      btnTitle.addEventListener("click", () => {
        const cid = container.querySelector("#sel-title-char")?.value;
        const tId = container.querySelector("#sel-title-name")?.value;
        const r = GameEngine.grantCourtTitle(cid, tId);
        SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    }

    container.querySelectorAll("[data-revoke-title]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.revokeCourtTitle(btn.dataset.revokeTitle);
        SoundEngine.playClick();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      });
    });

    container.querySelectorAll("[data-tech]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.researchTech(btn.dataset.tech);
        if (r.ok) SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });
  },

  /* ---------------- SUBPAGE 7: KHOA KỸ QUỐC GIA (4 NHÁNH x 4 CẤP) ---------------- */
  renderTechPage(container) {
    const st = GameEngine.state;
    const branches = ["Nông Thương", "Binh Chế", "Mưu Lược", "Đế Đạo"];
    const bonus = GameEngine.getTechBonuses();
    const avgTroopBoost = Math.round(((bonus.infPower + bonus.cavPower + bonus.arcPower) / 3 + bonus.combatBonus) * 100);

    container.innerHTML = `
      <div class="ink-card" style="margin-bottom:16px;flex-direction:row;flex-wrap:wrap;justify-content:space-between;align-items:center">
        <div>
          <h4 style="color:var(--border-gold);margin-bottom:4px">🛠 Viện Nghiên Cứu Quốc Sách — Điểm Khoa Kỹ Hiện Có: <span style="color:#fde047">${st.resources.techPoints}</span></h4>
          <div style="font-size:12px;color:var(--text-muted)">Xây nâng cấp <strong>Học Viện</strong> tại các thành trì và bổ nhiệm Thái thú Trí tuệ cao để gia tăng điểm Khoa kỹ mỗi tháng (đã mở <strong>${st.unlockedTechs.length}/${TECH_TREE_DATA.length}</strong> Quốc sách).</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:11.5px">
          <span class="stat-chip">🌾 Lương +${Math.round(bonus.foodRate * 100)}%</span>
          <span class="stat-chip">🪙 Thuế +${Math.round(bonus.goldRate * 100)}%</span>
          <span class="stat-chip">⚔️ Quân lực +${avgTroopBoost}%</span>
          <span class="stat-chip">📚 Khoa kỹ +${Math.round(bonus.techRate * 100)}%</span>
          <span class="stat-chip">🚚 Giảm hao lương -${Math.round(bonus.supplySave * 100)}%</span>
        </div>
      </div>

      ${branches
        .map((br) => {
          const items = TECH_TREE_DATA.filter((t) => t.branch === br);
          return `
            <div style="margin-bottom:16px">
              <h3 class="panel-heading" style="margin-bottom:10px"><span>✦</span> Nhánh ${br}</h3>
              <div class="cards-grid">
                ${items
                  .map((t) => {
                    const unlocked = st.unlockedTechs.includes(t.id);
                    const reqName = t.req ? TECH_TREE_DATA.find((x) => x.id === t.req)?.name : null;
                    const canUnlock = !unlocked && (!t.req || st.unlockedTechs.includes(t.req));
                    return `
                      <div class="ink-card" style="${unlocked ? "border-color:#2dd4bf;background:rgba(15,118,110,0.12)" : ""}">
                        <div style="display:flex;justify-content:space-between;align-items:center">
                          <strong style="color:var(--border-gold);font-size:14px">${t.name}</strong>
                          ${unlocked ? `<span class="origin-badge jade">Đã Nghiên Cứu ✓</span>` : `<span class="origin-badge gold">${t.cost} Điểm</span>`}
                        </div>
                        <p style="margin:0;font-size:12px;color:var(--text-warm)">${t.desc}</p>
                        ${reqName && !unlocked ? `<small style="color:var(--text-dim)">Yêu cầu trước: ${reqName}</small>` : ""}
                        ${
                          !unlocked
                            ? `<button type="button" class="btn-wood-plaque btn-sm" data-tech="${t.id}" ${canUnlock ? "" : "disabled"}>🔬 Ban Hành Quốc Sách</button>`
                            : ""
                        }
                      </div>
                    `;
                  })
                  .join("")}
              </div>
            </div>
          `;
        })
        .join("")}
    `;

    container.querySelectorAll("[data-tech]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.researchTech(btn.dataset.tech);
        if (r.ok) SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      });
    });
  }
});
