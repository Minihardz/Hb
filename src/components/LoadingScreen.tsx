import React, { useEffect, useState } from 'react';

interface LoadingScreenProps {
  mode?: 'boot' | 'entering';
  subtitle?: string;
  targetName?: string;
  progress?: number;
  statusText?: string;
  detailText?: string;
}

const LOADING_MESSAGES_BOOT = [
  'กำลังปลุกเข็มทิศดาราคราม...',
  'กำลังรวบรวมปราณฟ้าดินและเชื่อมทวีป...',
  'กำลังจัดเตรียมหอคัมภีร์และภูมิทัศน์ยุทธภพ...',
];

const LOADING_MESSAGES_ENTER = [
  'กำลังเปิดม่านประตูแห่งหมู่ดาว...',
  'กำลังหล่อหลอมชีพจรและชะตาชีวิต...',
  'กำลังเชื่อมโยงเข้าสู่ลานชุมนุมออนไลน์...',
];

const STARFIELD_POINTS = [
  { top: '9%', left: '12%', size: 2, delay: '0s', gold: false },
  { top: '14%', left: '26%', size: 3, delay: '0.6s', gold: true },
  { top: '7%', left: '43%', size: 2, delay: '1.1s', gold: false },
  { top: '12%', left: '61%', size: 2, delay: '0.3s', gold: false },
  { top: '18%', left: '78%', size: 3, delay: '1.4s', gold: true },
  { top: '10%', left: '90%', size: 2, delay: '0.9s', gold: false },
  { top: '24%', left: '18%', size: 2, delay: '1.7s', gold: false },
  { top: '28%', left: '35%', size: 2, delay: '0.4s', gold: true },
  { top: '23%', left: '70%', size: 2, delay: '1.2s', gold: false },
  { top: '31%', left: '85%', size: 2, delay: '0.8s', gold: false },
  { top: '42%', left: '10%', size: 2, delay: '1.5s', gold: true },
  { top: '46%', left: '92%', size: 2, delay: '0.2s', gold: false },
];

const FIREFLY_POINTS = [
  { bottom: '20%', left: '16%', delay: '0s' },
  { bottom: '26%', left: '29%', delay: '1.3s' },
  { bottom: '18%', left: '72%', delay: '0.7s' },
  { bottom: '25%', left: '84%', delay: '2.1s' },
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  mode = 'boot',
  subtitle,
  targetName,
  progress: controlledProgress,
  statusText,
  detailText,
}) => {
  const [fallbackProgress, setFallbackProgress] = useState<number>(12);
  const [showReloadOffer, setShowReloadOffer] = useState<boolean>(false);

  useEffect(() => {
    if (typeof controlledProgress === 'number') return;
    const start = Date.now();
    const duration = mode === 'entering' ? 700 : 1200;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const ratio = Math.min(1, elapsed / duration);
      setFallbackProgress(Math.min(98, Math.round(12 + ratio * 86)));
    }, 45);
    return () => window.clearInterval(timer);
  }, [mode, controlledProgress]);

  // Offer fallback reload button if boot loading takes unusually long (>18s)
  useEffect(() => {
    if (mode !== 'boot') return;
    const timer = window.setTimeout(() => {
      setShowReloadOffer(true);
    }, 18000);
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
      className="fixed inset-0 z-50 overflow-hidden grid place-items-center text-[#f1ead6] text-center p-4 select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(36, 134, 108, 0.24) 0%, rgba(10, 31, 26, 0.1) 42%, rgba(4, 13, 11, 0) 70%), linear-gradient(180deg, #040e0c 0%, #071915 36%, #0c2620 72%, #13362d 100%)',
      }}
    >
      {/* Celestial Starfield & Luminous Valley Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Soft Moon Halo in Upper Right */}
        <div
          className="absolute top-[8%] right-[11%] sm:right-[15%] w-16 h-16 sm:w-24 sm:h-24 rounded-full opacity-90"
          style={{
            background:
              'radial-gradient(circle at 36% 36%, #fff7db 0%, #edd394 48%, rgba(237, 211, 148, 0.24) 70%, rgba(237, 211, 148, 0) 100%)',
            boxShadow: '0 0 48px rgba(237, 211, 148, 0.22)',
          }}
        />

        {/* Subtle Twinkling Stars */}
        {STARFIELD_POINTS.map((star, idx) => (
          <span
            key={idx}
            className="loader-star-twinkle absolute rounded-full"
            style={{
              top: star.top,
              left: star.left,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.gold ? '#f3d589' : '#b8f0df',
              boxShadow: star.gold
                ? '0 0 6px rgba(243, 213, 137, 0.65)'
                : '0 0 6px rgba(122, 232, 200, 0.55)',
              animationDelay: star.delay,
            }}
          />
        ))}

        {/* Rising Jade Spirit Fireflies */}
        {FIREFLY_POINTS.map((fly, idx) => (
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

        {/* Jade Mountain Peaks & Distant Star Observatory Horizon */}
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="xMidYMax slice"
          className="absolute bottom-0 left-0 right-0 w-full h-[32vh] min-h-[190px]"
        >
          {/* Far Ridge */}
          <path
            d="M0,320 L0,210 L170,138 L345,192 L525,112 L710,185 L895,118 L1085,188 L1265,124 L1440,178 L1440,320 Z"
            fill="#09211b"
          />
          {/* Mid Ridge with Star Pavilion Silhouette */}
          <path
            d="M0,320 L0,248 L210,192 L390,234 L590,172 L770,228 L960,168 L1150,226 L1330,180 L1440,212 L1440,320 Z"
            fill="#061713"
          />
          {/* Distant Observatory Pavilion on Center-Right Ridge */}
          <g transform="translate(946, 138)" fill="#061713">
            <rect x="8" y="15" width="14" height="19" />
            <polygon points="1,15 29,15 15,6" />
            <polygon points="4,8 26,8 15,0" />
            <rect x="14" y="-5" width="2" height="5" fill="#e5be6b" />
            <rect x="13" y="20" width="4" height="6" fill="#63dfc0" opacity="0.82" />
          </g>
          {/* Foreground Valley Shadow */}
          <path
            d="M0,320 L0,275 Q360,250 720,276 T1440,272 L1440,320 Z"
            fill="#040e0c"
          />
        </svg>

        {/* Soft Drifting Valley Mist */}
        <div
          className="loader-mist-drift absolute bottom-[8%] left-[-8%] right-[-8%] h-20 rounded-full opacity-35 blur-2xl"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(74, 198, 166, 0.25) 35%, rgba(226, 191, 116, 0.14) 65%, transparent 100%)',
          }}
        />
      </div>

      {/* Central Azure Star Astrolabe, Title & Meridian Progress Channel */}
      <div className="relative z-10 flex flex-col items-center max-w-full px-4">
        {/* Azure Star Astrolabe Emblem */}
        <div className="relative w-36 h-36 sm:w-44 sm:h-44 mb-3 flex items-center justify-center">
          {/* Outer Rotating Celestial Bezel */}
          <svg
            viewBox="0 0 200 200"
            className="loader-spin-slow absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r="88"
              fill="none"
              stroke="rgba(104, 212, 184, 0.28)"
              strokeWidth="1.5"
              strokeDasharray="6 8"
            />
            <circle
              cx="100"
              cy="100"
              r="78"
              fill="none"
              stroke="rgba(229, 190, 107, 0.48)"
              strokeWidth="1.25"
            />
            {/* 8 Astronomical Constellation Nodes */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 100 100)`}>
                <line
                  x1="100"
                  y1="14"
                  x2="100"
                  y2="26"
                  stroke="#e5be6b"
                  strokeWidth={deg % 90 === 0 ? '2' : '1.2'}
                  strokeLinecap="round"
                />
                {deg % 90 === 0 && (
                  <circle cx="100" cy="11" r="3" fill="#6ee7c8" stroke="#081a16" strokeWidth="1" />
                )}
              </g>
            ))}
          </svg>

          {/* Inner Counter-Rotating Octagonal Star Seal */}
          <svg
            viewBox="0 0 200 200"
            className="loader-spin-reverse absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <polygon
              points="100,34 147,53 166,100 147,147 100,166 53,147 34,100 53,53"
              fill="rgba(14, 51, 43, 0.42)"
              stroke="rgba(96, 219, 188, 0.45)"
              strokeWidth="1.4"
            />
            <polygon
              points="100,43 140,60 157,100 140,140 100,157 60,140 43,100 60,60"
              fill="none"
              stroke="rgba(229, 190, 107, 0.35)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
          </svg>

          {/* Floating Luminous 4-Point Azure Star Core */}
          <svg
            viewBox="0 0 120 120"
            className="loader-float-bob relative w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_0_16px_rgba(88,229,192,0.55)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="azureStarCoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#dffef5" />
                <stop offset="48%" stopColor="#58dfc0" />
                <stop offset="100%" stopColor="#1b836c" />
              </linearGradient>
              <linearGradient id="azureStarGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff4cf" />
                <stop offset="100%" stopColor="#d9aa4d" />
              </linearGradient>
            </defs>
            {/* Diagonal Minor Gold Rays */}
            <polygon
              points="60,26 66,54 94,60 66,66 60,94 54,66 26,60 54,54"
              fill="url(#azureStarGoldGrad)"
              opacity="0.88"
            />
            {/* Primary 4-Point Azure Star */}
            <polygon
              points="60,10 69,51 110,60 69,69 60,110 51,69 10,60 51,51"
              fill="url(#azureStarCoreGrad)"
              stroke="#0a241e"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Inner Gold & Pearl Star Gem */}
            <circle cx="60" cy="60" r="7.5" fill="#fff7dc" stroke="#d5a64a" strokeWidth="1.8" />
          </svg>
        </div>

        {/* Celestial Title & Ornamental Divider */}
        <p className="text-[11px] sm:text-xs font-medium tracking-[0.2em] text-[#8ad9c3] uppercase mb-1">
          บันทึกแห่งหมู่ดาวและปราณเซียน
        </p>
        <h1
          className="font-display font-bold text-2xl sm:text-[2rem] tracking-wide text-[#f7efd9]"
          style={{
            textShadow: '0 4px 18px rgba(4, 15, 12, 0.9), 0 1px 0 #071915',
          }}
        >
          วิถีเซียนดาราคราม
        </h1>

        <div className="flex items-center justify-center gap-2.5 my-2.5 w-48" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#d8b263]/65" />
          <span className="w-2 h-2 rotate-45 bg-[#63dfc0] border border-[#f2d282]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#d8b263]/65" />
        </div>

        {targetName && (
          <div className="mb-2 text-sm font-semibold text-[#f7de96] drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
            เปิดเส้นทางชะตาของ «{targetName}»
          </div>
        )}

        {/* Azure Qi Meridian Progress Bar */}
        <div className="w-[300px] sm:w-[400px] max-w-[88vw] mt-1">
          <div className="relative h-4 rounded-md border border-[#2d6d5b] bg-[#061512]/90 p-[2px] shadow-[inset_0_1px_3px_rgba(0,0,0,0.7),0_0_18px_rgba(32,148,118,0.18)]">
            {/* Subtle Segment Ticks */}
            <div className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-[#25594a]/70 z-10" />
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[#25594a]/70 z-10" />
            <div className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-[#25594a]/70 z-10" />

            {/* Fill Track */}
            <div className="relative h-full w-full rounded-[3px] overflow-hidden bg-[#0a201b]">
              <div
                className="h-full rounded-[3px] transition-[width] duration-150 ease-out"
                style={{
                  width: `${progress}%`,
                  background:
                    'linear-gradient(90deg, #1b7e68 0%, #3ecdb0 62%, #f2d07a 100%)',
                  boxShadow: '0 0 12px rgba(78, 224, 188, 0.55)',
                }}
              />
            </div>

            {/* Leading Star Spark Node */}
            {progress > 2 && progress < 100 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[#fff6d4] border border-[#2f8c74] shadow-[0_0_8px_#fff2b2] transition-[left] duration-150 ease-out z-20"
                style={{ left: `${progress}%` }}
              />
            )}
          </div>

          {/* Status Message & Tabular Percentage */}
          <div className="mt-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#dff2ea]">
            <span className="text-left font-medium truncate">{activeMsg}</span>
            <span className="font-num font-bold text-[#f4d786] shrink-0">{progress}%</span>
          </div>

          {detailText && (
            <div className="mt-1 text-left text-[11px] font-num text-[#97c9bc]">
              {detailText}
            </div>
          )}
        </div>

        {showReloadOffer && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 text-xs font-semibold rounded-md border border-[#d8b263] bg-[#0d2a23] text-[#f7e2a4] hover:bg-[#153c33] cursor-pointer transition-colors"
          >
            โหลดหน้าใหม่
          </button>
        )}
      </div>
    </div>
  );
};
