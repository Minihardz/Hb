import { normalizeAppearance } from '../data/appearancePresets';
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
  drawMaleAdultSpriteCharacter,
  drawMaleInfantSpriteCharacter,
} from './maleAdultSpriteRenderer';

/**
 * 5 distinct life stages supported ('baby' kept as backward-compatible alias
 * that resolves to 'infant' for age <= 2 or 'child' for age 3..8).
 */
export type AgeStage = 'infant' | 'baby' | 'child' | 'youth' | 'adult' | 'elderly';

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
  /** Pixel scale multiplier (1 = 48x64 anchor space = 24x32 logical pixels @ 2x) */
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
  /** Maximum lifespan in years (characters near end of lifespan automatically turn white-haired) */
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
  /** When true (main player character), Male Adult & Elderly use the uploaded multi-pose sprite sheets */
  useMaleAdultSpriteSheet?: boolean;
  /** Preview helper to render Row 0 bare infant sprite */
  infantBareBody?: boolean;
  /** 'hover' = front upright immortal levitation (Row 0), 'directional' = native fly-left/right (Row 1/2) */
  flyMode?: 'hover' | 'directional';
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
// COLOR SHADING MATH (Vibrant Lineless Pixel Art — Zero Harsh Black Outlines)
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

/** Boosts saturation cleanly so lineless pixel blocks look lively and vibrant */
function boostSaturation(hex: string, boost = 0.22): string {
  const [r, g, b] = parseHexRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 10) return hex; // keep pure neutrals/whites/silvers crisp
  const avg = (r + g + b) / 3;
  const nr = avg + (r - avg) * (1 + boost);
  const ng = avg + (g - avg) * (1 + boost);
  const nb = avg + (b - avg) * (1 + boost);
  return rgbToHex(nr, ng, nb);
}

/** Hue-shifted lineless shading (warm highlights, cool crisp shadows) */
export function shadeHex(hex: string, factor: number, warmCoolShift = 0): string {
  const [r, g, b] = parseHexRgb(hex);
  if (factor < 0) {
    const t = Math.min(1, -factor);
    const nr = r * (1 - t) + 20 * t * warmCoolShift;
    const ng = g * (1 - t * 1.05);
    const nb = b * (1 - t * 0.85) + 18 * t * warmCoolShift;
    return rgbToHex(nr, ng, nb);
  }
  const t = Math.min(1, factor);
  const nr = r + (255 - r) * t;
  const ng = g + (252 - g) * t * 0.96;
  const nb = b + (232 - b) * t * 0.84;
  return rgbToHex(nr, ng, nb);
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
// RESOLVED APPEARANCE & AGE STAGE NORMALIZATION
// =========================================================================

type NormalizedStage = 'infant' | 'child' | 'youth' | 'adult' | 'elderly';

interface ResolvedAppearance {
  gender: 'male' | 'female';
  stage: NormalizedStage;
  ageStage: AgeStage;
  visualAge: number;
  skin: TonePalette;
  blush: string;
  hair: TonePalette;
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
  weaponKind: 'none' | 'wood_sword' | 'iron_sword' | 'spirit_sword' | 'jade_sword' | 'demon_blade';
}

function resolveStage(ageStage?: AgeStage, visualAge?: number): NormalizedStage {
  if (ageStage === 'infant') return 'infant';
  if (ageStage === 'child') return 'child';
  if (ageStage === 'youth') return 'youth';
  if (ageStage === 'adult') return 'adult';
  if (ageStage === 'elderly') return 'elderly';
  if (ageStage === 'baby') {
    if (typeof visualAge === 'number' && visualAge <= 2) return 'infant';
    return 'child';
  }
  if (typeof visualAge === 'number') {
    if (visualAge <= 2) return 'infant';
    if (visualAge <= 8) return 'child';
    if (visualAge <= 15) return 'youth';
    if (visualAge >= 55) return 'elderly';
  }
  return 'adult';
}

function getWeaponVisualKind(
  equippedWeaponId?: string | null,
  cultivationPath: 'orthodox' | 'demonic' = 'orthodox',
  realmTier = 0
): ResolvedAppearance['weaponKind'] {
  if (!equippedWeaponId) {
    if (cultivationPath === 'demonic') return realmTier >= 2 ? 'demon_blade' : 'iron_sword';
    if (realmTier >= 3) return 'jade_sword';
    if (realmTier >= 1) return 'spirit_sword';
    return 'wood_sword';
  }
  const id = equippedWeaponId.toLowerCase();
  if (id.includes('demon') || id.includes('blood') || id.includes('abyss')) return 'demon_blade';
  if (id.includes('jade') || id.includes('immortal') || id.includes('celestial') || id.includes('star')) {
    return 'jade_sword';
  }
  if (id.includes('spirit') || id.includes('cloud') || id.includes('azure') || id.includes('moon')) {
    return 'spirit_sword';
  }
  if (id.includes('iron') || id.includes('steel') || id.includes('bronze')) return 'iron_sword';
  return 'wood_sword';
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
  // Immortals remain eternally youthful unless explicitly previewing elderly
  if (
    stage === 'elderly' &&
    isCultivator &&
    realmIndex >= IMMORTAL_REALM_INDEX &&
    opts.ageStage !== 'elderly'
  ) {
    stage = 'adult';
  }

  // Skin palette — bright, warm porcelain/peach with rosy cheeks
  const skin = computeTonePalette(norm.skinColor || '#FBD6B6', true);
  const blush = shadeHex('#F58B84', 0.05);

  const forceWhiteHair =
    Boolean(opts.forceWhiteHair) ||
    stage === 'elderly' ||
    isNearEndOfLifespan(opts.actualAge ?? visualAge, opts.maxLifespan);

  // Hair palette — rich deep indigo-slate for dark hair (never flat muddy black)
  let rawHairHex = norm.hairColor || '#262B44';
  if (rawHairHex.toLowerCase() === '#1a1a1a' || rawHairHex.toLowerCase() === '#111111' || rawHairHex.toLowerCase() === '#1c1c24') {
    rawHairHex = '#252A44';
  }
  if (forceWhiteHair) {
    rawHairHex = '#DCE4EF';
  } else if (isCultivator && realmTier >= 4 && !opts.appearance?.hairColor) {
    rawHairHex = cultivationPath === 'demonic' ? '#E6D6E8' : '#E5F2F8';
  }
  const hair = computeTonePalette(rawHairHex, false);

  // Vibrant Outfit Colors (Role overrides + full vibrant saturation)
  let outfitId: OutfitArchetypeId = norm.outfitId || 'peasant';
  let primaryHex = norm.outfitPrimaryColor || '#D43D36';
  let secondaryHex = norm.outfitSecondaryColor || '#F8F0DC';
  let accentHex = '#F5C443';
  let headgearId: HeadgearId = norm.headgearId || 'none';

  if (royalRole === 'emperor' || royalRole === 'empress') {
    outfitId = 'royal';
    primaryHex = '#E8A824';
    secondaryHex = '#C62828';
    accentHex = '#FFF0A6';
    headgearId = 'royal_crown';
  } else if (royalRole === 'prince' || royalRole === 'princess') {
    outfitId = 'royal';
    primaryHex = royalRole === 'princess' ? '#DF3848' : '#D93B2C';
    secondaryHex = '#1F8E76';
    accentHex = '#F6CA48';
    if (stage === 'adult' || stage === 'elderly') headgearId = 'gold_circlet';
  } else if (officialRank > 0) {
    const rankMeta = getOfficialRankMeta(officialRank);
    outfitId = 'official';
    primaryHex = rankMeta?.robeColor || '#2C5F8A';
    secondaryHex = '#F7EFE0';
    accentHex = rankMeta?.trimColor || '#F5C443';
    if (stage === 'adult' || stage === 'elderly') headgearId = 'official_hat';
  } else if (opts.lifestyleId === 'chore' && !isCultivator && stage !== 'infant') {
    primaryHex = '#3D9970';
    secondaryHex = '#F2E5C6';
    accentHex = '#E5A93C';
    if (stage === 'adult' && (headgearId === 'none' || headgearId === 'auto')) headgearId = 'straw_hat';
  } else if (isCultivator) {
    if (cultivationPath === 'demonic' && outfitId !== 'demonic') {
      outfitId = 'demonic';
      primaryHex = '#8C1D3A';
      secondaryHex = '#2A1E3D';
      accentHex = '#FF5252';
    } else if (realmTier >= 3 && outfitId === 'peasant') {
      outfitId = 'cultivator';
      primaryHex = '#24A38B';
      secondaryHex = '#F4FAF8';
      accentHex = '#F4C542';
    }
  }

  // Ensure infant & child outfits stay bright and charming (like Way of Xian's crimson/gold or teal/gold)
  if ((stage === 'infant' || stage === 'child') && outfitId === 'peasant' && !opts.appearance?.outfitPrimaryColor) {
    primaryHex = norm.gender === 'female' ? '#DE4242' : '#289082';
    secondaryHex = '#FFF3D6';
    accentHex = '#F5C443';
  }

  const primary = computeTonePalette(primaryHex || '#D43D36', false);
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

  return {
    gender: norm.gender,
    stage,
    ageStage: opts.ageStage || (stage === 'infant' || stage === 'child' ? 'baby' : stage),
    visualAge,
    skin,
    blush,
    hair,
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
    headgearId: stage === 'infant' || stage === 'child' ? 'none' : headgearId,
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
        officialRank >= 7),
    hasImmortalHalo: isCultivator && realmTier >= 3 && stage !== 'infant',
    auraColor,
    forceWhiteHair,
    weaponKind: getWeaponVisualKind(opts.equippedWeaponId, cultivationPath, realmTier),
  };
}

// =========================================================================
// LOGICAL PIXEL HELPER (24×32 grid mapped cleanly inside 48×64 anchor space)
// Each logical pixel = 2×2 in anchor coordinates => at HERO_SCALE=2.0 it is
// an exact 4×4 canvas pixel matching the 160×80 scene grid 1:1!
// =========================================================================

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x) * 2, Math.round(y) * 2, Math.round(w) * 2, Math.round(h) * 2);
}

// =========================================================================
// LAYER 0: GROUND SHADOW, MEDITATION GOLDEN SPARKLES & QI AURA
// =========================================================================

function drawGroundShadowAndAura(
  ctx: CanvasRenderingContext2D,
  res: ResolvedAppearance,
  opts: PixelCharacterDrawOptions,
  tick: number,
  isAirborne: boolean,
  isMeditating: boolean,
  isSleeping: boolean
) {
  if (opts.showGroundShadow !== false) {
    const sw = isSleeping ? 14 : res.stage === 'infant' ? 8 : res.stage === 'child' ? 10 : 12;
    const sx = 12 - Math.floor(sw / 2);
    ctx.fillStyle = isAirborne ? 'rgba(20, 32, 34, 0.16)' : 'rgba(20, 32, 34, 0.28)';
    ctx.fillRect(sx * 2, 30 * 2, sw * 2, 2 * 2);
    ctx.fillStyle = isAirborne ? 'rgba(20, 32, 34, 0.08)' : 'rgba(20, 32, 34, 0.14)';
    ctx.fillRect((sx - 1) * 2, 30.5 * 2, (sw + 2) * 2, 1 * 2);
  }

  // Iconic Way of Xian Meditation Golden Swirling Sparkles (Screenshot 19:29!)
  if (isMeditating) {
    const pulse = 0.72 + Math.sin(tick * 0.14) * 0.22;
    ctx.save();
    // Luminous golden-jade lotus cushion ring under the seated character
    ctx.globalAlpha = 0.55 * pulse;
    px(ctx, 5, 29, 14, 1, '#FFE37A');
    px(ctx, 4, 30, 16, 1, '#F5C443');
    px(ctx, 6, 31, 12, 1, '#45D9B4');

    // Swirling rising golden pixel motes around the body
    for (let i = 0; i < 10; i++) {
      const phase = ((tick * 0.055 + i * 0.63) % 1);
      const angle = tick * 0.09 + i * 1.25;
      const radius = 5.5 + Math.sin(phase * Math.PI) * 2.5;
      const mx = Math.round(12 + Math.cos(angle) * radius);
      const my = Math.round(29 - phase * 16);
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.95;
      px(ctx, mx, my, 1, 1, i % 3 === 0 ? '#FFF7CC' : i % 3 === 1 ? '#FFD95A' : '#7BF2D6');
    }
    ctx.restore();
  }

  // Cultivator Subtle Realm Aura (non-intrusive vibrant floating motes)
  if (opts.showQiAura !== false && res.isCultivator && !isSleeping) {
    ctx.save();
    const moteCount = Math.min(8, 3 + res.realmTier);
    for (let i = 0; i < moteCount; i++) {
      const phase = ((tick * 0.04 + i * (1 / moteCount)) % 1);
      const mx = Math.round(12 + Math.sin(tick * 0.07 + i * 2.1) * 7);
      const my = Math.round(28 - phase * 22);
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.85;
      px(ctx, mx, my, 1, 1, i % 2 === 0 ? res.auraColor : '#FFF6C8');
    }
    if (res.hasImmortalHalo) {
      const haloY = res.stage === 'child' ? 12 : 6;
      ctx.globalAlpha = 0.45 + Math.sin(tick * 0.1) * 0.15;
      px(ctx, 7, haloY, 10, 1, '#FFE680');
      px(ctx, 6, haloY + 1, 1, 5, '#FFE680');
      px(ctx, 17, haloY + 1, 1, 5, '#FFE680');
      px(ctx, 7, haloY + 6, 10, 1, '#FFE680');
    }
    ctx.restore();
  }

  // Optional Shop Visual Effects
  if (opts.showSpecialEffects !== false && opts.activeEffectId && !isSleeping) {
    ctx.save();
    const ef = opts.activeEffectId;
    const efColor =
      ef.includes('flame') || ef.includes('phoenix')
        ? '#FF7038'
        : ef.includes('lotus') || ef.includes('petal')
          ? '#FF8EB8'
          : ef.includes('lightning') || ef.includes('thunder')
            ? '#6CF0FF'
            : '#FFE26A';
    for (let i = 0; i < 6; i++) {
      const angle = tick * 0.08 + (i * Math.PI * 2) / 6;
      const ex = Math.round(12 + Math.cos(angle) * 8);
      const ey = Math.round(19 + Math.sin(angle * 1.4) * 7);
      ctx.globalAlpha = 0.8;
      px(ctx, ex, ey, 1, 1, efColor);
    }
    ctx.restore();
  }
}

// =========================================================================
// SLEEPING SPRITE (Horizontal Cozy Lying-Down Pose — Screenshot 19:28!)
// =========================================================================

function drawSleepingCharacter(
  ctx: CanvasRenderingContext2D,
  res: ResolvedAppearance,
  tick: number
) {
  const breathe = Math.sin(tick * 0.08) > 0.35 ? 1 : 0;
  const isTiny = res.stage === 'infant' || res.stage === 'child';
  const yBase = 24;

  // Head resting on the left (x = 3..10, y = 21..28)
  // Back hair cushion
  px(ctx, 2, yBase - 3, 7, 8, res.hair.deepShadow);
  px(ctx, 3, yBase - 4, 6, 9, res.hair.base);

  // Cute buns / hair tuft resting on left side of head
  if (res.stage === 'infant') {
    px(ctx, 1, yBase, 2, 2, res.hair.base);
    px(ctx, 2, yBase, 1, 2, '#F5C443');
  } else if (res.gender === 'female' || res.stage === 'child') {
    px(ctx, 1, yBase - 4, 3, 3, res.hair.base);
    px(ctx, 2, yBase - 4, 1, 1, res.hair.highlight);
    px(ctx, 1, yBase + 2, 3, 3, res.hair.base);
    px(ctx, 2, yBase + 2, 1, 1, res.hair.highlight);
    // Coral/gold hair ties
    px(ctx, 3, yBase - 2, 1, 1, '#F25C54');
    px(ctx, 3, yBase + 2, 1, 1, '#F25C54');
  } else {
    px(ctx, 1, yBase - 1, 2, 3, res.hair.base);
    px(ctx, 2, yBase - 1, 1, 3, res.accent.base);
  }

  // Face (facing up-forward horizontally)
  px(ctx, 5, yBase - 2, 5, 6, res.skin.base);
  px(ctx, 5, yBase + 3, 5, 1, res.skin.shadow);
  px(ctx, 6, yBase - 2, 3, 1, res.skin.highlight);
  // Bangs
  px(ctx, 4, yBase - 2, 2, 6, res.hair.base);
  px(ctx, 5, yBase - 2, 1, 2, res.hair.highlight);
  // Peaceful closed eyes ("— —")
  px(ctx, 7, yBase - 1, 1, 2, '#2B2F44');
  px(ctx, 7, yBase + 2, 1, 2, '#2B2F44');
  // Rosy cheeks
  px(ctx, 8, yBase - 2, 1, 1, res.blush);
  px(ctx, 8, yBase + 3, 1, 1, res.blush);

  // Horizontal torso & robe (x = 10..18)
  const bodyLen = isTiny ? 7 : 9;
  px(ctx, 10, yBase - 2 - breathe, bodyLen, 6 + breathe, res.primary.base);
  px(ctx, 10, yBase + 3, bodyLen, 1, res.primary.shadow);
  px(ctx, 10, yBase - 2 - breathe, bodyLen, 1, res.primary.highlight);
  // White/ivory collar & bright gold waist sash
  px(ctx, 10, yBase - 1, 2, 4, res.secondary.base);
  px(ctx, 13, yBase - 2 - breathe, 2, 6 + breathe, res.sash.base);
  px(ctx, 13, yBase - 1 - breathe, 1, 4, res.sash.highlight);

  // Tucked little arm resting on torso
  px(ctx, 11, yBase + 1, 3, 2, res.primary.highlight);
  px(ctx, 13, yBase + 1, 1, 2, res.skin.base);

  // Skirt hem & tiny shoes on right
  px(ctx, 10 + bodyLen, yBase - 1, 2, 5, res.secondary.shadow);
  px(ctx, 10 + bodyLen + 1, yBase - 1, 2, 2, '#3D2E2B');
  px(ctx, 10 + bodyLen + 1, yBase + 2, 2, 2, '#3D2E2B');

  // Floating gentle "z" sleep sparkle pixel
  const zPhase = Math.floor((tick / 18) % 3);
  ctx.save();
  ctx.globalAlpha = 0.85;
  px(ctx, 7 + zPhase, yBase - 6 - zPhase, 1, 1, '#FFF6CC');
  px(ctx, 8 + zPhase, yBase - 7 - zPhase, 1, 1, '#FFE07A');
  ctx.restore();
}

// =========================================================================
// IMMORTAL LEVITATION WIND RING (For procedural non-sprite stages — no riding sword!)
// =========================================================================

function drawImmortalLevitationAura(
  ctx: CanvasRenderingContext2D,
  res: ResolvedAppearance,
  tick: number
) {
  const glow = res.cultivationPath === 'demonic' ? '#FF5E7E' : '#58E8FF';
  const mist = res.cultivationPath === 'demonic' ? '#FFB5C6' : '#D9FAFF';
  const pulse = Math.sin(tick * 0.16);

  ctx.save();
  ctx.globalAlpha = 0.55 + pulse * 0.18;
  px(ctx, 5, 29, 14, 1, glow);
  px(ctx, 7, 30, 10, 1, mist);
  px(ctx, 3 + (tick % 3 === 0 ? 1 : 0), 28, 3, 1, mist);
  px(ctx, 18 - (tick % 3 === 0 ? 1 : 0), 28, 3, 1, mist);
  ctx.restore();
}

// =========================================================================
// UNIFIED LINELESS CHARACTER RENDERER (5 DISTINCT LIFE STAGES!)
// =========================================================================

interface BodyLayout {
  headX: number;
  headY: number;
  headW: number;
  headH: number;
  torsoX: number;
  torsoY: number;
  torsoW: number;
  torsoH: number;
  skirtH: number;
  legH: number;
}

function getStageLayout(stage: NormalizedStage, isMeditating: boolean): BodyLayout {
  if (stage === 'infant') {
    // Ultra-cute chubby baby (~13 logical px tall)
    return {
      headX: 8,
      headY: isMeditating ? 19 : 18,
      headW: 8,
      headH: 7,
      torsoX: 9,
      torsoY: isMeditating ? 26 : 25,
      torsoW: 6,
      torsoH: 4,
      skirtH: 0,
      legH: isMeditating ? 1 : 2,
    };
  }
  if (stage === 'child') {
    // Iconic Way of Xian child (~18 logical px tall — matches ไป๋หรู!)
    return {
      headX: 7,
      headY: isMeditating ? 14 : 13,
      headW: 10,
      headH: 8,
      torsoX: 8,
      torsoY: isMeditating ? 22 : 21,
      torsoW: 8,
      torsoH: 5,
      skirtH: isMeditating ? 2 : 3,
      legH: isMeditating ? 1 : 2,
    };
  }
  if (stage === 'youth') {
    // Slender young scholar/disciple (~22 logical px tall)
    return {
      headX: 7,
      headY: isMeditating ? 11 : 9,
      headW: 10,
      headH: 8,
      torsoX: 8,
      torsoY: isMeditating ? 19 : 17,
      torsoW: 8,
      torsoH: 7,
      skirtH: isMeditating ? 3 : 4,
      legH: isMeditating ? 1 : 3,
    };
  }
  if (stage === 'elderly') {
    // Dignified senior (~24 logical px tall, slight sage poise)
    return {
      headX: 7,
      headY: isMeditating ? 10 : 8,
      headW: 10,
      headH: 8,
      torsoX: 7,
      torsoY: isMeditating ? 18 : 16,
      torsoW: 10,
      torsoH: 7,
      skirtH: isMeditating ? 3 : 5,
      legH: isMeditating ? 1 : 3,
    };
  }
  // Heroic noble adult (~25 logical px tall)
  return {
    headX: 7,
    headY: isMeditating ? 9 : 6,
    headW: 10,
    headH: 8,
    torsoX: 7,
    torsoY: isMeditating ? 17 : 14,
    torsoW: 10,
    torsoH: 8,
    skirtH: isMeditating ? 3 : 6,
    legH: isMeditating ? 1 : 3,
  };
}

function drawBackHairAndCloak(
  ctx: CanvasRenderingContext2D,
  res: ResolvedAppearance,
  L: BodyLayout,
  sway: number,
  hasBackSword: boolean
) {
  // Back Spirit Sword (diagonal behind shoulder)
  if (hasBackSword) {
    const blade =
      res.weaponKind === 'demon_blade'
        ? '#B3244A'
        : res.weaponKind === 'jade_sword'
          ? '#6CF0D6'
          : '#DCEAF4';
    const hilt = res.weaponKind === 'demon_blade' ? '#FF5A6E' : '#F5C443';
    px(ctx, 16, L.torsoY - 4, 2, 2, hilt);
    px(ctx, 15, L.torsoY - 2, 2, 2, '#A63A2B');
    px(ctx, 14, L.torsoY, 2, 2, hilt);
    px(ctx, 12, L.torsoY + 2, 2, 4, blade);
    px(ctx, 10, L.torsoY + 6, 2, 4, blade);
  }

  // Flowing Noble / Cultivator Cape (lineless 2-tone block)
  if (res.hasCape) {
    const capeBase = res.outfitId === 'royal' ? '#C82B2B' : res.primary.deepShadow;
    const capeEdge = res.outfitId === 'royal' ? '#F5C443' : res.accent.base;
    const capeH = L.torsoH + L.skirtH + 1;
    px(ctx, L.torsoX - 2 + sway, L.torsoY + 1, L.torsoW + 4, capeH, capeBase);
    px(ctx, L.torsoX - 2 + sway, L.torsoY + capeH, L.torsoW + 4, 1, capeEdge);
  }

  // Back Hair silhouette (clean color-blocked mass, NO black outline)
  if (res.stage === 'infant') {
    px(ctx, L.headX, L.headY - 1, L.headW, 4, res.hair.deepShadow);
    return;
  }

  const isLongHair =
    res.gender === 'female' ||
    res.hairBackId === 'back_long_flow' ||
    res.hairBackId === 'back_high_ponytail' ||
    res.hairBackId === 'back_twin_buns' ||
    res.hairBackId === 'back_twin_tails' ||
    res.isCultivator;

  if (res.stage === 'child') {
    if (res.gender === 'female') {
      // Iconic Way of Xian twin high buns + soft shoulder-length back hair
      px(ctx, L.headX - 1, L.headY + 1, L.headW + 2, L.headH + 1, res.hair.deepShadow);
      px(ctx, L.headX, L.headY + L.headH, L.headW, 2, res.hair.base);
    } else {
      px(ctx, L.headX - 1, L.headY, L.headW + 2, L.headH - 1, res.hair.deepShadow);
    }
    return;
  }

  // Youth / Adult / Elderly back hair
  if (isLongHair) {
    const hairLen =
      res.hairBackId === 'back_long_flow' || res.hairBackId === 'back_twin_tails' || res.gender === 'female'
        ? L.torsoH + 5
        : L.torsoH + 2;
    px(ctx, L.headX - 1, L.headY + 1, L.headW + 2, L.headH, res.hair.deepShadow);
    px(ctx, L.headX - 1 + sway, L.headY + L.headH, L.headW + 2, hairLen, res.hair.deepShadow);
    px(ctx, L.headX + sway, L.headY + L.headH, L.headW, Math.max(2, hairLen - 1), res.hair.base);
  } else {
    px(ctx, L.headX - 1, L.headY + 1, L.headW + 2, L.headH - 1, res.hair.deepShadow);
  }
}

function drawBodyAndAttire(
  ctx: CanvasRenderingContext2D,
  res: ResolvedAppearance,
  L: BodyLayout,
  pose: CharacterPose,
  animFrame: number,
  sway: number
) {
  const isWalking = pose === 'walk';
  const isMeditating = pose === 'meditate';
  const isSword = pose === 'sword';
  const isQinggong = pose === 'qinggong';

  // Walk cycle stride offsets (clean pixel steps!)
  const stride = isWalking
    ? animFrame === 0
      ? 1
      : animFrame === 2
        ? -1
        : 0
    : isQinggong
      ? 1
      : 0;
  const armSwing = isWalking
    ? animFrame === 0
      ? -1
      : animFrame === 2
        ? 1
        : 0
    : 0;

  const feetTopY = L.torsoY + L.torsoH + L.skirtH;

  // 1. LEGS & FOOTWEAR
  if (isMeditating) {
    // Cross-legged seated silhouette (adorable chunky lotus seat!)
    const seatY = L.torsoY + L.torsoH + L.skirtH - 1;
    px(ctx, L.torsoX - 2, seatY, L.torsoW + 4, 2, res.primary.shadow);
    px(ctx, L.torsoX - 1, seatY, L.torsoW + 2, 1, res.primary.base);
    // Little tucked boots
    px(ctx, L.torsoX - 1, seatY + 1, 2, 1, '#3B2D2A');
    px(ctx, L.torsoX + L.torsoW - 1, seatY + 1, 2, 1, '#3B2D2A');
  } else if (res.stage === 'infant') {
    // Stubby cute baby feet
    const leftLegY = feetTopY - (stride > 0 ? 1 : 0);
    const rightLegY = feetTopY - (stride < 0 ? 1 : 0);
    px(ctx, 9, leftLegY, 2, 2, res.skin.base);
    px(ctx, 13, rightLegY, 2, 2, res.skin.base);
    px(ctx, 9, leftLegY + 1, 2, 1, '#D95A4E');
    px(ctx, 13, rightLegY + 1, 2, 1, '#D95A4E');
  } else {
    // Crisp lineless trousers + cloth shoes / boots
    const shoeColor = res.outfitId === 'royal' ? '#6B2420' : '#3C2F2B';
    const shoeHi = res.outfitId === 'royal' ? '#F5C443' : '#5E4B44';
    const leftX = L.torsoX + 1 + (stride > 0 ? 1 : 0);
    const rightX = L.torsoX + L.torsoW - 3 + (stride < 0 ? -1 : 0);
    const leftY = feetTopY - (stride > 0 ? 1 : 0);
    const rightY = feetTopY - (stride < 0 ? 1 : 0);

    px(ctx, leftX, leftY, 2, L.legH, res.secondary.shadow);
    px(ctx, rightX, rightY, 2, L.legH, res.secondary.shadow);
    // Shoes
    px(ctx, leftX, leftY + L.legH - 1, 3, 1, shoeColor);
    px(ctx, leftX, leftY + L.legH - 1, 1, 1, shoeHi);
    px(ctx, rightX, rightY + L.legH - 1, 3, 1, shoeColor);
    px(ctx, rightX, rightY + L.legH - 1, 1, 1, shoeHi);
  }

  // 2. LOWER ROBE / SKIRT PANELS (Lineless color blocks)
  if (L.skirtH > 0 && !isMeditating) {
    const skirtY = L.torsoY + L.torsoH;
    // Inner light silk underskirt
    px(ctx, L.torsoX, skirtY, L.torsoW, L.skirtH, res.secondary.base);
    // Left & right flowing outer Hanfu panels
    const panelW = Math.max(2, Math.floor(L.torsoW / 3));
    px(ctx, L.torsoX - 1 + (stride > 0 ? 1 : 0), skirtY, panelW + 1, L.skirtH, res.primary.base);
    px(ctx, L.torsoX - 1 + (stride > 0 ? 1 : 0), skirtY, 1, L.skirtH, res.primary.highlight);
    px(
      ctx,
      L.torsoX + L.torsoW - panelW + (stride < 0 ? -1 : 0),
      skirtY,
      panelW + 1,
      L.skirtH,
      res.primary.shadow
    );
    // Bottom embroidered trim
    px(ctx, L.torsoX, skirtY + L.skirtH - 1, L.torsoW, 1, res.accent.base);
  }

  // 3. UPPER TUNIC / HANFU TORSO
  // Base torso block with left sunlit highlight & right shadow
  px(ctx, L.torsoX, L.torsoY, L.torsoW, L.torsoH, res.primary.base);
  px(ctx, L.torsoX, L.torsoY, 2, L.torsoH, res.primary.highlight);
  px(ctx, L.torsoX + L.torsoW - 2, L.torsoY, 2, L.torsoH, res.primary.shadow);

  // Elegant V-cross Hanfu collar (white/ivory inner + vibrant accent trim)
  const midX = L.torsoX + Math.floor(L.torsoW / 2);
  if (res.stage === 'infant') {
    // Adorable baby scalloped bib/collar
    px(ctx, midX - 2, L.torsoY, 4, 2, res.secondary.base);
    px(ctx, midX - 1, L.torsoY + 2, 2, 1, res.accent.base);
  } else {
    px(ctx, midX - 2, L.torsoY, 4, 2, res.secondary.base);
    px(ctx, midX - 1, L.torsoY + 1, 2, 2, res.secondary.highlight);
    // Diagonal lapel highlight
    px(ctx, midX - 2, L.torsoY + 1, 1, 2, res.accent.base);
    px(ctx, midX + 1, L.torsoY + 1, 1, 2, res.accent.base);
    px(ctx, midX, L.torsoY + 2, 1, 2, res.accent.base);
  }

  // Official rank chest badge (Mandarin Square / 补子) or Royal Dragon Emblem
  if (res.stage !== 'infant' && res.stage !== 'child') {
    if (res.officialRank > 0 || res.outfitId === 'royal') {
      px(ctx, midX - 1, L.torsoY + 2, 3, 2, res.accent.base);
      px(ctx, midX, L.torsoY + 2, 1, 1, '#FFF8D6');
    }
  }

  // Bright Gold / Contrasting Waist Sash + Hanging Jade Pendant
  const beltY = L.torsoY + L.torsoH - (res.stage === 'infant' ? 1 : 2);
  px(ctx, L.torsoX, beltY, L.torsoW, 1, res.sash.base);
  px(ctx, L.torsoX + 1, beltY, Math.max(2, L.torsoW - 3), 1, res.sash.highlight);
  if (res.stage !== 'infant') {
    // Center sash knot & tassel
    px(ctx, midX - 1, beltY, 2, 2, res.accent.highlight);
    if (!isMeditating && L.skirtH >= 2) {
      px(ctx, midX, beltY + 2, 1, 2, res.sash.base);
      if (res.isCultivator || res.outfitId === 'royal') {
        px(ctx, midX - 1, beltY + 2, 1, 1, '#4AF0C8'); // vibrant jade pendant
      }
    }
  }

  // 4. ARMS & WIDE HANFU SLEEVES
  const armH = res.stage === 'infant' ? 3 : res.stage === 'child' ? 4 : 5;
  if (isMeditating) {
    // Arms gracefully folded in meditation mudra over lap
    px(ctx, L.torsoX - 1, L.torsoY + 1, 2, armH - 1, res.primary.highlight);
    px(ctx, L.torsoX + L.torsoW - 1, L.torsoY + 1, 2, armH - 1, res.primary.shadow);
    px(ctx, midX - 2, L.torsoY + armH - 1, 4, 2, res.primary.base);
    px(ctx, midX - 1, L.torsoY + armH - 1, 2, 1, res.skin.base);
  } else if (isSword) {
    // Sword-fighting dynamic stance
    px(ctx, L.torsoX - 2, L.torsoY + 1, 2, armH, res.primary.highlight);
    px(ctx, L.torsoX - 2, L.torsoY + armH, 1, 1, res.skin.base);
    // Extended sword arm on right
    px(ctx, L.torsoX + L.torsoW, L.torsoY + 1, 3, 2, res.primary.base);
    px(ctx, L.torsoX + L.torsoW + 2, L.torsoY + 1, 1, 2, res.skin.base);
  } else {
    // Natural standing / walking sleeves
    const leftArmY = L.torsoY + 1 + armSwing;
    const rightArmY = L.torsoY + 1 - armSwing;
    px(ctx, L.torsoX - 2, leftArmY, 2, armH, res.primary.highlight);
    px(ctx, L.torsoX - 2, leftArmY + armH - 1, 2, 1, res.secondary.base); // cuff
    px(ctx, L.torsoX - 1, leftArmY + armH, 1, 1, res.skin.base); // hand

    px(ctx, L.torsoX + L.torsoW, rightArmY, 2, armH, res.primary.shadow);
    px(ctx, L.torsoX + L.torsoW, rightArmY + armH - 1, 2, 1, res.secondary.shadow); // cuff
    px(ctx, L.torsoX + L.torsoW, rightArmY + armH, 1, 1, res.skin.base); // hand
  }

  // Subtle sash wind sway for Qinggong / Sword Flight
  if ((isQinggong || pose === 'sword_flight') && res.stage !== 'infant') {
    px(ctx, L.torsoX - 3 + sway, beltY, 3, 1, res.sash.base);
    px(ctx, L.torsoX - 4 + sway, beltY + 1, 2, 1, res.sash.highlight);
  }
}

// =========================================================================
// HEAD, EXPRESSIVE SPARKLING EYES & CHARMING HAIRSTYLES (LINELESS!)
// =========================================================================

function drawHeadFaceAndHair(
  ctx: CanvasRenderingContext2D,
  res: ResolvedAppearance,
  L: BodyLayout,
  blinking: boolean,
  sway: number
) {
  const { headX, headY, headW, headH } = L;

  // 1. NECK (subtle warm skin shadow)
  if (res.stage !== 'infant') {
    px(ctx, headX + Math.floor(headW / 2) - 1, headY + headH - 1, 2, 2, res.skin.shadow);
  }

  // 2. HEAD SHAPE (Rounded pixel silhouette — zero black border!)
  // Top rounded row
  px(ctx, headX + 1, headY, headW - 2, 1, res.skin.highlight);
  // Main face block
  px(ctx, headX, headY + 1, headW, headH - 2, res.skin.base);
  // Subtle sunlit forehead & left cheek highlight
  px(ctx, headX + 1, headY + 1, headW - 3, 2, res.skin.highlight);
  // Soft warm right-cheek contour shadow
  px(ctx, headX + headW - 1, headY + 2, 1, headH - 3, res.skin.shadow);
  // Chin rounded row (soft or sharp by faceShapeId)
  const chinInset = res.faceShapeId === 'sharp' ? 2 : 1;
  px(ctx, headX + chinInset, headY + headH - 1, headW - chinInset * 2, 1, res.skin.shadow);
  // Little ears
  px(ctx, headX - 1, headY + 4, 1, 2, res.skin.shadow);
  px(ctx, headX + headW, headY + 4, 1, 2, res.skin.shadow);

  // 3. ROSY CHEEKS (super charming on infant/child/female, gentle on adult male)
  const cheekY = headY + headH - 3;
  if (res.stage === 'infant' || res.stage === 'child' || res.gender === 'female') {
    px(ctx, headX + 1, cheekY, 2, 1, res.blush);
    px(ctx, headX + headW - 3, cheekY, 2, 1, res.blush);
  } else {
    px(ctx, headX + 1, cheekY, 1, 1, res.skin.shadow);
    px(ctx, headX + headW - 2, cheekY, 1, 1, res.skin.shadow);
  }

  // 4. EYES & EXPRESSION (Crisp sparkling pixel eyes like Way of Xian!)
  const eyeY = res.stage === 'infant' ? headY + 3 : headY + 4;
  const leftEyeX = res.stage === 'infant' ? headX + 1 : headX + 2;
  const rightEyeX = res.stage === 'infant' ? headX + headW - 3 : headX + headW - 4;

  if (blinking) {
    px(ctx, leftEyeX, eyeY + 1, 2, 1, '#2D2838');
    px(ctx, rightEyeX, eyeY + 1, 2, 1, '#2D2838');
  } else if (res.stage === 'infant' || res.stage === 'child' || res.eyeShapeId === 'round') {
    // Big adorable glossy chibi eyes (2×2 with 1×1 crisp white highlight glint!)
    px(ctx, leftEyeX, eyeY, 2, 2, res.eyeDark);
    px(ctx, leftEyeX, eyeY + 1, 2, 1, res.eyeColor);
    px(ctx, leftEyeX, eyeY, 1, 1, '#FFFFFF');

    px(ctx, rightEyeX, eyeY, 2, 2, res.eyeDark);
    px(ctx, rightEyeX, eyeY + 1, 2, 1, res.eyeColor);
    px(ctx, rightEyeX, eyeY, 1, 1, '#FFFFFF');
  } else if (res.eyeShapeId === 'sharp' || res.eyeShapeId === 'mystic') {
    // Noble narrow expressive eyes
    px(ctx, leftEyeX, eyeY + 1, 2, 1, res.eyeDark);
    px(ctx, leftEyeX, eyeY, 1, 1, res.eyeColor);
    px(ctx, leftEyeX + 1, eyeY, 1, 1, '#FFFFFF');

    px(ctx, rightEyeX, eyeY + 1, 2, 1, res.eyeDark);
    px(ctx, rightEyeX + 1, eyeY, 1, 1, res.eyeColor);
    px(ctx, rightEyeX, eyeY, 1, 1, '#FFFFFF');
  } else {
    // Gentle classic eyes
    px(ctx, leftEyeX, eyeY, 2, 2, res.eyeColor);
    px(ctx, leftEyeX, eyeY, 1, 1, '#FFFFFF');
    px(ctx, rightEyeX, eyeY, 2, 2, res.eyeColor);
    px(ctx, rightEyeX, eyeY, 1, 1, '#FFFFFF');
  }

  // Tiny cheerful mouth
  const mouthX = headX + Math.floor(headW / 2) - 1;
  const mouthY = headY + headH - 2;
  if (res.stage === 'infant' || res.stage === 'child') {
    px(ctx, mouthX, mouthY, 2, 1, '#DF7A74');
  } else if (res.gender === 'female') {
    px(ctx, mouthX, mouthY, 2, 1, '#E06C78');
  } else {
    px(ctx, mouthX, mouthY, 2, 1, res.skin.deepShadow);
  }

  // Dignified flowing white beard for elderly men
  if (res.stage === 'elderly' && res.gender === 'male') {
    px(ctx, headX + 3, headY + headH - 2, 4, 2, '#EEF3F8');
    px(ctx, headX + 4, headY + headH, 2, 4, '#DCE4EF');
    px(ctx, headX + 4, headY + headH, 1, 3, '#FFFFFF');
  }

  // 5. FRONT HAIR, BANGS & STAGE-DISTINCT SILHOUETTES (Lineless 3-tone!)
  if (res.stage === 'infant') {
    // Cute baby fringe + single playful top hair tuft with gold/red tie!
    px(ctx, headX + 1, headY - 1, headW - 2, 2, res.hair.base);
    px(ctx, headX + 2, headY - 1, 3, 1, res.hair.highlight);
    px(ctx, headX + 3, headY - 3, 2, 2, res.hair.base);
    px(ctx, headX + 3, headY - 2, 2, 1, '#F5C443'); // gold ribbon tie
    return;
  }

  // Hair crown dome
  px(ctx, headX, headY - 1, headW, 3, res.hair.base);
  px(ctx, headX + 1, headY - 2, headW - 2, 1, res.hair.base);
  // Crisp glossy pixel highlight band across hair crown (Way of Xian signature!)
  px(ctx, headX + 2, headY - 1, headW - 4, 1, res.hair.highlight);

  // Side hair locks framing cheeks
  const sideLen = res.gender === 'female' ? headH - 1 : 4;
  px(ctx, headX - 1, headY + 1, 2, sideLen, res.hair.base);
  px(ctx, headX - 1, headY + 2, 1, Math.max(1, sideLen - 2), res.hair.highlight);
  px(ctx, headX + headW - 1, headY + 1, 2, sideLen, res.hair.shadow);

  // Bangs variation
  if (res.hairFrontId === 'front_parted') {
    px(ctx, headX + 1, headY + 1, 3, 2, res.hair.base);
    px(ctx, headX + headW - 4, headY + 1, 3, 2, res.hair.base);
  } else if (res.hairFrontId === 'front_swept' || res.hairFrontId === 'front_wispy') {
    px(ctx, headX + 1, headY + 1, 5, 2, res.hair.base);
    px(ctx, headX + 2, headY + 1, 2, 1, res.hair.highlight);
    px(ctx, headX + headW - 3, headY + 1, 2, 2, res.hair.base);
  } else if (res.hairFrontId === 'front_spiky') {
    px(ctx, headX + 1, headY, headW - 2, 1, res.hair.highlight);
    px(ctx, headX + 2, headY + 1, 2, 2, res.hair.base);
    px(ctx, headX + 6, headY + 1, 2, 2, res.hair.base);
  } else {
    // Full cute bangs (Way of Xian default)
    px(ctx, headX + 1, headY + 1, headW - 2, 2, res.hair.base);
    px(ctx, headX + 2, headY + 1, 2, 1, res.hair.highlight);
    px(ctx, headX + 5, headY + 2, 1, 1, res.skin.base); // cute center gap
  }

  // Stage & Gender Top Hair Ornaments (Twin Buns / Topknot / Silver Chignon)
  if (res.stage === 'child') {
    if (res.gender === 'female' || res.hairBackId === 'back_twin_buns') {
      // Adorable twin buns (双丫髻) with coral-red & gold ribbons — exact ไป๋หรู silhouette!
      px(ctx, headX - 2, headY - 3, 3, 3, res.hair.base);
      px(ctx, headX - 1, headY - 3, 1, 1, res.hair.highlight);
      px(ctx, headX, headY - 1, 1, 1, '#F04E4E'); // coral ribbon
      px(ctx, headX + headW - 1, headY - 3, 3, 3, res.hair.base);
      px(ctx, headX + headW, headY - 3, 1, 1, res.hair.highlight);
      px(ctx, headX + headW - 1, headY - 1, 1, 1, '#F04E4E');
    } else {
      // Charming boy topknot with bright gold/crimson ribbon tails
      px(ctx, headX + 3, headY - 4, 4, 2, res.hair.base);
      px(ctx, headX + 4, headY - 4, 2, 1, res.hair.highlight);
      px(ctx, headX + 3, headY - 2, 4, 1, res.accent.base);
      px(ctx, headX + 7 + sway, headY - 2, 2, 1, '#E84A4A');
    }
  } else {
    // Youth / Adult / Elderly topknot or twin buns
    if (res.hairBackId === 'back_twin_buns') {
      px(ctx, headX - 1, headY - 4, 3, 3, res.hair.base);
      px(ctx, headX, headY - 4, 1, 1, res.hair.highlight);
      px(ctx, headX + headW - 2, headY - 4, 3, 3, res.hair.base);
      px(ctx, headX + headW - 1, headY - 4, 1, 1, res.hair.highlight);
      px(ctx, headX, headY - 2, 1, 1, res.accent.base);
      px(ctx, headX + headW - 1, headY - 2, 1, 1, res.accent.base);
    } else if (res.gender === 'female') {
      // Elegant chignon bun + hairpin
      px(ctx, headX + 3, headY - 4, 4, 3, res.hair.base);
      px(ctx, headX + 4, headY - 4, 2, 1, res.hair.highlight);
      px(ctx, headX + 2, headY - 3, 6, 1, res.accent.base);
      px(ctx, headX + 1, headY - 3, 1, 1, '#FF6B7A'); // flower bead
    } else {
      // Noble scholar/cultivator topknot (发髻)
      px(ctx, headX + 3, headY - 4, 4, 2, res.hair.base);
      px(ctx, headX + 4, headY - 4, 2, 1, res.hair.highlight);
      px(ctx, headX + 3, headY - 2, 4, 1, res.accent.base);
    }
  }
}

// =========================================================================
// HEADGEAR, WEAPONS & ELDERLY WALKING CANE (LINELESS VIBRANT PIXEL ART)
// =========================================================================

function drawHeadgearAndProps(
  ctx: CanvasRenderingContext2D,
  res: ResolvedAppearance,
  L: BodyLayout,
  pose: CharacterPose,
  animFrame: number,
  tick: number
) {
  const { headX, headY, headW } = L;

  // 1. HEADGEAR (Youth/Adult/Elderly)
  if (res.headgearId === 'straw_hat') {
    px(ctx, headX - 3, headY - 1, headW + 6, 2, '#E2B456');
    px(ctx, headX - 2, headY - 1, headW + 4, 1, '#F7D47A');
    px(ctx, headX + 1, headY - 3, headW - 2, 2, '#CFA042');
    px(ctx, headX + 2, headY - 3, headW - 4, 1, '#F7D47A');
  } else if (res.headgearId === 'hairpin') {
    px(ctx, headX + 1, headY - 3, headW - 2, 1, '#4AF0C8');
    px(ctx, headX, headY - 3, 1, 1, '#FFF4B8');
  } else if (res.headgearId === 'ribbon') {
    px(ctx, headX + 2, headY - 3, headW - 4, 1, '#F05A5A');
    px(ctx, headX + headW - 2, headY - 2, 2, 2, '#F05A5A');
  } else if (res.headgearId === 'gold_circlet') {
    px(ctx, headX + 2, headY - 3, headW - 4, 2, '#F5C443');
    px(ctx, headX + 4, headY - 4, 2, 2, '#FFF3B0');
    px(ctx, headX + 4, headY - 3, 2, 1, '#E83C4A');
  } else if (res.headgearId === 'guan') {
    px(ctx, headX + 2, headY - 5, headW - 4, 3, '#2D3752');
    px(ctx, headX + 3, headY - 5, headW - 6, 1, '#4F5F8A');
    px(ctx, headX + 2, headY - 2, headW - 4, 1, '#F5C443');
  } else if (res.headgearId === 'official_hat') {
    // Classic winged Mandarin official hat (乌纱帽)
    px(ctx, headX + 2, headY - 5, headW - 4, 4, '#2A2F42');
    px(ctx, headX + 3, headY - 5, headW - 6, 1, '#4B5475');
    px(ctx, headX - 3, headY - 3, 5, 1, '#2A2F42');
    px(ctx, headX + headW - 2, headY - 3, 5, 1, '#2A2F42');
    px(ctx, headX + 4, headY - 3, 2, 1, '#F5C443');
  } else if (res.headgearId === 'royal_crown') {
    // Imperial Golden Dragon/Phoenix Crown
    px(ctx, headX + 1, headY - 5, headW - 2, 3, '#F2B824');
    px(ctx, headX + 2, headY - 6, headW - 4, 1, '#FFE882');
    px(ctx, headX, headY - 5, headW, 1, '#FFF2B2');
    px(ctx, headX + 4, headY - 4, 2, 1, '#E63535'); // ruby centerpiece
    // Hanging pearl tassels
    px(ctx, headX + 1, headY - 2, 1, 2, '#FFF6D6');
    px(ctx, headX + headW - 2, headY - 2, 1, 2, '#FFF6D6');
  }

  // 2. ELDERLY WALKING CANE (when standing/walking)
  if (res.stage === 'elderly' && pose !== 'meditate' && pose !== 'sword' && pose !== 'sword_flight') {
    const caneX = L.torsoX + L.torsoW + 1;
    const caneTop = L.torsoY + 3;
    const caneH = 31 - caneTop;
    px(ctx, caneX, caneTop, 1, caneH, '#9B6532');
    px(ctx, caneX, caneTop, 2, 1, '#E0A854');
  }

  // 3. SWORD PRACTICE SLASH & HELD BLADE
  if (pose === 'sword') {
    const blade =
      res.weaponKind === 'demon_blade'
        ? '#FF526E'
        : res.weaponKind === 'jade_sword'
          ? '#6EF5DC'
          : '#E8F7FF';
    const sx = L.torsoX + L.torsoW + 2;
    const sy = L.torsoY + 1;
    if (animFrame === 0) {
      px(ctx, sx, sy - 6, 1, 7, blade);
      px(ctx, sx - 1, sy, 3, 1, '#F5C443');
    } else if (animFrame === 1) {
      px(ctx, sx, sy, 7, 1, blade);
      px(ctx, sx, sy - 1, 1, 3, '#F5C443');
      // Vibrant pixel slash arc
      ctx.save();
      ctx.globalAlpha = 0.85;
      px(ctx, sx + 3, sy - 4, 4, 1, '#FFF6C8');
      px(ctx, sx + 5, sy - 3, 3, 2, blade);
      px(ctx, sx + 4, sy + 1, 3, 1, blade);
      ctx.restore();
    } else {
      px(ctx, sx, sy + 1, 6, 1, blade);
      px(ctx, sx, sy, 1, 3, '#F5C443');
      ctx.save();
      ctx.globalAlpha = 0.65;
      px(ctx, sx + 4, sy - 1, 3, 3, '#FFF8D6');
      ctx.restore();
    }
  }

  // Subtle royal/immortal sparkle near crown
  if (res.headgearId === 'royal_crown' && tick % 24 < 12) {
    px(ctx, headX + 4, headY - 7, 1, 1, '#FFF8CC');
  }
}

// =========================================================================
// MAIN PUBLIC ENTRY POINT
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
  const isMeditating = pose === 'meditate';
  const isAirborne = pose === 'qinggong' || pose === 'sword_flight';

  // Gentle organic breathing / walk bounce (in logical pixels)
  const walkBob = pose === 'walk' && (animFrame === 1 || animFrame === 3) ? -1 : 0;
  const breathBob =
    pose === 'idle' || isMeditating
      ? Math.sin(tick * 0.08) > 0.72
        ? -0.5
        : 0
      : 0;
  const floatOffset = pose === 'sword_flight' ? -3 + Math.round(Math.sin(tick * 0.1) * 1) : 0;
  const sway = Math.sin(tick * 0.09) > 0.45 ? 1 : Math.sin(tick * 0.09) < -0.45 ? -1 : 0;
  const blinking = !isSleeping && !isMeditating && tick % 135 >= 130;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(opts.centerX - 24 * scale), Math.round(opts.feetY - 62 * scale));
  ctx.scale(scale, scale);

  // Layer 0: Shadow, Meditation Golden Sparkles, Qi Aura
  drawGroundShadowAndAura(ctx, res, opts, tick, isAirborne, isMeditating, isSleeping);

  // Use uploaded 6-class x 6-pose Male Infant sprite sheet
  if (
    opts.useMaleAdultSpriteSheet === true &&
    res.gender === 'male' &&
    res.stage === 'infant'
  ) {
    ctx.save();
    if (!isSleeping) {
      ctx.translate(0, Math.round((walkBob + breathBob) * 2));
    }
    const drawn = drawMaleInfantSpriteCharacter(ctx, {
      pose,
      facing,
      tick,
      animFrame,
      outfitId: res.outfitId,
      royalRole: res.royalRole,
      officialRank: res.officialRank,
      isCultivator: res.isCultivator,
      cultivationPath: res.cultivationPath,
      bareBody: opts.infantBareBody,
      actualAge: opts.actualAge,
      adultEyeIndex: opts.appearance?.adultEyeIndex ?? 0,
      adultBrowIndex: opts.appearance?.adultBrowIndex ?? 0,
      adultMouthIndex: opts.appearance?.adultMouthIndex ?? 0,
    });
    ctx.restore();
    if (drawn) {
      ctx.restore();
      return;
    }
  }

  // Use uploaded Male Adult & Male Elderly sprite sheets for the main character
  // (and IMMEDIATELY for any male who ascends to the throne as Emperor!)
  if (
    opts.useMaleAdultSpriteSheet === true &&
    res.gender === 'male' &&
    (res.stage === 'adult' || res.stage === 'elderly' || res.royalRole === 'emperor')
  ) {
    ctx.save();
    if (!isSleeping) {
      ctx.translate(0, Math.round((walkBob + breathBob + floatOffset) * 2));
    }
    const drawn = drawMaleAdultSpriteCharacter(ctx, {
      stage: res.stage === 'elderly' ? 'elderly' : 'adult',
      pose,
      facing,
      tick,
      animFrame,
      royalRole: res.royalRole,
      lifestyleId: res.lifestyleId,
      outfitId: res.outfitId,
      outfitPrimaryColor: res.primary.base,
      outfitSecondaryColor: res.secondary.base,
      isCultivator: res.isCultivator,
      cultivationPath: res.cultivationPath,
      officialRank: res.officialRank,
      adultEyeIndex: opts.appearance?.adultEyeIndex ?? 0,
      adultBrowIndex: opts.appearance?.adultBrowIndex ?? 0,
      adultMouthIndex: opts.appearance?.adultMouthIndex ?? 0,
      adultHairIndex: opts.appearance?.adultHairIndex ?? 1,
      forceWhiteHair: res.forceWhiteHair,
      flyMode: opts.flyMode,
    });
    ctx.restore();
    if (drawn) {
      ctx.restore();
      return;
    }
  }

  // Mirror horizontally if facing left (around anchor center x = 24*2 = 48)
  if (!isSleeping && facing === 'left') {
    ctx.translate(48, 0);
    ctx.scale(-1, 1);
  }

  if (isSleeping) {
    drawSleepingCharacter(ctx, res, tick);
    ctx.restore();
    return;
  }

  // Apply gentle vertical bob
  ctx.translate(0, Math.round((walkBob + breathBob + floatOffset) * 2));

  if (pose === 'sword_flight' || pose === 'qinggong') {
    drawImmortalLevitationAura(ctx, res, tick);
  }

  const layout = getStageLayout(res.stage, isMeditating);
  const hasBackSword =
    res.isCultivator &&
    pose !== 'sword' &&
    pose !== 'sword_flight' &&
    pose !== 'meditate' &&
    res.stage !== 'infant' &&
    res.stage !== 'child';

  drawBackHairAndCloak(ctx, res, layout, sway, hasBackSword);
  drawBodyAndAttire(ctx, res, layout, pose, animFrame, sway);
  drawHeadFaceAndHair(ctx, res, layout, blinking, sway);
  drawHeadgearAndProps(ctx, res, layout, pose, animFrame, tick);

  ctx.restore();
}

/** Convenience helper to build options from a live GameState (5 distinct life stages!) */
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
  const ageStage: AgeStage =
    visualAge <= 2
      ? 'infant'
      : visualAge <= 8
        ? 'child'
        : visualAge <= 15
          ? 'youth'
          : (visualAge >= 55 || nearDeath) &&
              (!isImmortalFrozen || (st.lockedAppearanceAge !== null && st.lockedAppearanceAge >= 55))
            ? 'elderly'
            : 'adult';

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
