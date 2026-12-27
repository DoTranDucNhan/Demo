/* Tam Quốc Đế Vương — ui_modals.js: mở rộng GameUI
   Hồ sơ nhân vật, Trận chiến, Sự kiện, Chợ, Kế thừa, Lưu/Tải & Khởi động */

Object.assign(GameUI, {
  openCharacterModal(charId) {
    const c = GameEngine.getChar(charId);
    if (!c) return;
    const modal = document.getElementById("character-modal");
    const body = document.getElementById("character-modal-body");
    const p = GameEngine.getPlayer();
    const eff = GameEngine.getEffectiveStats(c);
    const hl = this.healthLabel(c);
    const fac =
      c.faction && GameEngine.state.factions[c.faction]
        ? GameEngine.state.factions[c.faction].name
        : c.faction === "player_retinue"
          ? "Thân Tín Theo Hầu"
          : "Tự Do (Tại Dã)";

    const isOurs = c.id === p.id || c.faction === "player_faction" || c.faction === "player_retinue";
    const invItems = GameEngine.state.resources.inventory;

    const kinHTML = (ids, emptyTxt) => {
      const arr = (ids || []).map((id) => GameEngine.getChar(id)).filter(Boolean);
      return arr.length
        ? arr.map((k) => `<span class="kin-link" data-char-id="${k.id}">${this.esc(k.name)}</span>`).join("")
        : `<span style="color:var(--text-dim);font-size:12px">${emptyTxt}</span>`;
    };

    const father = c.fatherId ? GameEngine.getChar(c.fatherId) : null;
    const mother = c.motherId ? GameEngine.getChar(c.motherId) : null;

    const barRow = (lbl, val, bonus, cls) => `
      <div class="stat-bar-row">
        <span>${lbl}</span>
        <div class="stat-bar-track"><div class="stat-bar-fill ${cls}" style="width:${Math.min(100, val)}%"></div></div>
        <strong>${val}${bonus ? `<small style="color:#fde047">(+${bonus})</small>` : ""}</strong>
      </div>
    `;

    body.innerHTML = `
      <div class="dossier-layout">
        <div class="dossier-left">
          <div class="portrait-frame quality-${c.quality || "common"} size-xxl">${PortraitRenderer.renderSVG(c)}</div>
          <h3 style="font-size:20px;margin-top:4px">${this.esc(c.name)}</h3>
          <div style="color:var(--border-gold);font-size:13px">Biểu tự: <strong>${this.esc(c.courtesy || "Vô Tự")}</strong></div>
          <span class="quality-tag ${c.quality}">${this.qualityLabel(c.quality)}</span>
          <div style="font-size:12px;color:var(--text-warm);margin-top:4px">
            Phe: <strong>${this.esc(fac)}</strong><br/>
            Chức vị: <strong>${this.esc(c.courtTitle || c.consortRank || "Hào kiệt")}</strong><br/>
            Tuổi hiện tại: <strong>${GameEngine.getAge(c)} tuổi</strong> (Sinh năm ${c.birthYear})<br/>
            Sức khỏe: <strong style="color:${hl.color}">${hl.text}</strong>
          </div>

          ${
            c.alive && c.id !== p.id
              ? `
            <div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin-top:8px">
              <button type="button" class="btn-jade btn-xs" data-dos-act="drink">🍶 Mời Rượu (-35V)</button>
              <button type="button" class="btn-gold btn-xs" data-dos-act="gift_gold">🪙 Ban 120 Vàng</button>
              ${!p.swornIds.includes(c.id) ? `<button type="button" class="btn-ink btn-xs" data-dos-act="sworn">🍑 Kết Nghĩa Kim Lan</button>` : ""}
              ${p.gender !== c.gender && !p.spouses.includes(c.id) ? `<button type="button" class="btn-imperial btn-xs" data-dos-act="marry">💒 Cầu Hôn / Nạp Phi</button>` : ""}
            </div>
          `
              : ""
          }
        </div>

        <div class="dossier-right">
          <div class="dossier-section">
            <h4>📊 Lục Đại Chỉ Số Năng Lực</h4>
            ${barRow("Võ Lực", eff.war, eff.bonuses.war, "war")}
            ${barRow("Trí Tuệ", eff.int, eff.bonuses.int, "int")}
            ${barRow("Chính Trị", eff.pol, eff.bonuses.pol, "pol")}
            ${barRow("Thống Soái", eff.lead, eff.bonuses.lead, "lead")}
            ${barRow("Mị Lực", eff.cha, eff.bonuses.cha, "cha")}
            ${barRow("Trung Thành", eff.loyalty, 0, "loy")}
            ${
              isOurs && c.alive && GameEngine.getAge(c) >= 16
                ? (() => {
                    const trainedThisYear = c.lastTrainedYear === GameEngine.state.year;
                    return `
                  <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(200,164,93,0.2);display:flex;flex-direction:column;gap:5px">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--text-muted)">
                      <span>🎯 Diễn Võ & Giảng Kinh Đường (1 lần/năm • 160 Vàng)</span>
                      <strong style="color:${trainedThisYear ? "#9e907d" : "#fde047"}">${trainedThisYear ? `Đã rèn luyện năm ${GameEngine.state.year}` : "Sẵn sàng bồi dưỡng"}</strong>
                    </div>
                    <div style="display:flex;gap:5px;flex-wrap:wrap">
                      <button type="button" class="btn-imperial btn-xs" data-train-stat="war" ${trainedThisYear || c.war >= 99 ? "disabled" : ""}>⚔️ Rèn Võ Lực</button>
                      <button type="button" class="btn-jade btn-xs" data-train-stat="int" ${trainedThisYear || c.int >= 99 ? "disabled" : ""}>📜 Nghiên Binh Thư (Trí)</button>
                      <button type="button" class="btn-gold btn-xs" data-train-stat="pol" ${trainedThisYear || c.pol >= 99 ? "disabled" : ""}>🏛️ Tu Chính Trị</button>
                      <button type="button" class="btn-wood-plaque btn-xs" data-train-stat="lead" ${trainedThisYear || c.lead >= 99 ? "disabled" : ""}>🚩 Luyện Thống Soái</button>
                    </div>
                  </div>
                `;
                  })()
                : ""
            }
          </div>

          <div class="dossier-section">
            <h4>⚡ Kỹ Năng Đặc Biệt & Trang Bị Bảo Vật</h4>
            <div style="margin-bottom:8px;font-size:12.5px">
              <strong style="color:#fde047">★ ${this.esc(c.skill?.name || "Binh Pháp")}:</strong> ${this.esc(c.skill?.desc || "")}
            </div>
            <div class="equip-slots">
              ${["weapon", "horse", "book"]
                .map((slot) => {
                  const slotName = slot === "weapon" ? "🗡️ Vũ Khí" : slot === "horse" ? "🐎 Chiến Mã" : "📜 Binh Thư / Ấn";
                  const itemId = c.equipped?.[slot];
                  const meta = itemId ? GameEngine.getTreasureMeta(itemId) : null;
                  return `
                  <div class="equip-box">
                    <span>${slotName}</span>
                    <strong>${meta ? this.esc(meta.name) : "Trống"}</strong>
                    ${isOurs && meta ? `<button type="button" class="btn-ink btn-xs" style="margin-top:4px" data-unequip="${slot}">Tháo cất</button>` : ""}
                  </div>
                `;
                })
                .join("")}
            </div>

            ${
              isOurs && c.alive && invItems.length > 0
                ? `
              <div style="display:flex;gap:6px;margin-top:8px;align-items:center">
                <select id="sel-dos-item" class="ink-select" style="flex:1">
                  ${invItems
                    .map((tid) => {
                      const m = GameEngine.getTreasureMeta(tid);
                      return `<option value="${tid}">${this.esc(m?.name || tid)} (${m?.consumable ? "Dùng thuốc" : "Trang bị"})</option>`;
                    })
                    .join("")}
                </select>
                <button type="button" id="btn-dos-give-item" class="btn-gold btn-sm">🎁 Trang Bị / Dùng Linh Dược</button>
              </div>
            `
                : ""
            }
          </div>

          <div class="dossier-section">
            <h4>🌳 Gia Phả & Quan Hệ Huyết Thống</h4>
            <div style="font-size:12.5px;line-height:1.7">
              • Song thân: ${father ? `<span class="kin-link" data-char-id="${father.id}">${this.esc(father.name)}</span>` : ""} ${mother ? `<span class="kin-link" data-char-id="${mother.id}">${this.esc(mother.name)}</span>` : !father ? `<span style="color:var(--text-dim)">Không rõ</span>` : ""}<br/>
              • Phối ngẫu: ${kinHTML(c.spouses, "Chưa kết hôn")}<br/>
              • Huynh đệ kết nghĩa: ${kinHTML(c.swornIds, "Chưa có")}<br/>
              • Con cái (${(c.children || []).length}): ${kinHTML(c.children, "Chưa có con")}
            </div>
          </div>

          <div class="dossier-section">
            <h4>📖 Tiểu Sử Lịch Sử</h4>
            <p style="margin:0;font-size:12.5px;color:var(--text-warm)">${this.esc(c.bio)}</p>
          </div>
        </div>
      </div>
    `;

    modal.classList.remove("hidden");

    body.querySelectorAll("[data-dos-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.interactWithChar(c.id, btn.dataset.dosAct);
        SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.openCharacterModal(c.id);
        this.refreshAll();
      });
    });

    body.querySelectorAll("[data-train-stat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.trainGeneralStat(c.id, btn.dataset.trainStat);
        if (r.ok) SoundEngine.playSwordClash();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.openCharacterModal(c.id);
        this.refreshAll();
      });
    });

    body.querySelectorAll("[data-unequip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.interactWithChar(c.id, "unequip", btn.dataset.unequip);
        this.toast(r.msg, "gold");
        this.openCharacterModal(c.id);
        this.refreshAll();
      });
    });

    const btnGive = body.querySelector("#btn-dos-give-item");
    if (btnGive) {
      btnGive.addEventListener("click", () => {
        const tid = body.querySelector("#sel-dos-item")?.value;
        const r = GameEngine.interactWithChar(c.id, "equip_or_gift", tid);
        SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.openCharacterModal(c.id);
        this.refreshAll();
      });
    }
  },

  /* ==========================================================================
     MODALS: 2. TRẬN CHIẾN THEO HIỆP (BATTLE MODAL)
     ========================================================================== */
  openBattleModal() {
    const b = GameEngine.state.activeBattle;
    if (!b) return;
    const modal = document.getElementById("battle-modal");
    const body = document.getElementById("battle-modal-body");
    const targetCity = GameEngine.getCity(b.targetCityId);

    document.getElementById("battle-modal-title").textContent =
      `⚔️ Chiến Trường ${targetCity?.name}${b.isPassTerrain ? " (Quan Ải Hiểm Yếu)" : ""}${b.isNavalTerrain ? " (Thủy Chiến)" : ""}`;
    document.getElementById("battle-round-badge").textContent = b.finished ? "Kết Thúc" : `Hiệp ${b.round} / ${b.maxRounds}`;

    const atkCmd = GameEngine.getChar(b.attacker.commanderId);
    const defCmd = GameEngine.getChar(b.defender.commanderId);
    const atkCur = GameEngine.getTotalUnits(b.attacker.units);
    const defCur = GameEngine.getTotalUnits(b.defender.units);
    const atkPct = Math.round((atkCur / Math.max(1, b.attacker.initialTotal)) * 100);
    const defPct = Math.round((defCur / Math.max(1, b.defender.initialTotal)) * 100);

    body.innerHTML = `
      <div class="battle-arena">
        <div class="battle-side">
          <div style="display:flex;gap:10px;align-items:center">
            ${this.renderAvatarBox(atkCmd, "md", false)}
            <div>
              <div style="font-size:11px;color:#fca5a5">PHE TIẾN CÔNG ${b.playerIsDefender ? "(ĐỊCH)" : "(QUÂN TA)"}</div>
              <strong style="font-size:15px">${this.esc(atkCmd?.name || "Chủ Tướng")}</strong>
              <div style="font-size:11.5px;color:var(--text-muted)">Sĩ khí: <strong>${b.attacker.morale}</strong></div>
            </div>
          </div>
          <div class="hp-bar-outer"><div class="hp-bar-inner atk" style="width:${Math.min(100, atkPct)}%"></div></div>
          <div style="font-size:12px">Quân lực: <strong>${atkCur.toLocaleString("vi-VN")}</strong> / ${b.attacker.initialTotal.toLocaleString("vi-VN")}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:3px">
            🛡️${b.attacker.units.infantry} • 🐎${b.attacker.units.cavalry} • 🏹${b.attacker.units.archer} • ⛵${b.attacker.units.navy} • 🛞${b.attacker.units.siege}
          </div>
        </div>

        <div class="battle-vs-center">
          <div class="vs-emblem">對決</div>
          <div style="font-size:11.5px;color:var(--border-gold)">Tường Thành<br/><strong>${b.wallHp} / ${b.maxWallHp}</strong></div>
        </div>

        <div class="battle-side">
          <div style="display:flex;gap:10px;align-items:center">
            ${this.renderAvatarBox(defCmd, "md", false)}
            <div>
              <div style="font-size:11px;color:#5eead4">PHE THỦ THÀNH ${b.playerIsDefender ? "(QUÂN TA)" : "(ĐỊCH)"}</div>
              <strong style="font-size:15px">${this.esc(defCmd?.name || "Tướng Thủ Thành")}</strong>
              <div style="font-size:11.5px;color:var(--text-muted)">Sĩ khí: <strong>${b.defender.morale}</strong></div>
            </div>
          </div>
          <div class="hp-bar-outer"><div class="hp-bar-inner def" style="width:${Math.min(100, defPct)}%"></div></div>
          <div style="font-size:12px">Quân lực: <strong>${defCur.toLocaleString("vi-VN")}</strong> / ${b.defender.initialTotal.toLocaleString("vi-VN")}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:3px">
            🛡️${b.defender.units.infantry} • 🐎${b.defender.units.cavalry} • 🏹${b.defender.units.archer} • ⛵${b.defender.units.navy} • 🛞${b.defender.units.siege}
          </div>
        </div>
      </div>

      ${
        !b.finished
          ? `
        <div style="display:flex;justify-content:flex-end;margin-bottom:8px">
          <button type="button" id="btn-battle-autoresolve" class="btn-gold btn-sm">⚡ Tốc Chiến Tự Động Kết Thúc Trận</button>
        </div>
        <div class="tactics-grid">
          <button type="button" class="tactic-btn" data-tactic="assault">
            <strong>⚔️ Tổng Tấn Công</strong>
            <small>Dốc toàn quân xung kích trực diện (+24% sát thương).</small>
          </button>
          <button type="button" class="tactic-btn" data-tactic="fire">
            <strong>🔥 Hỏa Công Kế</strong>
            <small>Dựa vào Trí tuệ phóng hỏa đốt trại/thuyền, giảm mạnh sĩ khí địch.</small>
          </button>
          <button type="button" class="tactic-btn" data-tactic="ambush">
            <strong>🎯 Phục Kích Kỳ Binh</strong>
            <small>Khắc chế cực mạnh nếu đối phương chọn Tổng tấn công.</small>
          </button>
          <button type="button" class="tactic-btn" data-tactic="duel" ${(b.playerIsDefender ? b.defender : b.attacker).duelDone ? "disabled" : ""}>
            <strong>🐎 Đấu Tướng Đơn Đấu ${(b.playerIsDefender ? b.defender : b.attacker).duelDone ? "(Đã đấu)" : ""}</strong>
            <small>Chủ tướng xuất mã khiêu chiến Võ lực (1 lần/trận) — thắng giảm 30 sĩ khí địch!</small>
          </button>
          ${
            !b.playerIsDefender && b.wallHp > 0
              ? `
          <button type="button" class="tactic-btn" data-tactic="siege">
            <strong>🛞 Công Thành Phá Lũy</strong>
            <small>Tập trung oanh kích phá vỡ Tường thành/Quan ải x1.85 và giảm 22% tên bắn.</small>
          </button>
          `
              : `
          <button type="button" class="tactic-btn" data-tactic="defend">
            <strong>🏯 Thủ Thành / Cố Thủ</strong>
            <small>Tận dụng Tường thành &amp; Quan ải giảm mạnh thương vong, phản kích.</small>
          </button>
          `
          }
          <button type="button" class="tactic-btn" data-tactic="retreat">
            <strong>🚩 Rút Quân Bảo Toàn</strong>
            <small>Thu binh rời chiến trường tránh tổn thất thêm.</small>
          </button>
        </div>
      `
          : `
        <div style="text-align:center;margin:10px 0">
          <h3 style="color:${(b.playerIsDefender ? b.winner === "defender" : b.winner === "attacker") ? "#fde047" : "#f87171"};margin-bottom:8px">
            ${(b.playerIsDefender ? b.winner === "defender" : b.winner === "attacker") ? "🏆 ĐẠI THẮNG KHẢI HOÀN!" : "🏳️ CHIẾN SỰ BẤT LỢI — THU QUÂN!"}
          </h3>
          <button type="button" id="btn-close-battle" class="btn-imperial">Xác Nhận Chiến Báo</button>
        </div>
      `
      }

      <div class="battle-log-box">
        ${b.logs
          .slice()
          .reverse()
          .map((l) => `<div>• ${this.esc(l)}</div>`)
          .join("")}
      </div>
    `;

    modal.classList.remove("hidden");

    body.querySelector("#btn-battle-autoresolve")?.addEventListener("click", () => {
      SoundEngine.playWarDrum();
      const res = GameEngine.autoResolveActiveBattle();
      modal.classList.add("hidden");
      this.toast(res.msg, res.playerWon ? "jade" : "crimson");
      this.refreshAll();
    });

    body.querySelectorAll("[data-tactic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tac = btn.dataset.tactic;
        if (tac === "duel") SoundEngine.playSwordClash();
        else SoundEngine.playWarDrum();
        GameEngine.executeBattleRound(tac);
        this.openBattleModal();
      });
    });

    const btnClose = body.querySelector("#btn-close-battle");
    if (btnClose) {
      btnClose.addEventListener("click", () => {
        GameEngine.state.activeBattle = null;
        modal.classList.add("hidden");
        SoundEngine.playCourtBell();
        this.refreshAll();
      });
    }
  },

  /* ==========================================================================
     MODALS: 3. SỰ KIỆN LỊCH SỬ, NHIỆM VỤ LÃNG KHÁCH, CHỢ BUÔN & KHỞI NGHĨA
     ========================================================================== */
  openEventModal(ev) {
    const modal = document.getElementById("event-modal");
    const closeBtn = document.getElementById("event-modal-close");
    document.getElementById("event-modal-title").textContent = (ev.title || "TẤU CHƯƠNG THIÊN HẠ").toUpperCase();
    closeBtn.classList.add("hidden");

    const curGold = GameEngine.getActiveGold();
    const curFood = GameEngine.getActiveFood();
    const body = document.getElementById("event-modal-body");
    body.innerHTML = `
      <p class="scroll-event-desc">${this.esc(ev.desc)}</p>
      <div class="scroll-choices-grid">
        ${ev.choices
          .map((ch, idx) => {
            const raw = String(ch.label || "");
            const m = raw.match(/^(.*?)\s*(\([^()]+\))\s*$/);
            const mainTxt = m ? m[1] : raw;
            const subTxt = m ? m[2] : "";
            const eff = ch.effect || {};
            const lackGold = eff.gold && eff.gold < 0 && curGold < Math.abs(eff.gold);
            const lackFood = eff.food && eff.food < 0 && curFood < Math.abs(eff.food);
            const cannotAfford = lackGold || lackFood;
            return `
              <button type="button" class="scroll-choice-btn" data-ev-choice="${idx}" ${cannotAfford ? "disabled" : ""}>
                <strong>${this.esc(mainTxt)}</strong>
                ${subTxt ? `<small>${this.esc(subTxt)}</small>` : ""}
                ${cannotAfford ? `<small style="color:#fca5a5">(Không đủ ${lackGold ? "Vàng" : "Lương"})</small>` : ""}
              </button>
            `;
          })
          .join("")}
      </div>
    `;
    modal.classList.remove("hidden");

    body.querySelectorAll("[data-ev-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = GameEngine.resolvePendingEventChoice(Number(btn.dataset.evChoice));
        if (!res.ok) {
          this.toast(res.msg || "Chưa đủ tài nguyên cho lựa chọn này.", "crimson");
          return;
        }
        SoundEngine.playCourtBell();
        modal.classList.add("hidden");
        closeBtn.classList.remove("hidden");
        this.refreshAll();
      });
    });
  },

  openQuestsModal() {
    const modal = document.getElementById("event-modal");
    document.getElementById("event-modal-close").classList.remove("hidden");
    const city = GameEngine.getCity(GameEngine.state.playerLoc);
    document.getElementById("event-modal-title").textContent = `📋 Bảng Cáo Thị Quan Phủ — ${city?.name}`;

    const body = document.getElementById("event-modal-body");
    body.innerHTML = `
      <div style="font-size:12px;color:var(--border-gold);margin-bottom:10px">
        Lượt hành động còn lại trong tháng: <strong>${GameEngine.state.monthlyActionsLeft} / 4</strong>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${WANDERER_QUESTS_DATA.map(
          (q) => `
          <div class="ink-card" style="padding:10px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong>${q.icon} ${q.name}</strong>
              <span class="origin-badge gold">${q.goldReward[0]}–${q.goldReward[1]} Vàng</span>
            </div>
            <div style="font-size:11.5px;color:var(--text-muted)">${q.desc}</div>
            <button type="button" class="btn-jade btn-xs" style="align-self:flex-start" data-run-quest="${q.id}">Nhận Nhiệm Vụ</button>
          </div>
        `
        ).join("")}
      </div>
    `;
    modal.classList.remove("hidden");

    body.querySelectorAll("[data-run-quest]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.doWandererQuest(btn.dataset.runQuest);
        if (r.ok) SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.openQuestsModal();
        this.refreshAll();
      });
    });
  },

  openMarketModal() {
    const modal = document.getElementById("event-modal");
    document.getElementById("event-modal-close").classList.remove("hidden");
    const city = GameEngine.getCity(GameEngine.state.playerLoc);
    const prov = GameEngine.getProvinceMeta(city.province);
    document.getElementById("event-modal-title").textContent = `⚖️ Thương Thị ${city.name} (${prov.name})`;

    const cargo = GameEngine.state.resources.cargo;
    const used = Object.values(cargo).reduce((a, b) => a + b, 0);
    const body = document.getElementById("event-modal-body");

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:10px;color:var(--border-gold)">
        <span>Ngân lượng hiện có: <strong>${GameEngine.getActiveGold()} Vàng</strong></span>
        <span>Xe hàng: <strong>${used} / ${GameEngine.state.resources.cargoMax}</strong></span>
      </div>
      <table class="ink-table">
        <thead>
          <tr><th>Mặt Hàng</th><th>Giá Tại Đây</th><th>Đang Chở</th><th>Giao Dịch</th></tr>
        </thead>
        <tbody>
          ${TRADE_GOODS.map((g) => {
            const pr = GameEngine.getCityGoodPrice(city.id, g.id);
            const tag = g.cheapIn.includes(city.province)
              ? `<span style="color:#4ade80;font-size:10.5px"> (Giá Rẻ!)</span>`
              : g.dearIn.includes(city.province)
                ? `<span style="color:#fde047;font-size:10.5px"> (Giá Cao!)</span>`
                : "";
            const hold = cargo[g.id] || 0;
            return `
              <tr>
                <td>${g.icon} <strong>${g.name}</strong></td>
                <td><strong>${pr} Vàng</strong>${tag}</td>
                <td>${hold}</td>
                <td>
                  <button type="button" class="btn-jade btn-xs" data-trade="buy" data-good="${g.id}">Mua 5</button>
                  <button type="button" class="btn-gold btn-xs" data-trade="sell" data-good="${g.id}" ${hold <= 0 ? "disabled" : ""}>Bán hết</button>
                </td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    `;
    modal.classList.remove("hidden");

    body.querySelectorAll("[data-trade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gid = btn.dataset.good;
        const isBuy = btn.dataset.trade === "buy";
        const qty = isBuy ? 5 : GameEngine.state.resources.cargo[gid] || 1;
        const r = GameEngine.tradeCommodity(gid, qty, isBuy);
        if (r.ok) SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.openMarketModal();
        this.refreshAll();
      });
    });
  },

  openUprisingModal(cityId) {
    const city = GameEngine.getCity(cityId);
    if (!city) return;
    const modal = document.getElementById("event-modal");
    document.getElementById("event-modal-close").classList.remove("hidden");
    document.getElementById("event-modal-title").textContent = `🚩 Dựng Cờ Khởi Nghĩa Đánh Chiếm ${city.name}`;

    const p = GameEngine.getPlayer();
    const defSurname = p.surname || p.name.split(" ")[0] || "Lý";
    const myTroops = GameEngine.getTotalUnits(GameEngine.state.resources.personalUnits);
    const militiaBonus = Math.round(180 + GameEngine.state.resources.prestige * 2.2);

    const body = document.getElementById("event-modal-body");
    body.innerHTML = `
      <p style="margin-top:0;font-size:12.5px;color:var(--text-warm)">
        Mục tiêu: <strong>${this.esc(city.name)}</strong> (Quân đồn trú: <strong>${GameEngine.getTotalUnits(city.units)}</strong> • Tường thành: ${city.defense}).<br/>
        Lực lượng của ngài: <strong>${myTroops}</strong> Thân binh + <strong>${militiaBonus}</strong> Tráng đinh hưởng ứng!
        ${city.tier <= 2 ? `<br/><span style="color:#f87171">💡 Gợi ý: Khởi đầu nên đánh chiếm một Huyện thành Cấp 4 (~1.300 quân) sẽ dễ thắng lợi hơn Hoàng thành / Châu phủ!</span>` : ""}
      </p>
      <div class="form-row-2">
        <div class="form-group">
          <label>Danh xưng Thế lực:</label>
          <input type="text" id="inp-up-name" value="Quân ${this.esc(defSurname)}" />
        </div>
        <div class="form-group">
          <label>Chữ trên Đại Kỳ:</label>
          <input type="text" id="inp-up-banner" maxlength="4" value="${this.esc(defSurname.toUpperCase())}" />
        </div>
      </div>
      <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">
        <button type="button" id="btn-confirm-uprising" class="btn-imperial">⚔️ Phất Cờ Khởi Nghĩa!</button>
      </div>
    `;
    modal.classList.remove("hidden");

    body.querySelector("#btn-confirm-uprising").addEventListener("click", () => {
      const fName = body.querySelector("#inp-up-name").value;
      const fBan = body.querySelector("#inp-up-banner").value;
      const r = GameEngine.startUprisingBattle(city.id, fName, fBan, "#b91c1c");
      if (!r.ok) return this.toast(r.msg, "crimson");
      modal.classList.add("hidden");
      SoundEngine.playWarDrum();
      this.refreshAll();
    });
  },

  /* ==========================================================================
     MODALS: 4. TRUYỀN NGÔI / KẾ THỪA THẾ HỆ & 5. LƯU / TẢI GAME
     ========================================================================== */
  openInheritanceModal() {
    const modal = document.getElementById("inheritance-modal");
    const body = document.getElementById("inheritance-modal-body");
    const oldP = GameEngine.getPlayer();
    const heirs = GameEngine.getEligibleHeirs();

    body.innerHTML = `
      <p style="margin-top:0;font-size:13.5px;color:var(--text-warm)">
        Trải qua một đời bôn ba giữa loạn thế, <strong>${this.esc(oldP.name)} (${this.esc(oldP.courtesy)})</strong> — Đời thứ ${GameEngine.state.generation} — đã khép lại trang sử hào hùng ở tuổi ${GameEngine.getAge(oldP)}. Hãy chọn người tiếp nhận Ấn Tín kế thừa toàn bộ thành trì, binh mã và gia sản để bước sang <strong>Đời thứ ${GameEngine.state.generation + 1}</strong>!
      </p>
      <div class="cards-grid">
        ${heirs
          .map(
            ({ char: h, relation }) => `
          <div class="ink-card">
            <div class="char-card-head">
              ${this.renderAvatarBox(h, "md", false)}
              <div class="char-card-info">
                <strong>${this.esc(h.name)} (${this.esc(h.courtesy)})</strong>
                <div style="font-size:12px;color:var(--accent-emperor)">${relation} • ${GameEngine.getAge(h)} tuổi</div>
                <div style="font-size:11px;color:var(--text-muted)">Võ ${h.war} • Trí ${h.int} • Chính ${h.pol} • Thống ${h.lead} • Mị ${h.cha}</div>
              </div>
            </div>
            <button type="button" class="btn-imperial btn-sm" data-pick-heir="${h.id}">👑 Chọn Lên Kế Vị Đời Thứ ${GameEngine.state.generation + 1}</button>
          </div>
        `
          )
          .join("")}
      </div>
    `;
    modal.classList.remove("hidden");

    body.querySelectorAll("[data-pick-heir]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = GameEngine.confirmInheritance(btn.dataset.pickHeir);
        SoundEngine.playCourtBell();
        modal.classList.add("hidden");
        this.toast(r.msg, "gold");
        this.refreshAll();
      });
    });
  },

  openSaveModal() {
    const modal = document.getElementById("save-modal");
    const body = document.getElementById("save-modal-body");
    const slots = [
      { key: "auto", title: "🔄 Tự Động Lưu Đầu Năm (Auto-Save)" },
      { key: "slot1", title: "📜 Hồ Sơ Lưu 1" },
      { key: "slot2", title: "📜 Hồ Sơ Lưu 2" },
      { key: "slot3", title: "📜 Hồ Sơ Lưu 3" }
    ];

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">
        ${slots
          .map((s) => {
            const meta = SaveManager.getSlotMeta(s.key);
            return `
            <div class="ink-card" style="padding:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div>
                  <strong style="color:var(--border-gold)">${s.title}</strong>
                  <div style="font-size:12px;color:var(--text-muted)">
                    ${meta ? `${this.esc(meta.rulerName)} (${this.esc(meta.title)}) • Năm ${meta.year} T${meta.month} • Đời ${meta.generation} • ${meta.citiesCount} thành • [${meta.savedAt}]` : "Ô trống"}
                  </div>
                </div>
                <div style="display:flex;gap:5px">
                  ${GameEngine.state && s.key !== "auto" ? `<button type="button" class="btn-gold btn-xs" data-save-slot="${s.key}">Lưu đè</button>` : ""}
                  ${meta ? `<button type="button" class="btn-jade btn-xs" data-load-slot="${s.key}">Tải Game</button>` : ""}
                </div>
              </div>
            </div>
          `;
          })
          .join("")}
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid var(--border-gold-subtle);padding-top:12px">
        ${GameEngine.state ? `<button type="button" id="btn-export-json" class="btn-ink btn-sm">⬇️ Xuất File Save (.JSON)</button>` : ""}
        <button type="button" id="btn-import-json" class="btn-jade btn-sm">⬆️ Nhập File Save (.JSON)</button>
        ${GameEngine.state ? `<button type="button" id="btn-restart-new-game" class="btn-imperial btn-sm">🔄 Chơi lại từ đầu</button>` : ""}
      </div>
    `;
    modal.classList.remove("hidden");

    body.querySelectorAll("[data-save-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        SaveManager.saveSlot(btn.dataset.saveSlot);
        SoundEngine.playCoin();
        this.toast("Đã lưu tiến trình vào trình duyệt!", "jade");
        this.openSaveModal();
      });
    });

    body.querySelectorAll("[data-load-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (SaveManager.loadSlot(btn.dataset.loadSlot)) {
          SoundEngine.playCourtBell();
          modal.classList.add("hidden");
          this.enterGameWorkspace(GameEngine.state.playerLoc);
          this.toast("Tải tiến trình thành công!", "jade");
        }
      });
    });

    const btnExp = body.querySelector("#btn-export-json");
    if (btnExp) btnExp.addEventListener("click", () => SaveManager.exportJSON());

    body.querySelector("#btn-import-json").addEventListener("click", () => {
      document.getElementById("inp-import-json").click();
    });

    body.querySelector("#btn-restart-new-game")?.addEventListener("click", () => {
      const currentName = GameEngine.getPlayer()?.name || "vị quân chủ hiện tại";
      const availableSlot = ["slot1", "slot2", "slot3"].find((slot) => !SaveManager.getSlotMeta(slot));
      if (!window.confirm(`Bắt đầu một ván mới năm ${GAME_START_YEAR}? Ván hiện tại sẽ được lưu${availableSlot ? ` vào ô trống ${availableSlot}` : " vào Auto-Save (có thể thay bản Auto-Save cũ)"} trước khi quay về màn hình chọn nhân vật.`)) return;
      const saved = availableSlot ? SaveManager.saveSlot(availableSlot, `Trước khi chơi lại — ${currentName}`) : SaveManager.saveSlot("auto", `Trước khi chơi lại — ${currentName}`);
      if (saved === false) return this.toast("Không lưu được ván hiện tại; chưa bắt đầu ván mới.", "crimson");
      GameEngine.state = null;
      MapRenderer.exitQuickMarch();
      modal.classList.add("hidden");
      document.getElementById("game-app").classList.add("hidden");
      document.getElementById("start-screen").classList.remove("hidden");
      this.toast("Đã quay về màn hình chọn nhân vật. Bản ván cũ được lưu vào Auto-Save.", "gold");
    });
  },

  openRankingModal() {
    if (!GameEngine.state) return;
    const modal = document.getElementById("ranking-modal");
    const body = document.getElementById("ranking-modal-body");
    if (!modal || !body) return;

    const rankings = GameEngine.getRealmPowerRankings();
    const warlordRankings = rankings.filter((r) => !r.isHanRemnant);
    const topLord = warlordRankings[0] || rankings[0];
    const myEntry = rankings.find((r) => r.isPlayer);
    const sealHolder = rankings.find((r) => r.hasSeal);

    body.innerHTML = `
      <div class="section-kpi-strip" style="margin-bottom:14px">
        <div class="kpi-item">
          <span>Quần Hùng Tranh Bá</span>
          <strong>${warlordRankings.length} Chư Hầu</strong>
        </div>
        <div class="kpi-item">
          <span>Bá Chủ Đứng Đầu</span>
          <strong style="color:#fef08a">${topLord ? `${this.esc(topLord.name)} (${topLord.citiesCount} thành)` : "-"}</strong>
        </div>
        <div class="kpi-item">
          <span>Ngọc Tỷ Truyền Quốc</span>
          <strong style="color:${sealHolder ? "#5eead4" : "var(--text-muted)"}">${sealHolder ? `✨ ${this.esc(sealHolder.name)}` : "Xuất thế năm 191"}</strong>
        </div>
        <div class="kpi-item">
          <span>Vị Thứ Của Chúa Công</span>
          <strong style="color:#4ade80">${myEntry ? `Hạng #${myEntry.rank} (${myEntry.mapSharePct}% bản đồ)` : "Chưa dựng cờ độc lập"}</strong>
        </div>
      </div>

      <div style="max-height:470px;overflow-y:auto">
        <table class="ink-table">
          <thead>
            <tr>
              <th>Hạng</th>
              <th>Thế Lực & Quân Chủ</th>
              <th>Tước Vị & Đô Thành</th>
              <th>Lãnh Thổ (% Thiên Hạ)</th>
              <th>Tổng Binh Lực</th>
              <th>Danh Tướng</th>
              <th>Quốc Khố / Lương</th>
              <th>Quốc Lực</th>
            </tr>
          </thead>
          <tbody>
            ${rankings
              .map((r) => {
                const rankBadge = r.rank === 1 ? "🥇 #1" : r.rank === 2 ? "🥈 #2" : r.rank === 3 ? "🥉 #3" : `#${r.rank}`;
                return `
                  <tr class="${r.isPlayer ? "ranking-player-row" : ""}">
                    <td><strong style="color:${r.rank <= 3 ? "#fef08a" : "var(--text-warm)"}">${rankBadge}</strong></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="faction-pill" style="background:${r.color};color:${r.textColor}">${this.esc(r.name)}</span>
                        ${r.hasSeal ? `<span class="origin-badge jade" title="Đang giữ Ngọc Tỷ Truyền Quốc">✨ Ngọc Tỷ</span>` : ""}
                      </div>
                      <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px">
                        Quân chủ: ${r.rulerId ? `<span class="kin-link" data-char-id="${r.rulerId}">${this.esc(r.rulerName)}</span>` : this.esc(r.rulerName)}
                      </div>
                    </td>
                    <td style="font-size:12px">
                      <strong style="color:var(--border-gold)">${this.esc(r.imperialTitle)}</strong><br/>
                      ${
                        r.capitalId
                          ? `<button type="button" class="btn-ink btn-xs" style="margin-top:2px;padding:1px 6px" data-rank-cap="${r.capitalId}">📍 ${this.esc(r.capitalName)}</button>`
                          : `<span style="color:var(--text-muted)">${this.esc(r.capitalName)}</span>`
                      }
                    </td>
                    <td>
                      <strong>${r.citiesCount}</strong> thành${r.provsCount > 0 ? ` • <span style="color:#5eead4">${r.provsCount} Châu</span>` : ""}
                      <small style="color:var(--text-muted)">(${r.mapSharePct}%)</small>
                      <div class="rank-share-track"><div class="rank-share-fill" style="width:${Math.min(100, Math.max(2, r.mapSharePct))}%;background:${r.color}"></div></div>
                    </td>
                    <td><strong style="color:#fca5a5">${GameEngine.fmtTroops(r.totalTroops)}</strong></td>
                    <td><strong>${r.generalsCount}</strong> vị</td>
                    <td style="font-size:11.5px">${GameEngine.fmtGold(r.gold)}<br/><span style="color:var(--text-muted)">${GameEngine.fmtFood(r.food)}</span></td>
                    <td><strong style="color:#fde047">${r.powerScore.toLocaleString("vi-VN")}</strong></td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    modal.classList.remove("hidden");

    body.querySelectorAll("[data-rank-cap]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.rankCap;
        SoundEngine.playClick();
        modal.classList.add("hidden");
        if (this.currentTab !== "map") this.switchTab("map");
        MapRenderer.selectCity(cid, true);
      });
    });
  },

  openHelpGuide() {
    const modal = document.getElementById("event-modal");
    document.getElementById("event-modal-close").classList.remove("hidden");
    document.getElementById("event-modal-title").textContent = "📖 Cẩm Nang Đế Vương — Lộ Trình Thống Nhất 13 Châu";
    document.getElementById("event-modal-body").innerHTML = `
      <div style="font-size:12.5px;line-height:1.6;color:var(--text-warm)">
        <p><strong>1. Khởi đầu năm 196 (Kiến An 1):</strong> Cục diện chung bắt đầu tháng 1: Hán Hiến Đế ở Lạc Dương, Tào Tháo còn đang nghênh giá. Nếu chọn Lữ Bố, chiến dịch bắt đầu tháng 9 ngay sau khi chiếm Hạ Bì. Các biến cố theo thời gian sẽ diễn ra trong năm.</p>
        <p><strong>2. Nội Chính & Triều Chính:</strong> Xây 6 công trình, điều hành <em>Thường Bình Thương</em> mua bán lương thảo theo mùa, ban bố <em>Tứ Đại Chiếu Lệnh Thiên Hạ</em>, sắc phong <em>Quan Chế Nội Các</em> và rèn luyện chỉ số tướng mỗi năm trong Hồ sơ nhân vật.</p>
        <p><strong>3. Quân Sự & Ngoại Giao:</strong> Điều quân theo nhiều lệnh tới nhiều thành; hợp kích một mục tiêu từ nhiều thành nguồn. Mỗi lệnh kiểm tra đường, giữ quân thủ thành và trừ lương tiếp tế trước khi xuất quân.</p>
        <p><strong>4. Gia Tộc, Xưng Vương & Hoàng Đế:</strong> Kết hôn sinh con kế vị qua nhiều thế hệ; kiểm soát &ge; 3 Châu để Xưng Vương; chiếm Lạc Dương/Trường An + Ngọc Tỷ Truyền Quốc (hoặc &ge; 60% bản đồ) để Xưng Hoàng Đế!</p>
        <p><strong>5. Chơi lại:</strong> Mở Cài đặt lưu/tải → <em>Chơi lại từ đầu</em>. Ván đang chơi được đưa vào Auto-Save trước khi về màn hình tạo nhân vật.</p>
      </div>
    `;
    modal.classList.remove("hidden");
  },

  /* ---------------- GẮN SỰ KIỆN TOÀN CỤC ---------------- */
  bindGlobalEvents() {
    // Đóng các modal có nút [data-close]
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById(btn.dataset.close)?.classList.add("hidden");
      });
    });

    // Click uỷ quyền cho chân dung [data-char-id] và các nút hành động nhanh [data-act]
    document.body.addEventListener("click", (e) => {
      const charTrigger = e.target.closest("[data-char-id]");
      if (charTrigger) {
        SoundEngine.playClick();
        this.openCharacterModal(charTrigger.dataset.charId);
        return;
      }

      const navBtn = e.target.closest("[data-nav]");
      if (navBtn) {
        SoundEngine.playClick();
        if (navBtn.dataset.alertCity) {
          this.govSelectedCityId = navBtn.dataset.alertCity;
        }
        this.switchTab(navBtn.dataset.nav);
        return;
      }

      const actBtn = e.target.closest("[data-act]");
      if (!actBtn) return;
      const act = actBtn.dataset.act;

      if (act === "travel") {
        const r = GameEngine.travelToCity(actBtn.dataset.city);
        SoundEngine.playClick();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      } else if (act === "open-quests") {
        this.openQuestsModal();
      } else if (act === "open-market") {
        this.openMarketModal();
      } else if (act === "open-rankings") {
        SoundEngine.playClick();
        this.openRankingModal();
      } else if (act === "tavern-visit") {
        this.recruitSubTab = "tavern";
        this.switchTab("recruit");
      } else if (act === "open-militia") {
        this.switchTab("military");
      } else if (act === "open-uprising") {
        this.openUprisingModal(actBtn.dataset.city || GameEngine.state.playerLoc);
      } else if (act === "join-lord") {
        const r = GameEngine.joinWarlord(actBtn.dataset.fac);
        SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      } else if (act === "vassal-duty") {
        const r = GameEngine.doVassalMission();
        SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      } else if (act === "leave-lord") {
        const r = GameEngine.leaveWarlord();
        this.toast(r.msg, "gold");
        this.refreshAll();
      } else if (act === "rebel-gov") {
        const r = GameEngine.rebelAsGovernor();
        SoundEngine.playWarDrum();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      } else if (act === "goto-gov") {
        this.govSelectedCityId = actBtn.dataset.city;
        this.switchTab("governance");
      } else if (act === "goto-mil") {
        this.milFromCityId = actBtn.dataset.city;
        this.switchTab("military");
      } else if (act === "quick-upgrade-city") {
        const r = GameEngine.quickUpgradeCityAll(actBtn.dataset.city);
        if (r.ok) SoundEngine.playCoin();
        this.toast(r.msg, r.ok ? "gold" : "crimson");
        this.refreshAll();
      } else if (act === "quick-march-city") {
        const cid = actBtn.dataset.city;
        if (this.currentTab !== "map") this.switchTab("map");
        MapRenderer.centerOnCity(cid);
        MapRenderer.enterQuickMarch(cid);
      } else if (act === "quick-rally-city") {
        const cid = actBtn.dataset.city;
        const r = GameEngine.rallyRegionalTroops(cid, "2", 1000);
        if (r.ok) SoundEngine.playWarDrum();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      } else if (act === "move-ruler") {
        const cid = actBtn.dataset.city;
        const r = GameEngine.moveRulerToCity(cid);
        if (r.ok) SoundEngine.playCourtBell();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      } else if (act === "attack-city-prompt") {
        const targetId = actBtn.dataset.city;
        const myCities = GameEngine.getPlayerCities();
        const candidates = myCities
          .map((mc) => ({ mc, path: GameEngine.getAttackPathToEnemy(mc.id, targetId, 3) }))
          .filter((x) => x.path && GameEngine.getTotalUnits(x.mc.units) >= 400)
          .sort((a, b) => a.path.length - b.path.length || GameEngine.getTotalUnits(b.mc.units) - GameEngine.getTotalUnits(a.mc.units));
        if (candidates.length === 0) {
          this.toast(
            "Chưa có thành phe ta đủ quân (>= 400) có đường hành quân thông suốt tới mục tiêu này (hãy hạ thành/ải chắn đường trước)!",
            "crimson"
          );
          return;
        }
        this.milFromCityId = candidates[0].mc.id;
        this.milTargetCityId = targetId;
        this.switchTab("military");
      } else if (act === "spy-scout") {
        const r = GameEngine.runSpyMission(GameEngine.state.playerId, actBtn.dataset.city, "scout");
        SoundEngine.playClick();
        this.toast(r.msg, r.ok ? "jade" : "crimson");
        this.refreshAll();
      }
    });

    // Sidebar navigation
    document.querySelectorAll("#left-sidebar .nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundEngine.playClick();
        this.switchTab(btn.dataset.tab);
      });
    });

    document.getElementById("btn-back-to-map").addEventListener("click", () => {
      SoundEngine.playClick();
      this.switchTab("map");
    });

    document.getElementById("hud-ruler-click").addEventListener("click", () => {
      if (GameEngine.state) this.openCharacterModal(GameEngine.state.playerId);
    });

    document.getElementById("hud-plaque-click")?.addEventListener("click", () => {
      if (!GameEngine.state) return;
      SoundEngine.playClick();
      this.switchTab(this.currentTab === "court" ? "map" : "court");
    });

    // Bộ chọn thời gian 1 Turn (1 Tháng / 3 Tháng / 6 Tháng / 1 Năm)
    const selStep = document.getElementById("sel-turn-step");
    const btnNext = document.getElementById("btn-next-month");
    const syncTurnBtnLabel = () => {
      const m = Number(selStep?.value || 1);
      if (btnNext) {
        btnNext.textContent = m === 12 ? "QUA 1 NĂM" : m > 1 ? `QUA ${m} THÁNG` : "QUA THÁNG";
      }
    };
    selStep?.addEventListener("change", () => {
      SoundEngine.playClick();
      syncTurnBtnLabel();
    });
    syncTurnBtnLabel();

    // Qua Lượt (1 / 3 / 6 / 12 tháng)
    btnNext.addEventListener("click", () => {
      const step = Number(selStep?.value || 1);
      const r = GameEngine.advanceTurns(step);
      if (!r.ok) return this.toast(r.msg, "crimson");
      SoundEngine.playCourtBell();
      if (r.isNewYear) {
        SaveManager.saveSlot("auto");
        this.toast(`Chúc mừng Năm Mới ${GameEngine.state.year}! Đã tự động lưu tiến trình.`, "gold");
      } else if (step > 1) {
        const stopTxt = r.stoppedReason ? ` (Dừng sau ${r.completed}/${r.requested} tháng: ${r.stoppedReason})` : "";
        this.toast(`⏳ Đã qua ${r.completed} tháng → Năm ${GameEngine.state.year} Tháng ${GameEngine.state.month}${stopTxt}`, "jade");
      }
      this.refreshAll();
    });

    // Lưu nhanh, Mở bảng Save, Âm thanh, Cẩm nang
    document.getElementById("btn-quick-save").addEventListener("click", () => {
      SaveManager.saveSlot("slot1");
      SoundEngine.playCoin();
      this.toast("Đã lưu nhanh vào Hồ Sơ Lưu 1!", "jade");
    });

    document.getElementById("btn-open-save-modal").addEventListener("click", () => this.openSaveModal());

    const SPEAKER_ON_SVG =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    const SPEAKER_OFF_SVG =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

    document.getElementById("btn-toggle-audio").addEventListener("click", (e) => {
      const on = SoundEngine.toggle();
      e.currentTarget.innerHTML = on ? SPEAKER_ON_SVG : SPEAKER_OFF_SVG;
      e.currentTarget.classList.toggle("muted", !on);
      e.currentTarget.classList.toggle("active", on);
      this.toast(on ? "Đã bật Âm thanh Cổ phong." : "Đã tắt Âm thanh.", "gold");
    });

    document.getElementById("btn-help-guide").addEventListener("click", () => this.openHelpGuide());

    // Phím tắt toàn cục: Escape đóng modal không bắt buộc, '/' mở tìm thành trì trên bản đồ
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const closable = ["character-modal", "save-modal", "sandbox-modal", "ranking-modal"];
        for (const id of closable) {
          const m = document.getElementById(id);
          if (m && !m.classList.contains("hidden")) {
            m.classList.add("hidden");
            e.preventDefault();
            return;
          }
        }
        const evModal = document.getElementById("event-modal");
        const evClose = document.getElementById("event-modal-close");
        if (evModal && !evModal.classList.contains("hidden") && evClose && !evClose.classList.contains("hidden")) {
          evModal.classList.add("hidden");
          e.preventDefault();
          return;
        }
        const searchDrop = document.getElementById("map-search-results");
        if (searchDrop && !searchDrop.classList.contains("hidden")) {
          searchDrop.classList.add("hidden");
        }
        if (MapRenderer.quickMarch) {
          MapRenderer.exitQuickMarch();
          e.preventDefault();
        }
      } else if (
        e.key === "/" &&
        this.currentTab === "map" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)
      ) {
        const sInp = document.getElementById("inp-map-search");
        if (sInp && document.getElementById("game-app") && !document.getElementById("game-app").classList.contains("hidden")) {
          e.preventDefault();
          sInp.focus();
        }
      }
    });

    // Bộ lọc bản đồ & Zoom controls
    document.querySelectorAll(".map-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundEngine.playClick();
        document.querySelectorAll(".map-filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        MapRenderer.viewMode = btn.dataset.mode;
      });
    });

    document.getElementById("btn-open-rankings")?.addEventListener("click", () => {
      if (!GameEngine.state) return;
      SoundEngine.playClick();
      this.openRankingModal();
    });

    document.getElementById("btn-locate-player").addEventListener("click", () => {
      if (!GameEngine.state) return;
      MapRenderer.selectCity(GameEngine.state.playerLoc, true);
    });
    document.getElementById("btn-zoom-in").addEventListener("click", () => {
      MapRenderer.zoom = GameEngine.clamp(MapRenderer.zoom * 1.2, MAP_CONFIG.minZoom, MAP_CONFIG.maxZoom);
      MapRenderer.updateZoomLabel();
    });
    document.getElementById("btn-zoom-out").addEventListener("click", () => {
      MapRenderer.zoom = GameEngine.clamp(MapRenderer.zoom * 0.82, MAP_CONFIG.minZoom, MAP_CONFIG.maxZoom);
      MapRenderer.updateZoomLabel();
    });
    document.getElementById("btn-zoom-reset").addEventListener("click", () => {
      const centerCity = GameEngine.state?.cities?.hua_xuong || GameEngine.state?.cities?.lac_duong;
      MapRenderer.camX = centerCity ? centerCity.x : Math.round(MAP_CONFIG.width * 0.44);
      MapRenderer.camY = centerCity ? centerCity.y + 80 : Math.round(MAP_CONFIG.height * 0.44);
      MapRenderer.zoom = 0.40;
      MapRenderer.updateZoomLabel();
    });

    // Tìm kiếm thành trì nhanh trên Bản đồ
    const searchInput = document.getElementById("inp-map-search");
    const searchDrop = document.getElementById("map-search-results");
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q || !GameEngine.state) {
        searchDrop.classList.add("hidden");
        return;
      }
      const matches = Object.values(GameEngine.state.cities)
        .filter((c) => c.name.toLowerCase().includes(q))
        .slice(0, 8);
      if (matches.length === 0) {
        searchDrop.classList.add("hidden");
        return;
      }
      searchDrop.innerHTML = matches
        .map(
          (c) =>
            `<div class="search-item" data-jump-city="${c.id}"><span>${this.esc(c.name)}</span><small style="color:var(--border-gold)">${GameEngine.getProvinceMeta(c.province).name}</small></div>`
        )
        .join("");
      searchDrop.classList.remove("hidden");
    });

    searchDrop.addEventListener("click", (e) => {
      const row = e.target.closest("[data-jump-city]");
      if (!row) return;
      MapRenderer.selectCity(row.dataset.jumpCity, true);
      MapRenderer.zoom = Math.max(0.95, MapRenderer.zoom);
      MapRenderer.updateZoomLabel();
      searchDrop.classList.add("hidden");
      searchInput.value = "";
    });

    // Bộ lọc Sử ký thiên hạ
    document.querySelectorAll("#chronicle-filters .chr-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#chronicle-filters .chr-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.chronicleFilter = btn.dataset.filter;
        this.renderChronicles();
      });
    });

    // Nhập file JSON Save
    document.getElementById("inp-import-json").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          GameEngine.deserialize(String(reader.result));
          document.getElementById("save-modal").classList.add("hidden");
          SoundEngine.playCourtBell();
          this.enterGameWorkspace(GameEngine.state.playerLoc);
          this.toast("Đã nhập File Save JSON thành công!", "jade");
        } catch (err) {
          this.toast("Lỗi đọc file Save JSON: " + err.message, "crimson");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });
  }
});

/* ---------------- KHỞI ĐỘNG ỨNG DỤNG ---------------- */
window.addEventListener("DOMContentLoaded", () => {
  MapRenderer.init();
  GameUI.initStartScreen();
  GameUI.bindGlobalEvents();
});
