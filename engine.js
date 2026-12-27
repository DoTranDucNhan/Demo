/* ==========================================================================
   PHẦN 4: ENGINE CHIẾN THUẬT & NHẬP VAI ĐẠI QUY MÔ (engine.js)
   Bao gồm: Khởi nghiệp tay trắng, Nội chính, Ủy nhiệm Thái thú, 5 Binh chủng,
   Trận chiến theo hiệp, Mật thám, Ngoại giao, AI Chư hầu, Tuổi tác & Kế thừa.
   ========================================================================== */

const UNIT_TYPES = {
  infantry: {
    id: "infantry",
    name: "Bộ Binh",
    icon: "🛡️",
    goldCost: 12,
    foodUpkeep: 0.08,
    atk: 10,
    def: 12,
    siege: 6,
    desc: "Cân bằng công thủ, khắc Cung binh khi giáp lá cà."
  },
  cavalry: {
    id: "cavalry",
    name: "Kỵ Binh",
    icon: "🐎",
    goldCost: 26,
    foodUpkeep: 0.14,
    atk: 17,
    def: 10,
    siege: 5,
    desc: "Cơ động xung kích cực mạnh trên đồng bằng, khắc Bộ binh."
  },
  archer: {
    id: "archer",
    name: "Cung Binh",
    icon: "🏹",
    goldCost: 18,
    foodUpkeep: 0.09,
    atk: 14,
    def: 8,
    siege: 8,
    desc: "Bắn xa yểm trợ hỏa lực, khắc chế Kỵ binh xung phong."
  },
  navy: {
    id: "navy",
    name: "Thủy Quân",
    icon: "⛵",
    goldCost: 22,
    foodUpkeep: 0.11,
    atk: 15,
    def: 13,
    siege: 9,
    desc: "Bá chủ sông Trường Giang & ven biển (x1.45 sức mạnh vùng sông nước)."
  },
  siege: {
    id: "siege",
    name: "Công Thành Xa",
    icon: "🛞",
    goldCost: 34,
    foodUpkeep: 0.15,
    atk: 9,
    def: 6,
    siege: 28,
    desc: "Phá hủy Tường thành và Quan ải hiểm yếu gấp 3 lần binh thường."
  }
};

const BUILDINGS_META = {
  farm: { id: "farm", name: "Nông Điền", icon: "🌾", baseCost: 160, desc: "Tăng sản lượng Lương thảo mỗi tháng (x1.5 vào mùa Thu)." },
  market: { id: "market", name: "Thương Phố", icon: "🏮", baseCost: 170, desc: "Tăng thu nhập Ngân lượng thương thuế hàng tháng." },
  barracks: { id: "barracks", name: "Doanh Trại", icon: "⛺", baseCost: 190, desc: "Tăng giới hạn đồn trú và tốc độ chiêu mộ binh sĩ." },
  wall: {
    id: "wall",
    name: "Tường Thành",
    icon: "🏯",
    baseCost: 210,
    desc: "Tăng chỉ số Phòng thủ thành trì và giảm thương vong khi thủ."
  },
  academy: { id: "academy", name: "Học Viện", icon: "📚", baseCost: 220, desc: "Tạo Điểm Khoa kỹ mỗi tháng và bồi dưỡng nhân tài." },
  forge: { id: "forge", name: "Xưởng Rèn", icon: "⚒️", baseCost: 200, desc: "Giảm chi phí tuyển Kỵ/Cung/Công thành và +sức chiến đấu." }
};

const COURT_TITLES = [
  /* Cấp 1: Quan chế Quân Phiệt / Chư Hầu (stage: warlord) */
  {
    id: "truong_su",
    name: "Trưởng Sử",
    minStage: "warlord",
    category: "civil",
    maxSlots: 1,
    salary: 25,
    bonus: { pol: 6, int: 4 },
    realmBonus: { goldRate: 0.06 },
    desc: "Phụ tá nội chính chư hầu (+6% Vàng toàn phe)."
  },
  {
    id: "quan_su",
    name: "Quân Sư Tế Tửu",
    minStage: "warlord",
    category: "civil",
    maxSlots: 1,
    salary: 30,
    bonus: { int: 8, pol: 5, cha: 3 },
    realmBonus: { techRate: 0.1, spyBonus: 0.06 },
    desc: "Tham mưu quân cơ & khoa kỹ (+10% Khoa kỹ, +6% Mật thám)."
  },
  {
    id: "dai_do_doc",
    name: "Đại Đô Đốc",
    minStage: "warlord",
    category: "military",
    maxSlots: 1,
    salary: 35,
    bonus: { lead: 8, war: 5, int: 4 },
    realmBonus: { combatBonus: 0.06 },
    desc: "Tổng chỉ huy binh mã chư hầu (+6% sức chiến đấu toàn quân)."
  },
  {
    id: "ngu_ho_tuong",
    name: "Thượng Tướng Quân",
    minStage: "warlord",
    category: "military",
    maxSlots: 2,
    salary: 25,
    bonus: { war: 8, lead: 5 },
    realmBonus: { combatBonus: 0.02 },
    desc: "Mãnh tướng tiên phong xung trận (+2% sức chiến đấu)."
  },
  {
    id: "trung_lang_tuong",
    name: "Trung Lang Tướng",
    minStage: "warlord",
    category: "military",
    maxSlots: 4,
    salary: 15,
    bonus: { war: 4, lead: 4 },
    realmBonus: {},
    desc: "Võ quan thống lĩnh doanh trại biên ải."
  },

  /* Cấp 2: Quan chế Vương Phủ (stage: king) */
  {
    id: "thua_tuong",
    name: "Thừa Tướng",
    minStage: "king",
    category: "grand",
    maxSlots: 1,
    salary: 60,
    bonus: { pol: 10, int: 8, cha: 6 },
    realmBonus: { goldRate: 0.12, foodRate: 0.1 },
    desc: "Đứng đầu văn võ Vương phủ (+12% Vàng & +10% Lương toàn quốc)."
  },
  {
    id: "dai_tuong_quan",
    name: "Đại Tướng Quân",
    minStage: "king",
    category: "grand",
    maxSlots: 1,
    salary: 60,
    bonus: { lead: 10, war: 9 },
    realmBonus: { combatBonus: 0.1 },
    desc: "Thống lĩnh toàn bộ binh quyền Vương quốc (+10% sức chiến đấu)."
  },
  {
    id: "ngu_su_dai_phu",
    name: "Ngự Sử Đại Phu",
    minStage: "king",
    category: "civil",
    maxSlots: 1,
    salary: 45,
    bonus: { pol: 8, int: 7, cha: 5 },
    realmBonus: { orderBonus: 1, techRate: 0.12 },
    desc: "Giám sát bách quan, an dân (+1 Dân tâm/tháng, +12% Khoa kỹ)."
  },
  {
    id: "tu_chinh_tuong",
    name: "Tứ Chinh Tướng Quân",
    minStage: "king",
    category: "military",
    maxSlots: 4,
    salary: 35,
    bonus: { war: 8, lead: 7 },
    realmBonus: { combatBonus: 0.02 },
    desc: "Chinh Đông/Tây/Nam/Bắc Tướng quân trấn giữ tứ phương."
  },

  /* Cấp 3: Quan chế Hoàng Triều — Tam Công Cửu Khanh (stage: emperor) */
  {
    id: "tuong_quoc",
    name: "Tướng Quốc Đại Thừa Tướng",
    minStage: "emperor",
    category: "grand",
    maxSlots: 1,
    salary: 95,
    bonus: { pol: 14, int: 12, cha: 9 },
    realmBonus: { goldRate: 0.18, foodRate: 0.16, orderBonus: 1 },
    desc: "Nhất nhân chi hạ, vạn nhân chi thượng (+18% Vàng, +16% Lương, +1 Dân tâm)."
  },
  {
    id: "dai_tu_ma",
    name: "Đại Tư Mã Thái Úy",
    minStage: "emperor",
    category: "grand",
    maxSlots: 1,
    salary: 95,
    bonus: { lead: 14, war: 11, int: 5 },
    realmBonus: { combatBonus: 0.15, supplySave: 0.12 },
    desc: "Đứng đầu Tam Công nắm binh phù thiên hạ (+15% Chiến lực, -12% hao lương)."
  },
  {
    id: "thai_pho",
    name: "Thái Phó",
    minStage: "emperor",
    category: "grand",
    maxSlots: 1,
    salary: 85,
    bonus: { int: 13, cha: 11, pol: 9 },
    realmBonus: { techRate: 0.22, recruitBonus: 0.12 },
    desc: "Bậc đại nho phò tá Thiên tử (+22% Khoa kỹ, +12% Chiêu mộ)."
  },
  {
    id: "phieu_ky_tuong",
    name: "Phiêu Kỵ Đại Tướng Quân",
    minStage: "emperor",
    category: "military",
    maxSlots: 2,
    salary: 65,
    bonus: { war: 12, lead: 10 },
    realmBonus: { combatBonus: 0.04 },
    desc: "Thượng tướng cầm thiết kỵ hoàng gia (+4% Chiến lực toàn quân)."
  },
  {
    id: "thuong_thu_lenh",
    name: "Thượng Thư Lệnh",
    minStage: "emperor",
    category: "civil",
    maxSlots: 2,
    salary: 60,
    bonus: { pol: 11, int: 10 },
    realmBonus: { goldRate: 0.07, techRate: 0.08 },
    desc: "Đứng đầu Thượng Thư Đài điều hành tấu chương (+7% Vàng, +8% Khoa kỹ)."
  }
];

const GAME_START_YEAR = 196;
const GAME_START_MONTH = 1;
const STAGE_ORDER = { wanderer: 0, vassal: 0, warlord: 1, king: 2, emperor: 3 };

const GameEngine = {
  state: null,

  /* ---------------- TIỆN ÍCH CƠ BẢN ---------------- */
  randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  },

  getSeason(month = this.state?.month || 1) {
    if (month <= 3) return { id: "spring", name: "Mùa Xuân", icon: "🌸", note: "Tuyển quân +25%" };
    if (month <= 6) return { id: "summer", name: "Mùa Hạ", icon: "☀️", note: "Dễ lũ lụt / dịch bệnh" };
    if (month <= 9) return { id: "autumn", name: "Mùa Thu", icon: "🍁", note: "Thu hoạch lương +50%" };
    return { id: "winter", name: "Mùa Đông", icon: "❄️", note: "Hành quân x2 lương" };
  },

  getTurnIndex() {
    return this.state.year * 12 + this.state.month;
  },

  getTreasureMeta(id) {
    return TREASURES_DATA.find((t) => t.id === id) || null;
  },

  getProvinceMeta(id) {
    return PROVINCES_DATA.find((p) => p.id === id) || PROVINCES_DATA[0];
  },

  getCity(id) {
    return this.state.cities[id] || null;
  },

  getChar(id) {
    return this.state.characters[id] || null;
  },

  getPlayer() {
    return this.state ? this.state.characters[this.state.playerId] : null;
  },

  isFactionRuler(charId) {
    if (!this.state || !charId) return false;
    return Object.values(this.state.factions).some((f) => f.alive && f.rulerId === charId);
  },

  isMilitaryGeneral(char) {
    if (!char) return true;
    if (char.role === "war") return true;
    if (char.role === "scholar") return false;
    return (char.war || 0) + (char.lead || 0) >= (char.int || 0) + (char.pol || 0);
  },

  getAge(char) {
    if (!char) return 20;
    const refYear = char.alive ? (this.state ? this.state.year : 189) : char.deathYear || this.state.year;
    return Math.max(0, refYear - char.birthYear);
  },

  getTotalUnits(unitObj) {
    if (!unitObj) return 0;
    return Object.values(unitObj).reduce((s, n) => s + Math.max(0, Math.floor(n || 0)), 0);
  },

  addChronicle(category, text) {
    if (!this.state) return;
    this.state.chronicles.unshift({
      year: this.state.year,
      month: this.state.month,
      category,
      text
    });
    if (this.state.chronicles.length > 180) {
      this.state.chronicles.length = 180;
    }
  },

  /* ---------------- HỆ THỐNG QUAN CHẾ & BUFF NỘI CÁC TOÀN QUỐC ---------------- */
  getAvailableCourtTitles(stage = this.state?.stage || "warlord") {
    const rank = STAGE_ORDER[stage] || 0;
    return COURT_TITLES.filter((t) => (STAGE_ORDER[t.minStage] || 1) <= rank);
  },

  getCourtCabinetBonuses() {
    const res = {
      goldRate: 0,
      foodRate: 0,
      techRate: 0,
      combatBonus: 0,
      supplySave: 0,
      spyBonus: 0,
      recruitBonus: 0,
      orderBonus: 0,
      totalSalary: 0
    };
    if (!this.state || this.state.playerFactionId !== "player_faction") return res;
    const rank = STAGE_ORDER[this.state.stage] || 1;
    for (const g of this.getPlayerGenerals()) {
      if (g.id === this.state.playerId || !g.courtTitle) continue;
      const ct = COURT_TITLES.find((t) => t.name === g.courtTitle || t.id === g.courtTitle);
      if (!ct || (STAGE_ORDER[ct.minStage] || 1) > rank) continue;
      res.totalSalary += ct.salary || 0;
      if (ct.realmBonus) {
        for (const [k, v] of Object.entries(ct.realmBonus)) {
          res[k] = (res[k] || 0) + v;
        }
      }
    }
    return res;
  },

  /* ---------------- TỔNG HỢP KHOA KỸ PHE NGƯỜI CHƠI ---------------- */
  getTechBonuses() {
    const res = {
      foodRate: 0,
      goldRate: 0,
      disasterResist: 0,
      supplySave: 0,
      infPower: 0,
      cavPower: 0,
      arcPower: 0,
      navPower: 0,
      siegePower: 0,
      spyBonus: 0,
      firePower: 0,
      recruitBonus: 0,
      ambushPower: 0,
      moraleMax: 0,
      techRate: 0,
      childExp: 0,
      autoGovEff: 0,
      loyaltyBase: 0,
      lifespanAll: 0,
      prestigeGain: 0,
      surrenderBonus: 0,
      combatBonus: 0,
      orderBonus: 0
    };
    if (!this.state) return res;
    for (const tid of this.state.unlockedTechs) {
      const node = TECH_TREE_DATA.find((t) => t.id === tid);
      if (node && node.bonus) {
        for (const [k, v] of Object.entries(node.bonus)) {
          res[k] = (res[k] || 0) + v;
        }
      }
    }
    const cab = this.getCourtCabinetBonuses();
    res.goldRate += cab.goldRate;
    res.foodRate += cab.foodRate;
    res.techRate += cab.techRate + (this.state.origin === "scholar" ? 0.15 : 0);
    res.combatBonus += cab.combatBonus;
    res.supplySave += cab.supplySave;
    res.spyBonus += cab.spyBonus;
    res.recruitBonus += cab.recruitBonus;
    res.orderBonus += cab.orderBonus;
    if (this.state.origin === "noble") res.loyaltyBase += 6;
    return res;
  },

  /* ---------------- TÍNH CHỈ SỐ HIỆU DỤNG NHÂN VẬT ---------------- */
  getEffectiveStats(charOrId) {
    const c = typeof charOrId === "string" ? this.getChar(charOrId) : charOrId;
    if (!c) return { war: 50, int: 50, pol: 50, lead: 50, cha: 50, loyalty: 80, lifespan: 60 };

    let war = c.war;
    let int = c.int;
    let pol = c.pol;
    let lead = c.lead;
    let cha = c.cha;
    let lifespan = c.lifespan || 62;

    const bonuses = { war: 0, int: 0, pol: 0, lead: 0, cha: 0 };

    if (c.equipped) {
      for (const itemId of Object.values(c.equipped)) {
        if (!itemId) continue;
        const item = this.getTreasureMeta(itemId);
        if (item) {
          if (item.bonuses) {
            for (const [k, v] of Object.entries(item.bonuses)) {
              bonuses[k] = (bonuses[k] || 0) + v;
            }
          }
          if (item.lifespanBonus) lifespan += item.lifespanBonus;
        }
      }
    }

    if (c.courtTitle && (!this.state || c.faction === "player_faction")) {
      const ct = COURT_TITLES.find((t) => t.name === c.courtTitle || t.id === c.courtTitle);
      const curRank = this.state ? STAGE_ORDER[this.state.stage] || 1 : 3;
      if (ct && ct.bonus && (STAGE_ORDER[ct.minStage] || 1) <= curRank) {
        for (const [k, v] of Object.entries(ct.bonus)) {
          bonuses[k] = (bonuses[k] || 0) + v;
        }
      }
    }

    const pTech = this.state && (c.faction === "player_faction" || c.faction === "player_retinue" || c.id === this.state.playerId)
      ? this.getTechBonuses()
      : null;
    if (pTech) {
      lifespan += pTech.lifespanAll || 0;
    }

    // Phạt nhẹ Võ lực nếu bị trọng thương hoặc quá già yếu (trừ Hoàng Trung!)
    const age = this.getAge(c);
    let woundPenalty = c.wounded ? -10 : 0;
    if (c.health < 45) woundPenalty -= 8;
    if (age >= 64 && c.id !== "hoang_trung") {
      woundPenalty -= Math.min(12, Math.floor((age - 62) * 1.2));
    }

    war = this.clamp(war + bonuses.war + woundPenalty, 5, 125);
    int = this.clamp(int + bonuses.int, 5, 125);
    pol = this.clamp(pol + bonuses.pol, 5, 125);
    lead = this.clamp(lead + bonuses.lead + Math.floor(woundPenalty / 2), 5, 125);
    cha = this.clamp(cha + bonuses.cha, 5, 125);
    const loyaltyBoost = pTech ? pTech.loyaltyBase || 0 : 0;

    return {
      war,
      int,
      pol,
      lead,
      cha,
      loyalty: c.id === this.state?.playerId ? 100 : this.clamp((c.loyalty ?? 80) + loyaltyBoost, 0, 100),
      lifespan,
      bonuses
    };
  },

  /* ---------------- KHỞI TẠO VÁN CHƠI MỚI NĂM 196 ---------------- */
  initNewGame(config = {}) {
    const {
      surname = "Lý",
      givenName = "Thiên Mệnh",
      courtesy = "Tử Minh",
      gender = "M",
      birthYear = 169,
      origin = "wanderer",
      startCityId = "lac_duong",
      startMonth = GAME_START_MONTH,
      historicalFactionId = null
    } = config;

    const state = {
      version: 1,
      year: GAME_START_YEAR,
      month: startMonth,
      generation: 1,
      dynastyHistory: [],
      playerId: "player_1",
      playerFactionId: null,
      stage: "wanderer", // wanderer | vassal | warlord | king | emperor
      vassalRank: null,
      vassalMerit: 0,
      governedCityId: null,
      playerLoc: startCityId,
      origin,
      imperialSealOwnerFaction: null,
      hasUnified: false,
      monthlyActionsLeft: 4,
      tradePacts: {},
      decreeCooldowns: {},
      lastBanquetTurn: 0,
      resources: {
        gold: 140,
        food: 120,
        prestige: 50,
        techPoints: 20,
        personalUnits: { infantry: 30, cavalry: 10, archer: 0, navy: 0, siege: 0 },
        cargo: {},
        cargoMax: 60,
        inventory: []
      },
      unlockedTechs: [],
      triggeredEvents: [],
      pendingEvent: null,
      pendingInheritance: false,
      activeBattle: null,
      merchantStock: [],
      factions: {},
      cities: {},
      characters: {},
      chronicles: []
    };

    // 1. Nạp phe phái, sau đó áp dụng các biến động lịch sử đến năm 196.
    for (const f of FACTIONS_DATA) {
      state.factions[f.id] = {
        ...f,
        alive: true,
        gold: f.id === "dong_trac" ? 4800 : f.id === "han_trieu" ? 2600 : 1800,
        food: f.id === "dong_trac" ? 9500 : f.id === "han_trieu" ? 5000 : 3800,
        relations: {},
        allies: {},
        imperialTitle: f.id === "han_trieu" ? "Đông Hán Triều" : "Chư Hầu",
        eraName: "Kiến An"
      };
    }
    for (const [fidA, factionA] of Object.entries(state.factions)) {
      for (const [fidB, factionB] of Object.entries(state.factions)) {
        if (fidA === fidB) continue;
        factionA.relations[fidB] = fidA === "dong_trac" || fidB === "dong_trac" ? -35 : 5;
      }
    }

    // 2. Nạp thành trì, quân số nền và chuẩn hóa cục diện theo kịch bản mở đầu năm 196.
    const HISTORICAL_CITY_TROOPS = {
      // Tư Lệ (Đổng Trác — từng nắm Cấm quân & Thiết kỵ Tây Lương)
      lac_duong: 32000, truong_an: 24000, ho_lao_quan: 12000, dong_quan: 10500, ham_coc_quan: 8500,
      vu_quan: 5800, ha_dong: 7200, ha_noi: 6800, hoang_nong: 6500, phu_phong: 7500, phung_duc: 6200, kinh_trieu: 4500,
      // Ký Châu (Viên Thiệu ở Nam Bì & Hàn Phức ở Nghiệp Thành — Hà Bắc giàu mạnh)
      nam_pi: 18500, nghiep_thanh: 16500, tin_do: 7200, cu_loc: 6800, thanh_ha: 6500,
      ha_gian: 6200, trung_son: 6000, thuong_son: 5800, trieu_quoc: 5600, gioi_kieu: 5200, o_sao: 4200,
      // Dự Châu & Nam Dương (Viên Thuật thế gia danh môn)
      nam_duong: 17000, nhu_nam: 11500, tho_xuan: 12000, hua_xuong: 7800, dinh_xuyen: 6200,
      tran_quan: 5800, tieu_quan: 5400, luong_quoc: 5200, lo_quan: 4800,
      // Duyện Châu (Tào Tháo mới khởi binh tại Trần Lưu ~8.500 tinh binh)
      tran_luu: 8500, boc_duong: 7600, quan_do: 5500, bach_ma: 4600, dien_tan: 4200,
      dong_quan_dc: 5800, son_duong: 5200, nhiem_thanh: 4600, te_bac: 4800, thai_son: 4800,
      // Thanh Châu (Lưu Bị tại Bình Nguyên quân ít tướng mạnh; Khổng Dung tại Bắc Hải)
      lam_truy: 9200, binh_nguyen: 5500, bac_hai: 6200, te_quoc: 5400, dong_lai: 4800, nhac_an: 4500,
      // Từ Châu (Đào Khiêm)
      ha_bi: 11500, banh_thanh: 9200, tieu_bai: 4800, lang_gia: 6000, quang_lang: 6800, dong_hai: 5400,
      // U Châu (Công Tôn Toản Bạch Mã Nghĩa Tòng, Lưu Ngu, Công Tôn Độ Liêu Đông)
      bac_binh: 14500, ke_thanh: 11000, lieu_dong: 9500, trac_quan: 6000, ngu_duong: 6500,
      lieu_tay: 5800, son_hai_quan: 6200, cu_dung_quan: 5600, thuong_coc: 5000, dai_quan: 4800,
      // Tinh Châu (Trương Dương — Thiết kỵ Sơn Tây)
      tan_duong: 10500, thuong_dang: 6800, ho_quan: 5500, nhan_mon: 6400, nhan_mon_quan: 6000,
      tay_ha: 5200, van_trung: 4800, dinh_tuong: 4600, ngu_nguyen: 3600,
      // Lương Châu (Mã Đằng & Hàn Toại — Thiết kỵ Tây Lương)
      vu_uy: 15000, kim_thanh: 10500, thien_thuy: 9500, tay_binh: 7800, an_dinh: 6800,
      truong_dich: 5800, tuu_tuyen: 4800, don_hoang: 4200, vu_do: 4600, ky_son: 4400, tran_thuong: 4800, nhai_dinh: 4200,
      // Ích Châu (Lưu Yên Thiên Phủ Chi Quốc & Trương Lỗ ở Hán Trung)
      thanh_do: 17500, han_trung: 12000, giang_chau: 8500, vinh_an: 7200, kiem_cac: 6500,
      duong_binh_quan: 5800, tu_dong: 6200, quang_han: 6000, ba_tay: 5800, kien_ninh: 6500, van_nam: 5800, viet_tuan: 4800, thuong_dung: 4600,
      // Kinh Châu (Lưu Biểu thủy quân hùng hậu; Tôn Kiên ở Trường Sa)
      tuong_duong: 18500, giang_lang: 13500, giang_ha: 10500, truong_sa: 12000,
      xich_bich: 5800, vu_lang: 6200, linh_lang: 5600, que_duong: 5400, tan_da: 4800, mach_thanh: 4200,
      // Dương Châu (Lưu Do, Vương Lãng — Giang Đông)
      kien_nghiep: 11500, hop_phi: 8200, nhu_tu_khau: 5800, sai_tang: 8500, du_chuong: 7800,
      ngo_quan: 8200, coi_ke: 7600, lu_giang: 6800, dan_duong: 6400, ba_duong: 5600, kien_an_dc: 5200,
      // Giao Châu (Sĩ Nhiếp — Lĩnh Nam)
      long_bien: 9000, phien_ngung: 7800, thuong_ngo: 5200, uat_lam: 4600, hop_pho: 4400, giao_chi: 4200, cuu_chan: 3600, nhat_nam: 2800
    };

    const factionPowerScale = {
      dong_trac: 1.32, vien_thieu: 1.18, vien_thuat: 1.12, luu_bieu: 1.14, luu_yen: 1.12,
      ma_dang: 1.15, cong_ton_toan: 1.12, han_phuc: 1.08, ton_kien: 1.05, tao_thao: 0.95,
      luu_bi: 0.85, han_trieu: 0.75
    };
    const cavFactions = new Set(["dong_trac", "ma_dang", "cong_ton_toan", "truong_duong"]);
    const navFactions = new Set(["ton_kien", "luu_bieu", "luu_do", "si_nhiep"]);
    const factionTotalTroops = {};

    for (const c of CITIES_DATA) {
      const startOwner = c.owner === "dong_trac" ? "han_trieu" : c.owner;
      const fScale = factionPowerScale[startOwner] || 1.0;
      const defaultTroops =
        c.tier === 1
          ? 24000
          : c.tier === 2
            ? Math.round(10500 * fScale)
            : c.tier === 3
              ? Math.round(4600 * fScale)
              : c.isPass
                ? Math.round(3600 * fScale)
                : Math.round(1800 * fScale);
      const baseTroops = HISTORICAL_CITY_TROOPS[c.id] || defaultTroops;
      const initialOwner = startOwner === "luu_do" ? "ton_kien" : startOwner;
      const initialOwnerScale = factionPowerScale[initialOwner] || 1.0;
      const totalTroops = Math.max(500, Math.round(baseTroops * initialOwnerScale / Math.max(0.5, factionPowerScale[c.owner] || 1)));
      const popBase =
        c.id === "lac_duong"
          ? 380000
          : c.id === "truong_an"
            ? 320000
            : Math.round(Math.max(42000, totalTroops * 11.5 + (5 - c.tier) * 28000));

      const maxDef = c.tier === 1 ? 1100 : c.tier === 2 ? 750 : c.isPass ? 900 : c.tier === 3 ? 500 : 340;
      const navOwner = c.owner === "luu_do" ? "ton_kien" : c.owner;
      const isNorth = cavFactions.has(startOwner) || ["luong_chau", "tinh_chau", "u_chau"].includes(c.province);
      const isSouthNaval = c.isNaval && (navFactions.has(navOwner) || ["duong_chau", "kinh_chau", "giao_chau"].includes(c.province));
      const isBaShu = c.province === "ich_chau";

      let rInf = 0.46, rCav = 0.22, rArc = 0.22, rNav = 0, rSiege = c.tier <= 2 || c.isPass ? 0.06 : 0.02;
      if (isNorth) {
        rInf = 0.36; rCav = 0.40; rArc = 0.18; rNav = c.isNaval ? 0.02 : 0; rSiege = 0.04;
      } else if (isSouthNaval) {
        rInf = 0.36; rCav = 0.08; rArc = 0.24; rNav = 0.28; rSiege = 0.04;
      } else if (isBaShu) {
        rInf = 0.44; rCav = 0.12; rArc = 0.32; rNav = c.isNaval ? 0.08 : 0; rSiege = 0.04;
      } else if (c.isNaval) {
        rInf = 0.42; rCav = 0.16; rArc = 0.22; rNav = 0.16; rSiege = 0.04;
      }
      const rSum = rInf + rCav + rArc + rNav + rSiege;
      const uCav = Math.round((totalTroops * rCav) / rSum);
      const uArc = Math.round((totalTroops * rArc) / rSum);
      const uNav = Math.round((totalTroops * rNav) / rSum);
      const uSiege = Math.round((totalTroops * rSiege) / rSum);
      const uInf = Math.max(100, totalTroops - uCav - uArc - uNav - uSiege);

      const factionTotalTroopsId = startOwner;
      factionTotalTroops[factionTotalTroopsId] = (factionTotalTroops[factionTotalTroopsId] || 0) + (uInf + uCav + uArc + uNav + uSiege);

      state.cities[c.id] = {
        ...c,
        links: [...c.links],
        governorId: null,
        population: popBase,
        publicOrder: c.owner === "dong_trac" ? 58 : 74,
        security: c.owner === "dong_trac" ? 64 : 76,
        taxRate: "normal",
        defense: maxDef,
        maxDefense: maxDef,
        buildings: {
          farm: c.tier === 1 ? 4 : c.tier === 2 ? 3 : 2,
          market: c.tier === 1 ? 4 : c.tier === 2 ? 3 : 2,
          barracks: c.tier === 1 ? 4 : c.tier === 2 || c.isPass ? 3 : 1,
          wall: c.isPass || c.tier === 1 ? 4 : c.tier === 2 ? 3 : 1,
          academy: c.tier === 1 ? 3 : c.tier === 2 ? 2 : 1,
          forge: c.tier <= 2 ? 2 : 1
        },
        units: {
          infantry: uInf,
          cavalry: uCav,
          archer: uArc,
          navy: uNav,
          siege: uSiege
        },
        autoMode: "off",
        scoutedUntil: 0,
        marketFactor: 1.0
      };
    }

    // Đồng bộ quốc khố & lương thảo khởi đầu theo đúng quy mô quân lực lịch sử của từng phe
    for (const [fid, fac] of Object.entries(state.factions)) {
      const fTroops = factionTotalTroops[fid] || 0;
      fac.gold = Math.max(fac.gold, Math.round(fTroops * 0.16));
      fac.food = Math.max(fac.food, Math.round(fTroops * 0.48));
    }

    // 3. Nạp Danh tướng lịch sử
    for (const g of HISTORICAL_GENERALS) {
      const appeared = g.appearYear <= GAME_START_YEAR;
      const equipped = { weapon: null, horse: null, book: null };
      if (g.equip) {
        for (const tid of g.equip) {
          const meta = TREASURES_DATA.find((t) => t.id === tid);
          if (meta && equipped[meta.slot] !== undefined) {
            equipped[meta.slot] = tid;
          }
        }
      }

      // Xác định thành đứng ban đầu
      const provCities = CITIES_DATA.filter((c) => c.province === g.province);
      let startCity = provCities[0]?.id || "lac_duong";
      if (appeared && g.faction && state.factions[g.faction]) {
        const facCities = CITIES_DATA.filter((c) => c.owner === g.faction);
        if (facCities.length > 0) {
          startCity = state.factions[g.faction].capital || facCities[0].id;
        }
      }

      state.characters[g.id] = {
        id: g.id,
        name: g.name,
        courtesy: g.courtesy,
        gender: g.gender,
        role: g.role,
        birthYear: g.birthYear,
        appearYear: g.appearYear,
        lifespan: g.lifespan,
        appeared,
        alive: true,
        deathYear: null,
        deathCause: null,
        province: g.province,
        cityId: startCity,
        faction: appeared ? g.faction : null,
        historicalFaction: g.faction,
        isPrisonerOf: null,
        quality: g.quality,
        difficulty: g.difficulty || 1,
        visitCount: 0,
        intimacy: 10,
        war: g.war,
        int: g.int,
        pol: g.pol,
        lead: g.lead,
        cha: g.cha,
        loyalty: g.faction ? g.loyalty : 78,
        health: 100,
        wounded: false,
        equipped,
        skill: { ...g.skill },
        bio: g.bio,
        courtTitle: g.role === "ruler" ? "Chúa Công" : null,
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
    }

    // Thiết lập quan hệ gia phả / kết nghĩa lịch sử nổi bật
    const linkSworn = (ids) => {
      for (const a of ids) {
        if (!state.characters[a]) continue;
        state.characters[a].swornIds = ids.filter((x) => x !== a && state.characters[x]);
      }
    };
    linkSworn(["luu_bi", "quan_vu", "truong_phi"]);
    linkSworn(["quan_hung", "truong_bao"]);

    const setParent = (childId, fatherId, motherId = null) => {
      const ch = state.characters[childId];
      if (!ch) return;
      if (fatherId && state.characters[fatherId]) {
        ch.fatherId = fatherId;
        state.characters[fatherId].children.push(childId);
      }
      if (motherId && state.characters[motherId]) {
        ch.motherId = motherId;
        state.characters[motherId].children.push(childId);
      }
    };
    setParent("ton_sach", "ton_kien", "ngo_quoc_thai");
    setParent("ton_quyen", "ton_kien", "ngo_quoc_thai");
    setParent("ton_thuong_huong", "ton_kien", "ngo_quoc_thai");
    setParent("tao_phi", "tao_thao");
    setParent("ma_sieu", "ma_dang");
    setParent("quan_binh", "quan_vu");
    setParent("quan_hung", "quan_vu");
    setParent("quan_ngan_binh", "quan_vu");
    setParent("truong_bao", "truong_phi");
    setParent("tu_ma_su", "tu_ma_y");
    setParent("tu_ma_chieu", "tu_ma_y");
    setParent("luc_khang", "luc_ton");
    setParent("luu_chuong", "luu_yen");
    setParent("vien_dam", "vien_thieu");
    setParent("luu_ky", "luu_bieu");

    // Bổ nhiệm Quân chủ & Thái thú ban đầu cho các thành chư hầu (đảm bảo Đổng Trác làm chủ Lạc Dương, Lữ Bố trấn Hổ Lao Quan)
    for (const f of Object.values(state.factions)) {
      if (f.rulerId && state.characters[f.rulerId]) {
        state.characters[f.rulerId].courtTitle = f.id === "dong_trac" ? "Thái Sư Tướng Quốc" : "Chúa Công";
      }
      if (f.rulerId && state.cities[f.capital] && state.cities[f.capital].owner === f.id) {
        state.cities[f.capital].governorId = f.rulerId;
      }
    }
    if (state.cities.ho_lao_quan && state.characters.hoa_hung) {
      state.cities.ho_lao_quan.governorId = "hoa_hung";
      state.characters.hoa_hung.cityId = "ho_lao_quan";
      state.characters.hoa_hung.courtTitle = "Kiêu Kỵ Hiệu Úy";
    }
    if (state.cities.lac_duong && state.characters.lu_bo) {
      state.cities.lac_duong.viceGovernorId = "lu_bo";
      state.characters.lu_bo.cityId = "lac_duong";
      state.characters.lu_bo.courtTitle = "Phấn Vũ Tướng Quân";
    }

    // Resolve historical changes before this opening month; later events remain scheduled.
    state.imperialCourtFaction = "han_trieu";
    state.imperialCapitalCityId = "lac_duong";
    if (Array.isArray(state.triggeredEvents)) {
      for (const ev of HISTORICAL_EVENTS_DATA) {
        if (ev.year < GAME_START_YEAR || (ev.year === GAME_START_YEAR && ev.month < state.month)) state.triggeredEvents.push(ev.id);
      }
    }
    if (typeof applyScenario196 === "function") applyScenario196(state);
    for (const faction of Object.values(state.factions)) {
      if (!faction?.alive) continue;
      const cap = state.cities[faction.capital];
      if (cap?.owner === faction.id && faction.rulerId && state.characters[faction.rulerId]) {
        cap.governorId = faction.rulerId;
      }
    }

    // 4. Khởi tạo Nhân vật chính theo Xuất thân tay trắng
    if (historicalFactionId === "lu_bu") {
      state.year = GAME_START_YEAR;
      state.month = 9;
      const luBuFaction = state.factions.lu_bu;
      if (luBuFaction) {
        luBuFaction.alive = true;
        luBuFaction.capital = "ha_bi";
        state.cities.ha_bi.owner = "lu_bu";
        state.cities.ha_bi.governorId = "lu_bo";
        state.cities.tieu_bai.owner = "luu_bi";
        state.factions.luu_bi.capital = "tieu_bai";
        state.characters.lu_bo.alive = true;
        state.characters.lu_bo.appeared = true;
        state.characters.lu_bo.faction = "lu_bu";
        state.characters.lu_bo.cityId = "ha_bi";
      }
    }
    const fullName = `${surname.trim()} ${givenName.trim()}`.trim();
    const originStats = this.getOriginTemplate(origin);
    const startCityObj = state.cities[startCityId] || state.cities.lac_duong;

    state.resources.gold = originStats.gold;
    state.resources.food = originStats.food;
    state.resources.prestige = originStats.prestige;
    state.resources.techPoints = originStats.techPoints;
    state.resources.cargoMax = originStats.cargoMax;
    state.resources.personalUnits = { ...originStats.units };
    state.resources.inventory = [...originStats.items];

    const playerEquipped = { weapon: null, horse: null, book: null };
    if (originStats.equipItem) {
      const meta = TREASURES_DATA.find((t) => t.id === originStats.equipItem);
      if (meta) playerEquipped[meta.slot] = meta.id;
    }

    state.characters.player_1 = {
      id: "player_1",
      name: fullName,
      surname: surname.trim() || "Lý",
      courtesy: courtesy.trim() || "Tử Minh",
      gender,
      role: origin === "scholar" || origin === "merchant" ? "scholar" : "war",
      birthYear: Number(birthYear) || 169,
      appearYear: GAME_START_YEAR,
      lifespan: 68,
      appeared: true,
      alive: true,
      deathYear: null,
      deathCause: null,
      province: startCityObj.province,
      cityId: startCityObj.id,
      faction: null,
      isPrisonerOf: null,
      quality: "epic",
      difficulty: 1,
      visitCount: 0,
      intimacy: 100,
      war: originStats.war,
      int: originStats.int,
      pol: originStats.pol,
      lead: originStats.lead,
      cha: originStats.cha,
      loyalty: 100,
      health: 100,
      wounded: false,
      equipped: playerEquipped,
      skill: { ...originStats.skill },
      bio: `Khởi nghiệp từ hai bàn tay trắng tại ${startCityObj.name} (${this.getProvinceMeta(startCityObj.province).name}) vào năm Kiến An thứ 1 (196 SCN) với thân phận ${originStats.title}.`,
      courtTitle: originStats.title,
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

    this.state = state;

    // Sinh thêm hào kiệt địa phương cho cục diện mở đầu.
    this.seedLocalOfficers(16);
    this.refreshMerchantStock();

    if (historicalFactionId && state.factions[historicalFactionId] && historicalFactionId !== "han_trieu") {
      this.activateHistoricalWarlordStart(historicalFactionId);
      if (historicalFactionId === "lu_bu") {
        state.cities.ha_bi.owner = "player_faction";
        state.factions.player_faction.capital = "ha_bi";
        state.playerLoc = "ha_bi";
      }
      if (historicalFactionId === "ton_kien" && state.imperialSealOwnerFaction === "ton_kien") {
        const playerRuler = state.characters[state.playerId];
        if (playerRuler?.equipped && !playerRuler.equipped.book) playerRuler.equipped.book = "ngoc_ty";
        state.imperialSealOwnerFaction = "player_faction";
      }
      for (const faction of Object.values(state.factions)) {
        if (!faction?.alive) continue;
        const cap = state.cities[faction.capital];
        if (cap?.owner === faction.id && faction.rulerId && state.characters[faction.rulerId]) cap.governorId = faction.rulerId;
      }
      this.assignMissingAIGovernors();
      return this.state;
    }

    this.assignMissingAIGovernors();

    this.addChronicle(
      "world",
      `Mùa Xuân năm ${GAME_START_YEAR}: thiên hạ phân tranh giữa các chư hầu. ${fullName} (tự ${courtesy}) bước chân vào loạn thế tại ${startCityObj.name}!`
    );

    return this.state;
  },

  getOriginTemplate(origin) {
    switch (origin) {
      case "scholar":
        return {
          title: "Hàn Môn Nho Sinh",
          war: 54,
          int: 86,
          pol: 82,
          lead: 68,
          cha: 84,
          gold: 180,
          food: 120,
          prestige: 75,
          techPoints: 60,
          cargoMax: 60,
          units: { infantry: 20, cavalry: 0, archer: 10, navy: 0, siege: 0 },
          equipItem: "truc_gian_binh_thu",
          items: [],
          skill: { name: "Khẩu Tài Thuyết Khách", desc: "Tỷ lệ thuyết phục tướng & Tam Cố Thảo Lư +25%, Khoa kỹ +15%." }
        };
      case "merchant":
        return {
          title: "Tiểu Thương Nhân",
          war: 52,
          int: 78,
          pol: 85,
          lead: 64,
          cha: 80,
          gold: 850,
          food: 220,
          prestige: 60,
          techPoints: 30,
          cargoMax: 110,
          units: { infantry: 25, cavalry: 5, archer: 0, navy: 0, siege: 0 },
          equipItem: null,
          items: ["kim_sang_duoc"],
          skill: { name: "Thương Đạo Tinh Thông", desc: "Lợi nhuận buôn bán hàng hóa 13 Châu và Thương phố +25%." }
        };
      case "noble":
        return {
          title: "Hậu Duệ Sa Sút",
          war: 66,
          int: 74,
          pol: 76,
          lead: 78,
          cha: 86,
          gold: 280,
          food: 150,
          prestige: 310,
          techPoints: 35,
          cargoMax: 65,
          units: { infantry: 20, cavalry: 10, archer: 0, navy: 0, siege: 0 },
          equipItem: "gia_truyen_ngoc_boi",
          items: [],
          skill: { name: "Danh Môn Vọng Tộc", desc: "Thuộc hạ tăng +8 Trung thành, dễ kết minh và cầu thân." }
        };
      case "wanderer":
      default:
        return {
          title: "Bạch Y Du Hiệp",
          war: 86,
          int: 66,
          pol: 60,
          lead: 82,
          cha: 76,
          gold: 140,
          food: 120,
          prestige: 65,
          techPoints: 20,
          cargoMax: 60,
          units: { infantry: 30, cavalry: 10, archer: 0, navy: 0, siege: 0 },
          equipItem: "thiet_kiem",
          items: [],
          skill: { name: "Đơn Kỵ Đột Kích", desc: "Đấu tướng Võ lực +12, sát thương xung phong +18%." }
        };
    }
  },

  seedLocalOfficers(count = 12) {
    for (let i = 0; i < count; i++) {
      const gender = i % 4 === 0 ? "F" : "M";
      const surname = this.pick(NAME_POOL.surnames);
      const given = this.pick(gender === "M" ? NAME_POOL.maleGiven : NAME_POOL.femaleGiven);
      const courtesy = this.pick(gender === "M" ? NAME_POOL.maleCourtesy : NAME_POOL.femaleCourtesy);
      const prov = PROVINCES_DATA[i % PROVINCES_DATA.length];
      const provCities = CITIES_DATA.filter((c) => c.province === prov.id);
      const city = this.pick(provCities);
      const id = `gen_local_${this.state.year}_${i}_${Math.random().toString(36).slice(2, 6)}`;
      const isWar = Math.random() < 0.55;
      const quality = Math.random() < 0.22 ? "rare" : "common";
      const boost = quality === "rare" ? 12 : 0;

      this.state.characters[id] = {
        id,
        name: `${surname} ${given}`,
        surname,
        courtesy,
        gender,
        role: gender === "F" && !isWar ? "lady" : isWar ? "war" : "scholar",
        birthYear: this.state.year - this.randInt(18, 30),
        appearYear: this.state.year,
        lifespan: this.randInt(58, 74),
        appeared: true,
        alive: true,
        deathYear: null,
        deathCause: null,
        province: prov.id,
        cityId: city.id,
        faction: null,
        isPrisonerOf: null,
        quality,
        difficulty: quality === "rare" ? 2 : 1,
        visitCount: 0,
        intimacy: 15,
        war: isWar ? this.randInt(66, 82) + boost : this.randInt(35, 62),
        int: !isWar ? this.randInt(68, 82) + boost : this.randInt(45, 70),
        pol: !isWar ? this.randInt(66, 82) + boost : this.randInt(42, 68),
        lead: isWar ? this.randInt(64, 80) + boost : this.randInt(48, 70),
        cha: this.randInt(62, 84) + Math.floor(boost / 2),
        loyalty: 80,
        health: 100,
        wounded: false,
        equipped: { weapon: null, horse: null, book: null },
        skill: {
          name: isWar ? "Xung Trận Dũng Sĩ" : "Quản Lý Quận Huyện",
          desc: isWar ? "Tăng +10% sức tấn công Bộ/Kỵ." : "Tăng +10% hiệu quả Nông điền & Thương phố."
        },
        bio: `Nhân tài địa phương xuất thân từ ${city.name} (${prov.name}), đang tìm minh chủ giữa thời loạn.`,
        courtTitle: null,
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
    }
  },

  refreshMerchantStock() {
    const pool = TREASURES_DATA.filter((t) => !t.isImperialSeal);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    this.state.merchantStock = shuffled.slice(0, 6).map((t) => t.id);
  },

  /* ---------------- TÌM ĐƯỜNG & TIẾP TẾ LƯƠNG THẢO ---------------- */
  getShortestPath(startId, endId, allowedOwner = null) {
    if (!this.state?.cities?.[startId] || !this.state?.cities?.[endId]) return null;
    if (startId === endId) return [startId];
    const queue = [[startId]];
    const visited = new Set([startId]);
    while (queue.length > 0) {
      const path = queue.shift();
      const last = path[path.length - 1];
      const city = this.state.cities[last];
      if (!city) continue;
      for (const nxt of city.links) {
        if (visited.has(nxt)) continue;
        if (allowedOwner && nxt !== endId && this.state.cities[nxt]?.owner !== allowedOwner) continue;
        const nextPath = [...path, nxt];
        if (nxt === endId) return nextPath;
        visited.add(nxt);
        queue.push(nextPath);
      }
    }
    return null;
  },

  /* Đường hành quân / vận lương nội bộ thông suốt qua lãnh thổ phe mình (và đồng minh còn hiệu lực Minh ước) */
  getFriendlyTransitPath(startId, endId, factionId = "player_faction", allowAllies = true) {
    if (!this.state?.cities?.[startId] || !this.state?.cities?.[endId]) return null;
    if (startId === endId) return [startId];
    const fac = this.state.factions?.[factionId];
    const nowT = this.getTurnIndex();
    const canPass = (cid) => {
      const c = this.state.cities[cid];
      if (!c) return false;
      if (c.owner === factionId) return true;
      if (allowAllies && fac?.allies && (fac.allies[c.owner] || 0) > nowT) return true;
      return false;
    };
    if (!canPass(startId) || !canPass(endId)) return null;

    const queue = [[startId]];
    const visited = new Set([startId]);
    while (queue.length > 0) {
      const path = queue.shift();
      const last = path[path.length - 1];
      const city = this.state.cities[last];
      if (!city) continue;
      for (const nxt of city.links) {
        if (visited.has(nxt) || !canPass(nxt)) continue;
        const nextPath = [...path, nxt];
        if (nxt === endId) return nextPath;
        visited.add(nxt);
        queue.push(nextPath);
      }
    }
    return null;
  },

  calculateMarchFoodCost(troopCount, hops = 1) {
    const winterMult = this.getSeason().id === "winter" ? 2.0 : 1.0;
    const techSave = 1 - Math.min(0.6, this.getTechBonuses().supplySave);
    return Math.max(15, Math.round(troopCount * 0.12 * Math.max(1, hops) * winterMult * techSave));
  },

  /* ---------------- DANH HIỆU & GIAI ĐOẠN ---------------- */
  getPlayerCities() {
    if (!this.state || !this.state.playerFactionId || this.state.stage === "vassal") {
      if (this.state?.stage === "vassal" && this.state.governedCityId) {
        const gc = this.state.cities[this.state.governedCityId];
        return gc ? [gc] : [];
      }
      return [];
    }
    return Object.values(this.state.cities).filter((c) => c.owner === "player_faction");
  },

  getControlledProvinces(factionId = "player_faction") {
    const fullProvs = [];
    for (const p of PROVINCES_DATA) {
      const pCities = Object.values(this.state.cities).filter((c) => c.province === p.id);
      const owned = pCities.filter((c) => c.owner === factionId);
      if (pCities.length > 0 && owned.length === pCities.length) {
        fullProvs.push(p.id);
      }
    }
    return fullProvs;
  },

  playerHasImperialSeal() {
    if (this.state.resources.inventory.includes("ngoc_ty")) return true;
    for (const c of Object.values(this.state.characters)) {
      if ((c.id === this.state.playerId || c.faction === "player_faction") && c.alive) {
        if (Object.values(c.equipped || {}).includes("ngoc_ty")) return true;
      }
    }
    return false;
  },

  updatePlayerTitle() {
    const p = this.getPlayer();
    if (!p) return;
    if (this.state.stage === "emperor") {
      const f = this.state.factions.player_faction;
      p.courtTitle = `${f?.name || "Đại Hán"} Hoàng Đế`;
      p.role = "emperor";
      p.quality = "legendary";
      return;
    }
    if (this.state.stage === "king") {
      const f = this.state.factions.player_faction;
      p.courtTitle = f?.imperialTitle || "Vương";
      p.role = "ruler";
      p.quality = "legendary";
      return;
    }
    if (this.state.stage === "warlord") {
      const count = this.getPlayerCities().length;
      const provCount = this.getControlledProvinces("player_faction").length;
      if (provCount >= 1 || count >= 8) {
        p.courtTitle = "Châu Mục";
      } else if (count >= 4) {
        p.courtTitle = "Thứ Sử";
      } else if (count >= 2) {
        p.courtTitle = "Thái Thú";
      } else {
        p.courtTitle = "Huyện Úy";
      }
      return;
    }
    if (this.state.stage === "vassal") {
      p.courtTitle = this.state.vassalRank || "Đô Úy";
      return;
    }
  },

  /* ==========================================================================
     GIAI ĐOẠN 1: LÃNG KHÁCH & ĐẦU QUÂN CHƯ HẦU
     ========================================================================== */

  travelToCity(targetCityId) {
    const city = this.getCity(targetCityId);
    if (!city) return { ok: false, msg: "Thành trì không tồn tại." };
    if (this.state.playerLoc === targetCityId) {
      return { ok: false, msg: `Ngài hiện đang ở tại ${city.name}.` };
    }
    const oldLoc = this.state.playerLoc;
    const path = this.getShortestPath(oldLoc, targetCityId);
    if (!path) return { ok: false, msg: "Không có đường nối tới thành này." };
    const hops = path.length - 1;
    const travelFood = Math.max(4, hops * 5 + Math.round(this.getTotalUnits(this.state.resources.personalUnits) * 0.04 * hops));
    if (this.getActiveFood() < travelFood) {
      return { ok: false, msg: `Cần ${travelFood} Lương thảo hành lộ qua ${hops} chặng đường!` };
    }
    this.spendFood(travelFood);
    this.state.playerLoc = targetCityId;
    const p = this.getPlayer();
    p.cityId = targetCityId;
    p.province = city.province;
    if (!Array.isArray(this.state.recentBattles)) this.state.recentBattles = [];
    this.state.recentBattles.push({
      fromId: oldLoc,
      toId: targetCityId,
      path,
      color: "#eab308",
      isTransfer: true,
      turn: this.getTurnIndex()
    });
    return {
      ok: true,
      path,
      msg: `Đã hành tẩu ${hops} chặng tới ${city.name} (${this.getProvinceMeta(city.province).name}), tiêu hao ${travelFood} lương.`
    };
  },

  /* Chúa công / Vương / Đế ngự giá tuần thú sang thành trì khác thuộc phe ta theo tuyến đường nối liền */
  moveRulerToCity(targetCityId) {
    const city = this.getCity(targetCityId);
    if (!city) return { ok: false, msg: "Thành trì không tồn tại." };
    if (this.state.playerFactionId !== "player_faction" || city.owner !== "player_faction") {
      return { ok: false, msg: "Chỉ có thể ngự giá tuần thú tới thành trì thuộc phe ta." };
    }
    const oldLoc = this.state.playerLoc;
    if (oldLoc === targetCityId) {
      return { ok: false, msg: `Đại bản doanh của Chúa công hiện đang đặt tại ${city.name}.` };
    }
    const path = this.getFriendlyTransitPath(oldLoc, targetCityId, "player_faction", true);
    if (!path) {
      return { ok: false, msg: `Đường ngự giá từ ${this.getCity(oldLoc)?.name || "hiện tại"} tới ${city.name} đang bị lãnh thổ địch chia cắt!` };
    }
    const hops = path.length - 1;
    const escortFood = Math.max(8, hops * 12);
    if (this.getActiveFood() < escortFood) {
      return { ok: false, msg: `Cần ${this.fmtFood(escortFood)} lương thảo hộ giá qua ${hops} chặng đường!` };
    }
    this.spendFood(escortFood);
    this.state.playerLoc = targetCityId;
    const p = this.getPlayer();
    if (p) {
      p.cityId = targetCityId;
      p.province = city.province;
    }
    if (!Array.isArray(this.state.recentBattles)) this.state.recentBattles = [];
    this.state.recentBattles.push({
      fromId: oldLoc,
      toId: targetCityId,
      path,
      color: "#eab308",
      isTransfer: true,
      turn: this.getTurnIndex()
    });
    const routeTxt =
      path.length <= 4
        ? path.map((cid) => this.getCity(cid)?.name || cid).join(" → ")
        : `${this.getCity(oldLoc)?.name || oldLoc} → ... → ${city.name}`;
    return {
      ok: true,
      path,
      msg: `🐎 Ngự giá ${hops} chặng (${routeTxt}) tới ${city.name} (-${this.fmtFood(escortFood)} lương hộ giá)!`
    };
  },

  getCityGoodPrice(cityId, goodId) {
    const city = this.getCity(cityId);
    const good = TRADE_GOODS.find((g) => g.id === goodId);
    if (!city || !good) return 50;
    let mult = city.marketFactor || 1.0;
    if (good.cheapIn.includes(city.province)) mult *= 0.68;
    if (good.dearIn.includes(city.province)) mult *= 1.44;
    if (good.id === "grain" && this.getSeason().id === "autumn") mult *= 0.82;
    if (good.id === "grain" && this.getSeason().id === "winter") mult *= 1.22;
    return Math.max(6, Math.round(good.basePrice * mult));
  },

  tradeCommodity(goodId, qty, isBuy) {
    const city = this.getCity(this.state.playerLoc);
    const good = TRADE_GOODS.find((g) => g.id === goodId);
    if (!city || !good || qty <= 0) return { ok: false, msg: "Giao dịch không hợp lệ." };
    const unitPrice = this.getCityGoodPrice(city.id, goodId);
    const cargo = this.state.resources.cargo;
    const usedCargo = Object.values(cargo).reduce((a, b) => a + b, 0);

    if (isBuy) {
      if (usedCargo + qty > this.state.resources.cargoMax) {
        return { ok: false, msg: `Kho xe hàng chỉ còn trống ${this.state.resources.cargoMax - usedCargo} đơn vị!` };
      }
      const totalCost = unitPrice * qty;
      if (this.getActiveGold() < totalCost) {
        return { ok: false, msg: `Cần ${totalCost} Vàng để mua lô hàng này.` };
      }
      this.spendGold(totalCost);
      cargo[goodId] = (cargo[goodId] || 0) + qty;
      return { ok: true, msg: `Đã mua ${qty} ${good.name} tại ${city.name} với giá ${totalCost} Vàng.` };
    } else {
      if ((cargo[goodId] || 0) < qty) {
        return { ok: false, msg: "Số lượng hàng trong xe không đủ để bán." };
      }
      const merchantBonus = this.state.origin === "merchant" ? 1.25 : 1.0;
      const totalEarn = Math.round(unitPrice * qty * merchantBonus);
      cargo[goodId] -= qty;
      if (cargo[goodId] <= 0) delete cargo[goodId];
      this.addGold(totalEarn);
      return { ok: true, msg: `Bán ${qty} ${good.name} tại ${city.name}, thu về ${totalEarn} Vàng!` };
    }
  },

  doWandererQuest(questId) {
    if (this.state.monthlyActionsLeft <= 0) {
      return { ok: false, msg: "Ngài đã cạn精力 (hành động) trong tháng này. Hãy bấm Qua Tháng!" };
    }
    const quest = WANDERER_QUESTS_DATA.find((q) => q.id === questId);
    if (!quest) return { ok: false, msg: "Nhiệm vụ không tồn tại." };

    this.state.monthlyActionsLeft -= 1;
    const p = this.getPlayer();
    const eff = this.getEffectiveStats(p);
    const statVal = eff[quest.stat] || 65;
    const roll = statVal + this.randInt(-12, 22);
    const city = this.getCity(this.state.playerLoc);

    if (roll >= quest.diff) {
      const goldGain = this.randInt(quest.goldReward[0], quest.goldReward[1]);
      this.addGold(goldGain);
      this.addPrestige(quest.prestigeReward);
      if (quest.techReward) this.state.resources.techPoints += quest.techReward;
      if (quest.statGain) {
        for (const [k, v] of Object.entries(quest.statGain)) {
          p[k] = Math.min(100, p[k] + v);
        }
      }
      if (city) city.publicOrder = this.clamp(city.publicOrder + 2, 0, 100);
      return {
        ok: true,
        msg: `Hoàn thành xuất sắc "${quest.name}" tại ${city?.name}: +${goldGain} Vàng, +${quest.prestigeReward} Uy danh!`
      };
    } else {
      const consolation = Math.round(quest.goldReward[0] * 0.4);
      this.addGold(consolation);
      this.addPrestige(5);
      return {
        ok: true,
        msg: `Thực hiện "${quest.name}" gặp trắc trở nhưng vẫn nhận ${consolation} Vàng thù lao (+5 Uy danh).`
      };
    }
  },

  recruitPersonalMilitia(unitType, amount) {
    const meta = UNIT_TYPES[unitType];
    if (!meta || amount <= 0) return { ok: false, msg: "Binh chủng không hợp lệ." };
    const seasonBonus = this.getSeason().id === "spring" ? 0.8 : 1.0;
    const cost = Math.round(meta.goldCost * amount * 0.65 * seasonBonus);
    if (this.getActiveGold() < cost) {
      return { ok: false, msg: `Cần ${cost} Vàng để chiêu mộ ${amount} ${meta.name} nghĩa quân.` };
    }
    const maxCap = 600 + this.state.resources.prestige * 6;
    const curTotal = this.getTotalUnits(this.state.resources.personalUnits);
    if (curTotal + amount > maxCap) {
      return { ok: false, msg: `Uy danh hiện tại cho phép thống lĩnh tối đa ${maxCap} Thân binh/Nghĩa quân!` };
    }
    this.spendGold(cost);
    this.state.resources.personalUnits[unitType] = (this.state.resources.personalUnits[unitType] || 0) + amount;
    return { ok: true, msg: `Đã chiêu mộ thêm ${amount} ${meta.name} đi theo dưới trướng (-${cost} Vàng)!` };
  },

  joinWarlord(factionId) {
    if (this.state.stage !== "wanderer") {
      return { ok: false, msg: "Chỉ Bạch Y Lãng Khách mới có thể đầu quân dưới trướng chư hầu." };
    }
    const fac = this.state.factions[factionId];
    if (!fac || !fac.alive || factionId === "han_trieu") {
      return { ok: false, msg: "Hãy chọn một vị Chư hầu thực thụ đang cát cứ để đầu quân." };
    }
    this.state.stage = "vassal";
    this.state.playerFactionId = factionId;
    this.state.vassalRank = "Đô Úy";
    this.state.vassalMerit = 100;
    const p = this.getPlayer();
    p.faction = factionId;
    this.updatePlayerTitle();
    this.addChronicle("hero", `${p.name} đầu quân dưới trướng ${fac.name}, nhậm chức Đô Úy chờ thời lập công!`);
    return { ok: true, msg: `Đã đầu quân cho thế lực ${fac.name}, nhậm chức Đô Úy!` };
  },

  doVassalMission() {
    if (this.state.stage !== "vassal") return { ok: false, msg: "Ngài không phải tướng thuộc hạ." };
    if (this.state.monthlyActionsLeft <= 0) return { ok: false, msg: "Đã hết lượt hành động tháng này." };
    this.state.monthlyActionsLeft -= 1;

    const p = this.getPlayer();
    const eff = this.getEffectiveStats(p);
    const meritGain = Math.round(((eff.war + eff.int + eff.pol) / 3) * 0.9 + this.randInt(15, 35));
    const salary = 95 + Math.round(this.state.vassalMerit * 0.15);
    this.state.vassalMerit += meritGain;
    this.addGold(salary);
    this.addPrestige(18);

    const fac = this.state.factions[this.state.playerFactionId];
    let promoMsg = "";
    if (this.state.vassalMerit >= 260 && this.state.vassalRank === "Đô Úy") {
      this.state.vassalRank = "Hiệu Úy";
      promoMsg = " Thăng chức lên Hiệu Úy!";
    }
    if (this.state.vassalMerit >= 520 && !this.state.governedCityId) {
      const facCities = Object.values(this.state.cities).filter((c) => c.owner === fac.id && c.id !== fac.capital);
      const grantedCity = facCities[0] || this.state.cities[fac.capital];
      if (grantedCity) {
        this.state.vassalRank = "Thái Thú";
        this.state.governedCityId = grantedCity.id;
        grantedCity.governorId = p.id;
        this.state.playerLoc = grantedCity.id;
        p.cityId = grantedCity.id;
        promoMsg = ` Chúa công ${fac.name} trọng thưởng công lao, phong ngài làm Thái Thú trấn thủ ${grantedCity.name}! (Có thể tận trung hoặc Tạo Phản Cát Cứ!)`;
        this.addChronicle("hero", `${p.name} lập đại công, được ${fac.name} bổ nhiệm làm Thái Thú thành ${grantedCity.name}!`);
      }
    }
    this.updatePlayerTitle();
    return {
      ok: true,
      msg: `Hoàn thành quân vụ: +${meritGain} Công trạng (tổng ${this.state.vassalMerit}), nhận ${salary} Vàng bổng lộc.${promoMsg}`
    };
  },

  leaveWarlord() {
    if (this.state.stage !== "vassal") return { ok: false, msg: "Ngài không phục vụ chư hầu nào." };
    const fac = this.state.factions[this.state.playerFactionId];
    if (this.state.governedCityId && this.state.cities[this.state.governedCityId]) {
      this.state.cities[this.state.governedCityId].governorId = null;
    }
    const p = this.getPlayer();
    p.faction = null;
    p.courtTitle = "Bạch Y Du Hiệp";
    this.state.stage = "wanderer";
    this.state.playerFactionId = null;
    this.state.vassalRank = null;
    this.state.governedCityId = null;
    return { ok: true, msg: `Đã treo ấn từ quan rời khỏi trướng ${fac?.name || "chư hầu"}, trở lại làm Lãng khách tự do.` };
  },

  rebelAsGovernor(customFactionName, customBanner, customColor) {
    if (this.state.stage !== "vassal" || !this.state.governedCityId) {
      return { ok: false, msg: "Cần đạt chức Thái Thú nắm giữ thành trì mới có thể tạo phản cát cứ!" };
    }
    const city = this.getCity(this.state.governedCityId);
    const oldLord = this.state.factions[this.state.playerFactionId];
    const p = this.getPlayer();

    this.establishPlayerFaction(city.id, customFactionName, customBanner, customColor);
    if (oldLord) {
      this.state.factions.player_faction.relations[oldLord.id] = -90;
      oldLord.relations.player_faction = -90;
    }
    this.addChronicle(
      "war",
      `Chấn động thiên hạ! Thái thú ${p.name} tuyên bố ly khai khỏi ${oldLord?.name || "chư hầu"}, chiếm giữ ${city.name} dựng cờ độc lập!`
    );
    return { ok: true, msg: `Ngài đã tiếp quản ${city.name}, chính thức trở thành Chư Hầu một phương!` };
  },

  establishPlayerFaction(capitalCityId, customName, customBanner, customColor) {
    const p = this.getPlayer();
    const surname = p.surname || p.name.split(" ")[0] || "Lý";
    const facName = (customName || `Quân ${surname}`).trim();
    const banner = (customBanner || surname.slice(0, 4).toUpperCase()).trim();
    const color = customColor || "#b91c1c";

    this.state.factions.player_faction = {
      id: "player_faction",
      name: facName,
      banner,
      color,
      textColor: "#fff8eb",
      rulerId: p.id,
      capital: capitalCityId,
      alive: true,
      gold: this.state.resources.gold + 450,
      food: this.state.resources.food + 900,
      relations: {},
      allies: {},
      imperialTitle: "Chư Hầu",
      eraName: "Khởi Nghĩa"
    };

    for (const fid of Object.keys(this.state.factions)) {
      if (fid === "player_faction") continue;
      this.state.factions.player_faction.relations[fid] = 0;
      this.state.factions[fid].relations.player_faction = 0;
    }

    const city = this.state.cities[capitalCityId];
    city.owner = "player_faction";
    city.governorId = p.id;
    city.publicOrder = Math.max(68, city.publicOrder);

    // Gộp thân binh vào quân đồn trú thủ phủ
    for (const k of Object.keys(UNIT_TYPES)) {
      city.units[k] = (city.units[k] || 0) + (this.state.resources.personalUnits[k] || 0);
      this.state.resources.personalUnits[k] = 0;
    }
    if (this.getTotalUnits(city.units) < 1200) {
      city.units.infantry += 1000;
      city.units.archer += 300;
    }

    this.state.stage = "warlord";
    this.state.playerFactionId = "player_faction";
    this.state.governedCityId = null;
    this.state.vassalRank = null;
    this.state.playerLoc = capitalCityId;
    p.faction = "player_faction";
    p.cityId = capitalCityId;

    // Tất cả huynh đệ kết nghĩa / vợ chồng chưa có chủ hoặc đi theo người chơi đều gia nhập phe
    for (const ch of Object.values(this.state.characters)) {
      if (!ch.alive) continue;
      if (ch.faction === "player_retinue" || (ch.faction === null && (p.swornIds.includes(ch.id) || p.spouses.includes(ch.id)))) {
        ch.faction = "player_faction";
        ch.cityId = capitalCityId;
        ch.loyalty = 98;
      }
    }

    this.updatePlayerTitle();
  },

  /* ---------------- QUẢN LÝ TÀI NGUYÊN CHUNG (CÁ NHÂN HOẶC QUỐC KHỐ) ---------------- */
  getActiveGold() {
    if (this.state.playerFactionId === "player_faction" && this.state.factions.player_faction) {
      return Math.floor(Number(this.state.factions.player_faction.gold) || 0);
    }
    return Math.floor(Number(this.state.resources.gold) || 0);
  },

  spendGold(amount) {
    if (this.state.playerFactionId === "player_faction" && this.state.factions.player_faction) {
      this.state.factions.player_faction.gold = Math.max(0, (Number(this.state.factions.player_faction.gold) || 0) - amount);
    } else {
      this.state.resources.gold = Math.max(0, (Number(this.state.resources.gold) || 0) - amount);
    }
  },

  addGold(amount) {
    if (this.state.playerFactionId === "player_faction" && this.state.factions.player_faction) {
      this.state.factions.player_faction.gold = (Number(this.state.factions.player_faction.gold) || 0) + amount;
    } else {
      this.state.resources.gold = (Number(this.state.resources.gold) || 0) + amount;
    }
  },

  getActiveFood() {
    if (this.state.playerFactionId === "player_faction" && this.state.factions.player_faction) {
      return Math.floor(Number(this.state.factions.player_faction.food) || 0);
    }
    return Math.floor(Number(this.state.resources.food) || 0);
  },

  spendFood(amount) {
    if (this.state.playerFactionId === "player_faction" && this.state.factions.player_faction) {
      this.state.factions.player_faction.food = Math.max(0, this.state.factions.player_faction.food - amount);
    } else {
      this.state.resources.food = Math.max(0, this.state.resources.food - amount);
    }
  },

  addFood(amount) {
    if (this.state.playerFactionId === "player_faction" && this.state.factions.player_faction) {
      this.state.factions.player_faction.food += amount;
    } else {
      this.state.resources.food += amount;
    }
  },

  addPrestige(amount) {
    const mult = 1 + this.getTechBonuses().prestigeGain;
    this.state.resources.prestige = Math.max(0, Math.round(this.state.resources.prestige + amount * mult));
  },

  /* ==========================================================================
     GIAO TIẾP NHÂN VẬT, CHIÊU MỘ, GIA TỘC & BẢO VẬT
     ========================================================================== */

  getPlayerGenerals(includeMinors = false) {
    if (!this.state) return [];
    return Object.values(this.state.characters).filter(
      (c) =>
        c.alive &&
        c.appeared &&
        (c.faction === "player_faction" || c.faction === "player_retinue" || c.id === this.state.playerId) &&
        (includeMinors || c.id === this.state.playerId || this.getAge(c) >= 16)
    );
  },

  /* Chuyển Thủy quân lên bờ thành Bộ binh nếu tiếp quản / đóng tại thành nội địa không có bến cảng */
  normalizeCityNavalUnits(cityOrId) {
    const city = typeof cityOrId === "string" ? this.getCity(cityOrId) : cityOrId;
    if (!city || !city.units || city.isNaval) return;
    const nav = Math.max(0, Math.floor(city.units.navy || 0));
    if (nav > 0) {
      city.units.infantry = (city.units.infantry || 0) + nav;
      city.units.navy = 0;
    }
  },

  /* Tự động dời Đô về thành lớn nhất còn lại nếu Kinh đô / Thủ phủ cũ bị thất thủ */
  relocateFactionCapitalIfLost(factionId) {
    if (!this.state || !factionId) return;
    const fac = this.state.factions[factionId];
    if (!fac || !fac.alive) return;
    const curCap = fac.capital ? this.state.cities[fac.capital] : null;
    if (curCap && curCap.owner === factionId) return;

    const remaining = Object.values(this.state.cities)
      .filter((c) => c.owner === factionId)
      .sort((a, b) => a.tier - b.tier || this.getTotalUnits(b.units) - this.getTotalUnits(a.units));
    if (remaining.length === 0) return;

    const nextCap = remaining[0];
    fac.capital = nextCap.id;
    const ruler = this.getChar(fac.rulerId);
    if (ruler && ruler.alive && ruler.faction === factionId) {
      ruler.cityId = nextCap.id;
      if (!nextCap.governorId) nextCap.governorId = ruler.id;
    }
    if (factionId === "player_faction") {
      const curLocCity = this.getCity(this.state.playerLoc);
      if (!curLocCity || curLocCity.owner !== "player_faction") {
        this.state.playerLoc = nextCap.id;
        const p = this.getPlayer();
        if (p) p.cityId = nextCap.id;
      }
    }
  },

  /* ---------------- NHẬP VAI CHƯ HẦU LỊCH SỬ NĂM 196 SCN ---------------- */
  activateHistoricalWarlordStart(histFid) {
    const st = this.state;
    const srcFac = st?.factions?.[histFid];
    if (!srcFac || !srcFac.rulerId || !st.characters[srcFac.rulerId]) return false;

    const ruler = st.characters[srcFac.rulerId];
    delete st.characters.player_1;

    ruler.appeared = true;
    ruler.alive = true;
    ruler.surname = ruler.surname || ruler.name.split(" ")[0];

    st.factions.player_faction = {
      ...srcFac,
      id: "player_faction",
      alive: true,
      relations: { ...srcFac.relations },
      allies: {}
    };
    delete st.factions.player_faction.relations[histFid];
    srcFac.alive = false;

    for (const [fid, fObj] of Object.entries(st.factions)) {
      if (fid === "player_faction" || fid === histFid) continue;
      const rel = fObj.relations[histFid] ?? 0;
      fObj.relations.player_faction = rel;
      st.factions.player_faction.relations[fid] = rel;
      delete fObj.relations[histFid];
    }

    const myCities = [];
    for (const c of Object.values(st.cities)) {
      if (c.owner === histFid) {
        c.owner = "player_faction";
        myCities.push(c);
      }
    }

    // Historical faction is transferred to the player; ensure the lord's name/capital reflect the active 196 snapshot.
    const playersHistoricalFaction = histFid;
    if (playersHistoricalFaction === "ton_kien") st.factions.player_faction.name = "Tôn Sách";
    const capId = srcFac.capital && st.cities[srcFac.capital]?.owner === "player_faction" ? srcFac.capital : myCities[0]?.id || "lac_duong";
    st.factions.player_faction.capital = capId;
    if (st.cities[capId]?.governorId === ruler.id) st.cities[capId].governorId = null;
    st.playerId = ruler.id;
    st.playerFactionId = "player_faction";
    st.stage = "warlord";
    st.playerLoc = capId;
    ruler.faction = "player_faction";
    ruler.cityId = capId;
    ruler.province = st.cities[capId]?.province || ruler.province;

    for (const ch of Object.values(st.characters)) {
      if (ch.faction === histFid) {
        ch.faction = "player_faction";
        ch.loyalty = Math.max(88, ch.loyalty || 88);
      }
      if (ch.historicalFaction === histFid) {
        ch.historicalFaction = "player_faction";
      }
    }

    st.resources.prestige = histFid === "dong_trac" || histFid === "vien_thieu" ? 320 : 210;
    st.resources.techPoints = 45;
    st.resources.personalUnits = { infantry: 0, cavalry: 0, archer: 0, navy: 0, siege: 0 };
    st.resources.inventory = ["kim_sang_duoc"];

    this.updatePlayerTitle();
    if (histFid === "dong_trac") {
      ruler.courtTitle = "Thái Sư Tướng Quốc";
    }
    this.addChronicle(
      "world",
      `👑 Mùa Xuân năm ${GAME_START_YEAR}: Chúa công ${ruler.name} (tự ${ruler.courtesy}) thống lĩnh thế lực ${st.factions.player_faction.name} tại ${st.cities[capId]?.name} (${myCities.length} thành), mưu đồ đại nghiệp thống nhất 13 Châu!`
    );
    return true;
  },

  /* ---------------- BẢNG XẾP HẠNG THIÊN HẠ BÁ ĐỒ & CẢNH BÁO QUÂN CƠ ---------------- */
  getRealmPowerRankings() {
    if (!this.state) return [];
    const totalMapCities = Math.max(1, Object.keys(this.state.cities).length);
    const list = [];

    for (const f of Object.values(this.state.factions)) {
      if (!f.alive) continue;
      const fCities = Object.values(this.state.cities).filter((c) => c.owner === f.id);
      if (fCities.length === 0) continue;

      let totalTroops = 0;
      let totalPop = 0;
      for (const c of fCities) {
        totalTroops += this.getTotalUnits(c.units);
        totalPop += c.population || 0;
      }

      const generalsCount = Object.values(this.state.characters).filter(
        (ch) => ch.alive && ch.appeared && ch.faction === f.id && this.getAge(ch) >= 16
      ).length;
      const provsCount = f.id === "han_trieu" ? 0 : this.getControlledProvinces(f.id).length;
      const ruler = f.rulerId ? this.getChar(f.rulerId) : null;
      const hasSeal =
        f.id === "player_faction"
          ? this.playerHasImperialSeal()
          : this.state.imperialSealOwnerFaction === f.id || ruler?.equipped?.book === "ngoc_ty";

      const powerScore = Math.round(
        fCities.length * 1400 +
          provsCount * 3500 +
          totalTroops * 0.42 +
          generalsCount * 650 +
          (f.gold || 0) * 0.06 +
          (f.food || 0) * 0.02 +
          (hasSeal ? 5000 : 0)
      );

      list.push({
        id: f.id,
        name: f.name,
        banner: f.banner,
        color: f.color,
        textColor: f.textColor,
        isPlayer: f.id === "player_faction",
        isHanRemnant: f.id === "han_trieu",
        rulerId: ruler?.id || null,
        rulerName: ruler ? ruler.name : "Thái thú địa phương",
        imperialTitle: f.imperialTitle || "Chư Hầu",
        capitalId: (this.state.cities[f.capital] ? f.capital : fCities[0]?.id) || null,
        capitalName: this.state.cities[f.capital]?.name || fCities[0]?.name || "-",
        citiesCount: fCities.length,
        mapSharePct: Number(((fCities.length / totalMapCities) * 100).toFixed(1)),
        provsCount,
        totalTroops,
        totalPop,
        generalsCount,
        gold: Math.round(f.gold || 0),
        food: Math.round(f.food || 0),
        hasSeal,
        powerScore
      });
    }

    list.sort((a, b) => (a.isHanRemnant !== b.isHanRemnant ? (a.isHanRemnant ? 1 : -1) : b.powerScore - a.powerScore));
    list.forEach((item, idx) => {
      item.rank = idx + 1;
    });
    return list;
  },

  getStrategicAlerts() {
    const st = this.state;
    if (!st || st.playerFactionId !== "player_faction") return [];
    const alerts = [];
    const myCities = this.getPlayerCities();
    if (myCities.length === 0) return alerts;

    if (this.canProclaimEmperor()) {
      alerts.push({ id: "emperor", tone: "imperial", tab: "court", label: "🐉 Đủ điều kiện Đăng Cơ Hoàng Đế!" });
    } else if (this.canProclaimKing()) {
      alerts.push({ id: "king", tone: "gold", tab: "court", label: "👑 Đủ điều kiện Xưng Vương!" });
    }

    const eco = this.getEconomySummary();
    const curFood = this.getActiveFood();
    if (eco.netFood < 0 && curFood < Math.abs(eco.netFood) * 3) {
      alerts.push({
        id: "food_low",
        tone: "crimson",
        tab: "governance",
        label: `🚨 Lương thảo chỉ đủ <3 tháng (${this.fmtFood(curFood)}) — vào Thường Bình Thương!`
      });
    }

    const unrest = myCities.filter((c) => (c.publicOrder || 0) < 38);
    if (unrest.length > 0) {
      alerts.push({
        id: "unrest",
        tone: "crimson",
        tab: "governance",
        cityId: unrest[0].id,
        label: `⚠️ ${unrest.length} thành Dân tâm thấp (${unrest[0].name} ${unrest[0].publicOrder}%)`
      });
    }

    const frontlineNoGov = myCities.filter(
      (c) => !c.governorId && c.links.some((nid) => st.cities[nid] && st.cities[nid].owner !== "player_faction")
    );
    const freeGens = this.getPlayerGenerals().filter(
      (g) => !myCities.some((mc) => mc.governorId === g.id || mc.viceGovernorId === g.id)
    );
    if (frontlineNoGov.length > 0 && freeGens.length > 0) {
      alerts.push({
        id: "no_gov",
        tone: "gold",
        tab: "governance",
        cityId: frontlineNoGov[0].id,
        label: `🏛️ ${frontlineNoGov.length} thành tiền tuyến khuyết Thái thú`
      });
    }

    const canResearch = TECH_TREE_DATA.some(
      (t) => !st.unlockedTechs.includes(t.id) && (!t.req || st.unlockedTechs.includes(t.req)) && st.resources.techPoints >= t.cost
    );
    if (canResearch) {
      alerts.push({
        id: "tech_ready",
        tone: "jade",
        tab: "tech",
        label: `🔬 Đủ điểm ban hành Quốc sách Khoa kỹ (${st.resources.techPoints} điểm)`
      });
    }

    return alerts;
  },

  /* ---------------- QUY ĐỔI ĐƠN VỊ CỔ PHONG (10.000 = 1 VẠN) ---------------- */
  formatVan(num, unit = "") {
    const n = Math.round(Number(num) || 0);
    const sign = n < 0 ? "-" : "";
    const abs = Math.abs(n);
    if (abs >= 10000) {
      const v = abs / 10000;
      const vStr = (v >= 100 ? Math.round(v).toString() : parseFloat(v.toFixed(2)).toString()).replace(".", ",");
      return `${sign}${vStr} vạn${unit ? " " + unit : ""}`;
    }
    return `${sign}${abs.toLocaleString("vi-VN")}${unit ? " " + unit : ""}`;
  },
  fmtGold(num) {
    return this.formatVan(num, "lượng");
  },
  fmtFood(num) {
    return this.formatVan(num, "thạch");
  },
  fmtTroops(num) {
    return this.formatVan(num, "quân");
  },
  fmtPop(num) {
    return this.formatVan(num, "dân");
  }
};
