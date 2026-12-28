import test from 'node:test';
import assert from 'node:assert/strict';
import type { BotQaReport } from '../types/game';
import {
  computeBotQaReportCounts,
  diffBotQaReportsToSync,
  mergeBotQaReports,
} from './botQaMerge';

function makeReport(overrides: Partial<BotQaReport> = {}): BotQaReport {
  return {
    id: 'qa_default',
    kind: 'bug',
    severity: 'medium',
    status: 'new',
    reporterUid: 'bot_1',
    reporterName: 'ข้าวปั้น',
    reporterRealm: 'หลอมแก่นปราณ',
    title: 'ป้องกันการคลิกซ้ำปุ่มควบคุมเวลาใน TopHud ระหว่างเปลี่ยนฉาก',
    summary: 'สรุปปัญหา',
    evidence: 'หลักฐาน',
    suggestedFix: 'แนวทางแก้ไข',
    relatedFiles: ['src/components/TopHud.tsx'],
    monthsSimulated: 16,
    createdAt: '2026-12-24T09:00:00.000Z',
    updatedAt: '2026-12-24T09:00:00.000Z',
    ...overrides,
  };
}

test('mergeBotQaReports retains all cloud reports even when server restarts with empty memory', () => {
  const cloud = [
    makeReport({ id: 'qa_old_1', title: 'รายงานเก่า 1', status: 'acknowledged' }),
    makeReport({
      id: 'qa_old_2',
      kind: 'feature_request',
      title: 'รายงานเก่า 2',
      status: 'resolved',
      createdAt: '2026-12-24T10:00:00.000Z',
    }),
  ];

  const merged = mergeBotQaReports([], cloud);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'qa_old_2');
  assert.equal(merged[0].status, 'resolved');
  assert.equal(merged[1].id, 'qa_old_1');
  assert.equal(merged[1].status, 'acknowledged');
});

test('mergeBotQaReports preserves Lv.8 reviewed status over freshly generated new duplicate', () => {
  const serverFresh = makeReport({
    id: 'qa_new_id_after_restart',
    title: 'ป้องกันการคลิกซ้ำปุ่มควบคุมเวลาใน TopHud ระหว่างเปลี่ยนฉาก',
    status: 'new',
    createdAt: '2026-12-24T11:00:00.000Z',
    updatedAt: '2026-12-24T11:00:00.000Z',
  });
  const cloudReviewed = makeReport({
    id: 'qa_persisted_1',
    title: 'ป้องกันการคลิกซ้ำปุ่มควบคุมเวลาใน TopHud ระหว่างเปลี่ยนฉาก',
    status: 'acknowledged',
    createdAt: '2026-12-24T09:00:00.000Z',
    updatedAt: '2026-12-24T09:30:00.000Z',
  });

  // Even if server generated a duplicate later, the reviewed cloud report stays reviewed unless explicitly changed
  const mergedSameId = mergeBotQaReports(
    [makeReport({ id: 'qa_persisted_1', status: 'new', updatedAt: '2026-12-24T09:00:00.000Z' })],
    [cloudReviewed]
  );
  assert.equal(mergedSameId.length, 1);
  assert.equal(mergedSameId[0].status, 'acknowledged');

  // If server report is strictly older or equal timestamp, reviewed status wins
  const mergedByTitle = mergeBotQaReports(
    [{ ...serverFresh, updatedAt: '2026-12-24T09:20:00.000Z' }],
    [cloudReviewed]
  );
  assert.equal(mergedByTitle.length, 1);
  assert.equal(mergedByTitle[0].status, 'acknowledged');
  assert.equal(mergedByTitle[0].createdAt, '2026-12-24T09:00:00.000Z');
});

test('mergeBotQaReports respects explicit deletions and never truncates large histories', () => {
  const many = Array.from({ length: 210 }, (_, idx) =>
    makeReport({
      id: `qa_${idx}`,
      title: `รายงานที่ ${idx}`,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, idx)).toISOString(),
    })
  );

  const deleted = new Set(['qa_5', 'qa_200']);
  const merged = mergeBotQaReports(many.slice(0, 100), many.slice(100), deleted);
  assert.equal(merged.length, 208);
  assert.equal(merged.some((r) => r.id === 'qa_5' || r.id === 'qa_200'), false);
});

test('diffBotQaReportsToSync returns only missing or status-updated reports to avoid no-op writes', () => {
  const repA = makeReport({ id: 'qa_a', title: 'รายการ A', status: 'acknowledged' });
  const repB = makeReport({ id: 'qa_b', title: 'รายการ B', status: 'new' });

  // No-op when identical
  assert.equal(diffBotQaReportsToSync([repA], [repA]).length, 0);

  // Syncs missing report B only
  const diffMissing = diffBotQaReportsToSync([repA, repB], [repA]);
  assert.equal(diffMissing.length, 1);
  assert.equal(diffMissing[0].id, 'qa_b');

  // Syncs status upgrade from acknowledged -> resolved
  const repAResolved = {
    ...repA,
    status: 'resolved' as const,
    updatedAt: '2026-12-24T12:00:00.000Z',
  };
  const diffUpdated = diffBotQaReportsToSync([repAResolved], [repA]);
  assert.equal(diffUpdated.length, 1);
  assert.equal(diffUpdated[0].status, 'resolved');
});

test('computeBotQaReportCounts computes exact KPI counts across kinds and statuses', () => {
  const counts = computeBotQaReportCounts([
    makeReport({ id: '1', kind: 'bug', status: 'new' }),
    makeReport({ id: '2', kind: 'balance', status: 'acknowledged' }),
    makeReport({ id: '3', kind: 'feature_request', status: 'resolved' }),
    makeReport({ id: '4', kind: 'bug', status: 'dismissed' }),
  ]);
  assert.deepEqual(counts, {
    totalReports: 4,
    newCount: 1,
    bugCount: 2,
    balanceCount: 1,
    featureCount: 1,
  });
});
