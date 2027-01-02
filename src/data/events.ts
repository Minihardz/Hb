import type { GameEventDefinition } from '../types/game.ts';

export const GAME_EVENTS: GameEventDefinition[] = [
  // 1. Mysterious Elder (Choice)
  {
    id: 'evt_mysterious_elder_tea',
    title: 'ชายชราใต้ต้นสนพันปี',
    category: 'วาสนาลึกลับ',
    rarity: 'rare',
    sceneVisual: 'elder',
    weight: 7,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'ระหว่างเดินทางผ่านทางขึ้นเขา ท่านพบชายชราผมขาวนั่งจิบชาอยู่เพียงลำพัง ข้างกายมีขวดหยกเปล่งประกายปราณบริสุทธิ์ เขาเอ่ยถามท่านว่า "วิถีแห่งเซียนนั้น เพื่อสิ่งใดกันแน่?"',
    choices: [
      {
        id: 'answer_freedom',
        label: 'เพื่ออิสระเหนือฟ้าดิน ไม่ตกเป็นทาสโชคชะตา',
        hint: 'เน้นจิตใจและปราณ',
        resolve: () => ({
          logText:
            'ชายชราหัวเราะก้องหุบเขา "คำตอบเด็ดเดี่ยวดี!" เขาสะบัดแขนเสื้อส่งกระแสปราณบริสุทธิ์เข้าสู่จุดตันเถียนของท่าน ก่อนจะหายวับไปกับสายหมอก',
          qiDelta: 160,
          statsDelta: { mind: 4, wisdom: 2 },
          fameDelta: 12,
        }),
      },
      {
        id: 'answer_protect',
        label: 'เพื่อปกป้องผู้คนและครอบครัวที่รัก',
        hint: 'เน้นกายาและเมตตา',
        resolve: () => ({
          logText:
            'ชายชราพยักหน้าอย่างอ่อนโยน "จิตใจอันมั่นคงคือรากฐานที่แท้จริง" เขายื่นโอสถหยกสมานแผลให้ท่านหนึ่งขวดแล้วเดินจากไป',
          healthDelta: 20,
          statsDelta: { charm: 3, body: 3 },
          addItemIds: ['pill_healing_jade', 'pill_qi_gathering'],
        }),
      },
      {
        id: 'offer_silver',
        label: 'ค้อมคำนับและมอบตำลึงเป็นค่าชา',
        hint: 'ใช้ 40 ตำลึง',
        requirement: { minSilver: 40 },
        resolve: () => ({
          logText:
            'ชายชรายิ้มมุมปาก "เจ้ามีน้ำใจไม่ตระหนี่" เขาหยิบเหรียญหยกพยากรณ์มอบให้ท่านเป็นการตอบแทน',
          silverDelta: -40,
          addItemIds: ['treasure_fortune_coin'],
          statsDelta: { luck: 3 },
        }),
      },
    ],
  },

  // 2. Shadow Auction Invitation (Choice -> Travel Scene -> Interactive Auction)
  {
    id: 'evt_starlight_auction',
    title: 'เทียบเชิญหอประมูลดาราทอง',
    category: 'การประมูล',
    rarity: 'rare',
    sceneVisual: 'auction',
    weight: 7,
    minRealmIndex: 1,
    requiresCultivator: true,
    condition: (state) =>
      !state.travelState &&
      !state.activeAuction &&
      state.ageYears - (state.lastAuctionYear ?? -99) >= 2,
    description:
      'บุรุษสวมหน้ากากหยกยื่นเทียบเชิญเข้างานประมูลลับคืนเดือนเพ็ญ ณ เมืองหลวงดาราทอง มีข่าวลือว่ามีคัมภีร์วิเศษ โอสถหายาก และศาสตราชั้นยอดนำออกประมูลแข่งราคากันสดๆ ท่านต้องการออกเดินทางไปร่วมงานหรือไม่?',
    choices: [
      {
        id: 'travel_starlight_auction',
        label: 'ตอบรับเทียบเชิญและออกเดินทางสู่หอประมูลดาราทอง',
        hint: 'เริ่มฉากเดินทางไปเมืองหลวงดาราทอง แล้วเปิดลานประมูลไอเทมให้เลือกประมูลด้วยตนเอง',
        recommendedBadge: 'ไปงานประมูล',
        resolve: () => ({
          logText:
            'ท่านรับเทียบเชิญประทับตราดาราทองแล้วออกเดินทางมุ่งหน้าสู่หอประมูลใหญ่แห่งเมืองหลวงทันที!',
          fameDelta: 8,
          startTravel: {
            locationId: 'golden_capital',
            purpose: 'เดินทางสู่หอประมูลดาราทอง',
            sceneType: 'travel',
            sceneOverride: 'auction',
            startAuctionOnArrival: {
              hostLocationId: 'golden_capital',
              hostLocationName: 'เมืองหลวงดาราทอง',
              tier: 'imperial',
              title: 'มหกรรมประมูลลับคืนเดือนเพ็ญ · หอประมูลดาราทอง',
            },
          },
        }),
      },
      {
        id: 'watch_only',
        label: 'ส่งข่าวทักทายเถ้าแก่ถังเป่าแต่ยังไม่เดินทางไป',
        hint: 'ไม่ต้องเดินทาง · ได้รับมิตรภาพและเบี้ยข่าวสารเล็กน้อย',
        resolve: () => ({
          logText:
            'ท่านติดภารกิจจึงฝากสารทักทายเถ้าแก่ถังเป่าไว้แทน ได้รับข่าวสารตลาดและเบี้ยตอบแทนเล็กน้อย',
          silverDelta: 45,
          statsDelta: { charm: 2, wisdom: 1 },
          npcId: 'npc_tang_bao',
          affinityDelta: 8,
        }),
      },
    ],
  },

  // 3. Beast Ambush in Forest (Choice)
  {
    id: 'evt_spirit_beast_ambush',
    title: 'พยัคฆ์เกล็ดเงินขวางทาง',
    category: 'การต่อสู้',
    rarity: 'uncommon',
    sceneVisual: 'forest',
    weight: 10,
    requiresCultivator: true,
    allowedLocations: ['purple_forest', 'village', 'moon_sect'],
    description:
      'พยัคฆ์เกล็ดเงินดวงตาประกายสายฟ้ากระโจนออกจากพุ่มไม้ มันกำลังบาดเจ็บเล็กน้อยแต่แผ่รังสีฆ่าฟันรุนแรง',
    choices: [
      {
        id: 'fight_headon',
        label: 'ชักอาวุธเข้าประจัญบานเพื่อชิงแก่นอสูร',
        hint: 'เสี่ยงบาดเจ็บ แต่ได้รางวัลสูง',
        resolve: (state) => {
          const power = state.stats.body + state.stats.mind;
          if (power >= 28 || Math.random() < 0.6) {
            return {
              logText:
                'ท่านรวมปราณฟาดฟันอย่างเฉียบขาด สยบพยัคฆ์เกล็ดเงินลงได้! คว้าแก่นอสูรและหินวิญญาณกลับมา',
              stonesDelta: 10,
              fameDelta: 15,
              healthDelta: -8,
              statsDelta: { body: 3 },
              addItemIds: ['treasure_beast_core', 'ore_azure_iron'],
            };
          }
          return {
            logText:
              'พยัคฆ์เกล็ดเงินดุร้ายกว่าที่คาด ท่านถูกกรงเล็บเฉียดสีข้างจึงต้องถอยร่นออกมาตั้งหลัก',
            healthDelta: -18,
            statsDelta: { body: 1 },
          };
        },
      },
      {
        id: 'tame_or_heal',
        label: 'โยนโอสถหรือสมุนไพรเพื่อสงบอารมณ์มัน',
        hint: 'ใช้เสน่ห์หรือปัญญา',
        resolve: (state) => {
          if (state.stats.charm + state.stats.luck >= 26) {
            return {
              logText:
                'พยัคฆ์เกล็ดเงินรับรู้ถึงเจตนาดี มันเลียอุ้งเท้าแล้วคาบหญ้าวิญญาณมาวางให้ท่านหนึ่งกำก่อนวิ่งเข้าป่าลึก',
              addItemIds: ['herb_moon_petal', 'herb_spirit_grass'],
              statsDelta: { charm: 2, luck: 2 },
            };
          }
          return {
            logText:
              'สัตว์อสูรหวาดระแวงคำรามก้อง ท่านจึงค่อยๆ ถอยห่างออกมาอย่างปลอดภัย',
            statsDelta: { mind: 1 },
          };
        },
      },
    ],
  },

  // 4. Alchemy Furnace Surge (Choice)
  {
    id: 'evt_alchemy_furnace',
    title: 'เตาโอสถสั่นสะเทือน',
    category: 'การปรุงยา',
    rarity: 'uncommon',
    sceneVisual: 'alchemy',
    weight: 9,
    requiresCultivator: true,
    isOrthodox: true,
    preferredLifestyles: ['alchemy'],
    description:
      'ขณะเคี่ยวสมุนไพรใกล้สุกงอม ไอปราณในเตาสำริดกลับปั่นป่วนรุนแรง หากคุมไฟพลาดอาจระเบิดเสียหาย แต่หากสำเร็จจะได้โอสถชั้นเลิศ!',
    choices: [
      {
        id: 'force_control',
        label: 'อัดปราณจิตใจเข้าคุมไฟอย่างสุดกำลัง',
        hint: 'อาศัยปัญญาและจิตใจ',
        resolve: (state) => {
          const score = state.stats.wisdom + state.stats.mind;
          if (score >= 25 || Math.random() < 0.65) {
            return {
              logText:
                'ท่านคุมจังหวะเปลวเพลิงได้ทันท่วงที! เมื่อเปิดฝาเตาก็พบโอสถน้ำค้างรากฐานเปล่งแสงหอมฟุ้ง',
              addItemIds: ['pill_foundation_dew'],
              statsDelta: { wisdom: 3, mind: 2 },
              fameDelta: 8,
            };
          }
          return {
            logText:
              'ปัง! เตาโอสถระเบิดควันโขมง หน้าท่านมอมแมมด้วยเขม่าและบาดเจ็บเล็กน้อย แต่ได้บทเรียนล้ำค่า',
            healthDelta: -10,
            statsDelta: { wisdom: 2 },
          };
        },
      },
      {
        id: 'release_pressure',
        label: 'เปิดฝาเตาระบายไอปราณทันทีเพื่อความปลอดภัย',
        resolve: () => ({
          logText:
            'ท่านตัดสินใจสละยาหม้อนี้เพื่อรักษาเตาหลอม แม้จะได้เพียงยาสมานแผลระดับธรรมดาแต่ไม่บาดเจ็บ',
          addItemIds: ['pill_healing_jade'],
          statsDelta: { mind: 1 },
        }),
      },
    ],
  },

  // 5. Sect Tournament / Sparring (Choice)
  {
    id: 'evt_sect_sparring',
    title: 'ลานประลองยุทธ์กลางเดือน',
    category: 'ยุทธภพ',
    rarity: 'uncommon',
    sceneVisual: 'duel',
    weight: 8,
    requiresCultivator: true,
    isOrthodox: true,
    allowedLocations: ['moon_sect', 'alchemy_valley', 'golden_capital'],
    description:
      'ศิษย์ต่างฝ่ายรวมตัวกันที่ลานศิลา เพื่อประลองแลกเปลี่ยนกระบวนท่า ผู้ชนะจะได้รับรางวัลหินวิญญาณและชื่อเสียง',
    choices: [
      {
        id: 'join_duel',
        label: 'ก้าวขึ้นเวทีประลองแสดงฝีมือ',
        resolve: (state) => {
          const combat = state.stats.body + state.stats.mind + state.realmIndex * 5;
          if (combat >= 24 || Math.random() < 0.65) {
            return {
              logText:
                'ท่านใช้กระบวนท่าพลิกแพลงเอาชนะคู่ประลองสามคนรวด เสียงปรบมือกึกก้องทั่วลานศิลา!',
              stonesDelta: 12,
              fameDelta: 18,
              statsDelta: { body: 2, mind: 2 },
              qiDelta: 65,
            };
          }
          return {
            logText:
              'ท่านพ่ายแพ้ให้ศิษย์พี่ผู้เชี่ยวชาญในกระบวนท่าที่สิบสอง แต่ได้รับคำแนะนำอันเฉียบคมกลับมาพัฒนาตน',
            healthDelta: -8,
            qiDelta: 45,
            statsDelta: { wisdom: 2 },
          };
        },
      },
      {
        id: 'observe_duel',
        label: 'ยืนชมขอบเวที วิเคราะห์จุดอ่อนของผู้อื่น',
        resolve: () => ({
          logText:
            'ท่านสังเกตจังหวะการเดินปราณของยอดฝีมือหลายคน จนเข้าใจหลักการถ่ายเทพลังมากขึ้น',
          statsDelta: { wisdom: 3 },
          qiDelta: 35,
        }),
      },
    ],
  },

  // 6. Ancient Ruins Discovery (Choice)
  {
    id: 'evt_ancient_stele',
    title: 'ศิลาจารึกอักษรดารา',
    category: 'โบราณสถาน',
    rarity: 'legendary',
    sceneVisual: 'ruins',
    weight: 4,
    requiresCultivator: true,
    onceOnly: true,
    description:
      'ท่านบังเอิญพบถ้ำลับหลังม่านน้ำตก ภายในมีศิลาจารึกลวดลายดวงดาวโบราณที่เปล่งแสงเรืองรองตรงหน้า',
    choices: [
      {
        id: 'comprehend_stele',
        label: 'นั่งสมาธิเพ่งจิตถอดความอักษรบนศิลา',
        hint: 'ต้องมีปัญญา >= 18 เพื่อรับสุดยอดมรดก',
        resolve: (state) => {
          if (state.stats.wisdom >= 18) {
            return {
              logText:
                'แสงดาวจากศิลาไหลเข้าสู่ห้วงจิต! ท่านบรรลุ "วิถีโคจรสุริยคราส" สุดยอดเคล็ดวิชาโบราณที่สาบสูญไปแล้ว!',
              unlockTechniqueId: 'tech_eclipse_orbit',
              qiDelta: 300,
              statsDelta: { wisdom: 6, mind: 6 },
              fameDelta: 40,
            };
          }
          return {
            logText:
              'อักษรโบราณลึกล้ำเกินกำลังปัญญาในตอนนี้ ท่านจดจำได้เพียงเสี้ยวหนึ่งแต่ก็ทำให้ปราณก้าวหน้าอย่างมาก',
            qiDelta: 180,
            statsDelta: { wisdom: 4 },
          };
        },
      },
      {
        id: 'take_spirit_crystals',
        label: 'เก็บผลึกวิญญาณที่ฝังอยู่รอบแท่นศิลา',
        resolve: () => ({
          logText:
            'ท่านเก็บหินวิญญาณบริสุทธิ์รอบแท่นศิลามาได้ถุงใหญ่ เมื่อเก็บเสร็จศิลาก็หม่นแสงลงช้าๆ',
          stonesDelta: 35,
          statsDelta: { luck: 2 },
        }),
      },
    ],
  },

  // 7. Romance / Companion Encounter (Choice)
  {
    id: 'evt_moonlight_pavilion_talk',
    title: 'สนทนาใต้แสงจันทร์ที่ศาลาไม้',
    category: 'ความสัมพันธ์',
    rarity: 'uncommon',
    sceneVisual: 'romance',
    weight: 8,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'ค่ำคืนที่ลมฤดูพัดเย็นสบาย ท่านบังเอิญพบ "หลินหว่านเอ๋อร์" ยืนมองดวงจันทร์บนศาลาริมผา นางหันมายิ้มให้ท่านอย่างเป็นมิตร',
    choices: [
      {
        id: 'share_tea',
        label: 'ชวนนั่งจิบชาและแลกเปลี่ยนมุมมองวิถีเซียน',
        resolve: () => ({
          logText:
            'ทั้งสองพูดคุยกันอย่างถูกคอจนดึกดื่น หลินหว่านเอ๋อร์ประทับใจในทัศนคติของท่านและมอบกลีบบุปผาจันทราให้หนึ่งดอก',
          npcId: 'npc_lin_wan',
          affinityDelta: 18,
          addItemIds: ['herb_moon_petal'],
          statsDelta: { charm: 2, mind: 2 },
        }),
      },
      {
        id: 'spar_lightly',
        label: 'ขอให้นางช่วยชี้แนะเพลงกระบี่',
        resolve: () => ({
          logText:
            'หลินหว่านเอ๋อร์ร่ายรำกระบี่ให้ชมอย่างงดงาม ท่านซึมซับจังหวะการออกกระบี่จนปราณไหลลื่น',
          npcId: 'npc_lin_wan',
          affinityDelta: 12,
          qiDelta: 85,
          statsDelta: { body: 2 },
        }),
      },
    ],
  },

  // 8. Mysterious Peddler (Choice)
  {
    id: 'evt_masked_peddler',
    title: 'พ่อค้าพเนจรกับกล่องไม้ลึกลับ',
    category: 'ตลาดยุทธภพ',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 9,
    requiresCultivator: true,
    description:
      'ชายหลังค่อมในชุดผ้าป่านเดินเข้ามาหาท่าน พร้อมหยิบกล่องไม้เก่าคร่ำคร่าสามใบมาวาง "เลือกสักใบสิสหายน้อย ราคาแค่ 80 ตำลึง"',
    choices: [
      {
        id: 'buy_box',
        label: 'จ่าย 80 ตำลึง ลองเสี่ยงเปิดกล่องดู',
        requirement: { minSilver: 80 },
        resolve: (state) => {
          const luckRoll = Math.random() + state.stats.luck * 0.015;
          if (luckRoll > 0.72) {
            return {
              logText:
                'โชคชะตาเข้าข้าง! ภายในกล่องไม้ซ่อนโอสถบัวทองคำพันกลีบเอาไว้ ท่านคุ้มค่าเกินคาด!',
              silverDelta: -80,
              addItemIds: ['pill_golden_lotus'],
            };
          }
          return {
            logText:
              'เปิดออกมาเป็นเพียงสมุนไพรแห้งสองก้านและหินวิญญาณเล็กน้อย แม้ไม่ใช่มหาสมบัติแต่ก็ไม่ขาดทุนนัก',
            silverDelta: -80,
            stonesDelta: 4,
            addItemIds: ['herb_spirit_grass'],
          };
        },
      },
      {
        id: 'decline_box',
        label: 'ปฏิเสธอย่างสุภาพและเดินจากไป',
        resolve: () => ({
          logText:
            'ท่านไม่หลงกลของแปลกปลอม เก็บออมตำลึงไว้ใช้ในยามจำเป็น',
          statsDelta: { wisdom: 1 },
        }),
      },
    ],
  },

  // 9. Rival Confrontation (Choice)
  {
    id: 'evt_gu_yan_challenge',
    title: 'เงาร่างสีชาดแห่งนิกายเพลิงสุริยัน',
    category: 'ศัตรูคู่แค้น',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 6,
    minRealmIndex: 1,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      '"กู้เหยียน" ศิษย์เอกนิกายเพลิงสุริยันขวางทางเดินด้วยท่าทียโส "ได้ยินว่าเจ้ามีชื่อเสียงในแถบนี้ มาประลองให้รู้ดำรู้แดงกันหน่อยเป็นไง!"',
    choices: [
      {
        id: 'accept_challenge',
        label: 'รับคำท้าและปะทะฝีมืออย่างสมศักดิ์ศรี',
        resolve: (state) => {
          const score = state.stats.body + state.stats.mind + state.realmIndex * 6;
          if (score >= 30 || Math.random() < 0.55) {
            return {
              logText:
                'ท่านสยบกระบวนท่าเพลิงสุริยันของกู้เหยียนได้ในพริบตา! เขายอมรับในฝีมือของท่านและฝากคำพูดว่าวันหน้าจะมาแก้มือ',
              npcId: 'npc_gu_yan',
              affinityDelta: 10,
              fameDelta: 28,
              stonesDelta: 15,
              statsDelta: { body: 3, mind: 2 },
            };
          }
          return {
            logText:
              'เพลงกระบี่ของกู้เหยียนดุดันยิ่งนัก ท่านบาดเจ็บเล็กน้อยแต่ได้เห็นช่องโหว่ของตนเองอย่างชัดเจน',
            npcId: 'npc_gu_yan',
            affinityDelta: -5,
            healthDelta: -16,
            qiDelta: 70,
          };
        },
      },
      {
        id: 'outsmart_rival',
        label: 'กล่าววาจาคารมคมคาย หลีกเลี่ยงการปะทะไร้เหตุผล',
        resolve: () => ({
          logText:
            'คำพูดอันสงบนิ่งของท่านทำให้กู้เหยียนชะงักไปครู่หนึ่ง ก่อนจะแค่นเสียงแล้วเดินจากไป ผู้คนรอบข้างต่างชื่นชมความสุขุมของท่าน',
          fameDelta: 10,
          statsDelta: { charm: 2, wisdom: 2 },
        }),
      },
    ],
  },

  // 10. Heavenly Meteor / Qi Tide (Auto / Choice)
  {
    id: 'evt_star_qi_tide',
    title: 'คลื่นปราณดาราครามพัดผ่านนภา',
    category: 'ปรากฏการณ์ฟ้าดิน',
    rarity: 'legendary',
    sceneVisual: 'pavilion',
    weight: 4,
    requiresCultivator: true,
    description:
      'ท้องฟ้ายามบ่ายแปรเปลี่ยนเป็นสีครามเข้ม ละอองดาวโปรยปรายลงทั่วทวีป ปราณฟ้าดินหนาแน่นขึ้นสิบเท่าในเวลาสั้นๆ!',
    choices: [
      {
        id: 'absorb_all_out',
        label: 'นั่งขัดสมาธิเร่งดูดซับปราณดาราอย่างเต็มกำลัง',
        resolve: () => ({
          logText:
            'ปราณดาราไหลบ่าเข้าสู่เส้นลมปราณราวกับสายน้ำหลาก ระดับพลังของท่านพุ่งทะยานอย่างก้าวกระโดด!',
          qiDelta: 280,
          statsDelta: { mind: 4, wisdom: 3 },
          healthDelta: 15,
        }),
      },
      {
        id: 'condense_crystal',
        label: 'ใช้ขวดหยกเก็บกลั่นเป็นผลึกวิญญาณ',
        resolve: () => ({
          logText:
            'ท่านรวบรวมละอองดาราควบแน่นเป็นหินวิญญาณคุณภาพสูงได้หลายก้อน',
          stonesDelta: 25,
          qiDelta: 90,
        }),
      },
    ],
  },

  // 11. Daily Village Life (Common)
  {
    id: 'evt_village_harvest',
    title: 'ช่วยชาวบ้านเก็บเกี่ยวสมุนไพรเชิงเขา',
    category: 'ชีวิตประจำวัน',
    rarity: 'common',
    sceneVisual: 'town',
    weight: 12,
    allowedLocations: ['village', 'alchemy_valley'],
    description:
      'ท่านช่วยลุงมู่ซานและชาวบ้านขนลำเลียงสมุนไพรก่อนฝนตกหนัก',
    autoOutcome: () => ({
      logText:
        'ชาวบ้านซาบซึ้งใจ มอบตำลึงและหญ้าวิญญาณเจ็ดแฉกให้ท่านเป็นการขอบคุณ',
      silverDelta: 45,
      addItemIds: ['herb_spirit_grass'],
      npcId: 'npc_uncle_mu',
      affinityDelta: 8,
      statsDelta: { body: 1, charm: 1 },
    }),
  },

  // 12. Sword Intent Epiphany (Uncommon)
  {
    id: 'evt_waterfall_sword',
    title: 'ตระหนักรู้กระบวนท่าหน้าม่านน้ำตก',
    category: 'ฝึกวิชา',
    rarity: 'uncommon',
    sceneVisual: 'pavilion',
    weight: 10,
    requiresCultivator: true,
    isOrthodox: true,
    preferredLifestyles: ['sword', 'meditate'],
    description:
      'ขณะเฝ้ามองสายน้ำตกซัดสาดก้อนหิน ท่านพลันเข้าใจหลักการ "อ่อนสยบแข็ง" ของเพลงกระบี่',
    autoOutcome: () => ({
      logText:
        'ปราณกระบี่ในกายหมุนเวียนราบรื่นไร้สิ่งติดขัด จิตใจและปัญญาเพิ่มขึ้น',
      qiDelta: 75,
      statsDelta: { mind: 2, wisdom: 2 },
    }),
  },

  // 13. Hidden Herb Patch (Uncommon)
  {
    id: 'evt_hidden_ginseng',
    title: 'พบกอโสมโลหิตใต้รากไม้ใหญ่',
    category: 'สำรวจไพร',
    rarity: 'rare',
    sceneVisual: 'forest',
    weight: 6,
    requiresCultivator: true,
    allowedLocations: ['purple_forest', 'alchemy_valley', 'village'],
    description:
      'กลิ่นหอมประหลาดโชยมาจากโพรงรากไม้โบราณ เมื่อแหวกดูก็พบโสมสีแดงฉานอายุหลายร้อยปี',
    autoOutcome: () => ({
      logText:
        'ท่านระมัดระวังขุดโสมโลหิตห้าร้อยปีขึ้นมาได้อย่างสมบูรณ์ ถือเป็นโชคลาภใหญ่ในวันนี้',
      addItemIds: ['herb_crimson_ginseng'],
      statsDelta: { luck: 2 },
    }),
  },

  // 14. Heart Demon Test (Uncommon)
  {
    id: 'evt_inner_demon_whisper',
    title: 'เสียงกระซิบแห่งมารในห้วงสมาธิ',
    category: 'บททดสอบจิตใจ',
    rarity: 'uncommon',
    sceneVisual: 'pavilion',
    weight: 8,
    minRealmIndex: 2,
    requiresCultivator: true,
    description:
      'ระหว่างเดินปราณยามวิกาล ภาพลวงตาแห่งความโลภและความโกรธผุดขึ้นในจิตใจ พยายามชักนำให้ปราณเดินผิดทาง',
    choices: [
      {
        id: 'calm_lotus',
        label: 'ตั้งสติกำหนดลมหายใจดุจผิวน้ำสงบนิ่ง',
        resolve: (state) => {
          if (state.stats.mind >= 16) {
            return {
              logText:
                'มารในใจแตกสลายทันที จิตใจของท่านบริสุทธิ์ผ่องใสขึ้นอีกขั้น',
              statsDelta: { mind: 4 },
              qiDelta: 90,
            };
          }
          return {
            logText:
              'ท่านฝืนประคองสติจนผ่านพ้นมาได้แม้จะเสียสมาธิและอ่อนเพลียไปบ้าง',
            healthDelta: -8,
            statsDelta: { mind: 2 },
          };
        },
      },
      {
        id: 'stop_early',
        label: 'ถอนสมาธิออกมาทันทีและเดินรับลมด้านนอก',
        resolve: () => ({
          logText:
            'ท่านเลือกหยุดพักอย่างชาญฉลาด รักษาสุขภาพกายใจไม่ให้บอบช้ำ',
          healthDelta: 5,
        }),
      },
    ],
  },

  // 15. Teahouse Rumors (Common)
  {
    id: 'evt_teahouse_gossip',
    title: 'ข่าวสารในโรงเตี๊ยมหมื่นลี้',
    category: 'ชีวิตยุทธภพ',
    rarity: 'common',
    sceneVisual: 'town',
    weight: 11,
    preferredLifestyles: ['social'],
    description:
      'จอมยุทธ์โต๊ะข้างๆ กำลังถกเถียงเรื่องสถานที่ซ่อนสมุนไพรและค่ายกลของสำนักใหญ่',
    autoOutcome: () => ({
      logText:
        'ท่านนั่งฟังเงียบๆ พร้อมจิบชาอุ่น ได้ความรู้เรื่องกลยุทธ์ยุทธภพและรู้จักผู้คนเพิ่มขึ้น',
      statsDelta: { wisdom: 2, charm: 1 },
      fameDelta: 3,
    }),
  },

  // 16. Rainy Night Study (Common)
  {
    id: 'evt_rainy_night_scroll',
    title: 'ค่ำคืนฝนพรำกับตำราเก่า',
    category: 'ชีวิตประจำวัน',
    rarity: 'common',
    sceneVisual: 'pavilion',
    weight: 12,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'เสียงฝนกระทบหลังคากระเบื้องอย่างสงบ ท่านจุดตะเกียงน้ำมันนั่งอ่านบันทึกการเดินปราณของคนรุ่นก่อน',
    autoOutcome: () => ({
      logText:
        'ความรู้เล็กๆ น้อยๆ ค่อยๆ สะสมเป็นปัญญาอันล้ำลึก ปราณในกายนิ่งสงบลง',
      qiDelta: 45,
      statsDelta: { wisdom: 2 },
    }),
  },

  // 17. Lost Child / Good Deed (Common)
  {
    id: 'evt_lost_traveler',
    title: 'ช่วยเหลือนักเดินทางหลงทาง',
    category: 'คุณธรรม',
    rarity: 'common',
    sceneVisual: 'town',
    weight: 10,
    isOrthodox: true,
    description:
      'ท่านพบพ่อค้าเร่ที่ข้อเท้าแพลงและหลงทางอยู่บริเวณตีนเขา ท่านจึงช่วยพยุงเขาไปส่งถึงที่พัก',
    autoOutcome: () => ({
      logText:
        'พ่อค้าซาบซึ้งในน้ำใจ มอบตำลึงให้เล็กน้อยและกล่าวชมความมีคุณธรรมของท่านไปทั่วตลาด',
      silverDelta: 55,
      fameDelta: 8,
      statsDelta: { charm: 2 },
    }),
  },

  // 18. Elder Shen Teaching (Uncommon)
  {
    id: 'evt_elder_shen_lecture',
    title: 'ฟังธรรมปราณจากผู้อาวุโสเสิ่นชาง',
    category: 'การฝึกตน',
    rarity: 'uncommon',
    sceneVisual: 'elder',
    weight: 8,
    requiresCultivator: true,
    isOrthodox: true,
    allowedLocations: ['moon_sect', 'alchemy_valley'],
    description:
      'ผู้อาวุโสเสิ่นชางเปิดลานศิลาเพื่อบรรยายเรื่อง "จุดเชื่อมโยงชีพจรทั้งแปด" ให้ศิษย์ที่สนใจฟัง',
    autoOutcome: () => ({
      logText:
        'คำอธิบายที่เรียบง่ายแต่ลึกซึ้งช่วยให้ท่านทะลวงจุดติดขัดในการเดินปราณได้ทันที!',
      qiDelta: 120,
      npcId: 'npc_elder_chen',
      affinityDelta: 10,
      statsDelta: { wisdom: 2, mind: 1 },
    }),
  },

  // 19. Alchemy Valley Festival (Uncommon)
  {
    id: 'evt_blossom_alchemy_fair',
    title: 'เทศกาลแลกเปลี่ยนโอสถหมื่นบุปผา',
    category: 'หุบเขาโอสถ',
    rarity: 'uncommon',
    sceneVisual: 'alchemy',
    weight: 8,
    requiresCultivator: true,
    isOrthodox: true,
    allowedLocations: ['alchemy_valley'],
    description:
      'หุบเขาโอสถจัดงานแลกเปลี่ยนตำรายาประจำปี กลิ่นหอมของดอกไม้นานาพันธุ์อบอวลไปทั่ว',
    choices: [
      {
        id: 'trade_tea',
        label: 'ซื้อชาใบหลิวตื่นรู้กับซือหม่าเหมย (ใช้ 10 หินวิญญาณ)',
        requirement: { minStones: 10 },
        resolve: () => ({
          logText:
            'ซือหม่าเหมยดีใจมากที่ท่านชอบชาของนาง และยังแถมโอสถรวมปราณให้อีกเม็ด!',
          stonesDelta: -10,
          addItemIds: ['pill_wisdom_tea', 'pill_qi_gathering'],
          npcId: 'npc_mei_dan',
          affinityDelta: 15,
        }),
      },
      {
        id: 'help_sort_herbs',
        label: 'ช่วยคัดแยกสมุนไพรในงานเพื่อหาประสบการณ์',
        resolve: () => ({
          logText:
            'ท่านเรียนรู้วิธีจำแนกสมุนไพรหายากหลายชนิด ซือหม่าเหมยมอบสมุนไพรให้เป็นสินน้ำใจ',
          addItemIds: ['herb_moon_petal'],
          npcId: 'npc_mei_dan',
          affinityDelta: 10,
          statsDelta: { wisdom: 2 },
        }),
      },
    ],
  },

  // 20. Rogue Cultivator Ambush (Uncommon)
  {
    id: 'evt_bandit_cultivators',
    title: 'โจรฝึกตนดักปล้นกลางทาง',
    category: 'ภัยยุทธภพ',
    rarity: 'uncommon',
    sceneVisual: 'duel',
    weight: 8,
    requiresCultivator: true,
    allowedLocations: ['purple_forest', 'golden_capital', 'eclipse_realm'],
    description:
      'นักพรตชุดดำสามคนโผล่ออกมาจากเงามืด "ทิ้งหินวิญญาณไว้ แล้วพวกข้าจะไว้ชีวิต!"',
    choices: [
      {
        id: 'defeat_bandits',
        label: 'ไม่ยอมจำนน ชักอาวุธสั่งสอนพวกมัน',
        resolve: (state) => {
          if (state.stats.body + state.realmIndex * 5 >= 22) {
            return {
              logText:
                'ท่านปราบโจรทั้งสามจนหมอบราบคาบ ยึดถุงหินวิญญาณและตำลึงของพวกมันมาเป็นของตนเอง!',
              stonesDelta: 14,
              silverDelta: 110,
              fameDelta: 15,
              statsDelta: { body: 2 },
            };
          }
          return {
            logText:
              'จำนวนคนมากกว่าทำให้ท่านต้องรับมืออย่างหนักหน่วง กว่าจะฝ่าวงล้อมหนีออกมาได้ก็บาดเจ็บไม่น้อย',
            healthDelta: -18,
            silverDelta: -40,
          };
        },
      },
      {
        id: 'bribe_bandits',
        label: 'โยนตำลึง 60 ตำลึงเบี่ยงเบนความสนใจแล้วหลบหนี',
        requirement: { minSilver: 60 },
        resolve: () => ({
          logText:
            'ระหว่างโจรแย่งชิงถุงเงิน ท่านใช้วิชาตัวเบาหายตัวเข้าไปในสายหมอกอย่างปลอดภัย',
          silverDelta: -60,
          statsDelta: { wisdom: 1 },
        }),
      },
    ],
  },

  // 21. Su Yunxi Flute Duet (Uncommon)
  {
    id: 'evt_su_yun_flute',
    title: 'เสียงขลุ่ยหยกริมทะเลสาบดารา',
    category: 'ความสัมพันธ์',
    rarity: 'uncommon',
    sceneVisual: 'romance',
    weight: 7,
    requiresCultivator: true,
    isOrthodox: true,
    allowedLocations: ['golden_capital', 'village'],
    description:
      'ท่วงทำนองขลุ่ยอันไพเราะดังแว่วมาตามสายลม "ซูอวิ๋นซี" กำลังเป่าขลุ่ยหยกอยู่บนสะพานโค้ง นางชวนท่านมาร่วมฟังบทเพลง',
    choices: [
      {
        id: 'praise_music',
        label: 'เอ่ยชมบทเพลงและช่วยบรรเลงจังหวะตาม',
        resolve: () => ({
          logText:
            'เสียงเพลงสอดประสานกับจิตวิญญาณอย่างน่าอัศจรรย์ ซูอวิ๋นซียิ้มละไมและชวนท่านสนทนาต่ออย่างสนิทสนม',
          npcId: 'npc_su_yun',
          affinityDelta: 16,
          statsDelta: { charm: 3, mind: 2 },
        }),
      },
      {
        id: 'meditate_to_music',
        label: 'หลับตาฟังทำนองขลุ่ยเพื่อกลั่นปราณ',
        resolve: () => ({
          logText:
            'เสียงขลุ่ยช่วยขับกล่อมเส้นลมปราณที่ตึงเครียดให้ผ่อนคลายและก้าวหน้าขึ้น',
          npcId: 'npc_su_yun',
          affinityDelta: 10,
          qiDelta: 80,
          healthDelta: 10,
        }),
      },
    ],
  },

  // 22. Eclipse Realm Monolith (Rare)
  {
    id: 'evt_eclipse_monolith',
    title: 'เสาหินสุริยคราสโบราณ',
    category: 'ดินแดนลับ',
    rarity: 'rare',
    sceneVisual: 'ruins',
    weight: 9,
    requiresCultivator: true,
    allowedLocations: ['eclipse_realm'],
    description:
      'เสาหินสีนิลลอยคว้างกลางอากาศ บนยอดมีทวนโบราณและผลท้อวิญญาณส่องแสงสลัว แต่วงแหวนสายฟ้าปกป้องอยู่รอบด้าน',
    choices: [
      {
        id: 'brave_lightning',
        label: 'ฝ่าวงแหวนสายฟ้าเข้าไปชิงสมบัติ',
        resolve: (state) => {
          if (state.stats.body + state.stats.luck >= 45) {
            return {
              logText:
                'ท่านอาศัยจังหวะสายฟ้าสลับขั้วพุ่งเข้าไปคว้า "ผลท้อเมฆาอายุยืน" มาได้สำเร็จก่อนถอยออกมา!',
              addItemIds: ['pill_longevity_peach'],
              healthDelta: -18,
              fameDelta: 35,
            };
          }
          return {
            logText:
              'สายฟ้าโบราณฟาดลงมาอย่างรุนแรงจนท่านกระเด็นถอยหลัง แต่ยังคว้าหินวิญญาณติดมือมาได้หลายก้อน',
            healthDelta: -25,
            stonesDelta: 22,
          };
        },
      },
      {
        id: 'study_runes',
        label: 'ยืนศึกษาค่ายกลอักขระรอบนอกอย่างปลอดภัย',
        resolve: () => ({
          logText:
            'ท่านจดจำโครงสร้างค่ายกลโบราณได้หลายส่วน ทำให้ปัญญาและปราณลึกซึ้งขึ้นมาก',
          qiDelta: 190,
          statsDelta: { wisdom: 4, mind: 3 },
        }),
      },
    ],
  },

  // 23. Mysterious Daoist Ye Qingfeng (Rare)
  {
    id: 'evt_ye_qing_riddle',
    title: 'การพบพานกับนักพรตพเนจรเย่ชิงเฟิง',
    category: 'ผู้ฝึกตนลึกลับ',
    rarity: 'rare',
    sceneVisual: 'elder',
    weight: 6,
    minRealmIndex: 12,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'นักพรตผู้สวมหมวกสานปรากฏกายข้างกองไฟยามค่ำคืน "เมฆาเกิดจากไอน้ำ แต่เหตุใดฟ้าจึงไม่เคยหนักเพราะเมฆา?"',
    choices: [
      {
        id: 'riddle_flow',
        label: '"เพราะเมฆาไม่ยึดติดรูปลักษณ์ เคลื่อนคล้อยตามสายลม"',
        resolve: () => ({
          logText:
            'เย่ชิงเฟิงหัวเราะเบาๆ "เจ้าเข้าใจแก่นแห่งความไม่ยึดติดแล้ว" เขาชี้แนะเคล็ดการเดินปราณให้ท่านอย่างเหนือชั้น',
          npcId: 'npc_ye_qing',
          affinityDelta: 20,
          qiDelta: 220,
          statsDelta: { wisdom: 4, mind: 4 },
        }),
      },
      {
        id: 'riddle_share_food',
        label: 'ยื่นสุราและอาหารแห้งให้เขากินด้วยกันแทนคำตอบ',
        resolve: () => ({
          logText:
            'นักพรตชะงักก่อนยิ้มกว้าง "จริงด้วย การกระทำย่อมสำคัญกว่าคำพูด" เขายกขวดน้ำเต้ามอบหินวิญญาณบริสุทธิ์ให้ท่าน',
          npcId: 'npc_ye_qing',
          affinityDelta: 18,
          stonesDelta: 20,
          healthDelta: 15,
        }),
      },
    ],
  },

  // 24. Forge / Blacksmith Inspiration (Uncommon)
  {
    id: 'evt_blacksmith_shard',
    title: 'เศษเหล็กอุกกาบาตในเหมืองเก่า',
    category: 'สมบัติ',
    rarity: 'rare',
    sceneVisual: 'ruins',
    weight: 5,
    requiresCultivator: true,
    description:
      'ท่านพบก้อนแร่สีน้ำเงินเข้มส่องประกายระยิบระยับในซอกผา ช่างตีเหล็กในเมืองบอกว่ามันคือเหล็กดาวตก!',
    choices: [
      {
        id: 'forge_blade',
        label: 'จ้างช่างตีเหล็กหลอมเป็นกระบี่ (ใช้ 150 ตำลึง)',
        requirement: { minSilver: 150 },
        resolve: () => ({
          logText:
            'เสียงค้อนดังกังวานสามวันสามคืน จนกำเนิด "กระบี่ประกายดาราคราม" อันคมกริบ!',
          silverDelta: -150,
          addItemIds: ['weapon_starlight_blade'],
          fameDelta: 20,
        }),
      },
      {
        id: 'sell_ore',
        label: 'ขายแร่ดิบให้หอการค้าเมืองหลวง',
        resolve: () => ({
          logText:
            'ท่านขายเหล็กอุกกาบาตได้เงินก้อนโตและหินวิญญาณกลับมา',
          silverDelta: 220,
          stonesDelta: 12,
        }),
      },
    ],
  },

  // 25. Spring Blossom Blessing (Common)
  {
    id: 'evt_spring_breeze',
    title: 'ดอกเหมยบานรับอรุณ',
    category: 'ชีวิตประจำวัน',
    rarity: 'common',
    sceneVisual: 'pavilion',
    weight: 12,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'สายลมอุ่นพัดกลีบดอกเหมยปลิวว่อนทั่วลานฝึก จิตใจท่านปลอดโปร่งเป็นพิเศษ',
    autoOutcome: () => ({
      logText:
        'สุขภาพฟื้นฟูและเสน่ห์ดูสดใสขึ้นเล็กน้อยในเช้าวันใหม่',
      healthDelta: 10,
      statsDelta: { charm: 1, mind: 1 },
      qiDelta: 35,
    }),
  },

  // 26. Morning Spar with Sect Junior (Common)
  {
    id: 'evt_junior_sparring',
    title: 'ชี้แนะศิษย์รุ่นน้องในลานฝึก',
    category: 'สำนัก',
    rarity: 'common',
    sceneVisual: 'duel',
    weight: 11,
    requiresCultivator: true,
    isOrthodox: true,
    allowedLocations: ['moon_sect', 'alchemy_valley'],
    description:
      'ศิษย์ใหม่หลายคนเข้ามาขอให้ท่านช่วยแนะนำพื้นฐานการตั้งท่าและการหายใจ',
    autoOutcome: () => ({
      logText:
        'การสอนผู้อื่นทำให้ท่านทบทวนพื้นฐานของตนเองจนแม่นยำขึ้น และได้รับความนับถือในสำนัก',
      fameDelta: 8,
      qiDelta: 40,
      statsDelta: { charm: 1, wisdom: 1 },
    }),
  },

  // 27. Strange Dream of Past Life (Uncommon)
  {
    id: 'evt_past_life_dream',
    title: 'นิมิตแห่งดวงดาวในความฝัน',
    category: 'ปรากฏการณ์จิต',
    rarity: 'uncommon',
    sceneVisual: 'pavilion',
    weight: 8,
    requiresCultivator: true,
    description:
      'ในห้วงนิทรา ท่านฝันเห็นตนเองยืนอยู่บนยอดเขาเหนือทะเลเมฆ ทอดสายตามองทวีปดาราครามทั้งผืน',
    autoOutcome: () => ({
      logText:
        'เมื่อตื่นขึ้น พลังจิตของท่านมั่นคงและเปี่ยมด้วยความมุ่งมั่นยิ่งกว่าเดิม',
      statsDelta: { mind: 3, luck: 1 },
      qiDelta: 60,
    }),
  },

  // 28. Spirit Vein Spring (Rare)
  {
    id: 'evt_jade_hot_spring',
    title: 'บ่อน้ำพุวิญญาณกลางหุบเขาลึก',
    category: 'วาสนาลึกลับ',
    rarity: 'rare',
    sceneVisual: 'pavilion',
    weight: 6,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'ไอหมอกอุ่นสีมรกตพวยพุ่งจากบ่อน้ำธรรมชาติที่เต็มไปด้วยปราณบริสุทธิ์',
    autoOutcome: () => ({
      logText:
        'ท่านแช่ตัวชำระล้างไขกระดูกและเส้นลมปราณ ร่างกายกระปรี้กระเปร่าและอายุขัยยืนยาวขึ้น!',
      healthDelta: 35,
      lifespanDelta: 4,
      qiDelta: 130,
      statsDelta: { body: 3 },
    }),
  },

  // 29. Market Haggling (Common)
  {
    id: 'evt_capital_stall_find',
    title: 'ของเก่าในแผงลอยตลาดมืด',
    category: 'ตลาดยุทธภพ',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 8,
    requiresCultivator: true,
    allowedLocations: ['golden_capital'],
    description:
      'ท่ามกลางเศษกระเบื้องและตำราขาดวิ่น ท่านสะดุดตากับขลุ่ยหยกเก่าๆ ที่แผ่คลื่นปราณอ่อนๆ ออกมา',
    choices: [
      {
        id: 'buy_flute',
        label: 'ซื้อขลุ่ยหยกด้วยราคา 180 ตำลึง',
        requirement: { minSilver: 180 },
        resolve: () => ({
          logText:
            'เมื่อเช็ดฝุ่นออก ขลุ่ยหยกกลับเปล่งเสียงกังวานใส! นี่คือ "ขลุ่ยหยกสะท้อนเมฆ" ของจริง!',
          silverDelta: -180,
          addItemIds: ['weapon_jade_flute'],
          statsDelta: { luck: 2 },
        }),
      },
      {
        id: 'pass_stall',
        label: 'เก็บตำลึงไว้และเดินสำรวจร้านอื่นต่อ',
        resolve: () => ({
          logText:
            'ท่านพบตำราสมุนไพรราคาถูกแทน ซื้อเก็บไว้ศึกษาและเพิ่มพูนความรู้',
          statsDelta: { wisdom: 2 },
        }),
      },
    ],
  },

  // 30. Accidental Qi Deviation Minor (Common)
  {
    id: 'evt_minor_qi_jam',
    title: 'ลมปราณติดขัดชั่วคราว',
    category: 'บททดสอบ',
    rarity: 'common',
    sceneVisual: 'pavilion',
    weight: 8,
    requiresCultivator: true,
    description:
      'การเร่งรัดฝึกหนักเกินไปทำให้ปราณบางสายตีกลับในเส้นชีพจร รู้สึกจุกแน่นหน้าอก',
    autoOutcome: () => ({
      logText:
        'ท่านรีบผ่อนลมหายใจและพักผ่อนจนอาการสงบลง แม้เสียสุขภาพเล็กน้อยแต่เข้าใจขอบเขตของร่างกายดีขึ้น',
      healthDelta: -7,
      statsDelta: { mind: 1 },
    }),
  },

  // 31. Sect Bounty Mission (Uncommon)
  {
    id: 'evt_sect_escort_mission',
    title: 'ภารกิจคุ้มกันขบวนสมุนไพร',
    category: 'ภารกิจสำนัก',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 9,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'สำนักประกาศรับอาสาผู้ฝึกตนคุ้มกันรถม้าขนส่งสมุนไพรข้ามหุบเขา ค่าตอบแทนงดงาม',
    autoOutcome: () => ({
      logText:
        'ภารกิจลุล่วงด้วยความเรียบร้อยไร้เหตุร้าย ท่านได้รับทั้งหินวิญญาณ ตำลึง และชื่อเสียง',
      stonesDelta: 8,
      silverDelta: 90,
      fameDelta: 10,
      statsDelta: { body: 1, charm: 1 },
    }),
  },

  // 32. Legendary Weapon Rumor (Legendary)
  {
    id: 'evt_eclipse_halberd_vault',
    title: 'คลังศาสตราวุธแห่งจอมทัพโบราณ',
    category: 'ดินแดนลับ',
    rarity: 'legendary',
    sceneVisual: 'ruins',
    weight: 3,
    minRealmIndex: 21,
    requiresCultivator: true,
    allowedLocations: ['eclipse_realm', 'purple_forest'],
    onceOnly: true,
    description:
      'ประตูศิลาขนาดมหึมาแง้มเปิดออก เผยให้เห็นทวนสีทองดำที่ปักอยู่กลางแท่นบูชา ทวนนั้นสั่นสะท้านราวกับรอคอยนายที่คู่ควร',
    choices: [
      {
        id: 'claim_halberd',
        label: 'เดินเข้าดึงทวนสุริยคราสออกจากแท่นบูชา',
        resolve: (state) => {
          if (state.stats.body + state.stats.mind >= 42) {
            return {
              logText:
                'เสียงกังวานสะเทือนฟ้า! ท่านดึง "ทวนสุริยคราสโบราณ" ขึ้นมาได้สำเร็จ พลังอันยิ่งใหญ่ยอมรับท่านเป็นนาย!',
              addItemIds: ['weapon_eclipse_halberd'],
              fameDelta: 50,
              statsDelta: { body: 4, mind: 4 },
            };
          }
          return {
            logText:
              'แรงกดดันจากทวนวิเศษมหาศาลจนท่านกระอักเลือดถอยออกมา แต่ไอปราณที่ซึมเข้ากายก็ทำให้แกร่งขึ้นไม่น้อย',
            healthDelta: -22,
            qiDelta: 160,
            statsDelta: { body: 3 },
          };
        },
      },
      {
        id: 'bow_and_leave',
        label: 'คำนับวิญญาณนักรบโบราณแล้วเก็บสมบัติรอบข้างแทน',
        resolve: () => ({
          logText:
            'ความเคารพของท่านได้รับความสงบตอบแทน ท่านได้หินวิญญาณโบราณและโอสถล้ำค่าติดมือกลับมา',
          stonesDelta: 28,
          addItemIds: ['pill_foundation_dew'],
        }),
      },
    ],
  },

  // 33. Winter Snow Meditation (Common)
  {
    id: 'evt_snow_meditation',
    title: 'ฝึกจิตท่ามกลางหิมะโปรย',
    category: 'ชีวิตประจำวัน',
    rarity: 'common',
    sceneVisual: 'pavilion',
    weight: 10,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'เกล็ดหิมะเย็นเยียบตกลงบนบ่า แต่จุดตันเถียนของท่านกลับอบอุ่นดุจเตาไฟ',
    autoOutcome: () => ({
      logText:
        'ความหนาวเย็นช่วยขัดเกลาความอดทน ปราณและกายาพัฒนาขึ้นอย่างมั่นคง',
      qiDelta: 55,
      statsDelta: { body: 1, mind: 2 },
    }),
  },

  // 34. Traveling Bard / Title Opportunity (Rare)
  {
    id: 'evt_fame_poem',
    title: 'กวีพเนจรแต่งบทกลอนสดุดี',
    category: 'ชื่อเสียงยุทธภพ',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 6,
    minRealmIndex: 3,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'วีรกรรมของท่านเริ่มเป็นที่เล่าขาน กวีผู้หนึ่งนำเรื่องราวของท่านไปขับขานในโรงเตี๊ยมใหญ่',
    autoOutcome: () => ({
      logText:
        'นามของท่านขจรขจายไปทั่วเขตแดน ได้รับฉายาใหม่ว่า "กระบี่เมฆาผู้สง่างาม" และชื่อเสียงพุ่งสูงขึ้น',
      fameDelta: 30,
      setTitle: 'ผู้กล้าแห่งเมฆาคราม',
      statsDelta: { charm: 3 },
    }),
  },

  // 35. Rare Alchemy Manual Discovery (Rare)
  {
    id: 'evt_emerald_scroll',
    title: 'ซากเรือนไม้ของปรมาจารย์โอสถ',
    category: 'สมบัติ',
    rarity: 'rare',
    sceneVisual: 'alchemy',
    weight: 5,
    requiresCultivator: true,
    isOrthodox: true,
    allowedLocations: ['alchemy_valley', 'purple_forest'],
    onceOnly: true,
    description:
      'ในเรือนไม้ร้างกลางหุบเขา ท่านพบหีบหยกที่บรรจุตำราหลอมโอสถบัวมรกตและสมุนไพรแห้งสภาพดี',
    autoOutcome: () => ({
      logText:
        'ท่านได้รับ "ตำราหลอมโอสถบัวมรกต" และสมุนไพรล้ำค่า เป็นขุมทรัพย์แห่งการปรุงยาอย่างแท้จริง!',
      addItemIds: ['manual_lotus_alchemy', 'herb_moon_petal'],
      statsDelta: { wisdom: 3, luck: 2 },
    }),
  },

  // 36. Friendly Gift from Elder (Common)
  {
    id: 'evt_elder_gift',
    title: 'คำอวยพรและโอสถจากผู้อาวุโส',
    category: 'ความสัมพันธ์',
    rarity: 'common',
    sceneVisual: 'elder',
    weight: 9,
    requiresCultivator: true,
    isOrthodox: true,
    description:
      'ผู้อาวุโสเสิ่นชางเห็นความตั้งใจฝึกฝนอย่างสม่ำเสมอของท่าน จึงฝากศิษย์นำโอสถรวมปราณมามอบให้',
    autoOutcome: () => ({
      logText:
        'ท่านรับโอสถรวมปราณไว้ด้วยความซาบซึ้งใจ พร้อมเร่งฝึกฝนไม่ให้เสียความตั้งใจของอาจารย์',
      addItemIds: ['pill_qi_gathering'],
      npcId: 'npc_elder_chen',
      affinityDelta: 6,
    }),
  },

  // 37. Spirit Ore Vein Discovery (Uncommon)
  {
    id: 'evt_spirit_ore_vein',
    title: 'พบสายแร่วิญญาณกลางโขดหิน',
    category: 'สำรวจทรัพยากร',
    rarity: 'uncommon',
    sceneVisual: 'forest',
    weight: 9,
    requiresCultivator: true,
    description:
      'แสงสีฟ้าและเงินสะท้อนออกมาจากรอยแยกของหน้าผาหิน เมื่อเดินเข้าไปดูก็พบสายแร่วิญญาณบริสุทธิ์!',
    choices: [
      {
        id: 'mine_carefully',
        label: 'ใช้ปราณสกัดแร่อย่างประณีต',
        resolve: (state) => {
          const rareOre = state.realmIndex >= 2 ? 'ore_star_silver' : 'ore_azure_iron';
          return {
            logText:
              'ท่านสกัดสายแร่วิญญาณออกมาได้อย่างสมบูรณ์ ได้รับเหล็กครามและแร่คุณภาพสูงสำหรับหลอมศาสตรา',
            addItemIds: ['ore_azure_iron', rareOre],
            statsDelta: { body: 1, wisdom: 1 },
          };
        },
      },
      {
        id: 'harvest_herbs_nearby',
        label: 'เก็บสมุนไพรวิญญาณที่ขึ้นรอบสายแร่แทน',
        resolve: () => ({
          logText:
            'บริเวณรอบสายแร่มักมีสมุนไพรดูดซับปราณเติบโต ท่านเก็บสมุนไพรสดมาได้หลายต้น',
          addItemIds: ['herb_spirit_grass', 'herb_moon_petal'],
          statsDelta: { luck: 1 },
        }),
      },
    ],
  },

  // 38. Ancient Forge Relic (Rare)
  {
    id: 'evt_ancient_forge_ruin',
    title: 'เตาหลอมเพลิงหงสาที่มอดดับ',
    category: 'หลอมศาสตรา',
    rarity: 'rare',
    sceneVisual: 'ruins',
    weight: 5,
    minRealmIndex: 2,
    requiresCultivator: true,
    description:
      'ท่านพบซากโรงตีเหล็กโบราณกลางหุบเขา ในเตายังมีถ่านวิญญาณและผลึกแร่สีแดงฉานหลงเหลืออยู่',
    autoOutcome: () => ({
      logText:
        'ท่านเก็บศิลาเพลิงหงสาและเงินดาราบริสุทธิ์จากซากเตาหลอมโบราณได้สำเร็จ!',
      addItemIds: ['ore_phoenix_ember', 'ore_star_silver'],
      statsDelta: { wisdom: 2, luck: 2 },
    }),
  },

  // 39. Treasure Cave Expedition (Rare)
  {
    id: 'evt_treasure_cave_expedition',
    title: 'ถ้ำสมบัติหมอกครามโบราณ',
    category: 'สำรวจเควสต์',
    rarity: 'rare',
    sceneVisual: 'ruins',
    weight: 4,
    isTreasureManualEvent: true,
    description:
      'ลึกเข้าไปในโถงถ้ำหินงอกหินย้อยที่ส่องแสงผลึกวิญญาณ ท่านพบหีบหินโบราณตั้งอยู่กลางค่ายกลเก่าแก่ โดยมีอสูรเฝ้าถ้ำจ้องมองอยู่ไม่ไกล',
    choices: [
      {
        id: 'unlock_chest_array',
        label: 'ถอดรหัสค่ายกลเปิดหีบสมบัติ',
        hint: 'ใช้ปัญญา >= 14 หรือเสี่ยงโชค',
        resolve: (state) => {
          if (state.stats.wisdom >= 14 || state.stats.luck >= 16 || !state.hasCultivationManual) {
            const needManual = !state.hasCultivationManual;
            return {
              logText: needManual
                ? 'ท่านคลี่คลายอักขระค่ายกลได้อย่างแยบยล หีบหินเปิดออกเผยให้เห็น "คัมภีร์ฝึกตนลึกลับ (ผนึกธาตุ)" พร้อมแร่เงินดาราและหินวิญญาณ!'
                : 'ท่านคลี่คลายอักขระค่ายกลได้อย่างแยบยล หีบหินเปิดออกเผยให้เห็นแร่เงินดารา โอสถฟื้นฟู และหินวิญญาณจำนวนมาก!',
              stonesDelta: 18,
              addItemIds: needManual
                ? ['manual_sealed_cultivation', 'ore_star_silver']
                : ['ore_star_silver', 'pill_vitality_elixir'],
              fameDelta: 12,
              statsDelta: { wisdom: 1, luck: 1 },
            };
          }
          return {
            logText:
              'อักขระค่ายกลสะท้อนพลังเล็กน้อย แต่ท่านยังคว้าหินวิญญาณและเหล็กครามออกมาได้ทันท่วงที',
            healthDelta: -8,
            stonesDelta: 9,
            addItemIds: ['ore_azure_iron'],
          };
        },
      },
      {
        id: 'subdue_cave_guardian',
        label: 'ปราบอสูรเฝ้าถ้ำเพื่อชิงแก่นอสูร',
        hint: 'เน้นกายาและพลังปราณ',
        resolve: (state) => {
          if (state.stats.body >= 15 || state.realmIndex >= 2) {
            return {
              logText:
                'ท่านปราบอสูรศิลาในถ้ำลงได้สำเร็จ ได้รับแก่นอสูร หินวิญญาณ และเกียรติยศในยุทธภพ!',
              stonesDelta: 14,
              addItemIds: ['treasure_beast_core', 'herb_crimson_ginseng'],
              fameDelta: 15,
              statsDelta: { body: 2 },
            };
          }
          return {
            logText:
              'อสูรเฝ้าถ้ำแข็งแกร่งเกินคาด ท่านบาดเจ็บเล็กน้อยแต่เก็บสมุนไพรหน้าถ้ำถอยออกมาได้',
            healthDelta: -14,
            addItemIds: ['herb_spirit_grass', 'herb_moon_petal'],
            qiDelta: 35,
          };
        },
      },
      {
        id: 'absorb_crystal_vein',
        label: 'นั่งดูดซับปราณจากผลึกถ้ำอย่างสงบ',
        resolve: () => ({
          logText:
            'ท่านไม่โลภในสมบัติ เพียงอาศัยปราณบริสุทธิ์จากผลึกถ้ำโคจรลมปราณจนจิตใจแจ่มใส',
          qiDelta: 85,
          healthDelta: 10,
          statsDelta: { mind: 2 },
        }),
      },
    ],
  },

  // 40. Demonic Path: Ambush & Plunder Cave Treasure (Choice)
  {
    id: 'evt_demonic_treasure_plunder',
    title: 'แย่งชิงสมบัติหน้าถ้ำอสูร',
    category: 'วิถีมาร',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 6,
    isDemonic: true,
    requiresCultivator: true,
    preferredLifestyles: ['demonic_cultivation'],
    description:
      'กลุ่มศิษย์สำนักธรรมะกำลังบาดเจ็บหลังเปิดหีบสมบัติหน้าถ้ำอสูร แรงกระตุ้นจากปราณมารในกายเรียกร้องให้ท่านฉวยโอกาสชิงสมบัติมาเป็นของตน!',
    choices: [
      {
        id: 'plunder_force',
        label: 'ปลดปล่อยไอสังหาร ชิงสมบัติและปราณมาทั้งหมด',
        resolve: (state) => {
          const power = state.stats.body + state.stats.mind + state.realmIndex * 5;
          if (power >= 20 || state.cultivationPath === 'demonic') {
            return {
              logText:
                'ท่านโจมตีฉับพลันจนฝ่ายตรงข้ามแตกพ่าย ชิงหินวิญญาณและโอสถล้ำค่ามาได้มหาศาล แต่จิตสังหารทำให้ความดีลดฮวบและชื่อเสียงทางธรรมมัวหมอง',
              setPath: 'demonic',
              karmaDelta: -32,
              fameDelta: -18,
              stonesDelta: 28,
              qiDelta: 180,
              addItemIds: ['pill_foundation_dew'],
              statsDelta: { body: 2, mind: 1 },
            };
          }
          return {
            logText:
              'อีกฝ่ายสู้ยิบตาจนท่านได้รับบาดเจ็บ แม้คว้าหินวิญญาณติดมือมาได้แต่ก็ถูกตราหน้าว่าเป็นมารร้าย',
            setPath: 'demonic',
            karmaDelta: -20,
            fameDelta: -14,
            healthDelta: -20,
            stonesDelta: 12,
          };
        },
      },
      {
        id: 'extort_quietly',
        label: 'ข่มขู่เรียกค่าคุ้มครองแล้วปล่อยตัวไป',
        resolve: () => ({
          logText:
            'ศิษย์สำนักธรรมะจำใจมอบตำลึงและหินวิญญาณเพื่อเอาชีวิตรอด ชื่อเสียงทางธรรมของท่านเสื่อมลงอีกขั้น',
          setPath: 'demonic',
          karmaDelta: -15,
          fameDelta: -8,
          silverDelta: 160,
          stonesDelta: 10,
        }),
      },
      {
        id: 'spare_orthodox',
        label: 'ระงับจิตมารและถอยออกมาเงียบๆ',
        resolve: () => ({
          logText:
            'ท่านฝืนข่มไอสังหารและเดินจากมา ช่วยรักษาร่องรอยคุณธรรมในใจเอาไว้ได้บ้าง',
          karmaDelta: 6,
          statsDelta: { mind: 2 },
        }),
      },
    ],
  },

  // 41. Demonic Path: Dark Star Sect Scheming (Choice)
  {
    id: 'evt_demonic_sect_scheme',
    title: 'เล่ห์เหลี่ยมสำนักมารดาราทมิฬ',
    category: 'วิถีมาร',
    rarity: 'rare',
    sceneVisual: 'ruins',
    weight: 6,
    isDemonic: true,
    requiresCultivator: true,
    preferredLifestyles: ['demonic_cultivation'],
    description:
      'ทูตลับจากสำนักมารดาราทมิฬยื่นข้อเสนอให้ท่านวางยาพิษในบ่อน้ำวิญญาณของคู่แข่ง เพื่อแลกกับแก่นโลหิตเร่งปราณและหินวิญญาณจำนวนมาก',
    choices: [
      {
        id: 'accept_scheme',
        label: 'สมคบคิดลอบวางพิษเพื่อชิงแก่นปราณเข้มข้น',
        resolve: () => ({
          logText:
            'แผนการชั่วร้ายลุล่วงอย่างไร้ร่องรอย ท่านกลืนกินแก่นอสูรและปราณเข้มข้นจนเส้นชีพจรพลุ่งพล่าน แต่บาปกรรมทวีความรุนแรงขึ้นมาก',
          setPath: 'demonic',
          karmaDelta: -40,
          fameDelta: -22,
          qiDelta: 260,
          stonesDelta: 22,
          addItemIds: ['treasure_beast_core'],
          statsDelta: { wisdom: 3 },
        }),
      },
      {
        id: 'double_cross_envoy',
        label: 'ซ้อนแผนสังหารทูตมารแล้วชิงของกำนัลแทน',
        resolve: (state) => {
          if (state.stats.mind + state.stats.wisdom >= 24) {
            return {
              logText:
                'ในวิถีมารไร้สัจจะ! ท่านชิงลงมือก่อนอย่างเลือดเย็น กวาดทรัพย์สินของทูตมารมาทั้งหมด',
              setPath: 'demonic',
              karmaDelta: -25,
              fameDelta: -10,
              stonesDelta: 30,
              silverDelta: 180,
              statsDelta: { mind: 3 },
            };
          }
          return {
            logText:
              'ทูตมารไหวตัวทันและฟาดฝ่ามือพิษใส่ท่านก่อนหลบหนี ท่านบอบช้ำไม่น้อยแต่ก็ได้ปราณมารมาบางส่วน',
            setPath: 'demonic',
            karmaDelta: -18,
            healthDelta: -22,
            qiDelta: 110,
          };
        },
      },
    ],
  },

  // 42. Demonic Path: Inner Demon Abyss Trial (Choice)
  {
    id: 'evt_demonic_mind_abyss',
    title: 'บททดสอบจิตมารในห้วงอเวจี',
    category: 'บททดสอบจิตมาร',
    rarity: 'rare',
    sceneVisual: 'pavilion',
    weight: 7,
    isDemonic: true,
    requiresCultivator: true,
    preferredLifestyles: ['demonic_cultivation'],
    description:
      'ระหว่างเดินปราณสายมาร คลื่นอารมณ์โทสะและโลภะปะทุรุนแรงดุจพายุโลหิต หากกลืนกินมันได้พลังจะก้าวกระโดด แต่หากพลาดพลั้งอาจถูกจิตมารกลืนกิน!',
    choices: [
      {
        id: 'devour_inner_demon',
        label: 'เปิดจุดตันเถียนกลืนกินจิตมารเป็นพลังของตน',
        resolve: (state) => {
          if (state.stats.mind >= 16 || state.karma <= -30) {
            return {
              logText:
                'เสียงคำรามก้องในห้วงจิต! ท่านหลอมรวมจิตมารเป็นปราณทมิฬบริสุทธิ์ ความเร็วการฝึกตนพุ่งสูงขึ้นอย่างน่าสะพรึงกลัว',
              setPath: 'demonic',
              karmaDelta: -28,
              qiDelta: 290,
              statsDelta: { mind: 4, body: 2 },
            };
          }
          return {
            logText:
              'จิตมารกัดกร่อนเส้นลมปราณอย่างหนัก ท่านกระอักเลือดและสูญเสียอายุขัยเล็กน้อยแต่ยังสะสมปราณมารได้ส่วนหนึ่ง',
            setPath: 'demonic',
            karmaDelta: -22,
            healthDelta: -28,
            lifespanDelta: -1,
            qiDelta: 150,
          };
        },
      },
      {
        id: 'seal_demon_surge',
        label: 'ค่อยๆ ระบายไอสังหารออกเพื่อรักษาสภาพจิตใจ',
        resolve: () => ({
          logText:
            'ท่านไม่ฝืนเร่งร้อน ระบายปราณแปรปรวนออกช้าๆ ทำให้รอดพ้นภัยธาตุไฟเข้าแทรกได้หวุดหวิด',
          healthDelta: -6,
          qiDelta: 90,
          statsDelta: { mind: 2 },
        }),
      },
    ],
  },

  // 43. Demonic Path: Hunting Cultivators for Qi (Choice)
  {
    id: 'evt_demonic_hunt_cultivator',
    title: 'ล่าผู้ฝึกตนเพื่อสูบชิงปราณ',
    category: 'วิถีมาร',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 6,
    isDemonic: true,
    requiresCultivator: true,
    preferredLifestyles: ['demonic_cultivation'],
    description:
      'กลางป่ามืดมน ท่านพบนักพรตพเนจรผู้มีตบะสูงส่งกำลังบาดเจ็บจากการสู้กับอสูร นี่คือเหยื่ออันโอชะสำหรับวิชาดูดกลืนปราณสายมาร!',
    choices: [
      {
        id: 'drain_cultivator_qi',
        label: 'ใช้วิชามารสูบชิงปราณและทรัพย์สินทั้งหมด',
        resolve: () => ({
          logText:
            'ปราณอันบริสุทธิ์ถูกสูบกลืนเข้ามาอย่างบ้าคลั่ง! พลังของท่านทะยานขึ้นอย่างรวดเร็ว แลกกับการถูกตราหน้าในยุทธภพว่าอำมหิตไร้ปรานี',
          setPath: 'demonic',
          karmaDelta: -45,
          fameDelta: -25,
          qiDelta: 340,
          stonesDelta: 20,
          silverDelta: 140,
          statsDelta: { body: 2, mind: 2 },
        }),
      },
      {
        id: 'rob_stones_only',
        label: 'ชิงเพียงหินวิญญาณและปล่อยให้หนีรอดไป',
        resolve: () => ({
          logText:
            'ท่านปล้นชิงหินวิญญาณและตำลึงมาเพียงเท่านั้น เพื่อไม่ให้คลื่นปราณแปรปรวนมากเกินไป',
          setPath: 'demonic',
          karmaDelta: -18,
          fameDelta: -10,
          stonesDelta: 16,
          silverDelta: 90,
        }),
      },
    ],
  },

  // 44. Demonic Path: Ancient Blood Altar (Choice, Legendary)
  {
    id: 'evt_demonic_blood_altar',
    title: 'แท่นบูชาคัมภีร์โลหิตบรรพกาล',
    category: 'วิถีมาร',
    rarity: 'legendary',
    sceneVisual: 'ruins',
    weight: 4,
    isDemonic: true,
    requiresCultivator: true,
    preferredLifestyles: ['demonic_cultivation'],
    description:
      'ใต้ซากอารามต้องห้าม มีแท่นศิลาสีดำอาบด้วยโลหิตเรืองแสง จารึกวิชา "กลืนวิญญาณเก้าภพ" ที่ช่วยเร่งปราณเหนือจินตนาการ',
    choices: [
      {
        id: 'sacrifice_for_power',
        label: 'กรีดเลือดบูชาแท่นศิลาเพื่อดูดซับแก่นวิชามาร',
        resolve: () => ({
          logText:
            'แสงสีเลือดพวยพุ่งเข้าสู่กระดูกสันหลัง! ท่านซึมซับพลังมารบรรพกาลมหาศาล แต่ความดีลดต่ำลงจนฟ้าดินจับตามอง',
          setPath: 'demonic',
          karmaDelta: -50,
          fameDelta: -25,
          healthDelta: -24,
          qiDelta: 450,
          statsDelta: { body: 4, mind: 5 },
          addItemIds: ['herb_crimson_ginseng'],
        }),
      },
      {
        id: 'take_blood_stones',
        label: 'เก็บผลึกโลหิตวิญญาณรอบแท่นบูชาแล้วถอยออก',
        resolve: () => ({
          logText:
            'ท่านเก็บผลึกหินวิญญาณที่แปดเปื้อนไออสูรมามากมายโดยไม่ยอมเสียเลือดเนื้อ',
          setPath: 'demonic',
          karmaDelta: -12,
          stonesDelta: 32,
          qiDelta: 120,
        }),
      },
    ],
  },

  // 45. Demonic Auto: Demonic Qi Backlash (Auto)
  {
    id: 'evt_demonic_qi_deviation',
    title: 'ปราณมารคลุ้มคลั่งแทรกแซงชีพจร',
    category: 'ภัยวิชามาร',
    rarity: 'uncommon',
    sceneVisual: 'pavilion',
    weight: 7,
    isDemonic: true,
    requiresCultivator: true,
    preferredLifestyles: ['demonic_cultivation'],
    description:
      'ปราณทมิฬที่สะสมมากเกินไปเกิดปั่นป่วนในเส้นลมปราณ ไอเลือดพุ่งย้อนกลับขึ้นลำคอ!',
    autoOutcome: (state) => {
      const severe = state.karma < -60;
      return {
        logText: severe
          ? 'ความมืดมิดในจิตใจทำให้ปราณมารอาละวาดรุนแรง ท่านกระอักเลือดบาดเจ็บสาหัส แต่ปราณที่เหลือกลับหลอมแน่นขึ้น!'
          : 'ท่านรีบกดจุดสยบไอปราณคลุ้มคลั่ง แม้บาดเจ็บเล็กน้อยแต่ได้พลังปราณมารที่เข้มข้นขึ้น',
        healthDelta: severe ? -26 : -14,
        qiDelta: severe ? 190 : 110,
        karmaDelta: -12,
        fameDelta: -6,
        statsDelta: { body: 1 },
      };
    },
  },

  // 46. Demonic Auto: Blood Moon Resonance (Auto)
  {
    id: 'evt_demonic_blood_moon',
    title: 'จันทราโลหิตสะท้อนปราณมาร',
    category: 'วิถีมาร',
    rarity: 'rare',
    sceneVisual: 'pavilion',
    weight: 6,
    isDemonic: true,
    requiresCultivator: true,
    preferredLifestyles: ['demonic_cultivation'],
    description:
      'ค่ำคืนพระจันทร์สีชาด ไออสูรจากทั่วสารทิศหลั่งไหลเข้ามาเสริมกำลังให้ผู้ฝึกวิชามารเป็นทวีคูณ!',
    autoOutcome: () => ({
      logText:
        'ท่านเปิดจุดชีพจรรับแสงจันทราสีเลือด ปราณพลังพุ่งทะยานอย่างบ้าคลั่ง ขณะที่สายตาคนในยุทธภพยิ่งหวาดกลัวท่าน',
      setPath: 'demonic',
      qiDelta: 240,
      karmaDelta: -20,
      fameDelta: -12,
      statsDelta: { mind: 3, body: 2 },
    }),
  },

  // 47. MANDATORY MILESTONE: Age 1 Zhuazhou Ceremony (พิธีจับสิ่งของวันครบขวบ)
  {
    id: 'evt_milestone_age_1',
    title: 'พิธีจับสิ่งของวันครบขวบ',
    category: 'พิธีวันครบขวบ',
    rarity: 'rare',
    sceneVisual: 'town',
    weight: 0,
    onceOnly: true,
    description:
      'วันครบอายุ 1 ขวบ ผู้ใหญ่ในครอบครัววางสิ่งของห้าอย่างไว้ตรงหน้าเพื่อให้ทารกน้อยคลานเข้าไปคว้าตามวาสนาและอุปนิสัยแต่กำเนิด เด็กน้อยจะคว้าสิ่งใด?',
    choices: [
      {
        id: 'zhuazhou_sword',
        label: 'คว้า "ดาบไม้"',
        hint: '+3 กายา · +5 ทะเยอทะยาน · แนวโน้มช่วงวัยถัดไป: ฝึกร่างกาย',
        resolve: () => ({
          logText:
            'เจ้าตัวน้อยคลานตรงไปคว้า "ดาบไม้" ไว้แน่นไม่ยอมปล่อย! แววตาเปี่ยมความมุ่งมั่นและแข็งแกร่งเกินวัย ครอบครัวเชื่อว่าวันหน้าต้องเติบโตเป็นจอมยุทธ์ผู้กล้าหาญ',
          statsDelta: { body: 3 },
          personalityDelta: { ambitious: 5 },
          grabFocus: 'body',
        }),
      },
      {
        id: 'zhuazhou_book',
        label: 'คว้า "ตำรา"',
        hint: '+3 ปัญญา · +5 ขยัน · +15 คะแนนความรู้ · แนวโน้มช่วงวัยถัดไป: ศึกษาเล่าเรียน',
        resolve: () => ({
          logText:
            'เด็กน้อยเปิดพลิกหน้า "ตำรา" เก่าอย่างสนอกสนใจราวกับเข้าใจตัวอักษรมาแต่ชาติก่อน ญาติผู้ใหญ่ต่างปลื้มปีติว่าจะได้เป็นยอดบัณฑิต!',
          statsDelta: { wisdom: 3 },
          studyScoreDelta: 15,
          personalityDelta: { diligent: 5 },
          grabFocus: 'study',
        }),
      },
      {
        id: 'zhuazhou_abacus',
        label: 'คว้า "ลูกคิด"',
        hint: '+2 โชคลาภ · +3 ทะเยอทะยาน · +35 ตำลึง · แนวโน้มช่วงวัยถัดไป: หาเงินสร้างฐานะ',
        resolve: () => ({
          logText:
            'นิ้วเล็กๆ ดีดลูกปัดบน "ลูกคิด" ดังกริ๊กๆ อย่างคล่องแคล่ว ผู้เฒ่าหัวเราะชอบใจพร้อมมอบเงินขวัญถุงรับขวัญเศรษฐีน้อยแห่งหมู่บ้าน!',
          statsDelta: { luck: 2 },
          silverDelta: 35,
          personalityDelta: { ambitious: 3 },
          grabFocus: 'wealth',
        }),
      },
      {
        id: 'zhuazhou_talisman',
        label: 'คว้า "ยันต์"',
        hint: '+3 จิตใจ · +1 โชคลาภ · แนวโน้มช่วงวัยถัดไป: ฝึกจิตสมาธิ',
        resolve: () => ({
          logText:
            'เด็กน้อยหยิบ "ยันต์" กระดาษเหลืองขึ้นมาจ้องมองอย่างสงบนิ่ง ผิดวิสัยทารกทั่วไป แววตาใสกระจ่างดุจผู้มีวาสนากับวิถีแห่งเต๋า',
          statsDelta: { mind: 3, luck: 1 },
          grabFocus: 'mind',
        }),
      },
      {
        id: 'zhuazhou_toy',
        label: 'คว้า "ของเล่น"',
        hint: '+3 เสน่ห์ · -5 ขยัน (รักอิสระ) · แนวโน้มช่วงวัยถัดไป: ผูกมิตรพบปะผู้คน',
        resolve: () => ({
          logText:
            'เด็กน้อยคว้า "ของเล่น" มาหัวเราะร่าเริงและส่งยิ้มให้ทุกคนในห้อง เป็นที่รักใคร่เอ็นดูของคนทั้งเรือน แม้อาจจะซุกซนรักสนุกสักหน่อย',
          statsDelta: { charm: 3 },
          personalityDelta: { diligent: -5 },
          grabFocus: 'social',
        }),
      },
    ],
  },

  // 48. MANDATORY MILESTONE: Age 15 Spirit Root Inspection
  {
    id: 'evt_milestone_age_15_root',
    title: 'พิธีตรวจสอบรากปราณ (อายุ 15 ปี)',
    category: 'ตรวจสอบรากปราณ',
    rarity: 'legendary',
    sceneVisual: 'elder',
    weight: 0,
    onceOnly: true,
    description:
      'เมื่อย่างเข้าสู่วัย 15 ปี ผู้อาวุโสพเนจรได้นำ "ศิลาทดสอบรากปราณ" มาตั้งกลางลานหมู่บ้าน เพื่อค้นหาผู้มีวาสนาในหมู่มวลมนุษย์ (รากปราณเป็นของหายากยิ่ง และยิ่งมีจำนวนธาตุน้อยเท่าไร ยิ่งดูดซับปราณได้เร็วมากเท่านั้น!)',
    choices: [
      {
        id: 'touch_spirit_stone_direct',
        label: 'วางมือลงบนศิลาทดสอบรากปราณ',
        hint: 'ตรวจสอบวาสนาการมีรากปราณและจำนวนธาตุประจำตัว',
        resolve: () => ({
          logText: 'ท่านวางฝ่ามือลงบนศิลาเย็นเยียบ แสงสีต่างๆ กำลังตอบสนองต่อสายเลือดของท่าน...',
          inspectSpiritRoot: true,
        }),
      },
      {
        id: 'touch_spirit_stone_calm',
        label: 'สูดลมหายใจสงบจิตใจก่อนสัมผัสศิลา',
        hint: '+2 จิตใจ และตรวจสอบรากปราณ',
        resolve: () => ({
          logText: 'ท่านตั้งสมาธิสงบนิ่งก่อนทาบฝ่ามือลงบนศิลาทดสอบรากปราณอย่างมั่นคง...',
          inspectSpiritRoot: true,
          statsDelta: { mind: 2 },
        }),
      },
    ],
  },

  // 49. MANDATORY MILESTONE: Age 15 Life Crossroads — Imperial Exam OR Merchant Career
  {
    id: 'evt_milestone_age_15_exam',
    title: 'ทางแยกชีวิตวัย 15 ปี · สอบขุนนาง หรือ เปิดเส้นทางพ่อค้า',
    category: 'ทางแยกชีวิต',
    rarity: 'rare',
    sceneVisual: 'exam_hall',
    weight: 0,
    onceOnly: true,
    description:
      'เมื่อย่างเข้าสู่วัย 15 ปี เส้นทางชีวิตสายปุถุชนเปิดกว้างตรงหน้า! ท่านสามารถลงสนามสอบคัดเลือกขุนนางระดับต้น (วุฒิซิ่วไฉ) เพื่อรับราชการแผ่นดิน หรือปฏิเสธการสอบขุนนางแล้วก้าวสู่ "เส้นทางพ่อค้า" เดินคาราวานค้าขาย เก็บหอมรอมริบตำลึง และเข้าร่วมมหกรรมประมูลตามหัวเมืองต่างๆ',
    choices: [
      {
        id: 'take_imperial_exam',
        label: 'เข้าสอบคัดเลือกขุนนาง วุฒิซิ่วไฉ (ต้องใช้ปัญญาและคะแนนเรียนสูง)',
        hint: 'หากไม่ผ่าน สามารถฝึกปัญญาแล้วเข้าสอบใหม่ หรือหันไปเป็นพ่อค้าภายหลังได้',
        requirement: { requireNonCultivator: true },
        resolve: (state) => {
          if (state.cultivationUnlocked && !state.dualPathGranted) {
            return {
              logText:
                'ผู้คุมสอบตรวจพบไอปราณผู้ฝึกตนในกายท่าน กฎมณเฑียรบาลระบุชัดว่า "ผู้เป็นเซียนแล้วไม่อาจรับราชการขุนนางได้" ท่านจึงถูกปฏิเสธสิทธิ์',
            };
          }
          const score =
            state.stats.wisdom * 2.2 +
            state.studyScore * 0.9 +
            Math.floor(state.stats.luck * 0.4) +
            Math.floor(Math.random() * 12);
          if (state.stats.wisdom >= 18 && score >= 76) {
            return {
              logText:
                'ประกาศรายชื่อบัณฑิต! บทความการปกครองของท่านโดดเด่นเป็นที่ต้องตาเจ้ากรม ท่านสอบผ่าน "วุฒิซิ่วไฉ" ได้รับแต่งตั้งเป็น "ขุนนางขั้น 9 · เสมียนศาลมณฑล" และปลดล็อกฉายาบัณฑิตซิ่วไฉ!',
              setExamTier: 1,
              setOfficialRank: 9,
              officialMeritDelta: 25,
              fameDelta: 25,
              silverDelta: 50,
              statsDelta: { wisdom: 2, charm: 2 },
            };
          }
          return {
            logText:
              'ข้อสอบขุนนางเข้มงวดยิ่งนัก (ต้องอาศัยปัญญา 18+ และคะแนนตั้งใจเรียนที่เพียงพอ) รอบนี้ท่านยังไม่ติดอันดับ แต่สามารถฝึกอ่านตำรา ณ สำนักศึกษาไผ่เขียว แล้วเข้าสอบวุฒิซิ่วไฉใหม่ หรือเปิดเส้นทางพ่อค้าได้จากหน้าวิถีชีวิต!',
            statsDelta: { wisdom: 2 },
            studyScoreDelta: 8,
            silverDelta: 10,
          };
        },
      },
      {
        id: 'choose_merchant_path',
        label: 'ไม่เข้าสอบขุนนาง — เลือกเปิดเส้นทางพ่อค้า (วาณิชย์เดินคาราวาน)',
        hint: 'ปลดล็อกวิถีค้าขาย · รับลูกคิดหยกทองคำพันชั่ง · เปิดสิทธิ์เข้าเมืองหลวงและพบข่าวหอประมูลบ่อยขึ้น',
        recommendedBadge: 'สายพ่อค้า',
        resolve: () => ({
          logText:
            'ท่านวางพู่กันสอบราชการลงอย่างเด็ดเดี่ยว แล้วสะพายย่ามผ้าและลูกคิดหยกทองคำออกสู่ตลาด! เส้นทาง "พ่อค้าเร่ฝึกหัด" เปิดฉากขึ้นอย่างเต็มตัว พร้อมสิทธิ์เดินทางสู่เมืองหลวงดาราทองเพื่อสร้างเครือข่ายการค้า!',
          becomeMerchant: true,
          silverDelta: 40,
          fameDelta: 10,
          statsDelta: { charm: 3, wisdom: 2, luck: 2 },
          addItemIds: ['weapon_merchant_abacus'],
        }),
      },
      {
        id: 'skip_imperial_exam',
        label: 'ขอใช้ชีวิตอิสระและศึกษาตำราเพิ่มเติมก่อน',
        hint: '+2 โชคลาภ · +6 คะแนนความรู้ (เลือกสอบขุนนางหรือเป็นพ่อค้าภายหลังได้)',
        resolve: () => ({
          logText:
            'ท่านตัดสินใจยังไม่ผูกมัดตนเองกับทั้งราชสำนักและหอการค้าในวันนี้ เลือกท่องตลาดและสั่งสมความรู้เผื่อวันหน้า',
          statsDelta: { luck: 2, charm: 1 },
          studyScoreDelta: 6,
          silverDelta: 16,
        }),
      },
    ],
  },

  // 50. Treasure / Manual Discovery: Ancient Cave Scroll (Choice)
  {
    id: 'evt_ruins_sealed_manual',
    title: 'ม้วนคัมภีร์ผนึกโบราณในโพรงหิน',
    category: 'ล่าสมบัติคัมภีร์',
    rarity: 'rare',
    sceneVisual: 'ruins',
    weight: 10,
    minAgeYears: 15,
    isTreasureManualEvent: true,
    description:
      'ระหว่างออกสำรวจซอกผาและซากศาลเจ้าร้าง ท่านสังเกตเห็นกล่องหยกเปื้อนฝุ่นซ่อนอยู่หลังแผ่นหินสลักอักขระโบราณ ภายในบรรจุ "คัมภีร์ฝึกตนลึกลับ" ที่ยังถูกผนึกธาตุไว้!',
    choices: [
      {
        id: 'claim_sealed_manual',
        label: 'ปลดสลักหินหยิบ "คัมภีร์ฝึกตนลึกลับ" มาเก็บไว้',
        hint: 'นำไปเปิดผนึกสุ่มธาตุในกระเป๋าเพื่อเริ่มฝึกปราณ',
        resolve: () => ({
          logText:
            'ท่านเก็บ "คัมภีร์ฝึกตนลึกลับ (ผนึกธาตุ)" ลงกระเป๋าได้สำเร็จ! สามารถกดเปิดผนึกสุ่มธาตุวิชาได้จากหน้าต่างกระเป๋าหรือหน้าวิถีฝึกตน',
          addItemIds: ['manual_sealed_cultivation'],
          statsDelta: { luck: 1 },
          fameDelta: 5,
        }),
      },
      {
        id: 'search_side_chamber',
        label: 'ค้นหาห้องลับด้านข้างเพิ่มเติมด้วย',
        hint: 'อาจพบตำราดูชะตาหรือหินวิญญาณ',
        resolve: (state) => {
          if (state.stats.luck >= 14 || Math.random() < 0.45) {
            return {
              logText:
                'โชคเข้าข้าง! นอกจากคัมภีร์ฝึกตนลึกลับแล้ว ท่านยังพบคัมภีร์เนตรหยั่งชะตาดาราและหินวิญญาณอีกจำนวนหนึ่ง',
              addItemIds: ['manual_sealed_cultivation', 'manual_fate_reading'],
              stonesDelta: 12,
            };
          }
          return {
            logText:
              'กับดักฝุ่นหินถล่มลงมาเล็กน้อย แต่ท่านคว้าม้วนคัมภีร์ฝึกตนลึกลับติดมือออกมาได้ทันเวลา',
            addItemIds: ['manual_sealed_cultivation'],
            healthDelta: -8,
          };
        },
      },
    ],
  },

  // 51. Treasure / Manual Discovery: Wandering Peddler Secret Scroll (Choice)
  {
    id: 'evt_peddler_mystery_manual',
    title: 'แผงลอยนักพรตขายตำราเก่า',
    category: 'ล่าสมบัติคัมภีร์',
    rarity: 'rare',
    sceneVisual: 'town',
    weight: 8,
    minAgeYears: 15,
    isTreasureManualEvent: true,
    description:
      'ชายชราตาบอดข้างหนึ่งปูผ้าขายตำราเก่าคร่ำคร่าอยู่ที่หัวมุมถนน ในกองตำราเหล่านั้นมีม้วนคัมภีร์ผนึกคลื่นปราณแปลกประหลาดซุกซ่อนอยู่',
    choices: [
      {
        id: 'buy_sealed_manual_silver',
        label: 'ขอซื้อคัมภีร์ฝึกตนลึกลับ (ใช้ 60 ตำลึง)',
        hint: 'ใช้ 60 ตำลึง (ราคาประหยัด)',
        requirement: { minSilver: 60 },
        resolve: () => ({
          logText:
            'ท่านจ่ายตำลึงซื้อม้วนคัมภีร์มาโดยไม่ลังเล ชายชรายิ้มอย่างมีเลศนัยก่อนเดินลับหายไปในฝูงชน',
          silverDelta: -60,
          addItemIds: ['manual_sealed_cultivation'],
        }),
      },
      {
        id: 'bargain_fate_scroll',
        label: 'เจรจาขอแลกคัมภีร์เนตรหยั่งชะตาดารา (ใช้ 80 ตำลึง)',
        hint: 'ใช้อ่านชะตาและเปิดเผยอายุขัยที่แท้จริง',
        requirement: { minSilver: 80 },
        resolve: () => ({
          logText:
            'ท่านซื้อ "คัมภีร์เนตรหยั่งชะตาดารา" มาครอบครอง เพียงเปิดอ่านก็อาจมองเห็นปีสิ้นอายุขัยของตนได้!',
          silverDelta: -80,
          addItemIds: ['manual_fate_reading'],
        }),
      },
      {
        id: 'help_peddler_instead',
        label: 'ช่วยเก็บแผงลอยและแบ่งปันน้ำดื่มให้ชายชรา',
        resolve: (state) => {
          if (!state.hasCultivationManual) {
            return {
              logText:
                'ชายชราซาบซึ้งในน้ำใจของท่าน จึงยื่น "คัมภีร์ฝึกตนลึกลับ (ผนึกธาตุ)" ให้เป็นของขวัญตอบแทน!',
              addItemIds: ['manual_sealed_cultivation'],
              statsDelta: { charm: 2, luck: 2 },
            };
          }
          return {
            logText: 'ชายชราอวยพรให้ท่านแคล้วคลาดปลอดภัยและมอบตำลึงตอบแทนเล็กน้อย',
            silverDelta: 25,
            statsDelta: { charm: 1 },
          };
        },
      },
    ],
  },

  // 52. Official Court Event: Flood Relief Inspection (Choice)
  {
    id: 'evt_official_flood_relief',
    title: 'ราชโองการตรวจการณ์อุทกภัยมณฑลใต้',
    category: 'ราชสำนัก',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 9,
    requiresOfficial: true,
    description:
      'แม่น้ำสายหลักเอ่อท่วมไร่นาชาวบ้าน ราชสำนักส่งท่านไปควบคุมการแจกจ่ายเสบียง ท่านพบขุนนางท้องถิ่นกำลังยักยอกข้าวสารส่วนหนึ่งไว้!',
    choices: [
      {
        id: 'expose_corrupt_official',
        label: 'ยึดข้าวสารคืนทั้งหมดและส่งฎีกาฟ้องร้องต่อราชสำนัก',
        resolve: (state) => {
          if (state.stats.wisdom + state.stats.mind >= 20) {
            return {
              logText:
                'หลักฐานแน่นหนาจนคนผิดดิ้นไม่หลุด! ชาวบ้านแซ่ซ้องสรรเสริญ และราชสำนักบันทึกความดีชอบให้ท่านอย่างงาม',
              officialMeritDelta: 55,
              fameDelta: 25,
              karmaDelta: 15,
              silverDelta: 60,
              statsDelta: { mind: 2 },
            };
          }
          return {
            logText:
              'ฝ่ายตรงข้ามเล่นตุกติกตอบโต้จนท่านเหน็ดเหนื่อย แต่ท่านยังกู้ข้าวสารคืนแจกชาวบ้านได้สำเร็จ',
            officialMeritDelta: 35,
            fameDelta: 12,
            healthDelta: -8,
          };
        },
      },
      {
        id: 'quietly_fund_relief',
        label: 'ใช้เงินส่วนตัวสมทบแจกจ่ายเพื่อให้ทันการก่อนรายงานลับ',
        requirement: { minSilver: 50 },
        resolve: () => ({
          logText:
            'ราษฎรรอดพ้นความอดอยากทันเวลา ความมีเมตตาและรอบคอบของท่านได้รับคำชมเชยจากผู้ตรวจการหลวง',
          silverDelta: -50,
          officialMeritDelta: 45,
          fameDelta: 20,
          statsDelta: { charm: 3 },
        }),
      },
    ],
  },

  // 53. Official Court Event: Imperial Banquet Debate (Choice)
  {
    id: 'evt_official_court_debate',
    title: 'โต้วาทีนโยบายหน้าพระที่นั่ง',
    category: 'ราชสำนัก',
    rarity: 'rare',
    sceneVisual: 'pavilion',
    weight: 8,
    requiresOfficial: true,
    description:
      'ในงานเลี้ยงขุนนางประจำฤดูใบไม้ร่วง เหล่าขุนนางฝ่ายบู๊และฝ่ายบุ๋นถกเถียงเรื่องการจัดเก็บภาษีและบำรุงกองทัพ จักรพรรดิหันมาถามความเห็นจากท่าน',
    choices: [
      {
        id: 'propose_balanced_reform',
        label: 'เสนอแผนลดภาษีเกษตรกรและปฏิรูปการค้า',
        resolve: (state) => {
          if (state.stats.wisdom >= 18) {
            return {
              logText:
                'พระพักตร์ขององค์จักรพรรดิเปี่ยมด้วยความพึงพอใจ ทรงประทานรางวัลทองเงินและความดีชอบขั้นสูง!',
              officialMeritDelta: 70,
              silverDelta: 140,
              fameDelta: 30,
              statsDelta: { wisdom: 3, charm: 2 },
            };
          }
          return {
            logText:
              'ข้อเสนอของท่านแม้ยังไม่สมบูรณ์นัก แต่แสดงความกล้าหาญและภักดี จึงได้รับรางวัลปลอบใจและคะแนนความดีชอบ',
            officialMeritDelta: 30,
            silverDelta: 50,
            statsDelta: { wisdom: 1 },
          };
        },
      },
      {
        id: 'listen_and_network',
        label: 'ประสานไมตรีและฟังความคิดเห็นของขุนนางผู้ใหญ่',
        resolve: () => ({
          logText:
            'ท่านวางตัวสุภาพนอบน้อม ได้รับความเอ็นดูจากขุนนางอาวุโสและเพิ่มสายสัมพันธ์ในราชสำนัก',
          officialMeritDelta: 28,
          statsDelta: { charm: 3 },
          fameDelta: 12,
        }),
      },
    ],
  },

  // 54. Official Auto Event: Imperial Inspection Bonus (Auto)
  {
    id: 'evt_official_merit_praise',
    title: 'ราชสำนักประกาศชมเชยผลงานขุนนาง',
    description: 'ผลงานการว่าราชการบ้านเมืองโดดเด่นจนได้รับคำชมเชยจากราชสำนัก',
    category: 'ราชสำนัก',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 8,
    requiresOfficial: true,
    autoOutcome: () => ({
      logText:
        'การบริหารจัดการบ้านเมืองและงานเอกสารของท่านโปร่งใสไร้ที่ติ กรมขุนนางจึงมอบรางวัลเงินเดือนพิเศษและบันทึกความดีชอบให้!',
      officialMeritDelta: 35,
      silverDelta: 75,
      fameDelta: 12,
      statsDelta: { wisdom: 1 },
    }),
  },

  // 55. FIRE + DEMONIC PERSECUTION: Righteous Sect Crimson Purgers (Choice)
  {
    id: 'evt_fire_demonic_hunt_purgers',
    title: 'หน่วยล่ามารแห่งธรรมะล้อมสังหาร (เพลิงมารต้องสาป)',
    category: 'ภัยวิถีมารธาตุไฟ',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 10,
    isDemonic: true,
    isFireDemonicHunt: true,
    requiresCultivator: true,
    description:
      'กลิ่นอาย "อัคคีวิถีมาร" ในกายท่านแผ่ซ่านจนหน่วยพิทักษ์ธรรมะจากสำนักใหญ่ตรวจจับได้! ยอดฝีมือฝ่ายธรรมะนับสิบคนตั้งค่ายกลล้อมท่านไว้พร้อมตะโกนก้องว่า "ผู้ฝึกเพลิงมารจงรับทัณฑ์!"',
    choices: [
      {
        id: 'burn_through_encirclement',
        label: 'จุดเพลิงมารผลาญฟ้าฝ่าวงล้อมสังหาร (เสี่ยงสูง)',
        resolve: (state) => {
          const power = state.stats.body + state.stats.mind + state.realmIndex * 6;
          if (power >= 28 || state.karma <= -55) {
            return {
              logText:
                'เปลวเพลิงมารสีชาดระเบิดแหวกค่ายกลฝ่ายธรรมะจนกระเจิง! ท่านสังหารหัวหน้าหน่วยล่าและชิงหินวิญญาณมาได้ แต่ค่าหัวและชื่อเสียงทางธรรมยิ่งดำดิ่ง',
              setPath: 'demonic',
              karmaDelta: -25,
              fameDelta: -20,
              healthDelta: -18,
              qiDelta: 220,
              stonesDelta: 18,
            };
          }
          return {
            logText:
              'ค่ายกลฝ่ายธรรมะรุนแรงเกินต้าน! ท่านถูกปราณกระบี่เฉียดบาดเจ็บจึงรีบแหวกหมอกควันถอยออกมาตั้งหลักได้ทัน',
            healthDelta: -22,
            qiDelta: -40,
            fameDelta: -10,
          };
        },
      },
      {
        id: 'use_smoke_escape',
        label: 'ทุ่มหินวิญญาณจุดระเบิดควันถอยหนี',
        requirement: { minStones: 8 },
        resolve: () => ({
          logText:
            'ท่านสลายหินวิญญาณสร้างม่านควันเพลิงหนาทึบ อาศัยจังหวะชุลมุนหลบหนีการตามล่าของฝ่ายธรรมะมาได้หวุดหวิด',
          stonesDelta: -8,
          healthDelta: -6,
          fameDelta: -6,
        }),
      },
    ],
  },

  // 56. FIRE + DEMONIC PERSECUTION: Bounty Hunters Ambush (Choice)
  {
    id: 'evt_fire_demonic_hunt_bounty',
    title: 'ใบประกาศจับจอมมารอัคคีทั่วเจ็ดหัวเมือง',
    category: 'ภัยวิถีมารธาตุไฟ',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 9,
    isDemonic: true,
    isFireDemonicHunt: true,
    requiresCultivator: true,
    description:
      'ฝ่ายธรรมะติดประกาศจับท่านในฐานะ "ผู้ฝึกเพลิงมารอันตราย" นักล่าค่าหัวสามคนซุ่มโจมตีท่านกลางทางเปลี่ยวหวังนำศีรษะไปขึ้นเงินรางวัล!',
    choices: [
      {
        id: 'counter_ambush_hunters',
        label: 'ซ้อนกลดูดกลืนปราณนักล่าค่าหัว',
        resolve: (state) => {
          if (state.stats.mind + state.stats.body >= 24) {
            return {
              logText:
                'พวกมันประมาทเกินไป! ท่านใช้ปราณอัคคีมารเผาผลาญอาวุธของนักล่าทั้งสามและปล้นชิงทรัพย์สินมาทั้งหมด',
              setPath: 'demonic',
              karmaDelta: -18,
              fameDelta: -12,
              silverDelta: 130,
              stonesDelta: 14,
              qiDelta: 160,
            };
          }
          return {
            logText:
              'นักล่าค่าหัวประสานงานกันได้อย่างดีเยี่ยม ท่านบาดเจ็บจากการปะทะเล็กน้อยก่อนหนีหายเข้าไปในป่าลึก',
            healthDelta: -18,
            silverDelta: -25,
          };
        },
      },
      {
        id: 'bribe_informant',
        label: 'จ่ายตำลึงปิดปากและแยกย้ายทางใครทางมัน',
        requirement: { minSilver: 90 },
        resolve: () => ({
          logText:
            'เงินตราซื้อได้แม้กระทั่งความเงียบ นักล่าค่าหัวรับตำลึงแล้วแสร้งทำเป็นตามรอยไม่พบ',
          silverDelta: -90,
          fameDelta: -5,
        }),
      },
    ],
  },

  // 57. FIRE + DEMONIC PERSECUTION: Righteous Elder Strike (Auto)
  {
    id: 'evt_fire_demonic_hunt_elder_auto',
    title: 'ผู้อาวุโสฝ่ายธรรมะซุ่มฟาดปราณกระบี่สกัดเพลิงมาร',
    category: 'ภัยวิถีมารธาตุไฟ',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 8,
    isDemonic: true,
    isFireDemonicHunt: true,
    requiresCultivator: true,
    description:
      'รัศมีธาตุไฟสายมารดึงดูดยอดฝีมือฝ่ายธรรมะระดับสูงให้เข้ามาสกัดกั้นท่านกลางดึก!',
    autoOutcome: (state) => {
      const survivedWell = state.stats.mind + state.stats.luck >= 26;
      return {
        logText: survivedWell
          ? 'ปราณกระบี่บริสุทธิ์พุ่งเข้าใส่จากความมืด! แม้ท่านหลบหลีกจุดตายได้ทันแต่ก็ได้รับบาดเจ็บเล็กน้อย และรีบถอนตัวออกจากพื้นที่'
          : 'ปราณกระบี่ฝ่ายธรรมะเฉียดเข้ากลางไหล่! ความแค้นและไฟมารทำให้ปราณในกายปั่นป่วน ท่านบาดเจ็บพอควรแต่ไฟมารยิ่งลุกโชน',
        healthDelta: survivedWell ? -12 : -22,
        qiDelta: survivedWell ? 60 : 120,
        fameDelta: -12,
        karmaDelta: -8,
      };
    },
  },

  // 58. Bamboo Academy Expedition / Choice: Debate at the Bamboo Pavilion
  {
    id: 'evt_bamboo_academy_debate',
    title: 'อภิปรายตำราและนิติศาสตร์ ณ ศาลาไผ่เขียว',
    category: 'สำนักศึกษา',
    rarity: 'rare',
    sceneVisual: 'exam_hall',
    weight: 10,
    minAgeYears: 12,
    allowedLocations: ['bamboo_academy'],
    description:
      'เหล่าบัณฑิตจากทั่วสารทิศมารวมตัวใต้เงาไผ่เขียว เพื่อถกประเด็นฎีการาชสำนักและปรัชญาแห่งการปกครอง หัวหน้าอาจารย์เชิญท่านขึ้นกล่าวทัศนะ!',
    choices: [
      {
        id: 'present_civic_thesis',
        label: 'อภิปรายหลักนิติธรรมและการบำรุงราษฎร',
        hint: 'เพิ่มปัญญาและคะแนนเตรียมสอบขุนนางอย่างมาก',
        resolve: (state) => {
          const bonus = state.stats.wisdom >= 24 ? 18 : 12;
          return {
            logText:
              'เสียงปรบมือดังก้องศาลาไผ่เขียว! อาจารย์ใหญ่ชื่นชมความเฉียบคมในถ้อยคำของท่านและมอบตำราจดหมายเหตุให้ศึกษาเพิ่มเติม',
            statsDelta: { wisdom: 3, charm: 2 },
            studyScoreDelta: bonus,
            fameDelta: 15,
            silverDelta: 45,
          };
        },
      },
      {
        id: 'copy_ancient_scrolls',
        label: 'ขอยืมคัดลอกคัมภีร์เก่าในหอสมุดไผ่เขียว',
        hint: 'เพิ่มจิตใจ ปัญญา และโอกาสชงชาสมุนไพร',
        resolve: () => ({
          logText:
            'ท่านใช้เวลาทั้งวันคัดลอกฎีกาและตำราประวัติศาสตร์ด้วยความวิริยะ จนความคิดแจ่มใสยิ่งขึ้น',
          statsDelta: { wisdom: 2, mind: 2 },
          studyScoreDelta: 10,
        }),
      },
    ],
  },

  // 59. Bamboo Academy Auto: Midnight Candle Study (Auto)
  {
    id: 'evt_bamboo_academy_candle_auto',
    title: 'เสียงอ่านตำราใต้แสงตะเกียงป่าไผ่',
    category: 'สำนักศึกษา',
    rarity: 'common',
    sceneVisual: 'exam_hall',
    weight: 9,
    minAgeYears: 10,
    allowedLocations: ['bamboo_academy'],
    description:
      'คืนอันเงียบสงบในสำนักศึกษาไผ่เขียว มีเพียงเสียงลมพัดกอไผ่และแสงตะเกียงส่องหน้าตำราโบราณ',
    autoOutcome: () => ({
      logText:
        'ลมพัดใบไผ่เสียดสีชวนสงบใจ ท่านท่องจำบทกวีและฎีการาชสำนักได้คล่องแคล่วขึ้นมาก',
      statsDelta: { wisdom: 1 },
      studyScoreDelta: 7,
      fameDelta: 3,
    }),
  },

  // 60. Village Choice: Autumn Harvest & Old Shrine
  {
    id: 'evt_village_autumn_festival',
    title: 'งานเทศกาลเก็บเกี่ยวหมู่บ้านเมฆาอรุณ',
    category: 'วิถีชาวบ้าน',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 9,
    allowedLocations: ['village'],
    description:
      'ชาวบ้านเมฆาอรุณร่วมกันจุดโคมกระดาษและจัดขบวนแห่ขอบคุณฟ้าดิน ลุงมู่ซานชวนท่านมาช่วยดูแลซุ้มโรงทานและแข่งงัดข้อชิงรางวัล',
    choices: [
      {
        id: 'help_charity_kitchen',
        label: 'ช่วยตักข้าวแจกชาวบ้านและคนชรา',
        resolve: () => ({
          logText:
            'รอยยิ้มของชาวบ้านทำให้อบอุ่นหัวใจ ลุงมู่ซานชื่นชมในน้ำใจของท่านและแบ่งยาสมานแผลติดมือให้',
          npcId: 'npc_uncle_mu',
          affinityDelta: 14,
          karmaDelta: 8,
          fameDelta: 10,
          addItemIds: ['pill_healing_jade'],
        }),
      },
      {
        id: 'join_village_wrestling',
        label: 'ลงแข่งประลองพละกำลังชิงรางวัลถุงเงิน',
        resolve: (state) => {
          if (state.stats.body >= 15 || Math.random() < 0.6) {
            return {
              logText:
                'เสียงเชียร์กึกก้อง! ท่านคว้าชัยชนะประจำหมู่บ้านและได้ถุงเงินรางวัลกลับมา',
              silverDelta: 55,
              statsDelta: { body: 2 },
              fameDelta: 12,
            };
          }
          return {
            logText:
              'ท่านพ่ายแพ้ให้บุตรช่างตีเหล็กอย่างสูสี แต่ร่างกายก็ได้ฝึกฝนจนแข็งแรงขึ้น',
            statsDelta: { body: 1 },
            silverDelta: 15,
          };
        },
      },
    ],
  },

  // 61. Moon Sect Choice: Sword Intent Cliff
  {
    id: 'evt_moon_sect_sword_cliff',
    title: 'ผารอยกระบี่โบราณแห่งสำนักจันทรา',
    category: 'สำนักกระบี่จันทรา',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 9,
    requiresCultivator: true,
    isOrthodox: true,
    allowedLocations: ['moon_sect'],
    description:
      'บนหน้าผาหินอ่อนหลังสำนักกระบี่จันทรา มีรอยฟันกระบี่ลึกนับนิ้วที่บรรพชนสำนักทิ้งไว้ หมอกจันทร์ลอยอ้อยอิ่งรอบรอยกระบี่ราวกับมีชีวิต',
    choices: [
      {
        id: 'meditate_sword_mark',
        label: 'เพ่งมองรอยกระบี่เพื่อซึมซับเจตจำนงกระบี่',
        resolve: (state) => {
          if (state.cultivationUnlocked) {
            return {
              logText:
                'ประกายแสงจันทร์สะท้อนคมดาบ! ท่านสัมผัสได้ถึงเจตจำนงกระบี่อันเฉียบคม ปราณและจิตใจพุ่งสูงขึ้น',
              qiDelta: 150,
              statsDelta: { mind: 3, body: 2 },
              fameDelta: 10,
            };
          }
          return {
            logText:
              'แม้ยังมิได้เดินปราณ แต่ท่วงท่าที่มองเห็นช่วยขัดเกลาสมาธิและความคล่องตัวของท่านได้เป็นอย่างดี',
            statsDelta: { mind: 2, body: 2 },
          };
        },
      },
      {
        id: 'collect_moon_dew',
        label: 'เก็บหยาดน้ำค้างแสงจันทร์ที่เกาะตามกอหญ้าผา',
        resolve: () => ({
          logText:
            'ท่านเก็บกลีบบุปผาจันทราและหญ้าวิญญาณริมผาได้อย่างปลอดภัย',
          addItemIds: ['herb_moon_petal', 'herb_spirit_grass'],
          statsDelta: { luck: 1 },
        }),
      },
    ],
  },

  // 62. Alchemy Valley Choice: Spirit Spring & Herb Garden
  {
    id: 'evt_alchemy_valley_spring',
    title: 'บ่อน้ำพุหยกกลางหุบเขาหมื่นบุปผา',
    category: 'หุบเขาโอสถ',
    rarity: 'rare',
    sceneVisual: 'alchemy',
    weight: 9,
    requiresCultivator: true,
    isOrthodox: true,
    allowedLocations: ['alchemy_valley'],
    description:
      'ซือหม่าเหมยพาคุณเดินลัดเลาะสวนสมุนไพรลับมายังบ่อน้ำพุหยกสีเขียวมรกต รอบขอบบ่อมีสมุนไพรหายากส่งกลิ่นหอมบริสุทธิ์',
    choices: [
      {
        id: 'refine_by_spring',
        label: 'ช่วยซือหม่าเหมยสกัดน้ำทิพย์ปรุงยา',
        resolve: () => ({
          logText:
            'น้ำพุหยกช่วยคุมอุณหภูมิได้ดีเยี่ยม! ทั้งสองสกัดโอสถรวมปราณได้หลายเม็ดและสนิทสนมกันมากขึ้น',
          npcId: 'npc_mei_dan',
          affinityDelta: 16,
          addItemIds: ['pill_qi_gathering', 'pill_vitality_elixir'],
          statsDelta: { wisdom: 2 },
        }),
      },
      {
        id: 'soak_spirit_spring',
        label: 'ลงแช่กายฟื้นฟูชีพจรในบ่อน้ำพุหยก',
        resolve: () => ({
          logText:
            'กระแสไออุ่นบริสุทธิ์ซึมผ่านผิวหนัง อาการอ่อนล้าหายเป็นปลิดทิ้ง สุขภาพสูงสุดและพลังฟื้นคืนเต็มเปี่ยม!',
          healthDelta: 45,
          qiDelta: 110,
          statsDelta: { body: 2, mind: 1 },
        }),
      },
    ],
  },

  // 63. Golden Capital Choice: Palace Literary Salon & Imperial Market
  {
    id: 'evt_capital_imperial_salon',
    title: 'สโมสรกวีและข่าวกรองหน้าประตูดาราทอง',
    category: 'เมืองหลวงดาราทอง',
    rarity: 'rare',
    sceneVisual: 'exam_hall',
    weight: 9,
    allowedLocations: ['golden_capital'],
    description:
      'กลางลานหินอ่อนหน้าหอสอบเมืองหลวงดาราทอง เหล่าบัณฑิต ขุนนาง และพ่อค้าใหญ่มารวมตัวสนทนา ซูอวิ๋นซีและเถ้าแก่ถังเป่ากวักมือเรียกท่านเข้าวงสนทนา',
    choices: [
      {
        id: 'compose_imperial_poem',
        label: 'แต่งกวีวิเคราะห์บ้านเมืองร่วมกับบัณฑิตเมืองหลวง',
        hint: 'ช่วยเตรียมความพร้อมสอบวุฒิจวี่เหริน/จิ้นซื่ออย่างดีเยี่ยม',
        resolve: () => ({
          logText:
            'บทกวีของท่านได้รับเสียงชื่นชมจากซูอวิ๋นซีและผู้เฒ่าในกรมพิธีการ สติปัญญาและความรู้เตรียมสอบเพิ่มขึ้นอย่างก้าวกระโดด!',
          npcId: 'npc_su_yun',
          affinityDelta: 15,
          statsDelta: { wisdom: 3, charm: 2 },
          studyScoreDelta: 16,
          fameDelta: 22,
        }),
      },
      {
        id: 'trade_capital_intel',
        label: 'ร่วมลงทุนแลกเปลี่ยนสินค้าหายากกับเถ้าแก่ถังเป่า',
        requirement: { minSilver: 80 },
        resolve: () => ({
          logText:
            'ด้วยสายตาพ่อค้าของเถ้าแก่ถังเป่า การลงทุนครั้งนี้ทำกำไรกลับมางดงามทั้งตำลึงและหินวิญญาณ!',
          npcId: 'npc_tang_bao',
          affinityDelta: 14,
          silverDelta: 160,
          stonesDelta: 10,
        }),
      },
    ],
  },

  // 64. Golden Capital Auto: Grand Lantern Parade (Auto)
  {
    id: 'evt_capital_lantern_auto',
    title: 'ขบวนโคมมังกรคืนเดือนเพ็ญเมืองดาราทอง',
    category: 'เมืองหลวงดาราทอง',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 8,
    allowedLocations: ['golden_capital'],
    description:
      'ขบวนโคมมังกรทองสว่างไสวทั่วกำแพงวังดาราทอง ดึงดูดบัณฑิต ขุนนาง และจอมยุทธ์ทั่วแผ่นดินมารวมตัวกัน',
    autoOutcome: (state) => ({
      logText:
        'แสงโคมทองนับพันสว่างไสวทั่วกำแพงพระราชวัง ขุนนางและจอมยุทธ์ต่างออกมาชมความรุ่งเรือง ท่านได้พบปะผู้มากฝีมือและเก็บเกี่ยวประสบการณ์มากมาย',
      silverDelta: 45,
      fameDelta: 12,
      officialMeritDelta: state.officialRank > 0 ? 15 : 0,
      statsDelta: { charm: 1, luck: 1 },
    }),
  },

  // 65. Purple Forest Choice: Ancient Beast Nest
  {
    id: 'evt_purple_forest_nest',
    title: 'รังอสูรหมอกม่วงและโสมโลหิตพันปี',
    category: 'ป่าอสูรหมอกม่วง',
    rarity: 'rare',
    sceneVisual: 'forest',
    weight: 9,
    requiresCultivator: true,
    allowedLocations: ['purple_forest'],
    description:
      'ลึกเข้าไปในหมอกสีม่วง ท่านพบโสมโลหิตแผ่รัศมีสีแดงฉานงอกอยู่ข้างซากโครงกระดูกอสูรยักษ์ แต่มีงูเหลือมเกล็ดนิลเฝ้าอยู่ไม่ไกล',
    choices: [
      {
        id: 'snatch_crimson_ginseng',
        label: 'จู่โจมไล่งูยักษ์แล้วชิงโสมโลหิต',
        resolve: (state) => {
          if (state.stats.body + state.realmIndex * 5 >= 24) {
            return {
              logText:
                'ท่านปราบงูยักษ์ด้วยปราณอันดุดัน คว้าโสมโลหิตห้าร้อยปีและแก่นอสูรมาได้สำเร็จ!',
              addItemIds: ['herb_crimson_ginseng', 'treasure_beast_core'],
              stonesDelta: 16,
              healthDelta: -10,
            };
          }
          return {
            logText:
              'งูยักษ์พ่นไอพิษสกัดไว้ ท่านคว้าได้เพียงหินวิญญาณและต้องรีบถอยหนีออกมา',
            stonesDelta: 10,
            healthDelta: -16,
          };
        },
      },
      {
        id: 'wait_and_harvest_ore',
        label: 'ซุ่มรอจนงูยักษ์เลื้อยออกล่าแล้วค่อยเก็บแร่รอบถ้ำ',
        resolve: () => ({
          logText:
            'ความอดทนเป็นผล! ท่านเก็บแร่เงินดาราบริสุทธิ์และหินวิญญาณกลับออกมาอย่างปลอดภัยไร้รอยขีดข่วน',
          addItemIds: ['ore_star_silver'],
          stonesDelta: 14,
          statsDelta: { mind: 2, luck: 1 },
        }),
      },
    ],
  },

  // 66. Crimson Abyss Expedition & Choice: Blood Crystal Altar
  {
    id: 'evt_crimson_abyss_altar',
    title: 'แท่นศิลาผลึกโลหิตกลางหุบเหวอสูร',
    category: 'หุบเหวโลหิตอสูร',
    rarity: 'legendary',
    sceneVisual: 'ruins',
    weight: 10,
    requiresCultivator: true,
    allowedLocations: ['crimson_abyss'],
    description:
      'เบื้องหน้าแท่นหินสีดำมีผลึกโลหิตลอยหมุนวนแผ่ไอปราณเข้มข้นดุจสายน้ำ ปราณบริสุทธิ์และปราณมารปะทะกันอย่างบ้าคลั่งในหุบเหวแห่งนี้!',
    choices: [
      {
        id: 'absorb_abyss_crimson_qi',
        label: 'ดูดซับปราณจากผลึกโลหิต (สายมารได้ผลทวีคูณ)',
        resolve: (state) => {
          const isDemonic =
            state.cultivationPath === 'demonic' || state.lifestyleId === 'demonic_cultivation';
          return {
            logText: isDemonic
              ? 'วิชาสายมารของท่านสอดประสานกับผลึกโลหิตอย่างสมบูรณ์! ปราณพุ่งทะยานมหาศาลโดยไม่บาดเจ็บเลยแม้แต่น้อย'
              : 'ท่านดูดซับปราณเข้มข้นจากผลึกโลหิต แม้รู้สึกปวดแปลบในชีพจรเล็กน้อยแต่พลังปราณเพิ่มขึ้นอย่างน่าทึ่ง!',
            qiDelta: isDemonic ? 420 : 260,
            healthDelta: isDemonic ? 0 : -10,
            karmaDelta: isDemonic ? -10 : -4,
            statsDelta: { body: 3, mind: 3 },
            addItemIds: ['ore_phoenix_ember'],
          };
        },
      },
      {
        id: 'purify_and_gather_crystals',
        label: 'สกัดผลึกศิลาเพลิงและหินวิญญาณรอบแท่น',
        resolve: () => ({
          logText:
            'ท่านไม่เสี่ยงดูดซับปราณเลือดโดยตรง แต่สกัดเอาศิลาเพลิงหงสาและหินวิญญาณกลับไปใช้งานหรือหลอมอาวุธ',
          addItemIds: ['ore_phoenix_ember', 'treasure_beast_core'],
          stonesDelta: 28,
          fameDelta: 18,
        }),
      },
    ],
  },

  // 67. Crimson Abyss Auto: Crimson Crystal Resonance (Auto)
  {
    id: 'evt_crimson_abyss_mist_auto',
    title: 'ไอปราณโลหิตหล่อเลี้ยงกายาในหุบเหว',
    category: 'หุบเหวโลหิตอสูร',
    rarity: 'rare',
    sceneVisual: 'pavilion',
    weight: 8,
    requiresCultivator: true,
    allowedLocations: ['crimson_abyss'],
    description:
      'ลมทมิฬพัดผ่านผลึกเลือดในหุบเหว แผ่ซ่านไอปราณเข้มข้นที่ช่วยหล่อเลี้ยงชีพจรและกายา',
    autoOutcome: (state) => ({
      logText:
        'ลมทมิฬพัดผ่านผลึกเลือดส่งเสียงสะท้อนกึกก้อง ช่วยหล่อเลี้ยงทั้งปราณและพละกำลังของท่านอย่างน่าอัศจรรย์',
      qiDelta: state.cultivationUnlocked ? 190 : 0,
      stonesDelta: 12,
      statsDelta: { body: 2, mind: 1 },
    }),
  },

  // 68. Eclipse Realm Auto: Starlight Debris Blessing (Auto)
  {
    id: 'evt_eclipse_starlight_auto',
    title: 'ละอองดาราคราสโปรยปรายกลางมิติลอยฟ้า',
    category: 'ดินแดนลับสุริยคราส',
    rarity: 'legendary',
    sceneVisual: 'ruins',
    weight: 8,
    requiresCultivator: true,
    allowedLocations: ['eclipse_realm'],
    description:
      'ละอองแสงดาวโบราณโปรยปรายลงมาจากรอยแยกมิติลอยฟ้า ส่องประกายระยิบระยับทั่วเกาะหินวิญญาณ',
    autoOutcome: (state) => ({
      logText:
        'เศษเสี้ยวพลังเซียนโบราณตกผลึกกลางท้องฟ้า ท่านรีบโคจรปราณซึมซับและเก็บหินวิญญาณระดับสูงมาได้จำนวนมาก',
      qiDelta: state.cultivationUnlocked ? 320 : 0,
      stonesDelta: 24,
      statsDelta: { mind: 2, wisdom: 2, luck: 2 },
    }),
  },

  // 69. Mortal Daily Life: Village Bridge Repair (Choice)
  {
    id: 'evt_mortal_bridge_repair',
    title: 'ร่วมแรงซ่อมสะพานไม้ข้ามลำธารหมู่บ้าน',
    category: 'วิถีชาวบ้าน',
    rarity: 'common',
    sceneVisual: 'town',
    weight: 10,
    minAgeYears: 8,
    description:
      'ฝนตกหนักเมื่อคืนทำให้สะพานไม้หน้าหมู่บ้านเมฆาอรุณชำรุด ชาวบ้านพากันนำท่อนซุงและเชือกป่านมาช่วยซ่อมแซม',
    choices: [
      {
        id: 'carry_heavy_timber',
        label: 'ช่วยแบกท่อนซุงซ่อมคานสะพาน',
        resolve: () => ({
          logText:
            'ท่านออกแรงช่วยชาวบ้านตลอดครึ่งวันจนสะพานกลับมาใช้งานได้ดังเดิม ได้ทั้งกำลังกายและสินน้ำใจจากผู้ใหญ่บ้าน',
          statsDelta: { body: 2, mind: 1 },
          silverDelta: 35,
          fameDelta: 8,
        }),
      },
      {
        id: 'manage_materials',
        label: 'ช่วยคำนวณวัสดุและแจกจ่ายอาหารให้แรงงาน',
        resolve: () => ({
          logText:
            'การจัดสรรแรงงานอย่างเป็นระบบทำให้งานเสร็จไวกว่ากำหนด ชาวบ้านต่างชื่นชมในไหวพริบของท่าน',
          statsDelta: { wisdom: 2, charm: 2 },
          studyScoreDelta: 4,
          fameDelta: 10,
        }),
      },
    ],
  },

  // 70. Mortal Daily Life: Calligraphy & Market Scribe (Auto)
  {
    id: 'evt_mortal_market_scribe_auto',
    title: 'รับจ้างเขียนจดหมายและบัญชีในตลาด',
    category: 'วิถีชาวบ้าน',
    rarity: 'common',
    sceneVisual: 'town',
    weight: 10,
    minAgeYears: 10,
    description:
      'ร้านค้าในตลาดต้องการผู้รู้หนังสือมาช่วยคัดบัญชีและเขียนจดหมายส่งข่าวให้ชาวบ้าน',
    autoOutcome: () => ({
      logText:
        'ลายมืออันเรียบร้อยและถ้อยคำสละสลวยทำให้ลูกค้าติดใจ ท่านได้ค่าจ้างและฝึกปรือความรู้ไปในตัว',
      silverDelta: 42,
      studyScoreDelta: 5,
      statsDelta: { wisdom: 1, charm: 1 },
    }),
  },

  // 71. Official Duty: Granary Inspection (Choice)
  {
    id: 'evt_official_granary_audit',
    title: 'ตรวจนับคลังเสบียงหลวงประจำฤดูกาล',
    category: 'ราชสำนัก',
    rarity: 'uncommon',
    sceneVisual: 'exam_hall',
    weight: 9,
    requiresOfficial: true,
    description:
      'ท่านได้รับมอบหมายให้ตรวจนับบัญชีคลังข้าวหลวง พบตัวเลขรับจ่ายไม่ตรงกันเล็กน้อยในสมุดรายงาน',
    choices: [
      {
        id: 'audit_ledger_thoroughly',
        label: 'ตรวจสอบบัญชีและคลังข้าวทุกกระสอบอย่างละเอียด',
        resolve: (state) => {
          if (state.stats.wisdom >= 20) {
            return {
              logText:
                'ท่านจับพิรุธตัวเลขปลอมและกู้ข้าวสารคืนคลังหลวงได้ครบถ้วน กรมคลังบันทึกความดีชอบให้เป็นกรณีพิเศษ!',
              officialMeritDelta: 52,
              fameDelta: 22,
              silverDelta: 65,
              statsDelta: { wisdom: 2 },
            };
          }
          return {
            logText:
              'ท่านตรวจพบจุดบกพร่องจากความชื้นในโกดังและสั่งซ่อมแซมทันท่วงที ป้องกันความเสียหายได้มาก',
            officialMeritDelta: 30,
            silverDelta: 35,
          };
        },
      },
      {
        id: 'reorganize_storage_flow',
        label: 'วางระบบจัดเก็บและเบิกจ่ายคลังข้าวใหม่ทั้งหมด',
        resolve: () => ({
          logText:
            'ระบบคลังข้าวใหม่เป็นระเบียบเรียบร้อย เสมียนและขุนนางต่างยกย่องความสามารถด้านการบริหารของท่าน',
          officialMeritDelta: 38,
          statsDelta: { wisdom: 1, charm: 2 },
          fameDelta: 14,
        }),
      },
    ],
  },

  // 72. Imperial Palace: Throne Hall Audience (Expedition arrival)
  {
    id: 'evt_imperial_throne_audience',
    title: 'เข้าเฝ้า ณ ท้องพระโรงมังกรทอง',
    category: 'ราชสำนัก',
    rarity: 'rare',
    sceneVisual: 'palace',
    weight: 0,
    allowedLocations: ['imperial_palace', 'royal_bedchamber'],
    description:
      'เสาหินมังกรทองตั้งตระหง่านกลางท้องพระโรง ขุนนางทั้งฝ่ายบุ๋นและบู๊ต่างจับจ้องมองท่าทีของท่านต่อหน้าพระพักตร์',
    choices: [
      {
        id: 'palace_present_strategy',
        label: 'ถวายฎีกายุทธศาสตร์บริหารแผ่นดินอย่างเฉียบแหลม',
        resolve: (state) => ({
          logText:
            state.royalSuccession?.isRoyal
              ? 'เสนาบดีและแม่ทัพหลายคนพยักหน้าชื่นชมในพระปรีชาสามารถของท่าน ฐานอำนาจในราชสำนักจึงมั่นคงยิ่งขึ้น'
              : 'เสด็จขุนนางผู้ใหญ่ชื่นชมข้อเสนอของท่านอย่างมาก ประทานเบี้ยรางวัลและชื่อเสียงในราชธานี',
          statsDelta: { wisdom: 2, charm: 2 },
          fameDelta: 22,
          silverDelta: 110,
        }),
      },
      {
        id: 'palace_greet_generals',
        label: 'สนทนากับแม่ทัพและขุนนางชั้นผู้ใหญ่หลังเลิกประชุม',
        resolve: () => ({
          logText:
            'ท่านผูกมิตรกับขุนนางทหารและฝ่ายในได้อย่างแนบเนียน ได้รับทั้งข่าวสารราชสำนักและของกำนัลชั้นดี',
          statsDelta: { charm: 3, mind: 1 },
          fameDelta: 16,
          silverDelta: 75,
        }),
      },
    ],
  },

  // 73. Royal Court Intrigue (Royal Family Random Choice)
  {
    id: 'evt_royal_court_banquet',
    title: 'งานเลี้ยงพระกระยาหารกลางตำหนักหยก',
    category: 'ศึกสายเลือด',
    rarity: 'uncommon',
    sceneVisual: 'palace',
    weight: 10,
    minAgeYears: 10,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    allowedLocations: ['imperial_palace', 'royal_bedchamber', 'golden_capital'],
    description:
      'เสด็จพ่อจัดงานเลี้ยงในวังหลวง พี่น้องร่วมสายเลือดต่างแย่งชิงความโดดเด่นเพื่อสร้างบารมีต่อหน้าขุนนาง',
    choices: [
      {
        id: 'banquet_impress_ministers',
        label: 'ร่ายกลอนและแสดงวาทศิลป์ดึงใจขุนนาง',
        resolve: () => ({
          logText:
            'ถ้อยคำของท่านเปี่ยมสง่าราศีจนขุนนางพากันถวายคำนับ ชื่อเสียงและเสียงสนับสนุนในราชสำนักพุ่งสูงขึ้นทันตา',
          statsDelta: { charm: 2, wisdom: 2 },
          fameDelta: 20,
          silverDelta: 90,
          courtSupportDelta: 7,
        }),
      },
      {
        id: 'banquet_martial_demo',
        label: 'แสดงเพลงกระบี่กลางลานหยกต่อหน้าพระพักตร์',
        resolve: () => ({
          logText:
            'ท่วงท่าองอาจทรงพลังทำให้เหล่าองครักษ์และแม่ทัพต่างส่งเสียงสรรเสริญ เสด็จพ่อประทานรางวัลแก่ท่าน',
          statsDelta: { body: 2, mind: 2 },
          fameDelta: 18,
          silverDelta: 120,
          courtSupportDelta: 6,
          weakenRivalPower: 10,
        }),
      },
      {
        id: 'banquet_toast_sibling',
        label: 'รินสุรามงคลผูกไมตรีกับพี่น้องร่วมราชวงศ์',
        resolve: () => ({
          logText:
            'ท่านเอ่ยคำยินดีอย่างจริงใจและยกจอกสุราให้แก่พี่น้อง ทำให้บรรยากาศตึงเครียดผ่อนคลายลงมาก',
          statsDelta: { charm: 2, mind: 1 },
          siblingAffinityDelta: 16,
          silverDelta: 50,
        }),
      },
    ],
  },

  // 74. Royal Palace Daily Training (Auto)
  {
    id: 'evt_royal_imperial_tutor_auto',
    title: 'ราชครูถวายการสอนศาสตร์กษัตริย์',
    category: 'ราชสำนัก',
    rarity: 'common',
    sceneVisual: 'palace',
    weight: 11,
    minAgeYears: 5,
    requireRoyal: true,
    allowedLocations: ['imperial_palace', 'royal_bedchamber'],
    description:
      'ราชครูอาวุโสแห่งหอสมุดหลวงถ่ายทอดตำราพิชัยสงครามและศิลปะการครองราชย์แก่ท่านในตำหนักตะวันออก',
    autoOutcome: (state) => {
      const isMonarch =
        state.royalSuccession?.royalRole === 'emperor' ||
        state.royalSuccession?.royalRole === 'empress';
      return {
        logText: isMonarch
          ? 'ท่านทบทวนบันทึกประวัติศาสตร์ราชวงศ์และฎีกาบ้านเมืองกับราชครู ทำให้การปกครองแผ่นดินยิ่งมั่นคง'
          : 'ท่านซึมซับศาสตร์การปกครองและกลยุทธ์ราชสำนักได้อย่างรวดเร็ว ปัญญาและบารมีเพิ่มขึ้นอย่างต่อเนื่อง',
        statsDelta: { wisdom: 2, mind: 1, charm: 1 },
        studyScoreDelta: 12,
        silverDelta: isMonarch ? 120 : 65,
        courtSupportDelta: 2,
      };
    },
  },

  // 75. Royal Childhood Spirit Lantern Ceremony (Age 3-8, onceOnly)
  {
    id: 'evt_royal_childhood_spirit_lantern',
    title: 'พิธีจับของมงคลหน้าแท่นมังกรทอง',
    category: 'ราชวงศ์วัยเยาว์',
    rarity: 'rare',
    sceneVisual: 'palace',
    weight: 18,
    minAgeYears: 3,
    maxAgeYears: 8,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    onceOnly: true,
    allowedLocations: ['imperial_palace', 'royal_bedchamber', 'golden_capital'],
    description:
      'เนื่องในวันเฉลิมฉลองโคมวิญญาณราชวงศ์ดาราทอง เสด็จพ่อให้เหล่าโอรสธิดาวัยเยาว์เลือกหยิบของมงคลบนพานทองต่อหน้าพระบรมวงศานุวงศ์',
    choices: [
      {
        id: 'royal_pick_dragon_seal',
        label: 'เอื้อมมือหยิบตราหยกมังกรจำลอง',
        hint: 'เสริมสติปัญญาและบารมีต่อหน้าขุนนางผู้ใหญ่',
        resolve: () => ({
          logText:
            'เสียงขุนนางพากันอุทานด้วยความยินดีเมื่อท่านคว้าตราหยกมังกรไว้แน่น ทุกคนต่างกล่าวขวัญว่าท่านมีสง่าราศีผู้นำตั้งแต่เยาว์วัย',
          statsDelta: { wisdom: 3, charm: 2 },
          fameDelta: 16,
          courtSupportDelta: 6,
          silverDelta: 100,
        }),
      },
      {
        id: 'royal_pick_spirit_jade',
        label: 'เอื้อมมือหยิบหยกวิญญาณเรืองแสง',
        hint: 'สื่อถึงชะตาฟ้าดินและพรสวรรค์จิตวิญญาณ',
        resolve: (state) => ({
          logText: state.spiritRoot.inspected
            ? 'หยกวิญญาณเปล่งประกายอ่อนโยนในฝ่ามือท่าน ช่วยหล่อเลี้ยงจิตใจและโชควาสนาตั้งแต่เด็ก'
            : 'หยกวิญญาณสั่นไหวรับรู้ถึงพลังลึกลับในกายท่าน เผยประกายรากปราณก่อนวัยอันควร!',
          statsDelta: { mind: 3, luck: 2 },
          inspectSpiritRoot: !state.spiritRoot.inspected,
          silverDelta: 70,
        }),
      },
      {
        id: 'royal_pick_mini_halberd',
        label: 'เอื้อมมือหยิบทวนเหล็กกล้าขนาดจิ๋ว',
        hint: 'สายนักรบและแม่ทัพแห่งราชวงศ์',
        resolve: () => ({
          logText:
            'ท่านยกทวนจิ๋วขึ้นแกว่งไกวอย่างมั่นคง แม่ทัพองครักษ์ต่างยิ้มกว้างชื่นชมในแววตาอันเด็ดเดี่ยว',
          statsDelta: { body: 3, mind: 2 },
          fameDelta: 14,
          silverDelta: 90,
        }),
      },
    ],
  },

  // 76. Royal Garden Play & Chess With Siblings (Age 5-11)
  {
    id: 'evt_royal_garden_sibling_play',
    title: 'ประลองหมากล้อมในอุทยานหลวง',
    category: 'ราชวงศ์วัยเยาว์',
    rarity: 'uncommon',
    sceneVisual: 'palace',
    weight: 12,
    minAgeYears: 5,
    maxAgeYears: 11,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    allowedLocations: ['imperial_palace', 'royal_bedchamber'],
    description:
      'ใต้ร่มหลิวริมสระบัวทอง พี่น้องร่วมสายเลือดชักชวนท่านประลองหมากล้อมและทายปริศนาอักษรในยามบ่าย',
    choices: [
      {
        id: 'garden_chess_yield',
        label: 'แสร้งเดินหมากพลาดอย่างแนบเนียนเพื่อถนอมน้ำใจพี่น้อง',
        hint: 'เพิ่มความสัมพันธ์กับพี่น้องสายเลือด',
        resolve: () => ({
          logText:
            'พี่น้องของท่านยิ้มแย้มเบิกบานกับชัยชนะและแบ่งขนมมงคลให้ท่านอย่างสนิทสนม สายใยพี่น้องแน่นแฟ้นขึ้นอีกขั้น',
          siblingAffinityDelta: 18,
          statsDelta: { charm: 2, mind: 1 },
          karmaDelta: 6,
        }),
      },
      {
        id: 'garden_chess_win',
        label: 'เดินหมากปิดล้อมอย่างเฉียบขาดจนชนะขาดลอย',
        hint: 'สร้างชื่อและเสียงยอมรับจากราชครูผู้สังเกตการณ์',
        resolve: () => ({
          logText:
            'กลหมากอันล้ำลึกของท่านทำให้ราชครูที่ยืนชมอยู่พยักหน้าด้วยความทึ่ง ชื่อเสียงความฉลาดของท่านเลื่องลือไปทั่วตำหนักใน',
          statsDelta: { wisdom: 3, mind: 1 },
          studyScoreDelta: 15,
          courtSupportDelta: 4,
          fameDelta: 12,
        }),
      },
      {
        id: 'garden_explore_pavilion',
        label: 'ชวนกันไปสำรวจศาลาเก่าท้ายอุทยานแทนการเดินหมาก',
        resolve: () => ({
          logText:
            'ใต้แท่นหินเก่าในศาลา ท่านพบสมุนไพรวิญญาณและถุงเงินโบราณที่ขุนนางรุ่นก่อนซ่อนไว้',
          addItemIds: ['herb_moon_petal'],
          silverDelta: 85,
          statsDelta: { luck: 2 },
        }),
      },
    ],
  },

  // 77. Poisoned Tea Plot in Eastern Palace (Age 10+, Heir)
  {
    id: 'evt_royal_poisoned_tea',
    title: 'ถ้วยชาต้องสงสัยในตำหนักบูรพา',
    category: 'ศึกสายเลือด',
    rarity: 'rare',
    sceneVisual: 'palace',
    weight: 9,
    minAgeYears: 10,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    allowedLocations: ['imperial_palace', 'royal_bedchamber', 'golden_capital'],
    description:
      'ระหว่างทรงอ่านฎีกาในห้องหนังสือ นางกำนัลนำน้ำชาร้อนมาถวาย ทว่าเข็มเงินข้างปิ่นปักผมของท่านกลับคล้ำลงเล็กน้อย บ่งบอกถึงพิษไร้สีที่แฝงอยู่!',
    choices: [
      {
        id: 'poison_trace_culprit',
        label: 'สืบสวนย้อนรอยอย่างเยือกเย็นเพื่อลากตัวผู้บงการ',
        hint: 'ต้องใช้ปัญญาสูงเพื่อรวบรวมหลักฐานมัดตัว',
        requirement: { minStat: { key: 'wisdom', value: 22 } },
        resolve: () => ({
          logText:
            'ท่านซ้อนแผนจับกุมสายลับในห้องเครื่องหลวงได้คาหนังคาเขา พร้อมหลักฐานเชื่อมโยงถึงขั้วอำนาจฝ่ายตรงข้าม ขุนนางต่างเลื่อมใสในความเฉียบคมของท่าน!',
          courtSupportDelta: 11,
          weakenRivalPower: 26,
          fameDelta: 24,
          statsDelta: { wisdom: 2, mind: 2 },
        }),
      },
      {
        id: 'poison_purge_body',
        label: 'ใช้โอสถถอนพิษและข่มกลั้นลมปราณล้างพิษเงียบๆ',
        requirement: { minStat: { key: 'body', value: 20 } },
        resolve: (state) => ({
          logText:
            'ท่านขับพิษร้ายออกจากร่างกายได้สำเร็จโดยไม่ให้ศัตรูรู้ตัว เก็บความลับนี้ไว้เป็นไพ่ตายและได้ยาบำรุงจากหมอหลวงคู่ใจ',
          statsDelta: { body: 2, mind: 2 },
          addItemIds: ['pill_healing_jade'],
          qiDelta: state.cultivationUnlocked ? 120 : 0,
          courtSupportDelta: 4,
        }),
      },
      {
        id: 'poison_feign_illness',
        label: 'เทชาทิ้งแล้วแสร้งประชวรหนักเพื่อล่อให้ศัตรูเผยตัว',
        resolve: () => ({
          logText:
            'ข่าวลือว่าท่านล้มป่วยทำให้สายลับของอีกฝ่ายประมาทและเปิดเผยเครือข่ายให้องครักษ์คนสนิทของท่านเก็บกวาด พร้อมริบทรัพย์สินสินบนมาได้มาก',
          statsDelta: { charm: 2, luck: 2 },
          silverDelta: 160,
          courtSupportDelta: 6,
          healthDelta: -5,
        }),
      },
    ],
  },

  // 78. Secret Dragon Archive Beneath Throne Hall (Age 12+, Heir, onceOnly)
  {
    id: 'evt_royal_secret_dragon_archive',
    title: 'หอตำราลับใต้ท้องพระโรงมังกรทอง',
    category: 'ราชสำนัก',
    rarity: 'rare',
    sceneVisual: 'palace',
    weight: 10,
    minAgeYears: 12,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    onceOnly: true,
    allowedLocations: ['imperial_palace'],
    description:
      'ระหว่างเดินตรวจตราห้องสมุดหลวงยามดึก ท่านพบรอยแยกของศิลาหลังบัลลังก์จำลอง เปิดทางสู่หอเก็บม้วนคัมภีร์ลับของปฐมกษัตริย์ราชวงศ์ดาราทอง',
    choices: [
      {
        id: 'archive_imperial_scroll',
        label: 'เปิดหีบหยกตรวจดูม้วนคัมภีร์วิถีเซียนแห่งปฐมกษัตริย์',
        hint: 'เหมาะสำหรับผู้มีรากปราณหรือกำลังฝึกตน',
        resolve: (state) => {
          if (state.spiritRoot?.hasRoot && !state.hasCultivationManual) {
            return {
              logText:
                'ภายในหีบหยกบรรจุ "คัมภีร์ฝึกตนลึกลับ" ที่สืบทอดมาตั้งแต่ยุคก่อตั้งราชวงศ์! นำไปเปิดผนึกในกระเป๋าเพื่อเริ่มต้นวิถีเซียนได้เลย',
              addItemIds: ['manual_sealed_cultivation'],
              statsDelta: { wisdom: 2, mind: 2 },
            };
          }
          if (state.cultivationUnlocked) {
            return {
              logText:
                'ท่านได้ศึกษาบันทึกเคล็ดเดินลมปราณของบรรพชนราชวงศ์จนเกิดความกระจ่าง แถมยังพบศิลาวิญญาณและโอสถล้ำค่าเก็บซ่อนไว้',
              qiDelta: 260,
              stonesDelta: 14,
              addItemIds: ['pill_foundation_dew'],
              statsDelta: { mind: 2, wisdom: 2 },
            };
          }
          return {
            logText:
              'ท่านพบคัมภีร์พยากรณ์ชะตาดาราและเหรียญหยกนำโชคของปฐมกษัตริย์ ช่วยเสริมสติปัญญาและวาสนาอย่างมหาศาล',
            addItemIds: ['manual_fate_reading', 'treasure_fortune_coin'],
            statsDelta: { wisdom: 2, luck: 2 },
          };
        },
      },
      {
        id: 'archive_statecraft_books',
        label: 'คัดลอกบันทึกยุทธศาสตร์ราชสำนักและรายชื่อสายลับขุนนาง',
        resolve: () => ({
          logText:
            'ข้อมูลลับของขุนนางทุกตระกูลตกอยู่ในมือท่าน! ทำให้ท่านกุมความได้เปรียบในราชสำนักเหนือกว่าพี่น้องคนใดทั้งหมด',
          courtSupportDelta: 12,
          studyScoreDelta: 28,
          statsDelta: { wisdom: 3, charm: 1 },
          fameDelta: 18,
        }),
      },
      {
        id: 'archive_secret_gold',
        label: 'นำทองคำและเครื่องรางคลังลับออกมามอบให้ทหารองครักษ์',
        resolve: () => ({
          logText:
            'ท่านแบ่งปันทรัพย์สมบัติลับให้เหล่านายกององครักษ์อย่างชาญฉลาด ฐานกำลังในวังจึงเอนเอียงมาทางท่านมากขึ้น',
          silverDelta: 260,
          addItemIds: ['treasure_fortune_coin'],
          courtSupportDelta: 7,
        }),
      },
    ],
  },

  // 79. Emperor's Court Test (Age 12+, Heir)
  {
    id: 'evt_royal_emperor_test',
    title: 'เสด็จพ่อทรงทดสอบทายาทกลางราชสำนัก',
    category: 'ราชสำนัก',
    rarity: 'rare',
    sceneVisual: 'palace',
    weight: 10,
    minAgeYears: 12,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    allowedLocations: ['imperial_palace', 'golden_capital'],
    description:
      'หัวเมืองทางเหนือเกิดภัยแล้งและมีกลุ่มโจรชุกชุม พระบิดาทรงเรียกเหล่าโอรสธิดาขึ้นมาถามวิธีแก้ปัญหาต่อหน้าขุนนางทั้งสองฝ่าย',
    choices: [
      {
        id: 'test_relief_granary',
        label: 'กราบทูลให้เปิดคลังข้าวหลวง ระบายเสบียง และลดภาษีผู้ประสบภัย',
        resolve: () => ({
          logText:
            'เสนาบดีฝ่ายบุ๋นต่างแซ่ซ้องสรรเสริญในเมตตาธรรมและความรอบคอบของท่าน พระบิดาพยักพระพักตร์ด้วยความพอพระทัยอย่างยิ่ง',
          courtSupportDelta: 11,
          karmaDelta: 12,
          fameDelta: 24,
          statsDelta: { wisdom: 2, charm: 2 },
        }),
      },
      {
        id: 'test_iron_suppression',
        label: 'อาสานำทัพองครักษ์ปราบโจรด้วยความเด็ดขาดเพื่อกู้ขวัญเมือง',
        requirement: { minStat: { key: 'body', value: 22 } },
        resolve: () => ({
          logText:
            'เหล่าแม่ทัพตบเกราะขานรับอย่างฮึกเหิม ท่านแสดงความกล้าหาญจนได้รับปูนบำเหน็จรางวัลและลดทอนบารมีพี่น้องสายบู๊ลงได้',
          courtSupportDelta: 9,
          weakenRivalPower: 18,
          fameDelta: 22,
          silverDelta: 150,
          statsDelta: { body: 2, mind: 2 },
        }),
      },
      {
        id: 'test_private_donation',
        label: 'สละเงินส่วนพระองค์สมทบคลังบรรเทาทุกข์ทันที',
        requirement: { minSilver: 120 },
        resolve: () => ({
          logText:
            'น้ำพระทัยที่สละทรัพย์ส่วนตนก่อนผู้อื่นสร้างความประทับใจแก่ทั้งราชสำนักและราษฎร เสียงสนับสนุนท่านพุ่งทะยานขึ้นทันที!',
          silverDelta: -120,
          courtSupportDelta: 14,
          karmaDelta: 16,
          fameDelta: 30,
          statsDelta: { charm: 3 },
        }),
      },
    ],
  },

  // 80. Royal Sibling Secret Summit (Age 11+, Heir)
  {
    id: 'evt_royal_sibling_alliance_summit',
    title: 'เทียบเชิญลับจากพี่น้องร่วมสายเลือด',
    category: 'ศึกสายเลือด',
    rarity: 'uncommon',
    sceneVisual: 'palace',
    weight: 10,
    minAgeYears: 11,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    allowedLocations: ['imperial_palace', 'royal_bedchamber', 'golden_capital'],
    description:
      'ยามพลบค่ำ มีขันทีคนสนิทลอบนำเทียบเชิญจากตำหนักพี่น้องมาส่ง ขอนัดพบเป็นการส่วนตัวเพื่อเจรจาแบ่งขั้วอำนาจในวังหลวง',
    choices: [
      {
        id: 'summit_gift_pact',
        label: 'นำของขวัญล้ำค่าไปมอบเพื่อผูกสัมพันธ์พันธมิตร',
        requirement: { minSilver: 90 },
        resolve: () => ({
          logText:
            'การสนทนาลับจบลงด้วยรอยยิ้ม พี่น้องของท่านซาบซึ้งในน้ำใจและยอมลดท่าทีเป็นปรปักษ์ลงมาก',
          silverDelta: -90,
          siblingAffinityDelta: 26,
          statsDelta: { charm: 2 },
          fameDelta: 10,
        }),
      },
      {
        id: 'summit_mutual_intel',
        label: 'แลกเปลี่ยนข่าวกรองราชสำนักอย่างเท่าเทียม',
        resolve: () => ({
          logText:
            'ท่านใช้ไหวพริบเจรจาแลกเปลี่ยนข้อมูลขุนนางได้อย่างคุ้มค่า ทั้งได้ใจพี่น้องและขยายเครือข่ายเสียงในราชสำนัก',
          siblingAffinityDelta: 12,
          courtSupportDelta: 7,
          statsDelta: { wisdom: 2, charm: 1 },
        }),
      },
      {
        id: 'summit_show_might',
        label: 'แสดงพลังข่มขวัญให้รู้ว่าไม่ควรล่วงเกินตำหนักของท่าน',
        resolve: (state) => ({
          logText:
            'รัศมีอันหนักแน่นของท่านทำให้อีกฝ่ายต้องถอยกรูดและระมัดระวังตัวมากขึ้น เสียกำลังใจไปไม่น้อย',
          weakenRivalPower: 25,
          siblingAffinityDelta: -10,
          fameDelta: 14,
          statsDelta: { body: 2, mind: 1 },
          qiDelta: state.cultivationUnlocked ? 90 : 0,
        }),
      },
    ],
  },

  // 81. Night Assassins in the Palace (Age 12+, Heir)
  {
    id: 'evt_royal_assassins_night',
    title: 'มือสังหารชุดดำบุกตำหนักยามวิกาล',
    category: 'ศึกสายเลือด',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 8,
    minAgeYears: 12,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    allowedLocations: ['imperial_palace', 'royal_bedchamber', 'golden_capital'],
    description:
      'เสียงดาบกระทบกระเบื้องหลังคาดังขึ้นท่ามกลางความมืด! นักฆ่าชุดดำหลายสิบคนโรยตัวเข้าล้อมตำหนักของท่าน หมายปิดชีพก่อนวันประชุมใหญ่ราชสำนัก',
    choices: [
      {
        id: 'assassins_counter_duel',
        label: 'ชักศัสตราวุธนำองครักษ์เข้าปะทะซึ่งหน้า',
        requirement: { minStat: { key: 'body', value: 24 } },
        resolve: (state) => ({
          logText:
            'ท่านฟาดฟันศัตรูแตกกระเจิงร่วมกับองครักษ์หลวง! ข่าวความเก่งกาจในการศึกครั้งนี้สั่นสะเทือนไปทั่วราชธานี',
          fameDelta: 26,
          courtSupportDelta: 9,
          weakenRivalPower: 30,
          statsDelta: { body: 3, mind: 1 },
          qiDelta: state.cultivationUnlocked ? 130 : 0,
        }),
      },
      {
        id: 'assassins_capture_leader',
        label: 'วางกับดักจับเป็นหัวหน้ามือสังหารมาเค้นความจริง',
        requirement: { minStat: { key: 'mind', value: 22 } },
        resolve: () => ({
          logText:
            'หัวหน้ามือสังหารยอมเปิดปากสารภาพว่าผู้ใดจ้างวานมา! ท่านนำบันทึกสารภาพเข้าทูลเกล้า จนขุนนางฝ่ายศัตรูหวาดผวา',
          courtSupportDelta: 12,
          weakenRivalPower: 22,
          silverDelta: 140,
          statsDelta: { mind: 2, wisdom: 2 },
        }),
      },
      {
        id: 'assassins_secret_tunnel',
        label: 'ถอยผ่านทางลับใต้เตียงบรรทมเพื่อรักษาชีวิต',
        resolve: () => ({
          logText:
            'ท่านหลบหนีออกมาได้อย่างปลอดภัยแม้ถูกคมมีดเฉี่ยวเล็กน้อย ทว่าเหตุการณ์นี้ยิ่งทำให้ท่านระมัดระวังภัยในวังหลวงมากขึ้น',
          healthDelta: -8,
          statsDelta: { mind: 2, luck: 2 },
          courtSupportDelta: 3,
        }),
      },
    ],
  },

  // 82. Cold Palace Secrets (Age 12+, Heir)
  {
    id: 'evt_royal_cold_palace_secret',
    title: 'ความลับแห่งตำหนักเย็นและคลังโอสถเก่า',
    category: 'ราชสำนัก',
    rarity: 'uncommon',
    sceneVisual: 'palace',
    weight: 9,
    minAgeYears: 12,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    allowedLocations: ['imperial_palace'],
    description:
      'ตำหนักเย็นอันรกร้างทางทิศเหนือยังมีอดีตนางสนมชราและห้องเก็บของเก่าแก่ที่ถูกลืมเลือนซ่อนอยู่',
    choices: [
      {
        id: 'cold_palace_compassion',
        label: 'มอบเสบียงและยาบำรุงช่วยเหลือผู้ถูกทอดทิ้งในตำหนักเย็น',
        resolve: () => ({
          logText:
            'อดีตนางกำนัลอาวุโสซาบซึ้งใจจนเล่าความลับในวังหลายสิบปีให้ฟัง พร้อมมอบโอสถหยกที่เก็บรักษาไว้อย่างดีแก่ท่าน',
          karmaDelta: 14,
          addItemIds: ['pill_healing_jade'],
          statsDelta: { wisdom: 2, charm: 1 },
          courtSupportDelta: 5,
        }),
      },
      {
        id: 'cold_palace_search_vault',
        label: 'สำรวจหีบไม้เก่าในห้องเก็บทรัพย์หลังตำหนัก',
        resolve: () => ({
          logText:
            'ท่านพบตำลึงเงินโบราณและกลีบบุปผาจันทราแห้งในหีบไม้ที่ถูกปิดตายมานาน',
          silverDelta: 130,
          addItemIds: ['herb_moon_petal'],
          statsDelta: { luck: 2 },
        }),
      },
      {
        id: 'cold_palace_yin_meditate',
        label: 'นั่งสงบจิตใจซึมซับบรรยากาศอันเงียบสงัด',
        resolve: (state) => ({
          logText: state.cultivationUnlocked
            ? 'ความเงียบสงัดของตำหนักเย็นช่วยให้ท่านเดินลมปราณได้ลึกซึ้งกว่าปกติ จิตใจสงบนิ่งดุจผืนน้ำ'
            : 'ความเงียบสงัดช่วยให้จิตใจท่านนิ่งสงบ ไม่หวั่นไหวต่อเล่ห์เหลี่ยมแก่งแย่งในวังหลวง',
          qiDelta: state.cultivationUnlocked ? 160 : 0,
          statsDelta: { mind: 3 },
        }),
      },
    ],
  },

  // 83. Imperial Treasury Audit (Age 13+, Heir)
  {
    id: 'evt_royal_imperial_treasury_audit',
    title: 'ตรวจสอบบัญชีท้องพระคลังหลวง',
    category: 'ราชสำนัก',
    rarity: 'uncommon',
    sceneVisual: 'palace',
    weight: 9,
    minAgeYears: 13,
    requireRoyal: true,
    requireRoyalStage: 'heir',
    allowedLocations: ['imperial_palace', 'golden_capital'],
    description:
      'เสด็จพ่อมอบหมายให้ท่านร่วมตรวจสมุดบัญชีกรมพระคลัง และพบตัวเลขเบิกจ่ายงบประมาณซ่อมแซมกำแพงเมืองที่ผิดปกติอย่างมาก',
    choices: [
      {
        id: 'audit_expose_corrupt',
        label: 'ตรวจสอบใบเสร็จย้อนหลังและเปิดโปงขุนนางทุจริต',
        requirement: { minStat: { key: 'wisdom', value: 25 } },
        resolve: () => ({
          logText:
            'ท่านนำหลักฐานมัดตัวขุนนางฉ้อราษฎร์บังหลวงส่งคืนเงินเข้าคลังหลวงได้มหาศาล เสด็จพ่อทรงปลื้มพระทัยและขุนนางตงฉินต่างหันมาสนับสนุนท่าน!',
          courtSupportDelta: 11,
          fameDelta: 24,
          silverDelta: 180,
          karmaDelta: 10,
          statsDelta: { wisdom: 2 },
        }),
      },
      {
        id: 'audit_accept_bribe',
        label: 'หลับตาข้างหนึ่งแลกกับสินน้ำใจก้อนโตเข้าคลังส่วนตัว',
        resolve: () => ({
          logText:
            'เจ้ากรมพระคลังแอบส่งหีบทองคำเข้าตำหนักท่านยามดึก แต่เสียงซุบซิบในหมู่ขุนนางตงฉินกลับลดความเชื่อถือในตัวท่านลงเล็กน้อย',
          silverDelta: 320,
          karmaDelta: -12,
          courtSupportDelta: -4,
          statsDelta: { luck: 1 },
        }),
      },
      {
        id: 'audit_reform_ledger',
        label: 'วางระบบลงบัญชีใหม่แบบเงียบๆ เพื่ออุดรอยรั่วในอนาคต',
        resolve: () => ({
          logText:
            'เสมียนหลวงชื่นชมในระบบบัญชีที่โปร่งใสและตรวจสอบง่าย เหล่าขุนนางระดับกลางต่างหันมาเทใจให้ท่าน',
          studyScoreDelta: 18,
          courtSupportDelta: 6,
          statsDelta: { wisdom: 2, mind: 1 },
        }),
      },
    ],
  },

  // 84. Reigning Monarch: Morning Court Decree (Emperor / Empress only)
  {
    id: 'evt_emperor_morning_court_decree',
    title: 'พระราชโองการยามเช้า ณ ท้องพระโรงมังกรทอง',
    category: 'ราชบัลลังก์',
    rarity: 'rare',
    sceneVisual: 'palace',
    weight: 14,
    requireRoyal: true,
    requireRoyalStage: 'monarch',
    allowedLocations: ['imperial_palace', 'golden_capital'],
    description:
      'เบื้องหน้าบัลลังก์มังกร ขุนนางน้อยใหญ่นับร้อยหมอบกราบถวายบังคม รอฟังพระราชโองการประจำฤดูกาลจากองค์จักรพรรดิ',
    choices: [
      {
        id: 'decree_tax_relief',
        label: 'มีพระราชโองการลดส่วยอากรและเปิดโรงทานทั่วแผ่นดิน',
        resolve: () => ({
          logText:
            'เสียงแซ่ซ้อง "ทรงพระเจริญ" ดังก้องไปทั่วแคว้น ราษฎรอยู่เย็นเป็นสุข เสียงสนับสนุนในราชสำนักและบารมีของท่านมั่นคงดุจขุนเขา',
          karmaDelta: 18,
          fameDelta: 34,
          courtSupportDelta: 8,
          statsDelta: { charm: 2, wisdom: 2 },
        }),
      },
      {
        id: 'decree_trade_expansion',
        label: 'เปิดเส้นทางคาราวานการค้าหลวงและเก็บภาษีศุลกากรใหม่',
        resolve: () => ({
          logText:
            'ขบวนสินค้าหลั่งไหลเข้าสู่เมืองหลวงดาราทอง ท้องพระคลังมั่งคั่งขึ้นอย่างรวดเร็ว พร้อมหินวิญญาณบรรณาการจากพ่อค้าต่างแดน',
          silverDelta: 420,
          stonesDelta: 12,
          fameDelta: 20,
          statsDelta: { wisdom: 2 },
        }),
      },
      {
        id: 'decree_immortal_pavilion',
        label: 'ตั้งหอสนทนาปราณเชิญผู้ฝึกตนร่วมอภิปรายศาสตร์เซียนในวัง',
        resolve: (state) => ({
          logText: state.cultivationUnlocked
            ? 'บรรยากาศในวังหลวงอบอวลด้วยไอปราณบริสุทธิ์ เหล่าเซียนพเนจรต่างมอบหินวิญญาณและแลกเปลี่ยนเคล็ดวิชาถวายแด่องค์จักรพรรดิ'
            : 'เหล่าปราชญ์และผู้ฝึกตนเข้าเฝ้าถวายเครื่องบรรณาการล้ำค่า เพิ่มพูนภูมิปัญญาและทรัพยากรแก่ราชสำนักอย่างมาก',
          qiDelta: state.cultivationUnlocked ? 300 : 0,
          stonesDelta: 16,
          silverDelta: 180,
          statsDelta: { wisdom: 2, mind: 2 },
        }),
      },
    ],
  },

  // 85. Reigning Monarch: Sect Masters Tribute (Emperor / Empress only)
  {
    id: 'evt_emperor_sect_tribute',
    title: 'เจ้าสำนักทั่วหล้าเข้าเฝ้าถวายเครื่องบรรณาการ',
    category: 'ราชบัลลังก์',
    rarity: 'legendary',
    sceneVisual: 'palace',
    weight: 10,
    requireRoyal: true,
    requireRoyalStage: 'monarch',
    allowedLocations: ['imperial_palace'],
    description:
      'ตัวแทนจากสำนักกระบี่จันทรา หุบเขาโอสถ และยอดฝีมือทั่วยุทธภพเดินทางมาเข้าเฝ้า ณ พระราชวังหลวงดาราทอง เพื่อถวายบรรณาการประจำปี',
    choices: [
      {
        id: 'tribute_elixir',
        label: 'รับเครื่องบรรณาการสายโอสถ: โอสถบัวทองคำพันกลีบ',
        resolve: () => ({
          logText:
            'ผู้อาวุโสหุบเขาโอสถถวายโอสถบัวทองคำพันกลีบและโอสถมรกตคืนชีพแด่พระองค์ เพื่อสืบสานไมตรีระหว่างราชสำนักและยุทธภพ',
          addItemIds: ['pill_golden_lotus', 'pill_vitality_elixir'],
          fameDelta: 28,
          healthDelta: 20,
        }),
      },
      {
        id: 'tribute_treasures',
        label: 'รับเครื่องบรรณาการศัสตราวุธและหินวิญญาณคลังหลวง',
        resolve: () => ({
          logText:
            'สำนักกระบี่จันทราถวาย "กระบี่ประกายดาราคราม" พร้อมหีบหินวิญญาณและตำลึงทองเป็นราชบรรณาการ',
          addItemIds: ['weapon_starlight_blade'],
          stonesDelta: 26,
          silverDelta: 300,
          fameDelta: 25,
        }),
      },
      {
        id: 'tribute_sect_alliance',
        label: 'ประกาศพระบรมราชโองการคุ้มครองฝ่ายธรรมะร่วมรักษาแผ่นดิน',
        resolve: (state) => ({
          logText:
            'เจ้าสำนักฝ่ายธรรมะต่างประสานมือคำนับรับราชโองการ ชื่อเสียงพระบารมีของพระองค์เลื่องลือไปทั้งภพมนุษย์และยุทธภพ!',
          fameDelta: 48,
          karmaDelta: 16,
          qiDelta: state.cultivationUnlocked ? 340 : 0,
          stonesDelta: 15,
          statsDelta: { charm: 3, mind: 2 },
        }),
      },
    ],
  },

  // 86. Reigning Monarch: Suppress Border Rebellion (Emperor / Empress only)
  {
    id: 'evt_emperor_rebellion_suppress',
    title: 'คลื่นกบฏชายแดนและศึกชิงอำนาจขุนนางเก่า',
    category: 'ราชบัลลังก์',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 10,
    requireRoyal: true,
    requireRoyalStage: 'monarch',
    allowedLocations: ['imperial_palace', 'golden_capital'],
    description:
      'แม่ทัพหัวเมืองชายแดนบางส่วนสมคบกับขุนนางเก่าที่ยังภักดีต่อขั้วอำนาจเดิม ก่อความวุ่นวายหวังสั่นคลอนบัลลังก์มังกรของพระองค์!',
    choices: [
      {
        id: 'rebellion_lead_army',
        label: 'เสด็จนำทัพธงมังกรออกปราบกบฏด้วยพระองค์เอง',
        requirement: { minStat: { key: 'body', value: 30 } },
        resolve: () => ({
          logText:
            'พระแสงทวนและกระบี่มังกรของพระองค์นำทัพหลวงบดขยี้กบฏราบคาบในศึกเดียว! แม่ทัพใหญ่และขุนนางทั้งราชสำนักต่างยอมสยบอย่างแท้จริง',
          fameDelta: 40,
          courtSupportDelta: 10,
          generalLoyaltyDelta: 12,
          silverDelta: 280,
          statsDelta: { body: 3, mind: 2 },
        }),
      },
      {
        id: 'rebellion_strategist',
        label: 'ส่งแผนยุทธการลับตัดเสบียงและยุให้แกนนำแตกคอกันเอง',
        requirement: { minStat: { key: 'wisdom', value: 28 } },
        resolve: () => ({
          logText:
            'ไม่ทันต้องเสียเลือดเนื้อมาก กลุ่มกบฏก็แตกสลายและส่งหัวหน้ามามอบตัวต่อหน้าพระที่นั่ง ทรัพย์สินที่ยึดได้ถูกนำเข้าคลังหลวงทั้งหมด',
          courtSupportDelta: 9,
          generalLoyaltyDelta: 6,
          fameDelta: 28,
          silverDelta: 240,
          stonesDelta: 10,
          statsDelta: { wisdom: 3 },
        }),
      },
      {
        id: 'rebellion_immortal_awe',
        label: 'ปลดปล่อยไอปราณระดับเซียนสยบกองทัพกบฏจากฟากฟ้า',
        hint: 'แสดงอภินิหารพลังเซียนให้ศัตรูยอมจำนนโดยไร้การต้านทาน',
        requirement: { minRealmIndex: 3 },
        resolve: () => ({
          logText:
            'แรงกดดันปราณอันยิ่งใหญ่ดุจเทพเจ้าลงทัณฑ์ทำให้ทหารกบฏนับหมื่นทิ้งอาวุธคุกเข่ายอมจำนน! แม่ทัพหลวงต่างยำเกรงในพระบารมีอย่างสูงสุด',
          fameDelta: 55,
          courtSupportDelta: 15,
          generalLoyaltyDelta: 15,
          stonesDelta: 24,
          statsDelta: { mind: 3, charm: 2 },
        }),
      },
    ],
  },

  // 87. Royal Guard Martial Training (Auto, Age 7+)
  {
    id: 'evt_royal_imperial_guards_auto',
    title: 'ฝึกเพลงทวนและกระบี่กับแม่ทัพองครักษ์หลวง',
    category: 'ราชสำนัก',
    rarity: 'common',
    sceneVisual: 'palace',
    weight: 10,
    minAgeYears: 7,
    requireRoyal: true,
    allowedLocations: ['imperial_palace', 'royal_bedchamber'],
    description:
      'แม่ทัพใหญ่แห่งหน่วยองครักษ์เสื้อมังกรนำท่านฝึกซ้อมกระบวนท่ายุทธ์มาตรฐานราชวงศ์ ณ ลานฝึกในวังหลวง',
    autoOutcome: (state) => ({
      logText:
        'เหงื่อโทรมกายบนลานหินหยกช่วยขัดเกลาร่างกายและจิตใจของท่านให้แข็งแกร่งยิ่งขึ้น พร้อมเบี้ยฝึกจากกรมกลาโหม',
      statsDelta: { body: 2, mind: 1 },
      silverDelta: 55,
      qiDelta: state.cultivationUnlocked ? 45 : 0,
      courtSupportDelta:
        state.royalSuccession?.royalRole === 'prince' ||
        state.royalSuccession?.royalRole === 'princess'
          ? 1
          : 0,
    }),
  },

  // 88. Royal Stipend & Feast (Auto, Age 4+)
  {
    id: 'evt_royal_treasury_stipend_auto',
    title: 'เบี้ยหวัดและเครื่องเสวยแห่งราชวงศ์ดาราทอง',
    category: 'ราชวงศ์',
    rarity: 'uncommon',
    sceneVisual: 'palace',
    weight: 11,
    minAgeYears: 4,
    requireRoyal: true,
    allowedLocations: ['imperial_palace', 'royal_bedchamber', 'golden_capital'],
    description:
      'กรมวังเบิกจ่ายเบี้ยหวัดประจำฤดูกาล ผ้าไหมแพรพรรณ และโอสถบำรุงพระวรกายถวายแด่เชื้อพระวงศ์',
    autoOutcome: (state) => {
      const isMonarch =
        state.royalSuccession?.royalRole === 'emperor' ||
        state.royalSuccession?.royalRole === 'empress';
      return {
        logText: isMonarch
          ? 'คลังหลวงจัดส่งราชทรัพย์และโอสถบำรุงชั้นเลิศถวายแด่องค์จักรพรรดิ สุขภาพและพระบารมีเปี่ยมล้น'
          : 'ท่านได้รับเบี้ยหวัดประจำเดือนพร้อมเสื้อคลุมแพรไหมและยาบำรุงชั้นดีจากกรมวัง',
        silverDelta: isMonarch ? 220 : 110,
        healthDelta: 10,
        statsDelta: { charm: 1, luck: 1 },
      };
    },
  },

  // 89. Imperial Physician Elixir (Auto, Age 8+)
  {
    id: 'evt_royal_imperial_alchemy_auto',
    title: 'หมอหลวงถวายโอสถบำรุงพระวรกาย',
    category: 'ราชสำนัก',
    rarity: 'uncommon',
    sceneVisual: 'palace',
    weight: 9,
    minAgeYears: 8,
    requireRoyal: true,
    allowedLocations: ['imperial_palace', 'royal_bedchamber'],
    description:
      'หัวหน้าหมอหลวงประจำสำนักโอสถวังหลวงตรวจชีพจรและจัดปรุงยาบำรุงพิเศษถวายแก่ท่าน',
    autoOutcome: (state) => ({
      logText: state.cultivationUnlocked
        ? 'โอสถทิพย์จากสำนักหมอหลวงช่วยชำระชีพจรและเพิ่มพูนลมปราณให้ไหลเวียนคล่องตัวขึ้นมาก'
        : 'ยาบำรุงสูตรลับของวังหลวงช่วยเสริมความแข็งแรงของร่างกายและสติปัญญาให้สมบูรณ์ยิ่งขึ้น',
      healthDelta: 16,
      qiDelta: state.cultivationUnlocked ? 95 : 0,
      statsDelta: { body: 1, wisdom: 1 },
      addItemIds: Math.random() < 0.35 ? ['pill_healing_jade'] : undefined,
    }),
  },

  // 90. Rank 3+ Official Major Palace Summons (Leads official into Imperial Palace scene)
  {
    id: 'evt_official_rank3_palace_summons',
    title: 'ราชโองการด่วนเรียกขุนนางชั้นผู้ใหญ่เข้าเฝ้า ณ พระราชวังหลวง',
    category: 'ราชสำนักชั้นสูง',
    rarity: 'rare',
    sceneVisual: 'palace',
    weight: 14,
    requiresOfficial: true,
    maxOfficialRank: 3,
    description:
      'ในฐานะขุนนางชั้นผู้ใหญ่ตั้งแต่ขั้น 3 ขึ้นไป ท่านได้รับตราหยกอัญเชิญด่วนให้ก้าวเข้าสู่ลานพระราชวังหลวงดาราทอง เพื่อถวายรายงานกิจการบ้านเมืองครั้งสำคัญต่อหน้าพระพักตร์!',
    choices: [
      {
        id: 'rank3_present_grand_memorial',
        label: 'ก้าวขึ้นบันไดมังกรถวายฎีกาปฏิรูปบ้านเมืองและคลังหลวง',
        resolve: (state) => {
          const bonusMerit = state.stats.wisdom >= 30 ? 110 : 75;
          return {
            logText:
              'ท่านเดินผ่านลานศิลาพระราชวังหลวงเข้าถวายฎีกาอย่างสง่างาม ข้อเสนออันแหลมคมได้รับพระราชทานรางวัลทองคำและบันทึกความดีชอบชั้นสูงสุด!',
            moveLocation: 'imperial_palace',
            officialMeritDelta: bonusMerit,
            silverDelta: 240,
            fameDelta: 42,
            statsDelta: { wisdom: 2, charm: 2 },
          };
        },
      },
      {
        id: 'rank3_military_strategy_brief',
        label: 'หารือยุทธศาสตร์ป้องกันชายแดนร่วมกับแม่ทัพหลวงหน้าพระที่นั่ง',
        resolve: () => ({
          logText:
            'แผนส่งเสบียงและจัดวางกำลังพลของท่านได้รับเสียงปรบมือจากฝ่ายบู๊และฝ่ายบุ๋น ก้าวเข้าสู่ศูนย์กลางอำนาจแห่งพระราชวังหลวงอย่างเต็มภาคภูมิ!',
          moveLocation: 'imperial_palace',
          officialMeritDelta: 85,
          silverDelta: 180,
          fameDelta: 36,
          statsDelta: { mind: 2, body: 1 },
          generalLoyaltyDelta: 4,
        }),
      },
      {
        id: 'rank3_inspect_imperial_archives',
        label: 'ตรวจสอบสารบบขุนนางและรับเบี้ยเลี้ยงพิเศษในเขตพระราชฐาน',
        resolve: () => ({
          logText:
            'การเข้าเฝ้าในเขตพระราชวังหลวงช่วยเปิดหูเปิดตาและเชื่อมสัมพันธ์กับเสนาบดีระดับสูง พร้อมรับเบี้ยบำเหน็จชั้นขุนนางผู้ใหญ่',
          moveLocation: 'imperial_palace',
          officialMeritDelta: 65,
          silverDelta: 290,
          fameDelta: 24,
          statsDelta: { luck: 2, wisdom: 1 },
        }),
      },
    ],
  },

  // 91. Rank 3+ Official Major Imperial Cabinet Crisis
  {
    id: 'evt_official_rank3_imperial_council',
    title: 'มหาประชุมลับคณะเสนาบดี ณ พระราชวังหลวงดาราทอง',
    category: 'ราชสำนักชั้นสูง',
    rarity: 'legendary',
    sceneVisual: 'palace',
    weight: 10,
    requiresOfficial: true,
    maxOfficialRank: 3,
    description:
      'ประตูใหญ่พระราชวังหลวงเปิดรับเฉพาะขุนนางขั้น 3 ขึ้นไปเท่านั้น! มีข่าวกรองว่าขบวนทูตต่างแคว้นกำลังยื่นคำขาดกดดันพรมแดน ราชสำนักต้องการคำตัดสินใจจากเสนาบดีหลักทันที',
    choices: [
      {
        id: 'council_diplomatic_triumph',
        label: 'อาสาเจรจาหักล้างข้อเรียกร้องทูตต่างแคว้นด้วยโวหารและหลักฐาน',
        requirement: { minStat: { key: 'wisdom', value: 26 } },
        resolve: () => ({
          logText:
            'ถ้อยแถลงอันเด็ดขาดของท่านกลางลานพระราชวังหลวงทำให้คณะทูตต่างแคว้นจำนนต่อเหตุผล! ราชสำนักสรรเสริญท่านเป็นเสาหลักแผ่นดิน',
          moveLocation: 'imperial_palace',
          officialMeritDelta: 135,
          fameDelta: 65,
          silverDelta: 350,
          karmaDelta: 12,
          statsDelta: { wisdom: 3, charm: 2 },
        }),
      },
      {
        id: 'council_secret_gift_reward',
        label: 'วางแผนสืบราชการลับและยึดทรัพย์ขุนนางไส้ศึกส่งเข้าคลังหลวง',
        requirement: { minStat: { key: 'mind', value: 24 } },
        resolve: () => ({
          logText:
            'ท่านเปิดโปงไส้ศึกที่ลอบส่งข่าวให้ต่างแคว้นได้ทันก่อนการประชุมจะจบลง ได้รับรางวัลล้ำค่าจากคลังพระราชวังหลวง!',
          moveLocation: 'imperial_palace',
          officialMeritDelta: 120,
          silverDelta: 320,
          stonesDelta: 14,
          addItemIds: ['pill_vitality_elixir'],
          fameDelta: 48,
        }),
      },
      {
        id: 'council_steadfast_counsel',
        label: 'ถวายความเห็นอย่างรอบคอบเพื่อรักษาเสถียรภาพของราชสำนัก',
        resolve: () => ({
          logText:
            'ท่าทีสุขุมรอบคอบของท่านช่วยประสานรอยร้าวระหว่างขุนนางสองขั้วภายในพระราชวังหลวง ได้รับความไว้วางใจเพิ่มขึ้นอย่างมั่นคง',
          moveLocation: 'imperial_palace',
          officialMeritDelta: 75,
          silverDelta: 180,
          fameDelta: 30,
          statsDelta: { mind: 2, charm: 1 },
        }),
      },
    ],
  },

  // 92. Reigning Monarch: General Loyalty Crisis (Monarch only)
  {
    id: 'evt_emperor_general_loyalty_crisis',
    title: 'แม่ทัพหลวงขอเข้าเฝ้าทวงสิทธิ์คุมทัพและงบบำรุงกองพล',
    category: 'ราชบัลลังก์',
    rarity: 'rare',
    sceneVisual: 'palace',
    weight: 12,
    requireRoyal: true,
    requireRoyalStage: 'monarch',
    allowedLocations: ['imperial_palace', 'golden_capital'],
    description:
      'แม่ทัพใหญ่คุมกำลังทหารนับแสนเดินขึ้นบันไดมังกรเข้าเฝ้า พร้อมฎีกาขอขึ้นเบี้ยเลี้ยงกองทัพและขยายอำนาจสั่งการชายแดน ท่าทีแข็งกร้าวจนเหล่าขุนนางต่างจับตามอง!',
    choices: [
      {
        id: 'general_grant_generous_bonus',
        label: 'อนุมัติงบบำรุงกองทัพและพระราชทานทองคำปลอบขวัญแม่ทัพ (ใช้ 220 ตำลึง)',
        requirement: { minSilver: 220 },
        resolve: () => ({
          logText:
            'แม่ทัพหลวงคุกเข่าคำนับรับพระราชทานอย่างซาบซึ้ง กองทัพกลับมาภักดีต่อราชบัลลังก์อย่างเหนียวแน่นยิ่งขึ้น',
          silverDelta: -220,
          generalLoyaltyDelta: 18,
          courtSupportDelta: 4,
          fameDelta: 18,
        }),
      },
      {
        id: 'general_diplomatic_reassure',
        label: 'ตรัสปลอบขวัญอย่างให้เกียรติและเลื่อนยศบุตรหลานในสกุลแม่ทัพ',
        resolve: (state) => {
          const charmed = state.stats.charm + state.stats.wisdom >= 48;
          return {
            logText: charmed
              ? 'พระวาจาอันเปี่ยมบารมีทำให้แม่ทัพหลวงซาบซึ้งในพระมหากรุณาธิคุณ ยอมถอนข้อเรียกร้องบางส่วนโดยดี'
              : 'แม่ทัพหลวงแม้ยอมรับคำตรัสแต่ในใจยังขุ่นเคืองที่ไม่ได้รับงบประมาณเต็มจำนวน',
            generalLoyaltyDelta: charmed ? 10 : -8,
            courtSupportDelta: charmed ? 3 : -2,
            statsDelta: { charm: 1 },
          };
        },
      },
      {
        id: 'general_rebuke_and_reject',
        label: 'ตำหนิอย่างรุนแรงและปฏิเสธฎีกาเพื่อรวบอำนาจทหารไว้ที่พระองค์เอง',
        hint: 'ระวัง! ความภักดีของแม่ทัพจะลดฮวบและเสี่ยงต่อการทรยศชิงบัลลังก์!',
        resolve: () => ({
          logText:
            'แม่ทัพหลวงหน้าถอดสี เดินออกจากท้องพระโรงด้วยความแค้นเคือง! หากไม่รีบคลี่คลายหรือเตรียมรับมือ อาจเกิดเหตุไม่คาดฝันขึ้นได้',
          generalLoyaltyDelta: -24,
          courtSupportDelta: 6,
          fameDelta: 15,
          statsDelta: { mind: 2 },
        }),
      },
    ],
  },

  // 93. Countryside Meadow: Herdboy & Grazing Buffalo by the Lotus Pond
  {
    id: 'evt_meadow_buffalo_herdboy',
    title: 'เด็กเลี้ยงกระบือริมสระบัว',
    category: 'พบพานกลางทุ่ง',
    rarity: 'uncommon',
    sceneVisual: 'meadow',
    weight: 11,
    preferredLifestyles: ['chore', 'social', 'hunt'],
    description:
      'ระหว่างเดินทางผ่านทุ่งนาขั้นบันไดและสระบัวใส ท่านพบเด็กเลี้ยงกระบือยืนยิ้มอยู่ริมสะพานไม้ ขณะที่เจ้ากระบือตัวโตกำลังก้มเล็มและเคี้ยวหญ้าอย่างสบายอารมณ์ เด็กน้อยเอ่ยทักอย่างเป็นมิตรว่า "เดินทางมาไกลเหนื่อยไหมขอรับ แวะพักชมสระบัวและดื่มน้ำเย็นสักครู่ก่อนเถิด"',
    choices: [
      {
        id: 'chat_herdboy_tea',
        label: 'ยืนสนทนาริมคันนาและชมกระบือเล็มหญ้าอย่างผ่อนคลาย',
        hint: 'ฟื้นสุขภาพ +8, เสน่ห์ +2, ชื่อเสียง +4',
        resolve: () => ({
          logText:
            'เสียงลมเย็นพัดผ่านผิวน้ำสระบัวพร้อมเสียงสนทนาเรียบง่ายทำให้จิตใจท่านปลอดโปร่งขึ้นมาก',
          healthDelta: 8,
          fameDelta: 4,
          statsDelta: { charm: 2 },
        }),
      },
      {
        id: 'help_feed_buffalo',
        label: 'ช่วยเด็กน้อยเกี่ยวหญ้าอ่อนป้อนเจ้ากระบือริมรั้วไม้',
        hint: 'กายา +2, ได้รับ +18 ตำลึง และสมุนไพร',
        resolve: () => ({
          logText:
            'เจ้ากระบือเคี้ยวหญ้าอ่อนอย่างเอร็ดอร่อย เด็กน้อยดีใจจึงมอบหญ้าวิญญาณที่เก็บได้จากคันนาให้ท่านเป็นการตอบแทน',
          silverDelta: 18,
          statsDelta: { body: 2, luck: 1 },
          addItemIds: ['herb_spirit_grass'],
        }),
      },
      {
        id: 'gift_coin_kid',
        label: 'มอบเบี้ยเล็กน้อยเป็นสินน้ำใจให้เด็กน้อย (ใช้ 15 ตำลึง)',
        hint: 'เสน่ห์ +2, โชค +2, ความดี +4',
        requirement: { minSilver: 15 },
        resolve: () => ({
          logText:
            'เด็กน้อยรับตำลึงพร้อมค้อมคำนับด้วยความตื้นตัน กลิ่นดอกบัวและรอยยิ้มบริสุทธิ์ช่วยเสริมวาสนาให้ท่านอย่างน่าประหลาด',
          silverDelta: -15,
          fameDelta: 8,
          karmaDelta: 4,
          statsDelta: { charm: 2, luck: 2 },
        }),
      },
    ],
  },

  // 94. Countryside Meadow: Wandering Scholar by the Lotus Pond
  {
    id: 'evt_meadow_lotus_scholar',
    title: 'บัณฑิตพเนจรข้างสระบัว',
    category: 'สนทนาวิสาสะ',
    rarity: 'uncommon',
    sceneVisual: 'meadow',
    weight: 9,
    preferredLifestyles: ['chore', 'social', 'study', 'alchemy'],
    description:
      'สายลมพัดกลิ่นหอมของดอกบัวชมพูโชยมาจากกลางสระน้ำ บัณฑิตชุดครามผู้หนึ่งกำลังยืนมองนาขั้นบันไดและกระบือที่กำลังเคี้ยวหญ้าอย่างสงบ เขาหันมาค้อมคำนับทักทายท่านพลางชวนสนทนาแลกเปลี่ยนมุมมองชีวิต',
    choices: [
      {
        id: 'discuss_nature',
        label: 'สนทนาเรื่องวิถีธรรมชาติและความสงบแห่งท้องทุ่ง',
        hint: 'จิตใจ +2, ปัญญา +2 และปราณ/ความรู้',
        resolve: (state) => ({
          logText:
            'ถ้อยคำคมคายริมสระบัวเปิดโลกทัศน์ให้ท่านอย่างลึกซึ้ง ท่ามกลางภาพกระบือกินหญ้าอย่างไม่เร่งร้อน',
          qiDelta: state.cultivationUnlocked ? 65 : 0,
          studyScoreDelta: state.cultivationUnlocked ? 0 : 8,
          statsDelta: { mind: 2, wisdom: 2 },
        }),
      },
      {
        id: 'exchange_travel_rumors',
        label: 'แลกเปลี่ยนข่าวสารการเดินทางและลู่ทางค้าขาย',
        hint: 'ได้รับ +35 ตำลึง, เสน่ห์ +2, ชื่อเสียง +6',
        resolve: () => ({
          logText:
            'บัณฑิตพเนจรบอกเล่าเส้นทางลัดและข่าวสารบ้านเมืองสำคัญ ทำให้ท่านได้ทั้งมิตรภาพและเบี้ยเดินทางเพิ่ม',
          silverDelta: 35,
          fameDelta: 6,
          statsDelta: { charm: 2 },
        }),
      },
      {
        id: 'ask_herbal_secret',
        label: 'สอบถามแหล่งสมุนไพรริมลำธารและบัวสวรรค์',
        hint: 'ปัญญา +1 และได้สมุนไพร 2 ชนิด',
        resolve: () => ({
          logText:
            'บัณฑิตชี้จุดริมตลิ่งฝั่งศาลากลางทุ่ง ท่านจึงเก็บกลีบบัวจันทราและหญ้าวิญญาณติดตัวมาได้ไม่น้อย',
          statsDelta: { wisdom: 1 },
          addItemIds: ['herb_moon_petal', 'herb_spirit_grass'],
        }),
      },
    ],
  },

  // 95. Countryside Meadow: Village Uncle & Buffalo Rest
  {
    id: 'evt_meadow_traveling_farmer',
    title: 'ลุงชาวนากับกระบือคู่ใจริมคันนา',
    category: 'วิถีชนบท',
    rarity: 'common',
    sceneVisual: 'meadow',
    weight: 12,
    preferredLifestyles: ['chore', 'social', 'hunt'],
    description:
      'แสงแดดอ่อนทอประกายบนนาขั้นบันไดสีเขียวสด ลุงชาวนากำลังพากระบือแวะพักเคี้ยวหญ้าใกล้รั้วไม้ริมทาง พอเห็นท่านเดินผ่านมาจึงกวักมือเรียก "แวะดื่มน้ำเย็นและพูดคุยกันก่อนเถิด ไม่ว่าท่านจะมาจากฐานะใด เมื่อมาถึงทุ่งนานี้ก็ล้วนเป็นคนกันเอง!"',
    choices: [
      {
        id: 'help_plow_ridge',
        label: 'ลงมือช่วยลุงชาวนาซ่อมคันนาและดูแลแปลงข้าว',
        hint: 'กายา +3, +28 ตำลึง, ความดี +5 (เสียสุขภาพเล็กน้อย)',
        resolve: () => ({
          logText:
            'เหงื่อไหลไคลย้อยแต่เปี่ยมด้วยความภูมิใจ ลุงชาวนาแบ่งค่าแรงและข้าวสารตากแห้งให้ท่านอย่างเอื้อเฟื้อ',
          healthDelta: -3,
          silverDelta: 28,
          karmaDelta: 5,
          statsDelta: { body: 3 },
        }),
      },
      {
        id: 'share_meal_chat',
        label: 'นั่งสนทนาเรื่องฟ้าฝนและฤดูกาลริมสระบัว',
        hint: 'สุขภาพ +10, เสน่ห์ +2, โชค +1',
        resolve: () => ({
          logText:
            'น้ำเย็นชื่นใจและเรื่องเล่าชีวิตชาวนาทำให้ท่านรู้สึกอบอุ่นและมีกำลังใจในการเดินทางต่อ',
          healthDelta: 10,
          statsDelta: { charm: 2, luck: 1 },
        }),
      },
      {
        id: 'inspect_ancient_stone',
        label: 'สังเกตประกายประหลาดใต้ก้อนหินริมตลิ่งระหว่างคุย',
        hint: 'โชค +2 และมีโอกาสพบของล้ำค่า',
        resolve: (state) => ({
          logText: state.cultivationUnlocked
            ? 'ใต้โขดหินริมสระบัวซ่อนผลึกหินวิญญาณบริสุทธิ์เอาไว้! ท่านเก็บขึ้นมาพร้อมดูดซับไอปราณสดชื่น'
            : 'ใต้โขดหินริมสระบัวมีก้อนแร่เงางามตกค้างอยู่ ลุงชาวนาจึงยกให้ท่านนำไปแลกเป็นตำลึงได้ถึง 45 ตำลึง',
          stonesDelta: state.cultivationUnlocked ? 3 : 0,
          qiDelta: state.cultivationUnlocked ? 40 : 0,
          silverDelta: state.cultivationUnlocked ? 0 : 45,
          statsDelta: { luck: 2 },
        }),
      },
    ],
  },

  // 96. Countryside Meadow: Old Hermit by the Rice Terrace Pavilion
  {
    id: 'evt_meadow_lotus_hermit_encounter',
    title: 'ผู้เฒ่าริมศาลาทุ่งนาและสระบัว',
    category: 'วาสนาชวนทึ่ง',
    rarity: 'rare',
    sceneVisual: 'meadow',
    weight: 7,
    preferredLifestyles: ['chore', 'social', 'hunt', 'alchemy', 'meditate'],
    description:
      'ริมศาลาไม้กลางทุ่งนาและสระบัว ท่านได้พบผู้เฒ่าผมดอกเลายืนมองกระบือเคี้ยวหญ้าอย่างใจเย็น เขากล่าวทักด้วยน้ำเสียงเปี่ยมเมตตาว่า "ไม่ว่าจะเป็นราชนิกูล ขุนนาง ผู้ฝึกเซียน หรือชาวบ้านร้านตลาด เมื่อก้าวมาถึงทุ่งนาสระบัวแห่งนี้ ล้วนได้ยินเสียงลมเดียวกัน"',
    choices: [
      {
        id: 'bow_and_listen',
        label: 'ค้อมคำนับรับฟังคำชี้แนะอันลึกซึ้งจากผู้เฒ่า',
        hint: 'จิตใจ +3, ปัญญา +2, โชค +2 และปราณ/ความรู้',
        resolve: (state) => ({
          logText:
            'คำกล่าวเพียงไม่กี่ประโยคของผู้เฒ่าเปรียบดั่งสายน้ำเย็นชโลมจิตใจ ทำให้สติปัญญาและปราณในกายหมุนเวียนคล่องแคล่วขึ้นอย่างยิ่ง',
          qiDelta: state.cultivationUnlocked ? 110 : 0,
          studyScoreDelta: state.cultivationUnlocked ? 0 : 10,
          statsDelta: { mind: 3, wisdom: 2, luck: 2 },
        }),
      },
      {
        id: 'present_tea_silver',
        label: 'มอบเบี้ยค่าสุราชาเล็กน้อยเป็นคารวะ (ใช้ 30 ตำลึง)',
        hint: 'ได้รับโอสถฟื้นฟูและเหรียญนำโชค',
        requirement: { minSilver: 30 },
        resolve: () => ({
          logText:
            'ผู้เฒ่ายิ้มอย่างพึงใจแล้วล้วงขวดโอสถและเหรียญพยากรณ์โบราณมอบให้ท่านก่อนเดินหายไปตามคันนา',
          silverDelta: -30,
          statsDelta: { charm: 2 },
          addItemIds: ['pill_vitality_elixir', 'treasure_fortune_coin'],
        }),
      },
      {
        id: 'enjoy_quiet_moment',
        label: 'ยืนชมสระบัวและกระบือกินหญ้าอย่างสงบเคียงข้างผู้เฒ่า',
        hint: 'สุขภาพ +15, จิตใจ +2, ชื่อเสียง +10',
        resolve: () => ({
          logText:
            'ช่วงเวลาสั้นๆ แห่งความสงบท่ามกลางธรรมชาติช่วยสมานความเหนื่อยล้าทั้งหมดจนหมดสิ้น',
          healthDelta: 15,
          fameDelta: 10,
          statsDelta: { mind: 2 },
        }),
      },
    ],
  },

  // 97. Childhood Event: Carry Water From Well (Auto)
  {
    id: 'evt_child_fetch_water',
    title: 'ช่วยครอบครัวตักน้ำจากบ่อหมู่บ้าน',
    category: 'ชีวิตวัยเยาว์',
    rarity: 'common',
    sceneVisual: 'town',
    weight: 10,
    minAgeYears: 4,
    maxAgeYears: 13,
    description: 'ยามเช้าในหมู่บ้าน เด็กน้อยช่วยครอบครัวตักน้ำจากบ่อศิลาหน้าตรอกกลับเรือน',
    autoOutcome: (state) => {
      const bonusBody = state.lifeFocus === 'body' ? 2 : 1;
      return {
        logText:
          'ท่านช่วยแม่หิ้วถังน้ำไม้จากบ่อกลางหมู่บ้านกลับเรือนทุกเช้า แม้แขนเล็กจะล้าอยู่บ้างแต่ร่างกายกลับแข็งแรงและคล่องแคล่วขึ้น',
        statsDelta: { body: bonusBody },
        personalityDelta: { diligent: 2, kind: 1 },
        silverDelta: 6,
      };
    },
  },

  // 98. Childhood Event: Catch Fish in the Stream (Choice)
  {
    id: 'evt_child_stream_fishing',
    title: 'จับปลาในลำธารหลังหมู่บ้าน',
    category: 'ชีวิตวัยเยาว์',
    rarity: 'common',
    sceneVisual: 'meadow',
    weight: 9,
    minAgeYears: 5,
    maxAgeYears: 14,
    description:
      'แดดยามบ่ายสาดส่องลงบนลำธารใสหลังหมู่บ้าน ฝูงปลาตัวน้อยแหวกว่ายใต้โขดหิน เด็กน้อยจะใช้เวลาช่วงนี้ทำอะไร?',
    choices: [
      {
        id: 'catch_fish_hands',
        label: 'ถลกขากางเกงลงน้ำไล่จับปลามือเปล่า',
        hint: '+2 กายา · +1 โชคลาภ · +12 ตำลึง',
        resolve: () => ({
          logText:
            'ท่านลุยน้ำจับปลาได้อย่างคล่องแคล่ว แบ่งปันให้เพื่อนบ้านและนำไปแลกเบี้ยเล็กน้อยกลับมาฝากครอบครัว',
          statsDelta: { body: 2, luck: 1 },
          silverDelta: 12,
        }),
      },
      {
        id: 'observe_water_flow',
        label: 'นั่งสังเกตกระแสน้ำและการเคลื่อนไหวของปลา',
        hint: '+2 ปัญญา · +2 จิตใจ',
        resolve: () => ({
          logText:
            'ท่านเฝ้าดูจังหวะน้ำไหลอย่างเงียบสงบ จิตใจนิ่งลึกและเข้าใจจังหวะธรรมชาติเกินเด็กวัยเดียวกัน',
          statsDelta: { wisdom: 2, mind: 2 },
        }),
      },
    ],
  },

  // 99. Childhood Event: Marbles with Neighbor Kids (Auto)
  {
    id: 'evt_child_play_marbles',
    title: 'เล่นลูกแก้วกับเด็กข้างบ้าน',
    category: 'ชีวิตวัยเยาว์',
    rarity: 'common',
    sceneVisual: 'town',
    weight: 9,
    minAgeYears: 4,
    maxAgeYears: 12,
    description: 'ช่วงบ่ายอันสดใสใต้ต้นไทรกลางหมู่บ้านกับเหล่าสหายวัยเยาว์',
    autoOutcome: () => ({
      logText:
        'ท่านชวนเด็กๆ ข้างบ้านมาดีดลูกแก้วและแบ่งขนมกันใต้ร่มไทร เสียงหัวเราะสดใสทำให้ทุกคนเอ็นดูท่านมากยิ่งขึ้น',
      statsDelta: { charm: 2, luck: 1 },
      personalityDelta: { kind: 1, faithful: 1 },
      fameDelta: 2,
    }),
  },

  // 100. Childhood Event: Fierce Dog Chase (Choice)
  {
    id: 'evt_child_fierce_dog',
    title: 'สุนัขดุไล่กวดกลางตรอก',
    category: 'ชีวิตวัยเยาว์',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 7,
    minAgeYears: 5,
    maxAgeYears: 14,
    description:
      'ระหว่างเดินผ่านตรอกท้ายหมู่บ้าน สุนัขเฝ้าบ้านตัวใหญ่เห่ากรรโชกพุ่งเข้าใส่ท่าน!',
    choices: [
      {
        id: 'sprint_away',
        label: 'ออกวิ่งสุดฝีเท้าหลบข้ามรั้วไม้',
        hint: '+2 กายา (หากฝึกเน้นเอาชีวิตรอดจะหลบพ้นไร้รอยขีดข่วน)',
        resolve: (state) => {
          const safe = state.lifeFocus === 'survival' || state.stats.body >= 14;
          return {
            logText: safe
              ? 'ท่านไหวตัวทัน กระโดดข้ามรั้วไม้ได้อย่างคล่องแคล่วโดยไม่เป็นรอยขีดข่วนแม้แต่น้อย!'
              : 'ท่านวิ่งหนีสุดชีวิตจนสะดุดล้มถลอกเล็กน้อย แต่ก็ฝึกฝีเท้าให้ว่องไวขึ้นมาก',
            statsDelta: { body: 2 },
            healthDelta: safe ? 0 : -4,
          };
        },
      },
      {
        id: 'calm_stand_ground',
        label: 'ตั้งสติจ้องตาไม่ถอยและโยนก้อนหินเบี่ยงความสนใจ',
        hint: '+2 จิตใจ · +1 ปัญญา',
        resolve: () => ({
          logText:
            'ท่านไม่ตื่นตระหนก โยนก้อนหินออกไปด้านข้างจนเจ้าสุนัขหลงทิศและล่าถอยไปเอง',
          statsDelta: { mind: 2, wisdom: 1 },
          personalityDelta: { ambitious: 1 },
        }),
      },
    ],
  },

  // 101. Teen Event: Wooden Sword Under the Banyan Tree (Auto)
  {
    id: 'evt_teen_wooden_sword',
    title: 'ฝึกกระบี่ไม้ใต้ร่มไทร',
    category: 'วัยรุ่นมุ่งมั่น',
    rarity: 'common',
    sceneVisual: 'town',
    weight: 9,
    minAgeYears: 10,
    maxAgeYears: 15,
    description: 'เยาวชนถือกระบี่ไม้ฝึกฟันลมฝึกพื้นฐานวรยุทธ์อย่างขยันขันแข็ง',
    autoOutcome: () => ({
      logText:
        'ท่านเหลากิ่งไม้เป็นกระบี่แล้วฝึกฟันลมเป็นร้อยครั้งใต้ต้นไทรจนเหงื่อชุ่มกาย พื้นฐานกล้ามเนื้อและสมาธิมั่นคงขึ้นมาก',
      statsDelta: { body: 2, mind: 1 },
      personalityDelta: { diligent: 2, ambitious: 1 },
    }),
  },

  // 102. Teen Event: Elder's Tales of Immortals (Choice)
  {
    id: 'evt_teen_immortal_tales',
    title: 'ผู้เฒ่าเล่านิทานเซียนเหยียบเมฆา',
    category: 'วัยรุ่นมุ่งมั่น',
    rarity: 'uncommon',
    sceneVisual: 'elder',
    weight: 8,
    minAgeYears: 9,
    maxAgeYears: 15,
    description:
      'ใต้แสงตะเกียงหน้าโรงน้ำชา ผู้เฒ่าเล่าเรื่องราวของผู้ฝึกเซียนที่ขี่กระบี่ทะยานข้ามขุนเขาและทวยเทพแห่งทวีปดาราคราม',
    choices: [
      {
        id: 'yearn_for_immortality',
        label: 'ตั้งปณิธานว่าจะเป็นผู้ฝึกเซียนให้จงได้',
        hint: '+2 จิตใจ · +3 ทะเยอทะยาน',
        resolve: () => ({
          logText:
            'ถ้อยคำของผู้เฒ่าจุดประกายความฝันอันยิ่งใหญ่ในอกของท่าน เฝ้ารอวันที่จะได้สัมผัสรากปราณเมื่ออายุครบ 15 ปี!',
          statsDelta: { mind: 2 },
          personalityDelta: { ambitious: 3, diligent: 1 },
        }),
      },
      {
        id: 'ask_scholarly_history',
        label: 'ซักถามเรื่องราวราชสำนักและประวัติศาสตร์แทน',
        hint: '+2 ปัญญา · +10 คะแนนความรู้',
        resolve: () => ({
          logText:
            'ผู้เฒ่าชื่นชมความใฝ่รู้ของท่าน จึงเล่าเกร็ดประวัติศาสตร์การสอบขุนนางและบ้านเมืองให้ฟังอย่างละเอียด',
          statsDelta: { wisdom: 2 },
          studyScoreDelta: 10,
          personalityDelta: { diligent: 2 },
        }),
      },
    ],
  },

  // ===========================================================================
  // MAJOR STORYLINE: DEMONIC PATH -> ORTHODOX PATH REDEMPTION (3 CHAPTERS + SHRINE)
  // ===========================================================================

  // 103. Redemption Story Chapter 1: Crack in the Demonic Heart at the Ancient Temple
  {
    id: 'evt_demonic_redemption_ch1',
    title: 'เหตุการณ์สำคัญ · รอยร้าวในจิตมาร ณ วัดโบราณ',
    category: 'เหตุการณ์สำคัญ · ชำระจิตมาร',
    rarity: 'legendary',
    sceneVisual: 'ruins',
    weight: 9,
    isDemonic: true,
    requiresCultivator: true,
    condition: (state) =>
      state.cultivationUnlocked &&
      (state.cultivationPath === 'demonic' || state.lifestyleId === 'demonic_cultivation') &&
      (state.redemptionStoryStage ?? 0) === 0,
    description:
      'ท่ามกลางพายุฝนและเพลิงศึกที่โหมกระหน่ำ ท่านหลบฝนเข้ามาในวัดโบราณร้างบนยอดเขา เสียงระฆังสำริดกังวานสะเทือนไปถึงตันเถียนจนปราณมารในกายสั่นไหว! หลวงตาชราผู้เฝ้าวัดกำลังปกป้องเด็กน้อยและชาวบ้านจากโจรป่าที่บุกเข้ามา ท่านเห็นสายตาสงบนิ่งของหลวงตาที่มองทะลุไอปราณมารของท่านโดยไร้ความหวาดกลัว',
    choices: [
      {
        id: 'redemption_ch1_protect_temple',
        label: 'กดข่มไอปราณมาร ช่วยคุ้มครองชาวบ้านและรับฟังคำชี้แนะจากหลวงตา',
        hint: 'เริ่มเส้นทางชำระจิตมาร (บทที่ 1/3) · +20 ความดี · +3 จิตใจ',
        recommendedBadge: 'สู่สายธรรมะ',
        resolve: () => ({
          logText:
            'ท่านตัดสินใจระงับจิตสังหาร กวาดไล่โจรป่าออกไปโดยไม่ปลิดชีพผู้ใด หลวงตาประคองประคำหยกมอบให้พร้อมกล่าวว่า "รากเหง้าแห่งธรรมะมิเคยดับสูญในใจเจ้า หากคิดหวนคืน จงตามหาสระบัวหยกพิสุทธิ์เพื่อล้างพิษชีพจร" แสงอุ่นวาบแผ่ซ่านกลางอก รอยร้าวแรกในจิตมารถูกเปิดออกแล้ว!',
          setRedemptionStage: 1,
          karmaDelta: 20,
          fameDelta: 18,
          statsDelta: { mind: 3, wisdom: 1 },
          personalityDelta: { kind: 8 },
        }),
      },
      {
        id: 'redemption_ch1_refuse_stay_demonic',
        label: 'หัวเราะเย้ยหยันคำเทศนา แล้วกลืนกินไอวิญญาณรอบวัดจากไป',
        hint: 'คงเส้นทางวิถีมารต่อไป · +150 ปราณ · -10 ความดี',
        resolve: () => ({
          logText:
            'ท่านปฏิเสธคำชี้แนะของหลวงตาแล้วหันหลังกลับสู่สายฝน ไอปราณมารในกายยิ่งเข้มข้นขึ้น ทว่าเสียงระฆังวัดโบราณยังคงแว่วก้องอยู่ในส่วนลึกของจิตใจ...',
          karmaDelta: -10,
          qiDelta: 150,
          personalityDelta: { kind: -4, ambitious: 4 },
        }),
      },
    ],
  },

  // 104. Redemption Story Chapter 2: Ordeal of the Pure Jade Lotus Pool
  {
    id: 'evt_demonic_redemption_ch2',
    title: 'เหตุการณ์สำคัญ · ทัณฑ์ชำระชีพจร ณ สระบัวหยกพิสุทธิ์',
    category: 'เหตุการณ์สำคัญ · ชำระจิตมาร',
    rarity: 'legendary',
    sceneVisual: 'elder',
    weight: 12,
    isDemonic: true,
    requiresCultivator: true,
    condition: (state) =>
      state.cultivationUnlocked &&
      (state.cultivationPath === 'demonic' || state.lifestyleId === 'demonic_cultivation') &&
      state.redemptionStoryStage === 1,
    description:
      'ตามลายแทงของหลวงตา ท่านเดินทางมาถึง "สระบัวหยกพิสุทธิ์" กลางหุบเขาเมฆขาว น้ำในสระเปล่งประกายสีเขียวมรกตอันบริสุทธิ์ เพียงแค่ก้าวเข้าใกล้ ปราณมารในชีพจรก็ดิ้นรนต่อต้านอย่างรุนแรงราวกับไฟปะทะน้ำแข็ง! หากลงไปแช่เพื่อชะล้างมลทินมาร ท่านต้องทนความเจ็บปวดแสนสาหัสที่แทบฉีกชีพจรเป็นเสี่ยงๆ',
    choices: [
      {
        id: 'redemption_ch2_endure_pool',
        label: 'ก้าวลงสู่สระบัวหยก กัดฟันทนทัณฑ์ชำระพิษปราณมารให้สิ้น',
        hint: 'คืบหน้าเส้นทางชำระจิตมาร (บทที่ 2/3) · เสียเลือดเล็กน้อย · +30 ความดี · +4 จิตใจ',
        recommendedBadge: 'ชำระชีพจร',
        resolve: (state) => {
          const strongMind = state.stats.mind >= 20;
          return {
            logText: strongMind
              ? 'เปลวแสงหยกแทรกซึมเข้าสู่ทุกเส้นชีพจร ขับไล่หมอกดำแห่งวิถีมารออกมาราวกับควันพิษ! ด้วยจิตใจที่แน่วแน่ ท่านผ่านทัณฑ์ชำระชีพจรมาได้อย่างมั่นคง เหลือเพียงด่านสุดท้ายคือการทำลายแก่นมารและรับแสงธรรมะเท่านั้น'
              : 'ความแสบร้อนปนเย็นยะเยือกแทบทำให้ท่านหมดสติ แต่ท่านไม่ยอมถอยแม้แต่ก้าวเดียว! เลือดสีคล้ำถูกขับออกจากชีพจรจนร่างเบาหวิว เหลือเพียงบททดสอบสุดท้ายก่อนหวนคืนสู่สายธรรมะโดยสมบูรณ์',
            setRedemptionStage: 2,
            healthDelta: strongMind ? -12 : -22,
            karmaDelta: 30,
            fameDelta: 22,
            statsDelta: { mind: 4, body: 2 },
            personalityDelta: { kind: 10, diligent: 5 },
          };
        },
      },
      {
        id: 'redemption_ch2_retreat_darkness',
        label: 'ทนพิษแสงบัวหยกไม่ไหว กระโจนหนีกลับสู่เงามืด',
        hint: 'หยุดพักชั่วคราว (ยังสามารถกลับมาทดสอบใหม่ได้) · -8 ความดี',
        resolve: () => ({
          logText:
            'ทันทีที่น้ำสระแตะผิว ปราณมารในกายก็ตีกลับจนท่านต้องกระโจนถอยออกมา ร่างกายสะบักสะบอมเล็กน้อย แต่ความตั้งใจที่จะละทิ้งวิถีมารยังคงรอวันที่ท่านพร้อมอีกครั้ง',
          healthDelta: -8,
          karmaDelta: -8,
          qiDelta: 90,
        }),
      },
    ],
  },

  // 105. Redemption Story Chapter 3: Tribulation of Purification — Return to the Orthodox Path
  {
    id: 'evt_demonic_redemption_ch3',
    title: 'เหตุการณ์สำคัญ · อสนีชำระมลทิน หวนคืนสู่สายธรรมะ',
    category: 'เหตุการณ์สำคัญ · ชำระจิตมาร',
    rarity: 'legendary',
    sceneVisual: 'pavilion',
    weight: 15,
    isDemonic: true,
    requiresCultivator: true,
    condition: (state) =>
      state.cultivationUnlocked &&
      (state.cultivationPath === 'demonic' || state.lifestyleId === 'demonic_cultivation') &&
      state.redemptionStoryStage === 2,
    description:
      'เมฆสีทองและอสนีบาตสีครามก่อตัวเหนือแท่นศิลาโบราณ! เงามารภายในจิตใจของท่านแยกตัวออกมาเป็นภาพมายาคู่ปรับ ชักชวนให้ท่านยึดติดพลังมืดต่อไป ขณะเดียวกันแสงดาราครามจากฟากฟ้าส่องลงมาเปิดประตูแห่งการเริ่มต้นใหม่ นี่คือวินาทีชี้ชะตาที่จะตัดสินว่าท่านจะละทิ้งวิถีมารแล้วหวนคืนสู่สายธรรมะอย่างแท้จริงหรือไม่!',
    choices: [
      {
        id: 'redemption_ch3_return_orthodox',
        label: 'สลายแก่นปราณมาร ฟาดฟันเงามายา และสาบานหวนคืนสู่วิถีธรรมะ!',
        hint: 'เปลี่ยนจาก "วิถีมาร" กลับเป็น "วิถีธรรมะ" ทันที · ล้างค่าความดีเป็นบวก · ปลดล็อกฉายา «ผู้หวนคืนสู่ธรรมะ»',
        recommendedBadge: 'กลับสู่สายธรรมะ',
        resolve: () => ({
          logText:
            'สายฟ้าสีครามฟาดผ่าลงกลางแท่นศิลา เผาผลาญเงามารในใจท่านจนสลายกลายเป็นละอองแสงบริสุทธิ์! เส้นชีพจรทั้งหมดถูกหลอมใหม่ด้วยปราณดาราครามอันสงบนิ่ง เหล่าสำนักธรรมะทั่วหล้าต่างรับรู้ถึงปณิธานอันแน่วแน่ ท่านได้ละทิ้งวิถีมารและหวนคืนสู่ "วิถีธรรมะดาราคราม" อย่างสง่างาม พร้อมรับฉายาตำนาน «ผู้หวนคืนสู่ธรรมะ»!',
          setPath: 'orthodox',
          setRedemptionStage: 3,
          karmaDelta: 45,
          fameDelta: 65,
          qiDelta: 260,
          healthDelta: 35,
          statsDelta: { mind: 5, wisdom: 3, luck: 2 },
          personalityDelta: { kind: 15, faithful: 8 },
          setTitle: 'ผู้หวนคืนสู่ธรรมะ',
        }),
      },
      {
        id: 'redemption_ch3_shatter_vow',
        label: 'ฉีกคำสาบานในเสี้ยววินาทีสุดท้าย ดูดกลืนสายฟ้าเป็นพลังมาร!',
        hint: 'คงอยู่สายมารต่อไป · รีเซ็ตเส้นทางชำระจิตมาร · +360 ปราณ · -30 ความดี',
        resolve: () => ({
          logText:
            'ท่านเลือกปฏิเสธแสงแห่งธรรมะในวินาทีสุดท้าย และกลืนกินอสนีบาตลงสู่ตันเถียนมาร! พลังปราณพุ่งทะยานมหาศาล ทว่าจิตใจจมดิ่งสู่ความมืดยิ่งกว่าเดิม',
          setRedemptionStage: 0,
          karmaDelta: -30,
          qiDelta: 360,
          fameDelta: -25,
          personalityDelta: { kind: -12, ambitious: 10 },
        }),
      },
    ],
  },

  // 106. Repeatable Ancestral Purification Shrine (if a redeemed player later re-enters demonic path)
  {
    id: 'evt_demonic_redemption_shrine',
    title: 'ศาลบรรพชนชำระจิต · ประตูหวนคืนสู่สายธรรมะ',
    category: 'เหตุการณ์สำคัญ · ชำระจิตมาร',
    rarity: 'rare',
    sceneVisual: 'pavilion',
    weight: 7,
    isDemonic: true,
    requiresCultivator: true,
    condition: (state) =>
      state.cultivationUnlocked &&
      (state.cultivationPath === 'demonic' || state.lifestyleId === 'demonic_cultivation') &&
      (state.redemptionStoryStage ?? 0) === 0 &&
      state.unlockedTitleIds.includes('title_redeemed_saint'),
    description:
      'แม้ท่านจะหวนกลับไปพึ่งพาพลังมารอีกครั้ง แต่ศาลบรรพชนกลางม่านหมอกยังคงส่องแสงเรืองรองรอคอยผู้ที่เคยตั้งปณิธานแห่งธรรมะ ผู้อาวุโสเฝ้าศาลเอ่ยถามว่าท่านปรารถนาจะสลายปราณมารแล้วคืนสู่วิถีธรรมะอีกครั้งหรือไม่',
    choices: [
      {
        id: 'shrine_return_orthodox',
        label: 'ถวายหินวิญญาณ 10 ก้อน ประกอบพิธีชำระจิตกลับสู่วิถีธรรมะ',
        requirement: { minStones: 10 },
        hint: 'เปลี่ยนกลับเป็นสายธรรมะทันที · ล้างค่าความดีเป็นบวก',
        recommendedBadge: 'กลับสู่สายธรรมะ',
        resolve: () => ({
          logText:
            'แสงชำระจิตจากศาลบรรพชนโอบล้อมร่างท่าน ไอปราณทมิฬสลายสิ้นในชั่วพริบตา ท่านได้หวนคืนสู่เส้นทางวิถีธรรมะอีกครั้งด้วยใจที่นิ่งสงบ',
          stonesDelta: -10,
          setPath: 'orthodox',
          setRedemptionStage: 3,
          karmaDelta: 35,
          fameDelta: 20,
          statsDelta: { mind: 2 },
        }),
      },
      {
        id: 'shrine_walk_away',
        label: 'คารวะศาลบรรพชนแล้วเดินหน้าบนวิถีมารต่อไป',
        hint: 'คงสถานะสายมารเดิม',
        resolve: () => ({
          logText:
            'ท่านประสานมือคารวะศาลบรรพชนอย่างเงียบงันก่อนหันหลังเดินจากไป เส้นทางมารยังคงทอดยาวอยู่เบื้องหน้า',
          statsDelta: { mind: 1 },
        }),
      },
    ],
  },

  // ============================================================================
  // 107–109. RANDOM CITY AUCTION INVITATIONS (Event -> Travel Scene -> Auction UI)
  // ============================================================================

  // 107. Regional Auction Invitation at Sunrise Cloud Village
  {
    id: 'evt_auction_invite_village',
    title: 'ข่าวด่วน! งานประมูลสมบัติตลาดเมฆาอรุณเปิดฉากแล้ว',
    category: 'งานประมูล',
    rarity: 'rare',
    sceneVisual: 'auction',
    weight: 10,
    minAgeYears: 15,
    condition: (state) =>
      !state.travelState &&
      !state.activeAuction &&
      state.ageYears - (state.lastAuctionYear ?? -99) >= 2,
    description:
      'กองคาราวานพ่อค้าแดนใต้เพิ่งนำหีบสมบัติ โอสถหายาก และอาวุธชั้นดีมาเปิดประมูลเฉพาะกิจ ณ ลานหอประมูลตลาดหมู่บ้านเมฆาอรุณ! ข่าวแพร่สะพัดไปทั่วว่ามีของดีราคาคุ้มค่าให้ชูป้ายแย่งชิงกันสดๆ ท่านต้องการเดินทางไปร่วมงานประมูลหรือไม่?',
    choices: [
      {
        id: 'go_village_auction',
        label: 'ออกเดินทางไปร่วมงานประมูล ณ หมู่บ้านเมฆาอรุณ!',
        hint: 'เริ่มฉากเดินทางสู่ตลาดประมูล แล้วเปิดหน้าต่างเลือกประมูลไอเทมทีละรายการ (ส่วนใหญ่ใช้ตำลึง)',
        recommendedBadge: 'ไปงานประมูล',
        resolve: () => ({
          logText:
            'ท่านจัดเตรียมถุงเงินและออกเดินทางมุ่งหน้าสู่ลานประมูลสมบัติหมู่บ้านเมฆาอรุณทันที!',
          fameDelta: 4,
          startTravel: {
            locationId: 'village',
            purpose: 'เดินทางไปร่วมงานประมูลตลาดเมฆาอรุณ',
            sceneType: 'travel',
            sceneOverride: 'auction',
            startAuctionOnArrival: {
              hostLocationId: 'village',
              hostLocationName: 'หมู่บ้านเมฆาอรุณ',
              tier: 'regional',
              title: 'งานประมูลสมบัติตลาดเมฆาอรุณ',
            },
          },
        }),
      },
      {
        id: 'skip_village_auction',
        label: 'ไม่เดินทางไป — เก็บเงินและทำงานของตนต่อ',
        hint: 'ไม่เสียเวลาเดินทาง · ได้รับ +12 ตำลึงจากการค้าขายปลีกแทน',
        resolve: () => ({
          logText:
            'ท่านเลือกเก็บออมตำลึงไว้ก่อนไม่รีบร้อนเข้าร่วมประมูล และใช้เวลาสังเกตราคาสินค้าในท้องถิ่นแทน',
          silverDelta: 12,
          statsDelta: { wisdom: 1 },
        }),
      },
    ],
  },

  // 108. Imperial Grand Auction Invitation at Golden Star Capital
  {
    id: 'evt_auction_invite_capital',
    title: 'เทียบเชิญมหกรรมประมูลใหญ่ ณ เมืองหลวงดาราทอง!',
    category: 'งานประมูล',
    rarity: 'rare',
    sceneVisual: 'auction',
    weight: 9,
    minAgeYears: 16,
    condition: (state) =>
      !state.travelState &&
      !state.activeAuction &&
      state.ageYears - (state.lastAuctionYear ?? -99) >= 2 &&
      (state.silver >= 60 || state.spiritStones >= 10 || (state.merchantRank ?? 0) >= 1),
    description:
      'หอประมูลหลวงแห่งเมืองหลวงดาราทองปักธงทองประกาศเปิดมหกรรมประมูลประจำปี! เหล่าคหบดี ขุนนาง และจอมยุทธ์จากทั่วสารทิศต่างหลั่งไหลเข้าเมืองเพื่อชิงศาสตราวิเศษ โอสถล้ำค่า และของหายากระดับตำนาน ท่านต้องการเดินทางไปร่วมงานหรือไม่?',
    choices: [
      {
        id: 'go_capital_auction',
        label: 'ออกเดินทางสู่เมืองหลวงดาราทองเพื่อเข้าร่วมมหกรรมประมูล!',
        hint: 'เริ่มฉากเดินทางสู่เมืองหลวง แล้วเปิดลานประมูลระดับราชสำนัก (ใช้ทั้งตำลึงและหินวิญญาณ)',
        recommendedBadge: 'ไปงานประมูลใหญ่',
        resolve: () => ({
          logText:
            'ท่านพกเทียบเชิญประทับตราหอการค้าดาราทองขึ้นม้าออกเดินทางมุ่งหน้าสู่หอประมูลใหญ่กลางเมืองหลวง!',
          fameDelta: 6,
          startTravel: {
            locationId: 'golden_capital',
            purpose: 'เดินทางสู่มหกรรมประมูลเมืองหลวงดาราทอง',
            sceneType: 'travel',
            sceneOverride: 'auction',
            startAuctionOnArrival: {
              hostLocationId: 'golden_capital',
              hostLocationName: 'เมืองหลวงดาราทอง',
              tier: 'imperial',
              title: 'มหกรรมประมูลใหญ่หอดาราทอง',
            },
          },
        }),
      },
      {
        id: 'skip_capital_auction',
        label: 'ปฏิเสธเทียบเชิญในรอบนี้',
        hint: 'ฝากขายข่าวสารเทียบเชิญได้ +18 ตำลึง',
        resolve: () => ({
          logText:
            'ท่านยังไม่อยากลงสนามแข่งราคากับเศรษฐีเมืองหลวง จึงนำเทียบเชิญสำรองส่งต่อให้สหายและเก็บออมทรัพย์ไว้ก่อน',
          silverDelta: 18,
          statsDelta: { charm: 1 },
        }),
      },
    ],
  },

  // 109. Mystic Cultivator Auction Invitation at Alchemy Valley
  {
    id: 'evt_auction_invite_valley',
    title: 'ข่าวลับ! งานประมูลโอสถและศาสตราเร้นลับ ณ หุบเขาหมื่นบุปผา',
    category: 'งานประมูล',
    rarity: 'legendary',
    sceneVisual: 'auction',
    weight: 8,
    requiresCultivator: true,
    minAgeYears: 16,
    condition: (state) =>
      !state.travelState &&
      !state.activeAuction &&
      state.ageYears - (state.lastAuctionYear ?? -99) >= 2,
    description:
      'นกกระเรียนสื่อสารของหุบเขาโอสถหมื่นบุปผาร่อนลงตรงหน้าท่าน แจ้งว่าคืนนี้จะมีการเปิดงานประมูลลับเฉพาะผู้ฝึกตน มีทั้งโอสถไขกระดูกมังกร เมล็ดบัววิญญาณ แร่ทองคำดารา และศาสตราสายมารหายาก! ท่านต้องการเดินทางไปร่วมประมูลหรือไม่?',
    choices: [
      {
        id: 'go_valley_auction',
        label: 'เหาะเหินเดินทางสู่งานประมูลลับ ณ หุบเขาหมื่นบุปผา!',
        hint: 'เริ่มฉากเดินทางสู่หุบเขาหมื่นบุปผา แล้วเปิดงานประมูลสมบัติสายเซียน (เน้นหินวิญญาณ)',
        recommendedBadge: 'ประมูลสมบัติเซียน',
        resolve: () => ({
          logText:
            'ท่านผนึกปราณออกเดินทางมุ่งหน้าสู่หุบเขาโอสถหมื่นบุปผาเพื่อร่วมงานประมูลสมบัติลับทันที!',
          fameDelta: 10,
          startTravel: {
            locationId: 'alchemy_valley',
            purpose: 'เดินทางสู่งานประมูลลับหุบเขาหมื่นบุปผา',
            sceneType: 'travel',
            sceneOverride: 'auction',
            startAuctionOnArrival: {
              hostLocationId: 'alchemy_valley',
              hostLocationName: 'หุบเขาโอสถหมื่นบุปผา',
              tier: 'mystic',
              title: 'งานประมูลโอสถและศาสตราเร้นลับ · หมื่นบุปผา',
            },
          },
        }),
      },
      {
        id: 'skip_valley_auction',
        label: 'ไม่เดินทางไป — ปิดด่านบำเพ็ญเพียรต่อ',
        hint: 'ได้ความสงบจิตใจ +2 และปราณเล็กน้อย',
        resolve: () => ({
          logText:
            'ท่านไม่หวั่นไหวต่อสิ่งล่อใจภายนอก เลือกนั่งสมาธิบำเพ็ญเพียรต่อไปอย่างแน่วแน่',
          qiDelta: 85,
          statsDelta: { mind: 2 },
        }),
      },
    ],
  },

  // ============================================================================
  // 110–114. CHILDHOOD & YOUTH MAJOR EVENTS
  // ============================================================================

  // 110. Autumn Lantern Festival
  {
    id: 'evt_youth_lantern_festival',
    title: 'เทศกาลโคมไฟกลางฤดูใบไม้ร่วง',
    category: 'เหตุการณ์สำคัญ · วัยเยาว์',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 9,
    minAgeYears: 6,
    maxAgeYears: 18,
    description:
      'ทั่วทั้งถนนหมู่บ้านเมฆาอรุณประดับประดาด้วยโคมกระดาษสีทองและสีหยกสว่างไสว มีซุ้มทายปริศนาอักษรโคมไฟ ซุ้มประลองดึงเชือก และลานปล่อยโคมลอยอธิษฐาน',
    choices: [
      {
        id: 'lantern_riddle',
        label: 'ร่วมตอบปริศนาอักษรบนโคมไฟชิงรางวัล',
        hint: 'ปัญญา +2, คะแนนเรียน +10 และมีลุ้นรางวัลตำลึง',
        resolve: (state) => {
          const won = state.stats.wisdom >= 12 || Math.random() < 0.55;
          return {
            logText: won
              ? 'ท่านไขปริศนากลอนโบราณได้ครบสามข้อรวด! เจ้าของร้านมอบถุงเงินรางวัลและกลีบบุปผาจันทราให้ด้วยความชื่นชม'
              : 'แม้ตอบถูกเพียงสองข้อ แต่คำเฉลยของบัณฑิตในงานช่วยเปิดโลกทัศน์ให้ท่านไม่น้อย',
            silverDelta: won ? 28 : 8,
            studyScoreDelta: won ? 12 : 6,
            statsDelta: { wisdom: 2, charm: 1 },
            addItemIds: won ? ['herb_moon_petal'] : undefined,
          };
        },
      },
      {
        id: 'lantern_release_wish',
        label: 'ซื้อโคมลอยเขียนคำอธิษฐานปล่อยขึ้นสู่ฟากฟ้า (ใช้ 8 ตำลึง)',
        requirement: { minSilver: 8 },
        hint: 'โชคลาภ +3, เสน่ห์ +2, สุขภาพ +6',
        resolve: () => ({
          logText:
            'โคมไฟสีทองลอยละล่องขึ้นสู่ท้องฟ้ายามค่ำคืนพร้อมคำอธิษฐานอันบริสุทธิ์ ใจท่านเปี่ยมไปด้วยความหวังและวาสนา',
          silverDelta: -8,
          healthDelta: 6,
          karmaDelta: 5,
          statsDelta: { luck: 3, charm: 2 },
        }),
      },
      {
        id: 'lantern_help_stall',
        label: 'ช่วยเถ้าแก่แผงขนมขายของช่วงเทศกาล',
        hint: 'ได้ค่าแรงตำลึงและฝึกความขยัน',
        resolve: () => ({
          logText:
            'ท่านช่วยเรียกลูกค้าและจัดโคมไฟตลอดคืน เถ้าแก่ยิ้มกว้างมอบค่าจ้างพร้อมคำชมว่าหัวการค้าดีเยี่ยม',
          silverDelta: 24,
          statsDelta: { charm: 2, body: 1 },
          personalityDelta: { diligent: 6 },
        }),
      },
    ],
  },

  // 111. Injured White Fox in the Grass
  {
    id: 'evt_youth_injured_white_fox',
    title: 'จิ้งจอกขาวบาดเจ็บในพงหญ้าหลังหมู่บ้าน',
    category: 'เหตุการณ์สำคัญ · วาสนา',
    rarity: 'rare',
    sceneVisual: 'meadow',
    weight: 7,
    minAgeYears: 6,
    onceOnly: true,
    description:
      'ระหว่างเดินเล่นใกล้ชายป่า ท่านพบลูกจิ้งจอกขนขาวบริสุทธิ์ติดบ่วงพรานป่า ดวงตาสีอำพันของมันจ้องมองท่านราวกับมีสติปัญญาไม่ต่างจากมนุษย์',
    choices: [
      {
        id: 'save_white_fox',
        label: 'ค่อยๆ ปลดบ่วงและนำสมุนไพรพันแผลให้มันอย่างเบามือ',
        hint: 'ความดี +12, โชคลาภ +4 และมีโอกาสได้ของตอบแทนล้ำค่า',
        resolve: () => ({
          logText:
            'ลูกจิ้งจอกขาวเลียมือท่านเบาๆ ก่อนวิ่งหายเข้าไปในม่านหมอก แล้วคาบ "กล้วยไม้เหมันต์พันปี" กลับมาวางไว้แทบเท้าท่านอย่างน่าอัศจรรย์!',
          karmaDelta: 12,
          statsDelta: { luck: 4, charm: 2 },
          personalityDelta: { kind: 10 },
          addItemIds: ['herb_frost_orchid'],
        }),
      },
      {
        id: 'call_villagers_fox',
        label: 'ช่วยปลดบ่วงแล้วไล่มันกลับเข้าป่าลึกเพื่อความปลอดภัย',
        hint: 'ปลอดภัย · ความดี +6, จิตใจ +2',
        resolve: () => ({
          logText:
            'ท่านรีบปลดบ่วงแล้วส่งสัญญาณให้มันรีบหนีเข้าป่าลึกก่อนนายพรานจะกลับมา จิตใจท่านสงบสุขและอิ่มเอิบ',
          karmaDelta: 6,
          statsDelta: { mind: 2, body: 1 },
        }),
      },
    ],
  },

  // 112. Bamboo Academy Calligraphy Contest
  {
    id: 'evt_youth_calligraphy_contest',
    title: 'งานประชันคัดพู่กันและแต่งโคลงสำนักไผ่เขียว',
    category: 'เหตุการณ์สำคัญ · ศึกษาเล่าเรียน',
    rarity: 'uncommon',
    sceneVisual: 'exam_hall',
    weight: 8,
    minAgeYears: 8,
    maxAgeYears: 24,
    preferredLifestyles: ['study'],
    description:
      'อาจารย์ใหญ่แห่งสำนักศึกษาไผ่เขียวจัดงานประชันลายมือพู่กันและบทกลอนประจำฤดูกาล มีทั้งบัณฑิตหนุ่มและคุณหนูตระกูลใหญ่เข้าร่วมอย่างคับคั่ง',
    choices: [
      {
        id: 'calligraphy_compete',
        label: 'ตวัดพู่กันแต่งโคลงบทใหม่ต่อหน้าผู้ชม',
        hint: 'วัดผลจากปัญญา · ชื่อเสียงและคะแนนเรียนพุ่งสูง',
        resolve: (state) => {
          const excel = state.stats.wisdom >= 16 || state.studyScore >= 30;
          return {
            logText: excel
              ? 'ลายพู่กันอันพลิ้วไหวและบทโคลงลึกซึ้งของท่านเรียกเสียงปรบมือทั้งศาลา! อาจารย์โจวมอบเงินรางวัลและคำสรรเสริญอย่างยิ่งใหญ่'
              : 'แม้ยังไม่ชนะเลิศ แต่คำชี้แนะจากอาจารย์และบัณฑิตรุ่นพี่ทำให้ท่านก้าวหน้าขึ้นมาก',
            studyScoreDelta: excel ? 18 : 10,
            fameDelta: excel ? 18 : 6,
            silverDelta: excel ? 32 : 10,
            statsDelta: { wisdom: excel ? 3 : 2, charm: 1 },
          };
        },
      },
      {
        id: 'calligraphy_network',
        label: 'เดินชมผลงานและสนทนาผูกมิตรกับบัณฑิตและพ่อค้าผู้มาร่วมงาน',
        hint: 'เสน่ห์ +3, จิตใจ +1, มิตรภาพกับอาจารย์โจว',
        resolve: () => ({
          logText:
            'ท่านสนทนาอย่างสุภาพและถ่อมตนจนได้ทั้งมิตรสหายใหม่และเคล็ดลับการเรียนจากอาจารย์โจวป๋อเหวิน',
          statsDelta: { charm: 3, mind: 1 },
          npcId: 'npc_academy_teacher',
          affinityDelta: 10,
        }),
      },
    ],
  },

  // 113. Mysterious Curio Stall Under the Willow Tree
  {
    id: 'evt_youth_curio_stall',
    title: 'แผงของเก่าปริศนาใต้ต้นหลิว',
    category: 'เหตุการณ์สำคัญ · ล่าสมบัติ',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 8,
    minAgeYears: 10,
    description:
      'ชายชราตาบอดข้างหนึ่งปูผ้าเก่าวางของประหลาดสามชิ้นใต้ต้นหลิวริมน้ำ มีกล่องไม้เก่า ป้ายหยกหม่น และก้อนแร่สีดำสนิท เขาเอ่ยว่า "ผู้มีวาสนาเลือกหยิบได้เพียงหนึ่งอย่าง จ่ายเพียง 25 ตำลึง"',
    choices: [
      {
        id: 'curio_buy_black_ore',
        label: 'ซื้อก้อนแร่สีดำสนิทที่เย็นยะเยือก (ใช้ 25 ตำลึง)',
        requirement: { minSilver: 25 },
        hint: 'มีลุ้นเป็นศิลานิลสุญญากาศหรือเหล็กคราม',
        resolve: (state) => {
          const lucky = state.stats.luck >= 15 || Math.random() < 0.55;
          return {
            logText: lucky
              ? 'เมื่อเช็ดคราบดินออก แสงสีม่วงดำสว่างวาบ! มันคือ "ศิลานิลสุญญากาศ" แร่หายากชั้นสูงอย่างแท้จริง!'
              : 'แท้จริงเป็นก้อนเหล็กครามพันปีคุณภาพดี คุ้มค่าเกินราคาอยู่ไม่น้อย',
            silverDelta: -25,
            addItemIds: [lucky ? 'ore_void_obsidian' : 'ore_azure_iron'],
            statsDelta: { luck: 1 },
          };
        },
      },
      {
        id: 'curio_buy_wood_box',
        label: 'ซื้อกล่องไม้หอมที่ผนึกด้วยขี้ผึ้งเก่า (ใช้ 25 ตำลึง)',
        requirement: { minSilver: 25 },
        hint: 'มีลุ้นโอสถกระจ่างจิตหรือโอสถหยกคืนชีพ',
        resolve: (state) => {
          const lucky = state.stats.wisdom >= 15 || Math.random() < 0.5;
          return {
            logText: lucky
              ? 'เปิดกล่องออกมากลิ่นหอมเย็นฟุ้งกระจาย ภายในบรรจุ "โอสถน้ำค้างกระจ่างจิต" อย่างครบถ้วน!'
              : 'ภายในมี "โอสถหยกคืนชีพ" และบันทึกการเดินทางเก่าๆ ที่น่าสนใจ',
            silverDelta: -25,
            addItemIds: [lucky ? 'pill_clear_mind_dew' : 'pill_healing_jade'],
            statsDelta: { wisdom: 1 },
          };
        },
      },
      {
        id: 'curio_inspect_only',
        label: 'ไม่ซื้อ — เพียงสนทนาฝึกสายตาประเมินของเก่ากับชายชรา',
        hint: 'ไม่เสียเงิน · ปัญญา +2, โชค +1',
        resolve: () => ({
          logText:
            'ชายชราหัวเราะเบาๆ แล้วสอนวิธีดูเนื้อหยกและลายแร่ให้ท่านฟังเป็นความรู้ติดตัว',
          statsDelta: { wisdom: 2, luck: 1 },
        }),
      },
    ],
  },

  // 114. Traveling Peddler's Abacus Lesson
  {
    id: 'evt_youth_traveling_peddler',
    title: 'พ่อค้าเร่ชวนฝึกคิดบัญชีและประเมินราคาสินค้า',
    category: 'เหตุการณ์สำคัญ · การค้า',
    rarity: 'common',
    sceneVisual: 'town',
    weight: 9,
    minAgeYears: 9,
    maxAgeYears: 18,
    description:
      'กองคาราวานพ่อค้าเร่แวะพักรถม้าที่ลานหมู่บ้าน หัวหน้ากองคาราวานเห็นท่านแววตาฉลาดหลักแหลม จึงยื่นลูกคิดไม้ให้ลองช่วยตรวจนับหีบใบชาและผ้าไหมแลกกับสินน้ำใจ',
    choices: [
      {
        id: 'peddler_count_goods',
        label: 'อาสาช่วยดีดลูกคิดตรวจบัญชีสินค้าให้ครบทุกหีบ',
        hint: 'ได้ตำลึง + ปัญญา +2, เสน่ห์ +2',
        resolve: () => ({
          logText:
            'ท่านคำนวณบัญชีได้อย่างแม่นยำไม่ผิดพลาดแม้แต่เหรียญเดียว หัวหน้าคาราวานประทับใจจึงมอบเบี้ยตอบแทนและสอนหลักค้าขายเบื้องต้นให้',
          silverDelta: 26,
          statsDelta: { wisdom: 2, charm: 2 },
          merchantExpDelta: 12,
        }),
      },
      {
        id: 'peddler_hear_stories',
        label: 'ฟังเรื่องเล่าหอประมูลใหญ่และเส้นทางหัวเมืองต่างๆ',
        hint: 'โชคลาภ +2, ปัญญา +1, ชื่อเสียง +4',
        resolve: () => ({
          logText:
            'เรื่องราวของหอประมูลเมืองหลวงดาราทองและหุบเขาหมื่นบุปผาจุดประกายความฝันอันยิ่งใหญ่ในใจท่าน',
          fameDelta: 4,
          statsDelta: { luck: 2, wisdom: 1 },
        }),
      },
    ],
  },

  // ============================================================================
  // 115–120. MERCHANT CAREER & CARAVAN MAJOR EVENTS
  // ============================================================================

  // 115. Silk Caravan Stuck in Mud
  {
    id: 'evt_merchant_silk_caravan_mud',
    title: 'คาราวานผ้าไหมติดหล่มโคลนกลางหุบเขา',
    category: 'เหตุการณ์สำคัญ · พ่อค้า',
    rarity: 'uncommon',
    sceneVisual: 'meadow',
    weight: 12,
    requiresMerchant: true,
    preferredLifestyles: ['merchant'],
    description:
      'ฝนตกหนักตลอดคืนทำให้เส้นทางขนส่งผ้าไหมชั้นดีสู่เมืองหลวงกลายเป็นโคลนลึก เกวียนสินค้าของท่านและพ่อค้าร่วมขบวนติดหล่ม หากส่งของไม่ทันพรุ่งนี้เช้าจะเสียค่าปรับมหาศาล!',
    choices: [
      {
        id: 'caravan_hire_villagers',
        label: 'ควักทุนจ้างชาวบ้านใกล้เคียงช่วยกันลากเกวียนและปูแผ่นไม้ (ใช้ 20 ตำลึง)',
        requirement: { minSilver: 20 },
        hint: 'ส่งสินค้าทันกำหนด · กำไรดี + ประสบการณ์การค้าสูง',
        resolve: () => ({
          logText:
            'ด้วยน้ำใจและการตัดสินใจฉับไว เกวียนผ้าไหมทั้งหมดหลุดพ้นโคลนและส่งถึงหอผ้าหลวงก่อนกำหนด! ท่านได้ทั้งกำไรงามและคำชื่นชมจากเครือข่ายพ่อค้า',
          silverDelta: 75,
          merchantExpDelta: 28,
          fameDelta: 12,
          karmaDelta: 5,
          statsDelta: { charm: 2 },
        }),
      },
      {
        id: 'caravan_split_horses',
        label: 'คัดเฉพาะม้วนผ้าไหมราคาแพงขึ้นหลังม้าฝ่าฝนส่งไปก่อน',
        hint: 'ไม่เสียเงินล่วงหน้า · วัดปัญญาและความอึด',
        resolve: (state) => {
          const ok = state.stats.body + state.stats.wisdom >= 30;
          return {
            logText: ok
              ? 'ท่านควบม้าฝ่าสายฝนส่งสินค้าล็อตสำคัญได้ทันเวลาพอดี รักษาชื่อเสียงหอการค้าเอาไว้ได้อย่างงดงาม!'
              : 'ท่านเหนื่อยล้าจากสายฝนและสินค้าเปียกเสียหายบางส่วน แต่ยังพอกู้ทุนคืนมาได้',
            silverDelta: ok ? 55 : 22,
            healthDelta: ok ? -3 : -8,
            merchantExpDelta: ok ? 24 : 12,
            statsDelta: { body: 1, mind: 1 },
          };
        },
      },
    ],
  },

  // 116. Monsoon Tea Price Speculation
  {
    id: 'evt_merchant_tea_price_surge',
    title: 'ข่าววงใน! ราคาใบชาฤดูฝนกำลังจะพุ่งสูง',
    category: 'เหตุการณ์สำคัญ · พ่อค้า',
    rarity: 'rare',
    sceneVisual: 'town',
    weight: 11,
    requiresMerchant: true,
    preferredLifestyles: ['merchant'],
    description:
      'สายข่าวจากท่าเรือแอบมากระซิบว่าพายุฝนทางใต้ทำลายไร่ชาไปเกือบครึ่ง หากรีบเหมาซื้อใบชาจากคลังหมู่บ้านตอนนี้แล้วขนไปขายเมืองหลวง อาจทำกำไรเป็นเท่าตัว แต่ก็เสี่ยงหากเป็นข่าวลวง!',
    choices: [
      {
        id: 'tea_invest_big',
        label: 'ทุ่มทุน 55 ตำลึงเหมาซื้อใบชาชั้นดีทั้งหมดทันที!',
        requirement: { minSilver: 55 },
        hint: 'ความเสี่ยงปานกลาง · หากข่าวจริงกำไรพุ่งและได้ประสบการณ์การค้ามหาศาล',
        resolve: (state) => {
          const success = state.stats.wisdom + state.stats.luck >= 34 || Math.random() < 0.65;
          return success
            ? {
                logText:
                  'ข่าววงในแม่นยำดั่งจับวาง! ราคาใบชาในเมืองหลวงพุ่งทะยานสามเท่า ท่านกวาดกำไรกลับหอการค้าอย่างงดงาม!',
                silverDelta: 175,
                merchantExpDelta: 36,
                fameDelta: 15,
                statsDelta: { wisdom: 2, luck: 1 },
              }
            : {
                logText:
                  'กองเรือชาจากแคว้นตะวันออกเทียบท่ากะทันหันทำให้ราคาชะลอตัว ท่านต้องขายระบายออกขาดทุนเล็กน้อย แต่ได้บทเรียนล้ำค่า',
                silverDelta: -20,
                merchantExpDelta: 14,
                statsDelta: { wisdom: 2 },
              };
        },
      },
      {
        id: 'tea_invest_safe',
        label: 'ลงทุนครึ่งเดียว (25 ตำลึง) และตรวจสอบใบสั่งซื้อจากโรงน้ำชาก่อน',
        requirement: { minSilver: 25 },
        hint: 'ปลอดภัย · กำไรแน่นอนและประสบการณ์การค้ามั่นคง',
        resolve: () => ({
          logText:
            'การวางแผนรอบคอบทำให้ท่านขายใบชาทั้งหมดให้โรงน้ำชาชั้นนำในเมืองหลวงได้กำไรสุทธิอย่างมั่นคงไร้ความเสี่ยง',
          silverDelta: 72,
          merchantExpDelta: 22,
          statsDelta: { wisdom: 1, mind: 1 },
        }),
      },
      {
        id: 'tea_skip_rumor',
        label: 'ไม่เสี่ยงเก็งกำไร — นำข่าวไปขายให้เถ้าแก่ใหญ่แทน',
        hint: 'ไม่ใช้ทุน · ได้ค่านายหน้าปลอดภัย',
        resolve: () => ({
          logText:
            'ท่านเลือกไม่เสี่ยงถือของเอง แต่นำข่าวสารไปแลกเปลี่ยนค่านายหน้าและมิตรภาพจากหอการค้าใหญ่แทน',
          silverDelta: 34,
          merchantExpDelta: 12,
          statsDelta: { charm: 2 },
        }),
      },
    ],
  },

  // 117. Foreign Caravan Jade & Herb Exchange
  {
    id: 'evt_merchant_foreign_jade_trade',
    title: 'กองคาราวานแดนไกลเสนอแลกหยกและสมุนไพรหายาก',
    category: 'เหตุการณ์สำคัญ · พ่อค้า',
    rarity: 'rare',
    sceneVisual: 'town',
    weight: 10,
    requiresMerchant: true,
    preferredLifestyles: ['merchant'],
    description:
      'พ่อค้าต่างแดนผู้เดินทางข้ามทะเลทรายนำหีบสมบัติมาขอแลกเปลี่ยนกับหอการค้าของท่าน พวกเขาต้องการตำลึงเงินเพื่อซื้อเสบียงขากลับ และยอมปล่อยของหายากในราคาพิเศษ!',
    choices: [
      {
        id: 'trade_pearl',
        label: 'เจรจาซื้อ "ไข่มุกวิญญาณทะเลบูรพา" ในราคาพ่อค้า (ใช้ 80 ตำลึง)',
        requirement: { minSilver: 80 },
        hint: 'ได้รับไข่มุกวิญญาณทะเลบูรพา + ประสบการณ์การค้า +30',
        resolve: () => ({
          logText:
            'ท่านใช้วาทศิลป์ต่อรองจนได้ "ไข่มุกวิญญาณทะเลบูรพา" มาครอบครองในราคาที่คนทั่วไปไม่อาจฝันถึง!',
          silverDelta: -80,
          addItemIds: ['treasure_spirit_pearl'],
          merchantExpDelta: 30,
          fameDelta: 12,
          statsDelta: { charm: 2 },
        }),
      },
      {
        id: 'trade_frost_orchid',
        label: 'ซื้อ "กล้วยไม้เหมันต์พันปี" และแร่เงินดารา (ใช้ 45 ตำลึง)',
        requirement: { minSilver: 45 },
        hint: 'ได้สมุนไพรหายาก + แร่เงินดารา + ประสบการณ์การค้า +22',
        resolve: () => ({
          logText:
            'ดีลสุดคุ้ม! ท่านได้ทั้งกล้วยไม้เหมันต์และแร่เงินดาราบริสุทธิ์เข้าคลังสินค้า พร้อมขยายสายสัมพันธ์ต่างแดน',
          silverDelta: -45,
          addItemIds: ['herb_frost_orchid', 'ore_star_silver'],
          merchantExpDelta: 22,
          statsDelta: { wisdom: 1, luck: 1 },
        }),
      },
      {
        id: 'trade_host_feast',
        label: 'เลี้ยงน้ำชาเป็นเจ้าภาพเชื่อมสัมพันธ์และเป็นนายหน้าขายสินค้าแทน',
        hint: 'ไม่เสียเงิน · รับส่วนแบ่งค่านายหน้า + เสน่ห์ +2',
        resolve: () => ({
          logText:
            'ท่านทำหน้าที่นายหน้าพาพ่อค้าต่างแดนเข้าพบลูกค้าชั้นสูง รับส่วนแบ่งค่านายหน้าและชื่อเสียงในวงการค้าอย่างงดงาม',
          silverDelta: 48,
          merchantExpDelta: 18,
          fameDelta: 10,
          statsDelta: { charm: 2 },
        }),
      },
    ],
  },

  // 118. Mountain Bandits Ambush Merchant Wagon
  {
    id: 'evt_merchant_mountain_bandits',
    title: 'กองโจรภูเขาดักปล้นเกวียนสินค้ากลางหุบเขา!',
    category: 'เหตุการณ์สำคัญ · พ่อค้า',
    rarity: 'uncommon',
    sceneVisual: 'duel',
    weight: 9,
    requiresMerchant: true,
    preferredLifestyles: ['merchant'],
    description:
      'ระหว่างคุมคาราวานผ่านช่องเขาหมอกดำ กองโจรภูเขานับสิบถือดาบกระโดดออกมาขวางทาง หัวหน้าโจรตะโกนเรียกค่าผ่านทาง 40 ตำลึง มิฉะนั้นจะยึดเกวียนสินค้าทั้งหมด!',
    choices: [
      {
        id: 'bandit_negotiate_deal',
        label: 'ใช้วาทศิลป์พ่อค้าเจรจาขอจ่ายเพียงเสบียงและผูกมิตรทางผ่าน',
        hint: 'วัดเสน่ห์และปัญญา · หากสำเร็จไม่ต้องเสียเงินและปลอดภัยตลอดเส้นทาง',
        resolve: (state) => {
          const ok = state.stats.charm + state.stats.wisdom >= 36;
          return ok
            ? {
                logText:
                  'ถ้อยคำใจกว้างและเฉียบคมของท่านทำให้หัวหน้าโจรยอมถอยทัพ แถมยังให้ป้ายผ่านทางคุ้มครองคาราวานของท่านอีกด้วย!',
                merchantExpDelta: 30,
                fameDelta: 15,
                statsDelta: { charm: 2, mind: 1 },
              }
            : {
                logText:
                  'กองโจรไม่ยอมฟังคำเจรจา ท่านจำใจยอมสละตำลึง 30 ตำลึงเพื่อรักษาชีวิตลูกน้องและสินค้าทั้งหมดเอาไว้',
                silverDelta: -30,
                merchantExpDelta: 10,
                statsDelta: { mind: 1 },
              };
        },
      },
      {
        id: 'bandit_fight_back',
        label: 'นำองครักษ์คาราวานชักศาสตราเข้าปะทะขับไล่กองโจร!',
        hint: 'วัดพลังกายา/ขอบเขต · ชนะได้ของปล้นคืนและชื่อเสียงพุ่ง',
        resolve: (state) => {
          const win = state.cultivationUnlocked || state.stats.body >= 22;
          return win
            ? {
                logText:
                  'ท่านและองครักษ์ร่วมมือกันตีฝ่าวงล้อมจนกองโจรแตกกระเจิง! ยึดได้ทั้งเหล็กครามและถุงเงินที่โจรเคยปล้นมา',
                silverDelta: 60,
                fameDelta: 22,
                merchantExpDelta: 24,
                addItemIds: ['ore_azure_iron'],
                statsDelta: { body: 2 },
              }
            : {
                logText:
                  'การปะทะดุเดือดจนท่านได้รับบาดเจ็บเล็กน้อย แต่ก็ฝ่าวงล้อมพาเกวียนหนีออกมาได้สำเร็จ',
                healthDelta: -12,
                silverDelta: -15,
                merchantExpDelta: 12,
                statsDelta: { body: 1 },
              };
        },
      },
      {
        id: 'bandit_pay_toll',
        label: 'ยอมจ่ายค่าผ่านทาง 35 ตำลึงเพื่อความปลอดภัยของทุกคน',
        requirement: { minSilver: 35 },
        hint: 'ปลอดภัยไร้บาดเจ็บ',
        resolve: () => ({
          logText:
            'ท่านตัดสินใจรักษาชีวิตลูกน้องและสินค้าหลักไว้ก่อน ยอมจ่ายค่าผ่านทางแล้วเร่งเดินทางออกจากช่องเขาอย่างปลอดภัย',
          silverDelta: -35,
          merchantExpDelta: 10,
        }),
      },
    ],
  },

  // 119. Counterfeit Promissory Note Scandal
  {
    id: 'evt_merchant_fake_promissory_note',
    title: 'คดีตั๋วเงินปลอมสั่นคลอนตลาดหลวง',
    category: 'เหตุการณ์สำคัญ · พ่อค้า',
    rarity: 'rare',
    sceneVisual: 'town',
    weight: 9,
    requiresMerchant: true,
    preferredLifestyles: ['merchant'],
    description:
      'มีกลุ่มมิจฉาชีพปลอมแปลงตั๋วแลกเงินของหอการค้าออกใช้จ่ายทั่วตลาดจนร้านค้าหลายแห่งแตกตื่น หากไม่รีบคลี่คลาย ความเชื่อมั่นในวงการพ่อค้าจะพังทลาย!',
    choices: [
      {
        id: 'fake_note_investigate',
        label: 'ตรวจสอบลายน้ำและหมึกประทับเพื่อแกะรอยต้นตอขบวนการปลอมแปลง',
        hint: 'วัดปัญญา · หากจับได้จะได้รางวัลใหญ่และชื่อเสียงในหอการค้า',
        resolve: (state) => {
          const solved = state.stats.wisdom >= 20 || Math.random() < 0.6;
          return solved
            ? {
                logText:
                  'ท่านจับพิรุธหมึกสีแดงและแกะรอยจนทางการบุกทลายแหล่งพิมพ์ตั๋วปลอมได้สำเร็จ! หอการค้ามอบบำเหน็จและยกย่องท่านเป็นเสาหลักแห่งความซื่อสัตย์!',
                silverDelta: 95,
                merchantExpDelta: 42,
                fameDelta: 26,
                karmaDelta: 10,
                statsDelta: { wisdom: 3, charm: 2 },
              }
            : {
                logText:
                  'แม้คนร้ายไหวตัวหลบหนีไปก่อน แต่มาตรการตรวจสอบตราประทับที่ท่านวางไว้ช่วยหยุดความเสียหายได้ทันท่วงที',
                silverDelta: 35,
                merchantExpDelta: 20,
                fameDelta: 10,
                statsDelta: { wisdom: 2 },
              };
        },
      },
      {
        id: 'fake_note_guarantee',
        label: 'ประกาศรับประกันตั๋วเงินของหอการค้าตนด้วยเงินสำรอง (ใช้ 30 ตำลึง)',
        requirement: { minSilver: 30 },
        hint: 'เรียกศรัทธาลูกค้าทันที · +35 ประสบการณ์การค้า, +22 ชื่อเสียง',
        resolve: () => ({
          logText:
            'คำประกาศอันหนักแน่นของท่านทำให้ลูกค้าแห่มาใช้บริการหอการค้าของท่านอย่างล้นหลาม ความน่าเชื่อถือพุ่งทะยาน!',
          silverDelta: -30,
          merchantExpDelta: 35,
          fameDelta: 22,
          karmaDelta: 8,
          statsDelta: { charm: 3 },
        }),
      },
    ],
  },

  // 120. Golden Star Merchant Guild Grand Banquet
  {
    id: 'evt_merchant_golden_guild_banquet',
    title: 'งานเลี้ยงประจำปีสมาคมหอการค้าดาราทอง',
    category: 'เหตุการณ์สำคัญ · พ่อค้า',
    rarity: 'legendary',
    sceneVisual: 'pavilion',
    weight: 8,
    requiresMerchant: true,
    condition: (state) => (state.merchantRank ?? 0) >= 2,
    description:
      'ท่านได้รับเทียบเชิญสีทองให้ร่วมงานเลี้ยงระดับสูงของสมาคมหอการค้าดาราทอง เหล่าเจ้าสัวและผู้นำกองคาราวานทั่วทวีปต่างมารวมตัวกันเพื่อมอบของขวัญล้ำค่าและแลกเปลี่ยนคัมภีร์การค้าลับ!',
    choices: [
      {
        id: 'banquet_claim_ledger',
        label: 'ประชันกลยุทธ์การค้ากลางงานเพื่อชิง "คัมภีร์บัญชีทองคำเก้าแคว้น"',
        hint: 'ต้องมีปัญญา 22+ · รางวัลคัมภีร์ลับประจำสายพ่อค้า!',
        requirement: { minStat: { key: 'wisdom', value: 22 } },
        resolve: () => ({
          logText:
            'ข้อวิเคราะห์เส้นทางค้าขายทั้งเก้าแคว้นของท่านสะกดทั้งห้องโถง! ประธานหอการค้ามอบ "คัมภีร์บัญชีทองคำเก้าแคว้น" ให้ท่านครอบครอง!',
          addItemIds: ['manual_merchant_ledger'],
          merchantExpDelta: 45,
          fameDelta: 30,
          statsDelta: { wisdom: 2, charm: 2 },
        }),
      },
      {
        id: 'banquet_claim_seal',
        label: 'ร่วมลงขันเปิดเส้นทางค้าขายใหม่เพื่อรับ "ตราประทับหอการค้าดาราทอง" (ใช้ 70 ตำลึง)',
        requirement: { minSilver: 70 },
        hint: 'ได้รับตราประทับหอการค้าดาราทอง + ประสบการณ์การค้า +40',
        resolve: () => ({
          logText:
            'ท่านได้รับการแต่งตั้งเป็นหุ้นส่วนกิตติมศักดิ์ พร้อมรับ "ตราประทับหอการค้าดาราทอง" เป็นสัญลักษณ์แห่งบารมี!',
          silverDelta: -70,
          addItemIds: ['treasure_merchant_seal'],
          merchantExpDelta: 40,
          fameDelta: 24,
        }),
      },
      {
        id: 'banquet_toast_guests',
        label: 'เดินชนจอกสุราผูกมิตรกับเหล่าเถ้าแก่และเจ้าสำนัก',
        hint: 'ไม่ต้องเสียเงิน · ได้กำไรและประสบการณ์การค้าดีเยี่ยม',
        resolve: () => ({
          logText:
            'คืนเดียวท่านได้คู่ค้ารายใหม่เพิ่มขึ้นนับสิบราย ปิดดีลล่วงหน้าได้ทั้งตำลึงและชื่อเสียงกลับคืนมา',
          silverDelta: 65,
          merchantExpDelta: 28,
          fameDelta: 14,
          statsDelta: { charm: 2, luck: 1 },
        }),
      },
    ],
  },

  // ============================================================================
  // 121–134. WUXIA, CULTIVATION, DEMONIC, RUINS & MYSTERY MAJOR EVENTS
  // ============================================================================

  // 121. Ancient Frost Cavern & Frost Orchid
  {
    id: 'evt_major_frost_orchid_cavern',
    title: 'ถ้ำน้ำแข็งโบราณซ่อนกล้วยไม้เหมันต์',
    category: 'เหตุการณ์สำคัญ · ผจญภัย',
    rarity: 'rare',
    sceneVisual: 'ruins',
    weight: 8,
    minAgeYears: 15,
    description:
      'ระหว่างสำรวจหุบเขาทางเหนือ ท่านพบรอยแยกถ้ำผลึกน้ำแข็งที่แผ่ไอเย็นเจือกลิ่นหอมสดชื่น ภายในมี "กล้วยไม้เหมันต์พันปี" กำลังเบ่งบานกลางแท่นศิลา แต่พื้นน้ำแข็งลื่นชันและมีไอหนาวกัดกร่อนชีพจร!',
    choices: [
      {
        id: 'frost_pluck_orchid',
        label: 'ฝ่าไอหนาวเข้าไปเก็บกล้วยไม้เหมันต์พันปีด้วยตนเอง',
        hint: 'วัดกายา/จิตใจ · มีโอกาสได้กล้วยไม้เหมันต์พันปี',
        resolve: (state) => {
          const ok = state.cultivationUnlocked || state.stats.body + state.stats.mind >= 32;
          return ok
            ? {
                logText:
                  'ท่านทรงตัวผ่านพื้นผลึกน้ำแข็งได้อย่างมั่นคงและเก็บ "กล้วยไม้เหมันต์พันปี" มาได้อย่างสมบูรณ์ไร้รอยช้ำ!',
                addItemIds: ['herb_frost_orchid'],
                healthDelta: -4,
                statsDelta: { mind: 2 },
                fameDelta: 10,
              }
            : {
                logText:
                  'ไอหนาวรุนแรงจนมือชา ท่านคว้าได้เพียงกลีบบุปผาจันทราใกล้ปากถ้ำแล้วรีบถอยออกมาก่อนแข็งตาย',
                addItemIds: ['herb_moon_petal'],
                healthDelta: -10,
                statsDelta: { body: 1 },
              };
        },
      },
      {
        id: 'frost_meditate_entrance',
        label: 'นั่งรับไอเย็นบริสุทธิ์หน้าปากถ้ำเพื่อขัดเกลาจิตใจ',
        hint: 'ปลอดภัย · จิตใจ +3, ปัญญา +1 (และปราณหากเป็นผู้ฝึกตน)',
        resolve: (state) => ({
          logText:
            'ไอเย็นสะอาดจากถ้ำโบราณช่วยให้จิตใจท่านนิ่งสงบดุจกระจกใส ความฟุ้งซ่านมลายสิ้น',
          qiDelta: state.cultivationUnlocked ? 90 : 0,
          statsDelta: { mind: 3, wisdom: 1 },
        }),
      },
    ],
  },

  // 122. Misty Soul Lotus Pond
  {
    id: 'evt_major_soul_lotus_pond',
    title: 'สระบัววิญญาณกลางม่านหมอกนิรันดร์',
    category: 'เหตุการณ์สำคัญ · วาสนาเซียน',
    rarity: 'legendary',
    sceneVisual: 'meadow',
    weight: 5,
    minAgeYears: 16,
    onceOnly: true,
    description:
      'ม่านหมอกยามรุ่งสางแยกออกเผยให้เห็นสระบัวสีหยกที่ไร้ผู้คนรู้จัก ใจกลางสระมีดอกบัวทองคำเจ็ดกลีบเปล่งประกายเรืองรองพร้อมหยดน้ำค้างใสและเมล็ดบัววิญญาณ!',
    choices: [
      {
        id: 'lotus_harvest_seed',
        label: 'ก้าวข้ามใบบัวอย่างแผ่วเบาเพื่อเก็บ "เมล็ดบัววิญญาณนิรันดร์"',
        hint: 'ต้องมีโชคลาภ 18+ หรือจิตใจ 20+ · สมบัติต่ออายุขัยระดับตำนาน!',
        requirement: { minStat: { key: 'mind', value: 20 } },
        resolve: () => ({
          logText:
            'จิตใจอันสงบนิ่งของท่านสอดคล้องกับค่ายกลธรรมชาติของสระบัว ท่านเก็บ "เมล็ดบัววิญญาณนิรันดร์" ได้สำเร็จก่อนม่านหมอกจะปิดลง!',
          addItemIds: ['herb_soul_lotus_seed'],
          fameDelta: 22,
          statsDelta: { mind: 3, luck: 2 },
        }),
      },
      {
        id: 'lotus_drink_dew',
        label: 'รองหยดน้ำค้างริมสระดื่มบำรุงชีพจรและเก็บโอสถน้ำค้างกระจ่างจิต',
        hint: 'ไม่ต้องมีเงื่อนไข · ฟื้นฟูสุขภาพเต็มเปี่ยม + โอสถน้ำค้างกระจ่างจิต',
        resolve: (state) => ({
          logText:
            'หยดน้ำค้างเย็นซ่านไหลผ่านทั่วชีพจร ร่างกายเบาสบายดุจเกิดใหม่ ท่านยังบรรจุน้ำค้างส่วนหนึ่งเป็น "โอสถน้ำค้างกระจ่างจิต" ติดตัวไปด้วย',
          healthDelta: 35,
          qiDelta: state.cultivationUnlocked ? 160 : 0,
          addItemIds: ['pill_clear_mind_dew'],
          statsDelta: { mind: 2, wisdom: 2 },
        }),
      },
    ],
  },

  // 123. Celestial Gold Meteor Fall
  {
    id: 'evt_major_celestial_gold_meteor',
    title: 'ดาวตกสีทองร่วงหล่นเหนือสันเขา!',
    category: 'เหตุการณ์สำคัญ · ล่าสมบัติ',
    rarity: 'legendary',
    sceneVisual: 'ruins',
    weight: 5,
    minAgeYears: 16,
    description:
      'แสงสีทองพาดผ่านท้องฟ้ายามราตรีพร้อมเสียงคำรามกึกก้อง! เศษอุกกาบาตพุ่งลงกลางหุบผาใกล้เคียง จอมยุทธ์และนักล่าสมบัติหลายคนกำลังรีบมุ่งหน้าไปแย่งชิงแร่สวรรค์!',
    choices: [
      {
        id: 'meteor_rush_core',
        label: 'เร่งฝีเท้าบุกชิงแก่นแร่ "ทองคำดาราบริสุทธิ์" ก่อนผู้อื่น',
        hint: 'วัดกายา/ขอบเขต · หากสำเร็จได้แร่ทองคำดาราระดับตำนาน!',
        resolve: (state) => {
          const win = (state.cultivationUnlocked && state.realmIndex >= 6) || state.stats.body + state.stats.luck >= 42;
          return win
            ? {
                logText:
                  'ท่านชิงจังหวะคว้าก้อน "ทองคำดาราบริสุทธิ์" ใจกลางหลุมอุกกาบาตแล้วทะยานหนีออกมาได้ก่อนยอดฝีมือกลุ่มอื่นจะมาถึง!',
                addItemIds: ['ore_celestial_gold'],
                fameDelta: 25,
                statsDelta: { body: 2, luck: 2 },
              }
            : {
                logText:
                  'แรงกระแทกและคลื่นความร้อนจากยอดฝีมือทำให้ท่านต้องถอยร่น แต่ยังคว้าเศษ "เงินดาราบริสุทธิ์" ติดมือมาได้',
                addItemIds: ['ore_star_silver'],
                healthDelta: -8,
                statsDelta: { body: 1 },
              };
        },
      },
      {
        id: 'meteor_collect_fragments',
        label: 'เก็บเศษแร่รอบนอกอย่างปลอดภัยไม่ปะทะกับใคร',
        hint: 'ปลอดภัย · ได้แร่เงินดาราและหินวิญญาณ',
        resolve: () => ({
          logText:
            'ท่านเลือกเก็บเศษแร่เงินดาราและผลึกปราณที่กระเด็นอยู่รอบนอกอย่างชาญฉลาด ไร้บาดแผลใดๆ',
          addItemIds: ['ore_star_silver'],
          stonesDelta: 4,
          statsDelta: { wisdom: 2 },
        }),
      },
    ],
  },

  // 124. Void Obsidian Rift
  {
    id: 'evt_major_void_obsidian_rift',
    title: 'รอยแยกศิลานิลสุญญากาศกลางหุบเหว',
    category: 'เหตุการณ์สำคัญ · ล่าสมบัติ',
    rarity: 'rare',
    sceneVisual: 'ruins',
    weight: 7,
    minAgeYears: 16,
    description:
      'แผ่นดินไหวเบาๆ เปิดรอยแยกสีดำทะมึนบริเวณตีนผา ภายในมีสายฟ้าสีม่วงแลบแปลบปลาบเหนือสายแร่ "ศิลานิลสุญญากาศ" ที่ดูดกลืนแสงรอบข้างจนหมดสิ้น',
    choices: [
      {
        id: 'rift_mine_obsidian',
        label: 'ลงไปสกัดแร่ "ศิลานิลสุญญากาศ" ก่อนรอยแยกปิดตัว',
        hint: 'ได้ศิลานิลสุญญากาศ · เสี่ยงโดนสายฟ้าเฉี่ยวเล็กน้อย',
        resolve: (state) => ({
          logText:
            'ท่านกัดฟันต้านแรงดูดของรอยแยกและสกัด "ศิลานิลสุญญากาศ" ออกมาได้ก้อนโตก่อนแผ่นดินจะปิดสนิท!',
          addItemIds: ['ore_void_obsidian'],
          healthDelta: state.stats.body >= 22 ? -3 : -10,
          statsDelta: { body: 2, mind: 1 },
        }),
      },
      {
        id: 'rift_observe_lightning',
        label: 'เฝ้าดูค่ายกลสายฟ้าธรรมชาติจากขอบผาเพื่อซึมซับเคล็ดวิชา',
        hint: 'ปลอดภัย · ปัญญา +2, จิตใจ +2 และปราณ',
        resolve: (state) => ({
          logText:
            'จังหวะการแลบของสายฟ้าสีม่วงทำให้ท่านเข้าใจกระแสพลังฟ้าดินลึกซึ้งขึ้นอีกขั้น',
          qiDelta: state.cultivationUnlocked ? 110 : 0,
          statsDelta: { wisdom: 2, mind: 2 },
        }),
      },
    ],
  },

  // 125. Mysterious Demonic Peddler Offering Forbidden Relics ("ไอเทมมาร")
  {
    id: 'evt_major_demonic_peddler_blood_lotus',
    title: 'นักพรตคลุมดำเร่ขายสมบัติต้องห้ามสายมาร',
    category: 'เหตุการณ์สำคัญ · สมบัติมาร',
    rarity: 'rare',
    sceneVisual: 'forest',
    weight: 7,
    minAgeYears: 16,
    description:
      'ใต้เงาจันทร์สีชาด นักพรตคลุมหน้าด้วยผ้าดำตั้งตะเกียงไฟเขียวริมทางเปลี่ยว เขาคลี่ห่อผ้าเผยให้เห็น "โอสถบัวโลหิตมาร" "ยันต์โลหิตมารโบราณ" และ "กระบี่เงามารโลหิต" พลางกระซิบว่า "พลังที่แท้จริงไม่เคยแบ่งแยกธรรมะหรืออธรรม... เจ้ากล้าแลกหรือไม่?"',
    choices: [
      {
        id: 'buy_demonic_pill',
        label: 'ซื้อ "โอสถบัวโลหิตมาร" (ใช้ 18 หินวิญญาณ หรือ 90 ตำลึง)',
        requirement: { minSilver: 90 },
        hint: 'ได้โอสถบัวโลหิตมาร (+16% ทะลวง) · ความดี -8',
        resolve: () => ({
          logText:
            'ท่านโยนถุงเงินให้นักพรตคลุมดำแล้วคว้า "โอสถบัวโลหิตมาร" ที่แผ่ไอปราณเข้มข้นเก็บใส่แขนเสื้ออย่างเงียบเชียบ',
          silverDelta: -90,
          karmaDelta: -8,
          addItemIds: ['pill_blood_lotus_demonic'],
          statsDelta: { mind: 1 },
        }),
      },
      {
        id: 'buy_demonic_talisman',
        label: 'ซื้อ "ยันต์โลหิตมารโบราณ" (ใช้ 75 ตำลึง)',
        requirement: { minSilver: 75 },
        hint: 'ได้ยันต์โลหิตมารโบราณ (+6 กายา, +6 จิตใจ) · ความดี -6',
        resolve: () => ({
          logText:
            'อักขระสีชาดบน "ยันต์โลหิตมารโบราณ" สั่นสะเทือนรับชีพจรท่านทันทีที่สัมผัส!',
          silverDelta: -75,
          karmaDelta: -6,
          addItemIds: ['treasure_demonic_talisman'],
        }),
      },
      {
        id: 'buy_demonic_blade',
        label: 'ทุ่มหินวิญญาณ 45 ก้อนซื้อ "กระบี่เงามารโลหิต"!',
        requirement: { minStones: 45 },
        hint: 'ได้อาวุธสายมารระดับหายาก (+20 กายา, +12 จิตใจ, +6 โชค) · ความดี -12',
        resolve: () => ({
          logText:
            'ทันทีที่ดึงกระบี่ออกจากฝัก จิตสังหารสีม่วงดำแผ่ซ่านไปทั่วป่า! ท่านครอบครอง "กระบี่เงามารโลหิต" แล้ว!',
          stonesDelta: -45,
          karmaDelta: -12,
          fameDelta: 15,
          addItemIds: ['weapon_shadow_demonic_blade'],
        }),
      },
      {
        id: 'reject_demonic_peddler',
        label: 'สะบัดแขนเสื้อปฏิเสธของต้องห้ามแล้วเดินจากไปอย่างสง่างาม',
        hint: 'รักษาจิตใจบริสุทธิ์ · ความดี +10, จิตใจ +2',
        resolve: () => ({
          logText:
            'นักพรตคลุมดำหัวเราะเย้ยหยันก่อนหายไปกับหมอกมืด แต่จิตใจที่มั่นคงของท่านกลับยิ่งใสกระจ่างกว่าเดิม',
          karmaDelta: 10,
          fameDelta: 8,
          statsDelta: { mind: 2 },
        }),
      },
    ],
  },

  // 126. Shipwreck & Eastern Sea Spirit Pearl
  {
    id: 'evt_major_shipwreck_spirit_pearl',
    title: 'ซากเรือสำเภาอัปปางและไข่มุกวิญญาณทะเลบูรพา',
    category: 'เหตุการณ์สำคัญ · ผจญภัย',
    rarity: 'rare',
    sceneVisual: 'meadow',
    weight: 7,
    minAgeYears: 15,
    description:
      'หลังพายุใหญ่พัดผ่านฝั่งน้ำ ท่านพบซากเรือสำเภาพ่อค้าโบราณเกยตื้นอยู่ริมโขดหิน หีบไม้สักใบหนึ่งแง้มออกเผยประกายแสงสีฟ้าอ่อนของไข่มุกวิญญาณ ขณะที่คลื่นน้ำกำลังเริ่มหนุนสูง!',
    choices: [
      {
        id: 'wreck_dive_pearl',
        label: 'ลุยคลื่นเข้าไปคว้าหีบไข่มุกวิญญาณก่อนน้ำขึ้นเต็มฝั่ง',
        hint: 'วัดกายา/โชค · มีโอกาสได้ไข่มุกวิญญาณทะเลบูรพา!',
        resolve: (state) => {
          const ok = state.stats.body + state.stats.luck >= 30 || Math.random() < 0.6;
          return ok
            ? {
                logText:
                  'ท่านฝ่ากระแสคลื่นคว้า "ไข่มุกวิญญาณทะเลบูรพา" ออกมาได้ทันฉิวเฉียด ประกายแสงสีฟ้าอบอุ่นส่องสว่างในฝ่ามือ!',
                addItemIds: ['treasure_spirit_pearl'],
                fameDelta: 12,
                statsDelta: { body: 1, luck: 2 },
              }
            : {
                logText:
                  'คลื่นลูกใหญ่ซัดหีบจมหายไปในทะเลลึก แต่ท่านยังคว้าถุงเงินและสมุนไพรจากดาดฟ้าเรือมาได้',
                silverDelta: 42,
                healthDelta: -6,
              };
        },
      },
      {
        id: 'wreck_search_survivors',
        label: 'ออกตามหาผู้รอดชีวิตตามแนวหาดก่อนเป็นอันดับแรก',
        hint: 'ความดี +12 · หากพบพ่อค้าผู้รอดชีวิตจะได้รับคำขอบคุณและรางวัล',
        resolve: () => ({
          logText:
            'ท่านช่วยพยุงลูกเรือพ่อค้าที่หมดสติริมโขดหินได้ทันเวลา พวกเขามอบเงินตอบแทนและตราแนะนำตัวให้ด้วยความซาบซึ้งใจ',
          silverDelta: 48,
          karmaDelta: 12,
          fameDelta: 16,
          merchantExpDelta: 18,
          statsDelta: { charm: 2 },
        }),
      },
    ],
  },

  // 127. Jade Arena Challenge in the Capital
  {
    id: 'evt_major_jade_arena_challenge',
    title: 'เวทีประลองยุทธ์ท้าชิงป้ายหยกกลางเมืองหลวง',
    category: 'เหตุการณ์สำคัญ · ประลองยุทธ์',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 8,
    minAgeYears: 16,
    description:
      'จอมยุทธ์หนุ่มผู้เย่อหยิ่งตั้งเวทีประลองกลางลานตลาด ประกาศท้าสู้ทุกผู้ทุกคนในรัศมีร้อยลี้ ผู้ใดโค่นเขาได้จะรับรางวัลเงินเดิมพันและชื่อเสียงกระฉ่อนทั่วเมือง!',
    choices: [
      {
        id: 'arena_step_up',
        label: 'กระโดดขึ้นเวทีรับคำท้าประลองฝีมือ!',
        hint: 'วัดพลังกายา/ขอบเขต · ชนะได้รางวัลใหญ่และชื่อเสียงล้นหลาม',
        resolve: (state) => {
          const power = state.stats.body + state.stats.mind + (state.cultivationUnlocked ? state.realmIndex * 5 : 0);
          const win = power >= 40;
          return win
            ? {
                logText:
                  'เพียงสามกระบวนท่า ท่านก็ปัดอาวุธคู่ต่อสู้หลุดมือลงเวที! เสียงโห่ร้องกึกก้องทั่วลานประลอง ชื่อเสียงของท่านขจรขจายไปไกล!',
                silverDelta: 85,
                fameDelta: 32,
                statsDelta: { body: 2, charm: 2 },
              }
            : {
                logText:
                  'แม้จะพ่ายแพ้ในกระบวนท่าที่สิบ แต่จิตใจนักสู้ของท่านได้รับคำชมจากผู้ชมและช่วยขัดเกลาฝีมือขึ้นมาก',
                healthDelta: -10,
                fameDelta: 8,
                statsDelta: { body: 2, mind: 1 },
              };
        },
      },
      {
        id: 'arena_analyze_moves',
        label: 'ยืนชมขอบเวทีและวิเคราะห์จุดอ่อนกระบวนท่าของทั้งสองฝ่าย',
        hint: 'ปลอดภัย · ปัญญา +2, จิตใจ +2',
        resolve: (state) => ({
          logText:
            'ท่านสังเกตจังหวะรุกรับบนเวทีอย่างละเอียดจนเกิดความกระจ่างแจ้งในหลักยุทธ์',
          qiDelta: state.cultivationUnlocked ? 75 : 0,
          statsDelta: { wisdom: 2, mind: 2 },
        }),
      },
    ],
  },

  // 128. Runaway Alchemy Furnace Rescue
  {
    id: 'evt_major_alchemy_furnace_rescue',
    title: 'วิกฤตเตาหลอมโอสถกำลังจะระเบิด!',
    category: 'เหตุการณ์สำคัญ · หลอมโอสถ',
    rarity: 'rare',
    sceneVisual: 'alchemy',
    weight: 8,
    minAgeYears: 15,
    description:
      'ระหว่างเดินผ่านหอปรุงยา ควันสีมรกตพวยพุ่งออกจากหน้าต่างพร้อมเสียงคำรามของเตาหลอม! นักปรุงยาอาวุโสกำลังควบคุมไฟไม่ไหว หากปล่อยไว้เตาโอสถชั้นยอดจะต้องระเบิดพังพินาศ!',
    choices: [
      {
        id: 'furnace_stabilize_vent',
        label: 'พุ่งเข้าไปปรับช่องระบายลมและโยนสมุนไพรดับร้อนควบคุมเตา!',
        hint: 'วัดปัญญา/จิตใจ · หากสำเร็จจะได้โอสถชั้นยอดเป็นของตอบแทน!',
        resolve: (state) => {
          const ok = state.stats.wisdom + state.stats.mind >= 32 || state.alchemy.level >= 2;
          return ok
            ? {
                logText:
                  'ท่านปิดวาล์วลมและลดไฟได้อย่างแม่นยำในเสี้ยววินาที! โอสถในเตาไม่เพียงรอดพ้นการระเบิด แต่ยังกลั่นตัวเป็น "โอสถน้ำค้างกระจ่างจิต" แสนล้ำค่า อาจารย์ปรุงยายกให้ท่านทันทีหนึ่งเม็ด!',
                addItemIds: ['pill_clear_mind_dew'],
                fameDelta: 20,
                karmaDelta: 8,
                statsDelta: { wisdom: 2, mind: 1 },
              }
            : {
                logText:
                  'เปลวไฟลวกแขนท่านเล็กน้อย แต่ท่านก็ช่วยพยุงอาจารย์ปรุงยาหนีออกมาได้ทันก่อนเตาแตก ได้รับโอสถฟื้นฟูเป็นการขอบคุณ',
                addItemIds: ['pill_vitality_elixir'],
                healthDelta: -8,
                karmaDelta: 8,
              };
        },
      },
      {
        id: 'furnace_evacuate_crowd',
        label: 'รีบตะโกนกันชาวบ้านรอบข้างให้ออกห่างจากรัศมีระเบิด',
        hint: 'ปลอดภัย · ความดี +10, เสน่ห์ +2, ชื่อเสียง +10',
        resolve: () => ({
          logText:
            'ด้วยความมีสติของท่าน ไม่มีชาวบ้านผู้ใดได้รับบาดเจ็บจากแรงระเบิดของเตาโอสถ ทุกคนต่างสรรเสริญน้ำใจท่าน',
          karmaDelta: 10,
          fameDelta: 10,
          statsDelta: { charm: 2, mind: 1 },
        }),
      },
    ],
  },

  // 129. Rainy Pavilion Swordswoman
  {
    id: 'evt_major_rainy_pavilion_swordswoman',
    title: 'ศาลาร้างกลางสายฝนกับจอมยุทธ์หญิงพัดหงสา',
    category: 'เหตุการณ์สำคัญ · พบพาน',
    rarity: 'rare',
    sceneVisual: 'romance',
    weight: 7,
    minAgeYears: 16,
    description:
      'พายุฝนเทกระหน่ำยามเย็น ท่านหลบฝนเข้ามาในศาลาร้างริมทางและพบจอมยุทธ์หญิงชุดแดงงดงามถือพัดขนนกสีเพลิง นางกำลังผิงไฟต้มน้ำชาอย่างสงบนิ่งพลางเอ่ยชวนท่านร่วมหลบฝน',
    choices: [
      {
        id: 'pavilion_share_tea',
        label: 'แบ่งเสบียงและร่วมจิบชาสนทนาเรื่องวิถียุทธ์ท่ามกลางเสียงฝน',
        hint: 'เสน่ห์ +3, จิตใจ +2 · มีโอกาสได้รับของขวัญล้ำค่าเมื่อเสน่ห์สูง',
        resolve: (state) => {
          const gifted = state.stats.charm >= 24 && Math.random() < 0.45;
          return {
            logText: gifted
              ? 'การสนทนาถูกคออย่างประหลาด ก่อนจากกันยามฟ้าสาง นางยิ้มบางแล้วมอบ "พัดขนนกหงสาเพลิง" ไว้เป็นของต่างหน้า!'
              : 'บทสนทนาเปี่ยมเสน่ห์และลุ่มลึกท่ามกลางเสียงสายฝนทำให้ท่านซึมซับความสงบและความกล้าหาญมาเต็มเปี่ยม',
            addItemIds: gifted ? ['weapon_phoenix_fan'] : undefined,
            healthDelta: 12,
            fameDelta: 12,
            statsDelta: { charm: 3, mind: 2 },
          };
        },
      },
      {
        id: 'pavilion_spar_rain',
        label: 'ขอชมท่วงท่าพัดหงสาและแลกเปลี่ยนกระบวนท่าในลานฝน',
        hint: 'กายา +2, ปัญญา +2 (และปราณหากเป็นผู้ฝึกตน)',
        resolve: (state) => ({
          logText:
            'พัดเพลิงของนางพลิ้วไหวแหวกม่านฝนอย่างตระการตา การประลองเพียงไม่กี่ท่วงท่าช่วยให้ท่านเข้าใจจังหวะลมหายใจมากขึ้น',
          qiDelta: state.cultivationUnlocked ? 120 : 0,
          statsDelta: { body: 2, wisdom: 2 },
        }),
      },
    ],
  },

  // 130. Four Stars Ancient Formation
  {
    id: 'evt_major_four_stars_formation',
    title: 'ค่ายกลดาราสี่ทิศแห่งโบราณสถาน',
    category: 'เหตุการณ์สำคัญ · โบราณสถาน',
    rarity: 'rare',
    sceneVisual: 'ruins',
    weight: 7,
    minAgeYears: 15,
    description:
      'กลางป่าลึกมีเสาหินสี่ต้นสลักรูปดาวเหนือ ใต้ ออก ตก บนแท่นหินตรงกลางมีจารึกค่ายกลโบราณส่องแสงระยิบระยับ หากจัดเรียงตำแหน่งหินถูกตามทิศดวงดาวอาจเปิดคลังลับบรรพชน!',
    choices: [
      {
        id: 'stars_solve_puzzle',
        label: 'ใช้สติปัญญาคำนวณวงโคจรดวงดาวแล้วหมุนเสาหินทั้งสี่',
        hint: 'วัดปัญญา 18+ · ปลดผนึกคลังลับรับหินวิญญาณและสมบัติ!',
        resolve: (state) => {
          const solved = state.stats.wisdom >= 18;
          return solved
            ? {
                logText:
                  'เสาหินทั้งสี่เปล่งแสงเชื่อมต่อกันเป็นรูปดารา! แท่นศิลาแยกออกเผยหินวิญญาณบริสุทธิ์และตำราหายาก!',
                stonesDelta: 16,
                fameDelta: 16,
                statsDelta: { wisdom: 3, mind: 1 },
                addItemIds: ['pill_foundation_dew'],
              }
            : {
                logText:
                  'กลไกค่ายกลซับซ้อนเกินไป เสาหินดับแสงลงก่อนเปิดออก แต่ลวดลายจารึกก็ช่วยลับสมองท่านได้ไม่น้อย',
                statsDelta: { wisdom: 2 },
              };
        },
      },
      {
        id: 'stars_copy_inscriptions',
        label: 'คัดลอกอักขระโบราณลงสมุดเพื่อนำไปศึกษาและขายให้บัณฑิต',
        hint: 'ปลอดภัย · ได้คะแนนความรู้ + ตำลึง + ปัญญา',
        resolve: () => ({
          logText:
            'บันทึกอักขระค่ายกลของท่านเป็นที่ต้องการของเหล่านักปราชญ์ ขายได้ราคาดีและเพิ่มพูนภูมิความรู้ให้ตนเอง',
          silverDelta: 45,
          studyScoreDelta: 14,
          statsDelta: { wisdom: 2 },
        }),
      },
    ],
  },

  // 131. Midnight Ghost Market
  {
    id: 'evt_major_midnight_ghost_market',
    title: 'ตลาดวิญญาณยามเที่ยงคืนกลางม่านหมอกขาว',
    category: 'เหตุการณ์สำคัญ · ลึกลับ',
    rarity: 'legendary',
    sceneVisual: 'auction',
    weight: 6,
    minAgeYears: 17,
    description:
      'ยามเที่ยงคืนที่หมอกลงจัด ตรอกร้างปลายเมืองกลับปรากฏโคมไฟสีฟ้าเรียงรายเต็มสองข้างทาง เหล่าผู้ขายสวมหน้ากากจิ้งจอกวางขายของวิเศษหายากที่ไม่มีวันหาได้ในตลาดกลางวัน!',
    choices: [
      {
        id: 'ghost_buy_dragon_marrow',
        label: 'ทุ่มหินวิญญาณ 85 ก้อนซื้อ "โอสถไขกระดูกมังกรบรรพกาล"!',
        requirement: { minStones: 85 },
        hint: 'โอสถระดับตำนาน (+15 HP สูงสุด, +8 กายา, +24% ทะลวง) ถูกกว่าหอสมบัติเกือบครึ่ง!',
        resolve: () => ({
          logText:
            'พ่อค้าหน้ากากจิ้งจอกค้อมหัวแล้วยื่นขวดหยกสีทองให้ ท่านครอบครอง "โอสถไขกระดูกมังกรบรรพกาล" ในราคาสุดเหลือเชื่อ!',
          stonesDelta: -85,
          addItemIds: ['pill_dragon_marrow'],
          fameDelta: 20,
        }),
      },
      {
        id: 'ghost_buy_clear_mind',
        label: 'ซื้อ "โอสถน้ำค้างกระจ่างจิต" ด้วยตำลึง (ใช้ 60 ตำลึง)',
        requirement: { minSilver: 60 },
        hint: 'ได้โอสถน้ำค้างกระจ่างจิต (+5 จิตใจ, +3 ปัญญา)',
        resolve: () => ({
          logText:
            'ท่านแลกเปลี่ยนตำลึงได้อย่างแนบเนียนก่อนม่านหมอกจะจางหาย ได้ "โอสถน้ำค้างกระจ่างจิต" กลับมาอย่างปลอดภัย',
          silverDelta: -60,
          addItemIds: ['pill_clear_mind_dew'],
          statsDelta: { luck: 1 },
        }),
      },
      {
        id: 'ghost_sell_rumor',
        label: 'ไม่ซื้อของ — สังเกตการณ์แล้วรีบออกมาก่อนเสียงไก่ขัน',
        hint: 'ปลอดภัย · จิตใจ +2, โชค +2',
        resolve: () => ({
          logText:
            'ท่านเดินชมตลาดเร้นลับอย่างสงบและจดจำเส้นทางลับไว้ในใจ ก่อนก้าวออกจากตรอกพร้อมแสงอรุณรุ่ง',
          statsDelta: { mind: 2, luck: 2 },
        }),
      },
    ],
  },

  // 132. Villagers' Petition Against Unjust Tax
  {
    id: 'evt_major_unjust_tax_petition',
    title: 'ราษฎรร้องทุกข์เรื่องภาษีเถื่อนกลางตลาด',
    category: 'เหตุการณ์สำคัญ · บ้านเมือง',
    rarity: 'uncommon',
    sceneVisual: 'town',
    weight: 9,
    minAgeYears: 15,
    description:
      'กลุ่มอันธพาลอ้างชื่อเจ้าถิ่นตั้งด่านรีดไถค่าแผงจากชาวนาและแม่ค้าในตลาด ชาวบ้านหลายคนน้ำตาคลอเพราะหากถูกยึดเงินวันนี้จะไม่มีข้าวสารประทังชีวิต!',
    choices: [
      {
        id: 'tax_stand_up',
        label: 'ก้าวออกไปขวางหน้าและสั่งสอนพวกอันธพาลให้คืนเงินชาวบ้าน!',
        hint: 'ความดี +15, ชื่อเสียง +18 (วัดกายาหรือตำแหน่ง)',
        resolve: (state) => {
          const strong =
            state.cultivationUnlocked ||
            state.officialRank > 0 ||
            (state.merchantRank ?? 0) >= 2 ||
            state.stats.body >= 18;
          return strong
            ? {
                logText:
                  'บารมีและฝีมือของท่านทำให้อันธพาลหน้าซีดรีบคืนเงินแล้วเผ่นหนี! ชาวตลาดต่างโห่ร้องขอบคุณและมอบผลผลิตสมุนไพรตอบแทน',
                karmaDelta: 15,
                fameDelta: 22,
                officialMeritDelta: 18,
                merchantExpDelta: 18,
                addItemIds: ['herb_spirit_grass'],
                statsDelta: { charm: 2, body: 1 },
              }
            : {
                logText:
                  'ท่านโดนผลักล้มบาดเจ็บเล็กน้อยแต่เสียงโวยวายทำให้ยามเฝ้าเมืองรีบมาจับกุมอันธพาลได้ทัน ชาวบ้านซาบซึ้งในความกล้าของท่าน',
                healthDelta: -8,
                karmaDelta: 14,
                fameDelta: 16,
                statsDelta: { mind: 2 },
              };
        },
      },
      {
        id: 'tax_help_quietly',
        label: 'ช่วยจ่ายแทนชาวนาผู้ยากไร้แล้วแจ้งเรื่องให้ที่ว่าการตรวจสอบ (ใช้ 15 ตำลึง)',
        requirement: { minSilver: 15 },
        hint: 'ปลอดภัย · ความดี +12, เสน่ห์ +2, ชื่อเสียง +12',
        resolve: () => ({
          logText:
            'ท่านช่วยเหลือชาวนาอย่างเงียบสงบพร้อมรวบรวมพยานส่งให้ทางการ ความเมตตาและรอบคอบของท่านเป็นที่กล่าวขาน',
          silverDelta: -15,
          karmaDelta: 12,
          fameDelta: 12,
          statsDelta: { charm: 2, wisdom: 1 },
        }),
      },
    ],
  },

  // 133. Wandering Master Swordsman Sparring
  {
    id: 'evt_major_wandering_swordsman_sparring',
    title: 'ยอดฝีมือกระบี่พเนจรขอแลกเปลี่ยนวิชา',
    category: 'เหตุการณ์สำคัญ · ยุทธภพ',
    rarity: 'rare',
    sceneVisual: 'duel',
    weight: 7,
    minAgeYears: 15,
    description:
      'ใต้ต้นสนใหญ่บนเนินเขา จอมกระบี่ผมสีดอกเลาถือกระบี่ไม้กำลังฝึกฟันใบไม้ร่วงกลางอากาศ เมื่อเห็นท่านเดินผ่านมา เขาชี้ปลายกระบี่ไม้เชิญท่านประลองชี้แนะสามกระบวนท่า',
    choices: [
      {
        id: 'swordsman_accept_spar',
        label: 'รับกระบี่ไม้เข้าประลองเพื่อขอคำชี้แนะจากยอดฝีมือ',
        hint: 'กายา +3, จิตใจ +2 · เสริมปราณ/เคล็ดวิชาอย่างมาก!',
        resolve: (state) => ({
          logText:
            'ทุกท่วงท่าของจอมกระบี่ชราล้วนเปี่ยมด้วยแก่นแท้แห่งเพลงกระบี่! แม้ท่านจะเหงื่อท่วมกายแต่กลับได้บรรลุเคล็ดการทรงตัวและจิตกระบี่อันล้ำค่า',
          qiDelta: state.cultivationUnlocked ? 150 : 0,
          healthDelta: -5,
          fameDelta: 14,
          statsDelta: { body: 3, mind: 2 },
          unlockTechniqueId:
            state.cultivationUnlocked && !state.techniques.some((t) => t.id === 'tech_moon_slash')
              ? 'tech_moon_slash'
              : undefined,
        }),
      },
      {
        id: 'swordsman_offer_wine',
        label: 'รินสุราชั้นดีคารวะผู้อาวุโสและขอฟังเรื่องราวในยุทธภพ (ใช้ 15 ตำลึง)',
        requirement: { minSilver: 15 },
        hint: 'ไม่บาดเจ็บ · ปัญญา +2, โชค +2, ชื่อเสียง +10',
        resolve: () => ({
          logText:
            'จอมกระบี่หัวเราะร่าเมื่อได้ลิ้มรสสุราหอม เขาเล่าเรื่องโบราณสถานและตำนานศาสตราวิเศษทั่วทวีปให้ท่านฟังจนเย็นย่ำ',
          silverDelta: -15,
          fameDelta: 10,
          statsDelta: { wisdom: 2, luck: 2, charm: 1 },
        }),
      },
    ],
  },

  // 134. Ancient General's Tomb
  {
    id: 'evt_major_ancient_general_tomb',
    title: 'สุสานแม่ทัพโบราณและหีบสมบัติใต้ศิลา',
    category: 'เหตุการณ์สำคัญ · โบราณสถาน',
    rarity: 'legendary',
    sceneVisual: 'ruins',
    weight: 6,
    minAgeYears: 16,
    onceOnly: true,
    description:
      'ดินถล่มหลังฝนเผยปากทางเข้าสุสานแม่ทัพยุคราชวงศ์เก่า ภายในมีโลงศิลาสลักลายมังกร ถาดวางศาสตราเก่า และขวดโอสถสีชาดที่ยังมีกลิ่นยาจางๆ ลอยอยู่!',
    choices: [
      {
        id: 'tomb_respect_and_take_offering',
        label: 'จุดธูปคารวะดวงวิญญาณแม่ทัพก่อนขอรับโอสถและแร่เหล็กครามเป็นมรดก',
        hint: 'ปลอดภัยไร้คำสาป · ได้โอสถมรกตคืนชีพ + ศิลาเพลิงหงสา + ความดี',
        resolve: () => ({
          logText:
            'ความเคารพของท่านทำให้ไอเย็นในสุสานสงบลงอย่างประหลาด แท่นศิลาเปิดช่องลับมอบ "ศิลาเพลิงหงสา" และ "โอสถมรกตคืนชีพ" แก่ผู้สืบทอดที่มีคุณธรรม!',
          addItemIds: ['ore_phoenix_ember', 'pill_vitality_elixir'],
          karmaDelta: 8,
          fameDelta: 18,
          statsDelta: { mind: 2, luck: 2 },
        }),
      },
      {
        id: 'tomb_raid_all',
        label: 'งัดหีบศาสตราและยึดสมบัติทั้งหมดออกมาทันที!',
        hint: 'ได้เงินและยันต์มาร/อาวุธ · แต่เสียความดีและเสี่ยงกลไกกับดัก',
        resolve: () => ({
          logText:
            'ลูกธนูกลไกพุ่งเฉียดไหล่ท่านขณะคว้าสมบัติออกมา! แม้บาดเจ็บแต่ท่านก็กวาดตำลึงและ "ยันต์โลหิตมารโบราณ" ติดมือออกมาได้',
          silverDelta: 110,
          healthDelta: -14,
          karmaDelta: -14,
          addItemIds: ['treasure_demonic_talisman'],
          personalityDelta: { kind: -8, ambitious: 8 },
        }),
      },
    ],
  },

  // 135. Legendary Spirit Pet Encounter: Crimson Dragon Egg
  {
    id: 'evt_spirit_pet_crimson_dragon_nest',
    title: 'รังเพลิงมังกรชาดโบราณกลางหุบเหว',
    category: 'วาสนาสัตว์เทพ · มังกรเพลิง',
    rarity: 'legendary',
    sceneVisual: 'ruins',
    weight: 7,
    minAgeYears: 15,
    allowedLocations: ['crimson_abyss', 'purple_forest'],
    onceOnly: true,
    description:
      'ลึกเข้าไปในโพรงหินลาวาที่มอดดับแล้ว ท่านพบไข่ศิลาสีแดงชาดมีเกล็ดทองสลักธรรมชาติกำลังเต้นตุบๆ พร้อมไอเพลิงบริสุทธิ์! ภายในมีชีพจรของ "มังกรเพลิงแดงเกล็ดทอง" กำลังรอคอยผู้มีวาสนา!',
    choices: [
      {
        id: 'claim_crimson_dragon_egg',
        label: 'หยดโลหิตผูกพันธสัญญาและอัญเชิญ «ไข่ศิลามังกรเพลิงโลหิต» กลับมาฟัก!',
        hint: 'ได้รับ ไข่ศิลามังกรเพลิงโลหิต (นำไปฟักเป็นสัตว์เลี้ยงมังกรเพลิงที่แท็บ ผู้คน!)',
        resolve: (state) => {
          const hasWhisperer = state.talentIds.includes('beast_whisperer');
          return {
            logText: hasWhisperer
              ? 'จิตวิญญาณสหายอสูรของท่านสื่อสารกับลูกมังกรในไข่ได้อย่างอ่อนโยน! ท่านอัญเชิญ «ไข่ศิลามังกรเพลิงโลหิต» กลับมาได้โดยไม่บาดเจ็บเลยแม้แต่น้อย — กดฟักไข่ได้ที่แท็บ «ผู้คน → สัตว์เลี้ยงวิญญาณ»!'
              : 'เปลวเพลิงมังกรทดสอบความมุ่งมั่นของท่านจนแผดเผาเล็กน้อย ก่อนไข่ศิลาจะยอมรับท่านเป็นนาย! ท่านได้รับ «ไข่ศิลามังกรเพลิงโลหิต» — กดฟักไข่ได้ที่แท็บ «ผู้คน → สัตว์เลี้ยงวิญญาณ»!',
            addItemIds: ['item_crimson_dragon_egg'],
            healthDelta: hasWhisperer ? 0 : -12,
            fameDelta: 35,
            statsDelta: { body: 3, mind: 2 },
          };
        },
      },
      {
        id: 'absorb_dragon_nest_ember',
        label: 'ไม่รบกวนไข่สัตว์เทพ แต่เก็บศิลาเพลิงและหินวิญญาณรอบรังแทน',
        hint: 'ปลอดภัย · ได้หินวิญญาณ +35 และศิลาเพลิงหงสา',
        resolve: () => ({
          logText:
            'ท่านคำนับรังมังกรโบราณด้วยความเคารพ ก่อนเก็บศิลาเพลิงและหินวิญญาณรอบๆ กลับมา',
          stonesDelta: 35,
          addItemIds: ['ore_phoenix_ember'],
          karmaDelta: 6,
        }),
      },
    ],
  },

  // 136. Legendary Spirit Pet Encounter: Golden Imperial Dragon Seal
  {
    id: 'evt_spirit_pet_golden_dragon_omen',
    title: 'นิมิตมังกรทองเก้าชั้นฟ้าเหนือราชธานี',
    category: 'วาสนาสัตว์เทพ · มังกรทอง',
    rarity: 'legendary',
    sceneVisual: 'palace',
    weight: 6,
    minAgeYears: 18,
    allowedLocations: ['golden_capital', 'imperial_palace', 'royal_bedchamber'],
    onceOnly: true,
    description:
      'เมฆสีทองก่อตัวเป็นรูปมังกรเก้าฟ้าพาดผ่านยอดหอคอยเมืองหลวง! ท่ามกลางแสงรุ่งอรุณ หีบหยกโบราณที่ซ่อน «ตราอัญเชิญมังกรทองจักรพรรดิ» ปรากฏขึ้นพร้อมเสียงก้องสะท้อนหาผู้มีบารมีคู่ควร!',
    choices: [
      {
        id: 'accept_golden_dragon_seal',
        label: 'ก้าวออกรับ «ตราอัญเชิญมังกรทองจักรพรรดิ» ด้วยจิตอันมั่นคง (ใช้ 40 หินวิญญาณ หรือ 450 ตำลึง)',
        hint: 'ได้รับ ตราอัญเชิญมังกรทองจักรพรรดิ (ปลดล็อกมังกรทองจักรพรรดิที่แท็บ ผู้คน!)',
        resolve: (state) => {
          const payStones = state.spiritStones >= 40;
          const paySilver = !payStones && state.silver >= 450;
          if (!payStones && !paySilver) {
            return {
              logText:
                'แม้ทรัพย์สินยังไม่เพียงพอประกอบพิธีบูชาเต็มรูปแบบ แต่บารมีมังกรทองก็ยังประทานโชคลาภและทิ้งคำใบ้ไว้ให้ท่านไปทำพิธีอัญเชิญในแท็บ «ผู้คน → สัตว์เลี้ยงวิญญาณ» ได้ทุกเมื่อ!',
              fameDelta: 25,
              statsDelta: { charm: 2, luck: 3 },
            };
          }
          return {
            logText:
              'เสียงมังกรทองคำรามกึกก้องทั่วฟ้า! ท่านประกอบพิธีบวงสรวงและครอบครอง «ตราอัญเชิญมังกรทองจักรพรรดิ» สำเร็จ — กดปลุกมังกรทองได้ที่แท็บ «ผู้คน → สัตว์เลี้ยงวิญญาณ»!',
            stonesDelta: payStones ? -40 : 0,
            silverDelta: paySilver ? -450 : 0,
            addItemIds: ['item_golden_dragon_seal'],
            fameDelta: 55,
            statsDelta: { charm: 3, luck: 3 },
          };
        },
      },
      {
        id: 'pray_for_prosperity',
        label: 'คุกเข่าอธิษฐานขอพรวาสนาและความรุ่งเรืองแทน',
        hint: 'ไม่เสียทรัพย์ · ชื่อเสียง +20, ตำลึง +90, โชค +2',
        resolve: () => ({
          logText:
            'แสงสีทองอาบไล้ทั่วร่าง ท่านได้รับพรแห่งความมั่งคั่งและโชคลาภติดตัวกลับไป',
          silverDelta: 90,
          fameDelta: 20,
          statsDelta: { luck: 2, charm: 2 },
        }),
      },
    ],
  },

  // 137. Legendary Spirit Pet Encounter: Vermilion Phoenix Nirvana Egg
  {
    id: 'evt_spirit_pet_vermilion_phoenix_nirvana',
    title: 'หงส์เพลิงสยายปีกนิพพานกลางทะเลเมฆ',
    category: 'วาสนาสัตว์เทพ · หงส์เพลิงอมตะ',
    rarity: 'legendary',
    sceneVisual: 'pavilion',
    weight: 7,
    minAgeYears: 15,
    allowedLocations: ['alchemy_valley', 'moon_sect', 'eclipse_realm'],
    onceOnly: true,
    description:
      'เปลวไฟสีชาดทองพุ่งทะลุหมอกเมฆา! วิหคหงส์เพลิงโบราณกำลังเข้าสู่วัฏจักรนิพพานกลางต้นอู๋ถงศักดิ์สิทธิ์ ก่อนจะเหลือทิ้งไว้เพียง «ไข่นิพพานหงส์เพลิงอมตะ» ที่เปี่ยมไอแห่งชีวิตอันบริสุทธิ์!',
    choices: [
      {
        id: 'shelter_phoenix_egg',
        label: 'ประคอง «ไข่นิพพานหงส์เพลิงอมตะ» ด้วยปราณอ่อนโยนและรับไว้ดูแล!',
        hint: 'ได้รับ ไข่นิพพานหงส์เพลิงอมตะ (นำไปฟักเป็นหงส์เพลิงฟีนิกซ์อมตะที่แท็บ ผู้คน!)',
        resolve: () => ({
          logText:
            'เปลวเพลิงนิพพานมิได้ลวกเผาแม้แต่น้อย กลับโอบกอดท่านด้วยไออุ่นแห่งชีวิต! ท่านได้รับ «ไข่นิพพานหงส์เพลิงอมตะ» — กดฟักไข่ได้ที่แท็บ «ผู้คน → สัตว์เลี้ยงวิญญาณ»!',
          addItemIds: ['item_phoenix_nirvana_egg'],
          healthDelta: 30,
          fameDelta: 40,
          statsDelta: { mind: 3, wisdom: 2 },
        }),
      },
      {
        id: 'gather_nirvana_ash',
        label: 'เก็บขี้เถ้าเพลิงนิพพานและเมล็ดบัววิญญาณไว้ปรุงโอสถแทน',
        hint: 'ได้เมล็ดบัวคืนวิญญาณ + ศิลาเพลิงหงสา + อายุขัย +5 ปี',
        resolve: () => ({
          logText:
            'ท่านเก็บสะสมขี้เถ้าเพลิงศักดิ์สิทธิ์และสมุนไพรล้ำค่าที่งอกเงยรอบต้นอู๋ถงกลับมาอย่างคุ้มค่า',
          addItemIds: ['herb_soul_lotus_seed', 'ore_phoenix_ember'],
          lifespanDelta: 5,
          karmaDelta: 8,
        }),
      },
    ],
  },
];






