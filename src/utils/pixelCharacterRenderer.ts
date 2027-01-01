import {
  getAgeStageForYears,
  normalizeAppearance,
  OUTFIT_ARCHETYPES,
} from '../data/appearancePresets';
import {
  IMMORTAL_REALM_INDEX,
  getOfficialRankMeta,
  getRealmVisualTier,
} from '../data/lore';
import {
  CharacterAppearance,
  CharacterPose,
  EyeShapeId,
  FaceShapeId,
  GameState,
  HairBackId,
  HairFrontId,
  HeadgearId,
  LifestyleId,
  OfficialRankLevel,
  OutfitArchetypeId,
  RoyalRole,
  VisualEffectId,
} from '../types/game';
import {
  CharacterPhysicsPose,
  computeDeterministicPhysicsPose,
} from './characterPhysics';
import {
  drawCultivationRealmAura,
  drawEquippedVisualEffect,
} from './immortalEffectsRenderer';
import {
  ChibiBodyStage,
  drawMaleAdultSpriteCharacter,
  drawMaleInfantSpriteCharacter,
  ensureMaleAdultSpritesLoaded,
} from './maleAdultSpriteRenderer';

/**
 * 6 distinct life stages supported ('baby' kept as backward-compatible alias).
 * - infant (0–2)
 * - child (3–8)
 * - youth (9–15)
 * - adult (16–34)
 * - middle_aged (35–54)
 * - elderly (55+ or near end of lifespan)
 */
export type AgeStage =
  | 'infant'
  | 'baby'
  | 'child'
  | 'youth'
  | 'adult'
  | 'middle_aged'
  | 'elderly';

export interface TonePalette {
  outline: string;
  deepShadow: string;
  shadow: string;
  base: string;
  highlight: string;
}

export interface PixelCharacterDrawOptions {
  /** World X coordinate of the character's foot center */
  centerX: number;
  /** World Y coordinate of the character's feet (ground contact) */
  feetY: number;
  /** Scale multiplier (1 = 48x64 anchor space) */
  scale?: number;
  facing?: 'left' | 'right';
  pose?: CharacterPose;
  tick?: number;
  /** 0..3 frame counter for sword or walk animation */
  animFrame?: number;
  appearance?: Partial<CharacterAppearance> | null;
  ageStage?: AgeStage;
  visualAge?: number;
  /** Actual chronological age (used with maxLifespan to detect near-death white hair) */
  actualAge?: number;
  /** Maximum lifespan in years */
  maxLifespan?: number;
  /** Explicitly force white hair (e.g. near-death / elderly status) */
  forceWhiteHair?: boolean;
  isCultivator?: boolean;
  cultivationPath?: 'orthodox' | 'demonic';
  realmIndex?: number;
  officialRank?: OfficialRankLevel;
  royalRole?: RoyalRole;
  lifestyleId?: LifestyleId;
  equippedWeaponId?: string | null;
  activeEffectId?: VisualEffectId | null;
  showGroundShadow?: boolean;
  showQiAura?: boolean;
  showSpecialEffects?: boolean;
  allowPreviewSpecialPoses?: boolean;
  /** Kept for backward compatibility — ALL characters now render via the unified chibi sprite engine! */
  useMaleAdultSpriteSheet?: boolean;
  /** Preview helper to render Row 0 bare infant sprite */
  infantBareBody?: boolean;
  /** 'hover' = front upright immortal levitation (Row 0), 'directional' = native fly-left/right (Row 1/2) */
  flyMode?: 'hover' | 'directional';
  /** Live spring-damped physics pose (if omitted, computed deterministically from tick & pose) */
  physics?: CharacterPhysicsPose;
  /** Seed for per-character blinking & wind phase stagger */
  seed?: number;
}

/**
 * Returns true when a character is elderly/near the end of their lifespan
 * (at least 78% of maxLifespan elapsed, or 10 or fewer years remaining).
 */
export function isNearEndOfLifespan(ageYears?: number, maxLifespan?: number): boolean {
  if (typeof ageYears !== 'number' || typeof maxLifespan !== 'number' || maxLifespan <= 0) {
    return false;
  }
  const ratio = ageYears / maxLifespan;
  const remaining = maxLifespan - ageYears;
  return ratio >= 0.78 || remaining <= 10;
}

// =========================================================================
// COLOR UTILITIES (kept for tests & palette helpers)
// =========================================================================

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '#888888').replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) ? [136, 136, 136] : [r, g, b];
  }
  const full = clean.slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return [136, 136, 136];
  return [r, g, b];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function boostSaturation(hex: string, boost = 0.22): string {
  const [r, g, b] = parseHexRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 10) return hex;
  const avg = (r + g + b) / 3;
  return rgbToHex(
    avg + (r - avg) * (1 + boost),
    avg + (g - avg) * (1 + boost),
    avg + (b - avg) * (1 + boost)
  );
}

export function shadeHex(hex: string, factor: number, warmCoolShift = 0): string {
  const [r, g, b] = parseHexRgb(hex);
  if (factor < 0) {
    const t = Math.min(1, -factor);
    return rgbToHex(
      r * (1 - t) + 20 * t * warmCoolShift,
      g * (1 - t * 1.05),
      b * (1 - t * 0.85) + 18 * t * warmCoolShift
    );
  }
  const t = Math.min(1, factor);
  return rgbToHex(
    r + (255 - r) * t,
    g + (252 - g) * t * 0.96,
    b + (232 - b) * t * 0.84
  );
}

export function computeTonePalette(baseHex: string, isSkin = false): TonePalette {
  const vividBase = isSkin ? baseHex : boostSaturation(baseHex, 0.2);
  if (isSkin) {
    return {
      outline: shadeHex(vividBase, -0.34, 0.45),
      deepShadow: shadeHex(vividBase, -0.22, 0.4),
      shadow: shadeHex(vividBase, -0.11, 0.25),
      base: vividBase,
      highlight: shadeHex(vividBase, 0.22),
    };
  }
  return {
    outline: shadeHex(vividBase, -0.44, 0.5),
    deepShadow: shadeHex(vividBase, -0.34, 0.45),
    shadow: shadeHex(vividBase, -0.18, 0.35),
    base: vividBase,
    highlight: shadeHex(vividBase, 0.28),
  };
}

// =========================================================================
// RESOLVED APPEARANCE & 6-STAGE AGE NORMALIZATION
// =========================================================================

type NormalizedStage = 'infant' | 'child' | 'youth' | 'adult' | 'middle_aged' | 'elderly';

interface ResolvedAppearance {
  gender: 'male' | 'female';
  stage: NormalizedStage;
  ageStage: AgeStage;
  visualAge: number;
  skin: TonePalette;
  blush: string;
  hair: TonePalette;
  hairColorHex: string;
  hairFrontId: HairFrontId;
  hairBackId: HairBackId;
  eyeColor: string;
  eyeDark: string;
  eyeShapeId: EyeShapeId;
  faceShapeId: FaceShapeId;
  outfitId: OutfitArchetypeId;
  primary: TonePalette;
  secondary: TonePalette;
  accent: TonePalette;
  sash: TonePalette;
  headgearId: HeadgearId;
  isCultivator: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  realmTier: number;
  officialRank: OfficialRankLevel;
  royalRole?: RoyalRole;
  lifestyleId?: LifestyleId;
  hasCape: boolean;
  hasImmortalHalo: boolean;
  auraColor: string;
  forceWhiteHair: boolean;
  adultEyeIndex: number;
  adultBrowIndex: number;
  adultMouthIndex: number;
  adultHairIndex: number;
}

function resolveStage(ageStage?: AgeStage, visualAge?: number): NormalizedStage {
  if (ageStage === 'infant') return 'infant';
  if (ageStage === 'child') return 'child';
  if (ageStage === 'youth') return 'youth';
  if (ageStage === 'adult') return 'adult';
  if (ageStage === 'middle_aged') return 'middle_aged';
  if (ageStage === 'elderly') return 'elderly';
  if (ageStage === 'baby') {
    if (typeof visualAge === 'number' && visualAge <= 2) return 'infant';
    return 'child';
  }
  if (typeof visualAge === 'number') {
    return getAgeStageForYears(visualAge, false);
  }
  return 'adult';
}

function inferAdultHairIndexFromColor(hex?: string, explicit?: number): number {
  if (typeof explicit === 'number' && explicit >= 0 && explicit <= 4) {
    return explicit;
  }
  if (!hex) return 1;
  const [r, g, b] = parseHexRgb(hex);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  if (lum > 185) return 4; // white / silver
  if (r > b + 45 && r > 110) return 2; // crimson / red
  if (b > r + 28 && b > 85) return 3; // azure / indigo-blue
  return 1; // ink black
}

function inferAdultEyeIndexFromColor(hex?: string, explicit?: number): number {
  if (typeof explicit === 'number' && explicit >= 0 && explicit <= 5) {
    return explicit;
  }
  if (!hex) return 0;
  const [r, g, b] = parseHexRgb(hex);
  if (r > 150 && g < 70 && b < 90) return 4; // ruby red
  if (r > 150 && g > 120 && b < 70) return 3; // golden amber
  if (g > r + 25 && g > b + 15) return 2; // emerald jade
  if (r > 95 && b > 140 && g < 90) return 5; // mystic violet
  if (b > r + 35 && b > 120) return 1; // sky azure
  return 0; // warm dark brown
}

export function resolveCharacterRenderAppearance(opts: PixelCharacterDrawOptions): ResolvedAppearance {
  const norm = normalizeAppearance(opts.appearance);
  const visualAge = opts.visualAge ?? 18;
  const isCultivator = Boolean(opts.isCultivator);
  const cultivationPath = opts.cultivationPath || 'orthodox';
  const realmIndex = opts.realmIndex ?? 0;
  const realmTier = isCultivator ? getRealmVisualTier(realmIndex) : 0;
  const officialRank = opts.officialRank ?? 0;
  const royalRole = opts.royalRole;

  let stage = resolveStage(opts.ageStage, visualAge);
  // Immortals remain eternally youthful unless explicitly previewing middle_aged/elderly
  if (
    (stage === 'elderly' || stage === 'middle_aged') &&
    isCultivator &&
    realmIndex >= IMMORTAL_REALM_INDEX &&
    opts.ageStage !== 'elderly' &&
    opts.ageStage !== 'middle_aged'
  ) {
    stage = 'adult';
  }

  const skin = computeTonePalette(norm.skinColor || '#FBD6B6', true);
  const blush = shadeHex('#F58B84', 0.05);

  const forceWhiteHair =
    Boolean(opts.forceWhiteHair) ||
    stage === 'elderly' ||
    isNearEndOfLifespan(opts.actualAge ?? visualAge, opts.maxLifespan);

  let rawHairHex = norm.hairColor || '#262B44';
  if (forceWhiteHair) {
    rawHairHex = '#DCE4EF';
  } else if (isCultivator && realmTier >= 4 && !opts.appearance?.hairColor) {
    rawHairHex = cultivationPath === 'demonic' ? '#E6D6E8' : '#E5F2F8';
  }
  const hair = computeTonePalette(rawHairHex, false);

  let outfitId: OutfitArchetypeId = norm.outfitId || 'peasant';
  const outfitMeta = OUTFIT_ARCHETYPES.find((o) => o.id === outfitId);
  let primaryHex = norm.outfitPrimaryColor || outfitMeta?.defaultPrimary || '#86735D';
  let secondaryHex = norm.outfitSecondaryColor || outfitMeta?.defaultSecondary || '#D8CEB8';
  let accentHex = '#F5C443';
  let headgearId: HeadgearId = norm.headgearId || 'auto';

  const allowAutoRoleOutfit = norm.autoOutfit !== false;

  if (royalRole === 'emperor' || royalRole === 'empress') {
    outfitId = 'royal';
    primaryHex = '#E8A824';
    secondaryHex = '#C62828';
    accentHex = '#FFF0A6';
    if (headgearId === 'auto') headgearId = 'royal_crown';
  } else if (royalRole === 'prince' || royalRole === 'princess') {
    if (allowAutoRoleOutfit) {
      outfitId = 'royal';
      primaryHex = royalRole === 'princess' ? '#DF3848' : '#233D6E';
      secondaryHex = '#F6CA48';
    }
    accentHex = '#F6CA48';
    if (headgearId === 'auto' && stage !== 'infant' && stage !== 'child') headgearId = 'gold_circlet';
  } else if (allowAutoRoleOutfit && officialRank > 0) {
    const rankMeta = getOfficialRankMeta(officialRank);
    outfitId = 'official';
    primaryHex = rankMeta?.robeColor || '#1E3A6E';
    secondaryHex = '#F7EFE0';
    accentHex = rankMeta?.trimColor || '#F5C443';
    if (headgearId === 'auto' && stage !== 'infant' && stage !== 'child') {
      headgearId = norm.gender === 'female' ? 'hairpin' : 'official_hat';
    }
  } else if (allowAutoRoleOutfit && opts.lifestyleId === 'merchant') {
    outfitId = 'merchant';
    primaryHex = '#8F5B22';
    secondaryHex = '#F7D774';
  } else if (allowAutoRoleOutfit && opts.lifestyleId === 'study' && (stage === 'child' || stage === 'youth')) {
    outfitId = 'scholar';
    primaryHex = '#3B6E8C';
    secondaryHex = '#F2EFE6';
  } else if (allowAutoRoleOutfit && opts.lifestyleId === 'chore' && !isCultivator && stage !== 'infant') {
    primaryHex = '#3D9970';
    secondaryHex = '#F2E5C6';
    accentHex = '#E5A93C';
    if (stage !== 'child' && headgearId === 'auto') headgearId = 'straw_hat';
  } else if (allowAutoRoleOutfit && isCultivator) {
    if (cultivationPath === 'demonic' && outfitId !== 'demonic') {
      outfitId = 'demonic';
      primaryHex = '#6E1630';
      secondaryHex = '#F43F5E';
      accentHex = '#FF5252';
    } else if (realmTier >= 4 && outfitId === 'peasant') {
      outfitId = 'celestial';
      primaryHex = '#DCE6F2';
      secondaryHex = '#EAB308';
    } else if (realmTier >= 1 && outfitId === 'peasant') {
      outfitId = 'cultivator';
      primaryHex = '#236B58';
      secondaryHex = '#C6F4E6';
    }
  } else if (allowAutoRoleOutfit && (stage === 'middle_aged' || stage === 'elderly') && outfitId === 'peasant') {
    outfitId = 'noble_elder';
    primaryHex = '#5B4B6B';
    secondaryHex = '#E8CFA0';
  }

  if ((stage === 'infant' || stage === 'child') && outfitId === 'peasant' && !opts.appearance?.outfitPrimaryColor) {
    primaryHex = norm.gender === 'female' ? '#DE4258' : '#289082';
    secondaryHex = '#FFF3D6';
    accentHex = '#F5C443';
  }

  const primary = computeTonePalette(primaryHex || '#236B58', false);
  const secondary = computeTonePalette(secondaryHex || '#F8F0DC', false);
  const accent = computeTonePalette(accentHex || '#F5C443', false);
  const sash = computeTonePalette(
    outfitId === 'royal' ? '#F6CA48' : accentHex || '#F5C443',
    false
  );

  const auraColor =
    cultivationPath === 'demonic'
      ? realmTier >= 3
        ? '#FF4D7A'
        : '#D93860'
      : realmTier >= 4
        ? '#FFE066'
        : realmTier >= 2
          ? '#4CF0C8'
          : '#7CE4FF';

  const validEyeShapes: EyeShapeId[] = ['round', 'sharp', 'gentle', 'smile', 'mystic'];
  const eyeShapeId: EyeShapeId = validEyeShapes.includes(norm.eyeShape as EyeShapeId)
    ? (norm.eyeShape as EyeShapeId)
    : 'round';

  const adultHairIndex = forceWhiteHair
    ? 4
    : inferAdultHairIndexFromColor(rawHairHex, opts.appearance?.adultHairIndex);
  const adultEyeIndex = inferAdultEyeIndexFromColor(norm.eyeColor, opts.appearance?.adultEyeIndex);
  const adultBrowIndex =
    opts.appearance?.adultBrowIndex ?? (forceWhiteHair ? 4 : adultHairIndex === 2 ? 5 : adultHairIndex === 3 ? 6 : 0);
  const adultMouthIndex = opts.appearance?.adultMouthIndex ?? 0;

  return {
    gender: norm.gender,
    stage,
    ageStage: opts.ageStage || stage,
    visualAge,
    skin,
    blush,
    hair,
    hairColorHex: rawHairHex,
    hairFrontId: norm.hairFrontId || 'front_bangs',
    hairBackId: norm.hairBackId || 'back_long_flow',
    eyeColor: boostSaturation(norm.eyeColor || '#242942', 0.25),
    eyeDark: shadeHex(norm.eyeColor || '#242942', -0.45, 0.3),
    eyeShapeId,
    faceShapeId: norm.faceShape || 'round',
    outfitId,
    primary,
    secondary,
    accent,
    sash,
    headgearId: stage === 'infant' ? 'none' : headgearId,
    isCultivator,
    cultivationPath,
    realmTier,
    officialRank,
    royalRole,
    lifestyleId: opts.lifestyleId,
    hasCape:
      stage !== 'infant' &&
      stage !== 'child' &&
      ((isCultivator && realmTier >= 2) ||
        outfitId === 'royal' ||
        outfitId === 'demonic' ||
        outfitId === 'swordsman' ||
        outfitId === 'noble_elder' ||
        officialRank >= 7),
    hasImmortalHalo: isCultivator && realmTier >= 3 && stage !== 'infant',
    auraColor,
    forceWhiteHair,
    adultEyeIndex,
    adultBrowIndex,
    adultMouthIndex,
    adultHairIndex,
  };
}

/**
 * Draws a soft realistic elliptical ground shadow beneath the character's feet.
 */
function drawRealisticGroundShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  feetY: number,
  scale: number,
  stage: NormalizedStage,
  isSleeping: boolean,
  shadowScale: number
): void {
  const baseRx = isSleeping
    ? 22
    : stage === 'infant'
      ? 11
      : stage === 'child'
        ? 13
        : stage === 'youth'
          ? 14.5
          : 16.5;
  const rx = baseRx * scale * shadowScale;
  const ry = Math.max(2.5, rx * 0.32);

  ctx.save();
  const grad = ctx.createRadialGradient(cx, feetY, rx * 0.12, cx, feetY, rx);
  grad.addColorStop(0, 'rgba(12, 18, 22, 0.42)');
  grad.addColorStop(0.65, 'rgba(12, 18, 22, 0.20)');
  grad.addColorStop(1, 'rgba(12, 18, 22, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, feetY + 1 * scale, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Soft painted loading placeholder if sprite sheets are still decoding on frame 0
 * (never falls back to old chunky 24x32 pixel blocks!).
 */
function drawLoadingSilhouette(
  ctx: CanvasRenderingContext2D,
  res: ResolvedAppearance,
  tick: number
): void {
  const pulse = 0.55 + Math.sin(tick * 0.12) * 0.15;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = res.primary.base;
  ctx.beginPath();
  ctx.ellipse(24, 44, 10, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = res.skin.base;
  ctx.beginPath();
  ctx.arc(24, 21, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// =========================================================================
// MAIN PUBLIC ENTRY POINT — 100% UNIFIED CHIBI SPRITE + PHYSICS + REALISTIC FX
// =========================================================================

export function drawPixelCharacter(
  ctx: CanvasRenderingContext2D,
  opts: PixelCharacterDrawOptions
): void {
  const res = resolveCharacterRenderAppearance(opts);
  const scale = opts.scale ?? 1;
  const facing = opts.facing ?? 'right';
  const pose: CharacterPose = opts.pose ?? 'idle';
  const tick = opts.tick ?? 0;
  const animFrame = opts.animFrame ?? 0;
  const isSleeping = pose === 'sleep';

  const phys: CharacterPhysicsPose =
    opts.physics ?? computeDeterministicPhysicsPose(pose, facing, tick, opts.seed ?? 0);

  const fxCx = opts.centerX + phys.offsetX;
  const fxFeetY = opts.feetY;
  const spriteFeetY = opts.feetY + (isSleeping ? 0 : phys.offsetY);

  // Layer 0: Realistic soft ground contact shadow
  if (opts.showGroundShadow !== false) {
    drawRealisticGroundShadow(ctx, fxCx, fxFeetY, scale, res.stage, isSleeping, phys.shadowScale);
  }

  // Layer 1 (BACK): Realistic Cultivation Realm Aura + Equipped Visual Effect (behind character!)
  if (opts.showQiAura !== false && res.isCultivator && res.stage !== 'infant') {
    drawCultivationRealmAura(ctx, {
      cx: fxCx,
      feetY: spriteFeetY,
      scale,
      tick,
      realmTier: res.realmTier,
      cultivationPath: res.cultivationPath,
      pose,
      facing,
      layer: 'back',
    });
  }
  const effectCultivationPath =
    res.cultivationPath === 'demonic' || res.outfitId === 'demonic' ? 'demonic' : 'orthodox';
  if (opts.showSpecialEffects !== false && opts.activeEffectId) {
    drawEquippedVisualEffect(ctx, opts.activeEffectId, fxCx, spriteFeetY, scale, tick, 'back', {
      cultivationPath: effectCultivationPath,
      facing,
    });
  }

  // Layer 2: Unified Painted Chibi Character Sprite with Live Spring Squash/Stretch & Tilt Physics
  ctx.save();
  ctx.translate(fxCx, spriteFeetY);
  if (!isSleeping) {
    if (Math.abs(phys.tiltRad) > 0.001) {
      ctx.rotate(phys.tiltRad);
    }
    ctx.scale(scale * phys.scaleX, scale * phys.scaleY);
  } else {
    ctx.scale(scale, scale);
  }
  // Anchor feet cleanly at (24, 62) in the 48x64 sprite coordinate space
  ctx.translate(-24, -62);

  let drawn = false;
  if (res.stage === 'infant') {
    drawn = drawMaleInfantSpriteCharacter(ctx, {
      pose,
      facing,
      gender: res.gender,
      tick,
      animFrame,
      outfitId: res.outfitId,
      royalRole: res.royalRole,
      officialRank: res.officialRank,
      isCultivator: res.isCultivator,
      cultivationPath: res.cultivationPath,
      bareBody: opts.infantBareBody,
      actualAge: opts.actualAge,
      adultEyeIndex: res.adultEyeIndex,
      adultBrowIndex: res.adultBrowIndex,
      adultMouthIndex: res.adultMouthIndex,
    });
  } else {
    const chibiStage: ChibiBodyStage = res.stage;
    drawn = drawMaleAdultSpriteCharacter(ctx, {
      stage: chibiStage,
      gender: res.gender,
      pose,
      facing,
      tick,
      animFrame,
      royalRole: res.royalRole,
      lifestyleId: res.lifestyleId,
      outfitId: res.outfitId,
      outfitPrimaryColor: res.primary.base,
      outfitSecondaryColor: res.secondary.base,
      hairBackId: res.hairBackId,
      headgearId: res.headgearId,
      hairColorHex: res.hairColorHex,
      isCultivator: res.isCultivator,
      cultivationPath: res.cultivationPath,
      realmTier: res.realmTier,
      officialRank: res.officialRank,
      adultEyeIndex: res.adultEyeIndex,
      adultBrowIndex: res.adultBrowIndex,
      adultMouthIndex: res.adultMouthIndex,
      adultHairIndex: res.adultHairIndex,
      forceWhiteHair: res.forceWhiteHair,
      flyMode: opts.flyMode,
      windSway: phys.windSway,
      ribbonWave: phys.ribbonWave,
      blinkAmount: phys.blinkAmount,
    });
  }

  if (!drawn) {
    ensureMaleAdultSpritesLoaded();
    drawLoadingSilhouette(ctx, res, tick);
  }
  ctx.restore();

  // Layer 3 (FRONT): Foreground Coiling Dragon, Orbiting Spirit Swords, Ascending Qi Motes & Sword Slashes!
  if (opts.showQiAura !== false && res.isCultivator && res.stage !== 'infant') {
    drawCultivationRealmAura(ctx, {
      cx: fxCx,
      feetY: spriteFeetY,
      scale,
      tick,
      realmTier: res.realmTier,
      cultivationPath: res.cultivationPath,
      pose,
      facing,
      layer: 'front',
    });
  }
  if (opts.showSpecialEffects !== false && opts.activeEffectId) {
    drawEquippedVisualEffect(ctx, opts.activeEffectId, fxCx, spriteFeetY, scale, tick, 'front', {
      cultivationPath: effectCultivationPath,
      facing,
    });
  }
}

/** Convenience helper to build options from a live GameState (6 distinct life stages!) */
export function buildDrawOptionsFromGameState(
  st: GameState,
  centerX: number,
  feetY: number,
  overrides?: Partial<PixelCharacterDrawOptions>
): PixelCharacterDrawOptions {
  const isCultivator = Boolean(st.cultivationUnlocked);
  const isImmortalFrozen =
    isCultivator && (st.realmIndex >= IMMORTAL_REALM_INDEX || st.lockedAppearanceAge !== null);
  const visualAge = st.lockedAppearanceAge !== null ? st.lockedAppearanceAge : st.ageYears;
  const nearDeath = isNearEndOfLifespan(st.ageYears, st.maxLifespan);
  let ageStage: AgeStage = getAgeStageForYears(visualAge, isImmortalFrozen);
  if (
    nearDeath &&
    (!isImmortalFrozen || (st.lockedAppearanceAge !== null && st.lockedAppearanceAge >= 55))
  ) {
    ageStage = 'elderly';
  }

  return {
    centerX,
    feetY,
    scale: 1,
    facing: 'right',
    pose: 'idle',
    appearance: st.appearance,
    ageStage,
    visualAge,
    actualAge: st.ageYears,
    maxLifespan: st.maxLifespan,
    forceWhiteHair: nearDeath,
    isCultivator,
    cultivationPath: st.cultivationPath,
    realmIndex: st.realmIndex,
    officialRank: st.officialRank,
    royalRole: st.royalSuccession?.isRoyal ? st.royalSuccession.royalRole : undefined,
    lifestyleId: st.lifestyleId,
    equippedWeaponId: st.equippedWeaponId,
    activeEffectId: st.activeEffectId,
    showGroundShadow: true,
    showQiAura: isCultivator,
    showSpecialEffects: true,
    useMaleAdultSpriteSheet: true,
    ...overrides,
  };
}
