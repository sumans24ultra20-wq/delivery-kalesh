import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, WORLD } from '../js/data.js';
import {
  DEATHMATCH_SEGMENTS,
  DEATHMATCH_TIME,
  VEHICLE_META,
  generateWorld,
  interpolateY,
  findSegmentIndex,
  mulberry32,
} from '../js/track.js';

test('every city route builds deterministic race and deathmatch worlds', () => {
  for (const city of Object.values(CITIES)) {
    for (const route of city.routes) {
      const config = { city: city.id, route: route.id, mode: 'race', time: 'day', difficulty: 'full', seed: 123 };
      const race = generateWorld(config);

      assert.equal(race.segments.length, route.segments + 210, `${route.id} race segment count`);
      assert.equal(race.finishIndex, route.segments);
      assert.equal(race.finishZ, route.segments * WORLD.SEG_LEN);
      assert.equal(race.finishDist, race.finishZ - WORLD.PLAYER_Z);
      assert.ok(race.traffic.length > 0, `${route.id} has traffic`);
      assert.ok(race.pickups.length > 0, `${route.id} has pickups`);
      assert.ok(race.parcelStart.z > 0 && race.parcelStart.z < race.finishZ);
      assert.ok(Math.abs(race.parcelStart.x) <= WORLD.ROAD_HALF);
      for (const v of race.traffic.slice(0, 30)) {
        assert.ok(VEHICLE_META[v.kind], `unknown traffic kind ${v.kind}`);
        assert.ok(v.z >= 0 && v.z <= race.segments.length * WORLD.SEG_LEN);
        assert.ok(Math.abs(v.x) < WORLD.ROAD_HALF);
      }

      const again = generateWorld(config);
      assert.equal(again.finishZ, race.finishZ);
      assert.equal(again.parcelStart.z, race.parcelStart.z);
      assert.equal(again.parcelStart.x, race.parcelStart.x);
      assert.equal(again.traffic.length, race.traffic.length);
      assert.equal(again.pickups.length, race.pickups.length);
      assert.deepEqual(
        again.segments.map((s) => [s.curve, s.y1, s.y2]),
        race.segments.map((s) => [s.curve, s.y1, s.y2]),
      );

      const dm = generateWorld({
        city: city.id,
        route: route.id,
        mode: 'deathmatch',
        time: 'night',
        difficulty: 'chill',
        seed: 7,
      });
      assert.equal(dm.segments.length, DEATHMATCH_SEGMENTS, `${route.id} deathmatch segment count`);
      assert.equal(dm.finishZ, null);
      assert.equal(dm.finishDist, null);
      assert.equal(dm.mode, 'deathmatch');
      assert.ok(dm.traffic.length > 0);
      assert.ok(dm.pickups.length > 0);
    }
  }
});

test('road helpers are stable and seeded', () => {
  const randA = mulberry32(42);
  const randB = mulberry32(42);
  const seqA = Array.from({ length: 8 }, () => randA());
  const seqB = Array.from({ length: 8 }, () => randB());
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every((v) => v >= 0 && v < 1));
  assert.notEqual(mulberry32(42)(), mulberry32(43)());

  const track = generateWorld({
    city: 'bengaluru',
    route: 'silkshuffle',
    mode: 'race',
    time: 'day',
    difficulty: 'chill',
    seed: 5,
  });
  const segs = track.segments;
  assert.equal(findSegmentIndex(segs, -50), 0);
  assert.equal(findSegmentIndex(segs, segs.length * WORLD.SEG_LEN + 5000), segs.length - 1);
  const y = interpolateY(segs, 10 * WORLD.SEG_LEN + 50);
  assert.ok(Number.isFinite(y));
  assert.ok(y >= Math.min(segs[10].y1, segs[10].y2) - 1e-6);
  assert.ok(y <= Math.max(segs[10].y1, segs[10].y2) + 1e-6);
  assert.equal(DEATHMATCH_TIME, 75);
});
