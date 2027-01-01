import React, { useEffect, useRef, useState } from 'react';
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
  'กำลังจุดตะเกียงหอดาราคราม...',
  'กำลังปลุกชีพจรฟ้าดินและเชื่อมทวีป...',
  'กำลังเปิดคัมภีร์ชะตาและเตรียมฉากยุทธภพ...',
];

const LOADING_MESSAGES_ENTER = [
  'กำลังเปิดม่านฟ้าสู่ทวีปดาราคราม...',
  'กำลังหล่อหลอมชีพจรและรากวิญญาณ...',
  'กำลังก้าวเท้าสู่เส้นทางเซียนของท่าน...',
];

const CULTIVATION_PROVERBS = [
  '“ดาวครามส่องนำทาง ผู้ใจนิ่งย่อมเห็นวิถีแห่งเต๋า”',
  '“หมื่นลี้เริ่มจากก้าวแรก หมื่นปีเซียนเริ่มจากลมปราณสายเดียว”',
  '“ฟ้าดินไร้เมตตา มีเพียงปณิธานและวาสนาที่กำหนดชะตา”',
  '“เมฆาลอยเหนือผา กระบี่สงบในฝัก คือยอดฝีมือแท้จริง”',
];

/**
 * Full-bleed live animated crisp pixel-art backdrop exclusive to "วิถีเซียนดาราคราม":
 * Midnight-jade celestial sky, twinkling Azure Star constellations, diagonal shooting stars,
 * floating spirit mountain peak with star-gazing pavilion, cascading turquoise waterfall,
 * rising warm sky lanterns, and layered silver-jade mountain mist.
 */
const AzureStarNightCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let tick = 0;

    // Responsive crisp pixel buffer (adapts cleanly to portrait phones & wide desktops!)
    const resizeBuffer = () => {
      const vw = Math.max(320, window.innerWidth || 1280);
      const vh = Math.max(480, window.innerHeight || 720);
      const pixelScale = vw < 640 ? 3 : 4;
      const bw = Math.max(120, Math.round(vw / pixelScale));
      const bh = Math.max(180, Math.round(vh / pixelScale));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
    };

    resizeBuffer();
    window.addEventListener('resize', resizeBuffer);

    // Deterministic starfield & constellation vertices in normalized coordinates
    const bgStars = Array.from({ length: 48 }, (_, i) => ({
      nx: ((i * 37 + 13) % 97) / 97,
      ny: ((i * 29 + 7) % 66) / 100,
      phase: i * 1.4,
      big: i % 7 === 0,
    }));

    // Signature Azure Star Constellation (กลุ่มดาวดาราคราม — 7-star celestial arc)
    const constellation = [
      [0.14, 0.14],
      [0.23, 0.19],
      [0.33, 0.16],
      [0.44, 0.22],
      [0.57, 0.17],
      [0.71, 0.13],
      [0.83, 0.20],
    ];

    // Rising golden Kongming sky lanterns
    const lanterns = Array.from({ length: 9 }, (_, i) => ({
      nx: 0.08 + ((i * 0.113) % 0.84),
      offset: i * 37,
      speed: 0.09 + (i % 3) * 0.035,
      sway: 1.5 + (i % 3) * 0.8,
    }));

    const drawPixelLine = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      color: string,
      step = 2
    ) => {
      ctx.fillStyle = color;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (let i = 0; i <= len; i += step) {
        const px = Math.round(x0 + (dx * i) / len);
        const py = Math.round(y0 + (dy * i) / len);
        ctx.fillRect(px, py, 1, 1);
      }
    };

    const drawMountain = (
      W: number,
      baseY: number,
      peakX: number,
      peakY: number,
      halfW: number,
      bodyColor: string,
      rimColor?: string
    ) => {
      const h = Math.max(1, baseY - peakY);
      for (let row = 0; row < h; row++) {
        const t = row / h;
        const span = Math.max(1, Math.floor(t * halfW));
        const y = peakY + row;
        ctx.fillStyle = bodyColor;
        ctx.fillRect(Math.round(peakX - span), y, span * 2, 1);
        if (rimColor && row < h * 0.45) {
          ctx.fillStyle = rimColor;
          ctx.fillRect(Math.round(peakX - span), y, Math.max(1, Math.floor(span * 0.28)), 1);
        }
      }
      void W;
    };

    const render = () => {
      tick += 1;
      const W = canvas.width;
      const H = canvas.height;
      ctx.imageSmoothingEnabled = false;

      // 1. Stepped Midnight-Teal to Jade-Mist Celestial Night Sky (unique Azure Star palette!)
      const bands = [
        '#060d18',
        '#091524',
        '#0d1f32',
        '#122b40',
        '#183a4f',
        '#204b5e',
        '#2c6070',
        '#3d7984',
      ];
      const bandH = Math.ceil(H / bands.length);
      for (let i = 0; i < bands.length; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(0, i * bandH, W, bandH + 1);
      }

      // 2. Twinkling pixel starfield
      for (const s of bgStars) {
        const sx = Math.round(s.nx * W);
        const sy = Math.round(s.ny * H);
        const blink = Math.sin(tick * 0.045 + s.phase);
        if (blink > 0.35) {
          ctx.fillStyle = '#e8fffc';
          ctx.fillRect(sx, sy, s.big ? 2 : 1, s.big ? 2 : 1);
        } else if (blink > -0.35) {
          ctx.fillStyle = '#7ac3cf';
          ctx.fillRect(sx, sy, 1, 1);
        } else {
          ctx.fillStyle = '#325d73';
          ctx.fillRect(sx, sy, 1, 1);
        }
      }

      // 3. Faint dotted constellation lines + glowing Azure Stars in upper sky
      for (let i = 0; i < constellation.length - 1; i++) {
        const [x0, y0] = constellation[i];
        const [x1, y1] = constellation[i + 1];
        drawPixelLine(
          Math.round(x0 * W),
          Math.round(y0 * H),
          Math.round(x1 * W),
          Math.round(y1 * H),
          'rgba(122, 224, 232, 0.22)',
          3
        );
      }
      for (let i = 0; i < constellation.length; i++) {
        const [nx, ny] = constellation[i];
        const cx = Math.round(nx * W);
        const cy = Math.round(ny * H);
        const pulse = Math.sin(tick * 0.06 + i * 1.1) > 0;
        ctx.fillStyle = pulse ? '#7ef0ea' : '#4ab5c4';
        ctx.fillRect(cx - 1, cy, 3, 1);
        ctx.fillRect(cx, cy - 1, 1, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx, cy, 1, 1);
      }

      // 4. Crescent Jade-Silver Moon in upper-left sky
      const moonX = Math.round(W * 0.16);
      const moonY = Math.round(H * 0.15);
      const moonR = Math.max(5, Math.min(9, Math.round(Math.min(W, H) * 0.036)));
      for (let dy = -moonR; dy <= moonR; dy++) {
        for (let dx = -moonR; dx <= moonR; dx++) {
          const d1 = Math.hypot(dx, dy);
          const d2 = Math.hypot(dx - moonR * 0.42, dy + moonR * 0.18);
          if (d1 <= moonR && d2 > moonR * 0.84) {
            ctx.fillStyle = d1 > moonR - 1.2 ? '#bcebe8' : '#f7f1cf';
            ctx.fillRect(moonX + dx, moonY + dy, 1, 1);
          }
        }
      }

      // 5. Periodic diagonal pixel shooting star across the night sky
      const meteorCycle = tick % 210;
      if (meteorCycle < 34) {
        const p = meteorCycle / 34;
        const mx = Math.round(W * 0.86 - p * W * 0.34);
        const my = Math.round(H * 0.07 + p * H * 0.16);
        for (let tail = 0; tail < 10; tail++) {
          ctx.fillStyle =
            tail < 2 ? '#ffffff' : tail < 5 ? '#9ff5f0' : 'rgba(122, 214, 224, 0.35)';
          ctx.fillRect(mx + tail * 2, my - tail, 1, 1);
        }
      }

      // 6. Distant Floating Spirit Isle on upper-right with glowing turquoise waterfall
      const isleX = Math.round(W * 0.82);
      const isleY = Math.round(H * 0.34 + Math.sin(tick * 0.035) * 1.5);
      ctx.fillStyle = '#153140';
      ctx.fillRect(isleX - 16, isleY, 32, 4);
      ctx.fillRect(isleX - 12, isleY + 4, 24, 4);
      ctx.fillRect(isleX - 7, isleY + 8, 14, 4);
      ctx.fillRect(isleX - 3, isleY + 12, 6, 4);
      ctx.fillStyle = '#2d6473';
      ctx.fillRect(isleX - 15, isleY - 1, 30, 2);
      // Tiny star pavilion silhouette atop floating isle
      ctx.fillStyle = '#0e1f2c';
      ctx.fillRect(isleX - 5, isleY - 7, 10, 6);
      ctx.fillRect(isleX - 8, isleY - 8, 16, 2);
      ctx.fillRect(isleX - 6, isleY - 10, 12, 2);
      ctx.fillStyle = '#ffe082';
      ctx.fillRect(isleX - 1, isleY - 5, 2, 3);
      // Shimmering spirit waterfall dropping into mist
      ctx.fillStyle = '#6fe2e6';
      ctx.fillRect(isleX + 4, isleY + 2, 2, 20);
      ctx.fillStyle = '#d9ffff';
      const wfDrop = Math.floor(tick * 0.5) % 16;
      ctx.fillRect(isleX + 4, isleY + 3 + wfDrop, 1, 3);

      // 7. Layered Distant & Midground Xianxia Mountain Silhouettes along bottom
      const baseLine = H;
      drawMountain(W, baseLine, Math.round(W * 0.14), Math.round(H * 0.68), Math.round(W * 0.28), '#163547', '#356f80');
      drawMountain(W, baseLine, Math.round(W * 0.48), Math.round(H * 0.72), Math.round(W * 0.32), '#122c3d', '#2b5e6e');
      drawMountain(W, baseLine, Math.round(W * 0.85), Math.round(H * 0.66), Math.round(W * 0.30), '#153244', '#316a7a');

      // Foreground craggy twin framing peaks with glowing Star Pavilion on left ridge
      drawMountain(W, baseLine, Math.round(W * 0.08), Math.round(H * 0.76), Math.round(W * 0.22), '#0b1b28', '#224c5c');
      drawMountain(W, baseLine, Math.round(W * 0.92), Math.round(H * 0.75), Math.round(W * 0.24), '#0b1b28', '#224c5c');

      // Tiny glowing Star-Gazing Pavilion silhouette on right cliff peak
      const pavX = Math.round(W * 0.88);
      const pavY = Math.round(H * 0.76);
      ctx.fillStyle = '#07121c';
      ctx.fillRect(pavX - 6, pavY - 7, 12, 7);
      ctx.fillRect(pavX - 10, pavY - 8, 20, 2);
      ctx.fillRect(pavX - 7, pavY - 10, 14, 2);
      ctx.fillRect(pavX - 1, pavY - 13, 2, 3);
      ctx.fillStyle = '#ffd978';
      ctx.fillRect(pavX - 2, pavY - 5, 4, 3);

      // 8. Smooth Continuous Layered Jade-Mist Sea Drifting Gently Around Mountain Bases
      const mistY1 = Math.round(H * 0.85);
      const mistY2 = Math.round(H * 0.91);

      // Back mist wave (solid deep sea-jade — zero translucent seam overlaps!)
      for (let x = 0; x < W; x += 2) {
        const wave = Math.round(
          Math.sin((x + tick * 0.14) * 0.085) * 3.2 +
            Math.cos((x - tick * 0.06) * 0.19) * 1.4
        );
        const top = mistY1 + wave;
        ctx.fillStyle = '#4f919b';
        ctx.fillRect(x, top, 2, 1);
        ctx.fillStyle = '#275969';
        ctx.fillRect(x, top + 1, 2, H - top);
      }

      // Foreground mist wave (solid luminous pale-jade crest fading cleanly into midnight base)
      for (let x = 0; x < W; x += 2) {
        const wave = Math.round(
          Math.sin((x - tick * 0.22) * 0.11 + 1.6) * 2.6 +
            Math.cos((x + tick * 0.09) * 0.24) * 1.2
        );
        const top = mistY2 + wave;
        ctx.fillStyle = '#9fe0de';
        ctx.fillRect(x, top, 2, 1);
        ctx.fillStyle = '#5da4ab';
        ctx.fillRect(x, top + 1, 2, 2);
        ctx.fillStyle = '#1b4152';
        ctx.fillRect(x, top + 3, 2, H - top);
      }

      // Deep tranquil bottom edge so the bottom cultivation proverb reads crisply
      ctx.fillStyle = '#0a1c2a';
      ctx.fillRect(0, H - 10, W, 10);
      ctx.fillStyle = '#133142';
      ctx.fillRect(0, H - 11, W, 1);

      // 9. Warm Golden Sky Lanterns (โคมขงเบ้ง) drifting slowly upward
      for (const lan of lanterns) {
        const progress = ((tick * lan.speed + lan.offset) % (H + 24)) / (H + 24);
        const ly = Math.round(H + 8 - progress * (H + 24));
        const lx = Math.round(lan.nx * W + Math.sin(tick * 0.03 + lan.offset) * lan.sway);
        ctx.fillStyle = 'rgba(255, 190, 96, 0.28)';
        ctx.fillRect(lx - 1, ly - 1, 4, 5);
        ctx.fillStyle = '#e07a34';
        ctx.fillRect(lx, ly, 2, 3);
        ctx.fillStyle = '#fff0b3';
        ctx.fillRect(lx, ly + 1, 2, 1);
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resizeBuffer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pixelated pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    />
  );
};

/**
 * 100% Original Pixel-Art Emblem for "วิถีเซียนดาราคราม":
 * Eight-Pointed Azure Star Crystal framed inside a rotating antique-gold Astrolabe Seal
 * and blooming jade-lotus petals (pure crisp integer SVG rects — zero Yin-Yang!).
 */
const ASTROLABE_RING_CELLS = (() => {
  const N = 40;
  const c = (N - 1) / 2;
  const cells: Array<{ x: number; y: number; fill: string }> = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = x - c;
      const dy = y - c;
      const r = Math.hypot(dx, dy);
      if (r >= 17.0 && r <= 18.6) {
        const angle = Math.atan2(dy, dx);
        const oct = Math.abs(Math.cos(angle * 4));
        if (oct > 0.88) {
          cells.push({ x, y, fill: '#ffe599' });
        } else if ((x + y) % 2 === 0) {
          cells.push({ x, y, fill: '#c99b44' });
        } else {
          cells.push({ x, y, fill: '#224a5e' });
        }
      } else if (r >= 14.3 && r <= 15.4) {
        cells.push({ x, y, fill: '#57b8c4' });
      }
    }
  }
  return cells;
})();

const AZURE_STAR_LOTUS_CELLS = (() => {
  const N = 40;
  const c = (N - 1) / 2;
  const cells: Array<{ x: number; y: number; fill: string }> = [];

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = x - c;
      const dy = y - c;
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      const r = Math.hypot(dx, dy);

      // Dark celestial medallion backdrop behind the star
      if (r <= 13.6) {
        cells.push({ x, y, fill: '#081624' });
      }

      // 4 Diagonal Jade-Gold Lotus Petals
      const diag = Math.abs(ax - ay);
      const sum = ax + ay;
      if (diag <= 3.2 && sum >= 6 && sum <= 15.5 && r <= 12.6) {
        const isEdge = diag > 2.2 || sum > 14;
        cells.push({ x, y, fill: isEdge ? '#1f6e78' : '#3fb5b8' });
      }

      // 4 Cardinal Sharp Azure Star Spires (North/South/East/West)
      const cardinalWidth = (dist: number) => Math.max(0.5, 3.6 - dist * 0.24);
      const inVertSpire = ay <= 13.2 && ax <= cardinalWidth(ay);
      const inHorizSpire = ax <= 13.2 && ay <= cardinalWidth(ax);
      if (inVertSpire || inHorizSpire) {
        const isCore = r <= 5.2;
        const isBright = ax <= 1.2 || ay <= 1.2;
        cells.push({
          x,
          y,
          fill: isCore ? '#fff8d6' : isBright ? '#b6fffb' : '#52d5e0',
        });
      }

      // Inner antique-gold diamond frame around the star heart
      const manhattan = ax + ay;
      if (manhattan >= 4.4 && manhattan <= 5.8) {
        cells.push({ x, y, fill: '#eab959' });
      }
      if (manhattan <= 2.4) {
        cells.push({ x, y, fill: '#ffffff' });
      }
    }
  }
  return cells;
})();

const AzureStarLotusEmblem: React.FC = () => (
  <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center mb-3">
    {/* Soft ambient cyan-gold starlight halo */}
    <div
      className="pointer-events-none absolute inset-3 rounded-full opacity-45 blur-xl"
      style={{
        background:
          'radial-gradient(circle, rgba(96, 224, 232, 0.72) 0%, rgba(234, 185, 89, 0.35) 55%, rgba(0,0,0,0) 75%)',
      }}
      aria-hidden="true"
    />

    {/* Slowly Rotating Pixel Astrolabe Outer Ring */}
    <svg
      viewBox="0 0 40 40"
      className="xian-taiji-spin absolute inset-0 w-full h-full pixelated"
      style={{ animationDuration: '28s' }}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {ASTROLABE_RING_CELLS.map((cell, idx) => (
        <rect key={idx} x={cell.x} y={cell.y} width="1" height="1" fill={cell.fill} />
      ))}
    </svg>

    {/* Crisp Stationary Eight-Pointed Azure Star & Jade Lotus Seal */}
    <svg
      viewBox="0 0 40 40"
      className="relative w-full h-full pixelated drop-shadow-[0_4px_14px_rgba(3,10,18,0.85)]"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {AZURE_STAR_LOTUS_CELLS.map((cell, idx) => (
        <rect key={idx} x={cell.x} y={cell.y} width="1" height="1" fill={cell.fill} />
      ))}
    </svg>
  </div>
);

/**
 * 100% Original Pixel-Art Progress Bar:
 * "คัมภีร์หยกชีพจรดารา" — Ornate lacquered antique-gold scroll rollers with jade end-caps
 * & silk tassels flanking a flowing turquoise-gold starlight spirit river (0 -> 100%).
 */
const JadeScrollProgressBar: React.FC<{ progress: number }> = ({ progress }) => {
  const clamped = Math.max(0, Math.min(100, progress));
  const trackMaxW = 148;
  const fillW = Math.round((trackMaxW * clamped) / 100);

  return (
    <div className="w-[310px] sm:w-[420px] max-w-[90vw] mx-auto my-2">
      <svg
        viewBox="0 0 184 26"
        className="w-full h-auto pixelated drop-shadow-[0_4px_12px_rgba(3,10,18,0.75)]"
        shapeRendering="crispEdges"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="ความคืบหน้าการโหลดเกม"
      >
        {/* Left Scroll Roller Cap + Hanging Gold-Jade Tassel */}
        <rect x="4" y="3" width="10" height="19" fill="#07111c" />
        <rect x="5" y="4" width="8" height="17" fill="#5e321e" />
        <rect x="6" y="4" width="3" height="17" fill="#8c5032" />
        {/* Top & bottom jade-gold roller finials */}
        <rect x="5" y="2" width="8" height="3" fill="#07111c" />
        <rect x="6" y="3" width="6" height="2" fill="#e5bc63" />
        <rect x="5" y="20" width="8" height="3" fill="#07111c" />
        <rect x="6" y="20" width="6" height="2" fill="#e5bc63" />
        {/* Hanging turquoise jade tassel on left roller */}
        <rect x="8" y="23" width="2" height="3" fill="#4fd4cc" />

        {/* Right Scroll Roller Cap + Hanging Tassel */}
        <rect x="170" y="3" width="10" height="19" fill="#07111c" />
        <rect x="171" y="4" width="8" height="17" fill="#5e321e" />
        <rect x="172" y="4" width="3" height="17" fill="#8c5032" />
        <rect x="171" y="2" width="8" height="3" fill="#07111c" />
        <rect x="172" y="3" width="6" height="2" fill="#e5bc63" />
        <rect x="171" y="20" width="8" height="3" fill="#07111c" />
        <rect x="172" y="20" width="6" height="2" fill="#e5bc63" />
        <rect x="174" y="23" width="2" height="3" fill="#4fd4cc" />

        {/* Scroll Frame Outer Dark Border + Antique Gold Trim */}
        <rect x="14" y="6" width="156" height="13" fill="#07111c" />
        <rect x="14" y="7" width="156" height="11" fill="#c99b44" />
        <rect x="15" y="8" width="154" height="9" fill="#0b1a29" />

        {/* Unfilled Celestial Meridian Channel + Subtle Milestone Nodes */}
        <rect x="18" y="9" width={trackMaxW} height="7" fill="#12273a" />
        <rect x="18" y="12" width={trackMaxW} height="1" fill="#1e3d54" />
        {[37, 74, 111].map((nodeX) => (
          <rect key={nodeX} x={18 + nodeX} y="10" width="2" height="5" fill="#21465e" />
        ))}

        {/* Luminous Azure-Jade & Gold Starlight Qi Fill (0 -> 100%) */}
        {fillW > 0 && (
          <g>
            {/* Upper glowing cyan-jade crest */}
            <rect x="18" y="9" width={fillW} height="2" fill="#8ef7ef" />
            {/* Radiant central starlight stream */}
            <rect x="18" y="11" width={fillW} height="3" fill="#37c4c9" />
            {/* Deep jade lower bevel */}
            <rect x="18" y="14" width={fillW} height="2" fill="#1a7d8a" />
            {/* Sparkling golden star motes embedded along filled qi stream */}
            {[12, 34, 58, 82, 106, 130]
              .filter((mx) => mx + 3 < fillW)
              .map((mx) => (
                <rect key={mx} x={18 + mx} y="11" width="2" height="2" fill="#fff5c4" />
              ))}
            {/* Leading bright golden starlight core */}
            <rect
              x={18 + Math.max(0, fillW - 3)}
              y="9"
              width="3"
              height="7"
              fill="#fff7cf"
            />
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
  const [proverbIdx, setProverbIdx] = useState<number>(0);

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
    const timer = window.setInterval(() => {
      setProverbIdx((prev) => (prev + 1) % CULTIVATION_PROVERBS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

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
      className="fixed inset-0 z-50 overflow-hidden flex flex-col items-center justify-center text-center select-none bg-[#060d18]"
    >
      {/* 1. Original Animated Crisp Pixel-Art Azure Star Night Sanctuary */}
      <AzureStarNightCanvas />

      {/* Top-Right Fullscreen Control */}
      <div className="absolute top-3 right-3 z-20">
        <FullscreenButton variant="lacquer" />
      </div>

      {/* 2. Centerpiece: Azure Star Astrolabe Lotus + Gold-Crested Title + Jade Scroll Loader */}
      <div className="relative z-10 flex flex-col items-center px-4 -mt-6 sm:-mt-8 max-w-lg">
        <AzureStarLotusEmblem />

        <div className="flex items-center gap-2 mb-1">
          <span className="h-[1px] w-7 bg-gradient-to-r from-transparent to-[#e0ba63]" />
          <span className="font-xian text-[11px] sm:text-xs tracking-[0.22em] text-[#9dece6] font-semibold">
            ทวีปดาราคราม
          </span>
          <span className="h-[1px] w-7 bg-gradient-to-l from-transparent to-[#e0ba63]" />
        </div>

        <h1
          className="font-xian font-bold text-3xl sm:text-4xl tracking-wide text-[#fff4d4]"
          style={{
            textShadow:
              '0 2px 0 #07131e, 2px 0 0 #07131e, -2px 0 0 #07131e, 0 -2px 0 #07131e, 0 5px 16px rgba(3, 12, 22, 0.85)',
          }}
        >
          วิถีเซียนดาราคราม
        </h1>

        {targetName && (
          <p
            className="font-xian mt-1.5 text-sm sm:text-base font-semibold text-[#9ff5ef]"
            style={{
              textShadow: '0 1px 0 #07131e, 1px 1px 0 #07131e',
            }}
          >
            เปิดเส้นทางชะตาของ «{targetName}»
          </p>
        )}

        {/* Original Pixel Jade Scroll Spirit Meridian Progress Bar */}
        <div className="mt-3">
          <JadeScrollProgressBar progress={progress} />
        </div>

        {/* Crisp Status Text & Percentage */}
        <div
          className="mt-1.5 flex flex-col items-center gap-0.5 text-xs sm:text-sm font-semibold text-[#e6f7f8]"
          style={{
            textShadow:
              '0 1px 0 #06111c, 1px 0 0 #06111c, -1px 0 0 #06111c, 0 -1px 0 #06111c',
          }}
        >
          <span>
            {activeMsg}{' '}
            <span className="font-num text-[#ffe494] ml-1">{progress}%</span>
          </span>
          {detailText && (
            <span className="font-num text-[11px] text-[#9ecfd6] font-medium">{detailText}</span>
          )}
        </div>

        {showReloadOffer && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="xian-btn mt-4 px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            โหลดหน้าใหม่
          </button>
        )}
      </div>

      {/* Bottom Atmospheric Cultivation Proverb */}
      <div className="pointer-events-none absolute bottom-5 left-0 right-0 z-10 px-4 text-center">
        <p
          className="font-xian text-[11px] sm:text-xs text-[#cdeae8]/90 tracking-wide"
          style={{
            textShadow: '0 1px 4px rgba(4, 12, 20, 0.9)',
          }}
        >
          {CULTIVATION_PROVERBS[proverbIdx]}
        </p>
      </div>
    </div>
  );
};
