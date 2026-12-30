import { WORLD } from './data.js';
import { Renderer } from './renderer.js';
import { DEATHMATCH_TIME } from './track.js';

const { MAX_SPEED, KMH } = WORLD;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class Game {
  constructor({ canvas, sim, audio, callbacks = {} }) {
    this.canvas = canvas;
    this.sim = sim;
    this.audio = audio;
    this.cb = callbacks;
    this.renderer = new Renderer(canvas, sim);
    this.input = { left: false, right: false, brake: false };
    this.running = false;
    this.paused = false;
    this.finished = false;
    this.raf = 0;
    this.last = 0;
    this.hudAcc = 0;
    this.clock = 0;

    this._onKeyDown = (e) => this._handleKey(e, true);
    this._onKeyUp = (e) => this._handleKey(e, false);
    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
  }

  _handleKey(e, down) {
    const code = e.code;
    let used = true;
    if (down && e.repeat) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
      return;
    }
    if (!this.running || this.finished) return;
    const moving = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'];
    if (moving.includes(code)) e.preventDefault();

    if (!down) {
      if (code === 'ArrowLeft' || code === 'KeyA') this.input.left = false;
      else if (code === 'ArrowRight' || code === 'KeyD') this.input.right = false;
      else if (code === 'ArrowDown' || code === 'KeyS') this.input.brake = false;
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.cb.onPauseRequest) this.cb.onPauseRequest();
      return;
    }
    if (this.paused) return;

    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.input.left = true;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.input.right = true;
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.input.brake = true;
        break;
      case 'Space':
      case 'KeyF':
        this.sim.pressPunch();
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'KeyN':
        this.sim.pressNitro();
        break;
      default:
        used = false;
    }
    if (!used) return;
  }

  setInput(name, pressed) {
    if (name in this.input) this.input[name] = !!pressed;
  }

  punch() {
    this.sim.pressPunch();
  }

  nitro() {
    this.sim.pressNitro();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.finished = false;
    this.paused = false;
    this.audio.unlock();
    this.audio.setPaused(false);
    this.audio.startMusic();
    this.audio.startEngine();
    this.last = performance.now();
    this.hudAcc = 1;
    this._emitHud();
    this.raf = requestAnimationFrame((ts) => this._frame(ts));
  }

  _frame(ts) {
    if (!this.running || this.paused || this.finished) return;
    const dt = clamp((ts - this.last) / 1000, 0, 0.05);
    this.last = ts;
    this.clock += dt;

    const sim = this.sim;
    sim.update(dt, this.paused ? { left: false, right: false, brake: false } : this.input);

    const player = sim.player;
    this.audio.setEngine({
      speedRatio: player.speed / MAX_SPEED,
      boost: player.boost > 0,
      offroad: player.offroad,
      active: true,
    });

    this.hudAcc += dt;
    if (this.hudAcc >= 0.066) {
      this.hudAcc = 0;
      this._emitHud();
    }

    let doneResult = null;
    for (const evt of sim.drainEvents()) {
      if (evt.type === 'countdown') {
        this.audio.play('countdown');
        if (this.cb.onCountdown) this.cb.onCountdown(evt.n);
      } else if (evt.type === 'go') {
        this.audio.play('go');
        if (this.cb.onGo) this.cb.onGo();
      } else if (evt.type === 'popup') {
        if (this.cb.onPopup) this.cb.onPopup(evt.text, evt.tone);
      } else if (evt.type === 'sound') {
        this.audio.play(evt.name);
      } else if (evt.type === 'done') {
        doneResult = evt.result;
      }
    }

    this.renderer.render(this.clock, { nameTags: true });

    if (doneResult) {
      this._finish(doneResult);
      return;
    }
    this.raf = requestAnimationFrame((t) => this._frame(t));
  }

  _finish(result) {
    this.finished = true;
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.input.left = this.input.right = this.input.brake = false;
    this.audio.stopEngine();
    this.audio.stopMusic();
    if (this.cb.onFinish) this.cb.onFinish(result);
  }

  pause() {
    if (!this.running || this.paused || this.finished) return;
    this.paused = true;
    cancelAnimationFrame(this.raf);
    this.input.left = this.input.right = this.input.brake = false;
    this.audio.setPaused(true);
  }

  resume() {
    if (!this.running || !this.paused || this.finished) return;
    this.paused = false;
    this.audio.setPaused(false);
    this.last = performance.now();
    this.raf = requestAnimationFrame((ts) => this._frame(ts));
  }

  _computeRank() {
    const sim = this.sim;
    if (sim.mode === 'deathmatch') {
      const sorted = [...sim.racers].sort((a, b) => {
        if (b.holdTime !== a.holdTime) return b.holdTime - a.holdTime;
        if (a.hasParcel !== b.hasParcel) return a.hasParcel ? -1 : 1;
        return b.dist - a.dist;
      });
      return { rank: sorted.indexOf(sim.player) + 1, leader: sorted[0] };
    }
    const sorted = [...sim.racers].sort((a, b) => {
      const ga = a.delivered ? 0 : a.out ? 1 : 2;
      const gb = b.delivered ? 0 : b.out ? 1 : 2;
      if (ga !== gb) return ga - gb;
      if (ga === 1) return (a.finishTime ?? 1e9) - (b.finishTime ?? 1e9);
      return b.dist - a.dist;
    });
    return { rank: sorted.indexOf(sim.player) + 1, leader: sorted[0] };
  }

  _emitHud() {
    if (!this.cb.onHud) return;
    const sim = this.sim;
    const p = sim.player;
    const parcel = sim.parcel;
    const { rank } = this._computeRank();
    const holdLeader = sim.mode === 'deathmatch'
      ? [...sim.racers].sort((a, b) => b.holdTime - a.holdTime)[0]
      : null;
    this.cb.onHud({
      state: sim.state,
      mode: sim.mode,
      elapsed: sim.elapsed,
      timeLeft: sim.mode === 'deathmatch' ? sim.timeLeft : null,
      speed: Math.round(p.speed * KMH),
      maxSpeed: Math.round(MAX_SPEED * KMH),
      rank,
      total: sim.racers.length,
      progress: sim.mode === 'race' ? clamp(p.dist / Math.max(1, sim.finishDist), 0, 1) : clamp(1 - sim.timeLeft / DEATHMATCH_TIME, 0, 1),
      player: {
        hasParcel: p.hasParcel,
        nitro: p.nitro,
        boost: p.boost,
        shield: p.shield,
        stun: p.stun,
        offroad: p.offroad,
        holdTime: p.holdTime,
        punchCooldown: p.punchCooldown,
      },
      parcel: {
        state: parcel.state,
        carrierName: parcel.carrier ? parcel.carrier.name : null,
        carrierIsPlayer: !!(parcel.carrier && parcel.carrier.isPlayer),
        carrierColor: parcel.carrier ? parcel.carrier.brand.color : null,
        distance: parcel.z - sim.worldZ(p),
      },
      holdLeader: holdLeader ? { name: holdLeader.name, holdTime: holdLeader.holdTime, isPlayer: holdLeader.isPlayer, color: holdLeader.brand.color } : null,
    });
  }

  destroy() {
    this.running = false;
    this.finished = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.audio.stopEngine();
    this.audio.stopMusic();
    this.audio.setPaused(false);
  }
}
