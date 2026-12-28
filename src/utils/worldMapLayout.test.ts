import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCATIONS } from '../data/lore.ts';
import { createRandomizedGame } from '../engine/gameEngine.ts';
import {
  resolveWorldMapNodes,
  WORLD_MAP_PIN_LAYOUTS,
  WORLD_MAP_ROUTES,
} from './worldMapLayout.ts';

test('every LOCATIONS entry has a unique, in-bounds illustrated map coordinate without overlapping pins', () => {
  for (const loc of LOCATIONS) {
    const pin = WORLD_MAP_PIN_LAYOUTS[loc.id];
    assert.ok(pin, `Missing map pin layout for ${loc.id}`);
    assert.ok(pin.xPct >= 8 && pin.xPct <= 92, `xPct out of safe bounds for ${loc.id}: ${pin.xPct}`);
    assert.ok(pin.yPct >= 10 && pin.yPct <= 88, `yPct out of safe bounds for ${loc.id}: ${pin.yPct}`);
    assert.ok(pin.shortLabel.trim().length > 0);
  }

  // Ensure no two pins sit too close to each other (< 10% Euclidean distance)
  const pins = Object.values(WORLD_MAP_PIN_LAYOUTS);
  for (let i = 0; i < pins.length; i++) {
    for (let j = i + 1; j < pins.length; j++) {
      const dx = pins[i].xPct - pins[j].xPct;
      const dy = pins[i].yPct - pins[j].yPct;
      const dist = Math.hypot(dx, dy);
      assert.ok(
        dist >= 10,
        `Pins ${pins[i].id} and ${pins[j].id} are too close (${dist.toFixed(1)}%)`
      );
    }
  }
});

test('all WORLD_MAP_ROUTES reference valid location IDs', () => {
  const validIds = new Set(LOCATIONS.map((l) => l.id));
  assert.ok(WORLD_MAP_ROUTES.length >= 8);
  for (const r of WORLD_MAP_ROUTES) {
    assert.ok(validIds.has(r.from), `Invalid route.from: ${r.from}`);
    assert.ok(validIds.has(r.to), `Invalid route.to: ${r.to}`);
    assert.notEqual(r.from, r.to);
  }
});

test('resolveWorldMapNodes reflects current location, unlocked areas, and palace access locks accurately', () => {
  const mortalState = createRandomizedGame('อาหมิง', { playerId: 'test_map_1' });
  mortalState.cultivationUnlocked = false;
  mortalState.officialRank = 0;
  mortalState.locationId = 'village';
  if (mortalState.royalSuccession) {
    mortalState.royalSuccession.isRoyal = false;
  }

  const nodes = resolveWorldMapNodes(mortalState);
  assert.equal(nodes.length, LOCATIONS.length);

  const village = nodes.find((n) => n.location.id === 'village');
  assert.equal(village?.isHere, true);
  assert.equal(village?.unlocked, true);

  const palace = nodes.find((n) => n.location.id === 'imperial_palace');
  assert.equal(palace?.unlocked, false);
  assert.ok(palace?.lockReason.includes('เชื้อพระวงศ์') || palace?.lockReason.includes('ขุนนาง'));

  const bedchamber = nodes.find((n) => n.location.id === 'royal_bedchamber');
  assert.equal(bedchamber?.unlocked, false);

  const moonSect = nodes.find((n) => n.location.id === 'moon_sect');
  assert.equal(moonSect?.unlocked, true);
});
