/* Historical opening snapshot: early 196 CE (Jian'an 1), before later 196 developments. */
const SCENARIO_196 = {
  year: 196,
  month: 1,
  // Hand-off / death / displacement before this snapshot. They are not playable as current rulers.
  retiredFactions: ["dong_trac", "han_phuc", "khong_dung", "dao_khiem", "luu_yen", "luu_do"],
  rulers: {
    tao_thao: { cityId: "hua_xuong", capital: "hua_xuong" },
    luu_bi: { cityId: "tieu_bai", capital: "tieu_bai" },
    ton_kien: { cityId: "kien_nghiep", capital: "kien_nghiep", rulerId: "ton_sach", name: "Tôn Sách" },
    vien_thieu: { cityId: "nam_pi", capital: "nam_pi" },
    vien_thuat: { cityId: "nam_duong", capital: "nam_duong" },
    luu_bieu: { cityId: "tuong_duong", capital: "tuong_duong" },
    ma_dang: { cityId: "vu_uy", capital: "vu_uy" },
    cong_ton_toan: { cityId: "bac_binh", capital: "bac_binh" },
    truong_lo: { cityId: "han_trung", capital: "han_trung" },
    si_nhiep: { cityId: "long_bien", capital: "long_bien" }
  },
  cityOwners: {
    // Cao Cao controls the imperial court from Xu; the imperial household has just been moved from Luoyang.
    hua_xuong: "tao_thao", tran_luu: "tao_thao", tieu_quan: "tao_thao", quan_do: "tao_thao",
    lac_duong: "han_trieu", truong_an: "han_trieu",
    // Xu Province starts under Liu Bei; Lü Bu's takeover is resolved by the September 196 event.
    ha_bi: "luu_bi", tieu_bai: "luu_bi",
    // Yuan Shao has absorbed Han Fu's Ji Province; Gongsun Zan remains a northern rival.
    nam_pi: "vien_thieu", nghiep_thanh: "vien_thieu", tin_do: "vien_thieu", cu_loc: "vien_thieu",
    thanh_ha: "vien_thieu", ha_gian: "vien_thieu", trung_son: "vien_thieu", thuong_son: "vien_thieu",
    trieu_quoc: "vien_thieu", gioi_kieu: "vien_thieu", o_sao: "vien_thieu",
    bac_binh: "cong_ton_toan", ngu_duong: "cong_ton_toan", lieu_tay: "cong_ton_toan",
    // Yuan Shu is centered on Nanyang / Huainan; Sun Ce is consolidating Jiangdong.
    nam_duong: "vien_thuat", nhu_nam: "vien_thuat", tho_xuan: "vien_thuat", nhu_am: "vien_thuat",
    kien_nghiep: "ton_kien", dan_duong: "ton_kien", ngo_quan: "ton_kien", coi_ke: "ton_kien",
    // Strong regional governments remain active.
    tuong_duong: "luu_bieu", giang_lang: "luu_bieu", giang_ha: "luu_bieu", truong_sa: "luu_bieu",
    thanh_do: "han_trieu", han_trung: "truong_lo", vu_uy: "ma_dang", long_bien: "si_nhiep"
  },
  armyScale: {
    tao_thao: 1.12, luu_bi: 0.55, lu_bu: 1.0, ton_kien: 0.95,
    vien_thieu: 1.18, vien_thuat: 1.05, luu_bieu: 1.1, ma_dang: 1.06,
    cong_ton_toan: 0.92, truong_lo: 0.9, si_nhiep: 0.95, han_trieu: 0.58
  }
};

function applyScenario196(state) {
  if (!state || state.year !== SCENARIO_196.year) return state;
  const retired = new Set(SCENARIO_196.retiredFactions);
  for (const factionId of retired) {
    const faction = state.factions[factionId];
    if (faction) faction.alive = false;
  }
  // Former regional rulers no longer hold sovereign states at this snapshot.
  for (const factionId of retired) {
    const rulerId = state.factions[factionId]?.rulerId;
    const ruler = rulerId ? state.characters[rulerId] : null;
    if (ruler) {
      ruler.alive = false;
      ruler.faction = null;
      ruler.deathYear = factionId === "dong_trac" ? 192 : 196;
      ruler.deathCause = "Thế lực đã tan rã trước cục diện Kiến An";
    }
  }
  for (const city of Object.values(state.cities)) {
    if (retired.has(city.owner)) city.owner = "han_trieu";
  }

  const sun = state.factions.ton_kien;
  if (sun) {
    sun.name = "Tôn Sách";
    sun.rulerId = "ton_sach";
    sun.capital = "kien_nghiep";
    sun.alive = true;
  }
  if (state.characters.ton_kien) {
    const character = state.characters.ton_kien;
    character.alive = false;
    character.faction = null;
    character.deathYear = 191;
    character.deathCause = "Tử trận tại Tương Dương năm 191";
  }

  // Transfer the listed cities, then reconcile their living factions and rulers.
  for (const [cityId, ownerId] of Object.entries(SCENARIO_196.cityOwners)) {
    const city = state.cities[cityId];
    if (city) city.owner = ownerId;
  }

  for (const [factionId, setup] of Object.entries(SCENARIO_196.rulers)) {
    const faction = state.factions[factionId];
    const capital = state.cities[setup.capital];
    if (!faction || !capital) continue;
    faction.name = setup.name || faction.name;
    faction.rulerId = setup.rulerId || faction.rulerId;
    faction.capital = setup.capital;
    faction.alive = true;
    capital.owner = factionId;
    const ruler = faction.rulerId ? state.characters[faction.rulerId] : null;
    if (ruler) {
      ruler.alive = true;
      ruler.appeared = true;
      ruler.faction = factionId;
      ruler.cityId = setup.cityId;
      ruler.province = state.cities[setup.cityId]?.province || ruler.province;
      capital.governorId = ruler.id;
    }
  }

  // The start date precedes Lü Bu's Xiapi takeover. Keep him as a reserve faction for the September event.
  const luBu = state.factions.lu_bu || {
    id: "lu_bu", name: "Lữ Bố", banner: "LỮ", color: "#a21caf", textColor: "#fdf4ff",
    rulerId: "lu_bo", capital: "ha_bi", alive: false, gold: 3600, food: 6200,
    relations: {}, allies: {}, imperialTitle: "Chư Hầu", eraName: "Kiến An"
  };
  const pendingIds = new Set(Object.keys(state.factions).concat("lu_bu"));
  for (const faction of Object.values(state.factions)) {
    if (!faction.relations) faction.relations = {};
    if (!faction.allies) faction.allies = {};
    for (const id of pendingIds) {
      if (id !== faction.id && faction.relations[id] === undefined) faction.relations[id] = -15;
    }
  }
  luBu.relations ||= {};
  luBu.allies ||= {};
  for (const id of pendingIds) if (id !== "lu_bu" && luBu.relations[id] === undefined) luBu.relations[id] = -15;
  state.factions.lu_bu = luBu;
  luBu.alive = false;
  if (state.characters.lu_bo) {
    state.characters.lu_bo.faction = "lu_bu";
    state.characters.lu_bo.historicalFaction = "lu_bu";
  }

  for (const faction of Object.values(state.factions)) {
    if (!faction) continue;
    const ownedCities = Object.values(state.cities).filter((city) => city.owner === faction.id);
    faction.alive = faction.id === "han_trieu" ? ownedCities.length > 0 : (!retired.has(faction.id) && ownedCities.length > 0);
  }

  // Scale troops once, after ownership has been finalized.
  for (const city of Object.values(state.cities)) {
    const scale = SCENARIO_196.armyScale[city.owner] || 1;
    for (const unitType of Object.keys(UNIT_TYPES)) {
      city.units[unitType] = Math.max(0, Math.round((city.units[unitType] || 0) * scale));
    }
    city.publicOrder = Math.max(28, Math.min(84, city.publicOrder + (city.owner === "han_trieu" ? -8 : 2)));
    city.security = Math.max(35, Math.min(90, city.security + (city.owner === "han_trieu" ? -5 : 2)));
  }

  // Seed relations for the dynamically-added Lü Bu faction and Sun Ce's succession.
  for (const faction of Object.values(state.factions)) {
    if (!faction?.relations) faction.relations = {};
    if (!faction?.allies) faction.allies = {};
    for (const other of Object.values(state.factions)) {
      if (other && other.id !== faction.id && faction.relations[other.id] === undefined) faction.relations[other.id] = -15;
    }
  }
  state.factions.lu_bu.relations.luu_bi = -60;
  state.factions.luu_bi.relations.lu_bu = -60;
  state.factions.lu_bu.relations.tao_thao = -35;
  state.factions.tao_thao.relations.lu_bu = -35;
  state.factions.lu_bu.alive = false;
  state.imperialCourtFaction = "han_trieu";
  state.imperialCapitalCityId = "lac_duong";
  state.imperialSealOwnerFaction = "ton_kien";
  const sealRuler = state.characters.ton_sach;
  if (sealRuler?.equipped && !sealRuler.equipped.book) sealRuler.equipped.book = "ngoc_ty";
  return state;
}
