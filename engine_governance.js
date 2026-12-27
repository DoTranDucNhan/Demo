/* Tam Quốc Đế Vương — engine_governance.js: mở rộng GameEngine
   Chiêu mộ, Nội chính thành trì & Trận chiến theo hiệp */

Object.assign(GameEngine, {
  interactWithChar(charId, action, itemId = null) {
    const target = this.getChar(charId);
    const p = this.getPlayer();
    if (!target || !target.alive || !p) return { ok: false, msg: "Nhân vật không khả dụng." };

    if (action === "drink") {
      if (this.getActiveGold() < 35) return { ok: false, msg: "Cần 35 Vàng để đãi tiệc rượu ngon tại Tửu quán." };
      this.spendGold(35);
      const gain = this.randInt(10, 18) + Math.floor(this.getEffectiveStats(p).cha / 18);
      target.intimacy = this.clamp((target.intimacy || 15) + gain, 0, 100);
      if (target.faction === "player_faction" || target.faction === "player_retinue") {
        target.loyalty = this.clamp(target.loyalty + 5, 0, 100);
      }
      return { ok: true, msg: `Cùng ${target.name} đối ẩm luận anh hùng! Thân mật +${gain} (${target.intimacy}/100).` };
    }

    if (action === "gift_gold") {
      if (this.getActiveGold() < 120) return { ok: false, msg: "Cần 120 Vàng để ban/tặng lễ kim." };
      this.spendGold(120);
      target.intimacy = this.clamp((target.intimacy || 15) + 22, 0, 100);
      if (target.faction === "player_faction" || target.faction === "player_retinue") {
        target.loyalty = this.clamp(target.loyalty + 12, 0, 100);
      }
      return { ok: true, msg: `Tặng 120 Vàng cho ${target.name}! Thân mật đạt ${target.intimacy}/100, Trung thành +12.` };
    }

    if (action === "equip_or_gift" && itemId) {
      const idx = this.state.resources.inventory.indexOf(itemId);
      if (idx === -1) return { ok: false, msg: "Bảo vật không có trong kho." };
      const meta = this.getTreasureMeta(itemId);
      if (!meta) return { ok: false, msg: "Bảo vật không hợp lệ." };

      if (meta.consumable) {
        this.state.resources.inventory.splice(idx, 1);
        target.health = this.clamp(target.health + (meta.healHealth || 50), 10, 100);
        target.wounded = false;
        target.lifespan += meta.addLifespan || 0;
        target.loyalty = this.clamp(target.loyalty + 15, 0, 100);
        this.addChronicle(
          "hero",
          `${target.name} dùng thần dược ${meta.name}, bệnh thương tiêu trừ, thọ mệnh tăng thêm ${meta.addLifespan} năm!`
        );
        return { ok: true, msg: `Đã dùng ${meta.name} cho ${target.name}: hồi phục sức khỏe và +${meta.addLifespan} năm thọ mệnh!` };
      }

      // Trang bị Vũ khí / Chiến mã / Binh thư
      this.state.resources.inventory.splice(idx, 1);
      const prev = target.equipped[meta.slot];
      if (prev) this.state.resources.inventory.push(prev);
      target.equipped[meta.slot] = itemId;
      target.intimacy = this.clamp((target.intimacy || 20) + 30, 0, 100);
      target.loyalty = this.clamp(target.loyalty + 18, 0, 100);
      return { ok: true, msg: `Đã ban trang bị ${meta.name} cho ${target.name}! Chỉ số và Trung thành tăng mạnh.` };
    }

    if (action === "unequip" && itemId) {
      // itemId ở đây là slot: weapon | horse | book
      const cur = target.equipped?.[itemId];
      if (!cur) return { ok: false, msg: "Ô trang bị đang trống." };
      target.equipped[itemId] = null;
      this.state.resources.inventory.push(cur);
      const meta = this.getTreasureMeta(cur);
      return { ok: true, msg: `Đã thu hồi ${meta?.name || "trang bị"} về Kho Bảo Vật.` };
    }

    if (action === "sworn") {
      if (charId === p.id) return { ok: false, msg: "Không thể tự kết nghĩa với chính mình." };
      if (this.isFactionRuler(charId)) {
        return { ok: false, msg: `${target.name} là Chủ một phương đang cát cứ, không thể kết nghĩa làm thuộc tướng!` };
      }
      if (p.swornIds.includes(charId)) return { ok: false, msg: "Hai người đã là huynh đệ kết nghĩa." };
      if (p.spouses.includes(charId)) return { ok: false, msg: "Đây là phối ngẫu của ngài." };
      if (p.swornIds.length >= 3) return { ok: false, msg: "Tối đa kết nghĩa Kim Lan cùng 3 người tâm giao!" };
      if ((target.intimacy || 0) < 75) {
        return { ok: false, msg: `Cần độ Thân mật >= 75 (hiện có ${target.intimacy || 0}) để Kết nghĩa Kim Lan!` };
      }
      p.swornIds.push(charId);
      target.swornIds.push(p.id);
      target.loyalty = 100;
      if (target.faction === null) {
        target.faction = this.state.playerFactionId === "player_faction" ? "player_faction" : "player_retinue";
        target.cityId = p.cityId;
      }
      this.addChronicle("hero", `Đào Viên Minh Ước! ${p.name} và ${target.name} đốt hương ăn thề kết làm huynh đệ sinh tử có nhau!`);
      return { ok: true, msg: `Kết nghĩa Kim Lan thành công cùng ${target.name}! Sinh tử đồng lòng!` };
    }

    if (action === "marry") {
      if (charId === p.id) return { ok: false, msg: "Không hợp lệ." };
      if (this.isFactionRuler(charId)) {
        return { ok: false, msg: `${target.name} là Chủ một phương, hãy dùng Thông Gia Ngoại Giao thay vì cầu hôn cá nhân!` };
      }
      if (target.faction && target.faction !== "player_faction" && target.faction !== "player_retinue") {
        return { ok: false, msg: `${target.name} đang thuộc phe khác, không thể cầu hôn trực tiếp!` };
      }
      if (p.gender === target.gender) return { ok: false, msg: "Cần khác giới tính để kết hôn sinh con nối dõi." };
      if (p.spouses.includes(charId)) return { ok: false, msg: "Đã nên duyên vợ chồng." };
      const maxSpouses = this.state.stage === "emperor" ? 6 : this.state.stage === "king" ? 4 : 2;
      if (p.spouses.length >= maxSpouses) {
        return { ok: false, msg: `Tước vị hiện tại cho phép lập tối đa ${maxSpouses} thê thiếp (Xưng Vương/Đế mở rộng Hậu cung).` };
      }
      if ((target.intimacy || 0) < 70 && target.faction !== "player_faction" && target.faction !== "player_retinue") {
        return { ok: false, msg: `Cần độ Thân mật >= 70 (hiện có ${target.intimacy || 0}) hoặc đã gia nhập phe ta để cầu hôn!` };
      }
      if (this.getActiveGold() < 150) return { ok: false, msg: "Cần 150 Vàng sính lễ thành hôn." };
      this.spendGold(150);

      const isPrimary = p.spouses.length === 0;
      p.spouses.push(charId);
      target.spouses.push(p.id);
      target.consortRank = isPrimary
        ? this.state.stage === "emperor"
          ? "Hoàng Hậu"
          : this.state.stage === "king"
            ? "Vương Phi"
            : "Chính Thất"
        : this.state.stage === "emperor"
          ? "Quý Phi"
          : "Trắc Thất";
      target.loyalty = 100;
      target.faction = this.state.playerFactionId === "player_faction" ? "player_faction" : "player_retinue";
      target.cityId = p.cityId;

      this.addPrestige(35);
      this.addChronicle("hero", `Hồng trang rợp phố! ${p.name} thành thân cùng ${target.name} (${target.consortRank})!`);
      return { ok: true, msg: `Đại hỷ! Đã kết duyên cùng ${target.name} (${target.consortRank})!` };
    }

    if (action === "spend_time_spouse") {
      if (!p.spouses.includes(charId)) return { ok: false, msg: "Nhân vật này không phải phối ngẫu của ngài." };
      const mother = p.gender === "F" ? p : target;
      const father = p.gender === "M" ? p : target;
      if (mother.pregnantMonths > 0) {
        return { ok: false, msg: `${mother.name} hiện đang mang thai (${mother.pregnantMonths} tháng nữa lâm bồn)!` };
      }
      const motherAge = this.getAge(mother);
      if (motherAge < 16 || motherAge > 48) {
        return { ok: true, msg: `Bầu bạn ấm áp bên ${target.name}, gia đình hòa thuận (+5 Dân tâm).` };
      }
      target.intimacy = 100;
      if (Math.random() < 0.62) {
        mother.pregnantMonths = 9;
        mother.pregnantFatherId = father.id;
        this.addChronicle("hero", `Tin vui gia tộc: ${mother.name} đã mang cốt nhục nối dõi cho ${p.name}!`);
        return { ok: true, msg: `Tin mừng lớn! ${mother.name} đã có tin vui, dự kiến 9 tháng nữa hạ sinh quý tử/ái nữ!` };
      }
      return { ok: true, msg: `Quây quần đầm ấm cùng ${target.name}, tình cảm phu thê thêm gắn bó.` };
    }

    return { ok: false, msg: "Hành động chưa xác định." };
  },

  /* ---------------- GIA TỘC & GIA TỐC HÔN NHÂN - SINH CON - BỒI DƯỠNG ---------------- */
  getMaxSpouseLimit() {
    return this.state?.stage === "emperor" ? 6 : this.state?.stage === "king" ? 4 : 2;
  },

  getMarriageCandidates() {
    const p = this.getPlayer();
    if (!p) return [];
    const wantGender = p.gender === "M" ? "F" : "M";
    return Object.values(this.state.characters)
      .filter((c) => {
        if (!c.alive || !c.appeared || c.id === p.id || c.gender !== wantGender) return false;
        if (p.spouses.includes(c.id) || (c.spouses && c.spouses.length > 0)) return false;
        if ((p.children || []).includes(c.id) || c.fatherId === p.id || c.motherId === p.id) return false;
        if (this.isFactionRuler(c.id) || c.isPrisonerOf) return false;
        if (c.faction && c.faction !== "player_faction" && c.faction !== "player_retinue") return false;
        return this.getAge(c) >= 16;
      })
      .sort((a, b) => {
        const aMine = a.faction === "player_faction" || a.faction === "player_retinue" ? 1 : 0;
        const bMine = b.faction === "player_faction" || b.faction === "player_retinue" ? 1 : 0;
        if (bMine !== aMine) return bMine - aMine;
        return (b.intimacy || 0) + b.cha - ((a.intimacy || 0) + a.cha);
      });
  },

  fastMarryChar(charId) {
    const target = this.getChar(charId);
    const p = this.getPlayer();
    if (!target || !target.alive || !p) return { ok: false, msg: "Ứng viên kết hôn không khả dụng." };
    if (p.spouses.includes(charId)) return { ok: false, msg: "Hai người đã nên duyên phu thê." };
    if (p.gender === target.gender) return { ok: false, msg: "Cần khác giới tính để kết duyên nối dõi." };
    if (this.isFactionRuler(charId)) return { ok: false, msg: `${target.name} là Chủ một phương, hãy dùng Thông Gia Ngoại Giao!` };
    if (target.faction && target.faction !== "player_faction" && target.faction !== "player_retinue") {
      return { ok: false, msg: `${target.name} đang thuộc thế lực khác.` };
    }
    const maxSpouses = this.getMaxSpouseLimit();
    if (p.spouses.length >= maxSpouses) {
      return { ok: false, msg: `Tước vị hiện tại cho phép tối đa ${maxSpouses} phối ngẫu (Xưng Vương mở 4, Xưng Đế mở 6).` };
    }
    const isAlreadyOurs = target.faction === "player_faction" || target.faction === "player_retinue" || (target.intimacy || 0) >= 70;
    const totalCost = isAlreadyOurs ? 150 : 300;
    if (this.getActiveGold() < totalCost) {
      return { ok: false, msg: `Cần ${totalCost} lượng vàng sính lễ Đại hôn để rước ${target.name} về dinh!` };
    }
    if (!isAlreadyOurs) {
      this.spendGold(totalCost - 150);
      target.intimacy = Math.max(88, target.intimacy || 88);
    }
    return this.interactWithChar(charId, "marry");
  },

  holdMarriageSelectionEvent() {
    const p = this.getPlayer();
    if (!p) return { ok: false, msg: "Không tìm thấy chủ quân." };
    const cost = 220;
    if (this.getActiveGold() < cost) {
      return { ok: false, msg: `Cần ${cost} lượng vàng để mở Yến Tiệc Tuyển Tú / Kén Hiền Thê Lương Phu.` };
    }
    this.spendGold(cost);

    const brideGender = p.gender === "M" ? "F" : "M";
    const surname = this.pick(NAME_POOL.surnames);
    const given = this.pick(brideGender === "F" ? NAME_POOL.femaleGiven : NAME_POOL.maleGiven);
    const courtesy = this.pick(brideGender === "F" ? NAME_POOL.femaleCourtesy : NAME_POOL.maleCourtesy);
    const cid = `match_${this.state.year}_${Math.random().toString(36).slice(2, 6)}`;
    const isEpic = Math.random() < 0.55;
    const age = this.randInt(17, 21);

    this.state.characters[cid] = {
      id: cid,
      name: `${surname} ${given}`,
      surname,
      courtesy,
      gender: brideGender,
      role: brideGender === "F" ? "scholar" : "war",
      birthYear: this.state.year - age,
      appearYear: this.state.year,
      lifespan: this.randInt(64, 76),
      appeared: true,
      alive: true,
      deathYear: null,
      deathCause: null,
      province: p.province || "tu_le",
      cityId: p.cityId || this.state.playerLoc,
      faction: null,
      isPrisonerOf: null,
      quality: isEpic ? "epic" : "rare",
      difficulty: 1,
      visitCount: 0,
      intimacy: 82,
      war: brideGender === "F" ? this.randInt(48, 78) : this.randInt(74, 90),
      int: this.randInt(76, 92),
      pol: this.randInt(75, 91),
      lead: this.randInt(58, 84),
      cha: this.randInt(82, 96),
      loyalty: 90,
      health: 100,
      wounded: false,
      equipped: { weapon: null, horse: null, book: null },
      skill: {
        name: brideGender === "F" ? "Nội Trợ Hiền Lương" : "Văn Võ Song Toàn",
        desc: "Phò tá gia chủ hưng thịnh gia phong, hậu duệ sinh ra thông tuệ hơn người."
      },
      bio: `${brideGender === "F" ? "Khuê nữ danh môn" : "Công tử tuấn kiệt"} vùng ${this.getProvinceMeta(p.province).name}, nổi tiếng tài sắc vẹn toàn.`,
      courtTitle: null,
      fatherId: null,
      motherId: null,
      spouses: [],
      consortRank: null,
      children: [],
      swornIds: [],
      mentorId: null,
      pregnantMonths: 0,
      pregnantFatherId: null,
      pregnantGeneBonus: 0
    };

    this.addChronicle("hero", `🏮 Mở hội Tuyển Tú Gia Tộc: ${surname} ${given} (tự ${courtesy}, ${age} tuổi) cảm mến uy danh ${p.name}!`);
    return {
      ok: true,
      foundId: cid,
      msg: `Yến tiệc cầu thân viên mãn! Đã kết duyên gặp gỡ ${surname} ${given} (Thân mật 82/100) — có thể Cầu Hôn ngay tại Lễ Đài!`
    };
  },

  prayForHeir(spouseId) {
    const p = this.getPlayer();
    const target = this.getChar(spouseId);
    if (!p || !target || !target.alive || !p.spouses.includes(spouseId)) {
      return { ok: false, msg: "Phối ngẫu không hợp lệ." };
    }
    const mother = p.gender === "F" ? p : target;
    const father = p.gender === "M" ? p : target;
    if (mother.pregnantMonths > 0) {
      return { ok: false, msg: `${mother.name} hiện đang mang thai (${mother.pregnantMonths} tháng nữa lâm bồn)!` };
    }
    const motherAge = this.getAge(mother);
    if (motherAge < 16 || motherAge > 50) {
      return { ok: false, msg: `${mother.name} (${motherAge} tuổi) không còn trong độ tuổi thuận lợi mang thai.` };
    }
    if (this.getActiveGold() < 180 || this.getActiveFood() < 120) {
      return { ok: false, msg: "Cần 180 lượng vàng và 120 thạch lương để lập đàn Cầu Tự & ban dược thiện tẩm bổ!" };
    }
    this.spendGold(180);
    this.spendFood(120);
    target.intimacy = 100;
    mother.health = 100;
    mother.pregnantMonths = 9;
    mother.pregnantFatherId = father.id;
    mother.pregnantGeneBonus = 6;
    this.addChronicle("hero", `🕯️ Lập đàn Cầu Tự linh ứng! ${mother.name} đã hoài thai cốt nhục tư chất phi phàm cho ${p.name}!`);
    return {
      ok: true,
      msg: `Đại hỷ! Lập đàn Cầu Tự thành công — ${mother.name} đã mang thai (+6 tư chất tiên thiên cho hậu duệ)!`
    };
  },

  acceleratePregnancy(spouseId, instantBirth = false) {
    const p = this.getPlayer();
    const target = this.getChar(spouseId);
    if (!p || !target || !target.alive || !p.spouses.includes(spouseId)) {
      return { ok: false, msg: "Phối ngẫu không hợp lệ." };
    }
    const mother = p.gender === "F" ? p : target;
    if (!mother.pregnantMonths || mother.pregnantMonths <= 0) {
      return { ok: false, msg: `${mother.name} hiện chưa mang thai.` };
    }
    const goldCost = instantBirth ? 240 : 120;
    if (this.getActiveGold() < goldCost) {
      return { ok: false, msg: `Cần ${goldCost} lượng vàng để thỉnh danh y bốc thuốc an thai / hộ sản!` };
    }
    this.spendGold(goldCost);
    mother.health = 100;
    mother.wounded = false;
    mother.pregnantGeneBonus = (Number(mother.pregnantGeneBonus) || 0) + (instantBirth ? 5 : 4);

    if (instantBirth || mother.pregnantMonths <= 3) {
      mother.pregnantMonths = 0;
      const baby = this.deliverChildForMother(mother);
      return {
        ok: true,
        msg: `🎉 Mẫu tử bình an! ${mother.name} đã thuận lợi hạ sinh ${baby?.gender === "M" ? "quý tử" : "ái nữ"} ${baby?.name || ""} (Tư chất ${baby?.quality === "legendary" ? "Huyền Thoại" : "Kỳ Tài"})!`
      };
    }

    mother.pregnantMonths = Math.max(1, mother.pregnantMonths - 3);
    return {
      ok: true,
      msg: `🍵 Đã ban An Thai Linh Dược cho ${mother.name}: thai nhi khỏe mạnh (+4 tư chất), gia tốc còn ${mother.pregnantMonths} tháng nữa lâm bồn!`
    };
  },

  promotePrimarySpouse(spouseId) {
    const p = this.getPlayer();
    const sp = this.getChar(spouseId);
    if (!p || !sp || !p.spouses.includes(spouseId)) return { ok: false, msg: "Phối ngẫu không hợp lệ." };
    p.spouses = [spouseId, ...p.spouses.filter((id) => id !== spouseId)];
    const primaryRank = this.state.stage === "emperor" ? "Hoàng Hậu" : this.state.stage === "king" ? "Vương Phi" : "Chính Thất";
    const secondaryRank = this.state.stage === "emperor" ? "Quý Phi" : "Trắc Thất";
    for (let i = 0; i < p.spouses.length; i++) {
      const s = this.getChar(p.spouses[i]);
      if (s) s.consortRank = i === 0 ? primaryRank : secondaryRank;
    }
    this.addChronicle("hero", `👑 Sắc lập nội cung: ${p.name} tấn phong ${sp.name} lên ngôi ${primaryRank}!`);
    return { ok: true, msg: `Đã sắc phong ${sp.name} làm ${primaryRank} đứng đầu hậu cung!` };
  },

  trainChildSpecial(childId, focus = "auto") {
    const child = this.getChar(childId);
    if (!child || !child.alive) return { ok: false, msg: "Hậu duệ không hợp lệ." };
    if (this.getActiveGold() < 100) return { ok: false, msg: "Cần 100 lượng vàng để mở khóa Đặc Huấn Văn Võ." };
    this.spendGold(100);
    const useWar = focus === "war" || (focus === "auto" && child.war + child.lead >= child.int + child.pol);
    if (useWar) {
      child.war = Math.min(99, child.war + 3);
      child.lead = Math.min(99, child.lead + 3);
      child.cha = Math.min(99, child.cha + 1);
      return { ok: true, msg: `⚔️ Đặc huấn Binh pháp cho ${child.name}: Võ lực +3 (${child.war}), Thống soái +3 (${child.lead}), Mị lực +1!` };
    }
    child.int = Math.min(99, child.int + 3);
    child.pol = Math.min(99, child.pol + 3);
    child.cha = Math.min(99, child.cha + 1);
    return { ok: true, msg: `📜 Đặc huấn Kinh sử cho ${child.name}: Trí tuệ +3 (${child.int}), Chính trị +3 (${child.pol}), Mị lực +1!` };
  },

  accelerateChildComingOfAge(childId) {
    const child = this.getChar(childId);
    if (!child || !child.alive) return { ok: false, msg: "Hậu duệ không hợp lệ." };
    const curAge = this.getAge(child);
    if (curAge >= 16) return { ok: false, msg: `${child.name} đã trưởng thành (${curAge} tuổi).` };
    if (this.getActiveGold() < 220) return { ok: false, msg: "Cần 220 lượng vàng kinh phí Du Học Lịch Luyện gia tốc trưởng thành!" };
    this.spendGold(220);

    const addYears = Math.min(4, 16 - curAge);
    child.birthYear -= addYears;
    child.war = Math.min(99, child.war + 3);
    child.int = Math.min(99, child.int + 3);
    child.pol = Math.min(99, child.pol + 3);
    child.lead = Math.min(99, child.lead + 3);

    const newAge = this.getAge(child);
    if (newAge >= 16) {
      child.faction = this.state.playerFactionId || "player_retinue";
      this.addChronicle("hero", `🎓 Lễ Trưởng Thành: ${child.name} hoàn thành du học lịch luyện, tròn 16 tuổi chính thức xuất sĩ phò tá gia tộc!`);
      return {
        ok: true,
        msg: `🎓 ${child.name} đã trưởng thành (16 tuổi, toàn bộ chỉ số +3) và chính thức gia nhập hàng ngũ tướng lĩnh phe ta!`
      };
    }
    return {
      ok: true,
      msg: `📚 ${child.name} du học rèn luyện vượt bậc (+${addYears} năm kinh nghiệm → ${newAge} tuổi, toàn bộ chỉ số +3)!`
    };
  },

  autoAssignAllChildMentors() {
    const p = this.getPlayer();
    const kids = (p?.children || [])
      .map((id) => this.getChar(id))
      .filter((c) => c && c.alive && this.getAge(c) < 16);
    if (kids.length === 0) return { ok: false, msg: "Hiện không có con nhỏ dưới 16 tuổi cần chọn Thầy dạy." };
    const mentors = this.getPlayerGenerals().filter((g) => g.alive && this.getAge(g) >= 20);
    if (mentors.length === 0) return { ok: false, msg: "Chưa có tướng/mưu sĩ >= 20 tuổi dưới trướng để làm Thầy dạy." };

    mentors.sort((a, b) => {
      const ea = this.getEffectiveStats(a);
      const eb = this.getEffectiveStats(b);
      return eb.war + eb.int + eb.pol + eb.lead - (ea.war + ea.int + ea.pol + ea.lead);
    });

    let count = 0;
    kids.forEach((kid, idx) => {
      const m = mentors[idx % mentors.length];
      kid.mentorId = m.id;
      count++;
    });
    return { ok: true, msg: `⚡ Đã tự động chọn Danh sư tối ưu kèm cặp cho ${count} hậu duệ gia tộc!` };
  },

  /* ---------------- CHIÊU MỘ TƯỚNG TẠI DÃ & TAM CỐ THẢO LƯ ---------------- */
  tavernSearch(cityId = this.state.playerLoc) {
    const city = this.getCity(cityId);
    if (!city) return { ok: false, msg: "Thành không hợp lệ." };
    if (this.getActiveGold() < 50) return { ok: false, msg: "Cần 50 Vàng để dò hỏi tin tức hào kiệt tại Tửu quán." };
    this.spendGold(50);

    // Chỉ tìm tướng thực sự Tại Dã (chưa thuộc phe nào, không phải quân chủ phe khác)
    const freeInProv = Object.values(this.state.characters).filter(
      (c) =>
        c.id !== this.state.playerId &&
        c.alive &&
        c.appeared &&
        c.faction === null &&
        !c.isPrisonerOf &&
        !this.isFactionRuler(c.id) &&
        c.province === city.province
    );

    if (freeInProv.length > 0) {
      const found = this.pick(freeInProv);
      found.cityId = city.id;
      found.intimacy = this.clamp((found.intimacy || 15) + 18, 0, 100);
      return {
        ok: true,
        foundId: found.id,
        msg: `Tại Tửu quán ${city.name}, ngài gặp gỡ danh sĩ/hào kiệt ${found.name} (${found.courtesy})! Thân mật +18.`
      };
    } else {
      this.seedLocalOfficers(2);
      const newly = Object.values(this.state.characters).filter(
        (c) => c.id !== this.state.playerId && c.alive && c.faction === null && !c.isPrisonerOf && !this.isFactionRuler(c.id)
      );
      const found = newly[newly.length - 1];
      if (found) {
        found.province = city.province;
        found.cityId = city.id;
        found.intimacy = 30;
        return {
          ok: true,
          foundId: found.id,
          msg: `Dò hỏi khắp ${city.name}, phát hiện hiền tài ẩn dật ${found.name} (${found.courtesy}) vừa xuất thế!`
        };
      }
      return { ok: true, msg: "Chưa phát hiện thêm ẩn sĩ mới trong tháng này." };
    }
  },

  recruitGeneral(targetId, envoyId = null) {
    const target = this.getChar(targetId);
    const p = this.getPlayer();
    if (!target || !target.alive || !target.appeared || target.id === p?.id)
      return { ok: false, msg: "Nhân vật chưa xuất thế hoặc không hợp lệ." };
    if (target.faction === "player_faction" || target.faction === "player_retinue") {
      return { ok: false, msg: `${target.name} đã ở dưới trướng của ngài.` };
    }
    if (this.isFactionRuler(target.id)) {
      return { ok: false, msg: `${target.name} là Chủ một phương không thể bị mua chuộc làm thuộc tướng — chỉ có thể quy hàng hoặc tử trận!` };
    }
    if (target.faction !== null) {
      return { ok: false, msg: `${target.name} đã về phe khác nên không xuất hiện tại dã. Hãy dùng Ly gián / Chiêu hàng ở tab Tướng Phe Địch!` };
    }

    const goldCost = target.quality === "legendary" ? 260 : target.quality === "epic" ? 180 : 100;
    if (this.getActiveGold() < goldCost) {
      return { ok: false, msg: `Cần ${goldCost} Vàng lễ vật chiêu hiền để mời ${target.name}.` };
    }
    this.spendGold(goldCost);

    const recruiter = this.getChar(envoyId) || p;
    const recEff = this.getEffectiveStats(recruiter);
    const scholarBonus = this.state.origin === "scholar" ? 22 : 0;
    const techBonus = this.getTechBonuses().recruitBonus * 100;

    // Cơ chế Tam Cố Thảo Lư cho Danh tướng khó tính (difficulty >= 3)
    const reqVisits = target.difficulty || 1;
    target.visitCount = (target.visitCount || 0) + 1;
    target.intimacy = this.clamp((target.intimacy || 15) + 22, 0, 100);

    const score =
      recEff.cha * 0.55 +
      recEff.int * 0.35 +
      (target.intimacy || 0) * 0.45 +
      Math.min(25, this.state.resources.prestige / 25) +
      scholarBonus +
      techBonus;

    const threshold = target.quality === "legendary" ? 105 : target.quality === "epic" ? 90 : 72;

    if (target.visitCount < reqVisits && (target.intimacy || 0) < 88) {
      return {
        ok: true,
        partial: true,
        msg: `Tam Cố Thảo Lư (${target.visitCount}/${reqVisits}): ${recruiter.name} thành tâm bái phỏng ${target.name}. Đối phương rất cảm kích, hãy ghé mời thêm lần nữa!`
      };
    }

    if (score + this.randInt(-8, 18) >= threshold || target.visitCount >= reqVisits + 1) {
      target.faction = this.state.playerFactionId === "player_faction" ? "player_faction" : "player_retinue";
      target.cityId = p.cityId;
      target.loyalty = this.clamp(84 + (this.state.origin === "noble" ? 8 : 0), 70, 100);
      this.addPrestige(target.quality === "legendary" ? 35 : 15);
      this.addChronicle(
        "hero",
        `Hiền tài quy tâm! ${target.name} (${target.courtesy}) cảm phục thành ý, chính thức đầu quân phò tá ${p.name}!`
      );
      return { ok: true, msg: `Chiêu mộ thành công ${target.name} (${target.courtesy}) về dưới trướng!` };
    }

    return {
      ok: true,
      partial: true,
      msg: `${target.name} vẫn còn thử lòng ${recruiter.name} (Thân mật đã tăng lên ${target.intimacy}/100). Mời thêm lần tới tỷ lệ thành công sẽ rất cao!`
    };
  },

  handlePrisoner(charId, decision) {
    const target = this.getChar(charId);
    const p = this.getPlayer();
    if (!target || target.isPrisonerOf !== "player") {
      return { ok: false, msg: "Tù binh không hợp lệ." };
    }

    const ruledFac = Object.values(this.state.factions).find((f) => f.alive && f.rulerId === target.id);

    if (decision === "recruit") {
      // Nếu tù binh là Quân chủ của thế lực vẫn còn tồn tại -> KHÔNG bị mua chuộc cá nhân, chỉ có thể bức Toàn Phe Quy Hàng khi suy yếu!
      if (ruledFac) {
        const myCount = this.getPlayerCities().length;
        const theirCities = Object.values(this.state.cities).filter((c) => c.owner === ruledFac.id);
        if (theirCities.length <= 3 && myCount >= theirCities.length * 2) {
          for (const c of theirCities) {
            c.owner = "player_faction";
            this.normalizeCityNavalUnits(c);
          }
          for (const ch of Object.values(this.state.characters)) {
            if (ch.alive && ch.faction === ruledFac.id) {
              ch.faction = "player_faction";
              ch.loyalty = 80;
              ch.courtTitle = null;
            }
          }
          ruledFac.alive = false;
          target.isPrisonerOf = null;
          target.faction = "player_faction";
          target.cityId = p.cityId;
          target.loyalty = 80;
          target.courtTitle = null;
          if (typeof this.claimImperialSealFromDefeatedFaction === "function") {
            this.claimImperialSealFromDefeatedFaction(ruledFac.id, ruledFac.name);
          }
          this.addPrestige(140);
          this.updatePlayerTitle();
          this.addChronicle("world", `🏳️ ${target.name} thế cùng bị bắt, hạ lệnh toàn phe ${ruledFac.name} (${theirCities.length} thành) mở cổng quy hàng!`);
          this.checkUnificationVictory();
          return { ok: true, msg: `👑 ${target.name} chấp nhận dâng toàn bộ ${theirCities.length} thành trì của ${ruledFac.name} quy hàng!` };
        }
        return {
          ok: false,
          msg: `${target.name} là Chủ một phương không thể bị mua chuộc! Chỉ có thể bức toàn phe quy hàng (khi địch còn <= 3 thành và ta mạnh gấp đôi) hoặc xử trảm!`
        };
      }

      const pEff = this.getEffectiveStats(p);
      const chance = 45 + (pEff.cha - target.loyalty * 0.55) + this.getTechBonuses().recruitBonus * 100;
      if (Math.random() * 100 < chance || target.loyalty < 65) {
        target.isPrisonerOf = null;
        target.faction = this.state.playerFactionId === "player_faction" ? "player_faction" : "player_retinue";
        target.cityId = p.cityId;
        target.loyalty = 78;
        this.addChronicle("hero", `Tù binh ${target.name} cởi trói quy hàng, nguyện cống hiến dưới trướng ${p.name}!`);
        return { ok: true, msg: `${target.name} cảm phục đại nghĩa, đồng ý quy hàng!` };
      } else {
        target.loyalty = Math.max(30, target.loyalty - 8);
        return { ok: false, msg: `${target.name} vẫn giữ khí tiết chưa chịu hàng (Trung thành địch giảm còn ${target.loyalty}).` };
      }
    }

    if (decision === "release") {
      target.isPrisonerOf = null;
      target.intimacy = this.clamp((target.intimacy || 20) + 25, 0, 100);
      this.addPrestige(30);
      return { ok: true, msg: `Đã phóng thích ${target.name} về cố hương. Thiên hạ ca ngợi lượng khoan hồng (+30 Uy danh)!` };
    }

    if (decision === "ransom") {
      const ransomGold = target.quality === "legendary" ? 460 : target.quality === "epic" ? 320 : target.quality === "rare" ? 220 : 140;
      const hostFac = ruledFac || (target.historicalFaction && this.state.factions[target.historicalFaction]?.alive ? this.state.factions[target.historicalFaction] : null);
      if (hostFac && hostFac.gold >= ransomGold) {
        hostFac.gold -= ransomGold;
      }
      target.isPrisonerOf = null;
      if (hostFac && hostFac.alive) {
        target.faction = hostFac.id;
        target.cityId = hostFac.capital || this.state.playerLoc;
      }
      this.addGold(ransomGold);
      this.addChronicle("hero", `💰 Trao trả tù binh ${target.name}, thu về ${this.fmtGold(ransomGold)} tiền chuộc sung vào quốc khố!`);
      return { ok: true, msg: `💰 Đã cho chuộc ${target.name}, quốc khố thu +${this.fmtGold(ransomGold)}!` };
    }

    if (decision === "execute") {
      target.isPrisonerOf = null;
      target.alive = false;
      target.deathYear = this.state.year;
      target.deathCause = "Bị xử trảm sau khi sa cơ";
      if (ruledFac) {
        this.handleFactionSuccession(ruledFac, target.id);
      }
      const looted = [];
      for (const slot of ["weapon", "horse", "book"]) {
        if (target.equipped[slot]) {
          const tid = target.equipped[slot];
          this.state.resources.inventory.push(tid);
          looted.push(this.getTreasureMeta(tid)?.name || tid);
          target.equipped[slot] = null;
        }
      }
      this.cleanDeadCharReferences(target.id);
      const lootTxt = looted.length ? ` Thu giữ bảo vật: ${looted.join(", ")}!` : "";
      this.addChronicle("war", `${target.name} bất khuất không hàng, đã bị xử trảm tại pháp trường.${lootTxt}`);
      return { ok: true, msg: `Đã chém đầu ${target.name}.${lootTxt}` };
    }

    return { ok: false, msg: "Lựa chọn không hợp lệ." };
  },

  /* Đại yến khao thưởng toàn bộ tướng lĩnh dưới trướng (tăng Trung thành, Sức khỏe & Thân mật đồng loạt) */
  banquetAllGenerals() {
    const p = this.getPlayer();
    const gens = this.getPlayerGenerals().filter((g) => g.id !== p?.id && g.alive);
    if (gens.length === 0) return { ok: false, msg: "Hiện chưa có thuộc tướng nào dưới trướng để mở đại yến." };

    const nowT = this.getTurnIndex();
    const lastT = this.state.lastBanquetTurn || 0;
    if (lastT > 0 && nowT - lastT < 3) {
      return { ok: false, msg: `Triều đình vừa mở Đại yến gần đây (cần chờ thêm ${3 - (nowT - lastT)} tháng để mở lại).` };
    }

    const goldCost = 140 + gens.length * 14;
    const foodCost = 180 + gens.length * 18;
    if (this.getActiveGold() < goldCost || this.getActiveFood() < foodCost) {
      return { ok: false, msg: `Cần ${this.fmtGold(goldCost)} và ${this.fmtFood(foodCost)} để mở Đại Yến khao thưởng ${gens.length} tướng sĩ!` };
    }

    this.spendGold(goldCost);
    this.spendFood(foodCost);
    this.state.lastBanquetTurn = nowT;

    for (const g of gens) {
      g.loyalty = this.clamp((g.loyalty || 80) + 10, 0, 100);
      g.intimacy = this.clamp((g.intimacy || 20) + 12, 0, 100);
      g.health = Math.min(100, (g.health || 85) + 12);
      if (g.wounded && g.health >= 65) g.wounded = false;
    }
    this.addPrestige(25);
    this.addChronicle("hero", `🍶 Đại yến ba quân: ${p.name} mở tiệc khao thưởng ${gens.length} văn thần võ tướng, lòng quân phấn chấn (+10 Trung thành)!`);
    return {
      ok: true,
      msg: `🍶 Đại yến thành công! Toàn bộ ${gens.length} tướng sĩ tăng +10 Trung thành, +12 Sức khỏe (-${this.fmtGold(goldCost)}, -${this.fmtFood(foodCost)})!`
    };
  },

  /* Rèn luyện chuyên sâu chỉ số cho tướng lĩnh tại Diễn Võ Đường / Giảng Kinh Đường (1 lần / năm / tướng) */
  trainGeneralStat(charId, statKey = "war") {
    const ch = this.getChar(charId);
    const p = this.getPlayer();
    if (!ch || !ch.alive) return { ok: false, msg: "Nhân vật không khả dụng." };
    const isOurs = ch.id === p?.id || ch.faction === "player_faction" || ch.faction === "player_retinue";
    if (!isOurs) return { ok: false, msg: "Chỉ có thể bồi dưỡng rèn luyện tướng lĩnh thuộc phe ta." };
    if (!["war", "int", "pol", "lead"].includes(statKey)) return { ok: false, msg: "Chỉ số rèn luyện không hợp lệ." };
    if ((ch[statKey] || 0) >= 99) return { ok: false, msg: `Chỉ số này của ${ch.name} đã đạt cảnh giới đỉnh phong (99)!` };
    if (ch.lastTrainedYear === this.state.year) {
      return { ok: false, msg: `${ch.name} đã hoàn thành khóa lịch luyện trong năm ${this.state.year} (mỗi năm tối đa 1 lần/người).` };
    }
    const cost = 160;
    if (this.getActiveGold() < cost) {
      return { ok: false, msg: `Cần ${this.fmtGold(cost)} kinh phí mở khóa rèn luyện chuyên sâu.` };
    }
    this.spendGold(cost);
    ch.lastTrainedYear = this.state.year;

    const hostCity = this.getCity(ch.cityId) || this.getCity(this.state.playerLoc);
    const bLv = statKey === "war" || statKey === "lead" ? hostCity?.buildings?.barracks || 1 : hostCity?.buildings?.academy || 1;
    const gain = bLv >= 6 ? 3 : 2;
    ch[statKey] = Math.min(99, (ch[statKey] || 60) + gain);
    if (ch.id !== p?.id) ch.loyalty = this.clamp((ch.loyalty || 80) + 5, 0, 100);

    const names = { war: "Võ Lực", int: "Trí Tuệ", pol: "Chính Trị", lead: "Thống Soái" };
    return {
      ok: true,
      msg: `🎯 ${ch.name} khổ luyện tại ${hostCity?.name || "doanh trại"}: ${names[statKey]} +${gain} (lên ${ch[statKey]})!`
    };
  },

  /* ==========================================================================
     NỘI CHÍNH, 6 CÔNG TRÌNH & ỦY NHIỆM THÁI THÚ (AUTO-GOVERNOR)
     ========================================================================== */

  canManageCity(cityId) {
    const city = this.getCity(cityId);
    if (!city) return false;
    if (city.owner === "player_faction") return true;
    if (this.state.stage === "vassal" && this.state.governedCityId === cityId) return true;
    return false;
  },

  getCityAdminStats(city) {
    const gov = this.getChar(city.governorId);
    const vice = this.getChar(city.viceGovernorId);
    const gEff = gov && gov.alive ? this.getEffectiveStats(gov) : { war: 52, int: 54, pol: 56, lead: 54, cha: 54 };
    const vEff = vice && vice.alive ? this.getEffectiveStats(vice) : null;
    return {
      pol: Math.round(gEff.pol + (vEff ? vEff.pol * 0.35 : 0)),
      int: Math.round(gEff.int + (vEff ? vEff.int * 0.35 : 0)),
      lead: Math.round(gEff.lead + (vEff ? vEff.lead * 0.35 : 0)),
      cha: Math.round(gEff.cha + (vEff ? vEff.cha * 0.35 : 0)),
      war: Math.round(gEff.war + (vEff ? vEff.war * 0.35 : 0)),
      gov,
      vice
    };
  },

  upgradeBuilding(cityId, bKey) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Ngài không nắm quyền nội chính thành này." };
    const city = this.getCity(cityId);
    const meta = BUILDINGS_META[bKey];
    if (!meta) return { ok: false, msg: "Công trình không hợp lệ." };
    const curLv = city.buildings[bKey] || 1;
    if (curLv >= 10) return { ok: false, msg: `${meta.name} đã đạt cấp tối đa (Cấp 10).` };

    const adm = this.getCityAdminStats(city);
    const polDiscount = Math.min(0.35, adm.pol * 0.0024);
    const cost = Math.round(meta.baseCost * (1 + curLv * 0.55) * (1 - polDiscount));
    if (this.getActiveGold() < cost) {
      return { ok: false, msg: `Cần ${cost} Ngân lượng để nâng cấp ${meta.name} lên Cấp ${curLv + 1}.` };
    }
    this.spendGold(cost);
    city.buildings[bKey] = curLv + 1;
    if (bKey === "wall") {
      city.maxDefense += 90;
      city.defense = Math.min(city.maxDefense, city.defense + 90);
    }
    return { ok: true, msg: `${city.name}: Nâng cấp ${meta.name} lên Cấp ${curLv + 1} (-${cost} Vàng)!` };
  },

  setCityTax(cityId, rate) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền chỉnh thuế thành này." };
    this.state.cities[cityId].taxRate = rate;
    const lbl = rate === "low" ? "Thuế Thấp (Khoan dân)" : rate === "high" ? "Thuế Cao (Quân lương)" : "Thuế Quân Bình";
    return { ok: true, msg: `${this.state.cities[cityId].name}: Đã đặt mức ${lbl}.` };
  },

  setAllCitiesTax(rate) {
    const cities = this.getPlayerCities();
    for (const c of cities) c.taxRate = rate;
    const lbl = rate === "low" ? "Thuế Thấp" : rate === "high" ? "Thuế Cao" : "Thuế Vừa";
    return { ok: true, msg: `Đã áp dụng ${lbl} đồng loạt cho toàn bộ ${cities.length} thành trì!` };
  },

  checkCityDecreeReady(city, key) {
    if (!city) return false;
    const nowT = this.getTurnIndex();
    return city.lastDecrees?.[key] !== nowT;
  },

  markCityDecreeUsed(city, key) {
    if (!city) return;
    if (!city.lastDecrees) city.lastDecrees = {};
    city.lastDecrees[key] = this.getTurnIndex();
  },

  patrolCity(cityId) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền tuần tra thành này." };
    const city = this.getCity(cityId);
    if (!this.checkCityDecreeReady(city, "patrol")) {
      return { ok: false, msg: `${city.name} đã thực hiện Tuần tra trị an trong tháng này.` };
    }
    if (this.getActiveGold() < 60) return { ok: false, msg: "Cần 60 Vàng chi phí tuần tra trị an." };
    this.spendGold(60);
    this.markCityDecreeUsed(city, "patrol");
    const adm = this.getCityAdminStats(city);
    const gain = 10 + Math.floor(adm.lead / 14);
    city.security = this.clamp(city.security + gain, 0, 100);
    city.publicOrder = this.clamp(city.publicOrder + Math.floor(gain * 0.6), 0, 100);
    return { ok: true, msg: `${city.name}: Tuần tra dẹp trộm cướp, Trị an +${gain}, Dân tâm ổn định!` };
  },

  reliefCity(cityId) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền cứu tế tại đây." };
    const city = this.getCity(cityId);
    if (!this.checkCityDecreeReady(city, "relief")) {
      return { ok: false, msg: `${city.name} đã mở kho phát chẩn trong tháng này.` };
    }
    if (this.getActiveFood() < 250) return { ok: false, msg: "Cần 250 Lương thảo để mở kho phát chẩn." };
    this.spendFood(250);
    this.markCityDecreeUsed(city, "relief");
    city.publicOrder = this.clamp(city.publicOrder + 16, 0, 100);
    city.population += this.randInt(1800, 3600);
    this.addPrestige(15);
    return { ok: true, msg: `${city.name}: Mở kho lương cứu tế bách tính, Dân tâm +16, Dân số tăng mạnh (+15 Uy danh)!` };
  },

  reclaimLand(cityId) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền khẩn hoang tại thành này." };
    const city = this.getCity(cityId);
    if (!this.checkCityDecreeReady(city, "reclaim")) {
      return { ok: false, msg: `${city.name} đã tổ chức khẩn hoang đồn điền trong tháng này.` };
    }
    if (this.getActiveGold() < 120) return { ok: false, msg: "Cần 120 Vàng để khai khẩn đồn điền." };
    this.spendGold(120);
    this.markCityDecreeUsed(city, "reclaim");
    const adm = this.getCityAdminStats(city);
    const popGain = this.randInt(3200, 5200) + Math.round(adm.pol * 25);
    const foodBonus = Math.round(140 + adm.pol * 2.2);
    city.population += popGain;
    this.addFood(foodBonus);
    city.publicOrder = this.clamp(city.publicOrder + 4, 0, 100);
    return { ok: true, msg: `${city.name}: Khẩn hoang lập đồn điền! Dân số +${popGain.toLocaleString("en-US")}, thu thêm +${foodBonus} Lương thảo!` };
  },

  promoteTrade(cityId) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền chiêu thương tại thành này." };
    const city = this.getCity(cityId);
    if (!this.checkCityDecreeReady(city, "trade")) {
      return { ok: false, msg: `${city.name} đã mở hội chợ chiêu thương trong tháng này.` };
    }
    if (this.getActiveFood() < 180) return { ok: false, msg: "Cần 180 Lương thảo để mở hội chợ giao thương." };
    this.spendFood(180);
    this.markCityDecreeUsed(city, "trade");
    const adm = this.getCityAdminStats(city);
    const goldGain = Math.round(160 + city.buildings.market * 38 + adm.cha * 2.1);
    this.addGold(goldGain);
    city.publicOrder = this.clamp(city.publicOrder + 5, 0, 100);
    this.addPrestige(10);
    return { ok: true, msg: `${city.name}: Mở hội chợ chiêu thương sầm uất! Thu +${goldGain} Vàng, Dân tâm +5!` };
  },

  repairCityWalls(cityId) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền tu sửa thành này." };
    const city = this.getCity(cityId);
    if (city.defense >= city.maxDefense) return { ok: false, msg: `Tường thành ${city.name} hiện đã kiên cố tối đa (${city.maxDefense}).` };
    if (this.getActiveGold() < 90) return { ok: false, msg: "Cần 90 Vàng để gia cố tường thành khẩn cấp." };
    this.spendGold(90);
    const heal = Math.max(120, Math.round(city.maxDefense * 0.4));
    city.defense = Math.min(city.maxDefense, city.defense + heal);
    return { ok: true, msg: `${city.name}: Gia cố thành lũy khẩn cấp (+${heal} Phòng thủ, hiện ${city.defense}/${city.maxDefense})!` };
  },

  /* Chính sách đồng loạt toàn quốc: An dân cứu tế các thành bất ổn hoặc Khẩn hoang đồng loạt */
  batchCivicPolicyAllCities(mode = "stabilize") {
    const myCities = this.getPlayerCities();
    if (myCities.length === 0) return { ok: false, msg: "Chưa có thành trì để thi hành chính sách." };
    let count = 0;
    if (mode === "stabilize") {
      const needy = [...myCities].sort((a, b) => a.publicOrder - b.publicOrder);
      for (const c of needy) {
        let acted = false;
        if (c.publicOrder < 78 && this.checkCityDecreeReady(c, "relief") && this.getActiveFood() >= 250) {
          if (this.reliefCity(c.id).ok) acted = true;
        }
        if (c.security < 78 && this.checkCityDecreeReady(c, "patrol") && this.getActiveGold() >= 60) {
          if (this.patrolCity(c.id).ok) acted = true;
        }
        if (c.defense < c.maxDefense && this.getActiveGold() >= 90) {
          if (this.repairCityWalls(c.id).ok) acted = true;
        }
        if (acted) count++;
      }
      if (count === 0) return { ok: false, msg: "Toàn bộ thành trì đã ổn định Dân tâm/Trị an/Tường thành (hoặc đã thực hiện trong tháng)." };
      return { ok: true, msg: `🛡️ Đã thi hành An Dân & Tu Bổ đồng loạt cho ${count} thành trì cần kíp!` };
    }

    if (mode === "reclaim") {
      const sorted = [...myCities].sort((a, b) => a.population - b.population);
      for (const c of sorted) {
        if (this.getActiveGold() < 120) break;
        if (this.checkCityDecreeReady(c, "reclaim") && this.reclaimLand(c.id).ok) count++;
      }
      if (count === 0) return { ok: false, msg: "Các thành đã khẩn hoang trong tháng này hoặc không đủ Vàng." };
      return { ok: true, msg: `🌾 Đã tổ chức Khẩn Hoang Đồn Điền đồng loạt tại ${count} thành trì!` };
    }
    return { ok: false, msg: "Chính sách không hợp lệ." };
  },

  /* Thường Bình Thương — Giao dịch cân đối Quân Lương & Ngân Lượng Quốc Khố theo mùa */
  getGrainMarketRates() {
    const seasonId = this.getSeason().id;
    const isMerchant = this.state?.origin === "merchant";
    // Số thạch lương mua được bằng 100 lượng vàng & số lượng vàng thu về khi bán 1.000 thạch lương
    let foodPer100Gold = seasonId === "autumn" ? 480 : seasonId === "winter" ? 320 : 400;
    let goldPer1000Food = seasonId === "winter" ? 245 : seasonId === "autumn" ? 175 : 205;
    if (isMerchant) {
      foodPer100Gold = Math.round(foodPer100Gold * 1.15);
      goldPer1000Food = Math.round(goldPer1000Food * 1.15);
    }
    return { foodPer100Gold, goldPer1000Food, seasonName: this.getSeason().name };
  },

  tradeTreasuryGrain(mode, foodAmount = 5000) {
    const amt = Math.max(500, Math.floor(Number(foodAmount) || 5000));
    const rates = this.getGrainMarketRates();
    if (mode === "buy") {
      const goldCost = Math.max(20, Math.round((amt / rates.foodPer100Gold) * 100));
      if (this.getActiveGold() < goldCost) {
        return { ok: false, msg: `Cần ${this.fmtGold(goldCost)} để thu mua ${this.fmtFood(amt)} tại Thường Bình Thương!` };
      }
      this.spendGold(goldCost);
      this.addFood(amt);
      return {
        ok: true,
        msg: `⚖️ Thường Bình Thương (${rates.seasonName}): Đã xuất ${this.fmtGold(goldCost)} thu mua +${this.fmtFood(amt)} nạp vào kho lương!`
      };
    }
    if (mode === "sell") {
      if (this.getActiveFood() < amt + 300) {
        return { ok: false, msg: `Cần giữ lại tối thiểu 300 thạch lương dự phòng (hiện không đủ ${this.fmtFood(amt)} để xuất bán)!` };
      }
      const goldGain = Math.max(15, Math.round((amt / 1000) * rates.goldPer1000Food));
      this.spendFood(amt);
      this.addGold(goldGain);
      return {
        ok: true,
        msg: `⚖️ Thường Bình Thương (${rates.seasonName}): Đã bán ${this.fmtFood(amt)} lương dư, thu về +${this.fmtGold(goldGain)}!`
      };
    }
    return { ok: false, msg: "Phương thức giao dịch không hợp lệ." };
  },

  assignGovernor(cityId, charId) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền bổ nhiệm Thái thú." };
    const city = this.getCity(cityId);
    if (!charId) {
      city.governorId = null;
      return { ok: true, msg: `Đã để trống chức Thái thú tại ${city.name}.` };
    }
    const ch = this.getChar(charId);
    if (!ch || !ch.alive || ch.isPrisonerOf || (ch.faction !== "player_faction" && ch.id !== this.state.playerId)) {
      return { ok: false, msg: "Tướng được chọn không hợp lệ." };
    }
    if (this.getAge(ch) < 16) {
      return { ok: false, msg: `${ch.name} chưa tròn 16 tuổi trưởng thành, chưa thể nhận ấn Thái thú!` };
    }
    // Gỡ khỏi vị trí cũ (Thái thú hoặc Phó tướng ở thành khác) để 1 tướng chỉ trấn 1 thành
    for (const c of this.getPlayerCities()) {
      if (c.governorId === charId) c.governorId = null;
      if (c.viceGovernorId === charId) c.viceGovernorId = null;
    }
    city.governorId = charId;
    ch.cityId = cityId;
    return { ok: true, msg: `Đã bổ nhiệm ${ch.name} làm Thái Thú trấn thủ ${city.name}!` };
  },

  assignViceGovernor(cityId, charId) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền bổ nhiệm Phó tướng." };
    const city = this.getCity(cityId);
    if (!charId) {
      city.viceGovernorId = null;
      return { ok: true, msg: `Đã miễn nhiệm Phó tướng / Quân sư tại ${city.name}.` };
    }
    const ch = this.getChar(charId);
    if (!ch || !ch.alive || ch.isPrisonerOf || (ch.faction !== "player_faction" && ch.id !== this.state.playerId)) {
      return { ok: false, msg: "Nhân vật được chọn không hợp lệ." };
    }
    if (this.getAge(ch) < 16) {
      return { ok: false, msg: `${ch.name} chưa đủ 16 tuổi để đảm nhiệm chức Phó tướng!` };
    }
    if (city.governorId === charId) {
      return { ok: false, msg: `${ch.name} đang là Thái Thú của chính thành này.` };
    }
    for (const c of this.getPlayerCities()) {
      if (c.governorId === charId) c.governorId = null;
      if (c.viceGovernorId === charId) c.viceGovernorId = null;
    }
    city.viceGovernorId = charId;
    ch.cityId = cityId;
    return { ok: true, msg: `Đã bổ nhiệm ${ch.name} làm Phó Tướng / Quân Sư hiệp trợ ${city.name} (+35% chỉ số nội chính & phòng thủ)!` };
  },

  autoAssignAllGovernors() {
    const myCities = this.getPlayerCities();
    if (myCities.length === 0) return { ok: false, msg: "Chưa có thành trì để bổ nhiệm." };
    const pool = this.getPlayerGenerals().filter((g) => g.alive && !g.isPrisonerOf && this.getAge(g) >= 16);
    if (pool.length === 0) return { ok: false, msg: "Không có tướng trưởng thành khả dụng." };

    for (const c of myCities) {
      c.governorId = null;
      c.viceGovernorId = null;
    }

    const used = new Set();
    const isFrontline = (c) => c.links.some((nid) => this.state.cities[nid] && this.state.cities[nid].owner !== "player_faction");
    const sortedCities = [...myCities].sort((a, b) => a.tier - b.tier || (isFrontline(b) ? 1 : 0) - (isFrontline(a) ? 1 : 0));

    let assignedCount = 0;
    for (const c of sortedCities) {
      const front = isFrontline(c);
      const avail = pool.filter((g) => !used.has(g.id));
      if (avail.length === 0) break;
      avail.sort((a, b) => {
        const ea = this.getEffectiveStats(a);
        const eb = this.getEffectiveStats(b);
        const sa = front ? ea.lead * 1.2 + ea.war * 0.9 + ea.pol * 0.5 : ea.pol * 1.4 + ea.int * 0.8 + ea.cha * 0.6;
        const sb = front ? eb.lead * 1.2 + eb.war * 0.9 + eb.pol * 0.5 : eb.pol * 1.4 + eb.int * 0.8 + eb.cha * 0.6;
        return sb - sa;
      });
      const pickG = avail[0];
      c.governorId = pickG.id;
      pickG.cityId = c.id;
      used.add(pickG.id);
      assignedCount++;
    }

    // Nếu còn dư tướng -> bổ nhiệm làm Phó Tướng cho các thành trọng điểm (Kinh đô / Châu phủ / Tiền tuyến)
    let viceCount = 0;
    for (const c of sortedCities) {
      const avail = pool.filter((g) => !used.has(g.id));
      if (avail.length === 0) break;
      const pickV = avail[0];
      c.viceGovernorId = pickV.id;
      pickV.cityId = c.id;
      used.add(pickV.id);
      viceCount++;
    }

    return {
      ok: true,
      msg: `Đã tự động điều phối tối ưu ${assignedCount} Thái Thú & ${viceCount} Phó Tướng (tiền tuyến ưu tiên Võ/Thống, hậu phương ưu tiên Chính trị)!`
    };
  },

  calcCityMonthlyEconomy(c, season, playerTech, isPlayer, isAIWarlord) {
    const adm = this.getCityAdminStats(c);
    const taxMult = c.taxRate === "high" ? 1.45 : c.taxRate === "low" ? 0.65 : 1.0;
    const popFactor = c.population / 75000;
    const autumnMult = season.id === "autumn" ? 1.5 : 1.0;
    const sec = c.security ?? 75;
    const secGoldMult = sec >= 80 ? 1.06 : sec < 40 ? 0.9 : 1.0;

    // Thu thuế lượng vàng & thu hoạch thạch lương (phụ thuộc số dân + công trình + chính trị + trị an)
    const merchantOriginBonus = isPlayer && this.state?.origin === "merchant" ? 0.15 : 0;
    const goldGain = Math.round(
      (60 + c.buildings.market * 38) *
        popFactor *
        taxMult *
        secGoldMult *
        (0.8 + adm.pol / 220) *
        (1 + (isPlayer ? playerTech.goldRate + merchantOriginBonus : isAIWarlord ? 0.24 : 0))
    );
    const foodGain = Math.round(
      (135 + c.buildings.farm * 75) *
        popFactor *
        autumnMult *
        (0.8 + adm.pol / 220) *
        (1 + (isPlayer ? playerTech.foodRate : isAIWarlord ? 0.28 : 0))
    );

    // Tiêu hao VÀNG theo số binh (quân hướng) + số dân (hành chính trị an)
    const unitGoldRates = { infantry: 0.02, archer: 0.022, cavalry: 0.034, navy: 0.028, siege: 0.045 };
    let rawTroopGold = 0;
    let rawTroopFood = 0;
    for (const [uk, cnt] of Object.entries(c.units)) {
      const n = cnt || 0;
      rawTroopGold += n * (unitGoldRates[uk] || 0.022);
      rawTroopFood += n * (UNIT_TYPES[uk]?.foodUpkeep || 0.09);
    }

    const saveMult = isPlayer ? 1 - Math.min(0.4, playerTech.supplySave || 0) : isAIWarlord ? 0.82 : 1.0;
    const troopGoldCost = Math.round(rawTroopGold * saveMult);
    const popGoldCost = Math.round(c.population / 5500);
    const goldUpkeep = troopGoldCost + popGoldCost;

    // Tiêu hao LƯƠNG THẢO theo số binh (quân lương) + số dân (dân thực, mùa đông tăng +25%)
    const troopFoodCost = Math.round(rawTroopFood * saveMult);
    const popFoodCost = Math.round((c.population / 2400) * (season.id === "winter" ? 1.25 : 1.0));
    const foodUpkeep = troopFoodCost + popFoodCost;

    const techGain = isPlayer
      ? Math.max(2, Math.round((c.buildings.academy * 2.2 + adm.int / 38) * (1 + playerTech.techRate)))
      : 0;

    return {
      adm,
      goldGain,
      troopGoldCost,
      popGoldCost,
      goldUpkeep,
      foodGain,
      troopFoodCost,
      popFoodCost,
      foodUpkeep,
      techGain
    };
  },

  getEconomySummary() {
    const myCities = this.getPlayerCities();
    const season = this.getSeason();
    const tech = this.getTechBonuses();
    const cab = this.getCourtCabinetBonuses();
    let grossGold = 0;
    let troopGoldCost = 0;
    let popGoldCost = 0;
    let grossFood = 0;
    let troopFoodCost = 0;
    let popFoodCost = 0;
    let totalUpkeep = 0;
    let totalTech = 0;
    let totalPop = 0;
    let totalTroops = 0;

    for (const c of myCities) {
      const ce = this.calcCityMonthlyEconomy(c, season, tech, true, false);
      grossGold += ce.goldGain;
      troopGoldCost += ce.troopGoldCost;
      popGoldCost += ce.popGoldCost;
      grossFood += ce.foodGain;
      troopFoodCost += ce.troopFoodCost;
      popFoodCost += ce.popFoodCost;
      totalUpkeep += ce.foodUpkeep;
      totalTech += ce.techGain;
      totalPop += c.population || 0;
      totalTroops += this.getTotalUnits(c.units);
    }

    const nowT = this.getTurnIndex();
    const activeTradePartners = Object.entries(this.state.tradePacts || {}).filter(
      ([fid, until]) => until > nowT && this.state.factions[fid]?.alive
    ).length;
    const tradeIncome = activeTradePartners * 45;

    const salaryCost = cab.totalSalary || 0;
    const totalGoldOut = troopGoldCost + popGoldCost + salaryCost;
    const totalGoldIn = grossGold + tradeIncome;
    return {
      grossGold: totalGoldIn,
      tradeIncome,
      activeTradePartners,
      troopGoldCost,
      popGoldCost,
      salaryCost,
      totalGoldOut,
      netGold: totalGoldIn - totalGoldOut,
      annualGoldOut: totalGoldOut * 12,
      grossFood,
      troopFoodCost,
      popFoodCost,
      totalUpkeep,
      netFood: grossFood - totalUpkeep,
      annualFoodOut: totalUpkeep * 12,
      totalPop,
      totalTroops,
      totalTech,
      cabinet: cab
    };
  },

  setCityAutoMode(cityId, mode) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền ủy nhiệm thành này." };
    this.state.cities[cityId].autoMode = mode;
    return { ok: true, msg: `Đã cập nhật chế độ Ủy nhiệm Thái thú cho ${this.state.cities[cityId].name}.` };
  },

  setBatchAutoMode(mode) {
    const cities = this.getPlayerCities();
    for (const c of cities) {
      c.autoMode = mode;
    }
    return { ok: true, msg: `Đã áp dụng Ủy nhiệm Thái thú (${mode}) cho toàn bộ ${cities.length} thành trì!` };
  },

  /* ---------------- CÁC TÍNH NĂNG NÂNG CẤP NHANH (QUICK UPGRADES) ---------------- */
  quickUpgradeCityAll(cityId) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền nâng cấp thành này." };
    const city = this.getCity(cityId);
    const done = [];
    for (const bk of Object.keys(BUILDINGS_META)) {
      if ((city.buildings[bk] || 1) >= 10) continue;
      const r = this.upgradeBuilding(cityId, bk);
      if (r.ok) done.push(`${BUILDINGS_META[bk].name} Cấp ${city.buildings[bk]}`);
    }
    if (done.length === 0) return { ok: false, msg: `Không đủ Vàng hoặc tất cả công trình tại ${city.name} đã đạt Cấp 10.` };
    return { ok: true, msg: `⚡ Nâng nhanh ${city.name}: ${done.join(", ")}!` };
  },

  quickUpgradeBuildingToMax(cityId, bKey) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền nâng cấp thành này." };
    const city = this.getCity(cityId);
    const meta = BUILDINGS_META[bKey];
    if (!meta) return { ok: false, msg: "Công trình không hợp lệ." };
    const startLv = city.buildings[bKey] || 1;
    let count = 0;
    while ((city.buildings[bKey] || 1) < 10) {
      const r = this.upgradeBuilding(cityId, bKey);
      if (!r.ok) break;
      count++;
    }
    if (count === 0) return { ok: false, msg: `Chưa đủ Vàng nâng ${meta.name} hoặc đã đạt Cấp 10.` };
    return { ok: true, msg: `⚡ ${city.name}: Nâng liên tiếp ${meta.name} từ Cấp ${startLv} → Cấp ${city.buildings[bKey]} (+${count} cấp)!` };
  },

  quickUpgradeAllCitiesByType(bKey) {
    const meta = BUILDINGS_META[bKey];
    if (!meta) return { ok: false, msg: "Công trình không hợp lệ." };
    const cities = [...this.getPlayerCities()].sort((a, b) => (a.buildings[bKey] || 1) - (b.buildings[bKey] || 1));
    let count = 0;
    for (const c of cities) {
      if ((c.buildings[bKey] || 1) >= 10) continue;
      const r = this.upgradeBuilding(c.id, bKey);
      if (r.ok) count++;
    }
    if (count === 0) return { ok: false, msg: `Không đủ Vàng nâng ${meta.name} hoặc toàn quốc đã đạt Cấp 10.` };
    return { ok: true, msg: `🏗️ Nâng cấp đồng loạt: Đã nâng +1 cấp ${meta.name} tại ${count}/${cities.length} thành trì!` };
  },

  quickDevelopCityPackage(cityId) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không có quyền chỉnh đốn thành này." };
    const city = this.getCity(cityId);
    const notes = [];
    if (city.security < 85 && this.getActiveGold() >= 60) {
      if (this.patrolCity(cityId).ok) notes.push("Tuần tra");
    }
    if (city.publicOrder < 82 && this.getActiveFood() >= 250) {
      if (this.reliefCity(cityId).ok) notes.push("Cứu tế");
    }
    if (city.defense < city.maxDefense && this.getActiveGold() >= 90) {
      if (this.repairCityWalls(cityId).ok) notes.push("Gia cố tường");
    }
    if (notes.length === 0) {
      return { ok: false, msg: `${city.name} hiện đã ổn định (hoặc chưa đủ Vàng/Lương cho gói chấn hưng).` };
    }
    return { ok: true, msg: `✨ Gói chấn hưng ${city.name}: Đã thực hiện ${notes.join(" + ")}!` };
  },

  /* ==========================================================================
     QUÂN SỰ: CHIÊU MỘ 5 BINH CHỦNG, ĐIỀU QUÂN & TRẬN CHIẾN THEO HIỆP
     ========================================================================== */

  /* ==========================================================================
     QUÂN SỰ: GIỚI HẠN ĐẠI DOANH 10 VẠN QUÂN, CHIÊU MỘ, GOM BINH VÙNG & XUẤT CHINH
     ========================================================================== */

  getCityGarrisonBreakdown(cityOrId) {
    const city = typeof cityOrId === "string" ? this.getCity(cityOrId) : cityOrId;
    if (!city) {
      return { max: 20000, baseTier: 6000, barracksCap: 4500, wallCap: 1500, popCap: 5000, orderCap: 0, govCap: 0, stageCap: 0, techCap: 0 };
    }
    const baseTier = city.tier === 1 ? 16000 : city.tier === 2 ? 12000 : city.tier === 3 ? 8000 : 6000;
    const bLv = city.buildings?.barracks || 1;
    const wLv = city.buildings?.wall || 1;
    const barracksCap = bLv >= 10 ? 52000 : bLv * 4500;
    const wallCap = wLv * 1500;
    const popCap = Math.min(18000, Math.floor((city.population || 0) / 22));
    const orderCap = (city.publicOrder || 0) >= 80 ? 5000 : 0;

    const adm = this.getCityAdminStats(city);
    const govLead = adm.gov && adm.gov.alive ? this.getEffectiveStats(adm.gov).lead : 0;
    const govCap = govLead >= 92 ? 9000 : govLead >= 82 ? 5000 : 0;

    const isPlayerCity = city.owner === "player_faction";
    const stage = isPlayerCity ? this.state?.stage : "warlord";
    const stageCap = stage === "emperor" ? 10000 : stage === "king" ? 5000 : 0;
    const milTechCount = isPlayerCity
      ? (this.state?.unlockedTechs || []).filter((tid) => {
          const br = TECH_TREE_DATA.find((t) => t.id === tid)?.branch;
          return br === "Binh Chế" || br === "Quân Sự";
        }).length
      : 0;
    const techCap = milTechCount * 2500;

    const raw = baseTier + barracksCap + wallCap + popCap + orderCap + govCap + stageCap + techCap;
    const max = Math.min(100000, raw);
    return {
      max,
      raw,
      baseTier,
      barracksLv: bLv,
      barracksCap,
      wallLv: wLv,
      wallCap,
      popCap,
      orderCap,
      govLead,
      govCap,
      stageCap,
      techCap,
      reached10Van: max >= 100000
    };
  },

  getCityMaxGarrison(cityOrId) {
    return this.getCityGarrisonBreakdown(cityOrId).max;
  },

  getUnitRecruitUnitCost(city, unitType) {
    const meta = UNIT_TYPES[unitType];
    if (!meta) return { goldPerUnit: 1, foodPerUnit: 0.35 };
    const forgeDiscount = Math.min(0.25, ((city.buildings?.forge || 1) - 1) * 0.03);
    const springDiscount = this.getSeason().id === "spring" ? 0.8 : 1.0;
    return {
      goldPerUnit: meta.goldCost * 0.45 * (1 - forgeDiscount) * springDiscount,
      foodPerUnit: 0.35
    };
  },

  recruitCityTroops(cityId, unitType, amount) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không thể tuyển quân tại thành này." };
    const city = this.getCity(cityId);
    const meta = UNIT_TYPES[unitType];
    amount = Math.floor(Number(amount) || 0);
    if (!meta || amount <= 0) return { ok: false, msg: "Binh chủng hoặc số lượng không hợp lệ." };
    if (unitType === "navy" && !city.isNaval) {
      return { ok: false, msg: `${city.name} không giáp sông lớn/biển để đóng Thủy quân!` };
    }

    const maxGarrison = this.getCityMaxGarrison(city);
    const curTroops = this.getTotalUnits(city.units);
    if (curTroops + amount > maxGarrison) {
      const room = Math.max(0, maxGarrison - curTroops);
      return {
        ok: false,
        msg: `Doanh trại ${city.name} hiện chứa tối đa ${this.fmtTroops(maxGarrison)} (còn trống ${this.fmtTroops(room)}; nâng Doanh Trại/Tường Thành/Dân số/Thái thú để mở tối đa 10 vạn quân)!`
      };
    }

    const minReservePop = 12000;
    if ((city.population || 0) - amount < minReservePop) {
      return {
        ok: false,
        msg: `Dân số ${city.name} (${this.fmtPop(city.population)}) không đủ tráng đinh để mộ thêm ${this.fmtTroops(amount)} (cần giữ tối thiểu 1,2 vạn dân sản xuất — hãy Khẩn hoang / Cứu tế)!`
      };
    }

    const { goldPerUnit, foodPerUnit } = this.getUnitRecruitUnitCost(city, unitType);
    const goldCost = Math.max(10, Math.round(goldPerUnit * amount));
    const foodCost = Math.max(5, Math.round(foodPerUnit * amount));

    if (this.getActiveGold() < goldCost || this.getActiveFood() < foodCost) {
      return { ok: false, msg: `Cần ${this.fmtGold(goldCost)} và ${this.fmtFood(foodCost)} để tuyển ${this.fmtTroops(amount)} ${meta.name}.` };
    }

    this.spendGold(goldCost);
    this.spendFood(foodCost);
    city.units[unitType] = (city.units[unitType] || 0) + amount;
    city.population = Math.max(minReservePop, city.population - amount);
    return {
      ok: true,
      msg: `${city.name}: Tuyển thành công ${this.fmtTroops(amount)} ${meta.name} (Đồn trú: ${this.fmtTroops(this.getTotalUnits(city.units))}/${this.fmtTroops(maxGarrison)})!`
    };
  },

  recruitCityTroopsMax(cityId, unitType, maxCapBatch = 25000) {
    if (!this.canManageCity(cityId)) return { ok: false, msg: "Không thể tuyển quân tại thành này." };
    const city = this.getCity(cityId);
    const meta = UNIT_TYPES[unitType];
    if (!city || !meta) return { ok: false, msg: "Binh chủng không hợp lệ." };
    if (unitType === "navy" && !city.isNaval) {
      return { ok: false, msg: `${city.name} không giáp sông lớn/biển để đóng Thủy quân!` };
    }
    const maxGarrison = this.getCityMaxGarrison(city);
    const room = Math.max(0, maxGarrison - this.getTotalUnits(city.units));
    if (room <= 0) {
      return { ok: false, msg: `${city.name} đã đạt giới hạn đồn trú tối đa (${this.fmtTroops(maxGarrison)}).` };
    }
    const popAvail = Math.max(0, (city.population || 0) - 12000);
    if (popAvail < 100) {
      return { ok: false, msg: `Dân số ${city.name} cần trên 1,2 vạn dân để tiếp tục mộ binh.` };
    }
    const { goldPerUnit, foodPerUnit } = this.getUnitRecruitUnitCost(city, unitType);
    const byGold = Math.floor(this.getActiveGold() / Math.max(0.1, goldPerUnit));
    const byFood = Math.floor(this.getActiveFood() / Math.max(0.05, foodPerUnit));
    const bestAmt = Math.min(room, popAvail, byGold, byFood, maxCapBatch);
    if (bestAmt < 50) {
      return { ok: false, msg: "Không đủ Vàng hoặc Lương thảo để mộ thêm đợt quân mới." };
    }
    return this.recruitCityTroops(cityId, unitType, bestAmt);
  },

  transferCityTroops(fromCityId, toCityId, amountRatio = 0.5) {
    if (!this.canManageCity(fromCityId) || !this.canManageCity(toCityId) || fromCityId === toCityId) {
      return { ok: false, msg: "Cần chọn 2 thành khác nhau thuộc quyền kiểm soát của ngài." };
    }
    const fromCity = this.getCity(fromCityId);
    const totalFrom = this.getTotalUnits(fromCity?.units);
    if (totalFrom <= 200) return { ok: false, msg: `${fromCity?.name || "Thành xuất phát"} cần giữ lại tối thiểu 200 quân thủ thành.` };

    const maxRatio = Math.min(Number(amountRatio) || 0.5, (totalFrom - 200) / totalFrom);
    const customUnits = {};
    for (const k of Object.keys(UNIT_TYPES)) {
      customUnits[k] = Math.floor((fromCity.units[k] || 0) * maxRatio);
    }
    return this.transferCustomCityTroops(fromCityId, toCityId, customUnits);
  },

  transferCustomCityTroops(fromCityId, toCityId, customUnits) {
    if (!this.canManageCity(fromCityId) || !this.canManageCity(toCityId) || fromCityId === toCityId) {
      return { ok: false, msg: "Cần chọn 2 thành khác nhau thuộc quyền kiểm soát của ngài." };
    }
    const fromCity = this.getCity(fromCityId);
    const toCity = this.getCity(toCityId);
    const ownerId = fromCity?.owner || "player_faction";
    const path = this.getFriendlyTransitPath(fromCityId, toCityId, ownerId, true);
    if (!path) {
      return { ok: false, msg: "Hai thành đang bị chia cắt đường tiếp tế — chưa có cầu nối thông suốt qua lãnh thổ phe ta (hoặc đồng minh)!" };
    }

    const totalAvail = this.getTotalUnits(fromCity.units);
    const toMax = this.getCityMaxGarrison(toCity);
    const toCur = this.getTotalUnits(toCity.units);
    let roomAtDest = Math.max(0, toMax - toCur);
    if (roomAtDest <= 0) {
      return { ok: false, msg: `${toCity.name} đã đầy sức chứa doanh trại (${this.fmtTroops(toMax)}).` };
    }

    const reqMove = {};
    let reqTotal = 0;
    for (const k of Object.keys(UNIT_TYPES)) {
      if (k === "navy" && !toCity.isNaval) {
        reqMove[k] = 0;
        continue;
      }
      const avail = Math.max(0, Math.floor(fromCity.units[k] || 0));
      const v = Math.max(0, Math.min(avail, Math.floor(Number(customUnits?.[k]) || 0)));
      reqMove[k] = v;
      reqTotal += v;
    }

    if (reqTotal <= 0) {
      return { ok: false, msg: "Chưa có binh lực hợp lệ để điều động (Thủy quân không chuyển vào thành nội địa)." };
    }

    const maxCanLeave = Math.max(0, totalAvail - 200);
    const allowedTotal = Math.min(reqTotal, maxCanLeave, roomAtDest);
    if (allowedTotal <= 0) {
      return { ok: false, msg: `Cần giữ lại tối thiểu 200 quân trấn giữ ${fromCity.name}.` };
    }

    const scale = allowedTotal < reqTotal ? allowedTotal / reqTotal : 1;
    let movedTotal = 0;
    for (const k of Object.keys(UNIT_TYPES)) {
      const m = scale < 1 ? Math.floor(reqMove[k] * scale) : reqMove[k];
      if (m > 0) {
        fromCity.units[k] -= m;
        toCity.units[k] = (toCity.units[k] || 0) + m;
        movedTotal += m;
      }
    }
    if (movedTotal <= 0) return { ok: false, msg: "Số quân điều động quá nhỏ." };

    const hops = path.length - 1;
    const supply = this.calculateMarchFoodCost(movedTotal, hops);
    if (this.getActiveFood() < supply) {
      // Hoàn lại nếu không đủ lương tiếp tế
      for (const k of Object.keys(UNIT_TYPES)) {
        const m = scale < 1 ? Math.floor(reqMove[k] * scale) : reqMove[k];
        if (m > 0) {
          fromCity.units[k] += m;
          toCity.units[k] -= m;
        }
      }
      return { ok: false, msg: `Cần ${this.fmtFood(supply)} lương thảo tiếp tế cho ${hops} chặng hành quân!` };
    }
    this.spendFood(supply);

    if (!Array.isArray(this.state.recentBattles)) this.state.recentBattles = [];
    this.state.recentBattles.push({
      fromId: fromCityId,
      toId: toCityId,
      path,
      color: "#2dd4bf",
      isTransfer: true,
      turn: this.getTurnIndex()
    });

    const hopTag = hops > 1 ? ` (${hops} chặng)` : "";
    return {
      ok: true,
      movedTotal,
      hops,
      path,
      msg: `🚚 Đã điều động ${this.fmtTroops(movedTotal)} từ ${fromCity.name} sang ${toCity.name}${hopTag} (-${this.fmtFood(supply)} tiếp tế).`
    };
  },

  /* ---------------- GOM BINH NHANH TRONG VÙNG KỀ CẬN (CHỌN SỐ QUÂN ĐỂ LẠI MỖI THÀNH) ---------------- */
  getConnectedRegionalPlayerCities(targetCityId, scope = "2") {
    const targetCity = this.getCity(targetCityId);
    if (!targetCity || targetCity.owner !== "player_faction") return [];
    const maxHops = scope === "province" ? 8 : Math.max(1, Math.min(5, Number(scope) || 2));
    const queue = [{ id: targetCityId, hops: 0 }];
    const visited = new Set([targetCityId]);
    const list = [];

    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.hops >= maxHops) continue;
      const cObj = this.getCity(cur.id);
      if (!cObj) continue;
      for (const nid of cObj.links) {
        if (visited.has(nid)) continue;
        const nb = this.getCity(nid);
        if (!nb || nb.owner !== "player_faction") continue;
        if (scope === "province" && nb.province !== targetCity.province) continue;
        visited.add(nid);
        const nextHops = cur.hops + 1;
        list.push({ city: nb, hops: nextHops });
        queue.push({ id: nid, hops: nextHops });
      }
    }
    list.sort((a, b) => a.hops - b.hops || this.getTotalUnits(b.city.units) - this.getTotalUnits(a.city.units));
    return list;
  },

  previewRegionalRally(targetCityId, scope = "2", keepPerCity = 1000) {
    const targetCity = this.getCity(targetCityId);
    if (!targetCity || targetCity.owner !== "player_faction") {
      return { sources: [], totalMove: 0, foodCost: 0, maxCap: 0, curTarget: 0, keep: 1000 };
    }
    const keep = Math.max(200, Math.floor(Number(keepPerCity) || 1000));
    const curTarget = this.getTotalUnits(targetCity.units);
    const maxCap = this.getCityMaxGarrison(targetCity);
    let roomLeft = Math.max(0, maxCap - curTarget);

    const neighbors = this.getConnectedRegionalPlayerCities(targetCityId, scope);
    const sources = [];
    let totalMove = 0;
    let foodCost = 0;

    for (const { city: src, hops } of neighbors) {
      if (roomLeft <= 0) break;
      const srcTotal = this.getTotalUnits(src.units);
      if (srcTotal <= keep) continue;

      const immovableNavy = !targetCity.isNaval ? Math.floor(src.units.navy || 0) : 0;
      const movablePool = Math.max(0, srcTotal - immovableNavy);
      const keepFromMovable = Math.max(0, keep - immovableNavy);
      const canSpare = Math.max(0, movablePool - keepFromMovable);
      const takeTotal = Math.min(canSpare, roomLeft);
      if (takeTotal <= 0) continue;

      const unitMoves = {};
      let acc = 0;
      const mKeys = Object.keys(UNIT_TYPES).filter((k) => !(k === "navy" && !targetCity.isNaval) && (src.units[k] || 0) > 0);
      for (let i = 0; i < mKeys.length; i++) {
        const k = mKeys[i];
        const share =
          i === mKeys.length - 1
            ? takeTotal - acc
            : Math.min(src.units[k] || 0, Math.floor(((src.units[k] || 0) / Math.max(1, movablePool)) * takeTotal));
        unitMoves[k] = Math.max(0, Math.min(src.units[k] || 0, share));
        acc += unitMoves[k];
      }
      if (acc <= 0) continue;

      const stepFood = Math.max(10, Math.round(this.calculateMarchFoodCost(acc, hops) * 0.65));
      sources.push({ city: src, hops, moveCount: acc, unitMoves, stepFood, leftAfter: srcTotal - acc });
      totalMove += acc;
      foodCost += stepFood;
      roomLeft -= acc;
    }

    return { sources, totalMove, foodCost, maxCap, curTarget, afterTarget: curTarget + totalMove, keep, neighborsCount: neighbors.length };
  },

  rallyRegionalTroops(targetCityId, scope = "2", keepPerCity = 1000) {
    const targetCity = this.getCity(targetCityId);
    if (!targetCity || !this.canManageCity(targetCityId)) {
      return { ok: false, msg: "Thành tập kết không thuộc quyền điều hành của ngài." };
    }
    const plan = this.previewRegionalRally(targetCityId, scope, keepPerCity);
    if (plan.neighborsCount === 0) {
      return { ok: false, msg: `Chưa có thành phe ta nào nối liền trong phạm vi đã chọn quanh ${targetCity.name}.` };
    }
    if (plan.curTarget >= plan.maxCap) {
      return { ok: false, msg: `${targetCity.name} đã đầy sức chứa doanh trại (${this.fmtTroops(plan.maxCap)}).` };
    }
    if (plan.totalMove <= 0 || plan.sources.length === 0) {
      return {
        ok: false,
        msg: `Các thành lân cận đều đang có số quân <= mức giữ lại (${this.fmtTroops(plan.keep)}/thành), không có binh dư để gom!`
      };
    }
    if (this.getActiveFood() < plan.foodCost) {
      return {
        ok: false,
        msg: `Cần ${this.fmtFood(plan.foodCost)} lương thảo tiếp tế để gom ${this.fmtTroops(plan.totalMove)} về ${targetCity.name} (hiện có ${this.fmtFood(this.getActiveFood())}).`
      };
    }

    this.spendFood(plan.foodCost);
    if (!Array.isArray(this.state.recentBattles)) this.state.recentBattles = [];

    for (const item of plan.sources) {
      for (const [k, cnt] of Object.entries(item.unitMoves)) {
        if (cnt > 0) {
          item.city.units[k] = Math.max(0, (item.city.units[k] || 0) - cnt);
          targetCity.units[k] = (targetCity.units[k] || 0) + cnt;
        }
      }
      const rPath = this.getFriendlyTransitPath(item.city.id, targetCityId, "player_faction", false) || [item.city.id, targetCityId];
      this.state.recentBattles.push({
        fromId: item.city.id,
        toId: targetCityId,
        path: rPath,
        color: "#2dd4bf",
        isTransfer: true,
        turn: this.getTurnIndex()
      });
    }

    if (plan.totalMove >= 8000) {
      this.addChronicle(
        "war",
        `📯 Hội quân đại quy mô: ${plan.sources.length} thành vùng phụ cận điều ${this.fmtTroops(plan.totalMove)} hội sư về ${targetCity.name} (đại doanh đạt ${this.fmtTroops(plan.afterTarget)})!`
      );
    }

    return {
      ok: true,
      movedTotal: plan.totalMove,
      cityCount: plan.sources.length,
      msg: `📯 Đã gom ${this.fmtTroops(plan.totalMove)} từ ${plan.sources.length} thành về ${targetCity.name} (mỗi thành giữ lại >= ${this.fmtTroops(plan.keep)}, tốn ${this.fmtFood(plan.foodCost)})!`
    };
  },

  /* Đường hành quân tiến đánh hợp lệ: chỉ đi qua thành phe ta hoặc đồng minh, bước cuối đánh thành địch (không nhảy cóc qua quan ải địch!) */
  getAttackPathToEnemy(fromCityId, targetCityId, maxHops = 3) {
    if (fromCityId === targetCityId) return null;
    const myFac = this.state.factions.player_faction;
    const nowT = this.getTurnIndex();
    const canTransit = (cid) => {
      const c = this.state.cities[cid];
      if (!c) return false;
      if (c.owner === "player_faction") return true;
      return (myFac?.allies?.[c.owner] || 0) > nowT;
    };

    const queue = [[fromCityId]];
    const visited = new Set([fromCityId]);
    while (queue.length > 0) {
      const path = queue.shift();
      if (path.length - 1 >= maxHops) continue;
      const cur = this.state.cities[path[path.length - 1]];
      if (!cur) continue;
      for (const nxt of cur.links) {
        if (nxt === targetCityId) return [...path, nxt];
        if (!visited.has(nxt) && canTransit(nxt)) {
          visited.add(nxt);
          queue.push([...path, nxt]);
        }
      }
    }
    return null;
  },

  /* ---------------- KHỞI ĐỘNG TRẬN CHIẾN (BATTLE MODAL) ---------------- */
  startUprisingBattle(targetCityId, customFactionName = "", customBanner = "", customColor = "#b91c1c") {
    const city = this.getCity(targetCityId);
    if (!city) return { ok: false, msg: "Thành không tồn tại." };
    if (city.owner === "player_faction") return { ok: false, msg: "Thành này đã thuộc về ngài." };

    const myUnits = { ...this.state.resources.personalUnits };
    const totalMy = this.getTotalUnits(myUnits);
    if (totalMy < 80) {
      return { ok: false, msg: "Cần ít nhất 80 Nghĩa quân / Thân binh để dựng cờ khởi nghĩa công thành!" };
    }

    const militiaBonus = Math.round(180 + this.state.resources.prestige * 2.2);
    myUnits.infantry += militiaBonus;

    return this.createBattleInstance({
      mode: "uprising",
      fromCityId: null,
      targetCityId,
      commanderId: this.state.playerId,
      viceId: this.getPlayerGenerals().find((g) => g.id !== this.state.playerId)?.id || null,
      atkUnits: myUnits,
      uprisingMeta: { customFactionName, customBanner, customColor, militiaBonus }
    });
  },

  startCampaignBattle(fromCityId, targetCityId, commanderId, viceId = null, deploySpec = 0.75) {
    const fromCity = this.getCity(fromCityId);
    const targetCity = this.getCity(targetCityId);
    if (!fromCity || !targetCity) return { ok: false, msg: "Thành trì không hợp lệ." };
    if (fromCity.owner !== "player_faction") return { ok: false, msg: "Thành xuất phát không thuộc phe ta." };
    if (targetCity.owner === "player_faction") return { ok: false, msg: "Mục tiêu đã thuộc phe ta." };

    const cmd = this.getChar(commanderId || this.state.playerId);
    if (!cmd || !cmd.alive || this.getAge(cmd) < 16) {
      return { ok: false, msg: "Chủ soái phải là tướng trưởng thành (>= 16 tuổi) thuộc phe ta!" };
    }
    if (cmd.wounded && cmd.health < 25) {
      return { ok: false, msg: `${cmd.name} đang trọng thương nặng (${cmd.health}%), không thể cầm quân xuất chinh!` };
    }

    const path = this.getAttackPathToEnemy(fromCityId, targetCityId, 3);
    if (!path) {
      return {
        ok: false,
        msg: "Đường tiến quân bị thành/quan ải địch chặn ngang! Phải đánh chiếm thành giáp ranh trước rồi mới tiến sâu vào nội địa!"
      };
    }

    const allyUntil = this.state.factions.player_faction?.allies?.[targetCity.owner] || 0;
    if (allyUntil > this.getTurnIndex()) {
      return { ok: false, msg: "Đang trong thời hạn Minh ước với phe này. Hãy Tuyên chiến hủy minh ước trước!" };
    }

    const totalAvail = this.getTotalUnits(fromCity.units);
    if (totalAvail < 400) {
      return { ok: false, msg: `${fromCity.name} cần tối thiểu 400 quân (để giữ lại ít nhất 200 quân thủ thành và xuất chinh >= 200 quân)!` };
    }

    const atkUnits = {};
    if (deploySpec && typeof deploySpec === "object") {
      for (const k of Object.keys(UNIT_TYPES)) {
        const avail = Math.max(0, Math.floor(fromCity.units[k] || 0));
        const req = Math.max(0, Math.floor(Number(deploySpec[k]) || 0));
        atkUnits[k] = Math.min(avail, req);
      }
      const totalSendCustom = this.getTotalUnits(atkUnits);
      if (totalSendCustom < 200) {
        return { ok: false, msg: "Cần điều động tối thiểu 200 binh sĩ để xuất chinh!" };
      }
      if (totalAvail - totalSendCustom < 200) {
        const maxSend = Math.max(0, totalAvail - 200);
        return {
          ok: false,
          msg: `Phải giữ lại tối thiểu 200 quân thủ thành ${fromCity.name} (chỉ được xuất tối đa ${maxSend.toLocaleString("vi-VN")} quân)!`
        };
      }
    } else {
      const deployPct = Number(deploySpec) || 0.75;
      const maxAllowedRatio = Math.min(deployPct, (totalAvail - 200) / totalAvail);
      for (const k of Object.keys(UNIT_TYPES)) {
        atkUnits[k] = Math.floor((fromCity.units[k] || 0) * maxAllowedRatio);
      }
    }

    const totalSend = this.getTotalUnits(atkUnits);
    if (totalSend < 200) return { ok: false, msg: "Cần xuất chinh ít nhất 200 binh sĩ (vẫn để lại tối thiểu 200 quân thủ thành)." };

    const hops = path.length - 1;
    const foodNeeded = this.calculateMarchFoodCost(totalSend, hops);
    if (this.getActiveFood() < foodNeeded) {
      return { ok: false, msg: `Đường tiếp tế (${hops} chặng) cần ${foodNeeded} Lương thảo cho chiến dịch này!` };
    }

    for (const k of Object.keys(UNIT_TYPES)) {
      fromCity.units[k] -= atkUnits[k];
    }
    this.spendFood(foodNeeded);

    if (!Array.isArray(this.state.recentBattles)) this.state.recentBattles = [];
    this.state.recentBattles.push({
      fromId: fromCityId,
      toId: targetCityId,
      path,
      color: this.state.factions.player_faction?.color || "#b91c1c",
      turn: this.getTurnIndex()
    });

    return this.createBattleInstance({
      mode: "campaign",
      fromCityId,
      targetCityId,
      commanderId: cmd.id,
      viceId: viceId && viceId !== cmd.id ? viceId : null,
      atkUnits,
      supplyPaid: foodNeeded
    });
  },

  createBattleInstance({
    mode,
    fromCityId,
    targetCityId,
    commanderId,
    viceId,
    atkUnits,
    uprisingMeta = null,
    playerIsDefender = false,
    aiFactionId = null
  }) {
    const targetCity = this.getCity(targetCityId);
    const defFactionId = targetCity.owner;

    // Tìm chủ tướng thủ thành của địch
    let defCmdId = targetCity.governorId;
    if (!defCmdId || !this.getChar(defCmdId)?.alive) {
      const facChars = Object.values(this.state.characters).filter(
        (c) => c.alive && c.appeared && c.faction === defFactionId && !c.isPrisonerOf
      );
      facChars.sort((a, b) => b.lead + b.war - (a.lead + a.war));
      defCmdId = facChars[0]?.id || null;
    }

    const tech = this.getTechBonuses();
    const maxMorale = 100 + (playerIsDefender ? 0 : tech.moraleMax);

    const battle = {
      mode,
      playerIsDefender,
      fromCityId,
      targetCityId,
      round: 1,
      maxRounds: 10,
      finished: false,
      winner: null,
      uprisingMeta,
      wallHp: targetCity.defense,
      maxWallHp: targetCity.maxDefense,
      isNavalTerrain: !!targetCity.isNaval,
      isPassTerrain: !!targetCity.isPass,
      attacker: {
        factionId: playerIsDefender ? aiFactionId : this.state.playerFactionId || "uprising",
        commanderId,
        viceId,
        homeCityId: fromCityId || null,
        units: { ...atkUnits },
        initialTotal: this.getTotalUnits(atkUnits),
        morale: maxMorale,
        duelDone: false
      },
      defender: {
        factionId: defFactionId,
        commanderId: defCmdId,
        viceId: targetCity.viceGovernorId && targetCity.viceGovernorId !== defCmdId ? targetCity.viceGovernorId : null,
        homeCityId: targetCityId,
        units: { ...targetCity.units },
        initialTotal: Math.max(1, this.getTotalUnits(targetCity.units)),
        morale: targetCity.isPass ? 110 : 100,
        duelDone: false
      },
      capturedIds: [],
      logs: [
        `Trống trận vang rền trước ${targetCity.name}${targetCity.isPass ? " (Quan ải hiểm yếu)" : ""}${targetCity.isNaval ? " (Chiến trường Thủy - Bộ)" : ""}!`
      ]
    };

    if (uprisingMeta?.militiaBonus) {
      battle.logs.push(`Trăm họ hưởng ứng đại nghĩa, ${uprisingMeta.militiaBonus} tráng đinh gia nhập nghĩa quân!`);
    }

    // Kỹ năng & Trận pháp Hiệp đồng đầu trận (Huynh đệ đồng tâm / Phu thê hợp bích / Trương Phi nộ hống)
    const atkCmd = this.getChar(battle.attacker.commanderId);
    if (atkCmd?.id === "truong_phi") {
      battle.defender.morale -= 18;
      battle.logs.push(`⚡ Trương Phi gầm thét như sấm sét khiến sĩ khí quân thủ thành giảm 18 điểm!`);
    }

    for (const side of [battle.attacker, battle.defender]) {
      const c1 = this.getChar(side.commanderId);
      const c2 = this.getChar(side.viceId);
      if (!c1 || !c2) continue;
      if (c1.swornIds?.includes(c2.id)) {
        side.morale = Math.min(125, side.morale + 10);
        side.bondBonus = 0.12;
        battle.logs.push(`🍑 Huynh đệ đồng tâm! ${c1.name} & ${c2.name} sát cánh xung trận (+10 Sĩ khí, +12% Chiến lực)!`);
      } else if (c1.spouses?.includes(c2.id)) {
        side.morale = Math.min(125, side.morale + 10);
        side.bondBonus = 0.12;
        battle.logs.push(`💞 Phu thê hợp bích! ${c1.name} & ${c2.name} song kiếm xung phong (+10 Sĩ khí, +12% Chiến lực)!`);
      } else if (c1.fatherId === c2.id || c1.motherId === c2.id || c2.fatherId === c1.id || c2.motherId === c1.id) {
        side.morale = Math.min(125, side.morale + 8);
        side.bondBonus = 0.1;
        battle.logs.push(`🦁 Hổ phụ sinh hổ tử! ${c1.name} & ${c2.name} thượng trận phụ tử binh (+8 Sĩ khí, +10% Chiến lực)!`);
      }
    }

    this.state.activeBattle = battle;
    return { ok: true, battle };
  },

  computeArmyPower(sideObj, isNavalTerrain, isAttackingWall) {
    const cmd = this.getChar(sideObj.commanderId);
    const vice = this.getChar(sideObj.viceId);
    const eff = cmd ? this.getEffectiveStats(cmd) : { war: 62, int: 60, lead: 64, pol: 55, cha: 60 };
    const viceEff = vice ? this.getEffectiveStats(vice) : null;

    const leadFactor = 0.72 + (eff.lead + (viceEff ? viceEff.lead * 0.2 : 0)) / 135;
    const isPlayerSide = sideObj.factionId === "player_faction" || sideObj.factionId === "uprising";
    const tech = isPlayerSide ? this.getTechBonuses() : {};

    // Buff rèn vũ khí giáp trụ từ Xưởng Rèn (Forge) của thành xuất binh / thủ thành (+1.5% mỗi cấp trên 1)
    const homeCity = sideObj.homeCityId ? this.getCity(sideObj.homeCityId) : null;
    const forgeBonus = homeCity ? Math.max(0, ((homeCity.buildings?.forge || 1) - 1) * 0.015) : 0;

    // Danh tướng Thủy sư Giang Đông / Kinh Châu thêm ưu thế trên chiến trường sông nước
    const NAVAL_MASTERS = new Set(["chu_du", "cam_ninh", "luc_ton", "chu_thai", "ton_kien", "ton_sach", "thai_su_tu", "lu_mong"]);
    const navalCmdBonus = isNavalTerrain && (NAVAL_MASTERS.has(cmd?.id) || NAVAL_MASTERS.has(vice?.id)) ? 0.15 : 0;

    const u = sideObj.units;
    let raw = 0;
    raw += (u.infantry || 0) * UNIT_TYPES.infantry.atk * (1 + (tech.infPower || 0));
    raw += (u.cavalry || 0) * UNIT_TYPES.cavalry.atk * (isNavalTerrain ? 0.78 : 1.15) * (1 + (tech.cavPower || 0));
    raw += (u.archer || 0) * UNIT_TYPES.archer.atk * (1 + (tech.arcPower || 0));
    raw += (u.navy || 0) * UNIT_TYPES.navy.atk * (isNavalTerrain ? 1.45 : 0.85) * (1 + (tech.navPower || 0) + navalCmdBonus);
    raw += (u.siege || 0) * (isAttackingWall ? UNIT_TYPES.siege.siege : UNIT_TYPES.siege.atk) * (1 + (tech.siegePower || 0));
    raw *= 1 + (tech.combatBonus || 0) + forgeBonus + (sideObj.bondBonus || 0);

    return { raw, leadFactor, eff, cmd };
  },

  /* Tính hệ số khắc chế 5 binh chủng: Kỵ > Bộ > Cung > Kỵ + Thủy ưu thế sông nước */
  getUnitCounterMultiplier(myUnits, enemyUnits, isNaval) {
    const myTotal = Math.max(1, this.getTotalUnits(myUnits));
    const enTotal = Math.max(1, this.getTotalUnits(enemyUnits));
    const myCav = (myUnits.cavalry || 0) / myTotal;
    const myInf = (myUnits.infantry || 0) / myTotal;
    const myArc = (myUnits.archer || 0) / myTotal;
    const myNav = (myUnits.navy || 0) / myTotal;

    const enCav = (enemyUnits.cavalry || 0) / enTotal;
    const enInf = (enemyUnits.infantry || 0) / enTotal;
    const enArc = (enemyUnits.archer || 0) / enTotal;
    const enNav = (enemyUnits.navy || 0) / enTotal;

    let bonus = 1.0;
    bonus += (myCav * enInf - enCav * myInf) * 0.25;
    bonus += (myInf * enArc - enInf * myArc) * 0.22;
    bonus += (myArc * enCav - enArc * myCav) * 0.28;
    if (isNaval && myNav > enNav) {
      bonus += (myNav - enNav) * 0.3;
    }
    return this.clamp(bonus, 0.78, 1.32);
  },

  executeBattleRound(playerTactic) {
    const b = this.state.activeBattle;
    if (!b || b.finished) return { ok: false, msg: "Trận chiến đã kết thúc." };

    const playerSide = b.playerIsDefender ? b.defender : b.attacker;
    const enemySide = b.playerIsDefender ? b.attacker : b.defender;

    // Rút quân
    if (playerTactic === "retreat") {
      b.logs.push(`🚩 Quân ta chủ động thu quân rút lui bảo toàn lực lượng!`);
      this.finishBattle(b.playerIsDefender ? "attacker" : "defender", true);
      return { ok: true, battle: b };
    }

    // AI chọn chiến thuật đối ứng
    const aiPool = b.playerIsDefender ? ["assault", "assault", "fire", "ambush"] : ["defend", "defend", "assault", "fire", "ambush"];
    const aiTactic = this.pick(aiPool);

    const atkTactic = b.playerIsDefender ? aiTactic : playerTactic;
    const defTactic = b.playerIsDefender ? playerTactic : aiTactic;

    const atkInfo = this.computeArmyPower(b.attacker, b.isNavalTerrain, b.wallHp > 0);
    const defInfo = this.computeArmyPower(b.defender, b.isNavalTerrain, false);

    // Xử lý Đấu Tướng Đơn Đả Độc Đấu (Duel — mỗi trận tối đa 1 lần khiêu chiến)
    if (playerTactic === "duel") {
      if (playerSide.duelDone) {
        b.logs.push(`⚠️ Hai bên đã giao đấu chủ tướng trong trận này, đại quân chuyển sang Tổng tấn công trực diện!`);
        playerTactic = "assault";
      } else {
        playerSide.duelDone = true;
        const myCmd = this.getChar(playerSide.commanderId) || this.getPlayer();
        const enCmd = this.getChar(enemySide.commanderId);
        const VANGUARD_HEROES = new Set(["lu_bo", "quan_vu", "trieu_van", "truong_phi", "ma_sieu", "hoang_trung", "dien_vi", "hua_chu"]);
        const wandererBonus = this.state.origin === "wanderer" && myCmd.id === this.state.playerId ? 12 : 0;
        const heroBonus = VANGUARD_HEROES.has(myCmd?.id) ? 6 : 0;
        const enHeroBonus = VANGUARD_HEROES.has(enCmd?.id) ? 6 : 0;
        const myWar = this.getEffectiveStats(myCmd).war + wandererBonus + heroBonus;
        const enWar = (enCmd ? this.getEffectiveStats(enCmd).war : 65) + enHeroBonus;
        const enName = enCmd ? enCmd.name : "Hiệu úy thủ thành";

        const myScore = myWar + this.randInt(-10, 16);
        const enScore = enWar + this.randInt(-10, 14);

        if (myScore >= enScore) {
          const moraleDrop = myScore - enScore >= 18 ? 30 : 20;
          enemySide.morale = Math.max(0, enemySide.morale - moraleDrop);
          playerSide.morale = Math.min(120, playerSide.morale + 12);
          this.applyUnitCasualties(enemySide.units, Math.round(this.getTotalUnits(enemySide.units) * 0.14));
          if (enCmd && myScore - enScore >= 20) {
            enCmd.wounded = true;
            enCmd.health = Math.max(25, enCmd.health - 30);
            b.logs.push(
              `⚔️ ĐẤU TƯỚNG ĐẠI THẮNG! ${myCmd.name} (Võ ${myWar}) đánh bật ${enName} (Võ ${enWar}) trọng thương rơi ngựa! Sĩ khí địch sụp đổ -${moraleDrop}!`
            );
          } else {
            b.logs.push(`⚔️ ĐẤU TƯỚNG THẮNG LỢI! ${myCmd.name} áp đảo ${enName} sau 30 hiệp! Sĩ khí địch giảm -${moraleDrop}!`);
          }
        } else {
          playerSide.morale = Math.max(0, playerSide.morale - 15);
          this.applyUnitCasualties(playerSide.units, Math.round(this.getTotalUnits(playerSide.units) * 0.09));
          b.logs.push(`⚔️ Đấu tướng bất lợi: ${enName} võ nghệ cao cường đẩy lùi ${myCmd.name}, sĩ khí quân ta -15.`);
        }
      }
    }

    const atkTacticNow = b.playerIsDefender ? aiTactic : playerTactic;
    const defTacticNow = b.playerIsDefender ? playerTactic : aiTactic;

    // Tính sát thương hiệp đánh chính
    let atkMult = this.getUnitCounterMultiplier(b.attacker.units, b.defender.units, b.isNavalTerrain);
    let defMult = this.getUnitCounterMultiplier(b.defender.units, b.attacker.units, b.isNavalTerrain);

    const tech = this.getTechBonuses();
    const MASTER_STRATEGISTS = new Set(["gia_cat_luong", "chu_du", "luc_ton", "quach_gia", "tu_ma_y", "bang_thong", "tuan_uc", "gia_hu"]);
    const atkStrategistBonus = MASTER_STRATEGISTS.has(atkInfo.cmd?.id) ? 0.14 : 0;
    const defStrategistBonus = MASTER_STRATEGISTS.has(defInfo.cmd?.id) ? 0.14 : 0;

    // Tương khắc chiến thuật
    if (atkTacticNow === "assault") {
      const wandererCharge = !b.playerIsDefender && this.state.origin === "wanderer" && atkInfo.cmd?.id === this.state.playerId ? 0.18 : 0;
      atkMult *= 1.24 + wandererCharge;
    }
    if (atkTacticNow === "siege") {
      // Công thành phá lũy: tập trung bắn phá tường thành, che chắn giảm thương vong trước tên bắn từ mặt thành
      atkMult *= b.wallHp > 0 ? 1.12 : 1.05;
      defMult *= 0.78;
      if (b.wallHp > 0) {
        b.logs.push(`🛞 Đội xe Công thành & máy bắn đá dồn dập oanh kích tường lũy, lá chắn mộc che chở bộ binh tiến sát chân thành!`);
      }
    }
    if (atkTacticNow === "fire") {
      const fireSuccess = atkInfo.eff.int + (b.isNavalTerrain ? 18 : 0) + this.randInt(-10, 20) >= 72;
      if (fireSuccess) {
        atkMult *= 1.42 + (b.playerIsDefender ? 0 : tech.firePower) + atkStrategistBonus;
        b.defender.morale = Math.max(0, b.defender.morale - 14);
        b.logs.push(`🔥 Hỏa công bên công bốc cháy ngút trời, thiêu rụi doanh lũy quân thủ!`);
      } else {
        atkMult *= 0.82;
        b.logs.push(`💨 Gió đổi chiều khiến Hỏa công của bên công kém hiệu quả.`);
      }
    }
    if (atkTacticNow === "ambush") {
      if (defTacticNow === "assault") {
        atkMult *= 1.5 + (b.playerIsDefender ? 0 : tech.ambushPower) + atkStrategistBonus;
        b.defender.morale = Math.max(0, b.defender.morale - 16);
        b.logs.push(`🎯 Phục kích trúng đích! Quân thủ nôn nóng xuất kích lọt ngay vào ổ mai phục!`);
      } else {
        atkMult *= 1.12 + atkStrategistBonus * 0.5;
      }
    }

    if (defTacticNow === "defend") {
      defMult *= 1.22;
      atkMult *= b.isPassTerrain ? 0.62 : 0.75; // Quan ải như Hổ Lao Quan phòng thủ cực kỳ kiên cố!
    } else if (defTacticNow === "fire") {
      if (defInfo.eff.int + this.randInt(-10, 20) >= 72) {
        defMult *= 1.38 + defStrategistBonus;
        b.attacker.morale = Math.max(0, b.attacker.morale - 12);
        b.logs.push(`🔥 Quân thủ phóng hỏa tiễn từ trên mặt thành xuống đội hình công thành!`);
      }
    } else if (defTacticNow === "ambush" && atkTacticNow === "assault") {
      defMult *= 1.45 + defStrategistBonus;
      b.attacker.morale = Math.max(0, b.attacker.morale - 14);
      b.logs.push(`🎯 Phục binh từ hai cánh thành trì bất ngờ đánh tạt sườn đội quân Tổng tấn công!`);
    }

    // Bảo vệ của Tường Thành / Quan Ải
    const wallShield = b.wallHp > 0 ? (b.isPassTerrain ? 0.52 : 0.68) : 1.0;

    const atkTotal = Math.max(1, this.getTotalUnits(b.attacker.units));
    const defTotal = Math.max(1, this.getTotalUnits(b.defender.units));

    // Quân y cứu thương tại trận (Hoa Đà dưới trướng hoặc Quốc sách Thái Y Tự emp_3 giảm 8% thương vong phe ta)
    const hasPlayerMedic =
      this.state.unlockedTechs.includes("emp_3") || this.getPlayerGenerals().some((g) => g.id === "hoa_da");
    const atkLossMitigate = !b.playerIsDefender && hasPlayerMedic ? 0.92 : 1.0;
    const defLossMitigate = b.playerIsDefender && hasPlayerMedic ? 0.92 : 1.0;

    const dmgToDef = Math.max(
      25,
      Math.round((atkInfo.raw * atkInfo.leadFactor * atkMult * wallShield * (0.55 + b.attacker.morale / 180) * defLossMitigate) / 58)
    );
    const dmgToAtk = Math.max(
      20,
      Math.round((defInfo.raw * defInfo.leadFactor * defMult * (b.wallHp > 0 ? 1.18 : 1.0) * (0.55 + b.defender.morale / 180) * atkLossMitigate) / 62)
    );

    // Phá tường thành
    const siegeUnits = b.attacker.units.siege || 0;
    const wallTacticMult = atkTacticNow === "siege" ? 1.85 : atkTacticNow === "assault" || atkTacticNow === "fire" ? 1.35 : 0.9;
    const wallDmg = Math.round((28 + siegeUnits * 0.45 + atkTotal * 0.018) * wallTacticMult);
    const prevWall = b.wallHp;
    b.wallHp = Math.max(0, b.wallHp - wallDmg);
    if (prevWall > 0 && b.wallHp === 0) {
      b.logs.push(`💥 CỔNG THÀNH ĐÃ VỠ! Quân công thành tràn qua tường lũy đánh giáp lá cà!`);
      b.defender.morale = Math.max(0, b.defender.morale - 20);
    }

    const actualDefLoss = this.applyUnitCasualties(b.defender.units, dmgToDef);
    const actualAtkLoss = this.applyUnitCasualties(b.attacker.units, dmgToAtk);

    b.defender.morale = Math.max(0, b.defender.morale - Math.round((actualDefLoss / defTotal) * 35));
    b.attacker.morale = Math.max(0, b.attacker.morale - Math.round((actualAtkLoss / atkTotal) * 32));

    b.logs.push(
      `Hiệp ${b.round}: Quân công diệt ${actualDefLoss} địch (phá ${wallDmg} độ bền thành) • Quân thủ diệt ${actualAtkLoss} quân công.`
    );

    // Kiểm tra kết thúc trận
    const remAtk = this.getTotalUnits(b.attacker.units);
    const remDef = this.getTotalUnits(b.defender.units);

    if (remDef <= 0 || (b.defender.morale <= 0 && b.wallHp <= 120)) {
      this.finishBattle("attacker", false);
    } else if (remAtk <= 0 || b.attacker.morale <= 0) {
      this.finishBattle("defender", false);
    } else if (b.round >= b.maxRounds) {
      // Hết 10 hiệp mà chưa hạ được thành thì bên Thủ giữ được thành!
      b.logs.push(`⏳ Trải qua 10 hiệp kịch chiến bất phân thắng bại, quân thủ giữ vững được tòa thành!`);
      this.finishBattle("defender", true);
    } else {
      b.round += 1;
    }

    return { ok: true, battle: b };
  },

  applyUnitCasualties(unitsObj, loss) {
    const total = this.getTotalUnits(unitsObj);
    if (total <= 0 || loss <= 0) return 0;
    const actual = Math.min(total, loss);
    let remainingToCut = actual;
    const keys = Object.keys(UNIT_TYPES).filter((k) => (unitsObj[k] || 0) > 0);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const share = i === keys.length - 1 ? remainingToCut : Math.min(unitsObj[k], Math.round((unitsObj[k] / total) * actual));
      unitsObj[k] = Math.max(0, unitsObj[k] - share);
      remainingToCut -= share;
    }
    if (remainingToCut > 0) {
      for (const k of Object.keys(UNIT_TYPES)) {
        const cut = Math.min(unitsObj[k] || 0, remainingToCut);
        unitsObj[k] -= cut;
        remainingToCut -= cut;
      }
    }
    return actual;
  },

  autoResolveActiveBattle() {
    const b = this.state.activeBattle;
    if (!b || b.finished) return { ok: false, msg: "Không có trận chiến đang diễn ra." };
    const mySide = b.playerIsDefender ? b.defender : b.attacker;
    const foeSide = b.playerIsDefender ? b.attacker : b.defender;
    const myCmd = this.getChar(mySide.commanderId);
    const foeCmd = this.getChar(foeSide.commanderId);
    const myEff = myCmd ? this.getEffectiveStats(myCmd) : { war: 70, int: 70, lead: 70 };
    const foeEff = foeCmd ? this.getEffectiveStats(foeCmd) : { war: 65, int: 65, lead: 65 };

    let guard = 0;
    while (!b.finished && guard < 15) {
      guard++;
      let tac = "assault";
      if (!b.playerIsDefender && !b.attacker.duelDone && myEff.war >= foeEff.war + 6) {
        tac = "duel";
      } else if (!b.playerIsDefender && (b.attacker.units.siege || 0) >= 120 && b.wallHp > 260) {
        tac = "siege";
      } else if (myEff.int >= foeEff.int + 10 && Math.random() < 0.5) {
        tac = "fire";
      } else if (b.playerIsDefender && this.getTotalUnits(mySide.units) < this.getTotalUnits(foeSide.units)) {
        tac = "defend";
      }
      this.executeBattleRound(tac);
    }

    const targetCity = this.getCity(b.targetCityId);
    const playerWon = (b.playerIsDefender && b.winner === "defender") || (!b.playerIsDefender && b.winner === "attacker");
    const remMy = this.getTotalUnits(mySide.units);
    this.state.activeBattle = null;
    return {
      ok: true,
      playerWon,
      msg: playerWon
        ? `⚡ Tốc chiến đại thắng! Đã hạ ${targetCity?.name || "thành mục tiêu"} sau ${b.round} hiệp (quân còn ${this.fmtTroops(remMy)})!`
        : `⚠️ Tốc chiến bất lợi trước ${targetCity?.name || "quân địch"}, đại quân thu binh bảo toàn lực lượng.`
    };
  }
});
