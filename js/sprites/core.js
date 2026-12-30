import { shade, rgba } from '../data.js';

export const FONT_DISPLAY = '"Bangers", "Arial Black", Impact, sans-serif';
export const FONT_BODY = '"Chakra Petch", "Trebuchet MS", "Arial Narrow", sans-serif';

export const CREAM = '#FFF4D6';
export const INK = '#17120D';
export const YELLOW = '#FFC400';
export const RED = '#E83A1C';
export const ORANGE = '#FF8A1F';
export const TEAL = '#148A7A';
export const WHITE = '#FFFFFF';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function rrPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill, stroke = null, lw = 0) {
  rrPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && lw) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export function fillEllipse(ctx, x, y, rx, ry, fill, stroke = null, lw = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && lw) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function fillCircle(ctx, x, y, r, fill, stroke = null, lw = 0) {
  fillEllipse(ctx, x, y, r, r, fill, stroke, lw);
}

export function poly(ctx, pts, fill, stroke = null, lw = 0) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && lw) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export function strokePts(ctx, pts, color, lw, cap = 'round') {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function archPath(ctx, cx, cy, ww, hh) {
  const r = ww / 2;
  ctx.beginPath();
  ctx.moveTo(cx - ww / 2, cy + hh / 2);
  ctx.lineTo(cx - ww / 2, cy - hh / 2 + r);
  ctx.arc(cx, cy - hh / 2 + r, r, Math.PI, 0);
  ctx.lineTo(cx + ww / 2, cy + hh / 2);
  ctx.closePath();
}

export function textLine(ctx, str, x, y, size, fill, opts = {}) {
  const {
    stroke = null,
    strokeW = 0,
    font = FONT_DISPLAY,
    align = 'center',
    baseline = 'middle',
    maxW = null,
    alpha = 1,
    rotate = 0,
  } = opts;
  let s = size;
  ctx.font = `${s}px ${font}`;
  if (maxW) {
    const m = ctx.measureText(str).width || 1;
    if (m > maxW) {
      s = Math.max(1, (s * maxW) / m);
      ctx.font = `${s}px ${font}`;
    }
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (rotate) ctx.rotate(rotate);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineJoin = 'round';
  if (stroke && strokeW) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeW;
    ctx.strokeText(str, 0, 0);
  }
  ctx.fillStyle = fill;
  ctx.fillText(str, 0, 0);
  ctx.restore();
}

export function tint(base, amount) {
  try {
    return shade(base, amount);
  } catch {
    return amount > 0 ? CREAM : INK;
  }
}

export function alpha(hex, a) {
  try {
    return rgba(hex, a);
  } catch {
    return hex;
  }
}

export function tube(ctx, x1, y1, x2, y2, width, fill, outline = null, outlineW = 0) {
  ctx.lineCap = 'round';
  if (outline && outlineW) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width + outlineW * 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
