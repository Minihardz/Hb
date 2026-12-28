import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  ADULT_HAIR_STYLES,
  ADULT_MOUTH_OPTIONS,
  CHILD_BROW_OPTIONS,
  CHILD_EYE_OPTIONS,
  CHILD_HAIR_OPTIONS,
  CHILD_MOUTH_OPTIONS,
  FACE_SHAPES,
  MALE_CHILD_SPRITE_ASSETS,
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
import { ensureMaleChildSpritesLoaded } from '../utils/maleChildSpriteRenderer';
import { ensureMaleAdultSpritesLoaded } from '../utils/maleAdultSpriteRenderer';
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
  MALE_INFANT_SPRITE_SRC,
  VILLAGE_BG_SRC,
  getPreloadedImage,
  preloadSingleImage,
} from '../utils/assetPreloader';
import {
  AgeStage,
  computeTonePalette,
  drawPixelCharacter,
} from '../utils/pixelCharacterRenderer';
import { drawLinelessSceneBackground } from '../utils/pixelSceneRenderer';
import {
  PixelBrushIcon,
  PixelCompassIcon,
  PixelDiceIcon,
  PixelFlipIcon,
  PixelLoaderIcon,
  PixelSparkleIcon,
  PixelTaijiIcon,
} from './PixelIcons';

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
  onConfirm: (
    name: string,
    appearance: CharacterAppearance,
    customLife?: CustomLifeSelection
  ) => void;
}

interface PreviewPoseButton {
  id: CharacterPose;
  label: string;
  hint?: string;
}

const CHILD_PREVIEW_POSES: PreviewPoseButton[] = [
  { id: 'idle', label: 'ยืน' },
  { id: 'walk', label: 'เดิน' },
  { id: 'qinggong', label: 'บิน', hint: 'เฉพาะเซียน' },
  { id: 'meditate', label: 'นั่งสมาธิ', hint: 'ฝึกปราณเซียน' },
];

const INFANT_PREVIEW_POSES: PreviewPoseButton[] = [
  { id: 'idle', label: 'ยืนนิ่ง' },
  { id: 'walk', label: 'เดิน' },
  { id: 'meditate', label: 'นั่ง' },
  { id: 'qinggong', label: 'คลาน' },
  { id: 'sleep', label: 'นอนหลับ' },
];

type InfantPreviewClass = 'auto' | 'bare' | OutfitArchetypeId;

const INFANT_CLASS_PREVIEW_OPTIONS: { id: InfantPreviewClass; label: string }[] = [
  { id: 'auto', label: 'ตามที่เลือก' },
  { id: 'bare', label: 'ตัวเปล่า' },
  { id: 'royal', label: 'ราชวงศ์' },
  { id: 'official', label: 'ขุนนาง' },
  { id: 'cultivator', label: 'เซียน' },
  { id: 'demonic', label: 'มาร' },
  { id: 'peasant', label: 'ชาวนา' },
];

const FULL_PREVIEW_POSES: PreviewPoseButton[] = [
  { id: 'idle', label: 'ยืนนิ่ง' },
  { id: 'walk', label: 'เดิน' },
  { id: 'meditate', label: 'นั่งสมาธิ' },
  { id: 'sword', label: 'ฝึกกระบี่' },
  { id: 'qinggong', label: 'ลอยตัวนิ่ง' },
  { id: 'sword_flight', label: 'เหาะเหิน' },
];

const PREVIEW_AGE_STAGES: { id: AgeStage; label: string; age: number }[] = [
  { id: 'infant', label: 'ทารก', age: 1 },
  { id: 'child', label: 'วัยเด็ก', age: 4 },
  { id: 'youth', label: 'วัยเยาว์', age: 12 },
  { id: 'adult', label: 'ผู้ใหญ่', age: 22 },
  { id: 'elderly', label: 'ชรา', age: 62 },
];

const CHILD_BODY_THUMB_CROP: SpriteCropRect = { sx: 50, sy: 445, sw: 138, sh: 294 };
const CHILD_OUTFIT_THUMB_CROP: SpriteCropRect = { sx: 57, sy: 576, sw: 133, sh: 163 };

const DESTINY_MAX_POINTS = 10;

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

const spriteImageCache = new Map<string, HTMLImageElement>();

interface SpriteCropThumbProps {
  src: string;
  crop: SpriteCropRect;
  width?: number;
  height?: number;
  className?: string;
}

const SpriteCropThumb: React.FC<SpriteCropThumbProps> = ({
  src,
  crop,
  width = 48,
  height = 48,
  className = '',
}) => {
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
      const pad = 4;
      const availW = canvas.width - pad * 2;
      const availH = canvas.height - pad * 2;
      const ratio = Math.min(availW / crop.sw, availH / crop.sh);
      const dw = crop.sw * ratio;
      const dh = crop.sh * ratio;
      const dx = (canvas.width - dw) / 2;
      const dy = (canvas.height - dh) / 2;
      ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh);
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
      className={className}
      style={{ width, height }}
    />
  );
};

type CustomizerTab = 'face' | 'hair' | 'outfit' | 'destiny';

export const CharacterCustomizerPanel: React.FC<CharacterCustomizerPanelProps> = ({
  initialName,
  initialAppearance,
  creating = false,
  disabled = false,
  onConfirm,
}) => {
  const [name, setName] = useState<string>(initialName);
  const [creationMode, setCreationMode] = useState<CreationMode>('custom_look');
  const [appearance, setAppearance] = useState<CharacterAppearance>(() =>
    initialAppearance ? normalizeAppearance(initialAppearance) : createDefaultAppearance('male')
  );
  const [selectedOriginId, setSelectedOriginId] = useState<string>(ORIGINS[0]?.id || 'village_youth');
  const [selectedTalentIds, setSelectedTalentIds] = useState<string[]>([
    'quiet_zen',
    'mountain_walker',
    'alchemy_flame',
  ]);
  const [activeTab, setActiveTab] = useState<CustomizerTab>('face');
  const [previewPose, setPreviewPose] = useState<CharacterPose>('idle');
  const [previewFacing, setPreviewFacing] = useState<'left' | 'right'>('right');
  const [previewAgeStage, setPreviewAgeStage] = useState<AgeStage>('adult');
  const [infantPreviewClass, setInfantPreviewClass] = useState<InfantPreviewClass>('auto');
  const [spritesReady, setSpritesReady] = useState<boolean>(true);

  const isMaleChildSpriteMode = false;
  const isMaleInfantPreviewMode =
    previewAgeStage === 'infant' && appearance.gender === 'male';

  const usedDestinyPoints = useMemo(() => {
    const originCost = ORIGIN_POINT_COST[selectedOriginId] ?? 0;
    const talentCost = selectedTalentIds.reduce((sum, id) => {
      const t = TALENTS.find((item) => item.id === id);
      return sum + (t ? TALENT_POINT_COST[t.rarity] : 0);
    }, 0);
    return originCost + talentCost;
  }, [selectedOriginId, selectedTalentIds]);

  const remainingPoints = DESTINY_MAX_POINTS - usedDestinyPoints;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewDataRef = useRef({
    appearance,
    previewPose,
    previewFacing,
    previewAgeStage,
    infantPreviewClass,
    creationMode,
    selectedOriginId,
    spritesReady,
  });
  previewDataRef.current = {
    appearance,
    previewPose,
    previewFacing,
    previewAgeStage,
    infantPreviewClass,
    creationMode,
    selectedOriginId,
    spritesReady,
  };

  useEffect(() => {
    ensureMaleChildSpritesLoaded(() => setSpritesReady(true));
    ensureMaleAdultSpritesLoaded(() => setSpritesReady(true));
    void preloadSingleImage(MALE_INFANT_SPRITE_SRC);
    void preloadSingleImage(VILLAGE_BG_SRC);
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
    if (isMaleChildSpriteMode && (previewPose === 'sword' || previewPose === 'sword_flight')) {
      setPreviewPose(previewPose === 'sword_flight' ? 'qinggong' : 'idle');
    }
    if (isMaleInfantPreviewMode && (previewPose === 'sword' || previewPose === 'sword_flight')) {
      setPreviewPose('idle');
    }
    if (!isMaleInfantPreviewMode && previewPose === 'sleep') {
      setPreviewPose('idle');
    }
  }, [isMaleChildSpriteMode, isMaleInfantPreviewMode, previewPose]);

  // Switch active tab automatically when switching between creation modes
  const handleSelectCreationMode = (mode: CreationMode) => {
    setCreationMode(mode);
    if (mode === 'custom_full') {
      setActiveTab('destiny');
    } else if (activeTab === 'destiny') {
      setActiveTab('face');
    }
  };

  // Real-time animated 2.5D diorama preview (320x384 canvas with Village Courtyard backdrop)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const renderPreview = () => {
      tick += 1;
      const {
        appearance: app,
        previewPose: pose,
        previewFacing: facing,
        previewAgeStage: stageId,
        infantPreviewClass: infantClass,
        creationMode: mode,
        selectedOriginId: originId,
      } = previewDataRef.current;

      const W = canvas.width; // 320
      const H = canvas.height; // 384

      // Render crisp vibrant lineless 2.5D palace chamber backdrop scaled cleanly into preview canvas
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(-160, 0);
      ctx.scale(1, H / 320);
      drawLinelessSceneBackground(ctx, 'royal_chamber', 'day', 'spring', tick);
      ctx.restore();

      const ageMeta = PREVIEW_AGE_STAGES.find((a) => a.id === stageId);
      const visualAge = ageMeta?.age ?? 4;

      const isMaleInfantStage = stageId === 'infant' && app.gender === 'male';
      const effectiveInfantClass = isMaleInfantStage ? infantClass : 'auto';
      const isInfantBare = effectiveInfantClass === 'bare';
      const baseRoyalRole =
        mode === 'custom_full' && originId === 'imperial_royal'
          ? app.gender === 'female'
            ? 'princess'
            : 'prince'
          : undefined;
      const previewRoyalRole =
        effectiveInfantClass === 'royal'
          ? 'prince'
          : effectiveInfantClass === 'auto'
            ? baseRoyalRole
            : undefined;
      const previewAppearance =
        effectiveInfantClass !== 'auto' && effectiveInfantClass !== 'bare'
          ? { ...app, outfitId: effectiveInfantClass }
          : app;

      const forceMartialPreview =
        !isMaleInfantStage &&
        (pose === 'meditate' || pose === 'sword' || pose === 'qinggong' || pose === 'sword_flight');
      const isCultivatorPreview =
        effectiveInfantClass === 'auto'
          ? forceMartialPreview ||
            previewAppearance.outfitId === 'cultivator' ||
            previewAppearance.outfitId === 'demonic'
          : effectiveInfantClass === 'cultivator' || effectiveInfantClass === 'demonic';

      const animFrame =
        pose === 'walk'
          ? Math.floor((tick / 12) % 4)
          : pose === 'sword'
            ? Math.floor((tick / 10) % 3)
            : pose === 'qinggong'
              ? Math.floor((tick / 12) % 2)
              : 0;

      const isFlyPose = !isMaleInfantStage && (pose === 'sword_flight' || pose === 'qinggong');
      const floatLift = isFlyPose ? Math.round(Math.sin(tick * 0.1) * 6) : 0;
      const baseFeetY = isFlyPose ? 334 + floatLift : 352;
      const previewScale = isFlyPose ? 4.4 : isMaleInfantStage ? 5.0 : 4.7;

      drawPixelCharacter(ctx, {
        centerX: W / 2,
        feetY: baseFeetY,
        scale: previewScale,
        facing,
        pose,
        flyMode: isFlyPose
          ? pose === 'qinggong'
            ? 'hover'
            : 'directional'
          : undefined,
        animFrame,
        tick,
        appearance: previewAppearance,
        ageStage: stageId,
        visualAge,
        isCultivator: isCultivatorPreview,
        cultivationPath: previewAppearance.outfitId === 'demonic' ? 'demonic' : 'orthodox',
        realmIndex: forceMartialPreview ? SWORD_FLIGHT_REALM_INDEX : 0,
        officialRank: effectiveInfantClass === 'official' ? 1 : 0,
        royalRole: previewRoyalRole,
        equippedWeaponId: undefined,
        activeEffectId: undefined,
        showGroundShadow: !isFlyPose && pose !== 'sleep',
        showQiAura: isCultivatorPreview && pose !== 'sleep',
        showSpecialEffects: false,
        allowPreviewSpecialPoses: true,
        useMaleAdultSpriteSheet: true,
        infantBareBody: isInfantBare,
      });

      rafId = window.requestAnimationFrame(renderPreview);
    };

    rafId = window.requestAnimationFrame(renderPreview);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const skinPalette = useMemo(
    () => computeTonePalette(appearance.skinColor || '#F5D2B8', true),
    [appearance.skinColor]
  );

  const handleGenderChange = (gender: 'male' | 'female') => {
    setAppearance((prev) => ({
      ...prev,
      gender,
    }));
  };

  const handleSelectOutfitArchetype = (outfitId: CharacterAppearance['outfitId']) => {
    const def = OUTFIT_ARCHETYPES.find((o) => o.id === outfitId);
    if (!def) return;
    setAppearance((prev) => ({
      ...prev,
      outfitId: def.id,
      outfitIndex: def.outfitIndex,
      outfitPrimaryColor: def.defaultPrimary,
      outfitSecondaryColor: def.defaultSecondary,
      autoOutfit: false,
    }));
  };

  const handleRandomizeAll = () => {
    setAppearance((prev) => randomizeAppearance(prev.gender));
  };

  const handleRandomName = () => {
    const candidates = RANDOM_THAI_NAMES.filter((n) => n !== name);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] || RANDOM_THAI_NAMES[0];
    setName(pick);
  };

  const handleSelectOrigin = (originId: string) => {
    const nextOriginCost = ORIGIN_POINT_COST[originId] ?? 0;
    const currentTalentCost = selectedTalentIds.reduce((sum, id) => {
      const t = TALENTS.find((item) => item.id === id);
      return sum + (t ? TALENT_POINT_COST[t.rarity] : 0);
    }, 0);
    if (nextOriginCost + currentTalentCost <= DESTINY_MAX_POINTS) {
      setSelectedOriginId(originId);
      return;
    }
    // Auto-trim highest-cost talents if origin cost pushes over 10 points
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

  const sanitizeCreatorAppearance = (raw: CharacterAppearance): CharacterAppearance => {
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
    const cleanName = name.trim();
    if (!cleanName || creating || disabled) return;

    if (creationMode === 'fate') {
      const randGender = Math.random() < 0.5 ? 'male' : 'female';
      onConfirm(cleanName, sanitizeCreatorAppearance(randomizeAppearance(randGender)));
      return;
    }

    if (creationMode === 'custom_full') {
      const chosenTalents = [...selectedTalentIds];
      if (chosenTalents.length === 0) {
        chosenTalents.push('quiet_zen');
      }
      onConfirm(cleanName, sanitizeCreatorAppearance(appearance), {
        originId: selectedOriginId,
        talentIds: chosenTalents,
      });
      return;
    }

    onConfirm(cleanName, sanitizeCreatorAppearance(appearance));
  };

  const poseButtons = isMaleInfantPreviewMode
    ? INFANT_PREVIEW_POSES
    : isMaleChildSpriteMode
      ? CHILD_PREVIEW_POSES
      : FULL_PREVIEW_POSES;

  const tabsList = useMemo(() => {
    const base = isMaleChildSpriteMode
      ? ([
          { id: 'face', label: 'ตา · คิ้ว · ปาก' },
          { id: 'hair', label: 'ทรงผม (6 สี)' },
          { id: 'outfit', label: 'ชุด / ตัวเปล่า' },
        ] as { id: CustomizerTab; label: string }[])
      : ([
          { id: 'face', label: 'ผม · ตา · คิ้ว · ปาก' },
          { id: 'hair', label: 'ทรงผม' },
          { id: 'outfit', label: 'ชุดและสีอาภรณ์' },
        ] as { id: CustomizerTab; label: string }[]);

    if (creationMode === 'custom_full') {
      return [
        { id: 'destiny' as CustomizerTab, label: `ตระกูล · พรสวรรค์ (${remainingPoints}/${DESTINY_MAX_POINTS})` },
        ...base,
      ];
    }
    return base;
  }, [isMaleChildSpriteMode, creationMode, remainingPoints]);

  return (
    <div className="wox-pixel-card overflow-hidden">
      {/* Studio Header + Way-of-Xian 3-Mode Creation Selector */}
      <div className="bg-[#f6f9f6] border-b-2 border-[#b8c7bf] p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[3px] bg-[#18382e] border-2 border-[#2c6b59] flex items-center justify-center shrink-0">
              <PixelBrushIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#1d2724] truncate">
                สร้างชีวิตใหม่ · เริ่มต้นวัย 0 ปี
              </h2>
              <p className="text-[11px] text-[#56655f] truncate">
                เลือกรูปแบบการถือกำเนิดและปรับแต่งรูปลักษณ์ก่อนก้าวเข้าสู่ยุทธภพ
              </p>
            </div>
          </div>
          {creationMode !== 'fate' && (
            <button
              type="button"
              onClick={handleRandomizeAll}
              className="wox-btn min-h-[34px] px-3 text-xs font-bold text-[#1d2724] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <PixelDiceIcon className="w-4 h-4" />
              สุ่มหน้าตาทั้งหมด
            </button>
          )}
        </div>

        {/* 3 Way-of-Xian Creation Modes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleSelectCreationMode('custom_look')}
            className={`min-h-[44px] px-3 py-2 rounded-[3px] border-2 text-left transition-colors cursor-pointer flex items-center gap-2 ${
              creationMode === 'custom_look'
                ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724] shadow-[inset_0_0_0_1px_#f6f9f6]'
                : 'wox-btn'
            }`}
          >
            <PixelBrushIcon className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">ออกแบบหน้าตา</div>
              <div
                className={`text-[10px] truncate ${
                  creationMode === 'custom_look' ? 'text-[#cbe0d7]' : 'text-[#56655f]'
                }`}
              >
                ที่เหลือให้ฟ้าลิขิต
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectCreationMode('fate')}
            className={`min-h-[44px] px-3 py-2 rounded-[3px] border-2 text-left transition-colors cursor-pointer flex items-center gap-2 ${
              creationMode === 'fate'
                ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724] shadow-[inset_0_0_0_1px_#f6f9f6]'
                : 'wox-btn'
            }`}
          >
            <PixelDiceIcon className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">สุ่มฟ้าลิขิต</div>
              <div
                className={`text-[10px] truncate ${
                  creationMode === 'fate' ? 'text-[#cbe0d7]' : 'text-[#56655f]'
                }`}
              >
                สุ่มทั้งหมดพร้อมเกิด
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectCreationMode('custom_full')}
            className={`min-h-[44px] px-3 py-2 rounded-[3px] border-2 text-left transition-colors cursor-pointer flex items-center gap-2 ${
              creationMode === 'custom_full'
                ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724] shadow-[inset_0_0_0_1px_#f6f9f6]'
                : 'wox-btn'
            }`}
          >
            <PixelCompassIcon className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">กำหนดชะตาเอง</div>
              <div
                className={`text-[10px] truncate ${
                  creationMode === 'custom_full' ? 'text-[#cbe0d7]' : 'text-[#56655f]'
                }`}
              >
                เลือกตระกูลและพรสวรรค์ (10 แต้ม)
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      {creationMode === 'fate' ? (
        /* FATE RANDOMIZED MODE (Way of Xian "Random Life" clean strip) */
        <div className="p-4 sm:p-5 bg-[#e9efea] space-y-4">
          <div className="wox-pixel-card p-4 space-y-3">
            <div>
              <label
                htmlFor="customizer-char-name-fate"
                className="block text-xs font-bold text-[#1d2724] mb-1.5"
              >
                นามผู้ฝึกตน
              </label>
              <div className="flex gap-2">
                <input
                  id="customizer-char-name-fate"
                  type="text"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="กรอกนามผู้ฝึกตน..."
                  className="flex-1 min-w-0 min-h-[42px] px-3 rounded-[3px] bg-white border-2 border-[#8ea398] text-sm font-bold text-[#1d2724] focus:outline-none focus:border-[#2c6b59]"
                />
                <button
                  type="button"
                  onClick={handleRandomName}
                  className="wox-btn min-h-[42px] px-3.5 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PixelDiceIcon className="w-4 h-4" />
                  สุ่มชื่อ
                </button>
              </div>
            </div>

            <div className="p-3 rounded-[3px] bg-[#e9efea] border border-[#b8c7bf] text-xs text-[#3b4a43] leading-relaxed space-y-1">
              <div className="font-bold text-[#1d2724] flex items-center gap-1.5">
                <PixelTaijiIcon className="w-4 h-4" />
                ลิขิตชะตาแห่งสวรรค์ (สุ่มทั้งหมดตอนถือกำเนิด)
              </div>
              <p>
                ระบบจะสุ่มเพศ รูปลักษณ์ ชาติกำเนิดตระกูล รากปราณวิญญาณ และพรสวรรค์ติดตัว 3 อย่างให้โดยอัตโนมัติ
                เทียบเท่าโหมดสุ่มชะตาชีวิตดั้งเดิมของยุทธภพ
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* APPEARANCE / FULL CUSTOMIZER WORKSPACE */
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 bg-[#e9efea]">
          {/* LEFT: Live 2.5D Diorama Preview */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="wox-pixel-card p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1d2724]">ตัวอย่างตัวละครบนฉากจริง</span>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewFacing((f) => (f === 'right' ? 'left' : 'right'))
                  }
                  className="wox-btn min-h-[32px] px-2.5 text-[11px] font-bold text-[#1d2724] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <PixelFlipIcon className="w-3.5 h-3.5" />
                  หัน{previewFacing === 'right' ? 'ซ้าย' : 'ขวา'}
                </button>
              </div>

              {/* Large Crisp 2.5D Courtyard Canvas Preview */}
              <div className="w-full aspect-[5/6] max-w-[260px] mx-auto rounded-[4px] overflow-hidden border-2 border-[#1d2724] shadow-[0_3px_0_#9fb1a8] bg-[#1B3442]">
                <canvas
                  ref={canvasRef}
                  width={320}
                  height={384}
                  className="w-full h-full object-contain pixelated block"
                  aria-label="ตัวอย่างตัวละคร"
                />
              </div>

              {/* Pose Switcher */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[#56655f]">
                  ทดลองท่าทางโมเดล:
                </div>
                <div
                  className={`grid gap-1.5 ${
                    isMaleChildSpriteMode ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {poseButtons.map((pItem) => {
                    const active = previewPose === pItem.id;
                    const hint = 'hint' in pItem ? pItem.hint : undefined;
                    return (
                      <button
                        key={pItem.id}
                        type="button"
                        onClick={() => setPreviewPose(pItem.id)}
                        className={`min-h-[36px] px-2 py-1 rounded-[3px] text-[11px] font-bold border-2 transition-colors whitespace-nowrap cursor-pointer flex flex-col items-center justify-center ${
                          active
                            ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724] shadow-[inset_0_0_0_1px_#f6f9f6]'
                            : 'wox-btn'
                        }`}
                      >
                        <span>{pItem.label}</span>
                        {hint && (
                          <span
                            className={`text-[9px] leading-tight ${
                              active ? 'text-[#FFE07D]' : 'text-[#56655f]'
                            }`}
                          >
                            ({hint})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preview Age Stage Switcher */}
              <div className="space-y-1.5 pt-2 border-t border-[#c9d6cf]">
                <div className="text-[11px] font-bold text-[#56655f]">ดูตัวอย่างช่วงวัย:</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {PREVIEW_AGE_STAGES.map((aItem) => {
                    const active = previewAgeStage === aItem.id;
                    return (
                      <button
                        key={aItem.id}
                        type="button"
                        onClick={() => setPreviewAgeStage(aItem.id)}
                        className={`min-h-[32px] px-2 rounded-[3px] text-[11px] font-bold border-2 transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#2c6b59] text-[#ffe07d] border-[#163b30]'
                            : 'wox-btn text-[#56655f]'
                        }`}
                      >
                        {aItem.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Infant 6-Class Preview Selector (Preview-Only) */}
              {isMaleInfantPreviewMode && (
                <div className="space-y-1.5 pt-2 border-t border-[#c9d6cf]">
                  <div className="text-[11px] font-bold text-[#56655f]">
                    ลองดูชุดทารก 6 ชนชั้น:
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {INFANT_CLASS_PREVIEW_OPTIONS.map((clsOpt) => {
                      const active = infantPreviewClass === clsOpt.id;
                      return (
                        <button
                          key={clsOpt.id}
                          type="button"
                          onClick={() => setInfantPreviewClass(clsOpt.id)}
                          className={`min-h-[30px] px-1.5 rounded-[3px] text-[10px] font-bold border-2 transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#1d2724] text-[#ffe07d] border-[#1d2724]'
                              : 'wox-btn text-[#56655f]'
                          }`}
                        >
                          {clsOpt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Name, Gender & Customization Controls */}
          <div className="lg:col-span-7 flex flex-col gap-3 min-w-0">
            {/* Name & Gender Strip */}
            <div className="wox-pixel-card p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-7">
                <label
                  htmlFor="customizer-char-name"
                  className="block text-xs font-bold text-[#1d2724] mb-1"
                >
                  นามผู้ฝึกตน
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="customizer-char-name"
                    type="text"
                    maxLength={24}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="กรอกนามผู้ฝึกตน..."
                    className="flex-1 min-w-0 min-h-[40px] px-3 rounded-[3px] bg-white border-2 border-[#8ea398] text-sm font-bold text-[#1d2724] focus:outline-none focus:border-[#2c6b59]"
                  />
                  <button
                    type="button"
                    onClick={handleRandomName}
                    className="wox-btn min-h-[40px] px-3 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    title="สุ่มชื่อใหม่"
                  >
                    <PixelDiceIcon className="w-3.5 h-3.5" />
                    สุ่มชื่อ
                  </button>
                </div>
              </div>

              <div className="sm:col-span-5">
                <div className="text-xs font-bold text-[#1d2724] mb-1">เพศตัวละคร</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleGenderChange('male')}
                    className={`min-h-[40px] rounded-[3px] text-xs font-bold border-2 transition-colors whitespace-nowrap cursor-pointer ${
                      appearance.gender === 'male'
                        ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724] shadow-[inset_0_0_0_1px_#f6f9f6]'
                        : 'wox-btn'
                    }`}
                  >
                    ชาย
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenderChange('female')}
                    className={`min-h-[40px] rounded-[3px] text-xs font-bold border-2 transition-colors whitespace-nowrap cursor-pointer ${
                      appearance.gender === 'female'
                        ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724] shadow-[inset_0_0_0_1px_#f6f9f6]'
                        : 'wox-btn'
                    }`}
                  >
                    หญิง
                  </button>
                </div>
              </div>
            </div>

            {/* Category Tabs */}
            <div className="wox-pixel-card overflow-hidden flex-1 flex flex-col">
              <div
                className={`grid border-b-2 border-[#b8c7bf] bg-[#e9efea] ${
                  tabsList.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
                }`}
              >
                {tabsList.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[42px] px-2 text-xs font-bold border-b-3 transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-[#2c6b59] text-[#1d2724] bg-[#f6f9f6]'
                          : 'border-transparent text-[#56655f] hover:text-[#1d2724] hover:bg-[#f6f9f6]/60'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="p-3.5 sm:p-4 space-y-4 overflow-y-auto custom-scrollbar max-h-[410px]">
                {/* ====================================================== */}
                {/* DESTINY TAB (Origin & Talents for Custom Full mode)    */}
                {/* ====================================================== */}
                {creationMode === 'custom_full' && activeTab === 'destiny' && (
                  <>
                    <div className="p-2.5 rounded-[3px] bg-[#e9efea] border border-[#b8c7bf] flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#1d2724]">
                        แต้มชะตาคงเหลือ:{' '}
                        <span className="font-num text-[#2c6b59]">
                          {remainingPoints} / {DESTINY_MAX_POINTS} แต้ม
                        </span>
                      </span>
                      <span className="text-[11px] text-[#56655f]">
                        เลือกตระกูล 1 + พรสวรรค์สูงสุด 3 ({selectedTalentIds.length}/3)
                      </span>
                    </div>

                    {/* Origins */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[#1d2724]">
                        ชาติกำเนิด / ตระกูล
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {ORIGINS.map((org) => {
                          const active = selectedOriginId === org.id;
                          const cost = ORIGIN_POINT_COST[org.id] ?? 0;
                          return (
                            <button
                              key={org.id}
                              type="button"
                              onClick={() => handleSelectOrigin(org.id)}
                              className={`p-2.5 rounded-[3px] border-2 text-left cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59] shadow-[inset_0_0_0_1px_#ffffff]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold text-[#1d2724] truncate">
                                  {org.name}
                                </span>
                                <span className="text-[10px] font-num font-bold px-1.5 py-0.5 rounded-[2px] bg-[#1d2724] text-[#ffe07d] shrink-0">
                                  {cost} แต้ม
                                </span>
                              </div>
                              <div className="text-[10px] text-[#56655f] line-clamp-2 mt-1">
                                {org.description}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Talents (up to 3 within 10 points) */}
                    <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                      <div className="text-xs font-bold text-[#1d2724]">
                        พรสวรรค์ติดตัว ({selectedTalentIds.length}/3)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {TALENTS.map((talent) => {
                          const active = selectedTalentIds.includes(talent.id);
                          const cost = TALENT_POINT_COST[talent.rarity];
                          const cannotAfford =
                            !active &&
                            (selectedTalentIds.length >= 3 ||
                              usedDestinyPoints + cost > DESTINY_MAX_POINTS);
                          return (
                            <button
                              key={talent.id}
                              type="button"
                              disabled={cannotAfford}
                              onClick={() => handleToggleTalent(talent.id)}
                              className={`p-2.5 rounded-[3px] border-2 text-left transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59] cursor-pointer shadow-[inset_0_0_0_1px_#ffffff]'
                                  : cannotAfford
                                    ? 'bg-[#e4eae6] border-[#b8c7bf] opacity-55 cursor-not-allowed'
                                    : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6] cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-bold text-[#1d2724] truncate">
                                  {talent.name}
                                </span>
                                <span className="text-[10px] font-num font-bold text-[#2c6b59] shrink-0">
                                  {RARITY_LABELS[talent.rarity]} · {cost} แต้ม
                                </span>
                              </div>
                              <div className="text-[10px] text-[#56655f] line-clamp-2 mt-0.5">
                                {talent.description}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {/* ====================================================== */}
                {/* MALE CHILD SPRITE MODE CONTROLS                        */}
                {/* ====================================================== */}
                {isMaleChildSpriteMode && activeTab === 'face' && (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[#1d2724]">
                        สีดวงตา (8 สีแบบเดียวกัน)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {CHILD_EYE_OPTIONS.map((eyeOpt) => {
                          const active = (appearance.childEyeIndex ?? 2) === eyeOpt.index;
                          return (
                            <button
                              key={eyeOpt.index}
                              type="button"
                              onClick={() =>
                                setAppearance((prev) => ({
                                  ...prev,
                                  childEyeIndex: eyeOpt.index,
                                  eyeColor: eyeOpt.hex || prev.eyeColor,
                                }))
                              }
                              className={`p-2 rounded-[3px] border-2 flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <div className="w-full h-9 rounded-[2px] bg-white border border-[#c9d6cf] flex items-center justify-center overflow-hidden">
                                <SpriteCropThumb
                                  src={MALE_CHILD_SPRITE_ASSETS.eyes}
                                  crop={eyeOpt.crop}
                                  width={64}
                                  height={28}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-[#1d2724] truncate w-full text-center">
                                {eyeOpt.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                      <div className="text-xs font-bold text-[#1d2724]">
                        ทรงคิ้ว (8 แบบ)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {CHILD_BROW_OPTIONS.map((browOpt) => {
                          const active = (appearance.childBrowIndex ?? 0) === browOpt.index;
                          return (
                            <button
                              key={browOpt.index}
                              type="button"
                              onClick={() =>
                                setAppearance((prev) => ({
                                  ...prev,
                                  childBrowIndex: browOpt.index,
                                }))
                              }
                              className={`p-2 rounded-[3px] border-2 flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <div className="w-full h-8 rounded-[2px] bg-[#FCE8D8] border border-[#c9d6cf] flex items-center justify-center overflow-hidden">
                                <SpriteCropThumb
                                  src={MALE_CHILD_SPRITE_ASSETS.face}
                                  crop={browOpt.crop}
                                  width={58}
                                  height={22}
                                />
                              </div>
                              <span className="text-[10px] font-bold text-[#1d2724] truncate w-full text-center">
                                {browOpt.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                      <div className="text-xs font-bold text-[#1d2724]">
                        ทรงปาก (8 แบบ)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {CHILD_MOUTH_OPTIONS.map((mouthOpt) => {
                          const active = (appearance.childMouthIndex ?? 2) === mouthOpt.index;
                          return (
                            <button
                              key={mouthOpt.index}
                              type="button"
                              onClick={() =>
                                setAppearance((prev) => ({
                                  ...prev,
                                  childMouthIndex: mouthOpt.index,
                                  mouthIndex: mouthOpt.index,
                                }))
                              }
                              className={`p-2 rounded-[3px] border-2 flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <div className="w-full h-8 rounded-[2px] bg-[#FCE8D8] border border-[#c9d6cf] flex items-center justify-center overflow-hidden">
                                <SpriteCropThumb
                                  src={MALE_CHILD_SPRITE_ASSETS.face}
                                  crop={mouthOpt.crop}
                                  width={44}
                                  height={24}
                                />
                              </div>
                              <span className="text-[10px] font-bold text-[#1d2724] truncate w-full text-center">
                                {mouthOpt.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {isMaleChildSpriteMode && activeTab === 'hair' && (() => {
                  const activeChildHairOpt =
                    CHILD_HAIR_OPTIONS[appearance.childHairIndex ?? 0] || CHILD_HAIR_OPTIONS[0];
                  return (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1d2724]">
                            ทรงผม (Hairstyle)
                          </span>
                          <span className="text-[10px] font-semibold text-[#2c6b59]">
                            เลือกแบบทรงผม
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2 rounded-[3px] border-2 bg-[#e1ede6] border-[#2c6b59] flex items-center gap-2.5">
                            <div className="w-11 h-12 rounded-[2px] bg-white border border-[#c9d6cf] flex items-center justify-center overflow-hidden shrink-0">
                              <SpriteCropThumb
                                src={MALE_CHILD_SPRITE_ASSETS.hair}
                                crop={activeChildHairOpt.crop}
                                width={40}
                                height={46}
                              />
                            </div>
                            <div className="min-w-0 text-left">
                              <div className="text-[11px] font-bold text-[#1d2724] truncate">
                                ทรงผมมวยเกล้าเซียน
                              </div>
                              <div className="text-[10px] text-[#56655f] truncate">
                                โมเดลวัยเด็กผู้ชาย
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-bold text-[#1d2724]">
                            สีผม (Hair Color)
                          </span>
                          <span className="text-[10px] font-semibold text-[#2c6b59]">
                            เลือกได้ 6 สี
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {CHILD_HAIR_OPTIONS.map((hairOpt) => {
                            const active = (appearance.childHairIndex ?? 0) === hairOpt.index;
                            return (
                              <button
                                key={hairOpt.index}
                                type="button"
                                onClick={() =>
                                  setAppearance((prev) => ({
                                    ...prev,
                                    childHairIndex: hairOpt.index,
                                    hairColor: hairOpt.hex || prev.hairColor,
                                  }))
                                }
                                className={`px-2.5 py-1.5 rounded-[3px] border-2 flex items-center gap-2 cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#e1ede6] border-[#2c6b59]'
                                    : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                                }`}
                              >
                                {hairOpt.hex && (
                                  <span
                                    className="w-4 h-4 rounded-full border border-black/30 shrink-0 shadow-inner"
                                    style={{ backgroundColor: hairOpt.hex }}
                                  />
                                )}
                                <span className="text-[11px] font-bold text-[#1d2724]">
                                  {hairOpt.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {isMaleChildSpriteMode && activeTab === 'outfit' && (
                  <div className="space-y-3">
                    <div className="text-xs font-bold text-[#1d2724]">
                      เลือกสวมชุดหรือตัวเปล่า (โมเดลตัวละครวัยเด็กผู้ชาย)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            childWearOutfit: true,
                          }))
                        }
                        className={`p-3 rounded-[3px] border-2 flex flex-col items-center gap-2 cursor-pointer transition-colors ${
                          appearance.childWearOutfit !== false
                            ? 'bg-[#e1ede6] border-[#2c6b59]'
                            : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                        }`}
                      >
                        <div className="w-full h-28 rounded-[2px] bg-white border border-[#c9d6cf] flex items-center justify-center overflow-hidden">
                          <SpriteCropThumb
                            src={MALE_CHILD_SPRITE_ASSETS.outfit}
                            crop={CHILD_OUTFIT_THUMB_CROP}
                            width={86}
                            height={96}
                          />
                        </div>
                        <div className="text-center">
                          <div className="text-xs font-bold text-[#1d2724]">สวมชุดเซียนเยาว์</div>
                          <div className="text-[10px] text-[#56655f]">
                            อาภรณ์ครามขลิบทองพร้อมพู่หยก
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            childWearOutfit: false,
                          }))
                        }
                        className={`p-3 rounded-[3px] border-2 flex flex-col items-center gap-2 cursor-pointer transition-colors ${
                          appearance.childWearOutfit === false
                            ? 'bg-[#e1ede6] border-[#2c6b59]'
                            : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                        }`}
                      >
                        <div className="w-full h-28 rounded-[2px] bg-white border border-[#c9d6cf] flex items-center justify-center overflow-hidden">
                          <SpriteCropThumb
                            src={MALE_CHILD_SPRITE_ASSETS.body}
                            crop={CHILD_BODY_THUMB_CROP}
                            width={74}
                            height={100}
                          />
                        </div>
                        <div className="text-center">
                          <div className="text-xs font-bold text-[#1d2724]">ตัวเปล่า (โมเดลต้นฉบับ)</div>
                          <div className="text-[10px] text-[#56655f]">
                            แสดงโมเดลตัวเปล่าวัยเด็กผู้ชาย
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* ====================================================== */}
                {/* ADULT / FEMALE LAYERED CONTROLS                        */}
                {/* ====================================================== */}
                {!isMaleChildSpriteMode && activeTab === 'face' && (
                  <>
                    {(() => {
                      const currentHairIdx = appearance.adultHairIndex ?? 1;
                      const isWearingHair = currentHairIdx > 0;
                      const activeColorOpt =
                        ADULT_HAIR_COLORS.find((c) => c.index === currentHairIdx) ||
                        ADULT_HAIR_COLORS[0];
                      return (
                        <div className="space-y-3">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#1d2724]">
                                ทรงผม (Hairstyle)
                              </span>
                              <span className="text-[10px] font-semibold text-[#2c6b59]">
                                เลือกแบบทรงผม
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {ADULT_HAIR_STYLES.map((styleOpt) => {
                                const active =
                                  styleOpt.id === 'none' ? !isWearingHair : isWearingHair;
                                return (
                                  <button
                                    key={styleOpt.id}
                                    type="button"
                                    onClick={() =>
                                      setAppearance((prev) => ({
                                        ...prev,
                                        adultHairIndex:
                                          styleOpt.id === 'none'
                                            ? 0
                                            : (prev.adultHairIndex ?? 0) > 0
                                              ? prev.adultHairIndex
                                              : activeColorOpt.index,
                                      }))
                                    }
                                    className={`p-2 rounded-[3px] border-2 flex items-center gap-2.5 cursor-pointer transition-colors ${
                                      active
                                        ? 'bg-[#e1ede6] border-[#2c6b59]'
                                        : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                                    }`}
                                  >
                                    <div className="w-11 h-12 rounded-[2px] bg-[#FCE8D8] border border-[#c9d6cf] flex items-center justify-center overflow-hidden shrink-0">
                                      {styleOpt.id !== 'none' ? (
                                        <SpriteCropThumb
                                          src={activeColorOpt.spriteSrc || ADULT_HAIR_SPRITE_SRC}
                                          crop={styleOpt.crop}
                                          width={40}
                                          height={46}
                                        />
                                      ) : (
                                        <span className="text-[10px] font-bold text-[#56655f]">
                                          ตัวเปล่า
                                        </span>
                                      )}
                                    </div>
                                    <div className="min-w-0 text-left">
                                      <div className="text-[11px] font-bold text-[#1d2724] truncate">
                                        {styleOpt.name}
                                      </div>
                                      <div className="text-[10px] text-[#56655f] truncate">
                                        {styleOpt.desc}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-xs font-bold text-[#1d2724]">
                                สีผม (Hair Color)
                              </span>
                              <span className="text-[10px] font-semibold text-[#2c6b59]">
                                แก่ / ใกล้สิ้นอายุขัย เปลี่ยนเป็นสีขาวอัตโนมัติ
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {ADULT_HAIR_COLORS.map((colorOpt) => {
                                const active = isWearingHair && currentHairIdx === colorOpt.index;
                                return (
                                  <button
                                    key={colorOpt.id}
                                    type="button"
                                    onClick={() =>
                                      setAppearance((prev) => ({
                                        ...prev,
                                        adultHairIndex: colorOpt.index,
                                        hairColor: colorOpt.hex,
                                      }))
                                    }
                                    className={`px-2.5 py-1.5 rounded-[3px] border-2 flex items-center gap-2 cursor-pointer transition-colors ${
                                      active
                                        ? 'bg-[#e1ede6] border-[#2c6b59]'
                                        : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                                    }`}
                                  >
                                    <span
                                      className="w-4 h-4 rounded-full border border-black/30 shrink-0 shadow-inner"
                                      style={{ backgroundColor: colorOpt.hex }}
                                    />
                                    <span className="text-[11px] font-bold text-[#1d2724]">
                                      {colorOpt.name}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#1d2724]">
                          ดวงตา (เลือกได้ 6 สี)
                        </span>
                        <span className="text-[10px] font-semibold text-[#2c6b59]">
                          สไปรต์ดวงตาชุดใหม่
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {ADULT_EYE_OPTIONS.map((eyeOpt) => {
                          const active = (appearance.adultEyeIndex ?? 0) === eyeOpt.index;
                          return (
                            <button
                              key={eyeOpt.index}
                              type="button"
                              onClick={() =>
                                setAppearance((prev) => ({
                                  ...prev,
                                  adultEyeIndex: eyeOpt.index,
                                  eyeColorId: `adult_eye_${eyeOpt.index}`,
                                  eyeColor: eyeOpt.hex || prev.eyeColor,
                                }))
                              }
                              className={`p-2 rounded-[3px] border-2 flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <div className="w-full h-10 rounded-[2px] bg-[#FCE8D8] border border-[#c9d6cf] flex items-center justify-center overflow-hidden">
                                <SpriteCropThumb
                                  src={ADULT_EYES_SPRITE_SRC}
                                  crop={eyeOpt.crop}
                                  width={68}
                                  height={24}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-[#1d2724] truncate w-full text-center">
                                {eyeOpt.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#1d2724]">
                          ปาก (เลือกได้ 6 แบบ)
                        </span>
                        <span className="text-[10px] font-semibold text-[#2c6b59]">
                          สไปรต์ปาก 3 มุมชุดใหม่
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {ADULT_MOUTH_OPTIONS.map((mouthOpt) => {
                          const active = (appearance.adultMouthIndex ?? 0) === mouthOpt.index;
                          return (
                            <button
                              key={mouthOpt.index}
                              type="button"
                              onClick={() =>
                                setAppearance((prev) => ({
                                  ...prev,
                                  adultMouthIndex: mouthOpt.index,
                                  mouthIndex: mouthOpt.index,
                                }))
                              }
                              className={`p-2 rounded-[3px] border-2 flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <div className="w-full h-10 rounded-[2px] bg-[#F5CBAF] border border-[#c9d6cf] flex items-center justify-center overflow-hidden">
                                <SpriteCropThumb
                                  src={ADULT_MOUTHS_SPRITE_SRC}
                                  crop={mouthOpt.crop}
                                  width={48}
                                  height={26}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-[#1d2724] truncate w-full text-center">
                                {mouthOpt.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#1d2724]">
                          คิ้ว (เลือกได้ 8 สี)
                        </span>
                        <span className="text-[10px] font-semibold text-[#2c6b59]">
                          สไปรต์คิ้วชุดใหม่
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {ADULT_BROW_OPTIONS.map((browOpt) => {
                          const active = (appearance.adultBrowIndex ?? 0) === browOpt.index;
                          return (
                            <button
                              key={browOpt.index}
                              type="button"
                              onClick={() =>
                                setAppearance((prev) => ({
                                  ...prev,
                                  adultBrowIndex: browOpt.index,
                                }))
                              }
                              className={`p-2 rounded-[3px] border-2 flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <div className="w-full h-9 rounded-[2px] bg-[#F4D8BE] border border-[#c9d6cf] flex items-center justify-center overflow-hidden">
                                <SpriteCropThumb
                                  src={ADULT_BROWS_SPRITE_SRC}
                                  crop={browOpt.crop}
                                  width={68}
                                  height={18}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-[#1d2724] truncate w-full text-center">
                                {browOpt.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#1d2724]">สีผิว (Skin Tone)</span>
                        <div className="flex items-center gap-1.5 text-[10px] text-[#56655f]">
                          <span>เฉดเงาอัตโนมัติ:</span>
                          <span
                            className="w-3.5 h-3.5 rounded-[2px] border border-black/25 inline-block"
                            style={{ backgroundColor: skinPalette.highlight }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-[2px] border border-black/25 inline-block"
                            style={{ backgroundColor: skinPalette.base }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-[2px] border border-black/25 inline-block"
                            style={{ backgroundColor: skinPalette.shadow }}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {SKIN_TONES.map((skin) => {
                          const active =
                            appearance.skinColor?.toLowerCase() === skin.color.toLowerCase();
                          return (
                            <button
                              key={skin.id}
                              type="button"
                              onClick={() =>
                                setAppearance((prev) => ({
                                  ...prev,
                                  skinColorId: skin.id,
                                  skinColor: skin.color,
                                }))
                              }
                              className={`p-2 rounded-[3px] border-2 text-left flex items-center gap-2 cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <span
                                className="w-6 h-6 rounded-[2px] border border-black/25 shrink-0"
                                style={{ backgroundColor: skin.color }}
                              />
                              <div className="min-w-0">
                                <div className="text-[11px] font-bold text-[#1d2724] truncate">
                                  {skin.name}
                                </div>
                                <div className="text-[10px] text-[#56655f] truncate">
                                  {skin.desc}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                      <div className="text-xs font-bold text-[#1d2724]">รูปหน้า (Face Style)</div>
                      <div className="grid grid-cols-2 gap-2">
                        {FACE_SHAPES.map((face) => {
                          const active = appearance.faceShape === face.id;
                          return (
                            <button
                              key={face.id}
                              type="button"
                              onClick={() =>
                                setAppearance((prev) => ({ ...prev, faceShape: face.id }))
                              }
                              className={`p-2.5 rounded-[3px] border-2 text-left cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <div className="text-[11px] font-bold text-[#1d2724]">{face.name}</div>
                              <div className="text-[10px] text-[#56655f]">{face.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {!isMaleChildSpriteMode && activeTab === 'hair' && (() => {
                  const currentHairIdx = appearance.adultHairIndex ?? 1;
                  const isWearingHair = currentHairIdx > 0;
                  const activeColorOpt =
                    ADULT_HAIR_COLORS.find((c) => c.index === currentHairIdx) ||
                    ADULT_HAIR_COLORS[0];
                  return (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1d2724]">
                            ทรงผม (Hairstyle)
                          </span>
                          <span className="text-[10px] font-semibold text-[#2c6b59]">
                            เลือกแบบทรงผม
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {ADULT_HAIR_STYLES.map((styleOpt) => {
                            const active =
                              styleOpt.id === 'none' ? !isWearingHair : isWearingHair;
                            return (
                              <button
                                key={styleOpt.id}
                                type="button"
                                onClick={() =>
                                  setAppearance((prev) => ({
                                    ...prev,
                                    adultHairIndex:
                                      styleOpt.id === 'none'
                                        ? 0
                                        : (prev.adultHairIndex ?? 0) > 0
                                          ? prev.adultHairIndex
                                          : activeColorOpt.index,
                                  }))
                                }
                                className={`p-2 rounded-[3px] border-2 flex items-center gap-2.5 cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#e1ede6] border-[#2c6b59]'
                                    : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                                }`}
                              >
                                <div className="w-11 h-12 rounded-[2px] bg-[#FCE8D8] border border-[#c9d6cf] flex items-center justify-center overflow-hidden shrink-0">
                                  {styleOpt.id !== 'none' ? (
                                    <SpriteCropThumb
                                      src={activeColorOpt.spriteSrc || ADULT_HAIR_SPRITE_SRC}
                                      crop={styleOpt.crop}
                                      width={40}
                                      height={46}
                                    />
                                  ) : (
                                    <span className="text-[10px] font-bold text-[#56655f]">
                                      ตัวเปล่า
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0 text-left">
                                  <div className="text-[11px] font-bold text-[#1d2724] truncate">
                                    {styleOpt.name}
                                  </div>
                                  <div className="text-[10px] text-[#56655f] truncate">
                                    {styleOpt.desc}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-bold text-[#1d2724]">
                            สีผม (Hair Color)
                          </span>
                          <span className="text-[10px] font-semibold text-[#2c6b59]">
                            แก่ / ใกล้สิ้นอายุขัย เปลี่ยนเป็นสีขาวอัตโนมัติ
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {ADULT_HAIR_COLORS.map((colorOpt) => {
                            const active = isWearingHair && currentHairIdx === colorOpt.index;
                            return (
                              <button
                                key={colorOpt.id}
                                type="button"
                                onClick={() =>
                                  setAppearance((prev) => ({
                                    ...prev,
                                    adultHairIndex: colorOpt.index,
                                    hairColor: colorOpt.hex,
                                  }))
                                }
                                className={`px-2.5 py-1.5 rounded-[3px] border-2 flex items-center gap-2 cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#e1ede6] border-[#2c6b59]'
                                    : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                                }`}
                              >
                                <span
                                  className="w-4 h-4 rounded-full border border-black/30 shrink-0 shadow-inner"
                                  style={{ backgroundColor: colorOpt.hex }}
                                />
                                <span className="text-[11px] font-bold text-[#1d2724]">
                                  {colorOpt.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {!isMaleChildSpriteMode && activeTab === 'outfit' && (
                  <>
                    <div className="p-3 rounded-[3px] bg-[#e9efea] border border-[#b8c7bf] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1d2724]">
                          ปรับชุดอัตโนมัติตามฐานะชีวิตในเกม
                        </div>
                        <div className="text-[11px] text-[#56655f]">
                          {appearance.autoOutfit !== false
                            ? 'เปิดอยู่: เปลี่ยนชุดตามยศขุนนาง ระดับเซียน/มาร หรือราชวงศ์โดยอัตโนมัติ'
                            : 'ปิดอยู่: สวมชุดและโทนสีที่คุณปรับแต่งด้านล่างนี้ตลอดเวลา'}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={appearance.autoOutfit !== false}
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            autoOutfit: prev.autoOutfit === false,
                          }))
                        }
                        className={`relative w-12 h-7 rounded-[3px] border-2 transition-colors shrink-0 cursor-pointer ${
                          appearance.autoOutfit !== false
                            ? 'bg-[#2c6b59] border-[#163b30]'
                            : 'bg-[#cbd5cf] border-[#8ea398]'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-[2px] bg-white shadow transition-transform ${
                            appearance.autoOutfit !== false ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[#1d2724]">
                        รูปแบบชุด (Outfit Archetype)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {OUTFIT_ARCHETYPES.filter((o) => o.id !== 'royal').map((outfit) => {
                          const active =
                            appearance.autoOutfit === false && appearance.outfitId === outfit.id;
                          return (
                            <button
                              key={outfit.id}
                              type="button"
                              onClick={() => handleSelectOutfitArchetype(outfit.id)}
                              className={`p-2.5 rounded-[3px] border-2 text-left flex items-center gap-3 cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#e1ede6] border-[#2c6b59]'
                                  : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                              }`}
                            >
                              <div
                                className="w-8 h-10 rounded-[2px] border-2 shrink-0 flex items-center justify-center"
                                style={{
                                  backgroundColor: outfit.defaultPrimary,
                                  borderColor: outfit.defaultSecondary,
                                }}
                              >
                                <div
                                  className="w-1.5 h-6"
                                  style={{ backgroundColor: outfit.defaultSecondary }}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[11px] font-bold text-[#1d2724] truncate">
                                  {outfit.name}
                                </div>
                                <div className="text-[10px] text-[#2c6b59] font-bold truncate">
                                  {outfit.tag}
                                </div>
                                <div className="text-[10px] text-[#56655f] line-clamp-1">
                                  {outfit.desc}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-[#c9d6cf]">
                      <div className="text-xs font-bold text-[#1d2724]">
                        ปรับสีชุดหลักและสีขลิบ/ผ้าคาดเอว
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="p-2.5 rounded-[3px] bg-white border-2 border-[#c9d6cf] flex items-center justify-between gap-2 cursor-pointer">
                          <div>
                            <div className="text-[11px] font-bold text-[#1d2724]">สีหลักอาภรณ์</div>
                            <div className="text-[10px] text-[#56655f] font-num">
                              {appearance.outfitPrimaryColor}
                            </div>
                          </div>
                          <input
                            type="color"
                            value={appearance.outfitPrimaryColor || '#86735D'}
                            onChange={(e) =>
                              setAppearance((prev) => ({
                                ...prev,
                                outfitPrimaryColor: e.target.value,
                                autoOutfit: false,
                              }))
                            }
                            className="w-8 h-8 rounded-[2px] cursor-pointer border border-[#8ea398] bg-transparent p-0"
                          />
                        </label>

                        <label className="p-2.5 rounded-[3px] bg-white border-2 border-[#c9d6cf] flex items-center justify-between gap-2 cursor-pointer">
                          <div>
                            <div className="text-[11px] font-bold text-[#1d2724]">สีรอง / ผ้าคาด</div>
                            <div className="text-[10px] text-[#56655f] font-num">
                              {appearance.outfitSecondaryColor}
                            </div>
                          </div>
                          <input
                            type="color"
                            value={appearance.outfitSecondaryColor || '#D8CEB8'}
                            onChange={(e) =>
                              setAppearance((prev) => ({
                                ...prev,
                                outfitSecondaryColor: e.target.value,
                                autoOutfit: false,
                              }))
                            }
                            className="w-8 h-8 rounded-[2px] cursor-pointer border border-[#8ea398] bg-transparent p-0"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                        {OUTFIT_COLOR_PRESETS.filter(
                          (combo) =>
                            combo.name !== 'จักรพรรดิทอง' &&
                            combo.name !== 'มังกรชาดทอง' &&
                            combo.name !== 'หงส์หยกหลวง'
                        ).map((combo) => (
                          <button
                            key={combo.name}
                            type="button"
                            onClick={() =>
                              setAppearance((prev) => ({
                                ...prev,
                                outfitPrimaryColor: combo.primary,
                                outfitSecondaryColor: combo.secondary,
                                autoOutfit: false,
                              }))
                            }
                            className="wox-btn p-1.5 flex items-center gap-1.5 cursor-pointer"
                          >
                            <span
                              className="w-4 h-4 rounded-[2px] border border-black/20 shrink-0"
                              style={{ backgroundColor: combo.primary }}
                            />
                            <span
                              className="w-2.5 h-4 rounded-[2px] border border-black/20 shrink-0"
                              style={{ backgroundColor: combo.secondary }}
                            />
                            <span className="text-[10px] font-bold text-[#1d2724] truncate">
                              {combo.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Confirm Bar */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#f6f9f6] border-t-2 border-[#b8c7bf] flex items-center justify-between gap-3 flex-wrap">
        <div className="text-[11px] text-[#56655f]">
          {creationMode === 'fate'
            ? 'โหมดสุ่มฟ้าลิขิต: เริ่มชีวิตใหม่พร้อมสุ่มชะตาทั้งหมด'
            : creationMode === 'custom_full'
              ? `กำหนดจุดเริ่มต้นเอง · ใช้แต้มชะตา ${usedDestinyPoints}/${DESTINY_MAX_POINTS}`
              : 'ออกแบบหน้าตาเอง · ตระกูลและพรสวรรค์สุ่มตามวาสนา'}
        </div>
        <button
          type="button"
          disabled={!name.trim() || creating || disabled}
          onClick={handleFinish}
          className="wox-btn-primary w-full sm:w-auto min-h-[46px] px-6 text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          {creating ? (
            <PixelLoaderIcon className="w-4 h-4" />
          ) : (
            <PixelSparkleIcon className="w-4 h-4" />
          )}
          {creating ? 'กำลังสร้างตัวละคร...' : 'เริ่มชีวิตใหม่และเข้าสู่ยุทธภพ'}
        </button>
      </div>
    </div>
  );
};
