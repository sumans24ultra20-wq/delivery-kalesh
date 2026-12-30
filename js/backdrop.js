import { rgba } from './data.js';
import { mulberry32 } from './track.js';

const mod = (n, m) => ((n % m) + m) % m;

export function createBackdrop(city, theme) {
  const rand = mulberry32((city.seed * 131 + 7) >>> 0);
  const stars = [];
  for (let i = 0; i < 85; i++) {
    stars.push({
      x: rand(),
      y: rand() * 0.5,
      r: 0.6 + rand() * 1.6,
      ph: rand() * 6.28,
      a: 0.4 + rand() * 0.6,
    });
  }
  const clouds = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: rand(),
      y: 0.08 + rand() * 0.3,
      s: 0.55 + rand() * 0.75,
      speed: 0.004 + rand() * 0.006,
      seed: rand() * 100,
      a: 0.5 + rand() * 0.35,
    });
  }
  const far = [];
  let x = 0;
  while (x < 1) {
    const bw = 0.022 + rand() * 0.04;
    const bh = 0.05 + rand() * 0.1;
    far.push({ x, w: bw, h: bh, kind: rand() < 0.18 ? 'dome' : rand() < 0.3 ? 'spire' : 'box', seed: rand() * 100 });
    x += bw + 0.004 + rand() * 0.02;
  }
  const near = [];
  x = 0;
  while (x < 1) {
    const bw = 0.032 + rand() * 0.055;
    const bh = 0.08 + rand() * 0.16;
    near.push({ x, w: bw, h: bh, kind: rand() < 0.2 ? 'dome' : rand() < 0.28 ? 'spire' : 'box', seed: rand() * 100 });
    x += bw + 0.012 + rand() * 0.035;
  }
  return { stars, clouds, far, near };
}

function drawCloud(ctx, x, y, s, alpha, color) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 78 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 42 * s, y + 2 * s, 38 * s, 18 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 40 * s, y + 3 * s, 44 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 12 * s, y - 18 * s, 34 * s, 24 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 24 * s, y - 12 * s, 30 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawIndiaGate(ctx, x, baseY, s, color, theme) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = rgba(theme.ink, 0.3);
  ctx.lineWidth = Math.max(1, s * 0.012);
  // plinth + body with arch cutout (even-odd)
  ctx.beginPath();
  ctx.rect(x - s * 0.13, baseY - s * 0.025, s * 0.26, s * 0.025);
  ctx.fill();
  ctx.beginPath();
  ctx.rect(x - s * 0.105, baseY - s * 0.135, s * 0.21, s * 0.112);
  ctx.rect(x - s * 0.04, baseY - s * 0.075, s * 0.08, s * 0.06);
  ctx.fill('evenodd');
  // arch top rounding
  ctx.beginPath();
  ctx.arc(x, baseY - s * 0.074, s * 0.04, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill('evenodd');
  // cornice
  ctx.fillRect(x - s * 0.13, baseY - s * 0.15, s * 0.26, s * 0.025);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x - s * 0.128, baseY - s * 0.128, s * 0.256, s * 0.018);
  // tiny flame at base
  ctx.fillStyle = theme.night ? '#FFB347' : 'rgba(232,110,40,0.55)';
  ctx.beginPath();
  ctx.ellipse(x, baseY - s * 0.015, s * 0.014, s * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawQutub(ctx, x, baseY, s, color, theme) {
  ctx.save();
  ctx.fillStyle = color;
  const h = s * 0.27;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.042, baseY);
  ctx.quadraticCurveTo(x - s * 0.032, baseY - h * 0.5, x - s * 0.02, baseY - h);
  ctx.lineTo(x + s * 0.02, baseY - h);
  ctx.quadraticCurveTo(x + s * 0.032, baseY - h * 0.5, x + s * 0.042, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = rgba(theme.ink, 0.25);
  for (let k = 1; k < 5; k++) {
    const yy = baseY - (h * k) / 5;
    ctx.fillRect(x - s * (0.044 - k * 0.004), yy, s * (0.088 - k * 0.008), s * 0.007);
  }
  ctx.fillStyle = color;
  ctx.fillRect(x - s * 0.036, baseY - h * 1.015, s * 0.072, s * 0.012);
  ctx.fillRect(x - s * 0.022, baseY - h * 1.055, s * 0.044, s * 0.014);
  ctx.fillStyle = theme.night ? '#FFD37A' : rgba(color, 0.85);
  ctx.fillRect(x - s * 0.006, baseY - h * 0.985, s * 0.012, s * 0.018);
  ctx.restore();
}

function drawVidhana(ctx, x, baseY, s, color, theme) {
  ctx.save();
  ctx.fillStyle = color;
  // wide base
  ctx.fillRect(x - s * 0.16, baseY - s * 0.085, s * 0.32, s * 0.085);
  ctx.fillRect(x - s * 0.125, baseY - s * 0.11, s * 0.25, s * 0.03);
  // columns
  ctx.fillStyle = rgba(theme.ink, 0.28);
  for (let i = -5; i <= 5; i++) ctx.fillRect(x + i * s * 0.024, baseY - s * 0.083, s * 0.008, s * 0.06);
  // central dome
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, baseY - s * 0.132, s * 0.05, s * 0.045, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - s * 0.052, baseY - s * 0.134, s * 0.104, s * 0.028);
  ctx.fillRect(x - s * 0.005, baseY - s * 0.192, s * 0.01, s * 0.02);
  for (const sx of [-0.085, 0.085]) {
    ctx.beginPath();
    ctx.ellipse(x + sx * s, baseY - s * 0.112, s * 0.026, s * 0.028, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = theme.night ? rgba(theme.windowLit[0], 0.75) : rgba('#FFF4D6', 0.25);
  for (let i = -4; i <= 4; i += 2) ctx.fillRect(x + i * s * 0.024, baseY - s * 0.058, s * 0.009, s * 0.025);
  ctx.restore();
}

function drawTechTower(ctx, x, baseY, s, color, theme, seed, blink) {
  ctx.save();
  const h = s * (0.16 + (seed % 10) * 0.008);
  ctx.fillStyle = color;
  ctx.fillRect(x - s * 0.036, baseY - h, s * 0.072, h);
  ctx.fillRect(x - s * 0.022, baseY - h * 1.1, s * 0.044, h * 0.12);
  ctx.fillRect(x - s * 0.003, baseY - h * 1.2, s * 0.006, h * 0.12);
  ctx.fillStyle = theme.night ? rgba(theme.skylineLit, 0.7) : rgba('#FFF4D6', 0.2);
  for (let r = 0; r < 6; r++) {
    ctx.fillRect(x - s * 0.024, baseY - h + r * h * 0.14 + 4, s * 0.048, Math.max(1, h * 0.025));
  }
  if (theme.night) {
    ctx.fillStyle = blink ? '#FF4B3A' : '#B82A1F';
    ctx.beginPath();
    ctx.arc(x, baseY - h * 1.21, Math.max(1.2, s * 0.007), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLayer(ctx, w, h, layer, baseY, color, theme, panPx, sceneW, opts = {}) {
  const offset = mod(panPx, sceneW);
  for (let copy = -1; copy <= Math.ceil(w / sceneW) + 1; copy++) {
    for (const b of layer) {
      const bx = copy * sceneW + b.x * sceneW - offset;
      if (bx > w + 100 || bx + b.w * sceneW < -100) continue;
      const bw = b.w * sceneW;
      const bh = b.h * h;
      ctx.fillStyle = color;
      if (b.kind === 'dome') {
        ctx.fillRect(bx, baseY - bh * 0.78, bw, bh * 0.78);
        ctx.beginPath();
        ctx.ellipse(bx + bw / 2, baseY - bh * 0.78, bw * 0.36, bh * 0.32, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(bx + bw * 0.47, baseY - bh * 1.18, Math.max(1, bw * 0.06), bh * 0.16);
        ctx.fillRect(bx + bw * 0.2, baseY - bh * 0.98, bw * 0.12, bh * 0.22);
      } else if (b.kind === 'spire') {
        ctx.fillRect(bx, baseY - bh * 0.72, bw, bh * 0.72);
        ctx.beginPath();
        ctx.moveTo(bx, baseY - bh * 0.72);
        ctx.lineTo(bx + bw / 2, baseY - bh * 1.22);
        ctx.lineTo(bx + bw, baseY - bh * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(bx + bw * 0.47, baseY - bh * 1.35, Math.max(1, bw * 0.06), bh * 0.2);
      } else {
        ctx.fillRect(bx, baseY - bh, bw, bh);
        if (b.seed > 60) ctx.fillRect(bx + bw * 0.18, baseY - bh * 1.12, bw * 0.3, bh * 0.14);
        if (b.seed > 35) ctx.fillRect(bx + bw * 0.66, baseY - bh * 1.18, bw * 0.06, bh * 0.2);
      }
      if (theme.night && opts.windows) {
        const n = 2 + (Math.floor(b.seed) % 4);
        for (let k = 0; k < n; k++) {
          const wx = bx + bw * (0.15 + ((b.seed * 7 + k * 23) % 70) / 100);
          const wy = baseY - bh * (0.2 + ((b.seed * 3 + k * 17) % 60) / 100);
          const lit = Math.sin(b.seed + k * 2.1) > 0;
          if (lit) {
            ctx.fillStyle = rgba(theme.skylineLit, 0.55);
            ctx.fillRect(wx, wy, Math.max(1.5, bw * 0.07), Math.max(1.5, bh * 0.035));
          }
        }
      }
    }
  }
}

export function drawBackdrop(ctx, w, h, theme, cityId, bg, time, pan = 0) {
  const horizon = h * 0.5;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + h * 0.08);
  sky.addColorStop(0, theme.sky[0]);
  sky.addColorStop(0.58, theme.sky[1]);
  sky.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // stars
  if (theme.night) {
    ctx.save();
    for (const s of bg.stars) {
      const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + s.ph);
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = '#FFF1D2';
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r * (w < 600 ? 0.8 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // sun / moon
  const orbX = w * 0.74 - pan * w * 0.035;
  const orbY = h * (theme.night ? 0.17 : 0.2);
  const orbR = Math.min(w, h) * (theme.night ? 0.055 : 0.075);
  const glow = ctx.createRadialGradient(orbX, orbY, orbR * 0.3, orbX, orbY, orbR * 4.2);
  glow.addColorStop(0, theme.sunGlow);
  glow.addColorStop(1, rgba(theme.sun, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR * 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = theme.sun;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
  ctx.fill();
  if (theme.night) {
    ctx.fillStyle = rgba(theme.sky[1], 0.88);
    ctx.beginPath();
    ctx.arc(orbX + orbR * 0.38, orbY - orbR * 0.22, orbR * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(theme.sun, 0.9);
    for (const [dx, dy] of [[-0.35, -0.3], [-0.5, 0.25], [0.05, 0.5], [-0.15, 0.02]]) {
      ctx.beginPath();
      ctx.arc(orbX + dx * orbR, orbY + dy * orbR, orbR * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = rgba(theme.sun, 0.6);
    ctx.lineWidth = Math.max(2, w * 0.002);
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * (1.35 + i * 0.28), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // clouds
  for (const c of bg.clouds) {
    const cx = mod(c.x + time * c.speed, 1.35) * (w + 260) - 130 - pan * w * 0.02 * c.s;
    const cy = c.y * h;
    drawCloud(ctx, cx, cy, c.s * Math.min(1.4, Math.max(0.65, w / 900)), c.a * (theme.night ? 0.8 : 1), theme.cloud);
  }
  // birds
  if (!theme.night) {
    ctx.strokeStyle = rgba(theme.ink, 0.55);
    ctx.lineWidth = Math.max(1.5, w * 0.0018);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const bx = mod(0.18 + i * 0.045 + time * 0.006, 1) * w - pan * 20;
      const by = h * (0.16 + i * 0.022) + Math.sin(time * 1.4 + i) * 6;
      const s = Math.max(4, w * 0.006) * (1 - i * 0.1);
      ctx.beginPath();
      ctx.moveTo(bx - s, by);
      ctx.quadraticCurveTo(bx - s * 0.4, by - s * 0.7, bx, by);
      ctx.quadraticCurveTo(bx + s * 0.4, by - s * 0.7, bx + s, by);
      ctx.stroke();
    }
  }
  // far skyline
  const sceneW = Math.max(w * 1.6, 760);
  const farBase = horizon + h * 0.085;
  drawLayer(ctx, w, h, bg.far, farBase, theme.skylineFar, theme, pan * sceneW * 0.05 + time * 0.6, sceneW, { windows: false });
  // haze behind near skyline
  const hazeBack = ctx.createLinearGradient(0, horizon - h * 0.06, 0, horizon + h * 0.12);
  hazeBack.addColorStop(0, rgba(theme.sky[2], 0));
  hazeBack.addColorStop(0.55, theme.haze);
  hazeBack.addColorStop(1, rgba(theme.sky[2], 0));
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = hazeBack;
  ctx.fillRect(0, horizon - h * 0.06, w, h * 0.2);
  ctx.restore();
  // landmarks
  const lmBase = horizon + h * 0.102;
  const lmShift = -pan * w * 0.045 + Math.sin(time * 0.06) * 4;
  if (cityId === 'delhi') {
    drawQutub(ctx, w * 0.78 + lmShift, lmBase, Math.min(h, w * 1.05), theme.landmark, theme);
    drawIndiaGate(ctx, w * 0.26 + lmShift, lmBase, Math.min(h, w * 1.05), theme.landmark, theme);
    // little dome building
    ctx.fillStyle = theme.landmark;
    ctx.beginPath();
    ctx.ellipse(w * 0.5 + lmShift, lmBase - h * 0.03, h * 0.04, h * 0.03, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(w * 0.5 - h * 0.043 + lmShift, lmBase - h * 0.055, h * 0.086, h * 0.055);
  } else {
    const s = Math.min(h, w * 1.05);
    drawVidhana(ctx, w * 0.24 + lmShift, lmBase, s, theme.landmark, theme);
    const blink = Math.sin(time * 2.6) > 0;
    drawTechTower(ctx, w * 0.69 + lmShift * 1.2, lmBase, s, theme.landmark, theme, 77, blink);
    drawTechTower(ctx, w * 0.79 + lmShift * 1.2, lmBase, s, theme.landmark, theme, 33, !blink);
    drawTechTower(ctx, w * 0.88 + lmShift * 1.2, lmBase, s, theme.landmark, theme, 55, blink);
  }
  // near skyline
  drawLayer(ctx, w, h, bg.near, lmBase + h * 0.015, theme.skylineNear, theme, pan * sceneW * 0.08 + time * 1.1, sceneW, { windows: true });
  // horizon haze wash
  const haze = ctx.createLinearGradient(0, horizon - h * 0.025, 0, horizon + h * 0.17);
  haze.addColorStop(0, rgba(theme.sky[2], 0));
  haze.addColorStop(0.35, theme.haze);
  haze.addColorStop(1, rgba(theme.sky[2], 0));
  ctx.save();
  ctx.globalAlpha = 0.68;
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizon - h * 0.025, w, h * 0.2);
  ctx.restore();
  // base ground
  const ground = ctx.createLinearGradient(0, horizon, 0, h);
  ground.addColorStop(0, theme.haze);
  ground.addColorStop(0.16, theme.ground[0]);
  ground.addColorStop(1, theme.ground[1]);
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, w, h - horizon);
}
