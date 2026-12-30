import { rgba } from '../data.js';
import { mulberry32 } from '../track.js';
import {
  CREAM, INK, YELLOW, RED, ORANGE, TEAL, WHITE,
  fillRR, fillEllipse, fillCircle, poly, strokePts, textLine, tint, FONT_DISPLAY, FONT_BODY,
} from './core.js';

function quadPoint(x0, y0, x1, y1, x2, y2, t) {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
}

function drawPalm(ctx, sp, theme, rand) {
  const { w, h } = sp;
  const tx = (rand() - 0.5) * w * 0.16;
  const top = -h * 0.9;
  const c1x = tx * 0.15;
  const c1y = -h * 0.45;
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(theme.ink, 0.75);
  ctx.lineWidth = w * 0.105;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(c1x, c1y, tx, top);
  ctx.stroke();
  ctx.strokeStyle = theme.trunk;
  ctx.lineWidth = w * 0.075;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(c1x, c1y, tx, top);
  ctx.stroke();
  ctx.strokeStyle = rgba(tint(theme.trunk, 0.35), 0.7);
  ctx.lineWidth = Math.max(4, w * 0.012);
  for (let k = 1; k < 8; k++) {
    const [px, py] = quadPoint(0, 0, c1x, c1y, tx, top, k / 8);
    ctx.beginPath();
    ctx.moveTo(px - w * 0.038, py + 8);
    ctx.lineTo(px + w * 0.038, py - 8);
    ctx.stroke();
  }
  const greens = theme.treeGreens;
  const leafCount = 7;
  for (let i = 0; i < leafCount; i++) {
    const a = -Math.PI * 0.95 + (i * Math.PI * 0.9) / (leafCount - 1) + (rand() - 0.5) * 0.12;
    const len = w * (0.34 + rand() * 0.14);
    const ex = tx + Math.cos(a) * len;
    const ey = top + Math.sin(a) * len * 0.55 + len * 0.16;
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    const bulge = len * 0.16;
    const mx = tx + Math.cos(a) * len * 0.5 + nx * bulge;
    const my = top + Math.sin(a) * len * 0.38 - ny * bulge * 0.4;
    ctx.beginPath();
    ctx.moveTo(tx, top);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.quadraticCurveTo(tx + Math.cos(a) * len * 0.5 - nx * bulge * 0.5, top + Math.sin(a) * len * 0.55 + bulge, tx, top);
    ctx.closePath();
    ctx.fillStyle = greens[(i + sp.colorIdx) % greens.length];
    ctx.fill();
    ctx.strokeStyle = rgba(theme.ink, 0.35);
    ctx.lineWidth = Math.max(3, w * 0.008);
    ctx.stroke();
    ctx.strokeStyle = rgba(theme.ink, 0.4);
    ctx.lineWidth = Math.max(3, w * 0.01);
    ctx.beginPath();
    ctx.moveTo(tx, top);
    ctx.quadraticCurveTo(mx * 0.75 + tx * 0.25, my, ex, ey);
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const cx = tx + (i - 1) * w * 0.055;
    fillCircle(ctx, cx, top + w * 0.07 + (i % 2) * w * 0.025, w * 0.035, '#6B4526', rgba(theme.ink, 0.7), 6);
  }
}

function drawLeafTree(ctx, sp, theme, rand) {
  const { w, h } = sp;
  const greens = theme.treeGreens;
  const trunk = theme.trunk;
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(theme.ink, 0.65);
  ctx.lineWidth = w * 0.14;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(w * 0.04, -h * 0.3, -w * 0.02, -h * 0.58);
  ctx.stroke();
  ctx.strokeStyle = trunk;
  ctx.lineWidth = w * 0.1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(w * 0.04, -h * 0.3, -w * 0.02, -h * 0.58);
  ctx.stroke();
  ctx.lineWidth = w * 0.055;
  ctx.beginPath();
  ctx.moveTo(-w * 0.02, -h * 0.45);
  ctx.lineTo(-w * 0.2, -h * 0.66);
  ctx.moveTo(-w * 0.015, -h * 0.5);
  ctx.lineTo(w * 0.19, -h * 0.7);
  ctx.stroke();

  const blobs = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rand() * 0.5;
    const rad = 0.2 + rand() * 0.7;
    blobs.push({
      x: Math.cos(a) * w * 0.27 * rad,
      y: -h * 0.72 + Math.sin(a) * h * 0.16 * rad,
      r: w * (0.14 + rand() * 0.08),
      light: rand(),
    });
  }
  blobs.sort((a, b) => a.y - b.y);
  for (const b of blobs) {
    const shadeIdx = b.y > -h * 0.72 ? 2 : b.light > 0.55 ? 3 : b.light > 0.25 ? 1 : 0;
    fillCircle(ctx, b.x, b.y, b.r, greens[(shadeIdx + sp.colorIdx) % greens.length], rgba(theme.ink, 0.22), Math.max(3, w * 0.008));
  }
  // leaf highlights
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#FFF4D6';
  for (let i = 0; i < 7; i++) {
    const bx = (rand() - 0.5) * w * 0.5;
    const by = -h * (0.74 + rand() * 0.14);
    fillCircle(ctx, bx, by, w * (0.05 + rand() * 0.04), '#FFF4D6');
  }
  ctx.restore();
  if (sp.kind === 'gulmohar') {
    const flowers = theme.treeFlowers;
    for (let i = 0; i < 22; i++) {
      const a = rand() * Math.PI * 2;
      const rad = w * 0.3 * Math.sqrt(rand());
      const fx = Math.cos(a) * rad;
      const fy = -h * 0.76 + Math.sin(a) * rad * 0.55;
      fillCircle(ctx, fx, fy, w * (0.026 + rand() * 0.022), flowers[i % flowers.length], rgba(theme.ink, 0.45), 4);
    }
  }
}

export function drawTree(ctx, sp, theme) {
  const rand = mulberry32((sp.seed * 1597 + 71) >>> 0);
  ctx.save();
  fillEllipse(ctx, 0, 10, sp.w * 0.3, 36, 'rgba(0,0,0,0.2)');
  if (sp.kind === 'palm') drawPalm(ctx, sp, theme, rand);
  else drawLeafTree(ctx, sp, theme, rand);
  ctx.restore();
}

export function drawLamp(ctx, sp, theme, time = 0) {
  const { w, h } = sp;
  const dir = sp.dir || 1;
  const poleTop = -h * 0.86;
  const armX = dir * w * 0.4;
  const headY = -h * 0.93;
  ctx.save();
  if (theme.night) {
    const gr = ctx.createRadialGradient(armX, headY, 10, armX, headY, w * 0.95);
    gr.addColorStop(0, rgba(theme.lamp, 0.5));
    gr.addColorStop(0.35, rgba(theme.lamp, 0.18));
    gr.addColorStop(1, rgba(theme.lamp, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gr;
    ctx.fillRect(armX - w, headY - w, w * 2, w * 2);
    ctx.restore();
    const cone = ctx.createLinearGradient(0, headY, 0, 0);
    cone.addColorStop(0, rgba(theme.lamp, 0.2));
    cone.addColorStop(1, rgba(theme.lamp, 0.01));
    ctx.fillStyle = cone;
    poly(ctx, [[armX, headY], [armX - w * 0.5, 20], [armX + w * 0.5, 20]], cone);
    ctx.fillStyle = rgba(theme.lamp, 0.22);
    ctx.beginPath();
    ctx.ellipse(armX, 18, w * 0.42, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // base
  fillRR(ctx, -w * 0.055, -h * 0.08, w * 0.11, h * 0.08, 10, theme.lampPole, rgba(theme.ink, 0.8), 10);
  // pole + arm
  ctx.strokeStyle = rgba(theme.ink, 0.75);
  ctx.lineWidth = w * 0.075;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.05);
  ctx.lineTo(0, poleTop);
  ctx.quadraticCurveTo(0, headY, armX, headY);
  ctx.stroke();
  ctx.strokeStyle = theme.lampPole;
  ctx.lineWidth = w * 0.05;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.05);
  ctx.lineTo(0, poleTop);
  ctx.quadraticCurveTo(0, headY, armX, headY);
  ctx.stroke();
  // lamp head
  fillRR(ctx, armX - dir * w * 0.12 - w * 0.09, headY - w * 0.03, w * 0.18, w * 0.07, w * 0.03, theme.lampPole, rgba(theme.ink, 0.8), 8);
  fillCircle(ctx, armX, headY + w * 0.045, w * 0.062, theme.lamp, rgba(theme.ink, 0.7), 7);
  // pennants
  const fc = [YELLOW, RED, theme.shield, CREAM];
  for (let i = 0; i < 3; i++) {
    const fy = poleTop + h * (0.07 + i * 0.085);
    const wave = Math.sin(time * 2.2 + i * 1.1 + sp.seed) * w * 0.025;
    poly(ctx, [[0, fy], [dir * w * 0.24, fy + w * 0.03 + wave], [0, fy + w * 0.1]], fc[(i + sp.seed) % fc.length], rgba(theme.ink, 0.55), 5);
  }
  ctx.restore();
}

export function drawBillboard(ctx, sp, theme, time = 0) {
  const { w, h } = sp;
  const lift = sp.lift || 0;
  const board = sp.board || { lines: ['KALESH', 'FM 99.9'], bg: RED, fg: CREAM };
  const top = -lift - h;
  ctx.save();
  fillEllipse(ctx, 0, 10, w * 0.45, 34, 'rgba(0,0,0,0.2)');
  // legs
  for (const s of [-1, 1]) {
    const lx = s * w * 0.31;
    fillRR(ctx, lx - w * 0.03, top + h, w * 0.06, lift, 8, theme.woodDark, rgba(theme.ink, 0.8), 12);
    fillRR(ctx, lx - w * 0.014, top + h, w * 0.028, lift, 6, theme.wood, null, 0);
    strokePts(ctx, [[lx, top + h + lift * 0.15], [lx + s * w * 0.1, top + h + lift * 0.4]], rgba(theme.ink, 0.65), w * 0.018);
  }
  strokePts(ctx, [[-w * 0.3, -lift * 0.4], [w * 0.3, -lift * 0.55]], rgba(theme.ink, 0.55), w * 0.018);
  strokePts(ctx, [[w * 0.3, -lift * 0.4], [-w * 0.3, -lift * 0.55]], rgba(theme.ink, 0.55), w * 0.018);
  // board shadow / back
  fillRR(ctx, -w * 0.54, top + h * 0.045, w * 1.08, h * 1.02, 18, rgba(theme.ink, 0.55));
  fillRR(ctx, -w * 0.5, top, w, h, 16, board.bg, theme.ink, Math.max(18, w * 0.016));
  // top accent strip
  fillRR(ctx, -w * 0.46, top + h * 0.045, w * 0.92, h * 0.045, 4, rgba(CREAM, 0.86));
  // halftone dots
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = board.fg;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 9; c++) {
      if ((r + c) % 2 === 0) fillCircle(ctx, -w * 0.42 + c * w * 0.105, top + h * (0.68 + r * 0.055), w * 0.014, board.fg);
    }
  }
  ctx.restore();
  // text
  const lines = board.lines || ['KALESH'];
  const startY = top + h * (lines.length > 1 ? 0.33 : 0.5);
  const lh = h * 0.34;
  lines.forEach((line, i) => {
    textLine(ctx, line, 0, startY + i * lh, lh * 0.92, board.fg, {
      stroke: rgba(theme.ink, 0.85), strokeW: Math.max(10, h * 0.024), maxW: w * 0.86, rotate: (i % 2 ? 1 : -1) * 0.012,
    });
  });
  // small footer
  fillRR(ctx, -w * 0.36, top + h * 0.87, w * 0.72, h * 0.075, 4, rgba(theme.ink, 0.82));
  textLine(ctx, 'KALESHH NETWORK  •  24x7 MASALA', 0, top + h * 0.909, h * 0.045, CREAM, { font: FONT_BODY, maxW: w * 0.64 });
  // corner bolts + tape
  for (const c of [-1, 1]) {
    fillCircle(ctx, c * w * 0.46, top + h * 0.08, w * 0.012, CREAM, theme.ink, 12);
    fillCircle(ctx, c * w * 0.46, top + h * 0.92, w * 0.012, CREAM, theme.ink, 12);
  }
  ctx.save();
  ctx.translate(-w * 0.43, top + h * 0.05);
  ctx.rotate(-0.45);
  fillRR(ctx, -w * 0.09, -h * 0.025, w * 0.18, h * 0.05, 3, 'rgba(255,244,214,0.7)');
  ctx.restore();
  ctx.save();
  ctx.translate(w * 0.42, top + h * 0.95);
  ctx.rotate(-0.4);
  fillRR(ctx, -w * 0.08, -h * 0.022, w * 0.16, h * 0.044, 3, 'rgba(255,244,214,0.7)');
  ctx.restore();
  if (theme.night) {
    const glow = ctx.createRadialGradient(0, top + h * 0.5, h * 0.2, 0, top + h * 0.5, w * 0.8);
    glow.addColorStop(0, rgba(CREAM, 0.14));
    glow.addColorStop(1, rgba(CREAM, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow;
    ctx.fillRect(-w * 0.8, top - h * 0.3, w * 1.6, h * 1.6);
    ctx.restore();
  }
  ctx.restore();
}

const STALL_SIGNS = ['CHAI', 'CHAAT', 'MOMO'];

export function drawStall(ctx, sp, theme, time = 0) {
  const { w, h } = sp;
  const variant = sp.variant || 0;
  const label = STALL_SIGNS[variant % STALL_SIGNS.length];
  const top = -h * 0.8;
  ctx.save();
  fillEllipse(ctx, 0, 10, w * 0.45, 34, 'rgba(0,0,0,0.2)');
  // cart body
  fillRR(ctx, -w * 0.4, -h * 0.4, w * 0.8, h * 0.34, 14, theme.wood, rgba(theme.ink, 0.85), 16);
  fillRR(ctx, -w * 0.36, -h * 0.36, w * 0.72, h * 0.07, 8, theme.woodDark);
  ctx.strokeStyle = rgba(theme.ink, 0.35);
  ctx.lineWidth = 6;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.36, -h * 0.4 + (i * h * 0.34) / 4);
    ctx.lineTo(w * 0.36, -h * 0.4 + (i * h * 0.34) / 4);
    ctx.stroke();
  }
  // wheels
  for (const s of [-1, 1]) {
    fillCircle(ctx, s * w * 0.27, -h * 0.055, h * 0.07, '#2B2B30', rgba(theme.ink, 0.9), 14);
    fillCircle(ctx, s * w * 0.27, -h * 0.055, h * 0.03, CREAM, theme.ink, 8);
  }
  // poles
  for (const s of [-1, 1]) {
    strokePts(ctx, [[s * w * 0.38, -h * 0.38], [s * w * 0.38, top]], rgba(theme.ink, 0.8), w * 0.035);
    strokePts(ctx, [[s * w * 0.38, -h * 0.38], [s * w * 0.38, top]], theme.wood, w * 0.022);
  }
  // counter
  fillRR(ctx, -w * 0.44, -h * 0.47, w * 0.88, h * 0.09, 10, tint(theme.wood, 0.25), rgba(theme.ink, 0.8), 14);
  // kettle / pots and steam
  fillRR(ctx, -w * 0.22, -h * 0.56, w * 0.18, h * 0.1, 12, '#B9BEC4', rgba(theme.ink, 0.8), 10);
  fillRR(ctx, -w * 0.27, -h * 0.575, w * 0.08, h * 0.035, 8, '#8E959C', rgba(theme.ink, 0.8), 6);
  fillRR(ctx, w * 0.06, -h * 0.55, w * 0.14, h * 0.09, 10, '#D88B38', rgba(theme.ink, 0.8), 10);
  for (let i = 0; i < 3; i++) {
    const sx = -w * 0.16 + i * w * 0.07;
    ctx.strokeStyle = rgba(theme.steam, 0.72);
    ctx.lineWidth = w * 0.022;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const yy = -h * 0.6 - k * h * 0.035;
      const xx = sx + Math.sin(k * 0.9 + time * 2.4 + i * 2) * w * 0.03;
      if (k === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }
  // awning
  const stripe = variant % 2 ? [YELLOW, RED] : [TEAL, CREAM];
  for (let s = 0; s < 6; s++) {
    const x0 = -w * 0.5 + (s * w) / 6;
    poly(ctx, [
      [x0, top], [x0 + w / 6, top],
      [x0 + w / 6 + w * 0.03, top + h * 0.12], [x0 + w * 0.03, top + h * 0.12],
    ], stripe[s % 2], rgba(theme.ink, 0.55), 8);
    fillCircle(ctx, x0 + w / 12 + w * 0.015, top + h * 0.12, w / 12, stripe[s % 2]);
  }
  // sign
  fillRR(ctx, -w * 0.3, top - h * 0.11, w * 0.6, h * 0.12, 10, CREAM, theme.ink, 16);
  textLine(ctx, label, 0, top - h * 0.048, h * 0.095, theme.ink, { maxW: w * 0.5 });
  // bulbs
  if (theme.night) {
    for (let i = 0; i < 5; i++) {
      fillCircle(ctx, -w * 0.4 + i * w * 0.2, top + h * 0.15, w * 0.022, theme.lamp, theme.ink, 5);
    }
  }
  ctx.restore();
}

export function drawFinishGate(ctx, sp, theme, time = 0) {
  const { w, h } = sp;
  ctx.save();
  fillEllipse(ctx, 0, 20, w * 0.48, 70, 'rgba(0,0,0,0.22)');
  // pillars
  for (const s of [-1, 1]) {
    const px = s * w * 0.44;
    fillRR(ctx, px - w * 0.075, -h * 0.72, w * 0.15, h * 0.72, 18, RED, theme.ink, 26);
    for (let k = 0; k < 5; k++) {
      fillRR(ctx, px - w * 0.075, -h * 0.68 + k * h * 0.13, w * 0.15, h * 0.045, 4, CREAM);
    }
    fillRR(ctx, px - w * 0.11, -h * 0.05, w * 0.22, h * 0.06, 16, theme.ink);
    // top cap
    fillEllipse(ctx, px, -h * 0.73, w * 0.075, h * 0.045, YELLOW, theme.ink, 22);
  }
  // banner
  const bx = -w * 0.47;
  const bw = w * 0.94;
  const by = -h * 0.97;
  const bh = h * 0.29;
  fillRR(ctx, bx + 20, by + 26, bw, bh, 24, rgba(theme.ink, 0.5));
  fillRR(ctx, bx, by, bw, bh, 24, theme.ink, theme.ink, 30);
  fillRR(ctx, bx + w * 0.015, by + h * 0.02, bw - w * 0.03, bh - h * 0.04, 18, '#1D1B26');
  // checkered border
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 22; c++) {
      const cs = w * 0.022;
      ctx.fillStyle = (r + c) % 2 ? CREAM : theme.ink;
      ctx.fillRect(bx + w * 0.035 + c * cs, by + (r === 0 ? h * 0.012 : bh - h * 0.012 - cs), cs, cs);
    }
  }
  // title
  textLine(ctx, 'FINISH', 0, by + bh * 0.47, bh * 0.74, YELLOW, {
    stroke: CREAM, strokeW: bh * 0.07, maxW: bw * 0.72,
  });
  textLine(ctx, 'PARCEL PE CHALO!', 0, by + bh * 0.83, bh * 0.14, CREAM, { font: FONT_DISPLAY, maxW: bw * 0.7 });
  // marigold garland
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const gx = bx + bw * t;
    const gy = by + bh + h * 0.035 + Math.sin(t * Math.PI) * h * 0.035;
    fillCircle(ctx, gx, gy, w * 0.018, i % 2 ? YELLOW : ORANGE, rgba(theme.ink, 0.75), 8);
  }
  // top truss + flags
  strokePts(ctx, [[-w * 0.44, -h * 0.99], [w * 0.44, -h * 0.99]], theme.ink, w * 0.035);
  for (let i = 0; i < 9; i++) {
    const fx = -w * 0.44 + i * w * 0.03;
    const t = i / 8;
    const flag = [YELLOW, RED, TEAL, CREAM][i % 4];
    const wave = Math.sin(time * 2.5 + i) * w * 0.006;
    poly(ctx, [[fx, -h * 0.99], [fx + w * 0.085, -h * 1.045 + wave], [fx, -h * 1.09]], flag, rgba(theme.ink, 0.7), 8);
  }
  ctx.restore();
}
