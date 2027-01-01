import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ADULT_BROW_OPTIONS,
  ADULT_EYE_OPTIONS,
  ADULT_HAIR_COLORS,
  ADULT_MOUTH_OPTIONS,
  AGE_STAGE_LIST,
  getAgeStageForYears,
  HAIR_BACK_STYLES,
  HEADGEAR_STYLES,
  normalizeAppearance,
  OUTFIT_ARCHETYPES,
  OUTFIT_COLOR_PRESETS,
} from '../data/appearancePresets';
import { IMMORTAL_REALM_INDEX, SPIRIT_PETS, VISUAL_EFFECTS } from '../data/lore';
import {
  CharacterAppearance,
  CharacterPose,
  GameState,
  OutfitArchetypeId,
  SpiritPetId,
  SpiritPetPose,
  VisualEffectId,
} from '../types/game';
import {
  getPreloadedImage,
  preloadSingleImage,
  SECT_BG_SRC,
  VILLAGE_BG_SRC,
} from '../utils/assetPreloader';
import { ensureMaleAdultSpritesLoaded } from '../utils/maleAdultSpriteRenderer';
import { AgeStage, drawPixelCharacter } from '../utils/pixelCharacterRenderer';
import { drawPaintedFallbackBackdrop } from '../utils/pixelSceneRenderer';
import { drawSpiritPet, getPetMountRiderOffset } from '../utils/spiritPetRenderer';
import { PixelBrushIcon, PixelCloseIcon, PixelFlipIcon, PixelSparkleIcon } from './PixelIcons';

interface WardrobeModalProps {
  gameState: GameState;
  onSave: (
    patch: Partial<CharacterAppearance>,
    activeEffectId?: VisualEffectId | null,
    activePetId?: SpiritPetId | null
  ) => void;
  onClose: () => void;
}

type WardrobeTab = 'outfit' | 'hair' | 'face' | 'pets' | 'effects';

const WARDROBE_POSES: { id: CharacterPose; label: string }[] = [
  { id: 'idle', label: 'ยืนนิ่ง' },
  { id: 'walk', label: 'เดิน' },
  { id: 'meditate', label: 'นั่งสมาธิ' },
  { id: 'sword', label: 'ออกกระบี่' },
  { id: 'sleep', label: 'นอน' },
  { id: 'sword_flight', label: 'บิน/ขี่สัตว์' },
];

const PET_PREVIEW_POSES: { id: SpiritPetPose; label: string }[] = [
  { id: 'stand', label: 'ยืน' },
  { id: 'walk', label: 'เดินซ้าย/ขวา' },
  { id: 'fly', label: 'บิน' },
  { id: 'sleep', label: 'นอน' },
  { id: 'mount_fly', label: 'ขี่บิน' },
];

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  gameState,
  onSave,
  onClose,
}) => {
  const isImmortalFrozen =
    Boolean(gameState.cultivationUnlocked) &&
    (gameState.realmIndex >= IMMORTAL_REALM_INDEX || gameState.lockedAppearanceAge !== null);
  const currentVisualAge =
    gameState.lockedAppearanceAge !== null ? gameState.lockedAppearanceAge : gameState.ageYears;
  const currentStage = getAgeStageForYears(currentVisualAge, isImmortalFrozen);

  const [draft, setDraft] = useState<CharacterAppearance>(() =>
    normalizeAppearance(gameState.appearance)
  );
  const [selectedEffect, setSelectedEffect] = useState<VisualEffectId | null>(
    gameState.activeEffectId ?? null
  );
  const [selectedPet, setSelectedPet] = useState<SpiritPetId | null>(
    gameState.activePetId ?? null
  );
  const [petPreviewPose, setPetPreviewPose] = useState<SpiritPetPose>('stand');
  const [tab, setTab] = useState<WardrobeTab>('outfit');
  const [previewPose, setPreviewPose] = useState<CharacterPose>('idle');
  const [previewFacing, setPreviewFacing] = useState<'left' | 'right'>('right');
  const [previewStage, setPreviewStage] = useState<AgeStage>(currentStage);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveRef = useRef({
    draft,
    selectedEffect,
    selectedPet,
    petPreviewPose,
    tab,
    previewPose,
    previewFacing,
    previewStage,
  });
  liveRef.current = {
    draft,
    selectedEffect,
    selectedPet,
    petPreviewPose,
    tab,
    previewPose,
    previewFacing,
    previewStage,
  };

  useEffect(() => {
    ensureMaleAdultSpritesLoaded();
    void preloadSingleImage(SECT_BG_SRC);
    void preloadSingleImage(VILLAGE_BG_SRC);
  }, []);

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
        draft: app,
        selectedEffect: fx,
        selectedPet: petId,
        petPreviewPose: petPose,
        tab: activeTab,
        previewPose: pose,
        previewFacing: facing,
        previewStage: stage,
      } = liveRef.current;

      const W = canvas.width;
      const H = canvas.height;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const bg = getPreloadedImage(SECT_BG_SRC) || getPreloadedImage(VILLAGE_BG_SRC);
      if (bg && bg.naturalWidth > 0) {
        const iw = bg.naturalWidth;
        const ih = bg.naturalHeight;
        const sw = Math.min(iw, Math.round(ih * (W / H)));
        const sx = Math.max(0, Math.round((iw - sw) * 0.5));
        ctx.drawImage(bg, sx, 0, sw, ih, 0, 0, W, H);
        const wash = ctx.createLinearGradient(0, 0, 0, H);
        wash.addColorStop(0, 'rgba(10, 22, 24, 0.16)');
        wash.addColorStop(1, 'rgba(10, 22, 24, 0.28)');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.scale(W / 640, H / 320);
        drawPaintedFallbackBackdrop(ctx, 'sect', 'day', tick);
      }
      ctx.restore();

      const stageMeta = AGE_STAGE_LIST.find((s) => s.id === stage);
      const previewAge = stageMeta?.previewAge ?? currentVisualAge;
      const isFly = stage !== 'infant' && (pose === 'qinggong' || pose === 'sword_flight');
      const isRidingPreview = Boolean(petId) && (isFly || (activeTab === 'pets' && petPose === 'mount_fly'));
      const effectivePetPose: SpiritPetPose =
        activeTab === 'pets'
          ? petPose
          : isFly
            ? 'mount_fly'
            : pose === 'sleep'
              ? 'sleep'
              : pose === 'walk'
                ? 'walk'
                : 'stand';

      if (isRidingPreview && petId) {
        // HEROIC RIDING PREVIEW: Player rides atop soaring Dragon or Phoenix!
        const mountX = W / 2;
        const mountY = H - 62 + Math.sin(tick * 0.09) * 6;
        const mountScale = 2.65;
        const riderOff = getPetMountRiderOffset(petId, tick, mountScale, facing);

        drawSpiritPet(ctx, {
          petId,
          centerX: mountX,
          feetY: mountY,
          scale: mountScale,
          facing,
          pose: 'mount_fly',
          tick,
          layer: 'back',
          showGroundShadow: false,
        });

        drawPixelCharacter(ctx, {
          centerX: mountX + riderOff.dx,
          feetY: mountY + riderOff.dy,
          scale: 3.1,
          facing,
          pose: 'idle',
          animFrame: 0,
          tick,
          appearance: app,
          ageStage: stage,
          visualAge: previewAge,
          actualAge: previewAge,
          forceWhiteHair: stage === 'elderly',
          isCultivator: Boolean(gameState.cultivationUnlocked) || true,
          cultivationPath: app.outfitId === 'demonic' ? 'demonic' : gameState.cultivationPath,
          realmIndex: Math.max(gameState.realmIndex, 12),
          officialRank: gameState.officialRank,
          royalRole: gameState.royalSuccession?.isRoyal ? gameState.royalSuccession.royalRole : undefined,
          equippedWeaponId: gameState.equippedWeaponId,
          activeEffectId: fx,
          showGroundShadow: false,
          showQiAura: Boolean(gameState.cultivationUnlocked),
          showSpecialEffects: Boolean(fx),
          useMaleAdultSpriteSheet: true,
        });

        drawSpiritPet(ctx, {
          petId,
          centerX: mountX,
          feetY: mountY,
          scale: mountScale,
          facing,
          pose: 'mount_fly',
          tick,
          layer: 'front',
          showGroundShadow: false,
        });
      } else {
        const baseFeetY = isFly ? H - 54 + Math.sin(tick * 0.1) * 5 : H - 34;

        // Draw Spirit Pet showcase cleanly when selected
        if (petId && activeTab === 'pets') {
          // Showcase the Spirit Pet center-stage + player standing nearby for scale!
          drawPixelCharacter(ctx, {
            centerX: W * 0.25,
            feetY: H - 38,
            scale: 2.85,
            facing: 'right',
            pose: effectivePetPose === 'sleep' ? 'sleep' : effectivePetPose === 'walk' ? 'walk' : 'idle',
            animFrame: Math.floor((tick / 10) % 4),
            tick,
            appearance: app,
            ageStage: stage,
            visualAge: previewAge,
            actualAge: previewAge,
            forceWhiteHair: stage === 'elderly',
            isCultivator: Boolean(gameState.cultivationUnlocked),
            cultivationPath: app.outfitId === 'demonic' ? 'demonic' : gameState.cultivationPath,
            realmIndex: gameState.realmIndex,
            officialRank: gameState.officialRank,
            royalRole: gameState.royalSuccession?.isRoyal ? gameState.royalSuccession.royalRole : undefined,
            equippedWeaponId: gameState.equippedWeaponId,
            activeEffectId: fx,
            showGroundShadow: effectivePetPose !== 'sleep',
            showQiAura: Boolean(gameState.cultivationUnlocked),
            showSpecialEffects: Boolean(fx),
            useMaleAdultSpriteSheet: true,
          });

          const petY =
            effectivePetPose === 'fly'
              ? H - 108 + Math.sin(tick * 0.1) * 8
              : H - 34;
          drawSpiritPet(ctx, {
            petId,
            centerX: W * 0.62,
            feetY: petY,
            scale: 2.45,
            facing,
            pose: effectivePetPose,
            tick,
            showGroundShadow: effectivePetPose !== 'fly',
          });
        } else {
          // Standard Wardrobe preview (+ equipped Spirit Pet companion beside player!)
          if (petId) {
            const petX = facing === 'right' ? W * 0.23 : W * 0.77;
            drawSpiritPet(ctx, {
              petId,
              centerX: petX,
              feetY: H - 36,
              scale: 1.9,
              facing,
              pose: effectivePetPose,
              tick,
              showGroundShadow: effectivePetPose !== 'fly',
            });
          }

          drawPixelCharacter(ctx, {
            centerX: petId ? (facing === 'right' ? W * 0.58 : W * 0.42) : W / 2,
            feetY: baseFeetY,
            scale: isFly ? 3.9 : stage === 'infant' ? 4.4 : 4.2,
            facing,
            pose: stage === 'infant' && (pose === 'sword' || pose === 'sword_flight') ? 'idle' : pose,
            flyMode: isFly ? (pose === 'qinggong' ? 'hover' : 'directional') : undefined,
            animFrame: Math.floor((tick / 10) % 5),
            tick,
            appearance: app,
            ageStage: stage,
            visualAge: previewAge,
            actualAge: previewAge,
            forceWhiteHair: stage === 'elderly',
            isCultivator: Boolean(gameState.cultivationUnlocked) || pose === 'meditate' || pose === 'sword',
            cultivationPath: app.outfitId === 'demonic' ? 'demonic' : gameState.cultivationPath,
            realmIndex: Math.max(gameState.realmIndex, pose === 'sword' || pose === 'sword_flight' ? 12 : 0),
            officialRank: gameState.officialRank,
            royalRole: gameState.royalSuccession?.isRoyal ? gameState.royalSuccession.royalRole : undefined,
            equippedWeaponId: gameState.equippedWeaponId,
            activeEffectId: fx,
            showGroundShadow: !isFly && pose !== 'sleep',
            showQiAura: (Boolean(gameState.cultivationUnlocked) || pose === 'meditate' || pose === 'sword') && pose !== 'sleep',
            showSpecialEffects: Boolean(fx),
            useMaleAdultSpriteSheet: true,
          });
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [gameState.cultivationUnlocked, gameState.cultivationPath, gameState.realmIndex, gameState.officialRank, gameState.royalSuccession, gameState.equippedWeaponId, currentVisualAge]);

  const unlockedRoyal = Boolean(gameState.royalSuccession?.isRoyal);
  const availableOutfits = useMemo(
    () =>
      OUTFIT_ARCHETYPES.filter((o) => o.id !== 'royal' || unlockedRoyal),
    [unlockedRoyal]
  );

  const handlePickOutfit = (outfitId: OutfitArchetypeId) => {
    const def = OUTFIT_ARCHETYPES.find((o) => o.id === outfitId);
    if (!def) return;
    setDraft((prev) => ({
      ...prev,
      outfitId: def.id,
      outfitIndex: def.outfitIndex,
      outfitPrimaryColor: def.defaultPrimary,
      outfitSecondaryColor: def.defaultSecondary,
      autoOutfit: false,
    }));
  };

  const handleConfirm = () => {
    onSave(draft, selectedEffect, selectedPet);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4">
      <div className="wox-pixel-card w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden bg-[#f4f8f5]">
        {/* Header */}
        <div className="px-4 py-3 bg-[#18382e] text-[#f5f8f6] border-b-2 border-[#0e241d] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelBrushIcon className="w-4 h-4 shrink-0 text-[#f6d379]" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold truncate">หออาภรณ์และปรับแต่งโฉมหน้า</h2>
              <p className="text-[11px] text-[#b9d9cb] truncate">
                เปลี่ยนชุดตามช่วงวัย ({AGE_STAGE_LIST.find((s) => s.id === currentStage)?.label}) · ทรงผม · เครื่องหัว · ออร่าพลังเซียน
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[3px] bg-[#244e41] hover:bg-[#2f6353] text-white flex items-center justify-center cursor-pointer"
            aria-label="ปิดหออาภรณ์"
          >
            <PixelCloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-[270px_1fr] gap-4">
          {/* Left Preview Column */}
          <div className="space-y-3">
            <div className="relative rounded-[4px] border-2 border-[#2c6b59] bg-[#122420] overflow-hidden shadow-md">
              <canvas
                ref={canvasRef}
                width={320}
                height={360}
                className="w-full aspect-[8/9] block"
                aria-label="ตัวอย่างการแต่งกาย"
              />
              <button
                type="button"
                onClick={() => setPreviewFacing((f) => (f === 'right' ? 'left' : 'right'))}
                title="หันซ้าย/ขวา"
                className="absolute top-2 right-2 px-2 py-1 rounded-[3px] bg-[#0e201b]/80 border border-[#72c5a6]/40 text-[10px] font-bold text-[#f3f9f6] inline-flex items-center gap-1 cursor-pointer hover:bg-[#17362e]"
              >
                <PixelFlipIcon className="w-3 h-3" />
                พลิกด้าน
              </button>
              <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-[3px] bg-[#0e201b]/80 border border-[#e2b45a]/45 text-[10px] font-bold text-[#ffe39c]">
                {AGE_STAGE_LIST.find((s) => s.id === previewStage)?.label || 'วัยหนุ่มสาว'}
              </div>
            </div>

            {/* Poses */}
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-[#4a5d55]">ลองท่าทางและเอฟเฟกต์:</div>
              <div className="grid grid-cols-3 gap-1">
                {WARDROBE_POSES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreviewPose(p.id)}
                    className={`py-1.5 px-1.5 rounded-[3px] text-[10px] font-bold border-2 cursor-pointer transition-colors ${
                      previewPose === p.id
                        ? 'bg-[#18382e] text-[#ffe07d] border-[#18382e]'
                        : 'wox-btn text-[#2a3b34]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 6 Age Stage Preview */}
            <div className="space-y-1 pt-2 border-t border-[#c9d6cf]">
              <div className="text-[11px] font-bold text-[#4a5d55]">ดูตัวอย่างครบ 6 ช่วงอายุ:</div>
              <div className="grid grid-cols-3 gap-1">
                {AGE_STAGE_LIST.map((stageItem) => (
                  <button
                    key={stageItem.id}
                    type="button"
                    onClick={() => setPreviewStage(stageItem.id)}
                    className={`py-1.5 px-1 rounded-[3px] text-[10px] font-bold border-2 cursor-pointer transition-colors ${
                      previewStage === stageItem.id
                        ? 'bg-[#2c6b59] text-[#ffe07d] border-[#163b30]'
                        : 'wox-btn text-[#4a5d55]'
                    }`}
                  >
                    {stageItem.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Controls Column */}
          <div className="space-y-3 min-w-0">
            {/* Tabs */}
            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  { id: 'outfit', label: 'อาภรณ์' },
                  { id: 'hair', label: 'ผม/หัว' },
                  { id: 'face', label: 'ใบหน้า' },
                  { id: 'pets', label: 'สัตว์เลี้ยง' },
                  { id: 'effects', label: 'ออร่าเซียน' },
                ] as { id: WardrobeTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`py-2 px-1.5 rounded-[3px] text-[11px] font-bold border-2 cursor-pointer transition-colors ${
                    tab === t.id
                      ? 'bg-[#18382e] text-[#ffe07d] border-[#18382e]'
                      : 'wox-btn text-[#2a3b34]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* OUTFIT TAB */}
            {tab === 'outfit' && (
              <div className="space-y-3">
                <div className="p-2.5 rounded-[3px] bg-[#e9efea] border border-[#b8c7bf] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1d2724]">
                      ปรับชุดอัตโนมัติตามช่วงวัยและยศ
                    </div>
                    <div className="text-[10px] text-[#52625b]">
                      {draft.autoOutfit !== false
                        ? 'เปิดอยู่: ระบบจะเปลี่ยนชุดตามวัย อาชีพ พ่อค้า ขุนนาง เซียน ให้อัตโนมัติ'
                        : 'ปิดอยู่: สวมชุดและโทนสีที่คุณเลือกเองด้านล่างตลอดเวลา'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, autoOutfit: p.autoOutfit === false }))}
                    className={`px-2.5 py-1 rounded-[3px] text-[11px] font-bold border-2 shrink-0 cursor-pointer ${
                      draft.autoOutfit !== false
                        ? 'bg-[#2c6b59] text-white border-[#163b30]'
                        : 'bg-white text-[#52625b] border-[#b8c7bf]'
                    }`}
                  >
                    {draft.autoOutfit !== false ? 'อัตโนมัติ' : 'กำหนดเอง'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {availableOutfits.map((outfit) => {
                    const active = draft.autoOutfit === false && draft.outfitId === outfit.id;
                    const recommendedForAge = outfit.recommendedStages?.includes(currentStage);
                    return (
                      <button
                        key={outfit.id}
                        type="button"
                        onClick={() => handlePickOutfit(outfit.id)}
                        className={`p-2 rounded-[3px] border-2 text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#e0efe7] border-[#2c6b59]'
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
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-[#1d2724] truncate">
                              {outfit.name}
                            </span>
                            {recommendedForAge && (
                              <span className="px-1 py-0.2 rounded-[2px] bg-[#fef3c7] border border-[#eab308]/50 text-[9px] font-bold text-[#92400e] shrink-0">
                                เหมาะวัยนี้
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#2c6b59] font-semibold truncate">
                            {outfit.tag}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Color Pickers + Presets */}
                <div className="space-y-2 pt-2 border-t border-[#c9d6cf]">
                  <div className="text-xs font-bold text-[#1d2724]">โทนสีอาภรณ์และผ้าคาดเอว</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="p-2 rounded-[3px] bg-white border-2 border-[#c9d6cf] flex items-center justify-between cursor-pointer">
                      <span className="text-[11px] font-bold text-[#1d2724]">สีหลัก</span>
                      <input
                        type="color"
                        value={draft.outfitPrimaryColor || '#236B58'}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            outfitPrimaryColor: e.target.value,
                            autoOutfit: false,
                          }))
                        }
                        className="w-7 h-7 rounded cursor-pointer border border-[#8ea398]"
                      />
                    </label>
                    <label className="p-2 rounded-[3px] bg-white border-2 border-[#c9d6cf] flex items-center justify-between cursor-pointer">
                      <span className="text-[11px] font-bold text-[#1d2724]">สีรอง/ขลิบ</span>
                      <input
                        type="color"
                        value={draft.outfitSecondaryColor || '#E8DFC8'}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            outfitSecondaryColor: e.target.value,
                            autoOutfit: false,
                          }))
                        }
                        className="w-7 h-7 rounded cursor-pointer border border-[#8ea398]"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {OUTFIT_COLOR_PRESETS.map((combo) => (
                      <button
                        key={combo.name}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            outfitPrimaryColor: combo.primary,
                            outfitSecondaryColor: combo.secondary,
                            autoOutfit: false,
                          }))
                        }
                        className="wox-btn px-2 py-1 flex items-center gap-1.5 cursor-pointer"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-[2px] border border-black/20"
                          style={{ backgroundColor: combo.primary }}
                        />
                        <span
                          className="w-2 h-3.5 rounded-[2px] border border-black/20"
                          style={{ backgroundColor: combo.secondary }}
                        />
                        <span className="text-[10px] font-bold text-[#1d2724]">{combo.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* HAIR & HEADGEAR TAB */}
            {tab === 'hair' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#1d2724]">สีผม</div>
                  <div className="flex flex-wrap gap-2">
                    {ADULT_HAIR_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({ ...p, adultHairIndex: c.index, hairColor: c.hex }))
                        }
                        className={`px-2.5 py-1.5 rounded-[3px] border-2 flex items-center gap-1.5 cursor-pointer ${
                          draft.adultHairIndex === c.index
                            ? 'bg-[#e0efe7] border-[#2c6b59]'
                            : 'bg-white border-[#c9d6cf]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-black/30"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="text-[11px] font-bold text-[#1d2724]">{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#c9d6cf]">
                  <div className="text-xs font-bold text-[#1d2724]">ทรงผมด้านหลัง</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {HAIR_BACK_STYLES.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, hairBackId: b.id }))}
                        className={`p-2 rounded-[3px] border-2 text-left cursor-pointer ${
                          draft.hairBackId === b.id
                            ? 'bg-[#e0efe7] border-[#2c6b59]'
                            : 'bg-white border-[#c9d6cf]'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-[#1d2724] truncate">{b.name}</div>
                        <div className="text-[9px] text-[#52625b] truncate">{b.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#c9d6cf]">
                  <div className="text-xs font-bold text-[#1d2724]">เครื่องประดับศีรษะ / หมวก</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {HEADGEAR_STYLES.filter((h) => h.id !== 'royal_crown' || unlockedRoyal).map((hg) => (
                      <button
                        key={hg.id}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, headgearId: hg.id }))}
                        className={`p-2 rounded-[3px] border-2 text-left cursor-pointer ${
                          (draft.headgearId || 'auto') === hg.id
                            ? 'bg-[#e0efe7] border-[#2c6b59]'
                            : 'bg-white border-[#c9d6cf]'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-[#1d2724] truncate">{hg.name}</div>
                        <div className="text-[9px] text-[#52625b] truncate">{hg.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* FACE TAB */}
            {tab === 'face' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#1d2724]">สีดวงตา</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ADULT_EYE_OPTIONS.map((eye) => (
                      <button
                        key={eye.index}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            adultEyeIndex: eye.index,
                            eyeColor: eye.hex || p.eyeColor,
                          }))
                        }
                        className={`p-2 rounded-[3px] border-2 flex items-center gap-2 cursor-pointer ${
                          (draft.adultEyeIndex ?? 0) === eye.index
                            ? 'bg-[#e0efe7] border-[#2c6b59]'
                            : 'bg-white border-[#c9d6cf]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-black/30 shrink-0"
                          style={{ backgroundColor: eye.hex }}
                        />
                        <span className="text-[11px] font-bold text-[#1d2724] truncate">{eye.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#c9d6cf]">
                  <div className="text-xs font-bold text-[#1d2724]">สีคิ้ว</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ADULT_BROW_OPTIONS.map((b) => (
                      <button
                        key={b.index}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, adultBrowIndex: b.index }))}
                        className={`p-1.5 rounded-[3px] border-2 flex items-center gap-1.5 cursor-pointer ${
                          (draft.adultBrowIndex ?? 0) === b.index
                            ? 'bg-[#e0efe7] border-[#2c6b59]'
                            : 'bg-white border-[#c9d6cf]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/30 shrink-0"
                          style={{ backgroundColor: b.hex }}
                        />
                        <span className="text-[10px] font-bold text-[#1d2724] truncate">{b.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#c9d6cf]">
                  <div className="text-xs font-bold text-[#1d2724]">สีหน้า / รอยยิ้ม</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ADULT_MOUTH_OPTIONS.map((m) => (
                      <button
                        key={m.index}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({ ...p, adultMouthIndex: m.index, mouthIndex: m.index }))
                        }
                        className={`p-2 rounded-[3px] border-2 text-center cursor-pointer ${
                          (draft.adultMouthIndex ?? 0) === m.index
                            ? 'bg-[#e0efe7] border-[#2c6b59]'
                            : 'bg-white border-[#c9d6cf]'
                        }`}
                      >
                        <span className="text-[11px] font-bold text-[#1d2724]">{m.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SPIRIT PETS & FLYING MOUNTS TAB */}
            {tab === 'pets' && (
              <div className="space-y-3">
                <div className="p-2.5 rounded-[3px] bg-[#fdf4e7] border border-[#d69e2e]/50 text-[11px] text-[#5c3a12]">
                  เรียกอัญเชิญ <b>สัตว์เลี้ยงวิญญาณ (มังกรเพลิงแดง / มังกรทอง / หงส์เพลิงฟีนิกซ์)</b> ออกมายืน เดินซ้าย-ขวา บิน และนอนเคียงข้าง — และเมื่อบินเหาะเหิน <b>ตัวละครจะขี่สัตว์เลี้ยงเหาะแทนกระบี่!</b>
                </div>

                {/* Pet Pose Preview Tester */}
                <div className="p-2 rounded-[3px] bg-[#e9efea] border border-[#b8c7bf] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#1d2724]">
                      ทดสอบท่าทางสัตว์เลี้ยง (กด "พลิกด้าน" เพื่อดูซ้าย/ขวา):
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewFacing((f) => (f === 'right' ? 'left' : 'right'))}
                      className="px-2 py-0.5 rounded-[3px] bg-[#18382e] text-[#ffe07d] text-[10px] font-bold cursor-pointer"
                    >
                      หัน{previewFacing === 'right' ? 'ขวา →' : '← ซ้าย'}
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {PET_PREVIEW_POSES.map((pp) => (
                      <button
                        key={pp.id}
                        type="button"
                        onClick={() => setPetPreviewPose(pp.id)}
                        className={`py-1.5 px-1 rounded-[3px] text-[10px] font-bold border-2 cursor-pointer transition-colors ${
                          petPreviewPose === pp.id
                            ? 'bg-[#18382e] text-[#ffe07d] border-[#18382e]'
                            : 'wox-btn text-[#2a3b34]'
                        }`}
                      >
                        {pp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPet(null)}
                    className={`p-2.5 rounded-[3px] border-2 text-left cursor-pointer ${
                      selectedPet === null
                        ? 'bg-[#e0efe7] border-[#2c6b59]'
                        : 'bg-white border-[#c9d6cf]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#1d2724]">เก็บสัตว์เลี้ยงพักผ่อน</div>
                    <div className="text-[10px] text-[#52625b]">
                      เดินทางและเหาะเหินด้วยวิชาเซียนตามปกติ
                    </div>
                  </button>
                  {SPIRIT_PETS.map((pet) => {
                    const active = selectedPet === pet.id;
                    return (
                      <button
                        key={pet.id}
                        type="button"
                        onClick={() => setSelectedPet(pet.id)}
                        className={`p-2.5 rounded-[3px] border-2 text-left flex items-start gap-2.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#fef7e6] border-[#c87d1c]'
                            : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-[3px] shrink-0 mt-0.5 border border-black/25 shadow-sm flex items-center justify-center text-[11px] font-black text-white"
                          style={{
                            background: `linear-gradient(135deg, ${pet.color}, ${pet.accentColor})`,
                          }}
                        >
                          {pet.species === 'phoenix' ? '鳳' : '龍'}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#1d2724] truncate">{pet.name}</span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#18382e] text-[#ffe07d] shrink-0">
                              {pet.mountLabel}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#52625b] mt-0.5">{pet.description}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* IMMORTAL EFFECTS TAB */}
            {tab === 'effects' && (
              <div className="space-y-2.5">
                <div className="p-2.5 rounded-[3px] bg-[#e0efe7] border border-[#2c6b59]/40 text-[11px] text-[#18382e]">
                  เลือกเอฟเฟกต์ออร่าพลังเซียน (สายฟ้าดาราคราม บัวทอง ปราณกระบี่ สุริยคราส หมอกหยก) — ส่วนมังกรและฟีนิกซ์อยู่ในแท็บ <b>สัตว์เลี้ยง</b>!
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedEffect(null)}
                    className={`p-2.5 rounded-[3px] border-2 text-left cursor-pointer ${
                      selectedEffect === null
                        ? 'bg-[#e0efe7] border-[#2c6b59]'
                        : 'bg-white border-[#c9d6cf]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#1d2724]">ไม่สวมเอฟเฟกต์พิเศษ</div>
                    <div className="text-[10px] text-[#52625b]">แสดงเฉพาะออร่าปราณตามขั้นพลังปกติ</div>
                  </button>
                  {VISUAL_EFFECTS.map((fx) => {
                    const active = selectedEffect === fx.id;
                    return (
                      <button
                        key={fx.id}
                        type="button"
                        onClick={() => setSelectedEffect(fx.id)}
                        className={`p-2.5 rounded-[3px] border-2 text-left flex items-start gap-2.5 cursor-pointer ${
                          active
                            ? 'bg-[#e0efe7] border-[#2c6b59]'
                            : 'bg-white border-[#c9d6cf] hover:bg-[#f6f9f6]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 mt-0.5 border border-black/25 shadow-sm"
                          style={{ backgroundColor: fx.color }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1d2724] truncate">{fx.name}</div>
                          <div className="text-[10px] text-[#52625b] line-clamp-2">{fx.description}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#e9f0ec] border-t-2 border-[#c4d3cb] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="wox-btn px-4 py-2 text-xs font-bold cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="wox-btn-primary px-5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PixelSparkleIcon className="w-3.5 h-3.5" />
            บันทึกอาภรณ์และรูปลักษณ์
          </button>
        </div>
      </div>
    </div>
  );
};
