/* Tam Quốc Đế Vương — engine_court.js: mở rộng GameEngine
   Kết thúc trận, Mật thám, Ngoại giao, Khoa kỹ, Triều chính, Kế thừa & Qua tháng */

Object.assign(GameEngine, {
  claimImperialSealFromDefeatedFaction(factionId, factionName = "chư hầu") {
    if (!factionId) return;
    let hadSeal = this.state.imperialSealOwnerFaction === factionId;
    for (const ch of Object.values(this.state.characters)) {
      if ((ch.faction === factionId || ch.id === this.state.factions[factionId]?.rulerId) && ch.equipped?.book === "ngoc_ty") {
        ch.equipped.book = null;
        hadSeal = true;
      }
    }
    if (hadSeal) {
      this.state.imperialSealOwnerFaction = "player_faction";
      if (!this.playerHasImperialSeal()) {
        this.state.resources.inventory.push("ngoc_ty");
        this.addChronicle(
          "world",
          `✨ THU ĐƯỢC QUỐC BẢO! Thu phục ${factionName}, ${this.getPlayer()?.name || "Chúa công"} chính thức sở hữu Ngọc Tỷ Truyền Quốc!`
        );
      }
    }
  },

  finishBattle(winnerSide, isRetreatOrTimeout = false) {
    const b = this.state.activeBattle;
    if (!b || b.finished) return;
    b.finished = true;
    b.winner = winnerSide;

    const targetCity = this.getCity(b.targetCityId);
    const playerWon = (b.playerIsDefender && winnerSide === "defender") || (!b.playerIsDefender && winnerSide === "attacker");

    if (!b.playerIsDefender) {
      if (winnerSide === "attacker") {
        // Người chơi CHIẾM ĐƯỢC THÀNH!
        const oldOwner = targetCity.owner;
        targetCity.defense = Math.max(150, Math.round(targetCity.maxDefense * 0.45));
        targetCity.viceGovernorId = null;

        if (b.mode === "uprising") {
          this.state.resources.personalUnits = { infantry: 0, cavalry: 0, archer: 0, navy: 0, siege: 0 };
          this.establishPlayerFaction(
            targetCity.id,
            b.uprisingMeta?.customFactionName,
            b.uprisingMeta?.customBanner,
            b.uprisingMeta?.customColor
          );
          targetCity.units = { ...b.attacker.units };
          if (this.getTotalUnits(targetCity.units) < 1200) {
            targetCity.units.infantry = (targetCity.units.infantry || 0) + (1200 - this.getTotalUnits(targetCity.units));
          }
          this.normalizeCityNavalUnits(targetCity);
          this.addPrestige(140);
          this.addChronicle(
            "war",
            `🔥 DỰNG CỜ KHỞI NGHĨA! ${this.getPlayer().name} đánh chiếm ${targetCity.name}, chính thức lập thế lực ${this.state.factions.player_faction.name}!`
          );
        } else {
          targetCity.owner = "player_faction";
          targetCity.units = { ...b.attacker.units };
          this.normalizeCityNavalUnits(targetCity);

          // Chỉ bổ nhiệm Chủ soái làm Thái thú thành mới nếu tướng đó chưa bận làm Thái thú / Phó tướng ở thành khác
          const otherMyCities = this.getPlayerCities().filter((c) => c.id !== targetCity.id);
          const isBusyElsewhere = (cid) =>
            !!cid && otherMyCities.some((c) => c.governorId === cid || c.viceGovernorId === cid);
          if (b.attacker.commanderId && !isBusyElsewhere(b.attacker.commanderId)) {
            targetCity.governorId = b.attacker.commanderId;
            const cmd = this.getChar(b.attacker.commanderId);
            if (cmd) cmd.cityId = targetCity.id;
          } else if (b.attacker.viceId && !isBusyElsewhere(b.attacker.viceId)) {
            targetCity.governorId = b.attacker.viceId;
            const vice = this.getChar(b.attacker.viceId);
            if (vice) vice.cityId = targetCity.id;
          } else {
            targetCity.governorId = null;
          }

          targetCity.publicOrder = this.clamp(targetCity.publicOrder - 12, 35, 100);
          this.addPrestige(targetCity.tier === 1 ? 180 : targetCity.tier === 2 ? 95 : 55);
          this.addGold(targetCity.tier <= 2 ? 380 : 180);
          this.addChronicle("war", `Đại quân ${this.state.factions.player_faction.name} công hạ thành ${targetCity.name}!`);
        }

        // Bắt tù binh tướng địch trong thành (gỡ chức Thái thú thành cũ nếu có)
        const enemyChars = Object.values(this.state.characters).filter(
          (c) => c.alive && c.appeared && c.faction === oldOwner && (c.cityId === targetCity.id || c.id === b.defender.commanderId)
        );
        for (const ec of enemyChars) {
          if (ec.id === "trieu_van") continue;
          if (Math.random() < 0.48) {
            ec.isPrisonerOf = "player";
            ec.faction = null;
            for (const ct of Object.values(this.state.cities)) {
              if (ct.governorId === ec.id) ct.governorId = null;
              if (ct.viceGovernorId === ec.id) ct.viceGovernorId = null;
            }
            b.capturedIds.push(ec.id);
            b.logs.push(`⛓️ Đã bắt sống danh tướng địch ${ec.name} (${ec.courtesy}) làm tù binh!`);
          } else {
            const remainCities = Object.values(this.state.cities).filter((c) => c.owner === oldOwner);
            if (remainCities.length > 0) {
              ec.cityId = remainCities[0].id;
            } else if (ec.id !== this.state.factions[oldOwner]?.rulerId) {
              ec.faction = null;
            }
          }
        }

        this.relocateFactionCapitalIfLost(oldOwner);
        this.checkFactionElimination(oldOwner, "player_faction");
        this.updatePlayerTitle();
        this.checkUnificationVictory();
      } else {
        // Người chơi công thành thất bại -> quân còn sống rút về thành xuất phát (hoặc thành gần nhất của phe ta)
        targetCity.units = { ...b.defender.units };
        this.normalizeCityNavalUnits(targetCity);
        targetCity.defense = Math.max(100, b.wallHp);
        if (b.mode === "uprising") {
          this.state.resources.personalUnits = { ...b.attacker.units };
        } else {
          const adjFriendly = (targetCity.links || [])
            .map((nid) => this.state.cities[nid])
            .find((c) => c && c.owner === "player_faction");
          const fallbackCity =
            b.fromCityId && this.state.cities[b.fromCityId]?.owner === "player_faction"
              ? this.state.cities[b.fromCityId]
              : adjFriendly || this.getPlayerCities()[0] || null;
          if (fallbackCity) {
            const maxCap = this.getCityMaxGarrison(fallbackCity);
            let room = Math.max(0, maxCap - this.getTotalUnits(fallbackCity.units));
            for (const k of Object.keys(UNIT_TYPES)) {
              const ret = Math.min(room, Math.max(0, Math.floor(b.attacker.units[k] || 0)));
              fallbackCity.units[k] = (fallbackCity.units[k] || 0) + ret;
              room -= ret;
            }
            this.normalizeCityNavalUnits(fallbackCity);
            const cmd = this.getChar(b.attacker.commanderId);
            if (cmd && cmd.faction === "player_faction" && this.state.cities[cmd.cityId]?.owner !== "player_faction") {
              cmd.cityId = fallbackCity.id;
            }
          }
        }
        if (!isRetreatOrTimeout && Math.random() < 0.25) {
          const cmd = this.getChar(b.attacker.commanderId);
          if (cmd) {
            cmd.wounded = true;
            cmd.health = Math.max(15, cmd.health - 35);
            b.logs.push(`⚠️ Chủ tướng ${cmd.name} bị thương trong lúc phá vây rút lui!`);
          }
        }
        this.addChronicle("war", `Đợt tiến công vào ${targetCity.name} bị đẩy lùi, quân ta thu binh chấn chỉnh.`);
      }
    } else {
      // Người chơi THỦ THÀNH trước AI tấn công
      if (winnerSide === "defender") {
        targetCity.units = { ...b.defender.units };
        this.normalizeCityNavalUnits(targetCity);
        targetCity.defense = Math.max(120, b.wallHp);
        this.addPrestige(50);
        this.addChronicle("war", `Chiến thắng vẻ vang! Quân ta giữ vững ${targetCity.name}, đánh tan quân xâm lăng!`);
      } else {
        targetCity.owner = b.attacker.factionId;
        targetCity.units = { ...b.attacker.units };
        this.normalizeCityNavalUnits(targetCity);
        targetCity.governorId = b.attacker.commanderId;
        targetCity.viceGovernorId = null;
        targetCity.defense = Math.round(targetCity.maxDefense * 0.5);

        const remainMy = this.getPlayerCities();
        this.relocateFactionCapitalIfLost("player_faction");
        const p = this.getPlayer();

        for (const ch of this.getPlayerGenerals(true)) {
          if (ch.cityId === targetCity.id) {
            ch.cityId = remainMy[0]?.id || targetCity.id;
          }
        }
        if (remainMy.length === 0) {
          // Mất thành cuối cùng -> chuyển lại làm Lãng khách phục quốc (Đông Sơn tái khởi)!
          if (this.state.factions.player_faction) {
            this.state.factions.player_faction.alive = false;
          }
          const kinSet = new Set([...(p?.spouses || []), ...(p?.swornIds || []), ...(p?.children || [])]);
          for (const ch of Object.values(this.state.characters)) {
            if (!ch.alive || ch.id === p?.id) continue;
            if (ch.faction === "player_faction") {
              ch.courtTitle = null;
              if (kinSet.has(ch.id) || (ch.loyalty || 0) >= 85) {
                ch.faction = "player_retinue";
              } else {
                ch.faction = null;
              }
            }
          }
          this.state.stage = "wanderer";
          this.state.playerFactionId = null;
          if (p) {
            p.faction = null;
            p.courtTitle = "Lưu Vong Nghĩa Sĩ";
          }
          this.state.resources.personalUnits = { infantry: 140, cavalry: 40, archer: 0, navy: 0, siege: 0 };
          this.addChronicle(
            "war",
            `Thành ${targetCity.name} thất thủ! ${p?.name || "Chúa công"} dẫn bộ khúc tâm phúc ẩn nhẫn mưu đồ Đông Sơn tái khởi!`
          );
        } else {
          this.updatePlayerTitle();
          this.addChronicle(
            "war",
            `Thành ${targetCity.name} đã rơi vào tay ${this.state.factions[b.attacker.factionId]?.name || "quân địch"}!`
          );
        }
      }
    }

    return playerWon;
  },

  checkFactionElimination(factionId, conqueredByFactionId = null) {
    if (!factionId || factionId === "han_trieu" || !this.state.factions[factionId]) return;
    const fac = this.state.factions[factionId];
    const left = Object.values(this.state.cities).filter((c) => c.owner === factionId);
    if (left.length === 0 && fac.alive) {
      fac.alive = false;
      const ruler = this.getChar(fac.rulerId);

      // Nếu người chơi đang làm thuộc tướng (vassal) dưới trướng chư hầu vừa bị diệt -> trở lại làm Du hiệp tự do
      if (this.state.stage === "vassal" && this.state.playerFactionId === factionId) {
        const p = this.getPlayer();
        if (p) {
          p.faction = null;
          p.courtTitle = "Bạch Y Du Hiệp";
        }
        this.state.stage = "wanderer";
        this.state.playerFactionId = null;
        this.state.vassalRank = null;
        this.state.governedCityId = null;
        this.addChronicle("hero", `Thế lực ${fac.name} sụp đổ! ${p?.name || "Ngài"} thu nhặt hành trang trở lại làm Du hiệp tự do chờ thời!`);
      }

      // Chủ một phương khi mất nước: CHỈ CÓ THỂ QUY HÀNG HOẶC TUẪN QUỐC (CHẾT), KHÔNG HÓA TƯỚNG TẠI DÃ
      if (ruler && ruler.alive && !ruler.isPrisonerOf) {
        if (conqueredByFactionId === "player_faction") {
          if (Math.random() < 0.55) {
            ruler.alive = false;
            ruler.faction = null;
            ruler.deathYear = this.state.year;
            ruler.deathCause = "Tuẫn quốc khi thành mất nước tan";
            this.addChronicle("hero", `⚔️ Khí tiết chư hầu: ${ruler.name} tự vẫn tuẫn quốc theo thành trì cuối cùng của ${fac.name}!`);
          } else {
            ruler.faction = null;
            ruler.isPrisonerOf = "player";
            this.addChronicle("hero", `⛓️ Bắt sống quân chủ: ${ruler.name} bị áp giải về dinh — Chúa công có thể cho Quy hàng hoặc Xử trảm!`);
          }
        } else if (conqueredByFactionId && this.state.factions[conqueredByFactionId]?.alive) {
          // Nếu phe bị AI khác diệt đang giữ Ngọc Tỷ -> chuyển Ngọc Tỷ sang phe AI chiến thắng!
          if (this.state.imperialSealOwnerFaction === factionId || ruler.equipped?.book === "ngoc_ty") {
            ruler.equipped.book = null;
            this.state.imperialSealOwnerFaction = conqueredByFactionId;
            const winRuler = this.getChar(this.state.factions[conqueredByFactionId].rulerId);
            if (winRuler && winRuler.alive) winRuler.equipped.book = "ngoc_ty";
          }
          if (Math.random() < 0.6) {
            ruler.alive = false;
            ruler.faction = null;
            ruler.deathYear = this.state.year;
            ruler.deathCause = `Tử trận khi ${fac.name} bị ${this.state.factions[conqueredByFactionId].name} tiêu diệt`;
            this.addChronicle("hero", `⚔️ Quân chủ ${ruler.name} tử trận khi thế lực ${fac.name} diệt vong!`);
          } else {
            ruler.faction = conqueredByFactionId;
            ruler.loyalty = 75;
            ruler.courtTitle = null;
            const winCap = this.state.factions[conqueredByFactionId].capital;
            if (winCap) ruler.cityId = winCap;
            this.addChronicle("hero", `🏳️ ${ruler.name} thế cùng lực kiệt, mở cổng quy hàng ${this.state.factions[conqueredByFactionId].name}!`);
          }
        } else {
          ruler.alive = false;
          ruler.faction = null;
          ruler.deathYear = this.state.year;
          ruler.deathCause = "Tuẫn quốc khi thế lực diệt vong";
        }
      }

      // Giải phóng các thuộc tướng bình thường còn kẹt của phe bị diệt thành Tại Dã
      for (const ch of Object.values(this.state.characters)) {
        if (ch.alive && ch.id !== fac.rulerId && ch.faction === factionId && !ch.isPrisonerOf) {
          ch.faction = null;
          ch.courtTitle = null;
        }
      }
      // Dọn sạch mọi tham chiếu Thái thú / Phó tướng cũ không còn khớp phe chủ thành
      for (const c of Object.values(this.state.cities)) {
        if (c.governorId) {
          const g = this.getChar(c.governorId);
          if (!g || !g.alive || g.faction !== c.owner) c.governorId = null;
        }
        if (c.viceGovernorId) {
          const v = this.getChar(c.viceGovernorId);
          if (!v || !v.alive || v.faction !== c.owner) c.viceGovernorId = null;
        }
      }
      // Nếu phe đó đang giữ Ngọc Tỷ Truyền Quốc mà người chơi tiêu diệt -> thu được Ngọc Tỷ!
      if (conqueredByFactionId === "player_faction") {
        this.claimImperialSealFromDefeatedFaction(factionId, fac.name);
      }
      this.addChronicle("world", `Thế lực ${fac.name} chính thức diệt vong trước bánh xe lịch sử!`);
    }
  },

  checkUnificationVictory() {
    const allCities = Object.values(this.state.cities);
    const myCities = allCities.filter((c) => c.owner === "player_faction");
    if (myCities.length === allCities.length && !this.state.hasUnified) {
      this.state.hasUnified = true;
      this.addPrestige(2000);
      this.state.pendingEvent = {
        id: "victory_unification",
        title: "🐉 THIÊN HẠ ĐẠI THỐNG — VẠN THẾ ĐẾ NGHIỆP!",
        desc: `Trải qua bao năm chinh chiến và kế thừa qua ${this.state.generation} thế hệ, toàn bộ 13 Châu và ${allCities.length} thành trì quan ải Trung Nguyên đã quy về một mối dưới cờ ${this.state.factions.player_faction?.name || "Hoàng Triều"}! Trăm họ ca vang thái bình thịnh thế!`,
        choices: [{ label: "Tiếp tục trị vì thiên hạ thái bình muôn đời (+2000 Vàng)", effect: { gold: 2000 } }]
      };
    }
  },

  /* ==========================================================================
     MẬT THÁM & NGOẠI GIAO CHƯ HẦU
     ========================================================================== */

  runSpyMission(spyId, targetCityId, mission, targetCharId = null) {
    const spy = this.getChar(spyId) || this.getPlayer();
    const city = this.getCity(targetCityId);
    if (!spy || !city || city.owner === "player_faction") {
      return { ok: false, msg: "Mục tiêu mật thám không hợp lệ." };
    }

    if ((mission === "entice" || mission === "sow_discord") && targetCharId && this.isFactionRuler(targetCharId)) {
      const rObj = this.getChar(targetCharId);
      return {
        ok: false,
        msg: `${rObj?.name || "Quân chủ"} là Chủ một phương, không thể ly gián hay dụ về làm thuộc tướng! Hãy chinh phạt hoặc bức hàng thế lực của họ.`
      };
    }

    const nowT = this.getTurnIndex();
    if (mission !== "scout" && spy.lastSpyTurn === nowT) {
      return {
        ok: false,
        msg: `${spy.name} đã thực thi một mật vụ trong tháng này — hãy chọn mưu sĩ/mật thám khác hoặc chờ sang tháng mới!`
      };
    }

    const costMap = { scout: 60, rumor: 120, burn_food: 160, sow_discord: 150, entice: 240, assassinate: 280 };
    const cost = costMap[mission] || 100;
    if (this.getActiveGold() < cost) {
      return { ok: false, msg: `Cần ${cost} Vàng kinh phí mật vụ.` };
    }

    // Kiểm tra hợp lệ mục tiêu nhân vật trước khi trừ vàng và đánh dấu lượt mật thám
    if (mission === "sow_discord") {
      const targetChar = this.getChar(targetCharId);
      if (!targetChar || !targetChar.alive || targetChar.faction === "player_faction") {
        return { ok: false, msg: "Tướng mục tiêu không hợp lệ." };
      }
      if (targetChar.id === this.state.factions[targetChar.faction]?.rulerId) {
        return { ok: false, msg: "Không thể ly gián chính Chúa công phe địch!" };
      }
    } else if (mission === "entice") {
      const targetChar = this.getChar(targetCharId);
      if (!targetChar || !targetChar.alive || !targetChar.faction || targetChar.faction === "player_faction") {
        return { ok: false, msg: "Tướng mục tiêu không hợp lệ." };
      }
      if (targetChar.id === this.state.factions[targetChar.faction]?.rulerId) {
        return { ok: false, msg: "Không thể chiêu hàng trực tiếp Chúa công phe địch (hãy dùng Ngoại giao -> Yêu cầu hàng phục)!" };
      }
      if (targetChar.loyalty > 62) {
        return {
          ok: false,
          msg: `${targetChar.name} còn Trung thành cao (${targetChar.loyalty}). Hãy dùng Ly gián giảm Trung thành xuống <= 62 trước!`
        };
      }
    } else if (mission === "assassinate") {
      const govCheck = this.getChar(city.governorId);
      const targetChar = this.getChar(targetCharId) || govCheck;
      if (!targetChar || !targetChar.alive) return { ok: false, msg: "Không tìm thấy mục tiêu ám sát tại thành." };
    }

    this.spendGold(cost);
    if (mission !== "scout") {
      spy.lastSpyTurn = nowT;
    }

    const eff = this.getEffectiveStats(spy);
    const spyBonus = this.getTechBonuses().spyBonus * 100;
    const gov = this.getChar(city.governorId);
    const defInt = gov ? this.getEffectiveStats(gov).int : 62;

    if (mission === "scout") {
      city.scoutedUntil = nowT + 12;
      return {
        ok: true,
        msg: `Do thám thành công ${city.name}: Quân đồn trú ${this.getTotalUnits(city.units)}, Dân tâm ${city.publicOrder}, Phòng thủ ${city.defense}!`
      };
    }

    const secMod = (city.security ?? 75) >= 82 ? -6 : (city.security ?? 75) < 40 ? 8 : 0;
    const baseChance = this.clamp(55 + (eff.int - defInt) * 0.8 + spyBonus + secMod, 18, 92);

    if (mission === "rumor") {
      if (Math.random() * 100 < baseChance) {
        const drop = this.randInt(14, 24);
        city.publicOrder = Math.max(5, city.publicOrder - drop);
        city.security = Math.max(5, city.security - drop);
        return { ok: true, msg: `${spy.name} tung tin đồn khắp ${city.name}: Dân tâm & Trị an địch giảm -${drop}!` };
      }
      return { ok: false, msg: `Mưu phao tin đồn tại ${city.name} bị tuần binh địch phát giác ngăn chặn.` };
    }

    if (mission === "burn_food") {
      if (Math.random() * 100 < baseChance - 8) {
        const fac = this.state.factions[city.owner];
        const burned = fac ? Math.round(fac.food * 0.28) : 600;
        if (fac) fac.food = Math.max(100, fac.food - burned);
        this.addChronicle("war", `Mật thám phóng hỏa đốt trụi kho lương thành ${city.name}, thiêu hủy ${burned} lương thảo!`);
        return { ok: true, msg: `Đốt kho lương đại công cáo thành! Thiêu rụi ${burned} lương thảo của địch!` };
      }
      return { ok: false, msg: `Kho lương ${city.name} canh phòng cẩn mật, mật thám đành rút lui.` };
    }

    if (mission === "sow_discord") {
      const targetChar = this.getChar(targetCharId);
      if (Math.random() * 100 < baseChance) {
        const drop = this.randInt(14, 25);
        targetChar.loyalty = Math.max(10, targetChar.loyalty - drop);
        return {
          ok: true,
          msg: `Ly gián thành công! Chúa tôi nghi kỵ, Trung thành của ${targetChar.name} giảm -${drop} (còn ${targetChar.loyalty})!`
        };
      }
      return { ok: false, msg: `Kế ly gián ${targetChar.name} chưa thành công.` };
    }

    if (mission === "entice") {
      const targetChar = this.getChar(targetCharId);
      const chance = this.clamp(65 + (eff.cha - targetChar.loyalty) + spyBonus, 25, 95);
      if (Math.random() * 100 < chance) {
        for (const ct of Object.values(this.state.cities)) {
          if (ct.governorId === targetChar.id) ct.governorId = null;
          if (ct.viceGovernorId === targetChar.id) ct.viceGovernorId = null;
        }
        targetChar.courtTitle = null;
        targetChar.faction = this.state.playerFactionId === "player_faction" ? "player_faction" : "player_retinue";
        targetChar.cityId = this.getPlayer().cityId;
        targetChar.loyalty = 82;
        this.addChronicle("hero", `${targetChar.name} bỏ tối theo sáng, rời bỏ phe địch sang quy thuận ${this.getPlayer().name}!`);
        return { ok: true, msg: `Chiêu hàng thành công! Danh tướng ${targetChar.name} đã gia nhập dưới trướng ngài!` };
      }
      return { ok: false, msg: `${targetChar.name} còn do dự chưa dám phản chủ.` };
    }

    if (mission === "assassinate") {
      const targetChar = this.getChar(targetCharId) || gov;
      const riskRoll = Math.random() * 100;
      const killChance = this.clamp(
        22 + (eff.war + eff.int - this.getEffectiveStats(targetChar).war * 1.1) * 0.35 + spyBonus * 0.5,
        10,
        58
      );

      if (riskRoll < killChance * 0.45) {
        targetChar.alive = false;
        targetChar.deathYear = this.state.year;
        targetChar.deathCause = "Bị thích khách ám sát trong đêm";
        this.cleanDeadCharReferences(targetChar.id);
        this.addChronicle("war", `Kinh thiên thích sát! ${targetChar.name} bị thích khách đoạt mạng ngay trong dinh phủ ${city.name}!`);
        return { ok: true, msg: `Ám sát chấn động thiên hạ! Đã kết liễu ${targetChar.name} tại ${city.name}!` };
      } else if (riskRoll < killChance) {
        targetChar.wounded = true;
        targetChar.health = Math.max(15, targetChar.health - 45);
        return {
          ok: true,
          msg: `Thích khách đâm trọng thương ${targetChar.name} (Sức khỏe giảm mạnh còn ${targetChar.health}), rồi thoát thân!`
        };
      } else {
        if (Math.random() < 0.35) {
          spy.wounded = true;
          spy.health = Math.max(25, spy.health - 25);
          return { ok: false, msg: `Ám sát ${targetChar.name} thất bại! Vệ sĩ vây đánh khiến ${spy.name} bị thương lúc thoát vây!` };
        }
        return { ok: false, msg: `Ám sát ${targetChar.name} bất thành do dinh trại canh gác dày đặc.` };
      }
    }

    return { ok: false, msg: "Nhiệm vụ mật thám không xác định." };
  },

  diplomacyAction(targetFactionId, action) {
    const myFac = this.state.factions.player_faction;
    const targetFac = this.state.factions[targetFactionId];
    if (!myFac || !targetFac || !targetFac.alive || targetFactionId === "player_faction") {
      return { ok: false, msg: "Cần là Chư hầu độc lập và chọn thế lực chư hầu đang tồn tại." };
    }

    const curRel = myFac.relations[targetFactionId] ?? 0;
    const isNoble = this.state.origin === "noble";
    const nowT = this.getTurnIndex();

    if (action === "gift") {
      if (this.getActiveGold() < 250) return { ok: false, msg: "Cần 250 Vàng cống phẩm ngoại giao." };
      this.spendGold(250);
      const gain = 22 + (isNoble ? 10 : 0);
      const next = this.clamp(curRel + gain, -100, 100);
      myFac.relations[targetFactionId] = next;
      targetFac.relations.player_faction = next;
      return { ok: true, msg: `Sứ giả dâng lễ vật sang ${targetFac.name}: Quan hệ tăng lên ${next}!` };
    }

    if (action === "trade_pact") {
      if (targetFactionId === "han_trieu") {
        return { ok: false, msg: "Chỉ có thể ký Hiệp ước Thông thương với các thế lực Chư hầu độc lập." };
      }
      if (!this.state.tradePacts) this.state.tradePacts = {};
      if ((this.state.tradePacts[targetFactionId] || 0) > nowT) {
        return { ok: false, msg: `Đang có Hiệp ước Thông thương hiệu lực với ${targetFac.name}.` };
      }
      const reqRel = isNoble ? 0 : 10;
      if (curRel < reqRel) {
        return { ok: false, msg: `Cần Quan hệ >= ${reqRel} (hiện có ${curRel}) để mở Thông Thương Hỗ Thị.` };
      }
      if (this.getActiveGold() < 150) return { ok: false, msg: "Cần 150 Vàng vốn lập trạm buôn biên mậu." };
      this.spendGold(150);
      const myCount = this.getPlayerCities().length;
      const theirCount = Object.values(this.state.cities).filter((c) => c.owner === targetFactionId).length;
      const bonusGold = Math.round((230 + Math.min(280, (myCount + theirCount) * 16)) * (this.state.origin === "merchant" ? 1.25 : 1));
      this.addGold(bonusGold);
      targetFac.gold = (targetFac.gold || 0) + Math.round(bonusGold * 0.8);
      this.state.tradePacts[targetFactionId] = nowT + 18;
      const nextRel = this.clamp(curRel + 16, -100, 100);
      myFac.relations[targetFactionId] = nextRel;
      targetFac.relations.player_faction = nextRel;
      this.addChronicle("world", `🐪 Biên mậu khai thông: ${myFac.name} và ${targetFac.name} mở Hỗ thị Thông thương 18 tháng (+45 lượng/tháng)!`);
      return {
        ok: true,
        msg: `🐪 Đã mở Thông thương 18 tháng với ${targetFac.name}: Thu ngay +${this.fmtGold(bonusGold)} thuế mở chợ & +45 lượng/tháng!`
      };
    }

    if (action === "ally") {
      const reqAllyRel = isNoble ? 25 : 35;
      if (curRel < reqAllyRel) return { ok: false, msg: `Cần Quan hệ >= ${reqAllyRel} (hiện có ${curRel}) để ký Minh ước Liên minh.` };
      if (this.getActiveGold() < 200) return { ok: false, msg: "Cần 200 Vàng lễ vật ăn thề kết minh." };
      this.spendGold(200);
      const until = nowT + 24;
      myFac.allies[targetFactionId] = until;
      targetFac.allies.player_faction = until;
      this.addChronicle("world", `${myFac.name} và ${targetFac.name} lập đàn ăn thề kết minh ước tương trợ 24 tháng!`);
      return { ok: true, msg: `Đã ký Minh ước Liên minh 24 tháng cùng ${targetFac.name}!` };
    }

    if (action === "joint_attack") {
      if ((myFac.allies[targetFactionId] || 0) <= nowT) {
        return { ok: false, msg: `Cần đang trong Minh ước Liên minh với ${targetFac.name} để phát hịch mời hợp kích!` };
      }
      if (this.getActiveGold() < 300 || this.getActiveFood() < 300) {
        return { ok: false, msg: "Cần 300 lượng vàng và 300 thạch quân lương khao viện binh đồng minh xuất trận!" };
      }
      // Tìm thành biên ải mạnh nhất của Đồng minh giáp với 1 thành địch (không phải ta và không phải đồng minh của họ)
      const allyCities = Object.values(this.state.cities).filter(
        (c) => c.owner === targetFactionId && this.getTotalUnits(c.units) >= 2400
      );
      let bestStrike = null;
      for (const ac of allyCities) {
        const acTroops = this.getTotalUnits(ac.units);
        for (const nid of ac.links) {
          const ec = this.state.cities[nid];
          if (!ec || ec.owner === targetFactionId || ec.owner === "player_faction") continue;
          if ((targetFac.allies?.[ec.owner] || 0) > nowT) continue;
          const playerHate = (myFac.relations[ec.owner] ?? 0) <= -25 ? 1.25 : 1.0;
          const score = (acTroops / Math.max(800, this.getTotalUnits(ec.units))) * playerHate;
          if (!bestStrike || score > bestStrike.score) {
            bestStrike = { src: ac, dst: ec, score };
          }
        }
      }
      if (!bestStrike) {
        return { ok: false, msg: `${targetFac.name} hiện không có đạo quân biên ải nào (>= 2.400 quân) giáp thành địch để xuất kích!` };
      }

      this.spendGold(300);
      this.spendFood(300);
      const { src, dst } = bestStrike;
      const sendUnits = {};
      for (const k of Object.keys(UNIT_TYPES)) {
        sendUnits[k] = Math.floor((src.units[k] || 0) * 0.65);
        src.units[k] -= sendUnits[k];
      }
      const strikeTotal = this.getTotalUnits(sendUnits);
      const defTotal = this.getTotalUnits(dst.units);
      if (!Array.isArray(this.state.recentBattles)) this.state.recentBattles = [];
      this.state.recentBattles.push({
        fromId: src.id,
        toId: dst.id,
        path: [src.id, dst.id],
        color: targetFac.color,
        turn: nowT
      });

      const oldEnemy = dst.owner;
      const oldEnemyName = this.state.factions[oldEnemy]?.name || "quân địch";
      if (strikeTotal * 1.08 >= defTotal + dst.defense * 1.15) {
        for (const k of Object.keys(UNIT_TYPES)) {
          dst.units[k] = Math.max(100, Math.floor((sendUnits[k] || 0) * 0.72));
        }
        this.normalizeCityNavalUnits(dst);
        dst.owner = targetFactionId;
        dst.governorId = null;
        dst.viceGovernorId = null;
        dst.defense = Math.max(160, Math.round(dst.maxDefense * 0.55));
        this.relocateFactionCapitalIfLost(oldEnemy);
        this.checkFactionElimination(oldEnemy, targetFactionId);
        this.addChronicle("war", `📯 Hợp kích đại thắng! Đáp lời ${myFac.name}, đồng minh ${targetFac.name} xuất binh từ ${src.name} công hạ thành ${dst.name} của ${oldEnemyName}!`);
        return {
          ok: true,
          msg: `📯 Đồng minh ${targetFac.name} hưởng ứng hịch văn, xuất ${this.fmtTroops(strikeTotal)} từ ${src.name} đánh chiếm thành ${dst.name}!`
        };
      } else {
        for (const k of Object.keys(UNIT_TYPES)) {
          src.units[k] = (src.units[k] || 0) + Math.floor((sendUnits[k] || 0) * 0.6);
        }
        const killed = this.applyUnitCasualties(dst.units, Math.round(defTotal * 0.32));
        dst.defense = Math.max(100, dst.defense - 220);
        this.addChronicle("war", `📯 Quân đồng minh ${targetFac.name} từ ${src.name} tập kích ${dst.name}, tiêu diệt ${this.fmtTroops(killed)} quân ${oldEnemyName}!`);
        return {
          ok: true,
          msg: `📯 Đồng minh ${targetFac.name} tấn công ${dst.name}, tiêu hao ${this.fmtTroops(killed)} quân địch và phá hỏng tường thành!`
        };
      }
    }

    if (action === "marriage_ally") {
      const reqMarryRel = isNoble ? 5 : 15;
      if (curRel < reqMarryRel) return { ok: false, msg: `Cần Quan hệ >= ${reqMarryRel} (hiện có ${curRel}) để bàn chuyện Thông gia.` };
      if (this.getActiveGold() < 350) return { ok: false, msg: "Cần 350 Vàng sính lễ Thông gia liên quốc." };
      this.spendGold(350);
      const next = this.clamp(curRel + 45, -100, 100);
      myFac.relations[targetFactionId] = next;
      targetFac.relations.player_faction = next;
      const until = nowT + 36;
      myFac.allies[targetFactionId] = until;
      targetFac.allies.player_faction = until;

      // Nếu người chơi chưa kết hôn đủ hạn ngạch tước vị, có thể đón công chúa/quận chúa chư hầu về làm phi tần!
      const p = this.getPlayer();
      const maxSp = typeof this.getMaxSpouseLimit === "function" ? this.getMaxSpouseLimit() : 4;
      if (p.spouses.length < maxSp) {
        const brideGender = p.gender === "M" ? "F" : "M";
        const surname = targetFac.name.split(" ").pop();
        const given = this.pick(brideGender === "F" ? NAME_POOL.femaleGiven : NAME_POOL.maleGiven);
        const cid = `noble_spouse_${this.state.year}_${Math.random().toString(36).slice(2, 6)}`;
        const isFirstSp = p.spouses.length === 0;
        const rankName = isFirstSp
          ? this.state.stage === "emperor"
            ? "Hoàng Hậu"
            : this.state.stage === "king"
              ? "Vương Phi"
              : "Chính Thất"
          : this.state.stage === "emperor"
            ? "Quý Phi"
            : "Trắc Thất";
        this.state.characters[cid] = {
          id: cid,
          name: `${surname} ${given}`,
          surname,
          courtesy: this.pick(brideGender === "F" ? NAME_POOL.femaleCourtesy : NAME_POOL.maleCourtesy),
          gender: brideGender,
          role: brideGender === "F" ? "lady" : "scholar",
          birthYear: this.state.year - 18,
          appearYear: this.state.year,
          lifespan: 66,
          appeared: true,
          alive: true,
          province: this.state.cities[targetFac.capital]?.province || p.province,
          cityId: p.cityId,
          faction: "player_faction",
          isPrisonerOf: null,
          quality: "rare",
          difficulty: 1,
          visitCount: 0,
          intimacy: 90,
          war: 45,
          int: 78,
          pol: 80,
          lead: 52,
          cha: 89,
          loyalty: 96,
          health: 100,
          wounded: false,
          equipped: { weapon: null, horse: null, book: null },
          skill: { name: "Hòa Thân Liên Quốc", desc: "Giữ vững bang giao và gia tăng Uy danh hoàng tộc." },
          bio: `Quý nữ/Công tử dòng dõi ${targetFac.name}, kết duyên thông gia hòa hiếu cùng ${p.name}.`,
          courtTitle: null,
          fatherId: targetFac.rulerId || null,
          motherId: null,
          spouses: [p.id],
          consortRank: rankName,
          children: [],
          swornIds: [],
          mentorId: null,
          pregnantMonths: 0,
          pregnantFatherId: null,
          pregnantGeneBonus: 0
        };
        p.spouses.push(cid);
        this.addChronicle("hero", `Tần Tấn chi hảo! ${myFac.name} kết thông gia cùng ${targetFac.name}, đón ${surname} ${given} về dinh!`);
      } else {
        this.addChronicle("world", `Hai nhà ${myFac.name} và ${targetFac.name} kết nghĩa Thông gia, minh ước 3 năm bền chặt!`);
      }
      return { ok: true, msg: `Thông gia thành công với ${targetFac.name}! Liên minh 36 tháng và Quan hệ +45!` };
    }

    if (action === "demand_surrender") {
      if (targetFactionId === "han_trieu") {
        return { ok: false, msg: "Các quận huyện Hán triều tản mác cần trực tiếp tiến quân thu phục." };
      }
      const myCount = this.getPlayerCities().length;
      const theirCities = Object.values(this.state.cities).filter((c) => c.owner === targetFactionId);
      const ratio = myCount / Math.max(1, theirCities.length);
      if (ratio < 3.5 || theirCities.length > 6) {
        return { ok: false, msg: `Thế lực ta cần gấp >= 3.5 lần địch (và địch còn <= 6 thành) mới có thể bức hàng không đánh mà thắng!` };
      }
      const chance = 45 + ratio * 6 + this.state.resources.prestige * 0.03 + this.getTechBonuses().surrenderBonus * 100;
      if (Math.random() * 100 < chance) {
        for (const c of theirCities) {
          c.owner = "player_faction";
          this.normalizeCityNavalUnits(c);
        }
        for (const ch of Object.values(this.state.characters)) {
          if (ch.alive && ch.faction === targetFactionId) {
            ch.faction = "player_faction";
            ch.loyalty = 82;
            ch.courtTitle = null;
          }
        }
        targetFac.alive = false;
        this.claimImperialSealFromDefeatedFaction(targetFactionId, targetFac.name);
        this.addPrestige(160);
        this.updatePlayerTitle();
        this.addChronicle(
          "world",
          `Uy chấn thiên hạ! Trước thế lực áp đảo của ${myFac.name}, ${targetFac.name} dâng biểu mở cổng thành xin hàng phục!`
        );
        this.checkUnificationVictory();
        return { ok: true, msg: `${targetFac.name} đã dâng toàn bộ ${theirCities.length} thành trì và tướng sĩ quy hàng!` };
      }
      myFac.relations[targetFactionId] = curRel - 20;
      return { ok: false, msg: `${targetFac.name} cự tuyệt chiếu thư chiêu hàng (Quan hệ -20).` };
    }

    if (action === "declare_war") {
      delete myFac.allies[targetFactionId];
      delete targetFac.allies.player_faction;
      if (this.state.tradePacts) delete this.state.tradePacts[targetFactionId];
      myFac.relations[targetFactionId] = -85;
      targetFac.relations.player_faction = -85;
      this.addChronicle("war", `${myFac.name} chính thức phát hịch Tuyên chiến với ${targetFac.name}!`);
      return { ok: true, msg: `Đã hủy bỏ hòa ước, chính thức Tuyên chiến với ${targetFac.name}!` };
    }

    return { ok: false, msg: "Ngoại giao không xác định." };
  },

  /* ---------------- TỨ ĐẠI CHIẾU LỆNH THIÊN HẠ (QUỐC SÁCH CHIẾU THƯ CÓ COOLDOWN 6 THÁNG) ---------------- */
  getNationalDecreesMeta() {
    return [
      {
        id: "seek_talent",
        name: "📜 Cầu Hiền Lệnh",
        goldCost: 300,
        foodCost: 0,
        cooldown: 6,
        desc: "Ban hịch cầu hiền khắp châu quận: phát hiện 2 hiền tài mới, tăng +20 Thân mật toàn bộ danh sĩ tại dã & +45 Uy danh."
      },
      {
        id: "tuntian_harvest",
        name: "🌾 Đồn Điền Quân Lương",
        goldCost: 220,
        foodCost: 0,
        cooldown: 6,
        desc: "Huy động binh dân cày cấy quân điền: thu hoạch gấp lượng lớn quân lương theo quy mô thành & +4 Dân tâm toàn quốc."
      },
      {
        id: "grand_drill",
        name: "⚔️ Đại Duyệt Tam Quân",
        goldCost: 200,
        foodCost: 350,
        cooldown: 6,
        desc: "Duyệt binh biểu dương uy vũ: chữa thương toàn bộ tướng (+25 Sức khỏe), +6 Trung thành, tu bổ +120 Tường thành & +60 Uy danh."
      },
      {
        id: "imperial_amnesty",
        name: "🕊️ Đại Xá Thiên Hạ",
        goldCost: 360,
        foodCost: 360,
        cooldown: 6,
        desc: "Ban ân xá giảm sưu dịch cho trăm họ: Dân tâm +14, Trị an +14 trên toàn bộ thành trì & +50 Uy danh."
      }
    ];
  },

  issueNationalDecree(decreeId) {
    if (this.state.playerFactionId !== "player_faction" || this.getPlayerCities().length === 0) {
      return { ok: false, msg: "Cần nắm giữ lãnh thổ Chư hầu độc lập để ban bố Chiếu lệnh thiên hạ." };
    }
    const meta = this.getNationalDecreesMeta().find((d) => d.id === decreeId);
    if (!meta) return { ok: false, msg: "Chiếu lệnh không tồn tại." };

    if (!this.state.decreeCooldowns) this.state.decreeCooldowns = {};
    const nowT = this.getTurnIndex();
    const readyAt = this.state.decreeCooldowns[decreeId] || 0;
    if (readyAt > nowT) {
      return { ok: false, msg: `${meta.name} đang trong thời gian hồi (còn ${readyAt - nowT} tháng nữa có thể ban hành lại).` };
    }
    if (this.getActiveGold() < meta.goldCost || this.getActiveFood() < meta.foodCost) {
      return {
        ok: false,
        msg: `Cần ${this.fmtGold(meta.goldCost)}${meta.foodCost ? ` và ${this.fmtFood(meta.foodCost)}` : ""} để ban bố ${meta.name}!`
      };
    }

    this.spendGold(meta.goldCost);
    if (meta.foodCost > 0) this.spendFood(meta.foodCost);
    this.state.decreeCooldowns[decreeId] = nowT + meta.cooldown;

    const myCities = this.getPlayerCities();
    const p = this.getPlayer();

    if (decreeId === "seek_talent") {
      this.seedLocalOfficers(2);
      const allChars = Object.values(this.state.characters);
      const newest = allChars.slice(-2);
      const myProvs = myCities.map((c) => c.province);
      for (const nc of newest) {
        nc.province = this.pick(myProvs);
        nc.cityId = myCities[0].id;
        nc.quality = Math.random() < 0.35 ? "epic" : "rare";
        nc.war = Math.min(93, nc.war + 8);
        nc.int = Math.min(94, nc.int + 8);
        nc.pol = Math.min(93, nc.pol + 8);
        nc.intimacy = 45;
      }
      let boosted = 0;
      for (const ch of allChars) {
        if (ch.alive && ch.appeared && ch.faction === null && !ch.isPrisonerOf && !this.isFactionRuler(ch.id)) {
          ch.intimacy = this.clamp((ch.intimacy || 15) + 20, 0, 100);
          boosted++;
        }
      }
      this.addPrestige(45);
      this.addChronicle("hero", `📜 ${p.name} ban bố Cầu Hiền Lệnh! Hào kiệt ẩn sĩ bốn phương (${boosted} người) nô nức tìm về đầu quân!`);
      return {
        ok: true,
        msg: `📜 Đã ban Cầu Hiền Lệnh: Xuất hiện 2 kỳ tài mới tại lãnh thổ, ${boosted} danh sĩ tại dã tăng +20 Thân mật (+45 Uy danh)!`
      };
    }

    if (decreeId === "tuntian_harvest") {
      let totalHarvest = 0;
      for (const c of myCities) {
        const gain = Math.round(240 + (c.buildings.farm || 1) * 95 + Math.min(1800, this.getTotalUnits(c.units) * 0.12));
        totalHarvest += gain;
        c.publicOrder = this.clamp(c.publicOrder + 4, 0, 100);
      }
      this.addFood(totalHarvest);
      this.addChronicle("world", `🌾 ${p.name} phát động Đồn Điền Quân Lương trên ${myCities.length} thành, thu hoạch +${this.fmtFood(totalHarvest)}!`);
      return {
        ok: true,
        msg: `🌾 Đồn Điền đại thắng! Quốc khố thu về +${this.fmtFood(totalHarvest)}, Dân tâm toàn quốc +4!`
      };
    }

    if (decreeId === "grand_drill") {
      const gens = this.getPlayerGenerals();
      for (const g of gens) {
        g.health = Math.min(100, (g.health || 80) + 25);
        g.wounded = false;
        if (g.id !== p?.id) g.loyalty = this.clamp((g.loyalty || 80) + 6, 0, 100);
      }
      for (const c of myCities) {
        c.defense = Math.min(c.maxDefense, c.defense + 120);
      }
      this.addPrestige(60);
      this.addChronicle("war", `⚔️ ${p.name} tổ chức Đại Duyệt Tam Quân! Tướng sĩ khỏi hẳn thương tích, thành trì gia cố vững chắc (+60 Uy danh)!`);
      return {
        ok: true,
        msg: `⚔️ Đại Duyệt Tam Quân hoàn tất: ${gens.length} tướng hồi phục thương tích & +6 Trung thành, toàn bộ tường thành +120 Phòng thủ!`
      };
    }

    if (decreeId === "imperial_amnesty") {
      for (const c of myCities) {
        c.publicOrder = this.clamp(c.publicOrder + 14, 0, 100);
        c.security = this.clamp((c.security ?? 75) + 14, 0, 100);
      }
      this.addPrestige(50);
      this.addChronicle("world", `🕊️ ${p.name} ban chiếu Đại Xá Thiên Hạ! Trăm họ ca tụng ân đức, Dân tâm & Trị an ${myCities.length} thành tăng vọt!`);
      return {
        ok: true,
        msg: `🕊️ Đại Xá Thiên Hạ: Toàn bộ ${myCities.length} thành trì tăng +14 Dân tâm, +14 Trị an (+50 Uy danh)!`
      };
    }

    return { ok: false, msg: "Chiếu lệnh không xác định." };
  },

  /* ==========================================================================
     TRIỀU CHÍNH: KHOA KỸ, XƯNG VƯƠNG, XƯNG HOÀNG ĐẾ, THẦY DẠY & KẾ THỪA
     ========================================================================== */

  researchTech(techId) {
    const node = TECH_TREE_DATA.find((t) => t.id === techId);
    if (!node) return { ok: false, msg: "Khoa kỹ không tồn tại." };
    if (this.state.unlockedTechs.includes(techId)) return { ok: false, msg: "Quốc sách này đã được nghiên cứu." };
    if (node.req && !this.state.unlockedTechs.includes(node.req)) {
      const reqNode = TECH_TREE_DATA.find((t) => t.id === node.req);
      return { ok: false, msg: `Cần nghiên cứu "${reqNode?.name}" trước!` };
    }
    if (this.state.resources.techPoints < node.cost) {
      return { ok: false, msg: `Cần ${node.cost} Điểm Khoa kỹ (hiện có ${this.state.resources.techPoints}).` };
    }
    this.state.resources.techPoints -= node.cost;
    this.state.unlockedTechs.push(techId);
    this.addChronicle("world", `Triều đình ban hành quốc sách mới: "${node.name}" (${node.branch})!`);
    return { ok: true, msg: `Đã mở khóa Khoa kỹ "${node.name}"!` };
  },

  buyMerchantItem(itemId) {
    if (!this.state.merchantStock.includes(itemId)) {
      return { ok: false, msg: "Vật phẩm này đã bán hết trong chuyến buôn năm nay." };
    }
    const meta = this.getTreasureMeta(itemId);
    if (!meta) return { ok: false, msg: "Bảo vật không hợp lệ." };
    if (this.getActiveGold() < meta.price) {
      return { ok: false, msg: `Cần ${meta.price} Ngân lượng để mua ${meta.name}.` };
    }
    this.spendGold(meta.price);
    this.state.merchantStock = this.state.merchantStock.filter((id) => id !== itemId);
    this.state.resources.inventory.push(itemId);
    return { ok: true, msg: `Đã mua bảo vật "${meta.name}" từ Thương nhân Tây Vực!` };
  },

  canProclaimKing() {
    if (this.state.stage !== "warlord") return false;
    const provs = this.getControlledProvinces("player_faction").length;
    const cities = this.getPlayerCities().length;
    return provs >= 3 || cities >= 22;
  },

  proclaimKing(kingTitle = "Tần Vương") {
    if (!this.canProclaimKing()) {
      return { ok: false, msg: "Cần thống lĩnh trọn vẹn từ 3 Châu trở lên (hoặc >= 22 thành trì) để Xưng Vương!" };
    }
    const cleanTitle = (kingTitle || "Bá Vương").trim();
    this.state.stage = "king";
    const fac = this.state.factions.player_faction;
    fac.imperialTitle = cleanTitle;
    this.addPrestige(350);
    for (const g of this.getPlayerGenerals()) {
      g.loyalty = this.clamp(g.loyalty + 10, 0, 100);
    }
    this.updatePlayerTitle();
    this.addChronicle(
      "world",
      `👑 ĐẠI ĐIỂN PHONG VƯƠNG! ${this.getPlayer().name} lập đàn tế trời đất, chính thức tiến vị xưng "${cleanTitle}"!`
    );
    return { ok: true, msg: `Chúc mừng Đại Vương! Ngài đã chính thức Xưng "${cleanTitle}" (+350 Uy danh, mở rộng Hậu cung & Quan tước)!` };
  },

  canProclaimEmperor() {
    if (this.state.stage === "emperor" || !this.state.factions.player_faction) return false;
    const totalCities = Object.keys(this.state.cities).length;
    const myCities = this.getPlayerCities().length;
    const hasImperialCap =
      this.state.cities.lac_duong?.owner === "player_faction" || this.state.cities.truong_an?.owner === "player_faction";
    const hasSeal = this.playerHasImperialSeal();
    return (hasImperialCap && hasSeal && myCities >= 18) || myCities >= Math.ceil(totalCities * 0.6);
  },

  proclaimEmperor(dynastyName = "Đại Hán", eraName = "Thiên Mệnh", empressId = null, crownPrinceId = null) {
    if (!this.canProclaimEmperor()) {
      return {
        ok: false,
        msg: "Điều kiện Xưng Hoàng Đế: Sở hữu Lạc Dương/Trường An + Ngọc Tỷ Truyền Quốc (tối thiểu 18 thành), HOẶC kiểm soát trên 60% bản đồ (>= 87 thành)!"
      };
    }
    const fac = this.state.factions.player_faction;
    fac.name = (dynastyName || "Đại Việt").trim();
    fac.banner =
      fac.name
        .replace(/^Đại\s+/i, "")
        .slice(0, 4)
        .toUpperCase() || "ĐẾ";
    fac.imperialTitle = "Hoàng Đế";
    fac.eraName = (eraName || "Thiên Mệnh").trim();
    this.state.stage = "emperor";

    const p = this.getPlayer();
    if (empressId && this.getChar(empressId)) {
      for (const sid of p.spouses) {
        const sp = this.getChar(sid);
        if (sp) sp.consortRank = sid === empressId ? "Hoàng Hậu" : "Quý Phi";
      }
    }
    if (crownPrinceId && this.getChar(crownPrinceId)) {
      this.state.crownPrinceId = crownPrinceId;
      this.getChar(crownPrinceId).courtTitle = "Hoàng Thái Tử";
    }

    for (const g of this.getPlayerGenerals()) {
      g.loyalty = 100;
    }
    this.addPrestige(800);
    this.updatePlayerTitle();
    this.addChronicle(
      "world",
      `🐉 CỬU NGŨ CHÍ TÔN! ${p.name} đăng cơ Hoàng Đế, lập quốc hiệu "${fac.name}", cải nguyên niên hiệu "${fac.eraName}"! Vạn tuế, vạn vạn tuế!`
    );
    return { ok: true, msg: `Vạn tuế! Hoàng triều "${fac.name}" (niên hiệu ${fac.eraName}) đã chính thức khai sáng!` };
  },

  grantCourtTitle(charId, titleNameOrId) {
    const ch = this.getChar(charId);
    if (!ch || !ch.alive || ch.faction !== "player_faction" || ch.id === this.state.playerId) {
      return { ok: false, msg: "Chỉ có thể ban tước cho đại thần thuộc phe ta." };
    }
    if (this.getAge(ch) < 16) {
      return { ok: false, msg: `${ch.name} chưa tròn 16 tuổi, chưa thể nhận quan tước triều đình.` };
    }
    const meta = COURT_TITLES.find((t) => t.id === titleNameOrId || t.name === titleNameOrId);
    if (!meta) return { ok: false, msg: "Chức quan không tồn tại trong quan chế." };

    const curRank = STAGE_ORDER[this.state.stage] || 0;
    const reqRank = STAGE_ORDER[meta.minStage] || 1;
    if (curRank < reqRank) {
      const needLbl = meta.minStage === "emperor" ? "Xưng Hoàng Đế" : meta.minStage === "king" ? "Xưng Vương" : "Lập Thế Lực Chư Hầu";
      return { ok: false, msg: `Chức "${meta.name}" chỉ mở khóa khi Chủ quân đạt cấp ${needLbl}!` };
    }

    const holders = this.getPlayerGenerals().filter((g) => g.id !== ch.id && g.courtTitle === meta.name);
    if (holders.length >= (meta.maxSlots || 1)) {
      if (meta.maxSlots === 1) {
        holders[0].courtTitle = null;
      } else {
        return {
          ok: false,
          msg: `Chức "${meta.name}" đã đủ hạn ngạch tối đa (${meta.maxSlots}/${meta.maxSlots} ghế). Hãy bãi miễn 1 người trước!`
        };
      }
    }

    ch.courtTitle = meta.name;
    ch.loyalty = this.clamp(ch.loyalty + 12, 0, 100);
    this.addChronicle("hero", `📜 Sắc phong: ${this.getPlayer().name} phong ${ch.name} giữ chức ${meta.name}!`);
    return { ok: true, msg: `Đã sắc phong ${ch.name} giữ chức "${meta.name}" (+12 Trung thành & kích hoạt quyền năng Nội các)!` };
  },

  revokeCourtTitle(charId) {
    const ch = this.getChar(charId);
    if (!ch || !ch.courtTitle) return { ok: false, msg: "Nhân vật không giữ chức quan nào." };
    const old = ch.courtTitle;
    ch.courtTitle = null;
    ch.loyalty = this.clamp(ch.loyalty - 6, 15, 100);
    return { ok: true, msg: `Đã bãi miễn chức "${old}" của ${ch.name} (-6 Trung thành).` };
  },

  scoreMinisterForTitle(charObj, ct) {
    if (!charObj || !ct) return 0;
    const eff = this.getEffectiveStats(charObj);
    const b = ct.bonus || {};
    let score =
      (b.pol || 0) * eff.pol * 0.14 +
      (b.int || 0) * eff.int * 0.14 +
      (b.lead || 0) * eff.lead * 0.14 +
      (b.war || 0) * eff.war * 0.14 +
      (b.cha || 0) * eff.cha * 0.12;
    if (ct.category === "military") {
      score += eff.lead * 1.35 + eff.war * 1.25;
    } else if (ct.category === "civil") {
      score += eff.pol * 1.35 + eff.int * 1.25 + eff.cha * 0.45;
    } else {
      // grand (Tam Công / Thừa tướng / Đại tướng quân)
      const isMilGrand = (b.war || 0) + (b.lead || 0) > (b.pol || 0) + (b.int || 0);
      score += isMilGrand ? eff.lead * 1.5 + eff.war * 1.35 + eff.int * 0.4 : eff.pol * 1.5 + eff.int * 1.4 + eff.cha * 0.6;
    }
    return score;
  },

  getRecommendedMinisterForTitle(titleId) {
    const ct = COURT_TITLES.find((t) => t.id === titleId || t.name === titleId);
    if (!ct || this.state.playerFactionId !== "player_faction") return null;
    const curRank = STAGE_ORDER[this.state.stage] || 0;
    if ((STAGE_ORDER[ct.minStage] || 1) > curRank) return null;

    const p = this.getPlayer();
    const candidates = this.getPlayerGenerals().filter(
      (g) => g.alive && !g.isPrisonerOf && g.id !== p?.id && this.getAge(g) >= 16 && !g.courtTitle
    );
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => this.scoreMinisterForTitle(b, ct) - this.scoreMinisterForTitle(a, ct));
    return candidates[0];
  },

  autoAssignCourtTitles(mode = "reoptimize") {
    if (this.state.playerFactionId !== "player_faction") {
      return { ok: false, msg: "Cần lập thế lực Chư hầu độc lập để sắc phong quan chế Nội các." };
    }
    const p = this.getPlayer();
    const ministers = this.getPlayerGenerals().filter(
      (g) => g.alive && !g.isPrisonerOf && g.id !== p?.id && this.getAge(g) >= 16
    );
    if (ministers.length === 0) {
      return { ok: false, msg: "Chưa có đại thần trưởng thành (>= 16 tuổi) dưới trướng để bổ nhiệm." };
    }

    const availTitles = [...this.getAvailableCourtTitles()].sort(
      (a, b) => (STAGE_ORDER[b.minStage] || 1) - (STAGE_ORDER[a.minStage] || 1) || (b.salary || 0) - (a.salary || 0)
    );

    if (mode === "reoptimize") {
      for (const m of ministers) {
        if (m.courtTitle && COURT_TITLES.some((t) => t.name === m.courtTitle)) {
          m.courtTitle = null;
        }
      }
    }

    const used = new Set(ministers.filter((m) => !!m.courtTitle).map((m) => m.id));
    const appointed = [];

    for (const ct of availTitles) {
      const existingCount = ministers.filter((m) => m.courtTitle === ct.name).length;
      const openSlots = Math.max(0, (ct.maxSlots || 1) - existingCount);
      for (let s = 0; s < openSlots; s++) {
        const pool = ministers.filter((m) => !used.has(m.id));
        if (pool.length === 0) break;
        pool.sort((a, b) => this.scoreMinisterForTitle(b, ct) - this.scoreMinisterForTitle(a, ct));
        const best = pool[0];
        best.courtTitle = ct.name;
        best.loyalty = this.clamp(best.loyalty + 8, 0, 100);
        used.add(best.id);
        appointed.push(`${best.name} → ${ct.name}`);
      }
    }

    if (appointed.length === 0) {
      return { ok: false, msg: "Tất cả chức quan mở khóa đã đủ người hoặc không còn tướng khuyết chức." };
    }

    this.addChronicle(
      "hero",
      `📜 Đại phong bách quan: ${p.name} sắc phong ${appointed.length} đại thần vào Nội các (${appointed.slice(0, 3).join(", ")}${appointed.length > 3 ? "..." : ""})!`
    );
    return {
      ok: true,
      count: appointed.length,
      msg: `⚡ Đã bổ nhiệm nhanh tối ưu ${appointed.length} chức quan Nội các (${appointed.slice(0, 3).join(" • ")}${appointed.length > 3 ? ` và ${appointed.length - 3} vị khác` : ""})!`
    };
  },

  revokeAllCourtTitles() {
    const p = this.getPlayer();
    const holders = this.getPlayerGenerals().filter((g) => g.id !== p?.id && g.courtTitle && COURT_TITLES.some((t) => t.name === g.courtTitle));
    if (holders.length === 0) return { ok: false, msg: "Hiện chưa có đại thần nào giữ chức quan Nội các." };
    for (const h of holders) {
      h.courtTitle = null;
    }
    return { ok: true, msg: `Đã thu hồi ấn tín của ${holders.length} quan viên để Chúa công sắp xếp lại Nội các.` };
  },

  assignChildMentor(childId, mentorId) {
    const child = this.getChar(childId);
    const mentor = this.getChar(mentorId);
    if (!child || !child.alive || this.getAge(child) >= 16) {
      return { ok: false, msg: "Chỉ con cái dưới 16 tuổi mới cần chọn Thầy dạy kèm." };
    }
    if (!mentor || !mentor.alive) return { ok: false, msg: "Thầy dạy không hợp lệ." };
    child.mentorId = mentorId;
    return { ok: true, msg: `Đã giao ${child.name} bái ${mentor.name} làm Thầy truyền thụ văn võ mỗi năm!` };
  },

  designateHeir(heirId) {
    const h = this.getChar(heirId);
    if (!h || !h.alive) return { ok: false, msg: "Người kế vị không hợp lệ." };
    this.state.crownPrinceId = heirId;
    return { ok: true, msg: `Đã lập ${h.name} làm Người Kế Thừa chính thống của gia tộc!` };
  },

  /* ---------------- CHỌN NGƯỜI KẾ THỪA KHI NHÂN VẬT CHÍNH QUA ĐỜI ---------------- */
  getEligibleHeirs() {
    const p = this.getPlayer();
    const list = [];
    const seen = new Set();
    const pushIfOk = (id, relationLabel) => {
      if (!id || seen.has(id) || id === p?.id) return;
      const c = this.getChar(id);
      if (c && c.alive) {
        seen.add(id);
        list.push({ char: c, relation: relationLabel });
      }
    };

    if (this.state.crownPrinceId) pushIfOk(this.state.crownPrinceId, "Người Kế Vị Đã Lập");
    for (const cid of p?.children || []) pushIfOk(cid, "Con Ruột");
    for (const sid of p?.swornIds || []) pushIfOk(sid, "Huynh Đệ Kết Nghĩa");
    for (const spid of p?.spouses || []) pushIfOk(spid, "Phối Ngẫu");

    const loyalGenerals = this.getPlayerGenerals().sort((a, b) => b.loyalty - a.loyalty);
    for (const g of loyalGenerals.slice(0, 4)) {
      pushIfOk(g.id, "Trọng Thần Tâm Phúc");
    }

    // Bảo hiểm: nếu hoàn toàn cô độc chưa kịp có con hay tướng đi theo, tạo 1 nghĩa đệ đồng hương kế chí!
    if (list.length === 0) {
      const surname = p?.surname || "Lý";
      const given = this.pick(NAME_POOL.maleGiven);
      const hid = `heir_emergency_${this.state.year}`;
      this.state.characters[hid] = {
        id: hid,
        name: `${surname} ${given}`,
        surname,
        courtesy: this.pick(NAME_POOL.maleCourtesy),
        gender: "M",
        role: "war",
        birthYear: this.state.year - 19,
        appearYear: this.state.year,
        lifespan: 68,
        appeared: true,
        alive: true,
        province: p?.province || "tu_le",
        cityId: this.state.playerLoc,
        faction: this.state.playerFactionId,
        isPrisonerOf: null,
        quality: "epic",
        difficulty: 1,
        visitCount: 0,
        intimacy: 100,
        war: 78,
        int: 76,
        pol: 74,
        lead: 78,
        cha: 80,
        loyalty: 100,
        health: 100,
        wounded: false,
        equipped: { weapon: null, horse: null, book: null },
        skill: { name: "Kế Chí Tiền Nhân", desc: "Kế thừa di chí của tiền nhân tiếp tục đại nghiệp." },
        bio: `Người em họ đồng tộc của ${p?.name}, đứng ra tiếp nhận di nguyện khi gia chủ đột ngột qua đời.`,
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
      list.push({ char: this.state.characters[hid], relation: "Người Thân Đồng Tộc" });
    }

    return list;
  },

  confirmInheritance(newHeirId) {
    const oldPlayer = this.getPlayer();
    const heir = this.getChar(newHeirId);
    if (!heir || !heir.alive) return { ok: false, msg: "Người kế vị không hợp lệ." };

    // Lưu lịch sử tiên đế / tiên chủ
    this.state.dynastyHistory.push({
      generation: this.state.generation,
      name: oldPlayer.name,
      title: oldPlayer.courtTitle || "Chúa Công",
      deathYear: this.state.year,
      age: this.getAge(oldPlayer)
    });

    // Chuyển lại bảo vật trên người tiên chủ sang người kế vị (nếu ô trống) hoặc về kho
    for (const slot of ["weapon", "horse", "book"]) {
      const item = oldPlayer.equipped?.[slot];
      if (item) {
        if (!heir.equipped[slot]) heir.equipped[slot] = item;
        else this.state.resources.inventory.push(item);
        oldPlayer.equipped[slot] = null;
      }
    }

    this.state.generation += 1;
    this.state.playerId = heir.id;
    this.state.pendingInheritance = false;
    this.state.crownPrinceId = null;

    heir.appeared = true;
    heir.loyalty = 100;
    if (this.state.playerFactionId === "player_faction" && this.state.factions.player_faction) {
      this.state.factions.player_faction.rulerId = heir.id;
      heir.faction = "player_faction";
    }
    this.state.playerLoc = heir.cityId || this.state.playerLoc;
    this.updatePlayerTitle();

    // Kiểm tra Uy danh người kế vị: nếu thấp (< 220), tướng Trung thành thấp (< 58) có nguy cơ nổi loạn cát cứ!
    const inheritedPrestige = Math.round(this.state.resources.prestige * 0.72 + heir.cha * 1.4);
    this.state.resources.prestige = inheritedPrestige;
    let rebelNote = "";

    if (this.state.playerFactionId === "player_faction" && inheritedPrestige < 240 && this.getPlayerCities().length >= 3) {
      const myCities = this.getPlayerCities().filter((c) => c.id !== this.state.factions.player_faction.capital);
      for (const c of myCities) {
        const gov = this.getChar(c.governorId);
        if (gov && gov.id !== heir.id && gov.loyalty < 58 && Math.random() < 0.55) {
          const rebId = `reb_${gov.id}_${this.state.year}`;
          this.state.factions[rebId] = {
            id: rebId,
            name: `Quân ${gov.name}`,
            banner: gov.name.slice(0, 3).toUpperCase(),
            color: "#7c2d12",
            textColor: "#fef3c7",
            rulerId: gov.id,
            capital: c.id,
            alive: true,
            gold: 900,
            food: 2200,
            relations: { player_faction: -80 },
            allies: {},
            imperialTitle: "Phản Tướng",
            eraName: ""
          };
          c.owner = rebId;
          gov.faction = rebId;
          gov.loyalty = 100;
          rebelNote = ` Cảnh báo: Do Uy danh tân chủ còn thấp, ${gov.name} đã chiếm thành ${c.name} nổi loạn cát cứ!`;
          this.addChronicle("war", `Tân chúa mới lên ngôi, nghịch thần ${gov.name} thừa cơ chiếm giữ ${c.name} tạo phản!`);
          break;
        }
      }
    }

    this.addChronicle(
      "hero",
      `🕯️ Đời thứ ${this.state.generation}: ${heir.name} (${heir.courtesy}) kế thừa di chiếu của ${oldPlayer.name}, tiếp tục viết tiếp bá nghiệp!`
    );

    return {
      ok: true,
      msg: `${heir.name} chính thức kế vị Đời thứ ${this.state.generation}!${rebelNote}`
    };
  },

  /* ==========================================================================
     VÒNG LẶP THỜI GIAN: QUA THÁNG, KINH TẾ, SINH TỬ, SỰ KIỆN & AI CHƯ HẦU
     ========================================================================== */

  resolvePendingEventChoice(choiceIdx) {
    const ev = this.state.pendingEvent;
    if (!ev) return { ok: false, msg: "Không có tấu chương chờ duyệt." };
    const ch = ev.choices[choiceIdx] || ev.choices[0];
    const eff = ch?.effect || {};
    const p = this.getPlayer();

    if (eff.gold && eff.gold < 0 && this.getActiveGold() < Math.abs(eff.gold)) {
      return { ok: false, msg: `Cần ${this.fmtGold(Math.abs(eff.gold))} để chọn phương án này!` };
    }
    if (eff.food && eff.food < 0 && this.getActiveFood() < Math.abs(eff.food)) {
      return { ok: false, msg: `Cần ${this.fmtFood(Math.abs(eff.food))} để chọn phương án này!` };
    }

    const tech = this.getTechBonuses();
    const disasterMitigate = 1 - Math.min(0.6, tech.disasterResist || 0);

    if (eff.gold) {
      if (eff.gold > 0) this.addGold(eff.gold);
      else this.spendGold(Math.abs(eff.gold));
    }
    if (eff.food) {
      if (eff.food > 0) this.addFood(eff.food);
      else this.spendFood(Math.abs(eff.food));
    }
    if (eff.prestige) this.addPrestige(eff.prestige);
    if (eff.tech) this.state.resources.techPoints += eff.tech;
    if (eff.troops) {
      if (this.state.playerFactionId === "player_faction") {
        const cap = this.getCity(this.state.factions.player_faction.capital) || this.getPlayerCities()[0];
        if (cap) {
          const room = Math.max(0, this.getCityMaxGarrison(cap) - this.getTotalUnits(cap.units));
          cap.units.infantry += Math.min(room, eff.troops * 8);
        }
      } else {
        this.state.resources.personalUnits.infantry += eff.troops;
      }
    }
    if (eff.order) {
      const ordDelta = eff.order < 0 ? Math.round(eff.order * disasterMitigate) : eff.order;
      for (const c of this.getPlayerCities()) {
        c.publicOrder = this.clamp(c.publicOrder + ordDelta, 5, 100);
      }
    }
    if (eff.troopLossPct) {
      const actualPct = eff.troopLossPct * disasterMitigate;
      for (const c of this.getPlayerCities()) {
        this.applyUnitCasualties(c.units, Math.round(this.getTotalUnits(c.units) * actualPct));
      }
    }
    for (const st of ["war", "int", "pol", "lead", "cha"]) {
      if (eff[st] && p) p[st] = this.clamp(p[st] + eff[st], 1, 105);
    }
    if (eff.randomTreasure) {
      const pool = TREASURES_DATA.filter((t) => !t.isImperialSeal);
      const item = this.pick(pool);
      this.state.resources.inventory.push(item.id);
      this.addChronicle("hero", `Thu mua được kỳ bảo "${item.name}" từ Thương đoàn Tây Vực!`);
    }

    this.state.pendingEvent = null;
    return { ok: true, msg: "Đã phê duyệt quyết sách!" };
  },

  advanceMonth() {
    if (this.state.activeBattle && !this.state.activeBattle.finished) {
      return { ok: false, msg: "Hãy kết thúc trận chiến đang diễn ra trước khi Qua Tháng!" };
    }
    if (this.state.pendingInheritance) {
      return { ok: false, msg: "Hãy chọn Người Kế Vị để tiếp tục đại nghiệp!" };
    }

    // Tiến thêm 1 tháng
    this.state.month += 1;
    let isNewYear = false;
    if (this.state.month > 12) {
      this.state.month = 1;
      this.state.year += 1;
      isNewYear = true;
    }

    this.state.monthlyActionsLeft = 4;

    // 1. Kinh tế, Dân số, Lương thảo & Ủy nhiệm Thái thú các thành
    this.tickCitiesAndEconomy();

    // 2. Thai kỳ & Sinh con nối dõi
    this.tickFamilyBirths();

    // 3. Nếu sang Năm Mới (Tháng 1): Tăng tuổi, Tướng mới xuất thế, Bệnh tật, Học tập con cái, Auto-Save!
    if (isNewYear) {
      this.tickNewYearAgingAndSpawns();
    }

    // 4. Hồi phục thương tích nhẹ nếu có Hoa Đà dưới trướng (chăm sóc cả tướng lĩnh lẫn hậu duệ gia tộc)
    const hasHuaTuo = this.getPlayerGenerals().some((g) => g.id === "hoa_da");
    if (hasHuaTuo) {
      for (const g of this.getPlayerGenerals(true)) {
        if (g.wounded) g.wounded = false;
        g.health = Math.min(100, g.health + 12);
      }
    }

    // 5. Lượt AI Chư hầu phát triển & giao chiến
    if (!this.state.pendingInheritance) {
      this.tickAIWarlords();
    }

    // 6. Sự kiện lịch sử hoặc Tấu chương ngẫu nhiên
    if (!this.state.pendingInheritance && !this.state.activeBattle && !this.state.pendingEvent) {
      this.checkHistoricalAndRandomEvents();
    }

    return { ok: true, isNewYear };
  },

  advanceTurns(months = 1) {
    const count = Math.max(1, Math.min(12, Number(months) || 1));
    let completed = 0;
    let crossedNewYear = false;
    let stoppedReason = null;

    for (let i = 0; i < count; i++) {
      const r = this.advanceMonth();
      if (!r.ok) {
        if (completed === 0) return r;
        stoppedReason = r.msg;
        break;
      }
      completed++;
      if (r.isNewYear) crossedNewYear = true;
      if (this.state.pendingInheritance) {
        stoppedReason = "Có Di Chiếu Truyền Ngôi cần xử lý!";
        break;
      }
      if (this.state.activeBattle && !this.state.activeBattle.finished) {
        stoppedReason = "Địch quân tiến đánh biên ải — bước vào Chiến Trường!";
        break;
      }
      if (this.state.pendingEvent) {
        stoppedReason = "Có Sự Kiện / Tấu Chương mới cần Chúa công ban chỉ!";
        break;
      }
    }

    return { ok: true, completed, requested: count, isNewYear: crossedNewYear, stoppedReason };
  },

  tickCitiesAndEconomy() {
    const season = this.getSeason();
    const playerTech = this.getTechBonuses();

    // Nhận bổng lộc nếu là tướng dưới trướng Chư hầu
    if (this.state.stage === "vassal") {
      const wage = this.state.vassalRank === "Thái Thú" ? 90 : this.state.vassalRank === "Hiệu Úy" ? 55 : 35;
      this.addGold(wage);
      this.addFood(30);
    }

    // Tính thu chi từng phe
    const factionNetFood = {};
    const factionNetGold = {};

    for (const c of Object.values(this.state.cities)) {
      c.marketFactor = this.clamp((c.marketFactor || 1) + (Math.random() - 0.5) * 0.14, 0.78, 1.28);
      c.defense = Math.min(c.maxDefense, c.defense + 25 + c.buildings.wall * 8);

      const isPlayer = c.owner === "player_faction";
      const isAIWarlord = !isPlayer && c.owner !== "han_trieu";
      const ce = this.calcCityMonthlyEconomy(c, season, playerTech, isPlayer, isAIWarlord);
      const adm = ce.adm;
      const gov = adm.gov;

      const sec = c.security ?? 75;
      const secOrderBonus = sec >= 80 ? 1 : sec < 40 ? -2 : 0;
      const orderDelta =
        (c.taxRate === "high" ? -3 : c.taxRate === "low" ? +2 : gov && gov.id === "luu_bi" ? +2 : 0) +
        secOrderBonus +
        (isPlayer ? playerTech.orderBonus || 0 : 0);
      c.publicOrder = this.clamp(c.publicOrder + orderDelta, 5, 100);
      const secTarget = 66 + (gov ? 6 : 0);
      if (sec < secTarget) c.security = Math.min(100, sec + 1);
      else if (sec > secTarget + 18) c.security = Math.max(0, sec - 1);

      if (isPlayer) {
        this.state.resources.techPoints += ce.techGain;
      }

      factionNetGold[c.owner] = (factionNetGold[c.owner] || 0) + (ce.goldGain - ce.goldUpkeep);
      factionNetFood[c.owner] = (factionNetFood[c.owner] || 0) + (ce.foodGain - ce.foodUpkeep);

      if (season.id === "spring" && c.publicOrder >= 60) {
        c.population += Math.round(c.population * 0.006);
      }

      // Khởi nghĩa nông dân nếu Dân tâm quá thấp (< 20)
      if (isPlayer && c.publicOrder < 20 && Math.random() < 0.25) {
        const loss = Math.round(this.getTotalUnits(c.units) * 0.12);
        this.applyUnitCasualties(c.units, loss);
        c.publicOrder = 32;
        this.addChronicle("war", `⚠️ Dân tâm oán thán tại ${c.name} gây bạo động làm tổn thất ${loss} quân đồn trú!`);
      }

      // Xử lý ỦY NHIỆM THÁI THÚ (Auto-Governor) cho thành của người chơi
      if (isPlayer && c.autoMode && c.autoMode !== "off" && this.state.factions.player_faction) {
        this.runCityAutoGovernor(c, adm);
      }
    }

    // Trừ bổng lộc quan chức Nội các & cộng thuế Thông thương Hỗ thị phe người chơi
    const nowT = this.getTurnIndex();
    if (this.state.factions.player_faction?.alive) {
      const cabSal = this.getCourtCabinetBonuses().totalSalary || 0;
      let tradeGold = 0;
      for (const [fid, until] of Object.entries(this.state.tradePacts || {})) {
        if (until > nowT && this.state.factions[fid]?.alive) {
          tradeGold += 45;
          factionNetGold[fid] = (factionNetGold[fid] || 0) + 35;
        }
      }
      factionNetGold.player_faction = (factionNetGold.player_faction || 0) - cabSal + tradeGold;
    }

    // Dọn các vết hành quân chiến sự trên bản đồ cũ hơn 4 tháng
    if (Array.isArray(this.state.recentBattles)) {
      this.state.recentBattles = this.state.recentBattles.filter((rb) => nowT - rb.turn <= 4);
    }

    // Cộng dồn vào quốc khố các phe & kiểm tra thiếu lương tan rã quân!
    for (const [fid, fac] of Object.entries(this.state.factions)) {
      if (!fac.alive) continue;
      fac.gold = Math.max(0, fac.gold + (factionNetGold[fid] || 0));
      fac.food = fac.food + (factionNetFood[fid] || 0);

      if (fac.food < 0) {
        fac.food = 0;
        const fCities = Object.values(this.state.cities).filter((c) => c.owner === fid);
        let totalDeserted = 0;
        for (const fc of fCities) {
          const cut = Math.round(this.getTotalUnits(fc.units) * 0.15);
          totalDeserted += this.applyUnitCasualties(fc.units, cut);
          fc.publicOrder = Math.max(10, fc.publicOrder - 6);
        }
        if (fid === "player_faction" && totalDeserted > 0) {
          this.addChronicle(
            "war",
            `🚨 ĐỨT LƯƠNG THẢO! Quốc khố cạn sạch lương thực, ${totalDeserted} binh sĩ các thành tự ý đào ngũ tan rã!`
          );
        }
      }
    }
  },

  runCityAutoGovernor(city, govEff) {
    const fac = this.state.factions.player_faction;
    if (!fac || fac.gold < 450) return; // Giữ mức dự phòng tối thiểu cho quốc khố
    const tech = this.getTechBonuses();
    const autoEff = tech.autoGovEff || 0;

    if (city.publicOrder < 55 && fac.food > 900) {
      fac.food -= 200;
      city.publicOrder = Math.min(100, city.publicOrder + Math.round(12 * (1 + autoEff)));
      return;
    }

    let buildPriorities = ["farm", "market", "barracks", "wall", "academy", "forge"];
    if (city.autoMode === "economy") {
      buildPriorities = ["farm", "market", "academy", "wall", "barracks", "forge"];
    } else if (city.autoMode === "military") {
      buildPriorities = ["barracks", "wall", "forge", "farm", "market", "academy"];
    }

    let targetB = null;
    let bestScore = 999;
    for (let i = 0; i < buildPriorities.length; i++) {
      const bk = buildPriorities[i];
      const lv = city.buildings[bk] || 1;
      if (lv >= 10) continue;
      const score = lv * 2 + i * 0.6;
      if (score < bestScore) {
        bestScore = score;
        targetB = bk;
      }
    }

    if (targetB) {
      const lv = city.buildings[targetB];
      const discount = Math.min(0.4, govEff.pol * 0.002 + autoEff * 0.5);
      const cost = Math.round(BUILDINGS_META[targetB].baseCost * (1 + lv * 0.52) * (1 - discount));
      if (fac.gold >= cost + 350 && Math.random() < Math.min(0.9, 0.65 + autoEff)) {
        fac.gold -= cost;
        city.buildings[targetB] = lv + 1;
        if (targetB === "wall") {
          city.maxDefense += 90;
          city.defense += 90;
        }
      }
    }

    // Nếu ưu tiên Quân sự hoặc Cân bằng, tự tuyển quân tương ứng sức chứa Đại doanh (tôn trọng dân số dự phòng)
    if ((city.autoMode === "military" || city.autoMode === "balanced") && fac.gold > 700 && fac.food > 1600) {
      const maxCap = this.getCityMaxGarrison(city);
      const curTroops = this.getTotalUnits(city.units);
      const desiredRatio = city.autoMode === "military" ? 0.55 : 0.35;
      const targetTroops = Math.min(maxCap, Math.max(city.autoMode === "military" ? 6500 : 3800, Math.round(maxCap * desiredRatio)));
      const popAvail = Math.max(0, (city.population || 0) - 18000);
      if (curTroops < targetTroops && popAvail >= 250) {
        const batch = Math.min(Math.round(240 * (1 + autoEff)), targetTroops - curTroops, popAvail);
        const uType = city.isNaval && Math.random() < 0.3 ? "navy" : Math.random() < 0.32 ? "cavalry" : Math.random() < 0.45 ? "archer" : "infantry";
        city.units[uType] = (city.units[uType] || 0) + batch;
        city.population -= batch;
        fac.gold = Math.max(0, fac.gold - Math.round(batch * 0.62));
        fac.food = Math.max(0, fac.food - Math.round(batch * 0.32));
      }
    }
  }
});
