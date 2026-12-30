import test from 'node:test';
import assert from 'node:assert/strict';
import { RaceSim } from '../js/sim.js';
import { CITIES, WORLD } from '../js/data.js';

function baseConfig(overrides = {}) {
  return {
    city: 'bengaluru',
    route: 'silkshuffle',
    mode: 'race',
    time: 'day',
    difficulty: 'chill',
    brand: 'haldi',
    playerName: 'TESTER',
    seed: 1,
    ...overrides,
  };
}

function runToEnd(sim, { dt = 1 / 30, maxSteps = 9000 } = {}) {
  let steps = 0;
  let countdownEvents = 0;
  let goEvents = 0;
  while (sim.state !== 'done' && steps < maxSteps) {
    sim.update(dt, sim.autopilotInput());
    for (const evt of sim.drainEvents()) {
      if (evt.type === 'countdown') countdownEvents++;
      if (evt.type === 'go') goEvents++;
    }
    steps++;
  }
  return { steps, countdownEvents, goEvents };
}

test('autopilot completes delivery races with sane, unique standings', () => {
  const cases = [
    { city: 'bengaluru', route: 'silkshuffle', seed: 1 },
    { city: 'bengaluru', route: 'mgroadblitz', seed: 2 },
    { city: 'delhi', route: 'puranidilli', seed: 1 },
    { city: 'delhi', route: 'chandnichowk', seed: 3 },
  ];

  for (const c of cases) {
    const sim = new RaceSim(baseConfig(c));
    const { steps, countdownEvents, goEvents } = runToEnd(sim);
    assert.equal(sim.state, 'done', `${c.route}/${c.seed} should finish (steps=${steps})`);
    assert.ok(steps < 9000, 'should finish before step cap');
    assert.equal(countdownEvents, 3, 'counts 3, 2, 1');
    assert.equal(goEvents, 1, 'one GO event');

    const r = sim.result;
    assert.ok(r, 'result is set');
    assert.equal(r.mode, 'race');
    assert.equal(r.total, 4);
    assert.equal(r.racers.length, 4);
    assert.deepEqual(r.racers.map((x) => x.rank), [1, 2, 3, 4]);
    assert.equal(r.racers.filter((x) => x.isPlayer).length, 1);
    assert.equal(r.player.rank, r.rank);
    assert.ok(r.time > 0);
    assert.ok(['win', 'lose'].includes(r.outcome));
    assert.ok(r.racers.every((x) => x.topSpeed >= 0 && x.punches >= 0 && x.holdTime >= 0));
    assert.equal(r.racers[0].isWinner, true);

    const delivered = r.racers.filter((x) => x.delivered);
    if (r.reason === 'empty') {
      assert.equal(delivered.length, 0);
      assert.equal(r.outcome, 'lose');
      assert.equal(r.rank, 4);
      assert.equal(r.racers[3].isPlayer, true);
    } else {
      assert.equal(delivered.length, 1, `${c.route}/${c.seed} exactly one delivery when not empty`);
      assert.equal(r.racers[0].delivered, true, 'winner is the delivered rider');
      assert.equal(r.racers[0].isWinner, true);
      assert.ok(['delivered', 'rival'].includes(r.reason));
      assert.equal(r.outcome === 'win', r.racers[0].isPlayer);
    }
  }
});

test('autopilot completes deathmatch and ranks by hold time', () => {
  for (const seed of [1, 2]) {
    const sim = new RaceSim(baseConfig({ mode: 'deathmatch', route: 'outerring', city: 'bengaluru', seed }));
    const { steps } = runToEnd(sim, { dt: 1 / 30, maxSteps: 4000 });
    assert.equal(sim.state, 'done', `deathmatch seed ${seed} finishes (steps=${steps})`);
    assert.ok(steps < 4000);
    const r = sim.result;
    assert.ok(r);
    assert.equal(r.mode, 'deathmatch');
    assert.equal(r.reason, 'hold');
    assert.equal(r.racers.length, 4);
    assert.deepEqual(r.racers.map((x) => x.rank), [1, 2, 3, 4]);

    for (let i = 1; i < r.racers.length; i++) {
      assert.ok(r.racers[i - 1].holdTime >= r.racers[i].holdTime, 'standings sorted by hold time');
    }
    assert.equal(r.outcome === 'win', r.racers[0].isPlayer);
    assert.equal(r.player.rank, r.rank);
    assert.ok(r.racers[0].holdTime > 0, 'somebody held the parcel');
    assert.ok(r.time >= 74 && r.time < 80, `deathmatch length ~75s, got ${r.time}`);
    assert.ok(r.timeLeft <= 0.05);
  }
});

test('an empty-handed finish is always a loss and ranks the player last', () => {
  const sim = new RaceSim(baseConfig({ seed: 11 }));
  sim.state = 'finishing';
  sim.finishReason = 'empty';
  sim.winnerId = null;
  sim.elapsed = 12.34;
  sim.parcel.state = 'carried';
  sim.parcel.carrier = sim.racers[2];
  sim.player.out = true;
  sim.player.finished = true;
  sim.player.finishTime = sim.elapsed;
  sim.player.dist = 6000;
  sim.racers[1].out = true;
  sim.racers[1].finished = true;
  sim.racers[1].finishTime = 10;
  sim.racers[2].dist = 5000;
  sim.racers[3].dist = 3000;

  const r = sim._buildResult();
  assert.equal(r.outcome, 'lose');
  assert.equal(r.reason, 'empty');
  assert.equal(r.rank, 4);
  assert.equal(r.racers[3].isPlayer, true);
  assert.equal(r.racers[3].out, true);
  assert.equal(r.racers[0].isPlayer, false);
  assert.equal(r.racers[0].delivered, false);
  assert.equal(r.racers[0].id, sim.racers[2].id, 'parcel carrier is first among the remaining field');
  assert.equal(r.winner.isPlayer, false);
});

test('lost parcels respawn ahead of the leader and before the finish', () => {
  const sim = new RaceSim(baseConfig({ seed: 4 }));
  sim.state = 'racing';
  for (const r of sim.racers) r.dist = 20000;
  sim.parcel.state = 'road';
  sim.parcel.carrier = null;
  sim.parcel.z = 400;
  sim._respawnLostParcel();

  const racerZs = sim.racers.map((r) => sim.worldZ(r));
  const leadZ = Math.max(...racerZs);
  assert.equal(sim.parcel.state, 'road');
  assert.ok(sim.parcel.z > leadZ + 1000, 'respawned ahead of the leader');
  assert.ok(sim.parcel.z < sim.finishZ - 60, 'respawned before the finish line');
  assert.ok(Math.abs(sim.parcel.x) <= WORLD.ROAD_HALF);
  assert.equal(sim.parcel.pickupCooldown, 0.35);
});

test('city catalog is playable end to end', () => {
  for (const city of Object.values(CITIES)) {
    assert.ok(city.routes.length >= 3);
    for (const route of city.routes) {
      assert.ok(route.name && route.from && route.to);
      assert.ok(route.km > 0 && route.segments > 100);
    }
  }
});
