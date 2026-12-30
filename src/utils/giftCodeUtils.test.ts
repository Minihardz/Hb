import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGame } from '../engine/gameEngine.ts';
import {
  InMemoryGiftCodeStore,
  applyGiftCodeRewardsToGameState,
  generateRandomGiftCode,
  normalizeGiftCode,
  validateGiftCodeCreateInput,
} from './giftCodeUtils.ts';

test('normalizeGiftCode trims, strips spaces, and uppercases', () => {
  assert.equal(normalizeGiftCode('  star-2026  '), 'STAR-2026');
  assert.equal(normalizeGiftCode('xian 99'), 'XIAN99');
  assert.match(generateRandomGiftCode('GIFT'), /^GIFT-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
});

test('validateGiftCodeCreateInput rejects invalid code, bad maxClaims, unknown item, or empty rewards', () => {
  assert.equal(
    validateGiftCodeCreateInput({ code: 'AB', maxClaims: 10, silver: 100 }).ok,
    false
  );
  assert.equal(
    validateGiftCodeCreateInput({ code: 'GOODCODE', maxClaims: 0, silver: 100 }).ok,
    false
  );
  assert.equal(
    validateGiftCodeCreateInput({ code: 'GOODCODE', maxClaims: 10 }).ok,
    false
  );
  assert.equal(
    validateGiftCodeCreateInput({
      code: 'GOODCODE',
      maxClaims: 10,
      items: [{ itemId: 'nonexistent_item_xyz', quantity: 2 }],
    }).ok,
    false
  );

  const ok = validateGiftCodeCreateInput({
    code: 'star-gift-1',
    title: 'ของขวัญเปิดเซิร์ฟ',
    maxClaims: 25,
    silver: 500,
    spiritStones: 30,
    items: [{ itemId: 'pill_qi_gathering', quantity: 3 }],
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.normalized.code, 'STAR-GIFT-1');
    assert.equal(ok.normalized.maxClaims, 25);
    assert.equal(ok.normalized.rewards.items[0].quantity, 3);
  }
});

test('InMemoryGiftCodeStore enforces Lv.5+ creation, maxClaims quota, single claim per user, and toggle/delete', () => {
  const store = new InMemoryGiftCodeStore();

  // Admin Lv.4 must be rejected
  const denied = store.createCode(
    { code: 'LV4TEST', maxClaims: 5, silver: 100 },
    { uid: 'u4', name: 'แอดมิน4', adminLevel: 4 }
  );
  assert.equal(denied.ok, false);

  // Admin Lv.5 succeeds with maxClaims = 2
  const created = store.createCode(
    {
      code: 'XIAN2026',
      title: 'โค้ดต้อนรับเซียน',
      maxClaims: 2,
      silver: 300,
      spiritStones: 20,
      items: [{ itemId: 'pill_qi_gathering', quantity: 4 }],
    },
    { uid: 'u5', name: 'แอดมิน5', adminLevel: 5 }
  );
  assert.equal(created.ok, true);

  // Duplicate code rejected
  const dup = store.createCode(
    { code: 'xian2026', maxClaims: 5, silver: 100 },
    { uid: 'u5', name: 'แอดมิน5', adminLevel: 5 }
  );
  assert.equal(dup.ok, false);

  // Player 1 redeems -> OK (remaining 1)
  const c1 = store.redeemCode('xian2026', { uid: 'p1', name: 'ผู้เล่น1' });
  assert.equal(c1.ok, true);
  if (c1.ok) assert.equal(c1.remaining, 1);

  // Player 1 tries again -> rejected (already claimed)
  const c1Again = store.redeemCode('XIAN2026', { uid: 'p1', name: 'ผู้เล่น1' });
  assert.equal(c1Again.ok, false);

  // Deactivate code -> Player 2 blocked
  store.toggleCode('XIAN2026', false);
  const c2Paused = store.redeemCode('XIAN2026', { uid: 'p2', name: 'ผู้เล่น2' });
  assert.equal(c2Paused.ok, false);

  // Reactivate -> Player 2 succeeds (remaining 0)
  store.toggleCode('XIAN2026', true);
  const c2 = store.redeemCode('XIAN2026', { uid: 'p2', name: 'ผู้เล่น2' });
  assert.equal(c2.ok, true);
  if (c2.ok) assert.equal(c2.remaining, 0);

  // Player 3 blocked (quota full 2/2)
  const c3 = store.redeemCode('XIAN2026', { uid: 'p3', name: 'ผู้เล่น3' });
  assert.equal(c3.ok, false);

  // Delete removes code
  assert.equal(store.deleteCode('XIAN2026').ok, true);
  assert.equal(store.listCodes().length, 0);
});

test('applyGiftCodeRewardsToGameState stacks items, adds currencies, and prepends event log', () => {
  const s = createNewGame('หลินเฟิง', 'village_orphan', ['sharp_mind']);
  const beforeSilver = s.silver;
  const beforeStones = s.spiritStones;
  const beforeHerbQty = s.inventory.find((i) => i.itemId === 'herb_spirit_grass')?.quantity ?? 0;
  s.inventory.push({ itemId: 'pill_qi_gathering', quantity: 2 });

  const { nextState, summaryLines } = applyGiftCodeRewardsToGameState(
    s,
    {
      silver: 500,
      spiritStones: 45,
      fame: 80,
      items: [
        { itemId: 'pill_qi_gathering', quantity: 5 },
        { itemId: 'herb_spirit_grass', quantity: 3 },
      ],
    },
    'XIAN2026',
    'โค้ดเปิดเซิร์ฟ'
  );

  assert.equal(nextState.silver, beforeSilver + 500);
  assert.equal(nextState.spiritStones, beforeStones + 45);
  assert.equal(nextState.fame, s.fame + 80);
  assert.equal(
    nextState.inventory.find((i) => i.itemId === 'pill_qi_gathering')?.quantity,
    7
  );
  assert.equal(
    nextState.inventory.find((i) => i.itemId === 'herb_spirit_grass')?.quantity,
    beforeHerbQty + 3
  );
  assert.ok(summaryLines.length >= 4);
  assert.ok(nextState.logs[0].title.includes('XIAN2026'));
});
