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
    }
    for (const f of Object.values(this.state.factions)) {
      if (f.alive && f.rulerId === deadId && f.id !== "player_faction") {
        // Tìm người kế vị cho AI Chư hầu (con trai hoặc đại tướng mạnh nhất)
        const heirs = Object.values(this.state.characters).filter((ch) => ch.alive && ch.appeared && ch.faction === f.id);
        heirs.sort((a, b) => (a.fatherId === deadId ? -1 : 1) || b.lead + b.cha - (a.lead + a.cha));
        if (heirs[0]) {
          f.rulerId = heirs[0].id;
          heirs[0].courtTitle = "Chúa Công";
          this.addChronicle("world", `${heirs[0].name} lên kế nhiệm thống lĩnh thế lực ${f.name}!`);
        }
      }
    }
  },

  assignMissingAIGovernors() {
    for (const f of Object.values(this.state.factions)) {
      if (!f.alive || f.id === "player_faction") continue;
      const fChars = Object.values(this.state.characters).filter((c) => c.alive && c.appeared && c.faction === f.id && !c.isPrisonerOf);
      const used = new Set(
        Object.values(this.state.cities)
          .filter((c) => c.owner === f.id && c.governorId)
          .map((c) => c.governorId)
      );
      const avail = fChars.filter((c) => !used.has(c.id));
      for (const city of Object.values(this.state.cities)) {
        if (city.owner === f.id && !city.governorId && avail.length > 0) {
          const g = avail.shift();
          city.governorId = g.id;
          g.cityId = city.id;
        }
      }
    }
  },

  /* ---------------- AI CHƯ HẦU PHÁT TRIỂN & GIAO CHIẾN ---------------- */
  tickAIWarlords() {
    const aiFactions = Object.values(this.state.factions).filter((f) => f.alive && f.id !== "player_faction" && f.id !== "han_trieu");

    // Phát triển quân lực nhẹ nhàng hàng tháng
    for (const f of aiFactions) {
      const myCities = Object.values(this.state.cities).filter((c) => c.owner === f.id);
      if (myCities.length === 0) {
        this.checkFactionElimination(f.id);
        continue;
      }
      if (f.gold > 900 && f.food > 1800) {
        const c = this.pick(myCities);
        if (this.getTotalUnits(c.units) < 11000) {
          c.units.infantry += 220;
          c.units.archer += 90;
          f.gold -= 140;
          f.food -= 90;
        }
      }
    }

    // Mỗi tháng tối đa 1 cuộc giao tranh giữa các AI (hoặc AI tấn công biên ải người chơi khi người chơi đã mạnh)
    if (Math.random() < 0.36 && aiFactions.length > 0) {
      const attackerFac = this.pick(aiFactions);
      const atkCities = Object.values(this.state.cities).filter((c) => c.owner === attackerFac.id && this.getTotalUnits(c.units) >= 3400);
      if (atkCities.length === 0) return;

      const srcCity = this.pick(atkCities);
      const neighborEnemies = srcCity.links.map((id) => this.state.cities[id]).filter((nc) => nc && nc.owner !== attackerFac.id);

      if (neighborEnemies.length === 0) return;
      const dstCity = this.pick(neighborEnemies);

      // Nếu mục tiêu là thành người chơi (chỉ xảy ra khi không có liên minh và xác suất vừa phải để không gây phiền)
      if (dstCity.owner === "player_faction") {
        const allyUntil = attackerFac.allies?.player_faction || 0;
        if (allyUntil > this.getTurnIndex()) return;
        if (this.state.year < 191 || Math.random() > 0.28) return;

        const sendUnits = {};
        for (const k of Object.keys(UNIT_TYPES)) {
          sendUnits[k] = Math.floor((srcCity.units[k] || 0) * 0.55);
          srcCity.units[k] -= sendUnits[k];
        }
        const aiChars = Object.values(this.state.characters).filter((c) => c.alive && c.appeared && c.faction === attackerFac.id);
        aiChars.sort((a, b) => b.lead + b.war - (a.lead + a.war));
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
        return;
      }

      // AI đánh AI tự động mô phỏng nhanh
      const atkStrength = this.getTotalUnits(srcCity.units) * 0.62;
      const defStrength = this.getTotalUnits(dstCity.units) + dstCity.defense * 1.4;
      if (atkStrength > defStrength * 0.95 && Math.random() < 0.52) {
        const oldOwner = dstCity.owner;
        for (const k of Object.keys(UNIT_TYPES)) {
          const moved = Math.floor((srcCity.units[k] || 0) * 0.45);
          srcCity.units[k] -= moved;
          dstCity.units[k] = moved;
        }
        dstCity.owner = attackerFac.id;
        this.addChronicle("war", `Chiến báo chư hầu: Quân ${attackerFac.name} từ ${srcCity.name} tiến đánh và chiếm được ${dstCity.name}!`);
        this.checkFactionElimination(oldOwner);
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

    // 2. Tấu chương ngẫu nhiên (nếu người chơi đã có thành trì, xác suất ~20% mỗi tháng)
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
        // Ngọc Tỷ rơi vào phe Tôn Kiên (hoặc Viên Thuật nếu Tôn Kiên đã diệt)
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
        const lb = this.getChar("lu_bo");
        if (lb && lb.alive && this.state.factions.dong_trac?.alive) {
          this.state.factions.dong_trac.name = "Lữ Bố";
          this.state.factions.dong_trac.banner = "LỮ";
          this.state.factions.dong_trac.rulerId = "lu_bo";
          lb.loyalty = 100;
          lb.courtTitle = "Ôn Hầu";
        }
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
    return this.state;
  }
});
