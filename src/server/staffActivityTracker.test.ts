import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatStaffDurationThai,
  getBangkokDateKey,
  getYesterdayDateKey,
  resolveDailySecondsFromSnapshot,
  splitIntervalByBangkokDay,
  StaffActivityTracker,
} from './staffActivityTracker';

test('getBangkokDateKey and getYesterdayDateKey roll over exactly at Bangkok midnight (UTC+7)', () => {
  // 2026-12-23 23:59:59 UTC+7 == 2026-12-23T16:59:59Z
  const beforeMidnight = Date.parse('2026-12-23T16:59:59Z');
  assert.equal(getBangkokDateKey(beforeMidnight), '2026-12-23');
  assert.equal(getYesterdayDateKey(beforeMidnight), '2026-12-22');

  // 2026-12-24 00:00:00 UTC+7 == 2026-12-23T17:00:00Z
  const atMidnight = Date.parse('2026-12-23T17:00:00Z');
  assert.equal(getBangkokDateKey(atMidnight), '2026-12-24');
  assert.equal(getYesterdayDateKey(atMidnight), '2026-12-23');
});

test('splitIntervalByBangkokDay splits cross-midnight sessions accurately into yesterday and today', () => {
  // 2026-12-23 23:30:00 BKK (16:30:00Z) -> 2026-12-24 00:45:00 BKK (17:45:00Z)
  const startMs = Date.parse('2026-12-23T16:30:00Z');
  const endMs = Date.parse('2026-12-23T17:45:00Z');
  const split = splitIntervalByBangkokDay(startMs, endMs);

  assert.equal(split['2026-12-23'], 30 * 60);
  assert.equal(split['2026-12-24'], 45 * 60);
});

test('resolveDailySecondsFromSnapshot rolls yesterday forward automatically when staff is offline today', () => {
  // Staff was last active on 2026-12-23 for 2 hours (7200s); now it is 2026-12-24
  const rolled = resolveDailySecondsFromSnapshot(
    {
      todayDateKey: '2026-12-23',
      todaySeconds: 7200,
      yesterdayDateKey: '2026-12-22',
      yesterdaySeconds: 3600,
    },
    '2026-12-24',
    '2026-12-23'
  );
  assert.equal(rolled.todaySeconds, 0);
  assert.equal(rolled.yesterdaySeconds, 7200);

  // Two days later (2026-12-25), both today and yesterday should be 0
  const stale = resolveDailySecondsFromSnapshot(
    {
      todayDateKey: '2026-12-23',
      todaySeconds: 7200,
      yesterdayDateKey: '2026-12-22',
      yesterdaySeconds: 3600,
    },
    '2026-12-25',
    '2026-12-24'
  );
  assert.equal(stale.todaySeconds, 0);
  assert.equal(stale.yesterdaySeconds, 0);
});

test('StaffActivityTracker tracks live online time, prevents double counting, excludes Lv.0, and sorts roster cleanly', () => {
  const tracker = new StaffActivityTracker();
  const t0 = Date.parse('2026-12-23T16:30:00Z'); // 2026-12-23 23:30 BKK

  // Regular player (Lv.0) must be ignored
  assert.equal(
    tracker.markOnline('regular_player', { displayName: 'ผู้เล่นทั่วไป', adminLevel: 0 }, t0),
    false
  );

  // Helper Lv.1 logs in at 23:30 BKK
  assert.equal(
    tracker.markOnline('helper_1', { displayName: 'ผู้ช่วยเอ', characterName: 'กระบี่หยก', adminLevel: 1 }, t0),
    true
  );

  // At 00:45 BKK next day (2026-12-24): flush and verify exact split without double-counting
  const t1 = Date.parse('2026-12-23T17:45:00Z');
  tracker.flushActiveSessions(t1);
  const t2 = t1 + 120_000; // +2 minutes more online

  // Hydrate offline Admin Lv.8 who played 3 hours yesterday
  tracker.hydrateFromCloudRecord(
    {
      uid: 'owner_8',
      displayName: 'เจ้าสำนักใหญ่',
      adminLevel: 8,
      todayDateKey: '2026-12-23',
      todaySeconds: 10800,
      yesterdayDateKey: '2026-12-22',
      yesterdaySeconds: 1800,
    },
    t2
  );

  const roster = tracker.buildRoster(
    [
      { uid: 'owner_8', displayName: 'เจ้าสำนักใหญ่', adminLevel: 8, online: false },
      { uid: 'helper_1', displayName: 'ผู้ช่วยเอ', characterName: 'กระบี่หยก', adminLevel: 1, online: true },
      { uid: 'regular_player', displayName: 'ผู้เล่นทั่วไป', adminLevel: 0, online: true },
      { uid: 'mod_4', displayName: 'ผู้ตรวจการสี่', adminLevel: 4, online: false },
    ],
    t2
  );

  // Only Lv.1–8 appear (regular_player excluded)
  assert.equal(roster.length, 3);

  // Online staff sorted first regardless of lower level
  assert.equal(roster[0].uid, 'helper_1');
  assert.equal(roster[0].online, true);
  assert.equal(roster[0].yesterdaySeconds, 30 * 60);
  assert.equal(roster[0].todaySeconds, 47 * 60);

  // Offline staff sorted by adminLevel descending (Lv.8 before Lv.4)
  assert.equal(roster[1].uid, 'owner_8');
  assert.equal(roster[1].online, false);
  assert.equal(roster[1].todaySeconds, 0);
  assert.equal(roster[1].yesterdaySeconds, 10800);

  assert.equal(roster[2].uid, 'mod_4');
  assert.equal(roster[2].online, false);
  assert.equal(roster[2].todaySeconds, 0);
  assert.equal(roster[2].yesterdaySeconds, 0);

  // Disk persistence roundtrip
  const serialized = tracker.serializeToDisk(t2);
  const reloaded = new StaffActivityTracker();
  reloaded.loadFromDisk(serialized, t2);
  const totalsAfterReload = reloaded.getLiveDayTotals('helper_1', t2);
  assert.equal(totalsAfterReload.yesterdaySeconds, 30 * 60);
  assert.equal(totalsAfterReload.todaySeconds, 47 * 60);
});

test('formatStaffDurationThai formats seconds, minutes, and hours clearly in Thai', () => {
  assert.equal(formatStaffDurationThai(0), '0 นาที');
  assert.equal(formatStaffDurationThai(45), '45 วิ');
  assert.equal(formatStaffDurationThai(600), '10 นาที');
  assert.equal(formatStaffDurationThai(3600), '1 ชม.');
  assert.equal(formatStaffDurationThai(8100), '2 ชม. 15 นาที');
});
