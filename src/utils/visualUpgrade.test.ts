import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AGE_STAGE_LIST,
  getAgeStageForYears,
  normalizeAppearance,
  OUTFIT_ARCHETYPES,
} from '../data/appearancePresets.ts';
import { SPIRIT_PETS, VISUAL_EFFECTS, getSpiritPetById } from '../data/lore.ts';
import { createNewGame, updateCharacterAppearance } from '../engine/gameEngine.ts';
import {
  createActorSpringBody,
  createAmbientParticlePool,
  createNpcAutonomousState,
  createSpiritPetAutonomousState,
  stepActorSpringBody,
  stepAmbientParticles,
  stepNpcAutonomousPhysics,
  stepSpiritPetPhysics,
} from './characterPhysics.ts';
import { getPetMountRiderOffset } from './spiritPetRenderer.ts';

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

test('expanded 10 outfit archetypes & Spirit Pets apply via in-game wardrobe updateCharacterAppearance', () => {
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
    'effect_golden_lotus',
    'pet_crimson_dragon'
  );

  assert.equal(updated.appearance?.outfitId, 'merchant');
  assert.equal(updated.appearance?.autoOutfit, false);
  assert.equal(updated.appearance?.headgearId, 'guan');
  assert.equal(updated.activeEffectId, 'effect_golden_lotus');
  assert.equal(updated.activePetId, 'pet_crimson_dragon');
  // Original state remains immutable
  assert.notEqual(base.activeEffectId, 'effect_golden_lotus');
  assert.equal(base.activePetId, null);
});

test('Dragon and Phoenix moved from VISUAL_EFFECTS into SPIRIT_PETS with mount offsets', () => {
  // Dragon & Phoenix must NOT be in VISUAL_EFFECTS anymore
  assert.ok(!VISUAL_EFFECTS.some((e) => (e.id as string).includes('dragon')));
  assert.ok(!VISUAL_EFFECTS.some((e) => (e.id as string).includes('phoenix')));
  assert.equal(VISUAL_EFFECTS.length, 5);

  // All 3 Spirit Pets exist in SPIRIT_PETS
  assert.equal(SPIRIT_PETS.length, 3);
  for (const petId of ['pet_crimson_dragon', 'pet_golden_dragon', 'pet_vermilion_phoenix'] as const) {
    const meta = getSpiritPetById(petId);
    assert.ok(meta, `Missing Spirit Pet ${petId}`);
    assert.ok(meta.mountLabel.includes('ขี่'));
    const offRight = getPetMountRiderOffset(petId, 12, 2.0, 'right');
    const offLeft = getPetMountRiderOffset(petId, 12, 2.0, 'left');
    assert.ok(Number.isFinite(offRight.dx) && Number.isFinite(offRight.dy));
    assert.ok(offRight.dy < 0, 'Rider saddle must sit above mount center');
    assert.equal(Math.sign(offRight.dx), -Math.sign(offLeft.dx));
  }
});

test('Spirit Pet autonomous physics supports stand, walk left/right, fly, and sleep', () => {
  const pet = createSpiritPetAutonomousState('pet_golden_dragon', 110, 146);
  const seenPoses = new Set<string>();
  const seenFacing = new Set<string>();

  // Run full autonomous cycle outdoors while player stands idle
  for (let t = 1; t <= 950; t++) {
    const step = stepSpiritPetPhysics(pet, 156, 146, 'idle', t, {
      isIndoor: false,
      isNight: false,
    });
    seenPoses.add(step.pose);
    seenFacing.add(step.facing);
    assert.ok(step.x >= 34 && step.x <= 286, `Pet x out of bounds: ${step.x}`);
    assert.ok(Number.isFinite(step.feetY));
  }

  assert.ok(seenPoses.has('stand'), 'Pet must exhibit stand pose');
  assert.ok(seenPoses.has('walk'), 'Pet must exhibit walk pose');
  assert.ok(seenPoses.has('fly'), 'Pet must exhibit fly pose');
  assert.ok(seenPoses.has('sleep'), 'Pet must exhibit sleep pose');
  assert.ok(seenFacing.has('left') && seenFacing.has('right'), 'Pet must walk/face both left and right');

  // When player sleeps, pet walks over and curls up into sleep pose
  let sleepStep = stepSpiritPetPhysics(pet, 120, 146, 'sleep', 951);
  for (let t = 952; t <= 1120; t++) {
    sleepStep = stepSpiritPetPhysics(pet, 120, 146, 'sleep', t);
  }
  assert.equal(sleepStep.pose, 'sleep', 'Pet should curl up to sleep when player sleeps');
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
