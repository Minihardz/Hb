import React from 'react';
import { User } from 'firebase/auth';
import {
  PixelAlertIcon,
  PixelLoaderIcon,
  PixelLogoutIcon,
  PixelPlayIcon,
  PixelScrollIcon,
  PixelTicketIcon,
  PixelUserPlusIcon,
  PixelUsersIcon,
} from './PixelIcons';
import { ADMIN_LEVEL_INFO } from '../data/lore';
import { CURRENT_GAME_VERSION, UPDATE_CHANGELOG } from '../data/updateChangelog';
import { getCharacterStatusLabel } from '../engine/gameEngine';
import { AdminLevel, CloudCharacterSlot } from '../types/game';
import { getAdminRankVisualStyle } from '../utils/titleStyles';
import { AdminRankBadge } from './AdminRankBadge';

interface StartScreenProps {
  authReady: boolean;
  firebaseUser: User | null;
  authError: string | null;
  authBusy: boolean;
  adminLevel: AdminLevel;
  slots: CloudCharacterSlot[];
  slotsLoading: boolean;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onStartCharacterCreator: () => void;
  onContinueLatest: (slot: CloudCharacterSlot) => void;
  onOpenUpdates: () => void;
  onOpenTickets?: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  authReady,
  firebaseUser,
  authError,
  authBusy,
  adminLevel,
  slots,
  slotsLoading,
  onGoogleSignIn,
  onSignOut,
  onStartCharacterCreator,
  onContinueLatest,
  onOpenUpdates,
  onOpenTickets,
}) => {
  const latestUpdate = UPDATE_CHANGELOG[0];
  const latestSlot = slots.length > 0 ? slots[0] : null;
  const latestStatus = latestSlot
    ? latestSlot.saveData
      ? getCharacterStatusLabel(latestSlot.saveData)
      : latestSlot.realmName || 'ชาวบ้านธรรมดา'
    : '';
  const roleBadge = adminLevel >= 1 ? ADMIN_LEVEL_INFO[adminLevel]?.badge : '';
  const roleBadgeStyle = getAdminRankVisualStyle(adminLevel);

  return (
    <div
      className="min-h-screen relative overflow-hidden flex flex-col justify-between text-[#f1e9d2] select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 34%, rgba(36, 134, 108, 0.22) 0%, rgba(10, 31, 26, 0.08) 45%, rgba(4, 13, 11, 0) 72%), linear-gradient(180deg, #05120f 0%, #0a2019 34%, #102e25 68%, #153c31 100%)',
      }}
    >
      {/* Atmospheric Night-Jade Sky, Moon, Twinkling Stars, Fireflies & Pixel Mountain Silhouette */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Moon */}
        <div
          className="absolute top-[9%] right-[11%] sm:right-[17%] w-20 h-20 sm:w-28 sm:h-28 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 38% 38%, #fff8df 0%, #edd596 52%, rgba(236,214,155,0.22) 72%, rgba(236,214,155,0) 100%)',
            boxShadow: '0 0 56px rgba(232, 206, 138, 0.28)',
          }}
        />
        {/* Animated Twinkling Stars */}
        {[
          { top: '10%', left: '14%', size: 2, delay: '0s', gold: false },
          { top: '16%', left: '28%', size: 3, delay: '0.7s', gold: true },
          { top: '8%', left: '48%', size: 2, delay: '1.3s', gold: false },
          { top: '21%', left: '63%', size: 2, delay: '0.4s', gold: false },
          { top: '14%', left: '88%', size: 3, delay: '1.6s', gold: true },
          { top: '29%', left: '10%', size: 2, delay: '0.9s', gold: false },
          { top: '25%', left: '41%', size: 2, delay: '1.9s', gold: true },
          { top: '34%', left: '82%', size: 2, delay: '0.3s', gold: false },
          { top: '18%', left: '74%', size: 2, delay: '1.1s', gold: false },
        ].map((st, idx) => (
          <span
            key={idx}
            className="loader-star-twinkle absolute rounded-full"
            style={{
              top: st.top,
              left: st.left,
              width: `${st.size}px`,
              height: `${st.size}px`,
              backgroundColor: st.gold ? '#f3d589' : '#c6f5e7',
              boxShadow: st.gold
                ? '0 0 7px rgba(243, 213, 137, 0.7)'
                : '0 0 6px rgba(122, 232, 200, 0.55)',
              animationDelay: st.delay,
            }}
          />
        ))}

        {/* Rising Jade Spirit Fireflies */}
        {[
          { bottom: '18%', left: '15%', delay: '0s' },
          { bottom: '24%', left: '31%', delay: '1.4s' },
          { bottom: '19%', left: '68%', delay: '0.8s' },
          { bottom: '26%', left: '85%', delay: '2.2s' },
        ].map((fly, idx) => (
          <span
            key={idx}
            className="loader-firefly absolute w-1.5 h-1.5 rounded-full bg-[#7be8c9]"
            style={{
              bottom: fly.bottom,
              left: fly.left,
              boxShadow: '0 0 10px rgba(95, 228, 190, 0.75)',
              animationDelay: fly.delay,
            }}
          />
        ))}

        {/* Layered Mountain Peaks & Distant Pagoda Horizon */}
        <svg
          viewBox="0 0 1200 320"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 right-0 w-full h-[36vh] min-h-[210px]"
        >
          <path
            d="M0,320 L0,195 L130,130 L265,185 L410,108 L545,176 L690,115 L830,180 L980,98 L1110,165 L1200,132 L1200,320 Z"
            fill="#0c261f"
          />
          <path
            d="M0,320 L0,235 L165,182 L310,224 L480,162 L630,220 L790,158 L950,222 L1090,175 L1200,210 L1200,320 Z"
            fill="#081a15"
          />
          {/* Pavilion Silhouette on Center-Left Peak */}
          <g transform="translate(466, 126)" fill="#081a15">
            <rect x="8" y="16" width="16" height="22" />
            <polygon points="1,16 31,16 16,6" />
            <polygon points="4,8 28,8 16,0" />
            <rect x="15" y="-5" width="2" height="5" fill="#e2b45a" />
            <rect x="14" y="22" width="4" height="6" fill="#ffe08a" opacity="0.88" />
          </g>
          {/* Low Jade Mist */}
          <path
            d="M0,320 L0,268 Q220,248 440,268 T880,264 T1200,270 L1200,320 Z"
            fill="#05110e"
            opacity="0.92"
          />
        </svg>

        {/* Soft Drifting Valley Mist */}
        <div
          className="loader-mist-drift absolute bottom-[7%] left-[-8%] right-[-8%] h-24 rounded-full opacity-35 blur-2xl"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(74, 198, 166, 0.25) 35%, rgba(226, 191, 116, 0.16) 65%, transparent 100%)',
          }}
        />
      </div>

      {/* Top Utility Row */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-4 pt-4 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {firebaseUser ? (
            <>
              <div className="wox-plaque px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-2">
                <span className="truncate max-w-[180px]">
                  {firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'ผู้ฝึกตน'}
                </span>
                {roleBadge && (
                  <AdminRankBadge level={adminLevel} label={roleBadge} size="xs" />
                )}
              </div>
              {onOpenTickets && (
                <button
                  type="button"
                  onClick={onOpenTickets}
                  className="wox-plaque px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PixelTicketIcon className="w-3.5 h-3.5" />
                  <span>รายงาน / ตั๋ว</span>
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="wox-plaque px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelLogoutIcon className="w-3.5 h-3.5" />
                <span>ออกจากระบบ</span>
              </button>
            </>
          ) : (
            <div className="wox-plaque px-3 py-1.5 text-xs font-semibold text-[#d7c6a0]">
              ยังไม่ได้เชื่อมต่อบัญชีคลาวด์
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenUpdates}
            className="wox-plaque px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PixelScrollIcon className="w-3.5 h-3.5" />
            <span>เวอร์ชัน {CURRENT_GAME_VERSION}</span>
          </button>
        </div>
      </header>

      {/* Center Start Screen Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-8">
        <div className="w-full max-w-md rounded-[8px] bg-[#061812]/62 backdrop-blur-[3px] border border-[#e2b45a]/30 shadow-[0_20px_54px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,235,180,0.14)] px-5 py-6 sm:px-7 sm:py-7 flex flex-col items-center text-center space-y-5">
          {/* Azure Star Emblem & Carved Title Block */}
          <div className="space-y-2.5 w-full">
            <div className="flex items-center justify-center gap-2.5 text-[11px] font-semibold tracking-[0.2em] text-[#e6be6a]">
              <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#e2b45a]/75" />
              <svg viewBox="0 0 20 20" className="w-4 h-4 text-[#7be8c9] shrink-0" aria-hidden="true">
                <path
                  d="M10 1L12.2 7.8L19 10L12.2 12.2L10 19L7.8 12.2L1 10L7.8 7.8L10 1Z"
                  fill="currentColor"
                />
                <circle cx="10" cy="10" r="2.2" fill="#ffe69c" />
              </svg>
              <span>ตำนานยุทธภพสี่ก้าว</span>
              <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#e2b45a]/75" />
            </div>
            <h1
              className="font-display text-4xl sm:text-5xl font-bold text-[#fff6da] tracking-tight text-balance"
              style={{
                textShadow:
                  '0 3px 0 #07120e, 2px 0 0 #07120e, -2px 0 0 #07120e, 0 -1px 0 #07120e, 0 8px 22px rgba(0, 0, 0, 0.45)',
              }}
            >
              วิถีเซียนดาราคราม
            </h1>
            <p className="text-sm text-[#cde2d9] leading-relaxed max-w-sm mx-auto">
              จำลองชีวิตผู้ฝึกตนตั้งแต่ถือกำเนิด ท่องยุทธภพ ก่อสร้างรากฐาน สู่ขอบเขตย่ำสวรรค์ทั้ง ๖๖ ขั้น
            </p>
          </div>

          {/* Cinnabar Warning Rule */}
          <p className="w-full text-left text-xs text-[#dfd3b8] border-l-4 border-[#c94a3a] rounded-r-[4px] pl-3 pr-2.5 py-2 bg-[#0a1c16]/80 border-y border-r border-[#e2b45a]/15">
            ชะตาชีวิตในยุทธภพไร้ปราณี การทะลวงขั้นวิบากสวรรค์หรือฝึกวิชามารอาจนำพาความตายได้ทุกเมื่อ
          </p>

          {authError && (
            <div className="w-full p-3 rounded-[4px] border border-[#e07a68] bg-[#3a1614]/90 text-[#ffd8d0] text-xs text-left flex items-start gap-2">
              <PixelAlertIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {/* Action Plaques */}
          {!authReady && !firebaseUser ? (
            <div className="py-6 flex flex-col items-center gap-2 text-sm text-[#c7dbd2]">
              <PixelLoaderIcon className="w-6 h-6 text-[#e2b45a]" />
              <span>กำลังตรวจสอบสถานะบัญชีผู้ฝึกตน...</span>
            </div>
          ) : !firebaseUser ? (
            <div className="w-full space-y-3 pt-1">
              <button
                type="button"
                disabled={authBusy}
                onClick={onGoogleSignIn}
                className="wox-plaque-primary w-full min-h-[56px] px-5 text-base font-bold flex items-center justify-center gap-3 cursor-pointer"
              >
                {authBusy ? (
                  <PixelLoaderIcon className="w-5 h-5 text-[#fff2c8]" />
                ) : (
                  <svg className="w-5 h-5 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>{authBusy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ Google เพื่อเริ่มเกม'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenUpdates}
                className="wox-plaque w-full min-h-[46px] px-4 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <PixelScrollIcon className="w-4 h-4" />
                <span>ดูบันทึกอัปเดตล่าสุด (v{CURRENT_GAME_VERSION})</span>
              </button>
            </div>
          ) : (
            <div className="w-full space-y-3 pt-1">
              {latestSlot ? (
                <>
                  <button
                    type="button"
                    disabled={slotsLoading}
                    onClick={() => onContinueLatest(latestSlot)}
                    className="wox-plaque-primary w-full min-h-[58px] px-5 py-2.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <span className="text-lg font-bold inline-flex items-center gap-2">
                      <PixelPlayIcon className="w-4 h-4" />
                      เล่นต่อ: {latestSlot.characterName}
                    </span>
                    <span className="text-xs text-[#ffe3a8]/90 font-normal">
                      {latestStatus} · อายุ {latestSlot.ageYears} ปี
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onStartCharacterCreator}
                    className="wox-plaque w-full min-h-[48px] px-4 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <PixelUsersIcon className="w-4 h-4" />
                    <span>หน้าสร้างตัวละคร / เลือกช่องเซฟ ({slots.length}/3)</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onStartCharacterCreator}
                  className="wox-plaque-primary w-full min-h-[58px] px-5 text-lg font-bold flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <PixelUserPlusIcon className="w-5 h-5" />
                  <span>เริ่มเกม · สร้างตัวละครใหม่</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenUpdates}
                className="wox-plaque w-full min-h-[46px] px-4 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <PixelScrollIcon className="w-4 h-4" />
                <span>บันทึกอัปเดตล่าสุด · v{CURRENT_GAME_VERSION}</span>
              </button>
            </div>
          )}

          {/* Latest Patch Quick Line */}
          {latestUpdate && (
            <button
              type="button"
              onClick={onOpenUpdates}
              className="text-xs text-[#b5cfc4] hover:text-[#ffe8a6] underline-offset-4 hover:underline transition-colors cursor-pointer"
            >
              อัปเดตล่าสุด ({latestUpdate.date}): {latestUpdate.title}
            </button>
          )}
        </div>
      </main>

      <footer className="relative z-10 text-center px-4 pb-4 text-[11px] text-[#9eb8ad]">
        ซิงก์ข้อมูลตัวละครคลาวด์อัตโนมัติ · เวอร์ชัน {CURRENT_GAME_VERSION}
      </footer>
    </div>
  );
};
