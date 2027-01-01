import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AGE_STAGE_LIST,
  getAgeStageForYears,
  normalizeAppearance,
  OUTFIT_ARCHETYPES,
} from '../data/appearancePresets.ts';
import { VISUAL_EFFECTS } from '../data/lore.ts';
import { createNewGame, updateCharacterAppearance } from '../engine/gameEngine.ts';
import {
  createActorSpringBody,
  createAmbientParticlePool,
  createNpcAutonomousState,
  stepActorSpringBody,
  stepAmbientParticles,
  stepNpcAutonomousPhysics,
} from './characterPhysics.ts';

test('6 age stages map accurately across entire lifespan and immortal freeze', () => {
  assert.equal(AGE_STAGE_LIST.length, 6);
  assert.equal(getAgeStageForYears(0), 'infant');
  assert.equal(getAgeStageForYears(2), 'infant');
  assert.equal(getAgeStageForYears(3), 'child');
  assert.equal(getAgeStageForYears(8), 'child');
  assert.equal(getAgeStageForYears(9), 'youth');
  assert.equal(getAgeStageForYears(15), 'youth');
  assert.equal(getAgeStageForYears(16), 'adult');
  assert.equal(getAgeStageForYears(34), 'adult');
  assert.equal(getAgeStageForYears(35), 'middle_aged');
  assert.equal(getAgeStageForYears(54), 'middle_aged');
  assert.equal(getAgeStageForYears(55), 'elderly');
  assert.equal(getAgeStageForYears(78), 'elderly');
  // Immortal freeze preserves youthful adult appearance
  assert.equal(getAgeStageForYears(68, true), 'adult');
});

test('expanded 10 outfit archetypes normalize and apply via in-game wardrobe updateCharacterAppearance', () => {
  assert.ok(OUTFIT_ARCHETYPES.length >= 10);
  const newOutfitIds = ['scholar', 'merchant', 'swordsman', 'celestial', 'noble_elder'] as const;
  for (const id of newOutfitIds) {
    assert.ok(OUTFIT_ARCHETYPES.some((o) => o.id === id), `Missing outfit ${id}`);
    const norm = normalizeAppearance({ outfitId: id });
    assert.equal(norm.outfitId, id);
  }

  const base = createNewGame('หลินเฟิง', 'village_youth', ['quiet_zen']);
  const updated = updateCharacterAppearance(
    base,
    {
      outfitId: 'merchant',
      outfitPrimaryColor: '#8F5B22',
      outfitSecondaryColor: '#F7D774',
      headgearId: 'guan',
      autoOutfit: false,
    },
    'effect_celestial_dragon'
  );

  assert.equal(updated.appearance?.outfitId, 'merchant');
  assert.equal(updated.appearance?.autoOutfit, false);
  assert.equal(updated.appearance?.headgearId, 'guan');
  assert.equal(updated.activeEffectId, 'effect_celestial_dragon');
  // Original state remains immutable
  assert.notEqual(base.activeEffectId, 'effect_celestial_dragon');
});

test('VISUAL_EFFECTS includes realistic Celestial Dragon and Phoenix Flame effects', () => {
  assert.ok(VISUAL_EFFECTS.some((e) => e.id === 'effect_celestial_dragon'));
  assert.ok(VISUAL_EFFECTS.some((e) => e.id === 'effect_phoenix_flame'));
  assert.ok(VISUAL_EFFECTS.length >= 7);
});

test('characterPhysics spring-damper, autonomous NPC physics, and particle pool stay stable', () => {
  const body = createActorSpringBody(100, 140, 'right');
  let pose = stepActorSpringBody(body, 140, 140, 'walk', 1, { facing: 'right' });
  for (let t = 2; t <= 40; t++) {
    pose = stepActorSpringBody(body, 140, 140, 'walk', t, { facing: 'right' });
  }
  assert.ok(Math.abs(body.x - 140) < 2, `Spring should converge near 140, got ${body.x}`);
  assert.ok(pose.scaleX > 0.85 && pose.scaleX < 1.18);
  assert.ok(pose.scaleY > 0.85 && pose.scaleY < 1.18);
  assert.ok(Math.abs(pose.tiltRad) <= 0.16);

  // Landing squash impulse check (fly until stretched settles, then land!)
  for (let t = 41; t <= 52; t++) {
    stepActorSpringBody(body, 140, 120, 'qinggong', t, { isAirborne: true });
  }
  stepActorSpringBody(body, 140, 140, 'idle', 53, { isAirborne: false });
  const landed = stepActorSpringBody(body, 140, 140, 'idle', 54, { isAirborne: false });
  assert.ok(landed.scaleY < 0.99, `Landing should trigger soft squash, got ${landed.scaleY}`);

  // Autonomous NPC stays within patrol bounds
  const npc = createNpcAutonomousState('npc_test', 210, 140, 42);
  for (let t = 1; t <= 300; t++) {
    const step = stepNpcAutonomousPhysics(npc, 210, 140, 140, t, {
      canMeditate: true,
      patrolRadius: 24,
    });
    assert.ok(step.x >= 170 && step.x <= 255, `NPC x out of patrol bounds: ${step.x}`);
  }

  // Ambient particle pool stays bounded across weather types
  const pool = createAmbientParticlePool(24, 640, 320);
  for (const kind of ['petal', 'rain', 'leaf', 'snow', 'firefly', 'ember'] as const) {
    for (let t = 1; t <= 30; t++) {
      stepAmbientParticles(pool, 640, 320, kind, t, 1.1);
    }
    for (const p of pool) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
      assert.ok(p.x >= -20 && p.x <= 660);
      assert.ok(p.y >= -20 && p.y <= 340);
    }
  }
});

test('illustrated Chinese dragon maps orthodox->gold-flame and demonic->crimson-gold with continuous 3D spine geometry', async () => {
  const { DRAGON_PALETTES, resolveDragonVariantForPath, computeDragonSpineNodes } = await import(
    './immortalEffectsRenderer.ts'
  );

  // Path -> variant mapping
  assert.equal(resolveDragonVariantForPath('orthodox'), 'gold');
  assert.equal(resolveDragonVariantForPath(undefined), 'gold');
  assert.equal(resolveDragonVariantForPath('demonic'), 'crimson');

  // Palettes preserve distinct ink outlines, belly plates, and fiery manes
  assert.notEqual(DRAGON_PALETTES.gold.bodyCore, DRAGON_PALETTES.crimson.bodyCore);
  assert.notEqual(DRAGON_PALETTES.gold.belly, DRAGON_PALETTES.crimson.belly);
  assert.ok(DRAGON_PALETTES.crimson.inkOutline.startsWith('#'));
  assert.ok(DRAGON_PALETTES.gold.inkOutline.startsWith('#'));

  // 3D coil spine geometry stays finite, muscular at torso, tapered at tail, and front-pass dorsal points upward
  for (const facing of ['right', 'left'] as const) {
    for (const tick of [0, 24, 75, 160]) {
      const nodes = computeDragonSpineNodes(160, 326, 4.2, tick, { facing });
      assert.equal(nodes.length, 42);
      for (const n of nodes) {
        assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y) && Number.isFinite(n.z));
        assert.ok(Number.isFinite(n.dorsalX) && Number.isFinite(n.dorsalY));
        assert.ok(n.radius > 0);
      }
      // Torso thicker than tail tip (authentic serpentine taper, not uniform tube)
      assert.ok(nodes[10].radius > nodes[nodes.length - 1].radius * 2.5);
      // Tail curls upward relative to lower-body valley
      assert.ok(nodes[nodes.length - 1].y < nodes[Math.floor(nodes.length * 0.78)].y);
      // Spine spans both behind (z < 0) and in front (z >= 0) of character
      assert.ok(nodes.some((n) => n.z < 0), 'Dragon coil must wrap behind character');
      assert.ok(nodes.some((n) => n.z >= 0), 'Dragon coil must wrap in front of character');
    }
  }
});
