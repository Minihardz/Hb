import React, { useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import {
  LogOut,
  Play,
  ScrollText,
  Settings,
  Sparkles,
  Ticket,
  UserPlus,
  Users,
} from 'lucide-react';
import { ADMIN_LEVEL_INFO } from '../data/lore';
import { CURRENT_GAME_VERSION, UPDATE_CHANGELOG } from '../data/updateChangelog';
import { getCharacterStatusLabel } from '../engine/gameEngine';
import { AdminLevel, CloudCharacterSlot } from '../types/game';
import { AdminRankBadge } from './AdminRankBadge';
import { FullscreenButton } from './FullscreenButton';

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
  onOpenSettings?: () => void;
}

/**
 * Live pixel-art twilight Xianxia sanctuary backdrop (360x204 crisp pixel buffer):
 * banded dusk sky, rising golden sun, cliffside Immortal Palace above cloud sea,
 * left cascading waterfall, right gliding crimson-gold dragon, and lone cultivator on bridge.
 */
const DuskSanctuaryCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 360;
    const H = 204;
    let raf = 0;
    let tick = 0;

    const stars = [
      [26, 14], [58, 22], [84, 10], [116, 26], [148, 12], [192, 16],
      [228, 9], [264, 24], [298, 14], [332, 20], [42, 36], [134, 34],
      [246, 36], [312, 33], [74, 44], [282, 42],
    ];

    const render = () => {
      tick += 1;
      ctx.imageSmoothingEnabled = false;

      // 1. Banded twilight plum-to-amber sunset sky
      const skyBands: Array<[number, number, string]> = [
        [0, 22, '#120b1a'],
        [22, 22, '#1e1129'],
        [44, 20, '#311a34'],
        [64, 18, '#4f273c'],
        [82, 18, '#773b47'],
        [100, 18, '#a7584c'],
        [118, 18, '#d48653'],
        [136, 22, '#eeb76c'],
        [158, 46, '#231622'],
      ];
      for (const [y, h, col] of skyBands) {
        ctx.fillStyle = col;
        ctx.fillRect(0, y, W, h);
      }

      // 2. Twinkling twilight stars in upper sky
      for (let i = 0; i < stars.length; i++) {
        const [sx, sy] = stars[i];
        const blink = Math.sin(tick * 0.05 + i * 1.9);
        ctx.fillStyle = blink > 0.35 ? '#fff2c4' : blink > -0.3 ? '#d8b7c4' : '#7b5b7a';
        ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
      }

      // 3. Radiant rising golden sunset sun behind the Immortal Palace
      const sunX = 180;
      const sunY = 90;
      const drawDisc = (cx: number, cy: number, r: number, color: string) => {
        ctx.fillStyle = color;
        for (let dy = -r; dy <= r; dy++) {
          const span = Math.floor(Math.sqrt(r * r - dy * dy));
          ctx.fillRect(cx - span, cy + dy, span * 2, 1);
        }
      };
      drawDisc(sunX, sunY, 34, 'rgba(246, 178, 92, 0.24)');
      drawDisc(sunX, sunY, 24, '#f6c370');
      drawDisc(sunX, sunY, 17, '#ffe7a6');
      drawDisc(sunX, sunY, 10, '#fff7da');

      // 4. Distant floating dusk cloud ribbons
      const drift1 = Math.floor((tick * 0.08) % W);
      const drawCloudBand = (x: number, y: number, w: number, h: number, main: string, shade: string) => {
        const wx = ((x % (W + w)) + (W + w)) % (W + w) - w;
        ctx.fillStyle = shade;
        ctx.fillRect(wx + 2, y + h - 2, w - 4, 3);
        ctx.fillStyle = main;
        ctx.fillRect(wx, y + 2, w, h - 3);
        ctx.fillRect(wx + 6, y, Math.max(8, w - 14), 3);
      };
      drawCloudBand(26 + drift1 * 0.5, 42, 52, 7, '#8f5a60', '#5b3444');
      drawCloudBand(224 + drift1 * 0.4, 38, 64, 8, '#986062', '#613747');
      drawCloudBand(108 - drift1 * 0.3, 62, 44, 6, '#bd7962', '#7a454d');

      // 5. Distant misty mountain spires left & right of sun
      const drawPeak = (x0: number, baseW: number, peakH: number, color: string) => {
        ctx.fillStyle = color;
        for (let row = 0; row < peakH; row++) {
          const half = Math.max(1, Math.floor((row / peakH) * (baseW / 2)));
          ctx.fillRect(x0 - half, 122 - peakH + row, half * 2, 1);
        }
      };
      drawPeak(96, 78, 46, '#532c3d');
      drawPeak(264, 84, 52, '#532c3d');
      drawPeak(140, 60, 32, '#3d2031');
      drawPeak(224, 64, 34, '#3d2031');

      // 6. Central Immortal Cliffside Pagoda Sanctuary with upturned Chinese eaves
      const px = 180;
      const py = 78;
      // Sanctuary rocky cliff plinth
      ctx.fillStyle = '#241322';
      ctx.fillRect(px - 28, py + 23, 56, 20);
      ctx.fillRect(px - 38, py + 30, 76, 16);
      // Side palace pavilions + upturned eaves
      ctx.fillStyle = '#190d19';
      ctx.fillRect(px - 32, py + 15, 14, 9);
      ctx.fillRect(px + 18, py + 15, 14, 9);
      ctx.fillRect(px - 36, py + 13, 22, 3);
      ctx.fillRect(px + 14, py + 13, 22, 3);
      ctx.fillRect(px - 38, py + 11, 3, 2);
      ctx.fillRect(px + 35, py + 11, 3, 2);
      // Main 3-tier sanctuary tower silhouette with sweeping upturned roof tips
      ctx.fillRect(px - 14, py + 7, 28, 17);
      ctx.fillRect(px - 23, py + 7, 46, 3);
      ctx.fillRect(px - 26, py + 5, 4, 2);
      ctx.fillRect(px + 22, py + 5, 4, 2);
      ctx.fillRect(px - 18, py + 5, 36, 2);

      ctx.fillRect(px - 10, py - 2, 20, 8);
      ctx.fillRect(px - 17, py - 2, 34, 3);
      ctx.fillRect(px - 20, py - 4, 4, 2);
      ctx.fillRect(px + 16, py - 4, 4, 2);
      ctx.fillRect(px - 13, py - 4, 26, 2);

      ctx.fillRect(px - 6, py - 10, 12, 6);
      ctx.fillRect(px - 11, py - 10, 22, 2);
      ctx.fillRect(px - 13, py - 12, 3, 2);
      ctx.fillRect(px + 10, py - 12, 3, 2);
      ctx.fillRect(px - 5, py - 12, 10, 2);
      ctx.fillStyle = '#f5ce74';
      ctx.fillRect(px - 1, py - 18, 2, 6); // golden spire finial
      // Warm glowing sanctuary windows & hanging lanterns
      ctx.fillStyle = '#ffd97d';
      ctx.fillRect(px - 3, py + 15, 6, 7);
      ctx.fillRect(px - 10, py + 16, 3, 4);
      ctx.fillRect(px + 7, py + 16, 3, 4);
      ctx.fillRect(px - 26, py + 18, 3, 3);
      ctx.fillRect(px + 23, py + 18, 3, 3);
      ctx.fillRect(px - 2, py + 1, 4, 3);
      ctx.fillStyle = '#ff9852';
      ctx.fillRect(px - 23, py + 10, 1, 2);
      ctx.fillRect(px + 22, py + 10, 1, 2);

      // 7. Animated Gliding Eastern Crimson-Gold Dragon across right dusk sky!
      const dragPhase = tick * 0.045;
      const dragBaseX = 242 + Math.sin(tick * 0.012) * 16;
      const dragBaseY = 58 + Math.cos(tick * 0.018) * 5;
      for (let s = 22; s >= 0; s--) {
        const u = s / 22;
        const sx = Math.round(dragBaseX + u * 50);
        const sy = Math.round(dragBaseY + Math.sin(dragPhase - u * 4.8) * (4.5 + u * 3));
        const r = s < 3 ? 3 : s < 14 ? 2 : 1;
        // Golden belly highlight + crimson scales
        ctx.fillStyle = s % 3 === 0 ? '#f5be58' : '#b8252a';
        ctx.fillRect(sx - r, sy - r, r * 2 + 1, r * 2);
        if (s > 2 && s < 16 && s % 4 === 0) {
          ctx.fillStyle = '#ffdf85';
          ctx.fillRect(sx, sy - r - 1, 2, 1); // dorsal ridge fin
        }
        if (s === 0) {
          // Dragon snout, antlers, glowing eye & flowing whisker
          ctx.fillStyle = '#d42c2c';
          ctx.fillRect(sx - 5, sy - 2, 4, 4);
          ctx.fillStyle = '#ffe08a';
          ctx.fillRect(sx - 3, sy - 5, 2, 3); // antler
          ctx.fillRect(sx - 1, sy - 5, 2, 2);
          ctx.fillRect(sx - 7, sy + 1, 3, 1); // whisker
          ctx.fillStyle = '#fff9d6';
          ctx.fillRect(sx - 4, sy - 1, 1, 1); // luminous eye
        }
      }

      // 8. Billowing Cloud Sea beneath the Palace
      const seaShift = Math.floor(tick * 0.14);
      for (let i = 0; i < 16; i++) {
        const cx = ((i * 30 - seaShift) % (W + 44) + (W + 44)) % (W + 44) - 22;
        const cy = 114 + (i % 3) * 3;
        ctx.fillStyle = '#d79e72';
        ctx.fillRect(cx, cy, 34, 9);
        ctx.fillStyle = '#f2caa0';
        ctx.fillRect(cx + 4, cy - 2, 22, 4);
      }
      ctx.fillStyle = '#99645d';
      ctx.fillRect(0, 123, W, 12);
      ctx.fillStyle = '#5c3641';
      ctx.fillRect(0, 132, W, 22);

      // 9. Towering Dark Framing Cliff Pillars Left & Right + Pine Branches + Cascading Waterfall
      ctx.fillStyle = '#180f18';
      ctx.fillRect(0, 44, 34, 160);
      ctx.fillRect(34, 64, 22, 140);
      ctx.fillRect(56, 92, 14, 112);
      // Twisted cliff pine silhouettes left
      ctx.fillStyle = '#100911';
      ctx.fillRect(30, 58, 34, 3);
      ctx.fillRect(38, 54, 24, 4);
      ctx.fillRect(46, 51, 12, 3);
      ctx.fillRect(52, 86, 22, 3);
      ctx.fillRect(56, 83, 14, 3);
      // Shimmering pixel waterfall cascading down left cliff
      ctx.fillStyle = '#a8c6df';
      ctx.fillRect(41, 76, 8, 72);
      ctx.fillStyle = '#d8ecfc';
      ctx.fillRect(43, 76, 4, 72);
      ctx.fillStyle = '#f5fbff';
      for (let f = 0; f < 10; f++) {
        const fy = 76 + ((f * 7 + Math.floor(tick * 0.9)) % 70);
        ctx.fillRect(42 + (f % 3) * 2, fy, 2, 5);
      }
      // Waterfall mist splash
      const mistBob = Math.round(Math.sin(tick * 0.1) * 1);
      ctx.fillStyle = '#e8d0c2';
      ctx.fillRect(35, 144 + mistBob, 20, 5);
      ctx.fillRect(38, 141, 14, 3);
      ctx.fillStyle = '#f6e7dc';
      ctx.fillRect(40, 142 - mistBob, 8, 2);

      // Right craggy cliff wall & ancient pine
      ctx.fillStyle = '#180f18';
      ctx.fillRect(W - 36, 40, 36, 164);
      ctx.fillRect(W - 58, 70, 22, 134);
      ctx.fillRect(W - 70, 100, 12, 104);
      ctx.fillStyle = '#100911';
      ctx.fillRect(W - 66, 62, 34, 3);
      ctx.fillRect(W - 60, 58, 24, 4);
      ctx.fillRect(W - 54, 55, 12, 3);
      ctx.fillRect(W - 76, 94, 20, 3);

      // 10. Foreground Carved Stone Sky-Bridge Leading Toward the Palace (Visible ABOVE the CTA!)
      for (let y = 128; y < H; y++) {
        const progress = (y - 128) / (H - 128);
        const halfW = Math.floor(14 + progress * 76);
        ctx.fillStyle = y % 5 === 0 ? '#191015' : '#2f2025';
        ctx.fillRect(180 - halfW, y, halfW * 2, 1);
        // Illuminated antique stone bridge rails & warm sunset rim
        ctx.fillStyle = '#574042';
        ctx.fillRect(180 - halfW - 3, y - 3, 3, 4);
        ctx.fillRect(180 + halfW, y - 3, 3, 4);
        if (y % 12 === 0 && y < 164) {
          // Stone bridge lantern posts glowing gently
          ctx.fillStyle = '#ffd573';
          ctx.fillRect(180 - halfW - 2, y - 6, 2, 2);
          ctx.fillRect(180 + halfW + 1, y - 6, 2, 2);
        }
      }
      // Dark vignette ground flanks
      ctx.fillStyle = '#120b10';
      ctx.fillRect(0, 152, 98, 52);
      ctx.fillRect(262, 152, 98, 52);

      // 11. Lone Cultivator Standing Heroically on the Stone Bridge (Clear Vista ABOVE CTA!)
      const cx = 180;
      const cy = 144;
      const capeSway = Math.round(Math.sin(tick * 0.08) * 1.6);
      // Ground shadow on bridge
      ctx.fillStyle = 'rgba(10, 6, 10, 0.55)';
      ctx.fillRect(cx - 7, cy + 1, 14, 2);
      // Boots & robe hem
      ctx.fillStyle = '#0c080c';
      ctx.fillRect(cx - 4, cy - 2, 3, 4);
      ctx.fillRect(cx + 1, cy - 2, 3, 4);
      // Flowing dark-indigo cultivator robe + fluttering cloak
      ctx.fillStyle = '#171426';
      ctx.fillRect(cx - 6, cy - 14, 12, 13);
      ctx.fillRect(cx - 8 + capeSway, cy - 10, 15, 9);
      ctx.fillStyle = '#25213c';
      ctx.fillRect(cx - 4, cy - 14, 8, 9);
      // Crimson silk waist sash fluttering in dusk wind
      ctx.fillStyle = '#c42b2b';
      ctx.fillRect(cx - 5, cy - 11, 10, 2);
      ctx.fillRect(cx + 4 + capeSway, cy - 10, 2, 6);
      ctx.fillRect(cx + 5 + capeSway, cy - 6, 2, 3);
      // Jian sword slung diagonally across back (gold pommel + steel scabbard)
      ctx.fillStyle = '#e6be63';
      ctx.fillRect(cx + 5, cy - 21, 2, 4);
      ctx.fillRect(cx + 4, cy - 18, 4, 1);
      ctx.fillStyle = '#7e97b2';
      ctx.fillRect(cx - 8, cy - 9, 2, 6);
      // Head, topknot & gold hairpin crown
      ctx.fillStyle = '#110d17';
      ctx.fillRect(cx - 4, cy - 22, 8, 8);
      ctx.fillRect(cx - 2, cy - 25, 4, 3);
      ctx.fillStyle = '#f0ca6b';
      ctx.fillRect(cx - 2, cy - 23, 4, 1);
      // Warm sunset rim-light highlighting cultivator silhouette against dark palace
      ctx.fillStyle = 'rgba(255, 224, 152, 0.72)';
      ctx.fillRect(cx - 5, cy - 15, 10, 1);
      ctx.fillRect(cx - 3, cy - 22, 6, 1);

      // Soft dusk spirit embers drifting upward
      for (let e = 0; e < 14; e++) {
        const ex = ((e * 33 + Math.sin(tick * 0.03 + e) * 10) % W + W) % W;
        const ey = H - ((tick * 0.28 + e * 19) % (H - 30));
        ctx.fillStyle = e % 2 === 0 ? 'rgba(255, 226, 150, 0.72)' : 'rgba(244, 144, 104, 0.58)';
        ctx.fillRect(Math.round(ex), Math.round(ey), 1, 1);
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={204}
      className="pixelated pointer-events-none absolute inset-0 w-full h-full object-cover"
      aria-hidden="true"
    />
  );
};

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
  onOpenSettings,
}) => {
  const latestUpdate = UPDATE_CHANGELOG[0];
  const latestSlot = slots.length > 0 ? slots[0] : null;
  const latestStatus = latestSlot
    ? latestSlot.saveData
      ? getCharacterStatusLabel(latestSlot.saveData)
      : latestSlot.realmName || 'ชาวบ้านธรรมดา'
    : '';
  const roleBadge = adminLevel >= 1 ? ADMIN_LEVEL_INFO[adminLevel]?.badge : '';

  return (
    <div
      data-testid="xian-start-screen"
      className="min-h-screen relative overflow-hidden flex flex-col justify-between bg-[#140c14] text-[#f4ebd9] select-none"
    >
      {/* Full-Bleed Animated Pixel Dusk Sanctuary Backdrop */}
      <DuskSanctuaryCanvas />

      {/* Subtle atmospheric top/bottom vignette for crisp text readability */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16, 9, 18, 0.52) 0%, rgba(16, 9, 18, 0.08) 38%, rgba(14, 9, 12, 0.24) 68%, rgba(12, 8, 9, 0.84) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Top Corner Utility Row */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-5 pt-3.5 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {firebaseUser ? (
            <div className="xian-chip min-h-[34px] px-3 text-xs font-semibold inline-flex items-center gap-2">
              <span className="w-2 h-2 rotate-45 bg-[#58d6a8] shrink-0" />
              <span className="truncate max-w-[175px]">
                {firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'ผู้ฝึกตน'}
              </span>
              {roleBadge && <AdminRankBadge level={adminLevel} label={roleBadge} size="xs" />}
            </div>
          ) : (
            <div className="xian-chip min-h-[34px] px-3 text-xs font-semibold inline-flex items-center gap-2 text-[#d8c7ab]">
              <span className="w-2 h-2 rotate-45 bg-[#e2bc6b] shrink-0" />
              <span>ทวีปดาราคราม · คลาวด์เซฟ</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenUpdates}
            className="xian-chip min-h-[34px] px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ScrollText className="w-3.5 h-3.5 text-[#e2bc6b]" />
            <span>v{CURRENT_GAME_VERSION}</span>
          </button>
          <FullscreenButton variant="lacquer" />
        </div>
      </header>

      {/* Upper-Center Ornate Title & Lower-Center Clean Action Stack */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-between px-4 pt-5 pb-4 sm:pt-7 sm:pb-6">
        {/* Carved Gold Title Block + Original Azure Star Jade-Gold Crest */}
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 mb-1">
            <span className="h-[1px] w-8 bg-gradient-to-r from-transparent to-[#e5bf68]" />
            <span className="px-2 py-0.5 rounded-[2px] bg-[#13353e]/90 border border-[#6ad6cf]/70 font-xian text-[10px] sm:text-[11px] font-bold tracking-[0.2em] text-[#b4fff9] shadow-sm">
              ✦ ทวีปดาราคราม ✦
            </span>
            <span className="h-[1px] w-8 bg-gradient-to-l from-transparent to-[#e5bf68]" />
          </div>

          <h1
            className="font-xian font-bold text-4xl sm:text-5xl md:text-[3.5rem] leading-tight tracking-wide text-[#fbe5a8]"
            style={{
              textShadow:
                '0 2px 0 #381808, 0 4px 0 #160908, 2px 0 0 #240f08, -2px 0 0 #240f08, 0 10px 26px rgba(0, 0, 0, 0.72)',
            }}
          >
            วิถีเซียนดาราคราม
          </h1>

          {/* Original Dark-Jade & Gold Subtitle Plaque */}
          <div
            className="mt-2 px-6 sm:px-9 py-1.5 border-y border-[#d9b25f]/85 shadow-[0_4px_16px_rgba(0,0,0,0.45)]"
            style={{
              background:
                'linear-gradient(90deg, rgba(16,42,50,0) 0%, rgba(16,45,54,0.88) 18%, rgba(20,56,66,0.92) 50%, rgba(16,45,54,0.88) 82%, rgba(16,42,50,0) 100%)',
            }}
          >
            <span className="font-xian text-xs sm:text-sm font-semibold tracking-[0.14em] text-[#e8fbf9]">
              ตำนานชะตาผู้ฝึกตน · จากสามัญชนสู่เซียนอมตะ
            </span>
          </div>
        </div>

        {/* Lower-Center Menu Stack (leaves dusk bridge & cultivator clearly visible!) */}
        <div className="w-full max-w-[540px] mt-auto pt-24 sm:pt-32 space-y-2.5">
          {authError && (
            <div className="p-3 rounded-[3px] border border-[#e07a68] bg-[#381312]/92 text-[#ffd8d0] text-xs text-left">
              {authError}
            </div>
          )}

          {!authReady && !firebaseUser ? (
            <div className="xian-card py-5 px-4 flex items-center justify-center gap-2.5 text-sm text-[#e8d9be]">
              <Sparkles className="w-4 h-4 text-[#e2bc6b] animate-pulse" />
              <span className="font-xian">กำลังตรวจสอบบัญชีผู้ฝึกตน...</span>
            </div>
          ) : !firebaseUser ? (
            <>
              <button
                type="button"
                disabled={authBusy}
                onClick={onGoogleSignIn}
                className="xian-btn-crimson w-full min-h-[54px] px-5 font-xian text-base sm:text-lg font-bold flex items-center justify-center gap-3 cursor-pointer"
              >
                {!authBusy && (
                  <svg
                    className="w-5 h-5 shrink-0 bg-white rounded-full p-0.5"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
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
                <span>{authBusy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ Google เพื่อเริ่มชีวิตใหม่'}</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={onOpenUpdates}
                  className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ScrollText className="w-3.5 h-3.5 text-[#e2bc6b]" />
                  <span>อัปเดตล่าสุด</span>
                </button>
                <FullscreenButton variant="tile" testId="fullscreen-tile-btn" />
                {onOpenSettings ? (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#e2bc6b]" />
                    <span>ตั้งค่าเกม</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenUpdates}
                    className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#e2bc6b]" />
                    <span>v{CURRENT_GAME_VERSION}</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Primary Crimson Action */}
              {latestSlot ? (
                <button
                  type="button"
                  disabled={slotsLoading}
                  onClick={() => onContinueLatest(latestSlot)}
                  className="xian-btn-crimson w-full min-h-[58px] px-5 py-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                >
                  <span className="font-xian text-lg font-bold inline-flex items-center gap-2">
                    <Play className="w-4 h-4 fill-current" />
                    เล่นต่อ · {latestSlot.characterName}
                  </span>
                  <span className="text-[11px] text-[#ffe6b0] font-normal">
                    {latestStatus} · อายุ {latestSlot.ageYears} ปี
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartCharacterCreator}
                  className="xian-btn-crimson w-full min-h-[56px] px-5 font-xian text-lg font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <UserPlus className="w-5 h-5" />
                  <span>เริ่มต้นชีวิตใหม่ · สร้างตัวละคร</span>
                </button>
              )}

              {/* Way of Xian 3×2 Dark Lacquer Menu Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={onStartCharacterCreator}
                  className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
                  <span className="truncate">สร้างตัวละคร ({slots.length}/3)</span>
                </button>

                {onOpenSettings ? (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
                    <span>ตั้งค่าเกม</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenUpdates}
                    className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ScrollText className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
                    <span>อัปเดตล่าสุด</span>
                  </button>
                )}

                {onOpenTickets ? (
                  <button
                    type="button"
                    onClick={onOpenTickets}
                    className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
                    <span>รายงาน / ตั๋ว</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenUpdates}
                    className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ScrollText className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
                    <span>บันทึกอัปเดต</span>
                  </button>
                )}

                <FullscreenButton variant="tile" testId="fullscreen-tile-btn" />

                <button
                  type="button"
                  onClick={onOpenUpdates}
                  className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ScrollText className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
                  <span className="truncate">แพตช์ v{CURRENT_GAME_VERSION}</span>
                </button>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 text-[#f2b8ad] hover:text-[#ffd6ce] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Bottom Compact Advisory & Patch Footer */}
      <footer className="relative z-10 text-center px-4 pb-3.5 pt-1 space-y-1 text-[11px] text-[#baa997]">
        {latestUpdate && (
          <button
            type="button"
            onClick={onOpenUpdates}
            className="text-[#e6c989] hover:text-[#fff1c7] underline-offset-4 hover:underline cursor-pointer"
          >
            อัปเดตล่าสุด ({latestUpdate.date}): {latestUpdate.title}
          </button>
        )}
        <p className="text-[10px] text-[#9e8e7e]">
          ชะตาชีวิตในยุทธภพไร้ปราณี การทะลวงขั้นหรือฝึกวิชามารอาจนำพาความตายได้ทุกเมื่อ · ซิงก์คลาวด์อัตโนมัติ
        </p>
      </footer>
    </div>
  );
};
