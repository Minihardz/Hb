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

export type DragonVariant = 'azure' | 'gold' | 'crimson';

export interface DragonVariantPalette {
  auraGlow: string;
  inkOutline: string;
  bodyOuter: string;
  bodyCore: string;
  bodyLight: string;
  belly: string;
  bellyHighlight: string;
  bellyRib: string;
  scaleShadow: string;
  scaleEdge: string;
  finDark: string;
  finColor: string;
  finTip: string;
  hornColor: string;
  hornHighlight: string;
  clawColor: string;
  whiskerColor: string;
  eyeColor: string;
  sparkColor: string;
}

export const DRAGON_PALETTES: Record<DragonVariant, DragonVariantPalette> = {
  /** Orthodox / Imperial Path: Radiant Golden-Scaled Dragon with ivory-cream ribbed belly & fiery scarlet-orange mane/tail plume */
  gold: {
    auraGlow: 'rgba(251, 191, 36, 0.24)',
    inkOutline: '#3D1506',
    bodyOuter: '#B45309',
    bodyCore: '#EAB308',
    bodyLight: '#FDE047',
    belly: '#FEF3C7',
    bellyHighlight: '#FFFDF2',
    bellyRib: '#B45309',
    scaleShadow: '#92400E',
    scaleEdge: '#FEF9C3',
    finDark: '#991B1B',
    finColor: '#DC2626',
    finTip: '#F97316',
    hornColor: '#FDE68A',
    hornHighlight: '#FFFDF5',
    clawColor: '#FEF9C3',
    whiskerColor: '#FACC15',
    eyeColor: '#FFFBEB',
    sparkColor: '#FDE047',
  },
  /** Demonic Path: Fierce Crimson-Scaled Demon Dragon with warm golden-ochre ribbed belly & dark blood-crimson flame mane */
  crimson: {
    auraGlow: 'rgba(220, 38, 38, 0.26)',
    inkOutline: '#240505',
    bodyOuter: '#7F1D1D',
    bodyCore: '#C81E1E',
    bodyLight: '#EF4444',
    belly: '#EAB308',
    bellyHighlight: '#FDE68A',
    bellyRib: '#78350F',
    scaleShadow: '#640C0C',
    scaleEdge: '#FCA5A5',
    finDark: '#4C0709',
    finColor: '#991B1B',
    finTip: '#EF4444',
    hornColor: '#F59E0B',
    hornHighlight: '#FEF08A',
    clawColor: '#FBBF24',
    whiskerColor: '#FBBF24',
    eyeColor: '#FEF08A',
    sparkColor: '#FCA5A5',
  },
  /** Celestial Azure variant (used during early realm breakthrough charge / optional) */
  azure: {
    auraGlow: 'rgba(56, 189, 248, 0.24)',
    inkOutline: '#0A223D',
    bodyOuter: '#0369A1',
    bodyCore: '#0EA5E9',
    bodyLight: '#7DD3FC',
    belly: '#E0F7FF',
    bellyHighlight: '#FFFFFF',
    bellyRib: '#0284C7',
    scaleShadow: '#075985',
    scaleEdge: '#E0F2FE',
    finDark: '#1D4ED8',
    finColor: '#38BDF8',
    finTip: '#A5F3FC',
    hornColor: '#FDE68A',
    hornHighlight: '#FFFBEB',
    clawColor: '#FEF08A',
    whiskerColor: '#FDE68A',
    eyeColor: '#FEF08A',
    sparkColor: '#A5F3FC',
  },
};

/** Maps cultivator path to its iconic dragon variant: Orthodox -> Imperial Golden-Flame, Demonic -> Crimson-Gold Demon Dragon */
export function resolveDragonVariantForPath(
  cultivationPath?: 'orthodox' | 'demonic'
): 'gold' | 'crimson' {
  return cultivationPath === 'demonic' ? 'crimson' : 'gold';
}

export interface DragonSpineNode {
  u: number;
  x: number;
  y: number;
  z: number; // < 0 behind character, >= 0 in front of character
  radius: number;
  angle: number; // tangent angle pointing tail -> head
  dorsalX: number; // unit vector pointing toward dorsal back/mane
  dorsalY: number;
}

/**
 * Pure geometry solver for the 3D coiling or lunging Chinese Dragon spine.
 * Guarantees continuous dorsal/ventral normals with zero popping across frames.
 */
export function computeDragonSpineNodes(
  cx: number,
  feetY: number,
  scale: number,
  tick: number,
  options?: {
    orbitRadiusX?: number;
    orbitRadiusY?: number;
    heightSpan?: number;
    attackLunge?: boolean;
    facing?: 'left' | 'right';
    segments?: number;
  }
): DragonSpineNode[] {
  const s = Math.max(0.5, scale);
  const rx = (options?.orbitRadiusX ?? 31) * s;
  const ry = (options?.orbitRadiusY ?? 4.5) * s;
  const hSpan = (options?.heightSpan ?? 58) * s;
  const dir = options?.facing === 'left' ? -1 : 1;
  const SEGMENTS = options?.segments ?? 42;
  const t = tick * 0.032;
  const baseR = 4.35 * s;

  const raw: { u: number; x: number; y: number; z: number; radius: number }[] = [];

  for (let i = 0; i < SEGMENTS; i++) {
    const u = i / (SEGMENTS - 1); // 0 = head junction, 1 = tail tip
    let x: number;
    let y: number;
    let z: number;

    if (options?.attackLunge) {
      const wavePhase = t * 2.0 - u * 4.5;
      const forward = (1 - u * 1.55) * 44 * s * dir;
      const rise = -30 * s - (1 - u) * 16 * s + Math.sin(wavePhase) * 8.5 * s;
      x = cx + forward + Math.cos(wavePhase * 0.65) * 4.0 * s;
      y = feetY + rise;
      z = Math.cos(wavePhase * 0.55);
    } else {
      // Majestic guardian 3D helix wrapping smoothly around the cultivator:
      // - Head hovers proudly ABOVE & BESIDE the cultivator's crown (never covering the face!)
      // - Upper arch sweeps gracefully BEHIND the shoulders (z < 0)
      // - Lower graceful coil sweeps IN FRONT of the lower waist/robe (z > 0)
      // - Tail sweeps smoothly outward & upward with zero hairpin pinch!
      const theta = u * Math.PI * 1.92 + 0.72 - t * 0.68;
      // Wider at shoulders/waist so the character stays clearly framed in the center
      const radialEnvelope = 0.88 + 0.16 * Math.sin(u * Math.PI);
      x = cx + dir * Math.sin(theta) * rx * radialEnvelope;
      z = Math.cos(theta);

      // Smooth C2 vertical profile: high proud head (1.08 * hSpan) -> waist coil (0.18 * hSpan) -> graceful wide upward tail sweep (0.36 * hSpan)
      const smoothDrop = Math.sin(Math.min(1, u / 0.82) * Math.PI * 0.5);
      const tailLift = u > 0.72 ? Math.pow((u - 0.72) / 0.28, 2.0) * 0.22 : 0;
      const breathWave = Math.sin(t * 1.15 - u * 2.4) * 1.4 * s;
      y =
        feetY -
        hSpan * (1.06 - smoothDrop * 0.86 + tailLift) +
        Math.sin(theta * 1.2) * ry * 0.35 +
        breathWave;
    }

    // Sleek, authentic Chinese dragon muscular taper: refined neck -> proud torso -> slender tapering tail
    let taper: number;
    if (u < 0.08) {
      taper = 0.68 + (u / 0.08) * 0.26;
    } else if (u <= 0.48) {
      taper = 0.94 + Math.sin(((u - 0.08) / 0.4) * Math.PI) * 0.1;
    } else {
      taper = 0.94 * Math.pow(Math.max(0.06, 1 - (u - 0.48) / 0.52), 0.78);
    }
    const radius = Math.max(0.9 * s, baseR * taper);
    raw.push({ u, x, y, z, radius });
  }

  const nodes: DragonSpineNode[] = [];
  for (let i = 0; i < SEGMENTS; i++) {
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(SEGMENTS - 1, i + 1)];
    const dx = prev.x - next.x;
    const dy = prev.y - next.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const angle = Math.atan2(ty, tx);

    let dorsalX: number;
    let dorsalY: number;
    if (options?.attackLunge) {
      dorsalX = dir >= 0 ? ty : -ty;
      dorsalY = dir >= 0 ? -tx : tx;
    } else {
      dorsalX = -ty * dir;
      dorsalY = tx * dir;
    }

    nodes.push({
      ...raw[i],
      angle,
      dorsalX,
      dorsalY,
    });
  }

  return nodes;
}

/** Draws an organic, curved muscular 4-clawed Chinese dragon limb with elbow flame tuft and hooked talons */
function drawDragonClawedLeg(
  ctx: CanvasRenderingContext2D,
  node: DragonSpineNode,
  pal: DragonVariantPalette,
  s: number,
  tick: number,
  reachBias: 1 | -1, // +1 forward/ventral reach, -1 trailing/lower reach
  isHind: boolean
): void {
  const r = node.radius;
  const tx = Math.cos(node.angle);
  const ty = Math.sin(node.angle);
  // Legs ALWAYS emerge from the ventral (belly) side of the body!
  const vx = -node.dorsalX;
  const vy = -node.dorsalY;
  const flex = Math.sin(tick * 0.085 + (isHind ? 2.2 : 0.4) + reachBias * 0.7) * 0.12;

  // Shoulder anchor embedded softly inside the ventral flank
  const sx = node.x + vx * r * 0.35 + tx * r * 0.25 * reachBias;
  const sy = node.y + vy * r * 0.35 + ty * r * 0.25 * reachBias;

  // Organic curved upper arm / thigh sweeping downward-outward
  const upperLen = r * (isHind ? 1.32 : 1.25);
  const elbowDirX = vx * 0.92 + tx * (isHind ? -0.42 : 0.28 * reachBias);
  const elbowDirY = vy * 0.92 + ty * (isHind ? -0.42 : 0.28 * reachBias);
  const elbowNorm = Math.hypot(elbowDirX, elbowDirY) || 1;
  const ex = sx + (elbowDirX / elbowNorm) * upperLen;
  const ey = sy + (elbowDirY / elbowNorm) * upperLen;

  // Forearm bends forward in a fierce grasping Chinese dragon claw pose
  const foreLen = r * (isHind ? 1.15 : 1.22);
  const foreDirX = tx * (reachBias > 0 ? 0.82 : 0.55) + vx * 0.58;
  const foreDirY = ty * (reachBias > 0 ? 0.82 : 0.55) + vy * 0.58;
  const foreAngle = Math.atan2(foreDirY, foreDirX) + flex;
  const wx = ex + Math.cos(foreAngle) * foreLen;
  const wy = ey + Math.sin(foreAngle) * foreLen;

  const inkW = Math.max(0.7, 0.48 * s);
  ctx.save();

  // 1. Flowing swept-back elbow flame tuft (fine brush-inked 3-lock plume)
  const tuftBackAngle = Math.atan2(ey - wy, ex - wx) - 0.18;
  const tuftLen = r * 1.15;
  ctx.fillStyle = pal.finColor;
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = inkW * 0.85;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  for (let f = -1; f <= 1; f++) {
    const fa = tuftBackAngle + f * 0.26;
    const fl = tuftLen * (f === 0 ? 1.15 : 0.84);
    const tipX = ex + Math.cos(fa) * fl;
    const tipY = ey + Math.sin(fa) * fl;
    ctx.quadraticCurveTo(
      ex + Math.cos(fa + 0.16) * fl * 0.55,
      ey + Math.sin(fa + 0.16) * fl * 0.55,
      tipX,
      tipY
    );
    ctx.lineTo(ex + Math.cos(fa + 0.22) * r * 0.26, ey + Math.sin(fa + 0.22) * r * 0.26);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Sculpted curved muscular limb (smooth quadratic Bezier bicep & forearm!)
  const upAng = Math.atan2(ey - sy, ex - sx);
  const upNx = -Math.sin(upAng);
  const upNy = Math.cos(upAng);
  const foNx = -Math.sin(foreAngle);
  const foNy = Math.cos(foreAngle);
  const wShoulder = r * 0.42;
  const wElbow = r * 0.3;
  const wWrist = r * 0.2;

  const midUpX = (sx + ex) * 0.5;
  const midUpY = (sy + ey) * 0.5;
  const midFoX = (ex + wx) * 0.5;
  const midFoY = (ey + wy) * 0.5;

  ctx.fillStyle = pal.bodyCore;
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = inkW;
  ctx.beginPath();
  ctx.moveTo(sx + upNx * wShoulder, sy + upNy * wShoulder);
  ctx.quadraticCurveTo(
    midUpX + upNx * wShoulder * 1.05,
    midUpY + upNy * wShoulder * 1.05,
    ex + upNx * wElbow,
    ey + upNy * wElbow
  );
  ctx.quadraticCurveTo(
    midFoX + foNx * wElbow * 0.92,
    midFoY + foNy * wElbow * 0.92,
    wx + foNx * wWrist,
    wy + foNy * wWrist
  );
  ctx.lineTo(wx - foNx * wWrist, wy - foNy * wWrist);
  ctx.quadraticCurveTo(
    midFoX - foNx * wElbow * 0.8,
    midFoY - foNy * wElbow * 0.8,
    ex - upNx * wElbow * 0.85,
    ey - upNy * wElbow * 0.85
  );
  ctx.quadraticCurveTo(
    midUpX - upNx * wShoulder * 0.85,
    midUpY - upNy * wShoulder * 0.85,
    sx - upNx * wShoulder * 0.9,
    sy - upNy * wShoulder * 0.9
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner warm specular highlight along muscle ridge
  ctx.strokeStyle = pal.bodyLight;
  ctx.lineWidth = Math.max(0.55, 0.42 * s);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(ex, ey, wx, wy);
  ctx.stroke();

  // 3. Curved muscular paw + 4 hooked grasping dragon claws!
  ctx.fillStyle = pal.bodyCore;
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = inkW;
  ctx.beginPath();
  ctx.arc(wx, wy, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const toeSpecs = [
    { offset: -0.78, len: 0.46, hook: 0.65 },
    { offset: -0.26, len: 0.56, hook: 0.58 },
    { offset: 0.24, len: 0.56, hook: 0.48 },
    { offset: 0.82, len: 0.44, hook: -0.68 }, // opposing thumb talon!
  ];
  for (const ts of toeSpecs) {
    const tAng = foreAngle + ts.offset;
    const toeLen = r * ts.len;
    const knX = wx + Math.cos(tAng) * toeLen;
    const knY = wy + Math.sin(tAng) * toeLen;

    // Curved muscular toe
    ctx.strokeStyle = pal.inkOutline;
    ctx.lineWidth = Math.max(1.2, r * 0.24) + inkW * 0.7;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(
      wx + Math.cos(tAng - ts.hook * 0.15) * toeLen * 0.55,
      wy + Math.sin(tAng - ts.hook * 0.15) * toeLen * 0.55,
      knX,
      knY
    );
    ctx.stroke();

    ctx.strokeStyle = pal.bodyLight;
    ctx.lineWidth = Math.max(0.8, r * 0.15);
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(
      wx + Math.cos(tAng - ts.hook * 0.15) * toeLen * 0.55,
      wy + Math.sin(tAng - ts.hook * 0.15) * toeLen * 0.55,
      knX,
      knY
    );
    ctx.stroke();

    // Hooked needle-sharp talon curving inward
    const clawAng = tAng + ts.hook;
    const clawLen = r * 0.44;
    const tipX = knX + Math.cos(clawAng) * clawLen;
    const tipY = knY + Math.sin(clawAng) * clawLen;
    const midX = knX + Math.cos(tAng + ts.hook * 0.35) * clawLen * 0.56;
    const midY = knY + Math.sin(tAng + ts.hook * 0.35) * clawLen * 0.56;
    const bpX = -Math.sin(tAng) * r * 0.1;
    const bpY = Math.cos(tAng) * r * 0.1;

    ctx.fillStyle = pal.clawColor;
    ctx.strokeStyle = pal.inkOutline;
    ctx.lineWidth = Math.max(0.55, 0.4 * s);
    ctx.beginPath();
    ctx.moveTo(knX + bpX, knY + bpY);
    ctx.quadraticCurveTo(midX + bpX * 0.55, midY + bpY * 0.55, tipX, tipY);
    ctx.quadraticCurveTo(midX - bpX * 0.35, midY - bpY * 0.35, knX - bpX, knY - bpY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/** Draws a graceful flowing flame-silk tail plume sweeping seamlessly from the tapered tail tip */
function drawDragonTailPlume(
  ctx: CanvasRenderingContext2D,
  nodes: DragonSpineNode[],
  pal: DragonVariantPalette,
  s: number,
  tick: number
): void {
  const tip = nodes[nodes.length - 1];
  const prev = nodes[Math.max(0, nodes.length - 3)];
  const tailAng = Math.atan2(tip.y - prev.y, tip.x - prev.x);
  const ps = Math.max(0.65, s);
  const wave = Math.sin(tick * 0.12) * 0.12;

  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(tailAng + wave);

  const fronds = [
    { len: 12.5, spread: -0.44, width: 2.1, curl: -0.48, color: pal.finDark },
    { len: 13.5, spread: 0.4, width: 2.1, curl: 0.44, color: pal.finDark },
    { len: 17.0, spread: -0.18, width: 2.5, curl: -0.32, color: pal.finColor },
    { len: 16.0, spread: 0.18, width: 2.4, curl: 0.28, color: pal.finColor },
    { len: 19.5, spread: -0.02, width: 2.7, curl: -0.22, color: pal.finTip },
  ];

  const inkW = Math.max(0.65, 0.46 * s);
  for (const f of fronds) {
    const L = f.len * ps;
    const W = f.width * ps;
    const tipX = Math.cos(f.spread) * L;
    const tipY = Math.sin(f.spread) * L;
    const c1x = Math.cos(f.spread + f.curl) * L * 0.56;
    const c1y = Math.sin(f.spread + f.curl) * L * 0.56;
    const nx = -Math.sin(f.spread);
    const ny = Math.cos(f.spread);

    const grad = ctx.createLinearGradient(0, 0, tipX, tipY);
    grad.addColorStop(0, pal.finDark);
    grad.addColorStop(0.55, f.color);
    grad.addColorStop(1, pal.finTip);

    ctx.fillStyle = grad;
    ctx.strokeStyle = pal.inkOutline;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.moveTo(nx * W * 0.24, ny * W * 0.24);
    ctx.quadraticCurveTo(c1x + nx * W * 0.65, c1y + ny * W * 0.65, tipX, tipY);
    ctx.quadraticCurveTo(c1x - nx * W * 0.32, c1y - ny * W * 0.32, -nx * W * 0.24, -ny * W * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/** Draws a sleek, finely brush-inked heroic roaring side-profile Chinese Dragon Head (always upright!) */
function drawIllustratedDragonHead(
  ctx: CanvasRenderingContext2D,
  head: DragonSpineNode,
  pal: DragonVariantPalette,
  s: number,
  tick: number
): void {
  const hs = Math.max(0.7, s) * 0.94;
  const inkW = Math.max(0.65, 0.44 * hs);
  const facingLeft = Math.cos(head.angle) < 0;
  const roar = Math.sin(tick * 0.11) * 0.7;

  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(head.angle);
  if (facingLeft) {
    ctx.scale(1, -1);
  }

  // 1. Flowing Silk-Flame Crown & Cheek Mane streaming smoothly into the neck
  const maneLocks = [
    { bx: -1.5, by: -4.8, len: 13.5, ang: -2.52, w: 2.2, c: pal.finDark },
    { bx: -2.8, by: -3.5, len: 15.8, ang: -2.78, w: 2.5, c: pal.finColor },
    { bx: -3.5, by: -1.6, len: 16.5, ang: -2.98, w: 2.6, c: pal.finColor },
    { bx: -3.6, by: 0.6, len: 14.8, ang: 3.04, w: 2.4, c: pal.finDark },
    { bx: -2.8, by: 2.4, len: 12.2, ang: 2.74, w: 2.1, c: pal.finColor },
    { bx: -0.8, by: -5.2, len: 11.5, ang: -2.26, w: 1.9, c: pal.finTip },
  ];
  for (let i = 0; i < maneLocks.length; i++) {
    const ml = maneLocks[i];
    const wave = Math.sin(tick * 0.14 + i * 0.9) * 0.09;
    const a = ml.ang + wave;
    const L = ml.len * hs;
    const W = ml.w * hs;
    const bx = ml.bx * hs;
    const by = ml.by * hs;
    const tx = bx + Math.cos(a) * L;
    const ty = by + Math.sin(a) * L;
    const nx = -Math.sin(a);
    const ny = Math.cos(a);

    ctx.fillStyle = ml.c;
    ctx.strokeStyle = pal.inkOutline;
    ctx.lineWidth = inkW * 0.85;
    ctx.beginPath();
    ctx.moveTo(bx + nx * W * 0.36, by + ny * W * 0.36);
    ctx.quadraticCurveTo(
      (bx + tx) * 0.5 + nx * W * 0.72,
      (by + ty) * 0.5 + ny * W * 0.72,
      tx,
      ty
    );
    ctx.quadraticCurveTo(
      (bx + tx) * 0.5 - nx * W * 0.28,
      (by + ty) * 0.5 - ny * W * 0.28,
      bx - nx * W * 0.36,
      by - ny * W * 0.36
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2. Two Tall Graceful Branching Stag Antlers sweeping up & back
  const drawAntler = (ox: number, oy: number, scaleAntler: number) => {
    const sc = hs * scaleAntler;
    ctx.save();
    ctx.translate(ox * hs, oy * hs);
    ctx.fillStyle = pal.hornColor;
    ctx.strokeStyle = pal.inkOutline;
    ctx.lineWidth = inkW * 0.9;

    ctx.beginPath();
    ctx.moveTo(-0.5 * sc, 0.5 * sc);
    ctx.quadraticCurveTo(-5.8 * sc, -4.6 * sc, -14.2 * sc, -11.6 * sc);
    ctx.quadraticCurveTo(-9.6 * sc, -9.4 * sc, -7.2 * sc, -6.9 * sc);
    ctx.lineTo(-9.8 * sc, -13.2 * sc);
    ctx.lineTo(-5.4 * sc, -6.0 * sc);
    ctx.lineTo(-5.2 * sc, -11.0 * sc);
    ctx.lineTo(-2.7 * sc, -3.9 * sc);
    ctx.quadraticCurveTo(-0.4 * sc, -1.5 * sc, 0.7 * sc, 0.2 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = pal.hornHighlight;
    ctx.lineWidth = Math.max(0.45, 0.35 * sc);
    ctx.beginPath();
    ctx.moveTo(0, -0.2 * sc);
    ctx.quadraticCurveTo(-5.4 * sc, -4.8 * sc, -12.4 * sc, -10.4 * sc);
    ctx.stroke();
    ctx.restore();
  };
  drawAntler(0.6, -4.8, 0.88);
  drawAntler(-1.0, -4.2, 1.08);

  // 3. Delicate Flowing Calligraphic Golden Whiskers
  const wWave1 = Math.sin(tick * 0.13) * 1.9 * hs;
  const wWave2 = Math.cos(tick * 0.11) * 2.1 * hs;
  const drawWhisker = (
    sx: number,
    sy: number,
    c1x: number,
    c1y: number,
    c2x: number,
    c2y: number,
    ex: number,
    ey: number
  ) => {
    ctx.strokeStyle = pal.inkOutline;
    ctx.lineWidth = Math.max(1.1, 1.05 * hs);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
    ctx.stroke();

    ctx.strokeStyle = pal.whiskerColor;
    ctx.lineWidth = Math.max(0.65, 0.58 * hs);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
    ctx.stroke();
  };
  // Far whisker sweeping gracefully upward
  drawWhisker(
    11.4 * hs,
    -2.5 * hs,
    16.2 * hs,
    -7.4 * hs + wWave1 * 0.5,
    8.2 * hs,
    -13.2 * hs + wWave2,
    -2.2 * hs,
    -11.2 * hs - wWave1 * 0.4
  );

  // 4. Deep Crimson Roaring Mouth Cavity & Sinuous Flicking Tongue
  const jawOpenY = (5.4 + roar) * hs;
  ctx.fillStyle = '#4A060B';
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = inkW * 0.85;
  ctx.beginPath();
  ctx.moveTo(0.4 * hs, 0.2 * hs);
  ctx.lineTo(11.0 * hs, 0.5 * hs);
  ctx.lineTo(8.6 * hs, jawOpenY);
  ctx.lineTo(0.4 * hs, 3.4 * hs);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sinuous flickering fiery tongue
  const tongueWave = Math.sin(tick * 0.17) * 1.2 * hs;
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = Math.max(1.2, 1.35 * hs);
  ctx.beginPath();
  ctx.moveTo(3.4 * hs, 2.2 * hs);
  ctx.bezierCurveTo(
    7.8 * hs,
    1.1 * hs + tongueWave * 0.4,
    11.4 * hs,
    4.5 * hs - tongueWave * 0.5,
    14.8 * hs,
    3.5 * hs + tongueWave
  );
  ctx.stroke();
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = Math.max(0.75, 0.72 * hs);
  ctx.beginPath();
  ctx.moveTo(3.4 * hs, 2.2 * hs);
  ctx.bezierCurveTo(
    7.8 * hs,
    1.1 * hs + tongueWave * 0.4,
    11.4 * hs,
    4.5 * hs - tongueWave * 0.5,
    14.8 * hs,
    3.5 * hs + tongueWave
  );
  ctx.stroke();

  // 5. Lower Jaw + Flame Chin Beard + Razor Ivory Lower Fangs
  ctx.fillStyle = pal.finColor;
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = inkW * 0.85;
  ctx.beginPath();
  ctx.moveTo(6.2 * hs, jawOpenY + 1.0 * hs);
  ctx.quadraticCurveTo(3.8 * hs, jawOpenY + 5.8 * hs, 0.4 * hs, jawOpenY + 5.2 * hs);
  ctx.quadraticCurveTo(2.2 * hs, jawOpenY + 2.8 * hs, -1.2 * hs, jawOpenY + 3.8 * hs);
  ctx.quadraticCurveTo(-2.4 * hs, jawOpenY + 1.0 * hs, -0.4 * hs, 2.4 * hs);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const jawGrad = ctx.createLinearGradient(0, 2 * hs, 9 * hs, jawOpenY + 2 * hs);
  jawGrad.addColorStop(0, pal.bodyOuter);
  jawGrad.addColorStop(0.6, pal.bodyCore);
  jawGrad.addColorStop(1, pal.belly);
  ctx.fillStyle = jawGrad;
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = inkW;
  ctx.beginPath();
  ctx.moveTo(-0.4 * hs, 2.3 * hs);
  ctx.lineTo(8.8 * hs, jawOpenY - 0.5 * hs);
  ctx.quadraticCurveTo(9.8 * hs, jawOpenY + 0.9 * hs, 8.0 * hs, jawOpenY + 1.8 * hs);
  ctx.quadraticCurveTo(3.2 * hs, jawOpenY + 1.5 * hs, -1.5 * hs, 4.1 * hs);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = Math.max(0.45, 0.36 * hs);
  for (const tooth of [
    { x: 8.2, h: 2.2, w: 0.95 },
    { x: 6.4, h: 1.45, w: 0.8 },
    { x: 4.8, h: 1.35, w: 0.75 },
  ]) {
    const tyBase = 2.5 * hs + (tooth.x / 8.8) * (jawOpenY - 3.0 * hs);
    ctx.beginPath();
    ctx.moveTo((tooth.x - tooth.w * 0.5) * hs, tyBase);
    ctx.lineTo((tooth.x + 0.22) * hs, tyBase - tooth.h * hs);
    ctx.lineTo((tooth.x + tooth.w * 0.5) * hs, tyBase + 0.15 * hs);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 6. Sculpted Elongated Upper Head, Upturned Chinese Dragon Snout & Fangs
  const headGrad = ctx.createLinearGradient(-4 * hs, -5 * hs, 13 * hs, 1 * hs);
  headGrad.addColorStop(0, pal.bodyOuter);
  headGrad.addColorStop(0.52, pal.bodyCore);
  headGrad.addColorStop(1, pal.bodyLight);

  ctx.fillStyle = headGrad;
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = inkW;
  ctx.beginPath();
  ctx.moveTo(-4.2 * hs, -4.2 * hs);
  ctx.quadraticCurveTo(1.0 * hs, -6.5 * hs, 4.6 * hs, -4.5 * hs);
  ctx.quadraticCurveTo(8.8 * hs, -4.5 * hs, 11.8 * hs, -4.1 * hs);
  ctx.quadraticCurveTo(14.5 * hs, -3.1 * hs, 13.8 * hs, -0.7 * hs);
  ctx.quadraticCurveTo(12.2 * hs, 1.3 * hs, 9.4 * hs, 0.8 * hs);
  ctx.quadraticCurveTo(5.6 * hs, 1.5 * hs, 1.2 * hs, 0.7 * hs);
  ctx.lineTo(-2.4 * hs, 2.5 * hs);
  ctx.lineTo(-4.6 * hs, 0.6 * hs);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sharp ivory upper canine fangs & teeth
  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = Math.max(0.45, 0.36 * hs);
  for (const tooth of [
    { x: 11.2, y: 0.65, h: 2.7, w: 1.05 },
    { x: 9.0, y: 0.75, h: 1.9, w: 0.88 },
    { x: 7.0, y: 0.95, h: 1.45, w: 0.8 },
    { x: 5.2, y: 0.95, h: 1.35, w: 0.75 },
  ]) {
    ctx.beginPath();
    ctx.moveTo((tooth.x - tooth.w * 0.5) * hs, tooth.y * hs);
    ctx.lineTo((tooth.x + 0.25) * hs, (tooth.y + tooth.h) * hs);
    ctx.lineTo((tooth.x + tooth.w * 0.5) * hs, (tooth.y - 0.1) * hs);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Flared nostril & subtle snout ridge scales
  ctx.fillStyle = pal.inkOutline;
  ctx.beginPath();
  ctx.ellipse(11.8 * hs, -2.0 * hs, 1.05 * hs, 0.62 * hs, -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.scaleShadow;
  ctx.lineWidth = Math.max(0.45, 0.38 * hs);
  ctx.beginPath();
  ctx.arc(8.6 * hs, -2.4 * hs, 1.3 * hs, -0.5, 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6.4 * hs, -2.2 * hs, 1.35 * hs, -0.5, 1.5);
  ctx.stroke();

  // 7. Blazing Almond Dragon Eye + Fierce Furrowed Brow Ridge
  ctx.fillStyle = pal.eyeColor;
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = Math.max(0.55, 0.44 * hs);
  ctx.beginPath();
  ctx.moveTo(1.4 * hs, -2.9 * hs);
  ctx.quadraticCurveTo(3.5 * hs, -4.2 * hs, 5.5 * hs, -2.5 * hs);
  ctx.quadraticCurveTo(3.5 * hs, -1.4 * hs, 1.4 * hs, -2.9 * hs);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#180604';
  ctx.beginPath();
  ctx.ellipse(3.7 * hs, -2.7 * hs, 0.48 * hs, 0.95 * hs, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(4.1 * hs, -3.0 * hs, 0.34 * hs, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.hornColor;
  ctx.strokeStyle = pal.inkOutline;
  ctx.lineWidth = inkW * 0.85;
  ctx.beginPath();
  ctx.moveTo(0.4 * hs, -4.0 * hs);
  ctx.quadraticCurveTo(3.3 * hs, -6.0 * hs, 6.2 * hs, -3.4 * hs);
  ctx.quadraticCurveTo(3.5 * hs, -4.0 * hs, 0.8 * hs, -2.9 * hs);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 8. Near Flowing Golden Whisker sweeping gracefully back across the cheek
  drawWhisker(
    10.4 * hs,
    -0.2 * hs,
    14.6 * hs,
    1.9 * hs - wWave1 * 0.4,
    6.4 * hs,
    6.0 * hs + wWave2 * 0.6,
    -5.4 * hs,
    4.6 * hs + wWave1 * 0.6
  );

  ctx.restore();
}

/**
 * Draws a genuinely animated, hand-inked Eastern Chinese Dragon coiling smoothly
 * in 3D around the character (`layer: 'back'` draws rear coils,
 * `layer: 'front'` draws foreground coils, legs & roaring head).
 */
export function drawAnimatedCelestialDragon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  feetY: number,
  scale: number,
  tick: number,
  layer: EffectLayer,
  variant: DragonVariant = 'gold',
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
  const nodes = computeDragonSpineNodes(cx, feetY, s, tick, options);
  const SEGMENTS = nodes.length;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const matchesLayer = (z: number) => (layer === 'back' ? z < 0 : z >= 0);

  // Partition spine into contiguous depth runs matching `layer`
  const runs: { start: number; end: number }[] = [];
  let runStart = -1;
  for (let i = 0; i < SEGMENTS; i++) {
    const inLayer = matchesLayer(nodes[i].z);
    if (inLayer && runStart === -1) {
      runStart = i;
    } else if (!inLayer && runStart !== -1) {
      runs.push({ start: runStart, end: i - 1 });
      runStart = -1;
    }
  }
  if (runStart !== -1) {
    runs.push({ start: runStart, end: SEGMENTS - 1 });
  }

  // 1. Subtle atmospheric Qi aura behind visible body runs
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const run of runs) {
    if (run.end - run.start < 1) continue;
    ctx.strokeStyle = pal.auraGlow;
    ctx.lineWidth = nodes[Math.floor((run.start + run.end) * 0.5)].radius * 2.4;
    ctx.beginPath();
    ctx.moveTo(nodes[run.start].x, nodes[run.start].y);
    for (let i = run.start + 1; i <= run.end; i++) {
      ctx.lineTo(nodes[i].x, nodes[i].y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 2. Far-side muscular clawed legs (drawn behind body ribbon for 3D depth)
  const legSpecs: { idx: number; reach: 1 | -1; isHind: boolean; farSide: boolean }[] = [
    { idx: Math.round(SEGMENTS * 0.25), reach: -1, isHind: false, farSide: true },
    { idx: Math.round(SEGMENTS * 0.62), reach: -1, isHind: true, farSide: true },
    { idx: Math.round(SEGMENTS * 0.19), reach: 1, isHind: false, farSide: false },
    { idx: Math.round(SEGMENTS * 0.56), reach: 1, isHind: true, farSide: false },
  ];
  for (const leg of legSpecs) {
    if (!leg.farSide) continue;
    const node = nodes[Math.min(SEGMENTS - 3, Math.max(3, leg.idx))];
    if (matchesLayer(node.z)) {
      drawDragonClawedLeg(ctx, node, pal, s, tick, leg.reach, leg.isHind);
    }
  }

  // 3. Flowing Spiky Flame Dorsal Mane along the dorsal crest (fine brush-inked, batched for 60fps)
  const inkW = Math.max(0.75, 0.52 * s);
  for (const run of runs) {
    const startIdx = Math.max(1, run.start);
    const endIdx = Math.min(SEGMENTS - 2, run.end);
    if (endIdx < startIdx) continue;

    ctx.fillStyle = pal.finColor;
    ctx.strokeStyle = pal.inkOutline;
    ctx.lineWidth = inkW * 0.85;
    ctx.beginPath();
    for (let i = endIdx; i >= startIdx; i--) {
      const n = nodes[i];
      const next = nodes[Math.min(SEGMENTS - 1, i + 1)];
      const backX = -Math.cos(n.angle);
      const backY = -Math.sin(n.angle);
      const flutter = Math.sin(tick * 0.15 - i * 0.5) * 0.14;
      const maneLen = n.radius * (1.32 + (1 - n.u) * 0.42 + flutter);

      const baseX = n.x + n.dorsalX * n.radius * 0.72;
      const baseY = n.y + n.dorsalY * n.radius * 0.72;
      const nextBaseX = next.x + next.dorsalX * next.radius * 0.68;
      const nextBaseY = next.y + next.dorsalY * next.radius * 0.68;
      const tipX = baseX + n.dorsalX * maneLen * 0.82 + backX * maneLen * 1.05;
      const tipY = baseY + n.dorsalY * maneLen * 0.82 + backY * maneLen * 1.05;
      const ctrlX = baseX + n.dorsalX * maneLen * 0.88 + backX * maneLen * 0.32;
      const ctrlY = baseY + n.dorsalY * maneLen * 0.88 + backY * maneLen * 0.32;

      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.quadraticCurveTo(
        (tipX + nextBaseX) * 0.5 + n.dorsalX * n.radius * 0.08,
        (tipY + nextBaseY) * 0.5 + n.dorsalY * n.radius * 0.08,
        nextBaseX,
        nextBaseY
      );
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Fiery inner tip streaks along alternating mane spikes
    ctx.strokeStyle = pal.finTip;
    ctx.lineWidth = Math.max(0.55, 0.42 * s);
    ctx.beginPath();
    for (let i = endIdx; i >= startIdx; i -= 2) {
      const n = nodes[i];
      const backX = -Math.cos(n.angle);
      const backY = -Math.sin(n.angle);
      const maneLen = n.radius * (1.22 + (1 - n.u) * 0.38);
      const baseX = n.x + n.dorsalX * n.radius * 0.88;
      const baseY = n.y + n.dorsalY * n.radius * 0.88;
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(
        baseX + n.dorsalX * maneLen * 0.68 + backX * maneLen * 0.86,
        baseY + n.dorsalY * maneLen * 0.68 + backY * maneLen * 0.86
      );
    }
    ctx.stroke();
  }

  // 4. Dramatic Multi-Frond Fiery Tail Plume (when tail tip is in current layer)
  if (matchesLayer(nodes[SEGMENTS - 1].z)) {
    drawDragonTailPlume(ctx, nodes, pal, s, tick);
  }

  // 5. Continuous Sculpted Tapered Body Ribbon with Layered Scales & Ribbed Belly Plates
  for (const run of runs) {
    const sIdx = Math.max(0, run.start - (run.start > 0 ? 1 : 0));
    const eIdx = Math.min(SEGMENTS - 1, run.end + (run.end < SEGMENTS - 1 ? 1 : 0));
    if (eIdx - sIdx < 1) continue;

    const buildBodyPath = () => {
      ctx.beginPath();
      for (let i = sIdx; i <= eIdx; i++) {
        const n = nodes[i];
        const px = n.x + n.dorsalX * n.radius;
        const py = n.y + n.dorsalY * n.radius;
        if (i === sIdx) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let i = eIdx; i >= sIdx; i--) {
        const n = nodes[i];
        const px = n.x - n.dorsalX * n.radius;
        const py = n.y - n.dorsalY * n.radius;
        ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const fillBand = (fTop: number, fBot: number, color: string) => {
      ctx.beginPath();
      for (let i = sIdx; i <= eIdx; i++) {
        const n = nodes[i];
        const px = n.x + n.dorsalX * n.radius * fTop;
        const py = n.y + n.dorsalY * n.radius * fTop;
        if (i === sIdx) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let i = eIdx; i >= sIdx; i--) {
        const n = nodes[i];
        const px = n.x + n.dorsalX * n.radius * fBot;
        const py = n.y + n.dorsalY * n.radius * fBot;
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    // 5a. Base body fill + clip to exact tapered dragon body polygon
    ctx.save();
    buildBodyPath();
    ctx.fillStyle = pal.bodyCore;
    ctx.fill();
    ctx.clip();

    // 5b. Sculpted 3-band cylindrical shading along dorsal flank
    fillBand(1.08, 0.56, pal.bodyOuter);
    fillBand(0.24, -0.22, pal.bodyLight);

    // 5c. Layered overlapping U-shaped Chinese Dragon Scales along dorsal flank (batched per row!)
    const rowConfigs: { frac: number; fill: string; highlight: boolean }[] = [
      { frac: 0.78, fill: pal.bodyOuter, highlight: false },
      { frac: 0.42, fill: pal.bodyCore, highlight: true },
      { frac: 0.06, fill: pal.bodyLight, highlight: true },
    ];
    for (const rc of rowConfigs) {
      ctx.fillStyle = rc.fill;
      ctx.strokeStyle = pal.scaleShadow;
      ctx.lineWidth = Math.max(0.5, 0.38 * s);
      ctx.beginPath();
      for (let i = eIdx; i >= sIdx; i--) {
        const n = nodes[i];
        if (n.radius < 1.6 * s) continue;
        const scaleR = Math.max(1.1 * s, n.radius * 0.36);
        const backAng = n.angle + Math.PI;
        const stagger = i % 2 === 0 ? 0.0 : 0.1;
        const sx = n.x + n.dorsalX * n.radius * (rc.frac + stagger);
        const sy = n.y + n.dorsalY * n.radius * (rc.frac + stagger);
        ctx.moveTo(
          sx + Math.cos(backAng - 1.12) * scaleR,
          sy + Math.sin(backAng - 1.12) * scaleR
        );
        ctx.arc(sx, sy, scaleR, backAng - 1.12, backAng + 1.12);
      }
      ctx.fill();
      ctx.stroke();

      if (rc.highlight) {
        ctx.strokeStyle = pal.scaleEdge;
        ctx.lineWidth = Math.max(0.35, 0.28 * s);
        ctx.beginPath();
        for (let i = eIdx; i >= sIdx; i--) {
          const n = nodes[i];
          if (n.radius < 1.8 * s) continue;
          const scaleR = Math.max(1.1 * s, n.radius * 0.36) * 0.66;
          const backAng = n.angle + Math.PI;
          const stagger = i % 2 === 0 ? 0.0 : 0.1;
          const sx = n.x + n.dorsalX * n.radius * (rc.frac + stagger);
          const sy = n.y + n.dorsalY * n.radius * (rc.frac + stagger);
          ctx.moveTo(
            sx + Math.cos(backAng - 0.68) * scaleR,
            sy + Math.sin(backAng - 0.68) * scaleR
          );
          ctx.arc(sx, sy, scaleR, backAng - 0.68, backAng + 0.68);
        }
        ctx.stroke();
      }
    }

    // 5d. Distinct Ribbed Ventral Belly Band
    fillBand(-0.18, -1.12, pal.belly);

    // Luminous center ridge highlight along the belly plates
    ctx.strokeStyle = pal.bellyHighlight;
    ctx.lineWidth = Math.max(0.95, nodes[Math.floor((sIdx + eIdx) * 0.5)].radius * 0.26);
    ctx.beginPath();
    for (let i = sIdx; i <= eIdx; i++) {
      const n = nodes[i];
      const px = n.x - n.dorsalX * n.radius * 0.56;
      const py = n.y - n.dorsalY * n.radius * 0.56;
      if (i === sIdx) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Crisp Horizontal Curved Belly Plate Ribs (batched into single stroke!)
    ctx.strokeStyle = pal.bellyRib;
    ctx.lineWidth = Math.max(0.55, 0.44 * s);
    ctx.beginPath();
    for (let i = sIdx; i <= eIdx; i++) {
      const n = nodes[i];
      const innerX = n.x - n.dorsalX * n.radius * 0.18;
      const innerY = n.y - n.dorsalY * n.radius * 0.18;
      const outerX = n.x - n.dorsalX * n.radius * 1.06;
      const outerY = n.y - n.dorsalY * n.radius * 1.06;
      const curveFwdX = Math.cos(n.angle) * n.radius * 0.24;
      const curveFwdY = Math.sin(n.angle) * n.radius * 0.24;

      ctx.moveTo(innerX, innerY);
      ctx.quadraticCurveTo(
        (innerX + outerX) * 0.5 + curveFwdX,
        (innerY + outerY) * 0.5 + curveFwdY,
        outerX,
        outerY
      );
    }
    ctx.stroke();

    // Fine inked seam dividing the belly plates from the scaled flank
    ctx.strokeStyle = pal.inkOutline;
    ctx.lineWidth = Math.max(0.55, 0.42 * s);
    ctx.beginPath();
    for (let i = sIdx; i <= eIdx; i++) {
      const n = nodes[i];
      const px = n.x - n.dorsalX * n.radius * 0.18;
      const py = n.y - n.dorsalY * n.radius * 0.18;
      if (i === sIdx) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.restore(); // unclip!

    // 5e. Fine Outer Ink Contours (open dorsal & ventral edges so depth transitions never draw a hard black seam!)
    ctx.strokeStyle = pal.inkOutline;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    for (let i = sIdx; i <= eIdx; i++) {
      const n = nodes[i];
      const px = n.x + n.dorsalX * n.radius;
      const py = n.y + n.dorsalY * n.radius;
      if (i === sIdx) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let i = sIdx; i <= eIdx; i++) {
      const n = nodes[i];
      const px = n.x - n.dorsalX * n.radius;
      const py = n.y - n.dorsalY * n.radius;
      if (i === sIdx) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // 6. Near-side muscular 4-clawed legs (drawn cleanly in front of the body)
  for (const leg of legSpecs) {
    if (leg.farSide) continue;
    const node = nodes[Math.min(SEGMENTS - 3, Math.max(3, leg.idx))];
    if (matchesLayer(node.z)) {
      drawDragonClawedLeg(ctx, node, pal, s, tick, leg.reach, leg.isHind);
    }
  }

  // 7. Heroic Roaring Side-Profile Chinese Dragon Head
  const head = nodes[0];
  if (matchesLayer(head.z)) {
    drawIllustratedDragonHead(ctx, head, pal, s, tick);
  }

  // 8. Floating Celestial Embers / Qi Sparks around the dragon's wake
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 7; k++) {
    const idx = Math.min(SEGMENTS - 1, Math.floor((k * 5.6 + tick * 0.22) % SEGMENTS));
    const n = nodes[idx];
    if (!matchesLayer(n.z)) continue;
    const sx = n.x + Math.sin(tick * 0.11 + k * 2.3) * 8 * s;
    const sy = n.y + Math.cos(tick * 0.1 + k * 1.9) * 6 * s;
    const sr = (0.85 + (k % 3) * 0.4) * s;
    ctx.fillStyle = pal.sparkColor;
    ctx.globalAlpha = alpha * (0.34 + Math.sin(tick * 0.18 + k) * 0.22);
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
  layer: EffectLayer,
  options?: {
    cultivationPath?: 'orthodox' | 'demonic';
    facing?: 'left' | 'right';
  }
): void {
  const s = Math.max(0.5, scale);

  if (effectId === 'effect_celestial_dragon') {
    const dragonVariant = resolveDragonVariantForPath(options?.cultivationPath);
    drawAnimatedCelestialDragon(ctx, cx, feetY, s, tick, layer, dragonVariant, {
      facing: options?.facing,
    });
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
        s * 0.78,
        tick * 1.25,
        layer,
        resolveDragonVariantForPath(cultivationPath),
        {
          alpha: 0.92,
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
  const variant: DragonVariant = isDemonic ? 'crimson' : 'gold';
  const alpha = phase === 'charge' ? 0.72 : phase === 'lightning' ? 0.94 : 1.0;

  drawAnimatedCelestialDragon(ctx, cx, feetY - (phase === 'ascend' ? 14 * scale : 0), scale * 1.2, tick * 1.2, layer, variant, {
    orbitRadiusX: phase === 'ascend' ? 46 : 38,
    orbitRadiusY: 10,
    heightSpan: phase === 'ascend' ? 84 : 64,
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
