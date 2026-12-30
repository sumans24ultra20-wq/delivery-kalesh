import { rgba } from './data.js';
import { mulberry32 } from './track.js';
import { CREAM, INK, YELLOW, RED, ORANGE, TEAL, FONT_DISPLAY, FONT_BODY, clamp, textLine } from './sprites/core.js';

const CONFETTI = [YELLOW, RED, CREAM, TEAL, ORANGE, '#D8337A'];

export function drawFxLayer(ctx, view) {
  const { w, h, theme, sim, time, sampleRoad, unitFor } = view;
  const player = sim.player;
  const playerZ = sim.worldZ(player);
  const ps = sampleRoad(playerZ);
  const speedRatio = clamp(player.speed / 11200, 0, 1.4);
  const boostK = player.boost > 0 ? 1 : 0;

  // ---- off-road dust ------------------------------------------------
  if (ps && player.offroad && speedRatio > 0.1) {
    const u = unitFor(ps.scale);
    const t = time * 9;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 4; i++) {
        const ph = t + i * 1.7 + side;
        const life = (ph % 1 + 1) % 1;
        const px = ps.x + (player.x + side * 0.13) * ps.w + Math.sin(ph * 3) * 20 * u;
        const py = ps.y + u * 40 - life * 190 * u;
        const r = u * (70 + life * 150);
        ctx.save();
        ctx.globalAlpha = (1 - life) * 0.36;
        ctx.fillStyle = theme.night ? '#8B7D6B' : '#E8D4A8';
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2, r), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // ---- speed lines + boost washes -----------------------------------
  const lineIntensity = boostK ? 0.9 : Math.max(0, (speedRatio - 0.85) / 0.15) * 0.28;
  if (lineIntensity > 0.02) {
    const seed = Math.floor(time * 28);
    const rand = mulberry32((seed * 9301 + 49297) >>> 0);
    const vx = w * 0.5;
    const vy = h * 0.5;
    const diag = Math.hypot(w, h);
    ctx.save();
    ctx.lineCap = 'round';
    const n = boostK ? 26 : 10;
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const side = rand() < 0.5 ? -1 : 1;
      const r0 = diag * (0.3 + rand() * 0.24);
      const r1 = r0 + diag * (0.1 + rand() * 0.28) * (0.7 + lineIntensity);
      const cos = Math.cos(a);
      const sin = Math.sin(a) * 0.62;
      ctx.strokeStyle = rgba(boostK ? YELLOW : CREAM, (boostK ? 0.42 : 0.3) * lineIntensity * side);
      ctx.lineWidth = boostK ? 1.4 + rand() * 2.4 : 1 + rand() * 1.2;
      ctx.beginPath();
      ctx.moveTo(vx + cos * r0, vy + sin * r0);
      ctx.lineTo(vx + cos * r1, vy + sin * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (boostK) {
    const g = ctx.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.25, w / 2, h * 0.55, Math.max(w, h) * 0.72);
    g.addColorStop(0, rgba(theme.flame[1], 0));
    g.addColorStop(0.7, rgba(theme.flame[1], 0.1));
    g.addColorStop(1, rgba(theme.flame[2], 0.24));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // ---- confetti on a win -------------------------------------------
  if (sim.celebrate > 0) {
    const elapsed = Math.max(0, 1.2 - sim.celebrate);
    ctx.save();
    for (let i = 0; i < 90; i++) {
      const rx = ((i * 73.71) % 1) * 1 + ((i * 37) % 100) / 100;
      const x = ((rx % 1) * w + Math.sin(elapsed * 5 + i) * 30 + w) % w;
      const y = -24 + ((i * 53) % 100) / 100 * h * 0.25 + elapsed * (h * 0.72 + (i % 7) * 26);
      const rot = elapsed * (4 + (i % 5)) + i;
      const cw = (5 + (i % 4) * 2.2) * clamp(w / 420, 0.8, 1.6);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = CONFETTI[i % CONFETTI.length];
      ctx.fillRect(-cw, -cw * 0.45, cw * 2, cw * 0.9);
      ctx.restore();
    }
    ctx.restore();
  }

  // ---- comic bursts ------------------------------------------------
  for (const fx of sim.effects) {
    const s = sampleRoad(fx.z);
    if (!s) continue;
    const u = unitFor(s.scale);
    const sx = s.x + fx.x * s.w;
    const sy = s.y - u * (fx.yOff || 1120);
    const prog = clamp(fx.age / fx.life, 0, 1);
    const alpha = prog < 0.66 ? 1 : Math.max(0, 1 - (prog - 0.66) / 0.34);
    const pop = 1 + 0.28 * Math.sin(Math.min(1, fx.age / 0.22) * Math.PI);
    const fs = clamp(u * 520 * fx.size, 20, 96) * pop;
    const rot = ((fx.seed % 100) / 100 - 0.5) * 0.22;
    const rise = fx.age * 70;
    ctx.save();
    ctx.globalAlpha = alpha;
    // comic rays
    ctx.save();
    ctx.translate(sx, sy - rise);
    ctx.rotate(rot + 0.15);
    ctx.lineCap = 'round';
    const rays = 10;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + fx.seed;
      const r0 = fs * (1.05 + 0.08 * Math.sin(i * 3 + fx.seed));
      const r1 = r0 + fs * (0.22 + 0.14 * Math.sin(i * 5.3));
      ctx.strokeStyle = rgba(fx.color, 0.75);
      ctx.lineWidth = Math.max(2, fs * 0.065);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.72);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.72);
      ctx.stroke();
    }
    ctx.restore();
    ctx.font = `${fs}px ${FONT_DISPLAY}`;
    const tw = ctx.measureText(fx.text).width;
    let drawSize = fs;
    if (tw > w * 0.92) drawSize = Math.max(16, (fs * w * 0.92) / tw);
    textLine(ctx, fx.text, sx + 3, sy - rise + 4, drawSize, rgba(theme.ink, 0.55), {
      font: FONT_DISPLAY, rotate: rot, stroke: rgba(theme.ink, 0.55), strokeW: drawSize * 0.2,
    });
    textLine(ctx, fx.text, sx, sy - rise, drawSize, fx.color, {
      font: FONT_DISPLAY, rotate: rot, stroke: INK, strokeW: drawSize * 0.16, maxW: w * 0.94,
    });
    ctx.restore();
  }

  // ---- damage flash ------------------------------------------------
  if (sim.flash > 0.01) {
    ctx.fillStyle = rgba(sim.flashColor || '#FF3B30', Math.min(0.42, sim.flash * 0.8));
    ctx.fillRect(0, 0, w, h);
  }

  // ---- vignette + legibility scrims --------------------------------
  const vig = ctx.createRadialGradient(w / 2, h * 0.56, Math.min(w, h) * 0.34, w / 2, h * 0.56, Math.max(w, h) * 0.8);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.62, theme.night ? 'rgba(5,3,12,0.12)' : 'rgba(20,12,4,0.06)');
  vig.addColorStop(1, theme.night ? 'rgba(5,3,12,0.58)' : 'rgba(20,12,4,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  const top = ctx.createLinearGradient(0, 0, 0, h * 0.19);
  top.addColorStop(0, 'rgba(12,8,6,0.42)');
  top.addColorStop(1, 'rgba(12,8,6,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, h * 0.2);

  const bottom = ctx.createLinearGradient(0, h * 0.72, 0, h);
  bottom.addColorStop(0, 'rgba(12,8,6,0)');
  bottom.addColorStop(1, 'rgba(12,8,6,0.48)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
}
