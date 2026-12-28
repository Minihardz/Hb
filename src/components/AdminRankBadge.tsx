import React from 'react';
import { ADMIN_LEVEL_INFO } from '../data/lore';
import { getAdminRankVisualStyle } from '../utils/titleStyles';

interface AdminEmblemProps {
  level: number;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

/**
 * Tier-specific progressive SVG emblems:
 * - Lv.1–6: Distinct escalating Shields (from azure steel shield to crowned phoenix-gold sovereign shield)
 * - Lv.7: Astral Amethyst-Cyan Prism Crest framing a crisp `</>` (Deputy Project)
 * - Lv.8: Progressive Lightning Bolts forming ONLY `</>` (Owner / Lead Developer — no hammer)
 */
export const AdminRankEmblem: React.FC<AdminEmblemProps> = ({
  level,
  size = 'sm',
  className = '',
}) => {
  if (level < 1) return null;

  const sizeCls =
    size === 'xs' ? 'w-3.5 h-3.5' : size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  const style = getAdminRankVisualStyle(level);

  // Lv.8: Owner / Creator — Pure Lightning-Forming `</>` ONLY (no hammer)
  if (level >= 8) {
    const boltHeightCls =
      size === 'xs' ? 'h-3.5 w-auto' : size === 'md' ? 'h-[19px] w-auto' : 'h-4 w-auto';

    return (
      <span
        className={`relative z-10 inline-flex items-center shrink-0 ${className}`}
        title={style.emblemLabel}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 18"
          className={`${boltHeightCls} lv8-lightning-emblem shrink-0`}
        >
          {/* Subtle dark-bronze contrast backing + static guide trace so </> stays razor-sharp */}
          <g
            fill="none"
            stroke="#451A03"
            strokeOpacity="0.58"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.6 3.0 L6.3 6.1 L7.4 6.9 L2.8 9.0 L7.4 11.1 L6.3 11.9 L10.6 15.0" />
            <path d="M21.4 2.2 L18.1 7.6 L19.6 8.3 L14.6 15.8" />
            <path d="M25.4 3.0 L29.7 6.1 L28.6 6.9 L33.2 9.0 L28.6 11.1 L29.7 11.9 L25.4 15.0" />
          </g>
          <g
            fill="none"
            stroke="rgba(253, 224, 71, 0.32)"
            strokeWidth="2.0"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.6 3.0 L6.3 6.1 L7.4 6.9 L2.8 9.0 L7.4 11.1 L6.3 11.9 L10.6 15.0" />
            <path d="M21.4 2.2 L18.1 7.6 L19.6 8.3 L14.6 15.8" />
            <path d="M25.4 3.0 L29.7 6.1 L28.6 6.9 L33.2 9.0 L28.6 11.1 L29.7 11.9 L25.4 15.0" />
          </g>

          {/* Outer electric gold lightning aura strokes gradually tracing into </> */}
          <g
            fill="none"
            stroke="#FACC15"
            strokeWidth="2.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              pathLength={100}
              className="lv8-bolt-path lv8-bolt-1"
              d="M10.6 3.0 L6.3 6.1 L7.4 6.9 L2.8 9.0 L7.4 11.1 L6.3 11.9 L10.6 15.0"
            />
            <path
              pathLength={100}
              className="lv8-bolt-path lv8-bolt-2"
              d="M21.4 2.2 L18.1 7.6 L19.6 8.3 L14.6 15.8"
            />
            <path
              pathLength={100}
              className="lv8-bolt-path lv8-bolt-3"
              d="M25.4 3.0 L29.7 6.1 L28.6 6.9 L33.2 9.0 L28.6 11.1 L29.7 11.9 L25.4 15.0"
            />
          </g>

          {/* White-hot lightning filament core forming `<`, `/`, `>` */}
          <g
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              pathLength={100}
              className="lv8-bolt-path lv8-bolt-1"
              d="M10.6 3.0 L6.3 6.1 L7.4 6.9 L2.8 9.0 L7.4 11.1 L6.3 11.9 L10.6 15.0"
            />
            <path
              pathLength={100}
              className="lv8-bolt-path lv8-bolt-2"
              d="M21.4 2.2 L18.1 7.6 L19.6 8.3 L14.6 15.8"
            />
            <path
              pathLength={100}
              className="lv8-bolt-path lv8-bolt-3"
              d="M25.4 3.0 L29.7 6.1 L28.6 6.9 L33.2 9.0 L28.6 11.1 L29.7 11.9 L25.4 15.0"
            />
          </g>

          {/* Electric discharge sparks at tips */}
          <polygon
            points="2.8,3.6 3.4,4.9 4.7,5.5 3.4,6.1 2.8,7.4 2.2,6.1 0.9,5.5 2.2,4.9"
            fill="#FEF9C3"
            className="lv8-spark"
          />
          <polygon
            points="33.2,11.0 33.8,12.2 35.0,12.8 33.8,13.4 33.2,14.6 32.6,13.4 31.4,12.8 32.6,12.2"
            fill="#FFFFFF"
            className="lv8-spark lv8-spark-delay"
          />
        </svg>
      </span>
    );
  }

  // Lv.7: Deputy Project — Celestial Amethyst Prism Crest framing glowing `</>`
  if (level === 7) {
    const prismSizeCls =
      size === 'xs' ? 'h-3.5 w-auto' : size === 'md' ? 'h-5 w-auto' : 'h-4 w-auto';

    return (
      <span
        className={`relative z-10 inline-flex items-center shrink-0 ${className}`}
        title={style.emblemLabel}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 28 20"
          className={`${prismSizeCls} lv7-astral-crest shrink-0`}
        >
          <defs>
            <linearGradient id="lv7PrismBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B0764" />
              <stop offset="50%" stopColor="#6D28D9" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </linearGradient>
            <linearGradient id="lv7PrismRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5D0FE" />
              <stop offset="50%" stopColor="#A78BFA" />
              <stop offset="100%" stopColor="#67E8F9" />
            </linearGradient>
          </defs>

          {/* Side astral crystal wings */}
          <polygon points="1.2,10 4.6,7.2 4.6,12.8" fill="#A855F7" stroke="#E9D5FF" strokeWidth="0.7" />
          <polygon points="26.8,10 23.4,7.2 23.4,12.8" fill="#A855F7" stroke="#E9D5FF" strokeWidth="0.7" />

          {/* Hexagonal Amethyst Prism Frame */}
          <polygon
            points="7.2,2.2 20.8,2.2 24.4,10 20.8,17.8 7.2,17.8 3.6,10"
            fill="url(#lv7PrismBg)"
            stroke="url(#lv7PrismRim)"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />

          {/* Sharp White-Cyan `</>` rune inside the prism */}
          <g
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.4 7.0 L7.4 10.0 L10.4 13.0" />
            <path d="M15.6 5.8 L12.4 14.2" stroke="#67E8F9" />
            <path d="M17.6 7.0 L20.6 10.0 L17.6 13.0" />
          </g>

          {/* Celestial Star Glint */}
          <polygon
            points="22.8,1.2 23.4,2.8 25.0,3.4 23.4,4.0 22.8,5.6 22.2,4.0 20.6,3.4 22.2,2.8"
            fill="#F5D0FE"
            className="lv7-star-glint"
          />
        </svg>
      </span>
    );
  }

  // Lv.6: Head Admin — Crowned Phoenix-Gold & Crimson Winged Shield
  if (level === 6) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${sizeCls} admin-emblem-float shrink-0 ${className}`}
        aria-hidden="true"
      >
        {/* Side Wing Accents */}
        <path d="M2 8 L6 7 L6 13 L2.5 11 Z" fill="#FBBF24" stroke="#451A03" strokeWidth="0.8" />
        <path d="M22 8 L18 7 L18 13 L21.5 11 Z" fill="#FBBF24" stroke="#451A03" strokeWidth="0.8" />
        {/* 3-Point Sovereign Crown */}
        <path
          d="M7 5.5 L8.5 2 L12 4.2 L15.5 2 L17 5.5 Z"
          fill="#FEF08A"
          stroke="#78350F"
          strokeWidth="0.85"
          strokeLinejoin="round"
        />
        {/* Ornate Heraldic Shield */}
        <path
          d="M5 6.5 L12 5 L19 6.5 V12.5 C19 17.2 15.6 20.6 12 22 C8.4 20.6 5 17.2 5 12.5 Z"
          fill="#B91C1C"
          stroke="#FDE047"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Inner Amber-Gold Diamond Core */}
        <polygon points="12,8.5 15.2,12.8 12,17.2 8.8,12.8" fill="#FEF08A" />
        <polygon points="12,10.3 13.7,12.8 12,15.3 10.3,12.8" fill="#F97316" />
      </svg>
    );
  }

  // Lv.5: Senior Admin — Royal Blue & Gold Ribbed Crest Shield
  if (level === 5) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${sizeCls} admin-emblem-float shrink-0 ${className}`}
        aria-hidden="true"
      >
        {/* Crest Horns */}
        <path d="M4.5 5.5 L7.5 3.5 L8 7 Z" fill="#FBBF24" />
        <path d="M19.5 5.5 L16.5 3.5 L16 7 Z" fill="#FBBF24" />
        <path
          d="M4.5 6 L12 3.5 L19.5 6 V12.2 C19.5 17 16.2 20.2 12 21.8 C7.8 20.2 4.5 17 4.5 12.2 Z"
          fill="#1D4ED8"
          stroke="#FBBF24"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Golden Crossbars + Ruby Core */}
        <path d="M12 5.2 V19.5 M6.5 11.5 H17.5" stroke="#FDE68A" strokeWidth="1.3" />
        <circle cx="12" cy="11.5" r="2.3" fill="#EF4444" stroke="#FEF08A" strokeWidth="0.9" />
      </svg>
    );
  }

  // Lv.4: Admin — Sapphire Crossed-Edge Shield
  if (level === 4) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${sizeCls} shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path
          d="M5 5.5 L12 3.2 L19 5.5 V12 C19 16.5 15.8 19.8 12 21.4 C8.2 19.8 5 16.5 5 12 Z"
          fill="#2563EB"
          stroke="#1E3A8A"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M7 7 L17 15.5 M17 7 L7 15.5"
          stroke="#E0F2FE"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="12" cy="11.2" r="2.1" fill="#FACC15" stroke="#1E3A8A" strokeWidth="0.8" />
      </svg>
    );
  }

  // Lv.3: Admin — Twin-Trimmed Jade & Antique Gold Shield
  if (level === 3) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${sizeCls} shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path
          d="M5 5.5 L12 3.5 L19 5.5 V12 C19 16.4 15.9 19.6 12 21.2 C8.1 19.6 5 16.4 5 12 Z"
          fill="#1F6E56"
          stroke="#CA8A04"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M12 5 V19" stroke="#FDE047" strokeWidth="1.2" />
        <polygon points="12,8.5 14.5,11.5 12,14.5 9.5,11.5" fill="#FDE047" />
      </svg>
    );
  }

  // Lv.2: Admin — Celadon Jade Guard Shield
  if (level === 2) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${sizeCls} shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path
          d="M5.5 5.5 L12 3.8 L18.5 5.5 V12 C18.5 16.2 15.6 19.2 12 20.8 C8.4 19.2 5.5 16.2 5.5 12 Z"
          fill="#2C7A62"
          stroke="#134E3A"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <polygon points="12,8.2 14.4,11.8 12,15.4 9.6,11.8" fill="#A7F3D0" />
      </svg>
    );
  }

  // Lv.1: Assistant Admin — Sky Steel Starter Shield
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${sizeCls} shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M5.5 5.5 L12 4 L18.5 5.5 V12 C18.5 16 15.6 19 12 20.5 C8.4 19 5.5 16 5.5 12 Z"
        fill="#4D82B8"
        stroke="#1E3A5F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M9 11.5 L12 14.2 L15 11.5"
        fill="none"
        stroke="#E0F2FE"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

interface AdminRankBadgeProps {
  level: number;
  label?: string;
  size?: 'xs' | 'sm' | 'md';
  showLevelTag?: boolean;
  showLabel?: boolean;
  className?: string;
}

/**
 * Full inline Admin Rank Badge with its progressive Shield (Lv.1–6)
 * or White Hammer / `</>` Creator Crest (Lv.7–8) placed cleanly in front of the rank text.
 */
export const AdminRankBadge: React.FC<AdminRankBadgeProps> = ({
  level,
  label,
  size = 'sm',
  showLevelTag = false,
  showLabel = true,
  className = '',
}) => {
  if (level < 1) return null;

  const rankMeta = ADMIN_LEVEL_INFO[level] || ADMIN_LEVEL_INFO[1];
  const resolvedLabel = label ?? rankMeta.badge;
  const style = getAdminRankVisualStyle(level);

  const paddingCls =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'md'
        ? 'px-2 py-0.5 text-[11px] gap-1.5'
        : 'px-1.5 py-[1px] text-[11px] gap-1';

  return (
    <span
      title={style.emblemLabel}
      className={`inline-flex items-center rounded border font-bold align-baseline whitespace-nowrap ${paddingCls} ${style.badgeClass} ${className}`}
    >
      <AdminRankEmblem level={level} size={size} />
      {showLevelTag && <span className="font-num opacity-90">Lv.{level}</span>}
      {showLevelTag && showLabel && resolvedLabel && <span aria-hidden="true">·</span>}
      {showLabel && resolvedLabel && <span>{resolvedLabel}</span>}
    </span>
  );
};
