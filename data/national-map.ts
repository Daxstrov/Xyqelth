/* ==========================================================================
   REPUBLIC OF XYQELTH — national-map.ts
   The hand-drawn national geography of the Republic, preserved verbatim
   from the original standalone application. This is static national
   geography: it intentionally lives in a local data module (NOT in
   Supabase) so the National Atlas renders even when the database is
   unreachable. Do not modify coordinates, city names, lore or paths.
   Coordinates live in a 1000 x 700 viewBox. Adjacent states share exact
   border vertices so the internal borders line up seamlessly.
   ========================================================================== */

export interface MapCity {
  n: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  anchor?: 'start' | 'middle' | 'end';
  capital?: boolean;
  tag: string;
  founded: string;
  districts: string[];
  landmark: string;
  note: string;
}

export interface MapState {
  id: string;
  name: string;
  type: string;
  fill: string;
  capital: string;
  isCapital?: boolean;
  pts: [number, number][];
  label: { x: number; y: number };
  sub?: { x: number; y: number };
  cities: MapCity[];
}

export const STATES: MapState[] = [
  {
    id: 'vaeloria', name: 'VAELORIA', type: 'Crown Province',
    fill: '#1d1d20', capital: 'Aerongard',
    pts: [[170,150],[260,95],[360,70],[470,60],[560,75],[640,95],[730,140],[700,255],[560,240],[430,250],[300,270],[190,250],[140,230]],
    label: { x: 415, y: 148 }, sub: { x: 415, y: 163 },
    cities: [
      { n: 'Aerongard', x: 300, y: 180, dx: 8,  dy: 4, tag: 'STATE CAPITAL', founded: '214 RE',
        districts: ['Crownhill', 'Old Aerongard', 'Vethrow'], landmark: 'The Hall of Crowns',
        note: 'Old crown seat of Vaeloria — the Hall of Crowns predates the Republic itself.' },
      { n: 'Kaelmoor', x: 480, y: 160, dx: 9,  dy: 4, tag: 'INDUSTRIAL CITY', founded: '356 RE',
        districts: ['Stonegate', 'Milbrand', 'East Moor'], landmark: 'Kaelmoor Foundry',
        note: 'Forges of the north — half of the Republic’s steel leaves Kaelmoor by rail.' },
      { n: 'Vethis', x: 620, y: 190, dx: 8,  dy: 4, tag: 'RIVER CITY', founded: '402 RE',
        districts: ['Riverhold', 'Lantern Row', 'Southbank'], landmark: 'The Vethis Bridge',
        note: 'Quiet river city on the upper Sereth, known for its lantern-lit bridges.' },
    ],
  },
  {
    id: 'quenmar', name: 'QUENMAR', type: 'Maritime State',
    fill: '#1a1a1d', capital: 'Salhem',
    pts: [[700,255],[730,140],[800,190],[835,260],[820,330],[790,405],[770,470],[640,445],[620,380],[595,320],[560,240]],
    label: { x: 756, y: 268 }, sub: { x: 756, y: 283 },
    cities: [
      { n: 'Salhem', x: 760, y: 220, dx: 8,  dy: -6, tag: 'STATE CAPITAL · PORT', founded: '312 RE',
        districts: ['Salt Quarter', 'Highcliffe', 'Dockside'], landmark: 'Salhem Lighthouse',
        note: 'Quenmar’s salt-lit capital; the lighthouse has burned every night since 312 RE.' },
      { n: 'Port Vessin', x: 808, y: 305, dx: -9, dy: 4, anchor: 'end', tag: 'PORT CITY', founded: '344 RE',
        districts: ['Vessin Wharf', 'Tide Market', 'North Pier'], landmark: 'The Vessin Docks',
        note: 'The Republic’s busiest fishing harbour and the home of the tide market.' },
      { n: 'Miralune', x: 742, y: 392, dx: -8, dy: 4, anchor: 'end', tag: 'COASTAL CITY', founded: '451 RE',
        districts: ['Mirabay', 'Old Town', 'Shellgate'], landmark: 'Miralune Bay Fort',
        note: 'A bay of mirrors — the fort walls glow at dusk across Mirabay.' },
    ],
  },
  {
    id: 'aureth', name: 'AURETH C.T.', type: 'Capital Territory',
    fill: '#26262b', capital: 'Aureth', isCapital: true,
    pts: [[430,250],[560,240],[595,320],[620,380],[545,370],[460,360],[420,310]],
    label: { x: 470, y: 341 },
    cities: [
      { n: 'Aureth', x: 505, y: 300, dx: 0,  dy: 17, anchor: 'middle', capital: true, tag: 'NATIONAL CAPITAL', founded: '1 RE',
        districts: ['Aureth Old City', 'Ministerial Quarter', 'Republic Hill', 'Golden Mile'],
        landmark: 'The Republic Hall · Founder’s Square',
        note: 'Seat of the Founder and the Republic Assembly — every law of Xyqelth is signed here.' },
      { n: 'Port Aureth', x: 578, y: 348, dx: 8,  dy: 4, tag: 'CAPITAL PORT', founded: '38 RE',
        districts: ['Aureth Docks', 'Eastport'], landmark: 'Aureth Naval Yard',
        note: 'The capital’s gateway to the Gulf of Quenmar; the naval yard guards the southern approach.' },
    ],
  },
  {
    id: 'yserin', name: 'YSERIN', type: 'Central Province',
    fill: '#1b1b1e', capital: 'Noverin',
    pts: [[190,250],[300,270],[430,250],[420,310],[460,360],[445,430],[350,450],[255,420],[205,340]],
    label: { x: 388, y: 320 }, sub: { x: 388, y: 335 },
    cities: [
      { n: 'Noverin', x: 350, y: 360, dx: -9, dy: 4,  anchor: 'end', tag: 'STATE CAPITAL', founded: '268 RE',
        districts: ['Noverin Center', 'Grainmarket', 'Willowfield'], landmark: 'The Great Granary',
        note: 'Breadbasket capital of Yserin — the Great Granary feeds six provinces.' },
      { n: 'Caldris', x: 280, y: 310, dx: 8,  dy: 12, tag: 'TRADE CITY', founded: '389 RE',
        districts: ['Caldris Gate', 'Weavers Row', 'Lowfield'], landmark: 'The Caldris Arch',
        note: 'Crossroads of the central plains, where four trade roads meet under one arch.' },
      { n: 'Ostenmere', x: 430, y: 410, dx: -9, dy: 12, anchor: 'end', tag: 'LAKESIDE TOWN', founded: '517 RE',
        districts: ['Ostenbank', 'Mereview'], landmark: 'Ostenmere Fen Reserve',
        note: 'Sleepy fen town at the eastern marshes — herons outnumber citizens here.' },
    ],
  },
  {
    id: 'thalvenne', name: 'THALVENNE', type: 'Highland State',
    fill: '#19191c', capital: 'Corvath',
    pts: [[140,230],[190,250],[205,340],[255,420],[240,510],[185,430],[150,330]],
    label: { x: 196, y: 346 }, sub: { x: 196, y: 360 },
    cities: [
      { n: 'Corvath', x: 195, y: 300, dx: 9,  dy: 4, tag: 'STATE CAPITAL', founded: '190 RE',
        districts: ['Corvath Keep', 'Slatehill', 'Iron Hollow'], landmark: 'Corvath Keep',
        note: 'Slate and iron — the Keep has watched the western passes for six centuries.' },
      { n: 'Elowen', x: 215, y: 390, dx: 9,  dy: 4, tag: 'HIGHLAND TOWN', founded: '433 RE',
        districts: ['Elowen Vale', 'Thornbury'], landmark: 'Elowen Orchard Terraces',
        note: 'Orchard terraces carved into the highland slopes — cider sold out by midsummer.' },
      { n: 'Brannoc', x: 225, y: 465, dx: 9,  dy: 4, tag: 'MOUNTAIN TOWN', founded: '478 RE',
        districts: ['Brannoc Pass', 'Stonefoot'], landmark: 'The Brannoc Pass Gate',
        note: 'Last town before the Thalvenne high passes — the gate closes at first snow.' },
    ],
  },
  {
    id: 'ondriska', name: 'ONDRISKA', type: 'Southern Frontier',
    fill: '#1c1c1f', capital: 'Vaskareth',
    pts: [[255,420],[240,510],[330,570],[440,600],[560,585],[680,540],[760,470],[640,445],[620,380],[545,370],[460,360],[445,430],[350,450]],
    label: { x: 478, y: 545 }, sub: { x: 478, y: 560 },
    cities: [
      { n: 'Vaskareth', x: 520, y: 480, dx: 9,  dy: 4, tag: 'STATE CAPITAL', founded: '227 RE',
        districts: ['Vaskareth Plaza', 'Southreach', 'Ashfield'], landmark: 'The Frontier Monument',
        note: 'Frontier capital of the south, raised around the Republic’s first monument.' },
      { n: 'Lumenfall', x: 380, y: 510, dx: 9,  dy: 4, tag: 'WATERFALL TOWN', founded: '566 RE',
        districts: ['Fallside', 'Lumengrove'], landmark: 'Lumenfall Cascades',
        note: 'The outflow of Lake Onduul drops ninety metres here — the falls glow at full moon.' },
      { n: 'Othrica', x: 620, y: 500, dx: 9,  dy: 4, tag: 'FRONTIER TOWN', founded: '612 RE',
        districts: ['Othrica Field', 'Duskrow'], landmark: 'Othrica Watchtower',
        note: 'Watchtower town on the southern reach — keepers signal the coast each dusk.' },
    ],
  },
  {
    id: 'novarth', name: 'NOVARTH', type: 'Island Territory',
    fill: '#1a1a1d', capital: 'Skyrenn',
    pts: [[858,548],[925,530],[972,560],[960,625],[900,640],[850,600]],
    label: { x: 911, y: 559 }, sub: { x: 911, y: 571 },
    cities: [
      { n: 'Skyrenn', x: 915, y: 588, dx: 0,  dy: 14, anchor: 'middle', tag: 'ISLAND CAPITAL', founded: '703 RE',
        districts: ['Skyrenn Harbor', 'Cliffside'], landmark: 'Skyrenn Signal Tower',
        note: 'Only settlement of Novarth — the signal tower speaks to the mainland by lamp code.' },
    ],
  },
];

/* decorations */
export const RIVER = 'M 385,92 C 400,150 415,210 445,270 C 470,320 482,370 470,430 C 462,480 485,540 525,588';
export const LAKE = { x: 318, y: 516, rx: 30, ry: 13 };

/* national road network — trade roads between cities, drawn as soft
   bezier bends. Caldris sits where four of them meet under its arch. */
export const ROADS: string[] = [
  'M 300,180 Q 390,150 480,160',   // Aerongard — Kaelmoor
  'M 480,160 Q 555,155 620,190',   // Kaelmoor — Vethis
  'M 620,190 Q 690,195 760,220',   // Vethis — Salhem
  'M 760,220 Q 795,255 808,305',   // Salhem — Port Vessin
  'M 300,180 Q 280,240 280,310',   // Aerongard — Caldris
  'M 280,310 Q 315,335 350,360',   // Caldris — Noverin
  'M 350,360 Q 400,380 430,410',   // Noverin — Ostenmere
  'M 430,410 Q 470,450 520,480',   // Ostenmere — Vaskareth
  'M 280,310 Q 235,300 195,300',   // Caldris — Corvath
  'M 195,300 Q 200,345 215,390',   // Corvath — Elowen
  'M 215,390 Q 220,425 225,465',   // Elowen — Brannoc
  'M 225,465 Q 300,500 380,510',   // Brannoc — Lumenfall (the pass road)
  'M 380,510 Q 450,500 520,480',   // Lumenfall — Vaskareth
  'M 520,480 Q 575,485 620,500',   // Vaskareth — Othrica
  'M 505,300 Q 545,320 578,348',   // Aureth — Port Aureth
  'M 505,300 Q 425,330 350,360',   // Aureth — Noverin
  'M 505,300 Q 385,300 280,310',   // Aureth — Caldris (the great central road)
  'M 430,410 Q 467,355 505,300',   // Ostenmere — Aureth
  'M 578,348 Q 660,360 742,392',   // Port Aureth — Miralune (coastal road)
];

/* field lanes — the small galiyan that branch off the trade roads to
   hamlets, wharves and landmarks. Faint, never labeled individually. */
export const LANES: string[] = [
  'M 480,160 Q 470,120 445,105',   // Kaelmoor — the foundry spur
  'M 620,190 Q 640,160 655,145',   // Vethis — lantern row north
  'M 300,180 Q 260,150 235,140',   // Aerongard — crownhill west
  'M 760,220 Q 790,190 800,175',   // Salhem — lighthouse point
  'M 808,305 Q 840,300 848,285',   // Port Vessin — north pier
  'M 742,392 Q 715,420 705,440',   // Miralune — shellgate coast
  'M 578,348 Q 600,375 608,395',   // Port Aureth — naval yard
  'M 350,360 Q 330,395 335,425',   // Noverin — grainmarket south
  'M 280,310 Q 250,320 235,330',   // Caldris — weavers row
  'M 430,410 Q 415,440 418,455',   // Ostenmere — fen reserve
  'M 195,300 Q 170,290 158,285',   // Corvath — slatehill west
  'M 225,465 Q 245,495 242,510',   // Brannoc — the pass gate
  'M 520,480 Q 540,520 538,545',   // Vaskareth — southreach
  'M 620,500 Q 645,525 650,545',   // Othrica — watchtower rise
  'M 915,588 Q 930,615 928,628',   // Skyrenn — cliffside steps
];

/* tiny cartographic labels for a few named roads */
export const LANE_LABELS: { t: string; x: number; y: number; rot: number }[] = [
  { t: 'OLD SALT ROAD', x: 793, y: 268, rot: 63 },
  { t: 'PILGRIM LANE', x: 214, y: 352, rot: 81 },
  { t: 'FOUNDRY SPUR', x: 455, y: 128, rot: -24 },
];

/* the island ferry lane — dotted course across the Gulf of Quenmar */
export const SEA_LANES: string[] = [
  'M 742,392 Q 800,430 830,480 Q 880,530 915,588',   // Miralune bay — Skyrenn
];
export const PEAKS: [number, number][] = [
  [450,118],[478,105],[505,130],[532,108],[558,122],
  [163,268],[176,256],[189,270],
];
export const WAVES: [number, number][] = [
  [70,240],[95,410],[935,175],[880,462],[210,648],[770,650],[78,560],[940,560],
];
export const OCEAN_LABELS = [
  { t: 'THE XYQEL SEA', x: 82, y: 320, rot: -90 },
  { t: 'MERIDIAN OCEAN', x: 500, y: 668, rot: 0 },
  { t: 'GULF OF QUENMAR', x: 902, y: 330, rot: 90 },
];

/* ---------- svg helpers ---------- */
function pathOf(pts: [number, number][]): string {
  return 'M ' + pts.map((p) => p[0] + ',' + p[1]).join(' L ') + ' Z';
}

/* national capital marker: gold crown inside a double ring */
function crownSVG(cx: number, cy: number): string {
  return '<g transform="translate(' + cx + ',' + cy + ')">' +
    '<circle r="12.5" class="map-capital-glow"/>' +
    '<circle r="9" class="map-capital-ring"/>' +
    '<g class="map-capital-crown">' +
      '<path d="M -5.2,2.9 L -3.6,-2.6 L -1.3,0.1 L 0,-3.6 L 1.3,0.1 L 3.6,-2.6 L 5.2,2.9 Z"/>' +
      '<rect x="-5.2" y="3.4" width="10.4" height="1.9" rx="0.9"/>' +
    '</g>' +
  '</g>';
}

function citySVG(c: MapCity, interactive: boolean): string {
  const anchor = c.anchor || 'start';
  const label = '<text x="' + (c.x + c.dx) + '" y="' + (c.y + c.dy) + '" text-anchor="' + anchor + '" ' +
    'class="map-city-label' + (c.capital ? ' is-capital' : '') + '">' + c.n + '</text>';
  let inner: string;
  if (c.capital) {
    inner = crownSVG(c.x, c.y) + label;
  } else {
    inner = '<circle cx="' + c.x + '" cy="' + c.y + '" r="6" class="map-city-halo"/>' +
      '<circle cx="' + c.x + '" cy="' + c.y + '" r="2.6" class="map-city-dot"/>' + label;
  }
  if (interactive) {
    return '<g class="map-city" data-city="' + c.n + '">' +
      '<circle cx="' + c.x + '" cy="' + c.y + '" r="13" class="map-city-hit"/>' + inner + '</g>';
  }
  return inner;
}

/* The exact SVG the original application rendered — byte-for-byte identical
   output, so the National Atlas looks and behaves exactly as it did. */
export function buildMapSVG(interactive: boolean): string {
  let s = '<svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of the Republic of Xyqelth">';
  s += '<defs><radialGradient id="seaGrad" cx="50%" cy="42%" r="75%">' +
    '<stop offset="0%" stop-color="#111114"/><stop offset="100%" stop-color="#0b0b0d"/></radialGradient></defs>';
  s += '<rect x="0" y="0" width="1000" height="700" fill="url(#seaGrad)"/>';

  // faint lat/long grid
  s += '<g class="map-grid">';
  for (let x = 100; x <= 900; x += 100) s += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="700"/>';
  for (let y = 100; y <= 600; y += 100) s += '<line x1="0" y1="' + y + '" x2="1000" y2="' + y + '"/>';
  s += '</g>';

  // waves
  s += '<g class="map-waves">';
  WAVES.forEach((w) => {
    s += '<path d="M ' + w[0] + ',' + w[1] + ' q 9,-7 18,0 q 9,7 18,0 q 9,-7 18,0"/>';
  });
  s += '</g>';

  // states
  STATES.forEach((st) => {
    s += '<path d="' + pathOf(st.pts) + '" fill="' + st.fill + '" class="map-state"/>';
  });

  // national roads, field lanes and the island ferry lane — drawn over
  // the states but under the water so bridges read naturally
  s += '<g class="map-roads">';
  ROADS.forEach((r) => {
    s += '<path d="' + r + '" class="map-road"/>';
  });
  s += '</g>';
  s += '<g class="map-lanes">';
  LANES.forEach((l) => {
    s += '<path d="' + l + '" class="map-lane"/>';
  });
  LANE_LABELS.forEach((l) => {
    s += '<text x="' + l.x + '" y="' + l.y + '" text-anchor="middle" class="map-lane-label" transform="rotate(' + l.rot + ' ' + l.x + ' ' + l.y + ')">' + l.t + '</text>';
  });
  SEA_LANES.forEach((r) => {
    s += '<path d="' + r + '" class="map-sealane"/>';
  });
  s += '</g>';

  // river + lake
  s += '<path d="' + RIVER + '" class="map-river"/>';
  s += '<ellipse cx="' + LAKE.x + '" cy="' + LAKE.y + '" rx="' + LAKE.rx + '" ry="' + LAKE.ry + '" class="map-lake"/>';
  s += '<text x="' + LAKE.x + '" y="' + (LAKE.y + 28) + '" text-anchor="middle" class="map-feature-label">LAKE ONDUUL</text>';

  // mountains
  s += '<g class="map-peaks">';
  PEAKS.forEach((p) => {
    s += '<path d="M ' + (p[0] - 9) + ',' + p[1] + ' L ' + p[0] + ',' + (p[1] - 11) + ' L ' + (p[0] + 9) + ',' + p[1] + '"/>';
  });
  s += '</g>';
  s += '<text x="505" y="88" text-anchor="middle" class="map-feature-label">VAELSPINE MOUNTAINS</text>';

  // state labels + cities
  STATES.forEach((st) => {
    s += '<text x="' + st.label.x + '" y="' + st.label.y + '" text-anchor="middle" class="map-state-label">' + st.name + '</text>';
    if (st.sub) s += '<text x="' + st.sub.x + '" y="' + st.sub.y + '" text-anchor="middle" class="map-state-sub">' + st.type.toUpperCase() + '</text>';
    st.cities.forEach((c) => { s += citySVG(c, interactive); });
  });

  // ocean labels
  OCEAN_LABELS.forEach((o) => {
    s += '<text x="' + o.x + '" y="' + o.y + '" class="map-ocean-label" transform="rotate(' + o.rot + ' ' + o.x + ' ' + o.y + ')">' + o.t + '</text>';
  });

  // compass
  s += '<g class="map-compass">' +
    '<line x1="935" y1="102" x2="935" y2="60"/>' +
    '<polygon points="935,52 929,70 941,70"/>' +
    '<text x="935" y="46" text-anchor="middle">N</text></g>';

  // scale bar
  s += '<g class="map-scale">' +
    '<rect x="60" y="644" width="25" height="5"/><rect x="85" y="644" width="25" height="5" class="map-scale-alt"/><rect x="110" y="644" width="25" height="5"/>' +
    '<text x="60" y="658">0</text><text x="85" y="658">150</text><text x="108" y="658">300 KM</text></g>';

  s += '</svg>';
  return s;
}

/* The crown used by the city dossier panel for the national capital. */
export const CAPITAL_CROWN_SVG =
  '<svg class="cp-crown" viewBox="-14 -14 28 28">' +
    '<circle r="12.5" class="map-capital-glow"/><circle r="9" class="map-capital-ring"/>' +
    '<g class="map-capital-crown"><path d="M -5.2,2.9 L -3.6,-2.6 L -1.3,0.1 L 0,-3.6 L 1.3,0.1 L 3.6,-2.6 L 5.2,2.9 Z"/>' +
    '<rect x="-5.2" y="3.4" width="10.4" height="1.9" rx="0.9"/></g></svg>';

export function findCity(name: string): { st: MapState; c: MapCity } | null {
  for (const st of STATES) {
    const c = st.cities.find((x) => x.n === name);
    if (c) return { st, c };
  }
  return null;
}

export const TOTAL_CITIES = STATES.reduce((n, st) => n + st.cities.length, 0);
