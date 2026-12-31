import type { CharacterPose } from '../types/game';

/**
 * Spring-damped character & ambient physics engine for players, NPCs,
 * clothing/hair wind sway, landing squash-and-stretch, autonomous NPC strolling,
 * and weather/qi particle physics.
 */

export interface CharacterPhysicsPose {
  /** Subtle spring-damped horizontal displacement (logical canvas px) */
  offsetX: number;
  /** Vertical bounce / float / footstep bob (logical canvas px) */
  offsetY: number;
  /** Current horizontal velocity (logical px/frame) */
  vx: number;
  /** Current vertical velocity (logical px/frame) */
  vy: number;
  /** Area-preserving horizontal squash/stretch scale around 1.0 */
  scaleX: number;
  /** Area-preserving vertical squash/stretch + breathing scale around 1.0 */
  scaleY: number;
  /** Dynamic body lean / tilt in radians driven by velocity & pose */
  tiltRad: number;
  /** Continuous wind force (-1..1) driving hair, ribbons, capes & robe hems */
  windSway: number;
  /** Secondary wave phase for trailing sashes/ribbons */
  ribbonWave: number;
  /** Eye blink factor (0 = open, 1 = closed) */
  blinkAmount: number;
  /** Shadow scale factor (shrinks softly as character rises off the ground) */
  shadowScale: number;
}

export interface ActorSpringBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  squash: number;
  squashVel: number;
  tilt: number;
  tiltVel: number;
  wasAirborne: boolean;
  lastPose: CharacterPose;
  facing: 'left' | 'right';
}

export interface NpcAutonomousState {
  npcId: string;
  body: ActorSpringBody;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  pauseTimer: number;
  pose: CharacterPose;
  facing: 'left' | 'right';
  seed: number;
}

export interface AmbientPhysicsParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rotation: number;
  vRot: number;
  phase: number;
  life: number;
  maxLife: number;
  kind: 'petal' | 'leaf' | 'snow' | 'rain' | 'firefly' | 'ember' | 'qi_mote';
  color: string;
}

export function createActorSpringBody(x: number, y: number, facing: 'left' | 'right' = 'right'): ActorSpringBody {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    squash: 1,
    squashVel: 0,
    tilt: 0,
    tiltVel: 0,
    wasAirborne: false,
    lastPose: 'idle',
    facing,
  };
}

/**
 * Computes a natural staggered eye-blink factor (0 = open, 1 = fully closed).
 */
export function computeNaturalBlink(tick: number, seed = 0): number {
  const period = 210 + (Math.abs(Math.floor(seed)) % 95);
  const local = ((Math.floor(tick) + Math.abs(Math.floor(seed * 37))) % period + period) % period;
  if (local < 4) return local / 4;
  if (local < 7) return 1;
  if (local < 11) return 1 - (local - 7) / 4;
  return 0;
}

/**
 * Computes seasonal & movement-coupled wind sway (-1.2 .. +1.2).
 */
export function computeWindSway(
  tick: number,
  velocityX = 0,
  seasonWindStrength = 1,
  seed = 0
): number {
  const baseGust =
    Math.sin(tick * 0.042 + seed) * 0.55 +
    Math.sin(tick * 0.097 + seed * 1.7) * 0.28 +
    Math.cos(tick * 0.021 + seed * 0.4) * 0.17;
  const moveDrag = Math.max(-0.85, Math.min(0.85, -velocityX * 0.28));
  return Math.max(-1.4, Math.min(1.4, baseGust * seasonWindStrength + moveDrag));
}

/**
 * Advances a spring-damper physics body toward (targetX, targetY) and outputs
 * smooth area-preserving squash-and-stretch, velocity lean, breathing, and wind sway.
 */
export function stepActorSpringBody(
  body: ActorSpringBody,
  targetX: number,
  targetY: number,
  pose: CharacterPose,
  tick: number,
  options?: {
    windStrength?: number;
    seed?: number;
    isAirborne?: boolean;
    facing?: 'left' | 'right';
    stiffness?: number;
    damping?: number;
  }
): CharacterPhysicsPose {
  const windStrength = options?.windStrength ?? 1.0;
  const seed = options?.seed ?? 0;
  const isAirborne =
    options?.isAirborne ?? (pose === 'qinggong' || pose === 'sword_flight');
  const stiffness = options?.stiffness ?? 0.16;
  const damping = options?.damping ?? 0.72;

  // Teleport guard when switching scenes (large jump)
  const dx = targetX - body.x;
  const dy = targetY - body.y;
  if (Math.abs(dx) > 120 || Math.abs(dy) > 90) {
    body.x = targetX;
    body.y = targetY;
    body.vx = 0;
    body.vy = 0;
    body.squash = 1;
    body.squashVel = 0;
    body.tilt = 0;
    body.tiltVel = 0;
  } else {
    body.vx = (body.vx + dx * stiffness) * damping;
    body.vy = (body.vy + dy * stiffness) * damping;
    body.x += body.vx;
    body.y += body.vy;
  }

  // Detect landing impact or sword-strike impulse for authentic squash-and-stretch
  if (body.wasAirborne && !isAirborne) {
    body.squashVel -= 0.085;
  } else if (!body.wasAirborne && isAirborne) {
    body.squashVel += 0.075;
  }
  if (pose === 'sword' && body.lastPose !== 'sword') {
    body.squashVel -= 0.05;
  }
  body.wasAirborne = isAirborne;
  body.lastPose = pose;
  if (options?.facing) {
    body.facing = options.facing;
  }

  // Spring-damper for squash/stretch returning to 1.0
  const squashForce = (1.0 - body.squash) * 0.24;
  body.squashVel = (body.squashVel + squashForce) * 0.74;
  body.squash = Math.max(0.84, Math.min(1.16, body.squash + body.squashVel));

  // Pose-specific secondary dynamics
  let breathScale = 1 + Math.sin(tick * 0.075 + seed) * 0.015;
  let stepBobY = 0;
  let targetTilt = Math.max(-0.11, Math.min(0.11, body.vx * 0.032));

  if (pose === 'walk') {
    const stride = Math.abs(Math.sin(tick * 0.22 + seed));
    stepBobY = -stride * 1.8;
    breathScale += (stride - 0.5) * 0.028;
    targetTilt += (body.facing === 'right' ? 1 : -1) * 0.032;
  } else if (pose === 'meditate') {
    // Gentle weightless levitation breathing
    stepBobY = Math.sin(tick * 0.065 + seed) * 1.8 - 1.2;
    breathScale = 1 + Math.sin(tick * 0.065 + seed) * 0.02;
    targetTilt = Math.sin(tick * 0.03 + seed) * 0.012;
  } else if (pose === 'sword') {
    const lunge = Math.sin(tick * 0.26 + seed);
    stepBobY = -Math.abs(lunge) * 1.4;
    targetTilt = (body.facing === 'right' ? 1 : -1) * (0.04 + lunge * 0.055);
    breathScale = 1 + Math.abs(lunge) * 0.025;
  } else if (pose === 'qinggong' || pose === 'sword_flight') {
    stepBobY = Math.sin(tick * 0.11 + seed) * 3.0;
    targetTilt = (body.facing === 'right' ? 1 : -1) * 0.075 + Math.sin(tick * 0.08 + seed) * 0.025;
  } else if (pose === 'sleep') {
    breathScale = 1 + Math.sin(tick * 0.045 + seed) * 0.022;
    targetTilt = 0;
  }

  // Smooth spring tilt
  body.tiltVel = (body.tiltVel + (targetTilt - body.tilt) * 0.2) * 0.72;
  body.tilt = Math.max(-0.16, Math.min(0.16, body.tilt + body.tiltVel));

  const finalScaleY = Math.max(0.86, Math.min(1.14, body.squash * breathScale));
  const finalScaleX = 1 / Math.sqrt(finalScaleY);
  const windSway = computeWindSway(tick, body.vx, windStrength, seed);
  const ribbonWave = tick * 0.14 + seed * 2.1;
  const blinkAmount = pose === 'sleep' || pose === 'meditate' ? 0 : computeNaturalBlink(tick, seed);
  const elevation = Math.max(0, -stepBobY + (isAirborne ? 14 : 0));
  const shadowScale = Math.max(0.55, 1 - elevation * 0.018);

  return {
    offsetX: body.x - targetX,
    offsetY: body.y - targetY + stepBobY,
    vx: body.vx,
    vy: body.vy,
    scaleX: finalScaleX,
    scaleY: finalScaleY,
    tiltRad: body.tilt,
    windSway,
    ribbonWave,
    blinkAmount,
    shadowScale,
  };
}

/**
 * Deterministic lightweight physics pose for preview/avatar canvases that don't
 * maintain a persistent ActorSpringBody ref.
 */
export function computeDeterministicPhysicsPose(
  pose: CharacterPose,
  facing: 'left' | 'right',
  tick: number,
  seed = 0,
  windStrength = 0.85
): CharacterPhysicsPose {
  const breath = Math.sin(tick * 0.07 + seed) * 0.014;
  let offsetY = 0;
  let tiltRad = 0;
  let squash = 1 + breath;
  const dir = facing === 'right' ? 1 : -1;

  if (pose === 'walk') {
    const stride = Math.abs(Math.sin(tick * 0.22 + seed));
    offsetY = -stride * 1.6;
    squash = 1 + (stride - 0.5) * 0.025;
    tiltRad = dir * 0.03;
  } else if (pose === 'meditate') {
    offsetY = Math.sin(tick * 0.065 + seed) * 1.6 - 0.8;
    squash = 1 + Math.sin(tick * 0.065 + seed) * 0.018;
  } else if (pose === 'sword') {
    const lunge = Math.sin(tick * 0.24 + seed);
    offsetY = -Math.abs(lunge) * 1.2;
    tiltRad = dir * (0.04 + lunge * 0.045);
  } else if (pose === 'qinggong' || pose === 'sword_flight') {
    offsetY = Math.sin(tick * 0.11 + seed) * 2.6;
    tiltRad = dir * 0.065;
  }

  const scaleY = Math.max(0.9, Math.min(1.1, squash));
  const scaleX = 1 / Math.sqrt(scaleY);
  const windSway = computeWindSway(tick, pose === 'walk' ? dir * 0.8 : 0, windStrength, seed);

  return {
    offsetX: 0,
    offsetY,
    vx: pose === 'walk' ? dir * 0.6 : 0,
    vy: 0,
    scaleX,
    scaleY,
    tiltRad,
    windSway,
    ribbonWave: tick * 0.14 + seed * 1.9,
    blinkAmount: pose === 'sleep' || pose === 'meditate' ? 0 : computeNaturalBlink(tick, seed),
    shadowScale: pose === 'qinggong' || pose === 'sword_flight' ? 0.72 : 1,
  };
}

/**
 * Autonomous living physics controller for NPCs standing in scenes:
 * smoothly wanders within a safe zone, pauses to breathe/meditate/observe,
 * and naturally turns to face the player when nearby.
 */
export function createNpcAutonomousState(
  npcId: string,
  homeX: number,
  homeY: number,
  seed: number
): NpcAutonomousState {
  return {
    npcId,
    body: createActorSpringBody(homeX, homeY, 'left'),
    homeX,
    homeY,
    targetX: homeX,
    targetY: homeY,
    pauseTimer: 60 + (Math.abs(seed) % 90),
    pose: 'idle',
    facing: 'left',
    seed,
  };
}

export function stepNpcAutonomousPhysics(
  npc: NpcAutonomousState,
  homeX: number,
  homeY: number,
  playerX: number,
  tick: number,
  options?: {
    canMeditate?: boolean;
    canTrainSword?: boolean;
    patrolRadius?: number;
    minX?: number;
    maxX?: number;
    windStrength?: number;
  }
): { x: number; feetY: number; pose: CharacterPose; facing: 'left' | 'right'; physics: CharacterPhysicsPose } {
  const patrolRadius = options?.patrolRadius ?? 24;
  const minX = options?.minX ?? Math.max(42, homeX - patrolRadius);
  const maxX = options?.maxX ?? Math.min(286, homeX + patrolRadius);

  // Re-anchor smoothly if scene changed
  if (Math.abs(npc.homeX - homeX) > 40 || Math.abs(npc.homeY - homeY) > 40) {
    npc.homeX = homeX;
    npc.homeY = homeY;
    npc.targetX = homeX;
    npc.targetY = homeY;
    npc.body.x = homeX;
    npc.body.y = homeY;
    npc.body.vx = 0;
    npc.body.vy = 0;
    npc.pauseTimer = 70;
    npc.pose = 'idle';
  }

  const distToTarget = Math.abs(npc.targetX - npc.body.x);
  if (distToTarget > 1.8) {
    npc.pose = 'walk';
    npc.facing = npc.targetX >= npc.body.x ? 'right' : 'left';
  } else {
    if (npc.pose === 'walk') {
      npc.pose = 'idle';
      npc.pauseTimer = 90 + ((Math.floor(tick * 13 + npc.seed * 7) % 110) + 110) % 110;
    }
    npc.pauseTimer -= 1;

    // Face player naturally when idling nearby
    if (npc.pose === 'idle') {
      npc.facing = playerX < npc.body.x ? 'left' : 'right';
    }

    if (npc.pauseTimer <= 0) {
      // Deterministic pseudo-random choice for next natural behavior
      const roll = Math.abs(Math.sin(tick * 0.17 + npc.seed * 3.1));
      if (options?.canMeditate && roll < 0.28) {
        npc.pose = 'meditate';
        npc.pauseTimer = 170;
      } else if (options?.canTrainSword && roll >= 0.28 && roll < 0.44) {
        npc.pose = 'sword';
        npc.pauseTimer = 120;
      } else {
        // Stroll to a new spot around anchor avoiding overlapping player directly
        const rawOffset = (Math.sin(tick * 0.11 + npc.seed * 5.7) * 0.85) * patrolRadius;
        let nextX = Math.max(minX, Math.min(maxX, homeX + rawOffset));
        if (Math.abs(nextX - playerX) < 28) {
          nextX = playerX < homeX ? Math.min(maxX, playerX + 34) : Math.max(minX, playerX - 34);
        }
        npc.targetX = nextX;
        npc.targetY = homeY + Math.cos(tick * 0.09 + npc.seed) * 2.5;
        npc.pose = 'walk';
      }
    }
  }

  const physics = stepActorSpringBody(
    npc.body,
    npc.targetX,
    npc.targetY,
    npc.pose,
    tick,
    {
      windStrength: options?.windStrength ?? 1.0,
      seed: npc.seed,
      facing: npc.facing,
      stiffness: npc.pose === 'walk' ? 0.045 : 0.12,
      damping: npc.pose === 'walk' ? 0.78 : 0.72,
    }
  );

  return {
    x: npc.body.x,
    feetY: npc.body.y,
    pose: npc.pose,
    facing: npc.facing,
    physics,
  };
}

/**
 * Creates a pool of physics-driven ambient particles (petals, snow, rain, embers, fireflies).
 */
export function createAmbientParticlePool(count: number, worldW: number, worldH: number): AmbientPhysicsParticle[] {
  return Array.from({ length: count }, (_, i) => ({
    x: ((i * 73.7) % worldW),
    y: ((i * 41.3) % worldH),
    vx: -0.25 + (i % 5) * 0.12,
    vy: 0.25 + (i % 4) * 0.14,
    size: 1.5 + (i % 3) * 0.9,
    alpha: 0.45 + (i % 5) * 0.1,
    rotation: (i * 0.9) % (Math.PI * 2),
    vRot: ((i % 2 === 0 ? 1 : -1) * (0.02 + (i % 4) * 0.012)),
    phase: i * 1.13,
    life: i * 17,
    maxLife: 180 + (i % 7) * 35,
    kind: 'petal',
    color: '#FBCFE8',
  }));
}

export function stepAmbientParticles(
  pool: AmbientPhysicsParticle[],
  worldW: number,
  worldH: number,
  kind: AmbientPhysicsParticle['kind'],
  tick: number,
  windStrength = 1.0
): void {
  const windGust = Math.sin(tick * 0.03) * 0.45 * windStrength;
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    p.kind = kind;
    p.life += 1;

    if (kind === 'rain') {
      p.vx = -0.85 - windGust * 0.9;
      p.vy = 4.6 + (i % 4) * 0.65;
      p.x += p.vx;
      p.y += p.vy;
    } else if (kind === 'snow') {
      const flutter = Math.sin(tick * 0.055 + p.phase) * 0.32;
      p.vx = p.vx * 0.92 + (windGust * 0.35 + flutter) * 0.08;
      p.vy = Math.min(0.85, p.vy * 0.95 + 0.035);
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot * 0.5;
    } else if (kind === 'petal' || kind === 'leaf') {
      // Gravity + aerodynamic flutter + wind turbulence
      const flutter = Math.sin(tick * 0.08 + p.phase) * 0.52;
      const lift = Math.cos(tick * 0.065 + p.phase) * 0.14;
      p.vx = p.vx * 0.9 + (windGust * 0.65 - 0.35 + flutter) * 0.1;
      p.vy = Math.max(0.18, Math.min(1.15, p.vy * 0.94 + 0.038 + lift * 0.2));
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot + flutter * 0.04;
    } else if (kind === 'firefly' || kind === 'qi_mote') {
      // Buoyant wandering drift
      p.vx = p.vx * 0.92 + Math.sin(tick * 0.045 + p.phase * 1.7) * 0.06;
      p.vy = p.vy * 0.92 + Math.cos(tick * 0.038 + p.phase) * 0.05 - (kind === 'qi_mote' ? 0.025 : 0);
      p.x += p.vx;
      p.y += p.vy;
    } else if (kind === 'ember') {
      // Upward thermal convection with swirling sparks
      p.vx = p.vx * 0.9 + (Math.sin(tick * 0.09 + p.phase) * 0.45 + windGust * 0.35) * 0.12;
      p.vy = Math.max(-1.45, p.vy * 0.94 - 0.045);
      p.x += p.vx;
      p.y += p.vy;
    }

    // Wrap cleanly around world boundaries
    if (p.x < -12) p.x = worldW + 10;
    if (p.x > worldW + 12) p.x = -10;
    if (kind === 'ember' || kind === 'qi_mote') {
      if (p.y < -10) {
        p.y = worldH + 6;
        p.x = ((p.x + 97) % worldW + worldW) % worldW;
      }
      if (p.y > worldH + 12) p.y = worldH - 4;
    } else if (kind === 'firefly') {
      if (p.y < 16) p.vy = Math.abs(p.vy);
      if (p.y > worldH - 12) p.vy = -Math.abs(p.vy);
    } else {
      if (p.y > worldH + 10) {
        p.y = -8;
        p.x = ((p.x + 53 + windGust * 30) % worldW + worldW) % worldW;
      }
    }
  }
}
