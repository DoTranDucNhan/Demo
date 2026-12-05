/* ==========================================================================
   PHẦN 5: GIAO DIỆN CỔ PHONG, BẢN ĐỒ CANVAS PAN/ZOOM, CHÂN DUNG THEO TUỔI,
   ÂM THANH WEB AUDIO API & LƯU TRỮ LOCALSTORAGE / JSON (ui.js)
   ========================================================================== */

/* ---------------- 1. HỆ THỐNG ÂM THANH CỔ PHONG (WEB AUDIO API) ---------------- */
const SoundEngine = {
  ctx: null,
  enabled: true,

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  },

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.playCourtBell();
    return this.enabled;
  },

  playTone(freq, type, duration, vol = 0.12, slideTo = null, delay = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  },

  /* Tiếng gảy Cổ Cầm nhẹ khi chọn mục */
  playClick() {
    this.playTone(392, "triangle", 0.16, 0.06, 390);
  },

  /* Tiếng Chuông Triều Đình (Biên Chung) khi Qua Tháng / Phong Tước / Sự Kiện */
  playCourtBell() {
    this.playTone(523.25, "sine", 0.75, 0.12);
    this.playTone(783.99, "triangle", 0.55, 0.06, null, 0.03);
    this.playTone(1046.5, "sine", 0.4, 0.04, null, 0.06);
  },

  /* Tiếng Thu Thuế / Mua Bán Ngân Lượng */
  playCoin() {
    this.playTone(987.77, "sine", 0.14, 0.09);
    this.playTone(1318.5, "sine", 0.24, 0.1, null, 0.08);
  },

  /* Tiếng Trống Trận Xuống Quân */
  playWarDrum() {
    this.playTone(115, "sine", 0.28, 0.22, 42, 0);
    this.playTone(110, "triangle", 0.26, 0.16, 40, 0.18);
    this.playTone(125, "sine", 0.42, 0.26, 38, 0.36);
  },

  /* Tiếng Kiếm Chạm / Đấu Tướng */
  playSwordClash() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    this.playTone(1480, "sawtooth", 0.14, 0.08, 620, 0);
    this.playTone(2120, "triangle", 0.22, 0.07, 880, 0.04);
  }
};

/* ---------------- 2. VẼ CHÂN DUNG SVG CỔ PHONG THEO GIỚI TÍNH, TRANG PHỤC & TUỔI ---------------- */
const PortraitRenderer = {
  hashStr(str) {
    let h = 2166136261;
    const s = String(str || "hero");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  },

  renderSVG(char, overrideAge = null) {
    if (!char) return "";
    const h = this.hashStr(char.id + char.name);
    const age = overrideAge !== null ? overrideAge : GameEngine.getAge(char);
    const isFemale = char.gender === "F";
    const isChild = age < 15;
    const isMiddle = age >= 29 && age < 50;
    const isOld = age >= 50;
    const isVeryOld = age >= 63;

    // Màu da cổ phong
    const skinTones = isFemale ? ["#f6e2cf", "#f3dac4", "#f8e6d6"] : ["#e8c6a6", "#dfb995", "#cfa47e", "#ecd0b4"];
    let skin = skinTones[h % skinTones.length];
    if (char.id === "quan_vu") skin = "#c95b4b"; // Mặt đỏ Quan Vân Trường
    if (char.id === "truong_phi") skin = "#a67c62";

    // Màu tóc & râu theo độ tuổi
    let hairColor = "#1b1918";
    if (isOld && !isVeryOld) hairColor = "#6e6b66";
    if (isVeryOld) hairColor = "#d8d5ce";

    // Trang phục theo vai trò (Hoàng bào / Vương bào / Võ giáp / Văn bào / Nữ phục)
    const isEmperor = char.role === "emperor" || (char.courtTitle && char.courtTitle.includes("Hoàng Đế"));
    const isEmpress = char.consortRank === "Hoàng Hậu";
    const isKing = char.role === "ruler" && char.courtTitle && char.courtTitle.includes("Vương");

    const robePalettes = {
      war: ["#7f1d1d", "#1e3a5f", "#14532d", "#4c1d95", "#78350f"],
      scholar: ["#0f766e", "#1e3a8a", "#3f3f46", "#365314", "#581c87"],
      lady: ["#9f1239", "#0f766e", "#6b21a8", "#b45309", "#1d4ed8"],
      ruler: ["#7c2d12", "#1e3a8a", "#14532d", "#991b1b"]
    };
    const roleGroup = robePalettes[char.role] || robePalettes.war;
    let robeMain = roleGroup[h % roleGroup.length];
    let robeTrim = "#c8a45d";

    if (char.id === "quan_vu") robeMain = "#14532d";
    if (char.id === "trieu_van") {
      robeMain = "#cbd5e1";
      robeTrim = "#38bdf8";
    }
    if (char.id === "lu_bo") {
      robeMain = "#7f1d1d";
      robeTrim = "#eab308";
    }
    if (char.id === "gia_cat_luong") {
      robeMain = "#1e293b";
      robeTrim = "#e2e8f0";
    }
    if (isEmperor || isEmpress) {
      robeMain = "#171412";
      robeTrim = "#eab308";
    } else if (isKing) {
      robeMain = "#7f1d1d";
      robeTrim = "#facc15";
    }

    // Nền thủy mặc sau lưng
    const bgAccent =
      char.quality === "legendary" ? "#eab308" : char.quality === "epic" ? "#a855f7" : char.quality === "rare" ? "#3b82f6" : "#78716c";

    // Mũ mão / Kiểu tóc
    let headwearSVG = "";
    if (isEmperor) {
      // Miện Lưu 12 chuỗi ngọc Hoàng Đế
      headwearSVG = `
        <rect x="24" y="13" width="52" height="7" rx="2" fill="#181512" stroke="#eab308" stroke-width="1.5"/>
        <path d="M32 20 L35 12 L65 12 L68 20 Z" fill="#292218" stroke="#eab308" stroke-width="1.2"/>
        <line x1="27" y1="20" x2="27" y2="30" stroke="#fde047" stroke-width="1.2" stroke-dasharray="2,1.5"/>
        <line x1="33" y1="20" x2="33" y2="29" stroke="#fde047" stroke-width="1.2" stroke-dasharray="2,1.5"/>
        <line x1="67" y1="20" x2="67" y2="29" stroke="#fde047" stroke-width="1.2" stroke-dasharray="2,1.5"/>
        <line x1="73" y1="20" x2="73" y2="30" stroke="#fde047" stroke-width="1.2" stroke-dasharray="2,1.5"/>
      `;
    } else if (isFemale || isEmpress) {
      // Trâm phượng / Búi tóc mây cổ trang nữ
      headwearSVG = `
        <ellipse cx="50" cy="24" rx="20" ry="12" fill="${hairColor}"/>
        <circle cx="35" cy="22" r="7" fill="${hairColor}"/>
        <circle cx="65" cy="22" r="7" fill="${hairColor}"/>
        <path d="M36 16 Q50 8 64 16" fill="none" stroke="${isEmpress ? "#eab308" : "#f59e0b"}" stroke-width="2.4"/>
        <circle cx="50" cy="13" r="3" fill="${isEmpress ? "#ef4444" : "#2dd4bf"}"/>
        <line x1="66" y1="18" x2="76" y2="12" stroke="#eab308" stroke-width="1.6"/>
        <line x1="74" y1="13" x2="74" y2="25" stroke="#fde047" stroke-width="1" stroke-dasharray="2,1"/>
      `;
    } else if (char.id === "lu_bo") {
      // Trĩ Vĩ Quan hai lông chim trĩ đỏ dài của Lữ Bố
      headwearSVG = `
        <path d="M44 16 Q22 2 10 18" fill="none" stroke="#dc2626" stroke-width="2.6"/>
        <path d="M56 16 Q78 2 90 18" fill="none" stroke="#dc2626" stroke-width="2.6"/>
        <path d="M34 25 L42 14 L58 14 L66 25 Z" fill="#eab308" stroke="#78350f" stroke-width="1.2"/>
      `;
    } else if (char.role === "war") {
      // Mũ trụ giáp đồng võ tướng
      headwearSVG = `
        <path d="M31 28 Q50 10 69 28 Z" fill="#3f3a34" stroke="${robeTrim}" stroke-width="1.5"/>
        <circle cx="50" cy="14" r="3.5" fill="#dc2626"/>
        <rect x="31" y="25" width="38" height="4" rx="1" fill="${robeTrim}"/>
      `;
    } else {
      // Quan mạo / Khăn văn thần Nho sĩ
      headwearSVG = `
        <path d="M35 27 L38 12 L62 12 L65 27 Z" fill="#23201d" stroke="${robeTrim}" stroke-width="1.3"/>
        <rect x="32" y="25" width="36" height="4" rx="1" fill="${robeTrim}"/>
      `;
    }

    // Râu theo tuổi tác (chỉ cho Nam giới từ trung niên hoặc Quan Vũ / Trương Phi)
    let beardSVG = "";
    if (!isFemale && !isChild) {
      if (char.id === "quan_vu" && age >= 22) {
        beardSVG = `<path d="M40 58 Q50 86 60 58 Q54 75 50 90 Q46 75 40 58 Z" fill="${hairColor}" opacity="0.95"/>`;
      } else if (char.id === "truong_phi" && age >= 21) {
        beardSVG = `<path d="M33 54 L28 66 L38 63 L43 71 L50 65 L57 71 L62 63 L72 66 L67 54 Z" fill="${hairColor}"/>`;
      } else if (isOld) {
        beardSVG = `
          <path d="M42 56 Q50 60 58 56" fill="none" stroke="${hairColor}" stroke-width="2"/>
          <path d="M41 59 Q50 80 59 59 Q53 71 50 78 Q47 71 41 59 Z" fill="${hairColor}" opacity="0.92"/>
        `;
      } else if (isMiddle) {
        beardSVG = `
          <path d="M43 55 Q50 58 57 55" fill="none" stroke="${hairColor}" stroke-width="1.8"/>
          <path d="M46 61 L50 68 L54 61 Z" fill="${hairColor}"/>
        `;
      }
    }

    // Nếp nhăn tuổi già
    const ageLines = isOld
      ? `<path d="M37 44 Q35 48 37 52 M63 44 Q65 48 63 52" fill="none" stroke="rgba(80,55,35,0.45)" stroke-width="1"/>`
      : "";

    // Giáp vai nếu là Võ tướng
    const armorPads =
      char.role === "war" && !isChild
        ? `
        <ellipse cx="23" cy="82" rx="12" ry="8" fill="#44403c" stroke="${robeTrim}" stroke-width="1.3"/>
        <ellipse cx="77" cy="82" rx="12" ry="8" fill="#44403c" stroke="${robeTrim}" stroke-width="1.3"/>
      `
        : "";

    // Vết băng nếu đang trọng thương
    const woundMark = char.wounded
      ? `<rect x="55" y="34" width="11" height="4" rx="1" transform="rotate(-18 55 34)" fill="#f5f5f4" stroke="#b91c1c" stroke-width="0.7"/>`
      : "";

    const bodyScale = isChild ? `transform="translate(8, 12) scale(0.84)"` : "";

    return `
      <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="bg_${char.id}" cx="50%" cy="38%" r="62%">
            <stop offset="0%" stop-color="${bgAccent}" stop-opacity="0.26"/>
            <stop offset="100%" stop-color="#121110" stop-opacity="0.98"/>
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill="url(#bg_${char.id})"/>
        <circle cx="50" cy="44" r="34" fill="none" stroke="${robeTrim}" stroke-opacity="0.16" stroke-width="1"/>
        <g ${bodyScale}>
          <!-- Áo bào / Giáp trụ -->
          <path d="M14 100 Q18 70 36 66 L50 78 L64 66 Q82 70 86 100 Z" fill="${robeMain}" stroke="${robeTrim}" stroke-width="1.5"/>
          <path d="M37 66 L50 86 L63 66" fill="none" stroke="${robeTrim}" stroke-width="2.2"/>
          ${armorPads}
          <!-- Cổ & Khuôn mặt -->
          <rect x="44" y="58" width="12" height="12" rx="3" fill="${skin}"/>
          <path d="M33 34 Q33 63 50 65 Q67 63 67 34 Q67 21 50 21 Q33 21 33 34 Z" fill="${skin}"/>
          <!-- Tóc mai -->
          <path d="M33 36 Q30 48 33 56 M67 36 Q70 48 67 56" stroke="${hairColor}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
          <!-- Lông mày & Mắt -->
          <path d="${isFemale ? "M38 38 Q42 35 46 38 M54 38 Q58 35 62 38" : "M37 38 L46 40 M63 38 L54 40"}" stroke="${hairColor}" stroke-width="${isFemale ? 1.4 : 2.1}" fill="none" stroke-linecap="round"/>
          <ellipse cx="42" cy="43" rx="2.3" ry="${isFemale ? 2.2 : 1.7}" fill="#1c1917"/>
          <ellipse cx="58" cy="43" rx="2.3" ry="${isFemale ? 2.2 : 1.7}" fill="#1c1917"/>
          <!-- Sống mũi & Môi -->
          <path d="M50 43 L49 51 L51 51" fill="none" stroke="rgba(90,55,35,0.45)" stroke-width="1.2"/>
          <path d="M45 56 Q50 58 55 56" fill="none" stroke="${isFemale ? "#be123c" : "#7c4a32"}" stroke-width="${isFemale ? 2 : 1.5}" stroke-linecap="round"/>
          ${ageLines}
          ${beardSVG}
          ${woundMark}
          ${headwearSVG}
        </g>
      </svg>
    `;
  }
};

/* ---------------- 3. QUẢN LÝ LƯU TRỮ LOCALSTORAGE & JSON ---------------- */
const SaveManager = {
  PREFIX: "tamquoc_devuong_save_",

  saveSlot(slotKey, customLabel = "") {
    if (!GameEngine.state) return false;
    const p = GameEngine.getPlayer();
    const meta = {
      slotKey,
      savedAt: new Date().toLocaleString("vi-VN"),
      rulerName: p?.name || "Vô Danh",
      title: p?.courtTitle || "Du Hiệp",
      year: GameEngine.state.year,
      month: GameEngine.state.month,
      generation: GameEngine.state.generation,
      citiesCount: GameEngine.getPlayerCities().length,
      label: customLabel,
      payload: GameEngine.state
    };
    localStorage.setItem(this.PREFIX + slotKey, JSON.stringify(meta));
    localStorage.setItem(this.PREFIX + "latest", slotKey);
    return true;
  },

  getSlotMeta(slotKey) {
    try {
      const raw = localStorage.getItem(this.PREFIX + slotKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  loadSlot(slotKey) {
    const meta = this.getSlotMeta(slotKey);
    if (!meta || !meta.payload) return false;
    GameEngine.state = meta.payload;
    return true;
  },

  hasAnySave() {
    return ["auto", "slot1", "slot2", "slot3"].some((k) => !!this.getSlotMeta(k));
  },

  loadLatest() {
    const latestKey = localStorage.getItem(this.PREFIX + "latest") || "auto";
    if (this.loadSlot(latestKey)) return true;
    for (const k of ["slot1", "auto", "slot2", "slot3"]) {
      if (this.loadSlot(k)) return true;
    }
    return false;
  },

  exportJSON() {
    if (!GameEngine.state) return;
    const p = GameEngine.getPlayer();
    const blob = new Blob([GameEngine.serialize()], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TamQuocDeVuong_${(p?.name || "Save").replace(/\s+/g, "_")}_Nam${GameEngine.state.year}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
};
