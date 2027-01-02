import React, { useEffect, useRef, useState } from 'react';
import { getAgeStageForYears, normalizeAppearance } from '../data/appearancePresets';
import { IMMORTAL_REALM_INDEX, SPIRIT_PETS, SpiritPetMeta } from '../data/lore';
import {
  MAX_PET_BOND_LEVEL,
  SpiritPetInteractAction,
  findFeedablePetItem,
  getPetBondExpRequired,
  getPetBondLevel,
  getSpiritPetBonuses,
  getSpiritPetUnlockStatus,
} from '../engine/gameEngine';
import { GameState, SpiritPetId, SpiritPetPose } from '../types/game';
import { ensureMaleAdultSpritesLoaded } from '../utils/maleAdultSpriteRenderer';
import { drawPixelCharacter } from '../utils/pixelCharacterRenderer';
import { drawSpiritPet, getPetMountRiderOffset } from '../utils/spiritPetRenderer';
import { PixelCheckIcon, PixelFlipIcon, PixelSparkleIcon } from './PixelIcons';

interface SpiritPetPanelProps {
  gameState: GameState;
  onEquipSpiritPet: (petId: SpiritPetId | null) => void;
  onUnlockSpiritPet: (
    petId: SpiritPetId,
    mode?: 'egg' | 'ritual_stones' | 'ritual_silver'
  ) => { success: boolean; message: string };
  onInteractSpiritPet: (
    petId: SpiritPetId,
    action: SpiritPetInteractAction
  ) => { success: boolean; message: string };
}

const PET_POSES: { id: SpiritPetPose; label: string }[] = [
  { id: 'stand', label: 'ยืน' },
  { id: 'walk', label: 'เดิน' },
  { id: 'fly', label: 'บิน' },
  { id: 'sleep', label: 'นอน' },
  { id: 'mount_fly', label: 'ขี่บิน' },
];

const STAT_LABELS_TH: Record<string, string> = {
  body: 'กายา',
  mind: 'จิตใจ',
  wisdom: 'ปัญญา',
  luck: 'โชคลาภ',
  charm: 'เสน่ห์',
};

interface PetPreviewCanvasProps {
  pet: SpiritPetMeta;
  gameState: GameState;
  pose: SpiritPetPose;
  facing: 'left' | 'right';
  locked: boolean;
}

const PetPreviewCanvas: React.FC<PetPreviewCanvasProps> = ({
  pet,
  gameState,
  pose,
  facing,
  locked,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveRef = useRef({ pet, gameState, pose, facing, locked });
  liveRef.current = { pet, gameState, pose, facing, locked };

  useEffect(() => {
    ensureMaleAdultSpritesLoaded();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      const {
        pet: curPet,
        gameState: st,
        pose: curPose,
        facing: curFacing,
        locked: isLocked,
      } = liveRef.current;

      const W = canvas.width;
      const H = canvas.height;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Rich night-azure / obsidian sanctuary sky backdrop tailored per species
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      if (curPet.id === 'pet_crimson_dragon') {
        bgGrad.addColorStop(0, '#170c0f');
        bgGrad.addColorStop(0.58, '#281316');
        bgGrad.addColorStop(1, '#130b0c');
      } else if (curPet.id === 'pet_golden_dragon') {
        bgGrad.addColorStop(0, '#16110a');
        bgGrad.addColorStop(0.58, '#2a1f10');
        bgGrad.addColorStop(1, '#140f0a');
      } else {
        bgGrad.addColorStop(0, '#180e0d');
        bgGrad.addColorStop(0.58, '#2b1611');
        bgGrad.addColorStop(1, '#140c0a');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle glowing spiritual mist aura behind pet
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.52, 8, W * 0.5, H * 0.52, W * 0.44);
      glow.addColorStop(0, `${curPet.accentColor}38`);
      glow.addColorStop(0.55, `${curPet.color}18`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Ground stone terrace line for non-airborne poses
      if (curPose !== 'mount_fly' && curPose !== 'fly') {
        const floorY = H - 24;
        const floorGrad = ctx.createLinearGradient(0, floorY, 0, H);
        floorGrad.addColorStop(0, 'rgba(226,188,107,0.16)');
        floorGrad.addColorStop(1, 'rgba(18,12,10,0.88)');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, floorY, W, H - floorY);
        ctx.fillStyle = 'rgba(226,188,107,0.32)';
        ctx.fillRect(0, floorY, W, 1);
      } else {
        // Drifting clouds when flying
        ctx.fillStyle = 'rgba(255, 240, 210, 0.08)';
        for (let i = 0; i < 4; i++) {
          const cx = ((W + 60) - ((tick * (0.6 + i * 0.25) + i * 74) % (W + 120)));
          const cy = 26 + i * 32;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 34 + i * 8, 9, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (isLocked) {
        ctx.globalAlpha = 0.72;
      }

      if (curPose === 'mount_fly') {
        const mountX = W * 0.5;
        const mountY = H - 28 + Math.sin(tick * 0.09) * 4;
        const mountScale = 1.82;
        const riderOff = getPetMountRiderOffset(curPet.id, tick, mountScale, curFacing);

        drawSpiritPet(ctx, {
          petId: curPet.id,
          centerX: mountX,
          feetY: mountY,
          scale: mountScale,
          facing: curFacing,
          pose: 'mount_fly',
          tick,
          layer: 'back',
          showGroundShadow: false,
        });

        const isImmortalFrozen =
          Boolean(st.cultivationUnlocked) &&
          (st.realmIndex >= IMMORTAL_REALM_INDEX || st.lockedAppearanceAge !== null);
        const visualAge = st.lockedAppearanceAge !== null ? st.lockedAppearanceAge : st.ageYears;
        const ageStage = getAgeStageForYears(visualAge, isImmortalFrozen);

        drawPixelCharacter(ctx, {
          centerX: mountX + riderOff.dx,
          feetY: mountY + riderOff.dy,
          scale: 1.85,
          facing: curFacing,
          pose: 'idle',
          animFrame: 0,
          tick,
          appearance: normalizeAppearance(st.appearance),
          ageStage,
          visualAge,
          actualAge: st.ageYears,
          forceWhiteHair: ageStage === 'elderly',
          isCultivator: Boolean(st.cultivationUnlocked),
          cultivationPath: st.cultivationPath,
          realmIndex: st.realmIndex,
          officialRank: st.officialRank,
          royalRole: st.royalSuccession?.isRoyal ? st.royalSuccession.royalRole : undefined,
          equippedWeaponId: st.equippedWeaponId,
          activeEffectId: st.activeEffectId,
          showGroundShadow: false,
          showQiAura: Boolean(st.cultivationUnlocked),
          showSpecialEffects: Boolean(st.activeEffectId),
          useMaleAdultSpriteSheet: true,
        });

        drawSpiritPet(ctx, {
          petId: curPet.id,
          centerX: mountX,
          feetY: mountY,
          scale: mountScale,
          facing: curFacing,
          pose: 'mount_fly',
          tick,
          layer: 'front',
          showGroundShadow: false,
        });
      } else {
        const feetY =
          curPose === 'fly'
            ? H - 46 + Math.sin(tick * 0.08) * 6
            : curPose === 'sleep'
              ? H - 22
              : H - 24;
        const petScale = curPet.species === 'phoenix' ? 2.15 : 2.1;

        drawSpiritPet(ctx, {
          petId: curPet.id,
          centerX: W * 0.5,
          feetY,
          scale: petScale,
          facing: curFacing,
          pose: curPose,
          tick,
          layer: 'all',
          showGroundShadow: curPose !== 'fly',
        });
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={164}
      className="w-full h-[156px] block rounded-[4px] border border-[#6c5539]/75 shadow-inner"
    />
  );
};

export const SpiritPetPanel: React.FC<SpiritPetPanelProps> = ({
  gameState,
  onEquipSpiritPet,
  onUnlockSpiritPet,
  onInteractSpiritPet,
}) => {
  const [posesByPet, setPosesByPet] = useState<Partial<Record<SpiritPetId, SpiritPetPose>>>({});
  const [facingByPet, setFacingByPet] = useState<Partial<Record<SpiritPetId, 'left' | 'right'>>>({});
  const [feedback, setFeedback] = useState<{ petId: SpiritPetId; ok: boolean; text: string } | null>(
    null
  );

  const activeBonuses = getSpiritPetBonuses(gameState);
  const activePetMeta = SPIRIT_PETS.find((p) => p.id === gameState.activePetId) ?? null;
  const feedableItem = findFeedablePetItem(gameState);

  const handleUnlock = (
    petId: SpiritPetId,
    mode?: 'egg' | 'ritual_stones' | 'ritual_silver'
  ) => {
    const res = onUnlockSpiritPet(petId, mode);
    setFeedback({ petId, ok: res.success, text: res.message });
  };

  const handleInteract = (petId: SpiritPetId, action: SpiritPetInteractAction) => {
    const res = onInteractSpiritPet(petId, action);
    setFeedback({ petId, ok: res.success, text: res.message });
  };

  return (
    <div className="space-y-3.5" data-testid="spirit-pets-panel">
      {/* Active Spirit Pet Summary Banner */}
      <div className="rounded-[5px] border border-[#b98f46]/55 bg-gradient-to-br from-[#231814] via-[#1c1311] to-[#150f0d] p-3.5 space-y-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.38)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#4a1c1a] border border-[#c9624c]/55 text-[10px] font-bold text-[#ffd9b5]">
                <PixelSparkleIcon className="w-3 h-3 text-[#f6cc6d]" />
                วิหารสัตว์เทพเคียงกาย
              </span>
              <h3 className="text-sm font-bold text-[#f7e7c2]">
                สัตว์เลี้ยงวิญญาณ · มังกร &amp; หงส์เพลิงอมตะ
              </h3>
            </div>
            <p className="text-xs text-[#cbbba0] mt-1 leading-relaxed">
              อัญเชิญมังกรหรือหงส์เพลิงออกมายืน เดินซ้าย-ขวา บิน นอนเคียงข้างในฉาก — เมื่อเดินทางหรือเข้าลานชุมนุม{' '}
              <strong className="text-[#f4d482]">ตัวละครจะขี่สัตว์เลี้ยงเหาะข้ามฟ้าทันที!</strong> พร้อมรับบัฟพลังและสกิลพิเศษประจำตัว
            </p>
          </div>

          {activePetMeta && (
            <button
              type="button"
              onClick={() => onEquipSpiritPet(null)}
              className="min-h-[38px] px-3 rounded-[4px] border border-[#8e6d47] bg-[#2a1d19] hover:bg-[#382620] text-xs font-bold text-[#f2dfb7] cursor-pointer shrink-0 transition-colors"
            >
              เรียกเก็บ {activePetMeta.name}
            </button>
          )}
        </div>

        {/* Active Bonus Chips */}
        {activePetMeta ? (
          <div className="rounded-[4px] bg-[#140e0d]/85 border border-[#8a6a3c]/45 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
              <span className="font-bold text-[#f7d887]">
                กำลังอัญเชิญเคียงข้าง: {activePetMeta.name} (ความผูกพัน Lv.{activeBonuses.bondLevel})
              </span>
              <span className="text-[11px] font-semibold text-[#8fd9be]">
                {activePetMeta.mountLabel} · เดินทางเร็วขึ้น +{activeBonuses.travelSpeedBonusPct}%
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {Object.entries(activeBonuses.stats).map(([k, v]) => (
                <span
                  key={k}
                  className="px-2 py-0.5 rounded-[3px] bg-[#241b16] border border-[#735c3e]/60 text-[#f3e5c7] font-num"
                >
                  +{v} {STAT_LABELS_TH[k] || k}
                </span>
              ))}
              {activeBonuses.qiBonusPct > 0 && (
                <span className="px-2 py-0.5 rounded-[3px] bg-[#142d2a] border border-[#3e8b79]/55 text-[#9ee9d1] font-num">
                  ปราณ +{activeBonuses.qiBonusPct}%
                </span>
              )}
              {activeBonuses.breakthroughBonusPct > 0 && (
                <span className="px-2 py-0.5 rounded-[3px] bg-[#2e2312] border border-[#b88f3d]/55 text-[#ffe190] font-num">
                  ทะลวงขั้น +{activeBonuses.breakthroughBonusPct}%
                </span>
              )}
              {activeBonuses.damageReductionPct > 0 && (
                <span className="px-2 py-0.5 rounded-[3px] bg-[#301616] border border-[#a8493b]/55 text-[#ffbcb2] font-num">
                  ลดบาดเจ็บ -{activeBonuses.damageReductionPct}%
                </span>
              )}
              {activeBonuses.silverIncomeBonusPct > 0 && (
                <span className="px-2 py-0.5 rounded-[3px] bg-[#2e2312] border border-[#b88f3d]/55 text-[#ffe190] font-num">
                  รายได้ตำลึง +{activeBonuses.silverIncomeBonusPct}%
                </span>
              )}
              {activeBonuses.alchemyBonusPct > 0 && (
                <span className="px-2 py-0.5 rounded-[3px] bg-[#142d2a] border border-[#3e8b79]/55 text-[#9ee9d1] font-num">
                  ปรุงโอสถ +{activeBonuses.alchemyBonusPct}%
                </span>
              )}
              {activeBonuses.monthlyHeal > 0 && (
                <span className="px-2 py-0.5 rounded-[3px] bg-[#1a2c20] border border-[#4b9464]/55 text-[#a9ebb9] font-num">
                  ฟื้น +{activeBonuses.monthlyHeal} HP/เดือน
                </span>
              )}
              {activeBonuses.lifespanBonusYears > 0 && (
                <span className="px-2 py-0.5 rounded-[3px] bg-[#2c2113] border border-[#c09545]/55 text-[#ffe59e] font-num">
                  อายุขัย +{activeBonuses.lifespanBonusYears} ปี
                </span>
              )}
              {activePetMeta.hasNirvanaRevive && (
                <span className="px-2 py-0.5 rounded-[3px] bg-[#3c1914] border border-[#e06a38]/65 text-[#ffd0a6] font-semibold">
                  {activeBonuses.canNirvanaRevive
                    ? '✦ คืนชีพนิพพานพร้อมทำงาน'
                    : `✦ คืนชีพนิพพานพักฟื้น (เหลือ ${activeBonuses.nirvanaCooldownYearsLeft} ปี)`}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-[4px] bg-[#140e0d]/75 border border-[#604b39]/45 px-3 py-2 text-xs text-[#baa991]">
            ยังไม่ได้อัญเชิญสัตว์เลี้ยงออกเคียงข้าง — ปลดล็อกมังกรหรือหงส์เพลิงด้านล่างแล้วกด{' '}
            <strong className="text-[#f4d482]">«อัญเชิญออกเคียงข้าง»</strong> เพื่อรับพลังและขี่เหาะเหิน!
          </div>
        )}
      </div>

      {/* Spirit Pet Cards */}
      <div className="space-y-3.5">
        {SPIRIT_PETS.map((pet) => {
          const status = getSpiritPetUnlockStatus(gameState, pet.id);
          const bondLevel = getPetBondLevel(gameState, pet.id);
          const bondExp = gameState.petBondExp?.[pet.id] ?? 0;
          const bondReq = getPetBondExpRequired(bondLevel);
          const bondPct =
            bondLevel >= MAX_PET_BOND_LEVEL ? 100 : Math.min(100, Math.round((bondExp / bondReq) * 100));
          const pettedThisYear = gameState.petLastInteractYear?.[pet.id] === gameState.ageYears;
          const skillUsedThisYear = gameState.petLastSkillYear?.[pet.id] === gameState.ageYears;

          const pose = posesByPet[pet.id] ?? (status.isActive ? 'fly' : 'stand');
          const facing = facingByPet[pet.id] ?? 'right';
          const petFeedback = feedback?.petId === pet.id ? feedback : null;

          return (
            <div
              key={pet.id}
              data-testid={`spirit-pet-card-${pet.id}`}
              className={`rounded-[6px] border-2 p-3.5 space-y-3 transition-colors shadow-[0_6px_18px_rgba(0,0,0,0.34)] ${
                status.isActive
                  ? 'border-[#e2bc6b] bg-gradient-to-br from-[#271b16] via-[#1d1411] to-[#16100e]'
                  : status.isUnlocked
                    ? 'border-[#7c6445] bg-[#1b1311]'
                    : 'border-[#544336] bg-[#17110f]'
              }`}
            >
              {/* Top Grid: Live Canvas Preview + Identity & Controls */}
              <div className="grid grid-cols-1 md:grid-cols-[248px_1fr] gap-3.5 items-start">
                {/* Left: Live Animated Canvas + Pose Switcher */}
                <div className="space-y-1.5">
                  <div className="relative">
                    <PetPreviewCanvas
                      pet={pet}
                      gameState={gameState}
                      pose={pose}
                      facing={facing}
                      locked={!status.isUnlocked}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFacingByPet((prev) => ({
                          ...prev,
                          [pet.id]: facing === 'right' ? 'left' : 'right',
                        }))
                      }
                      title="พลิกด้านซ้าย/ขวา"
                      className="absolute top-2 right-2 px-2 py-0.5 rounded-[3px] bg-[#140e0d]/85 border border-[#a98952]/55 text-[10px] font-bold text-[#f6e6c5] inline-flex items-center gap-1 cursor-pointer hover:bg-[#2a1d17]"
                    >
                      <PixelFlipIcon className="w-3 h-3" />
                      {facing === 'right' ? 'ขวา' : 'ซ้าย'}
                    </button>
                    <div
                      className="absolute top-2 left-2 px-2 py-0.5 rounded-[3px] text-[10px] font-bold border shadow-sm"
                      style={{
                        backgroundColor: status.isActive
                          ? 'rgba(130, 38, 30, 0.92)'
                          : status.isUnlocked
                            ? 'rgba(22, 68, 55, 0.92)'
                            : 'rgba(20, 14, 13, 0.88)',
                        borderColor: status.isActive
                          ? '#f0c86d'
                          : status.isUnlocked
                            ? '#59b597'
                            : '#735e4a',
                        color: status.isActive
                          ? '#fff0c2'
                          : status.isUnlocked
                            ? '#c9f7e5'
                            : '#c9b79f',
                      }}
                    >
                      {status.isActive
                        ? '✦ กำลังเคียงข้าง'
                        : status.isUnlocked
                          ? 'ปลดล็อกแล้ว'
                          : 'ยังไม่ปลดล็อก'}
                    </div>
                  </div>

                  {/* Pose Preview Strip */}
                  <div className="grid grid-cols-5 gap-1">
                    {PET_POSES.map((p) => {
                      const activePose = pose === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPosesByPet((prev) => ({ ...prev, [pet.id]: p.id }))}
                          className={`py-1 rounded-[3px] text-[10px] font-bold border cursor-pointer transition-colors ${
                            activePose
                              ? 'bg-[#4f201d] text-[#ffe59e] border-[#d9ae5a]'
                              : 'bg-[#211715] text-[#bfa98f] border-[#4e3e32] hover:bg-[#2c1f1b]'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Info, Bond Level, Summon/Unlock & Interactive Actions */}
                <div className="space-y-2.5 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="w-6 h-6 rounded-[4px] shrink-0 border border-[#f0cf82]/60 shadow-sm flex items-center justify-center text-xs font-black text-white"
                          style={{
                            background: `linear-gradient(135deg, ${pet.color}, ${pet.accentColor})`,
                          }}
                        >
                          {pet.species === 'phoenix' ? '鳳' : '龍'}
                        </span>
                        <h4 className="text-base font-bold text-[#faeccd] leading-tight">
                          {pet.name}
                        </h4>
                      </div>
                      <div className="text-xs font-semibold text-[#d9b468] mt-0.5">
                        {pet.subtitle}
                      </div>
                    </div>

                    {status.isUnlocked && (
                      <div className="text-right shrink-0">
                        <div className="text-xs font-num font-bold text-[#f7d887]">
                          ความผูกพัน Lv.{bondLevel}/{MAX_PET_BOND_LEVEL}
                        </div>
                        <div className="text-[10px] text-[#a99882] font-num">
                          {bondLevel >= MAX_PET_BOND_LEVEL
                            ? 'สายสัมพันธ์สูงสุด'
                            : `${bondExp}/${bondReq} EXP`}
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-[#d6c7b0] leading-relaxed">{pet.description}</p>

                  {/* Bond Progress Bar (when unlocked) */}
                  {status.isUnlocked && (
                    <div className="space-y-1">
                      <div className="h-2 rounded-full bg-[#120c0b] border border-[#5a4738] overflow-hidden">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${bondPct}%`,
                            background: `linear-gradient(90deg, ${pet.color}, ${pet.accentColor})`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Feedback Toast for this pet */}
                  {petFeedback && (
                    <div
                      className={`px-3 py-2 rounded-[4px] border text-xs leading-relaxed ${
                        petFeedback.ok
                          ? 'bg-[#172c24] border-[#4ca082]/60 text-[#d4f7e7]'
                          : 'bg-[#331717] border-[#b45042]/60 text-[#ffd3cb]'
                      }`}
                    >
                      {petFeedback.text}
                    </div>
                  )}

                  {/* Primary Action Buttons: Unlocked vs Locked */}
                  {status.isUnlocked ? (
                    <div className="space-y-2 pt-0.5">
                      <div className="flex flex-wrap gap-2">
                        {status.isActive ? (
                          <button
                            type="button"
                            onClick={() => onEquipSpiritPet(null)}
                            className="min-h-[38px] px-3.5 rounded-[4px] border border-[#9e7c4d] bg-[#2a1d19] hover:bg-[#382721] text-xs font-bold text-[#f3e1bd] cursor-pointer transition-colors"
                          >
                            เรียกเก็บพักผ่อน
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onEquipSpiritPet(pet.id)}
                            className="min-h-[38px] px-4 rounded-[4px] border border-[#ecc46d] bg-gradient-to-b from-[#7a2822] to-[#521916] hover:from-[#8d2f28] hover:to-[#631e1a] text-xs font-bold text-[#fff1cb] inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                          >
                            <PixelCheckIcon className="w-3.5 h-3.5 text-[#f7d887]" />
                            อัญเชิญออกเคียงข้าง ({pet.mountLabel})
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={skillUsedThisYear}
                          onClick={() => handleInteract(pet.id, 'blessing')}
                          className="min-h-[38px] px-3.5 rounded-[4px] border border-[#d4a54a] bg-gradient-to-b from-[#463117] to-[#2e200f] hover:from-[#573d1d] hover:to-[#3b2913] text-xs font-bold text-[#ffe5a1] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                          title={pet.activeSkillDesc}
                        >
                          <PixelSparkleIcon className="w-3.5 h-3.5 text-[#f9d574]" />
                          {skillUsedThisYear
                            ? `ใช้ «${pet.activeSkillName}» แล้วปีนี้`
                            : `ใช้พลัง: ${pet.activeSkillName}`}
                        </button>
                      </div>

                      {/* Bonding & Care Row */}
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={pettedThisYear}
                          onClick={() => handleInteract(pet.id, 'pet')}
                          className="min-h-[34px] px-3 rounded-[4px] border border-[#685341] bg-[#221815] hover:bg-[#2e211d] text-[11px] font-bold text-[#efe0c2] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          {pettedThisYear ? 'สื่อจิตแล้วปีนี้' : 'ลูบหัวสื่อจิต (+30 EXP · ฟรี/ปี)'}
                        </button>

                        <button
                          type="button"
                          disabled={bondLevel >= MAX_PET_BOND_LEVEL || gameState.spiritStones < 10}
                          onClick={() => handleInteract(pet.id, 'feed_stone')}
                          className="min-h-[34px] px-3 rounded-[4px] border border-[#3e7d6c] bg-[#152925] hover:bg-[#1c3832] text-[11px] font-bold text-[#b8f0dc] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          ป้อนหินวิญญาณ (10 หิน · +55 EXP)
                        </button>

                        {feedableItem && (
                          <button
                            type="button"
                            disabled={bondLevel >= MAX_PET_BOND_LEVEL}
                            onClick={() => handleInteract(pet.id, 'feed_herb')}
                            className="min-h-[34px] px-3 rounded-[4px] border border-[#5d7a47] bg-[#1c2818] hover:bg-[#253620] text-[11px] font-bold text-[#d2f0b8] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            ป้อน {feedableItem.name} (+45 EXP)
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Locked: Clear Acquisition Buttons + Milestone Check */
                    <div className="rounded-[4px] bg-[#130d0c] border border-[#69523d]/65 p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-[#f2cf7c]">
                          เงื่อนไขพิธีปลุกสัตว์เทพ:
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-[3px] ${
                            status.milestoneMet || status.hasEggItem
                              ? 'bg-[#17352b] text-[#9debd0] border border-[#3f8f76]/55'
                              : 'bg-[#2a1d19] text-[#d1bda1] border border-[#624e3d]'
                          }`}
                        >
                          {status.hasEggItem
                            ? `✦ มี «${status.eggItemName}» พร้อมฟัก!`
                            : status.milestoneMet
                              ? '✓ ผ่านเงื่อนไขแล้ว'
                              : 'ยังไม่ผ่านเงื่อนไข'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#c7b69d]">{status.milestoneProgressText}</div>

                      <div className="flex flex-wrap gap-2 pt-0.5">
                        {status.hasEggItem && (
                          <button
                            type="button"
                            onClick={() => handleUnlock(pet.id, 'egg')}
                            className="min-h-[36px] px-3.5 rounded-[4px] border border-[#f5cd6d] bg-gradient-to-b from-[#8b2b22] to-[#5d1a16] hover:from-[#a13328] hover:to-[#6d1f1a] text-xs font-bold text-[#fff3cd] inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <PixelSparkleIcon className="w-3.5 h-3.5 text-[#ffe187]" />
                            ฟัก «{status.eggItemName}» ทันที!
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={!status.canUnlockViaStones}
                          onClick={() => handleUnlock(pet.id, 'ritual_stones')}
                          className="min-h-[36px] px-3.5 rounded-[4px] border border-[#c89f52] bg-[#2a1f16] hover:bg-[#3a2a1c] text-xs font-bold text-[#f7dda0] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed font-num"
                        >
                          ทำพิธีอัญเชิญ ({status.stoneCost} หินวิญญาณ · มี {gameState.spiritStones})
                        </button>

                        {status.silverCost && (
                          <button
                            type="button"
                            disabled={!status.canUnlockViaSilver}
                            onClick={() => handleUnlock(pet.id, 'ritual_silver')}
                            className="min-h-[36px] px-3.5 rounded-[4px] border border-[#a58447] bg-[#261c15] hover:bg-[#35261c] text-xs font-bold text-[#f2dba6] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed font-num"
                          >
                            บวงสรวงด้วยตำลึง ({status.silverCost.toLocaleString()} ตำลึง)
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Two-Column Details: How to Obtain + Abilities & Perks */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 pt-2 border-t border-[#4b3a2e]/70">
                <div className="rounded-[4px] bg-[#130d0c]/90 border border-[#4e3d31]/75 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#e8c370]">
                    วิธีได้รับ «{pet.name}»
                  </div>
                  <ul className="space-y-1 text-[11px] text-[#cbbba2] list-disc pl-4 leading-relaxed">
                    {pet.acquisitionPaths.map((line, idx) => (
                      <li key={idx}>{line}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[4px] bg-[#130d0c]/90 border border-[#4e3d31]/75 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#89dfc1]">
                    ความสามารถ &amp; พลังพิเศษ (ทำอะไรได้บ้าง)
                  </div>
                  <ul className="space-y-1 text-[11px] text-[#cbbba2] list-disc pl-4 leading-relaxed">
                    {pet.abilityHighlights.map((line, idx) => (
                      <li key={idx}>{line}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
