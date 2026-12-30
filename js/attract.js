import { BRANDS, CITIES } from './data.js';
import { RaceSim } from './sim.js';
import { Renderer } from './renderer.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class AttractMode {
  constructor(canvas) {
    this.canvas = canvas;
    this.sim = null;
    this.renderer = null;
    this.running = false;
    this.raf = 0;
    this.last = 0;
    this.clock = 0;
    this.hold = 0;
    this.think = 0;
    this.round = 0;
    this._frame = this._frame.bind(this);
  }

  _newRound() {
    const cityId = Math.random() < 0.5 ? 'bengaluru' : 'delhi';
    const routes = CITIES[cityId].routes;
    const route = routes[Math.floor(Math.random() * routes.length)];
    const mode = this.round % 3 === 2 ? 'deathmatch' : 'race';
    const time = this.round % 2 === 0 ? 'day' : 'night';
    const brand = BRANDS[Math.floor(Math.random() * BRANDS.length)];
    this.sim = new RaceSim({
      city: cityId,
      route: route.id,
      mode,
      time,
      difficulty: 'chill',
      playerName: 'DEMO',
      brand: brand.id,
      seed: (Math.random() * 1e9) >>> 0,
    });
    if (!this.renderer) this.renderer = new Renderer(this.canvas, this.sim);
    else this.renderer.setSim(this.sim);
    this.hold = 0;
    this.think = 0.5;
    this.round++;
  }

  start() {
    if (this.running) return;
    this.running = true;
    if (!this.sim) this._newRound();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  _frame(ts) {
    if (!this.running) return;
    const dt = clamp((ts - this.last) / 1000, 0, 0.05);
    this.last = ts;
    this.clock += dt;
    const sim = this.sim;

    if (sim.state !== 'done') {
      const input = sim.autopilotInput();
      sim.update(dt, input);
      this.think -= dt;
      if (this.think <= 0 && sim.state === 'racing') {
        this.think = 0.45 + Math.random() * 0.7;
        const p = sim.player;
        if (p.nitro && p.boost <= 0) sim.pressNitro();
        if (p.punchCooldown <= 0 && sim.findPunchTarget(p) && Math.random() < 0.65) sim.pressPunch();
      }
      sim.drainEvents();
    } else {
      this.hold += dt;
      if (this.hold > 1.1) this._newRound();
    }

    this.renderer.render(this.clock, { nameTags: false });
    this.raf = requestAnimationFrame(this._frame);
  }
}
