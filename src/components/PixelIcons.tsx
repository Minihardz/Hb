import React from 'react';

export interface PixelIconProps {
  className?: string;
}

const baseProps = (className = 'w-4 h-4') => ({
  viewBox: '0 0 16 16',
  shapeRendering: 'crispEdges' as const,
  className: `shrink-0 pixelated ${className}`,
  'aria-hidden': true as const,
});

/** บันทึก / คัมภีร์ม้วน (Scroll) */
export const PixelScrollIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="2" width="11" height="2" fill="#8A5A1B" />
    <rect x="1" y="3" width="2" height="2" fill="#E2B45A" />
    <rect x="12" y="3" width="2" height="2" fill="#E2B45A" />
    <rect x="3" y="4" width="10" height="8" fill="#1D2724" />
    <rect x="4" y="4" width="8" height="8" fill="#F4EAD2" />
    <rect x="5" y="6" width="6" height="1" fill="#56655F" />
    <rect x="5" y="8" width="5" height="1" fill="#56655F" />
    <rect x="5" y="10" width="6" height="1" fill="#2C6B59" />
    <rect x="2" y="12" width="12" height="2" fill="#8A5A1B" />
    <rect x="1" y="12" width="2" height="2" fill="#E2B45A" />
    <rect x="13" y="12" width="2" height="2" fill="#E2B45A" />
  </svg>
);

/** วิถีฝึกตน / หยินหยาง (Taiji Orb) */
export const PixelTaijiIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="5" y="1" width="6" height="1" fill="#1D2724" />
    <rect x="3" y="2" width="10" height="1" fill="#1D2724" />
    <rect x="2" y="3" width="12" height="2" fill="#1D2724" />
    <rect x="1" y="5" width="14" height="6" fill="#1D2724" />
    <rect x="2" y="11" width="12" height="2" fill="#1D2724" />
    <rect x="3" y="13" width="10" height="1" fill="#1D2724" />
    <rect x="5" y="14" width="6" height="1" fill="#1D2724" />
    {/* Left Yang (cream) / Right Yin (jade-ink) */}
    <rect x="5" y="2" width="3" height="12" fill="#FBF8EE" />
    <rect x="3" y="3" width="2" height="10" fill="#FBF8EE" />
    <rect x="2" y="5" width="1" height="6" fill="#FBF8EE" />
    <rect x="8" y="2" width="3" height="12" fill="#2C6B59" />
    <rect x="11" y="3" width="2" height="10" fill="#2C6B59" />
    <rect x="13" y="5" width="1" height="6" fill="#2C6B59" />
    {/* S-curve bulbs */}
    <rect x="7" y="3" width="3" height="4" fill="#FBF8EE" />
    <rect x="6" y="9" width="3" height="4" fill="#2C6B59" />
    {/* Dots */}
    <rect x="7" y="4" width="2" height="2" fill="#1D2724" />
    <rect x="7" y="10" width="2" height="2" fill="#FBF8EE" />
  </svg>
);

/** ผู้คน / สหาย (Two People) */
export const PixelUsersIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    {/* Front Person */}
    <rect x="4" y="2" width="4" height="4" fill="#1D2724" />
    <rect x="5" y="3" width="2" height="2" fill="#F5D2B8" />
    <rect x="2" y="7" width="8" height="6" fill="#1D2724" />
    <rect x="3" y="8" width="6" height="4" fill="#2C6B59" />
    <rect x="5" y="8" width="2" height="2" fill="#E2B45A" />
    {/* Second Person */}
    <rect x="10" y="4" width="3" height="3" fill="#1D2724" />
    <rect x="11" y="5" width="1" height="1" fill="#F5D2B8" />
    <rect x="10" y="8" width="5" height="5" fill="#1D2724" />
    <rect x="11" y="9" width="3" height="3" fill="#4E8C75" />
  </svg>
);

/** แผนที่ / เข็มทิศภูมิศาสตร์ (Folded Map) */
export const PixelMapIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="1" y="3" width="4" height="10" fill="#1D2724" />
    <rect x="5" y="2" width="6" height="10" fill="#1D2724" />
    <rect x="11" y="3" width="4" height="10" fill="#1D2724" />
    <rect x="2" y="4" width="3" height="8" fill="#E6D7B3" />
    <rect x="6" y="3" width="4" height="8" fill="#F7EED7" />
    <rect x="11" y="4" width="3" height="8" fill="#D5C298" />
    {/* Map terrain & red destination X */}
    <rect x="3" y="6" width="2" height="2" fill="#4D8C5B" />
    <rect x="7" y="5" width="2" height="2" fill="#4D8C5B" />
    <rect x="12" y="7" width="2" height="2" fill="#4B94A6" />
    <rect x="7" y="8" width="2" height="2" fill="#C94A3A" />
  </svg>
);

/** กระเป๋า / ถุงเฉียนคุน (Silk Pouch) */
export const PixelPouchIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="5" y="1" width="6" height="3" fill="#1D2724" />
    <rect x="6" y="2" width="4" height="1" fill="#A67C52" />
    <rect x="4" y="4" width="8" height="2" fill="#E2B45A" />
    <rect x="2" y="6" width="12" height="8" fill="#1D2724" />
    <rect x="3" y="14" width="10" height="1" fill="#1D2724" />
    <rect x="3" y="6" width="10" height="7" fill="#9E6234" />
    <rect x="4" y="7" width="4" height="4" fill="#BD7C48" />
    <rect x="7" y="8" width="2" height="3" fill="#FFE07D" />
  </svg>
);

/** โลก / ทวีปดาราคราม (Pixel Globe) */
export const PixelGlobeIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="5" y="1" width="6" height="1" fill="#1D2724" />
    <rect x="3" y="2" width="10" height="1" fill="#1D2724" />
    <rect x="2" y="3" width="12" height="10" fill="#1D2724" />
    <rect x="3" y="13" width="10" height="1" fill="#1D2724" />
    <rect x="5" y="14" width="6" height="1" fill="#1D2724" />
    <rect x="5" y="2" width="6" height="12" fill="#4B94B8" />
    <rect x="3" y="3" width="10" height="10" fill="#4B94B8" />
    {/* Jade continents */}
    <rect x="4" y="4" width="4" height="3" fill="#4EA669" />
    <rect x="5" y="7" width="2" height="3" fill="#4EA669" />
    <rect x="9" y="5" width="3" height="4" fill="#4EA669" />
    <rect x="9" y="10" width="2" height="2" fill="#4EA669" />
    {/* Specular highlight */}
    <rect x="4" y="3" width="2" height="1" fill="#C4EEFF" />
  </svg>
);

/** เล่น (Play Triangle) */
export const PixelPlayIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="3" y="2" width="2" height="12" fill="currentColor" />
    <rect x="5" y="3" width="2" height="10" fill="currentColor" />
    <rect x="7" y="4" width="2" height="8" fill="currentColor" />
    <rect x="9" y="5" width="2" height="6" fill="currentColor" />
    <rect x="11" y="6" width="2" height="4" fill="currentColor" />
    <rect x="13" y="7" width="1" height="2" fill="currentColor" />
  </svg>
);

/** หยุดชั่วคราว (Pause Bars) */
export const PixelPauseIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="3" y="2" width="4" height="12" fill="currentColor" />
    <rect x="9" y="2" width="4" height="12" fill="currentColor" />
  </svg>
);

/** ดนตรี (Music Note) */
export const PixelNoteIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="6" y="2" width="7" height="2" fill="currentColor" />
    <rect x="6" y="4" width="2" height="8" fill="currentColor" />
    <rect x="11" y="4" width="2" height="7" fill="currentColor" />
    <rect x="3" y="10" width="5" height="4" fill="currentColor" />
    <rect x="8" y="9" width="5" height="4" fill="currentColor" />
  </svg>
);

/** เปิดเสียง (Speaker On) */
export const PixelSoundOnIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="6" width="3" height="4" fill="currentColor" />
    <rect x="5" y="4" width="2" height="8" fill="currentColor" />
    <rect x="7" y="2" width="2" height="12" fill="currentColor" />
    <rect x="11" y="5" width="1" height="6" fill="#2C6B59" />
    <rect x="13" y="3" width="1" height="10" fill="#2C6B59" />
  </svg>
);

/** ปิดเสียง (Speaker Muted) */
export const PixelSoundOffIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="6" width="3" height="4" fill="currentColor" />
    <rect x="5" y="4" width="2" height="8" fill="currentColor" />
    <rect x="7" y="2" width="2" height="12" fill="currentColor" />
    <rect x="10" y="5" width="2" height="2" fill="#A8352A" />
    <rect x="12" y="7" width="2" height="2" fill="#A8352A" />
    <rect x="14" y="5" width="1" height="2" fill="#A8352A" />
    <rect x="10" y="9" width="2" height="2" fill="#A8352A" />
    <rect x="14" y="9" width="1" height="2" fill="#A8352A" />
  </svg>
);

/** ตั้งค่า (Gear) */
export const PixelGearIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="6" y="1" width="4" height="2" fill="currentColor" />
    <rect x="6" y="13" width="4" height="2" fill="currentColor" />
    <rect x="1" y="6" width="2" height="4" fill="currentColor" />
    <rect x="13" y="6" width="2" height="4" fill="currentColor" />
    <rect x="3" y="3" width="2" height="2" fill="currentColor" />
    <rect x="11" y="3" width="2" height="2" fill="currentColor" />
    <rect x="3" y="11" width="2" height="2" fill="currentColor" />
    <rect x="11" y="11" width="2" height="2" fill="currentColor" />
    <rect x="3" y="5" width="10" height="6" fill="currentColor" />
    <rect x="5" y="3" width="6" height="10" fill="currentColor" />
    <rect x="6" y="6" width="4" height="4" fill="#F6F9F6" />
  </svg>
);

/** สลับตัวละคร (Swap Arrows) */
export const PixelSwapIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    {/* Top arrow right */}
    <rect x="2" y="4" width="9" height="2" fill="currentColor" />
    <rect x="10" y="2" width="2" height="6" fill="currentColor" />
    <rect x="12" y="3" width="2" height="4" fill="currentColor" />
    {/* Bottom arrow left */}
    <rect x="5" y="10" width="9" height="2" fill="currentColor" />
    <rect x="4" y="8" width="2" height="6" fill="currentColor" />
    <rect x="2" y="9" width="2" height="4" fill="currentColor" />
  </svg>
);

/** หัวใจสุขภาพ (Pixel Heart) */
export const PixelHeartIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="3" width="4" height="1" fill="#1D2724" />
    <rect x="10" y="3" width="4" height="1" fill="#1D2724" />
    <rect x="1" y="4" width="6" height="4" fill="#C9382E" />
    <rect x="9" y="4" width="6" height="4" fill="#C9382E" />
    <rect x="6" y="5" width="4" height="3" fill="#C9382E" />
    <rect x="2" y="8" width="12" height="2" fill="#C9382E" />
    <rect x="4" y="10" width="8" height="2" fill="#C9382E" />
    <rect x="6" y="12" width="4" height="2" fill="#C9382E" />
    <rect x="7" y="14" width="2" height="1" fill="#1D2724" />
    <rect x="3" y="5" width="2" height="2" fill="#FF9A8B" />
  </svg>
);

/** เหรียญตำลึง (Silver/Gold Sycee Coin) */
export const PixelCoinIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="2" width="8" height="12" fill="#7A5A0C" />
    <rect x="2" y="4" width="12" height="8" fill="#7A5A0C" />
    <rect x="4" y="3" width="8" height="10" fill="#E8C258" />
    <rect x="3" y="4" width="10" height="8" fill="#E8C258" />
    <rect x="4" y="4" width="4" height="3" fill="#FFF0A8" />
    <rect x="6" y="6" width="4" height="4" fill="#7A5A0C" />
  </svg>
);

/** หินวิญญาณ (Jade Spirit Crystal) */
export const PixelStoneIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="6" y="1" width="4" height="2" fill="#18382E" />
    <rect x="4" y="3" width="8" height="3" fill="#18382E" />
    <rect x="2" y="6" width="12" height="5" fill="#18382E" />
    <rect x="4" y="11" width="8" height="3" fill="#18382E" />
    <rect x="6" y="14" width="4" height="1" fill="#18382E" />
    <rect x="6" y="2" width="4" height="12" fill="#46B88C" />
    <rect x="3" y="6" width="10" height="5" fill="#46B88C" />
    <rect x="5" y="4" width="6" height="8" fill="#74E3B8" />
    <rect x="5" y="4" width="2" height="4" fill="#D4FFF0" />
  </svg>
);

/** ชื่อเสียง / เหรียญตรา (Fame Ribbon Medal) */
export const PixelMedalIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="2" width="8" height="8" fill="#8A5A1B" />
    <rect x="5" y="3" width="6" height="6" fill="#FFE07D" />
    <rect x="7" y="4" width="2" height="4" fill="#B87A24" />
    <rect x="5" y="10" width="2" height="5" fill="#C94A3A" />
    <rect x="9" y="10" width="2" height="5" fill="#C94A3A" />
    <rect x="4" y="14" width="2" height="1" fill="#8F2622" />
    <rect x="10" y="14" width="2" height="1" fill="#8F2622" />
  </svg>
);

/** ตั๋ว / รายงาน (Ticket) */
export const PixelTicketIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="1" y="4" width="14" height="8" fill="#1D2724" />
    <rect x="2" y="5" width="12" height="6" fill="#F2E2B6" />
    <rect x="1" y="7" width="2" height="2" fill="#1D2724" />
    <rect x="13" y="7" width="2" height="2" fill="#1D2724" />
    <rect x="5" y="5" width="1" height="2" fill="#8A6D3B" />
    <rect x="5" y="9" width="1" height="2" fill="#8A6D3B" />
    <rect x="7" y="7" width="5" height="2" fill="#2C6B59" />
  </svg>
);

/** โล่แอดมิน (Shield) */
export const PixelShieldIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="3" y="2" width="10" height="7" fill="#1D2724" />
    <rect x="4" y="9" width="8" height="3" fill="#1D2724" />
    <rect x="6" y="12" width="4" height="2" fill="#1D2724" />
    <rect x="4" y="3" width="8" height="6" fill="#E2B45A" />
    <rect x="5" y="9" width="6" height="2" fill="#B8882C" />
    <rect x="7" y="4" width="2" height="6" fill="#FFF4C2" />
  </svg>
);

/** ลูกศรลงจิ๋ว */
export const PixelChevronDownIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="3" y="5" width="10" height="2" fill="currentColor" />
    <rect x="5" y="7" width="6" height="2" fill="currentColor" />
    <rect x="7" y="9" width="2" height="2" fill="currentColor" />
  </svg>
);

/** ลูกศรย้อนกลับ */
export const PixelBackIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="6" y="3" width="2" height="10" fill="currentColor" />
    <rect x="4" y="5" width="2" height="6" fill="currentColor" />
    <rect x="2" y="7" width="2" height="2" fill="currentColor" />
    <rect x="8" y="7" width="6" height="2" fill="currentColor" />
  </svg>
);

/** ออกจากระบบ (Door Exit) */
export const PixelLogoutIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="2" width="7" height="12" fill="currentColor" />
    <rect x="4" y="4" width="3" height="8" fill="#1D1517" opacity="0.35" />
    <rect x="8" y="7" width="6" height="2" fill="#E68A7A" />
    <rect x="11" y="5" width="2" height="6" fill="#E68A7A" />
    <rect x="13" y="6" width="2" height="4" fill="#E68A7A" />
  </svg>
);

/** สร้างตัวละครใหม่ (Plus User) */
export const PixelUserPlusIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="2" width="4" height="4" fill="currentColor" />
    <rect x="2" y="7" width="8" height="6" fill="currentColor" />
    <rect x="12" y="5" width="2" height="6" fill="#FFE07D" />
    <rect x="10" y="7" width="6" height="2" fill="#FFE07D" />
  </svg>
);

/** ผู้ฝึกตนเดี่ยว (Single Avatar) */
export const PixelUserIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="6" y="2" width="4" height="4" fill="#1D2724" />
    <rect x="7" y="3" width="2" height="2" fill="#F5D2B8" />
    <rect x="3" y="7" width="10" height="7" fill="#1D2724" />
    <rect x="4" y="8" width="8" height="5" fill="#2C6B59" />
    <rect x="7" y="8" width="2" height="3" fill="#E2B45A" />
  </svg>
);

/** แจ้งเตือน / ตกใจ (Alert) */
export const PixelAlertIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="6" y="2" width="4" height="2" fill="#E07A68" />
    <rect x="4" y="4" width="8" height="4" fill="#E07A68" />
    <rect x="2" y="8" width="12" height="5" fill="#E07A68" />
    <rect x="7" y="5" width="2" height="4" fill="#1D1517" />
    <rect x="7" y="10" width="2" height="2" fill="#1D1517" />
  </svg>
);

/** สายฟ้า / ทะลวงขั้น (Bolt) */
export const PixelBoltIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="8" y="1" width="4" height="2" fill="#FFE07D" />
    <rect x="6" y="3" width="4" height="3" fill="#FFE07D" />
    <rect x="4" y="6" width="8" height="2" fill="#FFF3B0" />
    <rect x="6" y="8" width="4" height="3" fill="#FFE07D" />
    <rect x="4" y="11" width="4" height="3" fill="#FFE07D" />
    <rect x="3" y="14" width="2" height="1" fill="#E2B45A" />
  </svg>
);

/** ลูกเต๋า (Dice) */
export const PixelDiceIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="2" width="12" height="12" fill="#1D2724" />
    <rect x="3" y="3" width="10" height="10" fill="#FBF8EE" />
    <rect x="5" y="5" width="2" height="2" fill="#1D2724" />
    <rect x="9" y="5" width="2" height="2" fill="#1D2724" />
    <rect x="7" y="7" width="2" height="2" fill="#C94A3A" />
    <rect x="5" y="9" width="2" height="2" fill="#1D2724" />
    <rect x="9" y="9" width="2" height="2" fill="#1D2724" />
  </svg>
);

/** พู่กันปรับแต่ง (Brush) */
export const PixelBrushIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="10" y="2" width="4" height="4" fill="#2C6B59" />
    <rect x="8" y="5" width="3" height="3" fill="#E2B45A" />
    <rect x="5" y="8" width="4" height="3" fill="#8A5A1B" />
    <rect x="3" y="11" width="3" height="3" fill="#5C3B14" />
    <rect x="12" y="2" width="2" height="2" fill="#74E3B8" />
  </svg>
);

/** หมุนตัวละคร (Flip / Mirror) */
export const PixelFlipIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="3" width="8" height="2" fill="currentColor" />
    <rect x="2" y="5" width="2" height="4" fill="currentColor" />
    <rect x="11" y="2" width="2" height="4" fill="currentColor" />
    <rect x="4" y="11" width="8" height="2" fill="currentColor" />
    <rect x="12" y="7" width="2" height="4" fill="currentColor" />
    <rect x="3" y="10" width="2" height="4" fill="currentColor" />
  </svg>
);

/** ดาวประกาย / จุติ (Sparkle) */
export const PixelSparkleIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="7" y="1" width="2" height="14" fill="#FFE07D" />
    <rect x="1" y="7" width="14" height="2" fill="#FFE07D" />
    <rect x="5" y="5" width="6" height="6" fill="#FFF7D6" />
    <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
  </svg>
);

/** ดาวน์โหลด / ส่งออกเซฟ */
export const PixelDownloadIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="7" y="2" width="2" height="7" fill="currentColor" />
    <rect x="5" y="7" width="6" height="2" fill="currentColor" />
    <rect x="6" y="9" width="4" height="2" fill="currentColor" />
    <rect x="2" y="12" width="12" height="2" fill="currentColor" />
  </svg>
);

/** อัปโหลด / นำเข้าเซฟ */
export const PixelUploadIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="7" y="4" width="2" height="7" fill="currentColor" />
    <rect x="5" y="4" width="6" height="2" fill="currentColor" />
    <rect x="6" y="2" width="4" height="2" fill="currentColor" />
    <rect x="2" y="12" width="12" height="2" fill="currentColor" />
  </svg>
);

/** ถังขยะ / ลบ */
export const PixelTrashIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="5" y="2" width="6" height="2" fill="currentColor" />
    <rect x="2" y="4" width="12" height="2" fill="currentColor" />
    <rect x="4" y="6" width="8" height="8" fill="currentColor" />
    <rect x="6" y="7" width="1" height="5" fill="#FBF8EE" />
    <rect x="9" y="7" width="1" height="5" fill="#FBF8EE" />
  </svg>
);

/** รีเฟรช (Refresh) */
export const PixelRefreshIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="2" width="8" height="2" fill="currentColor" />
    <rect x="11" y="3" width="3" height="3" fill="currentColor" />
    <rect x="2" y="4" width="2" height="6" fill="currentColor" />
    <rect x="12" y="7" width="2" height="5" fill="currentColor" />
    <rect x="4" y="12" width="8" height="2" fill="currentColor" />
    <rect x="2" y="10" width="3" height="3" fill="currentColor" />
  </svg>
);

/** เข็มทิศ (Compass) */
export const PixelCompassIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="1" width="8" height="14" fill="#1D2724" />
    <rect x="1" y="4" width="14" height="8" fill="#1D2724" />
    <rect x="4" y="2" width="8" height="12" fill="#E2B45A" />
    <rect x="2" y="4" width="12" height="8" fill="#E2B45A" />
    <rect x="4" y="4" width="8" height="8" fill="#F6F9F6" />
    <rect x="7" y="4" width="2" height="4" fill="#C94A3A" />
    <rect x="7" y="8" width="2" height="4" fill="#2C6B59" />
  </svg>
);

/** กระบี่ (Pixel Sword) */
export const PixelSwordIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="11" y="2" width="3" height="3" fill="#E0F7FF" />
    <rect x="9" y="4" width="3" height="3" fill="#B5E6F7" />
    <rect x="7" y="6" width="3" height="3" fill="#8CD4EB" />
    <rect x="5" y="8" width="3" height="3" fill="#8CD4EB" />
    <rect x="3" y="8" width="2" height="2" fill="#E2B45A" />
    <rect x="6" y="11" width="2" height="2" fill="#E2B45A" />
    <rect x="2" y="11" width="3" height="3" fill="#7A4A2A" />
  </svg>
);

/** ห้าม / แบน (Ban) */
export const PixelBanIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="2" width="8" height="2" fill="#C9382E" />
    <rect x="2" y="4" width="2" height="8" fill="#C9382E" />
    <rect x="12" y="4" width="2" height="8" fill="#C9382E" />
    <rect x="4" y="12" width="8" height="2" fill="#C9382E" />
    <rect x="4" y="4" width="2" height="2" fill="#C9382E" />
    <rect x="6" y="6" width="2" height="2" fill="#C9382E" />
    <rect x="8" y="8" width="2" height="2" fill="#C9382E" />
    <rect x="10" y="10" width="2" height="2" fill="#C9382E" />
  </svg>
);

/** นาฬิกาทรายโหลดพิกเซล (Pixel Loader) */
export const PixelLoaderIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(`animate-spin ${className || ''}`)}>
    <rect x="6" y="1" width="4" height="2" fill="currentColor" />
    <rect x="11" y="3" width="2" height="2" fill="currentColor" opacity="0.8" />
    <rect x="13" y="6" width="2" height="4" fill="currentColor" opacity="0.65" />
    <rect x="11" y="11" width="2" height="2" fill="currentColor" opacity="0.5" />
    <rect x="6" y="13" width="4" height="2" fill="currentColor" opacity="0.35" />
    <rect x="3" y="11" width="2" height="2" fill="currentColor" opacity="0.25" />
    <rect x="1" y="6" width="2" height="4" fill="currentColor" opacity="0.2" />
    <rect x="3" y="3" width="2" height="2" fill="currentColor" opacity="0.9" />
  </svg>
);

/** ลูกศรขวาจิ๋ว */
export const PixelChevronRightIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="5" y="3" width="2" height="10" fill="currentColor" />
    <rect x="7" y="5" width="2" height="6" fill="currentColor" />
    <rect x="9" y="7" width="2" height="2" fill="currentColor" />
  </svg>
);

/** เครื่องหมายถูก (Check) */
export const PixelCheckIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="12" y="3" width="2" height="2" fill="currentColor" />
    <rect x="10" y="5" width="2" height="2" fill="currentColor" />
    <rect x="8" y="7" width="2" height="2" fill="currentColor" />
    <rect x="6" y="9" width="2" height="2" fill="currentColor" />
    <rect x="4" y="10" width="2" height="2" fill="currentColor" />
    <rect x="2" y="8" width="2" height="2" fill="currentColor" />
  </svg>
);

/** กุญแจล็อก (Lock) */
export const PixelLockIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="5" y="2" width="6" height="2" fill="currentColor" />
    <rect x="4" y="4" width="2" height="3" fill="currentColor" />
    <rect x="10" y="4" width="2" height="3" fill="currentColor" />
    <rect x="3" y="7" width="10" height="7" fill="currentColor" />
    <rect x="7" y="9" width="2" height="3" fill="#F6F9F6" />
  </svg>
);

/** เครื่องหมายกากบาท / ปิด (Close X) */
export const PixelCloseIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="3" y="3" width="2" height="2" fill="currentColor" />
    <rect x="11" y="3" width="2" height="2" fill="currentColor" />
    <rect x="5" y="5" width="2" height="2" fill="currentColor" />
    <rect x="9" y="5" width="2" height="2" fill="currentColor" />
    <rect x="7" y="7" width="2" height="2" fill="currentColor" />
    <rect x="5" y="9" width="2" height="2" fill="currentColor" />
    <rect x="9" y="9" width="2" height="2" fill="currentColor" />
    <rect x="3" y="11" width="2" height="2" fill="currentColor" />
    <rect x="11" y="11" width="2" height="2" fill="currentColor" />
  </svg>
);

/** เครื่องหมายบวก (Plus) */
export const PixelPlusIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="7" y="3" width="2" height="10" fill="currentColor" />
    <rect x="3" y="7" width="10" height="2" fill="currentColor" />
  </svg>
);

/** มงกุฎ / จักรพรรดิ (Crown) */
export const PixelCrownIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="5" width="2" height="6" fill="#E2B45A" />
    <rect x="7" y="3" width="2" height="8" fill="#FFE07D" />
    <rect x="12" y="5" width="2" height="6" fill="#E2B45A" />
    <rect x="4" y="8" width="3" height="3" fill="#E2B45A" />
    <rect x="9" y="8" width="3" height="3" fill="#E2B45A" />
    <rect x="2" y="11" width="12" height="2" fill="#B87A24" />
    <rect x="7" y="9" width="2" height="2" fill="#C94A3A" />
  </svg>
);

/** เปลวเพลิง / มาร / เตาหลอม (Flame) */
export const PixelFlameIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="7" y="1" width="2" height="3" fill="#FFE07D" />
    <rect x="6" y="4" width="4" height="3" fill="#FF8A4C" />
    <rect x="4" y="6" width="8" height="4" fill="#E84C3D" />
    <rect x="3" y="9" width="10" height="4" fill="#C9382E" />
    <rect x="5" y="13" width="6" height="2" fill="#8F2622" />
    <rect x="6" y="9" width="4" height="4" fill="#FFE07D" />
  </svg>
);

/** ขวดปรุงโอสถ (Alchemy Flask) */
export const PixelFlaskIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="6" y="2" width="4" height="2" fill="#8A5A1B" />
    <rect x="6" y="4" width="4" height="3" fill="#B8D8CE" />
    <rect x="4" y="7" width="8" height="2" fill="#2C6B59" />
    <rect x="3" y="9" width="10" height="5" fill="#2C6B59" />
    <rect x="5" y="10" width="6" height="3" fill="#74E3B8" />
    <rect x="5" y="9" width="2" height="2" fill="#D4FFF0" />
  </svg>
);

/** ค้อนตีเหล็ก / หลอมศาสตรา (Hammer) */
export const PixelHammerIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="3" y="2" width="9" height="4" fill="#6E7C85" />
    <rect x="4" y="3" width="5" height="2" fill="#B7C4CC" />
    <rect x="7" y="6" width="2" height="8" fill="#8A5A1B" />
    <rect x="6" y="12" width="4" height="2" fill="#5C3B14" />
  </svg>
);

/** ตำรา / เคล็ดวิชา (Book) */
export const PixelBookIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="3" width="12" height="10" fill="#1D2724" />
    <rect x="3" y="4" width="4" height="8" fill="#F4EAD2" />
    <rect x="9" y="4" width="4" height="8" fill="#E6D7B3" />
    <rect x="7" y="4" width="2" height="8" fill="#2C6B59" />
    <rect x="4" y="6" width="2" height="1" fill="#56655F" />
    <rect x="4" y="8" width="2" height="1" fill="#56655F" />
    <rect x="10" y="6" width="2" height="1" fill="#56655F" />
  </svg>
);

/** หมวกบัณฑิต / สอบจอหงวน (Scholar Cap) */
export const PixelGradCapIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="5" width="12" height="2" fill="#1D2724" />
    <rect x="4" y="3" width="8" height="2" fill="#2C6B59" />
    <rect x="4" y="7" width="8" height="4" fill="#1D2724" />
    <rect x="6" y="8" width="4" height="2" fill="#E2B45A" />
    <rect x="12" y="7" width="2" height="5" fill="#E2B45A" />
  </svg>
);

/** นำทาง / ออกเดินทาง (Navigation Arrow) */
export const PixelNavigationIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="10" y="2" width="3" height="3" fill="currentColor" />
    <rect x="7" y="4" width="5" height="3" fill="currentColor" />
    <rect x="3" y="6" width="8" height="3" fill="currentColor" />
    <rect x="6" y="9" width="4" height="3" fill="currentColor" />
    <rect x="8" y="11" width="2" height="3" fill="currentColor" />
  </svg>
);

/** เป้าหมาย (Target) */
export const PixelTargetIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="2" width="8" height="2" fill="#2C6B59" />
    <rect x="2" y="4" width="2" height="8" fill="#2C6B59" />
    <rect x="12" y="4" width="2" height="8" fill="#2C6B59" />
    <rect x="4" y="12" width="8" height="2" fill="#2C6B59" />
    <rect x="5" y="5" width="6" height="6" fill="#F6F9F6" />
    <rect x="7" y="7" width="2" height="2" fill="#C94A3A" />
  </svg>
);

/** หอสมบัติ / ร้านค้า (Store) */
export const PixelStoreIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="2" width="12" height="3" fill="#C94A3A" />
    <rect x="4" y="3" width="2" height="2" fill="#FBF8EE" />
    <rect x="8" y="3" width="2" height="2" fill="#FBF8EE" />
    <rect x="3" y="5" width="10" height="8" fill="#E6D7B3" />
    <rect x="6" y="8" width="4" height="5" fill="#8A5A1B" />
    <rect x="2" y="13" width="12" height="1" fill="#1D2724" />
  </svg>
);

/** ลูกศรขึ้น / เลื่อนขั้น (Up Arrow) */
export const PixelUpArrowIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="7" y="2" width="2" height="11" fill="currentColor" />
    <rect x="5" y="4" width="6" height="2" fill="currentColor" />
    <rect x="3" y="6" width="10" height="2" fill="currentColor" />
  </svg>
);

/** จับมือผูกมิตร (Handshake / Alliance) */
export const PixelHandshakeIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="6" width="4" height="5" fill="#2C6B59" />
    <rect x="10" y="6" width="4" height="5" fill="#8A5A1B" />
    <rect x="5" y="7" width="6" height="4" fill="#F5D2B8" />
    <rect x="7" y="8" width="2" height="2" fill="#E2B45A" />
  </svg>
);

/** โทรโข่งประกาศ (Megaphone) */
export const PixelMegaphoneIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="10" y="3" width="3" height="9" fill="#FFE07D" />
    <rect x="6" y="5" width="4" height="5" fill="#E2B45A" />
    <rect x="3" y="6" width="3" height="3" fill="#FFF7D6" />
    <rect x="5" y="10" width="2" height="3" fill="#8A5A1B" />
  </svg>
);

/** กล่องข้อความ / สนทนา (Chat Bubble) */
export const PixelChatIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="3" width="12" height="8" fill="currentColor" />
    <rect x="3" y="4" width="10" height="6" fill="#F6F9F6" />
    <rect x="4" y="11" width="3" height="2" fill="currentColor" />
    <rect x="5" y="6" width="2" height="2" fill="#2C6B59" />
    <rect x="9" y="6" width="2" height="2" fill="#2C6B59" />
  </svg>
);

/** กล่องของขวัญ (Gift) */
export const PixelGiftIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="2" width="3" height="2" fill="#E2B45A" />
    <rect x="9" y="2" width="3" height="2" fill="#E2B45A" />
    <rect x="2" y="4" width="12" height="3" fill="#C94A3A" />
    <rect x="3" y="7" width="10" height="7" fill="#A8352A" />
    <rect x="7" y="4" width="2" height="10" fill="#FFE07D" />
  </svg>
);

/** แชร์ (Share) */
export const PixelShareIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="10" y="2" width="4" height="4" fill="currentColor" />
    <rect x="2" y="6" width="4" height="4" fill="currentColor" />
    <rect x="10" y="10" width="4" height="4" fill="currentColor" />
    <rect x="6" y="5" width="4" height="2" fill="currentColor" />
    <rect x="6" y="9" width="4" height="2" fill="currentColor" />
  </svg>
);

/** ส่งข้อความ (Send Paper Plane) */
export const PixelSendIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="2" width="4" height="2" fill="currentColor" />
    <rect x="2" y="4" width="8" height="2" fill="currentColor" />
    <rect x="4" y="6" width="10" height="4" fill="currentColor" />
    <rect x="2" y="10" width="8" height="2" fill="currentColor" />
    <rect x="2" y="12" width="4" height="2" fill="currentColor" />
  </svg>
);

/** นาฬิกา (Clock) */
export const PixelClockIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="4" y="2" width="8" height="2" fill="currentColor" />
    <rect x="2" y="4" width="2" height="8" fill="currentColor" />
    <rect x="12" y="4" width="2" height="8" fill="currentColor" />
    <rect x="4" y="12" width="8" height="2" fill="currentColor" />
    <rect x="7" y="4" width="2" height="5" fill="currentColor" />
    <rect x="7" y="7" width="4" height="2" fill="currentColor" />
  </svg>
);

/** สังกัด / หอสำนัก (Tiered Pixel Pagoda) */
export const PixelPagodaIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="7" y="1" width="2" height="2" fill="#56655F" />
    <rect x="4" y="3" width="8" height="2" fill="#475550" />
    <rect x="3" y="4" width="10" height="1" fill="#2E3B36" />
    <rect x="5" y="5" width="6" height="2" fill="#DCE5DF" />
    <rect x="6" y="5" width="4" height="2" fill="#8B9992" />
    <rect x="2" y="7" width="12" height="2" fill="#475550" />
    <rect x="1" y="8" width="14" height="1" fill="#2E3B36" />
    <rect x="4" y="9" width="8" height="3" fill="#DCE5DF" />
    <rect x="7" y="10" width="2" height="2" fill="#2E3B36" />
    <rect x="2" y="12" width="12" height="2" fill="#7D8C85" />
    <rect x="1" y="14" width="14" height="1" fill="#2E3B36" />
  </svg>
);

/** ราชสำนัก / มงกุฎทอง 3 ยอด (Way of Xian Imperial Crown) */
export const PixelRoyalCrownIcon: React.FC<PixelIconProps> = ({ className }) => (
  <svg {...baseProps(className)}>
    <rect x="2" y="4" width="2" height="2" fill="#1D2724" />
    <rect x="7" y="3" width="2" height="2" fill="#1D2724" />
    <rect x="12" y="4" width="2" height="2" fill="#1D2724" />
    <rect x="2" y="5" width="12" height="8" fill="#1D2724" />
    <rect x="3" y="5" width="2" height="6" fill="#F2C94C" />
    <rect x="7" y="4" width="2" height="7" fill="#F2C94C" />
    <rect x="11" y="5" width="2" height="6" fill="#F2C94C" />
    <rect x="3" y="7" width="10" height="4" fill="#F2C94C" />
    <rect x="5" y="7" width="2" height="2" fill="#FFE885" />
    <rect x="9" y="7" width="2" height="2" fill="#FFE885" />
    <rect x="3" y="11" width="10" height="1" fill="#C4881C" />
  </svg>
);

/** ภาพอวตารพิกเซลบุคคลในราชสำนัก (Way of Xian Court Portraits) */
export const PixelCourtPortrait: React.FC<{
  variant:
    | 'emperor'
    | 'empress'
    | 'dowager'
    | 'prince'
    | 'noble_woman'
    | 'civil'
    | 'general'
    | 'consort'
    | 'eunuch'
    | 'guard'
    | 'maid'
    | 'advisor';
  className?: string;
}> = ({ variant, className = 'w-9 h-9' }) => {
  const palette: Record<
    typeof variant,
    { hat: string; hatTrim: string; hair: string; robe: string; robeTrim: string }
  > = {
    emperor: { hat: '#E5B43C', hatTrim: '#B87A14', hair: '#1E2421', robe: '#B3261E', robeTrim: '#F2C94C' },
    empress: { hat: '#E5B43C', hatTrim: '#D95B5B', hair: '#2A1D18', robe: '#9A2438', robeTrim: '#F4D272' },
    dowager: { hat: '#D9B14C', hatTrim: '#8E7B48', hair: '#7D868A', robe: '#5B4778', robeTrim: '#E2C675' },
    prince: { hat: '#2C2420', hatTrim: '#D8A63C', hair: '#2B1F1B', robe: '#8C5B2B', robeTrim: '#E8C56C' },
    noble_woman: { hat: '#C78A36', hatTrim: '#F0D078', hair: '#3B2820', robe: '#275E58', robeTrim: '#E0B95C' },
    civil: { hat: '#262C30', hatTrim: '#6B7780', hair: '#454C52', robe: '#3B5166', robeTrim: '#CBD5DF' },
    general: { hat: '#7F8B96', hatTrim: '#C9382E', hair: '#25282B', robe: '#525E69', robeTrim: '#D9A741' },
    consort: { hat: '#2B2336', hatTrim: '#D48EB8', hair: '#231D2B', robe: '#5C4678', robeTrim: '#E3C3E8' },
    eunuch: { hat: '#23282D', hatTrim: '#7D8890', hair: '#3A4046', robe: '#47594E', robeTrim: '#B5C2B8' },
    guard: { hat: '#8B96A1', hatTrim: '#C9382E', hair: '#2C3238', robe: '#5C6975', robeTrim: '#D6DEE6' },
    maid: { hat: '#3C2A24', hatTrim: '#E07A7A', hair: '#3C2A24', robe: '#4D7E6E', robeTrim: '#F0E4C8' },
    advisor: { hat: '#2C3D36', hatTrim: '#C49A45', hair: '#4E5659', robe: '#2E5B4E', robeTrim: '#E8D6A4' },
  };
  const p = palette[variant];
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`shrink-0 pixelated ${className}`} aria-hidden="true">
      {/* Hat / Crown / Hair ornament */}
      <rect x="4" y="1" width="8" height="3" fill={p.hat} />
      <rect x="6" y="1" width="4" height="1" fill={p.hatTrim} />
      {variant === 'civil' || variant === 'eunuch' ? (
        <>
          <rect x="1" y="3" width="3" height="1" fill={p.hat} />
          <rect x="12" y="3" width="3" height="1" fill={p.hat} />
        </>
      ) : null}
      {/* Hair & Face */}
      <rect x="4" y="4" width="8" height="6" fill={p.hair} />
      <rect x="5" y="5" width="6" height="5" fill="#F3D2B5" />
      {/* Eyes */}
      <rect x="6" y="7" width="1" height="1" fill="#1D2724" />
      <rect x="9" y="7" width="1" height="1" fill="#1D2724" />
      {/* Shoulders & Robe */}
      <rect x="3" y="10" width="10" height="5" fill="#1D2724" />
      <rect x="4" y="11" width="8" height="4" fill={p.robe} />
      <rect x="7" y="11" width="2" height="4" fill={p.robeTrim} />
    </svg>
  );
};



