import { shade, rgba } from '../data.js';
import {
  CREAM, INK, YELLOW, RED, ORANGE, WHITE,
  fillRR, fillEllipse, fillCircle, poly, strokePts, textLine, tint, FONT_DISPLAY, FONT_BODY,
} from './core.js';

function limb(ctx, pts, width, fill, outline, outlineW) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + outlineW * 2;
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

function star(ctx, x, y, outer, inner, points, rot, fill, stroke, strokeW) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = strokeW;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawFlames(ctx, theme, time, boost) {
  for (const s of [-1, 1]) {
    const flick = 0.82 + Math.sin(time * 32 + s * 1.7) * 0.18;
    const len = 250 * flick * Math.min(1, boost * 1.5);
    const bx = s * 225;
    const by = -205;
    const outer = [
      [bx - 62, by],
      [bx - 88, by + len * 0.45],
      [bx - 28, by + len * 0.7],
      [bx + 8, by + len],
      [bx + 46, by + len * 0.68],
      [bx + 86, by + len * 0.42],
      [bx + 62, by],
    ];
    poly(ctx, outer, theme.flame[2]);
    poly(ctx, [
      [bx - 40, by],
      [bx - 46, by + len * 0.48],
      [bx + 4, by + len * 0.8],
      [bx + 42, by + len * 0.4],
      [bx + 40, by],
    ], theme.flame[1]);
    poly(ctx, [
      [bx - 26, by],
      [bx - 20, by + len * 0.38],
      [bx + 4, by + len * 0.58],
      [bx + 26, by + len * 0.3],
      [bx + 26, by],
    ], theme.flame[0]);
    poly(ctx, [[bx - 12, by], [bx, by + len * 0.3], [bx + 12, by]], WHITE);
  }
}

function drawParcelBox(ctx) {
  // chrome rack
  strokePts(ctx, [[-255, -540], [255, -540]], INK, 44);
  strokePts(ctx, [[-255, -540], [255, -540]], '#C9C2B4', 24);
  strokePts(ctx, [[-230, -545], [-230, -480]], INK, 28);
  strokePts(ctx, [[230, -545], [230, -480]], INK, 28);
  const bx = -198;
  const by = -835;
  const bw = 396;
  const bh = 300;
  fillRR(ctx, bx + 16, by + 20, bw, bh, 26, rgba(INK, 0.4));
  fillRR(ctx, bx, by, bw, bh, 26, '#CB9255', INK, 26);
  fillRR(ctx, bx + 22, by + 18, bw - 44, 72, 12, '#E4B47C');
  // tape
  fillRR(ctx, -34, by - 4, 68, bh + 8, 6, '#F6DFA9', rgba(INK, 0.7), 8);
  fillRR(ctx, bx + 10, by + bh - 76, bw - 20, 46, 8, RED, INK, 10);
  textLine(ctx, 'KALESHI EXPRESS', 0, by + bh - 53, 37, CREAM, { font: FONT_BODY, maxW: bw - 50 });
  textLine(ctx, 'PARCEL', -20, by + 142, 76, INK, { font: FONT_DISPLAY, maxW: bw - 70, rotate: -0.04 });
  // bungee
  ctx.strokeStyle = '#2E2D33';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx + 4, by + 30);
  ctx.quadraticCurveTo(0, by + bh + 22, bx + bw - 4, by + 30);
  ctx.stroke();
  // corner caps
  for (const [cx, cy] of [[bx + 22, by + 22], [bx + bw - 22, by + 22], [bx + 22, by + bh - 22], [bx + bw - 22, by + bh - 22]]) {
    fillCircle(ctx, cx, cy, 15, '#E3D9C4', INK, 9);
  }
}

function drawScarf(ctx, brand, time, speedWave) {
  const col = brand.scarf;
  for (let k = 0; k < 2; k++) {
    const amp = 36 + k * 22;
    const phase = time * (6 + speedWave * 5) + k * 2.1;
    const y0 = -1115 + k * 34;
    const pts = [];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      const x = 40 + t * (330 + k * 70) + Math.sin(phase - t * 4) * 22 * t;
      const y = y0 - t * (60 - k * 50) + Math.sin(phase - t * 5 + 0.7) * amp * t;
      pts.push([x, y]);
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] - 34);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1] - 34 + i * 3);
    ctx.lineTo(pts[pts.length - 1][0] + 28, pts[pts.length - 1][1]);
    ctx.lineTo(pts[pts.length - 1][0] - 8, pts[pts.length - 1][1] + 34);
    for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + 34 - i * 2);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 16;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = rgba(INK, 0.35);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(pts[0][0] + 20, pts[0][1]);
    ctx.quadraticCurveTo(200, y0 + Math.sin(phase + 1) * 50, pts[3][0], pts[3][1]);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawRacer(ctx, r, theme, time = 0) {
  const brand = r.brand;
  const color = brand.color;
  const dark = brand.dark;
  const light = brand.light;
  const speedRatio = r.speed ? Math.min(1.3, r.speed / 11200) : 0.5;
  const stunWobble = r.stun > 0 ? Math.sin(time * 25 + r.id * 1.7) * 0.09 * Math.min(1, r.stun / 0.5) : 0;
  const lean = (r.lean || 0) * 0.13 + stunWobble;

  ctx.save();
  // ground shadow
  fillEllipse(ctx, 0, 10, 330, 68, rgba(INK, 0.34));

  ctx.save();
  ctx.translate(0, -200);
  ctx.rotate(lean);
  ctx.translate(0, 200);

  if (r.boost > 0) drawFlames(ctx, theme, time, r.boost);
  drawScarf(ctx, brand, time, speedRatio);

  // exhaust pipe
  fillRR(ctx, 176, -238, 128, 56, 26, '#A7A29A', INK, 20);
  fillRR(ctx, 258, -252, 62, 82, 22, '#D8D2C3', INK, 18);
  fillCircle(ctx, 286, -211, 22, '#3B3B42', INK, 10);

  // rear wheel
  fillCircle(ctx, 0, -165, 150, '#232327', INK, 28);
  ctx.strokeStyle = rgba(CREAM, 0.16);
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(0, -165, 108, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  fillCircle(ctx, 0, -165, 82, '#8E8B84', INK, 16);
  fillCircle(ctx, 0, -165, 46, color, INK, 14);
  fillCircle(ctx, 0, -165, 18, '#D9D2C3', INK, 8);

  // mudguard arc over wheel
  ctx.strokeStyle = INK;
  ctx.lineWidth = 44;
  ctx.beginPath();
  ctx.arc(0, -150, 168, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(0, -150, 168, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();

  // lower scooter body
  fillRR(ctx, -272, -560, 544, 340, 84, color, INK, 28);
  ctx.save();
  fillRR(ctx, -272, -560, 544, 340, 84, color);
  // side shade panels
  ctx.fillStyle = rgba(dark, 0.72);
  ctx.beginPath();
  ctx.moveTo(-272, -420);
  ctx.quadraticCurveTo(-278, -330, -246, -250);
  ctx.lineTo(-160, -230);
  ctx.lineTo(-170, -520);
  ctx.lineTo(-240, -560);
  ctx.closePath();
  ctx.fill();
  // cream swoosh
  ctx.strokeStyle = rgba(CREAM, 0.9);
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-226, -470);
  ctx.quadraticCurveTo(-130, -430, -80, -490);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(226, -470);
  ctx.quadraticCurveTo(130, -430, 80, -490);
  ctx.stroke();
  ctx.strokeStyle = rgba(dark, 0.8);
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(0, -540);
  ctx.lineTo(0, -300);
  ctx.stroke();
  ctx.restore();

  // side indicator lamps
  for (const s of [-1, 1]) {
    fillCircle(ctx, s * 252, -408, 34, '#FF9B2F', INK, 14);
    fillCircle(ctx, s * 252, -408, 15, '#FFE8B0');
  }

  // tail light
  fillRR(ctx, -92, -358, 184, 88, 32, '#D92A1F', INK, 20);
  fillRR(ctx, -66, -340, 132, 28, 14, '#FFB199');
  fillCircle(ctx, 0, -308, 18, '#FFE8C2', rgba(INK, 0.7), 8);

  // number plate
  fillRR(ctx, -126, -272, 252, 88, 16, '#F6F0DF', INK, 16);
  textLine(ctx, `KLSH ${String(r.number).padStart(2, '0')}`, 0, -226, 56, INK, { font: FONT_BODY, maxW: 210 });
  fillCircle(ctx, -102, -228, 8, dark, INK, 4);
  fillCircle(ctx, 102, -228, 8, dark, INK, 4);

  // seat
  fillRR(ctx, -228, -652, 456, 128, 62, '#2C2727', INK, 24);
  fillRR(ctx, -196, -640, 392, 36, 18, rgba(CREAM, 0.12));
  strokePts(ctx, [[-232, -566], [-252, -520], [-248, -470]], INK, 26);
  strokePts(ctx, [[232, -566], [252, -520], [248, -470]], INK, 26);

  // mirrors / handlebar stalks (mostly hidden behind rider)
  for (const s of [-1, 1]) {
    strokePts(ctx, [[s * 214, -900], [s * 316, -1032], [s * 344, -1072]], INK, 25);
    strokePts(ctx, [[s * 214, -900], [s * 316, -1032], [s * 344, -1072]], '#B7B2A8', 13);
    fillEllipse(ctx, s * 350, -1100, 66, 46, dark, INK, 18);
    fillEllipse(ctx, s * 350, -1100, 46, 30, rgba(CREAM, 0.65));
  }

  // legs
  for (const s of [-1, 1]) {
    limb(ctx, [[s * 124, -760], [s * 194, -590], [s * 206, -392]], 92, '#252B3A', INK, 22);
    fillRR(ctx, s * 206 - 68, -400, 136, 66, 28, '#ECE4D2', INK, 16);
    fillRR(ctx, s * 206 - 68, -354, 136, 30, 12, dark);
  }

  // torso
  ctx.beginPath();
  ctx.moveTo(-238, -1076);
  ctx.quadraticCurveTo(-278, -930, -178, -706);
  ctx.lineTo(178, -706);
  ctx.quadraticCurveTo(278, -930, 238, -1076);
  ctx.quadraticCurveTo(0, -1150, -238, -1076);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 26;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // side shading
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-238, -1076);
  ctx.quadraticCurveTo(-278, -930, -178, -706);
  ctx.lineTo(-108, -706);
  ctx.quadraticCurveTo(-200, -900, -176, -1112);
  ctx.closePath();
  ctx.fillStyle = rgba(dark, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(238, -1076);
  ctx.quadraticCurveTo(278, -930, 178, -706);
  ctx.lineTo(126, -706);
  ctx.quadraticCurveTo(208, -890, 198, -1110);
  ctx.closePath();
  ctx.fillStyle = rgba(dark, 0.36);
  ctx.fill();
  ctx.restore();

  // jacket back patch with number
  fillRR(ctx, -112, -1044, 224, 206, 34, light, INK, 18);
  textLine(ctx, String(r.number), 0, -942, 142, INK, { font: FONT_DISPLAY, maxW: 168 });
  // reflective belt
  fillRR(ctx, -186, -800, 372, 36, 12, rgba(CREAM, 0.85), rgba(INK, 0.6), 8);
  fillRR(ctx, -72, -800, 48, 36, 4, dark);
  fillRR(ctx, 24, -800, 48, 36, 4, dark);
  // collar
  fillRR(ctx, -92, -1112, 184, 46, 22, dark, INK, 14);

  // arms
  for (const s of [-1, 1]) {
    limb(ctx, [[s * 210, -1048], [s * 306, -952], [s * 286, -868]], 80, color, INK, 20);
    fillCircle(ctx, s * 286, -862, 50, '#F1E8D6', INK, 16);
    fillRR(ctx, s * 286 - 32, -878, 64, 20, 8, dark);
  }

  // parcel box on rear rack
  if (r.hasParcel) drawParcelBox(ctx);
  else {
    // empty chrome rack
    strokePts(ctx, [[-230, -566], [-230, -516], [230, -516], [230, -566]], INK, 30);
    strokePts(ctx, [[-230, -566], [-230, -516], [230, -516], [230, -566]], '#C9C2B4', 15);
  }

  // helmet
  fillEllipse(ctx, 0, -1240, 172, 182, color, INK, 28);
  ctx.save();
  // dark lower shade
  ctx.beginPath();
  ctx.ellipse(0, -1240, 160, 170, 0, 0.1, Math.PI - 0.1);
  ctx.strokeStyle = rgba(dark, 0.8);
  ctx.lineWidth = 58;
  ctx.lineCap = 'round';
  ctx.stroke();
  // central stripe
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.ellipse(0, -1240, 48, 164, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.55);
  ctx.lineWidth = 10;
  ctx.stroke();
  // helmet vent + reflectors
  fillCircle(ctx, -98, -1152, 18, rgba(CREAM, 0.75), INK, 8);
  fillCircle(ctx, 98, -1152, 18, rgba(CREAM, 0.75), INK, 8);
  ctx.restore();
  // tiny brand roundel
  fillCircle(ctx, 112, -1246, 32, dark, INK, 10);
  textLine(ctx, brand.label[0], 112, -1242, 44, CREAM, { font: FONT_DISPLAY, maxW: 42 });

  // punch arm
  if (r.punchTimer > 0 && r.punchDir) {
    const dir = r.punchDir;
    const ext = Math.sin(Math.min(1, (r.punchTimer / 0.3) * 1.0) * Math.PI) * 0.35 + 0.65;
    const fx = dir * (210 + 290 * ext);
    const fy = -980;
    limb(ctx, [[dir * 196, -1036], [dir * 320 * ext + dir * 60, -1004], [fx - dir * 40, fy]], 86, color, INK, 22);
    // motion lines
    ctx.strokeStyle = rgba(CREAM, 0.75);
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(fx + dir * 74, fy + k * 46);
      ctx.lineTo(fx + dir * (122 + Math.abs(k) * -18), fy + k * 58);
      ctx.stroke();
    }
    fillCircle(ctx, fx, fy, 70, '#F1E8D6', INK, 24);
    fillRR(ctx, fx - 52, fy - 14, 104, 28, 12, dark, INK, 8);
    star(ctx, fx + dir * 20, fy - 118, 58, 25, 5, time * 3, YELLOW, INK, 10);
  }

  // stun effect
  if (r.stun > 0.15) {
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 150;
      const sy = -1490 + Math.sin(a) * 40;
      star(ctx, sx, sy, 44, 19, 5, a, YELLOW, INK, 10);
    }
  }
  // hit flash
  if (r.hitFlash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.55, r.hitFlash * 1.5);
    fillEllipse(ctx, 0, -880, 290, 420, '#FFFFFF');
    ctx.restore();
  }
  // shield bubble
  if (r.shield > 0) {
    const pulse = 1 + Math.sin(time * 8) * 0.035;
    ctx.save();
    ctx.translate(0, -820);
    ctx.beginPath();
    ctx.ellipse(0, 0, 470 * pulse, 590 * pulse, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(theme.shield, 0.13);
    ctx.fill();
    ctx.strokeStyle = rgba(theme.shield, 0.95);
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.strokeStyle = rgba(CREAM, 0.9);
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, 438 * pulse, 558 * pulse, 0, -2.4, -1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 438 * pulse, 558 * pulse, 0, 0.5, 1.4);
    ctx.stroke();
    ctx.restore();
    fillRR(ctx, -116, -250, 232, 64, 22, theme.shieldDark, CREAM, 10);
    textLine(ctx, 'JUGAAD', 0, -218, 46, CREAM, { font: FONT_DISPLAY, maxW: 190 });
  }
  ctx.restore();

  // boost ground glow
  if (r.boost > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(0, 10, 20, 0, 10, 520);
    gg.addColorStop(0, rgba(theme.flame[1], 0.45));
    gg.addColorStop(1, rgba(theme.flame[1], 0));
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(0, 10, 520, 150, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
