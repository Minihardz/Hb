import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canUsePossessionMode,
  removeSlotFromList,
  resolveEffectiveAccountUid,
  resolveEffectiveChatAdminLevel,
  shouldWriteLocalSaveBackup,
  upsertSlotInList,
  type PossessionSession,
} from './possessionHelpers';
import type { CloudCharacterSlot, GameState, SlotId } from '../types/game';

const ORDER: SlotId[] = ['slot_1', 'slot_2', 'slot_3'];

function makeSlot(slotId: SlotId, name: string, ownerUid = 'target_uid_1'): CloudCharacterSlot {
  return {
    slotId,
    ownerUid,
    characterName: name,
    realmIndex: 2,
    realmName: 'รวบรวมปราณ ขั้น 2',
    ageYears: 19,
    title: '',
    saveData: {
      playerId: ownerUid,
      ownerUid,
      slotId,
      characterName: name,
    } as GameState,
  };
}

test('canUsePossessionMode allows ONLY Admin Lv.8 targeting another account', () => {
  assert.equal(canUsePossessionMode(8, 'admin_uid', 'player_uid'), true);
  assert.equal(canUsePossessionMode(8, 'admin_uid', 'admin_uid'), false);
  assert.equal(canUsePossessionMode(7, 'admin7_uid', 'player_uid'), false);
  assert.equal(canUsePossessionMode(6, 'admin6_uid', 'player_uid'), false);
  assert.equal(canUsePossessionMode(1, 'mod_uid', 'player_uid'), false);
  assert.equal(canUsePossessionMode(0, 'user_uid', 'player_uid'), false);
  assert.equal(canUsePossessionMode(8, '', 'player_uid'), false);
  assert.equal(canUsePossessionMode(8, 'admin_uid', ''), false);
});

test('upsertSlotInList & removeSlotFromList keep slot order consistent', () => {
  const s3 = makeSlot('slot_3', 'หลินชิง');
  const s1 = makeSlot('slot_1', 'หวังหลิน');
  let list = upsertSlotInList([], s3, ORDER);
  list = upsertSlotInList(list, s1, ORDER);
  assert.deepEqual(
    list.map((s) => s.slotId),
    ['slot_1', 'slot_3']
  );

  const s1Updated = makeSlot('slot_1', 'หวังหลิน ร่างใหม่');
  list = upsertSlotInList(list, s1Updated, ORDER);
  assert.equal(list.length, 2);
  assert.equal(list[0].characterName, 'หวังหลิน ร่างใหม่');

  list = removeSlotFromList(list, 'slot_1');
  assert.deepEqual(
    list.map((s) => s.slotId),
    ['slot_3']
  );
});

test('possession identity resolution masks Lv.8 in chat and disables local backup overwrite', () => {
  const session: PossessionSession = {
    targetUid: 'bot_uid_999',
    targetDisplayName: 'เทพมารสวรรค์',
    targetAdminLevel: 0,
    isSynthetic: true,
    slots: [makeSlot('slot_1', 'เทพมารสวรรค์', 'bot_uid_999')],
    returnSnapshot: {
      slots: [],
      activeSlotId: null,
      gameState: null,
      lobbyScreen: 'start',
    },
  };

  assert.equal(resolveEffectiveChatAdminLevel(8, null), 8);
  assert.equal(resolveEffectiveChatAdminLevel(8, session), 0);
  assert.equal(resolveEffectiveAccountUid('lv8_uid', null), 'lv8_uid');
  assert.equal(resolveEffectiveAccountUid('lv8_uid', session), 'bot_uid_999');
  assert.equal(shouldWriteLocalSaveBackup(null), true);
  assert.equal(shouldWriteLocalSaveBackup(session), false);
});
