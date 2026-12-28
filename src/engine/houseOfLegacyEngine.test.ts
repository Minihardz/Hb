import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGame } from './gameEngine.ts';
import {
  attemptClanCivilExam,
  attemptLegacyMilitaryExam,
  conscriptFiefArmy,
  declareArmedRebellion,
  dispatchClanToRebellion,
  drillClanArmy,
  emperorManageRebellion,
  ensureHouseOfLegacyState,
  establishDynastyViaHouseOfLegacy,
  getControlledGuardSeatsCount,
  getDualDynastyReadiness,
  installGoldenGuardCommander,
  launchConquestCampaign,
  manageFiefBuilding,
  recruitLegacyClanMember,
  tickHouseOfLegacyMonth,
} from './houseOfLegacyEngine.ts';
import {
  GOLDEN_GUARD_COUP_THRESHOLD,
  LEGACY_PROVINCES,
  MAX_CLAN_FIEFS,
  ROYAL_GUARD_COMMANDER_SEATS,
} from '../data/houseOfLegacyData.ts';

function makeTestState() {
  const s = createNewGame('หลินเฟิง', 'noble_scholar', ['sharp_mind']);
  s.silver = 12000;
  s.officialRank = 4;
  s.stats.body = 45;
  s.stats.wisdom = 50;
  s.houseOfLegacy = ensureHouseOfLegacyState(s);
  return s;
}

test('initial House of Legacy state has 9 provinces, 12 Royal Guard seats, and rebel territories', () => {
  const s = makeTestState();
  const legacy = ensureHouseOfLegacyState(s);
  assert.equal(legacy.provinces.length, 9);
  assert.equal(LEGACY_PROVINCES.length, 9);
  assert.equal(legacy.royalGuardSeats.length, 12);
  assert.equal(ROYAL_GUARD_COMMANDER_SEATS.length, 12);
  const rebelCount = legacy.provinces.filter((p) => p.faction === 'rebel').length;
  assert.equal(rebelCount, 4);
  assert.ok(legacy.clanMembers.length >= 4);
});

test('Civil exam enforces one-shot final placement and awards Zhuangyuan on high score', () => {
  const s = makeTestState();
  const res1 = attemptClanCivilExam(s, 'clan_kin_2', () => 0.99);
  assert.equal(res1.success, true);
  const kin2 = res1.nextState.houseOfLegacy!.clanMembers.find((m) => m.id === 'clan_kin_2')!;
  assert.equal(kin2.civilExamDone, true);
  assert.equal(kin2.civilHonor, 'zhuangyuan');
  assert.equal(kin2.civilRank, 4);

  // Attempting a second time must be blocked (House of Legacy one-shot rule)
  const res2 = attemptClanCivilExam(res1.nextState, 'clan_kin_2', () => 0.99);
  assert.equal(res2.success, false);
});

test('Military exam progresses Yihui -> Guide -> General of Cavalry', () => {
  let s = makeTestState();
  const memberId = 'clan_kin_3';
  const r1 = attemptLegacyMilitaryExam(s, memberId, () => 0.01);
  assert.equal(r1.success, true);
  s = r1.nextState;
  assert.equal(s.houseOfLegacy!.clanMembers.find((m) => m.id === memberId)!.militaryRank, 'yihui');

  const r2 = attemptLegacyMilitaryExam(s, memberId, () => 0.01);
  assert.equal(r2.success, true);
  s = r2.nextState;
  assert.equal(s.houseOfLegacy!.clanMembers.find((m) => m.id === memberId)!.militaryRank, 'guide');

  const r3 = attemptLegacyMilitaryExam(s, memberId, () => 0.01);
  assert.equal(r3.success, true);
  s = r3.nextState;
  assert.equal(s.houseOfLegacy!.clanMembers.find((m) => m.id === memberId)!.militaryRank, 'cavalry_general');
});

test('Suppressing rebels promotes commander, claims fief up to 3 max, and awards Earl -> Marquis -> Duke', () => {
  let s = makeTestState();
  // Give player Xuanwei rank so they can claim fiefs directly
  s.houseOfLegacy!.clanMembers[0].militaryRank = 'xuanwei_general';
  s.houseOfLegacy!.clanMembers[0].militaryMerit = 230;

  const r1 = dispatchClanToRebellion(
    s,
    { provinceId: 'xiliang_pass', clanMemberId: 'clan_player', side: 'suppress', claimFief: true },
    () => 0.01
  );
  assert.equal(r1.success, true);
  s = r1.nextState;
  assert.equal(s.houseOfLegacy!.provinces.find((p) => p.id === 'xiliang_pass')!.faction, 'clan');
  assert.equal(s.houseOfLegacy!.clanMembers[0].nobleTitle, 'earl');

  // Claim 2nd and 3rd fiefs
  const r2 = dispatchClanToRebellion(
    s,
    { provinceId: 'beijiang_pass', clanMemberId: 'clan_player', side: 'suppress', claimFief: true },
    () => 0.01
  );
  assert.equal(r2.success, true);
  s = r2.nextState;

  const r3 = dispatchClanToRebellion(
    s,
    { provinceId: 'shuzhou_gorge', clanMemberId: 'clan_player', side: 'suppress', claimFief: true },
    () => 0.01
  );
  assert.equal(r3.success, true);
  s = r3.nextState;
  assert.equal(s.houseOfLegacy!.clanMembers[0].nobleTitle, 'marquis');
  assert.equal(s.houseOfLegacy!.provinces.filter((p) => p.faction === 'clan').length, MAX_CLAN_FIEFS);

  // 4th rebel province cannot exceed MAX_CLAN_FIEFS (3) — returns to imperial court instead
  const r4 = dispatchClanToRebellion(
    s,
    { provinceId: 'yangzhou_delta', clanMemberId: 'clan_player', side: 'suppress', claimFief: true },
    () => 0.01
  );
  assert.equal(r4.success, true);
  s = r4.nextState;
  assert.equal(s.houseOfLegacy!.provinces.find((p) => p.id === 'yangzhou_delta')!.faction, 'imperial');
  assert.equal(s.houseOfLegacy!.provinces.filter((p) => p.faction === 'clan').length, MAX_CLAN_FIEFS);
});

test('Fief building upgrades, conscription, drilling, and monthly tax/grain tick work', () => {
  let s = makeTestState();
  s.houseOfLegacy!.provinces = s.houseOfLegacy!.provinces.map((p) =>
    p.id === 'xiliang_pass' ? { ...p, faction: 'clan', garrison: 4500 } : p
  );

  const up = manageFiefBuilding(s, 'xiliang_pass', 'barracks');
  assert.equal(up.success, true);
  s = up.nextState;
  assert.equal(s.houseOfLegacy!.provinces.find((p) => p.id === 'xiliang_pass')!.buildings.barracks, 2);

  const con = conscriptFiefArmy(s, 'xiliang_pass', 3000);
  assert.equal(con.success, true);
  s = con.nextState;
  assert.equal(s.houseOfLegacy!.provinces.find((p) => p.id === 'xiliang_pass')!.garrison, 7500);

  const dr = drillClanArmy(s, 'xiliang_pass');
  assert.equal(dr.success, true);
  s = dr.nextState;
  assert.ok(s.houseOfLegacy!.provinces.find((p) => p.id === 'xiliang_pass')!.training > 48);

  const silverBefore = s.silver;
  s.ageMonths += 1;
  s = tickHouseOfLegacyMonth(s);
  assert.ok(s.silver > silverBefore);
});

test('Path 2: Installing 7/12 Golden-Armor Commanders unlocks Court Coup Dynasty Founding', () => {
  let s = makeTestState();
  s.officialRank = 2;
  s.houseOfLegacy!.courtClout = 80;

  // Recruit enough clan members so we have >= 7 distinct commanders
  for (let i = 0; i < 4; i++) {
    const rec = recruitLegacyClanMember(s);
    assert.equal(rec.success, true);
    s = rec.nextState;
  }

  for (let i = 0; i < GOLDEN_GUARD_COUP_THRESHOLD; i++) {
    const seatId = ROYAL_GUARD_COMMANDER_SEATS[i].id;
    const memberId = s.houseOfLegacy!.clanMembers[i].id;
    const inst = installGoldenGuardCommander(s, { seatId, clanMemberId: memberId });
    assert.equal(inst.success, true);
    s = inst.nextState;
  }

  assert.equal(getControlledGuardSeatsCount(s.houseOfLegacy!), 7);
  const readiness = getDualDynastyReadiness(s);
  assert.equal(readiness.courtCoup.ready, true);

  // Empty dynasty name must fail validation
  const bad = establishDynastyViaHouseOfLegacy(s, { path: 'court_coup', dynastyName: '   ' });
  assert.equal(bad.success, false);

  const coup = establishDynastyViaHouseOfLegacy(s, { path: 'court_coup', dynastyName: 'ต้าหลิน' });
  assert.equal(coup.success, true);
  assert.equal(coup.nextState.royalSuccession?.isRoyal, true);
  assert.equal(coup.nextState.royalSuccession?.dynastyName, 'ราชวงศ์ต้าหลิน');
  assert.equal(coup.nextState.houseOfLegacy?.dynastyFoundedVia, 'court_coup');
});

test('Path 1: Aiding rebels, declaring armed rebellion, conquering 5 provinces + Capital founds New Dynasty', () => {
  let s = makeTestState();
  // Aid rebels to build alliance
  const aid = dispatchClanToRebellion(s, {
    provinceId: 'xiliang_pass',
    clanMemberId: 'clan_kin_1',
    side: 'aid_rebel',
  });
  assert.equal(aid.success, true);
  s = aid.nextState;
  assert.ok(s.houseOfLegacy!.rebelAlliance >= 20);

  // Give clan 1 strong fief and declare rebellion
  s.houseOfLegacy!.grain = 2000;
  s.houseOfLegacy!.provinces = s.houseOfLegacy!.provinces.map((p) =>
    p.id === 'zhongyuan_plain' ? { ...p, faction: 'clan', garrison: 60000, training: 90 } : p
  );
  const reb = declareArmedRebellion(s);
  assert.equal(reb.success, true);
  s = reb.nextState;
  assert.equal(s.houseOfLegacy!.rebellionDeclared, true);

  // Conquer 4 neighbors of zhongyuan_plain including imperial_capital
  const targets: Array<'imperial_capital' | 'xiliang_pass' | 'donghai_port' | 'jingzhou_terrace'> = [
    'imperial_capital',
    'xiliang_pass',
    'donghai_port',
    'jingzhou_terrace',
  ];
  for (const targetId of targets) {
    s.houseOfLegacy!.provinces = s.houseOfLegacy!.provinces.map((p) =>
      p.id === 'zhongyuan_plain' ? { ...p, garrison: 60000 } : p
    );
    const camp = launchConquestCampaign(
      s,
      { fromProvinceId: 'zhongyuan_plain', targetProvinceId: targetId, clanMemberId: 'clan_player' },
      () => 0.01
    );
    assert.equal(camp.success, true);
    s = camp.nextState;
  }

  const readiness = getDualDynastyReadiness(s);
  assert.equal(readiness.conquest.ready, true);
  assert.equal(readiness.conquest.controlsCapital, true);

  const founded = establishDynastyViaHouseOfLegacy(s, { path: 'conquest', dynastyName: 'ต้าเสวียน' });
  assert.equal(founded.success, true);
  assert.equal(founded.nextState.royalSuccession?.isRoyal, true);
  assert.equal(founded.nextState.royalSuccession?.dynastyName, 'ราชวงศ์ต้าเสวียน');
  assert.equal(founded.nextState.houseOfLegacy?.dynastyFoundedVia, 'conquest');
});

test('Emperor can suppress or pacify & recruit provincial rebellions', () => {
  let s = makeTestState();
  s.royalSuccession = {
    isRoyal: true,
    royalRole: 'emperor',
    fatherName: 'จักรพรรดิ',
    fatherAge: 40,
    fatherStatus: 'abdicated',
    fatherPower: 600,
    courtSupport: 85,
    siblings: [],
    usurpCooldownMonths: 0,
    treasurySilver: 1500,
    nationalStability: 70,
    militaryPower: 70,
    mandateOfHeaven: 75,
  };
  const res = emperorManageRebellion(s, { provinceId: 'beijiang_pass', action: 'pacify_recruit' });
  assert.equal(res.success, true);
  assert.equal(res.nextState.houseOfLegacy!.provinces.find((p) => p.id === 'beijiang_pass')!.faction, 'imperial');
  assert.ok((res.nextState.royalSuccession?.nationalStability ?? 0) > 70);
});
