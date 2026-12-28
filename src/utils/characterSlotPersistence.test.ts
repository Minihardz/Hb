import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_REALM_INDEX } from '../data/cultivationStages';
import type { CloudCharacterSlot, GameState, SlotId } from '../types/game';
import {
  MAX_CHARACTER_AGE_YEARS,
  buildCharacterSlotCreatePayload,
  buildCharacterSlotUpdatePayload,
  reconcileCharacterSlots,
  sanitizeCharacterSlotFields,
} from './characterSlotPersistence';

const SLOT_IDS: SlotId[] = ['slot_1', 'slot_2', 'slot_3'];

const makeDummyState = (name = 'หลินชิง'): GameState =>
  ({
    characterName: name,
    ageYears: 18,
    realmIndex: 0,
    title: '',
    unusedUndefinedField: undefined,
  }) as unknown as GameState;

test('sanitizeCharacterSlotFields enforces Firestore schema boundaries and strips undefined', () => {
  const sanitized = sanitizeCharacterSlotFields({
    uid: 'user_123',
    slotId: 'slot_1',
    characterName: '   ',
    realmIndex: 999,
    realmName: '  ',
    ageYears: 9999999,
    title: 'ต'.repeat(120),
    saveData: makeDummyState(),
  });

  assert.equal(sanitized.characterName, 'ผู้ฝึกตน');
  assert.equal(sanitized.realmIndex, MAX_REALM_INDEX);
  assert.equal(sanitized.realmName, 'ชาวบ้านธรรมดา');
  assert.equal(sanitized.ageYears, MAX_CHARACTER_AGE_YEARS);
  assert.equal(sanitized.title.length, 80);
  assert.equal('unusedUndefinedField' in (sanitized.saveData as unknown as Record<string, unknown>), false);
});

test('buildCharacterSlotCreatePayload and UpdatePayload match firestore.rules allowed keys', () => {
  const fields = sanitizeCharacterSlotFields({
    uid: 'user_abc',
    slotId: 'slot_2',
    characterName: 'ไป๋อวิ๋น',
    realmIndex: 42,
    realmName: 'สะบั้นนิพพาน · ขั้นกลาง',
    ageYears: 12000,
    title: 'เซียนกระบี่ดาราคราม',
    saveData: makeDummyState('ไป๋อวิ๋น'),
  });

  const createPayload = buildCharacterSlotCreatePayload(fields, 'SERVER_TS');
  assert.deepEqual(Object.keys(createPayload).sort(), [
    'ageYears',
    'characterName',
    'createdAt',
    'ownerUid',
    'realmIndex',
    'realmName',
    'saveData',
    'slotId',
    'title',
    'updatedAt',
  ]);
  assert.equal(createPayload.createdAt, 'SERVER_TS');
  assert.equal(createPayload.updatedAt, 'SERVER_TS');

  const updatePayload = buildCharacterSlotUpdatePayload(fields, 'SERVER_TS_2');
  assert.deepEqual(Object.keys(updatePayload).sort(), [
    'ageYears',
    'characterName',
    'realmIndex',
    'realmName',
    'saveData',
    'title',
    'updatedAt',
  ]);
  assert.equal('createdAt' in updatePayload, false);
  assert.equal('ownerUid' in updatePayload, false);
  assert.equal('slotId' in updatePayload, false);
});

test('reconcileCharacterSlots merges cloud slots and preserves pending offline saves', () => {
  const cloudSlot1: CloudCharacterSlot = {
    slotId: 'slot_1',
    ownerUid: 'u1',
    characterName: 'Cloud Char 1',
    realmIndex: 5,
    realmName: 'รวบรวมลมปราณ · ระดับที่ 6',
    ageYears: 20,
    title: '',
    saveData: makeDummyState('Cloud Char 1'),
  };
  const cloudSlot2: CloudCharacterSlot = {
    slotId: 'slot_2',
    ownerUid: 'u1',
    characterName: 'Old Cloud Char 2',
    realmIndex: 10,
    realmName: 'รวบรวมลมปราณ · ระดับที่ 11',
    ageYears: 30,
    title: '',
    saveData: makeDummyState('Old Cloud Char 2'),
  };

  const result = reconcileCharacterSlots(SLOT_IDS, [cloudSlot2, cloudSlot1], {
    slot_2: {
      slotId: 'slot_2',
      ownerUid: 'u1',
      characterName: 'Newer Local Char 2',
      realmIndex: 12,
      realmName: 'รวบรวมลมปราณ · ระดับที่ 13',
      ageYears: 35,
      title: '',
      saveData: makeDummyState('Newer Local Char 2'),
      updatedAtMs: Date.now(),
      pendingSync: true,
    },
    slot_3: {
      slotId: 'slot_3',
      ownerUid: 'u1',
      characterName: 'Offline Created Char 3',
      realmIndex: 0,
      realmName: 'ชาวบ้านธรรมดา',
      ageYears: 14,
      title: '',
      saveData: makeDummyState('Offline Created Char 3'),
      updatedAtMs: Date.now(),
      pendingSync: true,
    },
  });

  assert.deepEqual(
    result.slots.map((s) => `${s.slotId}:${s.characterName}`),
    ['slot_1:Cloud Char 1', 'slot_2:Newer Local Char 2', 'slot_3:Offline Created Char 3']
  );
  assert.deepEqual(
    result.slotsToCacheLocally.map((s) => s.slotId),
    ['slot_1']
  );
  assert.deepEqual(
    result.pendingSlotsToUpload.map((s) => s.slotId),
    ['slot_2', 'slot_3']
  );
});
