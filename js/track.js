import { WORLD, CITIES, getCity, getRoute, DIFFICULTIES } from './data.js';

export const DEATHMATCH_SEGMENTS = 6500;
export const DEATHMATCH_TIME = 75;

export const VEHICLE_META = {
  auto: { hitW: 0.215, zLen: 480, w: 900, h: 1280 },
  car: { hitW: 0.235, zLen: 600, w: 1020, h: 1200 },
  taxi: { hitW: 0.235, zLen: 600, w: 1020, h: 1320 },
  truck: { hitW: 0.29, zLen: 900, w: 1360, h: 2500 },
  bus: { hitW: 0.29, zLen: 880, w: 1380, h: 2220 },
  cow: { hitW: 0.26, zLen: 620, w: 1260, h: 1420 },
};

const { SEG_LEN, ROAD_HALF, LANES, MAX_SPEED } = WORLD;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function easeIn(a, b, p) {
  return a + (b - a) * p * p;
}
function easeInOut(a, b, p) {
  return a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5);
}

function makeSegment(index, y1, y2, curve) {
  return {
    index,
    curve,
    y1,
    y2,
    p1: { worldZ: index * SEG_LEN, worldY: y1, screen: null },
    p2: { worldZ: (index + 1) * SEG_LEN, worldY: y2, screen: null },
    light: Math.floor(index / 4) % 2 === 0,
    band: Math.floor(index / 7) % 2 === 0,
    sprites: [],
    clip: 0,
    drawable: false,
    checker: false,
  };
}

function buildRoad(route, finishIndex, totalSegments, rand) {
  const segments = [];
  const curveScale = route.curve ?? 1;
  const hillScale = route.hill ?? 1;
  let sectionBudget = 0;

  const lastY = () => segments[segments.length - 1].y2;
  const push = (curve, y2) => {
    const i = segments.length;
    const y1 = i === 0 ? 0 : lastY();
    segments.push(makeSegment(i, y1, y2, curve));
  };
  const straight = (len, yEnd = null) => {
    const y0 = segments.length ? lastY() : 0;
    const target = yEnd ?? y0;
    for (let n = 0; n < len; n++) push(0, easeInOut(y0, target, (n + 1) / len));
  };
  const curveSection = (dir, strength) => {
    const len = 44 + Math.floor(rand() * 16) * 2;
    const enter = Math.floor(len * 0.32);
    const leave = enter;
    const hold = len - enter - leave;
    const y0 = lastY();
    let k = 0;
    for (let n = 0; n < enter; n++, k++) push(easeIn(0, strength * dir, (n + 1) / enter), easeInOut(y0, y0, k / len));
    for (let n = 0; n < hold; n++, k++) push(strength * dir, y0);
    for (let n = 0; n < leave; n++, k++) push(easeInOut(strength * dir, 0, (n + 1) / leave), y0);
  };
  const hillSection = (delta, len = 66) => {
    const y0 = lastY();
    const target = Math.max(-1200, Math.min(2100, y0 + delta));
    for (let n = 0; n < len; n++) push(0, easeInOut(y0, target, (n + 1) / len));
  };

  straight(46);
  const windEnd = (finishIndex ?? totalSegments - 120) - 90;
  while (segments.length < windEnd) {
    const remaining = windEnd - segments.length;
    const r = rand();
    if (r < 0.2 || remaining < 140) {
      straight(Math.min(remaining, 24 + Math.floor(rand() * 16)));
    } else if (r < 0.72) {
      const dir = rand() < 0.5 ? -1 : 1;
      const strength = (1.25 + rand() * 1.55) * curveScale;
      curveSection(dir, strength);
      if (rand() < 0.3 && windEnd - segments.length > 120) {
        straight(10);
        curveSection(-dir, (0.9 + rand() * 0.7) * curveScale);
      }
      sectionBudget++;
    } else {
      const dir = rand() < 0.5 ? -1 : 1;
      const delta = dir * (450 + rand() * 1050) * hillScale;
      hillSection(delta, 54 + Math.floor(rand() * 10) * 2);
    }
    if (sectionBudget > 0 && sectionBudget % 3 === 0 && rand() < 0.55 && windEnd - segments.length > 90) {
      const dir = rand() < 0.5 ? -1 : 1;
      hillSection(dir * 500 * hillScale, 58);
      sectionBudget++;
    }
  }
  const endY = segments.length ? lastY() : 0;
  while (segments.length < totalSegments) straight(1, endY);
  // Keep the run-in to the finish line flat and gentle, then straighten it out.
  if (finishIndex != null) {
    const start = Math.max(0, finishIndex - 34);
    const yFlat = segments[start]?.y2 ?? 0;
    for (let i = Math.min(start + 1, segments.length - 1); i < Math.min(finishIndex + 4, segments.length); i++) {
      const s = segments[i];
      s.y1 = i === start ? s.y1 : easeInOut(s.y1, yFlat, 0.65);
      s.y2 = i >= finishIndex ? yFlat : easeInOut(s.y2, yFlat, 0.65);
      s.curve *= i >= finishIndex ? 0 : 0.35;
    }
    for (let i = finishIndex; i < segments.length; i++) {
      segments[i].curve = 0;
      segments[i].y1 = yFlat;
      segments[i].y2 = yFlat;
    }
  }
  return segments;
}

function addBuilding(seg, side, city, rand) {
  const bCity = city.id === 'delhi';
  let r = rand();
  let style;
  if (bCity) style = r < 0.54 ? 'haveli' : r < 0.8 ? 'flat' : 'shop';
  else style = r < 0.28 ? 'tech' : r < 0.54 ? 'shop' : 'flat';

  let w;
  let h;
  if (style === 'tech') {
    w = 3000 + rand() * 1700;
    h = 5600 + rand() * 4400;
  } else if (style === 'shop') {
    w = 2500 + rand() * 800;
    h = 2000 + rand() * 800;
  } else if (style === 'haveli') {
    w = 3400 + rand() * 1500;
    h = 3000 + rand() * 2500;
  } else {
    w = 3300 + rand() * 1900;
    h = 3700 + rand() * 4000;
  }
  const offset = side * ((ROAD_HALF + 420 + w / 2 + rand() * 720) / ROAD_HALF);
  seg.sprites.push({
    type: 'building',
    style,
    offset,
    w,
    h,
    lift: 0,
    colorIdx: Math.floor(rand() * 6),
    seed: Math.floor(rand() * 9999),
    shop: Math.floor(rand() * city.shops.length),
  });
}

function addTree(seg, side, city, rand) {
  const kind = city.treeMix[Math.floor(rand() * city.treeMix.length)];
  const scale = 0.82 + rand() * 0.42;
  const offset = side * (1.17 + rand() * 0.58);
  const w = (kind === 'palm' ? 2500 : 2300) * scale;
  const h = (kind === 'palm' ? 3300 : 2800) * scale;
  seg.sprites.push({
    type: 'tree',
    kind,
    offset,
    w,
    h,
    lift: 0,
    seed: Math.floor(rand() * 9999),
    colorIdx: Math.floor(rand() * 4),
  });
}

function addLamp(seg, side, rand) {
  seg.sprites.push({
    type: 'lamp',
    offset: side * 1.09,
    dir: -side,
    w: 1200,
    h: 4200,
    lift: 0,
    seed: Math.floor(rand() * 9999),
  });
}

function addBillboard(seg, side, city, rand) {
  const idx = Math.floor(rand() * city.billboards.length);
  const w = 3100;
  const h = 2000;
  const lift = 1550;
  const offset = side * ((ROAD_HALF + 420 + w / 2 + rand() * 520) / ROAD_HALF);
  seg.sprites.push({
    type: 'billboard',
    offset,
    w,
    h,
    lift,
    board: city.billboards[idx],
    bgIdx: idx,
    seed: Math.floor(rand() * 9999),
  });
}

function addStall(seg, side, rand) {
  const w = 1750;
  const h = 2100;
  seg.sprites.push({
    type: 'stall',
    offset: side * ((ROAD_HALF + 260 + w / 2 + rand() * 180) / ROAD_HALF),
    w,
    h,
    lift: 0,
    seed: Math.floor(rand() * 9999),
    variant: Math.floor(rand() * 3),
  });
}

function buildScenery(track, city, finishIndex, rand) {
  const segs = track.segments;
  let nextBuildL = 4;
  let nextBuildR = 8;
  let nextTreeL = 2;
  let nextTreeR = 5;
  let nextLamp = 15;
  let nextBill = 42;
  let nextStall = 24;
  let lampSide = 1;
  let billSide = -1;

  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (i >= nextBuildL) {
      if (rand() < 0.86) addBuilding(seg, -1, city, rand);
      nextBuildL = i + 6 + Math.floor(rand() * 5);
    }
    if (i >= nextBuildR) {
      if (rand() < 0.86) addBuilding(seg, 1, city, rand);
      nextBuildR = i + 6 + Math.floor(rand() * 5);
    }
    if (i >= nextTreeL) {
      addTree(seg, -1, city, rand);
      nextTreeL = i + 4 + Math.floor(rand() * 4);
    }
    if (i >= nextTreeR) {
      addTree(seg, 1, city, rand);
      nextTreeR = i + 4 + Math.floor(rand() * 4);
    }
    if (i >= nextLamp) {
      addLamp(seg, lampSide, rand);
      lampSide *= -1;
      nextLamp = i + 21 + Math.floor(rand() * 9);
    }
    if (i >= nextBill) {
      addBillboard(seg, billSide, city, rand);
      billSide *= -1;
      nextBill = i + 58 + Math.floor(rand() * 30);
    }
    if (i >= nextStall) {
      const side = rand() < 0.5 ? -1 : 1;
      addStall(seg, side, rand);
      nextStall = i + 36 + Math.floor(rand() * 30);
    }
  }

  if (finishIndex != null) {
    const gate = segs[Math.min(finishIndex, segs.length - 1)];
    gate.sprites.push({ type: 'finishGate', offset: 0, w: 4700, h: 5200, lift: 0 });
    for (let i = Math.max(0, finishIndex - 1); i <= Math.min(finishIndex + 1, segs.length - 1); i++) {
      segs[i].checker = true;
    }
  }
}

function pickVehicleKind(rand) {
  const r = rand();
  if (r < 0.43) return 'auto';
  if (r < 0.77) return 'car';
  if (r < 0.84) return 'taxi';
  if (r < 0.92) return 'truck';
  if (r < 0.96) return 'bus';
  return 'cow';
}

function buildTraffic(city, totalSegments, density, keepClear, rand) {
  const traffic = [];
  const laneSpeed = [0.31, 0.39, 0.47];
  const lastZ = [-9999, -9999, -9999];
  let id = 0;
  const endSeg = totalSegments - 26;
  for (let i = 28; i < endSeg; i++) {
    if (rand() >= density) continue;
    const kind = pickVehicleKind(rand);
    const lane = Math.floor(rand() * 3);
    const z = i * SEG_LEN + rand() * SEG_LEN * 0.8;
    const x = LANES[lane] + (kind === 'cow' ? 0 : (rand() - 0.5) * 0.06);
    if (z - lastZ[lane] < 1200) continue;
    let blocked = false;
    for (const kc of keepClear) {
      if (Math.abs(z - kc.z) < 900 && Math.abs(x - kc.x) < 0.38) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    const meta = VEHICLE_META[kind];
    const speed = kind === 'cow' ? 0 : laneSpeed[lane] * MAX_SPEED;
    traffic.push({
      id: id++,
      kind,
      lane,
      x,
      z,
      speed,
      hitW: meta.hitW,
      zLen: meta.zLen,
      colorIdx: Math.floor(rand() * 7),
      seed: Math.floor(rand() * 9999),
      wobble: rand() * 6.28,
      hitCooldown: 0,
    });
    lastZ[lane] = z;
  }
  return traffic;
}

function buildPickups(track, finishIndex, totalSegments, rand) {
  const pickups = [];
  const endSeg = Math.min(finishIndex ?? totalSegments - 40, totalSegments - 40) - 8;
  let seg = 112;
  let n = 0;
  while (seg < endSeg) {
    const type = n === 1 ? 'shield' : rand() < 0.64 ? 'nitro' : 'shield';
    const lane = Math.floor(rand() * 3);
    pickups.push({
      id: n,
      type,
      x: LANES[lane],
      z: seg * SEG_LEN + 80,
      taken: false,
      phase: rand() * 6.28,
    });
    n++;
    seg += 118 + Math.floor(rand() * 72);
  }
  return pickups;
}

export function generateRoadOnly(route, opts = {}) {
  const { mode = 'race', seed = 1 } = opts;
  const totalSegments = opts.totalSegments ?? (mode === 'deathmatch' ? DEATHMATCH_SEGMENTS : route.segments + 210);
  const finishIndex = mode === 'deathmatch' ? null : opts.finishIndex ?? route.segments;
  const rand = mulberry32((route.seed ^ Math.imul(seed + 1, 2654435761)) >>> 0);
  const segments = buildRoad(route, finishIndex, totalSegments, rand);
  return {
    segments,
    totalSegments,
    finishIndex,
    finishZ: finishIndex == null ? null : finishIndex * SEG_LEN,
    finishDist: finishIndex == null ? null : finishIndex * SEG_LEN - WORLD.PLAYER_Z,
    mode,
    route,
  };
}

export function generateWorld(config) {
  const city = getCity(config.city);
  const route = getRoute(config.city, config.route);
  const mode = config.mode || 'race';
  const time = config.time || 'day';
  const difficulty = DIFFICULTIES[config.difficulty] || DIFFICULTIES.full;
  const seed = (config.seed ?? 1) >>> 0;

  // Scenery has its own stream so traffic tuning never reshuffles the city.
  const sceneryRand = mulberry32((route.seed * 3 + city.seed + 17) >>> 0);
  const gameplayRand = mulberry32((route.seed * 7 + seed * 31 + 99 + (mode === 'deathmatch' ? 500 : 0)) >>> 0);

  const track = generateRoadOnly(route, { mode, seed });
  const totalSegments = track.totalSegments;
  const finishIndex = track.finishIndex;
  track.city = city;
  track.route = route;
  buildScenery(track, city, finishIndex, sceneryRand);

  const parcelSeg = 72;
  const parcelLane = Math.floor(gameplayRand() * 3);
  const parcelStart = {
    x: LANES[parcelLane],
    z: parcelSeg * SEG_LEN + 60,
  };

  const pickups = buildPickups(track, finishIndex, totalSegments, gameplayRand);
  const keepClear = [{ x: parcelStart.x, z: parcelStart.z }, ...pickups.map((p) => ({ x: p.x, z: p.z }))];
  const traffic = buildTraffic(city, totalSegments, difficulty.traffic, keepClear, gameplayRand);

  track.parcelStart = parcelStart;
  track.pickups = pickups;
  track.traffic = traffic;
  track.cityId = city.id;
  track.time = time;
  track.seed = seed;

  return track;
}

export function interpolateY(segments, z) {
  const idx = Math.max(0, Math.min(segments.length - 1, Math.floor(z / SEG_LEN)));
  const seg = segments[idx];
  const pct = Math.max(0, Math.min(1, (z - seg.p1.worldZ) / SEG_LEN));
  return seg.y1 + (seg.y2 - seg.y1) * pct;
}

export function findSegmentIndex(segments, z) {
  return Math.max(0, Math.min(segments.length - 1, Math.floor(z / SEG_LEN)));
}
