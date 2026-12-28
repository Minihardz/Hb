import React from 'react';
import { TitleVisualStyle } from '../utils/titleStyles';

interface TitleBadgeProps {
  label: string;
  style: TitleVisualStyle;
  className?: string;
  brackets?: boolean;
}

/**
 * Ornate miniature Golden Eastern Dragon SVG coiling around the Emperor title badge.
 */
const GoldenDragonWingSvg: React.FC<{ flip?: boolean }> = ({ flip = false }) => (
  <svg
    viewBox="0 0 22 18"
    className={`w-[15px] h-[13px] shrink-0 dragon-emblem-coil ${flip ? '-scale-x-100' : ''}`}
    aria-hidden="true"
  >
    {/* Coiling golden dragon body & horns */}
    <path
      d="M2 12 C3 7, 7 4, 12 4 C15 4, 17 2.5, 19 2 C18 4.5, 16.5 6, 14 6.5 C16.5 6.8, 19 6.2, 20.5 5.5 C19 8.2, 16 9.2, 13 9 C15 10.5, 16 12.5, 14 14.5 C11.5 16.2, 7.5 16, 5 14.5 C7.5 14.2, 9.8 13.5, 10.5 12 C8.5 12.2, 6 11.8, 4.5 10.5 C3.5 11.5, 2.8 12.2, 2 12 Z"
      fill="url(#dragonGoldGrad)"
      stroke="#7C2D12"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    {/* Whisker / flame tendril */}
    <path
      d="M11 3.5 C9.5 1.8, 7.2 1.2, 5.5 1.8"
      fill="none"
      stroke="#FEF08A"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    {/* Glowing crimson dragon eye */}
    <circle cx="14.2" cy="5.6" r="1.15" fill="#EF4444" />
    <circle cx="14.5" cy="5.3" r="0.45" fill="#FFFBEB" />
    {/* Golden spirit orb */}
    <circle cx="5.2" cy="5.6" r="1.35" fill="#FFF3B0" stroke="#D97706" strokeWidth="0.6" />
    <defs>
      <linearGradient id="dragonGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF7CC" />
        <stop offset="48%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
  </svg>
);

export const TitleBadge: React.FC<TitleBadgeProps> = ({
  label,
  style,
  className = '',
  brackets = false,
}) => {
  const display = brackets ? `«${label}»` : label;

  if (style.hasDragonAura) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] border font-bold align-baseline ${style.badgeClass} ${className}`}
      >
        <GoldenDragonWingSvg />
        <span className="truncate leading-none">{display}</span>
        <GoldenDragonWingSvg flip />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.2 rounded border font-bold align-baseline ${style.badgeClass} ${className}`}
    >
      <span className="truncate">{display}</span>
    </span>
  );
};
