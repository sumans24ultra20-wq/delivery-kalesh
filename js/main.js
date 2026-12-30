import { BRANDS, CITIES, DEFAULT_SETTINGS, getBrand, getCity, getRoute, routeKey } from './data.js';
import { RaceSim } from './sim.js';
import { Game } from './game.js';
import { AudioEngine } from './audio.js';
import { AttractMode } from './attract.js';

const SETTINGS_KEY = 'dk_settings_v1';
const BESTS_KEY = 'dk_bests_v1';
const BOOST_TIME = 3.2;
const SHIELD_TIME = 4.8;
const DEATHMATCH_TIME = 75;
const MODE_LABEL = { race: 'DELIVERY RACE', deathmatch: 'KALESH DEATHMATCH' };

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const isTouch = (() => {
  try {
    return window.matchMedia('(pointer: coarse)').matches
      || (navigator.maxTouchPoints > 0 && window.matchMedia('(hover: none)').matches);
  } catch {
    return false;
  }
})();

function fallbackName(brandId) {
  const brand = getBrand(brandId);
  return brand.id === 'haldi' ? 'CHINTU' : `${brand.label.toUpperCase()} RIDER`;
}

function formatTime(seconds, roundUp = false) {
  const n = Math.max(0, Number(seconds) || 0);
  const total = roundUp ? Math.ceil(n) : Math.floor(n);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

function sanitizeSettings(candidate) {
  const c = candidate && typeof candidate === 'object' ? candidate : {};
  const brand = BRANDS.some((b) => b.id === c.brand) ? c.brand : DEFAULT_SETTINGS.brand;
  const cityId = CITIES[c.city] ? c.city : DEFAULT_SETTINGS.city;
  const city = getCity(cityId);
  const route = city.routes.some((r) => r.id === c.route) ? c.route : city.routes[0].id;
  const name = String(c.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 14).toUpperCase();
  return {
    name,
    brand,
    city: cityId,
    route,
    mode: c.mode === 'deathmatch' ? 'deathmatch' : 'race',
    time: c.time === 'night' ? 'night' : 'day',
    difficulty: c.difficulty === 'chill' ? 'chill' : 'full',
    sound: c.sound !== false,
  };
}

let settings = sanitizeSettings({ ...DEFAULT_SETTINGS, ...readJSON(SETTINGS_KEY, {}) });
let bests = readJSON(BESTS_KEY, {});

const audio = new AudioEngine();
audio.setEnabled(settings.sound);
const attract = new AttractMode($('#attract-canvas'));

const screens = {
  home: $('#screen-home'),
  setup: $('#screen-setup'),
  game: $('#screen-game'),
  results: $('#screen-results'),
};
const setupForm = $('#setup-form');
const routeOptions = $('#route-options');
const cityTagline = $('#city-tagline');
const nameInput = $('#input-name');
const popupStack = $('#popup-stack');
const countdown = $('#countdown');
const countNum = $('#count-num');
const pauseOverlay = $('#pause-overlay');
const attractCaption = $('#attract-caption');

const hud = {
  mode: $('#hud-mode'),
  route: $('#hud-route'),
  timerBox: $('#hud-timer-box'),
  timerLabel: $('#hud-timer-label'),
  timer: $('#hud-timer'),
  rankBox: $('#hud-rank-box'),
  rank: $('#hud-rank'),
  parcelCard: $('#hud-parcel'),
  parcelStatus: $('#hud-parcel-status'),
  parcelSub: $('#hud-parcel-sub'),
  progress: $('#hud-progress'),
  progressLabel: $('#hud-progress-label'),
  hold: $('#hud-hold'),
  nitro: $('#power-nitro'),
  nitroText: $('#power-nitro-text'),
  nitroBar: $('#hud-nitro-bar'),
  shield: $('#power-shield'),
  shieldText: $('#power-shield-text'),
  shieldBar: $('#hud-shield-bar'),
  speed: $('#hud-speed'),
  speedBar: $('#hud-speed-bar'),
};

let game = null;
let activeSim = null;
let currentScreen = 'home';
let goTimer = 0;
const touchResetters = [];

/* ----------------------------- storage + sound ---------------------------- */

function saveSettings() { writeJSON(SETTINGS_KEY, settings); }
function saveBests() { writeJSON(BESTS_KEY, bests); }

function applySoundUI() {
  $$('.js-sound-toggle').forEach((btn) => {
    btn.classList.toggle('sound-off', !settings.sound);
    btn.setAttribute('aria-pressed', String(settings.sound));
    const label = btn.querySelector('.sound-label');
    if (label) label.textContent = settings.sound ? 'Sound on' : 'Sound off';
  });
}

function setSound(on) {
  settings.sound = !!on;
  saveSettings();
  audio.setEnabled(settings.sound);
  if (settings.sound) audio.unlock();
  applySoundUI();
}

/* -------------------------------- setup form ------------------------------ */

function makeIcon(id) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', `#${id}`);
  svg.appendChild(use);
  return svg;
}

function renderRoutes(cityId, routeId) {
  const city = getCity(cityId);
  const chosen = city.routes.find((r) => r.id === routeId) || city.routes[0];
  routeOptions.replaceChildren();
  for (const r of city.routes) {
    const label = document.createElement('label');
    label.className = 'route-option';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'route';
    input.value = r.id;
    input.checked = r.id === chosen.id;
    const ui = document.createElement('span');
    ui.className = 'option-ui route-ui';
    const top = document.createElement('span');
    top.className = 'route-top';
    const name = document.createElement('strong');
    name.className = 'route-name';
    name.textContent = r.name;
    const km = document.createElement('span');
    km.className = 'route-km';
    km.textContent = `${r.km} KM`;
    top.append(name, km);
    const dir = document.createElement('span');
    dir.className = 'route-direction';
    dir.append(document.createTextNode(`${r.from} `), makeIcon('i-arrow'), document.createTextNode(` ${r.to}`));
    const blurb = document.createElement('span');
    blurb.className = 'route-blurb';
    blurb.textContent = r.blurb;
    ui.append(top, dir, blurb);
    label.append(input, ui);
    routeOptions.appendChild(label);
  }
  cityTagline.textContent = `${city.local} — ${city.tagline}`;
  return chosen.id;
}

function updateNameHint() {
  const hint = $('#name-hint');
  if (!hint) return;
  const checked = $('input[name="brand"]:checked', setupForm);
  const strong = document.createElement('strong');
  strong.textContent = fallbackName(checked ? checked.value : settings.brand);
  hint.replaceChildren('Khaali chhoda toh hum tumhe ', strong, ' bula lenge.');
}

function populateForm() {
  setupForm.reset();
  nameInput.value = settings.name;
  for (const input of $$('input[type="radio"]', setupForm)) {
    if (input.name === 'route') continue;
    if (input.name in settings) input.checked = input.value === String(settings[input.name]);
  }
  const city = getCity(settings.city);
  renderRoutes(city.id, settings.route);
  updateNameHint();
}

function readForm() {
  const fd = new FormData(setupForm);
  return sanitizeSettings({
    name: fd.get('playerName'),
    brand: fd.get('brand'),
    city: fd.get('city'),
    route: fd.get('route'),
    mode: fd.get('mode'),
    time: fd.get('time'),
    difficulty: fd.get('difficulty'),
    sound: settings.sound,
  });
}

/* ------------------------------- HUD + popups ----------------------------- */

function setPower(row, textEl, barEl, state, text, pct) {
  row.dataset.state = state;
  textEl.textContent = text;
  barEl.style.width = `${clamp(pct, 0, 100).toFixed(1)}%`;
}

function resetRaceHud(cfg) {
  const city = getCity(cfg.city);
  const route = getRoute(cfg.city, cfg.route);
  const dm = cfg.mode === 'deathmatch';
  hud.mode.textContent = MODE_LABEL[cfg.mode] || MODE_LABEL.race;
  hud.route.textContent = `${city.stamp} • ${route.name.toUpperCase()}`;
  hud.timerLabel.textContent = dm ? 'TIME LEFT' : 'TIME';
  hud.timer.textContent = dm ? formatTime(DEATHMATCH_TIME, true) : formatTime(0);
  hud.timerBox.classList.remove('is-low');
  hud.rank.textContent = '1/4';
  hud.rankBox.classList.remove('is-first');
  hud.parcelCard.dataset.tone = 'road';
  hud.parcelStatus.textContent = 'ROAD PAR HAI';
  hud.parcelSub.textContent = 'Aage badho, parcel uthao!';
  hud.progress.style.width = '0%';
  hud.progressLabel.textContent = dm ? '0% time khatam' : '0% delivery';
  hud.hold.hidden = !dm;
  hud.hold.textContent = 'Sabse zyada hold: —';
  setPower(hud.nitro, hud.nitroText, hud.nitroBar, 'empty', 'Chai dhoondo', 0);
  setPower(hud.shield, hud.shieldText, hud.shieldBar, 'empty', 'Jugaad dhoondo', 0);
  hud.speed.textContent = '000';
  hud.speedBar.style.width = '0%';
}

function updateHud(snap) {
  if (!snap) return;
  const dm = snap.mode === 'deathmatch';
  const p = snap.player;
  const parcel = snap.parcel;

  if (dm) {
    const left = Math.max(0, snap.timeLeft ?? 0);
    hud.timer.textContent = formatTime(left, true);
    hud.timerBox.classList.toggle('is-low', left <= 10.5);
  } else {
    hud.timer.textContent = formatTime(snap.elapsed);
    hud.timerBox.classList.remove('is-low');
  }

  hud.rank.textContent = `${snap.rank}/${snap.total}`;
  hud.rankBox.classList.toggle('is-first', snap.rank === 1);

  const speed = Math.max(0, Math.round(snap.speed));
  hud.speed.textContent = String(speed).padStart(3, '0');
  hud.speedBar.style.width = `${clamp((speed / Math.max(1, snap.maxSpeed)) * 100, 0, 100).toFixed(1)}%`;

  let tone = 'road';
  let status = 'ROAD PAR HAI';
  let sub = 'Aage badho, parcel uthao!';
  if (p.hasParcel) {
    tone = 'player';
    status = 'PARCEL TUMHARE PAAS!';
    sub = dm ? 'Bhaago! Time khatam hone tak parcel bachao.' : 'Finish line tak sambhal ke le jao!';
  } else if (parcel.state === 'carried' && parcel.carrierName) {
    tone = 'rival';
    status = `${parcel.carrierName} ke paas`;
    sub = 'Peeche lag ke PUNCH maaro — parcel chhoot jayega.';
  } else {
    tone = 'road';
    status = 'ROAD PAR HAI';
    const dist = Number(parcel.distance) || 0;
    if (dist > 150) sub = `Aage ${Math.max(1, Math.round(dist / 100))}m pe pada hai — uthao!`;
    else if (dist < -150) sub = `Peeche ${Math.max(1, Math.round(-dist / 100))}m pe reh gaya — wapas jao!`;
    else sub = 'Paas hi hai — jaldi uthao!';
  }
  hud.parcelCard.dataset.tone = tone;
  hud.parcelStatus.textContent = status;
  hud.parcelSub.textContent = sub;

  const pct = clamp((Number(snap.progress) || 0) * 100, 0, 100);
  hud.progress.style.width = `${pct.toFixed(1)}%`;
  hud.progressLabel.textContent = dm ? `${Math.round(pct)}% time khatam` : `${Math.round(pct)}% delivery`;

  if (dm) {
    hud.hold.hidden = false;
    const leader = snap.holdLeader;
    if (leader && leader.holdTime > 0.05) {
      hud.hold.textContent = `Sabse zyada hold: ${leader.isPlayer ? 'TUM' : leader.name} — ${leader.holdTime.toFixed(1)}s`;
    } else {
      hud.hold.textContent = 'Sabse zyada hold: abhi tak koi nahi';
    }
  } else {
    hud.hold.hidden = true;
  }

  if (p.boost > 0) {
    setPower(hud.nitro, hud.nitroText, hud.nitroBar, 'active', 'Full speed!', (p.boost / BOOST_TIME) * 100);
  } else if (p.nitro) {
    setPower(hud.nitro, hud.nitroText, hud.nitroBar, 'ready', isTouch ? 'CHAI dabao!' : 'SHIFT dabao!', 100);
  } else {
    setPower(hud.nitro, hud.nitroText, hud.nitroBar, 'empty', 'Chai dhoondo', 0);
  }

  if (p.shield > 0) {
    setPower(hud.shield, hud.shieldText, hud.shieldBar, 'active', `${p.shield.toFixed(1)}s insurance`, (p.shield / SHIELD_TIME) * 100);
  } else {
    setPower(hud.shield, hud.shieldText, hud.shieldBar, 'empty', 'Jugaad dhoondo', 0);
  }
}

function pushToast(text, tone = 'info') {
  if (!popupStack || !text) return;
  while (popupStack.children.length >= 3) popupStack.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.dataset.tone = ['good', 'bad', 'warn', 'info'].includes(tone) ? tone : 'info';
  el.textContent = String(text);
  popupStack.appendChild(el);
  window.setTimeout(() => el.classList.add('is-out'), 1700);
  window.setTimeout(() => el.remove(), 2000);
}

function clearPopups() { if (popupStack) popupStack.replaceChildren(); }

function showCountdown(n) {
  window.clearTimeout(goTimer);
  countNum.textContent = String(n);
  countdown.classList.remove('is-show', 'is-go');
  void countNum.offsetWidth;
  countdown.classList.add('is-show');
}

function showGo() {
  window.clearTimeout(goTimer);
  countNum.textContent = 'GO!';
  countdown.classList.remove('is-show', 'is-go');
  void countNum.offsetWidth;
  countdown.classList.add('is-show', 'is-go');
  goTimer = window.setTimeout(hideCountdown, 850);
}

function hideCountdown() {
  window.clearTimeout(goTimer);
  countdown.classList.remove('is-show', 'is-go');
}

/* ------------------------------ game lifecycle ---------------------------- */

function destroyGame() {
  if (game) {
    game.destroy();
    game = null;
  }
  activeSim = null;
}

function startRace(rawConfig) {
  const next = sanitizeSettings({ ...rawConfig, sound: settings.sound });
  settings = next;
  saveSettings();

  attract.stop();
  destroyGame();
  closePauseOverlay();
  clearPopups();
  hideCountdown();
  releaseAllTouch();

  const playerName = settings.name || fallbackName(settings.brand);
  const raceConfig = {
    city: settings.city,
    route: settings.route,
    mode: settings.mode,
    time: settings.time,
    difficulty: settings.difficulty,
    playerName,
    brand: settings.brand,
    seed: (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0,
  };

  let sim;
  try {
    sim = new RaceSim(raceConfig);
  } catch (err) {
    console.error('Race start failed', err);
    goHome();
    return;
  }
  activeSim = sim;
  resetRaceHud(raceConfig);
  showScreen('game');

  game = new Game({
    canvas: $('#game-canvas'),
    sim,
    audio,
    callbacks: {
      onCountdown: showCountdown,
      onGo: showGo,
      onPopup: pushToast,
      onHud: updateHud,
      onPauseRequest: togglePause,
      onFinish: handleFinish,
    },
  });
  game.start();
}

function handleFinish(result) {
  if (game) {
    game.destroy();
    game = null;
  }
  activeSim = null;
  clearPopups();
  hideCountdown();
  closePauseOverlay();
  releaseAllTouch();
  const recordMsg = updateBests(result);
  showResults(result, recordMsg);
}

function updateBests(result) {
  const key = `${routeKey(result.config.city, result.config.route)}:${result.mode}`;
  const prev = bests[key];
  let recordMsg = null;
  if (result.mode === 'race') {
    if (result.outcome === 'win') {
      if (!prev || typeof prev.time !== 'number' || result.time < prev.time) {
        bests[key] = { time: result.time, name: result.config.playerName, at: Date.now() };
        saveBests();
        recordMsg = `Naya route record — ${formatTime(result.time)}! ${result.route.name} ab tumhare naam.`;
      }
    }
  } else if (result.outcome === 'win') {
    if (!prev || typeof prev.hold !== 'number' || result.player.holdTime > prev.hold) {
      bests[key] = { hold: result.player.holdTime, name: result.config.playerName, at: Date.now() };
      saveBests();
      recordMsg = `Naya kalesh record — ${result.player.holdTime.toFixed(1)}s parcel hold! Koi nahi tod paya.`;
    }
  }
  return recordMsg;
}

/* --------------------------------- pause ---------------------------------- */

function pauseGame() {
  if (!game || !game.running || game.paused || game.finished) return;
  releaseAllTouch();
  game.pause();
  pauseOverlay.hidden = false;
  requestAnimationFrame(() => {
    if (!pauseOverlay.hidden) $('#btn-resume')?.focus({ preventScroll: true });
  });
}

function closePauseOverlay() {
  if (pauseOverlay) pauseOverlay.hidden = true;
}

function resumeGame() {
  if (!game || !game.paused) return;
  closePauseOverlay();
  game.resume();
  screens.game.focus({ preventScroll: true });
}

function togglePause() {
  if (!game) return;
  if (game.paused) resumeGame();
  else pauseGame();
}

/* -------------------------------- results --------------------------------- */

function statNode(label, value, highlight = false) {
  const box = document.createElement('div');
  box.className = `stat${highlight ? ' is-highlight' : ''}`;
  const lab = document.createElement('span');
  lab.textContent = label;
  const val = document.createElement('strong');
  val.textContent = value;
  box.append(lab, val);
  return box;
}

function showResults(result, recordMsg) {
  const win = result.outcome === 'win';
  const dm = result.mode === 'deathmatch';
  const banner = $('#result-banner');
  banner.dataset.outcome = win ? 'win' : 'lose';

  let kicker = 'RACE KHATAM';
  let title = 'PARCEL DELIVERED!';
  let sub = '';
  if (dm) {
    kicker = win ? 'KALESH KHATAM — BADSHAHI TUMHARI' : 'KALESH KHATAM — PARCEL GAYA';
    title = win ? 'KALESH BADSHAH!' : 'KALESHH MEIN HAAR!';
    const winnerHold = result.racers[0] ? result.racers[0].holdTime : 0;
    sub = win
      ? `75 second khatam. Sabse lamba hold tumhara — ${result.player.holdTime.toFixed(1)} second. Parcel pe raja sirf tum ho.`
      : `${result.winner.name} ne parcel ${winnerHold.toFixed(1)} second tak sambhala aur kalesh ka badshah ban gaya. Agli baar punch thoda tez.`;
  } else if (win) {
    kicker = 'RACE KHATAM — PARCEL DELIVERED';
    title = 'PARCEL DELIVERED!';
    sub = `Tumne parcel time pe pahuncha diya — ${formatTime(result.time)} mein finish, aur baaki sab peeche reh gaye.`;
  } else if (result.reason === 'empty') {
    kicker = 'RACE KHATAM — KHAALI HAATH';
    title = 'KHAALI HAATH!';
    sub = 'Finish line toh aa gayi, par parcel kisi aur ke paas tha. Agli baar parcel pehle pakdo, phir race socho.';
  } else {
    kicker = 'RACE KHATAM — PARCEL GAYA';
    title = 'DHADAM! PARCEL GAYA...';
    sub = `${result.winner.name} ne parcel deliver kar diya. Tum #${result.rank} rank pe rahe — agli baar PUNCH thoda pehle maarna.`;
  }

  $('#result-kicker').textContent = kicker;
  const titleEl = $('#result-title');
  titleEl.textContent = title;
  $('#result-sub').textContent = sub;
  $('#result-route-meta').textContent = [
    result.route.city,
    result.route.name,
    `${result.route.from} → ${result.route.to}`,
    dm ? 'KALESH DEATHMATCH' : 'DELIVERY RACE',
    result.config.time === 'night' ? 'RAAT' : 'DIN',
    result.config.difficulty === 'chill' ? 'CHILL' : 'FULL KALESHH',
  ].join(' • ');

  const rankEl = $('#result-rank');
  rankEl.querySelector('strong').textContent = String(result.rank).padStart(2, '0');
  rankEl.querySelector('small').textContent = `OF ${result.total}`;
  rankEl.setAttribute('aria-label', `Final rank ${result.rank} out of ${result.total}`);

  const recordEl = $('#result-record');
  recordEl.hidden = !recordMsg;
  recordEl.textContent = recordMsg || '';

  const s = result.player;
  const stats = $('#result-stats');
  stats.replaceChildren();
  if (dm) stats.appendChild(statNode('PARCEL HOLD', `${s.holdTime.toFixed(1)} s`, true));
  stats.appendChild(statNode('TOP SPEED', `${s.topSpeed} km/h`));
  stats.appendChild(statNode('PUNCHES', String(s.punches)));
  stats.appendChild(statNode('PARCELS UTHAYE', String(s.parcels)));
  stats.appendChild(statNode('CHAI + JUGAAD', String(s.pickups)));
  stats.appendChild(statNode('CRASHES', String(s.crashes)));
  if (!dm) stats.appendChild(statNode('DISTANCE', `${s.distM} m`));

  const headRow = $('#result-standings-head');
  headRow.replaceChildren();
  const tr = document.createElement('tr');
  const cols = dm
    ? ['#', 'RIDER', 'HOLD', 'PARCELS', 'PUNCHES']
    : ['#', 'RIDER', 'RESULT', 'PUNCHES', 'TOP SPEED'];
  for (const label of cols) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    tr.appendChild(th);
  }
  headRow.appendChild(tr);

  const body = $('#result-standings-body');
  body.replaceChildren();
  for (const r of result.racers) {
    const row = document.createElement('tr');
    row.className = r.isPlayer ? 'is-player' : '';

    const rankTd = document.createElement('td');
    const rankSpan = document.createElement('span');
    rankSpan.className = 'standing-rank';
    rankSpan.textContent = String(r.rank).padStart(2, '0');
    rankTd.appendChild(rankSpan);

    const riderTd = document.createElement('td');
    const rider = document.createElement('div');
    rider.className = 'standing-rider';
    const dot = document.createElement('span');
    dot.className = 'rider-dot';
    dot.style.background = r.color;
    dot.setAttribute('aria-hidden', 'true');
    const riderName = document.createElement('strong');
    riderName.textContent = r.name;
    rider.append(dot, riderName);
    if (r.isPlayer) {
      const tag = document.createElement('span');
      tag.className = 'you-tag';
      tag.textContent = 'TUM';
      rider.appendChild(tag);
    }
    riderTd.appendChild(rider);

    row.append(rankTd, riderTd);

    if (dm) {
      const holdTd = document.createElement('td');
      holdTd.className = 'standing-num';
      holdTd.textContent = `${r.holdTime.toFixed(1)}s`;
      const parcelsTd = document.createElement('td');
      parcelsTd.className = 'standing-num';
      parcelsTd.textContent = String(r.parcels);
      const punchesTd = document.createElement('td');
      punchesTd.className = 'standing-num';
      punchesTd.textContent = String(r.punches);
      row.append(holdTd, parcelsTd, punchesTd);
    } else {
      const resultTd = document.createElement('td');
      const status = document.createElement('span');
      status.className = 'standing-status';
      if (r.delivered) {
        status.classList.add('is-win');
        status.textContent = 'DELIVERED';
      } else if (r.out) {
        status.classList.add('is-out');
        status.textContent = 'KHAALI HAATH';
      } else {
        status.textContent = `${r.distM} m pe tha`;
      }
      resultTd.appendChild(status);
      const punchesTd = document.createElement('td');
      punchesTd.className = 'standing-num';
      punchesTd.textContent = String(r.punches);
      const speedTd = document.createElement('td');
      speedTd.className = 'standing-num';
      speedTd.textContent = `${r.topSpeed} km/h`;
      row.append(resultTd, punchesTd, speedTd);
    }
    body.appendChild(row);
  }

  showScreen('results', { focus: titleEl });
}

/* --------------------------------- screens -------------------------------- */

function showScreen(name, opts = {}) {
  const target = screens[name] || screens.home;
  currentScreen = name;
  for (const [key, el] of Object.entries(screens)) {
    const on = key === name;
    el.classList.toggle('is-active', on);
    el.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  document.body.classList.toggle('in-game', name === 'game');
  document.body.dataset.screen = name;

  if (name === 'home') attract.start();
  else attract.stop();

  if (name !== 'game') window.scrollTo(0, 0);

  if (opts.focus && typeof opts.focus.focus === 'function') {
    requestAnimationFrame(() => {
      if (currentScreen === name) opts.focus.focus({ preventScroll: true });
    });
  } else if (name === 'game') {
    requestAnimationFrame(() => {
      if (currentScreen === 'game') screens.game.focus({ preventScroll: true });
    });
  }
  return target;
}

function openSetup() {
  populateForm();
  showScreen('setup', { focus: $('#setup-title') });
}

function goHome() {
  destroyGame();
  closePauseOverlay();
  clearPopups();
  hideCountdown();
  releaseAllTouch();
  showScreen('home');
}

function restartRace() {
  closePauseOverlay();
  startRace({ ...settings });
}

/* --------------------------------- input ---------------------------------- */

function releaseAllTouch() {
  for (const reset of touchResetters) reset();
}

function bindTouchControls() {
  const root = $('#touch-controls');
  if (!root) return;
  const holdActions = new Set(['left', 'right', 'brake']);
  $$('[data-action]', root).forEach((btn) => {
    const action = btn.dataset.action;
    const isHold = holdActions.has(action);
    let activePointer = null;

    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      if (activePointer !== null) return;
      activePointer = e.pointerId;
      try { btn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      btn.classList.add('is-pressed');
      if (isHold) game?.setInput(action, true);
      else if (action === 'punch') game?.punch();
      else if (action === 'nitro') game?.nitro();
    });

    const release = (e) => {
      if (activePointer === null) return;
      if (e && e.pointerId !== undefined && e.pointerId !== activePointer) return;
      activePointer = null;
      btn.classList.remove('is-pressed');
      if (isHold) game?.setInput(action, false);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);

    touchResetters.push(() => {
      activePointer = null;
      btn.classList.remove('is-pressed');
      if (isHold) game?.setInput(action, false);
    });
  });
  root.addEventListener('contextmenu', (e) => e.preventDefault());
}

function syncAttractCaption() {
  if (currentScreen !== 'home' || !attractCaption || !attract.sim) return;
  const sim = attract.sim;
  if (!sim || !sim.city || !sim.route) return;
  const text = `${sim.city.stamp} • ${sim.route.name.toUpperCase()}`;
  if (attractCaption.textContent !== text) attractCaption.textContent = text;
}

function bindStaticEvents() {
  setupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    startRace(readForm());
  });

  setupForm.addEventListener('change', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement) || t.type !== 'radio') return;
    if (t.name === 'city') renderRoutes(t.value);
    else if (t.name === 'brand') updateNameHint();
  });

  $$('[data-go-setup]').forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault();
    openSetup();
  }));
  $$('[data-go-home], [data-home-link]').forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault();
    goHome();
  }));
  $$('.js-sound-toggle').forEach((btn) => btn.addEventListener('click', () => setSound(!settings.sound)));

  $('#btn-pause').addEventListener('click', pauseGame);
  $('#btn-resume').addEventListener('click', resumeGame);
  $('#btn-restart').addEventListener('click', restartRace);
  $('#btn-quit').addEventListener('click', goHome);
  $('#btn-again').addEventListener('click', restartRace);
  $('#btn-change-setup').addEventListener('click', openSetup);
  $('#btn-results-home').addEventListener('click', goHome);

  pauseOverlay.addEventListener('click', (e) => {
    if (e.target === pauseOverlay) resumeGame();
  });
  pauseOverlay.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusables = $$('button:not([disabled])', pauseOverlay).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const i = focusables.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) {
      e.preventDefault();
      focusables[focusables.length - 1].focus();
    } else if (!e.shiftKey && i === focusables.length - 1) {
      e.preventDefault();
      focusables[0].focus();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && currentScreen === 'game' && game && game.running && !game.paused && !game.finished) pauseGame();
  });
  window.addEventListener('blur', () => {
    releaseAllTouch();
    if (game) {
      game.setInput('left', false);
      game.setInput('right', false);
      game.setInput('brake', false);
    }
  });
}

function init() {
  screens.game.tabIndex = -1;
  if (isTouch) document.body.classList.add('touch-device');
  audio.setEnabled(settings.sound);
  applySoundUI();
  populateForm();
  bindStaticEvents();
  bindTouchControls();
  showScreen('home');
  window.setInterval(syncAttractCaption, 450);
}

init();
