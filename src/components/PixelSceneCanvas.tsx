import React, { useEffect, useRef, useState } from 'react';
import {
  CULTIVATION_STAGES,
  IMMORTAL_REALM_INDEX,
  QINGGONG_REALM_INDEX,
  SWORD_FLIGHT_REALM_INDEX,
  getLocationById,
  getRealmVisualTier,
  getSeasonForMonth,
} from '../data/lore';
import { CharacterPose, GameState, Season } from '../types/game';
import {
  AgeStage,
  buildDrawOptionsFromGameState,
  drawPixelCharacter,
} from '../utils/pixelCharacterRenderer';
import {
  SceneSeasonId,
  drawAtmosphericLightingPass,
  drawLinelessSceneBackground,
  drawLinelessSceneForeground,
  drawLinelessTravelScene,
} from '../utils/pixelSceneRenderer';
import {
  ABYSS_BG_SRC,
  ACADEMY_BG_SRC,
  ASCENSION_ALTAR_BG_SRC,
  ASCENSION_PILLAR_SPRITE_SRC,
  BUFFALO_GRAZING_SPRITE_SRC,
  CAPITAL_BG_SRC,
  CLASSROOM_BG_SRC,
  MEADOW_POND_BG_SRC,
  PALACE_BG_SRC,
  ROYAL_CHAMBER_BG_SRC,
  SECT_BG_SRC,
  THRONE_HALL_BG_SRC,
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

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

interface QiMote {
  angle: number;
  radius: number;
  yOffset: number;
  speed: number;
  size: number;
}

// Logical 320x160 world grid rendered on a crisp 640x320 pixel canvas for 48x64 Modern Pixel RPG sprites
const W = 320;
const H = 160;
const CANVAS_W = 640;
const CANVAS_H = 320;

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

    // Clean trapped pure-white specks inside grass tufts & soften near-white fringe pixels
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

  // Subtle ground shadow under hooves on the grass bank
  ctx.save();
  ctx.fillStyle = 'rgba(20, 34, 22, 0.34)';
  ctx.beginPath();
  ctx.ellipse(centerX + (flipRight ? -4 : 4), feetY + 1, Math.round(drawW * 0.36), 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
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
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = false;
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

// Exact 1:1 pixel-grid lock: 2 logical px × 2.0 scale = 4×4 canvas px (matches 160×80 × 4 scenes!)
const HERO_SCALE = 2.0;
const TRAVEL_FLY_SCALE = 1.9;
const NPC_SCALE = 1.85;
const EMPEROR_SCALE = 1.45;

function toSeasonId(season: Season): SceneSeasonId {
  if (season === 'ฤดูร้อน') return 'summer';
  if (season === 'ใบไม้ร่วง') return 'autumn';
  if (season === 'ฤดูหนาว') return 'winter';
  return 'spring';
}

const SCENE_ANCHOR_CONFIG: Record<string, SceneAnchor> = {
  village: { playerX: 148, feetY: 142, npcX: 214, npcFeetY: 140 },
  village_room: { playerX: 152, feetY: 138, npcX: 216, npcFeetY: 138 },
  village_yard: { playerX: 156, feetY: 142, npcX: 222, npcFeetY: 140 },
  classroom: { playerX: 162, feetY: 140, npcX: 230, npcFeetY: 136 },
  meadow: { playerX: 148, feetY: 144, npcX: 196, npcFeetY: 142 },
  academy: { playerX: 148, feetY: 140, npcX: 212, npcFeetY: 136 },
  capital: { playerX: 156, feetY: 140, npcX: 218, npcFeetY: 140 },
  sect: { playerX: 158, feetY: 138, npcX: 214, npcFeetY: 134 },
  valley: { playerX: 162, feetY: 140, npcX: 214, npcFeetY: 140 },
  abyss: { playerX: 158, feetY: 138, npcX: 212, npcFeetY: 136 },
  palace: { playerX: 160, feetY: 142, npcX: 222, npcFeetY: 140 },
  royal_chamber: { playerX: 160, feetY: 140, npcX: 216, npcFeetY: 138 },
  forest: { playerX: 160, feetY: 140, npcX: 218, npcFeetY: 138 },
  eclipse: { playerX: 160, feetY: 138, npcX: 214, npcFeetY: 136 },
};

function getSceneAnchor(canvasTheme: string, forcePalace: boolean): SceneAnchor {
  if (forcePalace) return SCENE_ANCHOR_CONFIG.palace;
  return SCENE_ANCHOR_CONFIG[canvasTheme] || { playerX: 160, feetY: 140, npcX: 220, npcFeetY: 138 };
}

const SCENE_BACKDROP_CONFIG: Record<string, SceneBackdropConfig> = {
  village: {
    src: VILLAGE_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: true,
    nightAlpha: 0.42,
    glowSpots: [
      { x: 112, y: 92, r: 14, color: 'rgba(255, 132, 68, 0.34)', alwaysOn: true },
      { x: 146, y: 142, r: 14, color: 'rgba(255, 152, 72, 0.32)' },
      { x: 306, y: 150, r: 12, color: 'rgba(255, 198, 96, 0.28)' },
      { x: 402, y: 152, r: 14, color: 'rgba(255, 198, 96, 0.30)' },
      { x: 494, y: 150, r: 14, color: 'rgba(255, 198, 96, 0.30)' },
    ],
    incenseOrigin: { x: 422, y: 174 },
  },
  classroom: {
    src: CLASSROOM_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: false,
    nightAlpha: 0.32,
    glowSpots: [
      { x: 66, y: 50, r: 16, color: 'rgba(255, 198, 102, 0.28)', alwaysOn: true },
      { x: 224, y: 50, r: 16, color: 'rgba(255, 198, 102, 0.28)', alwaysOn: true },
      { x: 418, y: 50, r: 16, color: 'rgba(255, 198, 102, 0.28)', alwaysOn: true },
    ],
    incenseOrigin: { x: 309, y: 132 },
  },
  village_room: {
    src: VILLAGE_ROOM_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: false,
    nightAlpha: 0.34,
    glowSpots: [
      { x: 230, y: 198, r: 22, color: 'rgba(255, 134, 58, 0.28)', alwaysOn: true },
      { x: 356, y: 120, r: 28, color: 'rgba(255, 224, 150, 0.14)' },
    ],
    incenseOrigin: { x: 234, y: 162 },
  },
  village_yard: {
    src: VILLAGE_YARD_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: true,
    nightAlpha: 0.42,
    glowSpots: [
      { x: 118, y: 186, r: 16, color: 'rgba(255, 204, 114, 0.26)' },
      { x: 178, y: 174, r: 12, color: 'rgba(255, 204, 114, 0.22)' },
    ],
    waterAreas: [
      { x: 438, y: 224, w: 34, h: 12, color: 'rgba(216, 252, 255, 0.65)' },
    ],
  },
  academy: {
    src: ACADEMY_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: true,
    nightAlpha: 0.44,
    glowSpots: [
      { x: 134, y: 204, r: 12, color: 'rgba(255, 204, 110, 0.30)' },
      { x: 312, y: 224, r: 14, color: 'rgba(255, 204, 110, 0.32)' },
      { x: 416, y: 184, r: 12, color: 'rgba(255, 204, 110, 0.28)' },
      { x: 556, y: 274, r: 12, color: 'rgba(255, 204, 110, 0.28)' },
    ],
    waterAreas: [{ x: 365, y: 208, w: 142, h: 52, color: 'rgba(204, 248, 255, 0.55)' }],
  },
  capital: {
    src: CAPITAL_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: true,
    nightAlpha: 0.44,
    glowSpots: [
      { x: 224, y: 112, r: 13, color: 'rgba(255, 130, 82, 0.32)' },
      { x: 404, y: 108, r: 12, color: 'rgba(255, 130, 82, 0.32)' },
      { x: 536, y: 158, r: 15, color: 'rgba(255, 148, 86, 0.34)' },
      { x: 568, y: 158, r: 15, color: 'rgba(255, 148, 86, 0.34)' },
      { x: 512, y: 224, r: 14, color: 'rgba(255, 148, 86, 0.32)' },
      { x: 568, y: 274, r: 15, color: 'rgba(255, 148, 86, 0.34)' },
    ],
  },
  sect: {
    src: SECT_BG_SRC,
    cropYBias: 0.48,
    isOutdoor: true,
    nightAlpha: 0.38,
    glowSpots: [
      { x: 186, y: 74, r: 14, color: 'rgba(126, 248, 240, 0.22)', alwaysOn: true },
      { x: 254, y: 98, r: 14, color: 'rgba(126, 248, 240, 0.22)', alwaysOn: true },
      { x: 326, y: 76, r: 14, color: 'rgba(126, 248, 240, 0.22)', alwaysOn: true },
      { x: 382, y: 186, r: 13, color: 'rgba(126, 248, 240, 0.24)', alwaysOn: true },
    ],
    waterAreas: [{ x: 102, y: 224, w: 66, h: 78, color: 'rgba(240, 252, 255, 0.45)' }],
    incenseOrigin: { x: 427, y: 218 },
  },
  valley: {
    src: VALLEY_BG_SRC,
    cropYBias: 0.45,
    isOutdoor: true,
    nightAlpha: 0.38,
    glowSpots: [
      { x: 472, y: 244, r: 14, color: 'rgba(255, 214, 128, 0.32)', alwaysOn: true },
      { x: 112, y: 228, r: 14, color: 'rgba(120, 252, 224, 0.24)', alwaysOn: true },
      { x: 230, y: 266, r: 14, color: 'rgba(120, 252, 224, 0.24)', alwaysOn: true },
    ],
    waterAreas: [{ x: 158, y: 164, w: 152, h: 96, color: 'rgba(196, 255, 246, 0.58)' }],
    floatingEmbersColor: '#98FFE8',
  },
  abyss: {
    src: ABYSS_BG_SRC,
    cropYBias: 0.55,
    isOutdoor: false,
    nightAlpha: 0.26,
    glowSpots: [
      { x: 446, y: 66, r: 22, color: 'rgba(255, 72, 108, 0.26)', alwaysOn: true },
      { x: 108, y: 120, r: 16, color: 'rgba(255, 58, 92, 0.22)', alwaysOn: true },
      { x: 522, y: 132, r: 16, color: 'rgba(255, 58, 92, 0.22)', alwaysOn: true },
    ],
    floatingEmbersColor: '#FF5777',
  },
  palace: {
    src: PALACE_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: true,
    nightAlpha: 0.44,
    glowSpots: [
      { x: 154, y: 136, r: 15 },
      { x: 224, y: 149, r: 13 },
      { x: 268, y: 149, r: 13 },
      { x: 372, y: 149, r: 13 },
      { x: 416, y: 149, r: 13 },
      { x: 486, y: 136, r: 15 },
      { x: 212, y: 206, r: 11 },
      { x: 428, y: 206, r: 11 },
    ],
  },
  royal_chamber: {
    src: ROYAL_CHAMBER_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: false,
    nightAlpha: 0.34,
    glowSpots: [
      { x: 182, y: 88, r: 17 },
      { x: 254, y: 112, r: 13 },
      { x: 386, y: 112, r: 13 },
      { x: 458, y: 88, r: 17 },
      { x: 229, y: 132, r: 10 },
      { x: 411, y: 132, r: 10 },
    ],
  },
  throne_hall: {
    src: THRONE_HALL_BG_SRC,
    cropYBias: 0.5,
    isOutdoor: false,
    nightAlpha: 0.3,
    glowSpots: [
      { x: 182, y: 84, r: 18, color: 'rgba(255, 134, 72, 0.28)', alwaysOn: true },
      { x: 458, y: 84, r: 18, color: 'rgba(255, 134, 72, 0.28)', alwaysOn: true },
      { x: 253, y: 88, r: 16, color: 'rgba(255, 204, 108, 0.24)', alwaysOn: true },
      { x: 387, y: 88, r: 16, color: 'rgba(255, 204, 108, 0.24)', alwaysOn: true },
      { x: 207, y: 110, r: 11, color: 'rgba(255, 180, 90, 0.22)' },
      { x: 433, y: 110, r: 11, color: 'rgba(255, 180, 90, 0.22)' },
      { x: 118, y: 168, r: 10, color: 'rgba(255, 200, 110, 0.24)' },
      { x: 522, y: 168, r: 10, color: 'rgba(255, 200, 110, 0.24)' },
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
    glowSpots: [
      { x: 214, y: 125, r: 10, color: 'rgba(255, 204, 114, 0.28)' },
    ],
    waterAreas: [
      { x: 148, y: 196, w: 324, h: 52, color: 'rgba(225, 252, 255, 0.58)' },
    ],
  },
  ascension_altar: {
    src: ASCENSION_ALTAR_BG_SRC,
    cropYBias: 0.52,
    isOutdoor: true,
    nightAlpha: 0.14,
    glowSpots: [
      { x: 320, y: 244, r: 28, color: 'rgba(92, 232, 255, 0.24)', alwaysOn: true },
      { x: 320, y: 244, r: 16, color: 'rgba(255, 224, 128, 0.22)', alwaysOn: true },
      { x: 138, y: 222, r: 12, color: 'rgba(255, 198, 108, 0.18)', alwaysOn: true },
      { x: 502, y: 222, r: 12, color: 'rgba(255, 198, 108, 0.18)', alwaysOn: true },
    ],
    incenseOrigins: [
      { x: 138, y: 204 },
      { x: 502, y: 204 },
    ],
    floatingEmbersColor: '#98F5FF',
  },
};

function drawSceneImageBackdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  config: SceneBackdropConfig,
  timeOfDay: TimeOfDay,
  season: Season,
  tick: number
): void {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (iw <= 0 || ih <= 0) return;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Cover-crop cleanly to 2:1 (CANVAS_W x CANVAS_H) without stretching
  const targetRatio = CANVAS_W / CANVAS_H;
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

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, CANVAS_W, CANVAS_H);
  ctx.imageSmoothingEnabled = false;

  // Seasonal subtle grading on outdoor scenes
  if (config.isOutdoor) {
    if (season === 'ฤดูหนาว') {
      ctx.fillStyle = 'rgba(196, 224, 245, 0.13)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    } else if (season === 'ใบไม้ร่วง') {
      ctx.fillStyle = 'rgba(218, 134, 62, 0.10)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  // Time-of-day atmospheric tint
  if (timeOfDay === 'dawn') {
    ctx.fillStyle = config.isOutdoor ? 'rgba(255, 198, 152, 0.14)' : 'rgba(255, 206, 160, 0.09)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  } else if (timeOfDay === 'dusk') {
    ctx.fillStyle = config.isOutdoor ? 'rgba(232, 126, 82, 0.21)' : 'rgba(210, 120, 72, 0.14)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  } else if (timeOfDay === 'night') {
    ctx.fillStyle = `rgba(14, 22, 48, ${config.nightAlpha})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // Animated water shimmer pixels
  if (config.waterAreas) {
    for (let aIdx = 0; aIdx < config.waterAreas.length; aIdx++) {
      const area = config.waterAreas[aIdx];
      ctx.fillStyle = area.color;
      for (let i = 0; i < 6; i++) {
        const px = area.x + ((tick * (i % 2 === 0 ? 1 : 2) + i * 23 + aIdx * 17) % Math.max(8, area.w - 8));
        const py = area.y + ((i * 13 + aIdx * 9) % Math.max(4, area.h - 4));
        if (((tick >> 3) + i) % 3 !== 0) {
          ctx.fillRect(Math.floor(px), Math.floor(py), 6, 2);
        }
      }
    }
  }

  // Animated incense smoke wisps
  const incenseList =
    config.incenseOrigins ?? (config.incenseOrigin ? [config.incenseOrigin] : []);
  for (let oIdx = 0; oIdx < incenseList.length; oIdx++) {
    const origin = incenseList[oIdx];
    for (let s = 0; s < 4; s++) {
      const progress = ((tick * 0.55 + s * 11 + oIdx * 5) % 38) / 38;
      const sxPos = Math.round(origin.x + Math.sin(tick * 0.08 + s * 1.6 + oIdx) * 5);
      const syPos = Math.round(origin.y - progress * 38);
      const alpha = (1 - progress) * 0.52;
      ctx.fillStyle = `rgba(232, 244, 248, ${alpha.toFixed(3)})`;
      ctx.fillRect(sxPos, syPos, 4, 4);
    }
  }

  // Floating spirit / abyssal embers
  if (config.floatingEmbersColor) {
    ctx.fillStyle = config.floatingEmbersColor;
    for (let e = 0; e < 9; e++) {
      const ex = ((e * 73 + Math.round(Math.sin(tick * 0.04 + e) * 14)) % (CANVAS_W - 24)) + 12;
      const ey = CANVAS_H - (((tick * (0.4 + (e % 3) * 0.2) + e * 37) % (CANVAS_H - 36)) + 18);
      if ((tick >> 3) % 4 !== e % 4) {
        ctx.fillRect(Math.floor(ex), Math.floor(ey), 3, 3);
      }
    }
  }

  // Animated lantern & mystical crystal halos
  const isNightOrDusk = timeOfDay === 'night' || timeOfDay === 'dusk';
  const pulse = 0.2 + Math.sin(tick * 0.08) * 0.05;
  for (const spot of config.glowSpots) {
    if (!isNightOrDusk && !spot.alwaysOn) continue;
    ctx.fillStyle = spot.color || `rgba(255, 188, 92, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r + Math.sin(tick * 0.08) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

function getTimeOfDay(month: number, theme: string): TimeOfDay {
  if (theme === 'eclipse') return 'night';
  const mod = (month - 1) % 4;
  if (mod === 0) return 'dawn';
  if (mod === 1) return 'day';
  if (mod === 2) return 'dusk';
  return 'night';
}

function getSkyBandColors(theme: string, time: TimeOfDay, season: Season): [string, string, string, string] {
  if (theme === 'eclipse') {
    return ['#120F21', '#261C40', '#4A2B52', '#703D5E'];
  }
  if (theme === 'abyss') {
    return time === 'night'
      ? ['#14080E', '#2B0D18', '#4F1423', '#751D2B']
      : ['#240B14', '#46121F', '#751C29', '#A83236'];
  }
  if (time === 'night') {
    return theme === 'forest'
      ? ['#0F1326', '#1B223D', '#2A3152', '#3B4063']
      : ['#10182E', '#1A2848', '#293D63', '#3D557D'];
  }
  if (time === 'dawn') {
    return ['#465C82', '#7A7FA1', '#C49A9A', '#F0C7A8'];
  }
  if (time === 'dusk') {
    return ['#3B4370', '#7D5370', '#C96F5B', '#F0A868'];
  }
  if (season === 'ฤดูหนาว') {
    return ['#5E82A1', '#88AAC4', '#B9D1E0', '#DDEAF0'];
  }
  if (season === 'ใบไม้ร่วง') {
    return ['#5282AB', '#7DAAC7', '#BDD2D9', '#E6DFCE'];
  }
  if (theme === 'capital' || theme === 'palace' || theme === 'royal_chamber') {
    return ['#3B72A3', '#649AC7', '#9CC6E0', '#E5E2CF'];
  }
  if (theme === 'academy') {
    return ['#4B85A8', '#75AFCC', '#A8D4DF', '#DCECE1'];
  }
  return theme === 'forest'
    ? ['#2D3D54', '#465B73', '#667E91', '#8CA3AE']
    : ['#4D88B8', '#75ADD4', '#A8D0E6', '#D9EDE6'];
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

    const weatherParticles: WeatherParticle[] = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 31) % W,
      y: (i * 19) % H,
      vx: -0.22 + (i % 5) * 0.08,
      vy: 0.25 + (i % 4) * 0.14,
      size: i % 7 === 0 ? 2 : 1,
      phase: i * 0.7,
    }));

    const qiMotes: QiMote[] = Array.from({ length: 26 }, (_, i) => ({
      angle: (i / 26) * Math.PI * 2,
      radius: 10 + (i % 5) * 4,
      yOffset: (i * 5) % 34,
      speed: 0.025 + (i % 4) * 0.01,
      size: i % 6 === 0 ? 2 : 1,
    }));

    const clouds = [
      { x: 18, y: 16, w: 38, speed: 0.06 },
      { x: 118, y: 11, w: 46, speed: 0.04 },
      { x: 224, y: 22, w: 34, speed: 0.08 },
    ];

    const render = () => {
      const st = stateRef.current;
      const loc = getLocationById(st.locationId);
      const stage = CULTIVATION_STAGES[st.realmIndex] || CULTIVATION_STAGES[0];
      const season = getSeasonForMonth(st.ageMonths);
      const timeOfDay = getTimeOfDay(st.ageMonths, loc.canvasTheme);
      const isNight = timeOfDay === 'night';
      const isDarkSky = isNight || timeOfDay === 'dusk' || loc.canvasTheme === 'eclipse';

      if (!pausedRef.current) {
        tick += 1;
      }
      if (st.phase === 'PLAYING' && !st.banInfo?.banned && (!pausedRef.current || Boolean(st.pendingEvent))) {
        ambientTick += 1;
      }

      ctx.imageSmoothingEnabled = false;

      const realmTier = getRealmVisualTier(st.realmIndex); // 0..6
      const isCultivator = Boolean(st.cultivationUnlocked);
      const isImmortalFrozen =
        isCultivator && (st.realmIndex >= IMMORTAL_REALM_INDEX || st.lockedAppearanceAge !== null);
      const visualAge = st.lockedAppearanceAge !== null ? st.lockedAppearanceAge : st.ageYears;
      const seasonId = toSeasonId(season);
      const ageStage: AgeStage =
        visualAge <= 2
          ? 'infant'
          : visualAge <= 8
            ? 'child'
            : visualAge <= 15
              ? 'youth'
              : visualAge >= 55 && !isImmortalFrozen
                ? 'elderly'
                : 'adult';

      // ============================================================
      // MODE CEREMONY: IMMORTAL BREAKTHROUGH ALTAR & LIGHTNING/ASCENSION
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
        if (ceremony.phase === 'lightning' && elapsed >= 380 && elapsed <= 1040) {
          const decay = Math.max(0, 1 - (elapsed - 380) / 660);
          shakeX = Math.round(Math.sin(elapsed * 0.09) * 3.5 * decay);
          shakeY = Math.round(Math.cos(elapsed * 0.13) * 2.5 * decay);
        }

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, shakeX * 2, shakeY * 2);
        drawLinelessSceneBackground(ctx, 'ascension_altar', 'night', seasonId, ceremonyTick);
        ctx.restore();

        // Atmosphere tint: abyssal crimson-violet for Demonic Path, azure-indigo for Orthodox Path
        ctx.save();
        ctx.scale(2, 2);
        if (isDemonicCeremony) {
          const baseDemonicAlpha =
            ceremony.phase === 'lightning'
              ? 0.44
              : ceremony.phase === 'ascend' && ceremony.success !== false
                ? 0.34
                : 0.28;
          ctx.fillStyle = `rgba(34, 4, 18, ${baseDemonicAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);

          // Creeping dark crimson-violet demonic miasma tendrils rising across the altar floor
          for (let i = 0; i < 12; i++) {
            const waveX = Math.round(18 + i * 26 + Math.sin(ceremonyTick * 0.08 + i) * 6);
            const rise = (ceremonyTick * 0.7 + i * 11) % 34;
            const miasmaY = Math.round(H - 12 - rise);
            ctx.fillStyle =
              i % 2 === 0 ? 'rgba(136, 19, 55, 0.28)' : 'rgba(88, 28, 135, 0.24)';
            ctx.beginPath();
            ctx.ellipse(waveX, miasmaY, 18, 6, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (ceremony.phase === 'lightning') {
          ctx.fillStyle = 'rgba(10, 8, 28, 0.34)';
          ctx.fillRect(0, 0, W, H);
        } else if (ceremony.phase === 'charge') {
          const chargeAlpha = 0.12 + Math.min(0.18, (elapsed / 750) * 0.18);
          ctx.fillStyle = `rgba(12, 16, 38, ${chargeAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        } else if (ceremony.phase === 'ascend' && ceremony.success === false) {
          const failAlpha = Math.max(0.08, 0.28 - (elapsed / 1200) * 0.2);
          ctx.fillStyle = `rgba(74, 10, 22, ${failAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }

        // Altar center Dao / Demonic array pulse
        const runePulse = 0.28 + Math.sin(ceremonyTick * 0.18) * 0.1;
        ctx.fillStyle = isDemonicCeremony
          ? ceremony.phase === 'ascend' && ceremony.success !== false
            ? `rgba(225, 29, 72, ${(runePulse + 0.22).toFixed(3)})`
            : `rgba(168, 24, 86, ${(runePulse + 0.12).toFixed(3)})`
          : ceremony.phase === 'ascend' && ceremony.success === false
            ? `rgba(244, 63, 94, ${runePulse.toFixed(3)})`
            : ceremony.phase === 'ascend'
              ? `rgba(255, 224, 125, ${(runePulse + 0.18).toFixed(3)})`
              : `rgba(92, 232, 255, ${runePulse.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(160 + shakeX, 127 + shakeY, 34, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isDemonicCeremony) {
          ctx.strokeStyle = `rgba(244, 63, 94, ${(runePulse + 0.32).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(160 + shakeX, 127 + shakeY, 42, 12, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        let charX = 160;
        let charFeetY = 128;
        let charPose: CharacterPose = 'meditate';
        let charAnimFrame = 0;

        if (ceremony.phase === 'walk') {
          const walkProgress = Math.min(1, elapsed / 1380);
          charX = Math.round(54 + (160 - 54) * walkProgress);
          charPose = walkProgress >= 0.97 ? 'meditate' : 'walk';
          charAnimFrame = Math.floor(elapsed / 120) % 4;
        } else if (ceremony.phase === 'charge') {
          charX = 160;
          charPose = 'meditate';
        } else if (ceremony.phase === 'lightning') {
          charX = 160 + shakeX;
          charFeetY = 128 + shakeY;
          charPose = 'meditate';
        } else if (ceremony.phase === 'ascend') {
          if (ceremony.success !== false) {
            const lift = Math.min(5, (elapsed / 900) * 5);
            charX = 160;
            charFeetY = Math.round(128 - lift);
            charPose = elapsed > 950 ? 'idle' : 'meditate';
          } else {
            charX = 160 + (elapsed < 450 ? Math.round(Math.sin(elapsed * 0.1) * 2) : 0);
            charFeetY = 129;
            charPose = 'idle';
          }
        }

        // Draw converging charge motes behind/around cultivator
        if (ceremony.phase === 'charge') {
          ctx.save();
          ctx.scale(2, 2);
          const pct = Math.min(1, elapsed / 750);
          if (isDemonicCeremony) {
            // Swirling dark crimson-violet demonic miasma (ไอมาร) converging into dantian
            for (let i = 0; i < 22; i++) {
              const angle = (i / 22) * Math.PI * 2 + elapsed * 0.007;
              const radius = Math.max(5, 54 * (1 - pct * 0.8));
              const mx = Math.round(160 + Math.cos(angle) * radius);
              const my = Math.round(112 + Math.sin(angle) * (radius * 0.52));
              ctx.fillStyle =
                i % 3 === 0 ? '#1F0612' : i % 3 === 1 ? '#F43F5E' : '#A855F7';
              ctx.fillRect(mx - 1, my - 1, i % 3 === 0 ? 4 : 3, i % 3 === 0 ? 4 : 2);
            }
          } else {
            for (let i = 0; i < 16; i++) {
              const angle = (i / 16) * Math.PI * 2 + elapsed * 0.005;
              const radius = Math.max(6, 48 * (1 - pct * 0.78));
              const mx = Math.round(160 + Math.cos(angle) * radius);
              const my = Math.round(112 + Math.sin(angle) * (radius * 0.48));
              ctx.fillStyle = i % 2 === 0 ? '#7EF9FF' : '#FFE07D';
              ctx.fillRect(mx, my, 2, 2);
            }
          }
          ctx.restore();
        }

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

        // Foreground ceremony FX animations
        if (ceremony.phase === 'lightning') {
          if (isDemonicCeremony) {
            // Blood-crimson & dark-violet demonic tribulation lightning + miasma shockwave
            ctx.save();
            ctx.scale(2, 2);
            const strikePct = Math.min(1, elapsed / 1220);
            const boltActive = elapsed >= 220 && elapsed <= 980;
            if (boltActive) {
              const cx = 160 + shakeX;
              // Outer crimson-violet glow column
              ctx.fillStyle = 'rgba(190, 18, 60, 0.28)';
              ctx.fillRect(cx - 14, 0, 28, 130 + shakeY);

              // Jagged dark-crimson & violet lightning forks
              const drawBolt = (offsetX: number, color: string, width: number) => {
                ctx.strokeStyle = color;
                ctx.lineWidth = width;
                ctx.beginPath();
                let bx = cx + offsetX;
                let by = 0;
                ctx.moveTo(bx, by);
                for (let seg = 1; seg <= 9; seg++) {
                  by = Math.round((seg / 9) * (128 + shakeY));
                  bx =
                    cx +
                    offsetX +
                    Math.round(Math.sin(seg * 2.3 + ceremonyTick * 1.1) * (seg === 9 ? 2 : 9));
                  ctx.lineTo(bx, by);
                }
                ctx.stroke();
              };
              drawBolt(0, '#9333EA', 5);
              drawBolt(0, '#F43F5E', 3);
              drawBolt(0, '#FFE4E6', 1.2);
              drawBolt(-7, 'rgba(244, 63, 94, 0.7)', 1.5);
              drawBolt(8, 'rgba(168, 85, 247, 0.7)', 1.5);

              // Impact demonic shockwave ring
              const ringR = 12 + Math.min(48, Math.max(0, (elapsed - 320) * 0.09));
              ctx.strokeStyle = `rgba(244, 63, 94, ${Math.max(0, 0.85 - strikePct * 0.7).toFixed(2)})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(cx, 127 + shakeY, ringR, ringR * 0.28, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();

            if (elapsed >= 440 && elapsed <= 640) {
              const flashAlpha = (1 - Math.abs(elapsed - 540) / 100) * 0.44;
              if (flashAlpha > 0) {
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.fillStyle = `rgba(225, 29, 72, ${flashAlpha.toFixed(3)})`;
                ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
                ctx.restore();
              }
            }
          } else {
            const lFrame = Math.min(7, Math.floor((elapsed / 1220) * 8));
            drawCeremonyEffectSheetFrame(
              ctx,
              TRIBULATION_LIGHTNING_SPRITE_SRC,
              lFrame,
              160 + shakeX,
              133 + shakeY,
              150,
              0.92,
              1
            );
            if (elapsed >= 440 && elapsed <= 640) {
              const flashAlpha = (1 - Math.abs(elapsed - 540) / 100) * 0.46;
              if (flashAlpha > 0) {
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.fillStyle = `rgba(225, 250, 255, ${flashAlpha.toFixed(3)})`;
                ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
                ctx.restore();
              }
            }
          }
        } else if (ceremony.phase === 'ascend') {
          if (ceremony.success !== false) {
            if (isDemonicCeremony) {
              // Towering Crimson-Obsidian Demonic Miasma Pillar (เสาไอมารโลหิต)
              ctx.save();
              ctx.scale(2, 2);
              const pct = Math.min(1, elapsed / 1380);
              const pillarW = Math.round(28 + Math.sin(elapsed * 0.015) * 4) * (1 - pct * 0.18);
              const pillarGrad = ctx.createLinearGradient(160 - pillarW, 0, 160 + pillarW, 0);
              pillarGrad.addColorStop(0, 'rgba(88, 28, 135, 0)');
              pillarGrad.addColorStop(0.22, 'rgba(136, 19, 55, 0.58)');
              pillarGrad.addColorStop(0.5, 'rgba(24, 4, 14, 0.78)');
              pillarGrad.addColorStop(0.78, 'rgba(190, 18, 60, 0.58)');
              pillarGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');
              ctx.fillStyle = pillarGrad;
              ctx.fillRect(160 - pillarW, 0, pillarW * 2, 134);

              // Inner crimson blood-core beam
              ctx.fillStyle = 'rgba(244, 63, 94, 0.36)';
              ctx.fillRect(154, 0, 12, 132);

              // Spiraling demonic miasma ribbons & rising obsidian-crimson wisps
              for (let i = 0; i < 20; i++) {
                const offset = (elapsed * 0.065 + i * 16) % 126;
                const spiralX = Math.round(
                  160 + Math.sin(offset * 0.11 + i * 1.3) * (16 + (i % 3) * 5)
                );
                const py = Math.round(132 - offset);
                ctx.fillStyle =
                  i % 3 === 0 ? '#1A0510' : i % 3 === 1 ? '#FB7185' : '#C084FC';
                ctx.fillRect(spiralX, py, i % 3 === 0 ? 4 : 2, i % 3 === 0 ? 4 : 3);
              }

              // Dark demonic smoke puffs billowing around the altar feet
              for (let i = 0; i < 8; i++) {
                const spread = 14 + ((elapsed * 0.03 + i * 9) % 36);
                const dir = i % 2 === 0 ? 1 : -1;
                ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 6, 18, 0.62)' : 'rgba(159, 18, 57, 0.42)';
                ctx.beginPath();
                ctx.ellipse(
                  160 + dir * spread,
                  128 - (i % 3) * 3,
                  9,
                  4,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
              }
              ctx.restore();
            } else {
              const aFrame = Math.min(7, Math.floor((elapsed / 1380) * 8));
              drawCeremonyEffectSheetFrame(
                ctx,
                ASCENSION_PILLAR_SPRITE_SRC,
                aFrame,
                160,
                136,
                154,
                0.92,
                0.95
              );
              // Rising celebratory golden stardust motes
              ctx.save();
              ctx.scale(2, 2);
              for (let i = 0; i < 14; i++) {
                const offset = (elapsed * 0.045 + i * 19) % 72;
                const px = Math.round(134 + ((i * 23) % 54) + Math.sin(elapsed * 0.01 + i) * 3);
                const py = Math.round(132 - offset);
                ctx.fillStyle = i % 2 === 0 ? '#FFE885' : '#94F7FF';
                ctx.fillRect(px, py, 2, 2);
              }
              ctx.restore();
            }
          } else {
            // Backlash smoke & crimson sparks on failure
            ctx.save();
            ctx.scale(2, 2);
            for (let i = 0; i < 12; i++) {
              const angle = (i / 12) * Math.PI * 2 + elapsed * 0.004;
              const spread = Math.min(34, 8 + elapsed * 0.025);
              const px = Math.round(160 + Math.cos(angle) * spread);
              const py = Math.round(114 + Math.sin(angle) * spread * 0.55 - elapsed * 0.01);
              ctx.fillStyle = i % 2 === 0 ? '#FB7185' : 'rgba(90, 62, 70, 0.78)';
              ctx.fillRect(px, py, 2, 2);
            }
            ctx.restore();
          }
        }

        // Foreground cliff pine framing over altar edges
        drawLinelessSceneForeground(ctx, 'ascension_altar', seasonId, ceremonyTick);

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
        ctx.fillStyle = isDemonicCeremony ? 'rgba(28, 6, 16, 0.88)' : 'rgba(14, 18, 28, 0.82)';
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
      // MODE A: ACTIVE TRAVEL SCENE (Walking / Qinggong / Sword Flight)
      // ============================================================
      if (st.travelState && !st.pendingEvent && st.activeSceneOverride !== 'meadow') {
        const travel = st.travelState;
        const travelMode = !isCultivator
          ? 'walk'
          : st.realmIndex >= SWORD_FLIGHT_REALM_INDEX
            ? 'sword_flight'
            : st.realmIndex >= QINGGONG_REALM_INDEX
              ? 'qinggong'
              : 'walk';
        // Vibrant 2.5D Lineless Parallax Travel Scene
        drawLinelessTravelScene(ctx, travelMode, timeOfDay, seasonId, tick);

        // 5. Character Travel Animation (Immortal Levitation facing right)
        if (travelMode === 'sword_flight') {
          drawPixelCharacter(
            ctx,
            buildDrawOptionsFromGameState(st, 158 * 2, 102 * 2, {
              scale: TRAVEL_FLY_SCALE,
              pose: 'sword_flight',
              facing: 'right',
              flyMode: 'directional',
              tick,
              showGroundShadow: false,
            })
          );
        } else if (travelMode === 'qinggong') {
          const leap = Math.abs(Math.sin(tick * 0.14));
          const jumpY = Math.round(leap * 22);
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
            })
          );
        } else {
          drawPixelCharacter(
            ctx,
            buildDrawOptionsFromGameState(st, 160 * 2, 138 * 2, {
              scale: HERO_SCALE,
              pose: 'walk',
              animFrame: Math.floor((tick / 7) % 4),
              facing: 'right',
              tick,
            })
          );
        }

        ctx.save();
        ctx.scale(2, 2);

        // 6. Travel Mode Banner & Progress Bar
        const modeLabel =
          travelMode === 'sword_flight'
            ? 'เหาะเหินดุจเซียน'
            : travelMode === 'qinggong'
              ? 'วิชาตัวเบา'
              : 'เดินเท้า';

        ctx.fillStyle = 'rgba(18, 24, 21, 0.78)';
        ctx.fillRect(28, 10, W - 56, 28);
        ctx.strokeStyle = '#D9B15F';
        ctx.lineWidth = 1;
        ctx.strokeRect(28.5, 10.5, W - 57, 27);

        ctx.fillStyle = '#F4EFE6';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(`กำลังเดินทาง: ${travel.purpose}`, 36, 22);

        ctx.fillStyle = '#FFE07D';
        ctx.font = '8px sans-serif';
        ctx.fillText(`${modeLabel} · ${travel.progress}%`, W - 110, 22);

        // Progress bar track
        ctx.fillStyle = '#2D3833';
        ctx.fillRect(36, 27, W - 72, 6);
        ctx.fillStyle = travelMode === 'sword_flight' ? '#FFE07D' : '#5CE0B2';
        ctx.fillRect(36, 27, Math.floor(((W - 72) * travel.progress) / 100), 6);

        ctx.restore();
        animId = requestAnimationFrame(render);
        return;
      }

      // ============================================================
      // MODE B: QUEST / EXPEDITION OVERRIDE SCENES (Cave / Auction / Ruins / Exam Hall / Throne Hall)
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

        drawLinelessSceneBackground(ctx, overrideKey, timeOfDay, seasonId, tick);

        if (st.activeSceneOverride === 'throne_hall') {
          const fatherActive =
            st.royalSuccession?.isRoyal &&
            (st.royalSuccession.fatherStatus === 'reigning' ||
              st.royalSuccession.fatherStatus === 'ill');
          if (fatherActive) {
            const fatherAge = st.royalSuccession?.fatherAge ?? 48;
            const fatherAging =
              st.royalSuccession?.fatherStatus === 'ill' || fatherAge >= 55;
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
              },
              ageStage: fatherAging ? 'elderly' : 'adult',
              visualAge: fatherAge,
              forceWhiteHair: fatherAging,
              royalRole: 'emperor',
              showGroundShadow: false,
              showQiAura: false,
            });
          }
        }

        const overridePlayerFeetY =
          st.activeSceneOverride === 'throne_hall' ? 142 * 2 : 140 * 2;
        drawPixelCharacter(
          ctx,
          buildDrawOptionsFromGameState(st, 158 * 2, overridePlayerFeetY, {
            scale: HERO_SCALE,
            pose: isCultivator ? 'sword' : 'idle',
            animFrame: isCultivator ? Math.floor((tick / 11) % 3) : 0,
            facing: 'right',
            tick,
          })
        );

        drawLinelessSceneForeground(ctx, overrideKey, seasonId, tick);
        drawAtmosphericLightingPass(ctx, overrideKey, timeOfDay, seasonId, tick);

        ctx.save();
        ctx.scale(2, 2);
        const overrideBanner =
          st.activeSceneOverride === 'cave'
            ? 'ฉากเควสต์: ถ้ำสมบัติหมอกคราม'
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
                    : 'ฉากพิเศษ: โบราณสถานลึกลับ';

        ctx.fillStyle = 'rgba(18, 24, 21, 0.78)';
        ctx.fillRect(8, 8, 198, 14);
        ctx.fillStyle =
          st.activeSceneOverride === 'auction' ||
          st.activeSceneOverride === 'exam_hall' ||
          st.activeSceneOverride === 'throne_hall'
            ? '#FFE07D'
            : '#72F2EB';
        ctx.font = '8px sans-serif';
        ctx.fillText(overrideBanner, 12, 18);
        ctx.restore();

        animId = requestAnimationFrame(render);
        return;
      }

      // ============================================================
      // MODE C: NORMAL CULTIVATION SCENE (WITH DYNAMIC LOCATION LIFE)
      // ============================================================
      ctx.save();
      ctx.scale(2, 2);

      const forcePalaceScene = st.pendingEvent?.sceneVisual === 'palace';
      const isMeadowEvent = st.pendingEvent?.sceneVisual === 'meadow';
      const isMeadowOverride = st.activeSceneOverride === 'meadow';
      // Only peasant farmer origin (age >= 3) goes out to water buffalo meadow for chores; others work at home/yard/palace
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

      // Autonomous childhood roaming between peasant bedroom (village_room) & cottage yard (village_yard)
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
          // Infant/toddler sleeps peacefully on peasant bed & toddles across bedroom floor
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
          // Childhood (3-14): autonomously alternates between napping/idling in bedroom and wandering outside cottage yard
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
        // Authentic Way of Xian Royal Childhood cycle on emerald carpet: nap -> meditate w/ gold sparkles -> stroll!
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

      // Render crisp, vibrant, lineless 2.5D low-res scene background (160×80 @ 4×)!
      ctx.restore();
      drawLinelessSceneBackground(ctx, activeThemeKey, timeOfDay, seasonId, sceneAnimTick);
      ctx.save();
      ctx.scale(2, 2);

      // 9. Alchemy Cauldron when lifestyle is alchemy
      if (!isMeadowEvent && st.lifestyleId === 'alchemy') {
        const cx = sceneAnchor.playerX + 36;
        const cy = sceneAnchor.feetY - 14;
        ctx.fillStyle = '#5E4D36';
        ctx.fillRect(cx, cy, 18, 14);
        ctx.fillStyle = '#8C7452';
        ctx.fillRect(cx + 2, cy - 2, 14, 3);
        ctx.fillStyle = '#3B2E1E';
        ctx.fillRect(cx + 3, cy + 14, 3, 3);
        ctx.fillRect(cx + 12, cy + 14, 3, 3);
        ctx.fillStyle = (tick >> 2) % 2 === 0 ? '#F26D3D' : '#FFD166';
        ctx.fillRect(cx + 5, cy + 14, 8, 3);
        for (let s = 0; s < 3; s++) {
          const sy = cy - 4 - ((Math.floor(tick * 0.4) + s * 6) % 14);
          const sx = cx + 7 + Math.round(Math.sin(tick * 0.1 + s) * 2);
          ctx.fillStyle = 'rgba(142, 232, 194, 0.75)';
          ctx.fillRect(sx, sy, 2, 2);
        }
      }

      // 10. Local NPC standing nearby (location-aware inhabitant)
      const localNpc =
        st.npcs.find((n) => n.met && n.locationId === st.locationId) ||
        st.npcs.find((n) => n.locationId === st.locationId);

      // End background 2x world transform to draw lineless 24×32 pixel characters (1:1 pixel lock with 160×80 scene!)
      ctx.restore();

      if (isMeadowEvent) {
        // Ensure the matching countryside villager / herdboy / scholar / hermit stands conversing in meadow encounters
        const npcBob = Math.floor((sceneAnimTick / 22) % 2);
        const evtId = st.pendingEvent?.eventId || '';
        const isScholarEvt = evtId === 'evt_meadow_lotus_scholar';
        const isHermitEvt = evtId === 'evt_meadow_lotus_hermit_encounter';
        const isHerdboyEvt = evtId === 'evt_meadow_buffalo_herdboy';
        drawPixelCharacter(ctx, {
          centerX: sceneAnchor.npcX * 2,
          feetY: (sceneAnchor.npcFeetY + npcBob) * 2,
          scale: isHerdboyEvt ? 1.7 : NPC_SCALE,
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
            outfitId: isScholarEvt ? 'official' : 'peasant',
            outfitPrimaryColor: isScholarEvt ? '#2A72C4' : isHermitEvt ? '#3D8C78' : '#A67C46',
            outfitSecondaryColor: '#FAF2DF',
            autoOutfit: false,
          },
          ageStage: isHerdboyEvt ? 'youth' : isHermitEvt ? 'elderly' : 'adult',
          visualAge: isHerdboyEvt ? 12 : isHermitEvt ? 64 : 38,
          isCultivator: false,
          showGroundShadow: true,
          showQiAura: false,
        });
      } else if (activeThemeKey === 'classroom') {
        const npcBob = Math.floor((sceneAnimTick / 24) % 2);
        drawPixelCharacter(ctx, {
          centerX: 250 * 2,
          feetY: (132 + npcBob) * 2,
          scale: NPC_SCALE,
          facing: 'left',
          pose: 'idle',
          tick: sceneAnimTick,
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
            outfitId: 'official',
            outfitPrimaryColor: '#24826D',
            outfitSecondaryColor: '#FAF3DF',
            autoOutfit: false,
          },
          ageStage: 'elderly',
          visualAge: 58,
          isCultivator: false,
          showGroundShadow: true,
          showQiAura: false,
        });
      } else if (localNpc && activeThemeKey !== 'village_room' && !autoChildPlan) {
        const npcBob = Math.floor((sceneAnimTick / 22) % 2);
        const npcAge = localNpc.age || 22;
        const npcStage: AgeStage =
          npcAge <= 2
            ? 'infant'
            : npcAge <= 8
              ? 'child'
              : npcAge <= 15
                ? 'youth'
                : npcAge >= 55
                  ? 'elderly'
                  : 'adult';
        drawPixelCharacter(ctx, {
          centerX: sceneAnchor.npcX * 2,
          feetY: (sceneAnchor.npcFeetY + npcBob) * 2,
          scale: NPC_SCALE,
          facing: 'left',
          pose: 'idle',
          tick: sceneAnimTick,
          appearance: {
            gender: localNpc.gender || (localNpc.isSpouse ? 'female' : 'male'),
            hairFrontId: localNpc.gender === 'female' || localNpc.isSpouse ? 'front_swept' : 'front_parted',
            hairBackId: localNpc.gender === 'female' || localNpc.isSpouse ? 'back_long_flow' : 'back_topknot',
            headgearId: localNpc.gender === 'female' || localNpc.isSpouse ? 'hairpin' : 'guan',
            hairColor: localNpc.avatarHairColor,
            skinColor: '#FBD6B6',
            faceShape: localNpc.gender === 'female' || localNpc.isSpouse ? 'slender' : 'noble',
            eyeShape: localNpc.gender === 'female' || localNpc.isSpouse ? 'round' : 'gentle',
            eyeColor: '#242942',
            outfitId: 'cultivator',
            outfitPrimaryColor: localNpc.avatarRobeColor,
            outfitSecondaryColor: '#FAF2DF',
            autoOutfit: false,
          },
          ageStage: npcStage,
          visualAge: npcAge,
          actualAge: npcAge,
          forceWhiteHair: npcAge >= 55,
          isCultivator: !localNpc.isSpouse && !localNpc.isFamily,
          showGroundShadow: true,
          showQiAura: false,
        });
      }

      // 11. Player Position & Pose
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
          (isChildStage && ((walkClock % 180) + 180) % 180 < 90));
      const walkWaveSpeed = isChildStage ? 0.028 : 0.036;
      const walkOffset = isWalking
        ? Math.sin(walkClock * walkWaveSpeed) * (isChildStage ? 5.5 : 13.5)
        : 0;
      const walkFacing: 'left' | 'right' = isMeadowEvent
        ? 'right'
        : isWalking && Math.cos(walkClock * walkWaveSpeed) < 0
          ? 'left'
          : 'right';
      const walkFrame = isWalking ? Math.floor((((walkClock % 60) + 60) % 60) / 15) : 0;
      const swordFrame = isSword ? Math.floor((walkClock / 9) % 3) : 0;
      const defaultPose: CharacterPose = isMeditating
        ? 'meditate'
        : isSword
          ? 'sword'
          : isWalking
            ? 'walk'
            : 'idle';

      const centerX = autoChildPlan ? autoChildPlan.x : sceneAnchor.playerX + walkOffset;
      const feetY = autoChildPlan
        ? autoChildPlan.feetY
        : isMeditating
          ? sceneAnchor.feetY + 1
          : sceneAnchor.feetY;
      const pose: CharacterPose = autoChildPlan ? autoChildPlan.pose : defaultPose;
      const finalFacing: 'left' | 'right' = autoChildPlan ? autoChildPlan.facing : walkFacing;
      const heroScale = autoChildPlan ? autoChildPlan.scale : HERO_SCALE;
      const playerY = isMeditating ? feetY - 40 : feetY - 48;

      drawPixelCharacter(
        ctx,
        buildDrawOptionsFromGameState(st, centerX * 2, feetY * 2, {
          scale: heroScale,
          pose,
          animFrame: isSword ? swordFrame : walkFrame,
          facing: finalFacing,
          tick: sceneAnimTick,
          showGroundShadow: pose !== 'sleep',
          showQiAura: pose !== 'sleep' && isCultivator,
          showSpecialEffects: true,
        })
      );

      // Draw Foreground 2.5D Framing Elements OVER characters for unmistakable depth!
      drawLinelessSceneForeground(ctx, activeThemeKey, seasonId, sceneAnimTick);

      // Post-character atmospheric lighting pass (time-of-day wash, lantern halos, spiritual aura)
      drawAtmosphericLightingPass(ctx, activeThemeKey, timeOfDay, seasonId, sceneAnimTick);

      // Sync crisp HTML sub-scene badge only when the label actually changes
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
        nextBadge = { text: 'หมู่บ้าน · ตลาดเมฆาอรุณ', tone: 'jade' };
      }
      if (lastBadgeKeyRef.current !== nextBadgeKey) {
        lastBadgeKeyRef.current = nextBadgeKey;
        setSubSceneBadge(nextBadge);
      }

      // Re-enter 2x scale for foreground particles, motes & lightning
      ctx.save();
      ctx.scale(2, 2);

      // Floating pixel "Zzz" bubbles while child is sleeping peacefully
      if (pose === 'sleep') {
        ctx.fillStyle = '#FFF7D6';
        ctx.font = 'bold 8px sans-serif';
        const zPhase = Math.floor(sceneAnimTick / 28) % 3;
        const drift = (sceneAnimTick % 56) * 0.14;
        ctx.fillText('z', Math.round(centerX - 10 + zPhase * 3), Math.round(feetY - 22 - drift));
        if (zPhase >= 1) {
          ctx.fillText('Z', Math.round(centerX - 4 + zPhase * 2), Math.round(feetY - 28 - drift));
        }
      }

      if (isCultivator) {
        const activeMoteCount = Math.min(qiMotes.length, 6 + realmTier * 4);
        for (let i = 0; i < activeMoteCount; i++) {
          const m = qiMotes[i];
          if (!pausedRef.current) {
            m.angle += m.speed;
            m.yOffset = (m.yOffset + 0.45) % 58;
          }
          const mx = Math.round(centerX + Math.cos(m.angle) * (m.radius + realmTier * 2.5) * 1.55);
          const my = Math.round(feetY - 4 - m.yOffset);
          ctx.fillStyle = isDemonicMed
            ? i % 2 === 0
              ? '#FB7185'
              : '#9F1239'
            : i % 3 === 0
              ? '#FFF7D6'
              : stage.auraColor;
          ctx.fillRect(mx, my, m.size, m.size);
        }
      }

      // Red lightning arcs around cultivator if wearing "เทพมารสวรรค์"
      if (st.equippedTitleId === 'title_heavenly_demon_god') {
        const phase = Math.floor(tick / 6) % 4;
        if (phase === 0 || phase === 2) {
          ctx.strokeStyle = '#FF2D46';
          ctx.lineWidth = 1.5;
          for (let b = 0; b < 2; b++) {
            const side = b === 0 ? -1 : 1;
            const startX = centerX + side * (20 + ((tick * 3 + b * 7) % 14));
            const startY = playerY - 12;
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(startX - side * 7, startY + 14);
            ctx.lineTo(startX + side * 6, startY + 28);
            ctx.lineTo(startX - side * 4, startY + 46);
            ctx.stroke();
          }
          ctx.lineWidth = 1;
        }
      }

      // 13. Seasonal Weather Particles (only outdoors, not inside royal bedroom or peasant room)
      if (!isIndoorScene) {
        for (const p of weatherParticles) {
          if (!pausedRef.current) {
            if (season === 'ฤดูร้อน' && !isNight) {
              p.x -= 0.4;
              p.y += 1.6;
            } else if (season === 'ฤดูร้อน' && isNight) {
              p.x += Math.sin(tick * 0.04 + p.phase) * 0.25;
              p.y += Math.cos(tick * 0.03 + p.phase) * 0.18;
            } else {
              p.x += p.vx + Math.sin(tick * 0.02 + p.phase) * 0.12;
              p.y += p.vy;
            }

            if (p.y > H) {
              p.y = 0;
              p.x = (p.x + W * 0.37) % W;
            }
            if (p.y < 0) p.y = H - 2;
            if (p.x < 0) p.x = W - 1;
            if (p.x >= W) p.x = 0;
          }

          const px = Math.floor(p.x);
          const py = Math.floor(p.y);

          if (season === 'ใบไม้ผลิ') {
            ctx.fillStyle = p.size > 1 ? '#F7B8CC' : '#FCE0EA';
            ctx.fillRect(px, py, p.size, 1);
          } else if (season === 'ฤดูร้อน') {
            if (isNight) {
              if ((tick >> 3) % 3 !== Math.floor(p.phase) % 3) {
                ctx.fillStyle = '#D9FF7A';
                ctx.fillRect(px, py, 2, 2);
              }
            } else {
              ctx.fillStyle = 'rgba(205, 232, 245, 0.55)';
              ctx.fillRect(px, py, 1, 4);
            }
          } else if (season === 'ใบไม้ร่วง') {
            ctx.fillStyle = p.size > 1 ? '#D97236' : '#E8A848';
            ctx.fillRect(px, py, 2, 1);
          } else {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(px, py, p.size, p.size);
          }
        }
      }

      ctx.restore();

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
        className="w-full h-full object-cover pixelated block"
        aria-label="ฉากจำลองชีวิตผู้ฝึกตนแบบ Pixel Art"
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


function drawPerspectiveFloor(
  ctx: CanvasRenderingContext2D,
  topY: number,
  topColor: string,
  midColor: string,
  deepColor: string
) {
  ctx.fillStyle = topColor;
  ctx.fillRect(0, topY, W, H - topY);
  ctx.fillStyle = midColor;
  ctx.fillRect(0, topY + 18, W, H - (topY + 18));
  ctx.fillStyle = deepColor;
  ctx.fillRect(0, topY + 34, W, H - (topY + 34));

  // Subtle 2.5D vanishing-point tile lines & horizontal depth bands
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.fillRect(0, topY, W, 1);
  ctx.fillRect(0, topY + 10, W, 1);
  ctx.fillRect(0, topY + 23, W, 1);
  ctx.fillRect(0, topY + 38, W, 1);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 1;
  for (let i = -4; i <= 4; i++) {
    const xTop = W / 2 + i * 26;
    const xBottom = W / 2 + i * 48;
    ctx.beginPath();
    ctx.moveTo(xTop, topY);
    ctx.lineTo(xBottom, H);
    ctx.stroke();
  }
}

function drawDetailedTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  leafColor: string,
  snowy: boolean
) {
  // 2.5D Trunk with sunlit left & shadowed right
  ctx.fillStyle = '#5C3F2D';
  ctx.fillRect(x + 7, y + 21, 3, 15);
  ctx.fillStyle = '#3B271B';
  ctx.fillRect(x + 10, y + 21, 2, 15);
  // Shadow rim under canopy
  ctx.fillStyle = '#142921';
  ctx.fillRect(x + 1, y + 17, 17, 7);
  // Main 3-tier pixel canopy
  ctx.fillStyle = leafColor;
  ctx.fillRect(x + 6, y, 6, 7);
  ctx.fillRect(x + 3, y + 7, 12, 7);
  ctx.fillRect(x, y + 14, 18, 8);
  // Highlight pixels on top-left for 2.5D volume
  ctx.fillStyle = snowy ? '#EBF4FA' : 'rgba(255, 255, 230, 0.22)';
  ctx.fillRect(x + 6, y, 4, 2);
  ctx.fillRect(x + 3, y + 7, 7, 2);
  ctx.fillRect(x + 1, y + 14, 9, 2);
}

function drawDetailedPagoda(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  roofColor: string,
  wallColor: string,
  windowColor: string,
  snowy: boolean
) {
  // Finial spire
  ctx.fillStyle = '#E5B85C';
  ctx.fillRect(x + 31, y - 5, 2, 5);
  // Upper roof tier with upturned eaves
  ctx.fillStyle = roofColor;
  ctx.fillRect(x + 18, y, 28, 4);
  ctx.fillRect(x + 12, y + 4, 40, 4);
  ctx.fillRect(x + 10, y + 2, 3, 3);
  ctx.fillRect(x + 51, y + 2, 3, 3);
  // Second floor
  ctx.fillStyle = wallColor;
  ctx.fillRect(x + 18, y + 8, 28, 12);
  ctx.fillStyle = windowColor;
  ctx.fillRect(x + 28, y + 11, 8, 7);
  // Lower roof tier with upturned eaves
  ctx.fillStyle = roofColor;
  ctx.fillRect(x + 8, y + 20, 48, 5);
  ctx.fillRect(x + 2, y + 25, 60, 5);
  ctx.fillRect(x, y + 23, 3, 3);
  ctx.fillRect(x + 61, y + 23, 3, 3);
  if (snowy) {
    ctx.fillStyle = '#EBF4FA';
    ctx.fillRect(x + 18, y - 1, 28, 2);
    ctx.fillRect(x + 8, y + 19, 48, 2);
  }
  // Main hall & 2.5D shaded side + wooden pillars
  ctx.fillStyle = wallColor;
  ctx.fillRect(x + 10, y + 30, 38, 24);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.fillRect(x + 48, y + 30, 6, 24);
  ctx.fillStyle = '#5E402E';
  ctx.fillRect(x + 10, y + 30, 3, 24);
  ctx.fillRect(x + 51, y + 30, 3, 24);
  // Windows & Doorway
  ctx.fillStyle = windowColor;
  ctx.fillRect(x + 16, y + 36, 7, 8);
  ctx.fillRect(x + 41, y + 36, 7, 8);
  ctx.fillStyle = '#3B291E';
  ctx.fillRect(x + 27, y + 37, 10, 17);
}

function drawLantern(ctx: CanvasRenderingContext2D, x: number, y: number, glowing: boolean) {
  if (glowing) {
    ctx.fillStyle = 'rgba(255, 194, 92, 0.28)';
    ctx.fillRect(x - 3, y - 2, 11, 12);
  }
  ctx.fillStyle = '#D9B15F';
  ctx.fillRect(x + 1, y, 3, 1);
  ctx.fillStyle = glowing ? '#FF6B4A' : '#C9443B';
  ctx.fillRect(x, y + 1, 5, 6);
  ctx.fillStyle = glowing ? '#FFE599' : '#E88A5A';
  ctx.fillRect(x + 1, y + 2, 3, 4);
  ctx.fillStyle = '#D9B15F';
  ctx.fillRect(x + 1, y + 7, 3, 1);
}
