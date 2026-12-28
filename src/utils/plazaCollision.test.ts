import test from 'node:test';
import assert from 'node:assert/strict';
import { computePlazaCollisionOffsets } from './plazaCollision';

test('leaves non-overlapping avatars untouched at their original coordinates', () => {
  const res = computePlazaCollisionOffsets([
    { playerId: 'p1', x: 120, y: 300, flyingSword: false },
    { playerId: 'p2', x: 260, y: 310, flyingSword: false },
  ]);

  const p1 = res.get('p1')!;
  const p2 = res.get('p2')!;
  assert.equal(p1.wasSeparated, false);
  assert.equal(p2.wasSeparated, false);
  assert.equal(p1.x, 120);
  assert.equal(p2.x, 260);
});

test('separates two avatars standing on the exact same coordinate deterministically', () => {
  const input = [
    { playerId: 'player_a', x: 400, y: 320, flyingSword: false },
    { playerId: 'player_b', x: 400, y: 320, flyingSword: false },
  ];
  const r1 = computePlazaCollisionOffsets(input);
  const r2 = computePlazaCollisionOffsets(input);

  const a = r1.get('player_a')!;
  const b = r1.get('player_b')!;
  assert.equal(a.wasSeparated, true);
  assert.equal(b.wasSeparated, true);
  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  assert.ok(dist >= 16, `expected overlapping avatars to separate clearly, got dist=${dist}`);
  // Deterministic across frames
  assert.equal(a.x, r2.get('player_a')!.x);
  assert.equal(a.y, r2.get('player_a')!.y);
});

test('fans out a 4-player stack and respects arena boundaries', () => {
  const res = computePlazaCollisionOffsets(
    [
      { playerId: 'p1', x: 42, y: 226, flyingSword: false },
      { playerId: 'p2', x: 42, y: 226, flyingSword: false },
      { playerId: 'p3', x: 43, y: 227, flyingSword: false },
      { playerId: 'p4', x: 42, y: 226, flyingSword: false },
    ],
    { minX: 40, maxX: 860, groundMinY: 225, maxY: 455 }
  );

  for (const [, pos] of res) {
    assert.ok(pos.x >= 40 && pos.x <= 860, `x out of bounds: ${pos.x}`);
    assert.ok(pos.y >= 225 && pos.y <= 455, `y out of bounds: ${pos.y}`);
  }
  const uniquePositions = new Set(
    Array.from(res.values()).map((p) => `${Math.round(p.x)}:${Math.round(p.y)}`)
  );
  assert.equal(uniquePositions.size, 4);
});

test('does not push grounded players against airborne flying-sword cultivators', () => {
  const res = computePlazaCollisionOffsets([
    { playerId: 'ground_1', x: 300, y: 260, flyingSword: false },
    { playerId: 'fly_1', x: 300, y: 260, flyingSword: true },
  ]);

  assert.equal(res.get('ground_1')!.wasSeparated, false);
  assert.equal(res.get('fly_1')!.wasSeparated, false);
});
