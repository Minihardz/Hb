import React, { useState } from 'react';
import type { GameItem, ItemCategory, Rarity } from '../types/game';
import { getItemVisualProfile } from '../utils/inventoryUtils';
import pillArt from '../assets/images/item_art_pill_1798471398710.jpg';
import herbArt from '../assets/images/item_art_herb_1798471399828.jpg';
import weaponArt from '../assets/images/item_art_weapon_1798471399749.jpg';
import oreArt from '../assets/images/item_art_ore_1798471401071.jpg';
import manualArt from '../assets/images/item_art_manual_1798471403432.jpg';
import treasureArt from '../assets/images/item_art_treasure_1798471402599.jpg';

const CATEGORY_ART_SRC: Record<ItemCategory, string> = {
  pill: pillArt,
  herb: herbArt,
  weapon: weaponArt,
  ore: oreArt,
  manual: manualArt,
  treasure: treasureArt,
};

interface ItemArtworkProps {
  item: Pick<GameItem, 'id' | 'name' | 'category' | 'rarity'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  equipped?: boolean;
  quantity?: number;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ItemArtworkProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-[4px]',
  sm: 'w-10 h-10 rounded-[5px]',
  md: 'w-14 h-14 rounded-[6px]',
  lg: 'w-16 h-16 rounded-[8px]',
};

export const ItemArtwork: React.FC<ItemArtworkProps> = ({
  item,
  size = 'md',
  equipped = false,
  quantity,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = CATEGORY_ART_SRC[item.category];
  const profile = getItemVisualProfile(item.id, item.category, item.rarity as Rarity);

  return (
    <div
      data-testid={`item-art-${item.id}`}
      className={`relative shrink-0 overflow-hidden border-2 select-none ${SIZE_CLASSES[size]} ${
        equipped ? 'border-[#1E5B45] ring-2 ring-[#1E5B45]/35' : profile.frameClass
      } ${className}`}
    >
      {!imgFailed && src ? (
        <img
          src={src}
          alt={item.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          style={profile.imgFilter !== 'none' ? { filter: profile.imgFilter } : undefined}
          className="w-full h-full object-cover block"
        />
      ) : (
        <div
          aria-hidden="true"
          className={`w-full h-full flex items-center justify-center font-bold text-xs ${profile.fallbackBgClass}`}
        >
          {profile.fallbackGlyph}
        </div>
      )}

      {/* Subtle antique inner vignette for legendary items */}
      {item.rarity === 'legendary' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border border-[#f5d278]/70 rounded-[inherit]"
        />
      )}

      {typeof quantity === 'number' && quantity > 0 && size !== 'xs' && (
        <span className="pointer-events-none absolute bottom-0 right-0 px-1 py-0.5 bg-[#182921]/85 text-[#fdfbf5] font-num text-[10px] font-bold leading-none rounded-tl-[4px]">
          ×{quantity}
        </span>
      )}
    </div>
  );
};
