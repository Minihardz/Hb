/**
 * Realistic atmospheric lighting, mist depth framing, and smooth painted fallback
 * renderer for Xianxia 2.5D scenes (replaces all legacy blocky 160x80 pixel drawers).
 */

export type SceneTimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';
export type SceneSeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

const WORLD_W = 640;
const WORLD_H = 320;

/**
 * Smooth painterly gradient fallback drawn ONLY while a 2.5D backdrop image is still loading.
 */
export function drawPaintedFallbackBackdrop(
  ctx: CanvasRenderingContext2D,
  themeKey: string,
  timeOfDay: SceneTimeOfDay,
  tick: number
): void {
  ctx.save();
  const isDark = timeOfDay === 'night' || themeKey === 'eclipse' || themeKey === 'abyss' || themeKey === 'cave';
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);

  if (themeKey === 'abyss') {
    grad.addColorStop(0, '#1A0810');
    grad.addColorStop(0.55, '#4A1222');
    grad.addColorStop(1, '#240B14');
  } else if (themeKey === 'eclipse') {
    grad.addColorStop(0, '#0E1028');
    grad.addColorStop(0.55, '#301E4D');
    grad.addColorStop(1, '#1C1630');
  } else if (themeKey === 'auction' || themeKey === 'throne_hall' || themeKey === 'royal_chamber') {
    grad.addColorStop(0, '#2B1810');
    grad.addColorStop(0.55, '#59341D');
    grad.addColorStop(1, '#2C1B12');
  } else if (isDark) {
    grad.addColorStop(0, '#0E192E');
    grad.addColorStop(0.55, '#1F3654');
    grad.addColorStop(1, '#152538');
  } else if (timeOfDay === 'dusk') {
    grad.addColorStop(0, '#3C466D');
    grad.addColorStop(0.45, '#B66A56');
    grad.addColorStop(0.75, '#EAB274');
    grad.addColorStop(1, '#4A5D52');
  } else if (timeOfDay === 'dawn') {
    grad.addColorStop(0, '#5A78A0');
    grad.addColorStop(0.5, '#D4B09A');
    grad.addColorStop(0.78, '#EED5B4');
    grad.addColorStop(1, '#58705E');
  } else {
    grad.addColorStop(0, '#6BA8C9');
    grad.addColorStop(0.52, '#BCE0DE');
    grad.addColorStop(0.76, '#E2EFE4');
    grad.addColorStop(1, '#68856A');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Soft misty Xianxia mountain silhouettes
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = isDark
      ? layer === 0
        ? 'rgba(18, 28, 48, 0.55)'
        : 'rgba(12, 20, 36, 0.72)'
      : layer === 0
        ? 'rgba(72, 108, 102, 0.34)'
        : 'rgba(48, 82, 74, 0.45)';
    ctx.beginPath();
    const baseY = 185 + layer * 28;
    ctx.moveTo(0, WORLD_H);
    for (let x = 0; x <= WORLD_W; x += 40) {
      const peak =
        Math.sin(x * 0.012 + layer * 2.1) * (32 - layer * 8) +
        Math.cos(x * 0.029 - layer) * 14;
      ctx.lineTo(x, baseY - peak);
    }
    ctx.lineTo(WORLD_W, WORLD_H);
    ctx.closePath();
    ctx.fill();
  }

  // Soft drifting mist ribbon
  const mistShift = Math.sin(tick * 0.012) * 28;
  const mist = ctx.createLinearGradient(0, 195, 0, 265);
  mist.addColorStop(0, 'rgba(235, 248, 245, 0)');
  mist.addColorStop(0.5, isDark ? 'rgba(140, 185, 210, 0.12)' : 'rgba(245, 252, 248, 0.24)');
  mist.addColorStop(1, 'rgba(235, 248, 245, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(-30 + mistShift, 195, WORLD_W + 60, 70);

  ctx.restore();
}

/**
 * Smooth realistic foreground atmospheric depth pass (soft drifting ground mist,
 * volumetric light shafts, and subtle cinematic edge framing — zero blocky pixels!).
 */
export function drawRealisticForegroundAtmosphere(
  ctx: CanvasRenderingContext2D,
  themeKey: string,
  timeOfDay: SceneTimeOfDay,
  season: SceneSeasonId,
  tick: number
): void {
  ctx.save();

  const isOutdoor =
    themeKey !== 'classroom' &&
    themeKey !== 'village_room' &&
    themeKey !== 'royal_chamber' &&
    themeKey !== 'throne_hall' &&
    themeKey !== 'auction' &&
    themeKey !== 'cave' &&
    themeKey !== 'abyss';

  // 1. Volumetric diagonal sunlight / moonlight rays
  if (isOutdoor && (timeOfDay === 'dawn' || timeOfDay === 'day' || themeKey === 'forest' || themeKey === 'sect' || themeKey === 'ruins')) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rayAlpha = timeOfDay === 'dawn' ? 0.08 : 0.06;
    const rayColor = timeOfDay === 'dawn' ? '255, 224, 178' : '240, 252, 232';
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(tick * 0.014 + i * 1.7) * 16;
      const rx = 110 + i * 185 + sway;
      const grad = ctx.createLinearGradient(rx, 0, rx - 75, WORLD_H * 0.85);
      grad.addColorStop(0, `rgba(${rayColor}, ${rayAlpha.toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(${rayColor}, ${(rayAlpha * 0.4).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rayColor}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(rx - 22, 0);
      ctx.lineTo(rx + 46, 0);
      ctx.lineTo(rx - 32, WORLD_H * 0.88);
      ctx.lineTo(rx - 108, WORLD_H * 0.88);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Soft low-lying drifting Xianxia cloud mist across lower foreground edges
  if (
    themeKey === 'sect' ||
    themeKey === 'valley' ||
    themeKey === 'forest' ||
    themeKey === 'eclipse' ||
    themeKey === 'ruins' ||
    themeKey === 'cave' ||
    themeKey === 'ascension_altar' ||
    season === 'winter'
  ) {
    const mistDrift = Math.sin(tick * 0.018) * 32;
    const mistColor =
      themeKey === 'abyss'
        ? '148, 24, 56'
        : themeKey === 'eclipse'
          ? '148, 122, 210'
          : themeKey === 'cave'
            ? '102, 224, 218'
            : '226, 246, 242';
    const mistGrad = ctx.createLinearGradient(0, WORLD_H - 58, 0, WORLD_H);
    mistGrad.addColorStop(0, `rgba(${mistColor}, 0)`);
    mistGrad.addColorStop(0.65, `rgba(${mistColor}, 0.11)`);
    mistGrad.addColorStop(1, `rgba(${mistColor}, 0.22)`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(mistDrift - 36, WORLD_H - 58, WORLD_W + 72, 58);
  }

  // 3. Subtle cinematic vignette framing (keeps center bright and characters crisp!)
  const vig = ctx.createRadialGradient(
    WORLD_W * 0.5,
    WORLD_H * 0.52,
    WORLD_W * 0.34,
    WORLD_W * 0.5,
    WORLD_H * 0.52,
    WORLD_W * 0.62
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, timeOfDay === 'night' ? 'rgba(6, 10, 24, 0.36)' : 'rgba(10, 18, 16, 0.18)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  ctx.restore();
}
