import React, { useEffect, useState } from 'react';
import { FullscreenButton } from './FullscreenButton';

interface LoadingScreenProps {
  mode?: 'boot' | 'entering';
  subtitle?: string;
  targetName?: string;
  progress?: number;
  statusText?: string;
  detailText?: string;
}

const LOADING_MESSAGES_BOOT = [
  'กำลังโหลด...',
  'กำลังปลุกปราณฟ้าดินและเชื่อมทวีป...',
  'กำลังจัดเตรียมหอคัมภีร์และฉากยุทธภพ...',
];

const LOADING_MESSAGES_ENTER = [
  'กำลังเปิดประตูสู่เส้นทางเซียน...',
  'กำลังหล่อหลอมชีพจรและชะตาชีวิต...',
  'กำลังก้าวเข้าสู่ยุทธภพดาราคราม...',
];

const SKY_BANDS = [
  '#0a1328',
  '#111f3f',
  '#182b56',
  '#223d73',
  '#2f528f',
  '#4069ab',
  '#5682c2',
  '#7ba3d8',
  '#c6dcf2',
  '#e6f0fa',
];

const DRIFTING_CLOUDS = [
  { top: '12%', w: 68, duration: '44s', delay: '-8s', opacity: 0.85 },
  { top: '16%', w: 86, duration: '56s', delay: '-32s', opacity: 0.9 },
  { top: '28%', w: 96, duration: '48s', delay: '-19s', opacity: 0.95 },
  { top: '31%', w: 132, duration: '64s', delay: '-46s', opacity: 0.95 },
  { top: '58%', w: 82, duration: '52s', delay: '-12s', opacity: 0.9 },
  { top: '71%', w: 112, duration: '60s', delay: '-37s', opacity: 0.95 },
];

const PixelCloudSvg: React.FC<{ width: number }> = ({ width }) => (
  <svg
    viewBox="0 0 36 14"
    width={width}
    height={Math.round((width * 14) / 36)}
    shapeRendering="crispEdges"
    className="pixelated block"
    aria-hidden="true"
  >
    {/* Soft sky-blue cloud underside shadow */}
    <rect x="2" y="10" width="32" height="3" fill="#b4cce6" />
    <rect x="0" y="11" width="36" height="2" fill="#9eb9d9" />
    {/* Crisp cream-white pixel cloud puffs */}
    <rect x="14" y="2" width="8" height="3" fill="#f7f5e8" />
    <rect x="10" y="4" width="16" height="3" fill="#f7f5e8" />
    <rect x="6" y="6" width="24" height="3" fill="#f7f5e8" />
    <rect x="3" y="8" width="30" height="3" fill="#f7f5e8" />
    <rect x="1" y="9" width="34" height="2" fill="#eef4fa" />
  </svg>
);

const TAIJI_PIXEL_RECTS = (() => {
  const N = 36;
  const c = (N - 1) / 2;
  const cells: Array<{ x: number; y: number; fill: string }> = [];

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = x - c;
      const dy = y - c;
      const dist = Math.hypot(dx, dy);

      // Subtle outer pixel-dithered starlight aura (exact reference photo feel!)
      if (dist > 15.6 && dist <= 17.5) {
        if ((x + y) % 2 === 0 && ((x * 7 + y * 13) % 3 !== 0)) {
          cells.push({ x, y, fill: '#94b5de' });
        }
        continue;
      }

      // Outer dark pixel ink ring
      if (dist > 14.4 && dist <= 15.6) {
        cells.push({ x, y, fill: '#0b1428' });
        continue;
      }

      // Warm stepped antique-gold pixel rim
      if (dist > 13.0 && dist <= 14.4) {
        const rimColor =
          dy < -4 ? '#f3d485' : dy > 6 ? '#ba8b38' : '#e0b75e';
        cells.push({ x, y, fill: rimColor });
        continue;
      }

      // Inner dark hair-line separating rim and Yin-Yang
      if (dist > 12.2 && dist <= 13.0) {
        cells.push({ x, y, fill: '#101b36' });
        continue;
      }

      if (dist <= 12.2) {
        const upperDist = Math.hypot(dx, dy + 6.1);
        const lowerDist = Math.hypot(dx, dy - 6.1);
        let isYang = dx < 0;
        if (upperDist <= 6.1) isYang = true;
        if (lowerDist <= 6.1) isYang = false;
        // Crisp pixel Yin/Yang eyes
        if (upperDist <= 2.35) isYang = false;
        if (lowerDist <= 2.35) isYang = true;
        cells.push({ x, y, fill: isYang ? '#f6efd6' : '#121d38' });
      }
    }
  }
  return cells;
})();

const PixelTaijiEmblem: React.FC = () => (
  <div className="relative w-32 h-32 sm:w-40 sm:h-40 flex items-center justify-center mb-4">
    <svg
      viewBox="0 0 36 36"
      className="xian-taiji-spin relative w-full h-full pixelated drop-shadow-[0_4px_14px_rgba(6,12,28,0.65)]"
      style={{ animationDuration: '20s' }}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {TAIJI_PIXEL_RECTS.map((cell, idx) => (
        <rect key={idx} x={cell.x} y={cell.y} width="1" height="1" fill={cell.fill} />
      ))}
    </svg>
  </div>
);

const PixelSwordProgressBar: React.FC<{ progress: number }> = ({ progress }) => {
  const clamped = Math.max(0, Math.min(100, progress));
  const bladeMaxW = 128;
  const fillW = Math.round((bladeMaxW * clamped) / 100);

  return (
    <div className="w-[310px] sm:w-[410px] max-w-[90vw] mx-auto my-2">
      <svg
        viewBox="0 0 184 26"
        className="w-full h-auto pixelated drop-shadow-[0_3px_8px_rgba(6,12,28,0.65)]"
        shapeRendering="crispEdges"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="ความคืบหน้าการโหลดเกม"
      >
        {/* Red hanging silk tassel beneath pommel */}
        <rect x="6" y="16" width="3" height="2" fill="#5e1212" />
        <rect x="5" y="18" width="4" height="4" fill="#c92e2e" />
        <rect x="6" y="21" width="2" height="3" fill="#e54848" />

        {/* Gold pommel (far left) */}
        <rect x="4" y="8" width="6" height="9" fill="#0d1424" />
        <rect x="5" y="9" width="4" height="7" fill="#d9a841" />
        <rect x="5" y="9" width="2" height="3" fill="#fae091" />

        {/* Crimson cross-hatched wrapped hilt */}
        <rect x="10" y="9" width="26" height="7" fill="#0d1424" />
        <rect x="10" y="10" width="26" height="5" fill="#7c1d1d" />
        {[12, 16, 20, 24, 28, 32].map((hx) => (
          <g key={hx}>
            <rect x={hx} y="10" width="2" height="2" fill="#b43232" />
            <rect x={hx + 1} y="12" width="2" height="2" fill="#4f1010" />
            <rect x={hx} y="13" width="2" height="2" fill="#9c2626" />
          </g>
        ))}

        {/* Ornate gold Daoist Jian crossguard */}
        <rect x="35" y="4" width="9" height="17" fill="#0d1424" />
        <rect x="36" y="5" width="7" height="15" fill="#c48e2a" />
        <rect x="37" y="6" width="5" height="13" fill="#ecc463" />
        <rect x="38" y="11" width="3" height="3" fill="#9e2a2a" />
        <rect x="37" y="6" width="2" height="3" fill="#fff2be" />

        {/* Blade outer dark pixel outline + pointed tip */}
        <rect x="44" y="8" width="132" height="9" fill="#0d1424" />
        <rect x="176" y="9" width="3" height="7" fill="#0d1424" />
        <rect x="179" y="10" width="2" height="5" fill="#0d1424" />
        <rect x="181" y="11" width="2" height="3" fill="#0d1424" />

        {/* Unfilled dark iron blade interior */}
        <rect x="44" y="9" width="131" height="7" fill="#1b2b47" />
        <rect x="44" y="12" width="133" height="1" fill="#2c4166" />
        <rect x="175" y="10" width="3" height="5" fill="#1b2b47" />
        <rect x="178" y="11" width="2" height="3" fill="#1b2b47" />

        {/* Luminous Filled Steel-Ice Qi Blade (0 -> 100%) */}
        {fillW > 0 && (
          <g>
            {/* Top steel edge */}
            <rect x="44" y="9" width={fillW} height="3" fill="#d9f0ff" />
            {/* Center radiant white ridge */}
            <rect x="44" y="12" width={fillW} height="1" fill="#ffffff" />
            {/* Lower icy steel bevel */}
            <rect x="44" y="13" width={fillW} height="3" fill="#7cb8e8" />
            {/* Glowing golden-white leading edge tip */}
            <rect x={44 + Math.max(0, fillW - 3)} y="9" width="3" height="7" fill="#fff7d6" />
            {clamped >= 98 && (
              <>
                <rect x="172" y="10" width="6" height="5" fill="#d9f0ff" />
                <rect x="178" y="11" width="2" height="3" fill="#ffffff" />
              </>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  mode = 'boot',
  subtitle,
  targetName,
  progress: controlledProgress,
  statusText,
  detailText,
}) => {
  const [fallbackProgress, setFallbackProgress] = useState<number>(14);
  const [showReloadOffer, setShowReloadOffer] = useState<boolean>(false);

  useEffect(() => {
    if (typeof controlledProgress === 'number') return;
    const start = Date.now();
    const duration = mode === 'entering' ? 700 : 1200;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const ratio = Math.min(1, elapsed / duration);
      setFallbackProgress(Math.min(98, Math.round(14 + ratio * 84)));
    }, 45);
    return () => window.clearInterval(timer);
  }, [mode, controlledProgress]);

  useEffect(() => {
    if (mode !== 'boot') return;
    const timer = window.setTimeout(() => setShowReloadOffer(true), 18000);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const progress =
    typeof controlledProgress === 'number'
      ? Math.max(0, Math.min(100, Math.round(controlledProgress)))
      : fallbackProgress;

  const msgList = mode === 'entering' ? LOADING_MESSAGES_ENTER : LOADING_MESSAGES_BOOT;
  const activeMsg =
    statusText ||
    subtitle ||
    msgList[Math.min(msgList.length - 1, Math.floor((progress / 100) * msgList.length))];

  return (
    <div
      data-testid="azure-loading-screen"
      className="fixed inset-0 z-50 overflow-hidden flex flex-col items-center justify-center text-center select-none"
    >
      {/* 1. Stepped Horizontal Pixel-Art Sky Bands (exact photo reference palette!) */}
      <div className="pointer-events-none absolute inset-0 flex flex-col" aria-hidden="true">
        {SKY_BANDS.map((color, idx) => (
          <div
            key={color}
            style={{
              backgroundColor: color,
              flex: idx === SKY_BANDS.length - 1 ? '0.65 1 0%' : '1 1 0%',
            }}
          />
        ))}
      </div>

      {/* 2. Drifting Crisp Pixel Cumulus Clouds */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {DRIFTING_CLOUDS.map((cloud, idx) => (
          <div
            key={idx}
            className="xian-cloud-drift absolute left-0"
            style={{
              top: cloud.top,
              opacity: cloud.opacity,
              animationDuration: cloud.duration,
              animationDelay: cloud.delay,
            }}
          >
            <PixelCloudSvg width={cloud.w} />
          </div>
        ))}

        {/* Continuous Bottom Cream-White Pixel Cloud Sea Bank */}
        <svg
          viewBox="0 0 320 44"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="pixelated absolute bottom-0 left-0 right-0 w-full h-[14vh] min-h-[82px] max-h-[140px]"
        >
          {/* Upper stepped cream cloud tops */}
          <path
            d="M0,44 L0,18 L14,18 L14,14 L26,14 L26,10 L42,10 L42,14 L58,14 L58,18 L76,18 L76,13 L92,13 L92,9 L112,9 L112,13 L126,13 L126,17 L146,17 L146,12 L166,12 L166,7 L190,7 L190,11 L208,11 L208,15 L226,15 L226,10 L246,10 L246,14 L262,14 L262,18 L280,18 L280,12 L298,12 L298,8 L314,8 L314,14 L320,14 L320,44 Z"
            fill="#f7f4e4"
          />
          {/* Subtle lower ice-blue cloud depth band */}
          <rect x="0" y="28" width="320" height="5" fill="#d8e6f5" />
          <rect x="0" y="33" width="320" height="11" fill="#edf4fc" />
        </svg>
      </div>

      {/* Top-Right Fullscreen Control */}
      <div className="absolute top-3 right-3 z-20">
        <FullscreenButton variant="lacquer" />
      </div>

      {/* 3. Centerpiece: Pixel Yin-Yang Taiji + Bold Outlined Title + Pixel Jian Sword Loader */}
      <div className="relative z-10 flex flex-col items-center px-4 -mt-8 sm:-mt-10">
        <PixelTaijiEmblem />

        <h1
          className="font-xian font-bold text-3xl sm:text-4xl tracking-wide text-[#ffffff]"
          style={{
            textShadow:
              '0 2px 0 #0a1224, 2px 0 0 #0a1224, -2px 0 0 #0a1224, 0 -2px 0 #0a1224, 2px 2px 0 #0a1224, -2px 2px 0 #0a1224, 0 5px 14px rgba(7, 13, 28, 0.72)',
          }}
        >
          วิถีเซียนดาราคราม
        </h1>

        {targetName && (
          <p
            className="font-xian mt-1.5 text-sm sm:text-base font-semibold text-[#ffe8a6]"
            style={{
              textShadow: '0 1px 0 #0a1224, 1px 1px 0 #0a1224, -1px 0 0 #0a1224',
            }}
          >
            เปิดเส้นทางชะตาของ «{targetName}»
          </p>
        )}

        {/* Iconic Pixel Jian Sword Progress Bar */}
        <div className="mt-3">
          <PixelSwordProgressBar progress={progress} />
        </div>

        {/* Crisp Outlined Status Text & Percentage */}
        <div
          className="mt-1.5 flex flex-col items-center gap-0.5 text-xs sm:text-sm font-semibold text-[#f3f6fc]"
          style={{
            textShadow:
              '0 1px 0 #0a1224, 1px 0 0 #0a1224, -1px 0 0 #0a1224, 0 -1px 0 #0a1224',
          }}
        >
          <span>
            {activeMsg} <span className="font-num text-[#ffe699] ml-1">{progress}%</span>
          </span>
          {detailText && (
            <span className="font-num text-[11px] text-[#d3e4f7] font-medium">{detailText}</span>
          )}
        </div>

        {showReloadOffer && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="xian-btn mt-5 px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            โหลดหน้าใหม่
          </button>
        )}
      </div>
    </div>
  );
};
