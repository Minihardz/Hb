import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAutoBgmTrackId } from './bgmEngine';

test('resolveAutoBgmTrackId switches immediately to demonic soundtrack when on Demonic Path', () => {
  assert.equal(
    resolveAutoBgmTrackId({
      inLobby: false,
      locationId: 'village',
      cultivationPath: 'demonic',
    }),
    'demonic_corruption'
  );

  assert.equal(
    resolveAutoBgmTrackId({
      inLobby: false,
      locationId: 'moon_sect',
      cultivationPath: 'demonic',
      isTraveling: true,
    }),
    'demonic_corruption'
  );
});

test('resolveAutoBgmTrackId switches to intense abyss_tribulation during Demonic Path breakthrough ceremony', () => {
  assert.equal(
    resolveAutoBgmTrackId({
      inLobby: false,
      locationId: 'village',
      cultivationPath: 'demonic',
      isBreakthroughCeremony: true,
    }),
    'abyss_tribulation'
  );

  assert.equal(
    resolveAutoBgmTrackId({
      inLobby: false,
      locationId: 'crimson_abyss',
      cultivationPath: 'demonic',
    }),
    'abyss_tribulation'
  );
});

test('resolveAutoBgmTrackId restores normal location tracks when returning to Orthodox Path', () => {
  assert.equal(
    resolveAutoBgmTrackId({
      inLobby: false,
      locationId: 'village',
      cultivationPath: 'orthodox',
      karma: 10,
    }),
    'village_pastoral'
  );

  assert.equal(
    resolveAutoBgmTrackId({
      inLobby: false,
      locationId: 'moon_sect',
      cultivationPath: 'orthodox',
      isBreakthroughCeremony: true,
    }),
    'moon_sect_sword'
  );

  assert.equal(
    resolveAutoBgmTrackId({
      inLobby: true,
      cultivationPath: 'demonic',
    }),
    'title_dawn'
  );
});
