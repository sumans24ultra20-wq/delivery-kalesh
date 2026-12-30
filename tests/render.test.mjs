import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../js/renderer.js';
import { RaceSim } from '../js/sim.js';

const CTX_METHODS = new Set([
  'save', 'restore', 'scale', 'rotate', 'translate', 'transform', 'setTransform', 'resetTransform',
  'clearRect', 'fillRect', 'strokeRect', 'beginPath', 'closePath', 'moveTo', 'lineTo',
  'bezierCurveTo', 'quadraticCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect',
  'fill', 'stroke', 'clip', 'fillText', 'strokeText', 'drawImage', 'setLineDash', 'getLineDash',
  'createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern',
  'measureText', 'createImageData', 'getImageData', 'putImageData',
]);

const CTX_PROPS = new Set([
  'fillStyle', 'strokeStyle', 'shadowOffsetX', 'shadowOffsetY', 'shadowBlur', 'shadowColor',
  'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'font', 'textAlign',
  'textBaseline', 'direction', 'globalAlpha', 'globalCompositeOperation', 'imageSmoothingEnabled',
  'imageSmoothingQuality', 'filter', 'letterSpacing', 'wordSpacing', 'fontKerning', 'canvas',
]);

function makeFakeCanvas() {
  const state = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '10px sans-serif',
  };
  const gradient = { addColorStop() {} };
  const target = {};
  const canvas = {
    width: 0,
    height: 0,
    clientWidth: 0,
    clientHeight: 0,
    parentElement: null,
    getContext() { return ctx; },
  };
  const ctx = new Proxy(target, {
    get(t, prop) {
      if (prop === 'canvas') return canvas;
      if (Object.prototype.hasOwnProperty.call(t, prop)) return t[prop];
      if (CTX_PROPS.has(prop)) return state[prop];
      if (prop === 'measureText') return (text) => ({ width: String(text).length * 8 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createConicGradient') {
        return () => gradient;
      }
      if (prop === 'createPattern') return () => gradient;
      if (prop === 'getLineDash') return () => [];
      if (CTX_METHODS.has(prop)) return () => {};
      if (typeof prop === 'symbol') return undefined;
      throw new Error(`Unsupported canvas 2D member: ${String(prop)}`);
    },
    set(t, prop, value) {
      if (CTX_PROPS.has(prop)) {
        state[prop] = value;
        return true;
      }
      if (prop === 'canvas') return true;
      throw new Error(`Unsupported canvas 2D property set: ${String(prop)}`);
    },
  });
  return canvas;
}

function withBrowserGlobals(fn) {
  const prev = { window: globalThis.window, document: globalThis.document };
  globalThis.window = { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 };
  globalThis.document = {
    createElement() { return { getContext() { return null; }, width: 0, height: 0 }; },
  };
  try {
    return fn();
  } finally {
    globalThis.window = prev.window;
    globalThis.document = prev.document;
  }
}

const SCENARIOS = [
  { city: 'bengaluru', route: 'silkshuffle', mode: 'race', time: 'day', difficulty: 'full', seed: 3 },
  { city: 'bengaluru', route: 'mgroadblitz', mode: 'deathmatch', time: 'night', difficulty: 'chill', seed: 8 },
  { city: 'delhi', route: 'puranidilli', mode: 'race', time: 'night', difficulty: 'chill', seed: 21 },
  { city: 'delhi', route: 'chandnichowk', mode: 'deathmatch', time: 'day', difficulty: 'full', seed: 5 },
];

test('renderer draws countdown, racing, pickups, racers and finish gate without exceptions', () => {
  withBrowserGlobals(() => {
    for (const scenario of SCENARIOS) {
      const sim = new RaceSim({
        ...scenario,
        brand: 'mirchi',
        playerName: 'RENDER TEST',
      });
      const canvas = makeFakeCanvas();
      const renderer = new Renderer(canvas, sim);
      assert.equal(renderer.width, 1280);
      assert.equal(renderer.height, 720);

      for (let step = 0; step < 260; step++) {
        sim.update(1 / 30, sim.autopilotInput());
        sim.drainEvents();
        if (step % 6 === 0) renderer.render(step / 30, { nameTags: true });
      }
      assert.equal(sim.state, 'racing', `${scenario.route} should be racing`);

      const p = sim.player;
      p.dist = Math.max(0, sim.finishZ - 1800);
      sim.parcel.state = 'carried';
      sim.parcel.carrier = p;
      sim.parcel.z = sim.worldZ(p);
      if (sim.mode === 'race') p.delivered = false;
      renderer.render(4.2, { nameTags: true });
      renderer.render(4.9, { nameTags: false });

      if (sim.mode === 'race') {
        sim.parcel.state = 'road';
        sim.parcel.carrier = null;
        sim.parcel.z = sim.worldZ(p) + 2000;
        sim.parcel.x = 0.3;
        renderer.render(5.3, { nameTags: true });
      } else {
        sim.parcel.state = 'road';
        sim.parcel.carrier = null;
        sim.parcel.z = sim.worldZ(p) + 1600;
        sim.parcel.x = -0.4;
        renderer.render(5.3, { nameTags: false });
      }
    }
  });
});
