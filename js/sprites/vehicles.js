import { shade, rgba } from '../data.js';
import {
  CREAM, INK, YELLOW, RED, ORANGE, TEAL, WHITE,
  fillRR, fillEllipse, fillCircle, poly, strokePts, textLine, tint, FONT_BODY, FONT_DISPLAY, tube,
} from './core.js';

function rearWheel(ctx, x, y, r, theme) {
  fillCircle(ctx, x, y, r, '#222226', rgba(theme.ink, 0.95), r * 0.16);
  fillCircle(ctx, x, y, r * 0.55, '#8E8B84', rgba(theme.ink, 0.8), r * 0.1);
  fillCircle(ctx, x, y, r * 0.24, '#C9C2B4', rgba(theme.ink, 0.8), r * 0.08);
  ctx.strokeStyle = rgba(CREAM, 0.22);
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.82, -2.4, -0.6);
  ctx.stroke();
}

function shadow(ctx, w, k = 0.5) {
  fillEllipse(ctx, 0, 8, w * k, Math.max(22, w * 0.055), 'rgba(0,0,0,0.3)');
}

function drawAuto(ctx, t, meta, theme, time) {
  const { w, h } = meta;
  const wob = Math.sin(time * 11 + t.wobble) * w * 0.012;
  const body = theme.autoBody;
  const roof = theme.autoRoof;
  ctx.save();
  ctx.translate(0, wob);
  shadow(ctx, w, 0.46);
  rearWheel(ctx, -w * 0.325, -h * 0.075, h * 0.085, theme);
  rearWheel(ctx, w * 0.325, -h * 0.075, h * 0.085, theme);
  // lower chassis
  fillRR(ctx, -w * 0.36, -h * 0.24, w * 0.72, h * 0.15, h * 0.05, '#2A2B2F', rgba(theme.ink, 0.9), 14);
  // body
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.18);
  ctx.quadraticCurveTo(-w * 0.5, -h * 0.42, -w * 0.37, -h * 0.67);
  ctx.lineTo(w * 0.37, -h * 0.67);
  ctx.quadraticCurveTo(w * 0.5, -h * 0.42, w * 0.42, -h * 0.18);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 22;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // side shading
  fillRR(ctx, -w * 0.41, -h * 0.46, w * 0.085, h * 0.26, 14, rgba(theme.ink, 0.2));
  fillRR(ctx, w * 0.325, -h * 0.46, w * 0.085, h * 0.26, 14, rgba(CREAM, 0.22));
  // canopy roof
  fillRR(ctx, -w * 0.5, -h * 0.85, w, h * 0.2, h * 0.08, roof, theme.ink, 24);
  fillRR(ctx, -w * 0.45, -h * 0.94, w * 0.9, h * 0.12, h * 0.06, shade(roof, 0.2), theme.ink, 22);
  fillRR(ctx, -w * 0.36, -h * 0.9, w * 0.72, h * 0.035, 8, rgba(CREAM, 0.75));
  // rear opening
  fillRR(ctx, -w * 0.33, -h * 0.68, w * 0.66, h * 0.43, h * 0.04, '#17181D', theme.ink, 20);
  fillRR(ctx, -w * 0.33, -h * 0.68, w * 0.66, h * 0.09, h * 0.03, roof, theme.ink, 18);
  ctx.strokeStyle = rgba('#3D4B55', 0.9);
  ctx.lineWidth = 12;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -h * (0.54 - k * 0.1));
    ctx.lineTo(w * 0.3, -h * (0.54 - k * 0.1));
    ctx.stroke();
  }
  fillRR(ctx, -w * 0.19, -h * 0.57, w * 0.38, h * 0.095, 10, rgba(theme.ink, 0.72));
  textLine(ctx, 'AUTO', 0, -h * 0.523, h * 0.052, CREAM, { font: FONT_DISPLAY, maxW: w * 0.32 });
  // seat glimpsed
  fillRR(ctx, -w * 0.24, -h * 0.36, w * 0.48, h * 0.09, 10, '#3B2A25');
  // tail lights + indicators
  for (const s of [-1, 1]) {
    fillCircle(ctx, s * w * 0.34, -h * 0.255, w * 0.036, s < 0 ? '#FF3B2F' : '#FF8A1F', theme.ink, 10);
    fillCircle(ctx, s * w * 0.34, -h * 0.255, w * 0.018, '#FFE2A8');
    fillCircle(ctx, s * w * 0.43, -h * 0.33, w * 0.022, ORANGE, theme.ink, 8);
  }
  // bumper + plate
  fillRR(ctx, -w * 0.4, -h * 0.18, w * 0.8, h * 0.055, 12, '#C9C2B4', theme.ink, 16);
  fillRR(ctx, -w * 0.115, -h * 0.195, w * 0.23, h * 0.07, 8, '#F4D03F', theme.ink, 10);
  textLine(ctx, `KA 0${(t.seed % 8) + 1} AUTO`, 0, -h * 0.158, h * 0.036, theme.ink, { font: FONT_BODY, maxW: w * 0.2 });
  // mudguard arch
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(0, -h * 0.075, h * 0.11, Math.PI * 0.08, Math.PI * 0.92);
  ctx.stroke();
  ctx.restore();
}

function carColors(t, theme) {
  return theme.carColors[(t.colorIdx + t.seed) % theme.carColors.length];
}

function drawCarBody(ctx, t, meta, theme, color) {
  const { w, h } = meta;
  const glass = theme.night ? '#172333' : '#28495A';
  shadow(ctx, w, 0.48);
  rearWheel(ctx, -w * 0.33, -h * 0.1, h * 0.095, theme);
  rearWheel(ctx, w * 0.33, -h * 0.1, h * 0.095, theme);
  // roof
  fillRR(ctx, -w * 0.33, -h * 0.94, w * 0.66, h * 0.2, 46, shade(color, 0.12), theme.ink, 20);
  // rear glass
  ctx.beginPath();
  ctx.moveTo(-w * 0.29, -h * 0.9);
  ctx.lineTo(w * 0.29, -h * 0.9);
  ctx.lineTo(w * 0.35, -h * 0.6);
  ctx.lineTo(-w * 0.35, -h * 0.6);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 20;
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.26;
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(-w * 0.26, -h * 0.88);
  ctx.lineTo(-w * 0.12, -h * 0.88);
  ctx.lineTo(-w * 0.22, -h * 0.62);
  ctx.lineTo(-w * 0.33, -h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // body
  ctx.beginPath();
  ctx.moveTo(-w * 0.43, -h * 0.6);
  ctx.quadraticCurveTo(-w * 0.49, -h * 0.5, -w * 0.47, -h * 0.2);
  ctx.lineTo(w * 0.47, -h * 0.2);
  ctx.quadraticCurveTo(w * 0.49, -h * 0.5, w * 0.43, -h * 0.6);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 22;
  ctx.lineJoin = 'round';
  ctx.stroke();
  fillRR(ctx, -w * 0.43, -h * 0.3, w * 0.1, h * 0.08, 12, rgba(theme.ink, 0.25));
  fillRR(ctx, w * 0.31, -h * 0.3, w * 0.1, h * 0.08, 12, rgba(CREAM, 0.2));
  // boot seam
  ctx.strokeStyle = rgba(theme.ink, 0.45);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -h * 0.56);
  ctx.lineTo(w * 0.34, -h * 0.56);
  ctx.stroke();
  // lights
  for (const s of [-1, 1]) {
    fillRR(ctx, s * w * 0.4 - (s < 0 ? 0 : w * 0.15), -h * 0.5, w * 0.15, h * 0.105, 16, '#E5261C', theme.ink, 16);
    fillRR(ctx, s * w * 0.4 - (s < 0 ? 0 : w * 0.15) + w * 0.03, -h * 0.48, w * 0.09, h * 0.038, 10, '#FF8B6E');
  }
  // bumper
  fillRR(ctx, -w * 0.48, -h * 0.235, w * 0.96, h * 0.085, 22, '#2B2B30', theme.ink, 18);
  fillRR(ctx, -w * 0.42, -h * 0.215, w * 0.16, h * 0.036, 12, '#4A4B52');
  // plate
  fillRR(ctx, -w * 0.115, -h * 0.39, w * 0.23, h * 0.065, 8, '#F6F1E3', theme.ink, 10);
  textLine(ctx, `KA 0${(t.seed % 8) + 1} KL ${1000 + (t.seed * 37) % 9000}`, 0, -h * 0.357, h * 0.038, theme.ink, { font: FONT_BODY, maxW: w * 0.2 });
  fillCircle(ctx, w * 0.2, -h * 0.35, w * 0.028, '#D8D2C3', theme.ink, 8);
  // exhaust
  fillRR(ctx, -w * 0.4, -h * 0.145, w * 0.09, h * 0.032, 8, '#9A9690', theme.ink, 10);
}

function drawCar(ctx, t, meta, theme) {
  ctx.save();
  drawCarBody(ctx, t, meta, theme, carColors(t, theme));
  // rear spoiler lip
  fillRR(ctx, -meta.w * 0.36, -meta.h * 0.64, meta.w * 0.72, meta.h * 0.028, 8, rgba(theme.ink, 0.85));
  ctx.restore();
}

function drawTaxi(ctx, t, meta, theme) {
  ctx.save();
  drawCarBody(ctx, t, meta, theme, '#F2EAD8');
  const { w, h } = meta;
  // green-yellow taxi band
  fillRR(ctx, -w * 0.47, -h * 0.29, w * 0.94, h * 0.06, 6, '#1E8B4D');
  fillRR(ctx, -w * 0.47, -h * 0.235, w * 0.94, h * 0.018, 4, YELLOW);
  // roof sign
  fillRR(ctx, -w * 0.2, -h * 1.06, w * 0.4, h * 0.13, 12, YELLOW, theme.ink, 16);
  textLine(ctx, 'TAXI', 0, -h * 0.992, h * 0.105, theme.ink, { maxW: w * 0.32 });
  textLine(ctx, 'KALESHH', 0, -h * 0.43, h * 0.034, rgba(theme.ink, 0.7), { font: FONT_BODY, maxW: w * 0.4 });
  ctx.restore();
}

function drawTruck(ctx, t, meta, theme) {
  const { w, h } = meta;
  const color = theme.truckColors[(t.colorIdx + t.seed) % theme.truckColors.length];
  ctx.save();
  ctx.translate(0, Math.sin(t.wobble) * w * 0.006);
  shadow(ctx, w, 0.5);
  rearWheel(ctx, -w * 0.34, -h * 0.075, h * 0.07, theme);
  rearWheel(ctx, w * 0.34, -h * 0.075, h * 0.07, theme);
  // chassis
  fillRR(ctx, -w * 0.36, -h * 0.28, w * 0.72, h * 0.16, 12, '#26262B', theme.ink, 18);
  fillRR(ctx, -w * 0.47, -h * 0.2, w * 0.94, h * 0.075, 14, '#33343A', theme.ink, 20);
  // cargo box
  fillRR(ctx, -w * 0.48, -h * 0.99, w * 0.96, h * 0.72, 16, color, theme.ink, 28);
  fillRR(ctx, -w * 0.43, -h * 0.95, w * 0.86, h * 0.64, 8, shade(color, 0.12), rgba(theme.ink, 0.45), 10);
  // painted panels
  const panel = '#F7E8C6';
  fillRR(ctx, -w * 0.4, -h * 0.91, w * 0.8, h * 0.085, 6, rgba(theme.ink, 0.78));
  textLine(ctx, 'HORN OK', 0, -h * 0.866, h * 0.07, YELLOW, { maxW: w * 0.72 });
  textLine(ctx, 'PLEASE', 0, -h * 0.785, h * 0.085, panel, { maxW: w * 0.7 });
  // decorative bands & diamonds
  fillRR(ctx, -w * 0.43, -h * 0.71, w * 0.86, h * 0.018, 4, YELLOW);
  for (let i = 0; i < 5; i++) {
    const cx = -w * 0.3 + i * w * 0.15;
    poly(ctx, [[cx, -h * 0.64], [cx + w * 0.055, -h * 0.6], [cx, -h * 0.56], [cx - w * 0.055, -h * 0.6]], i % 2 ? RED : YELLOW, theme.ink, 8);
  }
  fillRR(ctx, -w * 0.4, -h * 0.5, w * 0.8, h * 0.07, 6, theme.busColor, theme.ink, 12);
  textLine(ctx, 'DESI CARGO', 0, -h * 0.465, h * 0.052, CREAM, { maxW: w * 0.72 });
  textLine(ctx, 'USE DIPPER', 0, -h * 0.4, h * 0.038, rgba(theme.ink, 0.78), { font: FONT_BODY, maxW: w * 0.6 });
  textLine(ctx, 'AT NIGHT', 0, -h * 0.362, h * 0.038, rgba(theme.ink, 0.78), { font: FONT_BODY, maxW: w * 0.6 });
  // reflective strips
  const stripeCols = [RED, CREAM, ORANGE, '#EADCB8'];
  for (let i = 0; i < 9; i++) {
    const sx = -w * 0.42 + i * w * 0.093;
    poly(ctx, [[sx, -h * 0.325], [sx + w * 0.07, -h * 0.325], [sx + w * 0.045, -h * 0.285], [sx - w * 0.025, -h * 0.285]], stripeCols[i % 4], theme.ink, 6);
  }
  // rear bumper / lights
  for (const s of [-1, 1]) {
    fillCircle(ctx, s * w * 0.37, -h * 0.185, w * 0.035, '#FF3B2F', theme.ink, 12);
    fillCircle(ctx, s * w * 0.37, -h * 0.185, w * 0.016, '#FFE2A8');
  }
  fillRR(ctx, -w * 0.12, -h * 0.215, w * 0.24, h * 0.058, 8, '#F4D03F', theme.ink, 10);
  textLine(ctx, `DL 0${(t.seed % 8) + 1} TRK`, 0, -h * 0.186, h * 0.033, theme.ink, { font: FONT_BODY, maxW: w * 0.2 });
  // marigold garland under cargo
  for (let i = 0; i < 11; i++) {
    fillCircle(ctx, -w * 0.34 + i * w * 0.068, -h * 0.255 + Math.sin((i / 10) * Math.PI) * h * 0.035, w * 0.019, i % 2 ? YELLOW : ORANGE, theme.ink, 6);
  }
  ctx.restore();
}

function drawBus(ctx, t, meta, theme) {
  const { w, h } = meta;
  const color = theme.busColor;
  ctx.save();
  ctx.translate(0, Math.sin(t.wobble) * w * 0.005);
  shadow(ctx, w, 0.5);
  rearWheel(ctx, -w * 0.34, -h * 0.085, h * 0.085, theme);
  rearWheel(ctx, w * 0.34, -h * 0.085, h * 0.085, theme);
  // body
  fillRR(ctx, -w * 0.48, -h * 1.0, w * 0.96, h * 0.9, 34, color, theme.ink, 28);
  fillRR(ctx, -w * 0.44, -h * 0.96, w * 0.88, h * 0.85, 22, shade(color, 0.08));
  // roof band
  fillRR(ctx, -w * 0.48, -h * 1.02, w * 0.96, h * 0.09, 24, CREAM, theme.ink, 24);
  // route board
  fillRR(ctx, -w * 0.34, -h * 0.94, w * 0.68, h * 0.09, 8, theme.ink);
  textLine(ctx, 'KALESHCITY 99', 0, -h * 0.893, h * 0.062, YELLOW, { font: FONT_DISPLAY, maxW: w * 0.6 });
  // rear window
  fillRR(ctx, -w * 0.36, -h * 0.82, w * 0.72, h * 0.25, 18, theme.night ? '#12202E' : '#27485A', theme.ink, 18);
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(-w * 0.32, -h * 0.8);
  ctx.lineTo(-w * 0.18, -h * 0.8);
  ctx.lineTo(-w * 0.28, -h * 0.59);
  ctx.lineTo(-w * 0.34, -h * 0.59);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // interior seats
  for (let i = 0; i < 4; i++) fillRR(ctx, -w * 0.27 + i * w * 0.15, -h * 0.66, w * 0.1, h * 0.075, 10, rgba(CREAM, 0.2));
  // engine grille
  fillRR(ctx, -w * 0.3, -h * 0.44, w * 0.6, h * 0.19, 16, rgba(theme.ink, 0.35), rgba(theme.ink, 0.7), 14);
  ctx.strokeStyle = rgba(CREAM, 0.3);
  ctx.lineWidth = 10;
  for (let k = 0; k < 5; k++) {
    const yy = -h * (0.415 - k * 0.032);
    ctx.beginPath();
    ctx.moveTo(-w * 0.27, yy);
    ctx.lineTo(w * 0.27, yy);
    ctx.stroke();
  }
  textLine(ctx, 'CITY BUS', 0, -h * 0.205, h * 0.06, CREAM, { maxW: w * 0.56 });
  fillRR(ctx, -w * 0.49, -h * 0.17, w * 0.98, h * 0.09, 18, '#2C2C31', theme.ink, 22);
  // lights
  for (const s of [-1, 1]) {
    fillRR(ctx, s * w * 0.43 - (s < 0 ? 0 : w * 0.13), -h * 0.15, w * 0.13, h * 0.07, 14, '#FF3B2F', theme.ink, 16);
    fillCircle(ctx, s * w * 0.43, -h * 0.44, w * 0.028, ORANGE, theme.ink, 10);
    fillCircle(ctx, s * w * 0.25, -h * 0.5, w * 0.018, '#FF4B3A', theme.ink, 8);
  }
  fillRR(ctx, -w * 0.12, -h * 0.135, w * 0.24, h * 0.06, 8, '#F4D03F', theme.ink, 10);
  textLine(ctx, `DL 0${(t.seed % 8) + 1} BUS`, 0, -h * 0.106, h * 0.034, theme.ink, { font: FONT_BODY, maxW: w * 0.2 });
  // stripes
  fillRR(ctx, -w * 0.475, -h * 0.52, w * 0.95, h * 0.026, 6, YELLOW);
  fillRR(ctx, -w * 0.475, -h * 0.48, w * 0.95, h * 0.012, 4, CREAM);
  ctx.restore();
}

function drawCow(ctx, t, meta, theme, time) {
  const { w, h } = meta;
  const cream = theme.night ? '#D9CDB8' : '#F2E9D8';
  const patch = theme.night ? '#8A6B4A' : '#B98B5E';
  const chews = Math.sin(time * 3 + t.seed) * 0.08;
  ctx.save();
  shadow(ctx, w, 0.46);
  // legs
  for (const [lx, ly] of [[-w * 0.23, 0], [-w * 0.11, 0], [w * 0.15, 0], [w * 0.27, 0]]) {
    fillRR(ctx, lx - w * 0.04, -h * 0.36, w * 0.08, h * 0.34, 18, cream, theme.ink, 16);
    fillRR(ctx, lx - w * 0.042, -h * 0.065, w * 0.084, h * 0.065, 14, '#2C2622', theme.ink, 12);
  }
  // tail
  ctx.strokeStyle = cream;
  ctx.lineWidth = w * 0.035;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.36, -h * 0.62);
  ctx.quadraticCurveTo(w * 0.47, -h * 0.52 + Math.sin(time * 2 + t.wobble) * h * 0.04, w * 0.43, -h * 0.3);
  ctx.stroke();
  fillEllipse(ctx, w * 0.43, -h * 0.27, w * 0.035, h * 0.055, '#3A2A22');
  // body
  fillEllipse(ctx, 0, -h * 0.55, w * 0.38, h * 0.24, cream, theme.ink, 22);
  // hump
  fillEllipse(ctx, w * 0.12, -h * 0.77, w * 0.14, h * 0.13, cream, theme.ink, 20);
  // patches
  fillEllipse(ctx, -w * 0.08, -h * 0.56, w * 0.14, h * 0.13, patch);
  fillEllipse(ctx, w * 0.2, -h * 0.5, w * 0.11, h * 0.095, patch);
  // neck + head (facing left)
  fillEllipse(ctx, -w * 0.29, -h * 0.58, w * 0.15, h * 0.16, cream, theme.ink, 20);
  fillEllipse(ctx, -w * 0.4, -h * 0.64, w * 0.14, h * 0.12, cream, theme.ink, 20);
  fillEllipse(ctx, -w * 0.49, -h * 0.56, w * 0.085, h * 0.085, '#E8B7A6', theme.ink, 16);
  // ears + horns
  fillEllipse(ctx, -w * 0.33, -h * 0.76, w * 0.055, h * 0.03, cream, theme.ink, 12);
  fillEllipse(ctx, -w * 0.46, -h * 0.74, w * 0.05, h * 0.03, cream, theme.ink, 12);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = w * 0.05;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, -h * 0.75);
  ctx.quadraticCurveTo(-w * 0.36, -h * 0.86, -w * 0.31, -h * 0.9);
  ctx.moveTo(-w * 0.43, -h * 0.75);
  ctx.quadraticCurveTo(-w * 0.45, -h * 0.87, -w * 0.39, -h * 0.92);
  ctx.stroke();
  ctx.strokeStyle = '#EADFC8';
  ctx.lineWidth = w * 0.028;
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, -h * 0.76);
  ctx.quadraticCurveTo(-w * 0.36, -h * 0.86, -w * 0.31, -h * 0.9);
  ctx.moveTo(-w * 0.43, -h * 0.76);
  ctx.quadraticCurveTo(-w * 0.45, -h * 0.87, -w * 0.39, -h * 0.92);
  ctx.stroke();
  // face
  fillCircle(ctx, -w * 0.44, -h * 0.65, w * 0.018, theme.ink);
  fillCircle(ctx, -w * 0.38, -h * 0.67, w * 0.018, theme.ink);
  fillCircle(ctx, -w * 0.505, -h * 0.6, w * 0.018, theme.ink);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = w * 0.02;
  ctx.beginPath();
  ctx.arc(-w * 0.51, -h * 0.56 + chews * h, w * 0.045, 0.2, Math.PI * 0.8);
  ctx.stroke();
  // tilak + garland
  fillCircle(ctx, -w * 0.42, -h * 0.74, w * 0.022, RED);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.12 + i * Math.PI * 0.09;
    fillCircle(ctx, -w * 0.31 + Math.cos(a) * w * 0.14, -h * 0.64 + Math.sin(a) * h * 0.13, w * 0.022, i % 2 ? YELLOW : ORANGE, theme.ink, 6);
  }
  fillCircle(ctx, -w * 0.33, -h * 0.46, w * 0.035, '#E8B63C', theme.ink, 10);
  // hibiscus? little bell
  ctx.restore();
}

export function drawTraffic(ctx, t, meta, theme, time = 0) {
  switch (t.kind) {
    case 'auto':
      drawAuto(ctx, t, meta, theme, time);
      break;
    case 'taxi':
      drawTaxi(ctx, t, meta, theme);
      break;
    case 'truck':
      drawTruck(ctx, t, meta, theme);
      break;
    case 'bus':
      drawBus(ctx, t, meta, theme);
      break;
    case 'cow':
      drawCow(ctx, t, meta, theme, time);
      break;
    default:
      drawCar(ctx, t, meta, theme);
  }
}
