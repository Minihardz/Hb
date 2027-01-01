import type { CharacterPose, VisualEffectId } from '../types/game';

/**
 * High-resolution realistic Xianxia immortal aura, sword-qi, and breakthrough ceremony
 * visual effects renderer.
 *
 * Note: Celestial Dragon and Vermilion Phoenix are dedicated Spirit Pets & Flying Mounts
 * rendered in `spiritPetRenderer.ts` rather than visual aura effects.
 */

export type EffectLayer = 'back' | 'front';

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

  if (effectId === 'effect_celestial_lightning') {
    ctx.save();
    const arcPhase = Math.floor(tick / 4);
    if (layer === 'back') {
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

      const tangent = Math.atan2(
        Math.cos(ang) * ry + Math.cos(ang * 2) * 8 * s,
        -Math.sin(ang) * rx
      );
      ctx.translate(sx, sy);
      ctx.rotate(tangent);
      const bladeScale = (0.78 + (z + 1) * 0.18) * s;

      ctx.fillStyle = '#FFF1F2';
      ctx.shadowColor = '#FB7185';
      ctx.shadowBlur = 8 * s;
      ctx.beginPath();
      ctx.moveTo(10 * bladeScale, 0);
      ctx.lineTo(-4 * bladeScale, -1.5 * bladeScale);
      ctx.lineTo(-4 * bladeScale, 1.5 * bladeScale);
      ctx.closePath();
      ctx.fill();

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
 * and dynamic Sword-Qi Crescent Slashes (no dragons in aura/combat spells!).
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

    const floorGlow = ctx.createRadialGradient(cx, feetY, 2 * s, cx, feetY, ringRadiusX * 1.25);
    floorGlow.addColorStop(0, `rgba(${primaryRgb}, ${(0.28 * pulse).toFixed(3)})`);
    floorGlow.addColorStop(0.6, `rgba(${secondaryRgb}, ${(0.12 * pulse).toFixed(3)})`);
    floorGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.ellipse(cx, feetY, ringRadiusX * 1.25, ringRadiusY * 1.35, 0, 0, Math.PI * 2);
    ctx.fill();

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

  // 3. Ascending Qi Motes in Front
  if (layer === 'front' && (realmTier >= 1 || pose === 'meditate')) {
    const moteCount = Math.min(12, 4 + realmTier * 2);
    for (let i = 0; i < moteCount; i++) {
      const prog = ((tick * (0.014 + (i % 3) * 0.004) + i / moteCount) % 1);
      const spiral = tick * 0.06 + i * 1.7 + prog * 4.2;
      const rad = (10 + Math.sin(prog * Math.PI) * (9 + realmTier * 1.5)) * s;
      const mx = cx + Math.cos(spiral) * rad;
      const my = feetY - 3 * s - prog * (46 + realmTier * 5) * s;
      const alpha = Math.sin(prog * Math.PI) * 0.78;
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(${secondaryRgb}, ${alpha.toFixed(3)})`
          : `rgba(${primaryRgb}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, (0.9 + (i % 2) * 0.55) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Dynamic Sword-Qi Crescent Slashes during Combat (`pose === 'sword'`)
  if (pose === 'sword' && layer === 'front') {
    const dir = facing === 'left' ? -1 : 1;
    const slashPhase = (tick % 36) / 36;
    if (slashPhase < 0.72) {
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
  }

  ctx.restore();
}

/**
 * Draws a dramatic realistic breakthrough ascension Qi vortex, rotating sacred Dao rings,
 * and branching tribulation lightning across the altar scene during realm breakthrough ceremonies.
 */
export function drawBreakthroughAscensionAura(
  ctx: CanvasRenderingContext2D,
  cx: number,
  feetY: number,
  scale: number,
  tick: number,
  phase: 'charge' | 'lightning' | 'ascend',
  isDemonic: boolean,
  layer: EffectLayer
): void {
  const s = Math.max(0.5, scale);
  const primary = isDemonic ? '244, 63, 94' : phase === 'ascend' ? '251, 191, 36' : '56, 189, 248';
  const bright = isDemonic ? '253, 164, 175' : phase === 'ascend' ? '254, 243, 199' : '224, 242, 254';

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Swirling 3D helical Qi vortex ribbons climbing from the altar
  const ribbons = 3;
  for (let r = 0; r < ribbons; r++) {
    const baseAngle = tick * 0.085 + (r / ribbons) * Math.PI * 2;
    const steps = 18;
    for (let i = 0; i < steps - 1; i++) {
      const u0 = i / (steps - 1);
      const u1 = (i + 1) / (steps - 1);
      const a0 = baseAngle + u0 * 5.2;
      const a1 = baseAngle + u1 * 5.2;
      const zMid = Math.cos((a0 + a1) * 0.5);
      if ((layer === 'back' && zMid >= 0) || (layer === 'front' && zMid < 0)) continue;

      const rad0 = (32 - u0 * 10 + (phase === 'ascend' ? 8 : 0)) * s;
      const rad1 = (32 - u1 * 10 + (phase === 'ascend' ? 8 : 0)) * s;
      const x0 = cx + Math.sin(a0) * rad0;
      const y0 = feetY - u0 * 78 * s;
      const x1 = cx + Math.sin(a1) * rad1;
      const y1 = feetY - u1 * 78 * s;
      const alpha = Math.sin(u0 * Math.PI) * (phase === 'charge' ? 0.55 : 0.82);

      ctx.strokeStyle = `rgba(${primary}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = (4.2 - u0 * 2.2) * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${bright}, ${(alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, (1.5 - u0 * 0.7) * s);
      ctx.stroke();
    }
  }

  // Realistic branching tribulation lightning during 'lightning' phase
  if (phase === 'lightning' && layer === 'front') {
    const boltSeed = Math.floor(tick / 2);
    const outer = isDemonic ? 'rgba(244, 63, 94, 0.8)' : 'rgba(56, 189, 248, 0.8)';
    const mid = isDemonic ? 'rgba(253, 164, 175, 0.95)' : 'rgba(224, 242, 254, 0.95)';
    drawRealisticLightningBolt(ctx, cx - 28 * s, 0, cx, feetY - 38 * s, boltSeed + 1, outer, mid, 2.2 * s, 16 * s);
    drawRealisticLightningBolt(ctx, cx + 32 * s, 0, cx + 4 * s, feetY - 30 * s, boltSeed + 5, outer, mid, 1.8 * s, 14 * s);
  }

  ctx.restore();
}
