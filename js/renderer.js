import { WORLD, getTheme, rgba } from './data.js';
import { VEHICLE_META, findSegmentIndex, interpolateY } from './track.js';
import { createBackdrop, drawBackdrop } from './backdrop.js';
import { drawScenerySprite, drawTraffic, drawPickup, drawParcel, drawRacer } from './sprites/index.js';
import { CREAM, INK, FONT_BODY } from './sprites/core.js';
import { drawFxLayer } from './fx-layer.js';

const { SEG_LEN, ROAD_HALF, CAMERA_HEIGHT, CAMERA_DEPTH, PLAYER_Z, DRAW_DIST, MAX_SPEED, MAX_X } = WORLD;
const CURVE_VIS = 2.25;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export class Renderer {
  constructor(canvas, sim) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.setSim(sim);
    this.resize();
  }

  setSim(sim) {
    this.sim = sim;
    this.track = sim.track;
    this.segments = sim.segments;
    this.theme = getTheme(sim.city.id, sim.timeOfDay);
    this.city = sim.city;
    this.backdrop = createBackdrop(sim.city, this.theme);
    this.camX = sim.player.x * ROAD_HALF * 0.58;
    for (const seg of this.segments) {
      if (seg.sprites.length > 1) {
        seg.sprites.sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset));
      }
    }
    this._baseIndex = 0;
    this._unitBase = 200;
  }

  resize() {
    const cw = this.canvas.clientWidth || this.canvas.parentElement?.clientWidth || window.innerWidth || 800;
    const ch = this.canvas.clientHeight || this.canvas.parentElement?.clientHeight || window.innerHeight || 600;
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const pw = Math.max(1, Math.round(cw * dpr));
    const ph = Math.max(1, Math.round(ch * dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.width = cw;
    this.height = ch;
    this.dpr = dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(time = 0, opts = {}) {
    const cw = this.canvas.clientWidth || this.width;
    const ch = this.canvas.clientHeight || this.height;
    if (cw !== this.width || ch !== this.height) this.resize();
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const sim = this.sim;
    const theme = this.theme;
    const segments = this.segments;
    const player = sim.player;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // camera follows the player from behind
    const camZ = player.dist;
    const playerZ = PLAYER_Z + player.dist;
    const playerSegIndex = findSegmentIndex(segments, playerZ);
    const playerY = interpolateY(segments, playerZ);
    const camY = playerY + CAMERA_HEIGHT;
    const targetCamX = player.x * ROAD_HALF * 0.58;
    this.camX += (targetCamX - this.camX) * 0.2;
    const camX = this.camX;
    const unitBase = Math.min(w * 0.5, h * 0.42);
    this._unitBase = unitBase;
    const unitFor = (scale) => scale * unitBase;

    const camSeg = Math.floor(camZ / SEG_LEN);
    const baseIndex = camSeg + 1;
    this._baseIndex = baseIndex;

    const pan = clamp(player.x * 0.55 + Math.sin(time * 0.07) * 0.08, -1.2, 1.2);
    drawBackdrop(ctx, w, h, theme, this.city.id, this.backdrop, time, pan);

    // ---- Project road segments (near -> far) -------------------------
    const project = (z, y, roadX) => {
      const dz = z - camZ;
      const scale = CAMERA_DEPTH / Math.max(1, dz);
      return {
        dz,
        scale,
        x: w / 2 + scale * (roadX - camX) * w * 0.5,
        y: h / 2 - scale * (y - camY) * h * 0.5,
        w: scale * ROAD_HALF * w * 0.5,
      };
    };

    let roadX = 0;
    let dx = 0;
    let maxY = h;
    const endIndex = Math.min(segments.length - 1, baseIndex + DRAW_DIST);
    for (let idx = baseIndex; idx <= endIndex; idx++) {
      const seg = segments[idx];
      seg.drawable = false;
      seg.clip = maxY;
      seg._s1 = null;
      seg._s2 = null;
      const clipBefore = maxY;

      const p1 = project(seg.p1.worldZ, seg.y1, roadX);
      const p2 = project(seg.p2.worldZ, seg.y2, roadX + dx);
      if (p1.dz > 1 && p2.dz > 1) {
        seg._s1 = p1;
        seg._s2 = p2;
        if (p2.y < maxY && p2.y < p1.y - 0.2 && p2.y < h + 4) {
          const mustClip = p1.y > maxY + 0.5 || p2.y < -h;
          ctx.save();
          if (mustClip) {
            ctx.beginPath();
            ctx.rect(0, 0, w, Math.max(0, maxY));
            ctx.clip();
          }

          // ground band
          ctx.fillStyle = theme.ground[seg.light ? 0 : 1];
          ctx.fillRect(0, p2.y - 0.5, w, p1.y - p2.y + 1.5);

          // shoulder / rumble
          const shoulder = 1.17;
          ctx.fillStyle = theme.rumble[seg.light ? 0 : 1];
          ctx.beginPath();
          ctx.moveTo(p1.x - p1.w * shoulder, p1.y);
          ctx.lineTo(p2.x - p2.w * shoulder, p2.y);
          ctx.lineTo(p2.x + p2.w * shoulder, p2.y);
          ctx.lineTo(p1.x + p1.w * shoulder, p1.y);
          ctx.closePath();
          ctx.fill();

          // asphalt
          ctx.fillStyle = theme.road[seg.light ? 0 : 1];
          ctx.beginPath();
          ctx.moveTo(p1.x - p1.w, p1.y);
          ctx.lineTo(p2.x - p2.w, p2.y);
          ctx.lineTo(p2.x + p2.w, p2.y);
          ctx.lineTo(p1.x + p1.w, p1.y);
          ctx.closePath();
          ctx.fill();

          // subtle tire sheen in the middle
          if (seg.light) {
            ctx.fillStyle = rgba('#FFFFFF', theme.night ? 0.025 : 0.04);
            ctx.beginPath();
            ctx.moveTo(p1.x - p1.w * 0.42, p1.y);
            ctx.lineTo(p2.x - p2.w * 0.42, p2.y);
            ctx.lineTo(p2.x + p2.w * 0.42, p2.y);
            ctx.lineTo(p1.x + p1.w * 0.42, p1.y);
            ctx.closePath();
            ctx.fill();
          }

          // finish checker tiles
          if (seg.checker) {
            ctx.fillStyle = CREAM;
            for (let c = 0; c < 8; c++) {
              if ((c + seg.index) % 2 === 0) continue;
              const t0 = c / 4 - 1;
              const t1 = (c + 1) / 4 - 1;
              ctx.beginPath();
              ctx.moveTo(p1.x + t0 * p1.w, p1.y);
              ctx.lineTo(p1.x + t1 * p1.w, p1.y);
              ctx.lineTo(p2.x + t1 * p2.w, p2.y);
              ctx.lineTo(p2.x + t0 * p2.w, p2.y);
              ctx.closePath();
              ctx.fill();
            }
          }

          // dashed lane dividers
          if (!seg.checker && Math.floor(seg.index / 2) % 2 === 0) {
            ctx.fillStyle = rgba(theme.lane, theme.night ? 0.8 : 0.86);
            for (const off of [-1 / 3, 1 / 3]) {
              const t = Math.max(1.4, p1.w * 0.018);
              const t2 = Math.max(1.1, p2.w * 0.018);
              ctx.beginPath();
              ctx.moveTo(p1.x + off * p1.w - t, p1.y);
              ctx.lineTo(p2.x + off * p2.w - t2, p2.y);
              ctx.lineTo(p2.x + off * p2.w + t2, p2.y);
              ctx.lineTo(p1.x + off * p1.w + t, p1.y);
              ctx.closePath();
              ctx.fill();
            }
          }

          // curb highlights
          ctx.strokeStyle = rgba(theme.rim, 0.25);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p1.x - p1.w, p1.y);
          ctx.lineTo(p2.x - p2.w, p2.y);
          ctx.moveTo(p1.x + p1.w, p1.y);
          ctx.lineTo(p2.x + p2.w, p2.y);
          ctx.stroke();

          ctx.restore();
          seg.drawable = true;
          seg.clip = clipBefore;
          maxY = p2.y;
        }
      }
      roadX += dx;
      dx += seg.curve * CURVE_VIS;
    }

    const sampleRoad = (z) => {
      const idx = Math.floor(z / SEG_LEN);
      if (idx < this._baseIndex || idx > endIndex) return null;
      const seg = segments[idx];
      if (!seg || !seg.drawable || !seg._s1 || !seg._s2) return null;
      const pct = clamp((z - seg.p1.worldZ) / SEG_LEN, 0, 1);
      return {
        seg,
        x: lerp(seg._s1.x, seg._s2.x, pct),
        y: lerp(seg._s1.y, seg._s2.y, pct),
        w: lerp(seg._s1.w, seg._s2.w, pct),
        scale: lerp(seg._s1.scale, seg._s2.scale, pct),
        clip: seg.clip,
      };
    };
    this._sampleRoad = sampleRoad;

    // ---- Bucket dynamic objects per segment --------------------------
    const buckets = new Map();
    const pushBucket = (z, item) => {
      const idx = Math.floor(z / SEG_LEN);
      if (idx < baseIndex || idx > endIndex) return;
      let arr = buckets.get(idx);
      if (!arr) {
        arr = [];
        buckets.set(idx, arr);
      }
      arr.push(item);
    };

    for (const t of sim.traffic) pushBucket(t.z, { z: t.z, kind: 'traffic', ref: t });
    for (const p of sim.pickups) {
      if (!p.taken) pushBucket(p.z, { z: p.z, kind: 'pickup', ref: p });
    }
    const parcel = sim.parcel;
    if (parcel.state === 'road') pushBucket(parcel.z, { z: parcel.z, kind: 'parcel', ref: parcel });
    for (const r of sim.racers) {
      const wz = sim.worldZ(r);
      pushBucket(wz, { z: wz, kind: 'racer', ref: r });
    }

    const drawWithClip = (clipY, fn) => {
      const needs = clipY < h - 0.5;
      if (needs) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, Math.max(0, clipY));
        ctx.clip();
      }
      fn();
      if (needs) ctx.restore();
    };

    // ---- Walk far -> near: scenery + dynamic objects ------------------
    for (let idx = endIndex; idx >= baseIndex; idx--) {
      const seg = segments[idx];
      if (!seg.drawable) continue;

      // scenery (far from road first, finish gate last)
      for (const sp of seg.sprites) {
        const midZ = seg.p1.worldZ + SEG_LEN * 0.5;
        const s = sampleRoad(midZ);
        if (!s) continue;
        const sx = s.x + sp.offset * s.w;
        const u = unitFor(s.scale);
        if (u * (sp.h + (sp.lift || 0)) < 4) continue;
        if (sx < -w * 0.9 || sx > w * 1.9) {
          if (sp.type !== 'finishGate') continue;
        }
        drawWithClip(seg.clip, () => {
          ctx.save();
          ctx.translate(sx, s.y);
          ctx.scale(u, u);
          drawScenerySprite(ctx, sp, theme, time, this.city);
          ctx.restore();
        });
      }

      // dynamic objects in this segment, nearest drawn last
      const list = buckets.get(idx);
      if (!list) continue;
      list.sort((a, b) => b.z - a.z);
      for (const item of list) {
        if (item.kind === 'traffic') {
          const t = item.ref;
          const s = sampleRoad(t.z);
          if (!s) continue;
          const meta = VEHICLE_META[t.kind];
          const sx = s.x + t.x * s.w;
          const u = unitFor(s.scale);
          drawWithClip(s.clip, () => {
            ctx.save();
            ctx.translate(sx, s.y);
            ctx.scale(u, u);
            drawTraffic(ctx, t, meta, theme, time);
            ctx.restore();
          });
        } else if (item.kind === 'pickup') {
          const p = item.ref;
          const s = sampleRoad(p.z);
          if (!s) continue;
          const sx = s.x + p.x * s.w;
          const u = unitFor(s.scale);
          drawWithClip(s.clip, () => {
            ctx.save();
            ctx.translate(sx, s.y);
            ctx.scale(u, u);
            drawPickup(ctx, p, theme, time);
            ctx.restore();
          });
        } else if (item.kind === 'parcel') {
          const s = sampleRoad(item.ref.z);
          if (!s) continue;
          const sx = s.x + item.ref.x * s.w;
          const u = unitFor(s.scale);
          drawWithClip(s.clip, () => {
            ctx.save();
            ctx.translate(sx, s.y);
            ctx.scale(u, u);
            drawParcel(ctx, theme, time);
            ctx.restore();
          });
        } else if (item.kind === 'racer') {
          const r = item.ref;
          const s = sampleRoad(item.z);
          if (!s) continue;
          const sx = s.x + r.x * s.w;
          const u = unitFor(s.scale);
          drawWithClip(s.clip, () => {
            ctx.save();
            ctx.translate(sx, s.y);
            ctx.scale(u, u);
            drawRacer(ctx, r, theme, time);
            ctx.restore();
          });
          if (!r.isPlayer && opts.nameTags !== false) {
            const labelY = s.y - u * 1540;
            if (labelY > -40 && labelY < h + 80 && sx > -80 && sx < w + 80) {
              this._drawNameTag(ctx, r, sx, s.y, u, labelY, theme);
            }
          }
        }
      }
    }

    // subtle haze over the horizon to melt distant objects
    const horizon = h * 0.5;
    const haze = ctx.createLinearGradient(0, horizon - 12, 0, horizon + h * 0.24);
    haze.addColorStop(0, rgba(theme.sky[2], 0));
    haze.addColorStop(0.22, theme.haze);
    haze.addColorStop(1, rgba(theme.sky[2], 0));
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizon - 12, w, h * 0.26);
    ctx.restore();

    drawFxLayer(ctx, { w, h, theme, sim, time, sampleRoad, unitFor, unitBase });

    this._lastPlayerSample = sampleRoad(playerZ);
  }

  _drawNameTag(ctx, r, sx, baseY, u, labelY, theme) {
    if (u <= 0.02) return;
    const fs = clamp(9 + u * 120, 10, 17);
    const label = r.name;
    const showParcel = r.hasParcel;
    ctx.save();
    ctx.font = `700 ${fs}px ${FONT_BODY}`;
    const tw = ctx.measureText(label).width;
    const padX = 8;
    const boxH = fs + 8;
    const boxW = tw + padX * 2 + (showParcel ? 17 : 0);
    const bx = sx - boxW / 2;
    const by = labelY - boxH;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx + 2, by + 3, boxW, boxH, 7) : ctx.rect(bx + 2, by + 3, boxW, boxH);
    ctx.fill();
    ctx.fillStyle = r.brand.color;
    ctx.strokeStyle = '#17120D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 7);
    else ctx.rect(bx, by, boxW, boxH);
    ctx.fill();
    ctx.stroke();
    // pointer
    ctx.beginPath();
    ctx.moveTo(sx - 6, by + boxH);
    ctx.lineTo(sx + 6, by + boxH);
    ctx.lineTo(sx, by + boxH + 7);
    ctx.closePath();
    ctx.fillStyle = r.brand.color;
    ctx.fill();
    ctx.stroke();
    const darkText = r.brand.id === 'haldi' || r.brand.id === 'karela';
    ctx.fillStyle = darkText ? '#17120D' : '#FFF4D6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let tx = sx;
    if (showParcel) {
      ctx.fillStyle = '#C98E4F';
      ctx.fillRect(bx + 6, by + boxH / 2 - 4, 9, 8);
      ctx.fillStyle = darkText ? '#17120D' : '#FFF4D6';
      tx = sx + 6;
    }
    ctx.fillText(label, tx, by + boxH / 2 + 0.5);
    ctx.restore();
  }
}
