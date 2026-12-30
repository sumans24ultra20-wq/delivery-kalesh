import {
  WORLD,
  BRANDS,
  RIVALS,
  DIFFICULTIES,
  getBrand,
  getCity,
  getRoute,
  HIT_WORDS,
  CRASH_WORDS,
  WIN_POPUPS,
} from './data.js';
import { generateWorld, DEATHMATCH_TIME, findSegmentIndex, mulberry32 } from './track.js';

const { PLAYER_Z, MAX_SPEED, SEG_LEN, LANES, KMH, MAX_X } = WORLD;

const ACCEL = MAX_SPEED / 3.6;
const BRAKE = MAX_SPEED * 2.05;
const BOOST_MULT = 1.3;
const BOOST_TIME = 3.2;
const SHIELD_TIME = 4.8;
const PARCEL_SLOW = 0.975;
const PUNCH_AHEAD = 1400;
const PUNCH_BACK = 700;
const PUNCH_DX = 0.44;
const PUNCH_CD = 0.95;
const PARCEL_PICK_Z = 680;
const PARCEL_PICK_X = 0.3;
const PICKUP_Z = 620;
const PICKUP_X = 0.33;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const approach = (v, target, maxDelta) => {
  if (v < target) return Math.min(target, v + maxDelta);
  if (v > target) return Math.max(target, v - maxDelta);
  return target;
};

export class RaceSim {
  constructor(config = {}) {
    this.config = {
      city: 'bengaluru',
      route: 'silkshuffle',
      mode: 'race',
      time: 'day',
      difficulty: 'full',
      playerName: 'Rider',
      brand: 'haldi',
      seed: 1,
      ...config,
    };
    this.city = getCity(this.config.city);
    this.route = getRoute(this.config.city, this.config.route);
    this.mode = this.config.mode;
    this.timeOfDay = this.config.time;
    this.difficulty = DIFFICULTIES[this.config.difficulty] || DIFFICULTIES.full;
    this.seed = (this.config.seed ?? ((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0)) >>> 0;
    this.rng = mulberry32((this.route.seed * 13 + this.seed) >>> 0);

    this.track = generateWorld({
      city: this.city.id,
      route: this.route.id,
      mode: this.mode,
      time: this.timeOfDay,
      difficulty: this.difficulty.id,
      seed: this.seed,
    });
    this.segments = this.track.segments;
    this.finishZ = this.track.finishZ;
    this.finishDist = this.track.finishDist;
    this.traffic = this.track.traffic;
    this.pickups = this.track.pickups;

    this.racers = this._makeRacers();
    this.player = this.racers[0];

    const start = this.track.parcelStart;
    this.parcel = {
      state: 'road',
      x: start.x,
      z: start.z,
      carrier: null,
      pickupCooldown: 0.15,
      bob: 0,
      lastDroppedBy: null,
    };

    this.state = 'countdown';
    this.countdown = 3.15;
    this._lastCount = 4;
    this.elapsed = 0;
    this.timeLeft = this.mode === 'deathmatch' ? DEATHMATCH_TIME : Infinity;
    this.clock = 0;
    this.finishTimer = 0;
    this.finishReason = null;
    this.winnerId = null;
    this.effects = [];
    this.events = [];
    this.result = null;
    this.shake = 0;
    this.flash = 0;
    this.flashColor = '#FF3B30';
    this.celebrate = 0;
    this.braking = false;
    this.playerOffroad = false;
    this._wantPunch = false;
    this._wantNitro = false;
    this.offroadToast = 0;
    this._silentFor = 0;
  }

  _makeRacers() {
    const brand = getBrand(this.config.brand);
    const name = (this.config.playerName || 'Rider').trim().slice(0, 14) || 'Rider';
    const mk = (data) => ({
      id: data.id,
      name: data.name,
      isPlayer: !!data.isPlayer,
      brand: data.brand,
      skill: data.skill ?? 1,
      aggression: data.aggression ?? 0,
      number: data.brand.number + data.id,
      dist: data.dist ?? 0,
      x: data.x ?? 0,
      targetX: data.x ?? 0,
      speed: 0,
      steer: 0,
      lean: 0,
      lane: 1,
      hasParcel: false,
      nitro: false,
      boost: 0,
      shield: 0,
      stun: 0,
      hitFlash: 0,
      punchTimer: 0,
      punchDir: 1,
      punchCooldown: 0,
      crashCooldown: 0,
      pickupCooldown: 0,
      think: 0,
      out: false,
      finished: false,
      delivered: false,
      finishTime: null,
      holdTime: 0,
      parcels: 0,
      punches: 0,
      pickups: 0,
      crashes: 0,
      topSpeed: 0,
      offroad: false,
    });

    const racers = [
      mk({ id: 0, name, isPlayer: true, brand, skill: 1, aggression: 0, dist: 0, x: 0 }),
    ];

    const others = BRANDS.filter((b) => b.id !== brand.id);
    const slots = [
      { x: -0.64, dist: 46 },
      { x: 0.64, dist: 102 },
      { x: -0.32, dist: 158 },
    ];
    const order = [0, 1, 2];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    others.forEach((b, i) => {
      const persona = RIVALS[b.id];
      const slot = slots[order[i]];
      racers.push(
        mk({
          id: i + 1,
          name: persona.name,
          brand: b,
          skill: clamp(persona.skill + this.difficulty.skill, 0.82, 0.985),
          aggression: clamp(persona.aggression + this.difficulty.aggression, 0.2, 1.2),
          dist: slot.dist,
          x: slot.x,
        }),
      );
    });
    // Grid order is shuffled for variety, but racer 0 is always the player.
    return racers;
  }

  worldZ(racer) {
    return PLAYER_Z + racer.dist;
  }

  emit(evt) {
    this.events.push(evt);
  }

  say(text, tone = 'info') {
    this.emit({ type: 'popup', text, tone });
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  pressPunch() {
    if (this.state === 'racing') this._wantPunch = true;
  }

  pressNitro() {
    if (this.state === 'racing') this._wantNitro = true;
  }

  update(dt, input = {}) {
    dt = clamp(dt, 0, 0.05);
    this.clock += dt;
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.flash = Math.max(0, this.flash - dt * 3.2);
    this.celebrate = Math.max(0, this.celebrate - dt);
    this.offroadToast = Math.max(0, this.offroadToast - dt);
    this._silentFor = Math.max(0, this._silentFor - dt);
    this._updateEffects(dt);

    if (this.state === 'countdown') {
      this.countdown -= dt;
      const n = Math.ceil(this.countdown);
      if (n !== this._lastCount && n > 0) {
        this._lastCount = n;
        this.emit({ type: 'countdown', n });
      }
      if (this.countdown <= 0) {
        this.countdown = 0;
        this.state = 'racing';
        this.emit({ type: 'go' });
      }
      return;
    }

    if (this.state === 'finishing') {
      this._stepFinishing(dt);
      return;
    }
    if (this.state !== 'racing') return;

    this.elapsed += dt;
    if (this.mode === 'deathmatch') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
    }
    this._stepRacing(dt, input);
  }

  _updateEffects(dt) {
    if (!this.effects.length) return;
    for (const fx of this.effects) fx.age += dt;
    this.effects = this.effects.filter((fx) => fx.age < fx.life);
  }

  addBurst(text, z, x, color = '#FFC400', opts = {}) {
    this.effects.push({
      kind: 'burst',
      text,
      z,
      x,
      color,
      age: 0,
      life: opts.life ?? 0.72,
      size: opts.size ?? 1,
      seed: this.rng() * 1000,
      yOff: opts.yOff ?? 0,
    });
    if (this.effects.length > 16) this.effects.shift();
  }

  _stepRacing(dt, input) {
    const player = this.player;

    for (const r of this.racers) this._tickRacer(r, dt);

    if (this._wantPunch) {
      this._wantPunch = false;
      this.tryPunch(player);
    }
    if (this._wantNitro) {
      this._wantNitro = false;
      this.useNitro(player);
    }

    this._movePlayer(dt, input);

    for (const r of this.racers) {
      if (r.isPlayer || r.out) continue;
      this._moveBot(r, dt);
    }

    for (const t of this.traffic) {
      t.z += t.speed * dt;
      if (t.hitCooldown > 0) t.hitCooldown = Math.max(0, t.hitCooldown - dt);
    }

    this._collideTraffic();
    this._collectPickups();
    this._updateParcel(dt);

    if (this.state !== 'racing') return;
    if (this.mode === 'race') this._checkRaceFinish();
    else if (this.timeLeft <= 0) {
      const standings = this._deathmatchStandings();
      this._beginFinish(standings[0], 'time');
    }
  }

  _tickRacer(r, dt) {
    r.stun = Math.max(0, r.stun - dt);
    r.hitFlash = Math.max(0, r.hitFlash - dt);
    r.punchTimer = Math.max(0, r.punchTimer - dt);
    r.punchCooldown = Math.max(0, r.punchCooldown - dt);
    r.crashCooldown = Math.max(0, r.crashCooldown - dt);
    r.pickupCooldown = Math.max(0, r.pickupCooldown - dt);
    r.boost = Math.max(0, r.boost - dt);
    r.shield = Math.max(0, r.shield - dt);
    r.speed = Math.max(0, r.speed);
  }

  _movePlayer(dt, input) {
    const p = this.player;
    const left = !!input.left;
    const right = !!input.right;
    this.braking = !!input.brake;
    const steerInput = (right ? 1 : 0) - (left ? 1 : 0);
    const speedRatio = clamp(p.speed / MAX_SPEED, 0, 1.35);
    const control = p.stun > 0 ? 0.3 : 1;

    p.steer = approach(p.steer, steerInput, dt * (steerInput === 0 ? 11 : 9));
    const steerRate = 1.62 * (0.55 + 0.45 * clamp(speedRatio, 0, 1));
    p.x += p.steer * steerRate * dt * control;
    p.x = clamp(p.x, -MAX_X, MAX_X);

    const offroad = Math.abs(p.x) > 1.0 && p.boost <= 0;
    p.offroad = offroad;

    let maxAllowed = MAX_SPEED;
    if (p.hasParcel) maxAllowed *= PARCEL_SLOW;
    if (p.boost > 0) maxAllowed *= BOOST_MULT;
    if (offroad) maxAllowed = Math.min(maxAllowed, MAX_SPEED * 0.56);
    if (p.stun > 0) maxAllowed = Math.min(maxAllowed, MAX_SPEED * 0.46);

    const braking = this.braking && p.boost <= 0;
    if (braking) {
      p.speed = Math.max(0, p.speed - BRAKE * dt);
    } else if (p.speed < maxAllowed) {
      const a = p.boost > 0 ? ACCEL * 2.3 : ACCEL * (p.stun > 0 ? 0.25 : 1);
      p.speed = Math.min(maxAllowed, p.speed + a * dt);
    } else {
      const drop = p.boost > 0 ? ACCEL * 0.6 : ACCEL * 1.25;
      p.speed = Math.max(maxAllowed, p.speed - drop * dt);
    }
    p.speed = clamp(p.speed, 0, MAX_SPEED * BOOST_MULT * 1.01);
    p.dist += p.speed * dt;
    p.topSpeed = Math.max(p.topSpeed, p.speed);

    const leanTarget = steerInput * clamp(speedRatio / 0.45, 0, 1);
    p.lean = approach(p.lean, leanTarget, dt * 7.5);

    if (offroad && p.speed > MAX_SPEED * 0.2) {
      this.shake = Math.max(this.shake, 0.12);
      if (this.offroadToast <= 0) {
        this.offroadToast = 2;
        this.say('ROAD PE WAPAS! Ped pe nahi, parcel pe dhyan do.', 'warn');
        this.emit({ type: 'sound', name: 'rumble' });
      }
    }
  }

  _moveBot(bot, dt) {
    bot.think -= dt;
    if (bot.think <= 0) {
      this._thinkBot(bot);
      bot.think = 0.2 + this.rng() * 0.17;
    }

    if (bot.stun > 0.25) {
      bot.lean = approach(bot.lean, 0, dt * 5);
    } else {
      const dx = bot.targetX - bot.x;
      const turn = clamp(dx * 4, -1, 1);
      const speedRatio = clamp(bot.speed / MAX_SPEED, 0, 1.3);
      const steerRate = (1.65 + Math.min(0.85, Math.abs(dx) * 2.1)) * (0.62 + 0.38 * clamp(speedRatio, 0, 1));
      bot.x = clamp(bot.x + clamp(dx, -1, 1) * steerRate * dt * (bot.stun > 0 ? 0.25 : 1), -1.08, 1.08);
      bot.lean = approach(bot.lean, turn * clamp(speedRatio / 0.45, 0, 1), dt * 7);
    }

    const gap = bot.dist - this.player.dist;
    const rubber = clamp(-gap / 52000, -1, 1) * 0.055;
    let factor = clamp(bot.skill + rubber, 0.82, 1.0);
    let target = MAX_SPEED * factor;
    if (bot.hasParcel) target *= PARCEL_SLOW;
    if (bot.boost > 0) target = Math.min(MAX_SPEED * BOOST_MULT, MAX_SPEED * factor * BOOST_MULT);
    if (bot.stun > 0) target = Math.min(target, MAX_SPEED * 0.42);

    if (bot.speed < target) {
      const a = bot.boost > 0 ? ACCEL * 2.3 : ACCEL * (bot.stun > 0 ? 0.25 : 0.94);
      bot.speed = Math.min(target, bot.speed + a * dt);
    } else {
      bot.speed = Math.max(target, bot.speed - ACCEL * 1.25 * dt);
    }
    bot.speed = clamp(bot.speed, 0, MAX_SPEED * BOOST_MULT * 1.01);
    bot.dist += bot.speed * dt;
    bot.topSpeed = Math.max(bot.topSpeed, bot.speed);
  }

  _laneDanger(bot, laneIdx, botZ) {
    const laneX = LANES[laneIdx];
    let danger = laneIdx === bot.lane ? -0.12 : 0;
    if (laneIdx === 1) danger -= 0.02;
    for (const t of this.traffic) {
      const dz = t.z - botZ;
      if (dz > 140 && dz < 11500 && Math.abs(t.x - laneX) < 0.41) {
        const near = 1 - dz / 11500;
        const cowFactor = t.kind === 'cow' ? 1.55 : 1;
        danger += (0.4 + near * 2.7) * (t.hitW + 0.21) * cowFactor;
      }
    }
    for (const other of this.racers) {
      if (other === bot || other.out) continue;
      const dz = this.worldZ(other) - botZ;
      if (dz > 80 && dz < 1500 && Math.abs(other.x - laneX) < 0.3) danger += 0.7;
    }
    return danger;
  }

  _bestLane(bot, botZ) {
    let best = bot.lane >= 0 ? bot.lane : 1;
    let bestDanger = Infinity;
    for (let i = 0; i < 3; i++) {
      const d = this._laneDanger(bot, i, botZ) + this.rng() * 0.05;
      if (d < bestDanger) {
        bestDanger = d;
        best = i;
      }
    }
    bot.lane = best;
    return LANES[best];
  }

  _thinkBot(bot) {
    const botZ = this.worldZ(bot);
    if (bot.nitro && bot.boost <= 0 && bot.stun <= 0.2 && this.rng() < 0.72) {
      this.useNitro(bot);
    }

    if (bot.punchCooldown <= 0 && bot.stun <= 0.2 && bot.boost <= 0) {
      const target = this.findPunchTarget(bot);
      if (target) {
        const aggr = bot.aggression;
        let prob = 0;
        if (target.hasParcel) prob = 0.36 + aggr * 0.6;
        else if (target.isPlayer) prob = aggr * 0.055;
        else prob = aggr * 0.03;
        if (this.rng() < prob) this.performPunch(bot, target);
      }
    }

    let targetX = this._bestLane(bot, botZ);
    const parcel = this.parcel;

    if (bot.hasParcel) {
      targetX = this._bestLane(bot, botZ);
    } else if (parcel.state === 'road') {
      const dz = parcel.z - botZ;
      if (dz > -350 && dz < 28000) {
        targetX = parcel.x;
        bot.lane = -1;
      }
    } else if (parcel.carrier && parcel.carrier !== bot) {
      const carrier = parcel.carrier;
      const dz = this.worldZ(carrier) - botZ;
      if (!carrier.out && dz > -700 && dz < 10500) {
        targetX = carrier.x;
        bot.lane = -1;
      }
    }

    bot.targetX = clamp(targetX, -0.94, 0.94);
  }

  findPunchTarget(attacker) {
    const az = this.worldZ(attacker);
    let best = null;
    let bestScore = Infinity;
    for (const r of this.racers) {
      if (r === attacker || r.out) continue;
      const dz = this.worldZ(r) - az;
      if (dz < -PUNCH_BACK || dz > PUNCH_AHEAD) continue;
      const dx = Math.abs(r.x - attacker.x);
      if (dx > PUNCH_DX) continue;
      let score = Math.abs(dz) + dx * 2800;
      if (r.hasParcel) score -= 350;
      if (score < bestScore) {
        bestScore = score;
        best = r;
      }
    }
    return best;
  }

  tryPunch(attacker, forcedTarget = null) {
    if (attacker.punchCooldown > 0 || attacker.stun > 0.35 || attacker.out) return false;
    if (attacker.isPlayer && this.state !== 'racing') return false;
    const target = forcedTarget || this.findPunchTarget(attacker);
    attacker.punchTimer = 0.3;
    attacker.punchCooldown = target ? PUNCH_CD : 0.55;
    attacker.punchDir = target ? (target.x >= attacker.x ? 1 : -1) : (attacker.x >= 0 ? -1 : 1);
    if (!target) {
      this.emit({ type: 'sound', name: 'swing' });
      return false;
    }
    return this.performPunch(attacker, target);
  }

  performPunch(attacker, target) {
    attacker.punchTimer = 0.3;
    attacker.punchCooldown = PUNCH_CD;
    attacker.punchDir = target.x >= attacker.x ? 1 : -1;
    const direction = target.x >= attacker.x ? 1 : -1;

    if (target.shield > 0) {
      target.x = clamp(target.x + direction * 0.06, -1.12, 1.12);
      this.addBurst('JUGAAD!', this.worldZ(target), target.x, '#44E0D6', { size: 0.9 });
      this.shake = Math.max(this.shake, 0.2);
      this.emit({ type: 'sound', name: 'block' });
      if (attacker.isPlayer) this.say('JUGAAD shield ne punch rok liya!', 'warn');
      else if (target.isPlayer) this.say('JUGAAD! Rival ka punch nakaam.', 'good');
      return false;
    }

    const hadParcel = target.hasParcel;
    target.stun = Math.max(target.stun, 0.88);
    target.hitFlash = 0.34;
    target.speed = Math.min(target.speed * 0.5, MAX_SPEED * 0.6);
    target.crashCooldown = Math.max(target.crashCooldown, 0.35);
    target.punchTimer = 0;
    target.x = clamp(target.x + direction * 0.13, -1.12, 1.12);
    target.lean = direction * 0.9;
    attacker.punches++;

    if (hadParcel) this._dropParcel(target, attacker);

    const word = HIT_WORDS[Math.floor(this.rng() * HIT_WORDS.length)];
    this.addBurst(word, this.worldZ(target), target.x, '#FFC400', { size: 1.1 });
    this.shake = Math.max(this.shake, attacker.isPlayer || target.isPlayer ? 0.5 : 0.28);
    this.emit({ type: 'sound', name: 'punch' });

    if (attacker.isPlayer) {
      if (target.isPlayer) return true;
      let line;
      if (hadParcel) line = 'PARCEL CHHEEN LIYA! Jaldi uthao!';
      else line = WIN_POPUPS[Math.floor(this.rng() * WIN_POPUPS.length)];
      this.say(line, 'good');
    } else if (target.isPlayer) {
      this.flash = 0.45;
      this.flashColor = '#E83A1C';
      this.say(`${attacker.name} ne tujhe maara!${hadParcel ? ' Parcel chhut gaya!' : ''}`, 'bad');
    }
    return true;
  }

  _dropParcel(victim, by = null) {
    const parcel = this.parcel;
    if (parcel.carrier !== victim) return;
    victim.hasParcel = false;
    parcel.carrier = null;
    parcel.state = 'road';
    parcel.x = clamp(victim.x + (this.rng() - 0.5) * 0.06, -0.84, 0.84);
    parcel.z = Math.max(PLAYER_Z + 100, this.worldZ(victim) - 460);
    parcel.pickupCooldown = 0.45;
    parcel.lastDroppedBy = victim.name;
    victim.pickupCooldown = 0.35;
  }

  _crashRacer(r, traffic) {
    if (r.crashCooldown > 0 || r.out) return;
    const hadParcel = r.hasParcel;
    r.crashCooldown = 0.8;
    r.stun = Math.max(r.stun, 0.62);
    r.speed = Math.min(r.speed * 0.46, MAX_SPEED * 0.58);
    r.crashes++;
    r.hitFlash = 0.3;
    const side = r.x >= traffic.x ? 1 : -1;
    r.x = clamp(r.x + side * 0.1, -MAX_X, MAX_X);
    if (hadParcel) this._dropParcel(r, null);

    const word = CRASH_WORDS[Math.floor(this.rng() * CRASH_WORDS.length)];
    this.addBurst(word, this.worldZ(r), r.x, '#FF8A1F', { size: 0.95 });
    this.shake = Math.max(this.shake, r.isPlayer ? 0.55 : 0.22);
    this.emit({ type: 'sound', name: 'crash' });

    if (r.isPlayer) {
      this.flash = 0.32;
      this.flashColor = '#FF8A1F';
      if (traffic.kind === 'cow') this.say('GAU MATA SE PANGAA NAHI!', 'bad');
      else if (hadParcel) this.say('DHADAM! Parcel chhut gaya!', 'bad');
      else this.say('DHADAM! Traffic se takkar!', 'bad');
    }
  }

  _collideTraffic() {
    for (const r of this.racers) {
      if (r.out || r.crashCooldown > 0 || r.shield > 0 || r.boost > 0) continue;
      const rz = this.worldZ(r);
      for (const t of this.traffic) {
        if (Math.abs(t.z - rz) > t.zLen + 130) continue;
        if (Math.abs(t.x - r.x) > t.hitW + 0.032) continue;
        this._crashRacer(r, t);
        break;
      }
    }
  }

  _collectPickups() {
    for (const p of this.pickups) {
      if (p.taken) continue;
      for (const r of this.racers) {
        if (r.out || r.pickupCooldown > 0) continue;
        const rz = this.worldZ(r);
        if (Math.abs(rz - p.z) > PICKUP_Z) continue;
        if (Math.abs(r.x - p.x) > PICKUP_X) continue;
        p.taken = true;
        this._applyPickup(r, p);
        break;
      }
    }
  }

  _applyPickup(r, p) {
    r.pickups++;
    const rz = this.worldZ(r);
    if (p.type === 'nitro') {
      if (r.boost <= 0 && !r.nitro) {
        r.nitro = true;
        this.addBurst('CHAI!', p.z, p.x, '#FFC400', { size: 0.85 });
        this.emit({ type: 'sound', name: 'pickup_chai' });
        if (r.isPlayer) {
          this.say('CUTTING CHAI MILI! SHIFT dabao, full speed.', 'good');
        } else if (this.rng() < 0.7) {
          this.useNitro(r);
        }
      } else if (r.boost > 0) {
        r.boost = Math.min(BOOST_TIME, r.boost + 0.9);
        if (r.isPlayer) this.say('EK AUR CHAI! Boost extend.', 'good');
      } else {
        if (r.isPlayer) this.say('Chai already packed hai. SHIFT dabao!', 'info');
      }
    } else {
      r.shield = SHIELD_TIME;
      this.addBurst('JUGAAD!', p.z, p.x, '#44E0D6', { size: 0.85 });
      this.emit({ type: 'sound', name: 'pickup_shield' });
      if (r.isPlayer) this.say('JUGAAD SHIELD ON! 5 second full insurance.', 'good');
    }
  }

  useNitro(r) {
    if (!r || r.out || r.nitro === false || r.boost > 0) return false;
    r.nitro = false;
    r.boost = BOOST_TIME;
    r.speed = Math.max(r.speed, MAX_SPEED * 1.06);
    const rz = this.worldZ(r);
    this.addBurst('FULL SPEED!', rz, r.x, '#FFC400', { size: 1.05 });
    this.emit({ type: 'sound', name: 'boost' });
    if (r.isPlayer) this.say('CHAI POWER! Full speed, full kalesh!', 'good');
    this.shake = Math.max(this.shake, 0.18);
    return true;
  }

  _updateParcel(dt) {
    const parcel = this.parcel;
    parcel.bob += dt;
    if (parcel.pickupCooldown > 0) parcel.pickupCooldown = Math.max(0, parcel.pickupCooldown - dt);

    if (parcel.state === 'road') {
      if (parcel.pickupCooldown > 0) return;
      this._respawnLostParcel();
      let best = null;
      let bestDz = Infinity;
      for (const r of this.racers) {
        if (r.out || r.pickupCooldown > 0) continue;
        const dz = Math.abs(this.worldZ(r) - parcel.z);
        if (dz > PARCEL_PICK_Z) continue;
        if (Math.abs(r.x - parcel.x) > PARCEL_PICK_X) continue;
        if (dz < bestDz) {
          bestDz = dz;
          best = r;
        }
      }
      if (best) this._pickParcel(best);
      return;
    }

    if (parcel.state === 'carried') {
      const c = parcel.carrier;
      if (!c || c.out || !c.hasParcel) {
        parcel.state = 'road';
        parcel.carrier = null;
        if (c) c.hasParcel = false;
        return;
      }
      parcel.x = c.x;
      parcel.z = this.worldZ(c);
      if (this.mode === 'deathmatch') c.holdTime += dt;
    }
  }

  _respawnLostParcel() {
    const parcel = this.parcel;
    const active = this.racers.filter((r) => !r.out);
    if (!active.length) return;
    const zs = active.map((r) => this.worldZ(r));
    const rearZ = Math.min(...zs);
    if (parcel.z >= rearZ - 280) return;

    const leadZ = Math.max(...zs);
    let z = leadZ + 4200 + this.rng() * 2600;
    if (this.mode === 'race') {
      const latest = this.finishZ - 700;
      if (z > latest) {
        z = Math.max(leadZ + 650, latest - this.rng() * 500);
      }
      z = Math.min(z, this.finishZ - 120);
      z = Math.max(z, leadZ + 180);
      z = Math.min(z, this.finishZ - 80);
    }
    parcel.z = z;
    parcel.x = LANES[Math.floor(this.rng() * LANES.length)];
    parcel.pickupCooldown = 0.35;
    parcel.lastDroppedBy = null;
    this.addBurst('PARCEL!', parcel.z - 900, parcel.x, '#FFC400', { size: 0.8, life: 0.6 });
    if (this._silentFor <= 0) {
      this._silentFor = 3;
      this.say('PARCEL PHIR SE ROAD PAR! Aage mil gaya.', 'info');
      this.emit({ type: 'sound', name: 'parcel_spawn' });
    }
  }

  _pickParcel(r) {
    const parcel = this.parcel;
    parcel.state = 'carried';
    parcel.carrier = r;
    parcel.x = r.x;
    parcel.z = this.worldZ(r);
    r.hasParcel = true;
    r.parcels++;
    r.pickupCooldown = 0.35;
    this.addBurst('PARCEL!', this.worldZ(r), r.x, '#FFC400', { size: 1.08 });
    this.emit({ type: 'sound', name: 'parcel' });
    this.shake = Math.max(this.shake, r.isPlayer ? 0.16 : 0.08);
    if (r.isPlayer) this.say('PARCEL AA GAYA! Ab bhaago!', 'good');
    else this.say(`${r.name} ne parcel utha liya!`, 'warn');
  }

  _checkRaceFinish() {
    const finishZ = this.finishZ;
    const carrier = this.parcel.carrier;

    if (carrier && !carrier.out && this.worldZ(carrier) >= finishZ) {
      carrier.finished = true;
      carrier.delivered = true;
      carrier.finishTime = this.elapsed;
      this._beginFinish(carrier, 'delivered');
      return;
    }

    const crossed = this.racers
      .filter((r) => !r.out && !r.finished && this.worldZ(r) >= finishZ)
      .sort((a, b) => this.worldZ(b) - this.worldZ(a));
    for (const r of crossed) {
      r.finished = true;
      r.out = true;
      r.finishTime = this.elapsed;
      r.speed *= 0.25;
      if (r.isPlayer) {
        this._beginFinish(null, 'empty');
        return;
      }
      this.say(`${r.name} khaali haath pahunch gaya!`, 'info');
    }
  }

  _deathmatchStandings() {
    return [...this.racers].sort((a, b) => {
      if (b.holdTime !== a.holdTime) return b.holdTime - a.holdTime;
      if (a.hasParcel !== b.hasParcel) return a.hasParcel ? -1 : 1;
      if (b.parcels !== a.parcels) return b.parcels - a.parcels;
      return b.dist - a.dist;
    });
  }

  _beginFinish(winner, reason) {
    if (this.state !== 'racing') return;
    this.state = 'finishing';
    this.finishReason = reason;
    this.winnerId = winner ? winner.id : null;
    this.finishTimer = winner && winner.isPlayer ? 1.2 : 0.95;
    this._wantPunch = false;
    this._wantNitro = false;
    this.braking = false;

    if (winner && winner.isPlayer) {
      this.celebrate = 1.2;
      this.addBurst(reason === 'time' || reason === 'hold' ? 'BADSHAH!' : 'DELIVERED!', this.worldZ(winner), winner.x, '#FFC400', {
        size: 1.5,
        life: 1.1,
      });
      this.emit({ type: 'sound', name: 'win' });
      this.shake = Math.max(this.shake, 0.3);
    } else {
      this.emit({ type: 'sound', name: 'lose' });
      if (reason === 'empty') this.say('KHAALI HAATH! Parcel toh uthao pehle.', 'bad');
      else if (reason === 'delivered') this.say(`${winner.name} ne parcel deliver kar diya!`, 'bad');
      else if (reason === 'time') this.say(`${winner.name} ka kalesh bhaari pada!`, 'bad');
    }
  }

  _stepFinishing(dt) {
    this.finishTimer -= dt;
    for (const r of this.racers) {
      this._tickRacer(r, dt);
      r.speed = Math.max(0, r.speed - MAX_SPEED * 0.9 * dt);
      r.dist += r.speed * dt;
      r.lean = approach(r.lean, 0, dt * 4);
    }
    for (const t of this.traffic) t.z += t.speed * dt;
    this.parcel.bob += dt;
    if (this.parcel.state === 'carried' && this.parcel.carrier) {
      this.parcel.x = this.parcel.carrier.x;
      this.parcel.z = this.worldZ(this.parcel.carrier);
    }
    if (this.finishTimer <= 0) {
      this.state = 'done';
      this.result = this._buildResult();
      this.emit({ type: 'done', result: this.result });
    }
  }

  _buildResult() {
    let standings;
    const racers = this.racers;
    const winner = racers.find((r) => r.id === this.winnerId) || null;

    if (this.mode === 'deathmatch') {
      standings = this._deathmatchStandings();
    } else {
      const delivered = racers.find((r) => r.delivered) || null;
      if (delivered) {
        const out = racers
          .filter((r) => r.out && !r.delivered)
          .sort((a, b) => (a.finishTime ?? 1e9) - (b.finishTime ?? 1e9) || b.dist - a.dist);
        const rest = racers.filter((r) => !r.out && !r.delivered).sort((a, b) => b.dist - a.dist);
        standings = [delivered, ...out, ...rest].filter(Boolean);
      } else {
        const tier = (r) => (r.hasParcel ? 0 : r.out ? 2 : 1);
        const others = racers
          .filter((r) => !r.isPlayer)
          .sort((a, b) => {
            const ta = tier(a);
            const tb = tier(b);
            if (ta !== tb) return ta - tb;
            if (ta === 2) return (a.finishTime ?? 1e9) - (b.finishTime ?? 1e9) || b.dist - a.dist;
            return b.dist - a.dist;
          });
        standings = [...others, this.player];
      }
    }

    const winnerRacer = standings[0];
    const player = this.player;
    const rank = standings.indexOf(player) + 1;

    const stats = standings.map((r, i) => ({
      rank: i + 1,
      id: r.id,
      name: r.name,
      isPlayer: r.isPlayer,
      brand: r.brand,
      color: r.brand.color,
      holdTime: +r.holdTime.toFixed(2),
      parcels: r.parcels,
      punches: r.punches,
      topSpeed: Math.round(r.topSpeed * KMH),
      delivered: r.delivered,
      out: r.out,
      distM: Math.round((r.dist / SEG_LEN) * 2),
      isWinner: r === winnerRacer,
    }));

    const outcome = winnerRacer && winnerRacer.isPlayer ? 'win' : 'lose';
    let reason = this.finishReason;
    if (this.mode === 'race') {
      if (outcome === 'win') reason = 'delivered';
      else if (!racers.some((r) => r.delivered)) reason = 'empty';
      else reason = 'rival';
    } else if (this.mode === 'deathmatch') {
      reason = 'hold';
    }

    return {
      mode: this.mode,
      outcome,
      reason,
      rank,
      total: racers.length,
      time: +this.elapsed.toFixed(2),
      timeLeft: this.mode === 'deathmatch' ? +this.timeLeft.toFixed(2) : null,
      winner: {
        id: winnerRacer.id,
        name: winnerRacer.name,
        isPlayer: winnerRacer.isPlayer,
        color: winnerRacer.brand.color,
        brand: winnerRacer.brand.label,
      },
      racers: stats,
      player: {
        rank,
        topSpeed: Math.round(player.topSpeed * KMH),
        punches: player.punches,
        parcels: player.parcels,
        pickups: player.pickups,
        crashes: player.crashes,
        holdTime: +player.holdTime.toFixed(2),
        distM: Math.round((player.dist / SEG_LEN) * 2),
      },
      config: this.config,
      route: {
        city: this.city.name,
        cityId: this.city.id,
        name: this.route.name,
        from: this.route.from,
        to: this.route.to,
        km: this.route.km,
      },
    };
  }

  /** Best lane for a simple autopilot (used by attract mode and tests). */
  autopilotInput() {
    const p = this.player;
    if (this.state !== 'racing') return { left: false, right: false, brake: false };
    const pz = this.worldZ(p);
    let target = p.x;
    const parcel = this.parcel;
    if (!p.hasParcel && parcel.state === 'road' && parcel.z - pz > -200 && parcel.z - pz < 26000) {
      target = parcel.x;
    } else if (!p.hasParcel && parcel.carrier && parcel.carrier !== p && !parcel.carrier.out) {
      const dz = this.worldZ(parcel.carrier) - pz;
      if (dz > -700 && dz < 10500) target = parcel.carrier.x;
      else target = this._bestLane({ lane: 1, x: p.x }, pz);
    } else {
      target = this._bestLane({ lane: 1, x: p.x }, pz);
    }
    const dx = target - p.x;
    return { left: dx < -0.05, right: dx > 0.05, brake: false };
  }
}
