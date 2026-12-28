import {
  CHILD_BROW_OPTIONS,
  CHILD_EYE_OPTIONS,
  CHILD_HAIR_OPTIONS,
  CHILD_MOUTH_OPTIONS,
  MALE_CHILD_SPRITE_ASSETS,
  normalizeAppearance,
} from '../data/appearancePresets';
import { CULTIVATION_STAGES, getRealmVisualTier } from '../data/lore';
import { CharacterAppearance, CharacterPose, VisualEffectId } from '../types/game';

export type MaleChildPoseKey = 'idle' | 'walk' | 'fly' | 'meditate';

interface PoseCropMeta {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  headCx: number;
  headTopY: number;
  anchorY: number;
}

const POSE_CROPS: Record<MaleChildPoseKey, PoseCropMeta> = {
  idle: { sx: 48, sy: 442, sw: 146, sh: 300, headCx: 68.5, headTopY: 3, anchorY: 296 },
  walk: { sx: 240, sy: 442, sw: 178, sh: 300, headCx: 80, headTopY: 3, anchorY: 296 },
  fly: { sx: 434, sy: 389, sw: 198, sh: 331, headCx: 96, headTopY: 3, anchorY: 315 },
  meditate: { sx: 642, sy: 449, sw: 200, sh: 270, headCx: 104, headTopY: 3, anchorY: 265 },
};

// Pixel boundary between forehead/bangs/cheek-framing strands and solid back hair
const HAIR_FRONT_CLIP_HEIGHT = 223;
const HAIR_SCALE = 1.07;

import { getPreloadedImage, preloadSingleImage } from './assetPreloader';

interface LoadedSpriteBundle {
  body: HTMLImageElement;
  outfit: HTMLImageElement;
  face: HTMLImageElement;
  eyes: HTMLImageElement;
  hair: HTMLImageElement;
}

let cachedBundle: LoadedSpriteBundle | null = null;
let loadStarted = false;
let allLoaded = false;
const readyListeners = new Set<() => void>();

export function ensureMaleChildSpritesLoaded(onReady?: () => void): boolean {
  if (typeof Image === 'undefined') return false;

  // Fast-path: use sprites already decoded by assetPreloader during boot screen
  if (!allLoaded) {
    const preBody = getPreloadedImage(MALE_CHILD_SPRITE_ASSETS.body);
    const preOutfit = getPreloadedImage(MALE_CHILD_SPRITE_ASSETS.outfit);
    const preFace = getPreloadedImage(MALE_CHILD_SPRITE_ASSETS.face);
    const preEyes = getPreloadedImage(MALE_CHILD_SPRITE_ASSETS.eyes);
    const preHair = getPreloadedImage(MALE_CHILD_SPRITE_ASSETS.hair);
    if (preBody && preOutfit && preFace && preEyes && preHair) {
      cachedBundle = {
        body: preBody,
        outfit: preOutfit,
        face: preFace,
        eyes: preEyes,
        hair: preHair,
      };
      allLoaded = true;
      loadStarted = true;
    }
  }

  if (onReady && !allLoaded) {
    readyListeners.add(onReady);
  }

  if (!loadStarted) {
    loadStarted = true;

    const flushListeners = () => {
      readyListeners.forEach((cb) => {
        try {
          cb();
        } catch {
          // Ignore callback errors
        }
      });
      readyListeners.clear();
    };

    Promise.all([
      preloadSingleImage(MALE_CHILD_SPRITE_ASSETS.body),
      preloadSingleImage(MALE_CHILD_SPRITE_ASSETS.outfit),
      preloadSingleImage(MALE_CHILD_SPRITE_ASSETS.face),
      preloadSingleImage(MALE_CHILD_SPRITE_ASSETS.eyes),
      preloadSingleImage(MALE_CHILD_SPRITE_ASSETS.hair),
    ]).then(([body, outfit, face, eyes, hair]) => {
      if (body && outfit && face && eyes && hair) {
        cachedBundle = { body, outfit, face, eyes, hair };
        allLoaded = true;
      } else {
        loadStarted = false;
      }
      flushListeners();
    });
  }

  return allLoaded;
}

export function getLoadedMaleChildSprites(): LoadedSpriteBundle | null {
  if (!ensureMaleChildSpritesLoaded()) return null;
  return cachedBundle;
}

export interface MaleChildSpriteDrawOptions {
  centerX: number;
  feetY: number;
  scale?: number;
  facing?: 'left' | 'right';
  pose?: CharacterPose;
  tick?: number;
  animFrame?: number;
  appearance?: Partial<CharacterAppearance> | null;
  isCultivator?: boolean;
  cultivationPath?: 'orthodox' | 'demonic';
  realmIndex?: number;
  activeEffectId?: VisualEffectId | null;
  showGroundShadow?: boolean;
  showQiAura?: boolean;
  showSpecialEffects?: boolean;
  /** Only enabled in CharacterCustomizerModal so users can preview locked immortal poses */
  allowPreviewSpecialPoses?: boolean;
}

export function resolveMaleChildPose(
  pose: CharacterPose,
  isCultivator: boolean,
  _animFrame: number,
  tick: number,
  allowPreviewSpecialPoses = false
): MaleChildPoseKey {
  const canUseImmortalPoses = isCultivator || allowPreviewSpecialPoses;
  const cycleTick = ((tick % 60) + 60) % 60;
  const stepPhase = Math.floor(cycleTick / 15) % 2;
  if (pose === 'qinggong' || pose === 'sword_flight') {
    if (canUseImmortalPoses) return 'fly';
    return stepPhase === 0 ? 'walk' : 'idle';
  }
  if (pose === 'meditate') {
    return canUseImmortalPoses ? 'meditate' : 'idle';
  }
  if (pose === 'walk') {
    // 2 steps per 60-tick (1000ms) Way of Xian walk cycle
    return stepPhase === 0 ? 'walk' : 'idle';
  }
  return 'idle';
}

export function drawMaleChildSpriteCharacter(
  ctx: CanvasRenderingContext2D,
  opts: MaleChildSpriteDrawOptions
): boolean {
  const bundle = getLoadedMaleChildSprites();
  if (!bundle) return false;
  if (!bundle.body.complete || bundle.body.naturalWidth <= 0) return false;
  const norm = normalizeAppearance(opts.appearance);
  if (norm.childWearOutfit !== false && (!bundle.outfit.complete || bundle.outfit.naturalWidth <= 0)) {
    allLoaded = false;
    loadStarted = false;
    ensureMaleChildSpritesLoaded();
    return false;
  }
  const scale = opts.scale ?? 1;
  const tick = opts.tick ?? 0;
  const animFrame = opts.animFrame ?? 0;
  const facing = opts.facing || 'right';
  const isCultivator = Boolean(opts.isCultivator);
  const allowPreview = Boolean(opts.allowPreviewSpecialPoses);
  const requestedPose: CharacterPose = opts.pose || 'idle';
  const isSleeping = requestedPose === 'sleep';

  const activePoseKey = resolveMaleChildPose(
    isSleeping ? 'idle' : requestedPose,
    isCultivator,
    animFrame,
    tick,
    allowPreview
  );
  const poseMeta = POSE_CROPS[activePoseKey];

  const realmIdx = opts.realmIndex ?? 0;
  const realmTier = getRealmVisualTier(realmIdx);
  const stage = CULTIVATION_STAGES[realmIdx] || CULTIVATION_STAGES[0];
  const auraColor = opts.cultivationPath === 'demonic' ? '#E11D48' : stage.auraColor;

  // Scale factor so bare body (~296px) matches the ~44px world sprite height at scale=1
  const spriteScale = 0.148 * scale;
  const isAirborne = !isSleeping && activePoseKey === 'fly';
  const walkCyclePhase = (((tick % 60) + 60) % 60) / 60;
  const hipDrop =
    requestedPose === 'walk'
      ? Math.round(0.5 - 0.5 * Math.cos(4 * Math.PI * walkCyclePhase)) * scale
      : 0;
  const breathCycle = (((tick % 216) + 216) % 216) / 216;
  const idleBreath =
    !isSleeping && activePoseKey === 'idle' && requestedPose !== 'walk'
      ? (1 - Math.cos(breathCycle * 4 * Math.PI)) * 0.4 * scale
      : 0;
  const sleepBreath = isSleeping ? Math.sin(tick * 0.06) * 0.65 * scale : 0;
  const walkBob =
    isSleeping
      ? sleepBreath
      : requestedPose === 'walk'
        ? hipDrop + (activePoseKey === 'walk' ? -0.5 * scale : 0)
        : idleBreath;
  const floatBob = isAirborne ? Math.sin(tick * 0.12) * 2.5 * scale : 0;

  // Natural periodic calm blink every ~160 ticks (always closed when sleeping)
  const blinkPhase = ((tick % 160) + 160) % 160;
  const isBlinking = isSleeping || (activePoseKey !== 'meditate' && blinkPhase >= 153);

  const hairOpt = CHILD_HAIR_OPTIONS[norm.childHairIndex ?? 0] || CHILD_HAIR_OPTIONS[0];
  const eyeOpt = CHILD_EYE_OPTIONS[norm.childEyeIndex ?? 2] || CHILD_EYE_OPTIONS[0];
  const browOpt = CHILD_BROW_OPTIONS[norm.childBrowIndex ?? 0] || CHILD_BROW_OPTIONS[0];
  const mouthOpt = CHILD_MOUTH_OPTIONS[norm.childMouthIndex ?? 2] || CHILD_MOUTH_OPTIONS[0];
  const wearOutfit = norm.childWearOutfit !== false;

  const cx = Math.round(opts.centerX);
  const groundY = Math.round(opts.feetY);

  ctx.save();

  // 1. Ground shadow & Cultivator Qi Aura (anchored firmly on ground)
  if (!isSleeping && opts.showGroundShadow !== false) {
    ctx.fillStyle = isAirborne ? 'rgba(15, 22, 26, 0.20)' : 'rgba(15, 22, 26, 0.34)';
    ctx.beginPath();
    ctx.ellipse(
      cx,
      groundY + (isAirborne ? 6 * scale : 1 * scale),
      (isAirborne ? 11 : 12.5) * scale,
      3.4 * scale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  if (!isSleeping && opts.showQiAura !== false && isCultivator) {
    const pulse = Math.sin(tick * 0.09) * 1.5;
    const rx = (14 + realmTier * 2.5 + pulse) * scale;
    const ry = (3.6 + realmTier * 0.45) * scale;
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = Math.max(1, scale);
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 0.5 * scale, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (realmTier >= 2) {
      const haloR = (13 + realmTier * 1.8) * scale;
      const haloY = groundY - 29 * scale + floatBob;
      ctx.strokeStyle =
        opts.cultivationPath === 'demonic'
          ? '#FB7185'
          : realmTier >= 4
            ? '#FFE58F'
            : auraColor;
      ctx.beginPath();
      ctx.arc(cx, haloY, haloR, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 2. Transform into sprite-sheet local pixel space anchored at (poseMeta.headCx, poseMeta.anchorY)
  ctx.translate(cx, groundY + walkBob + floatBob);
  if (isSleeping) {
    // Rotate +90deg so head rests rightward onto pillow and body lies along mattress
    ctx.rotate(Math.PI / 2);
  }
  ctx.scale(spriteScale, spriteScale);

  // Native sprites face 3/4 front-left; flip horizontally when facing right (when upright)
  if (!isSleeping && facing === 'right') {
    ctx.scale(-1, 1);
  }
  // Subtle forward lean (~0.042 rad) matching Way of Xian walk pitch
  if (!isSleeping && requestedPose === 'walk') {
    ctx.rotate(-0.042);
  }
  ctx.translate(-poseMeta.headCx, -poseMeta.anchorY);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const hairW = hairOpt.crop.sw * HAIR_SCALE;
  const hairH = hairOpt.crop.sh * HAIR_SCALE;
  const hairDrawX = poseMeta.headCx - 98;
  const hairDrawY = poseMeta.headTopY - 104;

  // Layer A: Back Hair (drawn behind body & outfit so flowing locks sit naturally behind neck/shoulders)
  ctx.drawImage(
    bundle.hair,
    hairOpt.crop.sx,
    hairOpt.crop.sy,
    hairOpt.crop.sw,
    hairOpt.crop.sh,
    hairDrawX,
    hairDrawY,
    hairW,
    hairH
  );

  // Layer B: Bare Male Child Body
  ctx.drawImage(
    bundle.body,
    poseMeta.sx,
    poseMeta.sy,
    poseMeta.sw,
    poseMeta.sh,
    0,
    0,
    poseMeta.sw,
    poseMeta.sh
  );

  // Layer C: Child Robe Outfit (1:1 coordinate match with body)
  if (wearOutfit) {
    ctx.drawImage(
      bundle.outfit,
      poseMeta.sx,
      poseMeta.sy,
      poseMeta.sw,
      poseMeta.sh,
      0,
      0,
      poseMeta.sw,
      poseMeta.sh
    );
  }

  // Layer D: Face Features (Eyes, Eyebrows, Mouth centered on 3/4 front-left face)
  const faceCx = poseMeta.headCx - 7;

  // Eyes (with natural periodic blink)
  const eyeScale = 0.345;
  const ew = eyeOpt.crop.sw * eyeScale;
  const eh = eyeOpt.crop.sh * eyeScale;
  const eyeY = poseMeta.headTopY + 73;
  if (isBlinking) {
    ctx.strokeStyle = '#2B221E';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    const lidY = eyeY + eh * 0.52;
    ctx.beginPath();
    ctx.moveTo(faceCx - ew * 0.42, lidY);
    ctx.quadraticCurveTo(faceCx - ew * 0.25, lidY + 2.5, faceCx - ew * 0.08, lidY);
    ctx.moveTo(faceCx + ew * 0.08, lidY);
    ctx.quadraticCurveTo(faceCx + ew * 0.25, lidY + 2.5, faceCx + ew * 0.42, lidY);
    ctx.stroke();
  } else {
    ctx.drawImage(
      bundle.eyes,
      eyeOpt.crop.sx,
      eyeOpt.crop.sy,
      eyeOpt.crop.sw,
      eyeOpt.crop.sh,
      faceCx - ew / 2,
      eyeY,
      ew,
      eh
    );
  }

  // Eyebrows (bottom-anchored cleanly above eyes)
  const browScale = 0.6;
  const bw = browOpt.crop.sw * browScale;
  const bh = browOpt.crop.sh * browScale;
  const browY = poseMeta.headTopY + 69 - bh;
  ctx.drawImage(
    bundle.face,
    browOpt.crop.sx,
    browOpt.crop.sy,
    browOpt.crop.sw,
    browOpt.crop.sh,
    faceCx - bw / 2,
    browY,
    bw,
    bh
  );

  // Mouth
  const mouthScale = 0.64;
  const mw = mouthOpt.crop.sw * mouthScale;
  const mh = mouthOpt.crop.sh * mouthScale;
  const mouthY = poseMeta.headTopY + 114 - mh / 2;
  ctx.drawImage(
    bundle.face,
    mouthOpt.crop.sx,
    mouthOpt.crop.sy,
    mouthOpt.crop.sw,
    mouthOpt.crop.sh,
    faceCx - mw / 2,
    mouthY,
    mw,
    mh
  );

  // Layer E: Front Hair (bangs, crown, topknot, and upper cheek locks clipped above neck/collar)
  const frontClipH = Math.min(HAIR_FRONT_CLIP_HEIGHT, hairOpt.crop.sh);
  ctx.drawImage(
    bundle.hair,
    hairOpt.crop.sx,
    hairOpt.crop.sy,
    hairOpt.crop.sw,
    frontClipH,
    hairDrawX,
    hairDrawY,
    hairW,
    frontClipH * HAIR_SCALE
  );

  // Cozy peasant quilt fold tucked over lower chest & legs while sleeping
  if (isSleeping) {
    const qX = poseMeta.headCx - 46;
    const qY = poseMeta.headTopY + 178;
    const qW = 92;
    const qH = Math.max(40, poseMeta.anchorY - qY + 6);
    ctx.fillStyle = '#1B3E6B';
    ctx.fillRect(qX - 4, qY - 4, qW + 8, qH + 8);
    ctx.fillStyle = '#2864AD';
    ctx.fillRect(qX, qY, qW, qH);
    ctx.fillStyle = '#C84B3E';
    ctx.fillRect(qX, qY, qW, 12);
    ctx.fillStyle = '#3B82D6';
    ctx.fillRect(qX + 10, qY + 28, qW - 20, 12);
  }

  ctx.restore();

  // Optional active visual effect particles above/around character
  if (opts.showSpecialEffects && opts.activeEffectId) {
    ctx.save();
    ctx.translate(cx, groundY + walkBob + floatBob);
    ctx.scale(scale, scale);
    drawSpriteSpecialEffect(ctx, opts.activeEffectId, tick);
    ctx.restore();
  }

  return true;
}

function drawSpriteSpecialEffect(
  ctx: CanvasRenderingContext2D,
  effectId: VisualEffectId,
  tick: number
) {
  if (effectId === 'effect_golden_lotus') {
    for (let i = 0; i < 6; i++) {
      const ang = tick * 0.04 + (i * Math.PI * 2) / 6;
      const px = Math.round(Math.cos(ang) * 20);
      const py = Math.round(-2 + Math.sin(ang) * 4.5);
      ctx.fillStyle = i % 2 === 0 ? '#FFE07D' : '#FFF4C2';
      ctx.fillRect(px - 1, py - 1, 3, 2);
    }
  } else if (effectId === 'effect_jade_immortal_mist') {
    for (let i = 0; i < 6; i++) {
      const rise = (tick * 0.45 + i * 6) % 34;
      const mx = Math.round(-14 + i * 5.5 + Math.sin(tick * 0.08 + i) * 2);
      const my = Math.round(-rise);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 242, 192, 0.78)' : 'rgba(215, 255, 238, 0.72)';
      ctx.fillRect(mx, my, 3, 3);
    }
  } else if (effectId === 'effect_celestial_lightning') {
    const boltPhase = Math.floor(tick / 6) % 4;
    const xOff = boltPhase % 2 === 0 ? -17 : 15;
    ctx.fillStyle = '#6CE5FF';
    ctx.fillRect(xOff, -42, 2, 10);
    ctx.fillRect(xOff + (boltPhase > 1 ? 2 : -2), -32, 2, 10);
    ctx.fillStyle = '#E8FBFF';
    ctx.fillRect(xOff, -22, 2, 10);
  } else if (effectId === 'effect_crimson_sword_aura') {
    for (let i = 0; i < 4; i++) {
      const ang = tick * 0.06 + (i * Math.PI) / 2;
      const sx = Math.round(Math.cos(ang) * 18);
      const sy = Math.round(-22 + Math.sin(ang) * 6);
      ctx.fillStyle = '#FF7B5C';
      ctx.fillRect(sx, sy - 4, 2, 7);
      ctx.fillStyle = '#FFE07D';
      ctx.fillRect(sx - 1, sy + 2, 4, 1);
    }
  } else if (effectId === 'effect_void_eclipse') {
    ctx.strokeStyle = '#C78BFF';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -24, 20 + Math.sin(tick * 0.08) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}
