import { shade, rgba } from '../data.js';
import {
  CREAM, INK, YELLOW, RED, ORANGE, WHITE,
  fillRR, fillEllipse, fillCircle, poly, strokePts, textLine, rrPath, FONT_BODY, FONT_DISPLAY,
} from './core.js';

function glowRing(ctx, color, time, radius = 310) {
  ctx.save();
  const pulse = 1 + Math.sin(time * 4) * 0.08;
  const gr = ctx.createRadialGradient(0, 0, 40, 0, 0, radius * 1.5);
  gr.addColorStop(0, rgba(color, 0.3));
  gr.addColorStop(0.6, rgba(color, 0.12));
  gr.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.ellipse(0, 10, radius * 1.5 * pulse, radius * 0.45 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 34;
  ctx.strokeStyle = rgba(color, 0.95);
  ctx.setLineDash([170, 90]);
  ctx.lineDashOffset = -time * 240;
  ctx.beginPath();
  ctx.ellipse(0, 10, radius * pulse, radius * 0.32 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 12;
  ctx.strokeStyle = rgba(CREAM, 0.85);
  ctx.beginPath();
  ctx.ellipse(0, 10, radius * 1.12 * pulse, radius * 0.37 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function itemLabel(ctx, text, color, y, time) {
  const bob = Math.sin(time * 3.2) * 18;
  const bw = Math.max(420, text.length * 120 + 180);
  ctx.save();
  ctx.translate(0, y + bob);
  ctx.rotate(Math.sin(time * 1.8) * 0.035);
  fillRR(ctx, -bw / 2 + 14, -88 + 16, bw, 150, 30, rgba(INK, 0.55));
  fillRR(ctx, -bw / 2, -88, bw, 150, 30, color, INK, 22);
  fillRR(ctx, -bw / 2 + 18, -72, bw - 36, 22, 10, rgba(CREAM, 0.7));
  textLine(ctx, text, 0, 4, 108, INK, { font: FONT_DISPLAY, maxW: bw - 100 });
  ctx.restore();
}

function sparkle(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.28;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawChai(ctx, p, theme, time) {
  const bob = Math.sin(time * 3.4 + p.phase) * 34;
  ctx.save();
  // glow column
  const beam = ctx.createLinearGradient(0, -80, 0, -1050);
  beam.addColorStop(0, rgba(theme.pickupRing, 0.22));
  beam.addColorStop(1, rgba(theme.pickupRing, 0));
  poly(ctx, [[-150, 0], [-260, -1050], [260, -1050], [150, 0]], beam);
  ctx.translate(0, bob);
  const halo = ctx.createRadialGradient(0, -520, 30, 0, -520, 420);
  halo.addColorStop(0, rgba(theme.pickupRing, 0.55));
  halo.addColorStop(1, rgba(theme.pickupRing, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -520, 420, 0, Math.PI * 2);
  ctx.fill();

  // steam
  for (let i = 0; i < 3; i++) {
    const sx = -70 + i * 70;
    ctx.strokeStyle = rgba(theme.steam, 0.85);
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const yy = -700 - k * 34;
      const xx = sx + Math.sin(k * 0.85 + time * 2.6 + i * 2.1) * 34;
      if (k === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }

  // glass
  const topY = -690;
  const botY = -330;
  const topW = 205;
  const botW = 140;
  ctx.beginPath();
  ctx.moveTo(-topW / 2, topY);
  ctx.lineTo(topW / 2, topY);
  ctx.lineTo(botW / 2, botY - 12);
  ctx.quadraticCurveTo(botW / 2, botY, botW / 2 - 20, botY);
  ctx.lineTo(-botW / 2 + 20, botY);
  ctx.quadraticCurveTo(-botW / 2, botY, -botW / 2, botY - 12);
  ctx.closePath();
  const tea = ctx.createLinearGradient(0, topY, 0, botY);
  tea.addColorStop(0, '#F7C56B');
  tea.addColorStop(0.4, '#D98B32');
  tea.addColorStop(1, '#9A551E');
  ctx.fillStyle = tea;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 24;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // milk foam at top
  fillRR(ctx, -topW / 2 + 18, topY + 4, topW - 36, 46, 20, '#FFF1D2', INK, 12);
  // glass highlights
  fillRR(ctx, -topW / 2 + 30, topY + 80, 26, 170, 12, rgba(WHITE, 0.4));
  fillRR(ctx, botW / 2 - 46, topY + 110, 14, 130, 8, rgba(WHITE, 0.25));
  // saucer-like base shadow
  fillEllipse(ctx, 0, botY + 8, 112, 24, '#2A2420', INK, 10);
  // label stripe
  fillRR(ctx, -botW / 2 + 8, botY - 160, botW - 16, 76, 12, RED, INK, 10);
  textLine(ctx, 'CUTTING', 0, botY - 120, 46, CREAM, { font: FONT_DISPLAY, maxW: botW - 34 });

  sparkle(ctx, -250, -620, 46 + Math.sin(time * 5) * 8, CREAM);
  sparkle(ctx, 240, -450, 34 + Math.sin(time * 4 + 1) * 6, theme.pickupRing);
  sparkle(ctx, -210, -820, 28, theme.pickupRing);
  ctx.restore();
  itemLabel(ctx, 'CHAI', theme.pickupRing, -1040, time);
}

function drawShield(ctx, p, theme, time) {
  const bob = Math.sin(time * 3.1 + p.phase) * 34;
  ctx.save();
  const beam = ctx.createLinearGradient(0, -80, 0, -1050);
  beam.addColorStop(0, rgba(theme.shield, 0.22));
  beam.addColorStop(1, rgba(theme.shield, 0));
  poly(ctx, [[-150, 0], [-260, -1050], [260, -1050], [150, 0]], beam);
  ctx.translate(0, bob);
  const halo = ctx.createRadialGradient(0, -540, 30, 0, -540, 430);
  halo.addColorStop(0, rgba(theme.shield, 0.55));
  halo.addColorStop(1, rgba(theme.shield, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -540, 430, 0, Math.PI * 2);
  ctx.fill();
  // outer spinner ring
  ctx.save();
  ctx.translate(0, -540);
  ctx.rotate(time * 0.9);
  ctx.strokeStyle = rgba(CREAM, 0.8);
  ctx.lineWidth = 20;
  ctx.setLineDash([70, 60]);
  ctx.beginPath();
  ctx.arc(0, 0, 290, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  // badge
  fillCircle(ctx, 0, -540, 225, theme.shieldDark, INK, 26);
  fillCircle(ctx, 0, -540, 192, theme.shield, rgba(CREAM, 0.85), 14);
  fillCircle(ctx, 0, -540, 156, rgba(theme.shieldDark, 0.55));
  // shield emblem
  ctx.save();
  ctx.translate(0, -540);
  ctx.beginPath();
  ctx.moveTo(0, 105);
  ctx.quadraticCurveTo(-92, 62, -108, -20);
  ctx.lineTo(-108, -78);
  ctx.lineTo(0, -112);
  ctx.lineTo(108, -78);
  ctx.lineTo(108, -20);
  ctx.quadraticCurveTo(92, 62, 0, 105);
  ctx.closePath();
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 18;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // check mark
  ctx.strokeStyle = theme.shieldDark;
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-52, -6);
  ctx.lineTo(-12, 38);
  ctx.lineTo(58, -46);
  ctx.stroke();
  ctx.restore();
  // sparkles
  sparkle(ctx, -230, -760, 40 + Math.sin(time * 5.2) * 8, CREAM);
  sparkle(ctx, 240, -400, 34 + Math.sin(time * 4.4 + 1) * 6, theme.shield);
  sparkle(ctx, 160, -810, 24, CREAM);
  ctx.restore();
  itemLabel(ctx, 'JUGAAD', theme.shield, -1040, time);
}

export function drawPickup(ctx, p, theme, time = 0) {
  ctx.save();
  glowRing(ctx, p.type === 'nitro' ? theme.pickupRing : theme.shield, time, 300);
  if (p.type === 'nitro') drawChai(ctx, p, theme, time);
  else drawShield(ctx, p, theme, time);
  ctx.restore();
}

export function drawParcel(ctx, theme, time = 0) {
  const bob = Math.sin(time * 4.2) * 34;
  const rot = Math.sin(time * 2.2) * 0.045;
  ctx.save();
  // rays
  ctx.save();
  ctx.translate(0, -460);
  ctx.rotate(time * 0.35);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    poly(ctx, [[250, -26], [360 + (i % 2) * 40, 0], [250, 26]], rgba(theme.pickupRing, 0.34));
  }
  ctx.restore();
  const halo = ctx.createRadialGradient(0, -470, 40, 0, -470, 480);
  halo.addColorStop(0, rgba(theme.pickupRing, 0.62));
  halo.addColorStop(1, rgba(theme.pickupRing, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -470, 480, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, -470 + bob);
  ctx.rotate(rot);
  // speed swooshes
  ctx.strokeStyle = rgba(CREAM, 0.5);
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const yy = -80 + i * 74;
    ctx.beginPath();
    ctx.moveTo(-360 - i * 30, yy);
    ctx.lineTo(-270, yy);
    ctx.moveTo(270, yy);
    ctx.lineTo(340 + i * 30, yy);
    ctx.stroke();
  }
  // box
  const bw = 500;
  const bh = 390;
  const x = -bw / 2;
  const y = -bh / 2;
  fillRR(ctx, x + 20, y + 26, bw, bh, 24, rgba(INK, 0.5));
  fillRR(ctx, x, y, bw, bh, 24, '#C98E4F', INK, 28);
  // top lid
  ctx.beginPath();
  ctx.moveTo(x + 24, y + 12);
  ctx.lineTo(x + bw - 24, y + 12);
  ctx.lineTo(x + bw - 70, y + 108);
  ctx.lineTo(x + 70, y + 108);
  ctx.closePath();
  ctx.fillStyle = '#E3B27A';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 18;
  ctx.stroke();
  // tape strip
  fillRR(ctx, -46, y + 10, 92, bh - 16, 6, '#F4E0A8', rgba(INK, 0.7), 10);
  fillRR(ctx, -46, y + 48, 92, 26, 3, rgba(WHITE, 0.3));
  // stamp label
  fillRR(ctx, 70, y + 128, 170, 104, 10, CREAM, INK, 14);
  textLine(ctx, 'KALESHI', 155, y + 160, 46, RED, { font: FONT_DISPLAY, maxW: 150 });
  textLine(ctx, 'EXPRESS', 155, y + 202, 34, INK, { font: FONT_BODY, maxW: 148 });
  // big word
  textLine(ctx, 'PARCEL', -82, y + 262, 82, INK, { font: FONT_DISPLAY, maxW: 286, rotate: -0.05 });
  fillRR(ctx, -220, y + 308, 150, 38, 6, rgba(CREAM, 0.7));
  // fragile arrows
  for (const s of [-1, 1]) {
    const ax = -140 + (s < 0 ? 0 : 56);
    poly(ctx, [[ax, y + 322], [ax - 22, y + 350], [ax - 8, y + 350], [ax - 8, y + 376], [ax + 8, y + 376], [ax + 8, y + 350], [ax + 22, y + 350]], RED, INK, 6);
  }
  // barcode
  ctx.fillStyle = rgba(INK, 0.8);
  for (let i = 0; i < 9; i++) ctx.fillRect(x + 38 + i * 15, y + 120 + (i % 3) * 2, 6, 70);
  // bungee rope
  ctx.strokeStyle = '#2E2D33';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 40);
  ctx.quadraticCurveTo(0, y + bh + 24, x + bw - 6, y + 40);
  ctx.stroke();
  // corner metal
  for (const [cx, cy] of [[x + 22, y + 24], [x + bw - 22, y + 24], [x + 22, y + bh - 24], [x + bw - 22, y + bh - 24]]) {
    fillCircle(ctx, cx, cy, 17, '#D9D2C3', INK, 10);
  }
  ctx.restore();
  itemLabel(ctx, 'PARCEL', theme.pickupRing, -1040, time);
}
