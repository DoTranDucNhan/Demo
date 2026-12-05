/* Tam Quốc Đế Vương — engine_ai.js: mở rộng GameEngine
   Sinh nở, Tuổi tác năm mới, AI Chư hầu, Sự kiện lịch sử & Lưu/Tải */

Object.assign(GameEngine, {
  tickFamilyBirths() {
    const p = this.getPlayer();
    for (const ch of Object.values(this.state.characters)) {
      if (!ch.alive || !ch.pregnantMonths || ch.pregnantMonths <= 0) continue;
      ch.pregnantMonths -= 1;
      if (ch.pregnantMonths === 0) {
        const father = this.getChar(ch.pregnantFatherId) || p;
        const mother = ch;
        const childGender = Math.random() < 0.54 ? "M" : "F";
        const surname = father?.surname || father?.name?.split(" ")[0] || "Lý";
        const given = this.pick(childGender === "M" ? NAME_POOL.maleGiven : NAME_POOL.femaleGiven);
        const courtesy = this.pick(childGender === "M" ? NAME_POOL.maleCourtesy : NAME_POOL.femaleCourtesy);
        const cid = `child_${this.state.year}_${Math.random().toString(36).slice(2, 6)}`;

        const avgStat = (k) => Math.round(((father?.[k] || 70) + (mother?.[k] || 70)) * 0.44 + this.randInt(4, 16));
        const quality = Math.random() < 0.3 ? "legendary" : Math.random() < 0.7 ? "epic" : "rare";

        this.state.characters[cid] = {
          id: cid,
          name: `${surname} ${given}`,
          surname,
          courtesy,
          gender: childGender,
          role: childGender === "M" ? "war" : "scholar",
          birthYear: this.state.year,
          appearYear: this.state.year,
          lifespan: this.randInt(64, 78),
          appeared: true,
          alive: true,
          deathYear: null,
          deathCause: null,
          province: p.province,
          cityId: p.cityId,
          faction: this.state.playerFactionId || "player_retinue",
          isPrisonerOf: null,
          quality,
          difficulty: 1,
          visitCount: 0,
          intimacy: 100,
          war: this.clamp(avgStat("war"), 35, 92),
          int: this.clamp(avgStat("int"), 35, 92),
          pol: this.clamp(avgStat("pol"), 35, 92),
          lead: this.clamp(avgStat("lead"), 35, 92),
          cha: this.clamp(avgStat("cha"), 45, 95),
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
          pregnantFatherId: null
        };

        if (father && !father.children.includes(cid)) father.children.push(cid);
        if (!mother.children.includes(cid)) mother.children.push(cid);
        mother.pregnantFatherId = null;

        this.addChronicle(
          "hero",
          `👶 Lân nhi giáng thế! ${mother.name} hạ sinh ${childGender === "M" ? "quý tử" : "ái nữ"} đặt tên là ${surname} ${given}! Hãy chọn Thầy dạy trong trang Gia Tộc!`
        );
      }
    }
  },

  tickNewYearAgingAndSpawns() {
    const curYear = this.state.year;
    const p = this.getPlayer();
    const tech = this.getTechBonuses();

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

      // 1. AI NỘI CHÍNH: Chỉnh thuế & Cứu tế chống bạo động + Nâng cấp 6 Công trình
      for (const c of myCities) {
        if (c.publicOrder < 46) {
          c.taxRate = "low";
          if (f.food > 1200) {
            f.food -= 200;
            c.publicOrder = Math.min(100, c.publicOrder + 14);
          }
        } else if (c.publicOrder > 78 && f.gold < 600) {
          c.taxRate = "high";
        } else {
          c.taxRate = "normal";
        }
      }

      if (f.gold > 550) {
        const upCity = this.pick(frontline.length && Math.random() < 0.6 ? frontline : myCities);
        const isFront = frontline.includes(upCity);
        let bOrder = isFront ? ["barracks", "wall", "forge", "farm", "market"] : ["farm", "market", "academy", "barracks", "wall"];
        if (f.food < 3000) bOrder = ["farm", "market", "barracks", "wall"];
        else if (f.gold < 1200) bOrder = ["market", "farm", "barracks", "wall"];

        let pickB = null;
        let minLv = 10;
        for (const bk of bOrder) {
          const lv = upCity.buildings[bk] || 1;
          if (lv < minLv && lv < 8) {
            minLv = lv;
            pickB = bk;
          }
        }
        if (pickB) {
          const cost = Math.round(BUILDINGS_META[pickB].baseCost * (1 + minLv * 0.5));
          if (f.gold >= cost + 250) {
            f.gold -= cost;
            upCity.buildings[pickB] = minLv + 1;
            if (pickB === "wall") {
              upCity.maxDefense += 90;
              upCity.defense = Math.min(upCity.maxDefense, upCity.defense + 90);
            }
          }
        }
      }

      // 2. AI CHIÊU MỘ DANH TƯỚNG TẠI DÃ TRONG VÙNG ẢNH HƯỞNG
      if (f.gold > 650 && Math.random() < 0.22) {
        const myProvs = new Set(myCities.map((c) => c.province));
        const freeChars = Object.values(this.state.characters).filter(
          (ch) =>
            ch.id !== this.state.playerId &&
            ch.alive &&
            ch.appeared &&
            ch.faction === null &&
            !ch.isPrisonerOf &&
            myProvs.has(ch.province)
        );
        if (freeChars.length > 0) {
          freeChars.sort((a, b) => b.war + b.int + b.lead - (a.war + a.int + a.lead));
          const targetG = freeChars[0];
          const chance = targetG.quality === "legendary" ? 0.16 : targetG.quality === "epic" ? 0.3 : 0.55;
          if (Math.random() < chance) {
            f.gold -= 180;
            targetG.faction = f.id;
            targetG.loyalty = 84;
            targetG.cityId = myCities[0].id;
            if (targetG.quality === "legendary" || targetG.quality === "epic") {
              this.addChronicle("hero", `Tin thiên hạ: ${f.name} đã chiêu mộ được danh tướng ${targetG.name} (${targetG.courtesy})!`);
            }
          }
        }
      }

      // 3. AI TUYỂN QUÂN ĐA DẠNG 5 BINH CHỦNG THEO BẢN SẮC PHE
      if (f.gold > 480 && f.food > 1400) {
        const recruitTarget = this.pick(frontline.length ? frontline : myCities);
        const cap = 7500 + (4 - recruitTarget.tier) * 2400 + (recruitTarget.buildings.barracks || 1) * 1100;
        if (this.getTotalUnits(recruitTarget.units) < cap) {
          const batch = Math.min(480, Math.floor((f.gold - 300) / 1.1));
          if (batch >= 150) {
            if (cavFactions.has(f.id)) {
              recruitTarget.units.cavalry += Math.round(batch * 0.45);
              recruitTarget.units.infantry += Math.round(batch * 0.35);
              recruitTarget.units.archer += Math.round(batch * 0.2);
            } else if (navFactions.has(f.id) && recruitTarget.isNaval) {
              recruitTarget.units.navy += Math.round(batch * 0.42);
              recruitTarget.units.archer += Math.round(batch * 0.33);
              recruitTarget.units.infantry += Math.round(batch * 0.25);
            } else {
              recruitTarget.units.infantry += Math.round(batch * 0.45);
              recruitTarget.units.archer += Math.round(batch * 0.25);
              recruitTarget.units.cavalry += Math.round(batch * 0.2);
              recruitTarget.units.siege += Math.round(batch * 0.1);
            }
            f.gold -= Math.round(batch * 0.72);
            f.food -= Math.round(batch * 0.35);
          }
        }
      }

      // 4. AI ĐIỀU QUÂN CHI VIỆN TỪ HẬU PHƯƠNG RA TIỀN TUYẾN
      if (rear.length > 0 && frontline.length > 0 && Math.random() < 0.45) {
        const donor = rear.find((c) => this.getTotalUnits(c.units) > 3800);
        if (donor) {
          frontline.sort((a, b) => this.getTotalUnits(a.units) - this.getTotalUnits(b.units));
          const needy = frontline[0];
          for (const k of Object.keys(UNIT_TYPES)) {
            const send = Math.floor((donor.units[k] || 0) * 0.35);
            donor.units[k] -= send;
            needy.units[k] = (needy.units[k] || 0) + send;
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

    // 6. AI CHIẾN LƯỢC TẤN CÔNG & MỞ RỘNG LÃNH THỔ (tối đa 2 chiến dịch AI/tháng)
    const maxCampaigns = Math.random() < 0.55 ? 2 : 1;
    let launched = 0;
    const shuffled = [...aiFactions].sort(() => Math.random() - 0.5);

    for (const attackerFac of shuffled) {
      if (launched >= maxCampaigns) break;
      if (attackerFac.food < 1100) continue;

      const atkCities = Object.values(this.state.cities).filter(
        (c) => c.owner === attackerFac.id && this.getTotalUnits(c.units) >= 3200
      );
      if (atkCities.length === 0) continue;

      let bestPlan = null;
      for (const src of atkCities) {
        const srcTroops = this.getTotalUnits(src.units);
        for (const nid of src.links) {
          const dst = this.state.cities[nid];
          if (!dst || dst.owner === attackerFac.id) continue;
          const allyUntil = attackerFac.allies?.[dst.owner] || 0;
          if (allyUntil > turnNow) continue;

          const dstTroops = this.getTotalUnits(dst.units);
          const ratio = (srcTroops * 0.65) / Math.max(800, dstTroops + dst.defense * 1.25);
          if (ratio >= 0.92 && (!bestPlan || ratio > bestPlan.ratio)) {
            bestPlan = { src, dst, ratio };
          }
        }
      }

      if (!bestPlan) continue;
      const { src: srcCity, dst: dstCity } = bestPlan;

      // Nếu mục tiêu là thành người chơi -> mở trận thủ thành thực sự (tôn trọng hòa ước & tần suất hợp lý)
      if (dstCity.owner === "player_faction") {
        if (this.state.year < 191 || this.state.activeBattle || Math.random() > 0.28) continue;
        const sendUnits = {};
        for (const k of Object.keys(UNIT_TYPES)) {
          sendUnits[k] = Math.floor((srcCity.units[k] || 0) * 0.58);
          srcCity.units[k] -= sendUnits[k];
        }
        const aiChars = Object.values(this.state.characters).filter((c) => c.alive && c.appeared && c.faction === attackerFac.id);
        aiChars.sort((a, b) => b.lead + b.war - (a.lead + a.war));
        this.state.recentBattles.push({ fromId: srcCity.id, toId: dstCity.id, color: attackerFac.color, turn: turnNow });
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

      // AI vs AI: mô phỏng trận chiến thực tế có chỉ số tướng, tổn thất & đổi chủ thành
      launched++;
      this.state.recentBattles.push({ fromId: srcCity.id, toId: dstCity.id, color: attackerFac.color, turn: turnNow });
      const atkGov = this.getChar(srcCity.governorId) || this.getChar(attackerFac.rulerId);
      const defGov = this.getChar(dstCity.governorId);
      const atkLead = atkGov ? this.getEffectiveStats(atkGov).lead : 65;
      const defLead = defGov ? this.getEffectiveStats(defGov).lead : 60;

      const atkForce = this.getTotalUnits(srcCity.units) * 0.62 * (0.85 + atkLead / 180);
      const defForce = (this.getTotalUnits(dstCity.units) + dstCity.defense * 1.35) * (0.85 + defLead / 180);
      attackerFac.food = Math.max(0, attackerFac.food - 450);

      if (atkForce * (0.9 + Math.random() * 0.25) >= defForce) {
        const oldOwner = dstCity.owner;
        for (const k of Object.keys(UNIT_TYPES)) {
          const sent = Math.floor((srcCity.units[k] || 0) * 0.55);
          srcCity.units[k] -= sent;
          dstCity.units[k] = Math.max(100, Math.floor(sent * 0.72));
        }
        dstCity.owner = attackerFac.id;
        dstCity.defense = Math.max(150, Math.round(dstCity.maxDefense * 0.5));
        dstCity.governorId = null;
        dstCity.viceGovernorId = null;
        this.addChronicle("war", `Chiến báo chư hầu: Quân ${attackerFac.name} từ ${srcCity.name} đánh chiếm thành ${dstCity.name}!`);
        this.checkFactionElimination(oldOwner);
      } else {
        // Công thành bất thành -> cả hai bên đều tổn thất quân lực
        this.applyUnitCasualties(srcCity.units, Math.round(this.getTotalUnits(srcCity.units) * 0.22));
        this.applyUnitCasualties(dstCity.units, Math.round(this.getTotalUnits(dstCity.units) * 0.18));
        dstCity.defense = Math.max(120, dstCity.defense - 160);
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
