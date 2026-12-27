/* ---------------- 4. BẢN ĐỒ CANVAS TƯƠNG TÁC PAN/ZOOM & MINI-MAP ---------------- */

const MapRenderer = {
  canvas: null,
  ctx: null,
  miniCanvas: null,
  miniCtx: null,
  camX: 1960,
  camY: 1180,
  zoom: 0.56,
  viewMode: "faction", // faction | province | resource
  selectedCityId: "lac_duong",
  hoveredCityId: null,
  hoveredRoutePath: null,
  hoveredRouteType: null,
  quickMarch: null,
  isDragging: false,
  dragMoved: false,
  dragStartX: 0,
  dragStartY: 0,
  camStartX: 0,
  camStartY: 0,
  animTick: 0,
  rafId: null,

  init() {
    this.canvas = document.getElementById("world-map");
    this.ctx = this.canvas.getContext("2d");
    this.miniCanvas = document.getElementById("mini-map");
    this.miniCtx = this.miniCanvas.getContext("2d");

    const luoyang = typeof CITIES_DATA !== "undefined" ? CITIES_DATA.find((c) => c.id === "lac_duong") : null;
    if (luoyang && Number.isFinite(luoyang.x) && Number.isFinite(luoyang.y)) {
      this.camX = luoyang.x;
      this.camY = luoyang.y;
    }

    this.resize();
    window.addEventListener("resize", () => this.resize());

    // Kéo thả Pan
    this.canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.camStartX = this.camX;
      this.camStartY = this.camY;
    });

    window.addEventListener("mousemove", (e) => {
      if (this.isDragging) {
        const dx = e.clientX - this.dragStartX;
        const dy = e.clientY - this.dragStartY;
        if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
        this.camX = GameEngine.clamp(this.camStartX - dx / this.zoom, 80, MAP_CONFIG.width - 80);
        this.camY = GameEngine.clamp(this.camStartY - dy / this.zoom, 80, MAP_CONFIG.height - 80);
        this.hideTooltip();
        return;
      }
      if (e.target === this.canvas) {
        this.handleHover(e);
      }
    });

    window.addEventListener("mouseup", () => {
      this.isDragging = false;
    });

    this.canvas.addEventListener("mouseleave", () => {
      this.hoveredCityId = null;
      this.hoveredRoutePath = null;
      this.hideTooltip();
    });

    // Click chọn thành trên bản đồ (hoặc nhấn vào thành có cầu nối hợp lệ để Điều Quân / Đánh Nhanh khi đang bật Quick March)
    this.canvas.addEventListener("click", (e) => {
      if (this.dragMoved) return;
      const hit = this.hitTestCity(e.clientX, e.clientY);
      if (hit) {
        if (this.quickMarch) {
          if (hit.id === this.quickMarch.fromCityId) {
            return;
          }
          const reachMap = this.quickMarch.reachableTargets || this.quickMarch.targets;
          if (reachMap && reachMap.has(hit.id)) {
            this.executeQuickMarchTarget(hit.id);
            return;
          }
          if (GameEngine.canManageCity(hit.id) && GameEngine.getTotalUnits(hit.units) > 200) {
            SoundEngine.playClick();
            this.enterQuickMarch(hit.id);
            return;
          }
          GameUI.toast(
            `Đường hành quân từ ${GameEngine.getCity(this.quickMarch.fromCityId)?.name || "thành xuất phát"} tới ${hit.name} đang bị thành/quan ải địch chặn ngang — hãy hạ thành giáp ranh trước!`,
            "crimson"
          );
          return;
        }
        SoundEngine.playClick();
        this.selectCity(hit.id, false);
      } else if (this.quickMarch) {
        this.exitQuickMarch();
      }
    });

    // Double-click vào thành trì của ta để mở chế độ Kéo Quân Đánh Nhanh / Di Chuyển Quân sang thành liền kề
    this.canvas.addEventListener("dblclick", (e) => {
      if (!GameEngine.state) return;
      e.preventDefault();
      const hit = this.hitTestCity(e.clientX, e.clientY);
      if (!hit) return;

      if (GameEngine.state.playerFactionId === "player_faction" && hit.owner === "player_faction") {
        this.enterQuickMarch(hit.id);
      } else if (GameEngine.state.playerFactionId === "player_faction") {
        // Nếu double-click trực tiếp vào thành địch mà có thành phe ta liền kề đủ quân -> mở Quick March từ thành ta mạnh nhất kề bên!
        const adjMine = hit.links
          .map((nid) => GameEngine.getCity(nid))
          .filter((c) => c && c.owner === "player_faction" && GameEngine.getTotalUnits(c.units) >= 400)
          .sort((a, b) => GameEngine.getTotalUnits(b.units) - GameEngine.getTotalUnits(a.units));
        if (adjMine.length > 0) {
          this.enterQuickMarch(adjMine[0].id);
          GameUI.toast(`⚡ Đã chọn quân từ ${adjMine[0].name} — nhấn vào ${hit.name} để xuất chinh ngay!`, "gold");
        } else {
          GameUI.toast("Hãy nhấp đúp (double-click) vào thành trì của phe ta có >= 400 quân để kéo quân sang các thành liền kề!", "crimson");
        }
      } else {
        GameUI.toast("Khi đã dựng cờ nắm giữ thành trì, nhấp đúp vào thành của ngài để kéo quân đánh nhanh trên bản đồ!", "gold");
      }
    });

    // Phóng to / Thu nhỏ bằng con lăn chuột hướng theo vị trí trỏ chuột
    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const worldBefore = this.screenToWorld(mx, my);

        const factor = e.deltaY < 0 ? 1.13 : 0.885;
        this.zoom = GameEngine.clamp(this.zoom * factor, MAP_CONFIG.minZoom, MAP_CONFIG.maxZoom);

        const cw = rect.width;
        const ch = rect.height;
        this.camX = GameEngine.clamp(worldBefore.x - (mx - cw / 2) / this.zoom, 80, MAP_CONFIG.width - 80);
        this.camY = GameEngine.clamp(worldBefore.y - (my - ch / 2) / this.zoom, 80, MAP_CONFIG.height - 80);
        this.updateZoomLabel();
      },
      { passive: false }
    );

    // Hỗ trợ cảm ứng (Touch Pan)
    let touchId = null;
    this.canvas.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 1) {
          const t = e.touches[0];
          touchId = t.identifier;
          this.dragMoved = false;
          this.dragStartX = t.clientX;
          this.dragStartY = t.clientY;
          this.camStartX = this.camX;
          this.camStartY = this.camY;
        }
      },
      { passive: true }
    );

    this.canvas.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length === 1 && touchId !== null) {
          const t = e.touches[0];
          const dx = t.clientX - this.dragStartX;
          const dy = t.clientY - this.dragStartY;
          if (Math.hypot(dx, dy) > 5) this.dragMoved = true;
          this.camX = GameEngine.clamp(this.camStartX - dx / this.zoom, 80, MAP_CONFIG.width - 80);
          this.camY = GameEngine.clamp(this.camStartY - dy / this.zoom, 80, MAP_CONFIG.height - 80);
        }
      },
      { passive: true }
    );

    // Click trên Mini-map để nhảy camera nhanh
    this.miniCanvas.addEventListener("mousedown", (e) => {
      this.jumpFromMinimap(e);
    });

    this.startLoop();
  },

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cssWidth = w;
    this.cssHeight = h;
    this.updateZoomLabel();
  },

  updateZoomLabel() {
    const lbl = document.getElementById("minimap-zoom-lbl");
    if (lbl) lbl.textContent = `${Math.round(this.zoom * 100)}%`;
  },

  worldToScreen(wx, wy) {
    return {
      x: (wx - this.camX) * this.zoom + (this.cssWidth || 800) / 2,
      y: (wy - this.camY) * this.zoom + (this.cssHeight || 600) / 2
    };
  },

  screenToWorld(sx, sy) {
    return {
      x: (sx - (this.cssWidth || 800) / 2) / this.zoom + this.camX,
      y: (sy - (this.cssHeight || 600) / 2) / this.zoom + this.camY
    };
  },

  centerOnCity(cityId, targetZoom = null) {
    const c = GameEngine.state?.cities?.[cityId];
    if (!c) return;
    this.camX = c.x;
    this.camY = c.y;
    if (targetZoom) {
      this.zoom = GameEngine.clamp(targetZoom, MAP_CONFIG.minZoom, MAP_CONFIG.maxZoom);
      this.updateZoomLabel();
    }
  },

  selectCity(cityId, panThere = false) {
    if (!GameEngine.state?.cities?.[cityId]) return;
    this.selectedCityId = cityId;
    if (panThere) this.centerOnCity(cityId);
    GameUI.renderCityInspector();
    GameUI.renderQuickActionDock();
  },

  hitTestCity(clientX, clientY) {
    if (!GameEngine.state) return null;
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const wpt = this.screenToWorld(sx, sy);
    let best = null;
    let bestDist = 26 / Math.max(0.55, this.zoom);

    for (const c of Object.values(GameEngine.state.cities)) {
      const d = Math.hypot(c.x - wpt.x, c.y - wpt.y);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  },

  handleHover(e) {
    const hit = this.hitTestCity(e.clientX, e.clientY);
    if (!hit) {
      this.hoveredCityId = null;
      this.hoveredRoutePath = null;
      this.canvas.style.cursor = this.isDragging ? "grabbing" : "grab";
      this.hideTooltip();
      return;
    }
    this.hoveredCityId = hit.id;
    this.hoveredRoutePath = null;
    this.hoveredRouteType = null;
    this.canvas.style.cursor = "pointer";
    const tip = document.getElementById("map-tooltip");
    if (!tip) return;
    const rect = this.canvas.getBoundingClientRect();
    const fac = GameEngine.state.factions[hit.owner];
    const prov = GameEngine.getProvinceMeta(hit.province);
    const tierNames = {
      1: "Hoàng Thành (Cấp 1)",
      2: "Châu Phủ (Cấp 2)",
      3: "Quận Thành (Cấp 3)",
      4: hit.isPass ? "Quan Ải Hiểm Yếu (Cấp 4)" : "Huyện Thành (Cấp 4)"
    };
    const canSee = hit.owner === "player_faction" || hit.scoutedUntil >= GameEngine.getTurnIndex() || GameEngine.state.stage === "wanderer";
    const troopsNum = GameEngine.getTotalUnits(hit.units);
    const maxCap = GameEngine.getCityMaxGarrison ? GameEngine.getCityMaxGarrison(hit) : 50000;
    const troopsTxt = canSee
      ? `${GameEngine.fmtTroops(troopsNum)}${hit.owner === "player_faction" ? ` / ${GameEngine.formatVan(maxCap)}` : ""}`
      : "??? (Cần Do thám)";

    const fmtPathTxt = (path) =>
      path.length <= 4
        ? path.map((cid) => GameEngine.getCity(cid)?.name || cid).join(" → ")
        : `${GameEngine.getCity(path[0])?.name || path[0]} → ${GameEngine.getCity(path[1])?.name || path[1]} → ... → ${GameEngine.getCity(path[path.length - 1])?.name || ""}`;

    let marchHint = "";
    const qmReach = this.quickMarch?.reachableTargets || this.quickMarch?.targets;
    if (this.quickMarch && qmReach?.has(hit.id)) {
      const tInfo = qmReach.get(hit.id);
      const sendCnt = this.quickMarch.deployCount || 0;
      const hops = tInfo.hops || 1;
      const foodCost = GameEngine.calculateMarchFoodCost(sendCnt, hops);
      this.hoveredRoutePath = tInfo.path || [this.quickMarch.fromCityId, hit.id];
      this.hoveredRouteType = tInfo.type;
      const routeSub = hops > 1 ? `<div style="font-size:10.5px;color:#e5d5b7;margin-top:2px">Tuyến (${hops} chặng): ${GameUI.esc(fmtPathTxt(this.hoveredRoutePath))}</div>` : "";
      marchHint =
        tInfo.type === "transfer"
          ? `<div class="tip-march-tag jade">🚚 Nhấn để chuyển ${GameEngine.fmtTroops(sendCnt)} tới đây (${hops} chặng • -${GameEngine.fmtFood(foodCost)})</div>${routeSub}`
          : `<div class="tip-march-tag crimson">⚔️ Nhấn để tiến đánh (${hops} chặng) với ${GameEngine.fmtTroops(sendCnt)} (-${GameEngine.fmtFood(foodCost)})</div>${routeSub}`;
    } else if (!this.quickMarch && GameEngine.state.playerFactionId === "player_faction") {
      const sel = GameEngine.getCity(this.selectedCityId);
      if (hit.owner === "player_faction") {
        if (sel && sel.owner === "player_faction" && sel.id !== hit.id) {
          const p = GameEngine.getFriendlyTransitPath(sel.id, hit.id, "player_faction", true);
          if (p && p.length >= 2) {
            this.hoveredRoutePath = p;
            this.hoveredRouteType = "transfer";
            marchHint = `<div class="tip-march-sub">🛣️ Cầu nối từ ${GameUI.esc(sel.name)}: ${p.length - 1} chặng (${GameUI.esc(fmtPathTxt(p))})</div>`;
          } else {
            marchHint = `<div class="tip-march-sub" style="color:#fca5a5">⚠️ Bị chia cắt đường tiếp tế với ${GameUI.esc(sel.name)}</div>`;
          }
        } else {
          marchHint = `<div class="tip-march-sub">💡 Nhấp đúp (Double-click) để kéo quân nhanh</div>`;
        }
      } else if (sel && sel.owner === "player_faction") {
        const atkP = GameEngine.getAttackPathToEnemy(sel.id, hit.id, 3);
        if (atkP && atkP.length >= 2) {
          this.hoveredRoutePath = atkP;
          this.hoveredRouteType = "attack";
          marchHint = `<div class="tip-march-sub" style="color:#fde047">⚔️ Tiến công từ ${GameUI.esc(sel.name)}: ${atkP.length - 1} chặng (${GameUI.esc(fmtPathTxt(atkP))})</div>`;
        }
      }
    } else if (!this.quickMarch && (GameEngine.state.stage === "wanderer" || GameEngine.state.stage === "vassal") && hit.id !== GameEngine.state.playerLoc) {
      const trP = GameEngine.getShortestPath(GameEngine.state.playerLoc, hit.id);
      if (trP && trP.length >= 2 && trP.length <= 10) {
        this.hoveredRoutePath = trP;
        this.hoveredRouteType = "travel";
        marchHint = `<div class="tip-march-sub">🐎 Đường hành tẩu: ${trP.length - 1} chặng (${GameUI.esc(fmtPathTxt(trP))})</div>`;
      }
    }

    tip.innerHTML = `
      <div style="font-weight:700;color:#fde047;font-size:13px">${hit.name} <span style="color:#bdb09c;font-weight:400">(${prov.name})</span></div>
      <div style="color:#e4d8c3;font-size:11px;margin:2px 0">${tierNames[hit.tier]}</div>
      <div style="font-size:11.5px">Phe giữ: <strong style="color:${fac?.color || "#ccc"}">${fac?.name || "Tự trị"}</strong></div>
      <div style="font-size:11.5px">Đồn trú: <strong>${troopsTxt}</strong> • Thủ: <strong>${hit.defense}</strong></div>
      ${marchHint}
    `;
    tip.classList.remove("hidden");
    tip.style.left = `${Math.min(rect.width - 275, e.clientX - rect.left + 14)}px`;
    tip.style.top = `${Math.max(48, e.clientY - rect.top - 16)}px`;
  },

  enterQuickMarch(cityId) {
    const city = GameEngine.getCity(cityId);
    if (!city || city.owner !== "player_faction") return;
    const totalAvail = GameEngine.getTotalUnits(city.units);
    if (totalAvail <= 200) {
      GameUI.toast(`${city.name} chỉ có ${GameEngine.fmtTroops(totalAvail)} (cần trên 200 quân để điều động / xuất chinh)!`, "crimson");
      return;
    }

    this.selectCity(cityId, false);
    const generals = GameEngine.getPlayerGenerals()
      .filter((g) => g.alive && !g.isPrisonerOf && GameEngine.getAge(g) >= 16 && !(g.wounded && g.health < 25))
      .sort((a, b) => {
        const aHere = a.cityId === cityId ? 25 : 0;
        const bHere = b.cityId === cityId ? 25 : 0;
        const ea = GameEngine.getEffectiveStats(a);
        const eb = GameEngine.getEffectiveStats(b);
        return eb.lead + eb.war + bHere - (ea.lead + ea.war + aHere);
      });

    const maxSend = Math.max(0, totalAvail - 200);
    const defaultSend = Math.max(Math.min(200, maxSend), Math.min(maxSend, Math.round(totalAvail * 0.75)));

    const targets = new Map();
    const reachableTargets = new Map();
    const myFac = GameEngine.state.factions.player_faction;
    const nowT = GameEngine.getTurnIndex();

    for (const nid of city.links) {
      const nb = GameEngine.getCity(nid);
      if (!nb) continue;
      if (nb.owner !== "player_faction" && (myFac?.allies?.[nb.owner] || 0) > nowT) continue;
      const entry = {
        id: nid,
        city: nb,
        type: nb.owner === "player_faction" ? "transfer" : "attack",
        hops: 1,
        path: [cityId, nid]
      };
      targets.set(nid, entry);
      reachableTargets.set(nid, entry);
    }

    // Cho phép nhấn trực tiếp lên thành đồng minh/phe ta nối liền (2..8 chặng) hoặc thành địch sát biên (2..3 chặng qua đất ta)
    for (const c of Object.values(GameEngine.state.cities)) {
      if (c.id === cityId || reachableTargets.has(c.id)) continue;
      if (c.owner === "player_faction") {
        const fPath = GameEngine.getFriendlyTransitPath(cityId, c.id, "player_faction", true);
        if (fPath && fPath.length >= 3 && fPath.length <= 9) {
          reachableTargets.set(c.id, {
            id: c.id,
            city: c,
            type: "transfer",
            hops: fPath.length - 1,
            path: fPath
          });
        }
      } else if ((myFac?.allies?.[c.owner] || 0) <= nowT) {
        const aPath = GameEngine.getAttackPathToEnemy(cityId, c.id, 3);
        if (aPath && aPath.length >= 3) {
          reachableTargets.set(c.id, {
            id: c.id,
            city: c,
            type: "attack",
            hops: aPath.length - 1,
            path: aPath
          });
        }
      }
    }

    this.quickMarch = {
      fromCityId: cityId,
      commanderId: generals[0]?.id || GameEngine.state.playerId,
      viceId: generals[1]?.id || "",
      deployCount: defaultSend,
      maxSend,
      autoResolve: this.quickMarch?.autoResolve || false,
      targets,
      reachableTargets
    };
    SoundEngine.playWarDrum();
    this.renderQuickMarchHUD();
  },

  exitQuickMarch() {
    this.quickMarch = null;
    this.hoveredRoutePath = null;
    const hud = document.getElementById("quick-march-hud");
    if (hud) {
      hud.classList.add("hidden");
      hud.innerHTML = "";
    }
  },

  buildProportionalDeployUnits(city, desiredTotal, allowNavy = true) {
    const units = { infantry: 0, cavalry: 0, archer: 0, navy: 0, siege: 0 };
    const poolKeys = Object.keys(UNIT_TYPES).filter((k) => (allowNavy || k !== "navy") && (city.units[k] || 0) > 0);
    const poolAvail = poolKeys.reduce((s, k) => s + Math.floor(city.units[k] || 0), 0);
    const totalAll = GameEngine.getTotalUnits(city.units);
    const target = Math.max(0, Math.min(desiredTotal, poolAvail, Math.max(0, totalAll - 200)));
    if (target <= 0 || poolAvail <= 0) return units;

    let acc = 0;
    for (let i = 0; i < poolKeys.length; i++) {
      const k = poolKeys[i];
      const avail = Math.floor(city.units[k] || 0);
      const share = i === poolKeys.length - 1 ? target - acc : Math.min(avail, Math.floor((avail / poolAvail) * target));
      units[k] = Math.max(0, Math.min(avail, share));
      acc += units[k];
    }
    return units;
  },

  executeQuickMarchTarget(targetCityId) {
    if (!this.quickMarch) return;
    const qm = this.quickMarch;
    const fromCity = GameEngine.getCity(qm.fromCityId);
    const targetCity = GameEngine.getCity(targetCityId);
    if (!fromCity || !targetCity) {
      this.exitQuickMarch();
      return;
    }

    if (targetCity.owner === "player_faction") {
      // Di chuyển quân nhanh sang thành phe ta liền kề
      const customUnits = this.buildProportionalDeployUnits(fromCity, qm.deployCount, !!targetCity.isNaval);
      const r = GameEngine.transferCustomCityTroops(fromCity.id, targetCity.id, customUnits);
      if (!r.ok) {
        GameUI.toast(r.msg, "crimson");
        return;
      }
      SoundEngine.playWarDrum();
      GameUI.toast(r.msg, "jade");
      this.exitQuickMarch();
      this.selectCity(targetCity.id, false);
      GameUI.refreshAll();
    } else {
      // Xuất chinh đánh nhanh thành địch liền kề
      if (qm.deployCount < 200) {
        GameUI.toast("Cần kéo đi tối thiểu 200 quân để xuất chinh công thành!", "crimson");
        return;
      }
      const customUnits = this.buildProportionalDeployUnits(fromCity, qm.deployCount, true);
      const r = GameEngine.startCampaignBattle(fromCity.id, targetCity.id, qm.commanderId, qm.viceId || null, customUnits);
      if (!r.ok) {
        GameUI.toast(r.msg, "crimson");
        return;
      }
      SoundEngine.playWarDrum();
      const useAuto = qm.autoResolve;
      this.exitQuickMarch();
      if (useAuto) {
        const autoRes = GameEngine.autoResolveActiveBattle();
        GameUI.toast(autoRes.msg, autoRes.playerWon ? "jade" : "crimson");
        if (autoRes.playerWon) {
          this.selectCity(targetCity.id, false);
        }
      }
      GameUI.refreshAll();
    }
  },

  renderQuickMarchHUD() {
    const hud = document.getElementById("quick-march-hud");
    if (!hud) return;
    if (!this.quickMarch || !GameEngine.state) {
      hud.classList.add("hidden");
      return;
    }
    const qm = this.quickMarch;
    const fromCity = GameEngine.getCity(qm.fromCityId);
    if (!fromCity || fromCity.owner !== "player_faction") {
      this.exitQuickMarch();
      return;
    }

    const totalAvail = GameEngine.getTotalUnits(fromCity.units);
    qm.maxSend = Math.max(0, totalAvail - 200);
    qm.deployCount = Math.min(qm.deployCount, qm.maxSend);

    const generals = GameEngine.getPlayerGenerals().filter((g) => g.alive && !g.isPrisonerOf && GameEngine.getAge(g) >= 16);
    const targetChips = Array.from(qm.targets.values())
      .map((t) => {
        const isAtk = t.type === "attack";
        const tTroops = GameEngine.getTotalUnits(t.city.units);
        return `<button type="button" class="${isAtk ? "btn-imperial" : "btn-jade"} btn-xs" data-qm-target="${t.id}">
          ${isAtk ? "⚔️ Đánh" : "🚚 Chuyển"} ${GameUI.esc(t.city.name)} (${GameEngine.formatVan(tTroops)})
        </button>`;
      })
      .join("");

    hud.innerHTML = `
      <div class="qm-head">
        <div class="qm-title">
          <span class="qm-badge">⚡ ĐIỀU QUÂN NHANH</span>
          <strong>Từ ${GameUI.esc(fromCity.name)}</strong>
          <small>(Đồn trú: ${GameEngine.fmtTroops(totalAvail)} • Giữ lại: <span id="qm-lbl-keep">${GameEngine.fmtTroops(totalAvail - qm.deployCount)}</span>)</small>
        </div>
        <button type="button" class="btn-ink btn-xs" id="btn-qm-cancel">✕ Thoát (ESC)</button>
      </div>
      <div class="qm-controls">
        <div class="qm-field">
          <label>Chủ soái:</label>
          <select id="qm-sel-cmd" class="ink-select">
            ${generals
              .map(
                (g) =>
                  `<option value="${g.id}" ${g.id === qm.commanderId ? "selected" : ""}>${GameUI.esc(g.name)} (Thống ${g.lead}/Võ ${g.war})</option>`
              )
              .join("")}
          </select>
        </div>
        <div class="qm-field qm-troop-field">
          <label>Quân kéo đi: <strong id="qm-lbl-send" style="color:#fde047">${GameEngine.fmtTroops(qm.deployCount)}</strong></label>
          <div class="qm-slider-row">
            <input type="range" id="qm-rng-troops" class="deploy-unit-range" min="0" max="${qm.maxSend}" step="50" value="${qm.deployCount}" />
            <input type="number" id="qm-inp-troops" class="deploy-unit-num" min="0" max="${qm.maxSend}" step="50" value="${qm.deployCount}" />
          </div>
        </div>
        <div class="qm-presets">
          <button type="button" class="btn-ink btn-xs" data-qm-pct="0.5">50%</button>
          <button type="button" class="btn-ink btn-xs" data-qm-pct="0.75">75%</button>
          <button type="button" class="btn-gold btn-xs" data-qm-pct="1">Tối đa</button>
          <label class="qm-auto-chk" title="Tự động đánh nhanh nhận kết quả ngay trên bản đồ mà không cần vào từng hiệp">
            <input type="checkbox" id="qm-chk-auto" ${qm.autoResolve ? "checked" : ""} />
            <span>⚡ Tốc chiến</span>
          </label>
        </div>
      </div>
      <div class="qm-targets-bar">
        <span class="qm-hint">👉 Nhấn trực tiếp vào thành liền kề trên bản đồ hoặc chọn nhanh:</span>
        <div class="qm-target-btns">${targetChips}</div>
      </div>
    `;
    hud.classList.remove("hidden");

    const syncCount = (val) => {
      const v = Math.max(0, Math.min(qm.maxSend, Math.floor(Number(val) || 0)));
      qm.deployCount = v;
      const rng = hud.querySelector("#qm-rng-troops");
      const inp = hud.querySelector("#qm-inp-troops");
      const lblS = hud.querySelector("#qm-lbl-send");
      const lblK = hud.querySelector("#qm-lbl-keep");
      if (rng) rng.value = String(v);
      if (inp) inp.value = String(v);
      if (lblS) lblS.textContent = GameEngine.fmtTroops(v);
      if (lblK) lblK.textContent = GameEngine.fmtTroops(Math.max(0, totalAvail - v));
    };

    hud.querySelector("#btn-qm-cancel")?.addEventListener("click", () => this.exitQuickMarch());
    hud.querySelector("#qm-sel-cmd")?.addEventListener("change", (e) => {
      qm.commanderId = e.target.value;
    });
    hud.querySelector("#qm-rng-troops")?.addEventListener("input", (e) => syncCount(e.target.value));
    hud.querySelector("#qm-inp-troops")?.addEventListener("input", (e) => syncCount(e.target.value));
    hud.querySelector("#qm-chk-auto")?.addEventListener("change", (e) => {
      qm.autoResolve = e.target.checked;
    });
    hud.querySelectorAll("[data-qm-pct]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.dataset.qmPct) || 1;
        syncCount(pct >= 1 ? qm.maxSend : Math.round(totalAvail * pct));
      });
    });
    hud.querySelectorAll("[data-qm-target]").forEach((btn) => {
      btn.addEventListener("click", () => this.executeQuickMarchTarget(btn.dataset.qmTarget));
    });
  },

  hideTooltip() {
    const tip = document.getElementById("map-tooltip");
    if (tip) tip.classList.add("hidden");
  },

  jumpFromMinimap(e) {
    const rect = this.miniCanvas.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    this.camX = GameEngine.clamp(rx * MAP_CONFIG.width, 80, MAP_CONFIG.width - 80);
    this.camY = GameEngine.clamp(ry * MAP_CONFIG.height, 80, MAP_CONFIG.height - 80);
  },

  startLoop() {
    const step = () => {
      this.animTick += 0.04;
      if (
        GameEngine.state &&
        !document.getElementById("game-app")?.classList.contains("hidden") &&
        !document.getElementById("map-view")?.classList.contains("hidden")
      ) {
        this.drawMainMap();
        this.drawMiniMap();
      }
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  },

  ensureParchmentCache() {
    if (this._parchCanvas) return this._parchCanvas;
    const S = 512;
    const pc = document.createElement("canvas");
    pc.width = S;
    pc.height = S;
    const pctx = pc.getContext("2d");
    pctx.fillStyle = "#b59d76";
    pctx.fillRect(0, 0, S, S);

    // Vân giấy cổ đối xứng tuần hoàn (seamless wrap) không để lại đường giáp mí
    const drawWrappedDot = (x, y, r, col) => {
      pctx.fillStyle = col;
      for (const ox of [-S, 0, S]) {
        for (const oy of [-S, 0, S]) {
          if (x + ox + r < 0 || x + ox - r > S || y + oy + r < 0 || y + oy - r > S) continue;
          pctx.beginPath();
          pctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          pctx.fill();
        }
      }
    };

    for (let i = 0; i < 360; i++) {
      const x = (i * 173 + 29) % S;
      const y = (i * 293 + 61) % S;
      const r = 12 + (i % 34);
      const col = i % 2 === 0 ? "rgba(82, 63, 40, 0.022)" : "rgba(236, 218, 184, 0.024)";
      drawWrappedDot(x, y, r, col);
    }
    this._parchCanvas = pc;
    return pc;
  },

  ensureGeoBaseCanvas() {
    if (this._geoBaseCanvas) return this._geoBaseCanvas;

    const W = MAP_CONFIG.width;
    const H = MAP_CONFIG.height;
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const gctx = off.getContext("2d");

    const proj =
      typeof THREE_KINGDOMS_PROJECTION === "function"
        ? THREE_KINGDOMS_PROJECTION
        : typeof createThreeKingdomsProjection === "function"
          ? createThreeKingdomsProjection()
          : ([lng, lat]) => [1150 + (lng - 108.5) * 62, 880 - (lat - 30.5) * 74];

    const geoPath =
      typeof d3 !== "undefined" && typeof d3.geoPath === "function" ? d3.geoPath(proj, gctx) : null;

    // 1. Nền đại dương cổ phong trầm mặc (Đông Hải, Hoàng Hải, Bột Hải, Nam Hải)
    const seaGrad = gctx.createLinearGradient(0, 0, W, H);
    seaGrad.addColorStop(0, "#24343e");
    seaGrad.addColorStop(0.5, "#1d2c35");
    seaGrad.addColorStop(1, "#142028");
    gctx.fillStyle = seaGrad;
    gctx.fillRect(0, 0, W, H);

    // Lưới kinh vĩ tuyến cổ điển rất mảnh trên biển
    if (geoPath && typeof d3.geoGraticule === "function") {
      gctx.save();
      gctx.beginPath();
      geoPath(d3.geoGraticule().step([4, 4])());
      gctx.strokeStyle = "rgba(195, 178, 140, 0.055)";
      gctx.lineWidth = 1;
      gctx.stroke();
      gctx.restore();
    }

    const traceLandPath = () => {
      gctx.beginPath();
      if (geoPath && typeof EAST_ASIA_LAND_GEOJSON !== "undefined") {
        geoPath(EAST_ASIA_LAND_GEOJSON);
      }
    };

    // 2. Vòng sóng ven bờ biển (Coastal Bathymetry Glow) ôm sát đường bờ biển thật
    gctx.save();
    traceLandPath();
    gctx.lineJoin = "round";
    gctx.strokeStyle = "rgba(110, 152, 168, 0.13)";
    gctx.lineWidth = 30;
    gctx.stroke();
    gctx.strokeStyle = "rgba(145, 184, 195, 0.16)";
    gctx.lineWidth = 15;
    gctx.stroke();
    gctx.strokeStyle = "rgba(186, 210, 212, 0.2)";
    gctx.lineWidth = 6;
    gctx.stroke();
    gctx.restore();

    // 3. Đại lục Đông Á & Hải đảo thật (Liêu Đông, Bột Hải, Sơn Đông, Giang Tô–Quảng Đông, Hải Nam, Đài Loan)
    gctx.save();
    traceLandPath();
    gctx.shadowColor = "rgba(6, 10, 14, 0.82)";
    gctx.shadowBlur = 24;
    gctx.shadowOffsetX = 4;
    gctx.shadowOffsetY = 6;
    const pat = gctx.createPattern(this.ensureParchmentCache(), "repeat");
    gctx.fillStyle = pat || "#b59d76";
    gctx.fill();
    gctx.shadowColor = "transparent";

    // Cắt mặt nạ (clip) bên trong đường bờ biển thật để tô bóng địa hình, sông ngòi, núi non không lem ra biển
    gctx.clip();

    // Ánh sáng ấm chiếu vào Trung Nguyên (tâm Lạc Dương - Hứa Xương), sẫm dần vùng thảo nguyên/sa mạc biên viễn
    const centerPt = proj([112.5, 34.0]) || [1280, 760];
    const landShade = gctx.createRadialGradient(centerPt[0], centerPt[1], 140, centerPt[0], centerPt[1], 1320);
    landShade.addColorStop(0, "rgba(238, 218, 178, 0.26)");
    landShade.addColorStop(0.55, "rgba(155, 128, 90, 0.14)");
    landShade.addColorStop(1, "rgba(48, 36, 24, 0.56)");
    gctx.fillStyle = landShade;
    gctx.fillRect(0, 0, W, H);

    // 4. Hồ lớn theo tọa độ thật (Động Đình, Bà Dương, Thái Hồ)
    if (typeof REAL_LAKES_GEO !== "undefined") {
      for (const lake of REAL_LAKES_GEO) {
        const pts = lake.coords.map((ll) => proj(ll)).filter(Boolean);
        if (pts.length < 3) continue;
        gctx.beginPath();
        pts.forEach(([x, y], idx) => (idx === 0 ? gctx.moveTo(x, y) : gctx.lineTo(x, y)));
        gctx.closePath();
        gctx.fillStyle = "#3f6372";
        gctx.fill();
        gctx.strokeStyle = "rgba(56, 44, 30, 0.55)";
        gctx.lineWidth = 1.6;
        gctx.stroke();
      }
    }

    // 5. Sông ngòi thật nối đường cong mượt (Hoàng Hà khúc C Hà Sáo, Trường Giang, Hán Thủy, Hoài Hà, Vị Thủy...)
    const traceSmoothCurve = (pts) => {
      gctx.beginPath();
      gctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const xc = (pts[i][0] + pts[i + 1][0]) / 2;
        const yc = (pts[i][1] + pts[i + 1][1]) / 2;
        gctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
      }
      const last = pts[pts.length - 1];
      gctx.lineTo(last[0], last[1]);
    };

    if (typeof REAL_RIVERS_GEO !== "undefined") {
      for (const r of REAL_RIVERS_GEO) {
        const pts = r.coords.map((ll) => proj(ll)).filter(Boolean);
        if (pts.length < 2) continue;
        gctx.lineCap = "round";
        gctx.lineJoin = "round";

        traceSmoothCurve(pts);
        gctx.strokeStyle = "rgba(60, 46, 30, 0.45)";
        gctx.lineWidth = r.width + 3.2;
        gctx.stroke();

        traceSmoothCurve(pts);
        gctx.strokeStyle = r.major ? "#3e6474" : "#4b6f7e";
        gctx.lineWidth = r.width;
        gctx.stroke();

        traceSmoothCurve(pts);
        gctx.strokeStyle = "rgba(176, 214, 224, 0.36)";
        gctx.lineWidth = Math.max(1, r.width * 0.32);
        gctx.stroke();

        const mid = pts[Math.floor(pts.length * 0.56)];
        if (mid) {
          gctx.fillStyle = "rgba(32, 52, 62, 0.88)";
          gctx.font = r.major ? "italic 700 13.5px Georgia, serif" : "italic 700 11px Georgia, serif";
          gctx.fillText(r.name, mid[0] + 6, mid[1] - 6);
        }
      }
    }

    // 6. Dãy núi thủy mặc đặt đúng tọa độ địa lý thật (Tần Lĩnh, Thái Hành, Yên Sơn, Kỳ Liên, Ba Thục, Nam Lĩnh...)
    if (typeof REAL_MOUNTAINS_GEO !== "undefined") {
      for (const m of REAL_MOUNTAINS_GEO) {
        const peakPts = m.peaks.map((ll) => proj(ll)).filter(Boolean);
        for (const [mx, my] of peakPts) {
          gctx.beginPath();
          gctx.moveTo(mx - 30, my + 14);
          gctx.lineTo(mx - 8, my - 18);
          gctx.lineTo(mx + 5, my + 2);
          gctx.lineTo(mx + 18, my - 13);
          gctx.lineTo(mx + 34, my + 14);
          gctx.closePath();
          const mGrad = gctx.createLinearGradient(mx - 20, my - 18, mx + 24, my + 14);
          mGrad.addColorStop(0, "#756148");
          mGrad.addColorStop(0.55, "#594834");
          mGrad.addColorStop(1, "rgba(72, 58, 42, 0.14)");
          gctx.fillStyle = mGrad;
          gctx.fill();

          gctx.beginPath();
          gctx.moveTo(mx - 30, my + 14);
          gctx.lineTo(mx - 8, my - 18);
          gctx.lineTo(mx - 2, my + 11);
          gctx.closePath();
          gctx.fillStyle = "rgba(220, 198, 158, 0.34)";
          gctx.fill();

          gctx.beginPath();
          gctx.moveTo(mx - 29, my + 13);
          gctx.lineTo(mx - 8, my - 18);
          gctx.lineTo(mx + 5, my + 2);
          gctx.lineTo(mx + 18, my - 13);
          gctx.lineTo(mx + 33, my + 13);
          gctx.strokeStyle = "rgba(48, 37, 25, 0.65)";
          gctx.lineWidth = 1.4;
          gctx.stroke();
        }
        const pMid = peakPts[Math.floor(peakPts.length / 2)];
        if (pMid) {
          gctx.fillStyle = "rgba(58, 44, 28, 0.8)";
          gctx.font = "700 11px Georgia, serif";
          gctx.textAlign = "center";
          gctx.fillText(`⛰ ${m.name}`, pMid[0], pMid[1] + 24);
          gctx.textAlign = "start";
        }
      }
    }

    gctx.restore(); // Kết thúc clip đất liền

    // 7. Nét mực ven bờ biển sắc nét (bờ biển thật 50m)
    gctx.save();
    traceLandPath();
    gctx.lineJoin = "round";
    gctx.lineWidth = 3.6;
    gctx.strokeStyle = "rgba(52, 40, 26, 0.78)";
    gctx.stroke();
    gctx.lineWidth = 1.3;
    gctx.strokeStyle = "rgba(222, 196, 146, 0.45)";
    gctx.stroke();
    gctx.restore();

    // 8. Nhãn vùng biển cổ phong
    const seaLabels = [
      { text: "BỘT HẢI", sub: "渤海", ll: [119.8, 38.7] },
      { text: "HOÀNG HẢI", sub: "黃海", ll: [123.3, 35.4] },
      { text: "ĐÔNG HẢI", sub: "東海", ll: [124.2, 29.0] },
      { text: "NAM HẢI", sub: "南海", ll: [115.6, 19.6] }
    ];
    gctx.save();
    gctx.textAlign = "center";
    for (const sl of seaLabels) {
      const pt = proj(sl.ll);
      if (!pt) continue;
      gctx.fillStyle = "rgba(182, 206, 214, 0.28)";
      gctx.font = "italic 700 18px Georgia, serif";
      gctx.fillText(sl.text, pt[0], pt[1]);
      gctx.font = "600 13px Georgia, serif";
      gctx.fillText(sl.sub, pt[0], pt[1] + 17);
    }
    gctx.restore();

    this._geoBaseCanvas = off;
    return off;
  },

  drawMainMap() {
    const ctx = this.ctx;
    const W = this.cssWidth || 800;
    const H = this.cssHeight || 600;

    // 1. Nền viền đại dương ngoài khung bản đồ
    ctx.fillStyle = "#162229";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    // 2. Vẽ bản đồ địa lý thật (Natural Earth 50m + sông ngòi + hồ + núi thủy mặc) đã cache siêu mượt
    ctx.drawImage(this.ensureGeoBaseCanvas(), 0, 0);

    // 3. Quầng màu lãnh thổ 13 Châu hoặc Phe Phái (clip gọn bên trong đất liền thật, không lem ra biển!)
    const cities = Object.values(GameEngine.state.cities);
    ctx.save();
    if (typeof d3 !== "undefined" && typeof THREE_KINGDOMS_PROJECTION === "function" && typeof EAST_ASIA_LAND_GEOJSON !== "undefined") {
      ctx.beginPath();
      d3.geoPath(THREE_KINGDOMS_PROJECTION, ctx)(EAST_ASIA_LAND_GEOJSON);
      ctx.clip();
    }
    for (const c of cities) {
      let auraColor = "#78716c";
      if (this.viewMode === "province") {
        auraColor = GameEngine.getProvinceMeta(c.province).color;
      } else if (this.viewMode === "faction") {
        auraColor = GameEngine.state.factions[c.owner]?.color || "#6b5b47";
      } else {
        const troops = GameEngine.getTotalUnits(c.units);
        auraColor = troops >= 7000 ? "#b91c1c" : troops >= 3500 ? "#b45309" : "#0f766e";
      }

      const radius = c.tier === 1 ? 115 : c.tier === 2 ? 92 : 68;
      const g = ctx.createRadialGradient(c.x, c.y, 8, c.x, c.y, radius);
      const alpha = this.viewMode === "province" ? 0.28 : this.viewMode === "resource" ? 0.24 : 0.16;
      g.addColorStop(0, this.hexToRgba(auraColor, alpha));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Vẽ Nhãn Chìm 13 Châu Lịch Sử tại tâm địa lý thật của từng châu
    for (const p of PROVINCES_DATA) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = this.viewMode === "province" ? this.hexToRgba(p.color, 0.82) : "rgba(74, 56, 36, 0.36)";
      ctx.font = "700 24px Georgia, serif";
      ctx.fillText(p.name.toUpperCase(), p.labelX, p.labelY);
      ctx.font = "600 14px Georgia, serif";
      ctx.fillText(p.hanzi, p.labelX, p.labelY + 18);
      ctx.restore();
    }

    // 7. Vẽ Đường Hành Quân Nét Đứt Cổ Điển & Mũi Tên Vàng Hướng Tiến Quân Từ Thành Đang Chọn
    const selCity = GameEngine.state.cities[this.selectedCityId];
    const drawnPairs = new Set();
    for (const c of cities) {
      for (const nid of c.links) {
        const key = c.id < nid ? `${c.id}|${nid}` : `${nid}|${c.id}`;
        if (drawnPairs.has(key)) continue;
        drawnPairs.add(key);
        const nb = GameEngine.state.cities[nid];
        if (!nb) continue;

        const isHighlighted = selCity && (c.id === selCity.id || nb.id === selCity.id);
        const mx = (c.x + nb.x) / 2;
        const my = (c.y + nb.y) / 2 - 4;

        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.quadraticCurveTo(mx, my, nb.x, nb.y);
        if (isHighlighted) {
          ctx.strokeStyle = "rgba(120, 53, 15, 0.55)";
          ctx.lineWidth = 5;
          ctx.setLineDash([]);
          ctx.stroke();

          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 2.6;
          ctx.setLineDash([7, 5]);
          ctx.stroke();
        } else {
          ctx.strokeStyle = "rgba(66, 50, 33, 0.48)";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 5]);
          ctx.stroke();
        }
      }
    }
    ctx.setLineDash([]);

    // Mũi tên vàng chỉ hướng hành quân từ thành đang chọn sang các thành kế cận
    if (selCity) {
      for (const nid of selCity.links) {
        const nb = GameEngine.state.cities[nid];
        if (!nb) continue;
        const mx = (selCity.x + nb.x) / 2;
        const my = (selCity.y + nb.y) / 2 - 4;
        const t = 0.68;
        const ax = (1 - t) * (1 - t) * selCity.x + 2 * (1 - t) * t * mx + t * t * nb.x;
        const ay = (1 - t) * (1 - t) * selCity.y + 2 * (1 - t) * t * my + t * t * nb.y;
        const tx = 2 * (1 - t) * (mx - selCity.x) + 2 * t * (nb.x - mx);
        const ty = 2 * (1 - t) * (my - selCity.y) + 2 * t * (nb.y - my);
        const ang = Math.atan2(ty, tx);

        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.lineTo(-5, -4.5);
        ctx.lineTo(-2.5, 0);
        ctx.lineTo(-5, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7B. Vẽ đường hành quân chiến sự & điều động tiếp viện theo đúng từng chặng cầu nối (AI & Người chơi)
    const recents = GameEngine.state.recentBattles || [];
    for (const rb of recents) {
      const fromC = GameEngine.state.cities[rb.fromId];
      const toC = GameEngine.state.cities[rb.toId];
      if (!fromC || !toC) continue;
      const isTransfer = !!rb.isTransfer;
      const nodeIds =
        Array.isArray(rb.path) && rb.path.length >= 2 && rb.path.every((cid) => GameEngine.state.cities[cid])
          ? rb.path
          : [rb.fromId, rb.toId];

      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < nodeIds.length - 1; i++) {
        const a = GameEngine.state.cities[nodeIds[i]];
        const b = GameEngine.state.cities[nodeIds[i + 1]];
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - 4;
        if (i === 0) ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
      }
      ctx.strokeStyle = isTransfer ? "rgba(45, 212, 191, 0.8)" : "rgba(220, 38, 38, 0.76)";
      ctx.lineWidth = 2.8;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -this.animTick * 18;
      ctx.stroke();
      ctx.setLineDash([]);

      const segCount = Math.max(1, nodeIds.length - 1);
      const totalProg = ((this.animTick * 0.45) % 1) * segCount;
      const segIdx = Math.min(segCount - 1, Math.floor(totalProg));
      const localT = totalProg - segIdx;
      const sA = GameEngine.state.cities[nodeIds[segIdx]];
      const sB = GameEngine.state.cities[nodeIds[segIdx + 1]];
      if (sA && sB) {
        const mx = (sA.x + sB.x) / 2;
        const my = (sA.y + sB.y) / 2 - 4;
        const px = (1 - localT) * (1 - localT) * sA.x + 2 * (1 - localT) * localT * mx + localT * localT * sB.x;
        const py = (1 - localT) * (1 - localT) * sA.y + 2 * (1 - localT) * localT * my + localT * localT * sB.y;
        ctx.fillStyle = isTransfer ? "#5eead4" : "#fde047";
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      const fireR = 22 + Math.sin(this.animTick * 4) * 4;
      ctx.strokeStyle = isTransfer ? "rgba(94, 234, 212, 0.75)" : "rgba(239, 68, 68, 0.78)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(toC.x, toC.y, fireR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 7B-2. Đường xem trước lộ trình cầu nối nhiều chặng khi di chuột (Hover Route Preview)
    if (Array.isArray(this.hoveredRoutePath) && this.hoveredRoutePath.length >= 2) {
      const rNodes = this.hoveredRoutePath.map((cid) => GameEngine.state.cities[cid]).filter(Boolean);
      if (rNodes.length >= 2) {
        const rType = this.hoveredRouteType;
        const col = rType === "attack" ? "rgba(248, 113, 113, 0.92)" : rType === "transfer" ? "rgba(94, 234, 212, 0.92)" : "rgba(253, 224, 71, 0.9)";
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < rNodes.length - 1; i++) {
          const a = rNodes[i];
          const b = rNodes[i + 1];
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2 - 4;
          if (i === 0) ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(mx, my, b.x, b.y);
        }
        ctx.strokeStyle = "rgba(24, 18, 12, 0.65)";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.2;
        ctx.setLineDash([9, 5]);
        ctx.lineDashOffset = -this.animTick * 24;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7C. Vẽ Vòng Mục Tiêu Sáng Rực Khi Đang Ở Chế Độ Kéo Quân Đánh Nhanh (Quick March Mode)
    if (this.quickMarch && GameEngine.state.cities[this.quickMarch.fromCityId]) {
      const qFrom = GameEngine.state.cities[this.quickMarch.fromCityId];
      // Vòng sáng thành xuất phát
      ctx.save();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -this.animTick * 10;
      ctx.beginPath();
      ctx.arc(qFrom.x, qFrom.y, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (const tInfo of this.quickMarch.targets.values()) {
        const nb = GameEngine.state.cities[tInfo.id];
        if (!nb) continue;
        const isAtk = tInfo.type === "attack";
        const mx = (qFrom.x + nb.x) / 2;
        const my = (qFrom.y + nb.y) / 2 - 4;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(qFrom.x, qFrom.y);
        ctx.quadraticCurveTo(mx, my, nb.x, nb.y);
        ctx.strokeStyle = isAtk ? "rgba(239, 68, 68, 0.88)" : "rgba(45, 212, 191, 0.88)";
        ctx.lineWidth = 3.6;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -this.animTick * 22;
        ctx.stroke();
        ctx.setLineDash([]);

        const pulseR = 28 + Math.sin(this.animTick * 4.5) * 4;
        ctx.strokeStyle = isAtk ? "#f87171" : "#5eead4";
        ctx.fillStyle = isAtk ? "rgba(185, 28, 28, 0.18)" : "rgba(15, 118, 110, 0.18)";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(nb.x, nb.y, pulseR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Vòng mục tiêu phụ (2..3 chặng nối liền) có thể nhấn trực tiếp trên bản đồ
      if (this.quickMarch.reachableTargets) {
        for (const rInfo of this.quickMarch.reachableTargets.values()) {
          if ((rInfo.hops || 1) <= 1 || rInfo.hops > 3) continue;
          const rc = GameEngine.state.cities[rInfo.id];
          if (!rc) continue;
          const isAtk = rInfo.type === "attack";
          ctx.save();
          ctx.strokeStyle = isAtk ? "rgba(248, 113, 113, 0.55)" : "rgba(94, 234, 212, 0.55)";
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(rc.x, rc.y, 24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 8A. Vẽ kiến trúc 144 Thành Trì & Quan Ải 3D Isometric (sắp xếp theo trục Y để có chiều sâu)
    const sortedCities = [...cities].sort((a, b) => a.y - b.y);
    for (const c of sortedCities) {
      this.drawCityNode(ctx, c);
    }

    // 8B. Vẽ nhãn tên thành & quân số theo thứ tự ưu tiên + chống đè nhãn (Label Collision Avoidance)
    const labelPriority = (c) => {
      if (c.id === this.selectedCityId || c.id === this.hoveredCityId) return 0;
      if (this.quickMarch && this.quickMarch.targets?.has(c.id)) return 0;
      if (GameEngine.state.playerLoc === c.id) return 1;
      if (c.tier === 1) return 2;
      if (c.owner === "player_faction") return 3;
      if (c.tier === 2) return 4;
      if (c.tier === 3) return 5;
      return 6;
    };
    const labelOrder = [...cities].sort((a, b) => labelPriority(a) - labelPriority(b));
    const placedLabelRects = [];
    for (const c of labelOrder) {
      this.drawCityLabel(ctx, c, placedLabelRects);
    }

    // 8C. Nhãn chỉ dẫn nổi trực tiếp trên các thành liền kề khi bật Kéo Quân Đánh Nhanh
    if (this.quickMarch) {
      for (const tInfo of this.quickMarch.targets.values()) {
        const nb = GameEngine.state.cities[tInfo.id];
        if (!nb) continue;
        const isAtk = tInfo.type === "attack";
        const tagText = isAtk ? "⚔ ĐÁNH NGAY" : "🚚 CHUYỂN QUÂN";
        ctx.save();
        ctx.translate(nb.x, nb.y - 30);
        ctx.font = "800 10.5px sans-serif";
        ctx.textAlign = "center";
        const w = ctx.measureText(tagText).width + 14;
        ctx.fillStyle = isAtk ? "rgba(153, 27, 27, 0.95)" : "rgba(15, 118, 110, 0.95)";
        ctx.strokeStyle = isAtk ? "#fde047" : "#99f6e4";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -14, w, 17, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fffbeb";
        ctx.fillText(tagText, 0, -2);
        ctx.restore();
      }
    }

    // 9. Mây thủy mặc trôi chậm ở rìa đại lục tạo chiều sâu điện ảnh
    ctx.save();
    const mapW = MAP_CONFIG.width;
    const drift = (this.animTick * 16) % mapW;
    const clouds = [
      [580, 440, 220],
      [3920, 540, 240],
      [720, 2740, 230],
      [4020, 2540, 260],
      [2420, 320, 210]
    ];
    for (const [cx, cy, cr] of clouds) {
      const x = ((cx + drift) % (mapW + 200)) - 120;
      const cg = ctx.createRadialGradient(x, cy, 10, x, cy, cr);
      cg.addColorStop(0, "rgba(245, 236, 218, 0.13)");
      cg.addColorStop(1, "rgba(245, 236, 218, 0)");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(x, cy, cr * 1.4, cr * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  },

  drawCityNode(ctx, c) {
    const st = GameEngine.state;
    const fac = st.factions[c.owner];
    const bannerCol = this.viewMode === "province" ? GameEngine.getProvinceMeta(c.province).color : fac?.color || "#57534e";
    const isSelected = c.id === this.selectedCityId;
    const isHovered = c.id === this.hoveredCityId;
    const isPlayerHere = st.playerLoc === c.id;
    const isPlayerOwned = c.owner === "player_faction";

    ctx.save();
    ctx.translate(c.x, c.y);

    // 1. Hào quang đế vương rực sáng dưới chân thành đang chọn / Hoàng thành
    if (isSelected || isHovered || c.tier === 1) {
      const rGlow = c.tier === 1 ? 36 : 28;
      const glow = ctx.createRadialGradient(0, 2, 3, 0, 2, rGlow);
      if (isSelected) {
        glow.addColorStop(0, "rgba(253, 224, 71, 0.75)");
        glow.addColorStop(0.55, "rgba(234, 179, 8, 0.28)");
      } else {
        glow.addColorStop(0, "rgba(234, 179, 8, 0.36)");
        glow.addColorStop(0.6, "rgba(234, 179, 8, 0.08)");
      }
      glow.addColorStop(1, "rgba(234, 179, 8, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 3, rGlow * 1.15, rGlow * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const scale = c.tier === 1 ? 1.18 : c.tier === 2 ? 0.96 : c.tier === 3 ? 0.74 : 0.58;
    ctx.save();
    ctx.scale(scale, scale);

    // Bóng đổ nền thành trên mặt đất
    ctx.fillStyle = "rgba(28, 22, 16, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 7, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.tier === 4 && !c.isPass && this.zoom < 0.68 && !isSelected && !isHovered && !isPlayerHere) {
      // Ở góc nhìn toàn cảnh xa, Huyện nhỏ vẽ pháo đài đá gọn để bản đồ 144 thành thoáng mắt
      ctx.fillStyle = "#8c7d6b";
      ctx.strokeStyle = "#292118";
      ctx.lineWidth = 2;
      ctx.fillRect(-9, -6, 18, 12);
      ctx.strokeRect(-9, -6, 18, 12);
      ctx.fillStyle = bannerCol;
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(0, -13);
      ctx.lineTo(12, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // VẼ TƯỜNG THÀNH ĐÁ ISOMETRIC 3D & LẦU THÀNH CỔ PHONG (giống hệt ảnh mẫu)
      // Tường hậu
      ctx.fillStyle = "#6e6254";
      ctx.strokeStyle = "#2b231b";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(22, -2);
      ctx.lineTo(0, 8);
      ctx.lineTo(-22, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mặt tường đá bên trái (sáng)
      ctx.fillStyle = "#9c8d79";
      ctx.beginPath();
      ctx.moveTo(-22, -2);
      ctx.lineTo(0, 8);
      ctx.lineTo(0, 16);
      ctx.lineTo(-22, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mặt tường đá bên phải (đổ bóng)
      ctx.fillStyle = "#786b59";
      ctx.beginPath();
      ctx.moveTo(22, -2);
      ctx.lineTo(0, 8);
      ctx.lineTo(0, 16);
      ctx.lineTo(22, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cổng vòm thành trì chính giữa
      ctx.fillStyle = "#1f1915";
      ctx.beginPath();
      ctx.arc(-6, 11, 3.2, Math.PI, 0);
      ctx.lineTo(-2.8, 13.5);
      ctx.lineTo(-9.2, 13.5);
      ctx.closePath();
      ctx.fill();

      // Thân cung điện / lầu chính màu đỏ son
      ctx.fillStyle = c.tier === 1 ? "#991b1b" : "#7f1d1d";
      ctx.fillRect(-10, -11, 20, 11);
      ctx.strokeRect(-10, -11, 20, 11);

      // Mái ngói lưu ly cong (Vàng hoàng gia cho Cấp 1 / Đang chọn, Xám xanh cổ cho Châu Quận)
      const roofCol = c.tier === 1 || isSelected ? "#d97706" : c.isPass ? "#7c2d12" : "#3f3f46";
      const roofTrim = c.tier === 1 || isSelected ? "#fde047" : "#c8a45d";

      ctx.fillStyle = roofCol;
      ctx.strokeStyle = roofTrim;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-16, -9);
      ctx.quadraticCurveTo(0, -21, 16, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (c.tier <= 2) {
        // Mái lầu tầng 2 uy nghi cho Hoàng Thành & Châu Phủ
        ctx.beginPath();
        ctx.moveTo(-11, -15);
        ctx.quadraticCurveTo(0, -25, 11, -15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // 2. Cờ hiệu Chư hầu tung bay bên hông thành (Heraldic War Banner)
    if (c.tier <= 2 || isSelected || isHovered || isPlayerOwned || this.zoom >= 0.72) {
      const bx = 17;
      const by = -6;
      ctx.strokeStyle = "#292018";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx, by + 10);
      ctx.lineTo(bx, by - 18);
      ctx.stroke();

      ctx.fillStyle = bannerCol;
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by - 17);
      ctx.lineTo(bx + 6, by - 17);
      ctx.lineTo(bx + 6, by - 4);
      ctx.lineTo(bx, by - 1);
      ctx.lineTo(bx - 6, by - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const banChar = (fac?.banner || fac?.name || "HÁN").slice(0, 1).toUpperCase();
      ctx.fillStyle = "#fff8eb";
      ctx.font = "700 8px serif";
      ctx.textAlign = "center";
      ctx.fillText(banChar, bx, by - 7);
    }

    ctx.restore(); // Kết thúc scale kiến trúc thành

    // 3. Đại Kỳ Long Phụng trên đỉnh thành Nhân vật chính đang đứng hoặc Thành đang chọn
    if (isPlayerHere || (isSelected && c.tier === 1)) {
      const bob = Math.sin(this.animTick * 2.2) * 2.2;
      const fy = -(c.tier === 1 ? 42 : 34) + bob;
      ctx.save();
      ctx.fillStyle = isPlayerHere ? "#eab308" : bannerCol;
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-11, fy - 16);
      ctx.lineTo(11, fy - 16);
      ctx.lineTo(11, fy - 1);
      ctx.lineTo(0, fy + 4);
      ctx.lineTo(-11, fy - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isPlayerHere ? "#451a03" : "#fff";
      ctx.font = "800 9px serif";
      ctx.textAlign = "center";
      ctx.fillText(isPlayerHere ? "★TA" : "ĐẾ", 0, fy - 5);
      ctx.restore();
    }

    ctx.restore();
  },

  drawCityLabel(ctx, c, placedRects) {
    const st = GameEngine.state;
    const isSelected = c.id === this.selectedCityId;
    const isHovered = c.id === this.hoveredCityId;
    const isPlayerHere = st.playerLoc === c.id;
    const isPlayerOwned = c.owner === "player_faction";

    // Zoom LOD: ẩn tên thành nhỏ khi zoom xa
    const showLabel =
      c.tier <= 2 ||
      isSelected ||
      isHovered ||
      isPlayerHere ||
      isPlayerOwned ||
      (c.tier === 3 && this.zoom >= 0.58) ||
      (c.isPass && this.zoom >= 0.68) ||
      (c.tier >= 4 && this.zoom >= 0.82);
    if (!showLabel) return;

    const canSee = isPlayerOwned || c.scoutedUntil >= GameEngine.getTurnIndex() || st.stage === "wanderer";
    const troops = GameEngine.getTotalUnits(c.units);
    const showTroopPill =
      c.tier <= 2 || isSelected || isHovered || isPlayerOwned || this.zoom >= 1.05 || this.viewMode === "resource";

    const yBase = (c.tier === 1 ? 22 : c.tier === 2 ? 19 : 15) + 2;
    const fontSize = c.tier === 1 ? 12.5 : c.tier === 2 ? 11.2 : 10;
    ctx.font = `800 ${fontSize}px var(--font-serif), Georgia, serif`;
    const nameUpper = c.tier <= 2 ? c.name.toUpperCase() : c.name;
    const tw = ctx.measureText(nameUpper).width;
    const boxW = tw + 12;
    const boxH = showTroopPill ? fontSize + 20 : fontSize + 6;

    // Kiểm tra va chạm hình chữ nhật (Bounding Box Collision Avoidance)
    const pad = 3;
    const rect = {
      x1: c.x - boxW / 2 - pad,
      y1: c.y + yBase - fontSize - pad,
      x2: c.x + boxW / 2 + pad,
      y2: c.y + yBase - fontSize + boxH + pad
    };

    if (!isSelected && !isHovered && placedRects) {
      for (const r of placedRects) {
        if (rect.x1 < r.x2 && rect.x2 > r.x1 && rect.y1 < r.y2 && rect.y2 > r.y1) {
          return; // Đã có nhãn ưu tiên cao hơn chiếm chỗ -> tránh đè nhãn!
        }
      }
    }
    if (placedRects) placedRects.push(rect);

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.textAlign = "center";

    // Nền nhãn tên thành đen mờ viền vàng mảnh
    ctx.fillStyle = "rgba(22, 18, 14, 0.88)";
    ctx.strokeStyle = isSelected ? "#fde047" : "rgba(200, 164, 93, 0.48)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-tw / 2 - 6, yBase - fontSize, tw + 12, fontSize + 5, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c.tier === 1 || isSelected ? "#fde047" : "#f5efe4";
    ctx.fillText(nameUpper, 0, yBase + 1);

    // Thẻ quân số bên dưới tên thành (VD: 👥 3,2 vạn hoặc 👥 8.500)
    if (showTroopPill) {
      const tStr = canSee
        ? `👥 ${GameEngine.formatVan(troops)}`
        : `👥 ~${GameEngine.formatVan(Math.round(troops / 500) * 500)}`;
      ctx.font = "700 9.5px sans-serif";
      const bw = ctx.measureText(tStr).width + 10;
      const by = yBase + 6;
      ctx.fillStyle = "rgba(32, 26, 20, 0.92)";
      ctx.strokeStyle = "rgba(200, 164, 93, 0.36)";
      ctx.beginPath();
      ctx.roundRect(-bw / 2, by, bw, 13, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isPlayerOwned ? "#86efac" : "#e7cba0";
      ctx.fillText(tStr, 0, by + 9.8);
    }

    ctx.restore();
  },

  drawMiniMap() {
    const ctx = this.miniCtx;
    const mw = this.miniCanvas.width;
    const mh = this.miniCanvas.height;
    const sx = mw / MAP_CONFIG.width;
    const sy = mh / MAP_CONFIG.height;

    // Vẽ bản đồ địa lý thật thu nhỏ từ lớp GeoBase đã cache (đúng 100% đường bờ biển, đảo, sông ngòi)
    ctx.drawImage(this.ensureGeoBaseCanvas(), 0, 0, mw, mh);

    // Các chấm thành trì
    for (const c of Object.values(GameEngine.state.cities)) {
      const col =
        this.viewMode === "province"
          ? GameEngine.getProvinceMeta(c.province).color
          : GameEngine.state.factions[c.owner]?.color || "#57534e";
      ctx.fillStyle = col;
      const r = c.tier === 1 ? 3 : c.tier === 2 ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(c.x * sx, c.y * sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Khung chữ nhật camera hiện tại
    const viewW = ((this.cssWidth || 800) / this.zoom) * sx;
    const viewH = ((this.cssHeight || 600) / this.zoom) * sy;
    const vx = this.camX * sx - viewW / 2;
    const vy = this.camY * sy - viewH / 2;
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx, vy, viewW, viewH);
  },

  hexToRgba(hex, alpha) {
    const clean = (hex || "#888888").replace("#", "");
    const num = parseInt(
      clean.length === 3
        ? clean
            .split("")
            .map((x) => x + x)
            .join("")
        : clean,
      16
    );
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
};

/* ---------------- 5. ĐIỀU KHIỂN GIAO DIỆN CHÍNH, SUBPAGES & MODALS ---------------- */
