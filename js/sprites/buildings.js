import { shade, rgba } from '../data.js';
import { mulberry32 } from '../track.js';
import {
  CREAM, INK, YELLOW, RED, ORANGE, TEAL, WHITE, clamp,
  fillRR, fillEllipse, fillCircle, poly, strokePts, archPath, rrPath, textLine, tint, FONT_BODY, FONT_DISPLAY,
} from './core.js';

function windowPane(ctx, cx, cy, ww, hh, theme, rand, balcony = false) {
  const lit = theme.night && rand() < 0.52;
  const glass = lit
    ? theme.windowLit[Math.floor(rand() * theme.windowLit.length)]
    : theme.night
      ? '#1B2A3D'
      : shade(theme.glass, -0.42);
  rrPath(ctx, cx - ww / 2, cy - hh / 2, ww, hh, ww * 0.12);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = rgba(theme.ink, 0.65);
  ctx.lineWidth = Math.max(1, ww * 0.06);
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = lit ? 0.45 : 0.24;
  ctx.fillStyle = WHITE;
  if (lit) ctx.fillRect(cx - ww * 0.32, cy - hh * 0.28, ww * 0.16, hh * 0.42);
  else {
    ctx.beginPath();
    ctx.moveTo(cx - ww * 0.35, cy + hh * 0.4);
    ctx.lineTo(cx + ww * 0.1, cy - hh * 0.4);
    ctx.lineTo(cx + ww * 0.25, cy - hh * 0.4);
    ctx.lineTo(cx - ww * 0.2, cy + hh * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = rgba(CREAM, theme.night ? 0.32 : 0.6);
  ctx.fillRect(cx - ww * 0.62, cy + hh / 2 - ww * 0.02, ww * 1.24, Math.max(1, hh * 0.05));
  if (balcony) {
    ctx.strokeStyle = rgba(theme.ink, 0.75);
    ctx.lineWidth = Math.max(1, ww * 0.05);
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + (k * ww) / 5, cy + hh / 2);
      ctx.lineTo(cx + (k * ww) / 5, cy + hh / 2 + hh * 0.28);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - ww * 0.66, cy + hh / 2 + hh * 0.28);
    ctx.lineTo(cx + ww * 0.66, cy + hh / 2 + hh * 0.28);
    ctx.stroke();
  }
}

function acUnit(ctx, x, y, s, ink) {
  fillRR(ctx, x, y, s, s * 0.7, s * 0.08, '#D9D3C2', rgba(ink, 0.8), Math.max(1, s * 0.07));
  ctx.strokeStyle = rgba(ink, 0.5);
  ctx.lineWidth = Math.max(1, s * 0.06);
  ctx.beginPath();
  ctx.arc(x + s * 0.32, y + s * 0.35, s * 0.22, 0.3, Math.PI * 1.8);
  ctx.stroke();
}

function drawTech(ctx, sp, theme, city, dark, light) {
  const { w, h } = sp;
  const base = theme.buildings[Math.abs((sp.colorIdx + sp.seed) % theme.buildings.length)];
  const bw = w * 0.8;
  fillRR(ctx, bw * 0.34, -h * 0.86, w * 0.13, h * 0.86, 10, dark);
  fillRR(ctx, -bw / 2, -h * 0.86, bw, h * 0.86, 8, base);
  fillRR(ctx, -bw * 0.34, -h * 0.97, bw * 0.68, h * 0.14, 10, shade(base, 0.14), dark, 14);
  fillRR(ctx, -bw * 0.19, -h * 1.045, bw * 0.38, h * 0.09, 8, dark);
  fillRR(ctx, -bw * 0.29, -h * 0.995, bw * 0.58, h * 0.022, 0, YELLOW);
  const gx = -w * 0.11;
  const gw = w * 0.21;
  ctx.fillStyle = theme.night ? '#0D2033' : '#1E4A63';
  ctx.fillRect(gx, -h * 0.78, gw, h * 0.67);
  const floors = Math.max(4, Math.round((h * 0.67) / (w * 0.14)));
  for (let r = 0; r < floors; r++) {
    const yy = -h * 0.78 + ((r + 0.5) * h * 0.67) / floors;
    ctx.fillStyle = rgba(theme.glass, theme.night ? 0.22 : 0.35);
    ctx.fillRect(gx, yy - 5, gw, 10);
    for (let c = 0; c < 2; c++) {
      const lit = theme.night ? Math.sin(r * 12.3 + c * 4.1 + sp.seed) > -0.2 : Math.sin(r * 3.1 + c * 7 + sp.seed) > 0.75;
      ctx.fillStyle = lit ? theme.windowLit[(r + c + sp.seed) % theme.windowLit.length] : rgba(theme.glass, theme.night ? 0.2 : 0.38);
      ctx.fillRect(gx + gw * (0.14 + c * 0.44), yy - h * 0.016, gw * 0.28, h * 0.032);
    }
  }
  for (let r = 0; r < Math.floor(floors / 2); r++) {
    fillRR(ctx, bw * 0.3, -h * 0.72 + r * h * 0.16, w * 0.13, h * 0.024, 4, light);
  }
  strokePts(ctx, [[w * 0.05, -h * 1.04], [w * 0.05, -h * 1.15]], theme.ink, Math.max(8, w * 0.018));
  fillCircle(ctx, w * 0.05, -h * 1.155, Math.max(10, w * 0.024), theme.night ? '#FF4B3A' : dark, theme.ink, 6);
  fillRR(ctx, -bw * 0.3, -h * 0.885, bw * 0.6, h * 0.055, 6, theme.ink);
  textLine(ctx, city.id === 'bengaluru' ? 'NIMBUS TECH' : 'CYBER HUB', 0, -h * 0.857, h * 0.036, CREAM, {
    font: FONT_BODY, maxW: bw * 0.5,
  });
  for (let k = 0; k < 3; k++) fillRR(ctx, bw * 0.36, -h * (0.7 - k * 0.2), w * 0.09, h * 0.018, 3, dark);
}

function drawShop(ctx, sp, theme, city, dark, light) {
  const { w, h } = sp;
  const base = theme.buildings[Math.abs((sp.colorIdx + sp.seed) % theme.buildings.length)];
  const bodyX = -w * 0.44;
  const bodyW = w * 0.88;
  const shutY = -h * 0.36;
  ctx.fillStyle = dark;
  ctx.fillRect(bodyX + bodyW, -h * 0.94, w * 0.1, h * 0.94);
  ctx.fillStyle = base;
  ctx.fillRect(bodyX, -h, bodyW, h);
  fillRR(ctx, bodyX - w * 0.02, -h * 1.03, bodyW + w * 0.04, h * 0.055, 6, light, dark, 12);
  fillRR(ctx, bodyX + w * 0.12, -h * 1.082, w * 0.2, h * 0.06, 6, '#2E3B44', theme.ink, 8);
  fillRR(ctx, bodyX + w * 0.24, -h * 1.15, w * 0.03, h * 0.1, 3, '#2E3B44');
  for (let i = 0; i < 2; i++) {
    windowPane(ctx, bodyX + bodyW * (0.3 + i * 0.4), -h * 0.79, w * 0.15, h * 0.17, theme, () => Math.sin(sp.seed + i * 9), Math.sin(sp.seed + i) > 0.2);
  }
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = theme.ink;
  for (let i = 0; i < 4; i++) {
    const sx = bodyX + w * (0.08 + ((i * 0.23 + (sp.seed % 10) * 0.07) % 0.78));
    ctx.fillRect(sx, -h * 0.88, w * 0.022, h * 0.3);
  }
  ctx.restore();
  if (theme.night) {
    const g = ctx.createLinearGradient(0, shutY - h * 0.1, 0, 0);
    g.addColorStop(0, 'rgba(255,205,100,0)');
    g.addColorStop(0.4, 'rgba(255,205,100,0.26)');
    g.addColorStop(1, 'rgba(255,205,100,0.08)');
    ctx.fillStyle = g;
    ctx.fillRect(bodyX, shutY - h * 0.1, bodyW, h * 0.48);
  }
  fillRR(ctx, bodyX + w * 0.05, -h * 0.52, bodyW - w * 0.1, h * 0.15, 8, CREAM, theme.ink, 18);
  fillRR(ctx, bodyX + w * 0.07, -h * 0.443, bodyW - w * 0.14, h * 0.018, 3, RED);
  const shopName = city.shops[(sp.shop + sp.seed) % city.shops.length];
  textLine(ctx, shopName, 0, -h * 0.452, h * 0.125, theme.ink, { font: FONT_DISPLAY, maxW: bodyW - w * 0.18 });
  fillCircle(ctx, bodyX + w * 0.1, -h * 0.446, h * 0.018, RED);
  fillCircle(ctx, bodyX + bodyW - w * 0.1, -h * 0.446, h * 0.018, RED);
  const ay = -h * 0.37;
  const ah = h * 0.085;
  const stripeCols = sp.seed % 3 === 0 ? [RED, CREAM] : sp.seed % 3 === 1 ? [YELLOW, theme.ink] : [TEAL, CREAM];
  for (let s = 0; s < 7; s++) {
    const sx = bodyX + (s * bodyW) / 7;
    poly(ctx, [
      [sx, ay], [sx + bodyW / 7, ay],
      [sx + bodyW / 7 + w * 0.025, ay + ah], [sx + w * 0.025, ay + ah],
    ], stripeCols[s % 2]);
    fillCircle(ctx, sx + bodyW / 14 + w * 0.0125, ay + ah, bodyW / 14, stripeCols[s % 2]);
  }
  ctx.strokeStyle = rgba(theme.ink, 0.8);
  ctx.lineWidth = Math.max(6, w * 0.008);
  ctx.beginPath();
  ctx.moveTo(bodyX, ay);
  ctx.lineTo(bodyX + bodyW, ay);
  ctx.stroke();
  const fx = bodyX + w * 0.04;
  const fw = bodyW - w * 0.08;
  ctx.fillStyle = theme.night ? '#3A2A16' : '#211E1A';
  ctx.fillRect(fx, shutY, fw, h * 0.36);
  const shutterH = h * 0.24;
  fillRR(ctx, fx + w * 0.02, shutY + h * 0.015, fw * 0.58, shutterH, 4, theme.night ? '#6F6A60' : '#B9B2A4', rgba(theme.ink, 0.8), 12);
  ctx.strokeStyle = rgba(theme.ink, 0.35);
  ctx.lineWidth = Math.max(3, w * 0.005);
  for (let k = 1; k < 7; k++) {
    const yy = shutY + h * 0.015 + (shutterH * k) / 7;
    ctx.beginPath();
    ctx.moveTo(fx + w * 0.02, yy);
    ctx.lineTo(fx + w * 0.02 + fw * 0.58, yy);
    ctx.stroke();
  }
  fillRR(ctx, fx + fw * 0.64, shutY + h * 0.13, fw * 0.32, h * 0.21, 6, theme.night ? '#FFCF70' : '#E9D5AD', theme.ink, 10);
  for (let k = 0; k < 4; k++) {
    fillCircle(ctx, fx + fw * 0.69 + k * fw * 0.065, shutY + h * 0.235, h * 0.026, [RED, YELLOW, '#1E8B4D', ORANGE][(k + sp.seed) % 4], theme.ink, 6);
  }
  textLine(ctx, 'FRESH', fx + fw * 0.8, shutY + h * 0.165, h * 0.038, theme.ink, { font: FONT_BODY, maxW: fw * 0.27 });
  fillRR(ctx, fx, shutY + h * 0.33, fw, h * 0.035, 2, dark);
}

function drawHaveli(ctx, sp, theme, dark, light) {
  const { w, h } = sp;
  const base = theme.buildings[Math.abs((sp.colorIdx + sp.seed) % theme.buildings.length)];
  const bodyX = -w * 0.45;
  const bodyW = w * 0.9;
  const top = -h * 0.95;
  const trim = tint(base, 0.55);
  fillRR(ctx, bodyX + bodyW, top + h * 0.04, w * 0.1, h * 0.91, 6, dark);
  ctx.fillStyle = base;
  ctx.fillRect(bodyX, top, bodyW, h * 0.95);
  fillRR(ctx, bodyX - w * 0.01, -h * 0.09, bodyW + w * 0.02, h * 0.1, 4, dark);
  for (let i = 0; i < 7; i++) {
    fillRR(ctx, bodyX + (i * bodyW) / 7 + w * 0.012, top - h * 0.035, bodyW / 7 - w * 0.032, h * 0.06, 4, base, rgba(theme.ink, 0.35), 8);
  }
  fillRR(ctx, bodyX, top + h * 0.03, bodyW, h * 0.028, 3, trim, rgba(theme.ink, 0.35), 8);
  fillRR(ctx, bodyX, -h * 0.47, bodyW, h * 0.03, 3, trim, rgba(theme.ink, 0.3), 8);
  fillRR(ctx, bodyX, -h * 0.27, bodyW, h * 0.022, 3, trim, rgba(theme.ink, 0.3), 8);
  const dx = w * 0.19;
  fillEllipse(ctx, dx, top - h * 0.01, w * 0.115, h * 0.095, light, theme.ink, 14);
  ctx.fillStyle = base;
  ctx.fillRect(dx - w * 0.13, top - h * 0.01, w * 0.26, h * 0.04);
  strokePts(ctx, [[dx, top - h * 0.1], [dx, top - h * 0.155]], '#E8B63C', Math.max(7, w * 0.012));
  fillCircle(ctx, dx, top - h * 0.16, Math.max(9, w * 0.018), '#E8B63C');
  fillEllipse(ctx, -w * 0.23, top - h * 0.005, w * 0.075, h * 0.055, shade(base, 0.2), theme.ink, 12);
  fillEllipse(ctx, -w * 0.23, top - h * 0.022, w * 0.038, h * 0.075, light, theme.ink, 10);
  for (let i = 0; i < 3; i++) {
    const cx = -w * 0.28 + i * w * 0.28;
    archPath(ctx, cx, -h * 0.63, w * 0.105, h * 0.18);
    const lit = theme.night && Math.sin(sp.seed + i * 5.1) > -0.1;
    ctx.fillStyle = lit ? theme.windowLit[(i + sp.seed) % theme.windowLit.length] : theme.night ? '#1A2434' : '#244A5A';
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = Math.max(8, w * 0.012);
    ctx.stroke();
    ctx.strokeStyle = rgba(theme.ink, 0.5);
    ctx.lineWidth = Math.max(4, w * 0.006);
    ctx.beginPath();
    ctx.moveTo(cx, -h * 0.72);
    ctx.lineTo(cx, -h * 0.54);
    ctx.moveTo(cx - w * 0.05, -h * 0.61);
    ctx.lineTo(cx + w * 0.05, -h * 0.61);
    ctx.stroke();
    fillRR(ctx, cx - w * 0.085, -h * 0.53, w * 0.17, h * 0.016, 3, light, rgba(theme.ink, 0.4), 6);
  }
  fillRR(ctx, -w * 0.125, -h * 0.46, w * 0.25, h * 0.2, 14, light, theme.ink, 12);
  archPath(ctx, 0, -h * 0.37, w * 0.13, h * 0.14);
  ctx.fillStyle = theme.night ? '#FFD37A' : '#1D4455';
  ctx.fill();
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 8;
  ctx.stroke();
  fillEllipse(ctx, 0, -h * 0.485, w * 0.16, h * 0.05, dark, theme.ink, 10);
  fillCircle(ctx, 0, -h * 0.53, Math.max(8, w * 0.014), '#E8B63C');
  archPath(ctx, 0, -h * 0.19, w * 0.2, h * 0.32);
  ctx.fillStyle = theme.night ? '#3C2B1A' : shade(TEAL, 0.05);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = Math.max(10, w * 0.016);
  ctx.stroke();
  ctx.strokeStyle = rgba(theme.ink, 0.55);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.35);
  ctx.lineTo(0, -h * 0.03);
  ctx.stroke();
  fillCircle(ctx, -w * 0.028, -h * 0.17, w * 0.01, '#E8B63C');
  fillCircle(ctx, w * 0.028, -h * 0.17, w * 0.01, '#E8B63C');
  for (const s of [-1, 1]) {
    archPath(ctx, s * w * 0.29, -h * 0.18, w * 0.12, h * 0.24);
    ctx.fillStyle = theme.night ? '#2F2418' : '#244A5A';
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  for (let i = -4; i <= 4; i++) {
    fillCircle(ctx, i * w * 0.03, -h * 0.455 + Math.abs(i) * h * 0.008, w * 0.011, i % 2 ? YELLOW : ORANGE, rgba(theme.ink, 0.6), 4);
  }
}

function drawFlat(ctx, sp, theme, dark, light) {
  const { w, h } = sp;
  const base = theme.buildings[Math.abs((sp.colorIdx + sp.seed) % theme.buildings.length)];
  const bodyX = -w * 0.43;
  const bodyW = w * 0.86;
  const top = -h * 0.97;
  fillRR(ctx, bodyX + bodyW, top + h * 0.03, w * 0.1, h * 0.94, 6, dark);
  ctx.fillStyle = base;
  ctx.fillRect(bodyX, top, bodyW, h * 0.97);
  fillRR(ctx, bodyX - w * 0.015, -h, bodyW + w * 0.03, h * 0.045, 5, light, rgba(theme.ink, 0.35), 8);
  fillRR(ctx, bodyX + w * 0.09, -h * 1.025, w * 0.18, h * 0.075, 10, '#D9D2C0', theme.ink, 9);
  fillRR(ctx, bodyX + w * 0.115, -h * 1.055, w * 0.13, h * 0.035, 6, '#B6AF9D', theme.ink, 8);
  fillRR(ctx, bodyX + bodyW * 0.69, -h * 1.035, w * 0.16, h * 0.085, 4, shade(base, 0.1), theme.ink, 8);
  strokePts(ctx, [[bodyX + bodyW * 0.86, -h * 0.995], [bodyX + bodyW * 0.84, -h * 1.11]], theme.ink, 9);
  strokePts(ctx, [[bodyX + bodyW * 0.8, -h * 1.075], [bodyX + bodyW * 0.9, -h * 1.07]], theme.ink, 6);
  const cols = 3;
  const rows = clamp(Math.round(h / (w * 0.36)), 2, 6);
  const gx0 = bodyX + w * 0.08;
  const gw = bodyW - w * 0.16;
  const gy0 = -h * 0.9;
  const gh = h * 0.74;
  const ww = w * 0.125;
  const wh = Math.min(h * 0.1, (gh / rows) * 0.52);
  const balconyRow = rows >= 3 ? 1 : -1;
  for (let r = 0; r < rows; r++) {
    const cy = gy0 + ((r + 0.5) * gh) / rows;
    const hasBalcony = r === balconyRow;
    for (let c = 0; c < cols; c++) {
      const cx = gx0 + ((c + 0.5) * gw) / cols;
      windowPane(ctx, cx, cy, ww, wh, theme, () => Math.sin((r * 7 + c * 13 + sp.seed) * 1.7), hasBalcony);
      if (Math.sin(r * 5.1 + c * 2.3 + sp.seed) > 0.3) acUnit(ctx, cx + ww * 0.72, cy - wh * 0.1, w * 0.075, theme.ink);
      if (Math.sin(r * 9.7 + c * 4.1 + sp.seed) > 0.55) {
        fillRR(ctx, cx - ww * 0.35, cy + wh * 0.54, ww * 0.2, wh * 0.22, 3, '#B4552D');
        fillCircle(ctx, cx - ww * 0.25, cy + wh * 0.44, ww * 0.25, theme.treeGreens[1]);
      }
    }
    if (hasBalcony) {
      fillRR(ctx, bodyX + w * 0.035, cy + wh * 0.95, bodyW - w * 0.07, h * 0.015, 3, shade(base, 0.42), rgba(theme.ink, 0.45), 6);
      ctx.strokeStyle = rgba(theme.ink, 0.55);
      ctx.lineWidth = Math.max(3, w * 0.006);
      for (let k = 0; k <= 10; k++) {
        const rx = bodyX + w * 0.05 + (k * (bodyW - w * 0.1)) / 10;
        ctx.beginPath();
        ctx.moveTo(rx, cy + wh * 0.95);
        ctx.lineTo(rx, cy + wh * 0.95 - h * 0.04);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(bodyX + w * 0.05, cy + wh * 0.95 - h * 0.04);
      ctx.lineTo(bodyX + bodyW - w * 0.05, cy + wh * 0.95 - h * 0.04);
      ctx.stroke();
    }
  }
  // clothes line on roof
  const y0 = -h * 0.97;
  ctx.strokeStyle = rgba(theme.ink, 0.7);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(bodyX + w * 0.04, y0 + h * 0.02);
  ctx.quadraticCurveTo(0, y0 + h * 0.1, bodyX + bodyW - w * 0.04, y0 + h * 0.02);
  ctx.stroke();
  const clothes = [RED, CREAM, '#2B7A9B', YELLOW, '#D8337A'];
  for (let k = 0; k < 5; k++) {
    const t = 0.16 + k * 0.17;
    const cx = bodyX + bodyW * t;
    const sag = Math.sin(t * Math.PI) * h * 0.05;
    fillRR(ctx, cx - w * 0.035, y0 + h * 0.04 + sag, w * 0.07, h * 0.075, 4, clothes[(k + sp.seed) % clothes.length], rgba(theme.ink, 0.55), 5);
  }
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = theme.ink;
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(bodyX + w * (0.1 + ((i * 0.31 + (sp.seed % 7) * 0.08) % 0.7)), top + h * 0.05, w * 0.02, h * 0.3);
  }
  ctx.restore();
}

export function drawBuilding(ctx, sp, theme, city) {
  const { w, h } = sp;
  const base = theme.buildings[Math.abs((sp.colorIdx + sp.seed) % theme.buildings.length)];
  const dark = shade(base, -0.32);
  const light = shade(base, 0.35);
  ctx.save();
  fillEllipse(ctx, 0, 8, w * 0.56, 40, 'rgba(0,0,0,0.2)');
  if (sp.style === 'tech') drawTech(ctx, sp, theme, city, dark, light);
  else if (sp.style === 'shop') drawShop(ctx, sp, theme, city, dark, light);
  else if (sp.style === 'haveli') drawHaveli(ctx, sp, theme, dark, light);
  else drawFlat(ctx, sp, theme, dark, light);
  ctx.restore();
}
