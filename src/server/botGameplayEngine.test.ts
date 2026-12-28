import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRandomizedGame } from '../engine/gameEngine';
import {
  auditGameStateInvariants,
  BotQaReportStore,
  playBotGameStep,
  runFullBotQaAndCodebaseAudit,
  runSandboxPlaytest,
} from './botGameplayEngine';

test('playBotGameStep runs real gameEngine turns cleanly without high-severity anomalies', () => {
  let state = createRandomizedGame('ฉินเยว่', { playerId: 'bot_test_1' });
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 12; i++) {
    const step = playBotGameStep(state, rng);
    state = step.nextState;
    assert.ok(step.actionsTaken.length > 0);
    assert.equal(
      step.anomalies.filter((a) => a.severity === 'high').length,
      0,
      `unexpected high anomaly: ${JSON.stringify(step.anomalies)}`
    );
  }
  assert.ok(state.logs.length > 0, 'real engine should record gameplay logs');
});

test('auditGameStateInvariants catches NaN, negative silver, invalid location, and dead-but-playing bug', () => {
  const base = createRandomizedGame('หลี่เฟย', { playerId: 'bot_bug_check' });
  const broken = {
    ...base,
    silver: -50,
    qi: Number.NaN,
    health: 0,
    phase: 'PLAYING' as const,
    locationId: 'fake_abyss_location' as typeof base.locationId,
  };
  const issues = auditGameStateInvariants(broken);
  assert.ok(issues.length >= 4, `expected >= 4 invariant issues, got ${issues.length}`);
  assert.ok(issues.some((i) => i.code.startsWith('nan_')));
  assert.ok(issues.some((i) => i.code === 'negative_currency'));
  assert.ok(issues.some((i) => i.code.startsWith('invalid_location_')));
  assert.ok(issues.some((i) => i.code === 'alive_with_zero_hp'));
});

test('runSandboxPlaytest simulates multiple months safely and produces telemetry', () => {
  const base = createRandomizedGame('ซ่งอวิ๋น', { playerId: 'bot_sim_1' });
  const sim = runSandboxPlaytest(base, 12);
  assert.equal(sim.monthsPlayed, 12);
  assert.ok(sim.actionsSample.length > 0);
  assert.equal(sim.reporterName, 'ซ่งอวิ๋น');
});

test('runFullBotQaAndCodebaseAudit runs real sandbox playtests + codebase inspection without Gemini client', async () => {
  const botA = createRandomizedGame('เหวินอี้', { playerId: 'bot_qa_a' });
  const botB = createRandomizedGame('มู่หรงซี', { playerId: 'bot_qa_b' });
  const result = await runFullBotQaAndCodebaseAudit([botA, botB], null, 8);
  assert.equal(result.telemetries.length, 2);
  assert.equal(
    result.telemetries.reduce((s, t) => s + t.monthsPlayed, 0),
    16
  );
  assert.ok(result.filesInspected.length >= 1, 'should inspect real project files');
  assert.ok(Array.isArray(result.reportsGenerated));
});

test('BotQaReportStore persists, deduplicates, updates status, and deletes reports', () => {
  const tmpFile = path.join(os.tmpdir(), `bot-qa-test-${Date.now()}.json`);
  try {
    const store = new BotQaReportStore(tmpFile);
    const now = new Date().toISOString();
    const runResult = {
      ranAt: now,
      staticWarningsCount: 0,
      filesInspected: ['src/App.tsx'],
      telemetries: [
        {
          reporterUid: 'bot_1',
          reporterName: 'หลินชิง',
          startRealm: 'สร้างฐานปราณ',
          endRealm: 'สร้างฐานปราณ',
          cultivationUnlocked: true,
          monthsPlayed: 24,
          eventsResolved: 4,
          breakthroughAttempts: 1,
          breakthroughSuccesses: 0,
          itemsUsed: 2,
          itemsBought: 1,
          sectsJoined: 1,
          examsTaken: 0,
          deaths: 0,
          actionsSample: ['เดินเวลา'],
          recentLogTitles: ['ฝึกปราณ'],
          anomalies: [],
        },
      ],
      reportsGenerated: [
        {
          id: 'qa_1',
          kind: 'feature_request' as const,
          severity: 'medium' as const,
          status: 'new' as const,
          reporterUid: 'bot_1',
          reporterName: 'หลินชิง',
          reporterRealm: 'สร้างฐานปราณ',
          title: 'เพิ่มหน้าสรุปสถิติรายปีให้ผู้เล่น',
          summary: 'ช่วยให้เห็นพัฒนาการแต่ละปีง่ายขึ้น',
          evidence: 'ทดสอบเล่น 24 เดือน',
          suggestedFix: 'เพิ่มการ์ดสรุปในแท็บบันทึก',
          relatedFiles: ['src/App.tsx'],
          monthsSimulated: 24,
          createdAt: now,
          updatedAt: now,
        },
      ],
    };

    assert.equal(store.recordRun(runResult), 1);
    assert.equal(store.recordRun(runResult), 0, 'duplicate title should be deduplicated');

    const updated = store.updateStatus('qa_1', 'resolved', 'แก้ไขแล้ว');
    assert.equal(updated?.status, 'resolved');
    assert.equal(updated?.adminNote, 'แก้ไขแล้ว');

    const summary = store.getSummary();
    assert.equal(summary.totalReports, 1);
    assert.equal(summary.totalMonthsSimulated, 48);
    assert.ok(summary.totalFilesIndexed >= 20);

    // Reload from disk to verify persistence
    const reloaded = new BotQaReportStore(tmpFile);
    assert.equal(reloaded.listReports().length, 1);
    assert.equal(reloaded.listReports()[0].status, 'resolved');

    assert.equal(reloaded.deleteReport('qa_1'), true);
    assert.equal(reloaded.listReports().length, 0);
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});

test('BotQaReportStore hydrates persisted records and updates fallback reports without 404 after cold start', () => {
  const store = new BotQaReportStore(null);
  const older = '2026-12-20T08:00:00.000Z';
  const persisted = {
    id: 'qa_cloud_only_1',
    kind: 'bug' as const,
    severity: 'medium' as const,
    status: 'acknowledged' as const,
    reporterUid: 'bot_9',
    reporterName: 'ข้าวปั้น',
    reporterRealm: 'หลอมแก่นปราณ',
    title: 'ป้องกันการคลิกซ้ำปุ่มควบคุมเวลาใน TopHud',
    summary: 'สรุป',
    evidence: 'หลักฐาน',
    suggestedFix: 'เพิ่ม disabled',
    relatedFiles: ['src/components/TopHud.tsx'],
    monthsSimulated: 16,
    createdAt: older,
    updatedAt: '2026-12-20T09:00:00.000Z',
  };

  store.hydrate([persisted], {
    lastRunAt: '2026-12-20T08:00:00.000Z',
    totalMonthsSimulated: 96,
    totalAnomaliesFound: 2,
  });

  assert.equal(store.listReports().length, 1);
  assert.equal(store.listReports()[0].status, 'acknowledged');
  assert.equal(store.getSummary().totalMonthsSimulated, 96);

  // Simulate cold-started empty store receiving PATCH with fallbackReport from Firestore
  const coldStore = new BotQaReportStore(null);
  const resolved = coldStore.updateStatus('qa_cloud_only_1', 'resolved', 'แก้แล้วใน v2.8.3', persisted);
  assert.ok(resolved);
  assert.equal(resolved.status, 'resolved');
  assert.equal(resolved.adminNote, 'แก้แล้วใน v2.8.3');
  assert.equal(coldStore.listReports().length, 1);
});

