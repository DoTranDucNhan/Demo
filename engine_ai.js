/* Tam Quốc Đế Vương — engine_ai.js: mở rộng GameEngine
   Sinh nở, Tuổi tác năm mới, AI Chư hầu, Sự kiện lịch sử & Lưu/Tải */

Object.assign(GameEngine, {
  deliverChildForMother(mother) {
    if (!mother || !mother.alive) return null;
    const p = this.getPlayer();
    const father = this.getChar(mother.pregnantFatherId) || p;
    const childGender = Math.random() < 0.54 ? "M" : "F";
    const surname = father?.surname || father?.name?.split(" ")[0] || "Lý";
    const given = this.pick(childGender === "M" ? NAME_POOL.maleGiven : NAME_POOL.femaleGiven);
    const courtesy = this.pick(childGender === "M" ? NAME_POOL.maleCourtesy : NAME_POOL.femaleCourtesy);
    const cid = `child_${this.state.year}_${Math.random().toString(36).slice(2, 6)}`;

    const geneBonus = Number(mother.pregnantGeneBonus) || 0;
    const avgStat = (k) => Math.round(((father?.[k] || 70) + (mother?.[k] || 70)) * 0.44 + this.randInt(5, 16) + geneBonus);
    const legChance = geneBonus >= 6 ? 0.52 : 0.3;
    const quality = Math.random() < legChance ? "legendary" : Math.random() < 0.78 ? "epic" : "rare";

    this.state.characters[cid] = {
      id: cid,
      name: `${surname} ${given}`,
      surname,
      courtesy,
      gender: childGender,
      role: childGender === "M" ? "war" : "scholar",
      birthYear: this.state.year,
      appearYear: this.state.year,
      lifespan: this.randInt(65, 80),
      appeared: true,
      alive: true,
      deathYear: null,
      deathCause: null,
      province: p?.province || mother.province,
      cityId: p?.cityId || mother.cityId,
      faction: this.state.playerFactionId || "player_retinue",
      isPrisonerOf: null,
      quality,
      difficulty: 1,
      visitCount: 0,
      intimacy: 100,
      war: this.clamp(avgStat("war"), 38, 96),
      int: this.clamp(avgStat("int"), 38, 96),
      pol: this.clamp(avgStat("pol"), 38, 96),
      lead: this.clamp(avgStat("lead"), 38, 96),
      cha: this.clamp(avgStat("cha"), 48, 97),
      loyalty: 100,
      health: 100,
      wounded: false,
      equipped: { weapon: null, horse: null, book: null },
      skill: { ...(father?.skill || { name: "Long Phượng Kỳ Tài", desc: "Hậu duệ thế gia văn võ song toàn." }) },
      bio: `${childGender === "M" ? "Công tử" : "Ái nữ"} của ${father?.name || "Chúa công"} và ${mother.name}, sinh năm ${this.state.year}.`,
      courtTitle: childGender === "M" ? "Thế Tử" : "Quận Chúa",
      fatherId: father?.id || null,
      motherId: mother.id,
      spouses: [],
      consortRank: null,
      children: [],
      swornIds: [],
      mentorId: null,
      pregnantMonths: 0,
      pregnantFatherId: null,
      pregnantGeneBonus: 0
    };

    if (father && !father.children.includes(cid)) father.children.push(cid);
    if (!mother.children.includes(cid)) mother.children.push(cid);
    mother.pregnantMonths = 0;
    mother.pregnantFatherId = null;
    mother.pregnantGeneBonus = 0;

    this.addChronicle(
      "hero",
      `👶 Lân nhi giáng thế! ${mother.name} hạ sinh ${childGender === "M" ? "quý tử" : "ái nữ"} đặt tên là ${surname} ${given} (Tư chất ${quality === "legendary" ? "Huyền Thoại" : quality === "epic" ? "Kỳ Tài" : "Tinh Anh"})!`
    );
    return this.state.characters[cid];
  },

  tickFamilyBirths() {
    for (const ch of Object.values(this.state.characters)) {
      if (!ch.alive || !ch.pregnantMonths || ch.pregnantMonths <= 0) continue;
      ch.pregnantMonths -= 1;
      if (ch.pregnantMonths <= 0) {
        this.deliverChildForMother(ch);
      }
    }
  },

  tickNewYearAgingAndSpawns() {
    const curYear = this.state.year;
    const p = this.getPlayer();
    const tech = this.getTechBonuses();

    // 0. Quyết toán Ngân Khố & Lương Thảo Thường Niên (theo số dân & số binh)
    if (this.state.playerFactionId === "player_faction" && this.getPlayerCities().length > 0) {
      const eco = this.getEconomySummary();
      this.addChronicle(
        "world",
        `📊 Quyết toán năm ${curYear}: Toàn cõi có ${this.fmtPop(eco.totalPop)} & ${this.fmtTroops(eco.totalTroops)} — dự chi thường niên ${this.fmtGold(eco.annualGoldOut)}/năm & ${this.fmtFood(eco.annualFoodOut)}/năm.`
      );
    }

    // 1. Tướng lịch sử tới năm xuất thế
    for (const ch of Object.values(this.state.characters)) {
      if (!ch.appeared && ch.alive && ch.appearYear <= curYear) {
        ch.appeared = true;
        // Nếu phe lịch sử của họ còn sống (và không phải phe người chơi đang cạnh tranh trực tiếp với tướng tại dã)
        if (ch.historicalFaction && this.state.factions[ch.historicalFaction]?.alive) {
          ch.faction = ch.historicalFaction;
          const cap = this.state.factions[ch.historicalFaction].capital;
          if (cap && this.state.cities[cap]?.owner === ch.historicalFaction) {
            ch.cityId = cap;
          }
        } else {
          ch.faction = null; // Xuất hiện Tại Dã ở quê hương!
        }
        if (ch.quality === "legendary" || ch.quality === "epic") {
          const provName = this.getProvinceMeta(ch.province).name;
          const statusTxt = ch.faction ? `đầu quân cho ${this.state.factions[ch.faction].name}` : `ẩn cư tại ${provName}`;
          this.addChronicle("hero", `🌟 Danh nhân xuất thế: ${ch.name} (tự ${ch.courtesy}) đã xuất hiện, hiện ${statusTxt}!`);
        }
      }
    }

    // Bổ sung nhân tài trẻ nếu thế giới bước qua năm 225+ để thế hệ thứ 2, thứ 3 luôn dồi dào tướng lĩnh
    if (curYear >= 215 && curYear % 4 === 0) {
      this.seedLocalOfficers(4);
    }

    // 2. Thầy dạy kèm con cái (< 16 tuổi) & Lễ trưởng thành (16 tuổi)
    for (const cid of p?.children || []) {
      const child = this.getChar(cid);
      if (!child || !child.alive) continue;
      const age = this.getAge(child);
      if (age < 16 && child.mentorId) {
        const mentor = this.getChar(child.mentorId);
        if (mentor && mentor.alive) {
          const mEff = this.getEffectiveStats(mentor);
          const mult = 1 + tech.childExp;
          if (mEff.war >= 80) child.war = Math.min(99, child.war + Math.round(3 * mult));
          if (mEff.int >= 80) child.int = Math.min(99, child.int + Math.round(3 * mult));
          if (mEff.pol >= 80) child.pol = Math.min(99, child.pol + Math.round(3 * mult));
          if (mEff.lead >= 80) child.lead = Math.min(99, child.lead + Math.round(2.5 * mult));
          child.cha = Math.min(99, child.cha + 1);
          if (age === 14 && mentor.skill) {
            child.skill = { ...mentor.skill };
          }
        }
      }
      if (age === 16) {
        child.faction = this.state.playerFactionId || "player_retinue";
        this.addChronicle(
          "hero",
          `🎓 Lễ Trưởng Thành: ${child.name} (tự ${child.courtesy}) tròn 16 tuổi, chính thức ra nhập triều chính/quân ngũ!`
        );
      }
    }

    // 3. Tuổi tác, Sức khỏe suy giảm & Sinh lão bệnh tử
    for (const ch of Object.values(this.state.characters)) {
      if (!ch.alive || !ch.appeared) continue;
      const age = this.getAge(ch);
      const effLife = this.getEffectiveStats(ch).lifespan;

      if (age >= effLife - 3) {
        ch.health = Math.max(5, ch.health - this.randInt(14, 28));
      } else if (ch.health < 100 && !ch.wounded) {
        ch.health = Math.min(100, ch.health + 8);
      }

      if (age > effLife || (ch.health <= 15 && age >= 45)) {
        const deathProb = age > effLife + 4 ? 0.72 : age > effLife ? 0.42 : 0.25;
        if (Math.random() < deathProb) {
          ch.alive = false;
          ch.deathYear = curYear;
          ch.deathCause = "Tuổi cao sức kiệt lâm bệnh qua đời";

          if (ch.id === this.state.playerId) {
            this.state.pendingInheritance = true;
            this.addChronicle("hero", `🕯️ Đại tinh vẫn lạc! ${ch.name} băng hà ở tuổi ${age}. Di chiếu truyền ngôi được mở ra!`);
          } else {
            this.cleanDeadCharReferences(ch.id);
            if (ch.faction === "player_faction" || ch.quality === "legendary") {
              this.addChronicle("hero", `🕯️ Thương tiếc: ${ch.name} (${ch.courtesy}) lâm bệnh qua đời, hưởng thọ ${age} tuổi.`);
            }
          }
        }
      }
    }

    // Làm mới kho hàng Thương nhân Tây Vực & Tự động lưu mỗi đầu năm
    this.refreshMerchantStock();
    this.assignMissingAIGovernors();
    if (typeof SaveManager !== "undefined") {
      SaveManager.saveSlot("auto");
    }
  },

  cleanDeadCharReferences(deadId) {
    for (const c of Object.values(this.state.cities)) {
      if (c.governorId === deadId) c.governorId = null;
      if (c.viceGovernorId === deadId) c.viceGovernorId = null;
    }
    for (const f of Object.values(this.state.factions)) {
      if (f.alive && f.rulerId === deadId && f.id !== "player_faction") {
        this.handleFactionSuccession(f, deadId);
      }
    }
  },

  /* ---------------- KẾ VỊ QUÂN CHỦ LỊCH SỬ (TÔN KIÊN -> TÔN SÁCH -> TÔN QUYỀN...) ---------------- */
  handleFactionSuccession(faction, deadId) {
    const SUCCESSION_CHAINS = {
      ton_kien: [
        { id: "ton_sach", factionName: "Tôn Sách", banner: "TÔN", title: "Tiểu Bá Vương" },
        { id: "ton_quyen", factionName: "Tôn Quyền", banner: "NGÔ", title: "Ngô Hầu" },
        { id: "ton_thuong_huong", factionName: "Đông Ngô", banner: "NGÔ", title: "Quận Chúa Nhiếp Chính" }
      ],
      tao_thao: [
        { id: "tao_phi", factionName: "Tào Phi", banner: "NGỤY", title: "Ngụy Vương" },
        { id: "tao_nhan", factionName: "Tào Ngụy", banner: "TÀO", title: "Đại Tướng Quân" },
        { id: "tu_ma_y", factionName: "Tư Mã Ý", banner: "TẤN", title: "Thái Phó Nhiếp Chính" },
        { id: "tu_ma_su", factionName: "Tư Mã Sư", banner: "TẤN", title: "Đại Tướng Quân" },
        { id: "tu_ma_chieu", factionName: "Tư Mã Chiêu", banner: "TẤN", title: "Tấn Công" }
      ],
      luu_bi: [
        { id: "gia_cat_luong", factionName: "Thục Hán", banner: "HÁN", title: "Thừa Tướng Nhiếp Chính" },
        { id: "khuong_duy", factionName: "Thục Hán", banner: "HÁN", title: "Đại Tướng Quân" }
      ],
      luu_yen: [{ id: "luu_chuong", factionName: "Lưu Chương", banner: "CHƯƠNG", title: "Ích Châu Mục" }],
      vien_thieu: [{ id: "vien_dam", factionName: "Viên Đàm", banner: "VIÊN", title: "Ký Châu Mục" }],
      luu_bieu: [{ id: "luu_ky", factionName: "Lưu Kỳ", banner: "LƯU", title: "Kinh Châu Thứ Sử" }],
      ma_dang: [
        { id: "ma_sieu", factionName: "Mã Siêu", banner: "MÃ", title: "Tây Lương Hầu" },
        { id: "ma_dai", factionName: "Tây Lương Mã Thị", banner: "MÃ", title: "Chinh Tây Tướng Quân" }
      ],
      dong_trac: [{ id: "lu_bo", factionName: "Lữ Bố", banner: "LỮ", title: "Ôn Hầu" }]
    };

    const oldName = faction.name;
    let chosen = null;
    let chosenMeta = null;

    // 1. Ưu tiên chuỗi kế vị lịch sử (nếu người kế vị còn sống & chưa đầu quân phe người chơi)
    const chain = SUCCESSION_CHAINS[faction.id] || [];
    for (const step of chain) {
      if (step.id === deadId) continue;
      const cand = this.getChar(step.id);
      if (!cand || !cand.alive || cand.isPrisonerOf) continue;
      if (cand.faction === "player_faction" || cand.faction === "player_retinue") continue;
      if (cand.faction && cand.faction !== faction.id && cand.faction !== null) continue;
      cand.appeared = true;
      cand.faction = faction.id;
      chosen = cand;
      chosenMeta = step;
      break;
    }

    // 2. Fallback: Con ruột hoặc đại tướng uy vọng cao nhất trong phe
    if (!chosen) {
      const heirs = Object.values(this.state.characters).filter(
        (ch) => ch.alive && ch.appeared && ch.faction === faction.id && ch.id !== deadId && !ch.isPrisonerOf
      );
      heirs.sort((a, b) => (a.fatherId === deadId ? -1 : 1) || b.lead + b.cha + b.war - (a.lead + a.cha + a.war));
      if (heirs[0]) {
        chosen = heirs[0];
        chosenMeta = {
          factionName: chosen.name,
          banner: (chosen.surname || chosen.name.split(" ")[0] || faction.banner).slice(0, 3).toUpperCase(),
          title: "Chúa Công"
        };
      }
    }

    if (chosen) {
      faction.rulerId = chosen.id;
      faction.name = chosenMeta.factionName || chosen.name;
      if (chosenMeta.banner) faction.banner = chosenMeta.banner;
      chosen.courtTitle = chosenMeta.title || "Chúa Công";
      chosen.loyalty = 100;
      const cap = this.getCity(faction.capital);
      if (cap && cap.owner === faction.id) {
        chosen.cityId = cap.id;
        cap.governorId = chosen.id;
      } else {
        const myFirst = Object.values(this.state.cities).find((c) => c.owner === faction.id);
        if (myFirst) {
          faction.capital = myFirst.id;
          chosen.cityId = myFirst.id;
          myFirst.governorId = chosen.id;
        }
      }
      this.addChronicle(
        "world",
        `👑 KẾ VỊ CHƯ HẦU: Sau khi quân chủ cũ qua đời, ${chosen.name} (${chosen.courtesy}) chính thức kế thừa thế lực ${oldName}, đổi hiệu cờ "${faction.name}" (${chosen.courtTitle})!`
      );
    }
  },

  /* ---------------- RÀ SOÁT TÍNH TOÀN VẸN THẾ LỰC & THÁI THÚ (CHỐNG NGƯỜI CHẾT / SAI PHE) ---------------- */
  sanitizeWorldIntegrity() {
    if (!this.state) return;
    // 0. Đồng bộ tọa độ địa lý thật (từ d3-geo projection) cho cả file save cũ
    if (typeof CITIES_DATA !== "undefined") {
      for (const def of CITIES_DATA) {
        const sc = this.state.cities[def.id];
        if (sc && Number.isFinite(def.x) && Number.isFinite(def.y)) {
          sc.x = def.x;
          sc.y = def.y;
          sc.lng = def.lng;
          sc.lat = def.lat;
        }
      }
    }
    // 1. Làm sạch governorId / viceGovernorId nếu đã mất, chưa xuất thế, hoặc khác phe chủ thành
    for (const c of Object.values(this.state.cities)) {
      if (c.governorId) {
        const g = this.getChar(c.governorId);
        const validOwn = g && g.alive && g.appeared && (g.faction === c.owner || (this.state.stage === "vassal" && this.state.governedCityId === c.id && g.id === this.state.playerId));
        if (!validOwn) c.governorId = null;
      }
      if (c.viceGovernorId) {
        const v = this.getChar(c.viceGovernorId);
        if (!v || !v.alive || !v.appeared || v.faction !== c.owner || c.viceGovernorId === c.governorId) {
          c.viceGovernorId = null;
        }
      }
    }
    // 2. Đảm bảo mọi phe AI sống đều có quân chủ còn sống và trấn thủ thủ đô
    for (const f of Object.values(this.state.factions)) {
      if (!f.alive || f.id === "player_faction" || f.id === "han_trieu") continue;
      const r = this.getChar(f.rulerId);
      if (!r || !r.alive || r.faction !== f.id) {
        this.handleFactionSuccession(f, f.rulerId);
      }
      const cap = this.getCity(f.capital);
      const rulerNow = this.getChar(f.rulerId);
      if (cap && cap.owner === f.id && rulerNow && rulerNow.alive && !cap.governorId) {
        cap.governorId = rulerNow.id;
        rulerNow.cityId = cap.id;
      }
    }
  },

  assignMissingAIGovernors() {
    for (const f of Object.values(this.state.factions)) {
      if (!f.alive || f.id === "player_faction") continue;
      const fChars = Object.values(this.state.characters).filter(
        (c) => c.alive && c.appeared && c.faction === f.id && !c.isPrisonerOf && this.getAge(c) >= 16
      );
      const used = new Set(
        Object.values(this.state.cities)
          .filter((c) => c.owner === f.id && c.governorId)
          .map((c) => c.governorId)
      );
      const avail = fChars.filter((c) => !used.has(c.id));
      for (const city of Object.values(this.state.cities)) {
        if (city.owner === f.id && !city.governorId && avail.length > 0) {
          const isFront = city.links.some((nid) => this.state.cities[nid] && this.state.cities[nid].owner !== f.id);
          avail.sort((a, b) => (isFront ? b.lead + b.war - (a.lead + a.war) : b.pol + b.int - (a.pol + a.int)));
          const g = avail.shift();
          city.governorId = g.id;
          g.cityId = city.id;
        }
      }
    }
  },

  /* ---------------- AI HÓA TOÀN DIỆN CÁC PHE CHƯ HẦU (NỘI CHÍNH, QUÂN SỰ, CHIÊU TƯỚNG, CHINH PHẠT) ---------------- */
  tickAIWarlords() {
    const aiFactions = Object.values(this.state.factions).filter((f) => f.alive && f.id !== "player_faction" && f.id !== "han_trieu");
    if (!Array.isArray(this.state.recentBattles)) this.state.recentBattles = [];
    const turnNow = this.getTurnIndex();

    const cavFactions = new Set(["ma_dang", "dong_trac", "cong_ton_toan"]);
    const navFactions = new Set(["ton_kien", "luu_bieu", "si_nhiep"]);

    for (const f of aiFactions) {
      const myCities = Object.values(this.state.cities).filter((c) => c.owner === f.id);
      if (myCities.length === 0) {
        this.checkFactionElimination(f.id);
        continue;
      }

      // Kiểm tra quân chủ AI còn sống hay không (phòng hờ trường hợp save cũ)
      const curRuler = this.getChar(f.rulerId);
      if (!curRuler || !curRuler.alive) {
        this.handleFactionSuccession(f, f.rulerId);
      }

      const frontline = myCities.filter((c) => c.links.some((nid) => this.state.cities[nid] && this.state.cities[nid].owner !== f.id));
      const rear = myCities.filter((c) => !frontline.includes(c));

      // 1. AI NỘI CHÍNH: Chỉnh thuế & Cứu tế chống bạo động + Nâng cấp tới 2 thành/tháng (tối đa cấp 9)
      for (const c of myCities) {
        if (c.publicOrder < 48) {
          c.taxRate = "low";
          if (f.food > 1000) {
            f.food -= 200;
            c.publicOrder = Math.min(100, c.publicOrder + 15);
          }
        } else if (c.publicOrder > 75 && f.gold < 900) {
          c.taxRate = "high";
        } else {
          c.taxRate = "normal";
        }
      }

      const maxUpgrades = myCities.length >= 4 ? 2 : 1;
      for (let u = 0; u < maxUpgrades; u++) {
        if (f.gold < 480) break;
        const upCity = this.pick(frontline.length && Math.random() < 0.65 ? frontline : myCities);
        const isFront = frontline.includes(upCity);
        let bOrder = isFront ? ["barracks", "wall", "forge", "farm", "market"] : ["farm", "market", "academy", "barracks", "wall"];
        if (f.food < 3500) bOrder = ["farm", "market", "barracks", "wall"];
        else if (f.gold < 1400) bOrder = ["market", "farm", "barracks", "wall"];

        let pickB = null;
        let minLv = 10;
        for (const bk of bOrder) {
          const lv = upCity.buildings[bk] || 1;
          if (lv < minLv && lv < 9) {
            minLv = lv;
            pickB = bk;
          }
        }
        if (pickB) {
          const cost = Math.round(BUILDINGS_META[pickB].baseCost * (1 + minLv * 0.48));
          if (f.gold >= cost + 220) {
            f.gold -= cost;
            upCity.buildings[pickB] = minLv + 1;
            if (pickB === "wall") {
              upCity.maxDefense += 95;
              upCity.defense = Math.min(upCity.maxDefense, upCity.defense + 95);
            }
          }
        }
      }

      // 2. AI CHIÊU MỘ DANH TƯỚNG TẠI DÃ TRONG VÙNG ẢNH HƯỞNG (chỉ tuyển tướng tại dã thực sự, không đụng chủ phe khác)
      if (f.gold > 550 && Math.random() < 0.38) {
        const myProvs = new Set(myCities.map((c) => c.province));
        const freeChars = Object.values(this.state.characters).filter(
          (ch) =>
            ch.id !== this.state.playerId &&
            ch.alive &&
            ch.appeared &&
            ch.faction === null &&
            !ch.isPrisonerOf &&
            !this.isFactionRuler(ch.id) &&
            myProvs.has(ch.province)
        );
        if (freeChars.length > 0) {
          freeChars.sort((a, b) => b.war + b.int + b.lead - (a.war + a.int + a.lead));
          const targetG = freeChars[0];
          const chance = targetG.quality === "legendary" ? 0.22 : targetG.quality === "epic" ? 0.38 : 0.65;
          if (Math.random() < chance) {
            f.gold -= 160;
            targetG.faction = f.id;
            targetG.loyalty = 86;
            targetG.cityId = myCities[0].id;
            if (targetG.quality === "legendary" || targetG.quality === "epic") {
              this.addChronicle("hero", `Tin thiên hạ: ${f.name} đã chiêu mộ được danh tướng ${targetG.name} (${targetG.courtesy})!`);
            }
          }
        }
      }

      // 3. AI TUYỂN QUÂN NHANH & QUY MÔ LỚN TẠI NHIỀU THÀNH CÙNG LÚC (tối đa 3 thành/tháng)
      const recruitPool = [...(frontline.length ? frontline : myCities)];
      recruitPool.sort((a, b) => this.getTotalUnits(a.units) - this.getTotalUnits(b.units));
      const maxRecruitCities = Math.min(3, Math.max(1, Math.ceil(myCities.length / 2)));
      for (let rIdx = 0; rIdx < maxRecruitCities && rIdx < recruitPool.length; rIdx++) {
        if (f.gold < 420 || f.food < 1200) break;
        const recruitTarget = recruitPool[rIdx];
        const cap = 11000 + (4 - recruitTarget.tier) * 3500 + (recruitTarget.buildings.barracks || 1) * 1800;
        const curTroops = this.getTotalUnits(recruitTarget.units);
        if (curTroops < cap) {
          const maxByBarracks = 520 + (recruitTarget.buildings.barracks || 1) * 140;
          const batch = Math.min(maxByBarracks, 1250, Math.floor((f.gold - 260) / 0.85), cap - curTroops);
          if (batch >= 200) {
            if (cavFactions.has(f.id)) {
              recruitTarget.units.cavalry += Math.round(batch * 0.44);
              recruitTarget.units.infantry += Math.round(batch * 0.32);
              recruitTarget.units.archer += Math.round(batch * 0.18);
              recruitTarget.units.siege += Math.round(batch * 0.06);
            } else if (navFactions.has(f.id) && recruitTarget.isNaval) {
              recruitTarget.units.navy += Math.round(batch * 0.42);
              recruitTarget.units.archer += Math.round(batch * 0.30);
              recruitTarget.units.infantry += Math.round(batch * 0.22);
              recruitTarget.units.siege += Math.round(batch * 0.06);
            } else {
              recruitTarget.units.infantry += Math.round(batch * 0.42);
              recruitTarget.units.archer += Math.round(batch * 0.26);
              recruitTarget.units.cavalry += Math.round(batch * 0.22);
              recruitTarget.units.siege += Math.round(batch * 0.10);
            }
            f.gold -= Math.round(batch * 0.58);
            f.food -= Math.round(batch * 0.28);
          }
        }
      }

      // 4. AI GOM BINH CHIẾN LƯỢC (HẬU PHƯƠNG -> TIỀN TUYẾN & TẬP KẾT ĐẠI QUÂN)
      if (rear.length > 0 && frontline.length > 0) {
        for (const donor of rear) {
          const donorTotal = this.getTotalUnits(donor.units);
          if (donorTotal <= 1800) continue;
          // Ưu tiên tiếp viện cho thành tiền tuyến mỏng quân hoặc đang giáp ranh địch mạnh
          frontline.sort((a, b) => this.getTotalUnits(a.units) - this.getTotalUnits(b.units));
          const needy = frontline[0];
          const sendRatio = Math.min(0.45, (donorTotal - 1200) / donorTotal);
          if (sendRatio <= 0.08) continue;
          for (const k of Object.keys(UNIT_TYPES)) {
            const send = Math.floor((donor.units[k] || 0) * sendRatio);
            donor.units[k] -= send;
            needy.units[k] = (needy.units[k] || 0) + send;
          }
        }
      }

      // Gom binh tập kết giữa các thành tiền tuyến để tạo mũi nhọn đột phá
      if (frontline.length >= 2 && Math.random() < 0.65) {
        const sortedFront = [...frontline].sort((a, b) => this.getTotalUnits(b.units) - this.getTotalUnits(a.units));
        const spearhead = sortedFront[0];
        const support = sortedFront.find((c) => c.id !== spearhead.id && c.links.includes(spearhead.id) && this.getTotalUnits(c.units) > 3500);
        if (support && this.getTotalUnits(spearhead.units) < 22000) {
          for (const k of Object.keys(UNIT_TYPES)) {
            const send = Math.floor((support.units[k] || 0) * 0.28);
            support.units[k] -= send;
            spearhead.units[k] = (spearhead.units[k] || 0) + send;
          }
        }
      }

      // 5. AI LỚN TỰ XƯNG VƯƠNG KHI KIỂM SOÁT >= 3 CHÂU TRỌN VẸN
      if (!f.aiProclaimedKing && this.getControlledProvinces(f.id).length >= 3) {
        f.aiProclaimedKing = true;
        f.imperialTitle = `${f.banner} Vương`;
        this.addChronicle("world", `👑 CHƯ HẦU XƯNG VƯƠNG: Thế lực ${f.name} chiếm trọn 3 Châu, lập đàn xưng "${f.imperialTitle}"!`);
      }
    }

    // Tự động phân công Thái thú cho các thành AI mới chiếm hoặc khuyết chức
    this.assignMissingAIGovernors();

    // 6. AI CHIẾN LƯỢC HỢP BINH TẤN CÔNG & MỞ RỘNG LÃNH THỔ (tối đa 3 chiến dịch AI/tháng)
    const maxCampaigns = Math.random() < 0.6 ? 3 : 2;
    let launched = 0;
    const shuffled = [...aiFactions].sort(() => Math.random() - 0.5);

    for (const attackerFac of shuffled) {
      if (launched >= maxCampaigns) break;
      if (attackerFac.food < 1000) continue;

      const atkCities = Object.values(this.state.cities).filter(
        (c) => c.owner === attackerFac.id && this.getTotalUnits(c.units) >= 2800
      );
      if (atkCities.length === 0) continue;

      let bestPlan = null;
      for (const src of atkCities) {
        // Tính tổng binh lực có thể huy động: thành xuất phát + hợp binh từ tối đa 2 thành đồng phe kề cạnh
        const rallySources = src.links
          .map((lid) => this.state.cities[lid])
          .filter((lc) => lc && lc.owner === attackerFac.id && this.getTotalUnits(lc.units) >= 2600)
          .slice(0, 2);
        const rallyBonus = rallySources.reduce((s, rc) => s + Math.floor(this.getTotalUnits(rc.units) * 0.3), 0);
        const strikeTroops = Math.floor(this.getTotalUnits(src.units) * 0.68) + rallyBonus;

        for (const nid of src.links) {
          const dst = this.state.cities[nid];
          if (!dst || dst.owner === attackerFac.id) continue;
          const allyUntil = attackerFac.allies?.[dst.owner] || 0;
          if (allyUntil > turnNow) continue;

          const dstTroops = this.getTotalUnits(dst.units);
          const ratio = strikeTroops / Math.max(800, dstTroops + dst.defense * 1.25);
          if (ratio >= 0.88 && (!bestPlan || ratio > bestPlan.ratio)) {
            bestPlan = { src, dst, ratio, rallySources };
          }
        }
      }

      if (!bestPlan) continue;
      const { src: srcCity, dst: dstCity, rallySources } = bestPlan;

      // Hàm trích quân hợp binh từ thành chính + các thành kề cạnh
      const assembleStrikeUnits = (mainRatio) => {
        const sendUnits = {};
        for (const k of Object.keys(UNIT_TYPES)) {
          sendUnits[k] = Math.floor((srcCity.units[k] || 0) * mainRatio);
          srcCity.units[k] -= sendUnits[k];
        }
        for (const rc of rallySources) {
          for (const k of Object.keys(UNIT_TYPES)) {
            const add = Math.floor((rc.units[k] || 0) * 0.3);
            rc.units[k] -= add;
            sendUnits[k] = (sendUnits[k] || 0) + add;
          }
        }
        return sendUnits;
      };

      // Nếu mục tiêu là thành người chơi -> mở trận thủ thành thực sự (tôn trọng hòa ước & an toàn giai đoạn đầu 189–190)
      if (dstCity.owner === "player_faction") {
        if (this.state.year < 191 || this.state.activeBattle || Math.random() > 0.38) continue;
        const sendUnits = assembleStrikeUnits(0.65);
        const aiChars = Object.values(this.state.characters).filter((c) => c.alive && c.appeared && c.faction === attackerFac.id);
        aiChars.sort((a, b) => b.lead + b.war - (a.lead + a.war));
        this.state.recentBattles.push({ fromId: srcCity.id, toId: dstCity.id, color: attackerFac.color, turn: turnNow });
        if (rallySources.length > 0) {
          this.addChronicle(
            "war",
            `🔥 ${attackerFac.name} hợp binh từ ${srcCity.name} và ${rallySources.map((r) => r.name).join(", ")} ồ ạt tiến đánh ${dstCity.name}!`
          );
        }
        this.createBattleInstance({
          mode: "defense",
          fromCityId: srcCity.id,
          targetCityId: dstCity.id,
          commanderId: aiChars[0]?.id || attackerFac.rulerId,
          viceId: aiChars[1]?.id || null,
          atkUnits: sendUnits,
          playerIsDefender: true,
          aiFactionId: attackerFac.id
        });
        launched++;
        break;
      }

      // AI vs AI: mô phỏng trận chiến thực tế có hợp binh, chỉ số tướng, tổn thất & đổi chủ thành
      launched++;
      this.state.recentBattles.push({ fromId: srcCity.id, toId: dstCity.id, color: attackerFac.color, turn: turnNow });
      const atkGov = this.getChar(srcCity.governorId) || this.getChar(attackerFac.rulerId);
      const defGov = this.getChar(dstCity.governorId);
      const atkLead = atkGov ? this.getEffectiveStats(atkGov).lead : 68;
      const defLead = defGov ? this.getEffectiveStats(defGov).lead : 62;

      const strikeUnits = assembleStrikeUnits(0.64);
      const strikeTotal = this.getTotalUnits(strikeUnits);
      const atkForce = strikeTotal * (0.86 + atkLead / 175);
      const defForce = (this.getTotalUnits(dstCity.units) + dstCity.defense * 1.35) * (0.85 + defLead / 180);
      attackerFac.food = Math.max(0, attackerFac.food - Math.round(350 + strikeTotal * 0.08));

      if (atkForce * (0.9 + Math.random() * 0.26) >= defForce) {
        const oldOwner = dstCity.owner;
        for (const k of Object.keys(UNIT_TYPES)) {
          dstCity.units[k] = Math.max(80, Math.floor((strikeUnits[k] || 0) * 0.74));
        }
        dstCity.owner = attackerFac.id;
        dstCity.defense = Math.max(180, Math.round(dstCity.maxDefense * 0.55));
        dstCity.governorId = null;
        dstCity.viceGovernorId = null;
        const rallyTag = rallySources.length > 0 ? ` (hợp binh ${rallySources.length + 1} thành)` : "";
        this.addChronicle("war", `Chiến báo chư hầu: Quân ${attackerFac.name} từ ${srcCity.name}${rallyTag} đánh chiếm thành ${dstCity.name}!`);
        this.checkFactionElimination(oldOwner, attackerFac.id);
      } else {
        // Công thành bất thành -> tàn quân rút về thành xuất phát, cả hai bên chịu tổn thất
        for (const k of Object.keys(UNIT_TYPES)) {
          srcCity.units[k] = (srcCity.units[k] || 0) + Math.floor((strikeUnits[k] || 0) * 0.65);
        }
        this.applyUnitCasualties(dstCity.units, Math.round(this.getTotalUnits(dstCity.units) * 0.22));
        dstCity.defense = Math.max(120, dstCity.defense - 180);
      }
    }
  },

  /* ---------------- SỰ KIỆN LỊCH SỬ & TẤU CHƯƠNG ---------------- */
  checkHistoricalAndRandomEvents() {
    // 1. Sự kiện lịch sử cố định theo mốc Năm - Tháng
    for (const ev of HISTORICAL_EVENTS_DATA) {
      if (
        !this.state.triggeredEvents.includes(ev.id) &&
        (this.state.year > ev.year || (this.state.year === ev.year && this.state.month >= ev.month))
      ) {
        this.state.triggeredEvents.push(ev.id);
        this.executeHistoricalWorldMutation(ev.worldAction);
        this.addChronicle("world", `📜 Sự kiện lịch sử: ${ev.title}`);
        this.state.pendingEvent = ev;
        return;
      }
    }

    // 2. Tấu chương ngẫu nhiên (nếu người chơi đã có thành trì, xác suất ~18% mỗi tháng)
    if (this.getPlayerCities().length > 0 && Math.random() < 0.18) {
      const seasonId = this.getSeason().id;
      const candidates = COURT_MEMORIALS_DATA.filter((m) => m.season === "any" || m.season === seasonId);
      if (candidates.length > 0) {
        this.state.pendingEvent = this.pick(candidates);
      }
    }
  },

  executeHistoricalWorldMutation(action) {
    if (!action) return;
    if (action === "spawn_imperial_seal") {
      if (!this.playerHasImperialSeal()) {
        const holder = this.state.factions.ton_kien?.alive ? "ton_kien" : this.state.factions.vien_thuat?.alive ? "vien_thuat" : null;
        this.state.imperialSealOwnerFaction = holder;
        const ruler = holder ? this.getChar(this.state.factions[holder].rulerId) : null;
        if (ruler && !ruler.equipped.book) {
          ruler.equipped.book = "ngoc_ty";
        } else if (!holder) {
          this.state.resources.inventory.push("ngoc_ty");
        }
      }
    }
    if (action === "fall_of_dong_trac") {
      const dt = this.getChar("dong_trac");
      if (dt && dt.alive && dt.faction === "dong_trac") {
        dt.alive = false;
        dt.deathYear = this.state.year;
        dt.deathCause = "Bị Lữ Bố tru sát tại Trường An";
        this.cleanDeadCharReferences("dong_trac");
      }
    }
  },

  /* ==========================================================================
     LƯU / TẢI GAME LOCALSTORAGE & XUẤT NHẬP FILE JSON
     ========================================================================== */
  serialize() {
    return JSON.stringify(this.state);
  },

  deserialize(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || !parsed.cities || !parsed.characters || !parsed.playerId) {
      throw new Error("Dữ liệu file Save không hợp lệ.");
    }
    this.state = parsed;
    this.sanitizeWorldIntegrity();
    return this.state;
  }
});
