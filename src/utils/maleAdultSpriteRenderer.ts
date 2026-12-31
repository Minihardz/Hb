import { CharacterPose, HairBackId, HeadgearId, LifestyleId, RoyalRole } from '../types/game';
import {
  ADULT_BROWS_SPRITE_SRC,
  ADULT_EYES_SPRITE_SRC,
  ADULT_FLY_HAIR_SPRITE_SRC,
  ADULT_HAIR_SPRITE_SRC,
  ADULT_MOUTHS_SPRITE_SRC,
  ADULT_STD_HAIR_BLUE_SPRITE_SRC,
  ADULT_STD_HAIR_RED_SPRITE_SRC,
  ADULT_STD_HAIR_SPRITE_SRC,
  ADULT_STD_HAIR_WHITE_SPRITE_SRC,
  EMPEROR_BOOTS_SPRITE_SRC,
  EMPEROR_CROWN_SPRITE_SRC,
  EMPEROR_FLY_BOOTS_SPRITE_SRC,
  EMPEROR_FLY_CROWN_SPRITE_SRC,
  EMPEROR_FLY_OUTFIT_SPRITE_SRC,
  EMPEROR_OUTFIT_SPRITE_SRC,
  MALE_ADULT_BODY_SPRITE_SRC,
  MALE_ADULT_FLY_BODY_SPRITE_SRC,
  MALE_ELDERLY_BODY_SPRITE_SRC,
  MALE_ELDERLY_FLY_BODY_SPRITE_SRC,
  MALE_INFANT_SPRITE_SRC,
  ROYAL_PRINCE_BOOTS_SPRITE_SRC,
  ROYAL_PRINCE_FLY_BOOTS_SPRITE_SRC,
  ROYAL_PRINCE_FLY_OUTFIT_SPRITE_SRC,
  ROYAL_PRINCE_OUTFIT_SPRITE_SRC,
  getPreloadedImage,
  preloadSingleImage,
} from './assetPreloader';

export {
  MALE_INFANT_SPRITE_SRC,
  MALE_ADULT_BODY_SPRITE_SRC,
  MALE_ELDERLY_BODY_SPRITE_SRC,
  MALE_ADULT_FLY_BODY_SPRITE_SRC,
  MALE_ELDERLY_FLY_BODY_SPRITE_SRC,
  ROYAL_PRINCE_OUTFIT_SPRITE_SRC,
  ROYAL_PRINCE_BOOTS_SPRITE_SRC,
  ROYAL_PRINCE_FLY_OUTFIT_SPRITE_SRC,
  ROYAL_PRINCE_FLY_BOOTS_SPRITE_SRC,
  EMPEROR_OUTFIT_SPRITE_SRC,
  EMPEROR_CROWN_SPRITE_SRC,
  EMPEROR_BOOTS_SPRITE_SRC,
  EMPEROR_FLY_OUTFIT_SPRITE_SRC,
  EMPEROR_FLY_BOOTS_SPRITE_SRC,
  EMPEROR_FLY_CROWN_SPRITE_SRC,
  ADULT_EYES_SPRITE_SRC,
  ADULT_BROWS_SPRITE_SRC,
  ADULT_MOUTHS_SPRITE_SRC,
  ADULT_STD_HAIR_SPRITE_SRC,
  ADULT_STD_HAIR_RED_SPRITE_SRC,
  ADULT_STD_HAIR_BLUE_SPRITE_SRC,
  ADULT_STD_HAIR_WHITE_SPRITE_SRC,
  ADULT_FLY_HAIR_SPRITE_SRC,
  ADULT_HAIR_SPRITE_SRC,
};

export type FaceDirection = 'front' | 'left' | 'right';
export type ChibiBodyStage = 'child' | 'youth' | 'adult' | 'middle_aged' | 'elderly';

export interface MaleAdultSpriteDrawInput {
  stage: ChibiBodyStage;
  gender?: 'male' | 'female';
  pose: CharacterPose;
  facing: 'left' | 'right';
  tick: number;
  animFrame: number;
  royalRole?: RoyalRole;
  lifestyleId?: LifestyleId;
  outfitId?: string;
  outfitPrimaryColor?: string;
  outfitSecondaryColor?: string;
  hairBackId?: HairBackId;
  headgearId?: HeadgearId;
  hairColorHex?: string;
  isCultivator?: boolean;
  cultivationPath?: 'orthodox' | 'demonic';
  realmTier?: number;
  officialRank?: number;
  bareBody?: boolean;
  adultEyeIndex?: number;
  adultBrowIndex?: number;
  adultMouthIndex?: number;
  adultHairIndex?: number;
  /** Automatically overrides hair color to silver-white when elderly or near end of lifespan */
  forceWhiteHair?: boolean;
  /** 'hover' = front upright levitation (Row 0), 'directional' = native fly-left/right (Row 1/2) */
  flyMode?: 'hover' | 'directional';
  /** Physics wind sway (-1.4..1.4) for ribbons, hair, capes & tassels */
  windSway?: number;
  /** Physics wave phase for secondary cloth/ribbon flutter */
  ribbonWave?: number;
  /** Eye blink factor (0 = open, 1 = closed) */
  blinkAmount?: number;
}

interface CrownCropBox {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Optional relative placement override when using Row 0 crown on Row 4 study frames */
  overrideDx?: number;
  overrideDy?: number;
}

interface SpriteFrameMeta {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Head horizontal center relative to sx */
  headCx: number;
  /** Head top Y relative to sy */
  headTopY: number;
  /** Bottom foot Y relative to sy */
  footY: number;
  /** Native head facing direction in the source sprite sheet */
  faceDir: FaceDirection;
  /** Exact 1:1 Emperor Mianliu Crown crop from the 864x1152 crown sheet */
  crown: CrownCropBox;
  /** Exact 1:1 Immortal Long Hair crop from the 864x1152 standard hair sheet */
  hair: { sx: number; sy: number; sw: number; sh: number };
}

/**
 * Pixel-exact unified 5-row frame table shared 1:1 across all uploaded 864x1152 sheets:
 * - Male Adult blank base body (srgba WebP)
 * - Male Elderly base body with white beard & wrinkles (srgba WebP)
 * - Royal Prince Navy-Gold Hanfu Robe (white-keyed JPEG, prince exclusive)
 * - Emperor Golden Dragon Robe (srgba WebP, emperor exclusive)
 * - Emperor Golden Mianliu Crown (srgba WebP, emperor exclusive)
 * - Immortal Long Hair standard 5-row sheet (srgba WebP)
 *
 * Strictly NO procedural face, hair, headgear, cape, or clothes are drawn on top!
 */
const ROW_0_IDLE_WALK: SpriteFrameMeta[] = [
  {
    sx: 32, sy: 47, sw: 90, sh: 166, headCx: 45, headTopY: 2, footY: 163, faceDir: 'front',
    crown: { sx: 28, sy: 24, sw: 97, sh: 132 },
    hair: { sx: 23, sy: 30, sw: 107, sh: 142 },
  },
  {
    sx: 165, sy: 47, sw: 100, sh: 166, headCx: 54, headTopY: 2, footY: 163, faceDir: 'right',
    crown: { sx: 164, sy: 25, sw: 116, sh: 132 },
    hair: { sx: 156, sy: 30, sw: 111, sh: 147 },
  },
  {
    sx: 314, sy: 47, sw: 88, sh: 166, headCx: 46, headTopY: 2, footY: 163, faceDir: 'right',
    crown: { sx: 304, sy: 25, sw: 117, sh: 132 },
    hair: { sx: 300, sy: 31, sw: 107, sh: 143 },
  },
  {
    sx: 460, sy: 47, sw: 82, sh: 166, headCx: 42, headTopY: 2, footY: 163, faceDir: 'right',
    crown: { sx: 446, sy: 24, sw: 117, sh: 133 },
    hair: { sx: 441, sy: 31, sw: 108, sh: 145 },
  },
  {
    sx: 591, sy: 47, sw: 100, sh: 166, headCx: 54, headTopY: 2, footY: 163, faceDir: 'right',
    crown: { sx: 589, sy: 24, sw: 116, sh: 133 },
    hair: { sx: 582, sy: 30, sw: 110, sh: 147 },
  },
  {
    sx: 731, sy: 47, sw: 104, sh: 166, headCx: 56, headTopY: 2, footY: 163, faceDir: 'right',
    crown: { sx: 731, sy: 25, sw: 116, sh: 132 },
    hair: { sx: 722, sy: 31, sw: 112, sh: 146 },
  },
];

const ROW_1_FLY: SpriteFrameMeta[] = [
  {
    sx: 65, sy: 262, sw: 110, sh: 183, headCx: 58, headTopY: 2, footY: 180, faceDir: 'front',
    crown: { sx: 53, sy: 240, sw: 132, sh: 133 },
    hair: { sx: 74, sy: 246, sw: 118, sh: 147 },
  },
  {
    sx: 266, sy: 262, sw: 122, sh: 189, headCx: 61, headTopY: 2, footY: 186, faceDir: 'front',
    crown: { sx: 261, sy: 238, sw: 132, sh: 130 },
    hair: { sx: 258, sy: 246, sw: 119, sh: 147 },
  },
  {
    sx: 475, sy: 262, sw: 123, sh: 189, headCx: 61, headTopY: 2, footY: 186, faceDir: 'front',
    crown: { sx: 468, sy: 238, sw: 135, sh: 130 },
    hair: { sx: 473, sy: 246, sw: 124, sh: 147 },
  },
  {
    sx: 676, sy: 266, sw: 134, sh: 182, headCx: 66, headTopY: 2, footY: 179, faceDir: 'front',
    crown: { sx: 672, sy: 242, sw: 140, sh: 125 },
    hair: { sx: 681, sy: 249, sw: 120, sh: 142 },
  },
];

const ROW_2_MEDITATE: SpriteFrameMeta[] = [
  {
    sx: 56, sy: 516, sw: 136, sh: 159, headCx: 69, headTopY: 2, footY: 156, faceDir: 'front',
    crown: { sx: 75, sy: 493, sw: 99, sh: 133 },
    hair: { sx: 70, sy: 500, sw: 109, sh: 129 },
  },
  {
    sx: 260, sy: 516, sw: 136, sh: 159, headCx: 68, headTopY: 2, footY: 156, faceDir: 'front',
    crown: { sx: 278, sy: 493, sw: 99, sh: 133 },
    hair: { sx: 273, sy: 500, sw: 108, sh: 129 },
  },
  {
    sx: 467, sy: 516, sw: 136, sh: 159, headCx: 69, headTopY: 2, footY: 156, faceDir: 'front',
    crown: { sx: 485, sy: 493, sw: 100, sh: 133 },
    hair: { sx: 481, sy: 500, sw: 109, sh: 130 },
  },
  {
    sx: 672, sy: 516, sw: 135, sh: 159, headCx: 67, headTopY: 2, footY: 156, faceDir: 'front',
    crown: { sx: 689, sy: 493, sw: 99, sh: 133 },
    hair: { sx: 684, sy: 500, sw: 109, sh: 130 },
  },
];

// Row 3 (Combat / Sword Practice): Frames 0-1 turn 3/4 LEFT (ear on right), Frames 2-4 turn 3/4 RIGHT (ear on left)
const ROW_3_COMBAT: SpriteFrameMeta[] = [
  {
    sx: 33, sy: 736, sw: 123, sh: 167, headCx: 70, headTopY: 2, footY: 164, faceDir: 'left',
    crown: { sx: 43, sy: 714, sw: 117, sh: 132 },
    hair: { sx: 56, sy: 720, sw: 123, sh: 142 },
  },
  {
    sx: 211, sy: 736, sw: 105, sh: 167, headCx: 59, headTopY: 2, footY: 164, faceDir: 'left',
    crown: { sx: 210, sy: 714, sw: 117, sh: 133 },
    hair: { sx: 223, sy: 720, sw: 110, sh: 143 },
  },
  {
    sx: 368, sy: 744, sw: 99, sh: 159, headCx: 58, headTopY: 2, footY: 156, faceDir: 'right',
    crown: { sx: 371, sy: 724, sw: 116, sh: 128 },
    hair: { sx: 359, sy: 729, sw: 114, sh: 138 },
  },
  {
    sx: 536, sy: 740, sw: 103, sh: 163, headCx: 51, headTopY: 2, footY: 160, faceDir: 'right',
    crown: { sx: 530, sy: 719, sw: 117, sh: 132 },
    hair: { sx: 508, sy: 724, sw: 125, sh: 139 },
  },
  {
    sx: 707, sy: 740, sw: 98, sh: 163, headCx: 47, headTopY: 2, footY: 160, faceDir: 'right',
    crown: { sx: 697, sy: 719, sw: 117, sh: 132 },
    hair: { sx: 680, sy: 724, sw: 121, sh: 139 },
  },
];

// Row 4 (Reading a book): F0 front, F1 turns 3/4 LEFT (ear on right), F2 turns 3/4 RIGHT (ear on left), F3 seated right
const ROW_4_STUDY: SpriteFrameMeta[] = [
  {
    sx: 60, sy: 957, sw: 88, sh: 173, headCx: 45, headTopY: 2, footY: 170, faceDir: 'front',
    crown: { sx: 28, sy: 24, sw: 97, sh: 132, overrideDx: 45 - 48, overrideDy: -23 },
    hair: { sx: 58, sy: 941, sw: 101, sh: 145 },
  },
  {
    sx: 195, sy: 964, sw: 92, sh: 166, headCx: 49, headTopY: 2, footY: 163, faceDir: 'left',
    crown: { sx: 28, sy: 24, sw: 97, sh: 132, overrideDx: 49 - 48, overrideDy: -23 },
    hair: { sx: 197, sy: 948, sw: 101, sh: 145 },
  },
  {
    sx: 332, sy: 964, sw: 95, sh: 166, headCx: 43, headTopY: 2, footY: 163, faceDir: 'right',
    crown: { sx: 28, sy: 24, sw: 97, sh: 132, overrideDx: 43 - 48, overrideDy: -23 },
    hair: { sx: 320, sy: 948, sw: 102, sh: 145 },
  },
  {
    sx: 472, sy: 980, sw: 110, sh: 151, headCx: 56, headTopY: 2, footY: 148, faceDir: 'right',
    crown: { sx: 28, sy: 24, sw: 97, sh: 132, overrideDx: 56 - 48, overrideDy: -23 },
    hair: { sx: 469, sy: 965, sw: 105, sh: 143 },
  },
];

const ALL_FRAMES: SpriteFrameMeta[] = [
  ...ROW_0_IDLE_WALK,
  ...ROW_1_FLY,
  ...ROW_2_MEDITATE,
  ...ROW_3_COMBAT,
  ...ROW_4_STUDY,
];

// Exact Y offsets for the 6 color rows in the NEW ADULT_EYES_SPRITE_SRC (864x1152 srgba WebP)
// Columns per row: Front (sx:25, sw:236), 3/4 Left (sx:325, sw:208), 3/4 Right (sx:617, sw:209), sh: 67
const ADULT_EYE_ROW_Y = [67, 258, 451, 643, 835, 1026] as const;
// Exact Y offsets for the 8 color rows in ADULT_BROWS_SPRITE_SRC (1024x1024 srgba WebP)
const ADULT_BROW_ROW_Y = [54, 182, 310, 438, 566, 694, 822, 950] as const;

// Exact 3-angle crop boxes for the 6 expression rows in ADULT_MOUTHS_SPRITE_SRC (864x1152 srgba WebP)
const ADULT_MOUTH_ROWS: readonly {
  sy: number;
  sh: number;
  front: { sx: number; sw: number };
  left: { sx: number; sw: number };
  right: { sx: number; sw: number };
}[] = [
  { sy: 106, sh: 32, front: { sx: 108, sw: 72 }, left: { sx: 386, sw: 68 }, right: { sx: 698, sw: 68 } },
  { sy: 298, sh: 34, front: { sx: 104, sw: 80 }, left: { sx: 382, sw: 76 }, right: { sx: 694, sw: 76 } },
  { sy: 482, sh: 48, front: { sx: 108, sw: 72 }, left: { sx: 386, sw: 68 }, right: { sx: 698, sw: 68 } },
  { sy: 684, sh: 32, front: { sx: 108, sw: 72 }, left: { sx: 386, sw: 68 }, right: { sx: 698, sw: 68 } },
  { sy: 864, sh: 52, front: { sx: 120, sw: 48 }, left: { sx: 396, sw: 42 }, right: { sx: 714, sw: 42 } },
  { sy: 1058, sh: 44, front: { sx: 108, sw: 80 }, left: { sx: 386, sw: 80 }, right: { sx: 684, sw: 80 } },
];

// Measured 288x288 cell metadata for the NEW 3-row x 4-col Flying sprite sheets (1152x864 srgba WebP)
interface FlyFrameMeta {
  headCx: number;
  headTopY: number;
  footY: number;
  bodyMidX: number;
  crownAnchorX: number;
  crownAnchorY: number;
}

const FLY_CELL_SIZE = 288;
const FLY_CROWN_SCALE = 0.66;

const FLY_FRAMES: readonly (readonly FlyFrameMeta[])[] = [
  // Row 0: Front hover with cyan wind rings
  [
    { headCx: 143, headTopY: 44, footY: 256, bodyMidX: 143, crownAnchorX: 144, crownAnchorY: 101 },
    { headCx: 142, headTopY: 41, footY: 248, bodyMidX: 143, crownAnchorX: 144, crownAnchorY: 101 },
    { headCx: 143, headTopY: 41, footY: 254, bodyMidX: 143, crownAnchorX: 144, crownAnchorY: 101 },
    { headCx: 143, headTopY: 45, footY: 256, bodyMidX: 143, crownAnchorX: 144, crownAnchorY: 101 },
  ],
  // Row 1: Flying Left (native left-facing angled art)
  [
    { headCx: 106, headTopY: 50, footY: 244, bodyMidX: 132, crownAnchorX: 122, crownAnchorY: 94 },
    { headCx: 106, headTopY: 50, footY: 239, bodyMidX: 132, crownAnchorX: 122, crownAnchorY: 94 },
    { headCx: 106, headTopY: 50, footY: 238, bodyMidX: 132, crownAnchorX: 122, crownAnchorY: 94 },
    { headCx: 106, headTopY: 50, footY: 240, bodyMidX: 132, crownAnchorX: 122, crownAnchorY: 94 },
  ],
  // Row 2: Flying Right (native right-facing angled art)
  [
    { headCx: 181, headTopY: 50, footY: 243, bodyMidX: 156, crownAnchorX: 166, crownAnchorY: 94 },
    { headCx: 181, headTopY: 49, footY: 239, bodyMidX: 156, crownAnchorX: 166, crownAnchorY: 94 },
    { headCx: 181, headTopY: 50, footY: 239, bodyMidX: 156, crownAnchorX: 166, crownAnchorY: 94 },
    { headCx: 180, headTopY: 49, footY: 244, bodyMidX: 156, crownAnchorX: 166, crownAnchorY: 94 },
  ],
];

interface LoadedAdultSpriteBundle {
  maleInfant: HTMLImageElement | null;
  adultBody: HTMLImageElement | null;
  elderlyBody: HTMLImageElement | null;
  adultFlyBody: HTMLImageElement | null;
  elderlyFlyBody: HTMLImageElement | null;
  princeOutfitCanvas: HTMLCanvasElement | null;
  princeBoots: HTMLImageElement | null;
  princeFlyOutfit: HTMLImageElement | null;
  princeFlyBoots: HTMLImageElement | null;
  emperorOutfit: HTMLImageElement | null;
  emperorCrown: HTMLImageElement | null;
  emperorBoots: HTMLImageElement | null;
  emperorFlyOutfit: HTMLImageElement | null;
  emperorFlyBoots: HTMLImageElement | null;
  emperorFlyCrown: HTMLImageElement | null;
  adultEyes: HTMLImageElement | null;
  adultBrows: HTMLImageElement | null;
  adultMouths: HTMLImageElement | null;
  adultStdHair: HTMLImageElement | null;
  adultStdHairRed: HTMLImageElement | null;
  adultStdHairBlue: HTMLImageElement | null;
  adultStdHairWhite: HTMLImageElement | null;
  adultFlyHair: HTMLImageElement | null;
  adultFlyHairRedCanvas: HTMLCanvasElement | null;
  adultFlyHairBlueCanvas: HTMLCanvasElement | null;
  adultFlyHairWhiteCanvas: HTMLCanvasElement | null;
  elderlyBeardCanvas: HTMLCanvasElement | null;
  elderlyFlyBeardCanvas: HTMLCanvasElement | null;
  loading: boolean;
  ready: boolean;
}

const bundle: LoadedAdultSpriteBundle = {
  maleInfant: null,
  adultBody: null,
  elderlyBody: null,
  adultFlyBody: null,
  elderlyFlyBody: null,
  princeOutfitCanvas: null,
  princeBoots: null,
  princeFlyOutfit: null,
  princeFlyBoots: null,
  emperorOutfit: null,
  emperorCrown: null,
  emperorBoots: null,
  emperorFlyOutfit: null,
  emperorFlyBoots: null,
  emperorFlyCrown: null,
  adultEyes: null,
  adultBrows: null,
  adultMouths: null,
  adultStdHair: null,
  adultStdHairRed: null,
  adultStdHairBlue: null,
  adultStdHairWhite: null,
  adultFlyHair: null,
  adultFlyHairRedCanvas: null,
  adultFlyHairBlueCanvas: null,
  adultFlyHairWhiteCanvas: null,
  elderlyBeardCanvas: null,
  elderlyFlyBeardCanvas: null,
  loading: false,
  ready: false,
};

const readyListeners = new Set<() => void>();

/**
 * Keys the white JPEG background + enclosed white sleeve/hand cutouts out of
 * the Royal Prince Navy-Gold Hanfu sprite sheet while keeping the open book
 * cream pages 100% intact.
 */
function buildTransparentPrinceOutfitCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || img.naturalWidth === 0) return null;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, w, h);
  } catch {
    return null;
  }

  const data = imgData.data;
  const total = w * h;
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isOuterWhite = (idx: number) => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return r >= 228 && g >= 228 && b >= 228 && max - min <= 22;
  };

  for (let x = 0; x < w; x++) {
    if (isOuterWhite(x)) {
      bgMask[x] = 1;
      queue[tail++] = x;
    }
    const bi = (h - 1) * w + x;
    if (isOuterWhite(bi) && !bgMask[bi]) {
      bgMask[bi] = 1;
      queue[tail++] = bi;
    }
  }
  for (let y = 0; y < h; y++) {
    const li = y * w;
    if (isOuterWhite(li) && !bgMask[li]) {
      bgMask[li] = 1;
      queue[tail++] = li;
    }
    const ri = y * w + (w - 1);
    if (isOuterWhite(ri) && !bgMask[ri]) {
      bgMask[ri] = 1;
      queue[tail++] = ri;
    }
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) {
      const n = idx - 1;
      if (!bgMask[n] && isOuterWhite(n)) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (x < w - 1) {
      const n = idx + 1;
      if (!bgMask[n] && isOuterWhite(n)) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y > 0) {
      const n = idx - w;
      if (!bgMask[n] && isOuterWhite(n)) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y < h - 1) {
      const n = idx + w;
      if (!bgMask[n] && isOuterWhite(n)) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // Clear small enclosed pure-white sleeve/hand cutouts (Row 0 F3, Row 1 F0, Row 4 F0-F3)
  const visited = new Uint8Array(total);
  const compPixels = new Int32Array(1024);
  const isPureWhiteHole = (idx: number) => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return r >= 238 && g >= 238 && b >= 238 && max - min <= 14;
  };

  for (let i = 0; i < total; i++) {
    if (bgMask[i] || visited[i] || !isPureWhiteHole(i)) continue;
    let ch = 0;
    let ct = 0;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    visited[i] = 1;
    queue[ct++] = i;
    while (ch < ct) {
      const idx = queue[ch++];
      if (ct <= 1024) compPixels[ch - 1] = idx;
      const p = idx * 4;
      sumR += data[p];
      sumG += data[p + 1];
      sumB += data[p + 2];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) {
        const n = idx - 1;
        if (!bgMask[n] && !visited[n] && isPureWhiteHole(n)) {
          visited[n] = 1;
          queue[ct++] = n;
        }
      }
      if (x < w - 1) {
        const n = idx + 1;
        if (!bgMask[n] && !visited[n] && isPureWhiteHole(n)) {
          visited[n] = 1;
          queue[ct++] = n;
        }
      }
      if (y > 0) {
        const n = idx - w;
        if (!bgMask[n] && !visited[n] && isPureWhiteHole(n)) {
          visited[n] = 1;
          queue[ct++] = n;
        }
      }
      if (y < h - 1) {
        const n = idx + w;
        if (!bgMask[n] && !visited[n] && isPureWhiteHole(n)) {
          visited[n] = 1;
          queue[ct++] = n;
        }
      }
    }
    const avgLum = (sumR + sumG + sumB) / (3 * ct);
    if (ct >= 10 && ct <= 240 && avgLum >= 244) {
      for (let k = 0; k < ct; k++) {
        bgMask[compPixels[k]] = 1;
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (bgMask[idx]) continue;
      if (!bgMask[idx - 1] && !bgMask[idx + 1] && !bgMask[idx - w] && !bgMask[idx + w]) continue;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const lum = (r + g + b) / 3;
      if (lum > 205 && max - min < 28) {
        data[p + 3] = 0;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Extracts only the flowing white/silver beard from the elderly sprite sheet
 * so it drapes cleanly IN FRONT of the Prince or Emperor robe collar.
 */
function buildElderlyBeardOverlayCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || img.naturalWidth === 0) return null;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sctx = srcCanvas.getContext('2d');
  if (!sctx) return null;
  sctx.drawImage(img, 0, 0);

  let srcData: ImageData;
  try {
    srcData = sctx.getImageData(0, 0, w, h);
  } catch {
    return null;
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const octx = outCanvas.getContext('2d');
  if (!octx) return null;
  const outImg = octx.createImageData(w, h);
  const sd = srcData.data;
  const od = outImg.data;

  for (const frame of ALL_FRAMES) {
    const yStart = Math.max(0, frame.sy + frame.headTopY + 62);
    const yEnd = Math.min(h - 1, frame.sy + frame.headTopY + 114);
    const xStart = Math.max(0, frame.sx + frame.headCx - 24);
    const xEnd = Math.min(w - 1, frame.sx + frame.headCx + 24);

    for (let y = yStart; y <= yEnd; y++) {
      for (let x = xStart; x <= xEnd; x++) {
        const p = (y * w + x) * 4;
        const a = sd[p + 3];
        if (a < 150) continue;
        const r = sd[p];
        const g = sd[p + 1];
        const b = sd[p + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const isBeardSilver = r >= 158 && g >= 155 && b >= 155 && r - b <= 24 && max - min <= 34;
        let nearSilver = false;
        if (!isBeardSilver && y > yStart + 2 && r < 165 && g < 130 && b < 130) {
          const up = ((y - 2) * w + x) * 4;
          if (sd[up + 3] > 180 && sd[up] >= 175 && sd[up + 2] >= 170 && sd[up] - sd[up + 2] <= 22) {
            nearSilver = true;
          }
        }
        if (isBeardSilver || nearSilver) {
          od[p] = r;
          od[p + 1] = g;
          od[p + 2] = b;
          od[p + 3] = a;
        }
      }
    }
  }

  octx.putImageData(outImg, 0, 0);
  return outCanvas;
}

/**
 * Extracts only the flowing white/silver beard from the elderly NEW FLY sprite sheet
 * so it drapes cleanly IN FRONT of the Prince or Emperor flying robe collar.
 */
function buildElderlyFlyBeardOverlayCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || img.naturalWidth === 0) return null;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sctx = srcCanvas.getContext('2d');
  if (!sctx) return null;
  sctx.drawImage(img, 0, 0);

  let srcData: ImageData;
  try {
    srcData = sctx.getImageData(0, 0, w, h);
  } catch {
    return null;
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const octx = outCanvas.getContext('2d');
  if (!octx) return null;
  const outImg = octx.createImageData(w, h);
  const sd = srcData.data;
  const od = outImg.data;

  for (let r = 0; r < FLY_FRAMES.length; r++) {
    for (let c = 0; c < FLY_FRAMES[r].length; c++) {
      const f = FLY_FRAMES[r][c];
      const ox = c * FLY_CELL_SIZE;
      const oy = r * FLY_CELL_SIZE;
      const yStart = Math.max(0, oy + f.headTopY + 62);
      const yEnd = Math.min(h - 1, oy + f.headTopY + 118);
      const xStart = Math.max(0, ox + f.headCx - 26);
      const xEnd = Math.min(w - 1, ox + f.headCx + 26);

      for (let y = yStart; y <= yEnd; y++) {
        for (let x = xStart; x <= xEnd; x++) {
          const p = (y * w + x) * 4;
          const a = sd[p + 3];
          if (a < 150) continue;
          const R = sd[p];
          const G = sd[p + 1];
          const B = sd[p + 2];
          const max = Math.max(R, G, B);
          const min = Math.min(R, G, B);
          // Silver beard (neutral bright gray/white — excludes cyan wind aura where B >> R)
          const isBeardSilver =
            R >= 158 && G >= 155 && B >= 155 && Math.abs(R - B) <= 22 && max - min <= 30;
          let nearSilver = false;
          if (!isBeardSilver && y > yStart + 2 && R < 165 && G < 130 && B < 130) {
            const up = ((y - 2) * w + x) * 4;
            if (
              sd[up + 3] > 180 &&
              sd[up] >= 175 &&
              sd[up + 2] >= 170 &&
              Math.abs(sd[up] - sd[up + 2]) <= 20
            ) {
              nearSilver = true;
            }
          }
          if (isBeardSilver || nearSilver) {
            od[p] = R;
            od[p + 1] = G;
            od[p + 2] = B;
            od[p + 3] = a;
          }
        }
      }
    }
  }

  octx.putImageData(outImg, 0, 0);
  return outCanvas;
}

const FLY_HAIR_LUM_STOPS = [15, 28, 44, 62, 77, 97, 115] as const;

const FLY_HAIR_PALETTES: Record<'red' | 'blue' | 'white', readonly [number, number, number][]> = {
  red: [
    [67, 5, 12],
    [92, 12, 24],
    [130, 24, 35],
    [177, 42, 51],
    [201, 61, 67],
    [223, 91, 91],
    [233, 105, 104],
  ],
  blue: [
    [7, 44, 83],
    [9, 65, 110],
    [22, 108, 155],
    [48, 157, 204],
    [80, 183, 224],
    [129, 211, 241],
    [148, 220, 245],
  ],
  white: [
    [101, 107, 121],
    [129, 136, 153],
    [170, 176, 191],
    [209, 217, 228],
    [222, 228, 237],
    [233, 239, 245],
    [236, 241, 247],
  ],
};

function buildRecoloredFlyHairCanvas(
  srcImg: HTMLImageElement,
  variant: 'red' | 'blue' | 'white'
): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || !srcImg.complete || srcImg.naturalWidth <= 0) {
    return null;
  }
  const w = srcImg.naturalWidth;
  const h = srcImg.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const cctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!cctx) return null;
  cctx.drawImage(srcImg, 0, 0);

  const imgData = cctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const stops = FLY_HAIR_PALETTES[variant];

  // Build 256-entry RGB lookup table matched 1:1 to the uploaded Red/Blue/White hair palettes
  const lutR = new Uint8Array(256);
  const lutG = new Uint8Array(256);
  const lutB = new Uint8Array(256);
  for (let lum = 0; lum < 256; lum++) {
    if (lum <= FLY_HAIR_LUM_STOPS[0]) {
      lutR[lum] = stops[0][0];
      lutG[lum] = stops[0][1];
      lutB[lum] = stops[0][2];
    } else if (lum >= FLY_HAIR_LUM_STOPS[FLY_HAIR_LUM_STOPS.length - 1]) {
      const last = stops[stops.length - 1];
      lutR[lum] = last[0];
      lutG[lum] = last[1];
      lutB[lum] = last[2];
    } else {
      let idx = 0;
      while (idx < FLY_HAIR_LUM_STOPS.length - 2 && lum > FLY_HAIR_LUM_STOPS[idx + 1]) {
        idx++;
      }
      const l0 = FLY_HAIR_LUM_STOPS[idx];
      const l1 = FLY_HAIR_LUM_STOPS[idx + 1];
      const t = (lum - l0) / Math.max(1, l1 - l0);
      const c0 = stops[idx];
      const c1 = stops[idx + 1];
      lutR[lum] = Math.round(c0[0] + (c1[0] - c0[0]) * t);
      lutG[lum] = Math.round(c0[1] + (c1[1] - c0[1]) * t);
      lutB[lum] = Math.round(c0[2] + (c1[2] - c0[2]) * t);
    }
  }

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const lum = Math.min(255, Math.max(0, Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])));
    d[i] = lutR[lum];
    d[i + 1] = lutG[lum];
    d[i + 2] = lutB[lum];
  }

  cctx.putImageData(imgData, 0, 0);
  return canvas;
}

function resolveEffectiveAdultHairIndex(input: MaleAdultSpriteDrawInput): number {
  const raw = input.adultHairIndex ?? 1;
  if (raw <= 0) return 0;
  // Elderly or near-death characters automatically turn silver-white
  if (input.stage === 'elderly' || input.forceWhiteHair) {
    return 4;
  }
  return Math.min(4, Math.max(1, Math.floor(raw)));
}

function getStdHairImage(hairIndex: number): HTMLImageElement | null {
  let candidate: HTMLImageElement | null = null;
  if (hairIndex === 2) candidate = bundle.adultStdHairRed;
  else if (hairIndex === 3) candidate = bundle.adultStdHairBlue;
  else if (hairIndex === 4) candidate = bundle.adultStdHairWhite;
  else candidate = bundle.adultStdHair;

  if (candidate && candidate.complete && candidate.naturalWidth > 0) {
    return candidate;
  }
  if (bundle.adultStdHair && bundle.adultStdHair.complete && bundle.adultStdHair.naturalWidth > 0) {
    return bundle.adultStdHair;
  }
  return null;
}

function getFlyHairSource(hairIndex: number): HTMLImageElement | HTMLCanvasElement | null {
  const base = bundle.adultFlyHair;
  if (!base || !base.complete || base.naturalWidth <= 0) return null;
  if (hairIndex === 2) {
    if (!bundle.adultFlyHairRedCanvas) {
      bundle.adultFlyHairRedCanvas = buildRecoloredFlyHairCanvas(base, 'red');
    }
    return bundle.adultFlyHairRedCanvas || base;
  }
  if (hairIndex === 3) {
    if (!bundle.adultFlyHairBlueCanvas) {
      bundle.adultFlyHairBlueCanvas = buildRecoloredFlyHairCanvas(base, 'blue');
    }
    return bundle.adultFlyHairBlueCanvas || base;
  }
  if (hairIndex === 4) {
    if (!bundle.adultFlyHairWhiteCanvas) {
      bundle.adultFlyHairWhiteCanvas = buildRecoloredFlyHairCanvas(base, 'white');
    }
    return bundle.adultFlyHairWhiteCanvas || base;
  }
  return base;
}

const tintedOutfitCache = new Map<string, HTMLCanvasElement>();
const MAX_TINTED_OUTFIT_CACHE = 96;

function parseHexToRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = (hex || '').replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  } else if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return fallback;
}

function resolveAdultRobePalette(input: MaleAdultSpriteDrawInput): {
  primaryHex: string;
  secondaryHex: string;
} {
  if (input.outfitPrimaryColor && /^#[0-9a-fA-F]{3,6}$/.test(input.outfitPrimaryColor)) {
    return {
      primaryHex: input.outfitPrimaryColor,
      secondaryHex:
        input.outfitSecondaryColor && /^#[0-9a-fA-F]{3,6}$/.test(input.outfitSecondaryColor)
          ? input.outfitSecondaryColor
          : '#E8DFC8',
    };
  }
  if (input.outfitId === 'scholar') return { primaryHex: '#3B6E8C', secondaryHex: '#F2EFE6' };
  if (input.outfitId === 'merchant') return { primaryHex: '#8F5B22', secondaryHex: '#F7D774' };
  if (input.outfitId === 'swordsman') return { primaryHex: '#244A5E', secondaryHex: '#E6D6B8' };
  if (input.outfitId === 'celestial') return { primaryHex: '#DCE6F2', secondaryHex: '#EAB308' };
  if (input.outfitId === 'noble_elder') return { primaryHex: '#4B3A5E', secondaryHex: '#E8CFA0' };
  if (input.cultivationPath === 'demonic' || input.outfitId === 'demonic') {
    return { primaryHex: '#7A1C33', secondaryHex: '#F43F5E' };
  }
  if ((input.officialRank ?? 0) > 0 || input.outfitId === 'official') {
    return { primaryHex: '#1E3A6E', secondaryHex: '#EAB308' };
  }
  if (input.isCultivator || input.outfitId === 'cultivator') {
    return { primaryHex: '#257D6D', secondaryHex: '#EBF5F0' };
  }
  if (input.gender === 'female') {
    return { primaryHex: '#B84A6A', secondaryHex: '#FDE2E8' };
  }
  return { primaryHex: '#8E6B47', secondaryHex: '#E6D9BE' };
}

/**
 * Recolors the 1:1 pose-matched Hanfu robe sheet cleanly to match any character's
 * chosen primary & secondary robe colors while preserving dark outlines, jade pendants,
 * and the Row 4 open book pages.
 */
function getRecoloredAdultOutfitSource(
  src: HTMLCanvasElement | HTMLImageElement,
  primaryHex: string,
  secondaryHex: string,
  prefix: 'std' | 'fly' | 'boots' | 'fly_boots'
): HTMLCanvasElement | HTMLImageElement {
  if (typeof document === 'undefined') return src;
  const w = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
  const h = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  if (w <= 0 || h <= 0) return src;

  const key = `${prefix}:${primaryHex.toLowerCase()}:${secondaryHex.toLowerCase()}`;
  const cached = tintedOutfitCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const cctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!cctx) return src;
  cctx.drawImage(src, 0, 0);

  let imgData: ImageData;
  try {
    imgData = cctx.getImageData(0, 0, w, h);
  } catch {
    return src;
  }

  const [pr, pg, pb] = parseHexToRgb(primaryHex, [44, 107, 89]);
  const [sr, sg, sb] = parseHexToRgb(secondaryHex, [232, 223, 200]);
  const d = imgData.data;

  // Row 4 (study/book reading) sits near the bottom ~22% of the standard sheet
  const bookRowTopY = prefix === 'std' ? Math.floor(h * 0.80) : h;

  for (let y = 0; y < h; y++) {
    const inBookRow = y >= bookRowTopY;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = d[i + 3];
      if (a < 20) continue;

      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      // Preserve crisp dark pixel-art ink outlines
      if (lum < 0.14) continue;

      // Preserve the brown/cream open book in Row 4 (warm brownish/cream pixels)
      if (inBookRow && r >= g && g >= b && r - b >= 18 && b < 175 && r > 95) {
        continue;
      }

      // Blue/navy cloth pixels -> map smoothly to primary robe color
      if (b >= r + 10 && b >= g - 4) {
        const shade = Math.max(0.28, Math.min(1.38, lum * 2.15));
        d[i] = Math.max(0, Math.min(255, Math.round(pr * shade)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round(pg * shade)));
        d[i + 2] = Math.max(0, Math.min(255, Math.round(pb * shade)));
      } else if (r > b + 28 && r > 110 && g < 180) {
        // Crimson belt / trim accents -> blend toward secondary trim color
        const shade = Math.max(0.45, Math.min(1.2, lum * 1.65));
        d[i] = Math.max(0, Math.min(255, Math.round((sr * 0.72 + r * 0.28) * shade)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round((sg * 0.72 + g * 0.28) * shade)));
        d[i + 2] = Math.max(0, Math.min(255, Math.round((sb * 0.72 + b * 0.28) * shade)));
      }
    }
  }

  cctx.putImageData(imgData, 0, 0);
  if (tintedOutfitCache.size >= MAX_TINTED_OUTFIT_CACHE) {
    const firstKey = tintedOutfitCache.keys().next().value;
    if (firstKey) tintedOutfitCache.delete(firstKey);
  }
  tintedOutfitCache.set(key, canvas);
  return canvas;
}

let lastRetryAt = 0;

function hydrateFromPreloadedCache(): boolean {
  if (bundle.ready) return true;
  const infantImg = getPreloadedImage(MALE_INFANT_SPRITE_SRC);
  const adultImg = getPreloadedImage(MALE_ADULT_BODY_SPRITE_SRC);
  const elderlyImg = getPreloadedImage(MALE_ELDERLY_BODY_SPRITE_SRC);
  const adultFlyImg = getPreloadedImage(MALE_ADULT_FLY_BODY_SPRITE_SRC);
  const elderlyFlyImg = getPreloadedImage(MALE_ELDERLY_FLY_BODY_SPRITE_SRC);
  const princeImg = getPreloadedImage(ROYAL_PRINCE_OUTFIT_SPRITE_SRC);
  const princeBootsImg = getPreloadedImage(ROYAL_PRINCE_BOOTS_SPRITE_SRC);
  const princeFlyOutfitImg = getPreloadedImage(ROYAL_PRINCE_FLY_OUTFIT_SPRITE_SRC);
  const princeFlyBootsImg = getPreloadedImage(ROYAL_PRINCE_FLY_BOOTS_SPRITE_SRC);
  const emperorOutfitImg = getPreloadedImage(EMPEROR_OUTFIT_SPRITE_SRC);
  const emperorCrownImg = getPreloadedImage(EMPEROR_CROWN_SPRITE_SRC);
  const emperorBootsImg = getPreloadedImage(EMPEROR_BOOTS_SPRITE_SRC);
  const emperorFlyOutfitImg = getPreloadedImage(EMPEROR_FLY_OUTFIT_SPRITE_SRC);
  const emperorFlyBootsImg = getPreloadedImage(EMPEROR_FLY_BOOTS_SPRITE_SRC);
  const emperorFlyCrownImg = getPreloadedImage(EMPEROR_FLY_CROWN_SPRITE_SRC);
  const adultEyesImg = getPreloadedImage(ADULT_EYES_SPRITE_SRC);
  const adultBrowsImg = getPreloadedImage(ADULT_BROWS_SPRITE_SRC);
  const adultMouthsImg = getPreloadedImage(ADULT_MOUTHS_SPRITE_SRC);
  const adultStdHairImg = getPreloadedImage(ADULT_STD_HAIR_SPRITE_SRC);
  const adultStdHairRedImg = getPreloadedImage(ADULT_STD_HAIR_RED_SPRITE_SRC);
  const adultStdHairBlueImg = getPreloadedImage(ADULT_STD_HAIR_BLUE_SPRITE_SRC);
  const adultStdHairWhiteImg = getPreloadedImage(ADULT_STD_HAIR_WHITE_SPRITE_SRC);
  const adultFlyHairImg = getPreloadedImage(ADULT_FLY_HAIR_SPRITE_SRC);

  if (infantImg) bundle.maleInfant = infantImg;
  if (adultImg) bundle.adultBody = adultImg;
  if (elderlyImg) {
    bundle.elderlyBody = elderlyImg;
    if (!bundle.elderlyBeardCanvas) {
      bundle.elderlyBeardCanvas = buildElderlyBeardOverlayCanvas(elderlyImg);
    }
  }
  if (adultFlyImg) bundle.adultFlyBody = adultFlyImg;
  if (elderlyFlyImg) {
    bundle.elderlyFlyBody = elderlyFlyImg;
    if (!bundle.elderlyFlyBeardCanvas) {
      bundle.elderlyFlyBeardCanvas = buildElderlyFlyBeardOverlayCanvas(elderlyFlyImg);
    }
  }
  if (princeImg && !bundle.princeOutfitCanvas) {
    bundle.princeOutfitCanvas = buildTransparentPrinceOutfitCanvas(princeImg);
  }
  if (princeBootsImg) bundle.princeBoots = princeBootsImg;
  if (princeFlyOutfitImg) bundle.princeFlyOutfit = princeFlyOutfitImg;
  if (princeFlyBootsImg) bundle.princeFlyBoots = princeFlyBootsImg;
  if (emperorOutfitImg) bundle.emperorOutfit = emperorOutfitImg;
  if (emperorCrownImg) bundle.emperorCrown = emperorCrownImg;
  if (emperorBootsImg) bundle.emperorBoots = emperorBootsImg;
  if (emperorFlyOutfitImg) bundle.emperorFlyOutfit = emperorFlyOutfitImg;
  if (emperorFlyBootsImg) bundle.emperorFlyBoots = emperorFlyBootsImg;
  if (emperorFlyCrownImg) bundle.emperorFlyCrown = emperorFlyCrownImg;
  if (adultEyesImg) bundle.adultEyes = adultEyesImg;
  if (adultBrowsImg) bundle.adultBrows = adultBrowsImg;
  if (adultMouthsImg) bundle.adultMouths = adultMouthsImg;
  if (adultStdHairImg) bundle.adultStdHair = adultStdHairImg;
  if (adultStdHairRedImg) bundle.adultStdHairRed = adultStdHairRedImg;
  if (adultStdHairBlueImg) bundle.adultStdHairBlue = adultStdHairBlueImg;
  if (adultStdHairWhiteImg) bundle.adultStdHairWhite = adultStdHairWhiteImg;
  if (adultFlyHairImg) bundle.adultFlyHair = adultFlyHairImg;

  bundle.ready = Boolean(
    bundle.maleInfant &&
      bundle.adultBody &&
      bundle.elderlyBody &&
      bundle.adultFlyBody &&
      bundle.elderlyFlyBody &&
      bundle.princeOutfitCanvas &&
      bundle.princeBoots &&
      bundle.princeFlyOutfit &&
      bundle.princeFlyBoots &&
      bundle.emperorOutfit &&
      bundle.emperorCrown &&
      bundle.emperorBoots &&
      bundle.emperorFlyOutfit &&
      bundle.emperorFlyBoots &&
      bundle.emperorFlyCrown &&
      bundle.adultEyes &&
      bundle.adultBrows &&
      bundle.adultMouths &&
      bundle.adultStdHair &&
      bundle.adultStdHairRed &&
      bundle.adultStdHairBlue &&
      bundle.adultStdHairWhite &&
      bundle.adultFlyHair
  );
  return bundle.ready;
}

export function areMaleAdultSpritesReady(): boolean {
  if (bundle.ready) return true;
  return hydrateFromPreloadedCache();
}

export function ensureMaleAdultSpritesLoaded(onReady?: () => void): void {
  if (onReady) readyListeners.add(onReady);
  if (areMaleAdultSpritesReady()) {
    if (onReady) {
      onReady();
      readyListeners.delete(onReady);
    }
    return;
  }
  if (bundle.loading || typeof Image === 'undefined') return;
  const now = Date.now();
  if (lastRetryAt > 0 && now - lastRetryAt < 2500) return;
  lastRetryAt = now;
  bundle.loading = true;

  const flushListeners = () => {
    readyListeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // Ignore callback errors
      }
    });
    if (bundle.ready) {
      readyListeners.clear();
    }
  };

  Promise.all([
    bundle.maleInfant ? Promise.resolve(bundle.maleInfant) : preloadSingleImage(MALE_INFANT_SPRITE_SRC),
    bundle.adultBody ? Promise.resolve(bundle.adultBody) : preloadSingleImage(MALE_ADULT_BODY_SPRITE_SRC),
    bundle.elderlyBody ? Promise.resolve(bundle.elderlyBody) : preloadSingleImage(MALE_ELDERLY_BODY_SPRITE_SRC),
    bundle.adultFlyBody ? Promise.resolve(bundle.adultFlyBody) : preloadSingleImage(MALE_ADULT_FLY_BODY_SPRITE_SRC),
    bundle.elderlyFlyBody ? Promise.resolve(bundle.elderlyFlyBody) : preloadSingleImage(MALE_ELDERLY_FLY_BODY_SPRITE_SRC),
    bundle.princeOutfitCanvas ? Promise.resolve(null) : preloadSingleImage(ROYAL_PRINCE_OUTFIT_SPRITE_SRC),
    bundle.princeBoots ? Promise.resolve(bundle.princeBoots) : preloadSingleImage(ROYAL_PRINCE_BOOTS_SPRITE_SRC),
    bundle.princeFlyOutfit ? Promise.resolve(bundle.princeFlyOutfit) : preloadSingleImage(ROYAL_PRINCE_FLY_OUTFIT_SPRITE_SRC),
    bundle.princeFlyBoots ? Promise.resolve(bundle.princeFlyBoots) : preloadSingleImage(ROYAL_PRINCE_FLY_BOOTS_SPRITE_SRC),
    bundle.emperorOutfit ? Promise.resolve(bundle.emperorOutfit) : preloadSingleImage(EMPEROR_OUTFIT_SPRITE_SRC),
    bundle.emperorCrown ? Promise.resolve(bundle.emperorCrown) : preloadSingleImage(EMPEROR_CROWN_SPRITE_SRC),
    bundle.emperorBoots ? Promise.resolve(bundle.emperorBoots) : preloadSingleImage(EMPEROR_BOOTS_SPRITE_SRC),
    bundle.emperorFlyOutfit ? Promise.resolve(bundle.emperorFlyOutfit) : preloadSingleImage(EMPEROR_FLY_OUTFIT_SPRITE_SRC),
    bundle.emperorFlyBoots ? Promise.resolve(bundle.emperorFlyBoots) : preloadSingleImage(EMPEROR_FLY_BOOTS_SPRITE_SRC),
    bundle.emperorFlyCrown ? Promise.resolve(bundle.emperorFlyCrown) : preloadSingleImage(EMPEROR_FLY_CROWN_SPRITE_SRC),
    bundle.adultEyes ? Promise.resolve(bundle.adultEyes) : preloadSingleImage(ADULT_EYES_SPRITE_SRC),
    bundle.adultBrows ? Promise.resolve(bundle.adultBrows) : preloadSingleImage(ADULT_BROWS_SPRITE_SRC),
    bundle.adultMouths ? Promise.resolve(bundle.adultMouths) : preloadSingleImage(ADULT_MOUTHS_SPRITE_SRC),
    bundle.adultStdHair ? Promise.resolve(bundle.adultStdHair) : preloadSingleImage(ADULT_STD_HAIR_SPRITE_SRC),
    bundle.adultStdHairRed ? Promise.resolve(bundle.adultStdHairRed) : preloadSingleImage(ADULT_STD_HAIR_RED_SPRITE_SRC),
    bundle.adultStdHairBlue ? Promise.resolve(bundle.adultStdHairBlue) : preloadSingleImage(ADULT_STD_HAIR_BLUE_SPRITE_SRC),
    bundle.adultStdHairWhite ? Promise.resolve(bundle.adultStdHairWhite) : preloadSingleImage(ADULT_STD_HAIR_WHITE_SPRITE_SRC),
    bundle.adultFlyHair ? Promise.resolve(bundle.adultFlyHair) : preloadSingleImage(ADULT_FLY_HAIR_SPRITE_SRC),
  ])
    .then(
      ([
        infantImg,
        adultImg,
        elderlyImg,
        adultFlyImg,
        elderlyFlyImg,
        princeImg,
        princeBootsImg,
        princeFlyOutfitImg,
        princeFlyBootsImg,
        emperorOutfitImg,
        emperorCrownImg,
        emperorBootsImg,
        emperorFlyOutfitImg,
        emperorFlyBootsImg,
        emperorFlyCrownImg,
        adultEyesImg,
        adultBrowsImg,
        adultMouthsImg,
        adultStdHairImg,
        adultStdHairRedImg,
        adultStdHairBlueImg,
        adultStdHairWhiteImg,
        adultFlyHairImg,
      ]) => {
        if (infantImg) bundle.maleInfant = infantImg;
        if (adultImg) bundle.adultBody = adultImg;
        if (elderlyImg) {
          bundle.elderlyBody = elderlyImg;
          if (!bundle.elderlyBeardCanvas) {
            bundle.elderlyBeardCanvas = buildElderlyBeardOverlayCanvas(elderlyImg);
          }
        }
        if (adultFlyImg) bundle.adultFlyBody = adultFlyImg;
        if (elderlyFlyImg) {
          bundle.elderlyFlyBody = elderlyFlyImg;
          if (!bundle.elderlyFlyBeardCanvas) {
            bundle.elderlyFlyBeardCanvas = buildElderlyFlyBeardOverlayCanvas(elderlyFlyImg);
          }
        }
        if (princeImg && !bundle.princeOutfitCanvas) {
          bundle.princeOutfitCanvas = buildTransparentPrinceOutfitCanvas(princeImg);
        }
        if (princeBootsImg) bundle.princeBoots = princeBootsImg;
        if (princeFlyOutfitImg) bundle.princeFlyOutfit = princeFlyOutfitImg;
        if (princeFlyBootsImg) bundle.princeFlyBoots = princeFlyBootsImg;
        if (emperorOutfitImg) bundle.emperorOutfit = emperorOutfitImg;
        if (emperorCrownImg) bundle.emperorCrown = emperorCrownImg;
        if (emperorBootsImg) bundle.emperorBoots = emperorBootsImg;
        if (emperorFlyOutfitImg) bundle.emperorFlyOutfit = emperorFlyOutfitImg;
        if (emperorFlyBootsImg) bundle.emperorFlyBoots = emperorFlyBootsImg;
        if (emperorFlyCrownImg) bundle.emperorFlyCrown = emperorFlyCrownImg;
        if (adultEyesImg) bundle.adultEyes = adultEyesImg;
        if (adultBrowsImg) bundle.adultBrows = adultBrowsImg;
        if (adultMouthsImg) bundle.adultMouths = adultMouthsImg;
        if (adultStdHairImg) bundle.adultStdHair = adultStdHairImg;
        if (adultStdHairRedImg) bundle.adultStdHairRed = adultStdHairRedImg;
        if (adultStdHairBlueImg) bundle.adultStdHairBlue = adultStdHairBlueImg;
        if (adultStdHairWhiteImg) bundle.adultStdHairWhite = adultStdHairWhiteImg;
        if (adultFlyHairImg) bundle.adultFlyHair = adultFlyHairImg;

        bundle.ready = Boolean(
          bundle.maleInfant &&
            bundle.adultBody &&
            bundle.elderlyBody &&
            bundle.adultFlyBody &&
            bundle.elderlyFlyBody &&
            bundle.princeOutfitCanvas &&
            bundle.princeBoots &&
            bundle.princeFlyOutfit &&
            bundle.princeFlyBoots &&
            bundle.emperorOutfit &&
            bundle.emperorCrown &&
            bundle.emperorBoots &&
            bundle.emperorFlyOutfit &&
            bundle.emperorFlyBoots &&
            bundle.emperorFlyCrown &&
            bundle.adultEyes &&
            bundle.adultBrows &&
            bundle.adultMouths &&
            bundle.adultStdHair &&
            bundle.adultStdHairRed &&
            bundle.adultStdHairBlue &&
            bundle.adultStdHairWhite &&
            bundle.adultFlyHair
        );
        flushListeners();
      }
    )
    .finally(() => {
      bundle.loading = false;
    });
}

function selectSpriteFrame(
  pose: CharacterPose,
  lifestyleId: LifestyleId | undefined,
  tick: number,
  animFrame: number
): { row: 0 | 1 | 2 | 3 | 4; frameIdx: number; frame: SpriteFrameMeta } {
  if (pose === 'meditate') {
    const idx = Math.floor(tick / 16) % ROW_2_MEDITATE.length;
    return { row: 2, frameIdx: idx, frame: ROW_2_MEDITATE[idx] };
  }
  if (pose === 'qinggong' || pose === 'sword_flight') {
    const idx = Math.floor(tick / 10) % ROW_1_FLY.length;
    return { row: 1, frameIdx: idx, frame: ROW_1_FLY[idx] };
  }
  if (pose === 'sword') {
    const idx = Math.floor(tick / 8) % ROW_3_COMBAT.length;
    return { row: 3, frameIdx: idx, frame: ROW_3_COMBAT[idx] };
  }
  if (pose === 'walk') {
    const walkStep = (((Math.floor(tick / 8) + animFrame) % 5) + 5) % 5;
    const idx = 1 + walkStep;
    return { row: 0, frameIdx: idx, frame: ROW_0_IDLE_WALK[idx] };
  }
  if (pose === 'idle' && lifestyleId === 'study') {
    const idx = Math.floor(tick / 22) % 3;
    return { row: 4, frameIdx: idx, frame: ROW_4_STUDY[idx] };
  }
  return { row: 0, frameIdx: 0, frame: ROW_0_IDLE_WALK[0] };
}

/**
 * Draws the uploaded 3-angle Eyes (Front / 3/4 Left / 3/4 Right) and perspective-matched
 * Left + Right Eyebrows so both eyes and eyebrows genuinely turn left and right with the head!
 */
function drawAdultEyesAndBrows(
  ctx: CanvasRenderingContext2D,
  headCx: number,
  headTopY: number,
  faceDir: FaceDirection,
  adultEyeIndex: number | undefined,
  adultBrowIndex: number | undefined,
  adultMouthIndex: number | undefined,
  options?: { drawEyes?: boolean; drawMouth?: boolean; yOffset?: number }
): void {
  const drawEyes = options?.drawEyes !== false;
  const drawMouth = options?.drawMouth !== false;
  const yOff = options?.yOffset ?? 0;

  const eyeIdx = Math.max(
    0,
    Math.min(ADULT_EYE_ROW_Y.length - 1, Math.floor(adultEyeIndex ?? 0))
  );
  const browIdx = Math.max(
    0,
    Math.min(ADULT_BROW_ROW_Y.length - 1, Math.floor(adultBrowIndex ?? 0))
  );
  const mouthIdx = Math.max(
    0,
    Math.min(ADULT_MOUTH_ROWS.length - 1, Math.floor(adultMouthIndex ?? 0))
  );

  if (drawEyes && bundle.adultEyes) {
    const eyeRowY = ADULT_EYE_ROW_Y[eyeIdx];
    if (faceDir === 'front') {
      // Front-facing pair: left [28..115], right [172..258]
      ctx.drawImage(
        bundle.adultEyes,
        28,
        eyeRowY,
        231,
        67,
        headCx - 26,
        headTopY + 43 + yOff,
        52,
        15
      );
    } else if (faceDir === 'left') {
      // 3/4 Looking-Left pair: far-left [327..386] (60px), near-right [444..531] (88px)
      ctx.drawImage(
        bundle.adultEyes,
        327,
        eyeRowY,
        205,
        67,
        headCx - 30,
        headTopY + 43 + yOff,
        46,
        15
      );
    } else {
      // 3/4 Looking-Right pair: near-left [620..707] (88px), far-right [765..824] (60px)
      ctx.drawImage(
        bundle.adultEyes,
        620,
        eyeRowY,
        205,
        67,
        headCx - 16,
        headTopY + 43 + yOff,
        46,
        15
      );
    }
  }

  if (bundle.adultBrows) {
    const browRowY = ADULT_BROW_ROW_Y[browIdx];
    // Individual eyebrows from uploaded brow sheet:
    // Col 0 (sx:32, sw:72) = Left eyebrow arch, Col 1 (sx:152, sw:72) = Right eyebrow arch
    if (faceDir === 'front') {
      ctx.drawImage(
        bundle.adultBrows,
        32,
        browRowY,
        72,
        28,
        headCx - 25,
        headTopY + 35 + yOff,
        18.5,
        6.8
      );
      ctx.drawImage(
        bundle.adultBrows,
        152,
        browRowY,
        72,
        28,
        headCx + 6.5,
        headTopY + 35 + yOff,
        18.5,
        6.8
      );
    } else if (faceDir === 'left') {
      // 3/4 Looking-Left: far-left brow foreshortened (13.5px), near-right brow full-width (18.5px)
      ctx.drawImage(
        bundle.adultBrows,
        32,
        browRowY,
        72,
        28,
        headCx - 30,
        headTopY + 35 + yOff,
        13.5,
        6.4
      );
      ctx.drawImage(
        bundle.adultBrows,
        152,
        browRowY,
        72,
        28,
        headCx - 3.5,
        headTopY + 35 + yOff,
        18.5,
        6.6
      );
    } else {
      // 3/4 Looking-Right: near-left brow full-width (18.5px), far-right brow foreshortened (13.5px)
      ctx.drawImage(
        bundle.adultBrows,
        32,
        browRowY,
        72,
        28,
        headCx - 15,
        headTopY + 35 + yOff,
        18.5,
        6.6
      );
      ctx.drawImage(
        bundle.adultBrows,
        152,
        browRowY,
        72,
        28,
        headCx + 16.5,
        headTopY + 35 + yOff,
        13.5,
        6.4
      );
    }
  }

  if (drawMouth && bundle.adultMouths && bundle.adultMouths.complete && bundle.adultMouths.naturalWidth > 0) {
    const mRow = ADULT_MOUTH_ROWS[mouthIdx];
    const mScale = 0.23;
    const mCrop =
      faceDir === 'front' ? mRow.front : faceDir === 'left' ? mRow.left : mRow.right;
    const mCenterX =
      faceDir === 'front' ? headCx : faceDir === 'left' ? headCx - 8 : headCx + 8;
    const dw = mCrop.sw * mScale;
    const dh = mRow.sh * mScale;
    ctx.drawImage(
      bundle.adultMouths,
      mCrop.sx,
      mRow.sy,
      mCrop.sw,
      mRow.sh,
      mCenterX - dw / 2,
      headTopY + 64 + yOff - dh / 2,
      dw,
      dh
    );
  }
}

const CHIBI_INK = '#4A2C22';

function getHairAccentColors(input: MaleAdultSpriteDrawInput): {
  base: string;
  light: string;
  shadow: string;
} {
  const idx = resolveEffectiveAdultHairIndex(input);
  if (idx === 4) return { base: '#D8E2EE', light: '#F4F8FC', shadow: '#9BA9BD' };
  if (idx === 2) return { base: '#A62432', light: '#DC5360', shadow: '#63101A' };
  if (idx === 3) return { base: '#217CA8', light: '#68BBE3', shadow: '#104666' };
  if (input.hairColorHex && /^#[0-9a-fA-F]{6}$/.test(input.hairColorHex)) {
    const [r, g, b] = parseHexToRgb(input.hairColorHex, [38, 42, 62]);
    return {
      base: input.hairColorHex,
      light: `rgb(${Math.min(255, r + 48)}, ${Math.min(255, g + 48)}, ${Math.min(255, b + 52)})`,
      shadow: `rgb(${Math.max(12, Math.round(r * 0.6))}, ${Math.max(12, Math.round(g * 0.6))}, ${Math.max(16, Math.round(b * 0.65))})`,
    };
  }
  return { base: '#272C3D', light: '#4B5572', shadow: '#141722' };
}

function getStageTargetDimensions(
  stage: ChibiBodyStage,
  isMeditate: boolean,
  isFly: boolean
): { targetHeight: number; widthRatio: number } {
  if (stage === 'child') {
    return { targetHeight: isFly ? 47 : isMeditate ? 41 : 46.5, widthRatio: 1.07 };
  }
  if (stage === 'youth') {
    return { targetHeight: isFly ? 53 : isMeditate ? 46 : 52.5, widthRatio: 0.98 };
  }
  if (stage === 'middle_aged') {
    return { targetHeight: isFly ? 61 : isMeditate ? 53 : 60.5, widthRatio: 1.04 };
  }
  if (stage === 'elderly') {
    return { targetHeight: isFly ? 59 : isMeditate ? 52 : 59, widthRatio: 1.0 };
  }
  return { targetHeight: isFly ? 59 : isMeditate ? 52 : 59, widthRatio: 1.0 };
}

/**
 * Draws style-matched rear layers BEHIND the chibi body (female flowing hair,
 * physics-swaying immortal silk ribbons, martial cape, or back sword scabbard).
 */
function drawChibiBackDetails(
  ctx: CanvasRenderingContext2D,
  input: MaleAdultSpriteDrawInput,
  headCx: number,
  headTopY: number,
  footY: number,
  robePrimary: string,
  robeSecondary: string
): void {
  const wind = input.windSway ?? Math.sin(input.tick * 0.06) * 0.5;
  const wave = input.ribbonWave ?? input.tick * 0.14;
  const swayPx = wind * 14;
  const isFemale = input.gender === 'female';
  const shoulderY = headTopY + 86;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Flowing Immortal Silk Sash (飘带) for cultivators, celestials, females, royals
  const hasImmortalRibbon =
    input.outfitId === 'celestial' ||
    input.outfitId === 'cultivator' ||
    (isFemale && (input.isCultivator || input.outfitId === 'royal' || input.outfitId === 'scholar'));
  if (hasImmortalRibbon && !input.bareBody) {
    const ribColor =
      input.outfitId === 'celestial'
        ? '#F8FAFC'
        : input.outfitId === 'demonic'
          ? '#F43F5E'
          : robeSecondary || '#D8F3EC';
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 10.5;
    ctx.beginPath();
    ctx.moveTo(headCx - 34, shoulderY + 34);
    ctx.bezierCurveTo(
      headCx - 54 + swayPx * 0.5,
      shoulderY - 12 + Math.sin(wave) * 7,
      headCx + 54 + swayPx * 0.5,
      shoulderY - 12 + Math.cos(wave) * 7,
      headCx + 38 + swayPx * 0.8,
      shoulderY + 38
    );
    ctx.stroke();

    ctx.strokeStyle = ribColor;
    ctx.lineWidth = 6.5;
    ctx.stroke();
  }

  // 2. Martial / Demonic / Noble Elder Shoulder Cape swaying with wind physics
  const hasCape =
    !input.bareBody &&
    (input.outfitId === 'swordsman' ||
      input.outfitId === 'demonic' ||
      input.outfitId === 'noble_elder' ||
      (input.isCultivator && (input.realmTier ?? 0) >= 3));
  if (hasCape && input.stage !== 'child') {
    const capeBase =
      input.outfitId === 'demonic'
        ? '#4C1024'
        : input.outfitId === 'noble_elder'
          ? '#3E2E4F'
          : robePrimary;
    const hemY = Math.min(footY - 6, shoulderY + 68);
    ctx.fillStyle = capeBase;
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(headCx - 24, shoulderY + 2);
    ctx.quadraticCurveTo(headCx - 42 + swayPx * 0.45, (shoulderY + hemY) * 0.52, headCx - 46 + swayPx * 1.15, hemY);
    ctx.quadraticCurveTo(headCx + swayPx * 0.8, hemY + 6, headCx + 42 + swayPx * 0.9, hemY - 2);
    ctx.quadraticCurveTo(headCx + 38 + swayPx * 0.3, (shoulderY + hemY) * 0.5, headCx + 24, shoulderY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle gold/secondary cape hem trim
    ctx.strokeStyle = robeSecondary || '#F5D06B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(headCx - 43 + swayPx * 1.1, hemY - 3);
    ctx.quadraticCurveTo(headCx + swayPx * 0.8, hemY + 3, headCx + 39 + swayPx * 0.85, hemY - 4);
    ctx.stroke();
  }

  // 3. Back-slung Xianxia sword scabbard for swordsmen & cultivators (when not swinging)
  if (
    !input.bareBody &&
    input.pose !== 'sword' &&
    input.pose !== 'meditate' &&
    input.pose !== 'sleep' &&
    (input.outfitId === 'swordsman' || (input.isCultivator && input.stage !== 'child'))
  ) {
    ctx.save();
    ctx.translate(headCx + 14, shoulderY + 8);
    ctx.rotate(0.62);
    // Scabbard body
    ctx.fillStyle = input.cultivationPath === 'demonic' ? '#3B1020' : '#1E3F4B';
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-4.5, -24, 9, 82, 3);
    ctx.fill();
    ctx.stroke();
    // Gold pommel & guard protruding above shoulder
    ctx.fillStyle = '#F5C443';
    ctx.fillRect(-10, -28, 20, 4.5);
    ctx.strokeRect(-10, -28, 20, 4.5);
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(-3.2, -44, 6.4, 16);
    ctx.strokeRect(-3.2, -44, 6.4, 16);
    ctx.fillStyle = '#F5C443';
    ctx.beginPath();
    ctx.arc(0, -46, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 4. Female long flowing back hair / twin tails matching chibi palette & outline
  if (isFemale && resolveEffectiveAdultHairIndex(input) > 0) {
    const hairPal = getHairAccentColors(input);
    const backId = input.hairBackId || 'back_long_flow';
    ctx.fillStyle = hairPal.base;
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 3.2;

    if (backId === 'back_twin_tails') {
      for (const side of [-1, 1]) {
        const rootX = headCx + side * 32;
        const rootY = headTopY + 34;
        const tipX = rootX + side * 20 + swayPx * 0.95;
        const tipY = shoulderY + 46 + Math.sin(wave + side) * 4;
        ctx.beginPath();
        ctx.moveTo(rootX - side * 4, rootY);
        ctx.quadraticCurveTo(rootX + side * 24 + swayPx * 0.4, rootY + 34, tipX, tipY);
        ctx.quadraticCurveTo(rootX + side * 4 + swayPx * 0.5, rootY + 42, rootX - side * 8, rootY + 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (backId !== 'back_short') {
      // Silky cascading long hair veil flowing behind shoulders
      const hairBottom = Math.min(footY - 12, shoulderY + 58);
      ctx.beginPath();
      ctx.moveTo(headCx - 34, headTopY + 44);
      ctx.quadraticCurveTo(headCx - 44 + swayPx * 0.5, shoulderY + 16, headCx - 36 + swayPx * 0.95, hairBottom);
      ctx.quadraticCurveTo(headCx + swayPx * 0.65, hairBottom + 8, headCx + 36 + swayPx * 0.9, hairBottom - 2);
      ctx.quadraticCurveTo(headCx + 44 + swayPx * 0.45, shoulderY + 16, headCx + 34, headTopY + 44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy hair highlight arc
      ctx.strokeStyle = hairPal.light;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(headCx - 24 + swayPx * 0.4, shoulderY + 14);
      ctx.quadraticCurveTo(headCx + swayPx * 0.45, shoulderY + 20, headCx + 24 + swayPx * 0.4, shoulderY + 14);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws natural physics eye-blink cover, female blush/lashes, and middle-aged
 * distinguished mustache/goatee in the exact warm chibi ink palette.
 */
function drawChibiFaceDetails(
  ctx: CanvasRenderingContext2D,
  input: MaleAdultSpriteDrawInput,
  headCx: number,
  headTopY: number,
  faceDir: FaceDirection,
  yOff = 0
): void {
  const isFemale = input.gender === 'female';
  const shiftX = faceDir === 'left' ? -8 : faceDir === 'right' ? 8 : 0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft rosy peach cheeks for females and young children
  if (isFemale || input.stage === 'child') {
    ctx.fillStyle = isFemale ? 'rgba(244, 114, 142, 0.28)' : 'rgba(248, 142, 134, 0.24)';
    ctx.beginPath();
    ctx.ellipse(headCx - 21 + shiftX * 0.7, headTopY + 59 + yOff, 6.2, 3.4, 0, 0, Math.PI * 2);
    ctx.ellipse(headCx + 21 + shiftX * 0.7, headTopY + 59 + yOff, 6.2, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle feminine outer lash accents when eyes are open
  const blinking = (input.blinkAmount ?? 0) > 0.38;
  if (isFemale && !blinking && input.pose !== 'sleep') {
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 2.0;
    if (faceDir !== 'right') {
      ctx.beginPath();
      ctx.moveTo(headCx - 24 + shiftX * 0.4, headTopY + 46 + yOff);
      ctx.lineTo(headCx - 28 + shiftX * 0.4, headTopY + 43 + yOff);
      ctx.stroke();
    }
    if (faceDir !== 'left') {
      ctx.beginPath();
      ctx.moveTo(headCx + 24 + shiftX * 0.4, headTopY + 46 + yOff);
      ctx.lineTo(headCx + 28 + shiftX * 0.4, headTopY + 43 + yOff);
      ctx.stroke();
    }
  }

  // Natural smooth blinking eyelids (covers eyes cleanly with closed curved lashes)
  if (blinking && input.pose !== 'sleep') {
    ctx.fillStyle = '#F7D8BF';
    ctx.fillRect(headCx - 28 + shiftX * 0.5, headTopY + 42 + yOff, 56, 17);
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 2.6;
    const lx = headCx - 14 + shiftX * 0.65;
    const rx = headCx + 14 + shiftX * 0.65;
    const ey = headTopY + 51 + yOff;
    ctx.beginPath();
    ctx.arc(lx, ey - 2, 7.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, ey - 2, 7.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // Middle-aged male refined scholarly mustache & short goatee (distinct 35-54 stage!)
  if (input.stage === 'middle_aged' && !isFemale) {
    const hairPal = getHairAccentColors(input);
    ctx.strokeStyle = hairPal.base;
    ctx.lineWidth = 2.4;
    const mx = headCx + shiftX;
    const my = headTopY + 61 + yOff;
    ctx.beginPath();
    ctx.moveTo(mx - 10, my + 2.5);
    ctx.quadraticCurveTo(mx - 4, my - 1.5, mx, my + 0.5);
    ctx.quadraticCurveTo(mx + 4, my - 1.5, mx + 10, my + 2.5);
    ctx.stroke();

    // Trim short chin beard
    ctx.fillStyle = hairPal.base;
    ctx.beginPath();
    ctx.moveTo(mx - 4.5, my + 8);
    ctx.quadraticCurveTo(mx, my + 16, mx + 4.5, my + 8);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws style-matched headgear & hair ornaments (twin buns, hairpin, guan,
 * winged official hat, woven straw hat, gold circlet / empress diadem, wind ribbon).
 */
function drawChibiHeadgearAndHairAccents(
  ctx: CanvasRenderingContext2D,
  input: MaleAdultSpriteDrawInput,
  headCx: number,
  headTopY: number,
  robePrimary: string,
  robeSecondary: string
): void {
  const wind = input.windSway ?? Math.sin(input.tick * 0.06) * 0.5;
  const swayPx = wind * 12;
  const isFemale = input.gender === 'female';
  const hairPal = getHairAccentColors(input);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Female twin-buns silhouette (super cute on female children, youths & maidens!)
  if (
    isFemale &&
    resolveEffectiveAdultHairIndex(input) > 0 &&
    (input.hairBackId === 'back_twin_buns' || input.stage === 'child')
  ) {
    for (const side of [-1, 1]) {
      const bx = headCx + side * 31;
      const by = headTopY + 12;
      ctx.fillStyle = hairPal.base;
      ctx.strokeStyle = CHIBI_INK;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(bx, by, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Silk ribbon tie + fluttering tail on each bun
      ctx.fillStyle = robeSecondary || '#F472B6';
      ctx.beginPath();
      ctx.ellipse(bx - side * 5, by + 9, 6.5, 3.8, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = robeSecondary || '#F472B6';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(bx + side * 2, by + 11);
      ctx.quadraticCurveTo(bx + side * 12 + swayPx * 0.5, by + 26, bx + side * 8 + swayPx * 0.9, by + 39);
      ctx.stroke();
    }
  }

  // Resolve effective headgear (skipping Emperor's real sprite-sheet crown)
  let hg: HeadgearId = input.headgearId || 'auto';
  if (hg === 'auto') {
    if (input.royalRole === 'emperor') hg = 'royal_crown';
    else if (input.royalRole === 'empress' || input.royalRole === 'prince' || input.royalRole === 'princess') {
      hg = 'gold_circlet';
    } else if ((input.officialRank ?? 0) > 0 || input.outfitId === 'official') {
      hg = isFemale ? 'hairpin' : 'official_hat';
    } else if (input.outfitId === 'merchant') {
      hg = isFemale ? 'hairpin' : 'guan';
    } else if (input.lifestyleId === 'chore' && !input.isCultivator && input.stage !== 'child') {
      hg = 'straw_hat';
    } else if (isFemale) {
      hg = 'hairpin';
    } else if (input.isCultivator || input.outfitId === 'cultivator' || input.outfitId === 'celestial') {
      hg = 'guan';
    } else {
      hg = 'none';
    }
  }

  // Emperor crown uses uploaded sprite sheet separately
  if (hg === 'none' || (hg === 'royal_crown' && input.royalRole === 'emperor')) {
    ctx.restore();
    return;
  }

  if (hg === 'official_hat') {
    // Classic Chinese Black-Lacquer Winged Official Hat (乌纱帽)
    const hy = headTopY + 11;
    // Left & right silk wings
    ctx.fillStyle = '#1E2430';
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 2.8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(headCx + side * 26 - (side < 0 ? 32 : 0), hy - 2, 32, 9.5, 4);
      ctx.fill();
      ctx.stroke();
    }
    // Hat dome & stepped back crown
    ctx.beginPath();
    ctx.roundRect(headCx - 29, hy - 14, 58, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(headCx - 17, hy - 25, 34, 15, 5);
    ctx.fill();
    ctx.stroke();
    // Gold official front clasp
    ctx.fillStyle = '#F5C443';
    ctx.beginPath();
    ctx.arc(headCx, hy - 3, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hg === 'straw_hat') {
    // Woven Bamboo Martial Straw Hat (斗笠)
    const hy = headTopY + 16;
    const hatGrad = ctx.createLinearGradient(headCx, hy - 28, headCx, hy + 10);
    hatGrad.addColorStop(0, '#EED69C');
    hatGrad.addColorStop(0.6, '#C89E54');
    hatGrad.addColorStop(1, '#9E7334');
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(headCx, hy - 28);
    ctx.quadraticCurveTo(headCx + 42, hy - 4, headCx + 66, hy + 8);
    ctx.quadraticCurveTo(headCx, hy + 18, headCx - 66, hy + 8);
    ctx.quadraticCurveTo(headCx - 42, hy - 4, headCx, hy - 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Subtle woven ribs
    ctx.strokeStyle = 'rgba(116, 76, 30, 0.45)';
    ctx.lineWidth = 1.6;
    for (let r = -2; r <= 2; r++) {
      ctx.beginPath();
      ctx.moveTo(headCx, hy - 26);
      ctx.lineTo(headCx + r * 24, hy + 10);
      ctx.stroke();
    }
  } else if (hg === 'hairpin') {
    // Elegant Jade/Gold Xianxia Hairpin with physics-swaying silk tassel
    const py = headTopY + 6;
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(headCx - 30, py + 7);
    ctx.lineTo(headCx + 32, py - 9);
    ctx.stroke();
    ctx.strokeStyle = '#F5C443';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    // Ornate flower/jade bead tip
    ctx.fillStyle = input.outfitId === 'demonic' ? '#F43F5E' : '#34D399';
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(headCx + 33, py - 9.5, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Swaying tassel hanging from hairpin
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(headCx + 33, py - 3.5);
    ctx.quadraticCurveTo(headCx + 35 + swayPx * 0.5, py + 12, headCx + 34 + swayPx, py + 24);
    ctx.stroke();
  } else if (hg === 'guan') {
    // Jade & Gold Topknot Hair-Crown (玉冠)
    const gy = headTopY - 2;
    ctx.fillStyle = input.outfitId === 'merchant' ? '#F5C443' : '#2EB89B';
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(headCx - 14, gy - 12, 28, 16, 4);
    ctx.fill();
    ctx.stroke();
    // Gold hairpin skewer & center pearl
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(headCx - 22, gy - 4);
    ctx.lineTo(headCx + 22, gy - 4);
    ctx.stroke();
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.arc(headCx, gy - 4, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (hg === 'gold_circlet' || hg === 'royal_crown') {
    // Royal Gold Circlet / Empress Phoenix Diadem
    const cy = headTopY + 12;
    ctx.fillStyle = '#F5C443';
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(headCx - 28, cy + 4);
    ctx.quadraticCurveTo(headCx, cy - 6, headCx + 28, cy + 4);
    ctx.lineTo(headCx + 25, cy + 10);
    ctx.quadraticCurveTo(headCx, cy + 2, headCx - 25, cy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Center lotus/phoenix crest
    ctx.beginPath();
    ctx.moveTo(headCx, cy - 16);
    ctx.lineTo(headCx + 10, cy + 2);
    ctx.lineTo(headCx - 10, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isFemale ? '#F43F5E' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(headCx, cy - 2, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (hg === 'ribbon') {
    // Martial Forehead Headband with physics-swaying tails
    const ry = headTopY + 24;
    const bandColor = robePrimary || '#2B6CB0';
    ctx.fillStyle = bandColor;
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(headCx - 30, ry - 4, 60, 7.5, 3);
    ctx.fill();
    ctx.stroke();
    // Swaying ribbon tails behind head
    ctx.strokeStyle = bandColor;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(headCx - 26, ry);
    ctx.quadraticCurveTo(headCx - 42 + swayPx * 0.7, ry + 10, headCx - 48 + swayPx * 1.25, ry + 26);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a crisp painted Xianxia spirit sword in hand during Combat (`pose === 'sword'`).
 */
function drawChibiCombatSword(
  ctx: CanvasRenderingContext2D,
  input: MaleAdultSpriteDrawInput,
  headCx: number,
  headTopY: number,
  frameIdx: number
): void {
  if (input.pose !== 'sword' || input.bareBody) return;
  const isDemonic = input.cultivationPath === 'demonic' || input.outfitId === 'demonic';
  const tier = input.realmTier ?? 0;
  const bladeColor = isDemonic
    ? '#FDA4AF'
    : tier >= 3
      ? '#A5F3FC'
      : tier >= 1
        ? '#E0F2FE'
        : '#E2E8F0';
  const glowColor = isDemonic ? '#F43F5E' : tier >= 3 ? '#38BDF8' : '#7DD3FC';

  const swingAngle = [-0.85, -0.35, 0.35, 0.9, 0.15][frameIdx % 5] ?? 0.2;
  const handX = headCx + (frameIdx < 2 ? -22 : 24);
  const handY = headTopY + 106;

  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(swingAngle);

  if (tier >= 1) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 12;
  }

  // Tapered gleaming sword blade
  ctx.fillStyle = bladeColor;
  ctx.strokeStyle = CHIBI_INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(66, -1.5);
  ctx.lineTo(74, 0);
  ctx.lineTo(66, 2.5);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center blade fuller line
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(64, 0);
  ctx.stroke();

  // Ornate gold crossguard & wrapped hilt
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#F5C443';
  ctx.strokeStyle = CHIBI_INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-4, -12, 7.5, 24, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isDemonic ? '#881337' : '#3B2C22';
  ctx.fillRect(-19, -3.2, 15, 6.4);
  ctx.strokeRect(-19, -3.2, 15, 6.4);

  ctx.fillStyle = '#F5C443';
  ctx.beginPath();
  ctx.arc(-21, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Dedicated renderer for the 3-row x 4-col Immortal Levitation sprite sheets (1152x864 srgba WebP):
 * Supports all genders, all 5 non-infant age stages (child..elderly), custom recolored robes,
 * Emperor Golden Dragon robes/crown, physics wind sway, blinking, and headgear!
 */
function drawMaleAdultFlySprite(
  ctx: CanvasRenderingContext2D,
  input: MaleAdultSpriteDrawInput
): boolean {
  const isMaleElderly = input.stage === 'elderly' && input.gender !== 'female';
  const flyBodyImg = isMaleElderly ? bundle.elderlyFlyBody : bundle.adultFlyBody;
  if (!flyBodyImg) return false;

  const isEmperor = input.royalRole === 'emperor';
  const isPrince = input.royalRole === 'prince';
  const robePalette = !isEmperor && !isPrince ? resolveAdultRobePalette(input) : null;

  if (!input.bareBody) {
    if (isEmperor && !bundle.emperorFlyOutfit) return false;
    if (!isEmperor && !bundle.princeFlyOutfit) return false;
  }

  const flyRow: 0 | 1 | 2 =
    input.flyMode === 'hover' ? 0 : input.facing === 'left' ? 1 : 2;
  const mirrorHoverRight = flyRow === 0 && input.facing === 'right';
  const flyFaceDir: FaceDirection = flyRow === 2 ? 'right' : 'left';
  const col = Math.floor(input.tick / 10) % 4;
  const frame = FLY_FRAMES[flyRow][col];
  const cellSx = col * FLY_CELL_SIZE;
  const cellSy = flyRow * FLY_CELL_SIZE;

  const dims = getStageTargetDimensions(input.stage, false, true);
  const targetHeight = flyRow === 0 ? dims.targetHeight + 1.5 : dims.targetHeight - 1.5;
  const bodySpan = Math.max(150, frame.footY - frame.headTopY);
  const spriteScaleY = targetHeight / bodySpan;
  const spriteScaleX = spriteScaleY * dims.widthRatio;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (mirrorHoverRight) {
    ctx.translate(48, 0);
    ctx.scale(-1, 1);
  }

  const destX = 24 - frame.bodyMidX * spriteScaleX;
  const destY = 62 - frame.footY * spriteScaleY;
  ctx.translate(destX, destY);
  ctx.scale(spriteScaleX, spriteScaleY);

  const effectiveHairIndex = resolveEffectiveAdultHairIndex(input);
  const flyHairSource = effectiveHairIndex > 0 ? getFlyHairSource(effectiveHairIndex) : null;
  const flyHairCellSx = flyRow === 0 ? FLY_CELL_SIZE : cellSx;

  // 0. Back hair / flowing silk ribbons / cape
  drawChibiBackDetails(
    ctx,
    input,
    frame.headCx,
    frame.headTopY,
    frame.footY,
    robePalette?.primaryHex || '#1E3A6E',
    robePalette?.secondaryHex || '#F5D06B'
  );

  // 1. Clean uploaded Fly base body
  ctx.drawImage(
    flyBodyImg,
    cellSx,
    cellSy,
    FLY_CELL_SIZE,
    FLY_CELL_SIZE,
    0,
    0,
    FLY_CELL_SIZE,
    FLY_CELL_SIZE
  );

  // 2. Fly Boots
  if (!input.bareBody) {
    if (isEmperor && bundle.emperorFlyBoots) {
      ctx.drawImage(
        bundle.emperorFlyBoots,
        cellSx,
        cellSy,
        FLY_CELL_SIZE,
        FLY_CELL_SIZE,
        0,
        0,
        FLY_CELL_SIZE,
        FLY_CELL_SIZE
      );
    } else if (bundle.princeFlyBoots) {
      const bootSrc =
        isPrince || !robePalette
          ? bundle.princeFlyBoots
          : getRecoloredAdultOutfitSource(
              bundle.princeFlyBoots,
              robePalette.primaryHex,
              robePalette.secondaryHex,
              'fly_boots'
            );
      ctx.drawImage(
        bootSrc,
        cellSx,
        cellSy,
        FLY_CELL_SIZE,
        FLY_CELL_SIZE,
        0,
        0,
        FLY_CELL_SIZE,
        FLY_CELL_SIZE
      );
    }
  }

  // 3. Fly Robe
  let woreOutfit = false;
  if (!input.bareBody) {
    if (isEmperor && bundle.emperorFlyOutfit) {
      ctx.drawImage(
        bundle.emperorFlyOutfit,
        cellSx,
        cellSy,
        FLY_CELL_SIZE,
        FLY_CELL_SIZE,
        0,
        0,
        FLY_CELL_SIZE,
        FLY_CELL_SIZE
      );
      woreOutfit = true;
    } else if (bundle.princeFlyOutfit) {
      const flyOutfitSrc =
        isPrince || !robePalette
          ? bundle.princeFlyOutfit
          : getRecoloredAdultOutfitSource(
              bundle.princeFlyOutfit,
              robePalette.primaryHex,
              robePalette.secondaryHex,
              'fly'
            );
      ctx.drawImage(
        flyOutfitSrc,
        cellSx,
        cellSy,
        FLY_CELL_SIZE,
        FLY_CELL_SIZE,
        0,
        0,
        FLY_CELL_SIZE,
        FLY_CELL_SIZE
      );
      woreOutfit = true;
    }
  }

  // 4. Elderly white beard overlay (male elders only!)
  if (isMaleElderly && woreOutfit && bundle.elderlyFlyBeardCanvas) {
    ctx.drawImage(
      bundle.elderlyFlyBeardCanvas,
      cellSx,
      cellSy,
      FLY_CELL_SIZE,
      FLY_CELL_SIZE,
      0,
      0,
      FLY_CELL_SIZE,
      FLY_CELL_SIZE
    );
  }

  // 5. Uploaded 3-Angle Eyes + Eyebrows + Mouth + Physics Blink/Blush/Mustache
  drawAdultEyesAndBrows(
    ctx,
    frame.headCx,
    frame.headTopY,
    flyFaceDir,
    input.adultEyeIndex,
    input.adultBrowIndex,
    input.adultMouthIndex,
    { drawEyes: true, drawMouth: !isMaleElderly, yOffset: 1 }
  );
  drawChibiFaceDetails(ctx, input, frame.headCx, frame.headTopY, flyFaceDir, 1);

  // 5b. Uploaded Immortal Flying Hair
  if (flyHairSource) {
    ctx.drawImage(
      flyHairSource,
      flyHairCellSx,
      cellSy,
      FLY_CELL_SIZE,
      FLY_CELL_SIZE,
      0,
      0,
      FLY_CELL_SIZE,
      FLY_CELL_SIZE
    );
  }

  // 6. Headgear & Emperor Fly Crown
  if (isEmperor && bundle.emperorFlyCrown) {
    const crownDrawSize = FLY_CELL_SIZE * FLY_CROWN_SCALE;
    const crownDx = frame.headCx - frame.crownAnchorX * FLY_CROWN_SCALE;
    const crownDy = frame.headTopY + 13 - frame.crownAnchorY * FLY_CROWN_SCALE;
    ctx.drawImage(
      bundle.emperorFlyCrown,
      cellSx,
      cellSy,
      FLY_CELL_SIZE,
      FLY_CELL_SIZE,
      crownDx,
      crownDy,
      crownDrawSize,
      crownDrawSize
    );
  } else {
    drawChibiHeadgearAndHairAccents(
      ctx,
      input,
      frame.headCx,
      frame.headTopY,
      robePalette?.primaryHex || '#1E3A6E',
      robePalette?.secondaryHex || '#F5D06B'
    );
  }

  ctx.restore();
  return true;
}

/**
 * Unified high-res painted chibi sprite-sheet renderer for ALL non-infant characters
 * (Players & NPCs, Male & Female, Child / Youth / Adult / Middle-Aged / Elderly,
 * 10 Outfit Archetypes, headgear, live wind sway, eye blinking, and combat sword).
 */
export function drawMaleAdultSpriteCharacter(
  ctx: CanvasRenderingContext2D,
  input: MaleAdultSpriteDrawInput
): boolean {
  if (!areMaleAdultSpritesReady()) {
    ensureMaleAdultSpritesLoaded();
    if (!bundle.adultBody && !bundle.elderlyBody) {
      return false;
    }
  }

  if (input.pose === 'qinggong' || input.pose === 'sword_flight') {
    if (drawMaleAdultFlySprite(ctx, input)) {
      return true;
    }
  }

  const isMaleElderly = input.stage === 'elderly' && input.gender !== 'female';
  const bodyImg = isMaleElderly ? bundle.elderlyBody : bundle.adultBody;
  if (!bodyImg) return false;

  const isEmperor = input.royalRole === 'emperor';
  const isPrince = input.royalRole === 'prince';
  const robePalette = !isEmperor && !isPrince ? resolveAdultRobePalette(input) : null;

  if (!input.bareBody) {
    if (isEmperor && !bundle.emperorOutfit) {
      ensureMaleAdultSpritesLoaded();
      return false;
    }
    if (!isEmperor && !bundle.princeOutfitCanvas) {
      ensureMaleAdultSpritesLoaded();
      return false;
    }
  }

  const isSleeping = input.pose === 'sleep';
  const { row, frameIdx, frame } = isSleeping
    ? { row: 0 as const, frameIdx: 0, frame: ROW_0_IDLE_WALK[0] }
    : selectSpriteFrame(input.pose, input.lifestyleId, input.tick, input.animFrame);

  const dims = getStageTargetDimensions(input.stage, row === 2, false);
  const bodySpan = Math.max(120, frame.footY - frame.headTopY);
  const spriteScaleY = dims.targetHeight / bodySpan;
  const spriteScaleX = spriteScaleY * dims.widthRatio;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (isSleeping) {
    ctx.translate(24, 52);
    ctx.rotate(-Math.PI / 2);
    ctx.translate(-24, -36);
  } else if (input.facing === 'left') {
    ctx.translate(48, 0);
    ctx.scale(-1, 1);
  }

  const destX = 24 - frame.headCx * spriteScaleX;
  const destY = 62 - frame.footY * spriteScaleY;
  ctx.translate(destX, destY);
  ctx.scale(spriteScaleX, spriteScaleY);

  const effectiveHairIndex = resolveEffectiveAdultHairIndex(input);
  const stdHairImg = effectiveHairIndex > 0 ? getStdHairImage(effectiveHairIndex) : null;

  // 0. Back layers (female flowing hair, immortal ribbon, martial cape, back sword)
  drawChibiBackDetails(
    ctx,
    input,
    frame.headCx,
    frame.headTopY,
    frame.footY,
    robePalette?.primaryHex || '#1E3A6E',
    robePalette?.secondaryHex || '#F5D06B'
  );

  // 1. Clean uploaded base body sprite
  ctx.drawImage(
    bodyImg,
    frame.sx,
    frame.sy,
    frame.sw,
    frame.sh,
    0,
    0,
    frame.sw,
    frame.sh
  );

  // 1b. Boots (standing/walking/combat: draw BEFORE robe)
  const isCrossLeggedPose = row === 2 || (row === 4 && frameIdx === 3);
  const resolvedBootsSrc =
    !input.bareBody
      ? isEmperor && bundle.emperorBoots
        ? bundle.emperorBoots
        : bundle.princeBoots
          ? isPrince || !robePalette
            ? bundle.princeBoots
            : getRecoloredAdultOutfitSource(
                bundle.princeBoots,
                robePalette.primaryHex,
                robePalette.secondaryHex,
                'boots'
              )
          : null
      : null;

  if (!isCrossLeggedPose && resolvedBootsSrc) {
    ctx.drawImage(
      resolvedBootsSrc,
      frame.sx,
      frame.sy,
      frame.sw,
      frame.sh,
      0,
      0,
      frame.sw,
      frame.sh
    );
  }

  // 2. Outfit Robes (Emperor Golden Dragon, Prince Navy-Gold, or color-matched Hanfu Robe)
  let woreOutfit = false;
  if (!input.bareBody) {
    if (isEmperor && bundle.emperorOutfit) {
      ctx.drawImage(
        bundle.emperorOutfit,
        frame.sx,
        frame.sy,
        frame.sw,
        frame.sh,
        0,
        0,
        frame.sw,
        frame.sh
      );
      woreOutfit = true;
    } else if (bundle.princeOutfitCanvas) {
      const outfitSrc =
        isPrince || !robePalette
          ? bundle.princeOutfitCanvas
          : getRecoloredAdultOutfitSource(
              bundle.princeOutfitCanvas,
              robePalette.primaryHex,
              robePalette.secondaryHex,
              'std'
            );
      ctx.drawImage(
        outfitSrc,
        frame.sx,
        frame.sy,
        frame.sw,
        frame.sh,
        0,
        0,
        frame.sw,
        frame.sh
      );
      woreOutfit = true;
    }
  }

  // 2b. Boots (cross-legged seated poses: draw AFTER robe)
  if (isCrossLeggedPose && resolvedBootsSrc) {
    ctx.drawImage(
      resolvedBootsSrc,
      frame.sx,
      frame.sy,
      frame.sw,
      frame.sh,
      0,
      0,
      frame.sw,
      frame.sh
    );
  }

  // 2c. Combat sword in hand during Sword pose
  if (row === 3) {
    drawChibiCombatSword(ctx, input, frame.headCx, frame.headTopY, frameIdx);
  }

  // 3. Elderly white beard draped naturally IN FRONT of robe collar (male elders only!)
  if (isMaleElderly && woreOutfit && bundle.elderlyBeardCanvas) {
    ctx.drawImage(
      bundle.elderlyBeardCanvas,
      frame.sx,
      frame.sy,
      frame.sw,
      frame.sh,
      0,
      0,
      frame.sw,
      frame.sh
    );
  }

  // 4. Uploaded 3-Angle Eyes, Eyebrows, Mouth + Blink / Female Blush / Middle-aged Mustache
  drawAdultEyesAndBrows(
    ctx,
    frame.headCx,
    frame.headTopY,
    frame.faceDir,
    input.adultEyeIndex,
    input.adultBrowIndex,
    input.adultMouthIndex,
    { drawEyes: !isSleeping, drawMouth: !isMaleElderly, yOffset: 0 }
  );
  drawChibiFaceDetails(ctx, input, frame.headCx, frame.headTopY, frame.faceDir, 0);

  // 4b. Uploaded 5-Row Immortal Long Hair
  if (stdHairImg) {
    const h = frame.hair;
    ctx.drawImage(
      stdHairImg,
      h.sx,
      h.sy,
      h.sw,
      h.sh,
      h.sx - frame.sx,
      h.sy - frame.sy,
      h.sw,
      h.sh
    );
  }

  // 5. Emperor Golden Mianliu Crown OR Style-Matched Headgear & Hair Accents
  if (isEmperor && bundle.emperorCrown) {
    const c = frame.crown;
    const crownDx = c.overrideDx !== undefined ? c.overrideDx : c.sx - frame.sx;
    const crownDy = c.overrideDy !== undefined ? c.overrideDy : c.sy - frame.sy;
    ctx.drawImage(
      bundle.emperorCrown,
      c.sx,
      c.sy,
      c.sw,
      c.sh,
      crownDx,
      crownDy,
      c.sw,
      c.sh
    );
  } else {
    drawChibiHeadgearAndHairAccents(
      ctx,
      input,
      frame.headCx,
      frame.headTopY,
      robePalette?.primaryHex || '#1E3A6E',
      robePalette?.secondaryHex || '#F5D06B'
    );
  }

  ctx.restore();
  return true;
}

export interface MaleInfantSpriteDrawInput {
  pose: CharacterPose;
  facing: 'left' | 'right';
  gender?: 'male' | 'female';
  tick: number;
  animFrame: number;
  outfitId?: string;
  royalRole?: RoyalRole;
  officialRank?: number;
  isCultivator?: boolean;
  cultivationPath?: 'orthodox' | 'demonic';
  bareBody?: boolean;
  actualAge?: number;
  adultEyeIndex?: number;
  adultBrowIndex?: number;
  adultMouthIndex?: number;
}

interface InfantFrameMeta {
  col: 0 | 1 | 2 | 3 | 4 | 5;
  headCx: number;
  headTopY: number;
  footY: number;
  bodyMidX: number;
  faceDir: FaceDirection;
  eyeDx: number;
  eyeDy: number;
  isSleep?: boolean;
}

const INFANT_CELL_W = 192;
const INFANT_CELL_H = 144;
const INFANT_ANCHOR_SCALE = 44 / 120;

const INFANT_FRAMES: readonly InfantFrameMeta[] = [
  { col: 0, headCx: 71, headTopY: 61, footY: 133, bodyMidX: 98, faceDir: 'right', eyeDx: 0, eyeDy: 0, isSleep: true },
  { col: 1, headCx: 123, headTopY: 35, footY: 133, bodyMidX: 102, faceDir: 'right', eyeDx: 0, eyeDy: -2 },
  { col: 2, headCx: 93, headTopY: 24, footY: 135, bodyMidX: 93, faceDir: 'front', eyeDx: 0, eyeDy: -2 },
  { col: 3, headCx: 95.5, headTopY: 17, footY: 137, bodyMidX: 95.5, faceDir: 'front', eyeDx: 0, eyeDy: -2 },
  { col: 4, headCx: 95.5, headTopY: 20, footY: 138, bodyMidX: 95.5, faceDir: 'left', eyeDx: 1, eyeDy: -2 },
  { col: 5, headCx: 96.5, headTopY: 20, footY: 138, bodyMidX: 96.5, faceDir: 'right', eyeDx: -1, eyeDy: -2 },
];

function resolveInfantClassRow(input: MaleInfantSpriteDrawInput): 0 | 1 | 2 | 3 | 4 | 5 {
  if (input.bareBody) return 0;
  if (
    input.royalRole === 'emperor' ||
    input.royalRole === 'empress' ||
    input.royalRole === 'prince' ||
    input.royalRole === 'princess' ||
    input.outfitId === 'royal'
  ) {
    return 1;
  }
  if ((input.officialRank ?? 0) > 0 || input.outfitId === 'official' || input.outfitId === 'merchant' || input.outfitId === 'scholar') {
    return 2;
  }
  if ((input.isCultivator && input.cultivationPath === 'demonic') || input.outfitId === 'demonic') {
    return 4;
  }
  if (input.isCultivator || input.outfitId === 'cultivator' || input.outfitId === 'celestial') {
    return 3;
  }
  return 5;
}

function selectInfantPoseFrame(
  input: MaleInfantSpriteDrawInput
): { frame: InfantFrameMeta; mirrorX: boolean } {
  if (input.pose === 'sleep') {
    return { frame: INFANT_FRAMES[0], mirrorX: input.facing === 'left' };
  }
  if (
    input.pose === 'qinggong' ||
    (input.pose === 'walk' && typeof input.actualAge === 'number' && input.actualAge < 1)
  ) {
    return { frame: INFANT_FRAMES[1], mirrorX: input.facing === 'left' };
  }
  if (input.pose === 'meditate') {
    return { frame: INFANT_FRAMES[2], mirrorX: input.facing === 'left' };
  }
  if (input.pose === 'walk') {
    const walkStep = (((Math.floor(input.tick / 8) + input.animFrame) % 4) + 4) % 4;
    if (walkStep === 1 || walkStep === 3) {
      return { frame: INFANT_FRAMES[3], mirrorX: input.facing === 'left' };
    }
    if (walkStep === 0) {
      return input.facing === 'right'
        ? { frame: INFANT_FRAMES[5], mirrorX: false }
        : { frame: INFANT_FRAMES[4], mirrorX: false };
    }
    return input.facing === 'right'
      ? { frame: INFANT_FRAMES[4], mirrorX: true }
      : { frame: INFANT_FRAMES[5], mirrorX: true };
  }
  return { frame: INFANT_FRAMES[3], mirrorX: input.facing === 'left' };
}

/**
 * Unified chibi sprite-sheet renderer for Infants (0–2 years old, male & female).
 */
export function drawMaleInfantSpriteCharacter(
  ctx: CanvasRenderingContext2D,
  input: MaleInfantSpriteDrawInput
): boolean {
  if (!bundle.maleInfant) {
    hydrateFromPreloadedCache();
    if (!bundle.maleInfant) {
      ensureMaleAdultSpritesLoaded();
      return false;
    }
  }

  const infantImg = bundle.maleInfant;
  if (!infantImg || !infantImg.complete || infantImg.naturalWidth === 0) {
    return false;
  }

  const row = resolveInfantClassRow(input);
  const { frame, mirrorX } = selectInfantPoseFrame(input);
  const cellSx = frame.col * INFANT_CELL_W;
  const cellSy = row * INFANT_CELL_H;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (mirrorX) {
    ctx.translate(48, 0);
    ctx.scale(-1, 1);
  }

  const destX = 24 - frame.bodyMidX * INFANT_ANCHOR_SCALE;
  const destY = 62 - frame.footY * INFANT_ANCHOR_SCALE;
  ctx.translate(destX, destY);
  ctx.scale(INFANT_ANCHOR_SCALE, INFANT_ANCHOR_SCALE);

  // 1. Draw exact class x pose cell from uploaded Infant sprite sheet
  ctx.drawImage(
    infantImg,
    cellSx,
    cellSy,
    INFANT_CELL_W,
    INFANT_CELL_H,
    0,
    0,
    INFANT_CELL_W,
    INFANT_CELL_H
  );

  // 2. Draw facial features
  if (frame.isSleep) {
    ctx.save();
    ctx.translate(78, 82);
    ctx.rotate(-0.52);
    ctx.strokeStyle = CHIBI_INK;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-11, 2, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11, 2, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(-11, -3, 5.2, 1.18 * Math.PI, 1.82 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11, -3, 5.2, 1.18 * Math.PI, 1.82 * Math.PI);
    ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 11, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  } else {
    const faceAnchorX = frame.headCx + frame.eyeDx;
    const faceScale = 0.72;
    ctx.save();
    ctx.translate(faceAnchorX, frame.headTopY);
    ctx.scale(faceScale, faceScale);
    ctx.translate(-faceAnchorX, -frame.headTopY);
    drawAdultEyesAndBrows(
      ctx,
      faceAnchorX,
      frame.headTopY,
      frame.faceDir,
      input.adultEyeIndex,
      input.adultBrowIndex,
      input.adultMouthIndex,
      { drawEyes: true, drawMouth: true, yOffset: frame.eyeDy }
    );
    ctx.restore();

    // Cute silk hair ribbon & rosy cheeks for female infants
    if (input.gender === 'female') {
      ctx.save();
      ctx.fillStyle = 'rgba(244, 114, 142, 0.28)';
      ctx.beginPath();
      ctx.ellipse(faceAnchorX - 16, frame.headTopY + 42, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(faceAnchorX + 16, frame.headTopY + 42, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute twin crimson-pink infant hair ribbons
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = CHIBI_INK;
      ctx.lineWidth = 2.4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(faceAnchorX + side * 20, frame.headTopY + 12, 7.5, 4.5, side * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore();
  return true;
}


