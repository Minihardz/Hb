import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Brain,
  Coins,
  Compass,
  Crown,
  Dices,
  Flame,
  FlipHorizontal2,
  Heart,
  Moon,
  PawPrint,
  Shield,
  Sparkles,
  Sprout,
  Star,
  Swords,
  User as UserIcon,
} from 'lucide-react';
import {
  ORIGINS,
  RANDOM_THAI_NAMES,
  RARITY_LABELS,
  SWORD_FLIGHT_REALM_INDEX,
  TALENTS,
} from '../data/lore';
import {
  ADULT_BROW_OPTIONS,
  ADULT_EYE_OPTIONS,
  ADULT_HAIR_COLORS,
  ADULT_MOUTH_OPTIONS,
  HAIR_BACK_STYLES,
  HEADGEAR_STYLES,
  OUTFIT_ARCHETYPES,
  OUTFIT_COLOR_PRESETS,
  SKIN_TONES,
  SpriteCropRect,
  createDefaultAppearance,
  normalizeAppearance,
  randomizeAppearance,
} from '../data/appearancePresets';
import {
  CharacterAppearance,
  CharacterPose,
  OutfitArchetypeId,
  Rarity,
} from '../types/game';
import { ensureMaleAdultSpritesLoaded } from '../utils/maleAdultSpriteRenderer';
import {
  ADULT_BROWS_SPRITE_SRC,
  ADULT_EYES_SPRITE_SRC,
  ADULT_FLY_HAIR_SPRITE_SRC,
  ADULT_MOUTHS_SPRITE_SRC,
  ADULT_STD_HAIR_BLUE_SPRITE_SRC,
  ADULT_STD_HAIR_RED_SPRITE_SRC,
  ADULT_STD_HAIR_SPRITE_SRC,
  ADULT_STD_HAIR_WHITE_SPRITE_SRC,
  MALE_INFANT_SPRITE_SRC,
  getPreloadedImage,
  preloadSingleImage,
} from '../utils/assetPreloader';
import { AgeStage, drawPixelCharacter } from '../utils/pixelCharacterRenderer';

export type CreationMode = 'custom_look' | 'fate' | 'custom_full';

export interface CustomLifeSelection {
  originId?: string;
  talentIds?: string[];
}

interface CharacterCustomizerPanelProps {
  initialName: string;
  initialAppearance?: Partial<CharacterAppearance> | null;
  creating?: boolean;
  disabled?: boolean;
  onCancel?: () => void;
  cancelLabel?: string;
  onPointsSummaryChange?: (summary: { remaining: number; max: number; mode: CreationMode }) => void;
  onConfirm: (
    name: string,
    appearance: CharacterAppearance,
    customLife?: CustomLifeSelection
  ) => void;
}

const PREVIEW_AGE_STAGES: { id: AgeStage; label: string; age: number }[] = [
  { id: 'infant', label: 'ทารก', age: 1 },
  { id: 'child', label: 'วัยเด็ก', age: 6 },
  { id: 'youth', label: 'วัยเยาว์', age: 13 },
  { id: 'adult', label: 'หนุ่มสาว', age: 22 },
  { id: 'middle_aged', label: 'กลางคน', age: 44 },
  { id: 'elderly', label: 'วัยชรา', age: 66 },
];

const PREVIEW_POSES: { id: CharacterPose; label: string }[] = [
  { id: 'idle', label: 'ยืนนิ่ง' },
  { id: 'walk', label: 'เดิน' },
  { id: 'meditate', label: 'สมาธิ' },
  { id: 'sword', label: 'กระบี่' },
  { id: 'sword_flight', label: 'เหาะ' },
];

export const DESTINY_MAX_POINTS = 10;

const ORIGIN_POINT_COST: Record<string, number> = {
  village_youth: 0,
  moon_disciple: 1,
  alchemy_heir: 1,
  imperial_royal: 3,
};

const TALENT_POINT_COST: Record<Rarity, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  legendary: 4,
};

const RARITY_BADGE_COLORS: Record<Rarity, string> = {
  common: 'text-[#d1c5b6] border-[#66594e]',
  uncommon: 'text-[#7ce0b4] border-[#3d7a5e]',
  rare: 'text-[#89c9ff] border-[#3c6f9c]',
  legendary: 'text-[#f6d06f] border-[#c99738]',
};

function renderTalentIcon(talentId: string, selected: boolean) {
  const cls = `w-5 h-5 ${selected ? 'scale-110 transition-transform' : ''}`;
  switch (talentId) {
    case 'celestial_root':
      return <Star className={`${cls} text-[#f6d06f]`} />;
    case 'iron_lotus_body':
      return <Shield className={`${cls} text-[#78d9ad]`} />;
    case 'longevity_turtle':
      return <Heart className={`${cls} text-[#e88a96]`} />;
    case 'star_fortune':
      return <Sparkles className={`${cls} text-[#ffd978]`} />;
    case 'sword_heart':
      return <Swords className={`${cls} text-[#8ccaff]`} />;
    case 'alchemy_flame':
      return <Flame className={`${cls} text-[#f59352]`} />;
    case 'jade_appearance':
      return <Crown className={`${cls} text-[#f0b4c8]`} />;
    case 'merchant_instinct':
      return <Coins className={`${cls} text-[#f2c45a]`} />;
    case 'quiet_zen':
      return <Brain className={`${cls} text-[#8de0e6]`} />;
    case 'mountain_walker':
      return <Compass className={`${cls} text-[#9fd18b]`} />;
    case 'bookworm_scholar':
      return <BookOpen className={`${cls} text-[#e6cca2]`} />;
    case 'beast_whisperer':
      return <PawPrint className={`${cls} text-[#e6ad72]`} />;
    case 'crimson_bloodline':
      return <Flame className={`${cls} text-[#ef5d5d]`} />;
    case 'humble_farmer':
      return <Sprout className={`${cls} text-[#85cf7a]`} />;
    case 'night_moon_soul':
      return <Moon className={`${cls} text-[#b9c6ff]`} />;
    default:
      return <Sparkles className={`${cls} ${selected ? 'text-[#f6d06f]' : 'text-[#b59c7c]'}`} />;
  }
}

const spriteImageCache = new Map<string, HTMLImageElement>();

const SpriteCropThumb: React.FC<{
  src: string;
  crop: SpriteCropRect;
  width?: number;
  height?: number;
}> = ({ src, crop, width = 44, height = 28 }) => {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = thumbRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = (img: HTMLImageElement) => {
      if (!img.complete || img.naturalWidth === 0) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const pad = 3;
      const availW = canvas.width - pad * 2;
      const availH = canvas.height - pad * 2;
      const ratio = Math.min(availW / crop.sw, availH / crop.sh);
      const dw = crop.sw * ratio;
      const dh = crop.sh * ratio;
      ctx.drawImage(
        img,
        crop.sx,
        crop.sy,
        crop.sw,
        crop.sh,
        (canvas.width - dw) / 2,
        (canvas.height - dh) / 2,
        dw,
        dh
      );
    };

    const preloaded = getPreloadedImage(src) || spriteImageCache.get(src);
    if (preloaded && preloaded.complete && preloaded.naturalWidth > 0) {
      spriteImageCache.set(src, preloaded);
      draw(preloaded);
      return;
    }

    let cancelled = false;
    preloadSingleImage(src).then((loadedImg) => {
      if (cancelled || !loadedImg) return;
      spriteImageCache.set(src, loadedImg);
      draw(loadedImg);
    });
    return () => {
      cancelled = true;
    };
  }, [src, crop.sx, crop.sy, crop.sw, crop.sh, width, height]);

  return (
    <canvas
      ref={thumbRef}
      width={width * 2}
      height={height * 2}
      style={{ width, height }}
      className="block mx-auto"
    />
  );
};

/**
 * Draws the Way-of-Xian inspired crisp Dusk Mountain & Carved Stone Balustrade Terrace
 * stage behind the live character preview.
 */
function drawDuskTerraceBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tick: number
): void {
  // 1. Stepped twilight plum-rose dusk sky bands
  const bands: Array<[number, number, string]> = [
    [0, 0.16, '#271e35'],
    [0.16, 0.14, '#3a2b46'],
    [0.30, 0.14, '#563e54'],
    [0.44, 0.13, '#7b5863'],
    [0.57, 0.11, '#a97a73'],
    [0.68, 0.08, '#cc9d84'],
  ];
  for (const [y0, frac, color] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(0, Math.floor(y0 * H), W, Math.ceil(frac * H) + 2);
  }

  // 2. Crisp twinkling twilight stars
  const starPts = [
    [0.12, 0.08], [0.24, 0.14], [0.38, 0.06], [0.54, 0.12], [0.68, 0.07],
    [0.84, 0.13], [0.91, 0.05], [0.18, 0.24], [0.46, 0.21], [0.76, 0.22],
    [0.31, 0.29], [0.63, 0.27],
  ];
  for (let i = 0; i < starPts.length; i++) {
    const [sx, sy] = starPts[i];
    const pulse = 0.45 + 0.55 * Math.sin(tick * 0.045 + i * 1.7);
    ctx.fillStyle = `rgba(255, 240, 210, ${pulse.toFixed(2)})`;
    const sz = i % 3 === 0 ? 4 : 3;
    ctx.fillRect(Math.round(sx * W), Math.round(sy * H), sz, sz);
  }

  // 3. Soft warm setting sun halo behind left-center snow peak
  const sunGrad = ctx.createRadialGradient(W * 0.22, H * 0.42, 8, W * 0.22, H * 0.42, W * 0.34);
  sunGrad.addColorStop(0, 'rgba(255, 224, 178, 0.48)');
  sunGrad.addColorStop(0.5, 'rgba(224, 152, 128, 0.18)');
  sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, H * 0.12, W, H * 0.55);

  // 4. Stepped drifting rose-beige clouds
  const shift = (tick * 0.18) % (W + 140);
  const drawCloud = (bx: number, by: number, bw: number, bh: number) => {
    const x = ((bx + shift) % (W + bw + 60)) - bw;
    ctx.fillStyle = '#926f73';
    ctx.fillRect(Math.round(x + 8), Math.round(by + bh - 4), bw - 16, 6);
    ctx.fillStyle = '#cfa999';
    ctx.fillRect(Math.round(x), Math.round(by + 6), bw, bh - 8);
    ctx.fillRect(Math.round(x + bw * 0.2), Math.round(by), Math.round(bw * 0.58), 8);
  };
  drawCloud(20, H * 0.11, 130, 18);
  drawCloud(210, H * 0.08, 150, 20);
  drawCloud(100, H * 0.22, 95, 14);

  // 5. Layered snow-dusted dusk mountain peaks
  const drawMountain = (
    peakX: number,
    peakY: number,
    baseL: number,
    baseR: number,
    bodyColor: string,
    snowColor: string
  ) => {
    const baseY = Math.round(H * 0.72);
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(baseL, baseY);
    ctx.lineTo(peakX, peakY);
    ctx.lineTo(baseR, baseY);
    ctx.closePath();
    ctx.fill();

    // Sunlit warm snow ridge on left/upper crest
    ctx.fillStyle = snowColor;
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.lineTo(peakX - (peakX - baseL) * 0.38, peakY + (baseY - peakY) * 0.36);
    ctx.lineTo(peakX - (peakX - baseL) * 0.12, peakY + (baseY - peakY) * 0.28);
    ctx.lineTo(peakX + (baseR - peakX) * 0.24, peakY + (baseY - peakY) * 0.32);
    ctx.closePath();
    ctx.fill();
  };

  drawMountain(W * 0.18, H * 0.29, -W * 0.16, W * 0.55, '#866b78', '#dfc5b8');
  drawMountain(W * 0.68, H * 0.34, W * 0.32, W * 1.06, '#765c6b', '#d4b8ae');
  drawMountain(W * 0.94, H * 0.36, W * 0.66, W * 1.24, '#634b5c', '#c7a9a2');

  // Misty cloud valley strip behind terrace balustrade
  ctx.fillStyle = '#baa09c';
  ctx.fillRect(0, Math.round(H * 0.62), W, Math.round(H * 0.14));
  ctx.fillStyle = '#d3b8ae';
  ctx.fillRect(0, Math.round(H * 0.66), W, Math.round(H * 0.08));

  // 6. Carved Stone Terrace Balustrade (Eye-Level Horizontal Stage!)
  const railY = Math.round(H * 0.69);
  const floorY = Math.round(H * 0.77);

  // Top stone handrail
  ctx.fillStyle = '#d6c6bb';
  ctx.fillRect(0, railY, W, 7);
  ctx.fillStyle = '#998581';
  ctx.fillRect(0, railY + 7, W, 4);
  // Lower curb stone
  ctx.fillStyle = '#7e6b6b';
  ctx.fillRect(0, floorY - 8, W, 9);

  // Vertical carved balusters & terrace posts
  const postStep = Math.max(46, Math.round(W / 6));
  for (let x = 16; x < W; x += postStep) {
    ctx.fillStyle = '#bdaaa1';
    ctx.fillRect(x, railY - 6, 12, floorY - railY + 4);
    ctx.fillStyle = '#7c6a6b';
    ctx.fillRect(x + 9, railY - 6, 3, floorY - railY + 4);
    ctx.fillStyle = '#e5d8cd';
    ctx.fillRect(x - 2, railY - 9, 16, 4);
  }
  for (let x = 36; x < W; x += 22) {
    ctx.fillStyle = '#9e8b87';
    ctx.fillRect(x, railY + 11, 5, floorY - railY - 19);
  }

  // Warm stone lantern post beside left terrace balustrade (unobstructed by age pills)
  const lx = Math.round(W * 0.19);
  const ly = railY - 30;
  ctx.fillStyle = '#33242a';
  ctx.fillRect(lx, ly + 18, 12, floorY - ly - 18);
  ctx.fillStyle = '#473338';
  ctx.fillRect(lx - 5, ly + 4, 22, 16);
  ctx.fillStyle = '#ffd97d';
  ctx.fillRect(lx - 1, ly + 7, 14, 10);
  ctx.fillStyle = '#2b1d24';
  ctx.fillRect(lx - 9, ly, 30, 5);
  ctx.fillRect(lx - 5, ly - 4, 22, 4);
  // Soft warm lantern halo
  const lanGlow = ctx.createRadialGradient(lx + 6, ly + 12, 3, lx + 6, ly + 12, 36);
  lanGlow.addColorStop(0, 'rgba(255, 220, 130, 0.34)');
  lanGlow.addColorStop(1, 'rgba(255, 220, 130, 0)');
  ctx.fillStyle = lanGlow;
  ctx.fillRect(lx - 32, ly - 24, 76, 76);

  // Classic Chinese lacquer pavilion pillar & upturned corner eaves peeking on far right
  const pavX = Math.round(W * 0.88);
  const pavTop = railY - 62;
  ctx.fillStyle = '#23161b';
  ctx.fillRect(pavX + 10, pavTop + 14, W - pavX, floorY - pavTop - 14);
  ctx.fillStyle = '#6e2121';
  ctx.fillRect(pavX + 14, pavTop + 18, 10, floorY - pavTop - 18);
  // Upturned dark roof eaves with subtle antique gold trim
  ctx.fillStyle = '#1b1521';
  ctx.fillRect(pavX - 6, pavTop + 6, W - pavX + 6, 8);
  ctx.fillRect(pavX - 12, pavTop + 2, 18, 5);
  ctx.fillStyle = '#c9a252';
  ctx.fillRect(pavX - 6, pavTop + 14, W - pavX + 6, 2);

  // 7. Flat Horizontal Carved Flagstone Terrace Floor (Bottom 23% — 100% Eye-Level!)
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, H);
  floorGrad.addColorStop(0, '#8d7a7f');
  floorGrad.addColorStop(0.5, '#76646c');
  floorGrad.addColorStop(1, '#584952');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, W, H - floorY);

  // Horizontal stone flagstone courses & staggered joints
  const rowCount = 5;
  for (let r = 0; r < rowCount; r++) {
    const ry = floorY + Math.round(((r + 1) / rowCount) * (H - floorY));
    ctx.fillStyle = 'rgba(42, 30, 38, 0.45)';
    ctx.fillRect(0, ry, W, 2);
    ctx.fillStyle = 'rgba(232, 214, 206, 0.14)';
    ctx.fillRect(0, ry + 2, W, 1);

    const prevY = floorY + Math.round((r / rowCount) * (H - floorY));
    const tileW = 54 + r * 12;
    const offset = (r % 2) * (tileW / 2);
    for (let tx = offset; tx < W; tx += tileW) {
      ctx.fillStyle = 'rgba(42, 30, 38, 0.38)';
      ctx.fillRect(Math.round(tx), prevY, 2, ry - prevY);
    }
  }
}

type StudioTab = 'self' | 'hair' | 'face' | 'outfit' | 'birth' | 'traits';

export const CharacterCustomizerPanel: React.FC<CharacterCustomizerPanelProps> = ({
  initialName,
  initialAppearance,
  creating = false,
  disabled = false,
  onCancel,
  cancelLabel = 'กลับหน้าหลัก',
  onPointsSummaryChange,
  onConfirm,
}) => {
  const [name, setName] = useState<string>(initialName);
  const [creationMode, setCreationMode] = useState<CreationMode>('custom_full');
  const [appearance, setAppearance] = useState<CharacterAppearance>(() =>
    initialAppearance ? normalizeAppearance(initialAppearance) : createDefaultAppearance('male')
  );
  const [selectedOriginId, setSelectedOriginId] = useState<string>(ORIGINS[0]?.id || 'village_youth');
  const [selectedTalentIds, setSelectedTalentIds] = useState<string[]>([
    'quiet_zen',
    'mountain_walker',
  ]);
  const [activeTab, setActiveTab] = useState<StudioTab>('self');
  const [previewPose, setPreviewPose] = useState<CharacterPose>('idle');
  const [previewFacing, setPreviewFacing] = useState<'left' | 'right'>('right');
  const [previewAgeStage, setPreviewAgeStage] = useState<AgeStage>('adult');
  const [rerollCount, setRerollCount] = useState<number>(0);

  const usedDestinyPoints = useMemo(() => {
    const originCost = ORIGIN_POINT_COST[selectedOriginId] ?? 0;
    const talentCost = selectedTalentIds.reduce((sum, id) => {
      const t = TALENTS.find((item) => item.id === id);
      return sum + (t ? TALENT_POINT_COST[t.rarity] : 0);
    }, 0);
    return originCost + talentCost;
  }, [selectedOriginId, selectedTalentIds]);

  const remainingPoints = DESTINY_MAX_POINTS - usedDestinyPoints;

  useEffect(() => {
    onPointsSummaryChange?.({
      remaining: remainingPoints,
      max: DESTINY_MAX_POINTS,
      mode: creationMode,
    });
  }, [remainingPoints, creationMode, onPointsSummaryChange]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewRef = useRef({
    appearance,
    previewPose,
    previewFacing,
    previewAgeStage,
    creationMode,
    selectedOriginId,
  });
  previewRef.current = {
    appearance,
    previewPose,
    previewFacing,
    previewAgeStage,
    creationMode,
    selectedOriginId,
  };

  useEffect(() => {
    ensureMaleAdultSpritesLoaded();
    void preloadSingleImage(MALE_INFANT_SPRITE_SRC);
    void preloadSingleImage(ADULT_EYES_SPRITE_SRC);
    void preloadSingleImage(ADULT_BROWS_SPRITE_SRC);
    void preloadSingleImage(ADULT_MOUTHS_SPRITE_SRC);
    void preloadSingleImage(ADULT_STD_HAIR_SPRITE_SRC);
    void preloadSingleImage(ADULT_STD_HAIR_RED_SPRITE_SRC);
    void preloadSingleImage(ADULT_STD_HAIR_BLUE_SPRITE_SRC);
    void preloadSingleImage(ADULT_STD_HAIR_WHITE_SPRITE_SRC);
    void preloadSingleImage(ADULT_FLY_HAIR_SPRITE_SRC);
  }, []);

  useEffect(() => {
    if (previewAgeStage === 'infant' && (previewPose === 'sword' || previewPose === 'sword_flight')) {
      setPreviewPose('idle');
    }
  }, [previewAgeStage, previewPose]);

  // Live crisp preview loop on Dusk Mountain & Stone Terrace Stage
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const loop = () => {
      tick += 1;
      const {
        appearance: app,
        previewPose: pose,
        previewFacing: facing,
        previewAgeStage: stageId,
        creationMode: mode,
        selectedOriginId: originId,
      } = previewRef.current;

      const W = canvas.width;
      const H = canvas.height;
      ctx.save();
      drawDuskTerraceBackdrop(ctx, W, H, tick);
      ctx.restore();

      const ageMeta = PREVIEW_AGE_STAGES.find((a) => a.id === stageId);
      const visualAge = ageMeta?.age ?? 22;
      const isInfant = stageId === 'infant';
      const isFly = !isInfant && (pose === 'sword_flight' || pose === 'qinggong');
      const isMartial = !isInfant && (pose === 'meditate' || pose === 'sword' || pose === 'sword_flight');
      const previewRoyalRole =
        mode === 'custom_full' && originId === 'imperial_royal'
          ? app.gender === 'female'
            ? 'princess'
            : 'prince'
          : undefined;
      const isCultivator =
        isMartial ||
        app.outfitId === 'cultivator' ||
        app.outfitId === 'celestial' ||
        app.outfitId === 'demonic';

      const animFrame =
        pose === 'walk'
          ? Math.floor((tick / 12) % 4)
          : pose === 'sword'
            ? Math.floor((tick / 10) % 5)
            : 0;

      const feetY = isFly ? Math.round(H * 0.84 + Math.sin(tick * 0.1) * 7) : Math.round(H * 0.89);
      const scale = isFly ? 5.2 : isInfant ? 5.5 : 5.55;

      drawPixelCharacter(ctx, {
        centerX: Math.round(W * 0.5),
        feetY,
        scale,
        facing,
        pose,
        flyMode: isFly ? 'directional' : undefined,
        animFrame,
        tick,
        appearance: app,
        ageStage: stageId,
        visualAge,
        forceWhiteHair: stageId === 'elderly',
        isCultivator,
        cultivationPath: app.outfitId === 'demonic' ? 'demonic' : 'orthodox',
        realmIndex: isMartial ? SWORD_FLIGHT_REALM_INDEX : 0,
        royalRole: previewRoyalRole,
        showGroundShadow: !isFly,
        showQiAura: isCultivator,
        showSpecialEffects: false,
        allowPreviewSpecialPoses: true,
        useMaleAdultSpriteSheet: true,
      });

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleRandomName = () => {
    const candidates = RANDOM_THAI_NAMES.filter((n) => n !== name);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] || RANDOM_THAI_NAMES[0];
    setName(pick);
  };

  const handleRandomizeLooks = () => {
    setAppearance((prev) => randomizeAppearance(prev.gender));
  };

  const handleSelectOrigin = (originId: string) => {
    setCreationMode('custom_full');
    const nextOriginCost = ORIGIN_POINT_COST[originId] ?? 0;
    const currentTalentCost = selectedTalentIds.reduce((sum, id) => {
      const t = TALENTS.find((item) => item.id === id);
      return sum + (t ? TALENT_POINT_COST[t.rarity] : 0);
    }, 0);
    if (nextOriginCost + currentTalentCost <= DESTINY_MAX_POINTS) {
      setSelectedOriginId(originId);
      return;
    }
    const kept: string[] = [];
    let running = nextOriginCost;
    for (const id of selectedTalentIds) {
      const t = TALENTS.find((item) => item.id === id);
      const cost = t ? TALENT_POINT_COST[t.rarity] : 0;
      if (running + cost <= DESTINY_MAX_POINTS) {
        kept.push(id);
        running += cost;
      }
    }
    setSelectedOriginId(originId);
    setSelectedTalentIds(kept);
  };

  const handleToggleTalent = (talentId: string) => {
    setCreationMode('custom_full');
    if (selectedTalentIds.includes(talentId)) {
      setSelectedTalentIds((prev) => prev.filter((id) => id !== talentId));
      return;
    }
    if (selectedTalentIds.length >= 3) return;
    const t = TALENTS.find((item) => item.id === talentId);
    if (!t) return;
    const cost = TALENT_POINT_COST[t.rarity];
    if (usedDestinyPoints + cost > DESTINY_MAX_POINTS) return;
    setSelectedTalentIds((prev) => [...prev, talentId]);
  };

  const handleRerollTalents = () => {
    setCreationMode('custom_full');
    const originCost = ORIGIN_POINT_COST[selectedOriginId] ?? 0;
    let budget = DESTINY_MAX_POINTS - originCost;
    const shuffled = [...TALENTS].sort(() => Math.random() - 0.5);
    const picked: string[] = [];
    for (const t of shuffled) {
      if (picked.length >= 3) break;
      const c = TALENT_POINT_COST[t.rarity];
      if (c <= budget) {
        picked.push(t.id);
        budget -= c;
      }
    }
    setSelectedTalentIds(picked);
    setRerollCount((c) => c + 1);
  };

  const sanitizeAppearance = (raw: CharacterAppearance): CharacterAppearance => {
    const norm = normalizeAppearance(raw);
    const safeHeadgear =
      norm.headgearId === 'royal_crown' || norm.headgearId === 'gold_circlet'
        ? 'auto'
        : norm.headgearId;
    const safeOutfit = norm.outfitId === 'royal' ? 'peasant' : norm.outfitId;
    return {
      ...norm,
      headgearId: safeHeadgear,
      outfitId: safeOutfit,
      outfitIndex: norm.outfitId === 'royal' ? 0 : norm.outfitIndex,
    };
  };

  const handleFinish = () => {
    const cleanName = name.trim() || RANDOM_THAI_NAMES[0];
    if (creating || disabled) return;

    if (creationMode === 'fate') {
      const randGender = Math.random() < 0.5 ? 'male' : 'female';
      onConfirm(cleanName, sanitizeAppearance(randomizeAppearance(randGender)));
      return;
    }

    if (creationMode === 'custom_full') {
      const chosenTalents = selectedTalentIds.length > 0 ? [...selectedTalentIds] : ['quiet_zen'];
      onConfirm(cleanName, sanitizeAppearance(appearance), {
        originId: selectedOriginId,
        talentIds: chosenTalents,
      });
      return;
    }

    onConfirm(cleanName, sanitizeAppearance(appearance));
  };

  const safeOutfits = useMemo(
    () => OUTFIT_ARCHETYPES.filter((o) => o.id !== 'royal'),
    []
  );
  const safeHeadgear = useMemo(
    () => HEADGEAR_STYLES.filter((h) => h.id !== 'royal_crown' && h.id !== 'gold_circlet'),
    []
  );

  const TABS: { id: StudioTab; label: string }[] = [
    { id: 'self', label: 'ตัวตน' },
    { id: 'hair', label: 'ทรงผม' },
    { id: 'face', label: 'ใบหน้า' },
    { id: 'outfit', label: 'อาภรณ์' },
    { id: 'birth', label: 'ชาติกำเนิด' },
    { id: 'traits', label: 'พรสวรรค์' },
  ];

  return (
    <div
      data-testid="xian-character-studio"
      className="flex-1 min-h-0 flex flex-col lg:flex-row bg-[#150f0e] text-[#f3ead8] overflow-hidden"
    >
      {/* ================================================================
          LEFT PANE (~44%): LIVE DUSK TERRACE CHARACTER STAGE
          ================================================================ */}
      <div className="relative lg:w-[44%] xl:w-[45%] min-h-[300px] sm:min-h-[360px] lg:min-h-0 bg-[#241a2b] border-b lg:border-b-0 lg:border-r border-[#4e4036] overflow-hidden shrink-0">
        <canvas
          ref={canvasRef}
          width={480}
          height={560}
          className="w-full h-full object-cover block"
          aria-label="ตัวอย่างตัวละคร"
        />

        {/* Top-Right Randomize Looks Button */}
        <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRandomizeLooks}
            className="xian-chip min-h-[32px] px-2.5 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Dices className="w-3.5 h-3.5 text-[#e2bc6b]" />
            <span>สุ่มรูปลักษณ์</span>
          </button>
        </div>

        {/* Floating Left Vertical Stack: 6 Age Stages (Way of Xian style!) */}
        <div className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-1.5 w-[72px]">
          {PREVIEW_AGE_STAGES.map((st) => {
            const active = previewAgeStage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setPreviewAgeStage(st.id)}
                className={`py-1.5 px-2 text-[11px] font-xian font-semibold text-center cursor-pointer transition-colors ${
                  active ? 'xian-btn-active' : 'xian-chip text-[#d8ccb8]'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>

        {/* Floating Right Vertical Stack: Facing Flip & Poses */}
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-1.5 w-[72px]">
          <button
            type="button"
            onClick={() => setPreviewFacing((f) => (f === 'right' ? 'left' : 'right'))}
            className="xian-chip py-1.5 px-2 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            title="พลิกด้านซ้าย/ขวา"
          >
            <FlipHorizontal2 className="w-3 h-3 text-[#e2bc6b]" />
            <span>{previewFacing === 'right' ? 'ขวา' : 'ซ้าย'}</span>
          </button>
          {PREVIEW_POSES.map((p) => {
            const disabledPose =
              previewAgeStage === 'infant' && (p.id === 'sword' || p.id === 'sword_flight');
            const active = previewPose === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={disabledPose}
                onClick={() => setPreviewPose(p.id)}
                className={`py-1.5 px-2 text-[11px] font-xian font-semibold text-center cursor-pointer transition-colors ${
                  active
                    ? 'xian-btn-active'
                    : disabledPose
                      ? 'xian-chip opacity-35 cursor-not-allowed'
                      : 'xian-chip text-[#d8ccb8]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================
          RIGHT PANE (~56%): DARK LACQUER 6-TAB CUSTOMIZATION PANEL
          ================================================================ */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#171110]">
        {/* 6 Horizontal Gold-Underlined Tabs */}
        <div className="grid grid-cols-6 border-b border-[#4e4036] bg-[#130e0d] shrink-0">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`py-3 px-1 text-xs sm:text-[13px] font-xian font-semibold text-center transition-colors cursor-pointer border-r last:border-r-0 border-[#362b25] relative ${
                  active
                    ? 'bg-[#461b1b] text-[#fff6df]'
                    : 'text-[#bfb09e] hover:bg-[#221917] hover:text-[#f3ead8]'
                }`}
              >
                <span className="truncate block">{t.label}</span>
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[3px] bg-[#e2bc6b]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto xian-scrollbar p-4 sm:p-5 space-y-5">
          {/* TAB 1: SELF (Name, Creation Mode, Gender, Skin Tone) */}
          {activeTab === 'self' && (
            <div className="space-y-5">
              {/* Name Input */}
              <div className="space-y-2">
                <label
                  htmlFor="xian-creator-name"
                  className="block text-xs font-xian font-semibold text-[#e2bc6b] tracking-wide"
                >
                  นามผู้ฝึกตน
                </label>
                <div className="flex gap-2">
                  <input
                    id="xian-creator-name"
                    type="text"
                    maxLength={24}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="กรอกนามผู้ฝึกตน (เว้นว่างให้ฟ้าลิขิต)"
                    className="xian-input flex-1 min-w-0 min-h-[42px] px-3 text-sm font-semibold"
                  />
                  <button
                    type="button"
                    onClick={handleRandomName}
                    className="xian-btn min-h-[42px] px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Dices className="w-4 h-4 text-[#e2bc6b]" />
                    <span>สุ่มชื่อ</span>
                  </button>
                </div>
              </div>

              {/* Sex Selector */}
              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">เพศ</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'male', label: 'บุรุษ (ชาย)' },
                      { id: 'female', label: 'สตรี (หญิง)' },
                    ] as const
                  ).map((g) => {
                    const active = appearance.gender === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setAppearance((prev) => ({ ...prev, gender: g.id }))}
                        className={`min-h-[42px] px-3 text-xs sm:text-sm font-xian font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                          active ? 'xian-btn-active' : 'xian-btn'
                        }`}
                      >
                        <UserIcon className="w-4 h-4 text-[#e2bc6b]" />
                        <span>{g.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Skin Tones */}
              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">โทนสีผิว</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SKIN_TONES.map((tone) => {
                    const active = appearance.skinColor === tone.color;
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            skinColorId: tone.id,
                            skinColor: tone.color,
                          }))
                        }
                        className={`p-2.5 text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-[3px] shrink-0 border border-black/40 shadow-inner"
                          style={{ backgroundColor: tone.color }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f5ecda] truncate">{tone.name}</div>
                          <div className="text-[10px] text-[#a99a8a] truncate">{tone.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Creation Mode Selector */}
              <div className="space-y-2 pt-2 border-t border-[#342a24]">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">
                  วิธีเริ่มต้นชะตาชีวิต
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: 'custom_full',
                        title: 'กำหนดชะตาเอง',
                        desc: 'เลือกตระกูลและพรสวรรค์ (10 แต้ม)',
                      },
                      {
                        id: 'custom_look',
                        title: 'ออกแบบโฉมหน้า',
                        desc: 'แต่งหน้าตาเอง ที่เหลือฟ้าลิขิต',
                      },
                      {
                        id: 'fate',
                        title: 'สุ่มฟ้าลิขิตทั้งหมด',
                        desc: 'สุ่มเพศ โฉมหน้า ตระกูล และพรสวรรค์',
                      },
                    ] as const
                  ).map((m) => {
                    const active = creationMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCreationMode(m.id)}
                        className={`p-3 text-left cursor-pointer transition-colors ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <div className="text-xs font-xian font-bold text-[#f7eedc]">{m.title}</div>
                        <div className="text-[10px] text-[#b3a493] mt-0.5 leading-snug">{m.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HAIR (Color, Back Hairstyle, Headgear) */}
          {activeTab === 'hair' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">สีผม</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ADULT_HAIR_COLORS.map((hc) => {
                    const active = (appearance.adultHairIndex ?? 1) === hc.index;
                    return (
                      <button
                        key={hc.id}
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            adultHairIndex: hc.index,
                            hairColor: hc.hex,
                            hairColorId: hc.id,
                          }))
                        }
                        className={`p-2.5 flex items-center gap-2 cursor-pointer ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-[#e2bc6b]/50 shrink-0"
                          style={{ backgroundColor: hc.hex }}
                        />
                        <span className="text-xs font-semibold truncate">{hc.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">ทรงผม</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {HAIR_BACK_STYLES.map((hb) => {
                    const active = appearance.hairBackId === hb.id;
                    return (
                      <button
                        key={hb.id}
                        type="button"
                        onClick={() => setAppearance((prev) => ({ ...prev, hairBackId: hb.id }))}
                        className={`p-2.5 text-left cursor-pointer ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#f5ecda] truncate">{hb.name}</div>
                        <div className="text-[10px] text-[#a99a8a] line-clamp-1 mt-0.5">{hb.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">เครื่องประดับศีรษะ</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {safeHeadgear.map((hg) => {
                    const active = (appearance.headgearId || 'auto') === hg.id;
                    return (
                      <button
                        key={hg.id}
                        type="button"
                        onClick={() => setAppearance((prev) => ({ ...prev, headgearId: hg.id }))}
                        className={`p-2.5 text-left cursor-pointer ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#f5ecda] truncate">{hg.name}</div>
                        <div className="text-[10px] text-[#a99a8a] line-clamp-1 mt-0.5">{hg.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FACE (Eyes, Eyebrows, Mouth) */}
          {activeTab === 'face' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">สีและรูปดวงตา</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ADULT_EYE_OPTIONS.map((eye) => {
                    const active = (appearance.adultEyeIndex ?? 0) === eye.index;
                    return (
                      <button
                        key={eye.index}
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            adultEyeIndex: eye.index,
                            eyeColor: eye.hex || prev.eyeColor,
                          }))
                        }
                        className={`p-2 text-center space-y-1 cursor-pointer ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <div className="rounded-[2px] bg-[#f4ead8] py-1">
                          <SpriteCropThumb src={ADULT_EYES_SPRITE_SRC} crop={eye.crop} width={58} height={20} />
                        </div>
                        <div className="text-[11px] font-semibold text-[#f5ecda]">{eye.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">สีคิ้ว</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ADULT_BROW_OPTIONS.map((brow) => {
                    const active = (appearance.adultBrowIndex ?? 0) === brow.index;
                    return (
                      <button
                        key={brow.index}
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({ ...prev, adultBrowIndex: brow.index }))
                        }
                        className={`p-2 flex items-center gap-2 cursor-pointer ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: brow.hex }}
                        />
                        <span className="text-[11px] font-semibold truncate">{brow.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">สีหน้า / รอยยิ้ม</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ADULT_MOUTH_OPTIONS.map((mouth) => {
                    const active = (appearance.adultMouthIndex ?? 0) === mouth.index;
                    return (
                      <button
                        key={mouth.index}
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            adultMouthIndex: mouth.index,
                            mouthIndex: mouth.index,
                          }))
                        }
                        className={`p-2 text-center space-y-1 cursor-pointer ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <div className="rounded-[2px] bg-[#f4ead8] py-1">
                          <SpriteCropThumb src={ADULT_MOUTHS_SPRITE_SRC} crop={mouth.crop} width={36} height={20} />
                        </div>
                        <div className="text-[11px] font-semibold text-[#f5ecda]">{mouth.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: OUTFIT */}
          {activeTab === 'outfit' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">รูปแบบอาภรณ์</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {safeOutfits.map((outfit) => {
                    const active = appearance.outfitId === outfit.id;
                    return (
                      <button
                        key={outfit.id}
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            outfitId: outfit.id as OutfitArchetypeId,
                            outfitIndex: outfit.outfitIndex,
                            outfitPrimaryColor: outfit.defaultPrimary,
                            outfitSecondaryColor: outfit.defaultSecondary,
                            autoOutfit: false,
                          }))
                        }
                        className={`p-2.5 text-left flex items-center gap-2.5 cursor-pointer ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-[3px] border border-[#e2bc6b]/40 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${outfit.defaultPrimary} 55%, ${outfit.defaultSecondary} 55%)`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f5ecda] truncate">{outfit.name}</div>
                          <div className="text-[10px] text-[#a99a8a] truncate">{outfit.tag}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-xian font-semibold text-[#e2bc6b]">ชุดโทนสีอาภรณ์</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {OUTFIT_COLOR_PRESETS.map((preset) => {
                    const active =
                      appearance.outfitPrimaryColor === preset.primary &&
                      appearance.outfitSecondaryColor === preset.secondary;
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            outfitPrimaryColor: preset.primary,
                            outfitSecondaryColor: preset.secondary,
                            autoOutfit: false,
                          }))
                        }
                        className={`p-2 flex items-center gap-2 cursor-pointer ${
                          active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-white/30 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${preset.primary} 50%, ${preset.secondary} 50%)`,
                          }}
                        />
                        <span className="text-[11px] font-semibold truncate">{preset.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: BIRTH / FAMILY ORIGIN */}
          {activeTab === 'birth' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <div className="text-sm font-xian font-bold text-[#f7eedc]">
                    ชาติกำเนิดและตระกูลเริ่มต้น
                  </div>
                  <div className="text-[11px] text-[#a99a8a]">
                    เลือกพื้นเพการถือกำเนิด (ใช้แต้มชะตาร่วมกับพรสวรรค์ · คงเหลือ {remainingPoints}/{DESTINY_MAX_POINTS} แต้ม)
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ORIGINS.map((org) => {
                  const cost = ORIGIN_POINT_COST[org.id] ?? 0;
                  const active = creationMode === 'custom_full' && selectedOriginId === org.id;
                  return (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => handleSelectOrigin(org.id)}
                      className={`p-3.5 text-left relative cursor-pointer transition-colors ${
                        active ? 'xian-card-selected' : 'xian-card hover:border-[#8e7863]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-sm font-xian font-bold text-[#fff4d9] truncate">
                          {org.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-[2px] bg-[#120d0c] border border-[#8a7048] font-num text-[10px] font-bold text-[#e8c468] shrink-0">
                          {cost === 0 ? 'ฟรี' : `${cost} แต้ม`}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#bfb09e] leading-relaxed">
                        {org.description}
                      </p>
                      <div className="mt-2 pt-2 border-t border-[#3b2f28] flex flex-wrap gap-2 text-[10px] font-num text-[#d9c4a3]">
                        <span>เงินต้น {org.startingSilver} ตำลึง</span>
                        {org.startingStones > 0 && <span>· หินวิญญาณ {org.startingStones}</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: TRAITS / TALENTS (Exact 3-Column Dark Lacquer Grid!) */}
          {activeTab === 'traits' && (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <div className="font-xian text-sm font-bold text-[#fff4d9]">
                  แต้มชะตาคงเหลือ:{' '}
                  <span className="font-num text-[#e8c468]">
                    {remainingPoints} / {DESTINY_MAX_POINTS}
                  </span>
                </div>
                <div className="text-[11px] text-[#a99a8a]">
                  เลือกพรสวรรค์ติดตัวได้สูงสุด 3 อย่าง ({selectedTalentIds.length}/3 ที่เลือกไว้)
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleRerollTalents}
                  className="xian-btn min-h-[36px] px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Dices className="w-4 h-4 text-[#e2bc6b]" />
                  <span>สุ่มพรสวรรค์</span>
                </button>
                <span className="text-[11px] text-[#9e8e7e] font-num">
                  สุ่มไปแล้ว {rerollCount} ครั้ง
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {TALENTS.map((talent) => {
                  const cost = TALENT_POINT_COST[talent.rarity];
                  const selected = selectedTalentIds.includes(talent.id);
                  const canAfford =
                    selected || (selectedTalentIds.length < 3 && usedDestinyPoints + cost <= DESTINY_MAX_POINTS);

                  return (
                    <button
                      key={talent.id}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleToggleTalent(talent.id)}
                      className={`p-3 text-center relative flex flex-col items-center justify-between gap-1.5 min-h-[118px] transition-colors ${
                        selected
                          ? 'xian-card-selected cursor-pointer'
                          : canAfford
                            ? 'xian-card hover:border-[#9e856c] cursor-pointer'
                            : 'xian-card opacity-40 cursor-not-allowed'
                      }`}
                    >
                      {/* Top-left cost badge & top-right rarity tag */}
                      <div className="w-full flex items-center justify-between gap-1">
                        <span className="w-5 h-5 rounded-full bg-[#120d0c] border border-[#735f4d] font-num text-[10px] font-bold text-[#e8c468] flex items-center justify-center">
                          {cost}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-[2px] border text-[9px] font-semibold bg-[#120d0c]/80 ${RARITY_BADGE_COLORS[talent.rarity]}`}
                        >
                          {RARITY_LABELS[talent.rarity]}
                        </span>
                      </div>

                      <div className="my-0.5">{renderTalentIcon(talent.id, selected)}</div>

                      <div className="font-xian text-xs font-bold text-[#fff5dd] leading-snug">
                        {talent.name}
                      </div>
                      <p className="text-[10px] text-[#b4a493] leading-snug line-clamp-2">
                        {talent.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Footer (Matches Way of Xian "Close" + Crimson "Begin life"!) */}
        <div className="px-4 py-3 bg-[#120d0c] border-t border-[#4b3e34] flex items-center gap-2.5 shrink-0">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="xian-btn min-h-[46px] px-5 sm:px-7 font-xian text-sm font-semibold shrink-0 cursor-pointer"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            disabled={creating || disabled}
            onClick={handleFinish}
            className="xian-btn-crimson flex-1 min-h-[46px] px-5 font-xian text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{creating ? 'กำลังสร้างชะตาชีวิต...' : 'เริ่มต้นชีวิตใหม่'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
