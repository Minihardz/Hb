import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeStaffRosterSources } from './staffRosterMerge.ts';

test('mergeStaffRosterSources keeps all 3 staff including offline members when server returns only 1', () => {
  const nowMs = Date.UTC(2026, 11, 23, 12, 0, 0); // 2026-12-23 19:00 BKK

  const merged = mergeStaffRosterSources({
    nowMs,
    serverRows: [
      {
        uid: 'owner_uid',
        displayName: 'เจ้าสำนัก',
        characterName: 'เทพอสนี',
        adminLevel: 8,
        online: true,
        connectedSince: '2026-12-23T11:30:00.000Z',
        lastSeenAt: '2026-12-23T12:00:00.000Z',
        todayDateKey: '2026-12-23',
        yesterdayDateKey: '2026-12-22',
        todaySeconds: 1800,
        yesterdaySeconds: 3600,
      },
    ],
    firestoreAdmins: [
      { uid: 'owner_uid', displayName: 'เจ้าสำนัก', adminLevel: 8 },
      { uid: 'deputy_uid', displayName: 'รองหัวหน้า', adminLevel: 7 },
      { uid: 'helper_uid', displayName: 'ผู้ช่วยฝึกหัด', adminLevel: 1 },
    ],
    firestorePresences: [
      {
        uid: 'deputy_uid',
        displayName: 'รองหัวหน้า',
        characterName: 'กระบี่ดารา',
        adminLevel: 7,
        todayDateKey: '2026-12-23',
        todaySeconds: 900,
        yesterdayDateKey: '2026-12-22',
        yesterdaySeconds: 5400,
        lastSeenAt: '2026-12-23T09:15:00.000Z',
      },
    ],
  });

  assert.equal(merged.length, 3);
  assert.equal(merged[0].uid, 'owner_uid');
  assert.equal(merged[0].online, true);
  assert.equal(merged[0].todaySeconds, 1800);

  // Offline Lv.7 keeps cloud presence duration & character name
  assert.equal(merged[1].uid, 'deputy_uid');
  assert.equal(merged[1].online, false);
  assert.equal(merged[1].adminLevel, 7);
  assert.equal(merged[1].todaySeconds, 900);
  assert.equal(merged[1].yesterdaySeconds, 5400);
  assert.equal(merged[1].characterName, 'กระบี่ดารา');

  // Offline Lv.1 with zero presence history still appears in the roster
  assert.equal(merged[2].uid, 'helper_uid');
  assert.equal(merged[2].online, false);
  assert.equal(merged[2].adminLevel, 1);
  assert.equal(merged[2].todaySeconds, 0);
  assert.equal(merged[2].yesterdaySeconds, 0);
});

test('mergeStaffRosterSources rolls over yesterday totals correctly for offline staff', () => {
  const nowMs = Date.UTC(2026, 11, 24, 3, 0, 0); // 2026-12-24 10:00 BKK

  const merged = mergeStaffRosterSources({
    nowMs,
    serverRows: [],
    firestoreAdmins: [{ uid: 'mod_uid', displayName: 'ผู้ดูแล', adminLevel: 4 }],
    firestorePresences: [
      {
        uid: 'mod_uid',
        todayDateKey: '2026-12-23',
        todaySeconds: 2400,
        yesterdayDateKey: '2026-12-22',
        yesterdaySeconds: 1200,
      },
    ],
  });

  assert.equal(merged.length, 1);
  assert.equal(merged[0].todayDateKey, '2026-12-24');
  assert.equal(merged[0].yesterdayDateKey, '2026-12-23');
  assert.equal(merged[0].todaySeconds, 0);
  assert.equal(merged[0].yesterdaySeconds, 2400);
});
