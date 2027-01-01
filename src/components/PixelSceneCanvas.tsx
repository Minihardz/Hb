import React, { useEffect, useRef, useState } from 'react';
import { getAgeStageForYears } from '../data/appearancePresets';
import {
  CULTIVATION_STAGES,
  IMMORTAL_REALM_INDEX,
  QINGGONG_REALM_INDEX,
  SWORD_FLIGHT_REALM_INDEX,
  getLocationById,
  getRealmVisualTier,
  getSeasonForMonth,
  getSpiritPetById,
} from '../data/lore';
import { CharacterPose, GameState, Npc, OutfitArchetypeId, Season } from '../types/game';
import {
  AmbientPhysicsParticle,
  createActorSpringBody,
  createAmbientParticlePool,
  createNpcAutonomousState,
  createSpiritPetAutonomousState,
  NpcAutonomousState,
  SpiritPetAutonomousState,
  stepActorSpringBody,
  stepAmbientParticles,
  stepNpcAutonomousPhysics,
  stepSpiritPetPhysics,
} from '../utils/characterPhysics';
import {
  drawBreakthroughAscensionAura,
  drawRealisticLightningBolt,
} from '../utils/immortalEffectsRenderer';
import {
  AgeStage,
  buildDrawOptionsFromGameState,
  drawPixelCharacter,
} from '../utils/pixelCharacterRenderer';
import {
  drawSpiritPet,
  getPetMountRiderOffset,
} from '../utils/spiritPetRenderer';
import {
  SceneSeasonId,
  drawPaintedFallbackBackdrop,
  drawRealisticForegroundAtmosphere,
} from '../utils/pixelSceneRenderer';
import {
  ABYSS_BG_SRC,
  ACADEMY_BG_SRC,
  ASCENSION_ALTAR_BG_SRC,
  ASCENSION_PILLAR_SPRITE_SRC,
  AUCTION_BG_SRC,
  BUFFALO_GRAZING_SPRITE_SRC,
  CAPITAL_BG_SRC,
  CAVE_BG_SRC,
  CLASSROOM_BG_SRC,
  ECLIPSE_BG_SRC,
  EXAM_BG_SRC,
  FOREST_BG_SRC,
  MEADOW_POND_BG_SRC,
  PALACE_BG_SRC,
  ROYAL_CHAMBER_BG_SRC,
  RUINS_BG_SRC,
  SECT_BG_SRC,
  THRONE_HALL_BG_SRC,
  TRAVEL_BG_SRC,
  TRIBULATION_LIGHTNING_SPRITE_SRC,
  VALLEY_BG_SRC,
  VILLAGE_BG_SRC,
  VILLAGE_ROOM_BG_SRC,
  VILLAGE_YARD_BG_SRC,
  getPreloadedImage,
  preloadSingleImage,
} from '../utils/assetPreloader';

export interface BreakthroughCeremonyState {
  phase: 'walk' | 'charge' | 'lightning' | 'ascend';
  startedAt: number;
  success?: boolean;
  fromRealm: string;
  toRealm: string;
  hadTribulation?: boolean;
  cultivationPath?: 'orthodox' | 'demonic';
}

interface PixelSceneCanvasProps {
  gameState: GameState;
  isPaused: boolean;
  breakthroughCeremony?: BreakthroughCeremonyState | null;
}

// Logical 320x160 world (640x320 coordinate plane) rendered onto a razor-sharp 960x480 HD backing canvas!
const W = 320;
const H = 160;
const WORLD_W = 640;
const WORLD_H = 320;
const RENDER_DPR = 1.5;
const CANVAS_W = Math.round(WORLD_W * RENDER_DPR); // 960
const CANVAS_H = Math.round(WORLD_H * RENDER_DPR); // 480

const sceneBgLoadingSet = new Set<string>();

function ensureSceneBgLoaded(src: string): HTMLImageElement | null {
  const cached = getPreloadedImage(src);
  if (cached) return cached;
  if (!sceneBgLoadingSet.has(src)) {
    sceneBgLoadingSet.add(src);
    preloadSingleImage(src).finally(() => {
      sceneBgLoadingSet.delete(src);
    });
  }
  return null;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

interface ProcessedBuffaloSheet {
  canvas: HTMLCanvasElement;
  frameW: number;
  frameH: number;
  commonBottomY: number;
}

let cachedBuffaloSheet: ProcessedBuffaloSheet | null = null;
const GRAZE_FRAME_SEQUENCE = [0, 0, 1, 1, 2, 3, 2, 3, 2, 0];

function ensureBuffaloSpriteSheet(): ProcessedBuffaloSheet | null {
  if (cachedBuffaloSheet) return cachedBuffaloSheet;
  const img = ensureSceneBgLoaded(BUFFALO_GRAZING_SPRITE_SRC);
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0 || typeof document === 'undefined') {
    return null;
  }

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const frameCount = 4;
  const frameW = Math.floor(iw / frameCount);
  const frameH = ih;

  const offscreen = document.createElement('canvas');
  offscreen.width = iw;
  offscreen.height = ih;
  const octx = offscreen.getContext('2d', { willReadFrequently: true });
  if (!octx) return null;

  octx.drawImage(img, 0, 0);
  const imgData = octx.getImageData(0, 0, iw, ih);
  const data = imgData.data;

  const visited = new Uint8Array(frameW * frameH);
  const queue = new Int32Array(frameW * frameH);
  let commonBottomY = Math.floor(frameH * 0.72);

  const isBgWhite = (r: number, g: number, b: number, a: number) =>
    a < 16 || (r >= 232 && g >= 232 && b >= 232);

  for (let f = 0; f < frameCount; f++) {
    const startX = f * frameW;
    visited.fill(0);
    let head = 0;
    let tail = 0;

    const pushIfBg = (lx: number, ly: number) => {
      if (lx < 0 || lx >= frameW || ly < 0 || ly >= frameH) return;
      const localIdx = ly * frameW + lx;
      if (visited[localIdx]) return;
      const pIdx = (ly * iw + startX + lx) * 4;
      if (isBgWhite(data[pIdx], data[pIdx + 1], data[pIdx + 2], data[pIdx + 3])) {
        visited[localIdx] = 1;
        queue[tail++] = localIdx;
      }
    };

    for (let lx = 0; lx < frameW; lx++) {
      pushIfBg(lx, 0);
      pushIfBg(lx, frameH - 1);
    }
    for (let ly = 0; ly < frameH; ly++) {
      pushIfBg(0, ly);
      pushIfBg(frameW - 1, ly);
    }

    while (head < tail) {
      const curr = queue[head++];
      const cx = curr % frameW;
      const cy = Math.floor(curr / frameW);
      const pIdx = (cy * iw + startX + cx) * 4;
      data[pIdx + 3] = 0;

      pushIfBg(cx - 1, cy);
      pushIfBg(cx + 1, cy);
      pushIfBg(cx, cy - 1);
      pushIfBg(cx, cy + 1);
    }

    const lowerGrassY = Math.floor(frameH * 0.63);
    for (let ly = 0; ly < frameH; ly++) {
      for (let lx = 0; lx < frameW; lx++) {
        const pIdx = (ly * iw + startX + lx) * 4;
        const a = data[pIdx + 3];
        if (a === 0) continue;
        const r = data[pIdx];
        const g = data[pIdx + 1];
        const b = data[pIdx + 2];
        if (ly >= lowerGrassY && r >= 246 && g >= 246 && b >= 246) {
          data[pIdx + 3] = 0;
          continue;
        }
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        if (r >= 224 && g >= 224 && b >= 224 && maxC - minC <= 18) {
          const touchesTransparent =
            (lx > 0 && data[(ly * iw + startX + lx - 1) * 4 + 3] === 0) ||
            (lx + 1 < frameW && data[(ly * iw + startX + lx + 1) * 4 + 3] === 0) ||
            (ly > 0 && data[((ly - 1) * iw + startX + lx) * 4 + 3] === 0) ||
            (ly + 1 < frameH && data[((ly + 1) * iw + startX + lx) * 4 + 3] === 0);
          if (touchesTransparent) {
            data[pIdx + 3] = 0;
            continue;
          }
        }
        if (data[pIdx + 3] > 24 && ly > commonBottomY) {
          commonBottomY = ly;
        }
      }
    }
  }

  octx.putImageData(imgData, 0, 0);
  cachedBuffaloSheet = {
    canvas: offscreen,
    frameW,
    frameH,
    commonBottomY,
  };
  return cachedBuffaloSheet;
}

function drawGrazingWaterBuffalo(
  ctx: CanvasRenderingContext2D,
  tick: number,
  centerX: number,
  feetY: number,
  targetWidth = 114,
  flipRight = true
): void {
  const sheet = ensureBuffaloSpriteSheet();
  if (!sheet) return;

  const seqIdx = Math.floor(tick / 16) % GRAZE_FRAME_SEQUENCE.length;
  const frameIdx = GRAZE_FRAME_SEQUENCE[seqIdx];
  const scale = targetWidth / sheet.frameW;
  const drawW = Math.round(sheet.frameW * scale);
  const drawH = Math.round(sheet.frameH * scale);
  const footOffsetFromTop = Math.round(sheet.commonBottomY * scale);

  ctx.save();
  ctx.fillStyle = 'rgba(20, 34, 22, 0.32)';
  ctx.beginPath();
  ctx.ellipse(centerX + (flipRight ? -4 : 4), feetY + 1, Math.round(drawW * 0.36), 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(centerX, feetY - footOffsetFromTop);
  if (flipRight) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(
    sheet.canvas,
    frameIdx * sheet.frameW,
    0,
    sheet.frameW,
    sheet.frameH,
    -Math.round(drawW / 2),
    0,
    drawW,
    drawH
  );
  ctx.restore();
}

function drawCeremonyEffectSheetFrame(
  ctx: CanvasRenderingContext2D,
  src: string,
  frameIdx: number,
  centerX: number,
  groundY: number,
  drawSize: number,
  groundAnchorRatio = 0.92,
  alpha = 1
): void {
  const img = ensureSceneBgLoaded(src);
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return;

  const cols = 4;
  const rows = 2;
  const frameW = Math.floor(img.naturalWidth / cols);
  const frameH = Math.floor(img.naturalHeight / rows);
  const clamped = Math.max(0, Math.min(cols * rows - 1, frameIdx));
  const col = clamped % cols;
  const row = Math.floor(clamped / cols);

  const drawX = Math.round(centerX - drawSize / 2);
  const drawY = Math.round(groundY - drawSize * groundAnchorRatio);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    col * frameW,
    row * frameH,
    frameW,
    frameH,
    drawX * 2,
    drawY * 2,
    drawSize * 2,
    drawSize * 2
  );
  ctx.restore();
}

interface GlowSpot {
  x: number;
  y: number;
  r: number;
  color?: string;
  alwaysOn?: boolean;
}

interface WaterSparkleArea {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

interface SceneBackdropConfig {
  src: string;
  cropYBias: number;
  isOutdoor: boolean;
  nightAlpha: number;
  glowSpots: GlowSpot[];
  waterAreas?: WaterSparkleArea[];
  incenseOrigin?: { x: number; y: number };
  incenseOrigins?: Array<{ x: number; y: number }>;
  floatingEmbersColor?: string;
}

interface SceneAnchor {
  playerX: number;
  feetY: number;
  npcX: number;
  npcFeetY: number;
}

const HERO_SCALE = 1.95;
const TRAVEL_FLY_SCALE = 1.85;
const NPC_SCALE = 1.85;
const EMPEROR_SCALE = 1.48;

function toSeasonId(season: Season): SceneSeasonId {
  if (season === 'ฤดูร้อน') return 'summer';
  if (season === 'ใบไม้ร่วง') return 'autumn';
  if (season === 'ฤดูหนาว') return 'winter';
  return 'spring';
}

const SCENE_ANCHOR_CONFIG: Record<string, SceneAnchor> = {
  village: { playerX: 148, feetY: 146, npcX: 214, npcFeetY: 144 },
  village_room: { playerX: 152, feetY: 138, npcX: 216, npcFeetY: 138 },
  village_yard: { playerX: 156, feetY: 144, npcX: 222, npcFeetY: 142 },
  classroom: { playerX: 162, feetY: 140, npcX: 230, npcFeetY: 136 },
  meadow: { playerX: 148, feetY: 144, npcX: 196, npcFeetY: 142 },
  academy: { playerX: 148, feetY: 146, npcX: 214, npcFeetY: 144 },
  capital: { playerX: 154, feetY: 146, npcX: 218, npcFeetY: 144 },
  sect: { playerX: 156, feetY: 146, npcX: 216, npcFeetY: 144 },
  valley: { playerX: 156, feetY: 146, npcX: 218, npcFeetY: 144 },
  abyss: { playerX: 156, feetY: 146, npcX: 216, npcFeetY: 144 },
  palace: { playerX: 160, feetY: 142, npcX: 222, npcFeetY: 140 },
  royal_chamber: { playerX: 160, feetY: 140, npcX: 216, npcFeetY: 138 },
  forest: { playerX: 156, feetY: 144, npcX: 218, npcFeetY: 142 },
  eclipse: { playerX: 160, feetY: 142, npcX: 216, npcFeetY: 140 },
  auction: { playerX: 156, feetY: 146, npcX: 224, npcFeetY: 144 },
  cave: { playerX: 156, feetY: 144, npcX: 220, npcFeetY: 142 },
  ruins: { playerX: 156, feetY: 145, npcX: 222, npcFeetY: 143 },
  exam: { playerX: 156, feetY: 144, npcX: 222, npcFeetY: 142 },
};

function getSceneAnchor(canvasTheme: string, forcePalace: boolean): SceneAnchor {
  if (forcePalace) return SCENE_ANCHOR_CONFIG.palace;
  return SCENE_ANCHOR_CONFIG[canvasTheme] || { playerX: 160, feetY: 144, npcX: 220, npcFeetY: 142 };
}

const SCENE_BACKDROP_CONFIG: Record<string, SceneBackdropConfig> = {
  village: {
    src: VILLAGE_BG_SRC,
    cropYBias: 0.78,
    isOutdoor: true,
    nightAlpha: 0.42,
    glowSpots: [
      { x: 28, y: 174, r: 20, color: 'rgba(255, 134, 68, 0.34)', alwaysOn: true },
      { x: 92, y: 174, r: 20, color: 'rgba(255, 142, 72, 0.34)', alwaysOn: true },
      { x: 134, y: 184, r: 22, color: 'rgba(255, 198, 96, 0.28)' },
      { x: 172, y: 174, r: 20, color: 'rgba(255, 142, 72, 0.34)', alwaysOn: true },
      { x: 242, y: 174, r: 20, color: 'rgba(255, 142, 72, 0.34)', alwaysOn: true },
    ],
  },
  classroom: {
    src: CLASSROOM_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: false,
    nightAlpha: 0.32,
    glowSpots: [
      { x: 66, y: 50, r: 22, color: 'rgba(255, 198, 102, 0.30)', alwaysOn: true },
      { x: 224, y: 50, r: 22, color: 'rgba(255, 198, 102, 0.30)', alwaysOn: true },
      { x: 418, y: 50, r: 22, color: 'rgba(255, 198, 102, 0.30)', alwaysOn: true },
    ],
    incenseOrigin: { x: 309, y: 132 },
  },
  village_room: {
    src: VILLAGE_ROOM_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: false,
    nightAlpha: 0.34,
    glowSpots: [
      { x: 230, y: 198, r: 28, color: 'rgba(255, 134, 58, 0.32)', alwaysOn: true },
      { x: 356, y: 120, r: 34, color: 'rgba(255, 224, 150, 0.18)' },
    ],
    incenseOrigin: { x: 234, y: 162 },
  },
  village_yard: {
    src: VILLAGE_YARD_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: true,
    nightAlpha: 0.42,
    glowSpots: [
      { x: 118, y: 186, r: 22, color: 'rgba(255, 204, 114, 0.28)' },
      { x: 178, y: 174, r: 16, color: 'rgba(255, 204, 114, 0.24)' },
    ],
    waterAreas: [{ x: 438, y: 224, w: 34, h: 12, color: 'rgba(216, 252, 255, 0.65)' }],
  },
  academy: {
    src: ACADEMY_BG_SRC,
    cropYBias: 0.78,
    isOutdoor: true,
    nightAlpha: 0.42,
    glowSpots: [
      { x: 276, y: 156, r: 22, color: 'rgba(255, 206, 112, 0.36)', alwaysOn: true },
      { x: 436, y: 194, r: 26, color: 'rgba(255, 214, 128, 0.26)' },
      { x: 594, y: 156, r: 22, color: 'rgba(255, 206, 112, 0.36)', alwaysOn: true },
    ],
  },
  capital: {
    src: CAPITAL_BG_SRC,
    cropYBias: 0.78,
    isOutdoor: true,
    nightAlpha: 0.42,
    glowSpots: [
      { x: 130, y: 122, r: 18, color: 'rgba(255, 128, 72, 0.34)', alwaysOn: true },
      { x: 204, y: 122, r: 18, color: 'rgba(255, 128, 72, 0.34)', alwaysOn: true },
      { x: 436, y: 126, r: 18, color: 'rgba(255, 128, 72, 0.34)', alwaysOn: true },
      { x: 522, y: 126, r: 18, color: 'rgba(255, 128, 72, 0.34)', alwaysOn: true },
      { x: 138, y: 196, r: 20, color: 'rgba(255, 148, 86, 0.36)' },
      { x: 258, y: 196, r: 18, color: 'rgba(255, 148, 86, 0.34)' },
      { x: 462, y: 198, r: 20, color: 'rgba(255, 148, 86, 0.36)' },
      { x: 572, y: 198, r: 18, color: 'rgba(255, 148, 86, 0.34)' },
    ],
  },
  sect: {
    src: SECT_BG_SRC,
    cropYBias: 0.76,
    isOutdoor: true,
    nightAlpha: 0.36,
    glowSpots: [
      { x: 188, y: 66, r: 22, color: 'rgba(126, 248, 240, 0.28)', alwaysOn: true },
      { x: 274, y: 50, r: 26, color: 'rgba(126, 248, 240, 0.30)', alwaysOn: true },
      { x: 376, y: 74, r: 24, color: 'rgba(255, 224, 126, 0.30)', alwaysOn: true },
      { x: 222, y: 218, r: 18, color: 'rgba(255, 174, 88, 0.32)', alwaysOn: true },
      { x: 418, y: 218, r: 18, color: 'rgba(255, 174, 88, 0.32)', alwaysOn: true },
    ],
    incenseOrigins: [
      { x: 180, y: 244 },
      { x: 460, y: 244 },
    ],
  },
  valley: {
    src: VALLEY_BG_SRC,
    cropYBias: 0.76,
    isOutdoor: true,
    nightAlpha: 0.36,
    glowSpots: [
      { x: 244, y: 154, r: 18, color: 'rgba(255, 214, 128, 0.34)', alwaysOn: true },
      { x: 396, y: 154, r: 18, color: 'rgba(255, 214, 128, 0.34)', alwaysOn: true },
      { x: 138, y: 274, r: 20, color: 'rgba(120, 252, 224, 0.24)', alwaysOn: true },
      { x: 492, y: 242, r: 20, color: 'rgba(120, 252, 224, 0.26)', alwaysOn: true },
    ],
    waterAreas: [{ x: 120, y: 216, w: 400, h: 40, color: 'rgba(196, 255, 246, 0.56)' }],
    incenseOrigins: [
      { x: 274, y: 198 },
      { x: 366, y: 198 },
    ],
    floatingEmbersColor: '#98FFE8',
  },
  abyss: {
    src: ABYSS_BG_SRC,
    cropYBias: 0.80,
    isOutdoor: true,
    nightAlpha: 0.24,
    glowSpots: [
      { x: 428, y: 152, r: 36, color: 'rgba(255, 62, 98, 0.32)', alwaysOn: true },
      { x: 134, y: 198, r: 34, color: 'rgba(255, 48, 86, 0.28)', alwaysOn: true },
      { x: 214, y: 92, r: 32, color: 'rgba(255, 72, 108, 0.24)', alwaysOn: true },
    ],
    floatingEmbersColor: '#FF5777',
  },
  forest: {
    src: FOREST_BG_SRC,
    cropYBias: 0.62,
    isOutdoor: true,
    nightAlpha: 0.42,
    glowSpots: [
      { x: 492, y: 212, r: 18, color: 'rgba(255, 226, 134, 0.32)', alwaysOn: true },
      { x: 232, y: 168, r: 16, color: 'rgba(176, 244, 212, 0.22)', alwaysOn: true },
    ],
    waterAreas: [{ x: 256, y: 202, w: 160, h: 28, color: 'rgba(208, 255, 248, 0.52)' }],
    floatingEmbersColor: '#C4B5FD',
  },
  eclipse: {
    src: ECLIPSE_BG_SRC,
    cropYBias: 0.52,
    isOutdoor: true,
    nightAlpha: 0.16,
    glowSpots: [
      { x: 400, y: 58, r: 46, color: 'rgba(250, 204, 120, 0.30)', alwaysOn: true },
      { x: 58, y: 196, r: 20, color: 'rgba(94, 234, 212, 0.26)', alwaysOn: true },
      { x: 582, y: 196, r: 20, color: 'rgba(94, 234, 212, 0.26)', alwaysOn: true },
    ],
    incenseOrigins: [
      { x: 96, y: 212 },
      { x: 544, y: 212 },
    ],
    floatingEmbersColor: '#DDD6FE',
  },
  auction: {
    src: AUCTION_BG_SRC,
    cropYBias: 0.64,
    isOutdoor: false,
    nightAlpha: 0.18,
    glowSpots: [
      { x: 170, y: 38, r: 26, color: 'rgba(255, 210, 112, 0.34)', alwaysOn: true },
      { x: 458, y: 38, r: 26, color: 'rgba(255, 210, 112, 0.34)', alwaysOn: true },
      { x: 274, y: 168, r: 18, color: 'rgba(96, 224, 255, 0.28)', alwaysOn: true },
      { x: 312, y: 166, r: 18, color: 'rgba(255, 214, 102, 0.30)', alwaysOn: true },
      { x: 394, y: 162, r: 18, color: 'rgba(196, 132, 252, 0.28)', alwaysOn: true },
    ],
    incenseOrigins: [
      { x: 84, y: 268 },
      { x: 556, y: 268 },
    ],
    floatingEmbersColor: '#FDE68A',
  },
  cave: {
    src: CAVE_BG_SRC,
    cropYBias: 0.58,
    isOutdoor: false,
    nightAlpha: 0.16,
    glowSpots: [
      { x: 204, y: 102, r: 34, color: 'rgba(72, 240, 220, 0.30)', alwaysOn: true },
      { x: 244, y: 146, r: 26, color: 'rgba(192, 132, 252, 0.28)', alwaysOn: true },
      { x: 422, y: 112, r: 30, color: 'rgba(72, 240, 220, 0.28)', alwaysOn: true },
      { x: 84, y: 162, r: 26, color: 'rgba(72, 240, 220, 0.24)', alwaysOn: true },
    ],
    waterAreas: [{ x: 104, y: 210, w: 280, h: 42, color: 'rgba(165, 248, 242, 0.55)' }],
    floatingEmbersColor: '#67E8F9',
  },
  ruins: {
    src: RUINS_BG_SRC,
    cropYBias: 0.58,
    isOutdoor: true,
    nightAlpha: 0.38,
    glowSpots: [
      { x: 446, y: 42, r: 44, color: 'rgba(255, 232, 168, 0.26)', alwaysOn: true },
      { x: 186, y: 224, r: 16, color: 'rgba(110, 242, 208, 0.26)', alwaysOn: true },
    ],
    floatingEmbersColor: '#FBCFE8',
  },
  exam: {
    src: EXAM_BG_SRC,
    cropYBias: 0.58,
    isOutdoor: true,
    nightAlpha: 0.36,
    glowSpots: [
      { x: 116, y: 146, r: 18, color: 'rgba(255, 212, 128, 0.28)' },
      { x: 182, y: 152, r: 16, color: 'rgba(255, 212, 128, 0.28)' },
      { x: 498, y: 148, r: 18, color: 'rgba(255, 212, 128, 0.28)' },
      { x: 560, y: 140, r: 18, color: 'rgba(255, 212, 128, 0.28)' },
    ],
    incenseOrigins: [
      { x: 294, y: 184 },
      { x: 438, y: 184 },
    ],
  },
  palace: {
    src: PALACE_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: true,
    nightAlpha: 0.44,
    glowSpots: [
      { x: 154, y: 136, r: 22 },
      { x: 224, y: 149, r: 18 },
      { x: 268, y: 149, r: 18 },
      { x: 372, y: 149, r: 18 },
      { x: 416, y: 149, r: 18 },
      { x: 486, y: 136, r: 22 },
    ],
  },
  royal_chamber: {
    src: ROYAL_CHAMBER_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: false,
    nightAlpha: 0.34,
    glowSpots: [
      { x: 182, y: 88, r: 24, alwaysOn: true },
      { x: 254, y: 112, r: 18, alwaysOn: true },
      { x: 386, y: 112, r: 18, alwaysOn: true },
      { x: 458, y: 88, r: 24, alwaysOn: true },
    ],
  },
  throne_hall: {
    src: THRONE_HALL_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: false,
    nightAlpha: 0.3,
    glowSpots: [
      { x: 182, y: 84, r: 24, color: 'rgba(255, 134, 72, 0.32)', alwaysOn: true },
      { x: 458, y: 84, r: 24, color: 'rgba(255, 134, 72, 0.32)', alwaysOn: true },
      { x: 253, y: 88, r: 20, color: 'rgba(255, 204, 108, 0.28)', alwaysOn: true },
      { x: 387, y: 88, r: 20, color: 'rgba(255, 204, 108, 0.28)', alwaysOn: true },
    ],
    incenseOrigins: [
      { x: 210, y: 208 },
      { x: 430, y: 208 },
    ],
  },
  meadow: {
    src: MEADOW_POND_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: true,
    nightAlpha: 0.38,
    glowSpots: [{ x: 214, y: 125, r: 16, color: 'rgba(255, 204, 114, 0.30)' }],
    waterAreas: [{ x: 148, y: 196, w: 324, h: 52, color: 'rgba(225, 252, 255, 0.58)' }],
  },
  ascension_altar: {
    src: ASCENSION_ALTAR_BG_SRC,
    cropYBias: 0.52,
    isOutdoor: true,
    nightAlpha: 0.14,
    glowSpots: [
      { x: 320, y: 244, r: 36, color: 'rgba(92, 232, 255, 0.28)', alwaysOn: true },
      { x: 320, y: 244, r: 20, color: 'rgba(255, 224, 128, 0.24)', alwaysOn: true },
      { x: 138, y: 222, r: 18, color: 'rgba(255, 198, 108, 0.22)', alwaysOn: true },
      { x: 502, y: 222, r: 18, color: 'rgba(255, 198, 108, 0.22)', alwaysOn: true },
    ],
    incenseOrigins: [
      { x: 138, y: 204 },
      { x: 502, y: 204 },
    ],
    floatingEmbersColor: '#98F5FF',
  },
};

type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

function getTimeOfDay(month: number, theme: string): TimeOfDay {
  if (theme === 'eclipse') return 'night';
  const mod = (month - 1) % 4;
  if (mod === 0) return 'dawn';
  if (mod === 1) return 'day';
  if (mod === 2) return 'dusk';
  return 'night';
}

/**
 * Draws the realistic painted 2.5D scene backdrop with smooth radial lantern halos,
 * subtle animated water glints, soft incense smoke wisps, and time-of-day grading.
 */
function drawSceneImageBackdrop(
  ctx: CanvasRenderingContext2D,
  themeKey: string,
  timeOfDay: TimeOfDay,
  season: Season,
  tick: number
): void {
  const config = SCENE_BACKDROP_CONFIG[themeKey] || SCENE_BACKDROP_CONFIG.village;
  const img = ensureSceneBgLoaded(config.src);
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    drawPaintedFallbackBackdrop(ctx, themeKey, timeOfDay, tick);
    return;
  }

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const targetRatio = WORLD_W / WORLD_H;
  const imgRatio = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (imgRatio < targetRatio - 0.02) {
    sh = Math.round(iw / targetRatio);
    sy = Math.max(0, Math.round((ih - sh) * config.cropYBias));
  } else if (imgRatio > targetRatio + 0.02) {
    sw = Math.round(ih * targetRatio);
    sx = Math.max(0, Math.round((iw - sw) * 0.5));
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, WORLD_W, WORLD_H);

  // Subtle seasonal atmospheric grading on outdoor scenes
  if (config.isOutdoor) {
    if (season === 'ฤดูหนาว') {
      ctx.fillStyle = 'rgba(186, 222, 248, 0.14)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    } else if (season === 'ใบไม้ร่วง') {
      ctx.fillStyle = 'rgba(218, 134, 62, 0.10)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  // Time-of-day cinematic color wash
  if (timeOfDay === 'dawn') {
    const wash = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    wash.addColorStop(0, 'rgba(255, 206, 160, 0.16)');
    wash.addColorStop(1, 'rgba(255, 180, 128, 0.06)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  } else if (timeOfDay === 'dusk') {
    const wash = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    wash.addColorStop(0, 'rgba(220, 108, 72, 0.24)');
    wash.addColorStop(1, 'rgba(110, 56, 72, 0.14)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  } else if (timeOfDay === 'night') {
    const wash = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    wash.addColorStop(0, `rgba(10, 18, 44, ${(config.nightAlpha * 1.12).toFixed(3)})`);
    wash.addColorStop(1, `rgba(16, 24, 52, ${(config.nightAlpha * 0.85).toFixed(3)})`);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  // Smooth animated water shimmer highlights
  if (config.waterAreas) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let aIdx = 0; aIdx < config.waterAreas.length; aIdx++) {
      const area = config.waterAreas[aIdx];
      for (let i = 0; i < 7; i++) {
        const phase = tick * 0.04 + i * 1.7 + aIdx * 2.1;
        const wx = area.x + (((tick * 0.45 + i * 31 + aIdx * 19) % Math.max(12, area.w - 14)));
        const wy = area.y + ((i * 15 + aIdx * 11) % Math.max(6, area.h - 6));
        const alpha = (0.35 + Math.sin(phase) * 0.3) * 0.65;
        ctx.fillStyle = area.color;
        ctx.globalAlpha = Math.max(0.05, alpha);
        ctx.beginPath();
        ctx.ellipse(wx, wy, 7 + Math.sin(phase) * 2.5, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Smooth curling incense smoke wisps
  const incenseList =
    config.incenseOrigins ?? (config.incenseOrigin ? [config.incenseOrigin] : []);
  for (let oIdx = 0; oIdx < incenseList.length; oIdx++) {
    const origin = incenseList[oIdx];
    for (let s = 0; s < 5; s++) {
      const progress = ((tick * 0.38 + s * 10 + oIdx * 6) % 44) / 44;
      const sxPos = origin.x + Math.sin(tick * 0.06 + s * 1.5 + oIdx) * (4 + progress * 5);
      const syPos = origin.y - progress * 44;
      const rad = 2.4 + progress * 5.2;
      const alpha = Math.sin(progress * Math.PI) * 0.32;
      const g = ctx.createRadialGradient(sxPos, syPos, 0.5, sxPos, syPos, rad);
      g.addColorStop(0, `rgba(236, 246, 250, ${alpha.toFixed(3)})`);
      g.addColorStop(1, 'rgba(236, 246, 250, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sxPos, syPos, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft glowing floating spirit / abyssal embers
  if (config.floatingEmbersColor) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let e = 0; e < 12; e++) {
      const prog = ((tick * (0.004 + (e % 3) * 0.0015) + e / 12) % 1);
      const ex = ((e * 67 + Math.sin(tick * 0.03 + e * 1.7) * 18) % (WORLD_W - 28)) + 14;
      const ey = WORLD_H - 14 - prog * (WORLD_H - 36);
      const r = 1.6 + (e % 3) * 0.8;
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.72;
      ctx.fillStyle = config.floatingEmbersColor;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Smooth additive radial lantern & mystical crystal glow halos
  const isNightOrDusk = timeOfDay === 'night' || timeOfDay === 'dusk';
  const pulse = 1 + Math.sin(tick * 0.07) * 0.12;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const spot of config.glowSpots) {
    if (!isNightOrDusk && !spot.alwaysOn) continue;
    const rad = spot.r * pulse;
    const halo = ctx.createRadialGradient(spot.x, spot.y, rad * 0.08, spot.x, spot.y, rad);
    halo.addColorStop(0, spot.color || 'rgba(255, 204, 114, 0.36)');
    halo.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

/**
 * Draws a seamless scrolling painted 2.5D Xianxia panorama for Travel Mode
 * (Walking / Qinggong / Sword Flight) with drifting volumetric clouds & wind streaks.
 */
function drawRealisticTravelBackdrop(
  ctx: CanvasRenderingContext2D,
  travelMode: 'walk' | 'qinggong' | 'sword_flight',
  timeOfDay: TimeOfDay,
  tick: number
): void {
  const img = ensureSceneBgLoaded(TRAVEL_BG_SRC);
  const speed = travelMode === 'sword_flight' ? 3.4 : travelMode === 'qinggong' ? 1.9 : 0.85;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const targetRatio = WORLD_W / WORLD_H;
    const sh = Math.min(ih, Math.round(iw / targetRatio));
    const sy = Math.max(0, Math.round((ih - sh) * 0.56));
    const tileW = WORLD_W;
    const rawOffset = (tick * speed) % (tileW * 2);

    // Mirror-tile seamlessly so horizon & mountains scroll endlessly without a seam!
    for (let k = -1; k <= 2; k++) {
      const x = Math.round(k * tileW - (rawOffset % tileW));
      const tileIndex = Math.floor(rawOffset / tileW) + k;
      const mirrored = Math.abs(tileIndex) % 2 === 1;
      ctx.save();
      if (mirrored) {
        ctx.translate(x + tileW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, sy, iw, sh, 0, 0, tileW, WORLD_H);
      } else {
        ctx.drawImage(img, 0, sy, iw, sh, x, 0, tileW, WORLD_H);
      }
      ctx.restore();
    }
  } else {
    drawPaintedFallbackBackdrop(ctx, 'valley', timeOfDay, tick);
  }

  // Atmospheric time tint
  if (timeOfDay === 'dusk') {
    ctx.fillStyle = 'rgba(218, 108, 70, 0.20)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  } else if (timeOfDay === 'night') {
    ctx.fillStyle = 'rgba(12, 20, 48, 0.42)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  // Drifting translucent cloud wisps across upper sky
  for (let c = 0; c < 4; c++) {
    const cx = WORLD_W + 90 - (((tick * (speed * 0.45 + c * 0.15) + c * 195) % (WORLD_W + 180)));
    const cy = 36 + c * 24;
    const cg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 68);
    cg.addColorStop(0, 'rgba(255, 252, 245, 0.28)');
    cg.addColorStop(1, 'rgba(255, 252, 245, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 68, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Aerodynamic Qi wind streaks during Qinggong / Sword Flight
  if (travelMode === 'sword_flight' || travelMode === 'qinggong') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const streakCount = travelMode === 'sword_flight' ? 14 : 7;
    for (let i = 0; i < streakCount; i++) {
      const sx = WORLD_W - (((tick * (speed * 3.8) + i * 97) % (WORLD_W + 120)));
      const sy = 26 + ((i * 43) % (WORLD_H - 64));
      const len = travelMode === 'sword_flight' ? 46 + (i % 3) * 20 : 28 + (i % 2) * 14;
      const g = ctx.createLinearGradient(sx, sy, sx + len, sy);
      g.addColorStop(0, 'rgba(186, 246, 255, 0)');
      g.addColorStop(0.5, travelMode === 'sword_flight' ? 'rgba(186, 246, 255, 0.45)' : 'rgba(220, 250, 240, 0.30)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = travelMode === 'sword_flight' ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders smooth realistic physics-driven ambient weather particles (petals, rain, leaves, snow, fireflies).
 */
function renderAmbientPhysicsParticles(
  ctx: CanvasRenderingContext2D,
  pool: AmbientPhysicsParticle[],
  season: Season,
  isNight: boolean,
  tick: number
): void {
  ctx.save();
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (season === 'ใบไม้ผลิ') {
      // Soft rotating cherry/peach blossom petal
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 207, 232, 0.84)' : 'rgba(249, 168, 212, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (season === 'ฤดูร้อน') {
      if (isNight) {
        // Glowing summer fireflies with radial bloom
        const pulse = 0.45 + Math.sin(tick * 0.1 + p.phase) * 0.45;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createRadialGradient(p.x, p.y, 0.3, p.x, p.y, p.size * 3.2);
        fg.addColorStop(0, `rgba(236, 255, 168, ${pulse.toFixed(3)})`);
        fg.addColorStop(1, 'rgba(190, 242, 100, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Soft diagonal summer sunshower rain streaks
        ctx.strokeStyle = 'rgba(214, 238, 252, 0.42)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 2.2, p.y + p.vy * 2.4);
        ctx.stroke();
      }
    } else if (season === 'ใบไม้ร่วง') {
      // Fluttering crimson/amber maple leaves
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(220, 72, 52, 0.85)' : i % 3 === 1 ? 'rgba(234, 128, 48, 0.85)' : 'rgba(245, 184, 65, 0.82)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.5, p.size * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Soft glowing winter snowflakes
      const sg = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, p.size * 1.6);
      sg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      sg.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function inferNpcSceneOutfit(npc: Npc, npcStage: AgeStage): OutfitArchetypeId {
  const txt = `${npc.role} ${npc.title} ${npc.sect} ${npc.realmName}`;
  if (txt.includes('ราชวงศ์') || txt.includes('องค์ชาย') || txt.includes('องค์หญิง') || txt.includes('วังหลวง')) {
    return 'royal';
  }
  if (txt.includes('โลหิต') || txt.includes('มาร')) return 'demonic';
  if (txt.includes('ขุนนาง') || txt.includes('ราชสำนัก')) return 'official';
  if (txt.includes('พ่อค้า') || txt.includes('วาณิชย์') || npc.role === 'พ่อค้าพเนจร') return 'merchant';
  if (txt.includes('บัณฑิต') || npc.role === 'อาจารย์') return 'scholar';
  if (txt.includes('กระบี่') || txt.includes('จอมยุทธ์')) return 'swordsman';
  if (!txt.includes('คนธรรมดา') && (txt.includes('ปราณ') || txt.includes('เซียน') || txt.includes('สำนัก'))) {
    return npcStage === 'elderly' ? 'noble_elder' : 'cultivator';
  }
  if (npcStage === 'middle_aged' || npcStage === 'elderly') return 'noble_elder';
  return 'peasant';
}

export const PixelSceneCanvas: React.FC<PixelSceneCanvasProps> = ({
  gameState,
  isPaused,
  breakthroughCeremony,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(gameState);
  const pausedRef = useRef(isPaused);
  const ceremonyRef = useRef<BreakthroughCeremonyState | null>(breakthroughCeremony ?? null);
  const lastBadgeKeyRef = useRef<string>('');
  const [subSceneBadge, setSubSceneBadge] = useState<{ text: string; tone: 'jade' | 'gold' } | null>(null);

  stateRef.current = gameState;
  pausedRef.current = isPaused;
  ceremonyRef.current = breakthroughCeremony ?? null;

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    ceremonyRef.current = breakthroughCeremony ?? null;
  }, [breakthroughCeremony]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let tick = 0;
    let ambientTick = 0;
    ensureSceneBgLoaded(TRIBULATION_LIGHTNING_SPRITE_SRC);
    ensureSceneBgLoaded(ASCENSION_PILLAR_SPRITE_SRC);
    ensureSceneBgLoaded(TRAVEL_BG_SRC);

    // Persistent real physics bodies for Player, Scene NPC & Spirit Pet + Weather Particle Pool!
    const playerSpring = createActorSpringBody(160, 144, 'right');
    let npcAuto: NpcAutonomousState | null = null;
    let petAuto: SpiritPetAutonomousState | null = null;
    const weatherPool = createAmbientParticlePool(48, WORLD_W, WORLD_H);

    const render = () => {
      const st = stateRef.current;
      const loc = getLocationById(st.locationId);
      const season = getSeasonForMonth(st.ageMonths);
      const timeOfDay = getTimeOfDay(st.ageMonths, loc.canvasTheme);
      const isNight = timeOfDay === 'night';

      if (!pausedRef.current) {
        tick += 1;
      }
      if (st.phase === 'PLAYING' && !st.banInfo?.banned && (!pausedRef.current || Boolean(st.pendingEvent))) {
        ambientTick += 1;
      }

      // Lock clean 1.5x HD transform over the 640x320 world coordinate plane
      ctx.setTransform(RENDER_DPR, 0, 0, RENDER_DPR, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const realmTier = getRealmVisualTier(st.realmIndex);
      const isCultivator = Boolean(st.cultivationUnlocked);
      const isImmortalFrozen =
        isCultivator && (st.realmIndex >= IMMORTAL_REALM_INDEX || st.lockedAppearanceAge !== null);
      const visualAge = st.lockedAppearanceAge !== null ? st.lockedAppearanceAge : st.ageYears;
      const seasonId = toSeasonId(season);
      const ageStage: AgeStage = getAgeStageForYears(visualAge, isImmortalFrozen);
      const windStrength =
        season === 'ใบไม้ร่วง' ? 1.35 : season === 'ฤดูหนาว' ? 1.2 : season === 'ใบไม้ผลิ' ? 0.95 : 0.85;

      // ============================================================
      // MODE CEREMONY: IMMORTAL BREAKTHROUGH ALTAR + QI VORTEX & LIGHTNING
      // ============================================================
      const ceremony = ceremonyRef.current;
      if (ceremony) {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const elapsed = Math.max(0, nowMs - ceremony.startedAt);
        const ceremonyTick = Math.floor(elapsed / 28);
        const isDemonicCeremony =
          ceremony.cultivationPath === 'demonic' || st.cultivationPath === 'demonic';

        let shakeX = 0;
        let shakeY = 0;
        if (ceremony.phase === 'lightning' && elapsed >= 320 && elapsed <= 1040) {
          const decay = Math.max(0, 1 - (elapsed - 320) / 720);
          shakeX = Math.round(Math.sin(elapsed * 0.09) * 3.5 * decay);
          shakeY = Math.round(Math.cos(elapsed * 0.13) * 2.5 * decay);
        }

        ctx.save();
        ctx.translate(shakeX * 2, shakeY * 2);
        drawSceneImageBackdrop(ctx, 'ascension_altar', 'night', season, ceremonyTick);

        // Atmosphere wash
        if (isDemonicCeremony) {
          const baseAlpha = ceremony.phase === 'lightning' ? 0.38 : 0.24;
          ctx.fillStyle = `rgba(34, 4, 18, ${baseAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        } else if (ceremony.phase === 'lightning') {
          ctx.fillStyle = 'rgba(10, 12, 34, 0.28)';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        }

        // Glowing sacred Dao / Demonic formation on altar floor
        const runePulse = 0.34 + Math.sin(ceremonyTick * 0.18) * 0.12;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const altarGlow = ctx.createRadialGradient(320, 254, 12, 320, 254, 118);
        altarGlow.addColorStop(
          0,
          isDemonicCeremony
            ? `rgba(244, 63, 94, ${(runePulse + 0.25).toFixed(3)})`
            : ceremony.phase === 'ascend'
              ? `rgba(255, 224, 125, ${(runePulse + 0.28).toFixed(3)})`
              : `rgba(92, 232, 255, ${(runePulse + 0.22).toFixed(3)})`
        );
        altarGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = altarGlow;
        ctx.beginPath();
        ctx.ellipse(320, 254, 118, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        let charX = 160;
        let charFeetY = 128;
        let charPose: CharacterPose = 'meditate';
        let charAnimFrame = 0;

        if (ceremony.phase === 'walk') {
          const walkProgress = Math.min(1, elapsed / 1380);
          charX = 54 + (160 - 54) * walkProgress;
          charPose = walkProgress >= 0.97 ? 'meditate' : 'walk';
          charAnimFrame = Math.floor(elapsed / 120) % 4;
        } else if (ceremony.phase === 'ascend') {
          if (ceremony.success !== false) {
            const lift = Math.min(8, (elapsed / 900) * 8);
            charFeetY = 128 - lift;
            charPose = elapsed > 950 ? 'idle' : 'meditate';
          } else {
            charX = 160 + (elapsed < 450 ? Math.sin(elapsed * 0.1) * 2.5 : 0);
            charFeetY = 129;
            charPose = 'idle';
          }
        }

        // BACK PASS: Swirling Breakthrough Qi Vortex behind cultivator
        if (ceremony.phase !== 'walk' && ceremony.success !== false) {
          drawBreakthroughAscensionAura(
            ctx,
            charX * 2,
            charFeetY * 2,
            HERO_SCALE,
            ceremonyTick,
            ceremony.phase,
            isDemonicCeremony,
            'back'
          );
        }

        // Draw cultivator in center of altar
        drawPixelCharacter(
          ctx,
          buildDrawOptionsFromGameState(st, charX * 2, charFeetY * 2, {
            scale: HERO_SCALE,
            pose: charPose,
            animFrame: charAnimFrame,
            facing: 'right',
            tick: ceremonyTick,
            showGroundShadow: charPose !== 'meditate' || ceremony.phase === 'walk',
            showQiAura: true,
            showSpecialEffects: true,
          })
        );

        // FRONT PASS: Breakthrough Qi Vortex & Realistic Branching Tribulation Lightning
        if (ceremony.phase !== 'walk' && ceremony.success !== false) {
          drawBreakthroughAscensionAura(
            ctx,
            charX * 2,
            charFeetY * 2,
            HERO_SCALE,
            ceremonyTick,
            ceremony.phase,
            isDemonicCeremony,
            'front'
          );
        }

        // Ascension Pillar / Lightning flash accents
        if (ceremony.phase === 'lightning') {
          if (!isDemonicCeremony) {
            const lFrame = Math.min(7, Math.floor((elapsed / 1220) * 8));
            drawCeremonyEffectSheetFrame(ctx, TRIBULATION_LIGHTNING_SPRITE_SRC, lFrame, 160, 133, 150, 0.92, 0.72);
          }
          if (elapsed >= 440 && elapsed <= 640) {
            const flashAlpha = (1 - Math.abs(elapsed - 540) / 100) * 0.36;
            if (flashAlpha > 0) {
              ctx.fillStyle = isDemonicCeremony
                ? `rgba(225, 29, 72, ${flashAlpha.toFixed(3)})`
                : `rgba(225, 250, 255, ${flashAlpha.toFixed(3)})`;
              ctx.fillRect(0, 0, WORLD_W, WORLD_H);
            }
          }
        } else if (ceremony.phase === 'ascend' && ceremony.success !== false) {
          if (isDemonicCeremony) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const pillarGrad = ctx.createLinearGradient(256, 0, 384, 0);
            pillarGrad.addColorStop(0, 'rgba(88, 28, 135, 0)');
            pillarGrad.addColorStop(0.5, 'rgba(225, 29, 72, 0.45)');
            pillarGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');
            ctx.fillStyle = pillarGrad;
            ctx.fillRect(256, 0, 128, 270);
            ctx.restore();
          } else {
            const aFrame = Math.min(7, Math.floor((elapsed / 1380) * 8));
            drawCeremonyEffectSheetFrame(ctx, ASCENSION_PILLAR_SPRITE_SRC, aFrame, 160, 136, 154, 0.92, 0.78);
          }
        }

        drawRealisticForegroundAtmosphere(ctx, 'ascension_altar', 'night', seasonId, ceremonyTick);
        ctx.restore();

        // Top ceremony status banner
        const phaseStatus = isDemonicCeremony
          ? ceremony.phase === 'walk'
            ? 'กำลังก้าวเข้าสู่แท่นศิลาปลุกไอมาร...'
            : ceremony.phase === 'charge'
              ? 'ดูดซับไอมารอเวจีหลอมรวมเข้าสู่จุดตันเถียน...'
              : ceremony.phase === 'lightning'
                ? 'สายฟ้าโลหิตและทัณฑ์มารฟาดลงกลางแท่นพิธี!'
                : ceremony.success !== false
                  ? `ทะลวงขั้นด้วยไอมารสำเร็จ! เลื่อนสู่ ${ceremony.toRealm}`
                  : 'ไอมารคลุ้มคลั่งตีกลับระหว่างทะลวงขั้น...'
          : ceremony.phase === 'walk'
            ? 'กำลังเดินเข้าสู่แท่นศิลาทะลวงขั้น...'
            : ceremony.phase === 'charge'
              ? 'รวบรวมปราณฟ้าดินเข้าสู่จุดตันเถียน...'
              : ceremony.phase === 'lightning'
                ? 'อัสนีบาตสวรรค์ฟาดลงกลางแท่นพิธี!'
                : ceremony.success !== false
                  ? `ทะลวงขั้นสำเร็จ! เลื่อนสู่ ${ceremony.toRealm}`
                  : 'ปราณต้านกลับระหว่างทะลวงขั้น...';

        ctx.save();
        ctx.scale(2, 2);
        ctx.fillStyle = isDemonicCeremony ? 'rgba(28, 6, 16, 0.88)' : 'rgba(14, 18, 28, 0.84)';
        ctx.fillRect(24, 8, W - 48, 24);
        ctx.strokeStyle = isDemonicCeremony
          ? ceremony.phase === 'lightning'
            ? '#F43F5E'
            : '#C084FC'
          : ceremony.phase === 'lightning'
            ? '#7EF9FF'
            : ceremony.phase === 'ascend' && ceremony.success === false
              ? '#FB7185'
              : '#E5B85C';
        ctx.lineWidth = 1;
        ctx.strokeRect(24.5, 8.5, W - 49, 23);

        ctx.fillStyle = isDemonicCeremony ? '#FDA4AF' : '#FFE07D';
        ctx.font = 'bold 8px sans-serif';
        ctx.fillText(
          `${isDemonicCeremony ? 'แท่นพิธีไอมาร' : 'แท่นพิธีทะลวงขั้น'}: ${ceremony.fromRealm} → ${ceremony.toRealm}`,
          30,
          18
        );
        ctx.fillStyle = isDemonicCeremony ? '#FCE7F3' : '#E6F4F1';
        ctx.font = '8px sans-serif';
        ctx.fillText(phaseStatus, 30, 28);
        ctx.restore();

        animId = requestAnimationFrame(render);
        return;
      }

      // ============================================================
      // MODE A: ACTIVE TRAVEL SCENE (Realistic Scrolling Panorama + Pet Riding!)
      // ============================================================
      if (st.travelState && !st.pendingEvent && st.activeSceneOverride !== 'meadow') {
        const travel = st.travelState;
        const activePetId = st.activePetId ?? null;
        const activePetMeta = getSpiritPetById(activePetId);
        const travelMode = !isCultivator
          ? 'walk'
          : st.realmIndex >= SWORD_FLIGHT_REALM_INDEX
            ? 'sword_flight'
            : st.realmIndex >= QINGGONG_REALM_INDEX
              ? 'qinggong'
              : 'walk';
        const isRidingPetFlight = Boolean(activePetId) && (travelMode === 'sword_flight' || travelMode === 'qinggong');

        drawRealisticTravelBackdrop(ctx, isRidingPetFlight ? 'sword_flight' : travelMode, timeOfDay, tick);

        if (isRidingPetFlight && activePetId) {
          // Player rides directly atop their soaring Dragon or Phoenix instead of a flying sword!
          const mountX = 158 * 2;
          const mountY = (114 + Math.sin(tick * 0.08) * 4.5) * 2;
          const mountScale = 2.05;
          const riderOffset = getPetMountRiderOffset(activePetId, tick, mountScale, 'right');

          drawSpiritPet(ctx, {
            petId: activePetId,
            centerX: mountX,
            feetY: mountY,
            scale: mountScale,
            facing: 'right',
            pose: 'mount_fly',
            tick,
            layer: 'back',
            showGroundShadow: false,
          });

          const phys = stepActorSpringBody(playerSpring, 158, 114, 'idle', tick, {
            windStrength: 1.65,
            isAirborne: true,
            facing: 'right',
          });
          drawPixelCharacter(
            ctx,
            buildDrawOptionsFromGameState(st, mountX + riderOffset.dx, mountY + riderOffset.dy, {
              scale: HERO_SCALE * 0.94,
              pose: 'idle',
              facing: 'right',
              tick,
              showGroundShadow: false,
              physics: {
                ...phys,
                offsetX: 0,
                offsetY: 0,
                tiltRad: riderOffset.tiltRad + 0.04,
                windSway: Math.max(0.75, phys.windSway),
              },
            })
          );

          drawSpiritPet(ctx, {
            petId: activePetId,
            centerX: mountX,
            feetY: mountY,
            scale: mountScale,
            facing: 'right',
            pose: 'mount_fly',
            tick,
            layer: 'front',
            showGroundShadow: false,
          });
        } else if (travelMode === 'sword_flight') {
          const targetY = 104 + Math.sin(tick * 0.08) * 5;
          const phys = stepActorSpringBody(playerSpring, 158, targetY, 'sword_flight', tick, {
            windStrength: 1.5,
            isAirborne: true,
            facing: 'right',
          });
          drawPixelCharacter(
            ctx,
            buildDrawOptionsFromGameState(st, 158 * 2, targetY * 2, {
              scale: TRAVEL_FLY_SCALE,
              pose: 'sword_flight',
              facing: 'right',
              flyMode: 'directional',
              tick,
              showGroundShadow: false,
              physics: phys,
            })
          );
        } else if (travelMode === 'qinggong') {
          const leap = Math.abs(Math.sin(tick * 0.14));
          const jumpY = leap * 24;
          const phys = stepActorSpringBody(playerSpring, 160, 136 - jumpY, 'qinggong', tick, {
            windStrength: 1.35,
            isAirborne: leap > 0.15,
            facing: 'right',
          });
          drawPixelCharacter(
            ctx,
            buildDrawOptionsFromGameState(st, 160 * 2, (136 - jumpY) * 2, {
              scale: TRAVEL_FLY_SCALE,
              pose: 'qinggong',
              animFrame: leap > 0.35 ? 1 : 0,
              facing: 'right',
              flyMode: 'directional',
              tick,
              showGroundShadow: false,
              physics: phys,
            })
          );
        } else {
          if (activePetId) {
            drawSpiritPet(ctx, {
              petId: activePetId,
              centerX: 112 * 2,
              feetY: 142 * 2,
              scale: 1.55,
              facing: 'right',
              pose: 'walk',
              tick,
              showGroundShadow: true,
            });
          }
          const phys = stepActorSpringBody(playerSpring, 160, 142, 'walk', tick, {
            windStrength: 1.0,
            isAirborne: false,
            facing: 'right',
          });
          drawPixelCharacter(
            ctx,
            buildDrawOptionsFromGameState(st, 160 * 2, 142 * 2, {
              scale: HERO_SCALE,
              pose: 'walk',
              animFrame: Math.floor((tick / 7) % 4),
              facing: 'right',
              tick,
              physics: phys,
            })
          );
        }

        drawRealisticForegroundAtmosphere(ctx, 'valley', timeOfDay, seasonId, tick);

        // Travel Mode Banner & Progress Bar
        ctx.save();
        ctx.scale(2, 2);
        const modeLabel =
          isRidingPetFlight && activePetMeta
            ? activePetMeta.mountLabel
            : travelMode === 'sword_flight'
              ? 'เหาะเหินดุจเซียน'
              : travelMode === 'qinggong'
                ? 'วิชาตัวเบา'
                : 'เดินเท้า';

        ctx.fillStyle = 'rgba(14, 22, 19, 0.82)';
        ctx.fillRect(28, 10, W - 56, 28);
        ctx.strokeStyle = '#D9B15F';
        ctx.lineWidth = 1;
        ctx.strokeRect(28.5, 10.5, W - 57, 27);

        ctx.fillStyle = '#F4EFE6';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(`กำลังเดินทาง: ${travel.purpose}`, 36, 22);

        ctx.fillStyle = '#FFE07D';
        ctx.font = '8px sans-serif';
        ctx.fillText(`${modeLabel} · ${travel.progress}%`, W - 134, 22);

        ctx.fillStyle = '#2D3833';
        ctx.fillRect(36, 27, W - 72, 6);
        ctx.fillStyle = isRidingPetFlight || travelMode === 'sword_flight' ? '#FFE07D' : '#5CE0B2';
        ctx.fillRect(36, 27, Math.floor(((W - 72) * travel.progress) / 100), 6);
        ctx.restore();

        animId = requestAnimationFrame(render);
        return;
      }

      // ============================================================
      // MODE B: QUEST / EXPEDITION OVERRIDE SCENES (Cave / Auction / Ruins / Exam / Throne)
      // ============================================================
      if (st.activeSceneOverride && st.activeSceneOverride !== 'meadow') {
        const overrideKey =
          st.activeSceneOverride === 'exam_hall'
            ? 'exam'
            : st.activeSceneOverride === 'throne_hall'
              ? 'throne_hall'
              : st.activeSceneOverride === 'cave'
                ? 'cave'
                : st.activeSceneOverride === 'auction'
                  ? 'auction'
                  : st.locationId === 'crimson_abyss'
                    ? 'abyss'
                    : 'ruins';

        drawSceneImageBackdrop(ctx, overrideKey, timeOfDay, season, tick);

        if (st.activeSceneOverride === 'throne_hall') {
          const fatherActive =
            st.royalSuccession?.isRoyal &&
            (st.royalSuccession.fatherStatus === 'reigning' ||
              st.royalSuccession.fatherStatus === 'ill');
          if (fatherActive) {
            const fatherAge = st.royalSuccession?.fatherAge ?? 48;
            const fatherAging = st.royalSuccession?.fatherStatus === 'ill' || fatherAge >= 55;
            drawPixelCharacter(ctx, {
              centerX: 160 * 2,
              feetY: 96 * 2,
              scale: EMPEROR_SCALE,
              facing: 'right',
              pose: 'idle',
              tick,
              appearance: {
                gender: 'male',
                hairFrontId: 'front_parted',
                hairBackId: 'back_topknot',
                headgearId: 'royal_crown',
                hairColor: fatherAging ? '#DCE4EF' : '#374151',
                skinColor: '#F6D5B8',
                faceShape: 'sharp',
                eyeShape: 'sharp',
                eyeColor: '#D99B16',
                outfitId: 'royal',
                outfitPrimaryColor: '#E8A824',
                outfitSecondaryColor: '#FFF3B0',
                autoOutfit: false,
                adultEyeIndex: 3,
                adultBrowIndex: fatherAging ? 4 : 0,
                adultMouthIndex: 3,
                adultHairIndex: fatherAging ? 4 : 1,
              },
              ageStage: fatherAging ? 'elderly' : 'middle_aged',
              visualAge: fatherAge,
              forceWhiteHair: fatherAging,
              royalRole: 'emperor',
              showGroundShadow: false,
              showQiAura: false,
              seed: 99,
            });
          }
        }

        // Auctioneer NPC on stage in Auction Hall!
        if (st.activeSceneOverride === 'auction') {
          drawPixelCharacter(ctx, {
            centerX: 222 * 2,
            feetY: 138 * 2,
            scale: NPC_SCALE,
            facing: 'left',
            pose: 'idle',
            tick,
            appearance: {
              gender: 'male',
              hairBackId: 'back_topknot',
              headgearId: 'guan',
              hairColor: '#1C1E26',
              outfitId: 'merchant',
              outfitPrimaryColor: '#8F2D2D',
              outfitSecondaryColor: '#F7D774',
              autoOutfit: false,
              adultEyeIndex: 3,
              adultBrowIndex: 0,
              adultMouthIndex: 1,
              adultHairIndex: 1,
            },
            ageStage: 'middle_aged',
            visualAge: 46,
            isCultivator: false,
            showGroundShadow: true,
            showQiAura: false,
            seed: 404,
          });
        }

        const overridePlayerFeetY =
          st.activeSceneOverride === 'throne_hall'
            ? 142
            : st.activeSceneOverride === 'auction'
              ? 146
              : 144;
        const overridePose: CharacterPose =
          st.activeSceneOverride === 'auction' || st.activeSceneOverride === 'exam_hall'
            ? 'idle'
            : isCultivator
              ? 'sword'
              : 'idle';
        const phys = stepActorSpringBody(playerSpring, 158, overridePlayerFeetY, overridePose, tick, {
          windStrength: 0.7,
          facing: 'right',
        });

        if (st.activePetId) {
          drawSpiritPet(ctx, {
            petId: st.activePetId,
            centerX: 112 * 2,
            feetY: overridePlayerFeetY * 2,
            scale: 1.5,
            facing: 'right',
            pose: overridePose === 'sword' ? 'fly' : 'stand',
            tick,
            showGroundShadow: overridePose !== 'sword',
          });
        }

        drawPixelCharacter(
          ctx,
          buildDrawOptionsFromGameState(st, 158 * 2, overridePlayerFeetY * 2, {
            scale: HERO_SCALE,
            pose: overridePose,
            animFrame: overridePose === 'sword' ? Math.floor((tick / 10) % 5) : 0,
            facing: 'right',
            tick,
            physics: phys,
          })
        );

        drawRealisticForegroundAtmosphere(ctx, overrideKey, timeOfDay, seasonId, tick);

        ctx.save();
        ctx.scale(2, 2);
        const overrideBanner =
          st.activeSceneOverride === 'cave'
            ? 'ฉากเควสต์: ถ้ำผลึกปราณหมอกคราม'
            : st.activeSceneOverride === 'auction'
              ? st.activeAuction?.title
                ? `หอประมูล: ${st.activeAuction.title}`
                : 'ฉากพิเศษ: หอประมูลดาราทอง'
              : st.activeSceneOverride === 'exam_hall'
                ? 'ฉากพิเศษ: หอสอบและศาลาบัณฑิต'
                : st.activeSceneOverride === 'throne_hall'
                  ? 'ฉากพิเศษ: ท้องพระโรงมังกรทอง'
                  : st.locationId === 'crimson_abyss'
                    ? 'ฉากพิเศษ: แท่นศิลาหุบเหวโลหิต'
                    : 'ฉากพิเศษ: โบราณสถานสำนักเซียน';

        ctx.fillStyle = 'rgba(14, 22, 19, 0.82)';
        ctx.fillRect(8, 8, 206, 15);
        ctx.strokeStyle = 'rgba(226, 180, 90, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(8.5, 8.5, 205, 14);
        ctx.fillStyle =
          st.activeSceneOverride === 'auction' ||
          st.activeSceneOverride === 'exam_hall' ||
          st.activeSceneOverride === 'throne_hall'
            ? '#FFE07D'
            : '#72F2EB';
        ctx.font = 'bold 8px sans-serif';
        ctx.fillText(overrideBanner, 13, 18.5);
        ctx.restore();

        animId = requestAnimationFrame(render);
        return;
      }

      // ============================================================
      // MODE C: NORMAL CULTIVATION SCENE (REALISTIC 2.5D + LIVE PHYSICS!)
      // ============================================================
      const forcePalaceScene = st.pendingEvent?.sceneVisual === 'palace';
      const isMeadowEvent = st.pendingEvent?.sceneVisual === 'meadow';
      const isMeadowOverride = st.activeSceneOverride === 'meadow';
      const isChoreMeadow =
        !st.activeSceneOverride &&
        st.lifestyleId === 'chore' &&
        st.originId === 'village_youth' &&
        st.ageYears >= 3;
      const showMeadowScene = !forcePalaceScene && (isMeadowEvent || isMeadowOverride || isChoreMeadow);
      const isClassroomStudy =
        !forcePalaceScene &&
        !showMeadowScene &&
        !st.activeSceneOverride &&
        st.lifestyleId === 'study' &&
        st.ageYears >= 3 &&
        (loc.canvasTheme === 'village' ||
          loc.canvasTheme === 'academy' ||
          loc.canvasTheme === 'capital' ||
          loc.canvasTheme === 'royal_chamber');
      const isVillageSocialMarket =
        !forcePalaceScene &&
        !showMeadowScene &&
        !isClassroomStudy &&
        !st.activeSceneOverride &&
        loc.canvasTheme === 'village' &&
        (st.lifestyleId === 'social' || st.lifestyleId === 'merchant');

      const isChildAtVillage =
        !forcePalaceScene &&
        !showMeadowScene &&
        !isClassroomStudy &&
        !isVillageSocialMarket &&
        !st.activeSceneOverride &&
        loc.canvasTheme === 'village' &&
        st.ageYears < 15;
      const isVillageYardChore =
        !forcePalaceScene &&
        !showMeadowScene &&
        !isClassroomStudy &&
        !st.activeSceneOverride &&
        loc.canvasTheme === 'village' &&
        st.lifestyleId === 'chore' &&
        st.originId !== 'village_youth' &&
        st.ageYears >= 15;

      let activeThemeKey = forcePalaceScene
        ? 'palace'
        : showMeadowScene
          ? 'meadow'
          : isClassroomStudy
            ? 'classroom'
            : isVillageSocialMarket
              ? 'village'
              : isVillageYardChore
                ? 'village_yard'
                : loc.canvasTheme;

      interface AutoChildPlan {
        scene: 'village_room' | 'village_yard' | 'royal_chamber';
        x: number;
        feetY: number;
        pose: CharacterPose;
        facing: 'left' | 'right';
        scale: number;
      }
      let autoChildPlan: AutoChildPlan | null = null;
      if (isChildAtVillage) {
        if (st.ageYears <= 2) {
          const t = ((ambientTick % 960) + 960) % 960;
          if (t < 360) {
            autoChildPlan = { scene: 'village_room', x: 64, feetY: 94, pose: 'sleep', facing: 'right', scale: HERO_SCALE };
          } else if (t < 450) {
            autoChildPlan = { scene: 'village_room', x: 108, feetY: 132, pose: 'idle', facing: 'right', scale: HERO_SCALE };
          } else if (t < 610) {
            const p = (t - 450) / 160;
            autoChildPlan = { scene: 'village_room', x: 108 + p * 82, feetY: 132 + p * 6, pose: 'walk', facing: 'right', scale: HERO_SCALE };
          } else if (t < 770) {
            const p = (t - 610) / 160;
            autoChildPlan = { scene: 'village_room', x: 190 - p * 82, feetY: 138 - p * 6, pose: 'walk', facing: 'left', scale: HERO_SCALE };
          } else {
            autoChildPlan = { scene: 'village_room', x: 64, feetY: 94, pose: 'sleep', facing: 'right', scale: HERO_SCALE };
          }
        } else {
          const t = ((ambientTick % 1200) + 1200) % 1200;
          if (t < 200) {
            autoChildPlan = { scene: 'village_room', x: 64, feetY: 94, pose: 'sleep', facing: 'right', scale: HERO_SCALE };
          } else if (t < 255) {
            autoChildPlan = { scene: 'village_room', x: 108, feetY: 132, pose: 'idle', facing: 'right', scale: HERO_SCALE };
          } else if (t < 420) {
            const p = (t - 255) / 165;
            autoChildPlan = { scene: 'village_room', x: 108 + p * 150, feetY: 132 + p * 6, pose: 'walk', facing: 'right', scale: HERO_SCALE };
          } else if (t < 580) {
            const p = (t - 420) / 160;
            autoChildPlan = { scene: 'village_yard', x: 82 + p * 124, feetY: 132 + p * 10, pose: 'walk', facing: 'right', scale: HERO_SCALE };
          } else if (t < 690) {
            autoChildPlan = { scene: 'village_yard', x: 206, feetY: 142, pose: 'idle', facing: 'left', scale: HERO_SCALE };
          } else if (t < 870) {
            const p = (t - 690) / 180;
            autoChildPlan = { scene: 'village_yard', x: 206 - p * 124, feetY: 142 - p * 10, pose: 'walk', facing: 'left', scale: HERO_SCALE };
          } else if (t < 1035) {
            const p = (t - 870) / 165;
            autoChildPlan = { scene: 'village_room', x: 258 - p * 150, feetY: 138 - p * 6, pose: 'walk', facing: 'left', scale: HERO_SCALE };
          } else {
            autoChildPlan = { scene: 'village_room', x: 64, feetY: 94, pose: 'sleep', facing: 'right', scale: HERO_SCALE };
          }
        }
        activeThemeKey = autoChildPlan.scene;
      } else if (
        activeThemeKey === 'royal_chamber' &&
        st.ageYears <= 8 &&
        !st.pendingEvent &&
        !isCultivator
      ) {
        const t = ((ambientTick % 900) + 900) % 900;
        if (t < 280) {
          autoChildPlan = { scene: 'royal_chamber', x: 160, feetY: 136, pose: 'sleep', facing: 'right', scale: HERO_SCALE };
        } else if (t < 580) {
          autoChildPlan = { scene: 'royal_chamber', x: 160, feetY: 136, pose: 'meditate', facing: 'right', scale: HERO_SCALE };
        } else if (t < 740) {
          const p = (t - 580) / 160;
          autoChildPlan = { scene: 'royal_chamber', x: 160 + Math.sin(p * Math.PI) * 32, feetY: 138, pose: 'walk', facing: p < 0.5 ? 'right' : 'left', scale: HERO_SCALE };
        } else {
          autoChildPlan = { scene: 'royal_chamber', x: 160, feetY: 136, pose: 'meditate', facing: 'right', scale: HERO_SCALE };
        }
      }

      const isIndoorScene =
        activeThemeKey === 'royal_chamber' ||
        activeThemeKey === 'village_room' ||
        activeThemeKey === 'classroom';
      const sceneAnchor = getSceneAnchor(activeThemeKey, forcePalaceScene);
      const sceneAnimTick =
        showMeadowScene || isChildAtVillage || Boolean(autoChildPlan) ? ambientTick : tick;

      // 1. REALISTIC PAINTED 2.5D SCENE BACKDROP (Zero blocky 160x80 pixel rectangles!)
      drawSceneImageBackdrop(ctx, activeThemeKey, timeOfDay, season, sceneAnimTick);

      // Grazing water buffalo in meadow countryside scenes
      if (activeThemeKey === 'meadow') {
        drawGrazingWaterBuffalo(ctx, sceneAnimTick, 492, 274, 118, true);
      }

      // Smooth painted bronze Alchemy Cauldron when lifestyle === 'alchemy'
      if (!isMeadowEvent && st.lifestyleId === 'alchemy') {
        const cx = (sceneAnchor.playerX + 44) * 2;
        const cy = sceneAnchor.feetY * 2 - 22;
        ctx.save();
        // Ground shadow
        ctx.fillStyle = 'rgba(16, 20, 18, 0.35)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 24, 24, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Hearth fire glow
        ctx.globalCompositeOperation = 'lighter';
        const fireG = ctx.createRadialGradient(cx, cy + 20, 2, cx, cy + 20, 20);
        fireG.addColorStop(0, 'rgba(255, 226, 120, 0.9)');
        fireG.addColorStop(0.5, 'rgba(249, 115, 22, 0.65)');
        fireG.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = fireG;
        ctx.beginPath();
        ctx.arc(cx, cy + 20, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        // Bronze tripod cauldron body
        const potGrad = ctx.createLinearGradient(cx - 18, cy, cx + 18, cy + 16);
        potGrad.addColorStop(0, '#9E7F52');
        potGrad.addColorStop(0.5, '#6C5535');
        potGrad.addColorStop(1, '#44341F');
        ctx.fillStyle = potGrad;
        ctx.strokeStyle = '#2B1F14';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 8, 18, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Rim
        ctx.fillStyle = '#B8965E';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 4, 15, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Rising jade elixir steam wisps
        ctx.globalCompositeOperation = 'lighter';
        for (let s = 0; s < 4; s++) {
          const prog = ((tick * 0.02 + s * 0.25) % 1);
          const sx = cx + Math.sin(tick * 0.09 + s * 2) * (5 + prog * 6);
          const sy = cy - 8 - prog * 36;
          const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, 6 + prog * 5);
          sg.addColorStop(0, `rgba(110, 245, 202, ${(Math.sin(prog * Math.PI) * 0.55).toFixed(3)})`);
          sg.addColorStop(1, 'rgba(110, 245, 202, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 6 + prog * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Player Target Position, Pose & Spring-Damper Physics
      const isDemonicMed = isCultivator && st.lifestyleId === 'demonic_cultivation';
      const isMeditating = !isMeadowEvent && isCultivator && (st.lifestyleId === 'meditate' || isDemonicMed);
      const isSword = !isMeadowEvent && isCultivator && st.lifestyleId === 'sword';
      const walkClock = sceneAnimTick;
      const isChildStage = ageStage === 'infant' || ageStage === 'child';
      const isWalking =
        !isMeadowEvent &&
        !isMeditating &&
        !isSword &&
        (st.lifestyleId === 'social' ||
          st.lifestyleId === 'hunt' ||
          st.lifestyleId === 'chore' ||
          st.lifestyleId === 'merchant' ||
          (isChildStage && ((walkClock % 180) + 180) % 180 < 90));
      const walkWaveSpeed = isChildStage ? 0.028 : 0.036;
      const walkOffset = isWalking
        ? Math.sin(walkClock * walkWaveSpeed) * (isChildStage ? 6.5 : 16)
        : 0;
      const walkFacing: 'left' | 'right' = isMeadowEvent
        ? 'right'
        : isWalking && Math.cos(walkClock * walkWaveSpeed) < 0
          ? 'left'
          : 'right';
      const walkFrame = isWalking ? Math.floor((((walkClock % 60) + 60) % 60) / 15) : 0;
      const swordFrame = isSword ? Math.floor((walkClock / 8) % 5) : 0;
      const defaultPose: CharacterPose = isMeditating
        ? 'meditate'
        : isSword
          ? 'sword'
          : isWalking
            ? 'walk'
            : 'idle';

      const targetPlayerX = autoChildPlan ? autoChildPlan.x : sceneAnchor.playerX + walkOffset;
      const targetPlayerFeetY = autoChildPlan
        ? autoChildPlan.feetY
        : isMeditating
          ? sceneAnchor.feetY + 1
          : sceneAnchor.feetY;
      const pose: CharacterPose = autoChildPlan ? autoChildPlan.pose : defaultPose;
      const finalFacing: 'left' | 'right' = autoChildPlan ? autoChildPlan.facing : walkFacing;
      const heroScale = autoChildPlan ? autoChildPlan.scale : HERO_SCALE;

      const playerPhys = stepActorSpringBody(
        playerSpring,
        targetPlayerX,
        targetPlayerFeetY,
        pose,
        sceneAnimTick,
        {
          windStrength: isIndoorScene ? 0.35 : windStrength,
          facing: finalFacing,
          seed: 7,
        }
      );

      // 3. Local NPC with Autonomous Living Physics & 6 Age Stages!
      const localNpc =
        st.npcs.find((n) => n.met && n.locationId === st.locationId) ||
        st.npcs.find((n) => n.locationId === st.locationId);

      if (isMeadowEvent) {
        const evtId = st.pendingEvent?.eventId || '';
        const isScholarEvt = evtId === 'evt_meadow_lotus_scholar';
        const isHermitEvt = evtId === 'evt_meadow_lotus_hermit_encounter';
        const isHerdboyEvt = evtId === 'evt_meadow_buffalo_herdboy';
        drawPixelCharacter(ctx, {
          centerX: sceneAnchor.npcX * 2,
          feetY: sceneAnchor.npcFeetY * 2,
          scale: NPC_SCALE,
          facing: 'left',
          pose: 'idle',
          tick: sceneAnimTick,
          appearance: {
            gender: 'male',
            hairFrontId: isScholarEvt ? 'front_parted' : 'front_bangs',
            hairBackId: isHermitEvt ? 'back_topknot' : 'back_short',
            headgearId: isScholarEvt ? 'guan' : isHermitEvt ? 'none' : 'straw_hat',
            hairColor: isHermitEvt ? '#D1D5DB' : '#262B44',
            skinColor: '#F6CFAF',
            faceShape: isScholarEvt ? 'sharp' : 'round',
            eyeShape: 'gentle',
            eyeColor: '#242942',
            outfitId: isScholarEvt ? 'scholar' : isHermitEvt ? 'noble_elder' : 'peasant',
            outfitPrimaryColor: isScholarEvt ? '#2A72C4' : isHermitEvt ? '#3D8C78' : '#A67C46',
            outfitSecondaryColor: '#FAF2DF',
            autoOutfit: false,
            adultEyeIndex: isHermitEvt ? 2 : 0,
            adultBrowIndex: isHermitEvt ? 4 : 0,
            adultMouthIndex: 1,
            adultHairIndex: isHermitEvt ? 4 : 1,
          },
          ageStage: isHerdboyEvt ? 'youth' : isHermitEvt ? 'elderly' : 'middle_aged',
          visualAge: isHerdboyEvt ? 12 : isHermitEvt ? 64 : 40,
          forceWhiteHair: isHermitEvt,
          isCultivator: isHermitEvt,
          realmIndex: isHermitEvt ? 12 : 0,
          showGroundShadow: true,
          showQiAura: isHermitEvt,
          seed: 31,
        });
      } else if (activeThemeKey === 'classroom') {
        drawPixelCharacter(ctx, {
          centerX: 244 * 2,
          feetY: 134 * 2,
          scale: NPC_SCALE,
          facing: 'left',
          pose: 'idle',
          tick: sceneAnimTick,
          lifestyleId: 'study',
          appearance: {
            gender: 'male',
            hairFrontId: 'front_parted',
            hairBackId: 'back_topknot',
            headgearId: 'guan',
            hairColor: '#CBD5E1',
            skinColor: '#F6D1B4',
            faceShape: 'sharp',
            eyeShape: 'gentle',
            eyeColor: '#242942',
            outfitId: 'scholar',
            outfitPrimaryColor: '#24826D',
            outfitSecondaryColor: '#FAF3DF',
            autoOutfit: false,
            adultEyeIndex: 0,
            adultBrowIndex: 4,
            adultMouthIndex: 0,
            adultHairIndex: 4,
          },
          ageStage: 'elderly',
          visualAge: 58,
          forceWhiteHair: true,
          isCultivator: false,
          showGroundShadow: true,
          showQiAura: false,
          seed: 55,
        });
      } else if (localNpc && activeThemeKey !== 'village_room' && !autoChildPlan) {
        const npcSeed = hashSeed(localNpc.id + ':' + localNpc.name);
        if (!npcAuto || npcAuto.npcId !== localNpc.id) {
          npcAuto = createNpcAutonomousState(localNpc.id, sceneAnchor.npcX, sceneAnchor.npcFeetY, npcSeed);
        }
        const npcAge = localNpc.age || 22;
        const npcStage = getAgeStageForYears(npcAge);
        const npcOutfit = inferNpcSceneOutfit(localNpc, npcStage);
        const npcIsCultivator =
          !localNpc.realmName.includes('คนธรรมดา') &&
          (npcOutfit === 'cultivator' || npcOutfit === 'demonic' || localNpc.role === 'ผู้อาวุโส');
        const npcStep = stepNpcAutonomousPhysics(
          npcAuto,
          sceneAnchor.npcX,
          sceneAnchor.npcFeetY,
          targetPlayerX,
          sceneAnimTick,
          {
            canMeditate: npcIsCultivator,
            canTrainSword: npcOutfit === 'swordsman' || (npcIsCultivator && npcSeed % 2 === 0),
            patrolRadius: 26,
            windStrength: isIndoorScene ? 0.35 : windStrength,
          }
        );
        const npcGender = localNpc.gender || (localNpc.isSpouse ? 'female' : 'male');

        drawPixelCharacter(ctx, {
          centerX: npcStep.x * 2,
          feetY: npcStep.feetY * 2,
          scale: NPC_SCALE,
          facing: npcStep.facing,
          pose: npcStep.pose,
          animFrame: Math.floor((sceneAnimTick / 9) % 5),
          tick: sceneAnimTick,
          lifestyleId: npcOutfit === 'scholar' ? 'study' : undefined,
          appearance: {
            gender: npcGender,
            hairFrontId: npcGender === 'female' ? 'front_swept' : 'front_parted',
            hairBackId: npcGender === 'female' ? (npcStage === 'child' ? 'back_twin_buns' : 'back_long_flow') : 'back_topknot',
            headgearId:
              npcOutfit === 'official' && npcGender === 'male'
                ? 'official_hat'
                : npcOutfit === 'royal'
                  ? 'gold_circlet'
                  : npcGender === 'female'
                    ? 'hairpin'
                    : 'guan',
            hairColor: npcAge >= 55 ? '#DCE4EF' : localNpc.avatarHairColor,
            skinColor: '#FBD6B6',
            faceShape: npcGender === 'female' ? 'slender' : 'noble',
            eyeShape: npcGender === 'female' ? 'round' : 'gentle',
            eyeColor: '#242942',
            outfitId: npcOutfit,
            outfitPrimaryColor: localNpc.avatarRobeColor,
            outfitSecondaryColor: '#FAF2DF',
            autoOutfit: false,
            adultEyeIndex: npcOutfit === 'demonic' ? 4 : npcSeed % 6,
            adultBrowIndex: npcAge >= 55 ? 4 : npcSeed % 3,
            adultMouthIndex: localNpc.isRival ? 3 : localNpc.isSpouse ? 1 : npcSeed % 4,
            adultHairIndex: npcAge >= 55 ? 4 : npcOutfit === 'demonic' ? 2 : npcIsCultivator && npcSeed % 3 === 2 ? 3 : 1,
          },
          ageStage: npcStage,
          visualAge: npcAge,
          actualAge: npcAge,
          forceWhiteHair: npcAge >= 55,
          isCultivator: npcIsCultivator,
          cultivationPath: npcOutfit === 'demonic' ? 'demonic' : 'orthodox',
          realmIndex: npcIsCultivator ? (localNpc.role === 'ผู้อาวุโส' ? 16 : 6) : 0,
          showGroundShadow: true,
          showQiAura: npcIsCultivator && npcStep.pose === 'meditate',
          physics: npcStep.physics,
          seed: npcSeed,
        });
      }

      // 3b. Autonomous Living Spirit Pet (Stand / Walk Left-Right / Fly / Sleep!)
      let activePetStep: { x: number; feetY: number; pose: 'stand' | 'walk' | 'fly' | 'sleep' | 'mount_fly'; facing: 'left' | 'right' } | null = null;
      if (st.activePetId) {
        if (!petAuto || petAuto.petId !== st.activePetId) {
          petAuto = createSpiritPetAutonomousState(
            st.activePetId,
            Math.max(44, targetPlayerX - 42),
            sceneAnchor.feetY
          );
        }
        activePetStep = stepSpiritPetPhysics(
          petAuto,
          targetPlayerX,
          sceneAnchor.feetY,
          pose,
          sceneAnimTick,
          {
            isIndoor: isIndoorScene,
            isNight,
          }
        );
      } else {
        petAuto = null;
      }

      // Draw Spirit Pet BEHIND player if flying or standing further back
      if (st.activePetId && activePetStep && (activePetStep.pose === 'fly' || activePetStep.feetY <= targetPlayerFeetY)) {
        drawSpiritPet(ctx, {
          petId: st.activePetId,
          centerX: activePetStep.x * 2,
          feetY: activePetStep.feetY * 2,
          scale: 1.55,
          facing: activePetStep.facing,
          pose: activePetStep.pose,
          tick: sceneAnimTick,
          showGroundShadow: activePetStep.pose !== 'fly',
        });
      }

      // 4. Draw Player Character with Live Spring Physics, Unified Chibi Sprites & Realistic Immortal FX!
      drawPixelCharacter(
        ctx,
        buildDrawOptionsFromGameState(st, targetPlayerX * 2, targetPlayerFeetY * 2, {
          scale: heroScale,
          pose,
          animFrame: isSword ? swordFrame : walkFrame,
          facing: finalFacing,
          tick: sceneAnimTick,
          showGroundShadow: pose !== 'sleep',
          showQiAura: pose !== 'sleep' && isCultivator,
          showSpecialEffects: true,
          physics: playerPhys,
          seed: 7,
        })
      );

      // Draw Spirit Pet IN FRONT of player if walking/standing slightly closer to camera
      if (st.activePetId && activePetStep && activePetStep.pose !== 'fly' && activePetStep.feetY > targetPlayerFeetY) {
        drawSpiritPet(ctx, {
          petId: st.activePetId,
          centerX: activePetStep.x * 2,
          feetY: activePetStep.feetY * 2,
          scale: 1.55,
          facing: activePetStep.facing,
          pose: activePetStep.pose,
          tick: sceneAnimTick,
          showGroundShadow: true,
        });
      }

      // Realistic Crimson Lightning Title Aura if wearing "เทพมารสวรรค์"
      if (st.equippedTitleId === 'title_heavenly_demon_god' && pose !== 'sleep') {
        const arcTick = Math.floor(tick / 4);
        if (arcTick % 3 !== 2) {
          const px = (targetPlayerX + playerPhys.offsetX) * 2;
          const py = targetPlayerFeetY * 2;
          drawRealisticLightningBolt(
            ctx,
            px - 36,
            py - 102,
            px - 20,
            py - 12,
            arcTick + 2.1,
            'rgba(244, 63, 94, 0.72)',
            'rgba(255, 228, 230, 0.92)',
            1.4,
            9
          );
          drawRealisticLightningBolt(
            ctx,
            px + 34,
            py - 94,
            px + 18,
            py - 14,
            arcTick + 5.7,
            'rgba(244, 63, 94, 0.65)',
            'rgba(255, 228, 230, 0.90)',
            1.2,
            8
          );
        }
      }

      // 5. Realistic Foreground Atmosphere (Volumetric Sunbeams, Drifting Mist, Soft Vignette)
      drawRealisticForegroundAtmosphere(ctx, activeThemeKey, timeOfDay, seasonId, sceneAnimTick);

      // 6. Physics-Driven Seasonal Weather Particles (Outdoors Only)
      if (!isIndoorScene) {
        const particleKind =
          season === 'ใบไม้ผลิ'
            ? 'petal'
            : season === 'ฤดูร้อน'
              ? isNight
                ? 'firefly'
                : 'rain'
              : season === 'ใบไม้ร่วง'
                ? 'leaf'
                : 'snow';
        if (!pausedRef.current) {
          stepAmbientParticles(weatherPool, WORLD_W, WORLD_H, particleKind, tick, windStrength);
        }
        renderAmbientPhysicsParticles(ctx, weatherPool, season, isNight, tick);
      }

      // Floating soft "Zzz" bubbles while sleeping peacefully
      if (pose === 'sleep') {
        ctx.save();
        ctx.scale(2, 2);
        ctx.fillStyle = '#FFF7D6';
        ctx.font = 'bold 8px sans-serif';
        const zPhase = Math.floor(sceneAnimTick / 28) % 3;
        const drift = (sceneAnimTick % 56) * 0.14;
        ctx.fillText('z', Math.round(targetPlayerX - 10 + zPhase * 3), Math.round(targetPlayerFeetY - 22 - drift));
        if (zPhase >= 1) {
          ctx.fillText('Z', Math.round(targetPlayerX - 4 + zPhase * 2), Math.round(targetPlayerFeetY - 28 - drift));
        }
        ctx.restore();
      }

      // Sync sub-scene badge label
      let nextBadgeKey = '';
      let nextBadge: { text: string; tone: 'jade' | 'gold' } | null = null;
      if (showMeadowScene && (isMeadowOverride || isMeadowEvent)) {
        nextBadgeKey = 'meadow';
        nextBadge = { text: 'ฉากชนบท · ทุ่งนาและสระบัว', tone: 'jade' };
      } else if (activeThemeKey === 'village_room') {
        nextBadgeKey = 'village_room';
        nextBadge = { text: 'เรือนพัก · ห้องนอนบ้านชาวนา', tone: 'gold' };
      } else if (activeThemeKey === 'village_yard') {
        nextBadgeKey = 'village_yard';
        nextBadge = { text: 'ลานบ้าน · หน้ากระท่อมชาวนา', tone: 'jade' };
      } else if (activeThemeKey === 'classroom') {
        nextBadgeKey = 'classroom';
        nextBadge = { text: 'ห้องเรียน · สำนักศึกษาอักษรศาสตร์', tone: 'gold' };
      } else if (activeThemeKey === 'village') {
        nextBadgeKey = 'village';
        nextBadge = { text: 'หมู่บ้าน · ลานตลาดเมฆาอรุณ', tone: 'jade' };
      }
      if (lastBadgeKeyRef.current !== nextBadgeKey) {
        lastBadgeKeyRef.current = nextBadgeKey;
        setSubSceneBadge(nextBadge);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const currentLoc = getLocationById(gameState.locationId);
  const currentSeason = getSeasonForMonth(gameState.ageMonths);
  const currentTimeOfDay = getTimeOfDay(gameState.ageMonths, currentLoc.canvasTheme);
  const currentTimeLabel =
    currentTimeOfDay === 'dawn'
      ? 'อรุณรุ่ง'
      : currentTimeOfDay === 'day'
        ? 'ทิวา'
        : currentTimeOfDay === 'dusk'
          ? 'สนธยา'
          : 'ราตรี';
  const timeDotClass =
    currentTimeOfDay === 'dawn'
      ? 'bg-[#ffd08a]'
      : currentTimeOfDay === 'day'
        ? 'bg-[#fde047]'
        : currentTimeOfDay === 'dusk'
          ? 'bg-[#fb923c]'
          : 'bg-[#93c5fd]';
  const showOverlayPills = !breakthroughCeremony && !gameState.travelState;

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full h-full object-cover block"
        aria-label="ฉากจำลองชีวิตผู้ฝึกตน 2.5D"
      />
      {showOverlayPills && subSceneBadge && (
        <div
          className={`pointer-events-none absolute top-2 left-2 z-10 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] backdrop-blur-[2px] text-[10px] font-bold tracking-wide shadow-sm ${
            subSceneBadge.tone === 'gold'
              ? 'bg-[#0b1b16]/80 border border-[#e2b45a]/50 text-[#f7eccd]'
              : 'bg-[#0b1b16]/80 border border-[#6ee7b7]/40 text-[#c9f5e2]'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              subSceneBadge.tone === 'gold' ? 'bg-[#e2b45a]' : 'bg-[#6ee7b7]'
            }`}
          />
          <span>{subSceneBadge.text}</span>
        </div>
      )}
      {showOverlayPills && (
        <div className="pointer-events-none absolute bottom-2 right-2 z-10 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] bg-[#0b1b16]/78 border border-[#e2b45a]/35 text-[#f4efe2] text-[10px] font-semibold tracking-wide backdrop-blur-[2px] shadow-sm">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${timeDotClass}`} />
          <span>
            {currentSeason} · {currentTimeLabel}
          </span>
        </div>
      )}
    </div>
  );
};
