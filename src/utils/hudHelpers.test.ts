import test from 'node:test';
import assert from 'node:assert/strict';
import { createRandomizedGame, getLocationAccessStatus } from '../engine/gameEngine';
import {
  buildYearlySummaryReport,
  computeQiProgress,
  createYearStartSnapshot,
  shouldTriggerYearlySummary,
} from './hudHelpers';

test('computeQiProgress accurately detects normal, full (100%), over-cap (>100%), and max realm', () => {
  const normal = computeQiProgress(450, 1000, true);
  assert.equal(normal.rawPct, 45);
  assert.equal(normal.barWidthPct, 45);
  assert.equal(normal.isReadyToBreakthrough, false);
  assert.equal(normal.isOverCap, false);
  assert.equal(normal.overflowQi, 0);

  const exactFull = computeQiProgress(1000, 1000, true);
  assert.equal(exactFull.rawPct, 100);
  assert.equal(exactFull.barWidthPct, 100);
  assert.equal(exactFull.isReadyToBreakthrough, true);
  assert.equal(exactFull.isOverCap, false);
  assert.equal(exactFull.overflowQi, 0);

  const overCap = computeQiProgress(1420, 1000, true);
  assert.equal(overCap.rawPct, 142);
  assert.equal(overCap.barWidthPct, 100);
  assert.equal(overCap.isReadyToBreakthrough, true);
  assert.equal(overCap.isOverCap, true);
  assert.equal(overCap.overflowQi, 420);
  assert.equal(overCap.overflowPct, 42);

  const maxRealm = computeQiProgress(999999, 500000, false);
  assert.equal(maxRealm.rawPct, 100);
  assert.equal(maxRealm.isOverCap, false);
  assert.equal(maxRealm.isReadyToBreakthrough, false);
});

test('shouldTriggerYearlySummary only fires on x2 or x5 when crossing a year while alive and enabled', () => {
  assert.equal(
    shouldTriggerYearlySummary({
      prevAgeYears: 20,
      nextAgeYears: 21,
      speed: 5,
      enabled: true,
      hasPendingEvent: false,
      isAlive: true,
    }),
    true
  );

  assert.equal(
    shouldTriggerYearlySummary({
      prevAgeYears: 20,
      nextAgeYears: 21,
      speed: 2,
      enabled: true,
      hasPendingEvent: false,
      isAlive: true,
    }),
    true
  );

  // Does not fire on 1x or paused
  assert.equal(
    shouldTriggerYearlySummary({
      prevAgeYears: 20,
      nextAgeYears: 21,
      speed: 1,
      enabled: true,
      hasPendingEvent: false,
      isAlive: true,
    }),
    false
  );

  // Does not fire when disabled, same year, pending event, or dead
  assert.equal(
    shouldTriggerYearlySummary({
      prevAgeYears: 20,
      nextAgeYears: 21,
      speed: 5,
      enabled: false,
      hasPendingEvent: false,
      isAlive: true,
    }),
    false
  );
  assert.equal(
    shouldTriggerYearlySummary({
      prevAgeYears: 21,
      nextAgeYears: 21,
      speed: 5,
      enabled: true,
      hasPendingEvent: false,
      isAlive: true,
    }),
    false
  );
  assert.equal(
    shouldTriggerYearlySummary({
      prevAgeYears: 20,
      nextAgeYears: 21,
      speed: 5,
      enabled: true,
      hasPendingEvent: true,
      isAlive: true,
    }),
    false
  );
});

test('buildYearlySummaryReport captures critical health, over-cap Qi, major events, chronicle, and year deltas', () => {
  const base = createRandomizedGame('หลินเฟย', { playerId: 'test_summary_1' });
  const startState = {
    ...base,
    cultivationUnlocked: true,
    realmIndex: 1,
    ageYears: 18,
    qi: 100,
    silver: 50,
    spiritStones: 5,
    fame: 10,
    health: 95,
    maxHealth: 100,
  };
  const snapshot = createYearStartSnapshot(startState);

  const endState = {
    ...startState,
    ageYears: 19,
    qi: 520, // well over qiRequired for realmIndex 1
    silver: 180,
    spiritStones: 14,
    fame: 35,
    health: 25, // critical health <= 35%
    logs: [
      {
        id: 'log_major_1',
        year: 18,
        month: 9,
        title: 'ทะลวงระดับพลังที่ หุบเขาปรุงโอสถ',
        text: 'ดูดซับพลังปราณมหาศาลจนล้นทะลักระหว่างเดินทางเยือนหุบเขาปรุงโอสถ',
        category: 'วาสนา',
        rarity: 'rare' as const,
        isMajor: true,
        deltaSummary: ['ปราณ +220'],
      },
      {
        id: 'log_npc_1',
        year: 18,
        month: 6,
        title: 'สนทนากับอาจารย์ผู้เฒ่าที่ หมู่บ้านชิงซาน',
        text: 'ได้พบชายชราใจดีถ่ายทอดเคล็ดวิชาเบื้องต้น',
        category: 'ผู้คน',
        rarity: 'uncommon' as const,
        isMajor: false,
      },
      {
        id: 'log_routine_1',
        year: 18,
        month: 4,
        title: 'ฝึกเดินลมปราณประจำเดือน',
        text: 'ปราณไหลเวียนสม่ำเสมอ',
        category: 'ฝึกตน',
        rarity: 'common' as const,
        isMajor: false,
      },
    ],
  };

  const report = buildYearlySummaryReport(endState, 18, 5, snapshot);
  assert.equal(report.completedYear, 18);
  assert.equal(report.newAgeYears, 19);
  assert.equal(report.totalEvents, 3);
  assert.equal(report.majorEvents.length, 1);
  assert.equal(report.majorEvents[0].id, 'log_major_1');
  assert.equal(report.deltas.silver, 130);
  assert.equal(report.deltas.spiritStones, 9);
  assert.equal(report.deltas.fame, 25);
  assert.equal(report.deltas.health, -70);
  assert.equal(report.snapshot.qiProgress.isOverCap, true);
  assert.ok(report.warnings.some((w) => w.severity === 'critical'));
  assert.ok(report.warnings.some((w) => w.severity === 'ready'));

  // Chronicle timeline sorted chronologically (month 4 -> 6 -> 9)
  assert.equal(report.chronicle.timeline.length, 3);
  assert.deepEqual(
    report.chronicle.timeline.map((e) => e.month),
    [4, 6, 9]
  );
  assert.ok(report.chronicle.locationsVisited.includes('หุบเขาปรุงโอสถ'));
  assert.ok(report.chronicle.locationsVisited.includes('หมู่บ้านชิงซาน'));
  assert.equal(report.chronicle.promotions.length, 1);
  assert.equal(report.chronicle.npcEncounters.length, 1);
});

test('getLocationAccessStatus enforces royal bedchamber, imperial palace, and capital lock rules consistently', () => {
  const base = createRandomizedGame('อาเป่า', { playerId: 'test_map_access' });

  // 1. Plain commoner cannot enter royal_bedchamber, imperial_palace, or golden_capital
  const commoner = {
    ...base,
    cultivationUnlocked: false,
    realmIndex: 0,
    officialRank: 0 as const,
    examTier: 0 as const,
    dualPathGranted: false,
    royalSuccession: undefined,
  };
  assert.equal(getLocationAccessStatus(commoner, 0, 'royal_bedchamber').unlocked, false);
  assert.equal(getLocationAccessStatus(commoner, 0, 'imperial_palace').unlocked, false);
  assert.ok(getLocationAccessStatus(commoner, 0, 'imperial_palace').reason?.includes('ขุนนางขั้น 5'));
  assert.equal(getLocationAccessStatus(commoner, 6, 'golden_capital').unlocked, false);

  // 2. Low-rank county clerk (Rank 9) can enter golden_capital, but CANNOT enter imperial_palace or royal_bedchamber
  const rank9Clerk = { ...commoner, officialRank: 9 as const };
  assert.equal(getLocationAccessStatus(rank9Clerk, 6, 'golden_capital').unlocked, true);
  assert.equal(getLocationAccessStatus(rank9Clerk, 0, 'imperial_palace').unlocked, false);
  assert.equal(getLocationAccessStatus(rank9Clerk, 0, 'royal_bedchamber').unlocked, false);

  // 3. High-rank official (Rank 5) can enter imperial_palace, still NOT royal_bedchamber
  const rank5Official = { ...commoner, officialRank: 5 as const };
  assert.equal(getLocationAccessStatus(rank5Official, 0, 'imperial_palace').unlocked, true);
  assert.equal(getLocationAccessStatus(rank5Official, 0, 'royal_bedchamber').unlocked, false);

  // 4. Royal family member can enter both royal_bedchamber and imperial_palace
  const royal = {
    ...commoner,
    royalSuccession: {
      isRoyal: true,
      royalRole: 'prince' as const,
      fatherName: 'จักรพรรดิดาราทอง',
      fatherAge: 48,
      fatherStatus: 'reigning' as const,
      fatherPower: 80,
      courtSupport: 50,
      siblings: [],
      usurpCooldownMonths: 0,
    },
  };
  assert.equal(getLocationAccessStatus(royal, 0, 'royal_bedchamber').unlocked, true);
  assert.equal(getLocationAccessStatus(royal, 0, 'imperial_palace').unlocked, true);
  assert.equal(getLocationAccessStatus(royal, 6, 'golden_capital').unlocked, true);

  // 5. Foundation cultivator (realmIndex 15) can visit imperial_palace as honored guest, not royal_bedchamber
  const foundation = { ...commoner, cultivationUnlocked: true, realmIndex: 15 };
  assert.equal(getLocationAccessStatus(foundation, 0, 'imperial_palace').unlocked, true);
  assert.equal(getLocationAccessStatus(foundation, 0, 'royal_bedchamber').unlocked, false);
});
