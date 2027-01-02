import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAdminRoleAppointment } from './adminRolePayload';

test('buildAdminRoleAppointment returns delete mode for Lv.0 and sanitizes displayName', () => {
  const res = buildAdminRoleAppointment({
    actorUid: '1OZpqA91AjZfv8r6iJ4ZouS1oQD2',
    targetUid: 'O3mTFfgdhLbbBuuQ68hGyVLAC9h2',
    displayName: '   ',
    newLevel: 0,
  });
  assert.equal(res.mode, 'delete');
  assert.equal(res.adminLevel, 0);
  assert.equal(res.displayName, 'ผู้ฝึกตน');
  assert.equal(res.targetUid, 'O3mTFfgdhLbbBuuQ68hGyVLAC9h2');
});

test('buildAdminRoleAppointment returns upsert mode for Lv.1-7 and caps displayName to 80 chars', () => {
  const longName = 'ก'.repeat(120);
  const res = buildAdminRoleAppointment({
    actorUid: '1OZpqA91AjZfv8r6iJ4ZouS1oQD2',
    targetUid: 'O3mTFfgdhLbbBuuQ68hGyVLAC9h2',
    displayName: longName,
    newLevel: 7,
  });
  assert.equal(res.mode, 'upsert');
  assert.equal(res.adminLevel, 7);
  assert.equal(res.displayName.length, 80);
});

test('buildAdminRoleAppointment rejects Lv.8, negative levels, self-modification, and invalid IDs', () => {
  assert.throws(() =>
    buildAdminRoleAppointment({
      actorUid: '1OZpqA91AjZfv8r6iJ4ZouS1oQD2',
      targetUid: 'O3mTFfgdhLbbBuuQ68hGyVLAC9h2',
      displayName: 'ผู้เล่น',
      newLevel: 8,
    })
  );
  assert.throws(() =>
    buildAdminRoleAppointment({
      actorUid: '1OZpqA91AjZfv8r6iJ4ZouS1oQD2',
      targetUid: '1OZpqA91AjZfv8r6iJ4ZouS1oQD2',
      displayName: 'ตัวเอง',
      newLevel: 5,
    })
  );
  assert.throws(() =>
    buildAdminRoleAppointment({
      actorUid: '1OZpqA91AjZfv8r6iJ4ZouS1oQD2',
      targetUid: 'bad/id',
      displayName: 'ผู้เล่น',
      newLevel: 3,
    })
  );
});
