/**
 * Pure deterministic collision separation (Collision Push) solver for Gathering Plaza avatars.
 * Prevents multiple players standing or walking onto identical coordinates from stacking
 * directly on top of one another on the 2D pixel canvas.
 */

export interface PlazaAvatarPositionInput {
  playerId: string;
  x: number;
  y: number;
  flyingSword?: boolean;
}

export interface PlazaCollisionOptions {
  minDistanceX?: number;
  minDistanceY?: number;
  minX?: number;
  maxX?: number;
  groundMinY?: number;
  skyMinY?: number;
  maxY?: number;
  iterations?: number;
}

export interface PlazaResolvedPosition {
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  wasSeparated: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function hashPlayerPairSeed(idA: string, idB: string): number {
  const s = `${idA}|${idB}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 360;
}

/**
 * Computes soft elliptical repulsion offsets so overlapping avatars fan out cleanly
 * around their shared coordinate without jitter or pushing across grounded/airborne layers.
 */
export function computePlazaCollisionOffsets(
  avatars: PlazaAvatarPositionInput[],
  options: PlazaCollisionOptions = {}
): Map<string, PlazaResolvedPosition> {
  const minDistX = options.minDistanceX ?? 34;
  const minDistY = options.minDistanceY ?? 18;
  const minX = options.minX ?? 40;
  const maxX = options.maxX ?? 860;
  const groundMinY = options.groundMinY ?? 225;
  const skyMinY = options.skyMinY ?? 58;
  const maxY = options.maxY ?? 455;
  const iterations = Math.max(1, Math.min(6, options.iterations ?? 3));

  const result = new Map<string, PlazaResolvedPosition>();
  if (avatars.length === 0) return result;

  // Deterministic ordering by playerId so pairs always resolve identically on every frame
  const working = [...avatars]
    .sort((a, b) => a.playerId.localeCompare(b.playerId))
    .map((av) => ({
      playerId: av.playerId,
      baseX: av.x,
      baseY: av.y,
      x: av.x,
      y: av.y,
      flyingSword: Boolean(av.flyingSword),
      separated: false,
    }));

  for (let iter = 0; iter < iterations; iter++) {
    let anyPush = false;
    for (let i = 0; i < working.length; i++) {
      for (let j = i + 1; j < working.length; j++) {
        const a = working[i];
        const b = working[j];

        // Grounded avatars and airborne flying-sword cultivators occupy separate vertical layers
        if (a.flyingSword !== b.flyingSword) continue;

        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const normX = dx / minDistX;
        const normY = dy / minDistY;
        const normDistSq = normX * normX + normY * normY;

        if (normDistSq >= 1) continue;

        anyPush = true;
        a.separated = true;
        b.separated = true;

        let ux: number;
        let uy: number;
        if (normDistSq < 0.0001) {
          // Exact overlap: pick a stable deterministic angle based on pair IDs
          const deg = hashPlayerPairSeed(a.playerId, b.playerId);
          const rad = (deg * Math.PI) / 180;
          ux = Math.cos(rad);
          uy = Math.sin(rad);
        } else {
          const normDist = Math.sqrt(normDistSq);
          ux = normX / normDist;
          uy = normY / normDist;
        }

        const normDist = Math.sqrt(normDistSq);
        const overlap = 1 - normDist;
        const pushX = ux * overlap * minDistX * 0.52;
        const pushY = uy * overlap * minDistY * 0.52;

        const minYForLayer = a.flyingSword ? skyMinY : groundMinY;
        a.x = clamp(a.x - pushX, minX, maxX);
        a.y = clamp(a.y - pushY, minYForLayer, maxY);
        b.x = clamp(b.x + pushX, minX, maxX);
        b.y = clamp(b.y + pushY, minYForLayer, maxY);
      }
    }
    if (!anyPush) break;
  }

  for (const w of working) {
    const offsetX = w.x - w.baseX;
    const offsetY = w.y - w.baseY;
    result.set(w.playerId, {
      x: w.x,
      y: w.y,
      offsetX,
      offsetY,
      wasSeparated: w.separated && (Math.abs(offsetX) > 0.25 || Math.abs(offsetY) > 0.25),
    });
  }

  return result;
}
