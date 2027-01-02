import type { GameItem, InventoryEntry, ItemCategory, Rarity } from '../types/game.ts';

export type InventoryCategoryFilter = 'all' | ItemCategory;
export type InventoryRarityFilter = 'all' | Rarity;
export type InventorySortBy =
  | 'rarity_desc'
  | 'rarity_asc'
  | 'quantity_desc'
  | 'price_desc'
  | 'name_asc';

export const ITEM_CATEGORY_ORDER: ItemCategory[] = [
  'pill',
  'herb',
  'weapon',
  'ore',
  'manual',
  'treasure',
];

export const ITEM_CATEGORY_LABELS: Record<ItemCategory, string> = {
  pill: 'โอสถ',
  herb: 'สมุนไพร',
  weapon: 'อาวุธวิเศษ',
  ore: 'แร่วิญญาณ',
  manual: 'คัมภีร์',
  treasure: 'สมบัติ',
};

export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'legendary'];

export const RARITY_RANK: Record<Rarity, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  legendary: 4,
};

export interface InventoryFilterOptions {
  category: InventoryCategoryFilter;
  rarity: InventoryRarityFilter;
  sortBy: InventorySortBy;
  query?: string;
}

export interface ResolvedInventoryItem {
  entry: InventoryEntry;
  item: GameItem;
}

function matchesFilter(
  item: GameItem,
  options: Pick<InventoryFilterOptions, 'category' | 'rarity' | 'query'>
): boolean {
  if (options.category !== 'all' && item.category !== options.category) {
    return false;
  }
  if (options.rarity !== 'all' && item.rarity !== options.rarity) {
    return false;
  }
  const q = (options.query || '').trim().toLowerCase();
  if (q) {
    const hay = `${item.name} ${item.description} ${ITEM_CATEGORY_LABELS[item.category]}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function compareItems(
  a: GameItem,
  b: GameItem,
  sortBy: InventorySortBy,
  qtyA = 0,
  qtyB = 0
): number {
  switch (sortBy) {
    case 'rarity_desc': {
      const diff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
      if (diff !== 0) return diff;
      const catDiff = ITEM_CATEGORY_ORDER.indexOf(a.category) - ITEM_CATEGORY_ORDER.indexOf(b.category);
      if (catDiff !== 0) return catDiff;
      return a.name.localeCompare(b.name, 'th');
    }
    case 'rarity_asc': {
      const diff = RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];
      if (diff !== 0) return diff;
      const catDiff = ITEM_CATEGORY_ORDER.indexOf(a.category) - ITEM_CATEGORY_ORDER.indexOf(b.category);
      if (catDiff !== 0) return catDiff;
      return a.name.localeCompare(b.name, 'th');
    }
    case 'quantity_desc': {
      const diff = qtyB - qtyA;
      if (diff !== 0) return diff;
      const rarDiff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
      if (rarDiff !== 0) return rarDiff;
      return a.name.localeCompare(b.name, 'th');
    }
    case 'price_desc': {
      const diff = b.priceStones - a.priceStones;
      if (diff !== 0) return diff;
      return RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
    }
    case 'name_asc':
    default:
      return a.name.localeCompare(b.name, 'th');
  }
}

export function filterAndSortInventoryEntries(
  entries: InventoryEntry[],
  options: InventoryFilterOptions,
  lookupItem: (itemId: string) => GameItem | undefined,
  equippedWeaponId?: string | null
): ResolvedInventoryItem[] {
  const resolved: ResolvedInventoryItem[] = [];
  for (const entry of entries) {
    if (entry.quantity <= 0) continue;
    const item = lookupItem(entry.itemId);
    if (!item) continue;
    if (!matchesFilter(item, options)) continue;
    resolved.push({ entry, item });
  }

  resolved.sort((a, b) => {
    // Keep currently equipped weapon pinned first when viewing default rarity_desc sort
    if (equippedWeaponId && options.sortBy === 'rarity_desc') {
      const aEq = a.item.id === equippedWeaponId ? 1 : 0;
      const bEq = b.item.id === equippedWeaponId ? 1 : 0;
      if (aEq !== bEq) return bEq - aEq;
    }
    return compareItems(a.item, b.item, options.sortBy, a.entry.quantity, b.entry.quantity);
  });

  return resolved;
}

export function filterAndSortShopItems(
  items: GameItem[],
  options: InventoryFilterOptions
): GameItem[] {
  const filtered = items.filter((item) => matchesFilter(item, options));
  filtered.sort((a, b) => compareItems(a, b, options.sortBy));
  return filtered;
}

export function countInventoryByCategory(
  entries: InventoryEntry[],
  lookupItem: (itemId: string) => GameItem | undefined
): Record<InventoryCategoryFilter, number> {
  const counts: Record<InventoryCategoryFilter, number> = {
    all: 0,
    pill: 0,
    herb: 0,
    weapon: 0,
    ore: 0,
    manual: 0,
    treasure: 0,
  };
  for (const entry of entries) {
    if (entry.quantity <= 0) continue;
    const item = lookupItem(entry.itemId);
    if (!item) continue;
    counts.all += 1;
    counts[item.category] += 1;
  }
  return counts;
}

export function countShopByCategory(items: GameItem[]): Record<InventoryCategoryFilter, number> {
  const counts: Record<InventoryCategoryFilter, number> = {
    all: items.length,
    pill: 0,
    herb: 0,
    weapon: 0,
    ore: 0,
    manual: 0,
    treasure: 0,
  };
  for (const item of items) {
    counts[item.category] += 1;
  }
  return counts;
}

export interface ItemVisualProfile {
  /** Subtle, lore-authentic CSS filter so every item within a category feels visually unique */
  imgFilter: string;
  /** Border and surface treatment matched to item rarity */
  frameClass: string;
  /** Fallback background gradient when an image cannot load */
  fallbackBgClass: string;
  /** Short 1-character Thai emblem for fallback display */
  fallbackGlyph: string;
}

const ITEM_FILTER_OVERRIDES: Record<string, string> = {
  // Pills
  pill_qi_gathering: 'saturate(1.05)',
  pill_healing_jade: 'hue-rotate(18deg) saturate(1.15)',
  pill_foundation_dew: 'hue-rotate(42deg) brightness(1.04) saturate(1.1)',
  pill_golden_lotus: 'hue-rotate(-92deg) saturate(1.25) brightness(1.05)',
  pill_longevity_peach: 'hue-rotate(-138deg) saturate(1.2) brightness(1.04)',
  pill_wisdom_tea: 'hue-rotate(-36deg) saturate(0.95)',
  pill_vitality_elixir: 'hue-rotate(6deg) saturate(1.3) contrast(1.04)',
  pill_star_breakthrough: 'hue-rotate(78deg) saturate(1.25) brightness(1.03)',
  pill_clear_mind_dew: 'hue-rotate(102deg) brightness(1.08) saturate(1.12)',
  pill_blood_lotus_demonic: 'hue-rotate(162deg) saturate(1.45) contrast(1.08) brightness(0.94)',
  pill_dragon_marrow: 'hue-rotate(-108deg) saturate(1.35) brightness(1.06)',
  // Herbs
  herb_spirit_grass: 'saturate(1.05)',
  herb_moon_petal: 'hue-rotate(85deg) brightness(1.06) saturate(0.9)',
  herb_crimson_ginseng: 'hue-rotate(-118deg) saturate(1.3) contrast(1.04)',
  herb_frost_orchid: 'hue-rotate(62deg) brightness(1.1) saturate(1.12)',
  herb_soul_lotus_seed: 'hue-rotate(-52deg) saturate(1.3) brightness(1.08)',
  // Weapons
  weapon_iron_sword: 'saturate(0.75) brightness(0.98)',
  weapon_jade_flute: 'hue-rotate(-45deg) saturate(1.15) brightness(1.03)',
  weapon_starlight_blade: 'saturate(1.15) contrast(1.04)',
  weapon_eclipse_halberd: 'hue-rotate(142deg) saturate(1.25) contrast(1.06)',
  weapon_crimson_saber: 'hue-rotate(155deg) saturate(1.35) brightness(1.02)',
  weapon_azure_lotus_sword: 'hue-rotate(-15deg) saturate(1.25) brightness(1.04)',
  weapon_celestial_jade_sword: 'hue-rotate(-58deg) saturate(1.25) brightness(1.06)',
  weapon_merchant_abacus: 'hue-rotate(-88deg) saturate(1.28) brightness(1.05)',
  weapon_shadow_demonic_blade: 'hue-rotate(168deg) saturate(1.45) contrast(1.1) brightness(0.88)',
  weapon_phoenix_fan: 'hue-rotate(-128deg) saturate(1.35) brightness(1.04)',
  // Ores
  ore_azure_iron: 'saturate(1.05)',
  ore_star_silver: 'saturate(0.32) brightness(1.12) contrast(1.05)',
  ore_phoenix_ember: 'hue-rotate(158deg) saturate(1.38) brightness(1.04)',
  ore_void_obsidian: 'hue-rotate(128deg) saturate(0.85) contrast(1.18) brightness(0.82)',
  ore_celestial_gold: 'hue-rotate(-96deg) saturate(1.38) brightness(1.1)',
  // Manuals
  manual_sealed_cultivation: 'sepia(0.18) saturate(0.95)',
  manual_gathering_sky: 'hue-rotate(-18deg) saturate(1.15)',
  manual_gathering_heaven: 'hue-rotate(-45deg) saturate(1.2) brightness(1.05)',
  manual_sealed_ancient: 'sepia(0.32) saturate(1.18) contrast(1.05)',
  manual_gathering_law: 'hue-rotate(38deg) saturate(1.25) contrast(1.06)',
  manual_conceal_qi: 'hue-rotate(18deg) saturate(0.85) brightness(0.96)',
  manual_fate_reading: 'hue-rotate(54deg) saturate(1.15)',
  manual_moon_sword: 'hue-rotate(-25deg) saturate(1.1)',
  manual_lotus_alchemy: 'hue-rotate(-88deg) saturate(1.15)',
  manual_eclipse_sky: 'hue-rotate(138deg) saturate(1.3) contrast(1.06)',
  manual_merchant_ledger: 'sepia(0.4) hue-rotate(-12deg) saturate(1.25) brightness(1.04)',
  // Treasures
  treasure_beast_core: 'saturate(1.15)',
  treasure_fortune_coin: 'hue-rotate(68deg) saturate(1.08)',
  treasure_merchant_seal: 'hue-rotate(-78deg) saturate(1.3) brightness(1.06)',
  treasure_spirit_pearl: 'hue-rotate(48deg) brightness(1.12) saturate(1.15)',
  treasure_demonic_talisman: 'hue-rotate(155deg) saturate(1.42) contrast(1.08) brightness(0.9)',
  item_crimson_dragon_egg: 'hue-rotate(-145deg) saturate(1.55) contrast(1.08) brightness(0.98)',
  item_golden_dragon_seal: 'hue-rotate(-88deg) saturate(1.48) brightness(1.12) contrast(1.06)',
  item_phoenix_nirvana_egg: 'hue-rotate(-122deg) saturate(1.58) brightness(1.08) contrast(1.05)',
};

const RARITY_FRAME_CLASSES: Record<Rarity, string> = {
  common: 'border-[#c4b99d] bg-[#f7f2e5]',
  uncommon: 'border-[#3b8562] bg-[#edf6f0] ring-1 ring-[#3b8562]/20',
  rare: 'border-[#3369a3] bg-[#eef4fb] ring-1 ring-[#3369a3]/25',
  legendary: 'border-[#c58a1c] bg-[#fdf6e2] ring-1 ring-[#d99d2b]/45 shadow-[0_0_0_1px_rgba(197,138,28,0.2)]',
};

const CATEGORY_FALLBACK_GLYPH: Record<ItemCategory, string> = {
  pill: 'โอ',
  herb: 'สม',
  weapon: 'ศ',
  ore: 'แร่',
  manual: 'ค',
  treasure: 'ส',
};

const RARITY_FALLBACK_BG: Record<Rarity, string> = {
  common: 'bg-gradient-to-br from-[#f2ecdc] to-[#dfd5bd] text-[#55605A]',
  uncommon: 'bg-gradient-to-br from-[#e2f2e8] to-[#c4e2d0] text-[#1E5B45]',
  rare: 'bg-gradient-to-br from-[#e3eef9] to-[#c3daf2] text-[#2B598A]',
  legendary: 'bg-gradient-to-br from-[#fbf0d1] to-[#ecd294] text-[#9A6010]',
};

export function getItemVisualProfile(
  itemId: string,
  category: ItemCategory,
  rarity: Rarity
): ItemVisualProfile {
  return {
    imgFilter: ITEM_FILTER_OVERRIDES[itemId] || 'none',
    frameClass: RARITY_FRAME_CLASSES[rarity],
    fallbackBgClass: RARITY_FALLBACK_BG[rarity],
    fallbackGlyph: CATEGORY_FALLBACK_GLYPH[category],
  };
}
