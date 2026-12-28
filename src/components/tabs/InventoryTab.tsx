import React, { useState } from 'react';
import { ITEMS, RARITY_LABELS, getItemById } from '../../data/lore';
import { GameState, ItemCategory, Rarity } from '../../types/game';
import { PixelCheckIcon, PixelPouchIcon, PixelStoreIcon } from '../PixelIcons';

interface InventoryTabProps {
  gameState: GameState;
  onUseItem: (itemId: string) => void;
  onSellItem: (itemId: string) => void;
  onBuyItem: (itemId: string) => void;
}

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  pill: 'โอสถ',
  weapon: 'อาวุธวิเศษ',
  herb: 'สมุนไพร',
  ore: 'แร่วิญญาณ',
  manual: 'คัมภีร์',
  treasure: 'สมบัติ',
};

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

  return (
    <div className="p-3.5 space-y-3.5">
      {/* Sub-tab toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 bg-[#d8e2dc] border-2 border-[#c9d6cf] rounded-[4px]">
          <button
            type="button"
            onClick={() => setSubTab('bag')}
            className={`px-3 py-1.5 rounded-[3px] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              subTab === 'bag' ? 'bg-[#1D2724] text-white' : 'text-[#56655f] hover:text-[#1D2724]'
            }`}
          >
            <PixelPouchIcon className="w-3.5 h-3.5" />
            กระเป๋า ({gameState.inventory.reduce((acc, i) => acc + i.quantity, 0)})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('shop')}
            className={`px-3 py-1.5 rounded-[3px] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              subTab === 'shop' ? 'bg-[#1D2724] text-white' : 'text-[#56655f] hover:text-[#1D2724]'
            }`}
          >
            <PixelStoreIcon className="w-3.5 h-3.5" />
            หอสมบัติ
          </button>
        </div>

        <div className="text-xs font-num font-bold text-[#1E5B45]">
          {gameState.spiritStones} หินวิญญาณ
        </div>
      </div>

      {subTab === 'bag' ? (
        gameState.inventory.length === 0 ? (
          <div className="text-center py-10 text-xs text-[#55605A] bg-[#FCF9F2] border border-[#DDD4C4] rounded-xl">
            กระเป๋ายังว่างเปล่า ลองออกล่าอสูร ปรุงโอสถ หรือซื้อจากหอสมบัติ
          </div>
        ) : (
          <div className="space-y-2.5">
            {gameState.inventory.map((entry) => {
              const item = getItemById(entry.itemId);
              if (!item) return null;
              const isEquipped = gameState.equippedWeaponId === item.id;
              const sellStones = Math.max(1, Math.floor(item.priceStones * 0.6));

              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border ${
                    isEquipped
                      ? 'bg-[#EAF3EE] border-[#1E5B45]'
                      : 'bg-[#FCF9F2] border-[#DDD4C4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#1D2420]">{item.name}</span>
                        <span className={`text-[11px] font-semibold ${RARITY_COLOR[item.rarity]}`}>
                          {RARITY_LABELS[item.rarity]}
                        </span>
                        <span className="text-[11px] text-[#55605A]">
                          · {CATEGORY_LABELS[item.category]}
                        </span>
                      </div>
                      <p className="text-xs text-[#3D4641] mt-1">{item.description}</p>
                    </div>
                    <span className="text-xs font-num font-bold text-[#1D2420] shrink-0">
                      x{entry.quantity}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    {item.category === 'ore' ? (
                      <span className="min-h-[38px] px-3 rounded-lg bg-[#EFE9DC] text-xs font-semibold text-[#55605A] flex items-center">
                        วัตถุดิบหลอมศาสตรา
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUseItem(item.id)}
                        className={`min-h-[38px] px-3.5 text-xs font-bold flex items-center gap-1 cursor-pointer ${
                          isEquipped
                            ? 'wox-btn-primary'
                            : 'wox-btn'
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
                      className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#55605A] font-num cursor-pointer"
                    >
                      ขาย (+{sellStones} หิน)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-2.5">
          {ITEMS.map((item) => {
            const canAfford = gameState.spiritStones >= item.priceStones;
            return (
              <div
                key={item.id}
                className="p-3.5 rounded-[4px] bg-[#f6f9f6] border-2 border-[#c9d6cf] flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#1D2420]">{item.name}</span>
                    <span className={`text-[11px] font-semibold ${RARITY_COLOR[item.rarity]}`}>
                      {RARITY_LABELS[item.rarity]}
                    </span>
                    <span className="text-[11px] text-[#55605A]">
                      · {CATEGORY_LABELS[item.category]}
                    </span>
                  </div>
                  <p className="text-xs text-[#3D4641] mt-1">{item.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyItem(item.id)}
                  className="wox-btn-primary min-h-[40px] px-3 text-xs font-num shrink-0 cursor-pointer whitespace-nowrap"
                >
                  {item.priceStones} หิน
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
