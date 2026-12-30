import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, getItemById } from '../data/lore.ts';
import {
  countInventoryByCategory,
  countShopByCategory,
  filterAndSortInventoryEntries,
  filterAndSortShopItems,
  getItemVisualProfile,
  ITEM_CATEGORY_ORDER,
} from './inventoryUtils.ts';

test('filterAndSortInventoryEntries filters by category and rarity accurately', () => {
  const entries = [
    { itemId: 'pill_qi_gathering', quantity: 5 }, // pill, common
    { itemId: 'pill_longevity_peach', quantity: 1 }, // pill, legendary
    { itemId: 'herb_spirit_grass', quantity: 3 }, // herb, common
    { itemId: 'weapon_eclipse_halberd', quantity: 1 }, // weapon, legendary
    { itemId: 'ore_phoenix_ember', quantity: 2 }, // ore, rare
    { itemId: 'manual_moon_sword', quantity: 1 }, // manual, rare
  ];

  const onlyPills = filterAndSortInventoryEntries(
    entries,
    { category: 'pill', rarity: 'all', sortBy: 'rarity_desc' },
    getItemById
  );
  assert.equal(onlyPills.length, 2);
  assert.equal(onlyPills[0].item.id, 'pill_longevity_peach');
  assert.equal(onlyPills[1].item.id, 'pill_qi_gathering');

  const onlyLegendary = filterAndSortInventoryEntries(
    entries,
    { category: 'all', rarity: 'legendary', sortBy: 'rarity_desc' },
    getItemById
  );
  assert.equal(onlyLegendary.length, 2);
  assert.ok(onlyLegendary.every((x) => x.item.rarity === 'legendary'));

  const onlyRareOres = filterAndSortInventoryEntries(
    entries,
    { category: 'ore', rarity: 'rare', sortBy: 'rarity_desc' },
    getItemById
  );
  assert.equal(onlyRareOres.length, 1);
  assert.equal(onlyRareOres[0].item.id, 'ore_phoenix_ember');
});

test('filterAndSortInventoryEntries sorts by rarity ascending, quantity, price, and pins equipped weapon', () => {
  const entries = [
    { itemId: 'pill_qi_gathering', quantity: 9 }, // common, qty 9
    { itemId: 'weapon_iron_sword', quantity: 1 }, // common, equipped
    { itemId: 'pill_longevity_peach', quantity: 2 }, // legendary, qty 2
  ];

  const withEquipped = filterAndSortInventoryEntries(
    entries,
    { category: 'all', rarity: 'all', sortBy: 'rarity_desc' },
    getItemById,
    'weapon_iron_sword'
  );
  assert.equal(withEquipped[0].item.id, 'weapon_iron_sword');
  assert.equal(withEquipped[1].item.id, 'pill_longevity_peach');

  const byRarityAsc = filterAndSortInventoryEntries(
    entries,
    { category: 'all', rarity: 'all', sortBy: 'rarity_asc' },
    getItemById
  );
  assert.equal(byRarityAsc[byRarityAsc.length - 1].item.id, 'pill_longevity_peach');

  const byQtyDesc = filterAndSortInventoryEntries(
    entries,
    { category: 'all', rarity: 'all', sortBy: 'quantity_desc' },
    getItemById
  );
  assert.equal(byQtyDesc[0].item.id, 'pill_qi_gathering');
  assert.equal(byQtyDesc[1].item.id, 'pill_longevity_peach');
});

test('countInventoryByCategory and countShopByCategory cover all 6 categories accurately', () => {
  const shopCounts = countShopByCategory(ITEMS);
  assert.equal(shopCounts.all, ITEMS.length);
  const sum = ITEM_CATEGORY_ORDER.reduce((acc, cat) => acc + shopCounts[cat], 0);
  assert.equal(sum, ITEMS.length);

  const bagCounts = countInventoryByCategory(
    [
      { itemId: 'pill_qi_gathering', quantity: 2 },
      { itemId: 'herb_spirit_grass', quantity: 1 },
      { itemId: 'ore_azure_iron', quantity: 0 }, // zero qty ignored
    ],
    getItemById
  );
  assert.equal(bagCounts.all, 2);
  assert.equal(bagCounts.pill, 1);
  assert.equal(bagCounts.herb, 1);
  assert.equal(bagCounts.ore, 0);
});

test('filterAndSortShopItems supports Thai search and every item has a valid visual profile', () => {
  const searched = filterAndSortShopItems(ITEMS, {
    category: 'all',
    rarity: 'all',
    sortBy: 'price_desc',
    query: 'กระบี่',
  });
  assert.ok(searched.length >= 4);
  for (let i = 1; i < searched.length; i++) {
    assert.ok(searched[i - 1].priceStones >= searched[i].priceStones);
  }

  for (const item of ITEMS) {
    const profile = getItemVisualProfile(item.id, item.category, item.rarity);
    assert.ok(profile.frameClass.length > 0);
    assert.ok(profile.fallbackGlyph.length > 0);
  }
});
