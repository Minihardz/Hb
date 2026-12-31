import type { CharacterPose, VisualEffectId } from '../types/game';

/**
 * High-resolution realistic Xianxia immortal aura, sword-qi, breakthrough ceremony,
 * and articulated animated Celestial Dragon / Phoenix Flame effects renderer.
 *
 * Uses smooth gradients, additive light blending (`lighter`), bezier curves,
 * and 3D depth-splitting (`back` behind character, `front` in front of character)
 * so dragons, spirit swords, and qi ribbons genuinely coil around the cultivator!
 */

export type EffectLayer = 'back' | 'front';

export interface DragonVariantPalette {
  auraGlow: string;
  bodyOuter: string;
  bodyCore: string;
  belly: string;
  scaleEdge: string;
  finColor: string;
  hornColor: string;
  eyeColor: string;
  sparkColor: string;
}

const DRAGON_PALETTES: Record<'azure' | 'gold' | 'crimson', DragonVariantPalette> = {
  azure: {
    auraGlow: 'rgba(56, 189, 248, 0.34)',
    bodyOuter: '#0284C7',
    bodyCore: '#7DD3FC',
    belly: '#E0F7FF',
    scaleEdge: '#BAE6FD',
    finColor: '#38BDF8',
    hornColor: '#FDE68A',
    eyeColor: '#FFF7AE',
    sparkColor: '#A5F3FC',
  },
  gold: {
    auraGlow: 'rgba(251, 191, 36, 0.36)',
    bodyOuter: '#B45309',
    bodyCore: '#FBBF24',
    belly: '#FEF3C7',
    scaleEdge: '#FDE68A',
    finColor: '#F59E0B',
    hornColor: '#FFFBEB',
    eyeColor: '#FFFFFF',
    sparkColor: '#FDE047',
  },
  crimson: {
    auraGlow: 'rgba(244, 63, 94, 0.36)',
    bodyOuter: '#881337',
    bodyCore: '#FB7185',
    belly: '#FFE4E6',
    scaleEdge: '#FDA4AF',
    finColor: '#F43F5E',
    hornColor: '#FDE047',
    eyeColor: '#FEF08A',
    sparkColor: '#FDA4AF',
  },
};

interface SpineNode {
  x: number;
  y: number;
  z: number; // < 0 behind character, >= 0 in front of character
  radius: number;
  angle: number;
}

/**
 * Draws a genuinely animated, articulated Eastern Xianxia Celestial Dragon coiling
 * smoothly in 3D around the character (`layer: 'back'` draws rear coils,
 * `layer: 'front'` draws foreground coils & head when in front).
 */
export function drawAnimatedCelestialDragon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  feetY: number,
  scale: number,
  tick: number,
  layer: EffectLayer,
  variant: 'azure' | 'gold' | 'crimson' = 'azure',
  options?: {
    orbitRadiusX?: number;
    orbitRadiusY?: number;
    heightSpan?: number;
    alpha?: number;
    attackLunge?: boolean;
    facing?: 'left' | 'right';
  }
): void {
  const pal = DRAGON_PALETTES[variant];
  const s = Math.max(0.5, scale);
  const alpha = options?.alpha ?? 1;
  const rx = (options?.orbitRadiusX ?? 34) * s;
  const ry = (options?.orbitRadiusY ?? 12) * s;
  const hSpan = (options?.heightSpan ?? 54) * s;
  const dir = options?.facing === 'left' ? -1 : 1;
  const t = tick * 0.055;

  const SEGMENTS = 28;
  const nodes: SpineNode[] = [];

  for (let i = 0; i < SEGMENTS; i++) {
    const u = i / (SEGMENTS - 1); // 0 = head, 1 = tail tip
    let x: number;
    let y: number;
    let z: number;

    if (options?.attackLunge) {
      // Sweeping charging dragon curve surging forward during sword attacks
      const wavePhase = t * 1.45 - u * 4.4;
      const forward = (1 - u * 1.55) * 44 * s * dir;
      const rise = -28 * s - (1 - u) * 18 * s + Math.sin(wavePhase) * 9 * s;
      x = cx + forward + Math.cos(wavePhase * 0.7) * 6 * s;
      y = feetY + rise;
      z = Math.cos(wavePhase * 0.65);
    } else {
      // 3D ascending helical figure-8 coil wrapping gracefully around the cultivator!
      const phase = t - u * 3.85;
      x = cx + Math.sin(phase) * rx * (0.78 + 0.28 * Math.sin(u * Math.PI));
      z = Math.cos(phase); // -1 (back) to +1 (front)
      const verticalBase = feetY - 12 * s - (1 - u) * hSpan * 0.78;
      const verticalWave = Math.sin(phase * 1.5) * ry * 0.75 + z * ry * 0.35;
      y = verticalBase + verticalWave;
    }

    // Smooth organic body taper: sculpted neck -> full torso -> graceful whip tail
    const taper =
      u < 0.12
        ? 0.72 + (u / 0.12) * 0.28
        : Math.pow(Math.max(0.06, 1 - (u - 0.12) / 0.88), 0.78);
    const radius = Math.max(1.2, 5.2 * s * taper);
    nodes.push({ x, y, z, radius, angle: 0 });
  }

  // Compute tangent angle along the dragon's spine
  for (let i = 0; i < SEGMENTS; i++) {
    const prev = nodes[Math.max(0, i - 1)];
    const next = nodes[Math.min(SEGMENTS - 1, i + 1)];
    nodes[i].angle = Math.atan2(prev.y - next.y, prev.x - next.x);
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const matchesLayer = (z: number) => (layer === 'back' ? z < 0 : z >= 0);

  // 1. Soft additive outer Qi trail glow along visible spine runs
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = SEGMENTS - 2; i >= 0; i--) {
    const a = nodes[i];
    const b = nodes[i + 1];
    if (!matchesLayer((a.z + b.z) * 0.5)) continue;
    ctx.strokeStyle = pal.auraGlow;
    ctx.lineWidth = a.radius * 3.1;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(a.x, a.y);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Flowing translucent dorsal fins & celestial flame plumes along spine
  for (let i = SEGMENTS - 3; i >= 2; i -= 2) {
    const n = nodes[i];
    if (!matchesLayer(n.z)) continue;
    const nx = -Math.sin(n.angle);
    const ny = Math.cos(n.angle);
    const finLen = n.radius * (1.85 + Math.sin(tick * 0.16 - i * 0.6) * 0.4);
    const tailDx = -Math.cos(n.angle) * finLen * 0.8;
    const tailDy = -Math.sin(n.angle) * finLen * 0.8;

    ctx.fillStyle = pal.finColor;
    ctx.globalAlpha = alpha * 0.68;
    ctx.beginPath();
    ctx.moveTo(n.x + nx * n.radius * 0.45, n.y + ny * n.radius * 0.45);
    ctx.quadraticCurveTo(
      n.x + nx * finLen + tailDx * 0.35,
      n.y + ny * finLen + tailDy * 0.35,
      n.x + nx * (finLen * 0.55) + tailDx,
      n.y + ny * (finLen * 0.55) + tailDy
    );
    ctx.lineTo(n.x - Math.cos(n.angle) * n.radius * 0.9, n.y - Math.sin(n.angle) * n.radius * 0.9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = alpha;

  // 3. Articulated overlapping luminous dragon body & shimmering scales (tail -> head)
  for (let i = SEGMENTS - 1; i >= 1; i--) {
    const a = nodes[i - 1];
    const b = nodes[i];
    const midZ = (a.z + b.z) * 0.5;
    if (!matchesLayer(midZ)) continue;

    const depthShade = 0.72 + (midZ + 1) * 0.18;
    const grad = ctx.createRadialGradient(
      a.x - a.radius * 0.25,
      a.y - a.radius * 0.25,
      a.radius * 0.1,
      a.x,
      a.y,
      a.radius * 1.15
    );
    grad.addColorStop(0, pal.belly);
    grad.addColorStop(0.45, pal.bodyCore);
    grad.addColorStop(1, pal.bodyOuter);

    ctx.fillStyle = grad;
    ctx.globalAlpha = alpha * Math.min(1, depthShade);
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle gleaming scale crescent highlight
    if (i % 2 === 0 && a.radius > 1.8) {
      ctx.strokeStyle = pal.scaleEdge;
      ctx.lineWidth = Math.max(0.7, 0.7 * s);
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius * 0.72, a.angle - 1.1, a.angle + 1.1);
      ctx.stroke();
    }

    // Clawed dragon forelegs at segments 6 and 16
    if ((i === 6 || i === 16) && a.radius > 2.2) {
      const legSide = i === 6 ? 1 : -1;
      const perpX = -Math.sin(a.angle) * legSide;
      const perpY = Math.cos(a.angle) * legSide;
      const elbowX = a.x + perpX * a.radius * 1.7;
      const elbowY = a.y + perpY * a.radius * 1.7;
      const clawX = elbowX + Math.cos(a.angle) * a.radius * 1.1;
      const clawY = elbowY + Math.sin(a.angle) * a.radius * 1.1;

      ctx.strokeStyle = pal.bodyCore;
      ctx.lineWidth = Math.max(1.2, a.radius * 0.45);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(clawX, clawY);
      ctx.stroke();

      // 3 crisp golden-white dragon talons
      ctx.strokeStyle = pal.hornColor;
      ctx.lineWidth = Math.max(0.8, 0.65 * s);
      for (let c = -1; c <= 1; c++) {
        const ca = a.angle + c * 0.48;
        ctx.beginPath();
        ctx.moveTo(clawX, clawY);
        ctx.lineTo(clawX + Math.cos(ca) * a.radius * 0.7, clawY + Math.sin(ca) * a.radius * 0.7);
        ctx.stroke();
      }
    }
  }

  // 4. Sculpted Animated Dragon Head (drawn in whichever depth layer head.z occupies!)
  const head = nodes[0];
  if (matchesLayer(head.z)) {
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(head.angle);

    const hs = Math.max(1.0, s) * 1.05;

    // Flowing luminous dragon mane streaming back from neck
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let m = -2; m <= 2; m++) {
      const mWave = Math.sin(tick * 0.18 + m * 1.1) * 2.2 * hs;
      ctx.strokeStyle = m % 2 === 0 ? pal.finColor : pal.bodyCore;
      ctx.lineWidth = (1.6 - Math.abs(m) * 0.22) * hs;
      ctx.beginPath();
      ctx.moveTo(-2 * hs, m * 1.9 * hs);
      ctx.quadraticCurveTo(
        -8 * hs,
        m * 3.4 * hs + mWave,
        -15 * hs,
        m * 2.4 * hs - mWave * 0.7
      );
      ctx.stroke();
    }
    ctx.restore();

    // Swept branching golden dragon antlers/horns
    ctx.strokeStyle = pal.hornColor;
    ctx.lineWidth = 1.45 * hs;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-1.5 * hs, side * 2.4 * hs);
      ctx.quadraticCurveTo(-7 * hs, side * 6.8 * hs, -13.5 * hs, side * 5.2 * hs);
      ctx.stroke();
      // Antler tine branch
      ctx.lineWidth = 1.0 * hs;
      ctx.beginPath();
      ctx.moveTo(-6.2 * hs, side * 5.5 * hs);
      ctx.lineTo(-9.5 * hs, side * 8.4 * hs);
      ctx.stroke();
      ctx.lineWidth = 1.45 * hs;
    }

    // Main sculpted head & snout silhouette
    const headGrad = ctx.createLinearGradient(-4 * hs, 0, 10 * hs, 0);
    headGrad.addColorStop(0, pal.bodyOuter);
    headGrad.addColorStop(0.55, pal.bodyCore);
    headGrad.addColorStop(1, pal.belly);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.moveTo(10.5 * hs, 0);
    ctx.quadraticCurveTo(6.5 * hs, -4.6 * hs, -3.5 * hs, -4.8 * hs);
    ctx.quadraticCurveTo(-6.2 * hs, 0, -3.5 * hs, 4.8 * hs);
    ctx.quadraticCurveTo(6.5 * hs, 4.6 * hs, 10.5 * hs, 0);
    ctx.closePath();
    ctx.fill();

    // Glowing snout bridge & crest
    ctx.strokeStyle = pal.scaleEdge;
    ctx.lineWidth = 0.9 * hs;
    ctx.beginPath();
    ctx.moveTo(-2 * hs, 0);
    ctx.lineTo(8.5 * hs, 0);
    ctx.stroke();

    // Blazing dragon eyes with additive shimmer
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = pal.eyeColor;
    ctx.beginPath();
    ctx.ellipse(2.8 * hs, -2.3 * hs, 1.8 * hs, 1.0 * hs, -0.2, 0, Math.PI * 2);
    ctx.ellipse(2.8 * hs, 2.3 * hs, 1.8 * hs, 1.0 * hs, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Two long sinuous flowing dragon whiskers trailing in the wind
    ctx.strokeStyle = pal.hornColor;
    ctx.lineWidth = 0.95 * hs;
    for (const side of [-1, 1]) {
      const w1 = Math.sin(tick * 0.16 + side) * 3.5 * hs;
      const w2 = Math.cos(tick * 0.14 - side) * 4.2 * hs;
      ctx.beginPath();
      ctx.moveTo(8.2 * hs, side * 1.8 * hs);
      ctx.bezierCurveTo(
        13.5 * hs,
        side * 5.2 * hs + w1,
        5.5 * hs,
        side * 10.5 * hs + w2,
        -5.5 * hs,
        side * 12.2 * hs - w1 * 0.6
      );
      ctx.stroke();
    }

    // Glowing Dragon Pearl / Qi breath orb floating just ahead of the snout
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pearlPulse = 2.4 * hs + Math.sin(tick * 0.18) * 0.6 * hs;
    const pearlGrad = ctx.createRadialGradient(14.5 * hs, 0, 0.4, 14.5 * hs, 0, pearlPulse * 2.4);
    pearlGrad.addColorStop(0, '#FFFFFF');
    pearlGrad.addColorStop(0.35, pal.sparkColor);
    pearlGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pearlGrad;
    ctx.beginPath();
    ctx.arc(14.5 * hs, 0, pearlPulse * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // 5. Shimmering celestial stardust & mist wisps in the dragon's wake
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 8; k++) {
    const idx = Math.min(SEGMENTS - 1, Math.floor((k * 3.4 + (tick * 0.25)) % SEGMENTS));
    const n = nodes[idx];
    if (!matchesLayer(n.z)) continue;
    const sx = n.x + Math.sin(tick * 0.12 + k * 2.3) * 7 * s;
    const sy = n.y + Math.cos(tick * 0.11 + k * 1.9) * 5 * s;
    const sr = (1.1 + (k % 3) * 0.55) * s;
    ctx.fillStyle = pal.sparkColor;
    ctx.globalAlpha = alpha * (0.38 + Math.sin(tick * 0.2 + k) * 0.22);
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

/**
 * Draws incandescent layered Phoenix Wings & swirling fire ribbons.
 */
export function drawPhoenixFlameEffect(
  ctx: CanvasRenderingContext2D,
  cx: number,
  feetY: number,
  scale: number,
  tick: number,
  layer: EffectLayer
): void {
  const s = Math.max(0.5, scale);
  const torsoY = feetY - 32 * s;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (layer === 'back') {
    // Solar flame halo behind shoulders
    const halo = ctx.createRadialGradient(cx, torsoY, 4 * s, cx, torsoY, 36 * s);
    halo.addColorStop(0, 'rgba(255, 245, 196, 0.45)');
    halo.addColorStop(0.45, 'rgba(251, 146, 60, 0.26)');
    halo.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, torsoY, 36 * s, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping left & right animated Phoenix Flame Wings (6 layered plumes each)
    const flap = Math.sin(tick * 0.085) * 0.16;
    for (const side of [-1, 1]) {
      for (let f = 0; f < 6; f++) {
        const u = f / 5;
        const spread = (16 + u * 26) * s;
        const lift = (-18 + u * 22) * s + Math.sin(tick * 0.14 + f * 0.8) * 3.2 * s;
        const tipX = cx + side * (spread + 10 * s);
        const tipY = torsoY + lift - flap * 24 * s * (1 - u * 0.5);
        const ctrlX = cx + side * (spread * 0.55);
        const ctrlY = torsoY + lift - 10 * s;

        const plumeGrad = ctx.createLinearGradient(cx, torsoY, tipX, tipY);
        plumeGrad.addColorStop(0, 'rgba(255, 244, 180, 0.72)');
        plumeGrad.addColorStop(0.48, 'rgba(251, 146, 60, 0.62)');
        plumeGrad.addColorStop(1, 'rgba(239, 68, 68, 0.08)');

        ctx.strokeStyle = plumeGrad;
        ctx.lineWidth = (4.8 - u * 2.1) * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + side * 4 * s, torsoY + (u - 0.3) * 8 * s);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        ctx.stroke();
      }
    }
  } else {
    // Rising golden-crimson phoenix embers & swirling fire wisps in front
    for (let i = 0; i < 12; i++) {
      const prog = ((tick * 0.015 + i / 12) % 1);
      const angle = tick * 0.09 + i * 1.4;
      const rad = (14 + Math.sin(prog * Math.PI) * 14) * s;
      const ex = cx + Math.cos(angle) * rad;
      const ey = feetY - prog * 62 * s;
      const r = (1.1 + (1 - prog) * 1.6) * s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(251, 113, 133, 0.72)';
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.9;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws jagged branching lightning bolt with outer plasma bloom + white-hot core.
 */
export function drawRealisticLightningBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: number,
  colorOuter = 'rgba(56, 189, 248, 0.75)',
  colorMid = 'rgba(186, 230, 253, 0.9)',
  thickness = 1.6,
  jitter = 8
): void {
  const steps = 6;
  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const envelope = Math.sin(t * Math.PI);
    const offset = Math.sin(seed * 19.3 + i * 7.7) * jitter * envelope;
    pts.push({
      x: x1 + dx * t + nx * offset,
      y: y1 + dy * t + ny * offset,
    });
  }
  pts.push({ x: x2, y: y2 });

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
  };

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer bloom
  ctx.strokeStyle = colorOuter;
  ctx.lineWidth = thickness * 3.4;
  trace();
  ctx.stroke();

  // Mid plasma
  ctx.strokeStyle = colorMid;
  ctx.lineWidth = thickness * 1.5;
  trace();
  ctx.stroke();

  // White-hot core
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(0.7, thickness * 0.65);
  trace();
  ctx.stroke();

  // Sub-branch off midpoint
  if (steps >= 4 && Math.abs(Math.sin(seed * 5.1)) > 0.35) {
    const mid = pts[Math.floor(steps / 2)];
    const bx = mid.x + (Math.cos(seed * 11.7) * 0.6 + nx * 0.4) * len * 0.32;
    const by = mid.y + (Math.sin(seed * 8.3) * 0.6 + ny * 0.4) * len * 0.32;
    ctx.strokeStyle = colorMid;
    ctx.lineWidth = thickness * 0.9;
    ctx.beginPath();
    ctx.moveTo(mid.x, mid.y);
    ctx.lineTo((mid.x + bx) * 0.5 + ny * 3, (mid.y + by) * 0.5 - nx * 3);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Renders the upgraded realistic visual effect (`VISUAL_EFFECTS`) split across
 * `'back'` and `'front'` passes around the character.
 */
export function drawEquippedVisualEffect(
  ctx: CanvasRenderingContext2D,
  effectId: VisualEffectId,
  cx: number,
  feetY: number,
  scale: number,
  tick: number,
  layer: EffectLayer
): void {
  const s = Math.max(0.5, scale);

  if (effectId === 'effect_celestial_dragon') {
    drawAnimatedCelestialDragon(ctx, cx, feetY, s, tick, layer, 'azure');
    return;
  }

  if (effectId === 'effect_phoenix_flame') {
    drawPhoenixFlameEffect(ctx, cx, feetY, s, tick, layer);
    return;
  }

  if (effectId === 'effect_celestial_lightning') {
    ctx.save();
    const arcPhase = Math.floor(tick / 4);
    if (layer === 'back') {
      // Soft ionized electric halo
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(cx, feetY - 28 * s, 2 * s, cx, feetY - 28 * s, 32 * s);
      glow.addColorStop(0, 'rgba(125, 211, 252, 0.28)');
      glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, feetY - 28 * s, 32 * s, 0, Math.PI * 2);
      ctx.fill();

      drawRealisticLightningBolt(
        ctx,
        cx - 22 * s,
        feetY - 56 * s,
        cx - 14 * s,
        feetY - 4 * s,
        arcPhase + 1.3,
        'rgba(56, 189, 248, 0.65)',
        'rgba(186, 230, 253, 0.88)',
        1.15 * s,
        7 * s
      );
    } else {
      // Crackling foreground lightning coil & ground discharge sparks
      const a0 = tick * 0.14;
      const x1 = cx + Math.cos(a0) * 20 * s;
      const y1 = feetY - 42 * s + Math.sin(a0 * 1.5) * 10 * s;
      const x2 = cx + Math.cos(a0 + 2.2) * 22 * s;
      const y2 = feetY - 14 * s + Math.cos(a0) * 6 * s;
      drawRealisticLightningBolt(
        ctx,
        x1,
        y1,
        x2,
        y2,
        arcPhase + 7.1,
        'rgba(56, 189, 248, 0.72)',
        'rgba(224, 242, 254, 0.95)',
        1.05 * s,
        6 * s
      );
      if (tick % 6 < 3) {
        drawRealisticLightningBolt(
          ctx,
          cx + 18 * s,
          feetY - 50 * s,
          cx + 10 * s,
          feetY - 2 * s,
          arcPhase + 3.9,
          'rgba(56, 189, 248, 0.55)',
          'rgba(186, 230, 253, 0.85)',
          0.95 * s,
          6 * s
        );
      }
    }
    ctx.restore();
    return;
  }

  if (effectId === 'effect_golden_lotus') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rot = tick * 0.025;
    const petalCount = 8;

    for (let i = 0; i < petalCount; i++) {
      const ang = rot + (i / petalCount) * Math.PI * 2;
      const z = Math.sin(ang);
      if ((layer === 'back' && z >= 0) || (layer === 'front' && z < 0)) continue;
      const px = cx + Math.cos(ang) * 20 * s;
      const py = feetY - 2 * s + z * 6.5 * s;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.cos(ang) * 0.45);
      const pg = ctx.createRadialGradient(0, -3 * s, 1, 0, -2 * s, 9 * s);
      pg.addColorStop(0, 'rgba(255, 251, 220, 0.9)');
      pg.addColorStop(0.55, 'rgba(251, 191, 36, 0.55)');
      pg.addColorStop(1, 'rgba(245, 158, 11, 0.05)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, -3 * s, 6.2 * s, 3.6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (layer === 'back') {
      const beam = ctx.createLinearGradient(cx, feetY, cx, feetY - 64 * s);
      beam.addColorStop(0, 'rgba(253, 224, 71, 0.30)');
      beam.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(cx - 18 * s, feetY - 64 * s, 36 * s, 64 * s);
    } else {
      // Drifting golden stardust
      for (let i = 0; i < 8; i++) {
        const prog = ((tick * 0.014 + i / 8) % 1);
        const sx = cx + Math.sin(tick * 0.05 + i * 1.9) * 20 * s;
        const sy = feetY - 4 * s - prog * 54 * s;
        ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.globalAlpha = Math.sin(prog * Math.PI);
        ctx.beginPath();
        ctx.arc(sx, sy, (1.1 + (i % 2) * 0.6) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (effectId === 'effect_crimson_sword_aura') {
    ctx.save();
    const swordCount = 6;
    const centerY = feetY - 30 * s;
    for (let i = 0; i < swordCount; i++) {
      const ang = tick * 0.075 + (i / swordCount) * Math.PI * 2;
      const z = Math.sin(ang);
      if ((layer === 'back' && z >= 0) || (layer === 'front' && z < 0)) continue;

      const rx = 28 * s;
      const ry = 10 * s;
      const sx = cx + Math.cos(ang) * rx;
      const sy = centerY + z * ry + Math.sin(ang * 2) * 4 * s;

      // Glowing curved motion trail behind each spirit sword
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(251, 113, 133, 0.5)' : 'rgba(253, 186, 116, 0.45)';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const ta = ang - k * 0.16;
        const tx = cx + Math.cos(ta) * rx;
        const ty = centerY + Math.sin(ta) * ry + Math.sin(ta * 2) * 4 * s;
        if (k === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();

      // Detailed glowing spirit sword silhouette
      const tangent = Math.atan2(
        Math.cos(ang) * ry + Math.cos(ang * 2) * 8 * s,
        -Math.sin(ang) * rx
      );
      ctx.translate(sx, sy);
      ctx.rotate(tangent);
      const bladeScale = (0.78 + (z + 1) * 0.18) * s;

      // Blade glow
      ctx.fillStyle = '#FFF1F2';
      ctx.shadowColor = '#FB7185';
      ctx.shadowBlur = 8 * s;
      ctx.beginPath();
      ctx.moveTo(10 * bladeScale, 0);
      ctx.lineTo(-4 * bladeScale, -1.5 * bladeScale);
      ctx.lineTo(-4 * bladeScale, 1.5 * bladeScale);
      ctx.closePath();
      ctx.fill();

      // Golden crossguard & hilt
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(-5 * bladeScale, -3.2 * bladeScale, 1.6 * bladeScale, 6.4 * bladeScale);
      ctx.fillStyle = '#9F1239';
      ctx.fillRect(-8.5 * bladeScale, -0.9 * bladeScale, 3.6 * bladeScale, 1.8 * bladeScale);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (effectId === 'effect_void_eclipse') {
    ctx.save();
    const cy = feetY - 34 * s;
    if (layer === 'back') {
      // Obsidian eclipse sun & violet-gold corona + rotating engraved Dao array behind character
      const corona = ctx.createRadialGradient(cx, cy, 10 * s, cx, cy, 34 * s);
      corona.addColorStop(0, 'rgba(20, 12, 34, 0.72)');
      corona.addColorStop(0.45, 'rgba(139, 92, 246, 0.36)');
      corona.addColorStop(0.75, 'rgba(250, 204, 21, 0.18)');
      corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, 34 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tick * 0.018);
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * s, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 17.5 * s, 0, Math.PI * 2);
      ctx.stroke();

      // 8 Bagua trigram dashes around the celestial ring
      for (let g = 0; g < 8; g++) {
        ctx.save();
        ctx.rotate((g / 8) * Math.PI * 2);
        ctx.fillStyle = 'rgba(233, 213, 255, 0.78)';
        ctx.fillRect(-3 * s, -21.2 * s, 6 * s, 1.1 * s);
        ctx.fillRect(-3 * s, -19.2 * s, 2.5 * s, 1.0 * s);
        ctx.fillRect(0.5 * s, -19.2 * s, 2.5 * s, 1.0 * s);
        ctx.restore();
      }
      ctx.restore();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const ang = -tick * 0.05 + (i / 8) * Math.PI * 2;
        const px = cx + Math.cos(ang) * 23 * s;
        const py = cy + Math.sin(ang) * 14 * s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(196, 181, 253, 0.8)' : 'rgba(253, 224, 71, 0.72)';
        ctx.beginPath();
        ctx.arc(px, py, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (effectId === 'effect_jade_immortal_mist') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bands = layer === 'back' ? 3 : 2;
    for (let b = 0; b < bands; b++) {
      const yBase = feetY - (layer === 'back' ? 14 + b * 15 : 8 + b * 16) * s;
      const drift = Math.sin(tick * 0.045 + b * 2.1 + (layer === 'front' ? 1.5 : 0)) * 12 * s;
      const grad = ctx.createLinearGradient(cx - 32 * s + drift, yBase, cx + 32 * s + drift, yBase);
      grad.addColorStop(0, 'rgba(110, 231, 183, 0)');
      grad.addColorStop(0.5, layer === 'back' ? 'rgba(110, 231, 183, 0.34)' : 'rgba(167, 243, 208, 0.28)');
      grad.addColorStop(1, 'rgba(52, 211, 153, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = (layer === 'back' ? 7 : 5) * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 30 * s + drift, yBase);
      ctx.bezierCurveTo(
        cx - 10 * s + drift,
        yBase - 6 * s,
        cx + 10 * s + drift,
        yBase + 6 * s,
        cx + 30 * s + drift,
        yBase - 2 * s
      );
      ctx.stroke();
    }
    if (layer === 'front') {
      for (let i = 0; i < 7; i++) {
        const prog = ((tick * 0.012 + i / 7) % 1);
        const mx = cx + Math.sin(tick * 0.04 + i * 2.2) * 22 * s;
        const my = feetY - prog * 54 * s;
        ctx.fillStyle = 'rgba(167, 243, 208, 0.8)';
        ctx.globalAlpha = Math.sin(prog * Math.PI);
        ctx.beginPath();
        ctx.arc(mx, my, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/**
 * Draws realistic Xianxia Cultivation Realm Aura, Meditation Dao Array,
 * and dynamic Sword-Qi / Spirit-Dragon Combat Strikes!
 */
export function drawCultivationRealmAura(
  ctx: CanvasRenderingContext2D,
  options: {
    cx: number;
    feetY: number;
    scale: number;
    tick: number;
    realmTier: number;
    cultivationPath: 'orthodox' | 'demonic';
    pose: CharacterPose;
    facing: 'left' | 'right';
    layer: EffectLayer;
  }
): void {
  const { cx, feetY, scale, tick, realmTier, cultivationPath, pose, facing, layer } = options;
  const s = Math.max(0.5, scale);
  const isDemonic = cultivationPath === 'demonic';
  const primaryRgb = isDemonic
    ? '244, 63, 94'
    : realmTier >= 4
      ? '251, 191, 36'
      : realmTier >= 2
        ? '45, 212, 191'
        : '96, 165, 250';
  const secondaryRgb = isDemonic
    ? '168, 85, 247'
    : realmTier >= 4
      ? '254, 240, 138'
      : '165, 243, 252';

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1. Ground Dao Formation Ring (Meditation or High Realm)
  if (layer === 'back' && (pose === 'meditate' || realmTier >= 2)) {
    const ringRadiusX = (pose === 'meditate' ? 26 : 19 + realmTier * 2) * s;
    const ringRadiusY = ringRadiusX * 0.34;
    const pulse = 0.72 + Math.sin(tick * 0.08) * 0.18;

    const floorGlow = ctx.createRadialGradient(
      cx,
      feetY,
      2 * s,
      cx,
      feetY,
      ringRadiusX * 1.25
    );
    floorGlow.addColorStop(0, `rgba(${primaryRgb}, ${(0.28 * pulse).toFixed(3)})`);
    floorGlow.addColorStop(0.6, `rgba(${secondaryRgb}, ${(0.12 * pulse).toFixed(3)})`);
    floorGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.ellipse(cx, feetY, ringRadiusX * 1.25, ringRadiusY * 1.35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotating sacred geometry ring under feet
    ctx.save();
    ctx.translate(cx, feetY);
    ctx.scale(1, 0.34);
    ctx.rotate(tick * (isDemonic ? -0.025 : 0.022));
    ctx.strokeStyle = `rgba(${primaryRgb}, ${(0.55 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.35 * s;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadiusX, 0, Math.PI * 2);
    ctx.stroke();

    if (pose === 'meditate' || realmTier >= 3) {
      ctx.strokeStyle = `rgba(${secondaryRgb}, ${(0.42 * pulse).toFixed(3)})`;
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.arc(0, 0, ringRadiusX * 0.74, 0, Math.PI * 2);
      ctx.stroke();
      // Inscribed Dao hexagram / star lines
      const pts = 6;
      ctx.beginPath();
      for (let i = 0; i <= pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const px = Math.cos(a) * ringRadiusX * 0.96;
        const py = Math.sin(a) * ringRadiusX * 0.96;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Soft Immortal Volumetric Halo + Rising Qi Streams
  if (layer === 'back' && (realmTier >= 1 || pose === 'meditate')) {
    const auraH = (44 + realmTier * 6) * s;
    const auraW = (18 + realmTier * 3) * s;
    const bodyAura = ctx.createRadialGradient(
      cx,
      feetY - auraH * 0.48,
      2 * s,
      cx,
      feetY - auraH * 0.48,
      auraW * 1.45
    );
    bodyAura.addColorStop(0, `rgba(${secondaryRgb}, ${(0.18 + realmTier * 0.035).toFixed(3)})`);
    bodyAura.addColorStop(0.55, `rgba(${primaryRgb}, ${(0.12 + realmTier * 0.025).toFixed(3)})`);
    bodyAura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bodyAura;
    ctx.beginPath();
    ctx.ellipse(cx, feetY - auraH * 0.48, auraW * 1.45, auraH * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Immortal Halo behind head at Nascent Soul+ (realmTier >= 3)
    if (realmTier >= 3) {
      const headY = feetY - 46 * s;
      const haloR = (13 + (realmTier - 3) * 2.5) * s;
      ctx.save();
      ctx.translate(cx, headY);
      ctx.rotate(tick * 0.015);
      ctx.strokeStyle = `rgba(${secondaryRgb}, 0.58)`;
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.stroke();
      for (let r = 0; r < 8; r++) {
        const ra = (r / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * (haloR - 2 * s), Math.sin(ra) * (haloR - 2 * s));
        ctx.lineTo(Math.cos(ra) * (haloR + 3.5 * s), Math.sin(ra) * (haloR + 3.5 * s));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 3. Ascending Qi Ribbons & Sparkles in Front
  if (layer === 'front' && (realmTier >= 1 || pose === 'meditate')) {
    const moteCount = Math.min(12, 4 + realmTier * 2);
    for (let i = 0; i < moteCount; i++) {
      const prog = ((tick * (0.014 + (i % 3) * 0.004) + i / moteCount) % 1);
      const spiral = tick * 0.06 + i * 1.7 + prog * 4.2;
      const rad = (10 + Math.sin(prog * Math.PI) * (9 + realmTier * 1.5)) * s;
      const mx = cx + Math.cos(spiral) * rad;
      const my = feetY - 3 * s - prog * (46 + realmTier * 5) * s;
      const alpha = Math.sin(prog * Math.PI) * 0.78;
      ctx.fillStyle = i % 2 === 0 ? `rgba(${secondaryRgb}, ${alpha.toFixed(3)})` : `rgba(${primaryRgb}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, (0.9 + (i % 2) * 0.55) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Dynamic Sword-Qi Crescent Slashes + Spirit Dragon Strike during Combat (`pose === 'sword'`)!
  if (pose === 'sword') {
    const dir = facing === 'left' ? -1 : 1;
    const slashPhase = (tick % 36) / 36;
    if (layer === 'front' && slashPhase < 0.72) {
      const slashAlpha = Math.sin((slashPhase / 0.72) * Math.PI);
      const slashCx = cx + dir * (14 + slashPhase * 16) * s;
      const slashCy = feetY - 29 * s;
      const slashR = (18 + realmTier * 3.5) * s;

      ctx.save();
      ctx.translate(slashCx, slashCy);
      if (dir < 0) ctx.scale(-1, 1);
      ctx.rotate(-0.55 + slashPhase * 1.15);

      const slashGrad = ctx.createRadialGradient(0, 0, slashR * 0.45, 0, 0, slashR * 1.15);
      slashGrad.addColorStop(0, 'rgba(255,255,255,0)');
      slashGrad.addColorStop(0.65, `rgba(${primaryRgb}, ${(0.55 * slashAlpha).toFixed(3)})`);
      slashGrad.addColorStop(0.88, `rgba(255, 255, 255, ${(0.9 * slashAlpha).toFixed(3)})`);
      slashGrad.addColorStop(1, 'rgba(255,255,255,0)');

      ctx.strokeStyle = slashGrad;
      ctx.lineWidth = (4.5 + realmTier * 0.8) * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, slashR, -1.05, 0.95);
      ctx.stroke();
      ctx.restore();
    }

    // High-realm cultivators manifest a living surging Spirit Dragon when unleashing sword arts!
    if (realmTier >= 2) {
      drawAnimatedCelestialDragon(
        ctx,
        cx,
        feetY,
        s * 0.72,
        tick * 1.25,
        layer,
        isDemonic ? 'crimson' : realmTier >= 4 ? 'gold' : 'azure',
        {
          alpha: 0.88,
          attackLunge: true,
          facing,
        }
      );
    }
  }

  ctx.restore();
}

/**
 * Draws a dramatic realistic breakthrough ascension dragon & branching tribulation lightning
 * across the altar scene during realm breakthrough ceremonies.
 */
export function drawBreakthroughAscensionDragon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  feetY: number,
  scale: number,
  tick: number,
  phase: 'charge' | 'lightning' | 'ascend',
  isDemonic: boolean,
  layer: EffectLayer
): void {
  const variant = isDemonic ? 'crimson' : phase === 'ascend' ? 'gold' : 'azure';
  const alpha = phase === 'charge' ? 0.65 : phase === 'lightning' ? 0.92 : 1.0;

  drawAnimatedCelestialDragon(ctx, cx, feetY - (phase === 'ascend' ? 14 * scale : 0), scale * 1.25, tick * 1.3, layer, variant, {
    orbitRadiusX: phase === 'ascend' ? 52 : 42,
    orbitRadiusY: 16,
    heightSpan: phase === 'ascend' ? 88 : 66,
    alpha,
  });

  if (phase === 'lightning' && layer === 'front') {
    const boltSeed = Math.floor(tick / 2);
    const outer = isDemonic ? 'rgba(244, 63, 94, 0.8)' : 'rgba(56, 189, 248, 0.8)';
    const mid = isDemonic ? 'rgba(253, 164, 175, 0.95)' : 'rgba(224, 242, 254, 0.95)';
    drawRealisticLightningBolt(ctx, cx - 28 * scale, 0, cx, feetY - 38 * scale, boltSeed + 1, outer, mid, 2.2 * scale, 16 * scale);
    drawRealisticLightningBolt(ctx, cx + 32 * scale, 0, cx + 4 * scale, feetY - 30 * scale, boltSeed + 5, outer, mid, 1.8 * scale, 14 * scale);
  }
}
