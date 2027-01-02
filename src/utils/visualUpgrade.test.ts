import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AGE_STAGE_LIST,
  getAgeStageForYears,
  normalizeAppearance,
  OUTFIT_ARCHETYPES,
} from '../data/appearancePresets.ts';
import { SPIRIT_PETS, VISUAL_EFFECTS, getItemById, getSpiritPetById } from '../data/lore.ts';
import {
  advanceTravelStep,
  applyOutcome,
  createNewGame,
  equipSpiritPet,
  getBreakthroughChance,
  getCraftingSuccessRate,
  getCultivationBreakdown,
  getEffectiveStats,
  getPetBondLevel,
  getSpiritPetBonuses,
  getSpiritPetUnlockStatus,
  interactSpiritPet,
  startTravelToLocation,
  unlockSpiritPet,
  updateCharacterAppearance,
  useInventoryItem,
} from '../engine/gameEngine.ts';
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

test('Spirit Pets start locked, unlock via Egg or Ritual, and cannot be equipped before unlocking', () => {
  const fresh = createNewGame('อวิ๋นหลง', 'village_youth', ['quiet_zen']);
  assert.deepEqual(fresh.unlockedPetIds, []);
  assert.equal(fresh.activePetId, null);

  // Every Spirit Pet has acquisition paths, abilities, and a valid egg/seal item in ITEMS
  for (const pet of SPIRIT_PETS) {
    assert.ok(pet.acquisitionPaths.length >= 3, `Expected 3 acquisition paths for ${pet.id}`);
    assert.ok(pet.abilityHighlights.length >= 4, `Expected 4 ability highlights for ${pet.id}`);
    const eggDef = getItemById(pet.eggItemId);
    assert.ok(eggDef, `Missing egg item ${pet.eggItemId}`);
    assert.equal(eggDef.effects?.unlockSpiritPetId, pet.id);
  }

  // Cannot equip locked pet
  const tryEquipLocked = equipSpiritPet(fresh, 'pet_crimson_dragon');
  assert.equal(tryEquipLocked.activePetId, null);

  // Hatch Crimson Dragon Egg via useInventoryItem
  const withEgg = {
    ...fresh,
    inventory: [...fresh.inventory, { itemId: 'item_crimson_dragon_egg', quantity: 1 }],
  };
  const statusWithEgg = getSpiritPetUnlockStatus(withEgg, 'pet_crimson_dragon');
  assert.equal(statusWithEgg.canUnlockViaEgg, true);

  const hatched = useInventoryItem(withEgg, 'item_crimson_dragon_egg');
  assert.ok(hatched.unlockedPetIds?.includes('pet_crimson_dragon'));
  assert.equal(hatched.activePetId, 'pet_crimson_dragon');
  assert.equal(
    hatched.inventory.find((i) => i.itemId === 'item_crimson_dragon_egg'),
    undefined,
    'Egg item should be consumed on hatch'
  );

  // Unlock Golden Dragon via non-cultivator Royal Silver Ritual!
  const royal = createNewGame('หลี่เจิน', 'imperial_royal', ['quiet_zen']);
  const richRoyal = { ...royal, silver: 2000 };
  const goldenStatus = getSpiritPetUnlockStatus(richRoyal, 'pet_golden_dragon');
  assert.equal(goldenStatus.milestoneMet, true);
  assert.equal(goldenStatus.canUnlockViaSilver, true);
  const royalUnlocked = unlockSpiritPet(richRoyal, 'pet_golden_dragon', 'ritual_silver');
  assert.equal(royalUnlocked.success, true);
  assert.ok(royalUnlocked.nextState.unlockedPetIds?.includes('pet_golden_dragon'));
  assert.equal(royalUnlocked.nextState.silver, 500);
});

test('Spirit Pet bonding, active blessings, stat/travel/alchemy bonuses, and Phoenix Nirvana revive work end-to-end', () => {
  const base = createNewGame('เฟิงเหยียน', 'alchemy_heir', ['quiet_zen']);
  const cultivator = {
    ...base,
    ageYears: 20,
    cultivationUnlocked: true,
    hasCultivationManual: true,
    spiritRoot: {
      inspected: true,
      hasRoot: true,
      elements: ['fire'] as ('fire')[],
      elementCount: 1,
      tierLabel: 'รากปราณสวรรค์',
      multiplier: 1.8,
    },
    lifestyleId: 'meditate' as const,
    realmIndex: 12,
    spiritStones: 300,
    inventory: [
      ...base.inventory,
      { itemId: 'item_phoenix_nirvana_egg', quantity: 1 },
      { itemId: 'herb_spirit_grass', quantity: 2 },
    ],
  };

  const statsWithoutPet = getEffectiveStats(cultivator);
  const qiWithoutPet = getCultivationBreakdown(cultivator).monthlyQiGain;
  const btWithoutPet = getBreakthroughChance(cultivator);
  const alchemyWithoutPet = getCraftingSuccessRate(cultivator, 'alchemy', null);

  // Hatch Vermilion Phoenix
  const withPhoenix = useInventoryItem(cultivator, 'item_phoenix_nirvana_egg');
  assert.equal(withPhoenix.activePetId, 'pet_vermilion_phoenix');

  const statsWithPhoenix = getEffectiveStats(withPhoenix);
  assert.ok(statsWithPhoenix.mind > statsWithoutPet.mind, 'Phoenix should boost Mind');
  assert.ok(statsWithPhoenix.wisdom > statsWithoutPet.wisdom, 'Phoenix should boost Wisdom');
  assert.ok(
    getCultivationBreakdown(withPhoenix).monthlyQiGain > qiWithoutPet,
    'Phoenix should boost monthly Qi gain'
  );
  assert.ok(
    getBreakthroughChance(withPhoenix) >= btWithoutPet,
    'Phoenix should boost breakthrough chance'
  );
  assert.ok(
    getCraftingSuccessRate(withPhoenix, 'alchemy', null) > alchemyWithoutPet,
    'Phoenix should boost Alchemy success rate'
  );

  // Travel speed is faster while riding Phoenix vs no pet
  const plainTravel = startTravelToLocation(cultivator, 'golden_capital');
  const petTravel = startTravelToLocation(withPhoenix, 'golden_capital');
  const plainStep = advanceTravelStep(plainTravel).nextState.travelState?.progress ?? 0;
  const petStep = advanceTravelStep(petTravel).nextState.travelState?.progress ?? 0;
  assert.ok(petStep > plainStep, `Expected pet travel (${petStep}) > plain travel (${plainStep})`);

  // Petting + feeding raises Bond Level and scales stat bonuses further
  const petted = interactSpiritPet(withPhoenix, 'pet_vermilion_phoenix', 'pet');
  assert.equal(petted.success, true);
  // Cannot pet twice in same year
  assert.equal(interactSpiritPet(petted.nextState, 'pet_vermilion_phoenix', 'pet').success, false);
  const fed = interactSpiritPet(petted.nextState, 'pet_vermilion_phoenix', 'feed_stone');
  assert.equal(fed.success, true);
  assert.ok(getPetBondLevel(fed.nextState, 'pet_vermilion_phoenix') >= 2, 'Bond should level up to Lv.2');
  assert.ok(
    getEffectiveStats(fed.nextState).mind > statsWithPhoenix.mind,
    'Higher Bond Level should further scale pet stat bonuses'
  );

  // Annual blessing skill works once per year
  const injured = { ...fed.nextState, health: 30 };
  const blessed = interactSpiritPet(injured, 'pet_vermilion_phoenix', 'blessing');
  assert.equal(blessed.success, true);
  assert.equal(blessed.nextState.health, blessed.nextState.maxHealth);
  assert.equal(interactSpiritPet(blessed.nextState, 'pet_vermilion_phoenix', 'blessing').success, false);

  // Phoenix Nirvana Auto-Revive saves player from fatal damage and triggers 15-year cooldown
  assert.equal(getSpiritPetBonuses(blessed.nextState).canNirvanaRevive, true);
  const survived = applyOutcome(
    blessed.nextState,
    { logText: 'ถูกอสูรบรรพกาลโจมตีปางตาย!', healthDelta: -999 },
    'ศึกอสูรบรรพกาล',
    'legendary',
    'ทดสอบ',
    true
  );
  assert.equal(survived.phase, 'PLAYING', 'Phoenix Nirvana should prevent death');
  assert.ok(survived.health > 0, 'Phoenix Nirvana should restore HP');
  assert.equal(getSpiritPetBonuses(survived).canNirvanaRevive, false, 'Nirvana revive should enter cooldown');

  // Dismissing pet clears active bonuses cleanly
  const dismissed = equipSpiritPet(survived, null);
  assert.equal(dismissed.activePetId, null);
  assert.equal(getSpiritPetBonuses(dismissed).qiBonusPct, 0);
});

