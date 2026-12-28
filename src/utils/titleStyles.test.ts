import test from 'node:test';
import assert from 'node:assert/strict';
import { getAdminRankVisualStyle } from './titleStyles.ts';

test('getAdminRankVisualStyle gives distinct escalating shields Lv.1-6 and creator crests Lv.7-8', () => {
  const tiers = new Set<string>();
  const badgeClasses = new Set<string>();

  for (let lvl = 1; lvl <= 6; lvl++) {
    const style = getAdminRankVisualStyle(lvl);
    assert.equal(style.emblemTier, `shield_lv${lvl}`);
    tiers.add(style.emblemTier);
    badgeClasses.add(style.badgeClass);
  }

  // Every level 1..6 must have unique visual tier and distinct styling
  assert.equal(tiers.size, 6);
  assert.equal(badgeClasses.size, 6);

  // Higher shield levels (Lv.4-6) include animated effects
  assert.equal(getAdminRankVisualStyle(1).isAnimated, false);
  assert.equal(getAdminRankVisualStyle(2).isAnimated, false);
  assert.equal(getAdminRankVisualStyle(3).isAnimated, false);
  assert.equal(getAdminRankVisualStyle(4).isAnimated, true);
  assert.equal(getAdminRankVisualStyle(5).isAnimated, true);
  assert.equal(getAdminRankVisualStyle(6).isAnimated, true);

  // Lv.7 & Lv.8 are creator code emblems with animations (no hammer)
  const lv7 = getAdminRankVisualStyle(7);
  const lv8 = getAdminRankVisualStyle(8);
  assert.equal(lv7.emblemTier, 'creator_lv7');
  assert.equal(lv7.isAnimated, true);
  assert.match(lv7.badgeClass, /title-fx-admin-deputy/);
  assert.ok(!lv7.emblemLabel.includes('ค้อน'));

  assert.equal(lv8.emblemTier, 'creator_lv8');
  assert.equal(lv8.isAnimated, true);
  assert.match(lv8.badgeClass, /title-fx-admin-owner/);
  assert.ok(lv8.emblemLabel.includes('</>'));
  assert.ok(!lv8.emblemLabel.includes('ค้อน'));

  // Non-admin returns 'none'
  assert.equal(getAdminRankVisualStyle(0).emblemTier, 'none');
});
