import React, { useMemo, useState } from 'react';
import { ArrowUpDown, RotateCcw, Search } from 'lucide-react';
import { ITEMS, RARITY_LABELS, getItemById } from '../../data/lore';
import type { GameState, Rarity } from '../../types/game';
import {
  ITEM_CATEGORY_LABELS,
  ITEM_CATEGORY_ORDER,
  RARITY_ORDER,
  countInventoryByCategory,
  countShopByCategory,
  filterAndSortInventoryEntries,
  filterAndSortShopItems,
  type InventoryCategoryFilter,
  type InventoryRarityFilter,
  type InventorySortBy,
} from '../../utils/inventoryUtils';
import { ItemArtwork } from '../ItemArtwork';
import { PixelCheckIcon, PixelPouchIcon, PixelStoreIcon } from '../PixelIcons';

interface InventoryTabProps {
  gameState: GameState;
  onUseItem: (itemId: string) => void;
  onSellItem: (itemId: string) => void;
  onBuyItem: (itemId: string) => void;
}

const RARITY_COLOR: Record<Rarity, string> = {
  common: 'text-[#55605A]',
  uncommon: 'text-[#1E5B45]',
  rare: 'text-[#2B598A]',
  legendary: 'text-[#A66A14]',
};

export const InventoryTab: React.FC<InventoryTabProps> = ({
  gameState,
  onUseItem,
  onSellItem,
  onBuyItem,
}) => {
  const [subTab, setSubTab] = useState<'bag' | 'shop'>('bag');
  const [categoryFilter, setCategoryFilter] = useState<InventoryCategoryFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<InventoryRarityFilter>('all');
  const [sortBy, setSortBy] = useState<InventorySortBy>('rarity_desc');
  const [searchQuery, setSearchQuery] = useState('');

  const bagCounts = useMemo(
    () => countInventoryByCategory(gameState.inventory, getItemById),
    [gameState.inventory]
  );

  const shopCounts = useMemo(() => countShopByCategory(ITEMS), []);

  const activeCounts = subTab === 'bag' ? bagCounts : shopCounts;

  const filteredBagItems = useMemo(
    () =>
      filterAndSortInventoryEntries(
        gameState.inventory,
        {
          category: categoryFilter,
          rarity: rarityFilter,
          sortBy,
          query: searchQuery,
        },
        getItemById,
        gameState.equippedWeaponId
      ),
    [gameState.inventory, gameState.equippedWeaponId, categoryFilter, rarityFilter, sortBy, searchQuery]
  );

  const filteredShopItems = useMemo(
    () =>
      filterAndSortShopItems(ITEMS, {
        category: categoryFilter,
        rarity: rarityFilter,
        sortBy: sortBy === 'quantity_desc' ? 'rarity_desc' : sortBy,
        query: searchQuery,
      }),
    [categoryFilter, rarityFilter, sortBy, searchQuery]
  );

  const hasActiveFilters =
    categoryFilter !== 'all' || rarityFilter !== 'all' || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setCategoryFilter('all');
    setRarityFilter('all');
    setSearchQuery('');
  };

  const totalBagPieces = useMemo(
    () => gameState.inventory.reduce((acc, i) => acc + i.quantity, 0),
    [gameState.inventory]
  );

  return (
    <div className="p-3.5 space-y-3">
      {/* Sub-tab toggle + Spirit Stones */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 bg-[#d8e2dc] border-2 border-[#c9d6cf] rounded-[4px]">
          <button
            type="button"
            data-testid="inventory-subtab-bag"
            onClick={() => setSubTab('bag')}
            className={`px-3 py-1.5 rounded-[3px] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'bag' ? 'bg-[#1D2724] text-white' : 'text-[#56655f] hover:text-[#1D2724]'
            }`}
          >
            <PixelPouchIcon className="w-3.5 h-3.5" />
            กระเป๋า ({totalBagPieces})
          </button>
          <button
            type="button"
            data-testid="inventory-subtab-shop"
            onClick={() => setSubTab('shop')}
            className={`px-3 py-1.5 rounded-[3px] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'shop' ? 'bg-[#1D2724] text-white' : 'text-[#56655f] hover:text-[#1D2724]'
            }`}
          >
            <PixelStoreIcon className="w-3.5 h-3.5" />
            หอสมบัติ ({ITEMS.length})
          </button>
        </div>

        <div className="text-xs font-num font-bold text-[#1E5B45] tabular-nums">
          {gameState.spiritStones.toLocaleString()} หินวิญญาณ
        </div>
      </div>

      {/* Category Filter Bar + Rarity / Sort / Search Controls */}
      <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-[6px] p-2.5 space-y-2">
        {/* Category Buttons */}
        <div
          role="group"
          aria-label="กรองไอเทมตามประเภท"
          className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar"
        >
          <button
            type="button"
            data-testid="inv-cat-all"
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[34px] px-2.5 py-1 rounded-[4px] border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              categoryFilter === 'all'
                ? 'bg-[#1E5B45] text-[#fdfbf5] border-[#154232]'
                : 'bg-white text-[#35463e] border-[#cdd8d1] hover:bg-[#eaf2ec]'
            }`}
          >
            ทั้งหมด ({activeCounts.all})
          </button>
          {ITEM_CATEGORY_ORDER.map((cat) => {
            const count = activeCounts[cat];
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                data-testid={`inv-cat-${cat}`}
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[34px] px-2.5 py-1 rounded-[4px] border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-[#1E5B45] text-[#fdfbf5] border-[#154232]'
                    : count === 0 && subTab === 'bag'
                      ? 'bg-[#f4f7f5] text-[#83948c] border-[#dde6e0] hover:bg-[#eaf2ec]'
                      : 'bg-white text-[#35463e] border-[#cdd8d1] hover:bg-[#eaf2ec]'
                }`}
              >
                {ITEM_CATEGORY_LABELS[cat]} ({count})
              </button>
            );
          })}
        </div>

        {/* Rarity filter + Sort + Search */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
          <div className="sm:col-span-5 relative">
            <Search
              aria-hidden="true"
              className="w-3.5 h-3.5 text-[#64756c] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              data-testid="inv-search-input"
              aria-label="ค้นหาไอเทม"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อหรือสรรพคุณไอเทม..."
              className="w-full min-h-[34px] pl-8 pr-2.5 py-1 text-xs bg-white border border-[#c9d6cf] rounded-[4px] text-[#1D2420] placeholder:text-[#7c8c84] focus:border-[#1E5B45] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              data-testid="inv-rarity-filter"
              aria-label="กรองตามระดับความหายาก"
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as InventoryRarityFilter)}
              className="w-full min-h-[34px] px-2 py-1 text-xs font-semibold bg-white border border-[#c9d6cf] rounded-[4px] text-[#1D2420] focus:border-[#1E5B45] focus:outline-none cursor-pointer"
            >
              <option value="all">ความหายาก: ทั้งหมด</option>
              {RARITY_ORDER.map((r) => (
                <option key={r} value={r}>
                  ระดับ: {RARITY_LABELS[r]}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4 flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <ArrowUpDown
                aria-hidden="true"
                className="w-3.5 h-3.5 text-[#64756c] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <select
                data-testid="inv-sort-select"
                aria-label="จัดเรียงไอเทม"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as InventorySortBy)}
                className="w-full min-h-[34px] pl-7 pr-2 py-1 text-xs font-semibold bg-white border border-[#c9d6cf] rounded-[4px] text-[#1D2420] focus:border-[#1E5B45] focus:outline-none cursor-pointer"
              >
                <option value="rarity_desc">เรียง: หายากมาก → น้อย</option>
                <option value="rarity_asc">เรียง: หายากน้อย → มาก</option>
                {subTab === 'bag' && <option value="quantity_desc">เรียง: จำนวนมาก → น้อย</option>}
                <option value="price_desc">เรียง: ราคาสูง → ต่ำ</option>
                <option value="name_asc">เรียง: ชื่อ ก–ฮ</option>
              </select>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                data-testid="inv-reset-filters"
                onClick={resetFilters}
                title="ล้างตัวกรองทั้งหมด"
                aria-label="ล้างตัวกรองทั้งหมด"
                className="min-h-[34px] px-2 text-xs font-bold bg-[#efe9dc] hover:bg-[#e3dac6] border border-[#cfc5ae] text-[#45534b] rounded-[4px] inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content List */}
      {subTab === 'bag' ? (
        gameState.inventory.length === 0 ? (
          <div className="text-center py-10 text-xs text-[#55605A] bg-[#FCF9F2] border border-[#DDD4C4] rounded-xl">
            กระเป๋ายังว่างเปล่า ลองออกล่าอสูร ปรุงโอสถ หรือซื้อจากหอสมบัติ
          </div>
        ) : filteredBagItems.length === 0 ? (
          <div className="text-center py-8 px-4 space-y-2.5 text-xs text-[#55605A] bg-[#FCF9F2] border border-[#DDD4C4] rounded-xl">
            <p>ไม่พบไอเทมในกระเป๋าที่ตรงกับตัวกรองที่เลือก</p>
            <button
              type="button"
              onClick={resetFilters}
              className="wox-btn px-3 py-1.5 text-xs font-bold text-[#1E5B45] cursor-pointer"
            >
              แสดงไอเทมทั้งหมดในกระเป๋า
            </button>
          </div>
        ) : (
          <div className="space-y-2.5" data-testid="inventory-bag-list">
            {filteredBagItems.map(({ entry, item }) => {
              const isEquipped = gameState.equippedWeaponId === item.id;
              const sellStones = Math.max(1, Math.floor(item.priceStones * 0.6));

              return (
                <div
                  key={item.id}
                  data-testid={`bag-item-card-${item.id}`}
                  className={`p-3 rounded-xl border transition-colors ${
                    isEquipped
                      ? 'bg-[#EAF3EE] border-[#1E5B45]'
                      : 'bg-[#FCF9F2] border-[#DDD4C4]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <ItemArtwork
                      item={item}
                      size="md"
                      equipped={isEquipped}
                      quantity={entry.quantity}
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-[#1D2420]">{item.name}</span>
                            {isEquipped && (
                              <span className="text-[11px] font-bold text-[#1E5B45]">
                                · กำลังสวมใส่
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                            <span className={`font-semibold ${RARITY_COLOR[item.rarity]}`}>
                              {RARITY_LABELS[item.rarity]}
                            </span>
                            <span aria-hidden="true" className="text-[#96a39c]">
                              ·
                            </span>
                            <span className="text-[#55605A]">
                              {ITEM_CATEGORY_LABELS[item.category]}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-num font-bold text-[#1D2420] tabular-nums shrink-0">
                          ×{entry.quantity}
                        </span>
                      </div>

                      <p className="text-xs text-[#3D4641] mt-1 leading-relaxed">
                        {item.description}
                      </p>

                      <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                        {item.category === 'ore' ? (
                          <span className="min-h-[36px] px-3 rounded-[4px] bg-[#EFE9DC] text-xs font-semibold text-[#55605A] flex items-center">
                            วัตถุดิบหลอมศาสตรา
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUseItem(item.id)}
                            className={`min-h-[36px] px-3.5 text-xs font-bold flex items-center gap-1 cursor-pointer ${
                              isEquipped ? 'wox-btn-primary' : 'wox-btn'
                            }`}
                          >
                            {isEquipped && <PixelCheckIcon className="w-3.5 h-3.5" />}
                            {item.category === 'weapon'
                              ? isEquipped
                                ? 'ถอดอาวุธ'
                                : 'สวมใส่'
                              : item.effects?.unsealMysteryManual
                                ? gameState.cultivationUnlocked
                                  ? 'อัปเกรด/เปิดผนึกตำรา'
                                  : 'เปิดผนึกสุ่มธาตุ'
                                : item.category === 'manual'
                                  ? 'ศึกษาคัมภีร์'
                                  : 'ใช้งาน'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onSellItem(item.id)}
                          className="wox-btn min-h-[36px] px-3 text-xs font-bold text-[#55605A] font-num tabular-nums cursor-pointer"
                        >
                          ขาย (+{sellStones} หิน)
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredShopItems.length === 0 ? (
        <div className="text-center py-8 px-4 space-y-2.5 text-xs text-[#55605A] bg-[#FCF9F2] border border-[#DDD4C4] rounded-xl">
          <p>ไม่พบสินค้าในหอสมบัติที่ตรงกับตัวกรองที่เลือก</p>
          <button
            type="button"
            onClick={resetFilters}
            className="wox-btn px-3 py-1.5 text-xs font-bold text-[#1E5B45] cursor-pointer"
          >
            แสดงสินค้าทั้งหมด
          </button>
        </div>
      ) : (
        <div className="space-y-2.5" data-testid="inventory-shop-list">
          {filteredShopItems.map((item) => {
            const canAfford = gameState.spiritStones >= item.priceStones;
            const ownedCount =
              gameState.inventory.find((entry) => entry.itemId === item.id)?.quantity ?? 0;

            return (
              <div
                key={item.id}
                data-testid={`shop-item-card-${item.id}`}
                className="p-3 rounded-[6px] bg-[#f6f9f6] border-2 border-[#c9d6cf] flex items-start gap-3"
              >
                <ItemArtwork item={item} size="md" />

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#1D2420]">{item.name}</div>
                      <div className="flex items-center gap-1.5 text-[11px] mt-0.5 flex-wrap">
                        <span className={`font-semibold ${RARITY_COLOR[item.rarity]}`}>
                          {RARITY_LABELS[item.rarity]}
                        </span>
                        <span aria-hidden="true" className="text-[#96a39c]">
                          ·
                        </span>
                        <span className="text-[#55605A]">
                          {ITEM_CATEGORY_LABELS[item.category]}
                        </span>
                        {ownedCount > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#96a39c]">
                              ·
                            </span>
                            <span className="text-[#1E5B45] font-semibold font-num tabular-nums">
                              มีแล้ว ×{ownedCount}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyItem(item.id)}
                      className="wox-btn-primary min-h-[38px] px-3 text-xs font-num tabular-nums shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      {item.priceStones} หิน
                    </button>
                  </div>
                  <p className="text-xs text-[#3D4641] mt-1 leading-relaxed">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
