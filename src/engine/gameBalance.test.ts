import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CRAFTING_RECIPES,
  CULTIVATION_STAGES,
  ITEMS,
  MERCHANT_RANKS,
  getItemById,
} from '../data/lore.ts';
import { GAME_EVENTS } from '../data/events.ts';
import { getItemVisualProfile } from '../utils/inventoryUtils.ts';
import {
  advanceOneMonth,
  advanceTravelStep,
  applyOutcome,
  attemptBreakthrough,
  canVisitLocation,
  closeAuctionSession,
  collectCorruptGraft,
  craftInFurnace,
  createAuctionSession,
  createNewGame,
  getCharacterStatusLabel,
  getCultivationBreakdown,
  getStageTribulationFatalRisk,
  interactRoyalCourtMember,
  interactWithNpc,
  passAuctionLot,
  placeAuctionBid,
  resolveEventChoice,
  sellInventoryItem,
  startMerchantCareer,
  transferDynastyTreasury,
  useInventoryItem,
} from './gameEngine.ts';
import {
  attemptClanCivilExam,
  dispatchClanToRebellion,
  ensureHouseOfLegacyState,
  tickHouseOfLegacyMonth,
} from './houseOfLegacyEngine.ts';
import type { GameState } from '../types/game.ts';

function makeCultivator(realmIndex: number, overrides: Partial<GameState> = {}): GameState {
  const base = createNewGame('เซียนทดสอบ', 'village_youth', ['sword_heart'], {
    playerId: 'balance_tester',
  });
  const stage = CULTIVATION_STAGES[realmIndex] || CULTIVATION_STAGES[0];
  return {
    ...base,
    ageYears: 30,
    cultivationUnlocked: true,
    hasCultivationManual: true,
    manualTier: 'law',
    spiritRoot: {
      inspected: true,
      hasRoot: true,
      elements: ['wood'],
      elementCount: 1,
      tierLabel: 'รากปราณสวรรค์เอกธาตุ · หายากที่สุด',
    },
    realmIndex,
    qi: stage.qiRequired,
    health: 500,
    maxHealth: 500,
    spiritStones: 500,
    silver: 5000,
    ...overrides,
  };
}

test('single-gate tribulation: leaving a tribulation stage into a non-tribulation stage never triggers double tribulation', () => {
  // Stage 27 (แปรเปลี่ยนวิญญาณ ขั้นต้น) hasTribulation: true; Stage 28 (ขั้นกลาง) hasTribulation: false
  const s = makeCultivator(27, { breakthroughPillBonus: 45 });
  assert.equal(getStageTribulationFatalRisk(s), 0);

  // Stage 26 -> 27 MUST carry stage 27's tribulation risk (8%)
  const enteringImmortal = makeCultivator(26);
  assert.equal(getStageTribulationFatalRisk(enteringImmortal), 8);

  // Stage 64 -> 65 carries final Heaven Trampling tribulation risk (45%)
  const enteringHeavenTrampling = makeCultivator(64);
  assert.equal(getStageTribulationFatalRisk(enteringHeavenTrampling), 45);
});

test('Qi multiplier soft-cap allows high-investment builds to scale past 4.5 without dead stances', () => {
  const base = makeCultivator(20, {
    locationId: 'eclipse_realm',
    cultivationStance: 'balanced',
    lifestyleId: 'meditate',
  });
  const secluded = { ...base, cultivationStance: 'secluded' as const };
  const b1 = getCultivationBreakdown(base);
  const b2 = getCultivationBreakdown(secluded);
  assert.ok(b2.totalMultiplier > 4.5, `expected > 4.5, got ${b2.totalMultiplier}`);
  assert.ok(b2.totalMultiplier > b1.totalMultiplier, 'secluded stance should still boost Qi');
});

test('crafting economics: zero buy-craft-sell stone arbitrage across all recipes, and alchemy beats direct shop cost', () => {
  for (const recipe of CRAFTING_RECIPES) {
    const totalIngredients = recipe.ingredients.reduce((acc, i) => acc + i.quantity, 0);
    assert.ok(
      totalIngredients <= 3,
      `Recipe ${recipe.id} exceeds 3 furnace slots (${totalIngredients})`
    );
    const ingredientCost = recipe.ingredients.reduce((sum, ing) => {
      const def = getItemById(ing.itemId);
      assert.ok(def, `Missing ingredient ${ing.itemId}`);
      return sum + def.priceStones * ing.quantity;
    }, 0);
    const craftCost = ingredientCost + recipe.stonesCost;
    const output = getItemById(recipe.resultItemId);
    assert.ok(output, `Missing result item ${recipe.resultItemId}`);
    const sellStones = Math.max(1, Math.floor(output.priceStones * 0.45));
    assert.ok(
      sellStones < craftCost,
      `Arbitrage detected in ${recipe.id}: sellStones=${sellStones} >= craftCost=${craftCost}`
    );
    if (recipe.profession === 'alchemy') {
      assert.ok(
        craftCost < output.priceStones,
        `Alchemy recipe ${recipe.id} should be cheaper than shop (${craftCost} vs ${output.priceStones})`
      );
    }
  }
});

test('free-form forging rejects herbs and never outputs Tier 3+ weapons at level 1', () => {
  const s = makeCultivator(5, {
    inventory: [
      { itemId: 'herb_spirit_grass', quantity: 4 },
      { itemId: 'ore_phoenix_ember', quantity: 2 },
    ],
  });
  const herbForge = craftInFurnace(s, 'forging', ['herb_spirit_grass', 'herb_spirit_grass', null]);
  assert.equal(herbForge.result.success, false);

  const validFreeForm = craftInFurnace(s, 'forging', ['ore_phoenix_ember', 'ore_phoenix_ember', null]);
  if (validFreeForm.result.success) {
    assert.equal(validFreeForm.result.resultItemId, 'weapon_iron_sword');
  }
});

test('Qi pills scale meaningfully at high cultivation realms', () => {
  const early = makeCultivator(0, {
    qi: 0,
    inventory: [{ itemId: 'pill_golden_lotus', quantity: 1 }],
  });
  const late = makeCultivator(27, {
    qi: 0,
    inventory: [{ itemId: 'pill_golden_lotus', quantity: 1 }],
  });
  const afterEarly = useInventoryItem(early, 'pill_golden_lotus');
  const afterLate = useInventoryItem(late, 'pill_golden_lotus');
  assert.ok(
    afterLate.qi > afterEarly.qi * 10,
    `Expected late-realm Qi pill (${afterLate.qi}) to scale well above early-realm (${afterEarly.qi})`
  );
});

test('talent lifespanBonus and luckBonus are applied in createNewGame', () => {
  const baseline = createNewGame('ชาวบ้านธรรมดา', 'village_youth', []);
  const withLongevity = createNewGame('เต่าอายุยืน', 'village_youth', ['longevity_turtle', 'star_fortune']);
  assert.ok(withLongevity.maxLifespan >= 95, `expected >= 95 lifespan, got ${withLongevity.maxLifespan}`);
  // star_fortune gives statBonus.luck + luckBonus (10) above baseline
  assert.ok(
    withLongevity.stats.luck >= baseline.stats.luck + 18,
    `expected luck >= ${baseline.stats.luck + 18}, got ${withLongevity.stats.luck}`
  );
});

test('cooldowns block infinite single-month exploits (graft, NPC gift, treasury, emperor court summon)', () => {
  const official = createNewGame('ขุนนางทดสอบ', 'village_youth', [], { playerId: 'cd_test' });
  official.ageYears = 25;
  official.officialRank = 5;
  official.silver = 1000;

  const g1 = collectCorruptGraft(official);
  assert.ok(g1.nextState.silver > official.silver);
  const g2 = collectCorruptGraft(g1.nextState);
  assert.equal(g2.nextState.silver, g1.nextState.silver);

  // NPC gifting enforces lastGiftYear
  const targetNpc = official.npcs[0];
  targetNpc.met = true;
  const affBefore = targetNpc.affinity;
  const afterGift1 = interactWithNpc(official, targetNpc.id, 'gift');
  const affAfter1 = afterGift1.npcs.find((n) => n.id === targetNpc.id)!.affinity;
  assert.ok(affAfter1 > affBefore);
  const afterGift2 = interactWithNpc(afterGift1, targetNpc.id, 'gift');
  assert.equal(afterGift2.silver, afterGift1.silver);

  // Emperor treasury & court member cooldowns
  const royal = createNewGame('จักรพรรดิทดสอบ', 'imperial_royal', []);
  royal.ageYears = 30;
  royal.silver = 2000;
  royal.royalSuccession = {
    ...royal.royalSuccession!,
    royalRole: 'emperor',
    treasurySilver: 2000,
  };
  const t1 = transferDynastyTreasury(royal, 'to_treasury', 300);
  assert.equal(t1.success, true);
  const t2 = transferDynastyTreasury(t1.nextState, 'to_personal', 300);
  assert.equal(t2.success, false);

  const member = royal.royalSuccession.courtMembers?.find((m) => m.id !== 'emperor');
  assert.ok(member, 'expected a non-emperor court member');
  const m1 = interactRoyalCourtMember(royal, member.id);
  assert.equal(m1.success, true);
  const m2 = interactRoyalCourtMember(m1.nextState, member.id);
  assert.equal(m2.success, false);
});

test('House of Legacy: cultivator cannot bypass official career via clan civil exam, and Duke is reachable', () => {
  const cult = makeCultivator(10, { silver: 10000 });
  const examRes = attemptClanCivilExam(cult, 'clan_player', () => 0.99);
  assert.equal(examRes.success, false);

  // Verify Duke is reachable when already at MAX_CLAN_FIEFS (3) and reclaiming 5th rebellion
  let s = createNewGame('แม่ทัพตระกูล', 'village_youth', []);
  s.ageYears = 30;
  s.silver = 20000;
  s.officialRank = 4;
  const legacy = ensureHouseOfLegacyState(s);
  legacy.clanMembers = legacy.clanMembers.map((m) =>
    m.isPlayer
      ? {
          ...m,
          might: 95,
          militaryRank: 'xuanwei_general',
          militaryMerit: 300,
          provincesReclaimed: 4,
          nobleTitle: 'marquis',
        }
      : m
  );
  // Own 3 fiefs already
  let fiefsSet = 0;
  legacy.provinces = legacy.provinces.map((p) => {
    if (p.faction === 'imperial' && !p.id.includes('capital') && fiefsSet < 3) {
      fiefsSet++;
      return { ...p, faction: 'clan' };
    }
    return p;
  });
  s = { ...s, houseOfLegacy: legacy };
  const rebelProv = s.houseOfLegacy!.provinces.find((p) => p.faction === 'rebel')!;
  const res = dispatchClanToRebellion(
    s,
    { provinceId: rebelProv.id, clanMemberId: 'clan_player', side: 'suppress', claimFief: true },
    () => 0.01
  );
  assert.equal(res.success, true);
  const playerMember = res.nextState.houseOfLegacy!.clanMembers.find((m) => m.isPlayer)!;
  assert.equal(playerMember.nobleTitle, 'duke');

  // Grain starvation applies mild garrison attrition
  const starving = {
    ...res.nextState,
    ageMonths: 2,
    houseOfLegacy: {
      ...res.nextState.houseOfLegacy!,
      grain: 0,
      lastMonthTicked: -1,
      provinces: res.nextState.houseOfLegacy!.provinces.map((p) =>
        p.faction === 'clan' ? { ...p, garrison: 80000 } : p
      ),
    },
  };
  const ticked = tickHouseOfLegacyMonth(starving);
  const clanProvAfter = ticked.houseOfLegacy!.provinces.find((p) => p.faction === 'clan')!;
  assert.ok(clanProvAfter.garrison < 80000, 'Starving garrison should suffer attrition');
});

test('sellInventoryItem never pays more Spirit Stones than shop price', () => {
  for (const item of ITEMS) {
    const s = makeCultivator(5, {
      spiritStones: 0,
      inventory: [{ itemId: item.id, quantity: 1 }],
    });
    const after = sellInventoryItem(s, item.id);
    assert.ok(
      after.spiritStones < item.priceStones || item.priceStones <= 1,
      `Item ${item.id} sell (${after.spiritStones}) >= buy (${item.priceStones})`
    );
  }
});

test('demonic breakthrough success never causes fatalDemonicBacklash', () => {
  // Run 50 high-chance breakthroughs on demonic path with high negative karma
  for (let i = 0; i < 50; i++) {
    const s = makeCultivator(16, {
      cultivationPath: 'demonic',
      lifestyleId: 'demonic_cultivation',
      karma: -500,
      breakthroughPillBonus: 45,
      stats: { body: 80, wisdom: 80, mind: 80, charm: 40, luck: 80 },
    });
    const next = attemptBreakthrough(s);
    if (next.lastBreakthrough?.success) {
      assert.notEqual(next.lastBreakthrough.fatalDemonicBacklash, true);
      assert.equal(next.phase, 'PLAYING');
    }
  }
});

test('age 15 milestone allows declining imperial exam to start Merchant career and auto-promote', () => {
  const evt = GAME_EVENTS.find((e) => e.id === 'evt_milestone_age_15_exam');
  assert.ok(evt && evt.choices, 'Age 15 milestone event must exist');
  const merchChoice = evt.choices.find((c) => c.id === 'choose_merchant_path');
  assert.ok(merchChoice, 'Age 15 milestone must include choose_merchant_path');

  let s = createNewGame('วาณิชย์น้อย', 'village_youth', []);
  s.ageYears = 15;
  s.triggeredOnceEvents = ['evt_milestone_age_1', 'evt_milestone_age_15_root', 'evt_milestone_age_15_exam'];
  s.lifeFocusStage = 'teen';
  s.pendingEvent = {
    eventId: evt.id,
    title: evt.title,
    category: evt.category,
    rarity: evt.rarity,
    description: evt.description,
    sceneVisual: evt.sceneVisual,
    year: 15,
    month: 0,
    choices: evt.choices,
  };

  s = resolveEventChoice(s, merchChoice);
  assert.equal(s.merchantRank, 1);
  assert.equal(s.declinedOfficialExam, true);
  assert.equal(s.officialRank, 0);
  assert.equal(s.lifestyleId, 'merchant');
  assert.ok(s.inventory.some((i) => i.itemId === 'weapon_merchant_abacus'));
  assert.equal(canVisitLocation(s, 6, 'golden_capital'), true);
  assert.ok(getCharacterStatusLabel(s).includes(MERCHANT_RANKS[0].title));

  // Advance 18 months as a merchant; silver should rise and merchantRank should auto-promote
  const silverAtStart = s.silver;
  for (let m = 0; m < 18; m++) {
    s.pendingEvent = null;
    s.activeAuction = null;
    s.travelState = null;
    s = advanceOneMonth(s).nextState;
  }
  assert.ok(s.silver > silverAtStart + 100, `Expected merchant trade profit, got ${s.silver} vs ${silverAtStart}`);
  assert.ok((s.merchantRank ?? 0) >= 2, `Expected merchant auto-promotion to rank >= 2, got ${s.merchantRank}`);

  // Direct startMerchantCareer works for age >= 15 mortals too
  let mortal = createNewGame('พ่อค้ามือใหม่', 'village_youth', []);
  mortal.ageYears = 16;
  mortal = startMerchantCareer(mortal);
  assert.equal(mortal.merchantRank, 1);
  assert.equal(mortal.lifestyleId, 'merchant');
});

test('scarcer silver economy: lower starting silver, tightened event payouts, and Merchant sell advantage', () => {
  const villager = createNewGame('ชาวบ้านประหยัด', 'village_youth', []);
  const royal = createNewGame('องค์ชายประหยัด', 'imperial_royal', []);
  assert.equal(villager.silver, 12);
  assert.equal(royal.silver, 120);

  // Positive event silverDelta is scaled by ~0.62x for non-merchants
  const afterEvent = applyOutcome(
    villager,
    { logText: 'รางวัลทดสอบ', silverDelta: 100 },
    'ทดสอบ',
    'common',
    'ทดสอบ',
    false
  );
  assert.equal(afterEvent.silver, 12 + 62);

  // Non-merchant sells at 0.18x nominal silver; rank-4 merchant earns noticeably more
  const sellBase = sellInventoryItem(
    { ...villager, silver: 0, inventory: [{ itemId: 'weapon_iron_sword', quantity: 1 }] },
    'weapon_iron_sword'
  );
  const sellMerch = sellInventoryItem(
    {
      ...villager,
      silver: 0,
      merchantRank: 4,
      inventory: [{ itemId: 'weapon_iron_sword', quantity: 1 }],
    },
    'weapon_iron_sword'
  );
  assert.ok(sellBase.silver < 50, `Expected tighter base sell silver, got ${sellBase.silver}`);
  assert.ok(sellMerch.silver > sellBase.silver, 'Higher merchant rank should earn bonus sell silver');
});

test('interactive Auction House: invitation triggers travel scene -> arrival spawns auction -> bid, pass, and close', () => {
  const inviteEvt = GAME_EVENTS.find((e) => e.id === 'evt_auction_invite_village');
  assert.ok(inviteEvt && inviteEvt.choices, 'Village auction invite event must exist');
  const goChoice = inviteEvt.choices.find((c) => c.id === 'go_village_auction');
  assert.ok(goChoice, 'Go auction choice must exist');

  let s = createNewGame('นักประมูลทดสอบ', 'village_youth', []);
  s.ageYears = 18;
  s.silver = 1500;
  s.spiritStones = 200;
  s.pendingEvent = {
    eventId: inviteEvt.id,
    title: inviteEvt.title,
    category: inviteEvt.category,
    rarity: inviteEvt.rarity,
    description: inviteEvt.description,
    sceneVisual: inviteEvt.sceneVisual,
    year: 18,
    month: 2,
    choices: inviteEvt.choices,
  };

  // 1. Accepting starts the travel scene with startAuctionOnArrival
  s = resolveEventChoice(s, goChoice);
  assert.ok(s.travelState, 'Should enter travelState before reaching the auction');
  assert.ok(s.travelState?.startAuctionOnArrival, 'travelState should carry startAuctionOnArrival');

  // 2. Step travel to 100% -> arrives & launches activeAuction + auction scene override
  let arrived = false;
  for (let step = 0; step < 12; step++) {
    const r = advanceTravelStep(s);
    s = r.nextState;
    if (r.arrived) {
      arrived = true;
      break;
    }
  }
  assert.equal(arrived, true, 'Travel to auction should arrive');
  assert.equal(s.activeSceneOverride, 'auction');
  assert.ok(s.activeAuction, 'Arriving should open activeAuction');
  assert.equal(s.activeAuction!.lots.length, 4);

  // Verify zero arbitrage on all generated auction lots
  const deterministicAuction = createAuctionSession(
    s,
    {
      hostLocationId: 'golden_capital',
      hostLocationName: 'เมืองหลวงดาราทอง',
      tier: 'imperial',
      title: 'ทดสอบประมูล',
    },
    () => 0.25
  );
  for (const lot of deterministicAuction.lots) {
    const item = getItemById(lot.itemId)!;
    assert.ok(item, `Lot item ${lot.itemId} must exist`);
    if (lot.currency === 'stones') {
      assert.ok(
        lot.startingBid > Math.floor(item.priceStones * 0.45),
        `Stone lot ${item.id} startingBid (${lot.startingBid}) must exceed sell yield`
      );
    } else {
      assert.ok(
        lot.startingBid > Math.floor(item.priceSilver * 0.26),
        `Silver lot ${item.id} startingBid (${lot.startingBid}) must exceed max sell yield`
      );
    }
  }

  // 3. Bid on lot 1 until won
  const firstLot = s.activeAuction!.lots[0];
  const silverBefore = s.silver;
  const stonesBefore = s.spiritStones;
  let wonFirst = false;
  for (let b = 0; b < 5; b++) {
    const bidRes = placeAuctionBid(s);
    s = bidRes.nextState;
    if (bidRes.status === 'won') {
      wonFirst = true;
      break;
    }
  }
  assert.equal(wonFirst, true, 'Player with ample funds should win lot within 3 bid rounds');
  assert.equal(s.auctionsWonCount, 1);
  assert.ok(s.inventory.some((i) => i.itemId === firstLot.itemId));
  assert.ok(
    firstLot.currency === 'silver' ? s.silver < silverBefore : s.spiritStones < stonesBefore,
    'Winning a lot must deduct currency'
  );

  // 4. Pass remaining lots and close session
  while (s.activeAuction && !s.activeAuction.completed) {
    s = passAuctionLot(s);
  }
  assert.equal(s.activeAuction?.completed, true);
  s = closeAuctionSession(s);
  assert.equal(s.activeAuction, null);
  assert.equal(s.activeSceneOverride, null);
});

test('expanded items and major events integrity: all demonic/merchant items valid and >= 130 events sound', () => {
  const mustExistItems = [
    'pill_clear_mind_dew',
    'pill_blood_lotus_demonic',
    'pill_dragon_marrow',
    'herb_frost_orchid',
    'herb_soul_lotus_seed',
    'ore_void_obsidian',
    'ore_celestial_gold',
    'weapon_merchant_abacus',
    'weapon_shadow_demonic_blade',
    'weapon_phoenix_fan',
    'treasure_merchant_seal',
    'treasure_spirit_pearl',
    'treasure_demonic_talisman',
    'manual_merchant_ledger',
  ];
  for (const id of mustExistItems) {
    const item = getItemById(id);
    assert.ok(item, `Missing newly added item ${id}`);
    const profile = getItemVisualProfile(item.id, item.category, item.rarity);
    assert.ok(profile && profile.frameClass.length > 0, `Invalid visual profile for ${id}`);
  }

  assert.ok(GAME_EVENTS.length >= 130, `Expected >= 130 events, got ${GAME_EVENTS.length}`);
  const sampleState = makeCultivator(8, { merchantRank: 3, silver: 5000, spiritStones: 500 });
  const seenIds = new Set<string>();
  for (const evt of GAME_EVENTS) {
    assert.ok(!seenIds.has(evt.id), `Duplicate event id ${evt.id}`);
    seenIds.add(evt.id);
    if (evt.choices) {
      assert.ok(evt.choices.length >= 2, `Choice event ${evt.id} should have >= 2 choices`);
      for (const ch of evt.choices) {
        if (ch.requirement?.requiredItemId) {
          assert.ok(
            getItemById(ch.requirement.requiredItemId),
            `Event ${evt.id} choice ${ch.id} references unknown requiredItemId ${ch.requirement.requiredItemId}`
          );
        }
        const out = ch.resolve(sampleState);
        if (out.addItemIds) {
          for (const itemId of out.addItemIds) {
            assert.ok(
              getItemById(itemId),
              `Event ${evt.id} choice ${ch.id} grants unknown item ${itemId}`
            );
          }
        }
      }
    }
  }
});
