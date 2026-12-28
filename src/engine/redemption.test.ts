import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_EVENTS } from '../data/events';
import {
  createNewGame,
  enterDemonicPath,
  rehydrateGameState,
  resolveEventChoice,
} from './gameEngine';
import type { GameEventDefinition, GameState } from '../types/game';

function triggerEvent(state: GameState, evt: GameEventDefinition): GameState {
  assert.ok(evt.choices && evt.choices.length > 0, `Event ${evt.id} should have choices`);
  return {
    ...state,
    pendingEvent: {
      eventId: evt.id,
      title: evt.title,
      category: evt.category,
      rarity: evt.rarity,
      description: evt.description,
      sceneVisual: evt.sceneVisual,
      year: state.ageYears,
      month: state.ageMonths,
      choices: evt.choices,
    },
  };
}

function makeDemonicCultivator(): GameState {
  const base = createNewGame('หลินเฟิง', 'village_youth', []);
  const unlocked: GameState = {
    ...base,
    ageYears: 20,
    cultivationUnlocked: true,
    hasCultivationManual: true,
    spiritRoot: {
      inspected: true,
      hasRoot: true,
      elements: ['fire'],
      elementCount: 1,
      tierLabel: 'รากปราณสวรรค์เอกธาตุ',
    },
    lifestyleId: 'demonic_cultivation',
    lifeFocus: 'demonic',
    sectMembership: {
      sectId: 'crimson_sun',
      rankId: 'inner',
      contribution: 200,
      joinedYear: 18,
      lastMissionYear: 19,
      missionsUsedYear: 0,
      lastSermonYear: 19,
      lastSparYear: 19,
      lastMasterDecreeYear: 19,
      sectProsperity: 60,
      reputationInSect: 50,
    },
    spiritStones: 30,
  };
  return enterDemonicPath(unlocked);
}

test('3-chapter Demonic -> Orthodox redemption storyline converts path cleanly and unlocks title', () => {
  const ch1 = GAME_EVENTS.find((e) => e.id === 'evt_demonic_redemption_ch1');
  const ch2 = GAME_EVENTS.find((e) => e.id === 'evt_demonic_redemption_ch2');
  const ch3 = GAME_EVENTS.find((e) => e.id === 'evt_demonic_redemption_ch3');
  assert.ok(ch1 && ch2 && ch3, 'All 3 redemption chapters must exist');

  let state = makeDemonicCultivator();
  assert.equal(state.cultivationPath, 'demonic');
  assert.equal(state.lifestyleId, 'demonic_cultivation');
  assert.ok((state.karma ?? 0) < 0);

  // Only Ch1 should be eligible initially
  assert.equal(ch1.condition?.(state), true);
  assert.equal(ch2.condition?.(state), false);
  assert.equal(ch3.condition?.(state), false);

  // Resolve Ch1 -> stage 1
  state = triggerEvent(state, ch1);
  state = resolveEventChoice(state, ch1.choices![0]);
  assert.equal(state.redemptionStoryStage, 1);
  assert.equal(state.cultivationPath, 'demonic');
  assert.equal(ch1.condition?.(state), false);
  assert.equal(ch2.condition?.(state), true);
  assert.equal(ch3.condition?.(state), false);

  // Resolve Ch2 -> stage 2
  state = triggerEvent(state, ch2);
  state = resolveEventChoice(state, ch2.choices![0]);
  assert.equal(state.redemptionStoryStage, 2);
  assert.equal(ch2.condition?.(state), false);
  assert.equal(ch3.condition?.(state), true);

  // Resolve Ch3 -> returns to Orthodox, purifies karma, exits demonic lifestyle & demonic sect, unlocks title
  state = triggerEvent(state, ch3);
  state = resolveEventChoice(state, ch3.choices![0]);
  assert.equal(state.redemptionStoryStage, 3);
  assert.equal(state.cultivationPath, 'orthodox');
  assert.equal(state.lifestyleId, 'meditate');
  assert.equal(state.lifeFocus, 'cultivation');
  assert.ok((state.karma ?? 0) >= 25);
  assert.equal(state.sectMembership, null);
  assert.ok(state.unlockedTitleIds.includes('title_redeemed_saint'));
  assert.equal(state.title, 'ผู้หวนคืนสู่ธรรมะ');

  // Rehydration must preserve orthodox path & redemption stage
  const rehydrated = rehydrateGameState(state);
  assert.equal(rehydrated.cultivationPath, 'orthodox');
  assert.equal(rehydrated.redemptionStoryStage, 3);
});

test('Re-entering demonic path after redemption unlocks repeatable purification shrine', () => {
  const ch1 = GAME_EVENTS.find((e) => e.id === 'evt_demonic_redemption_ch1')!;
  const ch2 = GAME_EVENTS.find((e) => e.id === 'evt_demonic_redemption_ch2')!;
  const ch3 = GAME_EVENTS.find((e) => e.id === 'evt_demonic_redemption_ch3')!;
  const shrine = GAME_EVENTS.find((e) => e.id === 'evt_demonic_redemption_shrine');
  assert.ok(shrine, 'Repeatable redemption shrine event must exist');

  let state = makeDemonicCultivator();
  state = resolveEventChoice(triggerEvent(state, ch1), ch1.choices![0]);
  state = resolveEventChoice(triggerEvent(state, ch2), ch2.choices![0]);
  state = resolveEventChoice(triggerEvent(state, ch3), ch3.choices![0]);
  assert.equal(state.cultivationPath, 'orthodox');

  // Fall back to demonic path later
  state = enterDemonicPath(state);
  assert.equal(state.cultivationPath, 'demonic');
  assert.equal(state.redemptionStoryStage, 0);
  assert.equal(shrine.condition?.(state), true);

  // Use shrine to return to orthodox again
  state = resolveEventChoice(triggerEvent(state, shrine), shrine.choices![0]);
  assert.equal(state.cultivationPath, 'orthodox');
  assert.equal(state.redemptionStoryStage, 3);
  assert.ok((state.karma ?? 0) >= 25);
});
