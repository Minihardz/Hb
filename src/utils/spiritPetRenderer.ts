import type { SpiritPetId, SpiritPetPose } from '../types/game';

/**
 * High-resolution articulated Xianxia Spirit Pet & Flying Mount Renderer.
 *
 * Faithfully renders all 3 divine spirit beasts with smooth gradients, overlapping scales/feathers,
 * and full directional animation across all 5 poses:
 *   - 'stand'     : Grounded idle stance on horizontal path
 *   - 'walk'      : Left / Right directional walking gait with full leg/wing/tail cycle
 *   - 'fly'       : Autonomous aerial soaring & hovering with sinuous body / beating flame wings
 *   - 'sleep'     : Curled-up cozy ground sleeping pose with closed eyelids & "z Z"
 *   - 'mount_fly' : Larger soaring mount split into 'back' & 'front' layers so the player rides on top!
 */

export type PetRenderLayer = 'all' | 'back' | 'front';

export interface SpiritPetDrawOptions {
  petId: SpiritPetId;
  centerX: number;
  feetY: number;
  scale?: number;
  facing?: 'left' | 'right';
  pose: SpiritPetPose;
  tick: number;
  layer?: PetRenderLayer;
  showGroundShadow?: boolean;
  alpha?: number;
}

export interface PetMountRiderOffset {
  dx: number;
  dy: number;
  tiltRad: number;
}

interface DragonPalette {
  outline: string;
  scaleDark: string;
  scaleMid: string;
  scaleLight: string;
  scaleRim: string;
  bellyDark: string;
  bellyMid: string;
  bellyLight: string;
  bellyRib: string;
  maneOuter: string;
  maneInner: string;
  hornBase: string;
  hornTip: string;
  claw: string;
  eye: string;
  whisker: string;
  auraRgb: string;
}

const DRAGON_PET_PALETTES: Record<'pet_crimson_dragon' | 'pet_golden_dragon', DragonPalette> = {
  // Ref Image 1: Deep Crimson Scales + Golden-Ochre Segmented Belly + Golden Antlers & Claws
  pet_crimson_dragon: {
    outline: '#360707',
    scaleDark: '#7F0A0A',
    scaleMid: '#C81E1E',
    scaleLight: '#EF4444',
    scaleRim: '#FCA5A5',
    bellyDark: '#9A5B0A',
    bellyMid: '#E5A124',
    bellyLight: '#FDE68A',
    bellyRib: '#5B3407',
    maneOuter: '#7F1D1D',
    maneInner: '#DC2626',
    hornBase: '#B45309',
    hornTip: '#FDE047',
    claw: '#FACC15',
    eye: '#FEF08A',
    whisker: '#F59E0B',
    auraRgb: '239, 68, 68',
  },
  // Ref Image 2: Imperial Golden Scales + Pale Cream Belly + Blazing Crimson-Orange Mane
  pet_golden_dragon: {
    outline: '#451A03',
    scaleDark: '#B45309',
    scaleMid: '#EAB308',
    scaleLight: '#FEF08A',
    scaleRim: '#FFFBEB',
    bellyDark: '#C9A87C',
    bellyMid: '#F5E7CE',
    bellyLight: '#FFFDF7',
    bellyRib: '#9A784F',
    maneOuter: '#B91C1C',
    maneInner: '#F97316',
    hornBase: '#CA8A04',
    hornTip: '#FEF9C3',
    claw: '#FFFBEB',
    eye: '#FFFFFF',
    whisker: '#FDE047',
    auraRgb: '250, 204, 21',
  },
};

interface SpinePt {
  x: number;
  y: number;
  r: number;
  ang: number;
}

/**
 * Returns the exact rider foot-anchor offset (dx, dy) and riding tilt relative to the
 * mount's (centerX, feetY) so the player stays locked onto the Dragon's back or
 * Phoenix's golden saddle between its wings in 100% sinusoidal harmony!
 */
export function getPetMountRiderOffset(
  petId: SpiritPetId,
  tick: number,
  scale = 1,
  facing: 'left' | 'right' = 'right'
): PetMountRiderOffset {
  const s = Math.max(0.5, scale);
  const dir = facing === 'left' ? -1 : 1;

  if (petId === 'pet_vermilion_phoenix') {
    const wingBob = Math.sin(tick * 0.14) * 3.4 * s;
    return {
      dx: -2 * s * dir,
      dy: -16 * s + wingBob * 0.85,
      tiltRad: Math.cos(tick * 0.14) * 0.035 * dir,
    };
  }

  // Crimson & Golden Dragons: rider stands heroically atop the sturdy mid-back saddle crest!
  const undulate = Math.sin(tick * 0.11 - 1.15) * 3.2 * s;
  return {
    dx: -1.5 * s * dir,
    dy: -15.5 * s + undulate,
    tiltRad: Math.cos(tick * 0.11 - 1.15) * 0.04 * dir,
  };
}

function drawPetGroundShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  feetY: number,
  rx: number,
  ry: number,
  alpha = 0.36
): void {
  ctx.save();
  const g = ctx.createRadialGradient(cx, feetY, rx * 0.1, cx, feetY, rx);
  g.addColorStop(0, `rgba(14, 18, 22, ${alpha.toFixed(3)})`);
  g.addColorStop(0.65, `rgba(14, 18, 22, ${(alpha * 0.45).toFixed(3)})`);
  g.addColorStop(1, 'rgba(14, 18, 22, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, feetY + 1, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSleepZzz(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  tick: number
): void {
  ctx.save();
  const phase = Math.floor(tick / 26) % 3;
  const drift = ((tick % 52) / 52) * 10 * s;
  ctx.fillStyle = '#FFF7D6';
  ctx.strokeStyle = 'rgba(30, 20, 15, 0.72)';
  ctx.lineWidth = Math.max(1.2, 1.4 * s);
  ctx.font = `bold ${Math.round(7.5 * s)}px sans-serif`;
  ctx.strokeText('z', x, y - drift);
  ctx.fillText('z', x, y - drift);
  if (phase >= 1) {
    ctx.font = `bold ${Math.round(9.5 * s)}px sans-serif`;
    ctx.strokeText('Z', x + 5 * s, y - 6 * s - drift * 1.15);
    ctx.fillText('Z', x + 5 * s, y - 6 * s - drift * 1.15);
  }
  ctx.restore();
}

// =========================================================================
// ARTICULATED EASTERN DRAGON RENDERER (Crimson Flame & Imperial Golden)
// =========================================================================

function drawDragonClawedLeg(
  ctx: CanvasRenderingContext2D,
  pal: DragonPalette,
  hipX: number,
  hipY: number,
  kneeX: number,
  kneeY: number,
  pawX: number,
  pawY: number,
  thickness: number,
  facingAngle = 0
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dark outline pass
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = thickness + 2.2;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(pawX, pawY);
  ctx.stroke();

  // Main scaled limb pass
  const lg = ctx.createLinearGradient(hipX, hipY, pawX, pawY);
  lg.addColorStop(0, pal.scaleDark);
  lg.addColorStop(0.55, pal.scaleMid);
  lg.addColorStop(1, pal.scaleLight);
  ctx.strokeStyle = lg;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(pawX, pawY);
  ctx.stroke();

  // Elbow flame tuft (signature Eastern dragon detail!)
  ctx.fillStyle = pal.maneInner;
  ctx.beginPath();
  ctx.moveTo(kneeX, kneeY);
  ctx.quadraticCurveTo(
    kneeX - thickness * 1.6,
    kneeY - thickness * 0.5,
    kneeX - thickness * 2.1,
    kneeY + thickness * 0.65
  );
  ctx.quadraticCurveTo(kneeX - thickness * 0.8, kneeY + thickness * 0.7, kneeX, kneeY + thickness * 0.2);
  ctx.closePath();
  ctx.fill();

  // 3 crisp curved golden/ivory dragon talons
  const clawLen = Math.max(3.5, thickness * 1.05);
  for (let c = -1; c <= 1; c++) {
    const a = facingAngle + c * 0.45;
    const tipX = pawX + Math.cos(a) * clawLen;
    const tipY = pawY + Math.sin(a) * clawLen + Math.abs(c) * 0.6;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = Math.max(1.8, thickness * 0.42);
    ctx.beginPath();
    ctx.moveTo(pawX, pawY);
    ctx.quadraticCurveTo(
      (pawX + tipX) * 0.5 + 0.6,
      (pawY + tipY) * 0.5 - 1.2,
      tipX,
      tipY
    );
    ctx.stroke();

    ctx.strokeStyle = pal.claw;
    ctx.lineWidth = Math.max(1.0, thickness * 0.24);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDragonHead(
  ctx: CanvasRenderingContext2D,
  pal: DragonPalette,
  x: number,
  y: number,
  ang: number,
  hs: number,
  tick: number,
  isSleeping: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);

  const maneWave = isSleeping ? 0.2 : Math.sin(tick * 0.16);

  // 1. Lush flowing flaming mane behind neck/cheeks
  for (let m = -3; m <= 3; m++) {
    const mw = Math.sin(tick * 0.15 + m * 0.9) * (isSleeping ? 0.5 : 2.1) * hs;
    const mLen = (11.5 - Math.abs(m) * 1.1) * hs;
    ctx.fillStyle = Math.abs(m) % 2 === 0 ? pal.maneOuter : pal.maneInner;
    ctx.beginPath();
    ctx.moveTo(-2 * hs, m * 1.8 * hs);
    ctx.quadraticCurveTo(
      -mLen * 0.55,
      m * 3.1 * hs + mw,
      -mLen,
      m * 2.1 * hs - mw * 0.5
    );
    ctx.quadraticCurveTo(-mLen * 0.45, m * 1.1 * hs, -1 * hs, m * 0.7 * hs);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Swept branching golden deer-like dragon antlers (2 antlers with fork tines)
  for (const side of [-1, 0.35]) {
    const ay = side < 0 ? -4.2 * hs : -2.6 * hs;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.7 * hs;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1.5 * hs, ay);
    ctx.quadraticCurveTo(-7.5 * hs, ay - 6.8 * hs, -14.5 * hs, ay - 5.2 * hs);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6.5 * hs, ay - 4.7 * hs);
    ctx.lineTo(-9.2 * hs, ay - 9.2 * hs);
    ctx.stroke();

    const hornGrad = ctx.createLinearGradient(-1.5 * hs, ay, -14 * hs, ay - 6 * hs);
    hornGrad.addColorStop(0, pal.hornBase);
    hornGrad.addColorStop(1, pal.hornTip);
    ctx.strokeStyle = hornGrad;
    ctx.lineWidth = 1.65 * hs;
    ctx.beginPath();
    ctx.moveTo(-1.5 * hs, ay);
    ctx.quadraticCurveTo(-7.5 * hs, ay - 6.8 * hs, -14.5 * hs, ay - 5.2 * hs);
    ctx.stroke();
    ctx.lineWidth = 1.2 * hs;
    ctx.beginPath();
    ctx.moveTo(-6.5 * hs, ay - 4.7 * hs);
    ctx.lineTo(-9.2 * hs, ay - 9.2 * hs);
    ctx.stroke();
  }

  // 3. Lower jaw + goatee beard tuft
  const jawOpen = isSleeping ? 0.3 : 1.1 + Math.max(0, Math.sin(tick * 0.08)) * 1.1;
  ctx.fillStyle = pal.scaleDark;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 1.1 * hs;
  ctx.beginPath();
  ctx.moveTo(-2.5 * hs, 2.2 * hs);
  ctx.quadraticCurveTo(4 * hs, (4.8 + jawOpen) * hs, 9.2 * hs, (2.2 + jawOpen * 0.8) * hs);
  ctx.lineTo(1.5 * hs, (1.6 + jawOpen * 0.3) * hs);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chin flame beard
  ctx.fillStyle = pal.maneInner;
  ctx.beginPath();
  ctx.moveTo(1.5 * hs, (3.8 + jawOpen * 0.5) * hs);
  ctx.quadraticCurveTo(-1.5 * hs, (7.6 + jawOpen * 0.5) * hs, -4.8 * hs, (6.5 + maneWave * 0.6) * hs);
  ctx.quadraticCurveTo(-1 * hs, (4.2 + jawOpen * 0.3) * hs, 3.8 * hs, (3.8 + jawOpen * 0.5) * hs);
  ctx.closePath();
  ctx.fill();

  // 4. Sculpted upper dragon skull & snout
  const skullGrad = ctx.createLinearGradient(-4 * hs, -5 * hs, 11 * hs, 3 * hs);
  skullGrad.addColorStop(0, pal.scaleDark);
  skullGrad.addColorStop(0.55, pal.scaleMid);
  skullGrad.addColorStop(1, pal.scaleLight);
  ctx.fillStyle = skullGrad;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 1.2 * hs;
  ctx.beginPath();
  ctx.moveTo(-4.8 * hs, -3.5 * hs);
  ctx.quadraticCurveTo(0.8 * hs, -6.2 * hs, 5.2 * hs, -3.8 * hs);
  ctx.quadraticCurveTo(9.2 * hs, -3.8 * hs, 11.4 * hs, -1.2 * hs);
  ctx.quadraticCurveTo(11.6 * hs, 1.4 * hs, 8.6 * hs, 1.8 * hs);
  ctx.lineTo(-2.8 * hs, 2.2 * hs);
  ctx.quadraticCurveTo(-5.8 * hs, 0.2 * hs, -4.8 * hs, -3.5 * hs);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fierce golden-rimmed brow ridge & nostrils
  ctx.strokeStyle = pal.hornTip;
  ctx.lineWidth = 1.15 * hs;
  ctx.beginPath();
  ctx.moveTo(-0.5 * hs, -3.8 * hs);
  ctx.quadraticCurveTo(2.4 * hs, -5.0 * hs, 4.6 * hs, -3.0 * hs);
  ctx.stroke();

  // Fangs when mouth slightly parted
  if (!isSleeping && jawOpen > 1.0) {
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.moveTo(7.4 * hs, 1.5 * hs);
    ctx.lineTo(8.1 * hs, 3.2 * hs);
    ctx.lineTo(8.9 * hs, 1.5 * hs);
    ctx.closePath();
    ctx.fill();
  }

  // Eye (expressive blazing eye when awake; peaceful curved closed lid when sleeping!)
  if (isSleeping) {
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.3 * hs;
    ctx.beginPath();
    ctx.arc(2.5 * hs, -1.7 * hs, 1.8 * hs, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    const blink = tick % 140 > 135;
    if (blink) {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.2 * hs;
      ctx.beginPath();
      ctx.moveTo(0.8 * hs, -1.9 * hs);
      ctx.lineTo(4.2 * hs, -1.7 * hs);
      ctx.stroke();
    } else {
      ctx.fillStyle = pal.eye;
      ctx.beginPath();
      ctx.ellipse(2.5 * hs, -2.0 * hs, 1.85 * hs, 1.15 * hs, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.ellipse(2.9 * hs, -2.0 * hs, 0.55 * hs, 1.0 * hs, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(2.2 * hs, -2.35 * hs, 0.45 * hs, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Long curling Eastern dragon whiskers streaming from the snout
  ctx.strokeStyle = pal.whisker;
  ctx.lineWidth = 1.15 * hs;
  ctx.lineCap = 'round';
  const w1 = (isSleeping ? 0.3 : Math.sin(tick * 0.14)) * 3.0 * hs;
  const w2 = (isSleeping ? -0.2 : Math.cos(tick * 0.12)) * 3.4 * hs;
  // Upper whisker curling backward
  ctx.beginPath();
  ctx.moveTo(9.8 * hs, -0.6 * hs);
  ctx.bezierCurveTo(
    14.5 * hs,
    -4.8 * hs + w1,
    7.5 * hs,
    -11.2 * hs + w2,
    -2.5 * hs,
    -9.2 * hs - w1 * 0.5
  );
  ctx.stroke();
  // Lower whisker curling gracefully
  ctx.beginPath();
  ctx.moveTo(9.4 * hs, 0.8 * hs);
  ctx.bezierCurveTo(
    13.2 * hs,
    4.6 * hs - w2 * 0.6,
    5.5 * hs,
    9.2 * hs + w1 * 0.8,
    -3.8 * hs,
    7.4 * hs
  );
  ctx.stroke();

  ctx.restore();
}

function drawDragonSpineBody(
  ctx: CanvasRenderingContext2D,
  pal: DragonPalette,
  nodes: SpinePt[],
  tick: number,
  s: number,
  isSleeping: boolean
): void {
  const N = nodes.length;
  // Compute smooth tangent angle at each spine node
  for (let i = 0; i < N; i++) {
    const prev = nodes[Math.max(0, i - 1)];
    const next = nodes[Math.min(N - 1, i + 1)];
    nodes[i].ang = Math.atan2(prev.y - next.y, prev.x - next.x);
  }

  // 1. Lush flame-tufted tail fan at tip
  const tail = nodes[N - 1];
  const tailPrev = nodes[Math.max(0, N - 3)];
  const tailAng = Math.atan2(tail.y - tailPrev.y, tail.x - tailPrev.x);
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(tailAng);
  const tailWave = isSleeping ? 0.2 : Math.sin(tick * 0.16);
  for (const plume of [
    { a: -0.35, len: 13.5, w: 3.4, c: pal.maneOuter },
    { a: 0.28, len: 12.0, w: 3.0, c: pal.maneOuter },
    { a: 0.0, len: 15.5, w: 4.0, c: pal.maneInner },
  ]) {
    ctx.fillStyle = plume.c;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(
      plume.len * 0.55 * s,
      (plume.a * 14 + tailWave * 2.2) * s,
      plume.len * s,
      (plume.a * 10 - tailWave * 1.5) * s
    );
    ctx.quadraticCurveTo(
      plume.len * 0.45 * s,
      (plume.a * 4 + plume.w * 0.6) * s,
      0,
      0
    );
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 2. Jagged dorsal flame ridge along the upper side of the dragon's back
  for (let i = N - 3; i >= 2; i--) {
    const n = nodes[i];
    const nx = Math.sin(n.ang);
    const ny = -Math.cos(n.ang);
    const finH = n.r * (1.28 + (i % 2) * 0.35);
    const backDx = -Math.cos(n.ang) * n.r * 1.3;
    const backDy = -Math.sin(n.ang) * n.r * 1.3;
    ctx.fillStyle = i % 2 === 0 ? pal.maneOuter : pal.maneInner;
    ctx.beginPath();
    ctx.moveTo(n.x + nx * n.r * 0.5, n.y + ny * n.r * 0.5);
    ctx.quadraticCurveTo(
      n.x + nx * (n.r + finH) + backDx * 0.35,
      n.y + ny * (n.r + finH) + backDy * 0.35,
      n.x + nx * (n.r + finH * 0.55) + backDx,
      n.y + ny * (n.r + finH * 0.55) + backDy
    );
    ctx.lineTo(n.x + backDx * 0.6, n.y + backDy * 0.6);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Articulated overlapping dragon torso segments (tail -> neck): dark outline, scales, AND segmented golden/cream belly scutes!
  for (let i = N - 1; i >= 1; i--) {
    const n = nodes[i];
    const bx = -Math.sin(n.ang); // downward/belly normal
    const by = Math.cos(n.ang);

    // Outer dark ink silhouette
    ctx.fillStyle = pal.outline;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r + 1.15 * s, 0, Math.PI * 2);
    ctx.fill();

    // Rich shaded dorsal scales
    const bodyGrad = ctx.createRadialGradient(
      n.x - bx * n.r * 0.4,
      n.y - by * n.r * 0.4,
      n.r * 0.1,
      n.x,
      n.y,
      n.r * 1.1
    );
    bodyGrad.addColorStop(0, pal.scaleLight);
    bodyGrad.addColorStop(0.55, pal.scaleMid);
    bodyGrad.addColorStop(1, pal.scaleDark);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();

    // Signature segmented golden / ivory belly plate on the underside!
    if (n.r > 2.2 * s) {
      const bellyCx = n.x + bx * n.r * 0.46;
      const bellyCy = n.y + by * n.r * 0.46;
      const bGrad = ctx.createLinearGradient(
        bellyCx - bx * n.r * 0.4,
        bellyCy - by * n.r * 0.4,
        bellyCx + bx * n.r * 0.5,
        bellyCy + by * n.r * 0.5
      );
      bGrad.addColorStop(0, pal.bellyLight);
      bGrad.addColorStop(0.6, pal.bellyMid);
      bGrad.addColorStop(1, pal.bellyDark);
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.ellipse(bellyCx, bellyCy, n.r * 0.64, n.r * 0.48, n.ang, 0, Math.PI * 2);
      ctx.fill();

      // Belly scute rib line
      ctx.strokeStyle = pal.bellyRib;
      ctx.lineWidth = Math.max(0.6, 0.55 * s);
      ctx.beginPath();
      ctx.arc(bellyCx, bellyCy, n.r * 0.52, n.ang - 0.85, n.ang + 0.85);
      ctx.stroke();

      // Gleaming upper crescent scale highlight
      if (i % 2 === 0) {
        ctx.strokeStyle = pal.scaleRim;
        ctx.lineWidth = Math.max(0.65, 0.55 * s);
        ctx.beginPath();
        ctx.arc(n.x - bx * n.r * 0.25, n.y - by * n.r * 0.25, n.r * 0.55, n.ang - 0.9, n.ang + 0.9);
        ctx.stroke();
      }
    }
  }
}

function drawDragonSpiritPet(
  ctx: CanvasRenderingContext2D,
  petId: 'pet_crimson_dragon' | 'pet_golden_dragon',
  cx: number,
  feetY: number,
  s: number,
  facing: 'left' | 'right',
  pose: SpiritPetPose,
  tick: number,
  layer: PetRenderLayer,
  showGroundShadow: boolean
): void {
  const pal = DRAGON_PET_PALETTES[petId];
  const isMount = pose === 'mount_fly';

  // Ground contact shadow for grounded poses (stand, walk, sleep)
  if (showGroundShadow && layer !== 'front' && (pose === 'stand' || pose === 'walk' || pose === 'sleep')) {
    drawPetGroundShadow(
      ctx,
      cx,
      feetY,
      pose === 'sleep' ? 24 * s : 22 * s,
      pose === 'sleep' ? 6.5 * s : 5.5 * s,
      0.38
    );
  }

  ctx.save();
  ctx.translate(cx, feetY);
  if (facing === 'left') ctx.scale(-1, 1);

  if (pose === 'sleep') {
    // COZY CURLED-UP SLEEPING EASTERN DRAGON ON THE GROUND!
    const breath = Math.sin(tick * 0.055) * 1.1 * s;
    const N = 22;
    const nodes: SpinePt[] = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      // Coiled ring lying horizontally along the ground
      const theta = -0.35 + u * Math.PI * 1.72;
      const rx = (18.5 - u * 5.2) * s;
      const ry = (6.4 - u * 1.2) * s;
      const x = Math.cos(theta) * rx;
      const y = -8.5 * s + Math.sin(theta) * ry + (1 - Math.abs(u - 0.35)) * breath;
      const taper = u < 0.14 ? 0.78 + (u / 0.14) * 0.22 : Math.pow(Math.max(0.14, 1 - (u - 0.14) / 0.86), 0.72);
      nodes.push({ x, y, r: Math.max(1.8 * s, 5.2 * s * taper), ang: 0 });
    }
    drawDragonSpineBody(ctx, pal, nodes, tick, s, true);
    // Tucked forepaw beneath chin
    drawDragonClawedLeg(ctx, pal, 10 * s, -6 * s, 14 * s, -2 * s, 18 * s, -1 * s, 3.1 * s, 0.15);
    // Peaceful sleeping dragon head resting gently on forepaw
    drawDragonHead(ctx, pal, nodes[0].x + 2 * s, nodes[0].y + 1.5 * s, 0.18, s * 0.88, tick, true);
    ctx.restore();
    drawSleepZzz(ctx, cx + (facing === 'left' ? -14 : 14) * s, feetY - 19 * s, s, tick);
    return;
  }

  if (pose === 'stand' || pose === 'walk') {
    // GROUNDED PROUD EASTERN DRAGON (Standing or Walking Left/Right on all 4 clawed feet!)
    const isWalking = pose === 'walk';
    const stride = isWalking ? tick * 0.2 : 0;
    const bob = isWalking ? Math.abs(Math.sin(stride)) * 2.2 * s : Math.sin(tick * 0.08) * 1.0 * s;

    // 22-segment serpentine quadruped spine: high arched proud neck -> sturdy back -> sweeping elevated tail!
    const N = 22;
    const nodes: SpinePt[] = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const x = (21 - u * 45) * s;
      // Arched neck near front (u < 0.25), level back (0.25..0.6), graceful curving flame tail (0.6..1.0)
      let y: number;
      if (u < 0.26) {
        const k = 1 - u / 0.26;
        y = -15.5 * s - k * k * 14.5 * s - bob * 0.6;
      } else if (u < 0.62) {
        const midU = (u - 0.26) / 0.36;
        y = -15.5 * s + Math.sin(midU * Math.PI) * 2.2 * s - bob;
      } else {
        const tailU = (u - 0.62) / 0.38;
        const tailSway = Math.sin(tick * (isWalking ? 0.18 : 0.09) - tailU * 2.4) * 3.2 * s;
        y = -15.5 * s - Math.sin(tailU * Math.PI * 0.85) * 9.5 * s + tailSway;
      }
      const taper =
        u < 0.15
          ? 0.72 + (u / 0.15) * 0.28
          : Math.pow(Math.max(0.14, 1 - (u - 0.15) / 0.85), 0.74);
      nodes.push({ x, y, r: Math.max(1.8 * s, 5.4 * s * taper), ang: 0 });
    }

    // Far legs drawn behind body
    const flSwing = isWalking ? Math.sin(stride) * 6.5 * s : 0;
    const flLift = isWalking ? Math.max(0, -Math.cos(stride)) * 3.6 * s : 0;
    const brSwing = isWalking ? Math.sin(stride + Math.PI) * 6.0 * s : 0;
    const brLift = isWalking ? Math.max(0, -Math.cos(stride + Math.PI)) * 3.2 * s : 0;

    const frSwing = isWalking ? Math.sin(stride + Math.PI) * 6.5 * s : 0;
    const frLift = isWalking ? Math.max(0, -Math.cos(stride + Math.PI)) * 3.6 * s : 0;
    const blSwing = isWalking ? Math.sin(stride) * 6.0 * s : 0;
    const blLift = isWalking ? Math.max(0, -Math.cos(stride)) * 3.2 * s : 0;

    // Far-side limbs (slightly behind)
    drawDragonClawedLeg(
      ctx,
      pal,
      11 * s,
      -13 * s - bob,
      13 * s + flSwing * 0.5,
      -6.5 * s - flLift * 0.5,
      13.5 * s + flSwing,
      -1.2 * s - flLift,
      3.1 * s,
      0.1
    );
    drawDragonClawedLeg(
      ctx,
      pal,
      -8 * s,
      -13 * s - bob,
      -10.5 * s + brSwing * 0.5,
      -6.5 * s - brLift * 0.5,
      -7.5 * s + brSwing,
      -1.2 * s - brLift,
      3.0 * s,
      0.1
    );

    // Main scaled & gold-bellied serpentine body
    drawDragonSpineBody(ctx, pal, nodes, tick, s, false);

    // Near-side limbs (in front)
    drawDragonClawedLeg(
      ctx,
      pal,
      8.5 * s,
      -12.5 * s - bob,
      10.5 * s + frSwing * 0.5,
      -6 * s - frLift * 0.5,
      11 * s + frSwing,
      -0.6 * s - frLift,
      3.4 * s,
      0.08
    );
    drawDragonClawedLeg(
      ctx,
      pal,
      -10.5 * s,
      -12.5 * s - bob,
      -13 * s + blSwing * 0.5,
      -6 * s - blLift * 0.5,
      -9.5 * s + blSwing,
      -0.6 * s - blLift,
      3.3 * s,
      0.08
    );

    // Expressive sculpted dragon head
    const headPitch = isWalking ? Math.sin(stride * 2) * 0.06 : Math.sin(tick * 0.07) * 0.05;
    drawDragonHead(ctx, pal, nodes[0].x + 2 * s, nodes[0].y, headPitch, s * 0.96, tick, false);

    ctx.restore();
    return;
  }

  // =========================================================================
  // 'fly' & 'mount_fly': SOARING ARTICULATED EASTERN DRAGON!
  // =========================================================================
  const mountScale = isMount ? s * 1.24 : s;
  const N = 26;
  const nodes: SpinePt[] = [];
  const t = tick * (isMount ? 0.11 : 0.125);

  for (let i = 0; i < N; i++) {
    const u = i / (N - 1); // 0 = head, 1 = tail tip
    const span = isMount ? 68 * mountScale : 54 * mountScale;
    const x = (0.45 - u) * span;
    // Smooth horizontal-S soaring wave; for 'mount_fly' flatten the mid-saddle (u ~ 0.35..0.52) slightly so rider stands naturally!
    const waveAmp = isMount ? (u > 0.25 && u < 0.56 ? 3.2 : 7.2) * mountScale : 7.8 * mountScale;
    const archY = isMount
      ? -12 * mountScale - (u < 0.25 ? (1 - u / 0.25) * 9.5 * mountScale : 0)
      : -24 * mountScale - (u < 0.22 ? (1 - u / 0.22) * 7.5 * mountScale : 0);
    const y = archY + Math.sin(t - u * 4.4) * waveAmp;
    const taper =
      u < 0.14
        ? 0.76 + (u / 0.14) * 0.24
        : Math.pow(Math.max(0.11, 1 - (u - 0.14) / 0.86), 0.75);
    nodes.push({ x, y, r: Math.max(1.8 * mountScale, 5.8 * mountScale * taper), ang: 0 });
  }

  // Radiant flying Qi clouds & ember aura beneath the soaring dragon
  if (layer !== 'front') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 5; k++) {
      const idx = Math.min(N - 1, 2 + k * 5);
      const n = nodes[idx];
      const g = ctx.createRadialGradient(n.x, n.y, 1, n.x, n.y, n.r * 3.2);
      g.addColorStop(0, `rgba(${pal.auraRgb}, 0.28)`);
      g.addColorStop(1, `rgba(${pal.auraRgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (layer === 'all' || layer === 'back') {
    // Far tucked flight legs
    const fNode = nodes[6];
    const bNode = nodes[15];
    drawDragonClawedLeg(
      ctx,
      pal,
      fNode.x,
      fNode.y + fNode.r * 0.3,
      fNode.x + 3 * mountScale,
      fNode.y + 8.5 * mountScale,
      fNode.x + 8.5 * mountScale,
      fNode.y + 6.5 * mountScale + Math.sin(t) * 1.5 * mountScale,
      3.1 * mountScale,
      0.15
    );
    drawDragonClawedLeg(
      ctx,
      pal,
      bNode.x,
      bNode.y + bNode.r * 0.3,
      bNode.x - 4 * mountScale,
      bNode.y + 8 * mountScale,
      bNode.x + 1.5 * mountScale,
      bNode.y + 7 * mountScale - Math.sin(t) * 1.5 * mountScale,
      2.9 * mountScale,
      0.25
    );

    // Full scaled & gold-bellied dragon spine
    drawDragonSpineBody(ctx, pal, nodes, tick, mountScale, false);

    // Near flight legs
    drawDragonClawedLeg(
      ctx,
      pal,
      fNode.x - 2 * mountScale,
      fNode.y + fNode.r * 0.4,
      fNode.x + 0.5 * mountScale,
      fNode.y + 9.5 * mountScale,
      fNode.x + 6.5 * mountScale,
      fNode.y + 8.5 * mountScale + Math.cos(t) * 1.5 * mountScale,
      3.4 * mountScale,
      0.2
    );
    drawDragonClawedLeg(
      ctx,
      pal,
      bNode.x - 2 * mountScale,
      bNode.y + bNode.r * 0.4,
      bNode.x - 6 * mountScale,
      bNode.y + 9 * mountScale,
      bNode.x - 0.5 * mountScale,
      bNode.y + 8.2 * mountScale - Math.cos(t) * 1.5 * mountScale,
      3.1 * mountScale,
      0.25
    );

    // Majestic roaring dragon head ahead
    const headAng = Math.atan2(nodes[0].y - nodes[2].y, nodes[0].x - nodes[2].x) * 0.45;
    drawDragonHead(ctx, pal, nodes[0].x + 2 * mountScale, nodes[0].y, headAng, mountScale * 1.0, tick, false);
  }

  // Front layer when riding: subtle golden-crimson wind clouds & rising dragon Qi sparks wrapping in front of rider's boots!
  if (layer === 'all' || layer === 'front') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const prog = ((tick * 0.024 + i / 6) % 1);
      const ex = (22 - prog * 56) * mountScale;
      const ey = -12 * mountScale + Math.sin(tick * 0.14 + i * 2.1) * 7 * mountScale;
      const er = (1.3 + (1 - prog) * 1.4) * mountScale;
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : `rgba(${pal.auraRgb}, 0.9)`;
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.78;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

// =========================================================================
// ARTICULATED VERMILION PHOENIX RENDERER (Ref Image 3: Blazing Fire Phoenix!)
// =========================================================================

function drawPhoenixWing(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  s: number,
  flapRad: number,
  isFarWing: boolean,
  folded: boolean
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(flapRad);

  const featherCount = folded ? 5 : 9;
  for (let f = 0; f < featherCount; f++) {
    const u = f / Math.max(1, featherCount - 1);
    const angle = folded
      ? -0.25 + u * 0.45
      : -1.18 + u * 1.45;
    const len = folded
      ? (18 - u * 4.5) * s
      : (34 - Math.abs(u - 0.32) * 13) * s;
    const width = (folded ? 3.8 : 4.6 - u * 1.4) * s;

    const tipX = -Math.cos(angle) * len;
    const tipY = Math.sin(angle) * len;
    const ctrlX = tipX * 0.52;
    const ctrlY = tipY * 0.48 - (folded ? 2 : 5.5) * s;

    const fg = ctx.createLinearGradient(0, 0, tipX, tipY);
    if (isFarWing) {
      fg.addColorStop(0, '#F59E0B');
      fg.addColorStop(0.55, '#DC2626');
      fg.addColorStop(1, '#991B1B');
    } else {
      fg.addColorStop(0, '#FEF9C3');
      fg.addColorStop(0.32, '#FACC15');
      fg.addColorStop(0.68, '#F97316');
      fg.addColorStop(1, '#DC2626');
    }

    ctx.fillStyle = fg;
    ctx.strokeStyle = isFarWing ? '#7F1D1D' : '#9A3412';
    ctx.lineWidth = Math.max(0.7, 0.75 * s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(ctrlX - width * 0.4, ctrlY - width * 0.5, tipX, tipY);
    ctx.quadraticCurveTo(ctrlX + width * 0.3, ctrlY + width * 0.65, 0, width * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing solar spine quill along each primary flame feather
    if (!isFarWing && f % 2 === 0) {
      ctx.strokeStyle = 'rgba(255, 251, 214, 0.78)';
      ctx.lineWidth = Math.max(0.6, 0.6 * s);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX * 0.84, tipY * 0.84);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPhoenixTailRibbons(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  s: number,
  tick: number,
  isFlying: boolean,
  isSleeping: boolean
): void {
  const count = isFlying ? 5 : 4;
  for (let i = 0; i < count; i++) {
    const u = i / Math.max(1, count - 1);
    const len = (isSleeping ? 18 : isFlying ? 38 - Math.abs(u - 0.5) * 10 : 26 - u * 4) * s;
    const wave = isSleeping ? 0.25 : Math.sin(tick * (isFlying ? 0.16 : 0.08) + i * 1.15);
    const endX = ox - len;
    const endY =
      oy +
      (isSleeping
        ? (2 + u * 4) * s
        : isFlying
          ? (-4 + u * 16 + wave * 5.5) * s
          : (4 + u * 9 + wave * 2.4) * s);
    const c1x = ox - len * 0.38;
    const c1y = oy + (u * 8 + wave * 4.5) * s;
    const c2x = ox - len * 0.72;
    const c2y = endY - wave * 5.0 * s;

    const tg = ctx.createLinearGradient(ox, oy, endX, endY);
    tg.addColorStop(0, '#FDE047');
    tg.addColorStop(0.45, '#F97316');
    tg.addColorStop(0.85, '#DC2626');
    tg.addColorStop(1, 'rgba(251, 146, 60, 0.25)');

    ctx.save();
    ctx.strokeStyle = tg;
    ctx.lineWidth = (3.4 - Math.abs(u - 0.5) * 1.4) * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, endX, endY);
    ctx.stroke();

    // Glowing golden-white flame eye/plume at ribbon tip
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.ellipse(endX, endY, 2.3 * s, 1.3 * s, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPhoenixHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  tick: number,
  isSleeping: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  // Flowing triple-plume golden-crimson fire crown crest (Ref Image 3!)
  const crestWave = isSleeping ? 0.15 : Math.sin(tick * 0.16);
  for (const plume of [
    { dx: -9, dy: -11, w: 2.8, c1: '#F97316', c2: '#DC2626' },
    { dx: -4, dy: -14.5, w: 3.1, c1: '#FEF08A', c2: '#F97316' },
    { dx: -12, dy: -6.5, w: 2.4, c1: '#FACC15', c2: '#EA580C' },
  ]) {
    const cg = ctx.createLinearGradient(0, -2 * s, plume.dx * s, plume.dy * s);
    cg.addColorStop(0, plume.c1);
    cg.addColorStop(1, plume.c2);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-1 * s, -2.5 * s);
    ctx.quadraticCurveTo(
      (plume.dx * 0.45 + crestWave * 1.4) * s,
      (plume.dy * 0.72) * s,
      (plume.dx + crestWave * 1.6) * s,
      plume.dy * s
    );
    ctx.quadraticCurveTo(plume.dx * 0.2 * s, plume.dy * 0.35 * s, 1.2 * s, -1.8 * s);
    ctx.closePath();
    ctx.fill();
  }

  // Sculpted fiery head
  const hg = ctx.createRadialGradient(1 * s, -1 * s, 0.8 * s, 0, 0, 6.2 * s);
  hg.addColorStop(0, '#FEF08A');
  hg.addColorStop(0.55, '#F97316');
  hg.addColorStop(1, '#B91C1C');
  ctx.fillStyle = hg;
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 1.0 * s;
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.4 * s, 4.4 * s, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sharp curved golden-coral phoenix beak
  ctx.fillStyle = '#FDBA74';
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.moveTo(4.2 * s, -1.4 * s);
  ctx.quadraticCurveTo(9.4 * s, -0.8 * s, 9.6 * s, 2.2 * s);
  ctx.quadraticCurveTo(6.8 * s, 1.8 * s, 4.0 * s, 1.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eye (noble fierce golden eye when awake, peaceful closed arc when sleeping)
  if (isSleeping) {
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.arc(1.8 * s, -0.5 * s, 1.5 * s, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.ellipse(2.0 * s, -0.8 * s, 1.6 * s, 1.05 * s, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.arc(2.3 * s, -0.8 * s, 0.72 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(1.7 * s, -1.1 * s, 0.35 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPhoenixTalon(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  s: number
): void {
  ctx.save();
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 2.0 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(footX, footY);
  ctx.stroke();

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.15 * s;
  ctx.stroke();

  // 3 dark sharp phoenix claws
  ctx.strokeStyle = '#27272A';
  ctx.lineWidth = 1.1 * s;
  for (const dx of [-2.4, 0.8, 3.6]) {
    ctx.beginPath();
    ctx.moveTo(footX, footY);
    ctx.lineTo(footX + dx * s, footY + 2.0 * s);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPhoenixSpiritPet(
  ctx: CanvasRenderingContext2D,
  cx: number,
  feetY: number,
  s: number,
  facing: 'left' | 'right',
  pose: SpiritPetPose,
  tick: number,
  layer: PetRenderLayer,
  showGroundShadow: boolean
): void {
  const isMount = pose === 'mount_fly';
  const ps = isMount ? s * 1.24 : s;
  const isFlying = pose === 'fly' || pose === 'mount_fly';
  const isSleeping = pose === 'sleep';
  const isWalking = pose === 'walk';

  if (showGroundShadow && layer !== 'front' && !isFlying) {
    drawPetGroundShadow(ctx, cx, feetY, isSleeping ? 18 * ps : 15 * ps, 4.8 * ps, 0.34);
  }

  ctx.save();
  ctx.translate(cx, feetY);
  if (facing === 'left') ctx.scale(-1, 1);

  // Soft solar-crimson fire aura halo behind phoenix
  if (layer !== 'front') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraY = isSleeping ? -8 * ps : isFlying ? -18 * ps : -16 * ps;
    const auraR = (isFlying ? 32 : 20) * ps;
    const halo = ctx.createRadialGradient(0, auraY, 2 * ps, 0, auraY, auraR);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
    halo.addColorStop(0.5, 'rgba(249, 115, 22, 0.22)');
    halo.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, auraY, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const wingBeat = isFlying ? Math.sin(tick * 0.14) : isWalking ? Math.sin(tick * 0.22) * 0.22 : Math.sin(tick * 0.06) * 0.06;
  const bob = isFlying
    ? wingBeat * 3.4 * ps
    : isWalking
      ? Math.abs(Math.sin(tick * 0.22)) * 2.0 * ps
      : isSleeping
        ? Math.sin(tick * 0.05) * 0.8 * ps
        : Math.sin(tick * 0.08) * 0.8 * ps;

  const bodyX = 0;
  const bodyY = (isSleeping ? -7.5 : isFlying ? -14.5 : -14.5) * ps + bob;

  if (layer === 'all' || layer === 'back') {
    // 1. Cascading flame tail ribbons
    drawPhoenixTailRibbons(ctx, bodyX - 9 * ps, bodyY + 2 * ps, ps, tick, isFlying, isSleeping);

    // 2. Far wing behind body (in mount_fly this spans dramatically behind the rider!)
    if (isFlying) {
      drawPhoenixWing(ctx, bodyX + 1 * ps, bodyY - 3 * ps, ps * 1.02, -0.35 + wingBeat * 0.62, true, false);
    } else if (!isSleeping) {
      drawPhoenixWing(ctx, bodyX - 1 * ps, bodyY - 1 * ps, ps * 0.85, -0.15 + wingBeat * 0.35, true, true);
    }

    // 3. Legs & talons (stepping in walk, perched in stand, tucked in fly, nestled in sleep)
    if (!isSleeping) {
      if (isFlying) {
        drawPhoenixTalon(ctx, bodyX - 2 * ps, bodyY + 6 * ps, bodyX - 7 * ps, bodyY + 11 * ps, ps * 0.9);
        drawPhoenixTalon(ctx, bodyX + 1 * ps, bodyY + 6 * ps, bodyX - 3 * ps, bodyY + 12 * ps, ps * 0.9);
      } else {
        const stride = isWalking ? tick * 0.22 : 0;
        const lSwing = isWalking ? Math.sin(stride) * 5.2 * ps : -2.2 * ps;
        const lLift = isWalking ? Math.max(0, -Math.cos(stride)) * 3.0 * ps : 0;
        const rSwing = isWalking ? Math.sin(stride + Math.PI) * 5.2 * ps : 2.8 * ps;
        const rLift = isWalking ? Math.max(0, -Math.cos(stride + Math.PI)) * 3.0 * ps : 0;
        drawPhoenixTalon(ctx, bodyX - 2 * ps, bodyY + 5 * ps, bodyX + lSwing, -1.5 * ps - lLift, ps);
        drawPhoenixTalon(ctx, bodyX + 2 * ps, bodyY + 5 * ps, bodyX + rSwing, -1.2 * ps - rLift, ps);
      }
    }

    // 4. Sculpted golden-breasted fiery torso & graceful arched neck
    const torsoGrad = ctx.createRadialGradient(bodyX + 5 * ps, bodyY - 1 * ps, 1.5 * ps, bodyX, bodyY, 13 * ps);
    torsoGrad.addColorStop(0, '#FEF08A');
    torsoGrad.addColorStop(0.45, '#F59E0B');
    torsoGrad.addColorStop(0.85, '#DC2626');
    torsoGrad.addColorStop(1, '#991B1B');
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.1 * ps;
    ctx.beginPath();
    ctx.ellipse(bodyX, bodyY, (isFlying ? 13.5 : 11.2) * ps, (isSleeping ? 7.2 : 8.0) * ps, isFlying ? -0.14 : -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing golden chest plumage sheen
    ctx.fillStyle = 'rgba(254, 249, 195, 0.72)';
    ctx.beginPath();
    ctx.ellipse(bodyX + 5.2 * ps, bodyY - 0.8 * ps, 4.6 * ps, 5.2 * ps, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Graceful S-curved neck leading to crested phoenix head
    const neckX = isSleeping ? bodyX + 6.5 * ps : isFlying ? bodyX + 13.5 * ps : bodyX + 8.5 * ps;
    const neckY = isSleeping ? bodyY - 1.5 * ps : isFlying ? bodyY - 9.5 * ps : bodyY - 12.5 * ps;
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 5.2 * ps;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bodyX + 6 * ps, bodyY - 2 * ps);
    ctx.quadraticCurveTo(bodyX + 10 * ps, bodyY - 7 * ps, neckX, neckY);
    ctx.stroke();

    drawPhoenixHead(ctx, neckX, neckY, ps * 0.94, tick, isSleeping);
  }

  // 5. Near sweeping flame wing & glowing fire sparks (drawn in 'front' pass during mount_fly so wing sweeps gracefully across rider's legs!)
  if (layer === 'all' || layer === 'front') {
    if (isFlying) {
      drawPhoenixWing(
        ctx,
        bodyX - 1.5 * ps,
        bodyY + (isMount ? 1.5 : -1.0) * ps,
        ps * (isMount ? 0.96 : 1.08),
        (isMount ? 0.28 : -0.12) - wingBeat * 0.58,
        false,
        false
      );
    } else {
      drawPhoenixWing(
        ctx,
        bodyX + 1 * ps,
        bodyY - (isSleeping ? 0.5 : 1.5) * ps,
        ps * (isSleeping ? 0.92 : 0.96),
        isSleeping ? 0.18 : 0.08 + wingBeat * 0.25,
        false,
        true
      );
    }

    // Floating incandescent phoenix fire embers
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const emberCount = isFlying ? 7 : isSleeping ? 3 : 4;
    for (let i = 0; i < emberCount; i++) {
      const prog = ((tick * 0.02 + i / emberCount) % 1);
      const ex = (isFlying ? 8 - prog * 44 : Math.sin(tick * 0.06 + i * 1.9) * 16) * ps;
      const ey = bodyY + (isFlying ? Math.sin(tick * 0.12 + i) * 10 * ps : -prog * 24 * ps);
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FB923C';
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.82;
      ctx.beginPath();
      ctx.arc(ex, ey, (1.1 + (i % 2) * 0.6) * ps, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();

  if (isSleeping && layer !== 'front') {
    drawSleepZzz(ctx, cx + (facing === 'left' ? -10 : 10) * ps, feetY - 16 * ps, ps, tick);
  }
}

// =========================================================================
// MAIN PUBLIC ENTRY POINT
// =========================================================================

export function drawSpiritPet(ctx: CanvasRenderingContext2D, opts: SpiritPetDrawOptions): void {
  const s = Math.max(0.45, opts.scale ?? 1);
  const facing = opts.facing ?? 'right';
  const layer: PetRenderLayer = opts.layer ?? 'all';
  const showGroundShadow = opts.showGroundShadow !== false;

  ctx.save();
  if (typeof opts.alpha === 'number' && opts.alpha < 1) {
    ctx.globalAlpha = opts.alpha;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (opts.petId === 'pet_vermilion_phoenix') {
    drawPhoenixSpiritPet(ctx, opts.centerX, opts.feetY, s, facing, opts.pose, opts.tick, layer, showGroundShadow);
  } else {
    drawDragonSpiritPet(
      ctx,
      opts.petId,
      opts.centerX,
      opts.feetY,
      s,
      facing,
      opts.pose,
      opts.tick,
      layer,
      showGroundShadow
    );
  }

  ctx.restore();
}
