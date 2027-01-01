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

      // Atmospheric Azure Star / Dusk Crimson Xianxia backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      if (isDemonic) {
        bg.addColorStop(0, '#160812');
        bg.addColorStop(0.58, '#2f1022');
        bg.addColorStop(1, '#140910');
      } else if (p?.cultivationUnlocked) {
        bg.addColorStop(0, '#091926');
        bg.addColorStop(0.58, '#143442');
        bg.addColorStop(1, '#11222c');
      } else {
        bg.addColorStop(0, '#1c1524');
        bg.addColorStop(0.58, '#362738');
        bg.addColorStop(1, '#1a1317');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle twinkling pixel starfield in upper half
      for (let i = 0; i < 12; i++) {
        const sx = (i * 31 + 17) % (W - 16) + 8;
        const sy = (i * 19 + 11) % 92 + 8;
        const blink = Math.sin(tick * 0.05 + i * 1.6);
        ctx.fillStyle = blink > 0.2 ? 'rgba(255, 240, 200, 0.72)' : 'rgba(136, 224, 228, 0.32)';
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Celestial antique-gold / crimson astrolabe halo behind character
      ctx.save();
      ctx.fillStyle = isDemonic ? 'rgba(225, 45, 78, 0.14)' : 'rgba(104, 222, 220, 0.12)';
      ctx.beginPath();
      ctx.arc(W / 2, 114, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isDemonic ? 'rgba(244, 114, 146, 0.45)' : 'rgba(226, 188, 107, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(W / 2, 114, 68, 0, Math.PI * 2);
      ctx.stroke();

      // Carved stone terrace pedestal at eye level
      ctx.fillStyle = '#241b1a';
      ctx.fillRect(0, 206, W, H - 206);
      ctx.fillStyle = isDemonic ? '#7d2f3c' : '#8c7248';
      ctx.fillRect(0, 205, W, 2);
      ctx.fillStyle = '#181111';
      ctx.fillRect(0, 226, W, 2);

      // Subtle glowing rune floor disc
      ctx.fillStyle = isDemonic ? 'rgba(110, 22, 46, 0.55)' : 'rgba(20, 56, 66, 0.55)';
      ctx.beginPath();
      ctx.ellipse(W / 2, 223, 64, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isDemonic ? 'rgba(244, 114, 146, 0.5)' : 'rgba(226, 188, 107, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(W / 2, 223, 64, 13, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Floating subtle ambient spirit motes
      for (let i = 0; i < 8; i++) {
        const mx = Math.round(((i * 37 + tick * 0.35) % (W - 24)) + 12);
        const my = Math.round(212 - ((i * 29 + tick * 0.55) % 184));
        ctx.fillStyle = isDemonic
          ? i % 2 === 0
            ? 'rgba(244, 63, 94, 0.68)'
            : 'rgba(240, 171, 252, 0.55)'
          : i % 2 === 0
            ? 'rgba(255, 228, 140, 0.65)'
            : 'rgba(138, 240, 232, 0.55)';
        ctx.fillRect(mx, my, 2, 2);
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
      className="fixed inset-0 z-[70] bg-black/74 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-player-inspect-title"
        className="xian-modal-shell wox-modal-animate w-full sm:max-w-lg max-h-[90vh] flex flex-col overflow-hidden rounded-t-[8px] sm:rounded-[6px]"
      >
        {/* Header */}
        <div
          className={`px-4 py-3 flex items-center justify-between gap-2 border-b-[1.5px] border-[#e2bc6b]/55 shrink-0 ${
            profile?.cultivationUnlocked && profile.cultivationPath === 'demonic'
              ? 'bg-gradient-to-r from-[#3a0f1f] via-[#4a1426] to-[#1d1213]'
              : 'xian-modal-header'
          }`}
        >
          <div className="min-w-0 flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-black/40 ${
                profile?.online ? 'bg-[#5eead4]' : 'bg-[#8d8278]'
              }`}
            />
            <h2 id="chat-player-inspect-title" className="font-xian text-sm sm:text-base font-bold text-[#fff4d9] truncate">
              ข้อมูลตัวละคร · {profile?.characterName || fallbackName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างดูตัวละคร"
            className="xian-btn min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 text-[#f3ead8]" />
          </button>
        </div>

        {/* Scrollable Dark-Lacquer Body */}
        <div className="xian-modal-body flex-1 overflow-y-auto xian-scrollbar p-4 space-y-3.5">
          {/* Top split: Live Character Stage + Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
            <div className="sm:col-span-5 flex flex-col items-center gap-2.5">
              <div className="relative rounded-[5px] overflow-hidden border-[1.5px] border-[#c59f52] shadow-[inset_0_0_0_1px_rgba(240,206,128,0.22),0_6px_18px_rgba(0,0,0,0.55)] bg-[#0f1c24]">
                <canvas
                  ref={canvasRef}
                  width={200}
                  height={250}
                  data-testid="chat-inspect-avatar-canvas"
                  className="block w-[168px] h-[210px] [image-rendering:pixelated]"
                />
                {loading && !profile && (
                  <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-[11px] text-[#fff4d9] font-semibold">
                    กำลังโหลด...
                  </div>
                )}
              </div>

              {/* Harmonious Dark-Lacquer Antique-Gold Pose & Facing Controls */}
              <div className="grid grid-cols-4 gap-1 w-full max-w-[208px]">
                <button
                  type="button"
                  onClick={() => setPose('idle')}
                  className={`min-h-[30px] px-1.5 text-[11px] font-xian font-bold cursor-pointer ${
                    pose === 'idle' ? 'xian-btn-active' : 'xian-btn'
                  }`}
                >
                  ยืน
                </button>
                <button
                  type="button"
                  onClick={() => setPose('meditate')}
                  className={`min-h-[30px] px-1.5 text-[11px] font-xian font-bold cursor-pointer ${
                    pose === 'meditate' ? 'xian-btn-active' : 'xian-btn'
                  }`}
                >
                  สมาธิ
                </button>
                <button
                  type="button"
                  onClick={() => setPose('sword')}
                  className={`min-h-[30px] px-1.5 text-[11px] font-xian font-bold cursor-pointer ${
                    pose === 'sword' ? 'xian-btn-active' : 'xian-btn'
                  }`}
                >
                  กระบี่
                </button>
                <button
                  type="button"
                  onClick={() => setFacing((f) => (f === 'right' ? 'left' : 'right'))}
                  aria-label="สลับทิศหันหน้า"
                  className="xian-btn min-h-[30px] px-1.5 text-[11px] font-xian font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer"
                >
                  <RefreshCw className="w-2.5 h-2.5 text-[#e2bc6b]" />
                  หัน
                </button>
              </div>
            </div>

            {/* Identity & Realm Details */}
            <div className="sm:col-span-7 space-y-2.5">
              {errorText && !profile ? (
                <div className="p-3 rounded-[4px] bg-[#3b1514] border border-[#d66a5e] text-xs text-[#ffd7cf]">
                  {errorText}
                </div>
              ) : (
                <>
                  <div className="xian-card p-3 space-y-1.5">
                    {(staffLabel || (showTitle && titleStyle)) && (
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
                    )}
                    <div
                      className={`font-xian text-base font-bold leading-tight ${
                        titleStyle
                          ? titleStyle.nameColorClass
                          : lvl >= 1
                            ? adminStyle.nameColorClass
                            : 'text-[#fff4d9]'
                      }`}
                    >
                      {profile?.characterName || fallbackName}
                      {isSelf && (
                        <span className="ml-1.5 text-[11px] font-sans font-semibold text-[#82ece4]">
                          (ตัวท่านเอง)
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-medium text-[#e2bc6b]">
                      {profile?.realmName || 'กำลังตรวจสอบ...'}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-[2px] border ${
                          profile?.cultivationUnlocked
                            ? profile.cultivationPath === 'demonic'
                              ? 'bg-[#3d1221] text-[#ffa8c2] border-[#b84066]'
                              : 'bg-[#12333b] text-[#9bf7f0] border-[#4ebdb6]'
                            : 'bg-[#261d18] text-[#d6c6b2] border-[#665445]'
                        }`}
                      >
                        {profile?.cultivationUnlocked
                          ? profile.cultivationPath === 'demonic'
                            ? 'สายวิถีมาร'
                            : 'สายวิถีเซียนธรรมะ'
                          : 'ปุถุชนทางโลก'}
                      </span>
                      {profile && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-[2px] bg-[#140f0e] border border-[#54453a] text-[#d4c5b2]">
                          {profile.appearance.gender === 'female' ? 'หญิง' : 'ชาย'} · {profile.visualAge} ปี (
                          {getAgeStageLabel(profile.visualAge)})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Outfit & Gear Breakdown */}
                  {profile && (
                    <div className="xian-card p-3 space-y-2 text-xs">
                      <div className="font-xian font-bold text-[#f0cc75] text-[11px] pb-1.5 border-b border-[#42352c] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#82ece4]" />
                        การแต่งกายและอุปกรณ์
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#a99886]">อาภรณ์ที่สวม</span>
                        <div className="flex items-center gap-1.5 font-semibold text-[#fff4dc]">
                          <span
                            className="w-3.5 h-3.5 rounded-[2px] border border-[#d6ae5a]/70 shrink-0"
                            style={{ backgroundColor: profile.appearance.outfitPrimaryColor }}
                            title="สีชุดหลัก"
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-[2px] border border-[#d6ae5a]/70 shrink-0"
                            style={{ backgroundColor: profile.appearance.outfitSecondaryColor }}
                            title="สีขลิบชุด"
                          />
                          <span className="text-right">
                            {royalLabel ? `อาภรณ์${royalLabel}` : outfitDef?.name || 'อาภรณ์ทั่วไป'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#a99886]">อาวุธประจำกาย</span>
                        <span className="font-semibold text-[#fff4dc] text-right">
                          {weaponDef ? weaponDef.name : 'มือเปล่า'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#a99886]">ฉายาที่ประดับ</span>
                        <span className="font-semibold text-[#ffe394] text-right">
                          {showTitle ? `«${titleDef?.name || showTitle}»` : 'ไม่ได้สวมฉายา'}
                        </span>
                      </div>

                      {(officialMeta || royalLabel || originDef) && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#a99886]">ฐานะ / ชาติกำเนิด</span>
                          <span className="font-semibold text-[#fff4dc] text-right">
                            {royalLabel || officialMeta?.title || originDef?.name || 'สามัญชน'}
                          </span>
                        </div>
                      )}

                      {effectDef && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#a99886]">ออร่าพิเศษ</span>
                          <span className="font-semibold text-[#f3cf76] text-right">
                            {effectDef.name}
                          </span>
                        </div>
                      )}

                      {profile.cultivationUnlocked && profile.realmIndex >= SWORD_FLIGHT_REALM_INDEX && (
                        <div className="pt-1.5 border-t border-[#42352c] text-[11px] text-[#88ece5] font-medium">
                          ✦ บรรลุขั้นเหาะเหินขี่กระบี่ข้ามเมฆาแล้ว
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
              className={`px-3 py-2 rounded-[4px] text-xs font-medium border ${
                friendFeedback.ok
                  ? 'bg-[#122e33] border-[#52b8b3] text-[#c2faf5]'
                  : 'bg-[#3b1514] border-[#d66a5e] text-[#ffd7cf]'
              }`}
            >
              {friendFeedback.text}
            </div>
          )}
        </div>

        {/* Sticky Harmonious Footer Actions */}
        <div className="xian-modal-footer px-4 py-3 flex items-center justify-end gap-2 shrink-0">
          {!isSelf && profile && (
            <>
              {isFriend ? (
                <div className="min-h-[38px] px-3.5 rounded-[4px] bg-[#12333b] border border-[#4ebdb6] text-[#9ff7f0] text-xs font-bold inline-flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  เป็นเพื่อนกันแล้ว
                </div>
              ) : outgoingReq ? (
                <div className="min-h-[38px] px-3.5 rounded-[4px] bg-[#241c18] border border-[#635143] text-[#c7b8a6] text-xs font-semibold inline-flex items-center">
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
                  className="xian-btn-jade min-h-[38px] px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer"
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
                  className="xian-btn-crimson min-h-[38px] px-4 font-xian text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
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
            className="xian-btn min-h-[38px] px-5 font-xian text-xs font-bold cursor-pointer"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};
