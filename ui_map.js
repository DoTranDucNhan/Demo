/* ---------------- 4. BẢN ĐỒ CANVAS TƯƠNG TÁC PAN/ZOOM & MINI-MAP ---------------- */

const MapRenderer = {
  canvas: null,
  ctx: null,
  miniCanvas: null,
  miniCtx: null,
  camX: 1185,
  camY: 740,
  zoom: 0.78,
  viewMode: "faction", // faction | province | resource
  selectedCityId: "lac_duong",
  hoveredCityId: null,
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
      this.hideTooltip();
    });

    // Click chọn thành trên bản đồ
    this.canvas.addEventListener("click", (e) => {
      if (this.dragMoved) return;
      const hit = this.hitTestCity(e.clientX, e.clientY);
      if (hit) {
        SoundEngine.playClick();
        this.selectCity(hit.id, false);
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
      this.hideTooltip();
      return;
    }
    this.hoveredCityId = hit.id;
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
    const troopsTxt = canSee ? GameEngine.getTotalUnits(hit.units).toLocaleString("vi-VN") : "??? (Cần Do thám)";

    tip.innerHTML = `
      <div style="font-weight:700;color:#fde047;font-size:13px">${hit.name} <span style="color:#a69882;font-weight:400">(${prov.name})</span></div>
      <div style="color:#dfd3bd;font-size:11px;margin:2px 0">${tierNames[hit.tier]}</div>
      <div style="font-size:11.5px">Phe giữ: <strong style="color:${fac?.color || "#ccc"}">${fac?.name || "Tự trị"}</strong></div>
      <div style="font-size:11.5px">Quân đồn trú: <strong>${troopsTxt}</strong> • Phòng thủ: <strong>${hit.defense}</strong></div>
    `;
    tip.classList.remove("hidden");
    tip.style.left = `${Math.min(rect.width - 245, e.clientX - rect.left + 14)}px`;
    tip.style.top = `${Math.max(48, e.clientY - rect.top - 16)}px`;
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

  drawMainMap() {
    const ctx = this.ctx;
    const W = this.cssWidth || 800;
    const H = this.cssHeight || 600;

    // 1. Mặt biển Đông Hải & Nam Hải cổ phong trầm mặc (giống ảnh mẫu)
    const seaGrad = ctx.createLinearGradient(0, 0, W, H);
    seaGrad.addColorStop(0, "#2b3942");
    seaGrad.addColorStop(0.55, "#233038");
    seaGrad.addColorStop(1, "#192329");
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    // 2. Đại lục Trung Nguyên nền giấy da cừu cổ ấm (Parchment Relief)
    ctx.save();
    ctx.beginPath();
    LANDMASS_OUTLINE.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    // Bóng đổ bờ biển sâu
    ctx.shadowColor = "rgba(10, 12, 14, 0.78)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;

    const pat = ctx.createPattern(this.ensureParchmentCache(), "repeat");
    ctx.fillStyle = pat || "#b39b74";
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Phủ ánh sáng địa hình ấm ở trung tâm Trung Nguyên & sẫm dần vùng biên ải
    const landShade = ctx.createRadialGradient(1220, 820, 160, 1250, 880, 1380);
    landShade.addColorStop(0, "rgba(232, 212, 174, 0.22)");
    landShade.addColorStop(0.62, "rgba(150, 124, 88, 0.14)");
    landShade.addColorStop(1, "rgba(58, 45, 31, 0.52)");
    ctx.fillStyle = landShade;
    ctx.fill();

    // Viền bờ biển nét mực nâu cổ điển
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(62, 48, 32, 0.72)";
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(216, 190, 140, 0.45)";
    ctx.stroke();
    ctx.restore();

    // 3. Quầng màu lãnh thổ 13 Châu hoặc Phe Phái (mềm mại trên nền giấy cổ)
    const cities = Object.values(GameEngine.state.cities);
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

      const radius = c.tier === 1 ? 120 : c.tier === 2 ? 98 : 74;
      const g = ctx.createRadialGradient(c.x, c.y, 8, c.x, c.y, radius);
      const alpha = this.viewMode === "province" ? 0.28 : this.viewMode === "resource" ? 0.24 : 0.14;
      g.addColorStop(0, this.hexToRgba(auraColor, alpha));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Vẽ Sông Lớn (Hoàng Hà, Trường Giang, Hoài Thủy, Hán Thủy) theo phong cách bản đồ cổ
    for (const r of RIVERS_DATA) {
      ctx.beginPath();
      r.points.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(68, 54, 36, 0.42)";
      ctx.lineWidth = r.width + 3.5;
      ctx.stroke();

      ctx.strokeStyle = "#4b6b78";
      ctx.lineWidth = r.width;
      ctx.stroke();

      ctx.strokeStyle = "rgba(165, 202, 214, 0.35)";
      ctx.lineWidth = Math.max(1, r.width * 0.35);
      ctx.stroke();

      const mid = r.points[Math.floor(r.points.length / 2)];
      ctx.fillStyle = "rgba(44, 62, 72, 0.85)";
      ctx.font = "italic 700 13px Georgia, serif";
      ctx.fillText(r.name, mid[0] + 8, mid[1] - 6);
    }

    // 5. Vẽ Dãy Núi Điêu Khắc Thủy Mặc Nổi Khối (Shaded Relief Ridges)
    for (const m of MOUNTAINS_DATA) {
      for (const [mx, my] of m.peaks) {
        // Bóng sườn đông
        ctx.beginPath();
        ctx.moveTo(mx - 38, my + 18);
        ctx.lineTo(mx - 10, my - 22);
        ctx.lineTo(mx + 6, my + 2);
        ctx.lineTo(mx + 22, my - 16);
        ctx.lineTo(mx + 44, my + 18);
        ctx.closePath();
        const mGrad = ctx.createLinearGradient(mx - 25, my - 22, mx + 30, my + 18);
        mGrad.addColorStop(0, "#76634b");
        mGrad.addColorStop(0.5, "#5c4b37");
        mGrad.addColorStop(1, "rgba(72, 58, 42, 0.15)");
        ctx.fillStyle = mGrad;
        ctx.fill();

        // Sườn nắng hướng tây + sống núi
        ctx.beginPath();
        ctx.moveTo(mx - 38, my + 18);
        ctx.lineTo(mx - 10, my - 22);
        ctx.lineTo(mx - 2, my + 14);
        ctx.closePath();
        ctx.fillStyle = "rgba(214, 192, 152, 0.36)";
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(mx - 36, my + 17);
        ctx.lineTo(mx - 10, my - 22);
        ctx.lineTo(mx + 6, my + 2);
        ctx.lineTo(mx + 22, my - 16);
        ctx.lineTo(mx + 42, my + 17);
        ctx.strokeStyle = "rgba(52, 40, 27, 0.68)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      const p0 = m.peaks[0];
      ctx.fillStyle = "rgba(62, 48, 32, 0.78)";
      ctx.font = "700 11px Georgia, serif";
      ctx.fillText(`⛰ ${m.name}`, p0[0] - 24, p0[1] + 29);
    }

    // 6. Vẽ Nhãn Chìm 13 Châu Lịch Sử khắc chìm trên bản đồ giấy
    for (const p of PROVINCES_DATA) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = this.viewMode === "province" ? this.hexToRgba(p.color, 0.82) : "rgba(74, 56, 36, 0.34)";
      ctx.font = "700 26px Georgia, serif";
      ctx.fillText(p.name.toUpperCase(), p.labelX, p.labelY);
      ctx.font = "600 15px Georgia, serif";
      ctx.fillText(p.hanzi, p.labelX, p.labelY + 19);
      ctx.restore();
    }

    // 7. Vẽ Đường Hành Quân Nết Đứt Cổ Điển & Mũi Tên Vàng Hướng Tiến Quân Từ Thành Đang Chọn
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
        const my = (c.y + nb.y) / 2 - 12;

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

    // Mũi tên vàng chỉ hướng hành quân từ thành đang chọn sang các thành kế cận (giống ảnh mẫu)
    if (selCity) {
      for (const nid of selCity.links) {
        const nb = GameEngine.state.cities[nid];
        if (!nb) continue;
        const mx = (selCity.x + nb.x) / 2;
        const my = (selCity.y + nb.y) / 2 - 12;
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

    // 7B. Vẽ đường hành quân chiến sự & vòng lửa giao tranh (AI & Người chơi)
    const recents = GameEngine.state.recentBattles || [];
    for (const rb of recents) {
      const fromC = GameEngine.state.cities[rb.fromId];
      const toC = GameEngine.state.cities[rb.toId];
      if (!fromC || !toC) continue;
      const mx = (fromC.x + toC.x) / 2;
      const my = (fromC.y + toC.y) / 2 - 16;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(fromC.x, fromC.y);
      ctx.quadraticCurveTo(mx, my, toC.x, toC.y);
      ctx.strokeStyle = "rgba(220, 38, 38, 0.72)";
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -this.animTick * 18;
      ctx.stroke();
      ctx.setLineDash([]);

      // Chấm lửa chuyển động dọc đường tiến quân
      const prog = (this.animTick * 0.45) % 1;
      const px = (1 - prog) * (1 - prog) * fromC.x + 2 * (1 - prog) * prog * mx + prog * prog * toC.x;
      const py = (1 - prog) * (1 - prog) * fromC.y + 2 * (1 - prog) * prog * my + prog * prog * toC.y;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();

      // Vòng lửa giao tranh quanh thành bị đánh
      const fireR = 20 + Math.sin(this.animTick * 4) * 4;
      ctx.strokeStyle = "rgba(239, 68, 68, 0.78)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(toC.x, toC.y, fireR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Vẽ 144 Thành Trì & Quan Ải Kiến Trúc Tường Đá Mái Ngói 3D Isometric (sắp xếp theo trục Y để có chiều sâu)
    const sortedCities = [...cities].sort((a, b) => a.y - b.y);
    for (const c of sortedCities) {
      this.drawCityNode(ctx, c);
    }

    // 9. Mây thủy mặc trôi chậm ở rìa đại lục tạo chiều sâu điện ảnh
    ctx.save();
    const drift = (this.animTick * 12) % 2400;
    const clouds = [
      [350, 260, 140],
      [1980, 310, 160],
      [420, 1420, 150],
      [2050, 1280, 175],
      [1250, 180, 130]
    ];
    for (const [cx, cy, cr] of clouds) {
      const x = ((cx + drift) % 2500) - 80;
      const cg = ctx.createRadialGradient(x, cy, 10, x, cy, cr);
      cg.addColorStop(0, "rgba(245, 236, 218, 0.14)");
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

    // 4. Nhãn tên Thành Trì & Thẻ Quân Số Đồn Trú (giống hệt ảnh mẫu: LẠC DƯƠNG + 32,000)
    const showLabel = c.tier <= 2 || this.zoom >= 0.72 || isSelected || isHovered || c.isPass || isPlayerHere || isPlayerOwned;
    if (showLabel) {
      const canSee = isPlayerOwned || c.scoutedUntil >= GameEngine.getTurnIndex() || st.stage === "wanderer";
      const troops = GameEngine.getTotalUnits(c.units);
      const showTroopPill =
        c.tier <= 2 || isSelected || isHovered || isPlayerOwned || this.zoom >= 1.08 || this.viewMode === "resource";

      const yBase = (c.tier === 1 ? 22 : c.tier === 2 ? 19 : 15) + 2;
      const fontSize = c.tier === 1 ? 12.5 : c.tier === 2 ? 11.2 : 10;
      ctx.font = `800 ${fontSize}px var(--font-serif), Georgia, serif`;
      ctx.textAlign = "center";

      const nameUpper = c.tier <= 2 ? c.name.toUpperCase() : c.name;
      const tw = ctx.measureText(nameUpper).width;

      // Nền nhãn tên thành đen mờ viền vàng mảnh
      ctx.fillStyle = "rgba(22, 18, 14, 0.86)";
      ctx.strokeStyle = isSelected ? "#fde047" : "rgba(200, 164, 93, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-tw / 2 - 6, yBase - fontSize, tw + 12, fontSize + 5, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.tier === 1 || isSelected ? "#fde047" : "#f5efe4";
      ctx.fillText(nameUpper, 0, yBase + 1);

      // Thẻ quân số bên dưới tên thành (VD: 👥 22,000)
      if (showTroopPill) {
        const tStr = canSee ? `👥 ${troops.toLocaleString("en-US")}` : `👥 ~${(Math.round(troops / 500) * 500).toLocaleString("en-US")}`;
        ctx.font = "700 9.5px sans-serif";
        const bw = ctx.measureText(tStr).width + 10;
        const by = yBase + 6;
        ctx.fillStyle = "rgba(32, 26, 20, 0.9)";
        ctx.strokeStyle = "rgba(200, 164, 93, 0.35)";
        ctx.beginPath();
        ctx.roundRect(-bw / 2, by, bw, 13, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isPlayerOwned ? "#86efac" : "#e7cba0";
        ctx.fillText(tStr, 0, by + 9.8);
      }
    }

    ctx.restore();
  },

  drawMiniMap() {
    const ctx = this.miniCtx;
    const mw = this.miniCanvas.width;
    const mh = this.miniCanvas.height;
    const sx = mw / MAP_CONFIG.width;
    const sy = mh / MAP_CONFIG.height;

    ctx.fillStyle = "#1d272e";
    ctx.fillRect(0, 0, mw, mh);

    // Nền đại lục giấy cổ thu nhỏ
    ctx.beginPath();
    LANDMASS_OUTLINE.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x * sx, y * sy);
      else ctx.lineTo(x * sx, y * sy);
    });
    ctx.closePath();
    ctx.fillStyle = "#8c7656";
    ctx.fill();
    ctx.strokeStyle = "#3e3020";
    ctx.lineWidth = 1;
    ctx.stroke();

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
