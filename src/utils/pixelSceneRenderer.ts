export type SceneSeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
type SeasonId = SceneSeasonId;

export type SceneTimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

export type LinelessSceneKey =
  | 'royal_chamber'
  | 'palace'
  | 'throne_hall'
  | 'village_room'
  | 'village_yard'
  | 'village'
  | 'classroom'
  | 'meadow'
  | 'academy'
  | 'capital'
  | 'sect'
  | 'valley'
  | 'forest'
  | 'abyss'
  | 'eclipse'
  | 'ascension_altar'
  | 'cave'
  | 'auction'
  | 'ruins'
  | 'exam';

// Exact 160 × 80 logical pixel grid => scaled 4× onto 640 × 320 canvas
const LW = 160;
const LH = 80;

function p(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawSkyBands(
  ctx: CanvasRenderingContext2D,
  timeOfDay: SceneTimeOfDay,
  season: SeasonId,
  yEnd = 46,
  tick = 0
) {
  const bands: Record<SceneTimeOfDay, [string, string, string, string]> = {
    dawn: ['#4B6CE0', '#7B8AF2', '#F5A698', '#FFE29E'],
    day:
      season === 'autumn'
        ? ['#2E8BE6', '#56B2F7', '#94D9FF', '#E5F4D4']
        : season === 'winter'
          ? ['#3E8BD6', '#72B6F0', '#B8E0FA', '#EAF6FF']
          : ['#1E82E8', '#46AEFF', '#8AD6FF', '#DDF7FF'],
    dusk: ['#45369E', '#9C4B9E', '#F07568', '#FFD07A'],
    night: ['#151C4A', '#222F6E', '#334894', '#4B63B2'],
  };
  const [c0, c1, c2, c3] = bands[timeOfDay];
  const h1 = Math.floor(yEnd * 0.28);
  const h2 = Math.floor(yEnd * 0.56);
  const h3 = Math.floor(yEnd * 0.8);
  p(ctx, 0, 0, LW, h1, c0);
  p(ctx, 0, h1, LW, h2 - h1, c1);
  p(ctx, 0, h2, LW, h3 - h2, c2);
  p(ctx, 0, h3, LW, yEnd - h3, c3);

  // Twinkling stars at night or drifting sunlit clouds in day/dawn/dusk
  if (timeOfDay === 'night') {
    const stars = [
      [14, 6], [34, 11], [58, 5], [82, 13], [108, 7], [132, 10], [148, 5], [70, 19], [122, 18], [44, 17], [95, 4],
    ];
    for (let i = 0; i < stars.length; i++) {
      const twinkle = ((tick >> 4) + i * 3) % 7;
      if (twinkle === 0) continue;
      const col =
        twinkle === 1
          ? '#FFFFFF'
          : i % 2 === 0
            ? '#FFF7CC'
            : '#9CE8FF';
      p(ctx, stars[i][0], stars[i][1], 1, 1, col);
    }
    // Luminous crescent moon with soft pixel halo
    p(ctx, 130, 5, 10, 10, 'rgba(255, 242, 168, 0.14)');
    p(ctx, 131, 6, 8, 8, 'rgba(255, 242, 168, 0.22)');
    p(ctx, 132, 7, 6, 6, '#FFF2A8');
    p(ctx, 134, 7, 4, 4, c0);
  } else {
    // Crisp gently drifting sunlit clouds
    const cloudCol = timeOfDay === 'dusk' ? '#FFE2B8' : '#FFFFFF';
    const cloudSh = timeOfDay === 'dusk' ? '#F5A58C' : '#D2EDFF';
    const drift1 = Math.floor(tick * 0.03) % (LW + 24);
    const drift2 = Math.floor(tick * 0.02) % (LW + 28);
    const cx1 = ((18 + drift1) % (LW + 24)) - 20;
    const cx2 = ((104 + drift2) % (LW + 28)) - 24;

    p(ctx, cx1, 9, 16, 4, cloudCol);
    p(ctx, cx1 + 3, 7, 10, 2, cloudCol);
    p(ctx, cx1 + 1, 12, 14, 1, cloudSh);

    p(ctx, cx2, 12, 20, 4, cloudCol);
    p(ctx, cx2 + 5, 10, 11, 2, cloudCol);
    p(ctx, cx2 + 2, 15, 16, 1, cloudSh);
  }
}

/** 2.5D Perspective Tiled Stone Floor with converging grout lines */
function drawPerspectiveFloor(
  ctx: CanvasRenderingContext2D,
  floorY: number,
  baseCol: string,
  altCol: string,
  lineCol: string
) {
  const h = LH - floorY;
  p(ctx, 0, floorY, LW, h, baseCol);
  // Subtle perspective depth horizontal rows (tighter near back, wider near camera)
  const rows = [floorY + 3, floorY + 7, floorY + 12, floorY + 18, floorY + 25];
  for (let i = 0; i < rows.length; i++) {
    const ry = rows[i];
    if (ry >= LH) break;
    if (i % 2 === 1) {
      const nextY = rows[i + 1] ?? LH;
      p(ctx, 0, ry, LW, Math.min(LH - ry, nextY - ry), altCol);
    }
    p(ctx, 0, ry, LW, 1, lineCol);
  }
  // Converging 2.5D diagonal perspective seams from center vanishing point (x=80)
  const vanishX = 80;
  const rays = [-65, -45, -26, -11, 11, 26, 45, 65];
  for (const offset of rays) {
    for (let dy = 0; dy < h; dy += 2) {
      const t = dy / Math.max(1, h);
      const rx = Math.round(vanishX + offset * (0.42 + t * 1.15));
      if (rx >= 0 && rx < LW) {
        p(ctx, rx, floorY + dy, 1, 2, lineCol);
      }
    }
  }
}

/** 2.5D Trapezoid Perspective Runner Carpet (Exact Way of Xian Signature!) */
function drawPerspectiveCarpet(
  ctx: CanvasRenderingContext2D,
  floorY: number,
  topHalfW: number,
  botHalfW: number,
  mainCol: string,
  hiCol: string,
  trimCol: string,
  dotCol = '#FFE37A'
) {
  const h = LH - floorY;
  for (let dy = 0; dy < h; dy++) {
    const t = dy / Math.max(1, h - 1);
    const hw = Math.round(topHalfW + (botHalfW - topHalfW) * t);
    const x0 = 80 - hw;
    const w = hw * 2;
    p(ctx, x0, floorY + dy, w, 1, trimCol);
    if (w > 4) {
      p(ctx, x0 + 2, floorY + dy, w - 4, 1, dy % 4 === 0 ? hiCol : mainCol);
    }
    // Gold woven motifs down the center
    if (dy % 5 === 2 && dy > 2) {
      p(ctx, 79, floorY + dy, 2, 1, dotCol);
    }
  }
}

/** Crisp Lineless Hanging Red Palace Lantern */
function drawLantern(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  tick: number,
  color = '#E8362C'
) {
  const sway = Math.sin(tick * 0.05 + cx * 0.2) > 0.55 ? 1 : 0;
  const x = cx + sway;
  p(ctx, cx, topY, 1, 4, '#B58932'); // cord
  p(ctx, x - 2, topY + 4, 5, 1, '#F5C443'); // gold cap
  p(ctx, x - 3, topY + 5, 7, 5, color); // lantern body
  p(ctx, x - 2, topY + 6, 3, 3, '#FF784F'); // warm bright core
  p(ctx, x - 1, topY + 6, 2, 2, '#FFE07A'); // inner candle glow
  p(ctx, x - 2, topY + 10, 5, 1, '#F5C443'); // gold base
  p(ctx, x, topY + 11, 1, 3, '#E8362C'); // tassel
}

/** Crisp Lineless Pixel Tree (Seasonal vibrant colors!) */
function drawPixelTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  season: SeasonId,
  variant: 'peach' | 'pine' | 'willow' = 'peach'
) {
  // Trunk
  p(ctx, cx - 2, groundY - 12, 4, 12, '#7D4E2C');
  p(ctx, cx - 2, groundY - 12, 1, 12, '#A46A3E');
  p(ctx, cx - 4, groundY - 14, 3, 2, '#7D4E2C');
  p(ctx, cx + 1, groundY - 15, 3, 2, '#7D4E2C');

  let cDark = '#1E824C';
  let cMid = '#32B362';
  let cHi = '#73E07E';

  if (variant === 'peach') {
    if (season === 'spring') {
      cDark = '#D95382';
      cMid = '#FF7DA8';
      cHi = '#FFC2D9';
    } else if (season === 'autumn') {
      cDark = '#C94B22';
      cMid = '#F27D2C';
      cHi = '#FFC452';
    } else if (season === 'winter') {
      cDark = '#7AA8C8';
      cMid = '#BCE2F5';
      cHi = '#FFFFFF';
    }
  } else if (variant === 'pine') {
    cDark = '#156B52';
    cMid = '#229972';
    cHi = season === 'winter' ? '#EAF7FF' : '#5CD69C';
  }

  // Layered canopy clusters (strictly lineless color blocks!)
  p(ctx, cx - 10, groundY - 22, 20, 8, cDark);
  p(ctx, cx - 9, groundY - 25, 18, 7, cMid);
  p(ctx, cx - 6, groundY - 28, 12, 5, cMid);
  p(ctx, cx - 7, groundY - 26, 9, 3, cHi);
  p(ctx, cx + 2, groundY - 23, 6, 2, cHi);
}

// =========================================================================
// ANIMATED LINELESS WATER BUFFALO (Grazing & Chewing in Meadow!)
// =========================================================================

function drawLinelessGrazingBuffalo(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  tick: number
) {
  // 4-phase smooth grazing cycle:
  // 0 = stand & look, 1 = lower head to grass, 2 = munch/chew grass A, 3 = chew grass B
  const cycle = Math.floor((tick / 42) % 4);
  const tailFlick = Math.sin(tick * 0.14) > 0.45 ? 1 : 0;
  const chewJaw = cycle >= 2 && Math.floor(tick / 8) % 2 === 0 ? 1 : 0;

  // Ground shadow under buffalo
  p(ctx, bx + 2, by + 13, 18, 2, '#1D7C49');

  // Vibrant grass tuft right in front of buffalo's mouth
  p(ctx, bx - 5, by + 11, 6, 3, '#22A854');
  p(ctx, bx - 4, by + 10, 4, 2, '#5CE06D');
  p(ctx, bx - 3, by + 9, 2, 1, '#9CF584');

  // Back legs (darker cool slate-indigo, NO black outline)
  p(ctx, bx + 4, by + 9, 2, 5, '#3E465E');
  p(ctx, bx + 15, by + 9, 2, 5, '#3E465E');

  // Sturdy barrel body (3-tone slate-blue lineless pixel blocks!)
  p(ctx, bx + 3, by + 2, 16, 8, '#535D78');
  p(ctx, bx + 4, by + 1, 14, 2, '#6E7A9C'); // sunlit ridge back
  p(ctx, bx + 5, by + 2, 11, 2, '#7E8CB0'); // bright highlight
  p(ctx, bx + 3, by + 8, 16, 2, '#3D455C'); // belly shadow

  // Front legs + hooves
  p(ctx, bx + 6, by + 9, 2, 5, '#535D78');
  p(ctx, bx + 17, by + 9, 2, 5, '#535D78');
  p(ctx, bx + 6, by + 13, 2, 1, '#2D3244');
  p(ctx, bx + 17, by + 13, 2, 1, '#2D3244');

  // Tail with cute flick
  p(ctx, bx + 19, by + 3, 2, 5, '#424A63');
  p(ctx, bx + 20 + tailFlick, by + 7, 2, 2, '#2F364A');

  // Head position changes cleanly based on grazing phase!
  const headDown = cycle === 1;
  const hx = headDown ? bx - 3 : bx - 2;
  const hy = headDown ? by + 5 : by + 2;

  // Neck bridge
  p(ctx, bx + 1, hy, 4, 5, '#4A536E');
  // Head block
  p(ctx, hx, hy, 6, 5 + chewJaw, '#535D78');
  p(ctx, hx + 1, hy, 4, 2, '#6E7A9C');
  // Soft warm muzzle
  p(ctx, hx - 1, hy + 3 + chewJaw, 4, 2, '#9A8C94');
  p(ctx, hx, hy + 3 + chewJaw, 2, 1, '#C4B3BC');
  // Expressive pixel eye
  p(ctx, hx + 2, hy + 2, 1, 1, '#FFFFFF');
  // Curved ivory-gold water buffalo horns
  p(ctx, hx + 1, hy - 2, 2, 2, '#E8D5A8');
  p(ctx, hx + 4, hy - 2, 2, 2, '#E8D5A8');
  p(ctx, hx, hy - 3, 1, 2, '#FFF3D1');
  p(ctx, hx + 5, hy - 3, 1, 2, '#FFF3D1');
  // Little ear
  p(ctx, hx + 5, hy + 1, 2, 1, '#424A63');

  // Chewing bright green grass blades sticking out of mouth in phases 2 & 3!
  if (cycle >= 2) {
    p(ctx, hx - 2, hy + 4 + chewJaw, 2, 1, '#5CE06D');
    p(ctx, hx - 3, hy + 5, 1, 2, '#3AC95B');
    p(ctx, hx + 1, hy + 5 + chewJaw, 1, 2, '#78F07A');
  }
}

// =========================================================================
// SCENE BACKGROUND RENDERERS (160 × 80 Logical Pixels — Lineless & Vibrant!)
// =========================================================================

function drawRoyalChamberBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, tick: number) {
  // 1. Top Emerald-Teal Coffered Frieze with Gold '+' Tiles (Exact Screenshot Match!)
  p(ctx, 0, 0, LW, 14, '#1D5258');
  p(ctx, 0, 12, LW, 2, '#F2C144'); // crisp golden trim bar
  p(ctx, 0, 14, LW, 1, '#B88324');
  for (let gx = 4; gx < LW; gx += 12) {
    p(ctx, gx, 2, 10, 8, '#164047');
    p(ctx, gx + 1, 3, 8, 6, '#23636A');
    // Gold '+' cross ornament inside each coffer
    p(ctx, gx + 4, 4, 2, 4, '#F5C443');
    p(ctx, gx + 3, 5, 4, 2, '#F5C443');
  }

  // 2. Warm Cream-Ivory Palace Back Wall
  p(ctx, 0, 15, LW, 35, '#F2E6C4');
  p(ctx, 0, 15, LW, 3, '#E3D1A6'); // top shadow under beam
  p(ctx, 0, 44, LW, 6, '#A63329'); // red wainscot dado band
  p(ctx, 0, 43, LW, 1, '#F2C144'); // gold dado rail

  // 3. Tall Vermilion Pillars (left & right architectural rhythm)
  const pillars = [18, 48, 110, 138];
  for (const px0 of pillars) {
    p(ctx, px0, 14, 6, 36, '#C8342B');
    p(ctx, px0, 14, 2, 36, '#E85346'); // bright sunlit side
    p(ctx, px0 + 4, 14, 2, 36, '#941F1B'); // shadow side
    // Stone pillar base
    p(ctx, px0 - 1, 48, 8, 3, '#D4CBB4');
    p(ctx, px0 - 1, 48, 8, 1, '#F2ECDC');
  }

  // 4. Center Circular Moon Window overlooking Bright Garden & Plum Branch!
  const wx = 80;
  const wy = 28;
  // Sky / garden outside window
  const winSky = timeOfDay === 'night' ? '#243678' : timeOfDay === 'dusk' ? '#FFA878' : '#7AD6FF';
  p(ctx, wx - 13, wy - 11, 26, 22, '#9E2B22'); // crimson round outer frame
  p(ctx, wx - 11, wy - 12, 22, 24, '#9E2B22');
  p(ctx, wx - 11, wy - 9, 22, 18, winSky);
  p(ctx, wx - 9, wy - 10, 18, 20, winSky);
  // Bright garden foliage & plum branch visible outside
  p(ctx, wx - 10, wy + 4, 20, 5, '#34B368');
  p(ctx, wx - 8, wy + 2, 12, 3, '#5CE07E');
  p(ctx, wx + 2, wy - 5, 2, 9, '#7A4326');
  p(ctx, wx + 1, wy - 6, 5, 2, '#FF80AB');
  p(ctx, wx + 4, wy - 3, 3, 2, '#FFB8D2');
  // Window teal lattice bars
  p(ctx, wx - 11, wy - 2, 22, 1, '#226E73');
  p(ctx, wx - 11, wy + 3, 22, 1, '#226E73');
  p(ctx, wx - 4, wy - 10, 1, 20, '#226E73');
  p(ctx, wx + 4, wy - 10, 1, 20, '#226E73');
  // Gold inner ring glint
  p(ctx, wx - 1, wy - 11, 2, 1, '#F5C443');

  // 5. Left Back Wall Hanging Scroll Painting + Golden Incense Table
  p(ctx, 29, 19, 13, 19, '#FAF5E6');
  p(ctx, 28, 18, 15, 2, '#7D4B28');
  p(ctx, 28, 37, 15, 2, '#7D4B28');
  p(ctx, 30, 20, 11, 16, '#FFFDF5');
  // Plum blossom ink art on scroll
  p(ctx, 32, 23, 2, 9, '#4A3A3A');
  p(ctx, 34, 26, 4, 1, '#4A3A3A');
  p(ctx, 31, 24, 2, 2, '#F05A78');
  p(ctx, 36, 25, 2, 2, '#F05A78');
  p(ctx, 35, 29, 2, 2, '#FF88A4');
  // Little golden stand below scroll
  p(ctx, 31, 41, 9, 8, '#9C4226');
  p(ctx, 30, 40, 11, 2, '#E8A838');
  p(ctx, 34, 38, 3, 2, '#F5C443'); // incense burner

  // 6. Center Jade-Cushioned Platform Bench & Low Tea Table
  p(ctx, 56, 42, 48, 8, '#9C3226');
  p(ctx, 58, 41, 44, 2, '#2AA68E'); // vibrant jade cushion
  p(ctx, 60, 41, 40, 1, '#5CD9BD');
  p(ctx, 73, 38, 14, 3, '#B55A2E'); // tea table
  p(ctx, 76, 36, 3, 2, '#4CC2F0'); // porcelain teapot
  p(ctx, 81, 37, 2, 1, '#FFF6DC');

  // 7. Hanging Glowing Red Palace Lanterns
  drawLantern(ctx, 52, 14, tick);
  drawLantern(ctx, 108, 14, tick);

  // 8. 2.5D Perspective Warm-Grey Stone Floor + Emerald & Gold Center Runner Carpet!
  drawPerspectiveFloor(ctx, 50, '#B0A894', '#A39B86', '#8B836E');
  drawPerspectiveCarpet(ctx, 50, 9, 22, '#1E7A66', '#28947C', '#F2C144', '#FFF2A6');
}

function drawRoyalChamberFg(ctx: CanvasRenderingContext2D) {
  // Left Foreground Framing: Dark Mahogany Curio Shelf with Vibrant Cobalt Porcelain Vases!
  p(ctx, 0, 26, 17, 54, '#542A18');
  p(ctx, 15, 26, 2, 54, '#7A3E24'); // sunlit edge
  // Cubby holes & bright cobalt vases
  const shelves = [30, 42, 54, 66];
  for (let i = 0; i < shelves.length; i++) {
    const sy = shelves[i];
    p(ctx, 2, sy, 12, 9, '#3A1C0F');
    // Bright blue porcelain vase!
    const vx = i % 2 === 0 ? 4 : 7;
    p(ctx, vx, sy + 3, 5, 6, '#2A76E0');
    p(ctx, vx + 1, sy + 2, 3, 1, '#58A8FF');
    p(ctx, vx + 1, sy + 4, 2, 3, '#74BEFF');
  }

  // Right Foreground Framing: Vermilion Lacquer Stand & Sky-Blue Bonsai Pot with Plum Blossoms!
  p(ctx, 141, 48, 19, 32, '#B82E26');
  p(ctx, 140, 47, 20, 3, '#E04B3E');
  p(ctx, 142, 50, 18, 2, '#F5C443');
  // Sky-blue ceramic bonsai pot
  p(ctx, 144, 62, 14, 10, '#3C9AE8');
  p(ctx, 143, 60, 16, 3, '#72C2FF');
  p(ctx, 146, 64, 5, 5, '#68BCFF');
  // Plum blossom branch & crisp white/pink blooms reaching into scene
  p(ctx, 150, 34, 3, 27, '#6E3B24');
  p(ctx, 145, 40, 6, 2, '#6E3B24');
  p(ctx, 143, 48, 7, 2, '#6E3B24');
  const blooms = [
    [144, 38], [148, 33], [153, 36], [142, 46], [147, 44], [152, 42], [145, 52],
  ];
  for (const [bx, by] of blooms) {
    p(ctx, bx, by, 3, 3, '#FFF5F8');
    p(ctx, bx + 1, by + 1, 1, 1, '#FF6B8B');
  }
}

function drawPalaceBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 40, tick);

  // Distant Golden-Roofed Imperial Pagoda Silhouette
  p(ctx, 26, 20, 108, 28, '#D93B30');
  p(ctx, 28, 20, 104, 3, '#9E221D');
  // Upper golden glazed roof tier
  p(ctx, 36, 10, 88, 6, '#F2B824');
  p(ctx, 42, 7, 76, 4, '#FFD65C');
  p(ctx, 32, 15, 96, 3, '#C78A16');
  // Lower sweeping golden eaves
  p(ctx, 18, 22, 124, 5, '#F2B824');
  p(ctx, 14, 26, 132, 3, '#FFD65C');
  p(ctx, 22, 28, 116, 2, '#1D6B68'); // vibrant turquoise under-eave frieze

  // Grand Vermilion Palace Doors & Golden Studs
  for (let dx = 36; dx <= 116; dx += 20) {
    p(ctx, dx, 31, 12, 18, '#B82822');
    p(ctx, dx + 1, 32, 10, 16, '#DE3E34');
    p(ctx, dx + 3, 35, 2, 2, '#FFE07A');
    p(ctx, dx + 7, 35, 2, 2, '#FFE07A');
    p(ctx, dx + 3, 41, 2, 2, '#FFE07A');
    p(ctx, dx + 7, 41, 2, 2, '#FFE07A');
  }

  // White Carved Jade Balustrade
  p(ctx, 0, 44, LW, 7, '#ECECE2');
  p(ctx, 0, 44, LW, 2, '#FFFFFF');
  for (let bx = 4; bx < LW; bx += 10) {
    p(ctx, bx, 42, 3, 9, '#F7F7F0');
    p(ctx, bx + 4, 46, 5, 3, '#CBD4CE');
  }

  // 2.5D Jade-Stone Courtyard Floor + Royal Crimson & Gold Carpet
  drawPerspectiveFloor(ctx, 51, '#CBD2C6', '#BAC4B6', '#9CA89A');
  drawPerspectiveCarpet(ctx, 51, 12, 26, '#C82B2B', '#E04038', '#F5C443', '#FFF2A6');

  // Swaying Golden Palace Lanterns
  drawLantern(ctx, 30, 29, tick);
  drawLantern(ctx, 130, 29, tick);
}

function drawPalaceFg(ctx: CanvasRenderingContext2D, tick: number) {
  // Twin Crimson Framing Columns on Left & Right
  p(ctx, 0, 0, 9, LH, '#BD2B24');
  p(ctx, 7, 0, 2, LH, '#E34B3E');
  p(ctx, 0, 68, 11, 12, '#EBEAE0');

  p(ctx, LW - 9, 0, 9, LH, '#BD2B24');
  p(ctx, LW - 9, 0, 2, LH, '#E34B3E');
  p(ctx, LW - 11, 68, 11, 12, '#EBEAE0');

  drawLantern(ctx, 12, 6, tick, '#F03E2F');
  drawLantern(ctx, LW - 12, 6, tick, '#F03E2F');
}

function drawThroneHallBg(ctx: CanvasRenderingContext2D, tick: number) {
  // Coffered Golden Imperial Ceiling
  p(ctx, 0, 0, LW, 14, '#7D1E1B');
  p(ctx, 0, 12, LW, 2, '#F5C443');
  for (let gx = 4; gx < LW; gx += 14) {
    p(ctx, gx, 2, 10, 8, '#A62822');
    p(ctx, gx + 2, 4, 6, 4, '#F5C443');
  }

  // Deep Crimson-Gold Grand Wall
  p(ctx, 0, 14, LW, 37, '#9E2420');
  p(ctx, 0, 44, LW, 7, '#6E1816');

  // Coiled Golden Dragon Pillars
  for (const px0 of [20, 44, 110, 134]) {
    p(ctx, px0, 14, 7, 37, '#D4342B');
    p(ctx, px0 + 1, 14, 2, 37, '#F05648');
    // Gold dragon bands
    for (let dy = 18; dy < 46; dy += 7) {
      p(ctx, px0, dy, 7, 2, '#F5C443');
      p(ctx, px0 + 2, dy + 2, 3, 2, '#FFE882');
    }
  }

  // Golden Folding Dragon Screen & Elevated Dragon Throne
  p(ctx, 56, 17, 48, 28, '#E0A422');
  p(ctx, 58, 19, 44, 24, '#F5C443');
  p(ctx, 62, 21, 36, 20, '#FFF2B2');
  // Stylized golden dragon cloud motif on screen
  p(ctx, 68, 26, 24, 4, '#E09A1E');
  p(ctx, 73, 23, 14, 3, '#D43B2B');
  p(ctx, 77, 24, 6, 2, '#FFE882');
  // Throne Dais & Steps
  p(ctx, 64, 38, 32, 7, '#C42B24');
  p(ctx, 66, 36, 28, 3, '#F5C443');
  p(ctx, 73, 30, 14, 8, '#E8A824'); // Throne back
  p(ctx, 75, 31, 10, 5, '#FFF09E');
  p(ctx, 70, 45, 20, 6, '#F0ECE0'); // white marble steps
  p(ctx, 72, 47, 16, 2, '#D8D2C2');

  // Smoking Bronze Incense Censers
  const smokeY = Math.floor((tick / 10) % 4);
  for (const cx of [54, 102]) {
    p(ctx, cx, 42, 6, 7, '#B88428');
    p(ctx, cx + 1, 41, 4, 2, '#F5C443');
    p(ctx, cx + 2, 37 - smokeY, 2, 3, 'rgba(255,248,220,0.65)');
  }

  drawPerspectiveFloor(ctx, 51, '#C4B99B', '#B5A888', '#96896A');
  drawPerspectiveCarpet(ctx, 51, 11, 28, '#C82222', '#E0342C', '#F5C443', '#FFF5BA');
}

function drawThroneHallFg(ctx: CanvasRenderingContext2D) {
  // Golden Silk Drapes on Left & Right Edges
  p(ctx, 0, 0, 12, 42, '#C82824');
  p(ctx, 10, 0, 3, 42, '#F5C443');
  p(ctx, 0, 42, 8, 38, '#A6201C');

  p(ctx, LW - 12, 0, 12, 42, '#C82824');
  p(ctx, LW - 13, 0, 3, 42, '#F5C443');
  p(ctx, LW - 8, 42, 8, 38, '#A6201C');
}

function drawVillageRoomBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, tick: number) {
  // 1. Warm Chestnut Wooden Roof Beams (inspired by peasant cottage reference!)
  p(ctx, 0, 0, LW, 14, '#8A522B');
  p(ctx, 0, 12, LW, 2, '#693B1D');
  for (let rx = 8; rx < LW; rx += 24) {
    p(ctx, rx, 0, 6, 14, '#A86738');
    p(ctx, rx + 1, 0, 2, 13, '#C47D47');
  }

  // 2. Warm Sunlit Ochre Cottage Wall
  p(ctx, 0, 14, LW, 37, '#F0CF94');
  p(ctx, 0, 14, LW, 3, '#DFB977');
  // Side wooden posts
  p(ctx, 16, 14, 4, 37, '#8E552C');
  p(ctx, 140, 14, 4, 37, '#8E552C');

  // 3. Hanging Clusters of Bright Red Chilies & Golden Corn!
  for (const hx of [28, 114]) {
    // Red chilies
    p(ctx, hx, 13, 1, 4, '#3EA64C');
    p(ctx, hx - 2, 16, 5, 7, '#E63229');
    p(ctx, hx - 1, 17, 2, 5, '#FF6652');
    // Golden corn
    p(ctx, hx + 9, 13, 1, 4, '#C9A85C');
    p(ctx, hx + 7, 16, 5, 7, '#F5B82E');
    p(ctx, hx + 8, 17, 2, 5, '#FFE478');
  }

  // 4. Open Wooden Lattice Window looking onto Sunlit Terraced Emerald Hills!
  const winSky = timeOfDay === 'night' ? '#1E2C66' : timeOfDay === 'dusk' ? '#FF9A76' : '#58C4FF';
  p(ctx, 62, 18, 36, 22, '#965A2E'); // wood frame
  p(ctx, 64, 20, 32, 18, winSky);
  // Green terraced hills outside
  p(ctx, 64, 30, 32, 8, '#3CC462');
  p(ctx, 66, 28, 16, 3, '#5CE072');
  p(ctx, 78, 29, 18, 3, '#2EA654');
  p(ctx, 64, 34, 32, 2, '#92F084'); // terraced highlight
  // Open wooden lattice shutters
  p(ctx, 64, 20, 5, 18, '#B8723E');
  p(ctx, 65, 22, 3, 14, '#F5DFB0');
  p(ctx, 91, 20, 5, 18, '#B8723E');
  p(ctx, 92, 22, 3, 14, '#F5DFB0');

  // 5. Cozy Peasant Wooden Bed with Vibrant Blue & Crimson Quilt (Left!)
  p(ctx, 18, 38, 30, 15, '#9E5E30');
  p(ctx, 18, 35, 3, 18, '#854B24'); // headboard
  p(ctx, 45, 39, 3, 14, '#854B24'); // footboard
  p(ctx, 21, 40, 24, 7, '#2A78D6'); // vibrant royal-blue quilt
  p(ctx, 21, 40, 8, 5, '#FFF5E0'); // plump pillow
  p(ctx, 29, 41, 14, 4, '#E3463E'); // crimson floral pattern on quilt
  p(ctx, 31, 42, 10, 2, '#4C9EFF');

  // 6. Brick Hearth Stove with Animated Flickering Fire & Steaming Wok!
  p(ctx, 52, 39, 20, 13, '#CC7A56');
  p(ctx, 51, 38, 22, 2, '#E6D6B8'); // stone top
  p(ctx, 55, 35, 14, 3, '#3D4252'); // iron wok
  // Flickering fire inside stove
  const flick = Math.floor((tick / 8) % 2);
  p(ctx, 58, 43, 8, 6, '#592018');
  p(ctx, 59, 44 + flick, 6, 5 - flick, '#FF6824');
  p(ctx, 60, 45 + flick, 4, 3 - flick, '#FFE052');
  // Rising steam wisps
  const stOff = Math.floor((tick / 12) % 4);
  p(ctx, 60, 31 - stOff, 2, 2, 'rgba(255,255,255,0.65)');
  p(ctx, 64, 29 - stOff, 2, 2, 'rgba(255,255,255,0.5)');

  // 7. Wooden Dining Table & Teapot (Right Back)
  p(ctx, 94, 42, 24, 4, '#B56E38');
  p(ctx, 96, 46, 3, 8, '#8E5326');
  p(ctx, 113, 46, 3, 8, '#8E5326');
  p(ctx, 102, 39, 5, 3, '#D97C3A'); // teapot
  p(ctx, 109, 40, 3, 2, '#6CE0C8'); // teacup

  // 8. Warm 2.5D Wooden Plank Floor
  drawPerspectiveFloor(ctx, 51, '#D69952', '#C98A42', '#A86D2E');
}

function drawVillageRoomFg(ctx: CanvasRenderingContext2D) {
  // Left woven grain basket
  p(ctx, 2, 60, 12, 14, '#D9A84E');
  p(ctx, 3, 61, 10, 12, '#ECC468');
  p(ctx, 2, 59, 12, 2, '#B88432');
  // Right terracotta storage jars & farm hoe
  p(ctx, 138, 56, 14, 16, '#B85432');
  p(ctx, 140, 54, 10, 3, '#D96D42');
  p(ctx, 141, 59, 4, 7, '#E07B4F');
  p(ctx, 152, 42, 2, 32, '#8E552C'); // farm hoe handle
  p(ctx, 148, 70, 7, 3, '#7C8FA6'); // iron hoe blade
}

function drawVillageYardBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 40, tick);

  // Rolling vibrant hills
  p(ctx, 0, 28, 68, 16, '#3AB868');
  p(ctx, 12, 24, 44, 6, '#58D67C');
  p(ctx, 88, 26, 72, 18, '#2DA35C');
  p(ctx, 104, 22, 48, 6, '#48C470');

  // Peasant Cottage Porch (Left-Center)
  p(ctx, 14, 26, 56, 22, '#F2DCB0');
  p(ctx, 10, 17, 64, 10, '#C98A3E'); // warm golden thatch/tile roof
  p(ctx, 16, 13, 52, 5, '#E2A852');
  p(ctx, 32, 32, 14, 16, '#9E562C'); // wooden cottage door
  p(ctx, 29, 33, 2, 12, '#E6382E'); // red door couplets!
  p(ctx, 47, 33, 2, 12, '#E6382E');
  p(ctx, 32, 29, 14, 2, '#E6382E');
  // Cottage window
  p(ctx, 52, 32, 12, 9, '#8E5228');
  p(ctx, 54, 34, 8, 5, '#FFE896');

  // Blooming Peach/Willow Tree on Right
  drawPixelTree(ctx, 128, 48, season, 'peach');

  // Wooden Yard Fence
  p(ctx, 72, 42, 88, 2, '#B8783E');
  p(ctx, 72, 46, 88, 2, '#9E622E');
  for (let fx = 74; fx < LW; fx += 10) {
    p(ctx, fx, 39, 3, 11, '#C9894C');
  }

  // Sparkling Turquoise Creek & Bright Sunlit Yard Ground
  p(ctx, 0, 48, LW, 32, '#4AC962');
  p(ctx, 0, 48, LW, 4, '#6CE072');
  // Winding 2.5D sunlit dirt & flagstone path
  drawPerspectiveCarpet(ctx, 48, 12, 30, '#E3C388', '#F2D69E', '#C4A062', '#B59054');
  // Creek shimmer on far right
  const gl = Math.floor((tick / 12) % 3);
  p(ctx, 124, 52, 36, 7, '#2CB8D9');
  p(ctx, 128 + gl * 3, 54, 8, 1, '#B8F6FF');
}

function drawVillageYardFg(ctx: CanvasRenderingContext2D, season: SeasonId) {
  const leaf = season === 'autumn' ? '#E88C34' : season === 'winter' ? '#EBF7FF' : '#2EB858';
  const hi = season === 'autumn' ? '#FFC452' : season === 'winter' ? '#FFFFFF' : '#74EB7E';
  // Left grass tuft & wildflowers
  p(ctx, 0, 68, 18, 12, leaf);
  p(ctx, 2, 65, 10, 5, hi);
  p(ctx, 5, 67, 2, 2, '#FFE052');
  p(ctx, 11, 70, 2, 2, '#FF78A4');
  // Right foreground fence post & bush
  p(ctx, 144, 64, 16, 16, leaf);
  p(ctx, 146, 61, 12, 5, hi);
  p(ctx, 150, 66, 2, 2, '#FFE052');
}

function drawVillageMarketBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 36, tick);

  // Distant emerald hills
  p(ctx, 0, 26, LW, 14, '#36AB68');
  p(ctx, 18, 22, 48, 6, '#52CC7E');
  p(ctx, 100, 23, 52, 6, '#48BF74');

  // Vibrant Market Buildings (Teal Roof Tea House + Crimson Cloth Shop + Gold Inn)
  // Left Tea House
  p(ctx, 4, 24, 44, 26, '#F5E7C8');
  p(ctx, 0, 17, 52, 8, '#208882');
  p(ctx, 4, 14, 44, 4, '#2FB3A8');
  p(ctx, 10, 32, 32, 5, '#E34234'); // striped shop awning
  p(ctx, 14, 32, 4, 5, '#FFF5D6');
  p(ctx, 26, 32, 4, 5, '#FFF5D6');
  p(ctx, 38, 32, 4, 5, '#FFF5D6');
  p(ctx, 16, 37, 20, 13, '#7D4B28');

  // Center Inn with Golden Banner
  p(ctx, 54, 20, 52, 30, '#FCEFD4');
  p(ctx, 50, 12, 60, 9, '#C8342B');
  p(ctx, 54, 9, 52, 4, '#EB5344');
  p(ctx, 72, 25, 16, 6, '#266E5E'); // shop plaque
  p(ctx, 74, 27, 12, 2, '#FFE07A');
  p(ctx, 64, 35, 32, 15, '#A66232');
  p(ctx, 74, 37, 12, 13, '#522C16');

  // Right Herb Shop
  p(ctx, 112, 24, 44, 26, '#F2E5C6');
  p(ctx, 108, 17, 52, 8, '#2C75B8');
  p(ctx, 112, 14, 44, 4, '#4CA0E8');
  p(ctx, 118, 32, 30, 5, '#F0A82C');
  p(ctx, 124, 37, 18, 13, '#7A4A26');

  // Festive String Lanterns
  drawLantern(ctx, 48, 22, tick);
  drawLantern(ctx, 110, 22, tick);

  // 2.5D Cobblestone Market Street
  drawPerspectiveFloor(ctx, 50, '#C7BDA4', '#B8AE94', '#9A9078');
  drawPerspectiveCarpet(ctx, 50, 14, 32, '#D8CEB4', '#E5DCC2', '#A89E84', '#C2B89E');
}

function drawVillageMarketFg(ctx: CanvasRenderingContext2D, tick: number) {
  // Foreground wooden stall edge on left & blossom branch on right
  p(ctx, 0, 54, 14, 26, '#8E5228');
  p(ctx, 0, 51, 16, 4, '#E34638');
  p(ctx, 4, 51, 4, 4, '#FFF3D4');
  drawLantern(ctx, 16, 12, tick);

  p(ctx, 146, 0, 14, 18, '#2E9E56');
  p(ctx, 140, 4, 12, 10, '#FF7DA8');
  p(ctx, 144, 6, 6, 4, '#FFD2E4');
}

function drawClassroomBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, tick: number) {
  // Honey-wood beams & crimson silk swags
  p(ctx, 0, 0, LW, 12, '#8F562C');
  p(ctx, 0, 10, LW, 2, '#6E3F1E');
  // Crimson silk ceiling swags
  for (let sx = 14; sx < 134; sx += 40) {
    p(ctx, sx, 12, 32, 4, '#DE4A38');
    p(ctx, sx + 4, 16, 24, 2, '#F26B52');
  }

  // Warm cream wood-paneled wall
  p(ctx, 0, 12, LW, 39, '#F2E3BE');
  p(ctx, 0, 41, LW, 10, '#C48A4B');

  // Twin Open Lattice Windows showing Bright Emerald Bamboo Garden!
  const winSky = timeOfDay === 'night' ? '#20306B' : '#7AD8FF';
  for (const wx of [22, 74]) {
    p(ctx, wx, 17, 34, 22, '#965A2E');
    p(ctx, wx + 2, 19, 30, 18, winSky);
    // Bright green bamboo stalks outside window
    p(ctx, wx + 6, 19, 2, 18, '#36B85C');
    p(ctx, wx + 12, 19, 2, 18, '#5CE072');
    p(ctx, wx + 22, 22, 8, 15, '#42C968');
    p(ctx, wx + 2, 32, 30, 5, '#EAE0C6'); // garden wall
    // Open shutters
    p(ctx, wx + 2, 19, 4, 18, '#B8723E');
    p(ctx, wx + 28, 19, 4, 18, '#B8723E');
  }

  // Painted Landscape Folding Screen & Teacher Dais (Right)
  p(ctx, 118, 22, 32, 26, '#8E552C');
  p(ctx, 120, 24, 28, 22, '#FAF3DC');
  p(ctx, 124, 34, 10, 10, '#3AA87E'); // painted emerald peaks
  p(ctx, 134, 30, 12, 14, '#2B8C6E');
  p(ctx, 116, 44, 36, 7, '#B57238'); // teacher desk
  p(ctx, 122, 41, 8, 3, '#FFF8E2'); // open scroll

  // Wooden Pillars + Glowing Warm Paper Lanterns
  for (const px0 of [14, 62, 112]) {
    p(ctx, px0, 12, 5, 39, '#A66634');
    p(ctx, px0, 12, 2, 39, '#C78248');
    drawLantern(ctx, px0 + 2, 14, tick, '#F5A623');
  }

  // 2.5D Golden-Straw Tatami Mat Floor with Emerald Borders!
  drawPerspectiveFloor(ctx, 51, '#E6CD82', '#DBC072', '#2E8A63');

  // Low Wooden Scholar Desks with Scrolls on Left Floor
  for (const [dx, dy] of [[18, 56], [42, 62]]) {
    p(ctx, dx, dy, 20, 5, '#B56E38');
    p(ctx, dx + 2, dy + 5, 2, 5, '#8A4F24');
    p(ctx, dx + 16, dy + 5, 2, 5, '#8A4F24');
    p(ctx, dx + 4, dy - 1, 10, 2, '#FFF9E8'); // scroll
    p(ctx, dx + 15, dy - 1, 2, 2, '#2B4C7E'); // inkstone
  }
}

function drawClassroomFg(ctx: CanvasRenderingContext2D) {
  // Left bookshelf edge & right crimson drape
  p(ctx, 0, 22, 10, 58, '#7A4522');
  p(ctx, 2, 28, 6, 5, '#2E9682'); // bound books
  p(ctx, 2, 38, 6, 5, '#D94238');
  p(ctx, 2, 48, 6, 5, '#F0B832');

  p(ctx, LW - 8, 0, 8, 52, '#D44234');
  p(ctx, LW - 8, 0, 2, 52, '#F26B52');
}

function drawMeadowBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 36, tick);

  // Layered Vibrant Teal-Emerald Countryside Hills
  const h1 = season === 'autumn' ? '#D98E32' : season === 'winter' ? '#A4C8DE' : '#32A86E';
  const h2 = season === 'autumn' ? '#E8A842' : season === 'winter' ? '#CBE4F2' : '#45C974';
  const grassMain = season === 'autumn' ? '#C4A83A' : season === 'winter' ? '#D9ECF5' : '#4AD45E';
  const grassHi = season === 'autumn' ? '#E8CA52' : season === 'winter' ? '#F2FAFF' : '#7BF07C';

  p(ctx, 0, 24, 72, 16, h1);
  p(ctx, 10, 20, 44, 6, h2);
  p(ctx, 64, 26, 96, 14, h1);
  p(ctx, 88, 21, 56, 7, h2);

  // Lush Vibrant Meadow Lawn
  p(ctx, 0, 38, LW, 42, grassMain);
  p(ctx, 0, 38, LW, 4, grassHi);

  // Shimmering Turquoise Lotus Pond with Pink Blossoms (Left-Mid!)
  p(ctx, 8, 43, 52, 16, '#28B6D9');
  p(ctx, 12, 45, 44, 12, '#44D2F0');
  const shim = Math.floor((tick / 14) % 4);
  p(ctx, 18 + shim * 2, 48, 10, 1, '#C4FAFF');
  p(ctx, 34 - shim, 53, 8, 1, '#C4FAFF');
  // Floating emerald lily pads & vibrant pink lotus flowers
  p(ctx, 14, 49, 6, 3, '#26A654');
  p(ctx, 16, 48, 3, 2, '#FF78A8');
  p(ctx, 42, 47, 7, 3, '#26A654');
  p(ctx, 44, 46, 3, 2, '#FF94BC');
  p(ctx, 28, 54, 6, 2, '#26A654');

  // Wooden Rustic Fence & Blooming Tree on Right
  p(ctx, 90, 40, 70, 2, '#B87A42');
  for (let fx = 94; fx < LW; fx += 12) {
    p(ctx, fx, 37, 3, 9, '#C98C52');
  }
  drawPixelTree(ctx, 140, 48, season, 'peach');

  // 2.5D Sunlit Countryside Dirt Path
  drawPerspectiveCarpet(ctx, 56, 16, 36, '#E0C284', '#F0D49B', '#B89658', '#C9A86A');

  // Animated Lineless Pixel Water Buffalo Grazing & Chewing Grass!
  drawLinelessGrazingBuffalo(ctx, 108, 46, tick);
}

function drawMeadowFg(ctx: CanvasRenderingContext2D, season: SeasonId) {
  const reed = season === 'autumn' ? '#D99438' : season === 'winter' ? '#B2D4E8' : '#249E52';
  const hi = season === 'autumn' ? '#FFD066' : season === 'winter' ? '#FFFFFF' : '#6CF078';
  // Left foreground swaying reeds & wildflowers
  p(ctx, 0, 62, 14, 18, reed);
  p(ctx, 3, 56, 2, 16, hi);
  p(ctx, 8, 59, 2, 14, hi);
  p(ctx, 5, 68, 2, 2, '#FFE04A');
  p(ctx, 11, 72, 2, 2, '#FF78A8');

  // Right foreground lush grass & blossoms
  p(ctx, 144, 64, 16, 16, reed);
  p(ctx, 148, 60, 10, 6, hi);
  p(ctx, 150, 66, 2, 2, '#FFE04A');
}

function drawAcademyBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 38, tick);

  // Swaying Bamboo Grove Backdrop
  const sway = Math.sin(tick * 0.05) > 0.5 ? 1 : 0;
  for (let bx = 6; bx < LW; bx += 14) {
    p(ctx, bx + sway, 10, 2, 38, '#28A65C');
    p(ctx, bx + 4, 14, 2, 34, '#44CC72');
    p(ctx, bx - 2 + sway, 14, 6, 3, '#6CF08A');
  }

  // Jade-Roofed Study Pavilion (Center)
  p(ctx, 42, 24, 76, 26, '#F7EED4');
  p(ctx, 34, 16, 92, 9, '#1E8276');
  p(ctx, 42, 12, 76, 5, '#2EAB9B');
  p(ctx, 30, 24, 100, 2, '#F5C443');
  // Red columns & Golden Academy Plaque
  for (const cx of [46, 66, 90, 110]) {
    p(ctx, cx, 26, 4, 24, '#C83B30');
  }
  p(ctx, 70, 27, 20, 6, '#1E524A');
  p(ctx, 73, 29, 14, 2, '#FFE07A');

  drawLantern(ctx, 56, 26, tick);
  drawLantern(ctx, 102, 26, tick);

  // 2.5D Pale Stone Academy Courtyard
  drawPerspectiveFloor(ctx, 50, '#D4D9CE', '#C4CCC0', '#9EA89B');
  drawPerspectiveCarpet(ctx, 50, 10, 24, '#248272', '#34A38E', '#F2C144', '#FFF2A6');
}

function drawAcademyFg(ctx: CanvasRenderingContext2D) {
  // Crisp Emerald Bamboo Stalks Framing Left & Right
  for (const bx of [3, 9, 148, 154]) {
    p(ctx, bx, 0, 3, LH, '#1F8C52');
    p(ctx, bx, 0, 1, LH, '#52D97C');
    for (let ny = 10; ny < LH; ny += 14) {
      p(ctx, bx - 1, ny, 5, 1, '#9CF5A4');
    }
  }
}

function drawCapitalBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 36, tick);

  // Majestic Multi-Tier Imperial Capital Gate in Distance!
  p(ctx, 46, 20, 68, 28, '#C8342B');
  p(ctx, 38, 14, 84, 7, '#F0B624');
  p(ctx, 48, 8, 64, 6, '#FFD85E');
  p(ctx, 70, 32, 20, 16, '#422026'); // grand arched gateway
  p(ctx, 72, 30, 16, 4, '#422026');

  // Bustling Side Noble Roofs & Fluttering Banners
  p(ctx, 0, 24, 40, 26, '#F2E5C6');
  p(ctx, 0, 18, 44, 7, '#227C8A');
  p(ctx, 120, 24, 40, 26, '#F2E5C6');
  p(ctx, 116, 18, 44, 7, '#227C8A');

  const flap = Math.sin(tick * 0.1) > 0 ? 1 : 0;
  for (const bx of [26, 42, 114, 130]) {
    p(ctx, bx, 26, 2, 22, '#8C4E26');
    p(ctx, bx + 2, 27, 5 + flap, 9, '#E8362C');
    p(ctx, bx + 3, 29, 3, 5, '#FFE07A');
  }

  // Grand 2.5D Stone Capital Boulevard
  drawPerspectiveFloor(ctx, 48, '#C8C2B2', '#B8B1A0', '#968F7E');
  drawPerspectiveCarpet(ctx, 48, 14, 34, '#DCD5C2', '#EAE4D2', '#B5A888', '#F2C144');
}

function drawCapitalFg(ctx: CanvasRenderingContext2D, tick: number) {
  p(ctx, 0, 0, 10, LH, '#BD2D26');
  p(ctx, 8, 0, 2, LH, '#F5C443');
  p(ctx, LW - 10, 0, 10, LH, '#BD2D26');
  p(ctx, LW - 10, 0, 2, LH, '#F5C443');
  drawLantern(ctx, 14, 8, tick);
  drawLantern(ctx, LW - 14, 8, tick);
}

function drawSectBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 46, tick);

  // Floating Jade Spirit Peaks rising above a Sea of Sunlit Clouds!
  const hover = Math.round(Math.sin(tick * 0.04) * 1);
  // Left floating peak
  p(ctx, 14, 16 + hover, 22, 16, '#28967E');
  p(ctx, 18, 12 + hover, 14, 5, '#46C9A6');
  p(ctx, 18, 32 + hover, 14, 4, '#1B6B5C');
  // Right floating peak
  p(ctx, 124, 14 - hover, 24, 18, '#28967E');
  p(ctx, 128, 10 - hover, 16, 5, '#46C9A6');
  p(ctx, 128, 32 - hover, 16, 4, '#1B6B5C');

  // Billowing Sea of Sunlit Clouds
  const cloudDrift = Math.floor((tick * 0.08) % 24);
  for (let cx = -24; cx < LW + 24; cx += 24) {
    p(ctx, cx + cloudDrift, 36, 20, 8, '#FFFFFF');
    p(ctx, cx + 4 + cloudDrift, 33, 12, 4, '#EAF8FF');
    p(ctx, cx + 2 + cloudDrift, 42, 18, 5, '#B8E4FA');
  }

  // Azure Immortal Pavilion & Glowing Spirit Sword Monument
  p(ctx, 48, 22, 64, 26, '#F5FAF8');
  p(ctx, 40, 15, 80, 8, '#1B8C9E');
  p(ctx, 48, 11, 64, 5, '#38C2D6');
  p(ctx, 44, 22, 72, 2, '#F5C443');
  // Glowing Giant Sword Monument in center!
  const pulse = Math.sin(tick * 0.12) > 0 ? '#9CF9FF' : '#58E8DC';
  p(ctx, 77, 16, 6, 30, '#D4F2F8');
  p(ctx, 79, 14, 2, 28, pulse);
  p(ctx, 75, 42, 10, 4, '#F5C443');

  // 2.5D White-Jade Immortal Plaza with Golden Taiji Inlay
  drawPerspectiveFloor(ctx, 48, '#E4F0EE', '#D2E4E2', '#9EC2BF');
  drawPerspectiveCarpet(ctx, 48, 12, 26, '#26A89A', '#40C9B8', '#FFE07A', '#FFFFFF');
}

function drawSectFg(ctx: CanvasRenderingContext2D) {
  // Cliff Spirit Pine Boughs on Left & Right
  p(ctx, 0, 56, 18, 24, '#18785C');
  p(ctx, 2, 52, 12, 6, '#3CC994');
  p(ctx, 142, 56, 18, 24, '#18785C');
  p(ctx, 146, 52, 12, 6, '#3CC994');
}

function drawValleyBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 36, tick);

  // Lush Jade Valley Cliffs
  p(ctx, 0, 18, 58, 34, '#248C64');
  p(ctx, 4, 15, 44, 6, '#46C986');
  p(ctx, 98, 16, 62, 36, '#248C64');
  p(ctx, 104, 13, 52, 6, '#46C986');

  // Animated Cascading Turquoise Waterfall in Center!
  p(ctx, 64, 16, 32, 34, '#2AB8E0');
  p(ctx, 70, 16, 20, 34, '#5CE0FF');
  const wf = Math.floor((tick / 4) % 6);
  for (let wy = 16 + wf; wy < 50; wy += 6) {
    p(ctx, 72, wy, 4, 3, '#DDFBFF');
    p(ctx, 82, wy + 2, 5, 2, '#FFFFFF');
  }
  // Misty Spirit Pool
  p(ctx, 46, 46, 68, 8, '#46D4F0');
  p(ctx, 56, 48, 48, 3, '#DDFBFF');

  // Blooming Peach Trees & Glowing Spirit Herbs
  drawPixelTree(ctx, 24, 50, 'spring', 'peach');
  drawPixelTree(ctx, 136, 50, 'spring', 'peach');

  // 2.5D Mossy Stone Valley Path
  drawPerspectiveFloor(ctx, 52, '#54C472', '#42B062', '#2E8C4E');
  drawPerspectiveCarpet(ctx, 52, 12, 28, '#CFC9B2', '#E0DAC2', '#9C9680', '#78F0C8');
}

function drawValleyFg(ctx: CanvasRenderingContext2D, tick: number) {
  const glow = Math.sin(tick * 0.12) > 0 ? '#9CFFEA' : '#4CF0C8';
  // Giant glowing spirit lotus & herbs on foreground corners
  p(ctx, 0, 62, 18, 18, '#1E8A56');
  p(ctx, 4, 58, 8, 5, '#FF78A8');
  p(ctx, 6, 56, 4, 3, '#FFE0F0');
  p(ctx, 12, 64, 3, 3, glow);

  p(ctx, 142, 62, 18, 18, '#1E8A56');
  p(ctx, 148, 57, 6, 6, glow);
  p(ctx, 150, 55, 2, 3, '#FFF8C4');
}

function drawForestBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 34, tick);

  // Layered Vibrant Emerald-Teal Pine Canopy
  for (let tx = 4; tx < LW; tx += 18) {
    p(ctx, tx, 20, 4, 32, '#6E4226');
    p(ctx, tx - 6, 12, 16, 18, '#1A7858');
    p(ctx, tx - 4, 8, 12, 12, '#2BA672');
    p(ctx, tx - 2, 6, 8, 6, '#58D68D');
  }

  // Warm Golden Sunbeams Slanting Down
  ctx.save();
  ctx.globalAlpha = 0.22;
  p(ctx, 36, 0, 14, 56, '#FFF2A6');
  p(ctx, 96, 0, 18, 56, '#FFF2A6');
  ctx.restore();

  // Glowing Lavender & Cyan Spirit Mushrooms
  const mGlow = Math.sin(tick * 0.1) > 0 ? '#78FFF0' : '#D980FF';
  for (const [mx, my] of [[28, 46], [126, 44], [134, 48]]) {
    p(ctx, mx, my + 2, 2, 3, '#E8E4F0');
    p(ctx, mx - 2, my, 6, 3, mGlow);
  }

  // 2.5D Mossy Forest Trail
  drawPerspectiveFloor(ctx, 50, '#2E965C', '#247E4C', '#1A623B');
  drawPerspectiveCarpet(ctx, 50, 10, 26, '#B8A886', '#CCBC99', '#7D6E52', '#E0D2B2');
}

function drawForestFg(ctx: CanvasRenderingContext2D) {
  // Mossy boulders & bright emerald ferns
  p(ctx, 0, 62, 16, 18, '#5C7278');
  p(ctx, 2, 60, 10, 5, '#46C978');
  p(ctx, 144, 60, 16, 20, '#1C7E4C');
  p(ctx, 146, 56, 12, 6, '#58E088');
}

function drawAbyssBg(ctx: CanvasRenderingContext2D, tick: number) {
  // Vibrant Crimson-Violet Volcanic Demon Sky
  p(ctx, 0, 0, LW, 14, '#2A1242');
  p(ctx, 0, 14, LW, 14, '#59164A');
  p(ctx, 0, 28, LW, 14, '#A82042');
  p(ctx, 0, 42, LW, 10, '#EB4A38');

  // Jagged Obsidian Volcanic Peaks
  p(ctx, 8, 18, 28, 34, '#361A42');
  p(ctx, 16, 10, 12, 10, '#4E245C');
  p(ctx, 118, 16, 34, 36, '#361A42');
  p(ctx, 128, 8, 14, 10, '#4E245C');

  // Glowing Molten Magma River
  const lava = Math.floor((tick / 10) % 2);
  p(ctx, 42, 42, 76, 8, '#FF5A24');
  p(ctx, 52 + lava * 4, 44, 24, 3, '#FFE052');
  p(ctx, 86 - lava * 3, 46, 20, 2, '#FFE052');

  // Floating Vivid Ruby Demon Crystals
  const hover = Math.round(Math.sin(tick * 0.08) * 2);
  for (const [cx, cy] of [[42, 20], [112, 18]]) {
    p(ctx, cx, cy + hover, 6, 12, '#E82658');
    p(ctx, cx + 1, cy - 2 + hover, 4, 16, '#FF5280');
    p(ctx, cx + 2, cy + hover, 2, 8, '#FFC4D6');
  }

  // 2.5D Obsidian Cliff Dais with Glowing Crimson Runes
  drawPerspectiveFloor(ctx, 50, '#3C2848', '#2E1E38', '#6B2446');
  drawPerspectiveCarpet(ctx, 50, 10, 24, '#541E3A', '#7A284C', '#FF4D6A', '#FFE07A');
}

function drawAbyssFg(ctx: CanvasRenderingContext2D) {
  // Glowing Ruby Crystal Spires Framing Left & Right
  p(ctx, 0, 50, 12, 30, '#B81C48');
  p(ctx, 4, 42, 6, 38, '#FF4778');
  p(ctx, 6, 46, 2, 20, '#FFC4D6');

  p(ctx, 148, 50, 12, 30, '#B81C48');
  p(ctx, 150, 42, 6, 38, '#FF4778');
  p(ctx, 152, 46, 2, 20, '#FFC4D6');
}

function drawEclipseBg(ctx: CanvasRenderingContext2D, tick: number) {
  // Royal-Indigo Celestial Starlight Sky
  p(ctx, 0, 0, LW, 18, '#161A4A');
  p(ctx, 0, 18, LW, 16, '#28246E');
  p(ctx, 0, 34, LW, 16, '#482E8A');

  // Twinkling Pixel Stars
  for (let i = 0; i < 16; i++) {
    const sx = (i * 23 + 7) % LW;
    const sy = (i * 11 + 4) % 36;
    p(ctx, sx, sy, 1, 1, (tick + i * 7) % 24 < 12 ? '#FFF6B8' : '#78F0FF');
  }

  // Dramatic Crimson-Gold Solar Eclipse in Center Sky!
  p(ctx, 70, 7, 20, 20, '#FF4D58');
  p(ctx, 72, 9, 16, 16, '#FFD65C');
  p(ctx, 74, 11, 12, 12, '#1A1840');

  // Levitating Cyan-Rune Monoliths
  const hov = Math.round(Math.sin(tick * 0.06) * 2);
  for (const mx of [22, 128]) {
    p(ctx, mx, 18 + hov, 10, 24, '#3A3E6E');
    p(ctx, mx + 2, 20 + hov, 6, 20, '#4E5694');
    p(ctx, mx + 4, 24 + hov, 2, 12, '#6CF8FF');
  }

  // 2.5D Starlight Obsidian Dais
  drawPerspectiveFloor(ctx, 50, '#2C2E5A', '#22244A', '#4B56A6');
  drawPerspectiveCarpet(ctx, 50, 12, 26, '#32428A', '#445CB8', '#6CF8FF', '#FFE680');
}

function drawEclipseFg(ctx: CanvasRenderingContext2D) {
  p(ctx, 0, 44, 12, 36, '#262854');
  p(ctx, 8, 48, 2, 24, '#6CF8FF');
  p(ctx, 148, 44, 12, 36, '#262854');
  p(ctx, 150, 48, 2, 24, '#6CF8FF');
}

function drawAscensionAltarBg(ctx: CanvasRenderingContext2D, tick: number) {
  // Twilight Indigo-Violet Starry Sky -> Rose-Gold Horizon (matches Breakthrough Altar!)
  p(ctx, 0, 0, LW, 14, '#1B1D54');
  p(ctx, 0, 14, LW, 12, '#3A287A');
  p(ctx, 0, 26, LW, 10, '#7A3B8E');
  p(ctx, 0, 36, LW, 10, '#D46A8E');
  p(ctx, 0, 46, LW, 6, '#F5B084');

  // Twinkling Stars
  for (const [sx, sy] of [[18, 6], [44, 10], [72, 4], [106, 8], [138, 6], [92, 14]]) {
    p(ctx, sx, sy, 1, 1, '#FFF8CC');
  }

  // Towering Immortal Mountain Peaks on Left & Right
  p(ctx, 10, 16, 28, 34, '#4B3675');
  p(ctx, 16, 11, 16, 8, '#6B4E9E');
  p(ctx, 20, 11, 8, 4, '#36B87A'); // emerald peak moss

  p(ctx, 122, 18, 30, 32, '#4B3675');
  p(ctx, 128, 12, 18, 8, '#6B4E9E');
  p(ctx, 132, 12, 8, 4, '#36B87A');

  // Billowing Sea of Glowing Clouds
  const cd = Math.floor((tick * 0.08) % 20);
  for (let cx = -20; cx < LW + 20; cx += 20) {
    p(ctx, cx + cd, 41, 18, 8, '#F2E6FA');
    p(ctx, cx + 4 + cd, 38, 10, 4, '#FFFFFF');
    p(ctx, cx + 2 + cd, 46, 16, 6, '#BFAEE0');
  }

  // Ancient 2.5D Stone Cliff Altar Terrace
  drawPerspectiveFloor(ctx, 50, '#B0B8B2', '#9BA6A0', '#74827D');
  p(ctx, 0, 50, LW, 2, '#D8E2DC'); // crisp sunlit cliff rim

  // Animated Glowing Cyan-and-Gold Dao Formation Ring in Center!
  const pulse = Math.sin(tick * 0.14) > 0;
  const ringCyan = pulse ? '#7CF9FF' : '#40D9F0';
  const ringGold = pulse ? '#FFF08A' : '#F5C443';
  p(ctx, 48, 56, 64, 16, '#849492');
  p(ctx, 52, 57, 56, 14, ringCyan);
  p(ctx, 56, 59, 48, 10, '#96A6A2');
  p(ctx, 62, 60, 36, 8, ringGold);
  p(ctx, 68, 62, 24, 4, '#A4B4B0');
  p(ctx, 74, 63, 12, 2, ringCyan);

  // Twin Stone Rune Steles & Smoking Bronze Censers
  const smoke = Math.floor((tick / 10) % 4);
  for (const sx of [24, 128]) {
    p(ctx, sx, 38, 8, 15, '#B8C2BC');
    p(ctx, sx + 2, 41, 4, 9, '#6CF0DC'); // glowing stele rune
    const cx = sx < 80 ? sx + 10 : sx - 8;
    p(ctx, cx, 46, 6, 7, '#B88428');
    p(ctx, cx + 1, 45, 4, 2, '#F5C443');
    p(ctx, cx + 2, 40 - smoke, 2, 4, 'rgba(255,250,230,0.7)');
  }
}

function drawAscensionAltarFg(ctx: CanvasRenderingContext2D) {
  // Gnarled Emerald Cliff Pine Boughs framing Bottom Corners
  p(ctx, 0, 54, 16, 26, '#1D7E52');
  p(ctx, 2, 50, 12, 6, '#4CE088');
  p(ctx, 144, 54, 16, 26, '#1D7E52');
  p(ctx, 146, 50, 12, 6, '#4CE088');
}

function drawCaveBg(ctx: CanvasRenderingContext2D, tick: number) {
  p(ctx, 0, 0, LW, 52, '#222845');
  p(ctx, 16, 10, 128, 42, '#2E365E');
  // Glowing turquoise & amethyst spirit crystal veins!
  const glow = Math.sin(tick * 0.1) > 0 ? '#80FFF4' : '#40DCE0';
  for (const [cx, cy] of [[24, 26], [76, 18], [126, 28]]) {
    p(ctx, cx, cy, 8, 16, '#26A8B8');
    p(ctx, cx + 2, cy - 4, 4, 20, glow);
  }
  drawPerspectiveFloor(ctx, 50, '#444E78', '#384066', '#282E4D');
  drawPerspectiveCarpet(ctx, 50, 10, 22, '#286E82', '#3896AD', '#78FFF0', '#FFFFFF');
}

function drawAuctionBg(ctx: CanvasRenderingContext2D, tick: number) {
  p(ctx, 0, 0, LW, 50, '#7A1B2E');
  p(ctx, 0, 12, LW, 2, '#F5C443');
  // Velvet Stage & Golden Arch
  p(ctx, 44, 16, 72, 34, '#A8223A');
  p(ctx, 42, 14, 76, 3, '#F5C443');
  p(ctx, 64, 34, 32, 16, '#C88A22'); // auction pedestal
  p(ctx, 74, 28, 12, 6, '#6CF8FF'); // glowing treasure aura
  drawLantern(ctx, 30, 14, tick, '#F5B82E');
  drawLantern(ctx, 130, 14, tick, '#F5B82E');
  drawPerspectiveFloor(ctx, 50, '#5E1C2A', '#4A1520', '#8C3242');
  drawPerspectiveCarpet(ctx, 50, 12, 28, '#C82238', '#E6384E', '#F5C443', '#FFF2A6');
}

function drawRuinsBg(ctx: CanvasRenderingContext2D, timeOfDay: SceneTimeOfDay, season: SeasonId, tick: number) {
  drawSkyBands(ctx, timeOfDay, season, 40, tick);
  // Broken Ancient Jade-Moss Archway
  p(ctx, 32, 20, 12, 32, '#9BA69E');
  p(ctx, 116, 18, 12, 34, '#9BA69E');
  p(ctx, 28, 16, 52, 6, '#B4BFB6');
  p(ctx, 92, 16, 40, 6, '#B4BFB6');
  // Moss & glowing ancient rune
  p(ctx, 34, 24, 8, 4, '#3EC46E');
  p(ctx, 118, 28, 8, 5, '#3EC46E');
  const rGlow = Math.sin(tick * 0.1) > 0 ? '#FFE878' : '#74F0D8';
  p(ctx, 76, 34, 8, 16, '#88968E');
  p(ctx, 79, 38, 2, 8, rGlow);
  drawPerspectiveFloor(ctx, 50, '#789E72', '#648A60', '#4A6E48');
  drawPerspectiveCarpet(ctx, 50, 12, 28, '#B8B6A4', '#CCCAB8', '#8C8A78', '#52C472');
}

function drawExamBg(ctx: CanvasRenderingContext2D, tick: number) {
  p(ctx, 0, 0, LW, 50, '#EBE0C4');
  p(ctx, 0, 0, LW, 12, '#8F2420');
  p(ctx, 0, 12, LW, 2, '#F5C443');
  // Golden Imperial Exam Plaque ("金榜題名")
  p(ctx, 56, 16, 48, 10, '#1D524A');
  p(ctx, 58, 18, 44, 6, '#286E62');
  p(ctx, 64, 20, 32, 2, '#FFE07A');
  // Red-lacquered exam booths
  for (const bx of [16, 46, 102, 130]) {
    p(ctx, bx, 32, 16, 18, '#B8342A');
    p(ctx, bx + 2, 38, 12, 3, '#E8C27A'); // desk
    p(ctx, bx + 5, 36, 6, 2, '#FFFFFF'); // exam paper
  }
  drawLantern(ctx, 40, 14, tick);
  drawLantern(ctx, 120, 14, tick);
  drawPerspectiveFloor(ctx, 50, '#CFC6AE', '#BFB69E', '#9C947E');
  drawPerspectiveCarpet(ctx, 50, 10, 24, '#246E5C', '#34947C', '#F5C443', '#FFF2A6');
}

// =========================================================================
// PUBLIC SCENE RENDERING API (Background + Foreground + Parallax Travel)
// =========================================================================

export function drawLinelessSceneBackground(
  ctx: CanvasRenderingContext2D,
  sceneKey: string,
  timeOfDay: SceneTimeOfDay,
  season: SeasonId,
  tick: number
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.scale(4, 4); // Exact 160×80 -> 640×320 integer pixel lock!

  switch (sceneKey) {
    case 'royal_chamber':
      drawRoyalChamberBg(ctx, timeOfDay, tick);
      break;
    case 'palace':
      drawPalaceBg(ctx, timeOfDay, season, tick);
      break;
    case 'throne_hall':
      drawThroneHallBg(ctx, tick);
      break;
    case 'village_room':
      drawVillageRoomBg(ctx, timeOfDay, tick);
      break;
    case 'village_yard':
      drawVillageYardBg(ctx, timeOfDay, season, tick);
      break;
    case 'village':
      drawVillageMarketBg(ctx, timeOfDay, season, tick);
      break;
    case 'classroom':
      drawClassroomBg(ctx, timeOfDay, tick);
      break;
    case 'meadow':
      drawMeadowBg(ctx, timeOfDay, season, tick);
      break;
    case 'academy':
      drawAcademyBg(ctx, timeOfDay, season, tick);
      break;
    case 'capital':
      drawCapitalBg(ctx, timeOfDay, season, tick);
      break;
    case 'sect':
      drawSectBg(ctx, timeOfDay, season, tick);
      break;
    case 'valley':
      drawValleyBg(ctx, timeOfDay, season, tick);
      break;
    case 'forest':
      drawForestBg(ctx, timeOfDay, season, tick);
      break;
    case 'abyss':
      drawAbyssBg(ctx, tick);
      break;
    case 'eclipse':
      drawEclipseBg(ctx, tick);
      break;
    case 'ascension_altar':
      drawAscensionAltarBg(ctx, tick);
      break;
    case 'cave':
      drawCaveBg(ctx, tick);
      break;
    case 'auction':
      drawAuctionBg(ctx, tick);
      break;
    case 'ruins':
      drawRuinsBg(ctx, timeOfDay, season, tick);
      break;
    case 'exam':
      drawExamBg(ctx, tick);
      break;
    default:
      drawVillageMarketBg(ctx, timeOfDay, season, tick);
      break;
  }

  ctx.restore();
}

/**
 * Draws Foreground 2.5D Framing Elements OVER the characters for true depth!
 */
export function drawLinelessSceneForeground(
  ctx: CanvasRenderingContext2D,
  sceneKey: string,
  season: SeasonId,
  tick: number
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.scale(4, 4);

  switch (sceneKey) {
    case 'royal_chamber':
      drawRoyalChamberFg(ctx);
      break;
    case 'palace':
      drawPalaceFg(ctx, tick);
      break;
    case 'throne_hall':
      drawThroneHallFg(ctx);
      break;
    case 'village_room':
      drawVillageRoomFg(ctx);
      break;
    case 'village_yard':
      drawVillageYardFg(ctx, season);
      break;
    case 'village':
      drawVillageMarketFg(ctx, tick);
      break;
    case 'classroom':
      drawClassroomFg(ctx);
      break;
    case 'meadow':
      drawMeadowFg(ctx, season);
      break;
    case 'academy':
      drawAcademyFg(ctx);
      break;
    case 'capital':
      drawCapitalFg(ctx, tick);
      break;
    case 'sect':
      drawSectFg(ctx);
      break;
    case 'valley':
      drawValleyFg(ctx, tick);
      break;
    case 'forest':
      drawForestFg(ctx);
      break;
    case 'abyss':
      drawAbyssFg(ctx);
      break;
    case 'eclipse':
      drawEclipseFg(ctx);
      break;
    case 'ascension_altar':
      drawAscensionAltarFg(ctx);
      break;
    default:
      break;
  }

  ctx.restore();
}

/**
 * Vibrant 2.5D Parallax Scrolling Travel Scene (Walk / Qinggong / Sword Flight)
 */
export function drawLinelessTravelScene(
  ctx: CanvasRenderingContext2D,
  travelMode: 'walk' | 'qinggong' | 'sword_flight',
  timeOfDay: SceneTimeOfDay,
  season: SeasonId,
  tick: number
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.scale(4, 4);

  const speed = travelMode === 'sword_flight' ? 1.8 : travelMode === 'qinggong' ? 1.1 : 0.45;
  drawSkyBands(ctx, timeOfDay, season, travelMode === 'sword_flight' ? 60 : 42, tick);

  // Far parallax mountains
  const mOff = Math.floor((tick * speed * 0.35) % 80);
  const mCol = season === 'winter' ? '#82B0D6' : '#329680';
  const mHi = season === 'winter' ? '#CBE6F8' : '#58CC9E';
  for (let mx = -80; mx < LW + 80; mx += 80) {
    p(ctx, mx - mOff, 26, 48, 26, mCol);
    p(ctx, mx + 10 - mOff, 20, 26, 8, mHi);
    p(ctx, mx + 42 - mOff, 30, 38, 22, '#267E6E');
  }

  if (travelMode === 'sword_flight') {
    // High above a luminous sea of sunlit clouds!
    const cOff = Math.floor((tick * speed * 1.4) % 40);
    for (let cx = -40; cx < LW + 40; cx += 40) {
      p(ctx, cx - cOff, 54, 34, 12, '#FFFFFF');
      p(ctx, cx + 6 - cOff, 50, 22, 6, '#EAF8FF');
      p(ctx, cx - cOff, 64, 40, 16, '#B8E6FF');
    }
    // Crisp speed wind lines
    for (let i = 0; i < 6; i++) {
      const wx = LW - Math.floor((tick * 4 + i * 31) % (LW + 24));
      const wy = 14 + ((i * 11) % 36);
      p(ctx, wx, wy, 14, 1, 'rgba(255,255,255,0.65)');
    }
  } else {
    // Scrolling lush green hills, roadside trees & 2.5D sunlit road!
    const tOff = Math.floor((tick * speed) % 54);
    for (let tx = -54; tx < LW + 54; tx += 54) {
      drawPixelTree(ctx, tx - tOff + 20, 52, season, 'peach');
    }
    p(ctx, 0, 50, LW, 30, season === 'winter' ? '#DDEFF8' : '#44C462');
    p(ctx, 0, 56, LW, 14, '#E0C082'); // road
    p(ctx, 0, 56, LW, 2, '#F5DC9E');
    const rOff = Math.floor((tick * speed * 1.5) % 20);
    for (let rx = -20; rx < LW + 20; rx += 20) {
      p(ctx, rx - rOff, 62, 8, 2, '#C9A462');
    }
  }

  ctx.restore();
}

function drawSoftHalo(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ly: number,
  radius: number,
  innerColor: string,
  midColor: string
) {
  const cx = lx * 4;
  const cy = ly * 4;
  const r = radius * 4;
  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, midColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

/**
 * Post-character atmospheric lighting pass (640x320 native canvas space):
 * - Time-of-day and seasonal ambient color grading
 * - Flickering radial warm halos on scene lanterns and candles
 * - Soft spiritual luminescence on mystical locations
 */
export function drawAtmosphericLightingPass(
  ctx: CanvasRenderingContext2D,
  sceneKey: string,
  timeOfDay: SceneTimeOfDay,
  season: SeasonId,
  tick: number
): void {
  const cw = LW * 4;
  const ch = LH * 4;
  const isIndoor =
    sceneKey === 'royal_chamber' ||
    sceneKey === 'throne_hall' ||
    sceneKey === 'village_room' ||
    sceneKey === 'classroom' ||
    sceneKey === 'cave' ||
    sceneKey === 'auction' ||
    sceneKey === 'exam';

  ctx.save();

  // 1. Subtle time-of-day & seasonal color wash
  if (timeOfDay === 'dawn') {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, isIndoor ? 'rgba(255, 200, 152, 0.05)' : 'rgba(255, 194, 142, 0.11)');
    grad.addColorStop(1, 'rgba(255, 224, 180, 0.02)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  } else if (timeOfDay === 'dusk') {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, isIndoor ? 'rgba(218, 112, 74, 0.07)' : 'rgba(222, 104, 66, 0.16)');
    grad.addColorStop(1, isIndoor ? 'rgba(72, 34, 52, 0.06)' : 'rgba(92, 36, 70, 0.11)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  } else if (timeOfDay === 'night') {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, isIndoor ? 'rgba(16, 24, 48, 0.14)' : 'rgba(12, 22, 54, 0.25)');
    grad.addColorStop(1, isIndoor ? 'rgba(12, 18, 34, 0.12)' : 'rgba(14, 28, 52, 0.19)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  } else if (!isIndoor) {
    if (season === 'autumn') {
      ctx.fillStyle = 'rgba(255, 204, 128, 0.06)';
      ctx.fillRect(0, 0, cw, ch);
    } else if (season === 'winter') {
      ctx.fillStyle = 'rgba(210, 238, 255, 0.06)';
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  // 2. Flickering warm lantern / candle halos aligned to scene fixtures
  const flicker = 0.88 + Math.sin(tick * 0.11) * 0.08 + Math.cos(tick * 0.23) * 0.04;
  const lampStrength =
    timeOfDay === 'night'
      ? 0.28
      : timeOfDay === 'dusk'
        ? 0.2
        : isIndoor
          ? 0.16
          : 0.07;

  const lanternMap: Record<string, Array<[number, number, number]>> = {
    royal_chamber: [
      [52, 21, 20],
      [108, 21, 20],
    ],
    palace: [
      [30, 36, 17],
      [130, 36, 17],
      [12, 13, 18],
      [148, 13, 18],
    ],
    throne_hall: [
      [32, 46, 22],
      [128, 46, 22],
      [80, 22, 24],
    ],
    village: [
      [48, 29, 16],
      [110, 29, 16],
      [16, 19, 15],
    ],
    village_room: [
      [118, 30, 18],
    ],
    academy: [
      [56, 33, 16],
      [102, 33, 16],
    ],
    capital: [
      [14, 15, 18],
      [146, 15, 18],
    ],
    auction: [
      [30, 21, 20],
      [130, 21, 20],
    ],
    exam: [
      [40, 21, 18],
      [120, 21, 18],
    ],
  };

  const lanterns = lanternMap[sceneKey];
  if (lanterns) {
    const a1 = (lampStrength * flicker).toFixed(3);
    const a2 = (lampStrength * 0.42 * flicker).toFixed(3);
    for (const [lx, ly, r] of lanterns) {
      drawSoftHalo(
        ctx,
        lx,
        ly,
        r,
        `rgba(255, 214, 122, ${a1})`,
        `rgba(255, 156, 74, ${a2})`
      );
    }
  }

  // 3. Mystical focal luminescence for spiritual scenes
  const pulse = 0.86 + Math.sin(tick * 0.06) * 0.14;
  if (sceneKey === 'sect') {
    drawSoftHalo(
      ctx,
      80,
      36,
      26,
      `rgba(125, 234, 212, ${(0.18 * pulse).toFixed(3)})`,
      `rgba(56, 189, 178, ${(0.08 * pulse).toFixed(3)})`
    );
  } else if (sceneKey === 'valley') {
    drawSoftHalo(
      ctx,
      80,
      58,
      30,
      `rgba(134, 239, 198, ${(0.2 * pulse).toFixed(3)})`,
      `rgba(44, 160, 126, ${(0.09 * pulse).toFixed(3)})`
    );
  } else if (sceneKey === 'abyss') {
    drawSoftHalo(
      ctx,
      80,
      62,
      34,
      `rgba(244, 63, 94, ${(0.24 * pulse).toFixed(3)})`,
      `rgba(159, 18, 57, ${(0.11 * pulse).toFixed(3)})`
    );
  } else if (sceneKey === 'eclipse') {
    drawSoftHalo(
      ctx,
      80,
      24,
      28,
      `rgba(196, 160, 255, ${(0.22 * pulse).toFixed(3)})`,
      `rgba(99, 102, 241, ${(0.09 * pulse).toFixed(3)})`
    );
  } else if (sceneKey === 'ascension_altar') {
    drawSoftHalo(
      ctx,
      80,
      60,
      32,
      `rgba(255, 224, 130, ${(0.22 * pulse).toFixed(3)})`,
      `rgba(110, 231, 183, ${(0.1 * pulse).toFixed(3)})`
    );
  }

  ctx.restore();
}

