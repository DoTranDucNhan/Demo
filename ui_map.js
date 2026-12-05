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
      if (GameEngine.state && !document.getElementById("game-app")?.classList.contains("hidden")) {
        this.drawMainMap();
        this.drawMiniMap();
      }
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  },

  drawMainMap() {
    const ctx = this.ctx;
    const W = this.cssWidth || 800;
    const H = this.cssHeight || 600;

    // 1. Mặt biển Đông Hải & Nam Hải cổ phong thủy mặc
    ctx.fillStyle = "#0e1518";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    // 2. Đại lục Trung Nguyên nền giấy cổ trầm
    ctx.beginPath();
    LANDMASS_OUTLINE.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    const landGrad = ctx.createRadialGradient(1250, 850, 120, 1250, 900, 1350);
    landGrad.addColorStop(0, "#27221c");
    landGrad.addColorStop(0.65, "#1f1b17");
    landGrad.addColorStop(1, "#161412");
    ctx.fillStyle = landGrad;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(200, 164, 93, 0.35)";
    ctx.stroke();

    // 3. Quầng màu lãnh thổ 13 Châu hoặc Phe Phái
    const cities = Object.values(GameEngine.state.cities);
    for (const c of cities) {
      let auraColor = "#78716c";
      if (this.viewMode === "province") {
        auraColor = GameEngine.getProvinceMeta(c.province).color;
      } else if (this.viewMode === "faction") {
        auraColor = GameEngine.state.factions[c.owner]?.color || "#57534e";
      } else {
        const troops = GameEngine.getTotalUnits(c.units);
        auraColor = troops >= 7000 ? "#dc2626" : troops >= 3500 ? "#eab308" : "#0f766e";
      }

      const radius = c.tier === 1 ? 115 : c.tier === 2 ? 95 : 75;
      const g = ctx.createRadialGradient(c.x, c.y, 6, c.x, c.y, radius);
      g.addColorStop(0, this.hexToRgba(auraColor, this.viewMode === "province" ? 0.23 : 0.2));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Vẽ Sông Lớn (Hoàng Hà, Trường Giang, Hoài Thủy, Hán Thủy...)
    for (const r of RIVERS_DATA) {
      ctx.beginPath();
      r.points.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(14, 116, 144, 0.48)";
      ctx.lineWidth = r.width + 4;
      ctx.stroke();

      ctx.strokeStyle = "#155e75";
      ctx.lineWidth = r.width;
      ctx.stroke();

      // Nhãn tên sông
      const mid = r.points[Math.floor(r.points.length / 2)];
      ctx.fillStyle = "rgba(125, 211, 252, 0.45)";
      ctx.font = "italic 600 13px Georgia, serif";
      ctx.fillText(r.name, mid[0] + 8, mid[1] - 6);
    }

    // 5. Vẽ Dãy Núi Thủy Mặc
    for (const m of MOUNTAINS_DATA) {
      for (const [mx, my] of m.peaks) {
        ctx.beginPath();
        ctx.moveTo(mx - 28, my + 14);
        ctx.lineTo(mx - 6, my - 16);
        ctx.lineTo(mx + 8, my + 2);
        ctx.lineTo(mx + 18, my - 11);
        ctx.lineTo(mx + 34, my + 14);
        ctx.fillStyle = "rgba(68, 60, 50, 0.55)";
        ctx.fill();
        ctx.strokeStyle = "rgba(200, 164, 93, 0.28)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      const p0 = m.peaks[0];
      ctx.fillStyle = "rgba(168, 155, 132, 0.42)";
      ctx.font = "600 11px Georgia, serif";
      ctx.fillText(`⛰ ${m.name}`, p0[0] - 20, p0[1] + 27);
    }

    // 6. Vẽ Nhãn Chìm 13 Châu Lịch Sử
    for (const p of PROVINCES_DATA) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = this.viewMode === "province" ? this.hexToRgba(p.color, 0.68) : "rgba(200, 164, 93, 0.22)";
      ctx.font = "700 28px Georgia, serif";
      ctx.fillText(p.name.toUpperCase(), p.labelX, p.labelY);
      ctx.font = "600 15px Georgia, serif";
      ctx.fillText(p.hanzi, p.labelX, p.labelY + 20);
      ctx.restore();
    }

    // 7. Vẽ Đường Hành Quân Nối Liền Các Thành Trì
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
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(nb.x, nb.y);
        if (isHighlighted) {
          ctx.strokeStyle = "#eab308";
          ctx.lineWidth = 2.6;
          ctx.setLineDash([7, 4]);
        } else {
          ctx.strokeStyle = "rgba(200, 164, 93, 0.23)";
          ctx.lineWidth = 1.3;
          ctx.setLineDash([4, 5]);
        }
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);

    // 8. Vẽ 144 Thành Trì & Quan Ải Phân 4 Cấp Trực Quan
    for (const c of cities) {
      this.drawCityNode(ctx, c);
    }

    // 9. Đánh dấu vị trí hiện tại của Nhân vật chính
    const playerCity = GameEngine.state.cities[GameEngine.state.playerLoc];
    if (playerCity) {
      const bob = Math.sin(this.animTick * 2.2) * 3.5;
      const py = playerCity.y - (playerCity.tier === 1 ? 30 : 22) + bob;
      ctx.save();
      ctx.fillStyle = "#eab308";
      ctx.strokeStyle = "#121110";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(playerCity.x, py + 9);
      ctx.lineTo(playerCity.x - 8, py - 3);
      ctx.lineTo(playerCity.x + 8, py - 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.font = "700 10.5px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.fillText("★ TA", playerCity.x, py - 6);
      ctx.restore();
    }

    ctx.restore();
  },

  drawCityNode(ctx, c) {
    const fac = GameEngine.state.factions[c.owner];
    const fillCol = this.viewMode === "province" ? GameEngine.getProvinceMeta(c.province).color : fac?.color || "#57534e";
    const isSelected = c.id === this.selectedCityId;
    const isHovered = c.id === this.hoveredCityId;

    ctx.save();
    ctx.translate(c.x, c.y);

    // Hào quang thành đang chọn hoặc Hoàng thành
    if (isSelected || isHovered) {
      const pulse = 18 + Math.sin(this.animTick * 3) * 3;
      ctx.beginPath();
      ctx.arc(0, 0, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? "#fde047" : "#f8fafc";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    if (c.tier === 1) {
      // CẤP 1: HOÀNG THÀNH RỰC RỠ (Lạc Dương, Trường An)
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      glow.addColorStop(0, "rgba(234, 179, 8, 0.55)");
      glow.addColorStop(1, "rgba(234, 179, 8, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = fillCol;
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.4;
      ctx.fillRect(-13, -8, 26, 17);
      ctx.strokeRect(-13, -8, 26, 17);
      // Mái cung điện cong 2 tầng vàng hoàng đế
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.moveTo(-17, -7);
      ctx.lineTo(0, -17);
      ctx.lineTo(17, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (c.tier === 2) {
      // CẤP 2: CHÂU PHỦ LỚN (Nghiệp Thành, Hứa Xương, Thành Đô, Kiến Nghiệp, Tương Dương...)
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.fillRect(-10, -9, 20, 18);
      ctx.strokeRect(-10, -9, 20, 18);
      // Chòi canh thành trì
      ctx.fillStyle = "#1c1917";
      ctx.fillRect(-5, -4, 10, 8);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1;
      ctx.strokeRect(-5, -4, 10, 8);
    } else if (c.tier === 3) {
      // CẤP 3: QUẬN THÀNH TRUNG BÌNH
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = "#e7dfd3";
      ctx.lineWidth = 1.5;
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeRect(-7, -7, 14, 14);
    } else {
      // CẤP 4: HUYỆN THÀNH & QUAN ẢI HIỂM YẾU
      if (c.isPass) {
        // Biểu tượng cổng ải hình thang kiên cố (Hổ Lao Quan, Đồng Quan, Kiếm Các...)
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-8, 6);
        ctx.lineTo(-6, -6);
        ctx.lineTo(6, -6);
        ctx.lineTo(8, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Cổng vòm ải
        ctx.fillStyle = "#121110";
        ctx.beginPath();
        ctx.arc(0, 6, 3, Math.PI, 0);
        ctx.fill();
      } else {
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = "#d6cfc7";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Nhãn tên Thành trì (ẩn bớt cấp 4 khi zoom quá xa để bản đồ thoáng đẹp, hiện đầy đủ khi zoom gần)
    const showLabel = c.tier <= 2 || this.zoom >= 0.62 || isSelected || isHovered || c.isPass;
    if (showLabel) {
      const yOff = c.tier === 1 ? 22 : c.tier === 2 ? 20 : 16;
      const fontSize = c.tier === 1 ? 13 : c.tier === 2 ? 11.5 : 10.2;
      ctx.font = `${c.tier <= 2 ? "700" : "600"} ${fontSize}px sans-serif`;
      ctx.textAlign = "center";

      const labelTxt = this.viewMode === "resource" ? `${c.name} (${Math.round(GameEngine.getTotalUnits(c.units) / 100) / 10}k)` : c.name;

      const tw = ctx.measureText(labelTxt).width;
      ctx.fillStyle = "rgba(14, 12, 10, 0.78)";
      ctx.fillRect(-tw / 2 - 4, yOff - fontSize + 1, tw + 8, fontSize + 4);

      ctx.fillStyle = c.tier === 1 ? "#fde047" : c.isPass ? "#fed7aa" : "#f3ece0";
      ctx.fillText(labelTxt, 0, yOff + 1);
    }

    ctx.restore();
  },

  drawMiniMap() {
    const ctx = this.miniCtx;
    const mw = this.miniCanvas.width;
    const mh = this.miniCanvas.height;
    const sx = mw / MAP_CONFIG.width;
    const sy = mh / MAP_CONFIG.height;

    ctx.fillStyle = "#101416";
    ctx.fillRect(0, 0, mw, mh);

    // Nền đại lục thu nhỏ
    ctx.beginPath();
    LANDMASS_OUTLINE.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x * sx, y * sy);
      else ctx.lineTo(x * sx, y * sy);
    });
    ctx.closePath();
    ctx.fillStyle = "#241f1a";
    ctx.fill();

    // Các chấm thành trì
    for (const c of Object.values(GameEngine.state.cities)) {
      const col =
        this.viewMode === "province"
          ? GameEngine.getProvinceMeta(c.province).color
          : GameEngine.state.factions[c.owner]?.color || "#78716c";
      ctx.fillStyle = col;
      const r = c.tier === 1 ? 3 : c.tier === 2 ? 2.2 : 1.5;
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
    ctx.lineWidth = 1.4;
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
