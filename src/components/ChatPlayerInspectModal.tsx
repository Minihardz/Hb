import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, RefreshCw, Sparkles, UserCheck, UserPlus, X } from 'lucide-react';
import {
  ADMIN_LEVEL_INFO,
  OFFICIAL_RANKS,
  ORIGINS,
  VISUAL_EFFECTS,
  getItemById,
} from '../data/lore';
import {
  OUTFIT_ARCHETYPES,
  normalizeAppearance,
} from '../data/appearancePresets';
import { CULTIVATION_STAGES, SWORD_FLIGHT_REALM_INDEX } from '../data/cultivationStages';
import {
  drawPixelCharacter,
  type AgeStage,
} from '../utils/pixelCharacterRenderer';
import {
  getAdminRankVisualStyle,
  getTitleVisualStyle,
  resolveTitleDefinition,
} from '../utils/titleStyles';
import { TitleBadge } from './TitleBadge';
import { AdminRankBadge } from './AdminRankBadge';
import type {
  AdminLevel,
  CharacterAppearance,
  CharacterPose,
  FriendEntry,
  FriendRequestEntry,
  GameState,
  OfficialRankLevel,
  PlazaAvatarState,
  RoyalRole,
  VisualEffectId,
} from '../types/game';

export interface InspectedPlayerProfile {
  playerId: string;
  characterName: string;
  realmIndex: number;
  realmName: string;
  cultivationUnlocked: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  officialRank: number;
  titleId: string;
  title: string;
  adminLevel: AdminLevel;
  online: boolean;
  equippedWeaponId: string | null;
  activeEffectId: VisualEffectId | null;
  originId?: string;
  royalRole?: RoyalRole;
  visualAge: number;
  outfitIndex: number;
  appearance: CharacterAppearance;
}

interface ChatPlayerInspectModalProps {
  playerId: string;
  fallbackName: string;
  fallbackTitle?: string;
  fallbackTitleId?: string;
  fallbackAdminLevel?: AdminLevel;
  selfPlayerId: string;
  selfGameState: GameState;
  plazaPlayers: PlazaAvatarState[];
  friends: FriendEntry[];
  incomingRequests: FriendRequestEntry[];
  outgoingRequests: FriendRequestEntry[];
  isConnected: boolean;
  onSendFriendRequest: (target: {
    playerId: string;
    characterName: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onRespondFriendRequest: (request: FriendRequestEntry, accept: boolean) => Promise<boolean>;
  onClose: () => void;
}

const VALID_ROYAL_ROLES = new Set<string>(['emperor', 'empress', 'prince', 'princess']);

function resolveAgeStage(age: number): AgeStage {
  if (age <= 2) return 'infant';
  if (age <= 8) return 'child';
  if (age <= 15) return 'youth';
  if (age <= 34) return 'adult';
  if (age <= 54) return 'middle_aged';
  return 'elderly';
}

function getAgeStageLabel(age: number): string {
  if (age <= 2) return 'วัยทารก';
  if (age <= 8) return 'วัยเด็ก';
  if (age <= 15) return 'วัยเยาว์';
  if (age <= 34) return 'วัยหนุ่มสาว';
  if (age <= 54) return 'วัยกลางคน';
  return 'วัยชรา';
}

function getRoyalRoleLabel(role?: string): string | null {
  switch (role) {
    case 'emperor':
      return 'องค์จักรพรรดิ';
    case 'empress':
      return 'องค์จักรพรรดินี';
    case 'prince':
      return 'องค์ชาย';
    case 'princess':
      return 'องค์หญิง';
    default:
      return null;
  }
}

function buildSelfProfile(
  selfPlayerId: string,
  st: GameState,
  fallbackAdminLevel: AdminLevel
): InspectedPlayerProfile {
  const stage = CULTIVATION_STAGES[st.realmIndex] || CULTIVATION_STAGES[0];
  const royalRole =
    st.royalSuccession?.isRoyal &&
    st.royalSuccession.royalRole &&
    VALID_ROYAL_ROLES.has(st.royalSuccession.royalRole)
      ? (st.royalSuccession.royalRole as RoyalRole)
      : undefined;
  const outfitIdx = st.appearance?.outfitIndex ?? 0;
  return {
    playerId: selfPlayerId,
    characterName: st.characterName,
    realmIndex: st.realmIndex,
    realmName: st.cultivationUnlocked ? stage.fullName : 'ชาวบ้านธรรมดา',
    cultivationUnlocked: st.cultivationUnlocked,
    cultivationPath: st.cultivationPath,
    officialRank: st.officialRank,
    titleId: st.equippedTitleId || '',
    title: st.title || '',
    adminLevel: fallbackAdminLevel,
    online: true,
    equippedWeaponId: st.equippedWeaponId || null,
    activeEffectId: st.activeEffectId || null,
    originId: st.originId,
    royalRole,
    visualAge: st.ageYears,
    outfitIndex: outfitIdx,
    appearance: normalizeAppearance(st.appearance),
  };
}

function buildFromPlazaAvatar(av: PlazaAvatarState): InspectedPlayerProfile {
  const royalRole =
    av.royalRole && VALID_ROYAL_ROLES.has(av.royalRole) ? (av.royalRole as RoyalRole) : undefined;
  const outfitIdx = av.outfitIndex ?? av.appearance?.outfitIndex ?? 0;
  return {
    playerId: av.playerId,
    characterName: av.characterName,
    realmIndex: av.realmIndex,
    realmName: av.realmName,
    cultivationUnlocked: av.cultivationUnlocked,
    cultivationPath: av.cultivationPath,
    officialRank: av.officialRank,
    titleId: av.titleId || '',
    title: av.title || '',
    adminLevel: av.adminLevel || 0,
    online: true,
    equippedWeaponId: av.equippedWeaponId || null,
    activeEffectId: (av.activeEffectId as VisualEffectId | null) || null,
    royalRole,
    visualAge: av.visualAge ?? 19,
    outfitIndex: outfitIdx,
    appearance: normalizeAppearance(
      av.appearance ? { ...av.appearance, outfitIndex: av.appearance.outfitIndex ?? outfitIdx } : { outfitIndex: outfitIdx }
    ),
  };
}

export const ChatPlayerInspectModal: React.FC<ChatPlayerInspectModalProps> = ({
  playerId,
  fallbackName,
  fallbackTitle = '',
  fallbackTitleId = '',
  fallbackAdminLevel = 0,
  selfPlayerId,
  selfGameState,
  plazaPlayers,
  friends,
  incomingRequests,
  outgoingRequests,
  isConnected,
  onSendFriendRequest,
  onRespondFriendRequest,
  onClose,
}) => {
  const isSelf = Boolean(playerId && playerId === selfPlayerId);
  const plazaMatch = useMemo(
    () => plazaPlayers.find((p) => p.playerId === playerId) || null,
    [plazaPlayers, playerId]
  );

  const [profile, setProfile] = useState<InspectedPlayerProfile | null>(() => {
    if (isSelf) return buildSelfProfile(selfPlayerId, selfGameState, fallbackAdminLevel);
    if (plazaMatch) return buildFromPlazaAvatar(plazaMatch);
    return null;
  });
  const [loading, setLoading] = useState<boolean>(!isSelf);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [pose, setPose] = useState<'idle' | 'meditate' | 'sword'>('idle');
  const [facing, setFacing] = useState<'right' | 'left'>('right');
  const [sendingReq, setSendingReq] = useState<boolean>(false);
  const [friendFeedback, setFriendFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const profileRef = useRef<InspectedPlayerProfile | null>(profile);
  const poseRef = useRef(pose);
  const facingRef = useRef(facing);

  profileRef.current = profile;
  poseRef.current = pose;
  facingRef.current = facing;

  useEffect(() => {
    if (isSelf) {
      setProfile(buildSelfProfile(selfPlayerId, selfGameState, fallbackAdminLevel));
      setLoading(false);
      setErrorText(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorText(null);

    fetch(`/api/players/${encodeURIComponent(playerId)}/inspect`)
      .then(async (resp) => {
        if (!resp.ok) {
          throw new Error(resp.status === 404 ? 'ไม่พบข้อมูลตัวละครนี้' : 'โหลดข้อมูลไม่สำเร็จ');
        }
        const data = (await resp.json()) as { ok?: boolean; profile?: Partial<InspectedPlayerProfile> };
        if (cancelled) return;
        if (!data?.profile) {
          throw new Error('ไม่พบข้อมูลตัวละครนี้');
        }
        const raw = data.profile;
        const outfitIdx = typeof raw.outfitIndex === 'number' ? raw.outfitIndex : 0;
        const normalized: InspectedPlayerProfile = {
          playerId: raw.playerId || playerId,
          characterName: raw.characterName || fallbackName,
          realmIndex: typeof raw.realmIndex === 'number' ? raw.realmIndex : 0,
          realmName:
            raw.realmName ||
            (raw.cultivationUnlocked
              ? CULTIVATION_STAGES[raw.realmIndex || 0]?.fullName || 'รวบรวมลมปราณ · ระดับที่ 1'
              : 'ชาวบ้านธรรมดา'),
          cultivationUnlocked: Boolean(raw.cultivationUnlocked),
          cultivationPath: raw.cultivationPath === 'demonic' ? 'demonic' : 'orthodox',
          officialRank: typeof raw.officialRank === 'number' ? raw.officialRank : 0,
          titleId: typeof raw.titleId === 'string' ? raw.titleId : fallbackTitleId,
          title: typeof raw.title === 'string' ? raw.title : fallbackTitle,
          adminLevel: (raw.adminLevel ?? fallbackAdminLevel ?? 0) as AdminLevel,
          online: Boolean(raw.online),
          equippedWeaponId: typeof raw.equippedWeaponId === 'string' ? raw.equippedWeaponId : null,
          activeEffectId: (raw.activeEffectId as VisualEffectId | null) || null,
          originId: typeof raw.originId === 'string' ? raw.originId : undefined,
          royalRole:
            raw.royalRole && VALID_ROYAL_ROLES.has(raw.royalRole)
              ? (raw.royalRole as RoyalRole)
              : undefined,
          visualAge: typeof raw.visualAge === 'number' ? raw.visualAge : 19,
          outfitIndex: outfitIdx,
          appearance: normalizeAppearance(
            raw.appearance
              ? { ...raw.appearance, outfitIndex: raw.appearance.outfitIndex ?? outfitIdx }
              : { outfitIndex: outfitIdx }
          ),
        };
        setProfile(normalized);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (!profileRef.current) {
          setErrorText(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลตัวละครได้');
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [playerId, isSelf, selfPlayerId, selfGameState, fallbackName, fallbackTitle, fallbackTitleId, fallbackAdminLevel]);

  // Live animated pixel preview canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const renderFrame = () => {
      tick += 1;
      const p = profileRef.current;
      const W = canvas.width;
      const H = canvas.height;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      const isDemonic = p?.cultivationUnlocked && p?.cultivationPath === 'demonic';

      // Soft Xianxia backdrop gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      if (isDemonic) {
        bg.addColorStop(0, '#220915');
        bg.addColorStop(0.6, '#391024');
        bg.addColorStop(1, '#1d0b14');
      } else if (p?.cultivationUnlocked) {
        bg.addColorStop(0, '#14312a');
        bg.addColorStop(0.6, '#234c41');
        bg.addColorStop(1, '#19312a');
      } else {
        bg.addColorStop(0, '#2d3b34');
        bg.addColorStop(0.65, '#46584f');
        bg.addColorStop(1, '#2f3d36');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Decorative moon / aura halo behind character
      ctx.save();
      ctx.fillStyle = isDemonic ? 'rgba(244, 63, 94, 0.14)' : 'rgba(255, 240, 194, 0.14)';
      ctx.beginPath();
      ctx.arc(W / 2, 118, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isDemonic ? 'rgba(251, 113, 133, 0.32)' : 'rgba(214, 238, 226, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2, 118, 72, 0, Math.PI * 2);
      ctx.stroke();

      // Stone pedestal floor
      ctx.fillStyle = isDemonic ? 'rgba(84, 20, 44, 0.65)' : 'rgba(24, 52, 44, 0.65)';
      ctx.beginPath();
      ctx.ellipse(W / 2, 224, 68, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isDemonic ? 'rgba(244, 63, 94, 0.45)' : 'rgba(130, 214, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(W / 2, 224, 68, 16, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Floating subtle ambient motes
      for (let i = 0; i < 8; i++) {
        const mx = Math.round(((i * 37 + tick * 0.35) % (W - 24)) + 12);
        const my = Math.round(220 - ((i * 29 + tick * 0.55) % 190));
        ctx.fillStyle = isDemonic
          ? i % 2 === 0
            ? 'rgba(244, 63, 94, 0.65)'
            : 'rgba(168, 85, 247, 0.55)'
          : i % 2 === 0
            ? 'rgba(255, 232, 138, 0.55)'
            : 'rgba(138, 240, 220, 0.45)';
        ctx.fillRect(mx, my, 3, 3);
      }
      ctx.restore();

      if (p) {
        const activePose: CharacterPose = poseRef.current;
        const animFrame =
          activePose === 'sword' ? Math.floor((tick / 10) % 3) : 0;
        const ageStage = resolveAgeStage(p.visualAge);
        drawPixelCharacter(ctx, {
          centerX: W / 2,
          feetY: 222,
          scale: 3.45,
          facing: facingRef.current,
          pose: activePose,
          animFrame,
          tick,
          appearance: p.appearance,
          ageStage,
          visualAge: p.visualAge,
          isCultivator: p.cultivationUnlocked,
          cultivationPath: p.cultivationPath,
          realmIndex: p.realmIndex,
          officialRank: Math.max(0, Math.min(7, Math.floor(p.officialRank || 0))) as OfficialRankLevel,
          royalRole: p.royalRole,
          equippedWeaponId: p.equippedWeaponId || undefined,
          activeEffectId: p.activeEffectId || undefined,
          showGroundShadow: activePose !== 'meditate',
          showQiAura: p.cultivationUnlocked,
          showSpecialEffects: Boolean(p.activeEffectId),
          allowPreviewSpecialPoses: true,
          useMaleAdultSpriteSheet: true,
        });
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const lvl = (profile?.adminLevel ?? fallbackAdminLevel ?? 0) as AdminLevel;
  const staffLabel = lvl >= 1 ? ADMIN_LEVEL_INFO[lvl]?.badge || '' : '';
  const adminStyle = getAdminRankVisualStyle(lvl);
  const effectiveTitle = profile?.title || fallbackTitle;
  const effectiveTitleId = profile?.titleId || fallbackTitleId;
  const showTitle = effectiveTitle && effectiveTitle !== staffLabel ? effectiveTitle : '';
  const titleDef = showTitle ? resolveTitleDefinition(effectiveTitleId, showTitle) : undefined;
  const titleStyle = showTitle ? getTitleVisualStyle(titleDef) : null;

  const outfitDef = profile
    ? OUTFIT_ARCHETYPES.find((o) => o.id === profile.appearance.outfitId) || OUTFIT_ARCHETYPES[0]
    : null;
  const weaponDef = profile?.equippedWeaponId ? getItemById(profile.equippedWeaponId) : undefined;
  const effectDef = profile?.activeEffectId
    ? VISUAL_EFFECTS.find((fx) => fx.id === profile.activeEffectId)
    : undefined;
  const originDef = profile?.originId
    ? ORIGINS.find((o) => o.id === profile.originId)
    : undefined;
  const officialMeta =
    profile && profile.officialRank > 0
      ? OFFICIAL_RANKS.find((r) => r.rank === profile.officialRank)
      : undefined;
  const royalLabel = getRoyalRoleLabel(profile?.royalRole);

  const isFriend = friends.some((f) => f.friendUid === playerId || f.uid === playerId);
  const incomingReq = incomingRequests.find((r) => r.fromUid === playerId);
  const outgoingReq = outgoingRequests.find((r) => r.toUid === playerId);

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-player-inspect-title"
        className="w-full max-w-md bg-[#FAF7F0] border-2 border-[#364942] rounded-xl shadow-2xl overflow-hidden text-[#1D2420]"
      >
        {/* Header */}
        <div
          className={`px-4 py-3 text-white flex items-center justify-between gap-2 border-b-2 border-[#1d2724] ${
            profile?.cultivationUnlocked && profile.cultivationPath === 'demonic'
              ? 'bg-[#461124]'
              : 'bg-[#1D4035]'
          }`}
        >
          <div className="min-w-0 flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                profile?.online ? 'bg-[#6EE7B7]' : 'bg-[#94A3B8]'
              }`}
            />
            <h2 id="chat-player-inspect-title" className="text-sm font-bold truncate">
              ข้อมูลตัวละคร · {profile?.characterName || fallbackName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างดูตัวละคร"
            className="min-h-[34px] min-w-[34px] rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 max-h-[82vh] overflow-y-auto custom-scrollbar">
          {/* Top split: Live Character Canvas + Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5 flex flex-col items-center gap-2">
              <div className="relative rounded-lg overflow-hidden border-2 border-[#2D453C] shadow-inner bg-[#18312a]">
                <canvas
                  ref={canvasRef}
                  width={200}
                  height={250}
                  data-testid="chat-inspect-avatar-canvas"
                  className="block w-[164px] h-[205px] [image-rendering:pixelated]"
                />
                {loading && !profile && (
                  <div className="absolute inset-0 bg-black/45 flex items-center justify-center text-[11px] text-white font-semibold">
                    กำลังโหลด...
                  </div>
                )}
              </div>

              {/* Pose & Facing preview controls */}
              <div className="flex items-center gap-1 flex-wrap justify-center">
                <button
                  type="button"
                  onClick={() => setPose('idle')}
                  className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                    pose === 'idle'
                      ? 'bg-[#1E5B45] text-white border-[#143d2e]'
                      : 'bg-white text-[#4A534E] border-[#CFC6B4]'
                  }`}
                >
                  ยืน
                </button>
                <button
                  type="button"
                  onClick={() => setPose('meditate')}
                  className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                    pose === 'meditate'
                      ? 'bg-[#1E5B45] text-white border-[#143d2e]'
                      : 'bg-white text-[#4A534E] border-[#CFC6B4]'
                  }`}
                >
                  สมาธิ
                </button>
                <button
                  type="button"
                  onClick={() => setPose('sword')}
                  className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                    pose === 'sword'
                      ? 'bg-[#1E5B45] text-white border-[#143d2e]'
                      : 'bg-white text-[#4A534E] border-[#CFC6B4]'
                  }`}
                >
                  กระบี่
                </button>
                <button
                  type="button"
                  onClick={() => setFacing((f) => (f === 'right' ? 'left' : 'right'))}
                  aria-label="สลับทิศหันหน้า"
                  className="px-2 py-1 rounded text-[10px] font-bold border bg-white text-[#4A534E] border-[#CFC6B4] hover:bg-[#F2ECE1] inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  หัน
                </button>
              </div>
            </div>

            {/* Identity & Realm Details */}
            <div className="sm:col-span-7 space-y-2.5">
              {errorText && !profile ? (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]">
                  {errorText}
                </div>
              ) : (
                <>
                  <div className="bg-white rounded-lg border border-[#DCD3C2] p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {staffLabel && (
                        <AdminRankBadge
                          level={lvl}
                          label={staffLabel}
                          size="xs"
                        />
                      )}
                      {showTitle && titleStyle && (
                        <TitleBadge
                          label={titleDef?.name || showTitle}
                          style={titleStyle}
                          className="text-[10px]"
                        />
                      )}
                    </div>
                    <div className="text-base font-bold text-[#1D2420] leading-tight">
                      {profile?.characterName || fallbackName}
                      {isSelf && (
                        <span className="ml-1.5 text-[11px] font-semibold text-[#1E5B45]">(ตัวท่านเอง)</span>
                      )}
                    </div>
                    <div className="text-xs text-[#4A534E]">
                      {profile?.realmName || 'กำลังตรวจสอบ...'}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          profile?.cultivationUnlocked
                            ? profile.cultivationPath === 'demonic'
                              ? 'bg-[#FCE7F3] text-[#9D174D] border-[#F9A8D4]'
                              : 'bg-[#E6F4EE] text-[#1E5B45] border-[#A7D7C5]'
                            : 'bg-[#F3EFE6] text-[#5B5449] border-[#D7CEBC]'
                        }`}
                      >
                        {profile?.cultivationUnlocked
                          ? profile.cultivationPath === 'demonic'
                            ? 'สายวิถีมาร'
                            : 'สายวิถีเซียนธรรมะ'
                          : 'ปุถุชนทางโลก'}
                      </span>
                      {profile && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F5F2EB] border border-[#DFD8C8] text-[#4A534E]">
                          {profile.appearance.gender === 'female' ? 'หญิง' : 'ชาย'} · {profile.visualAge} ปี (
                          {getAgeStageLabel(profile.visualAge)})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Outfit & Gear Breakdown */}
                  {profile && (
                    <div className="bg-white rounded-lg border border-[#DCD3C2] p-3 space-y-2 text-xs">
                      <div className="font-bold text-[#1D2420] text-[11px] pb-1 border-b border-[#ECE6DA] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#1E5B45]" />
                        การแต่งกายและอุปกรณ์
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#66706A]">อาภรณ์ที่สวม</span>
                        <div className="flex items-center gap-1.5 font-semibold text-[#1D2420]">
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-black/25 shrink-0"
                            style={{ backgroundColor: profile.appearance.outfitPrimaryColor }}
                            title="สีชุดหลัก"
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-black/25 shrink-0"
                            style={{ backgroundColor: profile.appearance.outfitSecondaryColor }}
                            title="สีขลิบชุด"
                          />
                          <span>{royalLabel ? `อาภรณ์${royalLabel}` : outfitDef?.name || 'อาภรณ์ทั่วไป'}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#66706A]">อาวุธประจำกาย</span>
                        <span className="font-semibold text-[#1D2420] text-right">
                          {weaponDef ? weaponDef.name : 'มือเปล่า'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#66706A]">ฉายาที่ประดับ</span>
                        <span className="font-semibold text-[#1D2420] text-right">
                          {showTitle ? `«${titleDef?.name || showTitle}»` : 'ไม่ได้สวมฉายา'}
                        </span>
                      </div>

                      {(officialMeta || royalLabel || originDef) && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#66706A]">ฐานะ / ชาติกำเนิด</span>
                          <span className="font-semibold text-[#1D2420] text-right">
                            {royalLabel || officialMeta?.title || originDef?.name || 'สามัญชน'}
                          </span>
                        </div>
                      )}

                      {effectDef && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#66706A]">ออร่าพิเศษ</span>
                          <span className="font-semibold text-[#7A4F10] text-right">
                            {effectDef.name}
                          </span>
                        </div>
                      )}

                      {profile.cultivationUnlocked && profile.realmIndex >= SWORD_FLIGHT_REALM_INDEX && (
                        <div className="pt-1 border-t border-[#ECE6DA] text-[11px] text-[#1E5B45] font-medium">
                          บรรลุขั้นเหาะเหินขี่กระบี่ข้ามเมฆาแล้ว
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {friendFeedback && (
            <div
              className={`px-3 py-2 rounded-lg text-xs font-medium border ${
                friendFeedback.ok
                  ? 'bg-[#EAF3EE] border-[#A7D7C5] text-[#1E5B45]'
                  : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
              }`}
            >
              {friendFeedback.text}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#E5DEC9]">
            {!isSelf && profile && (
              <>
                {isFriend ? (
                  <div className="min-h-[38px] px-3 rounded-lg bg-[#EAF3EE] text-[#1E5B45] text-xs font-bold inline-flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    เป็นเพื่อนกันแล้ว
                  </div>
                ) : outgoingReq ? (
                  <div className="min-h-[38px] px-3 rounded-lg bg-[#EFEAE0] text-[#55605A] text-xs font-semibold inline-flex items-center">
                    ส่งคำขอเป็นเพื่อนแล้ว
                  </div>
                ) : incomingReq ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await onRespondFriendRequest(incomingReq, true);
                      setFriendFeedback({
                        ok,
                        text: ok ? 'รับเป็นเพื่อนเรียบร้อยแล้ว' : 'ไม่สามารถรับคำขอได้',
                      });
                    }}
                    className="min-h-[38px] px-3.5 rounded-lg bg-[#1E5B45] hover:bg-[#174836] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    รับเป็นเพื่อน
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={sendingReq || !isConnected}
                    onClick={async () => {
                      setSendingReq(true);
                      const res = await onSendFriendRequest({
                        playerId: profile.playerId,
                        characterName: profile.characterName,
                      });
                      setSendingReq(false);
                      setFriendFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="min-h-[38px] px-3.5 rounded-lg bg-[#1E5B45] hover:bg-[#174836] disabled:bg-[#9EABA4] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {sendingReq ? 'กำลังส่ง...' : 'แอดเพื่อน'}
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="wox-btn min-h-[38px] px-4 text-xs font-bold cursor-pointer"
            >
              ปิด
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
