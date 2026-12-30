export const WORLD = Object.freeze({
  SEG_LEN: 200,
  ROAD_HALF: 1600,
  CAMERA_HEIGHT: 1050,
  CAMERA_DEPTH: 0.84,
  PLAYER_Z: 1500,
  DRAW_DIST: 140,
  LANES: [-0.66, 0, 0.66],
  MAX_X: 1.24,
  MAX_SPEED: 11200,
  KMH: 0.0122,
});

export const BRANDS = [
  {
    id: 'haldi',
    label: 'Haldi',
    team: 'Haldi Hustlers',
    color: '#FFC400',
    dark: '#B57D00',
    light: '#FFE27A',
    scarf: '#FFF4D6',
    number: 7,
    blurb: 'Tez, tasty, thoda unhinged.',
  },
  {
    id: 'mirchi',
    label: 'Mirchi',
    team: 'Mirchi Marchers',
    color: '#E83A1C',
    dark: '#9C200C',
    light: '#FF8B6E',
    scarf: '#FFD86B',
    number: 9,
    blurb: 'Gussa full, brake kahan hai?',
  },
  {
    id: 'karela',
    label: 'Karela',
    team: 'Karela Kings',
    color: '#168A5C',
    dark: '#0B5639',
    light: '#6ED3A4',
    scarf: '#FFF4D6',
    number: 4,
    blurb: 'Kadwa hai, par tez bhi.',
  },
  {
    id: 'jamun',
    label: 'Jamun',
    team: 'Jamun Gang',
    color: '#7A3FD1',
    dark: '#47218B',
    light: '#C39BFF',
    scarf: '#FFC400',
    number: 3,
    blurb: 'Raat ka raja, din ka drama.',
  },
];

export const RIVALS = {
  haldi: { name: 'Chintu', tag: 'Chai Addict', skill: 0.9, aggression: 0.55 },
  mirchi: { name: 'Bunty', tag: 'Gully Bully', skill: 0.93, aggression: 0.92 },
  karela: { name: 'Rani', tag: 'Speed Queen', skill: 0.92, aggression: 0.62 },
  jamun: { name: 'Golu', tag: 'Sly Fox', skill: 0.89, aggression: 0.76 },
};

export const MODES = {
  race: {
    id: 'race',
    title: 'Delivery Race',
    sub: 'Parcel uthao, sabse pehle pahunchao.',
    icon: 'flag',
  },
  deathmatch: {
    id: 'deathmatch',
    title: 'Kalesh Deathmatch',
    sub: '75 second. Parcel jiske paas, wahi raja.',
    icon: 'swords',
  },
};

export const DIFFICULTIES = {
  chill: {
    id: 'chill',
    title: 'Chill',
    sub: 'Halka traffic, pyare rivals.',
    traffic: 0.044,
    skill: -0.035,
    aggression: -0.14,
  },
  full: {
    id: 'full',
    title: 'Full Kalesh',
    sub: 'Zyada gaadi, zyada dhakka.',
    traffic: 0.068,
    skill: 0.018,
    aggression: 0.12,
  },
};

export const TIMES = {
  day: { id: 'day', title: 'Din', sub: 'Dhoop, dust aur drama.' },
  night: { id: 'night', title: 'Raat', sub: 'Neon, nind aur full speed.' },
};

export const CITIES = {
  bengaluru: {
    id: 'bengaluru',
    name: 'Bengaluru',
    local: 'Namma Bengaluru',
    stamp: 'BLR',
    tagline: 'Garden City? Aaj garden nahi, racetrack hai.',
    seed: 1780,
    shops: ['CHAI', 'DOSA', 'IDLI', 'MOBILE', 'SILK', 'BAKERY', 'MOMO', 'FILTER'],
    billboards: [
      { lines: ['CHAI', 'BREAK'], bg: '#E63B1F', fg: '#FFF4D6' },
      { lines: ['NAMMA', 'METRO'], bg: '#147D64', fg: '#FFF4D6' },
      { lines: ['KALESH', 'FM 99.9'], bg: '#F2B705', fg: '#15110D' },
      { lines: ['SILK BOARD?', 'HA HA'], bg: '#15110D', fg: '#FFC400' },
      { lines: ['DOSA', 'DOSE'], bg: '#F25C2A', fg: '#FFF4D6' },
      { lines: ['STARTUP', 'HUB'], bg: '#2277C9', fg: '#FFF4D6' },
    ],
    treeMix: ['palm', 'palm', 'gulmohar', 'neem', 'palm', 'gulmohar'],
    routes: [
      {
        id: 'silkshuffle',
        name: 'Silk Board Shuffle',
        from: 'Jayanagar',
        to: 'Koramangala',
        km: 3.4,
        segments: 1700,
        seed: 4117,
        curve: 1,
        hill: 0.9,
        blurb: 'Jayanagar se Koramangala. Silk Board ko chhod ke.',
      },
      {
        id: 'mgroadblitz',
        name: 'MG Road Blitz',
        from: 'MG Road',
        to: 'Indiranagar',
        km: 3.7,
        segments: 1850,
        seed: 4821,
        curve: 1.14,
        hill: 0.75,
        blurb: 'Metro ke neeche, dhoop mein, full speed.',
      },
      {
        id: 'outerring',
        name: 'Outer Ring Chaos',
        from: 'HSR Layout',
        to: 'Bellandur',
        km: 4,
        segments: 2000,
        seed: 5279,
        curve: 1.22,
        hill: 1.15,
        blurb: 'Outer Ring pe asli kalesh ab shuru hoga.',
      },
    ],
  },
  delhi: {
    id: 'delhi',
    name: 'New Delhi',
    local: 'Dilli Dilwalon Ki',
    stamp: 'DEL',
    tagline: 'Purani galiyan, naye nakhre, ek parcel.',
    seed: 1947,
    shops: ['CHAI', 'PARATHA', 'SAREES', 'DHABA', 'CHAAT', 'MOBILE', 'MITHAAI', 'BOOKS'],
    billboards: [
      { lines: ['DILLI', 'DILWALON KI'], bg: '#E63B1F', fg: '#FFF4D6' },
      { lines: ['PARATHE', 'WALI GALI'], bg: '#F2B705', fg: '#15110D' },
      { lines: ['METRO', 'LE LO'], bg: '#2277C9', fg: '#FFF4D6' },
      { lines: ['CHAI', 'KADAK'], bg: '#147D64', fg: '#FFF4D6' },
      { lines: ['KALESH', 'FM 99.9'], bg: '#15110D', fg: '#FFC400' },
      { lines: ['SAREE', 'SELECT'], bg: '#D8337A', fg: '#FFF4D6' },
    ],
    treeMix: ['neem', 'gulmohar', 'neem', 'gulmohar', 'palm', 'neem'],
    routes: [
      {
        id: 'puranidilli',
        name: 'Purani Dilli Express',
        from: 'Kashmere Gate',
        to: 'Hauz Khas',
        km: 3.5,
        segments: 1750,
        seed: 6101,
        curve: 1.05,
        hill: 0.75,
        blurb: 'Purani Dilli ki galiyon se posh Hauz Khas tak.',
      },
      {
        id: 'mayurvihar',
        name: 'Mayur Vihar Flyover',
        from: 'ITO',
        to: 'Mayur Vihar',
        km: 3.8,
        segments: 1900,
        seed: 6637,
        curve: 1.12,
        hill: 1.25,
        blurb: 'Flyover, traffic aur thoda sa nasha.',
      },
      {
        id: 'chandnichowk',
        name: 'Chandni Chowk Rush',
        from: 'Chandni Chowk',
        to: 'Saket',
        km: 4.1,
        segments: 2050,
        seed: 7123,
        curve: 1.18,
        hill: 0.9,
        blurb: 'Parathe se pizza tak — ek parcel ka safar.',
      },
    ],
  },
};

export const CITY_ORDER = ['bengaluru', 'delhi'];

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shade(hex, amount) {
  const [r, g, b] = hexToRgb(hex);
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const mix = (v) => Math.round(v + (t - v) * p);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const SHARED_DAY = {
  night: false,
  ink: '#17120D',
  shadow: 'rgba(23, 18, 13, 0.3)',
  road: ['#47494F', '#3F4147'],
  lane: '#FFF6DF',
  rim: '#FFF1D2',
  glass: '#BFE9F4',
  windowLit: ['#FFD45C', '#FFE9A8'],
  skylineLit: 'rgba(255, 246, 223, 0.55)',
  treeGreens: ['#1E7A54', '#2D9967', '#0F5C43', '#53B37B'],
  treeFlowers: ['#F25C2A', '#FFB000', '#E23D28', '#FF7B3D'],
  trunk: '#6D4A2B',
  lampPole: '#31414B',
  lamp: '#FFF1B8',
  billboardBg: ['#E83A1C', '#1B7F6B', '#F2B705', '#2277C9', '#D8337A', '#15110D'],
  billboardFg: ['#FFF4D6', '#FFF4D6', '#15110D', '#FFF4D6', '#FFF4D6', '#FFC400'],
  carColors: ['#F3EEE3', '#D93B2B', '#2B7A9B', '#F2B705', '#3D4F63', '#ED7E9B', '#84A98C'],
  truckColors: ['#1D8F7A', '#D8342A', '#F2A900', '#2563A8'],
  busColor: '#C9382B',
  steam: '#FFF6DF',
  pickupRing: '#FFF0A8',
  shield: '#2CC9C0',
  shieldDark: '#0D7C83',
  flame: ['#FFDD55', '#FF8A1F', '#E83A1C'],
  wood: '#BE8A4A',
  woodDark: '#8E5E2A',
};

const NIGHT_BASE = {
  night: true,
  ink: '#0D0914',
  shadow: 'rgba(0, 0, 0, 0.45)',
  road: ['#272530', '#211F29'],
  lane: '#F8E7BD',
  rim: '#E9D8B4',
  glass: '#172236',
  windowLit: ['#FFD166', '#FFE9A8', '#7FE7FF', '#FF8FB1'],
  skylineLit: 'rgba(255, 214, 110, 0.9)',
  treeGreens: ['#0E4638', '#125A45', '#0A342C', '#1C6B50'],
  treeFlowers: ['#C63B22', '#D8681C', '#B82B2B', '#9A3C64'],
  trunk: '#3C2A24',
  lampPole: '#8393A6',
  lamp: '#FFE2A0',
  billboardBg: ['#D82C11', '#0F6E60', '#E3A400', '#1A5EA8', '#B52A6A', '#090710'],
  billboardFg: ['#FFF4D6', '#FFF4D6', '#15110D', '#FFF4D6', '#FFF4D6', '#FFC400'],
  carColors: ['#D9D4CA', '#B72B1F', '#225F7A', '#D19B05', '#2D3D50', '#B85E7A', '#5E7F68'],
  truckColors: ['#0F7667', '#B3261D', '#C98B00', '#1B4F8A'],
  busColor: '#9A2A22',
  steam: '#DCE6FF',
  pickupRing: '#FFE27A',
  shield: '#44E0D6',
  shieldDark: '#0A5A66',
  flame: ['#FFE66D', '#FF8A1F', '#E83A1C'],
  wood: '#8D653A',
  woodDark: '#5F4022',
};

export const THEMES = {
  'bengaluru-day': {
    ...SHARED_DAY,
    sky: ['#2B9BC4', '#7ED0DF', '#FFE6AE'],
    sun: '#FFF4C2',
    sunGlow: 'rgba(255, 236, 170, 0.55)',
    cloud: 'rgba(255, 248, 228, 0.78)',
    haze: 'rgba(255, 230, 170, 0.9)',
    ground: ['#A8AA58', '#9AA04F'],
    rumble: ['#E83A1C', '#FFF1D2'],
    buildings: ['#EF6A45', '#F2B705', '#2E8F85', '#F1E2C0', '#3D6076', '#E58B9D'],
    skylineFar: '#8DC6CF',
    skylineNear: '#4A8F9A',
    landmark: '#3A7785',
    autoBody: '#F2C21A',
    autoRoof: '#1E8B4D',
  },
  'bengaluru-night': {
    ...NIGHT_BASE,
    sky: ['#080C24', '#181942', '#4C2559'],
    sun: '#FFF1C4',
    sunGlow: 'rgba(255, 220, 160, 0.25)',
    cloud: 'rgba(90, 80, 140, 0.35)',
    haze: 'rgba(34, 24, 58, 0.92)',
    ground: ['#17283A', '#132132'],
    rumble: ['#E83A1C', '#EAD9B5'],
    buildings: ['#2B2147', '#253454', '#4C2140', '#1D2B3D', '#3A2758', '#1A3147'],
    skylineFar: '#26224C',
    skylineNear: '#161533',
    landmark: '#12112B',
    autoBody: '#D9AA12',
    autoRoof: '#15633A',
  },
  'delhi-day': {
    ...SHARED_DAY,
    sky: ['#E88A3C', '#F6C46A', '#FFE9BE'],
    sun: '#FFF3C8',
    sunGlow: 'rgba(255, 225, 150, 0.6)',
    cloud: 'rgba(255, 242, 214, 0.7)',
    haze: 'rgba(255, 214, 160, 0.92)',
    ground: ['#C2A163', '#B59458'],
    rumble: ['#D8342A', '#FFF1D2'],
    buildings: ['#E7B46A', '#D98B62', '#F0D6A4', '#C76444', '#EAD0AC', '#B85F58'],
    skylineFar: '#D8A67B',
    skylineNear: '#B47954',
    landmark: '#9C6242',
    autoBody: '#F2C21A',
    autoRoof: '#1E8B4D',
  },
  'delhi-night': {
    ...NIGHT_BASE,
    sky: ['#0B0A22', '#24183D', '#5B2B4A'],
    sun: '#FFEFC2',
    sunGlow: 'rgba(255, 214, 150, 0.25)',
    cloud: 'rgba(100, 76, 128, 0.32)',
    haze: 'rgba(42, 25, 50, 0.92)',
    ground: ['#2A2334', '#221C2D'],
    rumble: ['#D8342A', '#EAD9B5'],
    buildings: ['#3E2A49', '#4A2E3E', '#2A3155', '#38273B', '#4F342F', '#262A46'],
    skylineFar: '#32264B',
    skylineNear: '#1D1835',
    landmark: '#171328',
    autoBody: '#D9AA12',
    autoRoof: '#15633A',
  },
};

export const DEFAULT_SETTINGS = {
  name: '',
  brand: 'haldi',
  city: 'bengaluru',
  route: 'silkshuffle',
  mode: 'race',
  time: 'day',
  difficulty: 'full',
  sound: true,
};

export const TIPS = [
  'Parcel uthate hi full speed. Rivals peecha kar rahe hain.',
  'Traffic se bachna hai. Space ya PUNCH se rival ko dhakka do.',
  'PUNCH karo toh parcel chhoot jata hai. Jaldi uthao!',
  'Chai mili? SHIFT dabao aur poora sheher peeche chhod do.',
  'Ped pe mat chadho. Steering smooth rakho.',
];

export const HIT_WORDS = ['DHISHOOM!', 'DHAAD!', 'TAK!', 'CHANAK!', 'PATAAK!', 'DHAMAKA!'];
export const CRASH_WORDS = ['DHADAM!', 'BHAUK!', 'DHISH!', 'UFF!', 'ARRE BAAP!'];
export const WIN_POPUPS = ['EK TAAP! Parcha ud gaya!', 'CHAL HATT! Kya punch tha!', 'SAHI HAI! Full power!'];

export function getCity(id) {
  return CITIES[id] || CITIES.bengaluru;
}

export function getRoute(cityId, routeId) {
  const city = getCity(cityId);
  return city.routes.find((r) => r.id === routeId) || city.routes[0];
}

export function getTheme(cityId, time) {
  return THEMES[`${cityId}-${time}`] || THEMES['bengaluru-day'];
}

export function getBrand(id) {
  return BRANDS.find((b) => b.id === id) || BRANDS[0];
}

export function routeKey(cityId, routeId) {
  return `${cityId}:${routeId}`;
}
