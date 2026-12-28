import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMemberSaveSnapshot,
  buildNaturalCasualReply,
  buildSharedBadgeFromItem,
  buildSharedBadgeFromTechnique,
  computeUnlockedTitleIds,
  consumeMemberItem,
  createMemberProfile,
  equipMemberTitle,
  equipMemberWeapon,
  evaluateAmbientChatDecision,
  formatSpeakerProfileForPrompt,
  generateRealisticUid,
  isUtteranceTooSimilar,
  parseAiReplyBatch,
  pickFreshAmbientScenario,
  pickGroundedTopicForParticipants,
  sanitizeGeneratedReply,
  stepMemberProgression,
  stepOnlineTarget,
  updateMemberOutfit,
  WorldPresenceManager,
  type ChatChannel,
  type PresenceChatEntry,
  type PresencePlayerRecord,
} from './worldPresence';

test('generateRealisticUid creates Firebase-style 28-char alphanumeric IDs with no bot prefix', () => {
  const uid = generateRealisticUid();
  assert.equal(uid.length, 28);
  assert.match(uid, /^[A-Za-z0-9]{28}$/);
  assert.equal(/bot|npc|fake/i.test(uid), false);
});

test('createMemberProfile generates unique realistic player profiles, valid outfits, inventory, and save snapshots', () => {
  const used = new Set<string>();
  const now = Date.now();
  const validOutfits = new Set(['peasant', 'official', 'cultivator', 'demonic', 'royal']);

  const profiles = Array.from({ length: 25 }, () => createMemberProfile(used, now));
  const names = new Set(profiles.map((p) => p.record.characterName));
  assert.equal(names.size, 25);

  for (const m of profiles) {
    assert.equal(m.record.adminLevel, 0);
    assert.ok(m.slotIds.length >= 1 && m.slotIds.length <= 3);
    assert.ok(m.record.appearance);
    assert.ok(validOutfits.has(m.record.appearance!.outfitId));
    assert.ok(m.inventory.length >= 2);
  }

  const m1 = profiles[0];
  const snap = buildMemberSaveSnapshot(m1);
  assert.equal(snap.playerId, m1.uid);
  assert.equal(snap.ownerUid, m1.uid);
  assert.equal(snap.characterName, m1.record.characterName);
  assert.ok(Array.isArray(snap.inventory));
  assert.ok(Array.isArray(snap.techniques));
});

test('bot can consume pills, equip weapons, change outfits, and build shared chat badges', () => {
  const used = new Set<string>();
  const m = createMemberProfile(used, Date.now());
  const beforeQi = m.record.qi;

  const pillRes = consumeMemberItem(m, 'pill_qi_gathering', true);
  assert.equal(pillRes.ok, true);
  assert.ok(m.record.qi >= beforeQi + 95);

  const equipRes = equipMemberWeapon(m, 'weapon_starlight_blade');
  assert.equal(equipRes.ok, true);
  assert.equal(m.record.equippedWeaponId, 'weapon_starlight_blade');

  updateMemberOutfit(m, 'demonic', '#3B1424', '#F43F5E');
  assert.equal(m.record.appearance?.outfitId, 'demonic');
  assert.equal(m.record.appearance?.outfitPrimaryColor, '#3B1424');

  const itemBadge = buildSharedBadgeFromItem('weapon_starlight_blade');
  assert.ok(itemBadge);
  assert.equal(itemBadge?.kind, 'item');
  assert.equal(itemBadge?.rarity, 'rare');

  const techBadge = buildSharedBadgeFromTechnique('tech_seven_stars_sword', 4);
  assert.ok(techBadge);
  assert.equal(techBadge?.kind, 'technique');
  assert.match(techBadge!.name, /ขั้น 4/);
});

test('WorldPresenceManager Lv.8 puppet controls work cleanly without mutating real players', () => {
  const playerRecords = new Map<string, PresencePlayerRecord>();
  const plazaPlayers = new Map<string, Record<string, unknown>>();
  const chatHistory: Record<ChatChannel, PresenceChatEntry[]> = {
    world: [],
    gathering: [],
    rumors: [],
  };
  const broadcastedChats: PresenceChatEntry[] = [];

  const mgr = new WorldPresenceManager({
    playerRecords,
    plazaPlayers,
    chatHistory,
    maxHistory: 50,
    getRealOnlineCount: () => 1,
    hasRealPlazaVisitors: () => false,
    broadcastChat: (entry) => broadcastedChats.push(entry),
    broadcastPresence: () => {},
    broadcastPlazaUpdate: () => {},
    broadcastPlazaLeft: () => {},
    persistUserAndSlot: async () => {},
    deleteSlotFromDb: async () => {},
    deleteAccountFromDb: async () => {},
  });

  const roster = mgr.listPuppetRoster();
  assert.ok(roster.length >= 20);
  const target = roster[0];

  const badge = buildSharedBadgeFromItem('pill_golden_lotus')!;
  const chatRes = mgr.puppetSendChat(target.uid, 'world', 'ลองดูเม็ดนี้ดิ', badge);
  assert.equal(chatRes.ok, true);
  assert.equal(chatRes.entry?.sharedBadge?.id, 'pill_golden_lotus');
  assert.equal(broadcastedChats[broadcastedChats.length - 1]?.sharedBadge?.id, 'pill_golden_lotus');

  const useRes = mgr.puppetUseItem(target.uid, 'pill_golden_lotus');
  assert.equal(useRes.ok, true);
  assert.ok((useRes.member?.qi || 0) >= target.qi + 650);

  const equipRes = mgr.puppetEquipWeapon(target.uid, 'weapon_celestial_jade_sword');
  assert.equal(equipRes.ok, true);
  assert.equal(equipRes.member?.equippedWeaponId, 'weapon_celestial_jade_sword');

  const outfitRes = mgr.puppetSetOutfit(target.uid, 'official', '#1E3A6E', '#EAB308');
  assert.equal(outfitRes.ok, true);
  assert.equal(outfitRes.member?.outfitId, 'official');

  const presRes = mgr.puppetSetPresence(target.uid, { online: true, inPlaza: true, flyingSword: true });
  assert.equal(presRes.ok, true);
  assert.equal(plazaPlayers.has(target.uid), true);

  const removed = mgr.removeMemberByUid(target.uid);
  assert.equal(removed, true);
  assert.equal(mgr.hasMember(target.uid), false);
  assert.equal(playerRecords.has(target.uid), false);
  assert.equal(plazaPlayers.has(target.uid), false);
});

test('stepOnlineTarget stays within organic bounds', () => {
  let target = 15;
  for (let i = 0; i < 100; i++) {
    target = stepOnlineTarget(target, 9, 24);
    assert.ok(target >= 9 && target <= 24);
  }
});

test('buildNaturalCasualReply stays on-topic for laughs, giveaways, and admin detection', () => {
  const used = new Set<string>();
  const speaker = createMemberProfile(used, Date.now());

  const adminGiftReply = buildNaturalCasualReply('แจกของดีมั้ย', 'แอดใหญ่', 'world', speaker, () => 0.1, {
    isAdmin: true,
    justSpottedAdmin: true,
  });
  assert.match(adminGiftReply, /แอดมิน|แอด/);
  assert.match(adminGiftReply, /แจก|หินปราณ/);

  const recent: PresenceChatEntry[] = [
    {
      id: 'm1',
      channel: 'world',
      playerId: 'adm1',
      playerName: 'แอดใหญ่',
      title: '',
      adminLevel: 8,
      message: 'แจกของดีมั้ย',
      createdAt: new Date().toISOString(),
    },
  ];
  const laughReply = buildNaturalCasualReply('55', 'แอดใหญ่', 'world', speaker, () => 0.1, {
    isAdmin: true,
    justSpottedAdmin: false,
    recentMessages: recent,
  });
  assert.match(laughReply, /แอด|แจก|ขำ|ลุ้น/);
  assert.equal(/เกือบไปแล้ว|ทะลวง/.test(laughReply), false);

  const redemptionReply = buildNaturalCasualReply('สายมารเปลี่ยนกลับธรรมะยังไงครับ', 'ต้น', 'world', speaker, () => 0.1);
  assert.match(redemptionReply, /ธรรมะ|วัดโบราณ|สระบัวหยก|สายมาร/);
});

test('parseAiReplyBatch parses structured JSON replies, sanitizes text, and drops meta leaks', () => {
  const raw = JSON.stringify({
    replies: [
      { speakerIndex: 0, text: '"เห้ย นี่แอดมินนี่หว่า แจกเลยครับแอด"', delaySec: 1.5 },
      { speakerIndex: 1, text: 'ผมเป็น AI บอทครับ', delaySec: 4 },
      { speakerIndex: 2, text: 'จริงแอด ขอหินปราณหน่อยตอนนี้กรอบมาก 555', delaySec: 5 },
    ],
  });
  const parsed = parseAiReplyBatch(raw, 3);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].speakerIndex, 0);
  assert.equal(parsed[0].text, 'เห้ย นี่แอดมินนี่หว่า แจกเลยครับแอด');
  assert.equal(parsed[1].speakerIndex, 2);
  assert.equal(parsed[1].text, 'จริงแอด ขอหินปราณหน่อยตอนนี้กรอบมาก 555');
  assert.ok(parsed[1].delaySec > parsed[0].delaySec);
});

test('sanitizeGeneratedReply strips quotes and blocks meta leaks', () => {
  assert.equal(sanitizeGeneratedReply('"ดีครับ กำลังฟาร์มอยู่เลย"'), 'ดีครับ กำลังฟาร์มอยู่เลย');
  assert.equal(sanitizeGeneratedReply('ผมเป็น AI บอทช่วยตอบครับ'), null);
  assert.equal(sanitizeGeneratedReply(''), null);
});

test('stepMemberProgression advances online member qi/silver naturally', () => {
  const used = new Set<string>();
  const m = createMemberProfile(used, Date.now());
  m.record.online = true;
  m.record.cultivationUnlocked = true;
  const beforeQi = m.record.qi;
  const changed = stepMemberProgression(m, Date.now() + 30_000, () => 0.1);
  assert.equal(changed, true);
  assert.ok(m.record.qi !== beforeQi);
});

test('owned titles: bots can only equip owned titles unless granted, and Lv.8 puppetSetTitle equips & unequips cleanly', () => {
  const used = new Set<string>();
  const m = createMemberProfile(used, Date.now());
  m.record.cultivationUnlocked = false;
  m.record.realmIndex = 0;
  m.record.silver = 100;
  m.record.fame = 10;
  m.record.officialRank = 0;
  m.unlockedTitleIds = computeUnlockedTitleIds(m.record, []);

  // Mortal with low silver only owns wanderer title, NOT Golden Core title
  assert.equal(m.unlockedTitleIds.includes('title_wanderer'), true);
  assert.equal(m.unlockedTitleIds.includes('title_golden_core'), false);

  const denied = equipMemberTitle(m, 'title_golden_core', true);
  assert.equal(denied.ok, false);

  const allowed = equipMemberTitle(m, 'title_wanderer', true);
  assert.equal(allowed.ok, true);
  assert.equal(m.record.titleId, 'title_wanderer');
  assert.ok(m.record.title.length > 0);

  const unequip = equipMemberTitle(m, null, true);
  assert.equal(unequip.ok, true);
  assert.equal(m.record.titleId, '');
  assert.equal(m.record.title, '');

  // Verify WorldPresenceManager.puppetSetTitle works end-to-end
  const playerRecords = new Map<string, PresencePlayerRecord>();
  const plazaPlayers = new Map<string, Record<string, unknown>>();
  const chatHistory: Record<ChatChannel, PresenceChatEntry[]> = { world: [], gathering: [], rumors: [] };
  const mgr = new WorldPresenceManager({
    playerRecords,
    plazaPlayers,
    chatHistory,
    maxHistory: 50,
    getRealOnlineCount: () => 1,
    hasRealPlazaVisitors: () => false,
    broadcastChat: () => {},
    broadcastPresence: () => {},
    broadcastPlazaUpdate: () => {},
    broadcastPlazaLeft: () => {},
    persistUserAndSlot: async () => {},
    deleteSlotFromDb: async () => {},
    deleteAccountFromDb: async () => {},
  });

  const roster = mgr.listPuppetRoster();
  const target = roster.find((r) => r.unlockedTitleIds.length > 0) || roster[0];
  const ownedId = target.unlockedTitleIds[0];
  const eqRes = mgr.puppetSetTitle(target.uid, ownedId);
  assert.equal(eqRes.ok, true);
  assert.equal(eqRes.member?.titleId, ownedId);
  assert.equal(playerRecords.get(target.uid)?.titleId, ownedId);

  const badRes = mgr.puppetSetTitle(target.uid, 'title_step2_nirvana');
  if (!target.unlockedTitleIds.includes('title_step2_nirvana')) {
    assert.equal(badRes.ok, false);
  }

  const clearRes = mgr.puppetSetTitle(target.uid, null);
  assert.equal(clearRes.ok, true);
  assert.equal(clearRes.member?.titleId, '');
});

test('strict bot self-consistency: mortal villager never boasts about Golden Core / breakthroughs', () => {
  const used = new Set<string>();
  const mortal1 = createMemberProfile(used, Date.now());
  mortal1.record.cultivationUnlocked = false;
  mortal1.record.realmIndex = 0;
  mortal1.record.realmName = 'ชาวบ้านธรรมดา';
  mortal1.record.officialRank = 0;
  if (mortal1.liveGameState) {
    mortal1.liveGameState.cultivationUnlocked = false;
    mortal1.liveGameState.royalSuccession = null;
  }

  const mortal2 = createMemberProfile(used, Date.now());
  mortal2.record.cultivationUnlocked = false;
  mortal2.record.realmIndex = 0;
  mortal2.record.realmName = 'ชาวบ้านธรรมดา';

  const promptLine = formatSpeakerProfileForPrompt(mortal1, 0);
  assert.match(promptLine, /ชาวบ้านธรรมดา/);
  assert.match(promptLine, /ห้ามบอกว่าตัวนี้ฝึกปราณหรือทะลวงขั้นเซียนเด็ดขาด/);

  // Test across 30 rolls that mortal topics never claim high-realm breakthroughs or old canned speed joke
  const recentIds: string[] = [];
  for (let i = 0; i < 30; i++) {
    const rng = () => ((i * 37) % 100) / 100;
    const scenario = pickFreshAmbientScenario('world', [mortal1, mortal2], recentIds, Date.now(), rng);
    recentIds.push(scenario.id);
    assert.equal(/แก่นทองคำ|ทัณฑ์สายฟ้า|ขี่กระบี่|กดคูณความเร็ว|กดเบรก/.test(scenario.directive), false);

    const topic = pickGroundedTopicForParticipants('world', [mortal1, mortal2], rng);
    assert.equal(/แก่นทองคำ|ทัณฑ์สายฟ้า|ขี่กระบี่|กดคูณความเร็ว|กดเบรก/.test(topic), false);

    const reply = buildNaturalCasualReply('ทะลวงแก่นทองคำยากมากเลย', 'เซียนใหญ่', 'world', mortal1, rng);
    assert.match(reply, /ชาวบ้าน|ธรรมดา|ทางโลก|เปิดเส้นปราณ|รากวิญญาณ|อีกตัว|ไม่ถึง/);
    assert.equal(/ผมเพิ่งทะลวงแก่นทองคำ|ข้าเพิ่งทะลวงแก่นทองคำ/.test(reply), false);
  }
});

test('anti-repetition detector blocks repeated Thai phrases and initRoster seeds zero canned chat lines', () => {
  const recent = [
    'เกมนี้กดคูณความเร็วไว้เพลินดีแฮะ แป๊บเดียวผ่านไปหลายปีแล้ว',
    'ฟาร์มสมุนไพรแถวหมู่บ้านชิงซานวันนี้เงียบจัง',
  ];
  assert.equal(
    isUtteranceTooSimilar('เกมนี้กดคูณความเร็วไว้เพลินดีแฮะ แป๊บเดียวผ่านไปหลายปีแล้ว', recent),
    true
  );
  assert.equal(
    isUtteranceTooSimilar('เกมนี้กดคูณความเร็วไว้เพลินดี แป๊บเดียวผ่านไปหลายปีเลย', recent),
    true
  );
  assert.equal(
    isUtteranceTooSimilar('มีใครรู้บ้างว่าร้านตลาดเมืองหลวงขายยาฟื้นพลังตรงไหน', recent),
    false
  );

  const playerRecords = new Map<string, PresencePlayerRecord>();
  const plazaPlayers = new Map<string, Record<string, unknown>>();
  const chatHistory: Record<ChatChannel, PresenceChatEntry[]> = { world: [], gathering: [], rumors: [] };
  const mgr = new WorldPresenceManager({
    playerRecords,
    plazaPlayers,
    chatHistory,
    maxHistory: 50,
    getRealOnlineCount: () => 0,
    hasRealPlazaVisitors: () => false,
    broadcastChat: () => {},
    broadcastPresence: () => {},
    broadcastPlazaUpdate: () => {},
    broadcastPlazaLeft: () => {},
    persistUserAndSlot: async () => {},
    deleteSlotFromDb: async () => {},
    deleteAccountFromDb: async () => {},
  });

  // No hardcoded startup banter should be pre-seeded into world chat
  assert.equal(chatHistory.world.length, 0);
  assert.equal(chatHistory.gathering.length, 0);
  assert.equal(chatHistory.rumors.length, 0);

  // Verify Lv.8 possession lifecycle on synthetic member
  const roster = mgr.listPuppetRoster();
  const target = roster[0];
  assert.equal(mgr.isPossessed(target.uid), false);
  mgr.setPossessed(target.uid, true);
  assert.equal(mgr.isPossessed(target.uid), true);

  const initialSlots = mgr.getMemberPossessionSlots(target.uid);
  assert.ok(initialSlots.length >= 1);
  assert.equal(initialSlots[0].slotId, 'slot_1');

  const savedSlot = mgr.saveMemberPossessedSlot(target.uid, 'slot_2', {
    ...initialSlots[0].saveData,
    characterName: 'ร่างใหม่ที่สิง',
    slotId: 'slot_2',
    ageYears: 25,
  });
  assert.ok(savedSlot);
  assert.equal(mgr.getMemberPossessionSlots(target.uid).some((s) => s.slotId === 'slot_2'), true);

  const deleted = mgr.deleteMemberPossessedSlot(target.uid, 'slot_2');
  assert.equal(deleted, true);
  assert.equal(mgr.getMemberPossessionSlots(target.uid).some((s) => s.slotId === 'slot_2'), false);

  mgr.setPossessed(target.uid, false);
  assert.equal(mgr.isPossessed(target.uid), false);
});

test('possessed bot snapshots and minimal partial saves rehydrate cleanly and run advanceOneMonth without errors', async () => {
  const { rehydrateGameState, advanceOneMonth } = await import('../engine/gameEngine');
  const used = new Set<string>();
  const m = createMemberProfile(used, Date.now());
  const fullSnap = buildMemberSaveSnapshot(m);

  // Full snapshot has valid talentIds, logs, unlockedTitleIds
  assert.ok(Array.isArray(fullSnap.talentIds) && (fullSnap.talentIds as string[]).length === 3);
  assert.ok(Array.isArray(fullSnap.logs) && (fullSnap.logs as unknown[]).length >= 1);

  const hydratedFull = rehydrateGameState(fullSnap as unknown as import('../types/game').GameState);
  assert.equal(hydratedFull.talentIds.length, 3);
  assert.ok(Array.isArray(hydratedFull.logs));
  assert.ok(Array.isArray(hydratedFull.triggeredOnceEvents));
  const stepped = advanceOneMonth(hydratedFull);
  assert.ok(stepped.nextState.characterName === m.record.characterName);

  // Also test an older Cloud SQL bot snapshot missing talentIds, logs, lifestyleId, triggeredOnceEvents
  const strippedLegacy = {
    playerId: m.uid,
    ownerUid: m.uid,
    slotId: 'slot_1',
    characterName: m.record.characterName,
    ageYears: 20,
    realmIndex: m.record.realmIndex,
    cultivationUnlocked: m.record.cultivationUnlocked,
    stats: m.record.stats,
    inventory: m.inventory,
    techniques: m.techniques,
    unlockedTitles: m.unlockedTitleIds,
  } as unknown as import('../types/game').GameState;

  const hydratedLegacy = rehydrateGameState(strippedLegacy);
  assert.equal(hydratedLegacy.talentIds.length, 3);
  assert.ok(Array.isArray(hydratedLegacy.logs) && hydratedLegacy.logs.length >= 1);
  assert.ok(Array.isArray(hydratedLegacy.triggeredOnceEvents));
  assert.ok(hydratedLegacy.unlockedTitleIds.length === m.unlockedTitleIds.length);
  const steppedLegacy = advanceOneMonth(hydratedLegacy);
  assert.ok(steppedLegacy.nextState.logs.length >= 1);
});

test('evaluateAmbientChatDecision guarantees world chat never goes silent past quiet threshold', () => {
  const now = 1_000_000;

  assert.deepEqual(
    evaluateAmbientChatDecision({
      now,
      lastChatAt: now - 1000,
      lastWorldChatAt: now - 1000,
      lastRealPlayerChatAt: now - 1000,
      forceBootOpening: true,
      roll: 0.99,
      channelRoll: 0.99,
    }),
    { shouldRun: true, channel: 'world' }
  );

  assert.equal(
    evaluateAmbientChatDecision({
      now,
      lastChatAt: now - 60_000,
      lastWorldChatAt: now - 60_000,
      lastRealPlayerChatAt: now - 10_000,
      forceBootOpening: false,
      roll: 0.1,
      channelRoll: 0.1,
    }).shouldRun,
    false
  );

  assert.deepEqual(
    evaluateAmbientChatDecision({
      now,
      lastChatAt: now - 10_000,
      lastWorldChatAt: now - 52_000,
      lastRealPlayerChatAt: now - 90_000,
      forceBootOpening: false,
      roll: 0.99,
      channelRoll: 0.99,
    }),
    { shouldRun: true, channel: 'world' }
  );
});

test('public updateChangelog never leaks bots or world-chat consistency logic', async () => {
  const { UPDATE_CHANGELOG } = await import('../data/updateChangelog');
  for (const entry of UPDATE_CHANGELOG) {
    const combined = `${entry.title} ${entry.rows.map((r) => `${r.area} ${r.what}`).join(' ')}`;
    assert.equal(
      /บอท|หุ่นเชิด|ความสอดคล้องระหว่างบทสนทนาในแชทโลก/.test(combined),
      false,
      `Public changelog leaked bot wording in ${entry.version}`
    );
  }
});



