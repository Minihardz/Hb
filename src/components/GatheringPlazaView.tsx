import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Maximize2,
  Minimize2,
  Sparkles,
  Swords,
  UserCheck,
  UserPlus,
  Users,
  X,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { ADMIN_LEVEL_INFO, IMMORTAL_REALM_INDEX, getSpiritPetById } from '../data/lore';
import { getCharacterStatusLabel } from '../engine/gameEngine';
import { drawPixelCharacter, isNearEndOfLifespan } from '../utils/pixelCharacterRenderer';
import { ensureMaleAdultSpritesLoaded } from '../utils/maleAdultSpriteRenderer';
import { drawSpiritPet, getPetMountRiderOffset } from '../utils/spiritPetRenderer';
import { getAdminRankVisualStyle, getTitleVisualStyle, resolveTitleDefinition } from '../utils/titleStyles';
import { computePlazaCollisionOffsets } from '../utils/plazaCollision';
import { TitleBadge } from './TitleBadge';
import { AdminRankBadge } from './AdminRankBadge';
import {
  AdminLevel,
  FriendEntry,
  FriendRequestEntry,
  GameState,
  PlazaAvatarState,
} from '../types/game';

interface GatheringPlazaViewProps {
  gameState: GameState;
  selfPlayerId: string;
  adminLevel: AdminLevel;
  isConnected: boolean;
  plazaPlayers: PlazaAvatarState[];
  friends: FriendEntry[];
  incomingRequests: FriendRequestEntry[];
  outgoingRequests: FriendRequestEntry[];
  friendNotice: string | null;
  onDismissFriendNotice: () => void;
  onJoinPlaza: (x: number, y: number, facing: 'left' | 'right', flyingSword: boolean) => void;
  onLeavePlaza: () => void;
  onMovePlaza: (x: number, y: number, facing: 'left' | 'right', flyingSword: boolean) => void;
  onSendFriendRequest: (target: {
    playerId: string;
    characterName: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onRespondFriendRequest: (request: FriendRequestEntry, accept: boolean) => Promise<boolean>;
}

interface SmoothAvatar extends PlazaAvatarState {
  renderX: number;
  renderY: number;
  collisionOffsetX?: number;
  collisionOffsetY?: number;
  walkPhase: number;
  flyHorizMoving?: boolean;
}

interface TrailSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

const WORLD_W = 960;
const WORLD_H = 540;
const CANVAS_W = 960;
const CANVAS_H = 540;
const BG_W = 480;
const BG_H = 270;
const GROUND_MIN_Y = 195;
const SKY_MIN_Y = 75;
const MAX_Y = 500;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function drawPlazaBackground(ctx: CanvasRenderingContext2D, tick: number) {
  ctx.save();
  ctx.scale(2, 2);

  // Twilight jade-indigo sky bands
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 118);
  skyGrad.addColorStop(0, '#121D2D');
  skyGrad.addColorStop(0.55, '#1D3347');
  skyGrad.addColorStop(1, '#2D4D58');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, BG_W, 120);

  // Twinkling celestial stars
  for (let i = 0; i < 26; i++) {
    const sx = (i * 53 + 17) % BG_W;
    const sy = 8 + ((i * 29) % 68);
    const pulse = Math.sin(tick * 0.05 + i * 1.4);
    if (pulse > -0.3) {
      ctx.fillStyle = pulse > 0.4 ? '#FFF3C4' : 'rgba(220, 240, 255, 0.65)';
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, 1);
    }
  }

  // Crescent moon halo
  ctx.fillStyle = 'rgba(255, 244, 198, 0.14)';
  ctx.beginPath();
  ctx.arc(386, 36, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF2C6';
  ctx.beginPath();
  ctx.arc(386, 36, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#192B3E';
  ctx.beginPath();
  ctx.arc(390, 34, 8, 0, Math.PI * 2);
  ctx.fill();

  // Distant misty mountains
  ctx.fillStyle = '#253D47';
  const peaks = [
    [0, 102, 70, 56],
    [60, 104, 130, 66],
    [175, 104, 245, 58],
    [280, 104, 360, 62],
    [390, 104, 480, 54],
  ];
  for (const [x1, y1, x2, py] of peaks) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo((x1 + x2) / 2, py);
    ctx.lineTo(x2, y1);
    ctx.closePath();
    ctx.fill();
  }

  // Soft valley mist strip
  const mistDrift = Math.sin(tick * 0.015) * 8;
  ctx.fillStyle = 'rgba(202, 232, 224, 0.12)';
  ctx.fillRect(0, 94, BG_W, 12);
  ctx.fillRect(20 + mistDrift, 89, 140, 5);
  ctx.fillRect(250 - mistDrift, 91, 160, 5);

  // Stone Terrace Plaza Courtyard Floor
  ctx.fillStyle = '#C9BFA9';
  ctx.fillRect(0, 102, BG_W, BG_H - 102);

  // Jade stone border balustrade along back edge
  ctx.fillStyle = '#8F8776';
  ctx.fillRect(0, 98, BG_W, 6);
  ctx.fillStyle = '#E5DEC9';
  for (let px = 8; px < BG_W; px += 24) {
    ctx.fillRect(px, 94, 4, 10);
  }
  ctx.fillStyle = '#B5AA92';
  ctx.fillRect(0, 104, BG_W, 4);

  // Courtyard stone paving tiles
  ctx.fillStyle = 'rgba(130, 118, 98, 0.22)';
  for (let row = 122; row < BG_H; row += 22) {
    ctx.fillRect(0, row, BG_W, 1);
  }
  for (let col = 0; col < BG_W; col += 34) {
    ctx.fillRect(col, 108, 1, BG_H - 108);
  }

  // Central carved Jade Bagua / Lotus Courtyard Medallion
  ctx.fillStyle = '#B8AE97';
  ctx.beginPath();
  ctx.ellipse(225, 188, 66, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1E5B45';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(225, 188, 54, 21, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(217, 177, 95, 0.7)';
  ctx.beginPath();
  ctx.ellipse(225, 188, 30, 11, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Koi & Lotus Pond on the right side
  ctx.fillStyle = '#8D836F';
  ctx.beginPath();
  ctx.ellipse(408, 212, 82, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2A6F76';
  ctx.beginPath();
  ctx.ellipse(408, 213, 76, 37, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pond water shimmer
  const rippleOffset = Math.sin(tick * 0.05) * 4;
  ctx.fillStyle = 'rgba(164, 232, 224, 0.35)';
  ctx.fillRect(365 + rippleOffset, 204, 20, 1);
  ctx.fillRect(418 - rippleOffset, 224, 24, 1);
  // Lotus pads & blossoms
  const pads = [
    [372, 216, true],
    [422, 198, true],
    [442, 226, false],
    [392, 233, false],
  ] as const;
  for (const [lx, ly, hasFlower] of pads) {
    ctx.fillStyle = '#3B8F65';
    ctx.fillRect(lx, ly, 10, 5);
    if (hasFlower) {
      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(lx + 3, ly - 2, 4, 3);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(lx + 4, ly - 1, 2, 1);
    }
  }

  // Left Gathering Pavilion ("ศาลาลานชุมนุม")
  const px = 22;
  const py = 54;
  // Roof tiers
  ctx.fillStyle = '#1E5B45';
  ctx.fillRect(px + 18, py, 36, 4);
  ctx.fillRect(px + 10, py + 4, 52, 5);
  ctx.fillRect(px + 2, py + 15, 68, 6);
  ctx.fillStyle = '#D9B15F';
  ctx.fillRect(px + 35, py - 4, 2, 4);
  ctx.fillRect(px + 10, py + 8, 52, 1);
  ctx.fillRect(px + 2, py + 20, 68, 1);
  // Hall walls & crimson pillars
  ctx.fillStyle = '#F5EFE2';
  ctx.fillRect(px + 12, py + 9, 48, 6);
  ctx.fillRect(px + 10, py + 21, 52, 26);
  ctx.fillStyle = '#8F352A';
  ctx.fillRect(px + 10, py + 21, 4, 26);
  ctx.fillRect(px + 58, py + 21, 4, 26);
  ctx.fillStyle = '#FFE07D';
  ctx.fillRect(px + 20, py + 28, 10, 9);
  ctx.fillRect(px + 42, py + 28, 10, 9);
  ctx.fillStyle = '#3F2D20';
  ctx.fillRect(px + 31, py + 31, 10, 16);

  // Plum blossom trees
  const drawPlumTree = (tx: number, ty: number) => {
    ctx.fillStyle = '#4B3425';
    ctx.fillRect(tx + 7, ty + 16, 4, 16);
    ctx.fillStyle = '#E8799B';
    ctx.fillRect(tx + 4, ty, 10, 7);
    ctx.fillRect(tx, ty + 5, 18, 9);
    ctx.fillStyle = '#FBCFE8';
    ctx.fillRect(tx + 5, ty + 2, 5, 3);
    ctx.fillRect(tx + 2, ty + 7, 6, 3);
  };
  drawPlumTree(112, 74);
  drawPlumTree(320, 72);

  // Warm stone lanterns along courtyard
  const lanterns = [
    [146, 102],
    [298, 102],
    [98, 180],
  ];
  for (const [lx, ly] of lanterns) {
    ctx.fillStyle = 'rgba(255, 210, 110, 0.24)';
    ctx.beginPath();
    ctx.arc(lx + 2, ly + 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#736C60';
    ctx.fillRect(lx + 1, ly + 7, 3, 7);
    ctx.fillStyle = '#FFDF7D';
    ctx.fillRect(lx, ly + 1, 5, 6);
    ctx.fillStyle = '#1E5B45';
    ctx.fillRect(lx - 1, ly, 7, 2);
  }

  ctx.restore();
}

function drawPlazaAvatar(
  ctx: CanvasRenderingContext2D,
  avatar: SmoothAvatar,
  isSelf: boolean,
  isSelected: boolean,
  tick: number
) {
  const cx = Math.round(avatar.renderX);
  const groundY = Math.round(avatar.renderY);
  const floatBob = avatar.flyingSword ? Math.round(Math.sin(tick * 0.1 + avatar.renderX * 0.05) * 4) : 0;
  const flyLift = avatar.flyingSword ? 40 + floatBob : 0;
  const feetY = groundY - flyLift;

  // Ground shadow
  ctx.fillStyle = avatar.flyingSword ? 'rgba(15, 25, 28, 0.24)' : 'rgba(15, 25, 28, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 2, avatar.flyingSword ? 18 : 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Selection or self target ring
  if (isSelected || isSelf) {
    ctx.strokeStyle = isSelected ? '#FFE07D' : 'rgba(125, 240, 198, 0.9)';
    ctx.lineWidth = isSelected ? 2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 2, 22, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const vAge = avatar.visualAge ?? 20;
  const isImmortal = avatar.cultivationUnlocked && avatar.realmIndex >= IMMORTAL_REALM_INDEX;
  const ageStage =
    vAge <= 2
      ? 'infant'
      : vAge <= 8
        ? 'child'
        : vAge <= 15
          ? 'youth'
          : isImmortal || vAge <= 34
            ? 'adult'
            : vAge <= 54
              ? 'middle_aged'
              : 'elderly';

  const isRidingPet = Boolean(avatar.flyingSword && avatar.activePetId);
  const petMountScale = 1.15;

  if (isRidingPet && avatar.activePetId) {
    const riderOff = getPetMountRiderOffset(avatar.activePetId, tick, petMountScale, avatar.facing);

    drawSpiritPet(ctx, {
      petId: avatar.activePetId,
      centerX: cx,
      feetY: feetY + 4,
      scale: petMountScale,
      facing: avatar.facing,
      pose: 'mount_fly',
      tick,
      layer: 'back',
      showGroundShadow: false,
    });

    drawPixelCharacter(ctx, {
      centerX: cx + riderOff.dx,
      feetY: feetY + 4 + riderOff.dy,
      scale: 0.88,
      facing: avatar.facing,
      pose: 'idle',
      animFrame: 0,
      tick,
      appearance: avatar.appearance || {
        gender: 'male',
        outfitIndex: avatar.outfitIndex,
      },
      ageStage,
      visualAge: vAge,
      forceWhiteHair: Boolean(avatar.nearDeathWhiteHair),
      isCultivator: avatar.cultivationUnlocked,
      cultivationPath: avatar.cultivationPath,
      realmIndex: avatar.realmIndex,
      officialRank: avatar.officialRank,
      royalRole: avatar.royalRole,
      equippedWeaponId: avatar.equippedWeaponId,
      activeEffectId: avatar.activeEffectId,
      showGroundShadow: false,
      showQiAura: avatar.cultivationUnlocked,
      showSpecialEffects: true,
      useMaleAdultSpriteSheet: true,
    });

    drawSpiritPet(ctx, {
      petId: avatar.activePetId,
      centerX: cx,
      feetY: feetY + 4,
      scale: petMountScale,
      facing: avatar.facing,
      pose: 'mount_fly',
      tick,
      layer: 'front',
      showGroundShadow: false,
    });
  } else {
    if (avatar.activePetId) {
      const petOffsetX = avatar.facing === 'right' ? -30 : 30;
      drawSpiritPet(ctx, {
        petId: avatar.activePetId,
        centerX: cx + petOffsetX,
        feetY: groundY,
        scale: 0.88,
        facing: avatar.facing,
        pose: avatar.walkPhase > 0.2 ? 'walk' : 'stand',
        tick,
        showGroundShadow: true,
      });
    }

    drawPixelCharacter(ctx, {
      centerX: cx,
      feetY,
      scale: 0.9,
      facing: avatar.facing,
      pose: avatar.flyingSword ? 'sword_flight' : avatar.walkPhase > 0.2 ? 'walk' : 'idle',
      flyMode: avatar.flyingSword ? (avatar.flyHorizMoving ? 'directional' : 'hover') : undefined,
      animFrame: Math.floor(tick / 7) % 4,
      tick,
      appearance: avatar.appearance || {
        gender: 'male',
        outfitIndex: avatar.outfitIndex,
      },
      ageStage,
      visualAge: vAge,
      forceWhiteHair: Boolean(avatar.nearDeathWhiteHair),
      isCultivator: avatar.cultivationUnlocked,
      cultivationPath: avatar.cultivationPath,
      realmIndex: avatar.realmIndex,
      officialRank: avatar.officialRank,
      royalRole: avatar.royalRole,
      equippedWeaponId: avatar.equippedWeaponId,
      activeEffectId: avatar.activeEffectId,
      showGroundShadow: false,
      showQiAura: avatar.cultivationUnlocked,
      showSpecialEffects: true,
      useMaleAdultSpriteSheet: true,
    });
  }

  // Overhead Nameplate + Title
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  const resolvedAvatarTitle = avatar.title
    ? resolveTitleDefinition(avatar.titleId, avatar.title)
    : undefined;
  const displayAvatarTitle = resolvedAvatarTitle?.name || avatar.title;
  const isDragonEmperorTitle =
    resolvedAvatarTitle?.id === 'title_imperial_emperor' ||
    resolvedAvatarTitle?.id === 'title_imperial_empress' ||
    resolvedAvatarTitle?.id === 'title_dynasty_founder';
  const nameLabel = displayAvatarTitle
    ? `«${displayAvatarTitle}» ${avatar.characterName}`
    : avatar.characterName;
  const hasAdminEmblem = avatar.adminLevel >= 1;
  const adminPad = hasAdminEmblem ? 14 : 0;
  const textW = Math.min(
    268,
    Math.max(66, ctx.measureText(nameLabel).width + (isDragonEmperorTitle ? 24 : 14) + adminPad)
  );
  const tagY = feetY - 58;
  const boxX = Math.round(cx - textW / 2);
  const boxY = tagY - 12;
  const boxW = Math.round(textW);

  if (isDragonEmperorTitle) {
    // Imperial Golden Dragon overhead nameplate with orbiting golden dragon sparks
    ctx.fillStyle = 'rgba(54, 18, 4, 0.92)';
    ctx.fillRect(boxX, boxY, boxW, 17);
    ctx.strokeStyle = '#F6C84C';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, 16);
    // Orbiting golden dragon aura sparks around the nameplate
    const orbit = (tick * 0.09) % (Math.PI * 2);
    for (let s = 0; s < 4; s++) {
      const a = orbit + (s * Math.PI) / 2;
      const sx = cx + Math.cos(a) * (boxW * 0.52);
      const sy = boxY + 8.5 + Math.sin(a) * 10;
      ctx.fillStyle = s % 2 === 0 ? '#FFF3B0' : '#F59E0B';
      ctx.fillRect(Math.round(sx - 1.5), Math.round(sy - 1.5), 3, 3);
    }
  } else {
    ctx.fillStyle =
      avatar.titleId === 'title_heavenly_demon_god'
        ? 'rgba(54, 7, 17, 0.88)'
        : avatar.adminLevel >= 7
          ? 'rgba(34, 21, 7, 0.92)'
          : avatar.adminLevel >= 5
            ? 'rgba(22, 34, 68, 0.9)'
            : avatar.adminLevel >= 1
              ? 'rgba(24, 52, 42, 0.88)'
              : 'rgba(20, 28, 24, 0.78)';
    ctx.fillRect(boxX, boxY, boxW, 16);
    if (avatar.adminLevel >= 5) {
      ctx.strokeStyle = avatar.adminLevel >= 8 ? '#FACC15' : avatar.adminLevel === 7 ? '#C084FC' : '#F59E0B';
      ctx.lineWidth = 1;
      ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, 15);
    }
  }

  // Draw crisp overhead Admin Emblem (Lightning </> for Lv.8, Astral Prism </> for Lv.7, Shield for Lv.1–6)
  if (hasAdminEmblem) {
    const ex = boxX + 4;
    const ey = boxY + 3;
    if (avatar.adminLevel >= 8) {
      // Animated Lightning </> strokes forming sequentially
      const phase = (tick * 0.08) % 3;
      ctx.save();
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const drawStroke = (active: boolean, fn: () => void) => {
        ctx.strokeStyle = active ? '#FFFFFF' : 'rgba(253, 224, 71, 0.45)';
        ctx.beginPath();
        fn();
        ctx.stroke();
      };
      drawStroke(phase >= 0.2, () => {
        ctx.moveTo(ex + 3, ey + 1.5);
        ctx.lineTo(ex + 0.5, ey + 5);
        ctx.lineTo(ex + 3, ey + 8.5);
      });
      drawStroke(phase >= 0.9, () => {
        ctx.moveTo(ex + 7.2, ey + 1);
        ctx.lineTo(ex + 4.2, ey + 9);
      });
      drawStroke(phase >= 1.5, () => {
        ctx.moveTo(ex + 8.4, ey + 1.5);
        ctx.lineTo(ex + 10.9, ey + 5);
        ctx.lineTo(ex + 8.4, ey + 8.5);
      });
      if (Math.floor(tick / 6) % 2 === 0) {
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(ex + 10, ey, 2, 2);
      }
      ctx.restore();
    } else if (avatar.adminLevel === 7) {
      // Amethyst Prism </> Crest
      ctx.fillStyle = '#7E22CE';
      ctx.fillRect(ex + 1, ey + 1, 9, 8);
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 1;
      ctx.strokeRect(ex + 1.5, ey + 1.5, 8, 7);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ex + 2, ey + 4, 2, 2);
      ctx.fillRect(ex + 5, ey + 2, 1, 6);
      ctx.fillRect(ex + 7, ey + 4, 2, 2);
    } else {
      // Progressive Tiered Pixel Shield (Lv.1–6)
      const shieldColors: Record<number, { body: string; trim: string }> = {
        1: { body: '#4D82B8', trim: '#BAE6FD' },
        2: { body: '#2C7A62', trim: '#A7F3D0' },
        3: { body: '#1F6E56', trim: '#FDE047' },
        4: { body: '#2563EB', trim: '#E0F2FE' },
        5: { body: '#1D4ED8', trim: '#FBBF24' },
        6: { body: '#B91C1C', trim: '#FEF08A' },
      };
      const palette = shieldColors[avatar.adminLevel] || shieldColors[1];
      ctx.fillStyle = palette.trim;
      ctx.fillRect(ex + 1, ey, 7, 7);
      ctx.fillRect(ex + 2, ey + 7, 5, 2);
      ctx.fillRect(ex + 4, ey + 9, 1, 1);
      ctx.fillStyle = palette.body;
      ctx.fillRect(ex + 2, ey + 1, 5, 5);
      ctx.fillRect(ex + 3, ey + 6, 3, 2);
    }
  }

  ctx.fillStyle = isDragonEmperorTitle
    ? '#FFF3B0'
    : avatar.titleId === 'title_heavenly_demon_god'
      ? '#FDA4AF'
      : isSelf
        ? '#8EF0D4'
        : avatar.cultivationPath === 'demonic'
          ? '#FDBA74'
          : '#F7F2E7';
  ctx.fillText(nameLabel, cx + (hasAdminEmblem ? (avatar.adminLevel >= 7 ? 7 : 5) : 0), tagY, 248);
}

export const GatheringPlazaView: React.FC<GatheringPlazaViewProps> = ({
  gameState,
  selfPlayerId,
  adminLevel,
  isConnected,
  plazaPlayers,
  friends,
  incomingRequests,
  outgoingRequests,
  friendNotice,
  onDismissFriendNotice,
  onJoinPlaza,
  onLeavePlaza,
  onMovePlaza,
  onSendFriendRequest,
  onRespondFriendRequest,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [flyingSword, setFlyingSword] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(false);
  const [showFriendsDrawer, setShowFriendsDrawer] = useState<boolean>(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sendingReq, setSendingReq] = useState<boolean>(false);

  const activePetMeta = getSpiritPetById(gameState.activePetId);
  const canFlySword = gameState.cultivationUnlocked || Boolean(gameState.activePetId);
  const selfStatusLabel = useMemo(() => getCharacterStatusLabel(gameState), [gameState]);

  const localPosRef = useRef<{
    x: number;
    y: number;
    targetX: number | null;
    targetY: number | null;
    facing: 'left' | 'right';
  }>({
    x: 470,
    y: 365,
    targetX: null,
    targetY: null,
    facing: 'right',
  });
  const keysPressedRef = useRef<Set<string>>(new Set());
  const dpadDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const flyingSwordRef = useRef<boolean>(flyingSword);
  flyingSwordRef.current = canFlySword && flyingSword;
  const lastNetSendRef = useRef<number>(0);

  // Turn off flying sword automatically if neither cultivation nor Spirit Pet is active
  useEffect(() => {
    if (!canFlySword && flyingSword) {
      setFlyingSword(false);
    }
  }, [canFlySword, flyingSword]);

  // Join / leave Gathering Plaza on mount/unmount
  useEffect(() => {
    const startPos = localPosRef.current;
    onJoinPlaza(startPos.x, startPos.y, startPos.facing, flyingSwordRef.current);
    return () => {
      onLeavePlaza();
    };
  }, [onJoinPlaza, onLeavePlaza]);

  // Keep latest remote avatars + self avatar in a mutable interpolation map
  const smoothAvatarsRef = useRef<Map<string, SmoothAvatar>>(new Map());

  const selfAvatar: PlazaAvatarState = useMemo(
    () => ({
      playerId: selfPlayerId,
      characterName: gameState.characterName,
      realmIndex: gameState.realmIndex,
      realmName: selfStatusLabel,
      cultivationUnlocked: gameState.cultivationUnlocked,
      cultivationPath: gameState.cultivationPath,
      officialRank: gameState.officialRank,
      titleId: gameState.equippedTitleId || '',
      title: gameState.title || '',
      adminLevel,
      activeEffectId: gameState.activeEffectId,
      activePetId: gameState.activePetId ?? null,
      equippedWeaponId: gameState.equippedWeaponId,
      outfitIndex: gameState.appearance?.outfitIndex,
      appearance: gameState.appearance,
      royalRole: gameState.royalSuccession?.royalRole,
      visualAge:
        gameState.lockedAppearanceAge !== null
          ? gameState.lockedAppearanceAge
          : gameState.ageYears,
      nearDeathWhiteHair: isNearEndOfLifespan(gameState.ageYears, gameState.maxLifespan),
      x: localPosRef.current.x,
      y: localPosRef.current.y,
      facing: localPosRef.current.facing,
      flyingSword: canFlySword && flyingSword,
      updatedAt: Date.now(),
    }),
    [
      selfPlayerId,
      gameState.characterName,
      gameState.realmIndex,
      selfStatusLabel,
      gameState.cultivationUnlocked,
      gameState.cultivationPath,
      gameState.officialRank,
      gameState.equippedTitleId,
      gameState.title,
      adminLevel,
      gameState.activeEffectId,
      gameState.activePetId,
      gameState.equippedWeaponId,
      gameState.appearance,
      gameState.royalSuccession?.royalRole,
      gameState.lockedAppearanceAge,
      gameState.ageYears,
      gameState.maxLifespan,
      canFlySword,
      flyingSword,
    ]
  );

  // Sync incoming remote player list into smoothAvatarsRef
  useEffect(() => {
    const map = smoothAvatarsRef.current;
    const activeIds = new Set<string>([selfPlayerId]);

    for (const remote of plazaPlayers) {
      if (remote.playerId === selfPlayerId) continue;
      activeIds.add(remote.playerId);
      const existing = map.get(remote.playerId);
      if (existing) {
        map.set(remote.playerId, {
          ...remote,
          renderX: existing.renderX,
          renderY: existing.renderY,
          walkPhase: existing.walkPhase,
        });
      } else {
        map.set(remote.playerId, {
          ...remote,
          renderX: remote.x,
          renderY: remote.y,
          walkPhase: 0,
        });
      }
    }

    for (const id of Array.from(map.keys())) {
      if (!activeIds.has(id)) {
        map.delete(id);
      }
    }
  }, [plazaPlayers, selfPlayerId]);

  // Keyboard movement listener (WASD / Arrow keys)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)
      ) {
        if (key.startsWith('arrow')) e.preventDefault();
        keysPressedRef.current.add(key);
        localPosRef.current.targetX = null;
        localPosRef.current.targetY = null;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Main animation & local movement loop
  const selfMetaRef = useRef(selfAvatar);
  selfMetaRef.current = selfAvatar;
  const selectedIdRef = useRef(selectedPlayerId);
  selectedIdRef.current = selectedPlayerId;
  const onMovePlazaRef = useRef(onMovePlaza);
  onMovePlazaRef.current = onMovePlaza;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;
    const sparks: TrailSpark[] = [];
    ensureMaleAdultSpritesLoaded();

    const step = () => {
      tick += 1;
      const pos = localPosRef.current;
      const isFlying = flyingSwordRef.current;
      const minY = isFlying ? SKY_MIN_Y : GROUND_MIN_Y;
      const moveSpeed = isFlying ? 5.2 : 3.0;

      let vx = 0;
      let vy = 0;
      const keys = keysPressedRef.current;
      if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
      if (keys.has('d') || keys.has('arrowright')) vx += 1;
      if (keys.has('w') || keys.has('arrowup')) vy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) vy += 1;
      vx += dpadDirRef.current.dx;
      vy += dpadDirRef.current.dy;

      let moved = false;
      let movedHoriz = false;
      if (vx !== 0 || vy !== 0) {
        const mag = Math.hypot(vx, vy) || 1;
        pos.x = clamp(pos.x + (vx / mag) * moveSpeed, 40, WORLD_W - 40);
        pos.y = clamp(pos.y + (vy / mag) * moveSpeed, minY, MAX_Y);
        if (vx < 0) {
          pos.facing = 'left';
          movedHoriz = true;
        } else if (vx > 0) {
          pos.facing = 'right';
          movedHoriz = true;
        }
        moved = true;
      } else if (pos.targetX !== null && pos.targetY !== null) {
        const clampedTY = clamp(pos.targetY, minY, MAX_Y);
        const dx = pos.targetX - pos.x;
        const dy = clampedTY - pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= moveSpeed) {
          pos.x = pos.targetX;
          pos.y = clampedTY;
          pos.targetX = null;
          pos.targetY = null;
          moved = true;
          if (Math.abs(dx) > 0.8) movedHoriz = true;
        } else {
          pos.x = clamp(pos.x + (dx / dist) * moveSpeed, 40, WORLD_W - 40);
          pos.y = clamp(pos.y + (dy / dist) * moveSpeed, minY, MAX_Y);
          if (Math.abs(dx) > 1) {
            pos.facing = dx < 0 ? 'left' : 'right';
            movedHoriz = true;
          }
          moved = true;
        }
      } else if (!isFlying && pos.y < GROUND_MIN_Y) {
        // Gently descend back onto courtyard ground when landing from immortal flight
        pos.y = Math.min(GROUND_MIN_Y, pos.y + 4.5);
        moved = true;
      }

      if (moved) {
        const now = performance.now();
        if (now - lastNetSendRef.current >= 75) {
          lastNetSendRef.current = now;
          onMovePlazaRef.current(pos.x, pos.y, pos.facing, isFlying);
        }
      }

      // Update self entry in smoothAvatarsRef (preserving smooth collision offsets)
      const map = smoothAvatarsRef.current;
      const meta = selfMetaRef.current;
      const prevSelf = map.get(meta.playerId);
      map.set(meta.playerId, {
        ...meta,
        x: pos.x,
        y: pos.y,
        renderX: pos.x,
        renderY: pos.y,
        collisionOffsetX: prevSelf?.collisionOffsetX ?? 0,
        collisionOffsetY: prevSelf?.collisionOffsetY ?? 0,
        facing: pos.facing,
        flyingSword: isFlying,
        walkPhase: moved ? 1 : 0,
        flyHorizMoving: isFlying && movedHoriz,
      });

      // Interpolate remote avatars & emit immortal wind trail particles
      const list = Array.from(map.values());
      for (const av of list) {
        if (av.playerId !== meta.playerId) {
          const dx = av.x - av.renderX;
          const dy = av.y - av.renderY;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.6) {
            av.renderX += dx * 0.22;
            av.renderY += dy * 0.22;
            av.walkPhase = Math.min(1, dist * 0.15);
            av.flyHorizMoving = av.flyingSword && Math.abs(dx) > 0.5;
          } else {
            av.renderX = av.x;
            av.renderY = av.y;
            av.walkPhase = 0;
            av.flyHorizMoving = false;
          }
        }
      }

      // Apply soft Collision Push separation so overlapping players fan out visibly on canvas
      const collisionResolved = computePlazaCollisionOffsets(
        list.map((av) => ({
          playerId: av.playerId,
          x: av.renderX,
          y: av.renderY,
          flyingSword: av.flyingSword,
        })),
        {
          minDistanceX: 36,
          minDistanceY: 20,
          minX: 40,
          maxX: WORLD_W - 40,
          groundMinY: GROUND_MIN_Y,
          skyMinY: SKY_MIN_Y,
          maxY: MAX_Y,
          iterations: 3,
        }
      );

      for (const av of list) {
        const resolved = collisionResolved.get(av.playerId);
        const targetOffX = resolved ? resolved.offsetX : 0;
        const targetOffY = resolved ? resolved.offsetY : 0;
        const curOffX = av.collisionOffsetX ?? 0;
        const curOffY = av.collisionOffsetY ?? 0;
        av.collisionOffsetX = curOffX + (targetOffX - curOffX) * 0.28;
        av.collisionOffsetY = curOffY + (targetOffY - curOffY) * 0.28;

        if (av.flyingSword && tick % 2 === 0) {
          const cx = av.renderX + av.collisionOffsetX;
          const gy = av.renderY + av.collisionOffsetY - 40;
          sparks.push({
            x: cx + (av.facing === 'right' ? -24 : 24) + (Math.random() - 0.5) * 6,
            y: gy + (Math.random() - 0.5) * 6,
            vx: (av.facing === 'right' ? -0.9 : 0.9) + (Math.random() - 0.5) * 0.4,
            vy: (Math.random() - 0.5) * 0.4,
            life: 0,
            maxLife: 16 + Math.floor(Math.random() * 8),
            color: av.cultivationPath === 'demonic' ? '#FDA4AF' : '#8EF0D4',
          });
        }
      }

      // Render world
      ctx.imageSmoothingEnabled = false;
      drawPlazaBackground(ctx, tick);

      // Update & draw flying sword trail particles
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life += 1;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, 1 - sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 3, 3);
      }
      ctx.globalAlpha = 1;

      // Y-sort avatars using display coordinates for crisp depth overlap
      list.sort(
        (a, b) =>
          a.renderY + (a.collisionOffsetY ?? 0) - (b.renderY + (b.collisionOffsetY ?? 0))
      );
      for (const av of list) {
        const displayAvatar: SmoothAvatar = {
          ...av,
          renderX: av.renderX + (av.collisionOffsetX ?? 0),
          renderY: av.renderY + (av.collisionOffsetY ?? 0),
        };
        drawPlazaAvatar(
          ctx,
          displayAvatar,
          av.playerId === meta.playerId,
          av.playerId === selectedIdRef.current,
          tick
        );
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleToggleFlyingSword = useCallback(() => {
    if (!canFlySword) {
      setFeedbackMsg({
        ok: false,
        text: 'เฉพาะผู้ฝึกตน (ผู้เปิดเส้นทางเซียน/มารแล้ว) จึงจะลอยตัวเหาะเหินได้',
      });
      return;
    }
    const next = !flyingSword;
    setFlyingSword(next);
    const pos = localPosRef.current;
    if (!next && pos.y < GROUND_MIN_Y) {
      pos.y = GROUND_MIN_Y;
    }
    onMovePlaza(pos.x, pos.y, pos.facing, next);
  }, [canFlySword, flyingSword, onMovePlaza]);

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const worldX = ((e.clientX - rect.left) / rect.width) * WORLD_W;
      const worldY = ((e.clientY - rect.top) / rect.height) * WORLD_H;

      // Hit-test other players first (accounting for airborne flying-sword lift and collision offset)
      const candidates = Array.from(smoothAvatarsRef.current.values())
        .filter((av) => av.playerId !== selfPlayerId)
        .sort(
          (a, b) =>
            b.renderY + (b.collisionOffsetY ?? 0) - (a.renderY + (a.collisionOffsetY ?? 0))
        );

      for (const av of candidates) {
        const avCx = av.renderX + (av.collisionOffsetX ?? 0);
        const avFeetY = av.renderY + (av.collisionOffsetY ?? 0) - (av.flyingSword ? 40 : 0);
        const avCenterY = avFeetY - 26;
        if (Math.abs(worldX - avCx) <= 28 && Math.abs(worldY - avCenterY) <= 36) {
          setSelectedPlayerId(av.playerId);
          setFeedbackMsg(null);
          return;
        }
      }

      // Otherwise set walk/flight destination in world coordinates
      const destX = clamp(worldX, 40, WORLD_W - 40);
      const minY = flyingSwordRef.current ? SKY_MIN_Y : GROUND_MIN_Y;
      const destY = clamp(worldY, minY, MAX_Y);
      localPosRef.current.targetX = destX;
      localPosRef.current.targetY = destY;
      setSelectedPlayerId(null);
    },
    [selfPlayerId]
  );

  const selectedAvatar = useMemo(
    () => plazaPlayers.find((p) => p.playerId === selectedPlayerId) || null,
    [plazaPlayers, selectedPlayerId]
  );

  const visiblePlayerCount = Math.max(1, plazaPlayers.length);

  const selectedFriendStatus = useMemo(() => {
    if (!selectedAvatar) return 'none';
    if (friends.some((f) => f.friendUid === selectedAvatar.playerId)) return 'friend';
    if (incomingRequests.some((r) => r.fromUid === selectedAvatar.playerId)) return 'incoming';
    if (outgoingRequests.some((r) => r.toUid === selectedAvatar.playerId)) return 'outgoing';
    return 'none';
  }, [selectedAvatar, friends, incomingRequests, outgoingRequests]);

  const incomingForSelected = useMemo(
    () =>
      selectedAvatar
        ? incomingRequests.find((r) => r.fromUid === selectedAvatar.playerId) || null
        : null,
    [selectedAvatar, incomingRequests]
  );

  useEffect(() => {
    if (!feedbackMsg) return;
    const t = window.setTimeout(() => setFeedbackMsg(null), 4000);
    return () => window.clearTimeout(t);
  }, [feedbackMsg]);

  const setDpad = (dx: number, dy: number) => {
    dpadDirRef.current = { dx, dy };
    if (dx !== 0 || dy !== 0) {
      localPosRef.current.targetX = null;
      localPosRef.current.targetY = null;
    }
  };

  const selectedTitleDef = selectedAvatar?.title
    ? resolveTitleDefinition(selectedAvatar.titleId, selectedAvatar.title)
    : undefined;
  const selectedTitleStyle = selectedAvatar?.title
    ? getTitleVisualStyle(selectedTitleDef, 'rare')
    : null;
  const selectedAdminBadge =
    selectedAvatar && selectedAvatar.adminLevel >= 1
      ? ADMIN_LEVEL_INFO[selectedAvatar.adminLevel]?.badge || ''
      : '';
  const selectedAdminStyle = selectedAvatar
    ? getAdminRankVisualStyle(selectedAvatar.adminLevel)
    : null;

  return (
    <div className="bg-[#FAF7F0] border-b border-[#E5DEC9] shrink-0">
      {/* Top Interactive Plaza Control Strip */}
      <div className="px-3 py-2 bg-[#F4EFE6] border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[#1D2420] min-w-0">
          <Compass className="w-4 h-4 text-[#1E5B45] shrink-0" />
          <div className="min-w-0">
            <span className="font-bold">ลานชุมนุมออนไลน์</span>
            <span className="text-[11px] text-[#55605A] ml-1.5 font-num">
              ({visiblePlayerCount} คนในลาน)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleToggleFlyingSword}
            className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              !canFlySword
                ? 'bg-[#EAE2D3] text-[#7D7565] border border-[#D4CBB8]'
                : flyingSword
                  ? 'bg-[#1E5B45] text-[#FFE07D] border border-[#1E5B45] shadow-sm'
                  : 'bg-white text-[#1E5B45] border border-[#1E5B45]/40 hover:bg-[#EAF3EE]'
            }`}
          >
            {canFlySword ? <Sparkles className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {flyingSword ? 'ลงสู่พื้น' : activePetMeta ? activePetMeta.mountLabel : 'เหาะเหินแบบเซียน'}
          </button>

          <button
            type="button"
            onClick={() => setShowFriendsDrawer((v) => !v)}
            className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              showFriendsDrawer
                ? 'bg-[#1E5B45] text-white border-[#1E5B45]'
                : 'bg-white text-[#1D2420] border-[#D4CBB8] hover:bg-[#EFEAE0]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>เพื่อน ({friends.length})</span>
            {incomingRequests.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#B34B2E] text-white text-[10px] font-bold">
                {incomingRequests.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="min-h-[34px] w-[34px] rounded-lg bg-white border border-[#D4CBB8] hover:bg-[#EFEAE0] text-[#55605A] flex items-center justify-center cursor-pointer"
            aria-label={expanded ? 'ย่อลานชุมนุม' : 'ขยายลานชุมนุม'}
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Friend Notice / Feedback Banner */}
      {(friendNotice || feedbackMsg) && (
        <div
          className={`px-3 py-1.5 text-[11px] flex items-center justify-between gap-2 border-b ${
            feedbackMsg && !feedbackMsg.ok
              ? 'bg-[#FDF0EE] border-[#E8C5BF] text-[#8F352A]'
              : 'bg-[#EAF3EE] border-[#C6DFD1] text-[#1E5B45]'
          }`}
        >
          <span className="font-medium">{feedbackMsg?.text || friendNotice}</span>
          <button
            type="button"
            onClick={() => {
              setFeedbackMsg(null);
              onDismissFriendNotice();
            }}
            className="p-0.5 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Interactive Online Plaza Canvas */}
      <div
        className={`relative w-full bg-[#121D2D] overflow-hidden select-none ${
          expanded ? 'h-72 sm:h-96' : 'h-48 sm:h-56'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handleCanvasPointerDown}
          className="w-full h-full object-cover cursor-crosshair touch-none"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Subtle Control Hint */}
        <div className="pointer-events-none absolute top-2 left-2 px-2 py-1 rounded-md bg-black/50 text-[#F4EFE6] text-[10px]">
          แตะพื้นที่เพื่อเดิน · กดที่ตัวผู้เล่นอื่นเพื่อดูข้อมูล/แอดเพื่อน
        </div>

        {/* Flying mode active indicator */}
        {flyingSword && canFlySword && (
          <div className="pointer-events-none absolute top-2 right-2 px-2 py-1 rounded-md bg-[#1E5B45]/90 text-[#FFE07D] text-[10px] font-bold inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            กำลังลอยตัวแบบเซียน
          </div>
        )}

        {/* Compact Touch D-Pad for mobile steering */}
        <div className="absolute bottom-2 right-2 grid grid-cols-3 gap-0.5 bg-black/35 p-1 rounded-xl backdrop-blur-[1px]">
          <div />
          <button
            type="button"
            onPointerDown={() => setDpad(0, -1)}
            onPointerUp={() => setDpad(0, 0)}
            onPointerLeave={() => setDpad(0, 0)}
            onPointerCancel={() => setDpad(0, 0)}
            className="w-7 h-7 rounded-md bg-white/15 hover:bg-white/25 active:bg-[#1E5B45] text-white flex items-center justify-center cursor-pointer"
            aria-label="เดินขึ้น"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => setDpad(-1, 0)}
            onPointerUp={() => setDpad(0, 0)}
            onPointerLeave={() => setDpad(0, 0)}
            onPointerCancel={() => setDpad(0, 0)}
            className="w-7 h-7 rounded-md bg-white/15 hover:bg-white/25 active:bg-[#1E5B45] text-white flex items-center justify-center cursor-pointer"
            aria-label="เดินซ้าย"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onPointerDown={() => setDpad(0, 1)}
            onPointerUp={() => setDpad(0, 0)}
            onPointerLeave={() => setDpad(0, 0)}
            onPointerCancel={() => setDpad(0, 0)}
            className="w-7 h-7 rounded-md bg-white/15 hover:bg-white/25 active:bg-[#1E5B45] text-white flex items-center justify-center cursor-pointer"
            aria-label="เดินลง"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onPointerDown={() => setDpad(1, 0)}
            onPointerUp={() => setDpad(0, 0)}
            onPointerLeave={() => setDpad(0, 0)}
            onPointerCancel={() => setDpad(0, 0)}
            className="w-7 h-7 rounded-md bg-white/15 hover:bg-white/25 active:bg-[#1E5B45] text-white flex items-center justify-center cursor-pointer"
            aria-label="เดินขวา"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Selected Online Player Card */}
        {selectedAvatar && (
          <div className="absolute bottom-2 left-2 right-28 sm:right-auto sm:w-72 bg-[#FCF9F2]/95 border border-[#C9BEA8] rounded-xl p-2.5 shadow-lg space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1 flex-wrap">
                  {selectedAdminBadge && selectedAdminStyle && (
                    <AdminRankBadge
                      level={selectedAvatar.adminLevel}
                      label={selectedAdminBadge}
                      size="xs"
                    />
                  )}
                  {selectedAvatar.title && selectedTitleStyle && (
                    <TitleBadge
                      label={selectedTitleDef?.name || selectedAvatar.title}
                      style={selectedTitleStyle}
                      className="text-[10px]"
                    />
                  )}
                  <span className="text-xs font-bold text-[#1D2420] truncate">
                    {selectedAvatar.characterName}
                  </span>
                </div>
                <div className="text-[11px] text-[#55605A] mt-0.5">
                  {selectedAvatar.realmName} ·{' '}
                  {selectedAvatar.cultivationUnlocked
                    ? selectedAvatar.cultivationPath === 'demonic'
                      ? 'วิถีมาร'
                      : 'วิถีเซียน'
                    : 'ทางโลก'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayerId(null)}
                className="p-1 text-[#55605A] hover:text-[#1D2420] cursor-pointer shrink-0"
                aria-label="ปิดข้อมูลผู้เล่น"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {selectedFriendStatus === 'friend' && (
                <div className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-[#EAF3EE] text-[#1E5B45] text-[11px] font-bold inline-flex items-center justify-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  เป็นเพื่อนกันแล้ว
                </div>
              )}

              {selectedFriendStatus === 'outgoing' && (
                <div className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-[#F4EFE6] border border-[#D4CBB8] text-[#55605A] text-[11px] font-semibold inline-flex items-center justify-center">
                  ส่งคำขอเป็นเพื่อนแล้ว (รอตอบรับ)
                </div>
              )}

              {selectedFriendStatus === 'incoming' && incomingForSelected && (
                <>
                  <button
                    type="button"
                    onClick={() => void onRespondFriendRequest(incomingForSelected, true)}
                    className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-[#1E5B45] hover:bg-[#174836] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    รับเป็นเพื่อน
                  </button>
                  <button
                    type="button"
                    onClick={() => void onRespondFriendRequest(incomingForSelected, false)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#D4CBB8] hover:bg-[#F4EFE6] text-[#8F352A] text-[11px] font-semibold cursor-pointer"
                  >
                    ปฏิเสธ
                  </button>
                </>
              )}

              {selectedFriendStatus === 'none' && (
                <button
                  type="button"
                  disabled={sendingReq || !isConnected}
                  onClick={async () => {
                    setSendingReq(true);
                    const res = await onSendFriendRequest({
                      playerId: selectedAvatar.playerId,
                      characterName: selectedAvatar.characterName,
                    });
                    setSendingReq(false);
                    setFeedbackMsg({ ok: res.ok, text: res.message });
                  }}
                  className="flex-1 min-h-[34px] px-3 rounded-lg bg-[#1E5B45] hover:bg-[#174836] disabled:bg-[#9EABA4] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {sendingReq ? 'กำลังส่งคำขอ...' : 'แอดเพื่อน'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Quick Online Roster Chips (if multiple players in plaza for fast mobile tap) */}
      {plazaPlayers.length > 1 && (
        <div className="px-3 py-1.5 bg-[#FAF7F0] border-t border-[#E5DEC9] flex items-center gap-1.5 overflow-x-auto custom-scrollbar">
          <span className="text-[10px] font-semibold text-[#55605A] shrink-0">ในลานนี้:</span>
          {plazaPlayers
            .filter((p) => p.playerId !== selfPlayerId)
            .map((p) => (
              <button
                key={p.playerId}
                type="button"
                onClick={() => setSelectedPlayerId(p.playerId)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  selectedPlayerId === p.playerId
                    ? 'bg-[#1E5B45] text-white border-[#1E5B45]'
                    : 'bg-white text-[#1D2420] border-[#D4CBB8] hover:bg-[#EFEAE0]'
                }`}
              >
                {p.characterName}
                {p.flyingSword ? ' (กระบี่)' : ''}
              </button>
            ))}
        </div>
      )}

      {/* Collapsible Friends & Pending Requests Drawer inside Plaza */}
      {showFriendsDrawer && (
        <div className="px-3 py-2.5 bg-[#FCF9F2] border-t border-[#DDD4C4] space-y-2 max-h-52 overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1D2420]">
              คำขอเป็นเพื่อนและรายชื่อเพื่อน
            </span>
            <button
              type="button"
              onClick={() => setShowFriendsDrawer(false)}
              className="p-0.5 text-[#55605A] hover:text-[#1D2420] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

              {incomingRequests.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-[#9B6318]">
                    คำขอที่รอการตอบรับ ({incomingRequests.length})
                  </div>
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#FDF5E2] border border-[#E5C687]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1D2420] truncate">
                          {req.fromName}
                        </div>
                        <div className="text-[10px] text-[#55605A] truncate">
                          {req.fromTitle ? `«${req.fromTitle}» · ` : ''}
                          {req.fromRealm}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void onRespondFriendRequest(req, true)}
                          className="px-2 py-1 rounded-md bg-[#1E5B45] hover:bg-[#174836] text-white text-[10px] font-bold cursor-pointer"
                        >
                          รับ
                        </button>
                        <button
                          type="button"
                          onClick={() => void onRespondFriendRequest(req, false)}
                          className="px-2 py-1 rounded-md bg-white border border-[#D4CBB8] text-[#8F352A] text-[10px] font-semibold cursor-pointer"
                        >
                          ปฏิเสธ
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {friends.length === 0 ? (
                <p className="text-[11px] text-[#6B736E]">
                  ยังไม่มีเพื่อนออนไลน์ ลองแตะที่ตัวผู้เล่นในลานชุมนุมเพื่อส่งคำขอเป็นเพื่อน
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {friends.map((f) => {
                    const isOnlineHere = plazaPlayers.some((p) => p.playerId === f.friendUid);
                    return (
                      <div
                        key={f.friendUid}
                        className="p-2 rounded-lg bg-white border border-[#D4CBB8] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1D2420] truncate flex items-center gap-1">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isOnlineHere ? 'bg-[#1E5B45]' : 'bg-[#B8B0A0]'
                              }`}
                            />
                            {f.characterName}
                          </div>
                          <div className="text-[10px] text-[#55605A] truncate">
                            {f.title ? `«${f.title}» · ` : ''}
                            {f.realmName}
                          </div>
                        </div>
                        {isOnlineHere && (
                          <span className="text-[10px] font-semibold text-[#1E5B45] shrink-0">
                            อยู่ในลาน
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
        </div>
      )}
    </div>
  );
};
