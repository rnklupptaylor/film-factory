// Schematic reactors for The Reaction Room (CVD). Drawings are not to scale.

export const cvdArrow = (d) => `<path class="cvd-leader" d="${d}" marker-end="url(#cvd-arrowhead)"/>`;

export function cvdNote(label, x, y, leader = '', anchor = 'start', detail = '') {
  return `<g class="chamber-annotation">${leader ? cvdArrow(leader) : ''}
    <text class="chamber-label minor" x="${x}" y="${y}" text-anchor="${anchor}">${label}</text>
    ${detail ? `<text class="chamber-label minor cvd-detail" x="${x}" y="${Number(y) + 14}" text-anchor="${anchor}">${detail}</text>` : ''}</g>`;
}

export function cvdBox(x, y, w, title, value, kind = 'heat') {
  return `<g class="cvd-box ${kind}"><rect x="${x}" y="${y}" width="${w}" height="40" rx="7"/>
    <text class="cvd-box-title" x="${x + 8}" y="${y + 16}">${title}</text>
    <text class="cvd-box-value" x="${x + 8}" y="${y + 32}">${value}</text></g>`;
}

// Moving parcels along a path (used by the Wet Lab bath drawings).
export function cvdFlow(id, d, cls, count, seconds, animate) {
  const path = `<path id="${id}" class="cvd-flow-path" d="${d}"/>`;
  if (!animate) return path;
  const dots = Array.from({ length: count }, (_, i) =>
    `<circle class="cvd-gas ${cls}" r="3.4"><animateMotion dur="${seconds}s" begin="${(-seconds * i / count).toFixed(2)}s" repeatCount="indefinite"><mpath href="#${id}"/></animateMotion></circle>`).join('');
  return path + dots;
}

export const cvdDefs = `<defs>
  <marker id="cvd-arrowhead" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#b6cbe2"/></marker>
  <radialGradient id="cvd-plasma"><stop offset="0" stop-color="#d8a4ff" stop-opacity=".75"/><stop offset="1" stop-color="#8f6bd9" stop-opacity=".08"/></radialGradient>
  <radialGradient id="cvd-glow"><stop offset="0" stop-color="#fff2b0"/><stop offset=".45" stop-color="#ffb24a" stop-opacity=".8"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>
  <linearGradient id="cvd-uv" x2="0" y2="1"><stop stop-color="#b9a4ff" stop-opacity=".55"/><stop offset="1" stop-color="#b9a4ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="cvd-hot" x2="0" y2="1"><stop stop-color="#ff9a4d" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a4d" stop-opacity=".05"/></linearGradient>
</defs>`;

export const cvdFmt = (x, d = 0) => Number(x.toFixed(d)).toString().replace('-', '−');

// --- Gas supply: pipes, mass-flow controllers and the pressure gauge -----------

export const CVD_SPECIES_NAMES = {
  SiH4: 'SiH₄', SiH3: 'SiH₃', SiH2Cl2: 'SiH₂Cl₂', NH3: 'NH₃', NH2: 'NH₂', H2: 'H₂', N2: 'N₂', O2: 'O₂', N2O: 'N₂O', HCl: 'HCl', H2O: 'H₂O', HF: 'HF',
  CH4: 'CH₄', C2H4: 'C₂H₄', C2H6: 'C₂H₆', TEOS: 'TEOS', WF6: 'WF₆', TMA: 'Al(CH₃)₃', TMGa: 'Ga(CH₃)₃', AsH3: 'AsH₃', TiCl4: 'TiCl₄', TiCl3: 'TiCl₃',
  Ar: 'Ar', TDMAHf: 'Hf(N(CH₃)₂)₄', TDMAT: 'Ti(N(CH₃)₂)₄', DEZ: 'Zn(C₂H₅)₂', HNMe2: 'HN(CH₃)₂', BBC: 'Cr(C₆H₆)₂', C6H6: 'C₆H₆', MBTC: 'C₄H₉SnCl₃', O: 'O', H: 'H', Si: 'Si',
};
const cvdGasLabel = (id) => CVD_SPECIES_NAMES[id] ?? id;
// Excimer reactor geometry: wafer height follows the window–substrate distance d (mm).
const cvdXe = (s) => {
  const windowY = 150, wafer = 166 + 3.6 * s.d; // 10 mm → 202, 50 mm → 346
  return { windowY, wafer, ring: wafer - 20, purge: windowY + 14 };
};
const cvdRoles = (recipe) => ['pre', 'co', 'carrier'].filter((key) => recipe.species?.[key]);

// Pipe walls first, then bores, so that junctions merge.
function cvdPipes(pipes) {
  const d = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
  return pipes.map(([points, cls = '']) => `<path class="cvd-pipe-wall ${cls}" d="${d(points)}"/>`).join('')
    + pipes.map(([points]) => `<path class="cvd-pipe-bore" d="${d(points)}"/>`).join('');
}

function cvdMfc(x, y, label, [value, unit] = ['', '']) {
  return `<g class="cvd-mfc"><rect x="${x - 34}" y="${y - 22}" width="68" height="44" rx="5"/>
    <text x="${x}" y="${y - 8}" text-anchor="middle">${label}</text>
    <rect class="cvd-lcd" x="${x - 30}" y="${y - 2}" width="60" height="19" rx="2"/>
    <text class="cvd-lcd-digits" x="${x}" y="${y + 12}" text-anchor="middle">${value}${unit ? `<tspan class="cvd-lcd-unit" dx="2">${unit}</tspan>` : ''}</text></g>`;
}

const cvdPressureText = (p) => (p >= 100 ? cvdFmt(p) : p >= 10 ? cvdFmt(p, 1) : p >= 1 ? cvdFmt(p, 2) : Number(p.toPrecision(3)).toString());
function cvdGauge(x, y, p, stub = '') {
  return `<g class="cvd-gauge">${stub ? `<path class="cvd-line" d="${stub}"/>` : ''}
    <rect x="${x}" y="${y}" width="96" height="52" rx="6" fill="#22364d" stroke="#94abc0"/>
    <text class="gauge-label" x="${x + 48}" y="${y + 13}" text-anchor="middle">Pressure gauge</text>
    <rect x="${x + 6}" y="${y + 18}" width="84" height="28" rx="3" fill="#142b2e" stroke="#557575"/>
    <text class="gauge-digits" x="${x + 48}" y="${y + 32}" text-anchor="middle">${cvdPressureText(p)}</text>
    <text class="gauge-unit" x="${x + 48}" y="${y + 42}" text-anchor="middle">mbar</text></g>`;
}

const cvdSccm = (sccm) => (sccm >= 1000 ? [cvdFmt(sccm / 1000, 2), 'slm'] : [cvdFmt(sccm, sccm < 10 ? 1 : 0), 'sccm']);

// Flow shown on the controller of each gas, from the process settings.
function cvdFlowReading(s, method, role) {
  switch (method) {
    case 'apcvd': return role === 'pre' ? cvdSccm(s.x / 100 * s.flow * 1000) : role === 'carrier' ? [cvdFmt(s.flow), 'slm'] : ['excess', ''];
    case 'lpcvd': case 'pecvd': case 'photo': return role === 'pre' ? cvdSccm(s.flowA) : role === 'co' ? cvdSccm(s.flowB) : ['on', ''];
    case 'excimer': return role === 'pre' ? cvdSccm(s.flowA) : role === 'co' ? cvdSccm(s.flowB) : cvdSccm(s.flowC ?? 0);
    case 'hwcvd': return role === 'carrier' ? [`${cvdFmt(s.R, 1)}×`, 'SiH₄'] : ['on', ''];
    case 'bubbler': return role === 'carrier' ? [cvdFmt(s.total), 'slm'] : role === 'co' ? cvdSccm(s.arsine / (s.p * 100) * s.total * 1000) : cvdSccm(s.carrier);
    case 'dli': return cvdSccm(s.n2);
    case 'aacvd': return [cvdFmt(s.flow, 1), 'L/min'];
    default: return ['', ''];
  }
}

// Feed lines per reactor: one route from each controller (or source) to the
// reactor inlet, which the molecules follow; the pipes include the exhaust.
function cvdFeeds(s, recipe, method) {
  const roles = cvdRoles(recipe);
  const mfcRow = (xs, y) => roles.map((role, i) => ({ role, x: xs[i], y }));
  const coldPump = [[[490, 350], [517, 350]]];
  switch (method) {
    case 'apcvd': {
      const mfcs = mfcRow([90, 165, 240], 70);
      const routes = Object.fromEntries(mfcs.map(({ role, x }) => [role, [[x, 92], [x, 150], [40, 150], [40, 250], [96, 250]]]));
      return { mfcs, routes, pipes: [...mfcs.map(({ x }) => [[[x, 92], [x, 150]]]), [[[mfcs.at(-1).x, 150], [40, 150], [40, 250], [100, 250]]], [[[520, 250], [606, 250]]]] };
    }
    case 'lpcvd': {
      if (s.reactor === 'cold') return cvdFeeds(s, recipe, 'cold');
      const mfcs = mfcRow([38, 108], 70);
      const routes = Object.fromEntries(mfcs.map(({ role, x }) => [role, [[x, 92], [x, 262], [100, 262]]]));
      return { mfcs, routes, pipes: [...mfcs.map(({ x }) => [[[x, 92], [x, 262]]]), [[[38, 262], [104, 262]]], [[[516, 280], [585, 280], [585, 288]]]] };
    }
    case 'cold': case 'pecvd': {
      const xs = roles.length === 3 ? [236, 310, 384] : roles.length === 2 ? [270, 350] : [310];
      const mfcs = mfcRow(xs, 40);
      const routes = Object.fromEntries(mfcs.map(({ role, x }) => [role, [[x, 62], [x, 84], [310, 84], [310, 140]]]));
      return { mfcs, routes, pipes: [...mfcs.map(({ x }) => [[[x, 62], [x, 84]]]), [[[xs[0], 84], [xs.at(-1), 84]]], [[[310, 84], [310, 140]]], coldPump] };
    }
    case 'ald': return {
      mfcs: [], routes: { pre: [[244, 72], [244, 92], [310, 92], [310, 140]], co: [[376, 72], [376, 92], [310, 92], [310, 140]], carrier: [[310, 42], [310, 140]] },
      pipes: [[[[244, 72], [244, 92], [376, 92], [376, 72]]], [[[310, 42], [310, 140]]], coldPump] };
    case 'hwcvd': {
      const mfcs = mfcRow([270, 350], 432);
      const routes = Object.fromEntries(mfcs.map(({ role, x }) => [role, [[x, 410], [x, 396], [310, 396], [310, 346]]]));
      return { mfcs, routes, pipes: [...mfcs.map(({ x }) => [[[x, 410], [x, 396]]]), [[[270, 396], [350, 396]]], [[[310, 396], [310, 346]]], [[[490, 230], [522, 230]]]] };
    }
    case 'photo': {
      const mfcs = roles.map((role, i) => ({ role, x: 46, y: [260, 322][i] }));
      const routes = Object.fromEntries(mfcs.map(({ role, y }) => [role, [[80, y], [134, y]]]));
      return { mfcs, routes, pipes: [...mfcs.map(({ y }) => [[[80, y], [134, y]]]), coldPump] };
    }
    case 'excimer': {
      // Separate lines enter the reaction cell; the gases first meet inside it, at the ring feed.
      const { ring } = cvdXe(s);
      const ys = roles.length === 3 ? [236, 296, 356] : [256, 326];
      const mfcs = roles.map((role, i) => ({ role, x: 46, y: ys[i] }));
      const routes = Object.fromEntries(mfcs.map(({ role, y }) => [role, [[80, y], [160, y], [168, ring], [196, ring]]]));
      return { mfcs, routes, pipes: [...mfcs.map(({ y }) => [[[80, y], [160, y], [168, ring]]]), [[[168, ring], [196, ring]]], [[[455, 395], [455, 410]]]] };
    }
    case 'bubbler': return {
      mfcs: [{ role: 'pre', x: 52, y: 90, label: 'H₂' }, { role: 'carrier', x: 380, y: 76 }, { role: 'co', x: 470, y: 76 }],
      routes: { pre: [[126, 166], [126, 124], [300, 124], [300, 232]], carrier: [[380, 98], [380, 150], [300, 150], [300, 232]], co: [[470, 98], [470, 150], [300, 150], [300, 232]] },
      pipes: [[[[86, 90], [110, 90], [110, 178]]], [[[126, 166], [126, 124], [250, 124]]], [[[250, 124], [300, 124], [300, 234]], s.line > s.bubblerT ? 'heated' : 'cold'],
        [[[380, 98], [380, 150]]], [[[470, 98], [470, 150], [300, 150]]]] };
    case 'dli': return {
      mfcs: [{ role: 'carrier', x: 344, y: 124 }],
      routes: { pre: [[250, 250], [250, 336], [298, 336]], carrier: [[344, 146], [344, 160], [266, 160], [266, 186], [250, 230], [250, 336], [298, 336]] },
      pipes: [[[[344, 146], [344, 160], [266, 160], [266, 182]]], [[[250, 282], [250, 336], [300, 336]], 'heated'], [[[576, 343], [590, 343], [590, 405]]]] };
    case 'aacvd': {
      const mist = [[146, 192], [146, 150], [250, 150], [250, 236]];
      const air = [[90, 90], [114, 90], [114, 230], [146, 196], ...mist.slice(1)];
      return { mfcs: [{ role: 'carrier', x: 56, y: 90, label: 'Air' }], routes: { pre: mist, carrier: air, co: air },
        pipes: [[[[90, 90], [114, 90], [114, 196]]], [[[146, 194], [146, 150], [250, 150], [250, 234]]], [[[576, 296], [606, 296]]]] };
    }
    default: return { mfcs: [], routes: {}, pipes: [] };
  }
}

function cvdFeedMarkup(s, recipe, method, feeds = cvdFeeds(s, recipe, method)) {
  return cvdPipes(feeds.pipes) + feeds.mfcs.map(({ role, x, y, label }) =>
    cvdMfc(x, y, label ?? cvdGasLabel(recipe.species[role]), cvdFlowReading(s, method === 'cold' ? 'lpcvd' : method, role))).join('');
}

function cvdPump(x, y, label = 'To pump') {
  return `<g class="cvd-pump"><circle cx="${x}" cy="${y}" r="15"/><path d="M${x - 8} ${y + 5}l8-12 8 12"/></g>
    <text class="chamber-label minor" x="${x}" y="${y + 32}" text-anchor="middle">${label}</text>`;
}

function cvdWafer(x, y, w, colour) {
  return `<rect class="cvd-wafer" x="${x}" y="${y}" width="${w}" height="6" rx="1.5"/>
    <rect x="${x}" y="${y - 3}" width="${w}" height="3.5" rx="1" fill="${colour}" class="cvd-film"/>`;
}

function cvdBoundaryLayer(x0, x1, yTop, thickness, grow) {
  const pts = Array.from({ length: 13 }, (_, i) => {
    const x = x0 + (x1 - x0) * i / 12;
    const t = grow ? thickness * Math.sqrt(0.15 + 0.85 * i / 12) : thickness;
    return `${x.toFixed(1)} ${(yTop - t).toFixed(1)}`;
  });
  return `<path class="cvd-boundary" d="M${x0} ${yTop}L${pts.join('L')}L${x1} ${yTop}Z"/>
    <path class="cvd-boundary-edge" d="M${pts.join('L')}"/>`;
}

// --- Individual reactors (s, r, film colour, recipe, animate, ALD phase) -------

function cvdDrawApcvd(s, r, film, recipe) {
  const tilt = s.tilt ? 9 : 0;
  const susceptor = `<g transform="rotate(${-tilt} 310 300)">
    <rect class="cvd-susceptor" x="170" y="300" width="280" height="22" rx="3"/>
    ${[200, 270, 340, 410].map((x) => cvdWafer(x - 28, 294, 56, film)).join('')}
    ${cvdBoundaryLayer(170, 450, 291, 34 * Math.min(1.6, Math.sqrt(10 / s.flow)), !s.tilt)}
  </g>`;
  return `${cvdDefs}${cvdFeedMarkup(s, recipe, 'apcvd')}
    <rect class="cvd-tube" x="96" y="205" width="430" height="150" rx="16"/>
    <path class="cvd-coil" d="${Array.from({ length: 9 }, (_, i) => `M${180 + i * 33} 362c-10 12 10 12 0 24`).join('')}"/>
    ${susceptor}
    ${cvdGauge(500, 120, 1013, 'M548 172V240')}
    ${cvdBox(430, 400, 150, 'RF induction', `${cvdFmt(s.T)} °C susceptor`)}
    <path class="heat-wire" d="M430 420H330v-34" stroke="#ffcd9d"/>
    ${cvdNote('Graphite susceptor', 170, 345, '', 'start')}
    ${cvdNote('Boundary layer δ', 300, 196, 'M330 200l20 54')}
    ${cvdNote('Exhaust', 606, 278, '', 'end')}
    <text class="chamber-label minor" x="310" y="226" text-anchor="middle">Quartz reactor</text>`;
}

function cvdDrawLpcvdHot(s, r, film, recipe) {
  const n = Math.round(Math.min(40, s.wafers / 3.5));
  const zones = [s.T - s.ramp / 2, s.T, s.T + s.ramp / 2];
  const wafers = Array.from({ length: n }, (_, i) => {
    const x = 150 + i * (320 / Math.max(1, n - 1));
    return `<rect class="cvd-wafer-vert" x="${x.toFixed(1)}" y="228" width="3" height="104" rx="1"/><rect x="${(x - 1.2).toFixed(1)}" y="228" width="1.2" height="104" fill="${film}"/>`;
  }).join('');
  return `${cvdDefs}${cvdFeedMarkup(s, recipe, 'lpcvd')}
    ${zones.map((T, i) => `<rect class="cvd-heater" x="${120 + i * 128}" y="178" width="124" height="22" rx="4"/><rect class="cvd-heater" x="${120 + i * 128}" y="360" width="124" height="22" rx="4"/>
      <text class="chamber-label minor" x="${182 + i * 128}" y="172" text-anchor="middle">Zone ${i + 1} · ${cvdFmt(T)} °C</text>`).join('')}
    <rect x="120" y="200" width="380" height="160" fill="url(#cvd-hot)"/>
    <rect class="cvd-tube" x="100" y="208" width="420" height="144" rx="18"/>
    <rect class="cvd-boat" x="140" y="332" width="340" height="9" rx="2"/>
    ${wafers}
    ${cvdPump(585, 304)}
    ${cvdGauge(500, 82, s.p, 'M548 134V270')}
    ${cvdNote('Quartz boat', 310, 412, '', 'middle')}
    ${cvdNote('Load end', 112, 400, '', 'start')}${cvdNote('Pump end', 508, 400, '', 'end')}
    <text class="chamber-label minor" x="310" y="226" text-anchor="middle">Hot-wall quartz tube</text>`;
}

function cvdDrawColdChamber(s, r, film, { title, heater, extra = '', inlet = 'Showerhead', feeds = '', p = s.p }) {
  return `${cvdDefs}${feeds}
    <rect class="cvd-chamber" x="130" y="110" width="360" height="270" rx="22"/>
    <rect class="cvd-showerhead" x="190" y="140" width="240" height="18" rx="3"/>
    ${Array.from({ length: 11 }, (_, i) => `<circle class="cvd-hole" cx="${200 + i * 22}" cy="159" r="2"/>`).join('')}
    <rect class="cvd-chuck" x="200" y="300" width="220" height="26" rx="4"/>
    ${cvdWafer(220, 294, 180, film)}
    ${extra}
    ${cvdPump(530, 350)}
    ${cvdGauge(20, 180, p, 'M116 206H130')}
    ${cvdBox(36, 380, 140, 'Heater', heater)}<path class="heat-wire" d="M176 400h60v-74" stroke="#ffcd9d"/>
    ${cvdNote(inlet, 440, 182, 'M452 172l-20-12', 'start')}
    <text class="chamber-label minor" x="310" y="366" text-anchor="middle">${title}</text>`;
}

function cvdDrawLpcvdCold(s, r, film, recipe) {
  return cvdDrawColdChamber(s, r, film, { title: 'Cold-wall chamber', heater: `${cvdFmt(s.T)} °C wafer`, feeds: cvdFeedMarkup(s, recipe, 'cold') });
}

function cvdDrawPecvd(s, r, film, recipe) {
  const glow = Math.min(1, s.power / 120);
  const lf = s.recipe === 'pecvdTiC';
  const extra = `<rect x="196" y="170" width="228" height="118" fill="url(#cvd-plasma)" opacity="${(.25 + .75 * glow).toFixed(2)}" class="cvd-plasma"/>
    <path class="voltage-wire" d="M430 149H520V92"/>
    ${cvdBox(470, 50, 140, lf ? 'LF supply' : 'RF + matching', `${cvdFmt(s.power)} W · ${lf ? '60 Hz' : '13.56 MHz'}`, 'rf')}
    <path class="ground-wire" d="M200 326v20"/><text class="chamber-label minor" x="160" y="352">Grounded</text>
    ${cvdNote('Plasma', 228, 232)}
    ${cvdNote('18 mm gap', 440, 230, 'M438 226l-14-50')}`;
  return cvdDrawColdChamber(s, r, film, { title: 'Parallel-plate PECVD', heater: `${cvdFmt(s.T)} °C electrode`, extra, inlet: 'Powered showerhead', feeds: cvdFeedMarkup(s, recipe, 'pecvd') });
}

function cvdDrawHwcvd(s, r, film, recipe) {
  const glow = Math.max(0, Math.min(1, (s.Tw - 1300) / 800));
  const y = 300 - s.d * 1.6;
  const filaments = [230, 280, 330, 380].map((x) => `<circle cx="${x}" cy="${y.toFixed(1)}" r="${(14 * glow + 4).toFixed(1)}" fill="url(#cvd-glow)" opacity="${(.3 + .7 * glow).toFixed(2)}"/><circle class="cvd-filament" cx="${x}" cy="${y.toFixed(1)}" r="3.2"/>`).join('');
  return `${cvdDefs}${cvdFeedMarkup(s, recipe, 'hwcvd')}
    <rect class="cvd-chamber" x="130" y="80" width="360" height="300" rx="22"/>
    <rect class="cvd-chuck" x="200" y="110" width="220" height="24" rx="4"/>
    <rect class="cvd-wafer" x="220" y="134" width="180" height="6" rx="1.5"/><rect x="220" y="140" width="180" height="3.5" fill="${film}"/>
    ${filaments}
    <rect class="cvd-showerhead" x="190" y="330" width="240" height="16" rx="3"/>
    ${cvdPump(537, 230)}
    ${cvdGauge(20, 300, s.p, 'M116 326H130')}
    ${cvdBox(36, 210, 140, `${s.wire} filaments`, `${cvdFmt(s.Tw)} °C`, 'glow')}<path class="heat-wire" d="M176 230h40v${(y - 230).toFixed(0)}h10" stroke="#ffcd9d"/>
    ${cvdBox(36, 90, 140, 'Substrate heater', `${cvdFmt(s.T)} °C`)}<path class="heat-wire" d="M176 110h24" stroke="#ffcd9d"/>
    ${cvdNote(`d = ${cvdFmt(s.d)} mm`, 440, (y + 138) / 2 + 4, `M436 ${(y + 136) / 2}`)}
    <path class="cvd-dimension" d="M432 143V${(y - 4).toFixed(0)}"/>
    ${cvdNote('Gas showerhead', 440, 342)}
    <text class="chamber-label minor" x="310" y="98" text-anchor="middle">Hot-wire chamber</text>`;
}

function cvdDrawPhoto(s, r, film, recipe) {
  const on = s.lamp / 100;
  return `${cvdDefs}${cvdFeedMarkup(s, recipe, 'photo')}
    <rect class="cvd-chamber" x="130" y="100" width="360" height="280" rx="22"/>
    <rect class="cvd-lamp" x="200" y="64" width="220" height="22" rx="11" opacity="${(.35 + .65 * on).toFixed(2)}"/>
    <rect class="cvd-window" x="200" y="104" width="220" height="10" rx="2"/>
    <rect x="200" y="114" width="220" height="180" fill="url(#cvd-uv)" opacity="${on.toFixed(2)}"/>
    ${cvdNote('Low-pressure Hg lamp · 253.7 nm', 310, 56, '', 'middle')}
    ${cvdNote('Quartz window', 430, 112)}
    <g class="cvd-hg"><rect x="40" y="150" width="54" height="34" rx="6"/><text x="67" y="172" text-anchor="middle">Hg</text></g>
    <path class="cvd-line" d="M94 167H130"/>
    ${cvdNote('Hg reservoir', 40, 205)}
    <rect class="cvd-chuck" x="200" y="300" width="220" height="26" rx="4"/>
    ${cvdWafer(220, 294, 180, film)}
    ${cvdPump(530, 350)}
    ${cvdGauge(506, 170, s.p, 'M506 196H490')}
    ${cvdBox(36, 390, 140, 'Heater', `${cvdFmt(s.T)} °C`)}<path class="heat-wire" d="M176 410h60v-84" stroke="#ffcd9d"/>
    <text class="chamber-label minor" x="310" y="138" text-anchor="middle">Photo-CVD chamber</text>`;
}

// Xe₂* excimer lamp in its own chamber above a MgF₂ window (after Bergonzo and Boyd).
function cvdDrawExcimer(s, r, film, recipe, anim) {
  const { windowY, wafer, ring, purge } = cvdXe(s);
  const e = r.excimer ?? { transmitted: 1, window: 1 };
  const on = Math.min(1, s.lamp / 40) * e.window;
  const zig = Array.from({ length: 13 }, (_, i) => `${208 + i * 17} ${i % 2 ? 100 : 82}`).join('L');
  const uvTop = windowY + 8;
  const deposit = recipe.method === 'excimer' && s.recipe === 'excimerSiN' && !s.purge ? 1 - e.window : 0;
  const shade = s.recipe === 'excimerSiO2' && s.shade;
  const ringMarkup = (y, cls) => `<g class="${cls}"><ellipse class="cvd-ring" cx="310" cy="${y}" rx="112" ry="6"/>
    ${Array.from({ length: 11 }, (_, i) => `<circle class="cvd-ring-hole" cx="${210 + i * 20}" cy="${y + 4}" r="1.8"/>`).join('')}</g>`;
  return `${cvdDefs}
    <defs><linearGradient id="cvd-vuv" x2="0" y2="1"><stop stop-color="#a77bff" stop-opacity="${(0.55 * on).toFixed(2)}"/><stop offset="1" stop-color="#a77bff" stop-opacity="${(0.55 * on * e.transmitted).toFixed(2)}"/></linearGradient></defs>
    ${cvdFeedMarkup(s, recipe, 'excimer')}
    <path class="cvd-chamber" d="M170 ${windowY}V44H450V${windowY}"/>
    <rect class="cvd-chamber" x="130" y="${windowY}" width="360" height="${395 - windowY}" rx="16"/>
    <path class="cvd-line" d="M430 44V14"/><path class="cvd-vuv-arrow" d="M430 22l-5 7M430 22l5 7" stroke="#91b6d2"/>
    ${cvdNote('To pumps', 438, 20)}
    <rect class="cvd-xe-lamp" x="200" y="76" width="220" height="30" rx="15" opacity="${(0.35 + 0.65 * on).toFixed(2)}"/>
    <path class="cvd-xe-electrode" d="M${zig}"/>
    <path class="cvd-water" d="M150 84H200M150 98H200M420 84H470M420 98H470"/>
    ${cvdBox(8, 8, 150, 'Lamp RF/HV supply', `${cvdFmt(s.lamp)} mW/cm²`, 'rf')}<path class="voltage-wire" d="M158 28H186V91H200"/>
    ${cvdNote('Xe₂* excimer lamp', 310, 68, '', 'middle')}
    ${cvdNote('Water cooling', 474, 76)}
    ${[230, 270, 350, 390].map((x) => `<path class="cvd-vuv-arrow" d="M${x} 112V${windowY - 8}m-5-7 5 7 5-7" opacity="${on.toFixed(2)}"/>`).join('')}
    <text class="chamber-label minor" x="310" y="134" text-anchor="middle" fill="#cdb8ff" opacity="${(0.4 + 0.6 * on).toFixed(2)}">172 nm VUV</text>
    <rect class="cvd-mgf2" x="186" y="${windowY - 4}" width="248" height="8" rx="2"/>
    ${deposit > 0.01 ? `<rect class="cvd-window-deposit" x="190" y="${windowY + 4}" width="240" height="3" opacity="${(0.15 + 0.85 * deposit).toFixed(2)}"/>` : ''}
    ${cvdNote('MgF₂ window', 126, windowY + 4, '', 'end')}
    <rect x="196" y="${uvTop}" width="228" height="${wafer - uvTop - 4}" fill="url(#cvd-vuv)"/>
    ${s.purge ? `${ringMarkup(purge, 'cvd-purge-ring')}<path class="cvd-line" d="M600 ${purge}H422"/>${cvdNote('Ar window purge', 604, purge - 8, '', 'end')}` : ''}
    ${ringMarkup(ring, 'cvd-gas-ring')}
    <rect class="cvd-chuck" x="210" y="${wafer + 6}" width="200" height="20" rx="4" fill="#7a4b2a"/>
    ${cvdWafer(225, wafer, 170, film)}
    ${shade ? `<rect class="cvd-uv-mask" x="222" y="${wafer - 12}" width="88" height="4" rx="1"/><rect x="222" y="${wafer - 8}" width="88" height="5" fill="#14253d" opacity=".75"/>${cvdNote('UV mask', 214, wafer - 14, '', 'end')}` : ''}
    <path class="cvd-line" d="M310 ${wafer + 26}V395"/>
    <path class="cvd-lift" d="M330 ${wafer + 34}v16m-4-12 4-4 4 4m-8 ${8} 4 4 4-4"/>
    <path class="cvd-dimension" d="M446 ${windowY + 4}V${wafer}"/>
    ${cvdNote(`d = ${cvdFmt(s.d)} mm`, 452, (windowY + wafer) / 2 + 4)}
    ${cvdGauge(506, 250, s.p, 'M506 276H490')}
    ${cvdPump(455, 422, 'To pumps')}
    ${cvdBox(36, 408, 150, 'Heater', `${cvdFmt(s.T)} °C`)}<path class="heat-wire" d="M186 428H236V${wafer + 26}" stroke="#ffcd9d"/>
    ${cvdNote(s.recipe === 'excimerSiO2' ? 'SiH₄, O₂ and Ar' : 'SiH₄ and NH₃', 160, ring - 8, '', 'end')}
    ${cvdNote(s.substrate === 'si' ? 'Si substrate' : s.substrate === 'glass' ? 'Glass substrate' : 'Polycarbonate', 414, wafer + 22)}`;
}

function cvdDrawBubbler(s, r, film, recipe, anim) {
  const warm = s.line > s.bubblerT;
  return `${cvdDefs}${cvdFeedMarkup(s, recipe, 'bubbler')}
    <rect class="cvd-bath" x="70" y="150" width="96" height="130" rx="10"/>
    <rect class="cvd-bubbler" x="92" y="160" width="52" height="100" rx="12"/>
    <rect class="cvd-liquid" x="94" y="205" width="48" height="53" rx="10"/>
    <path class="cvd-line" d="M110 180V248"/>
    ${anim ? Array.from({ length: 5 }, (_, i) => `<circle class="cvd-bubble" cx="${110 + (i % 2) * 4}" r="3"><animate attributeName="cy" values="250;206" dur="1.2s" begin="${-0.24 * i}s" repeatCount="indefinite"/></circle>`).join('') : ''}
    ${cvdNote('via bubbler', 52, 128, '', 'middle')}
    ${cvdNote(`TMGa bath · ${cvdFmt(s.bubblerT)} °C`, 118, 300, '', 'middle')}
    ${cvdNote(`Bubbler at ${cvdFmt(s.bubblerP)} mbar`, 118, 316, '', 'middle')}
    ${cvdNote(`Line ${cvdFmt(s.line)} °C${warm ? '' : ' · too cold'}`, 150, 106)}
    <rect class="cvd-tube" x="220" y="230" width="380" height="120" rx="16"/>
    <rect class="cvd-susceptor" x="330" y="300" width="160" height="20" rx="3"/>
    ${cvdWafer(360, 294, 100, film)}
    ${cvdBoundaryLayer(330, 490, 291, 22, false)}
    ${cvdGauge(512, 128, s.p, 'M560 180V230')}
    ${cvdBox(400, 380, 160, 'RF susceptor', `${cvdFmt(s.T)} °C`)}<path class="heat-wire" d="M410 380V322" stroke="#ffcd9d"/>
    ${cvdNote('Horizontal cold-wall reactor', 430, 248, '', 'middle')}`;
}

function cvdDrawDli(s, r, film, recipe, anim) {
  return `${cvdDefs}${cvdFeedMarkup(s, recipe, 'dli')}
    <g class="cvd-tank"><rect x="40" y="70" width="70" height="90" rx="10"/><rect class="cvd-liquid" x="44" y="110" width="62" height="46" rx="8"/></g>
    ${cvdNote('BBC in toluene', 75, 182, '', 'middle')}${cvdNote('N₂ pressurised', 75, 60, '', 'middle')}
    <path class="cvd-line" d="M110 130H170"/>
    <g class="cvd-mfc"><rect x="170" y="118" width="40" height="24" rx="4"/><text x="190" y="134" text-anchor="middle">LFM</text></g>
    <path class="cvd-line" d="M210 130H244V180"/>
    <g class="cvd-injector"><rect x="236" y="180" width="28" height="30" rx="4"/></g>
    ${cvdNote(`Injector · ${cvdFmt(s.freq)} Hz, ${cvdFmt(s.open, 1)} ms`, 284, 204)}
    <rect class="cvd-vaporiser" x="200" y="214" width="100" height="70" rx="8"/>
    ${anim ? Array.from({ length: 6 }, (_, i) => `<circle class="cvd-droplet" cx="${236 + i * 6}" r="2.4"><animate attributeName="cy" values="216;270" dur="0.8s" begin="${-0.13 * i}s" repeatCount="indefinite"/></circle>`).join('') : ''}
    ${cvdNote(`Vaporiser ${cvdFmt(s.vaporiser)} °C`, 196, 302, '', 'end')}
    ${[0, 1, 2].map((i) => `<rect class="cvd-heater" x="${300 + i * 92}" y="296" width="88" height="14" rx="4"/><rect class="cvd-heater" x="${300 + i * 92}" y="378" width="88" height="14" rx="4"/>`).join('')}
    <rect class="cvd-tube" x="296" y="312" width="284" height="62" rx="12"/>
    <rect x="300" y="352" width="276" height="5" fill="${film}"/>
    ${cvdPump(590, 420)}
    ${cvdGauge(480, 214, s.p, 'M528 266V312')}
    ${cvdBox(330, 404, 170, 'Hot-wall furnace', `${cvdFmt(s.T)} °C`)}`;
}

function cvdDrawAacvd(s, r, film, recipe, anim) {
  return `${cvdDefs}${cvdFeedMarkup(s, recipe, 'aacvd')}
    <path class="cvd-flask" d="M100 190h60v20l18 70H82l18-70Z"/>
    <path class="cvd-liquid-shape" d="M88 258h84l6 22H82Z"/>
    <rect class="cvd-piezo" x="84" y="282" width="92" height="14" rx="3"/>
    ${cvdNote(`Nebuliser ${s.freq} MHz`, 130, 316, '', 'middle')}
    ${cvdNote(`Droplets ≈ ${r.droplet.toFixed(1)} µm`, 130, 332, '', 'middle')}
    ${anim ? Array.from({ length: 8 }, (_, i) => `<circle class="cvd-droplet" cx="${112 + (i % 4) * 10}" r="2"><animate attributeName="cy" values="254;214" dur="1.4s" begin="${-0.17 * i}s" repeatCount="indefinite"/></circle>`).join('') : ''}
    <rect class="cvd-chamber" x="220" y="230" width="360" height="130" rx="14"/>
    <rect class="cvd-topplate" x="290" y="262" width="230" height="8" rx="2"/>
    ${cvdNote('Top plate 8 mm above', 405, 254, '', 'middle')}
    <rect class="cvd-chuck" x="280" y="304" width="250" height="30" rx="4"/>
    <rect class="cvd-glass" x="300" y="292" width="210" height="10" rx="1.5"/><rect x="300" y="289" width="210" height="3.5" fill="${film}"/>
    ${cvdGauge(470, 140, 1013, 'M518 192V230')}
    ${cvdBox(400, 384, 170, 'Carbon block heater', `${cvdFmt(s.T)} °C`)}<path class="heat-wire" d="M410 384v-50" stroke="#ffcd9d"/>
    ${cvdNote('Exhaust', 606, 320, '', 'end')}
    <text class="chamber-label minor" x="405" y="350" text-anchor="middle">Cold-wall reactor</text>`;
}

function cvdDrawAld(s, r, film, recipe, anim, phase) {
  const open = (p) => phase === p ? 'open' : '';
  const extra = `<g class="cvd-valve ${open('A')}"><rect x="231" y="52" width="26" height="20" rx="3"/></g>
    <g class="cvd-valve ${open('B')}"><rect x="363" y="52" width="26" height="20" rx="3"/></g>
    <g class="cvd-valve ${open('P1') || open('P2')}"><rect x="297" y="22" width="26" height="20" rx="3"/></g>
    <text class="chamber-label minor" x="226" y="66" text-anchor="end">${recipe.precursor}</text>
    <text class="chamber-label minor" x="394" y="66">${recipe.second ?? 'H₂O'}</text>
    <text class="chamber-label minor" x="330" y="36">N₂ purge</text>
    ${cvdNote(phase ? { A: `${recipe.precursor} pulse`, P1: 'N₂ purge', B: `${recipe.second ?? 'H₂O'} pulse`, P2: 'N₂ purge' }[phase] : 'Valves closed', 470, 210, '', 'middle', phase ? 'Cycle slowed down' : '')}`;
  const feeds = cvdPipes(cvdFeeds(s, recipe, 'ald').pipes);
  return cvdDrawColdChamber(s, r, film, { title: 'ALD chamber', heater: `${cvdFmt(s.T)} °C chuck`, extra, inlet: 'Gas distribution', feeds, p: 1 });
}

// fed: seconds since the gas feed was opened (Infinity: lines already full, 0: empty).
export function cvdChamberMarkup(settings, rates, filmColour, { animate = false, phase = null, t = 1.7, fed = Infinity } = {}) {
  const recipe = rates.recipe;
  const draw = {
    apcvd: cvdDrawApcvd, pecvd: cvdDrawPecvd, hwcvd: cvdDrawHwcvd, photo: cvdDrawPhoto, excimer: cvdDrawExcimer, bubbler: cvdDrawBubbler,
    dli: cvdDrawDli, aacvd: cvdDrawAacvd, ald: cvdDrawAld,
    lpcvd: settings.reactor === 'cold' ? cvdDrawLpcvdCold : cvdDrawLpcvdHot,
  }[recipe.method];
  return `<svg viewBox="0 0 620 465" role="img" aria-label="Schematic ${recipe.method} reactor with the gas molecules">${draw(settings, rates, filmColour, recipe, animate, phase)}
    <defs>${cvdMoleculeGradients}</defs><g id="cvd-molecules" class="cvd-molecules" aria-hidden="true">${cvdMoleculesMarkup(settings, rates, t, recipe.method, fed)}</g></svg>`;
}

// --- Molecules ----------------------------------------------------------------
// Reagents (as supplied or activated), carrier gas and by-products move through
// the feed lines and the reactor. Positions follow from the time t (s), so every
// frame can be drawn afresh. Molecules are 3D ball models (approximate bond
// geometry, CPK colours) that tumble as they move; sizes and speeds are schematic.

const CVD_ATOM = {
  H: ['#eef2f7', 1.9], C: ['#9aa3ad', 2.9], N: ['#5b84ff', 2.8], O: ['#ff5a4f', 2.8], F: ['#a6e86b', 2.6], Cl: ['#46d66a', 3.3],
  Si: ['#e8c39e', 3.7], Al: ['#d4b8b8', 3.6], Ga: ['#d29a9a', 3.7], As: ['#c08ae6', 3.6], Ti: ['#c4c9cf', 3.9], Hf: ['#59c8ff', 4.3],
  Zn: ['#9da2d6', 3.7], W: ['#3a9ee8', 4.3], Sn: ['#9fb3b3', 4.2], Cr: ['#a9b8e0', 3.9], Ar: ['#80d1e3', 3.4],
};
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  norm: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
};
const CVD_TET = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v3.norm);
const cvdPerp = (u) => v3.norm(v3.cross(u, Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
const cvdBond = (el, d) => d * (el === 'H' ? 1 : 1.25);
// Tetrahedral centre (SiH₄, CH₄, TiCl₄ …) and trigonal pyramid (NH₃, AsH₃ …).
const cvdTet = (centre, ligands, d) => [[centre, 0, 0, 0], ...ligands.map((el, i) => [el, ...v3.mul(CVD_TET[i], cvdBond(el, d))])];
function cvdPyramid(centre, ligands, d, flat = .33) {
  const r = Math.sqrt(1 - flat * flat);
  return [[centre, 0, 0, 0], ...ligands.map((el, i) => {
    const a = 2 * Math.PI * i / 3, L = cvdBond(el, d);
    return [el, L * r * Math.cos(a), L * flat, L * r * Math.sin(a)];
  })];
}
function cvdMethylH(p, u) {
  const v = cvdPerp(u), w = v3.cross(u, v);
  return [0, 1, 2].map((k) => {
    const phi = 2 * Math.PI * k / 3;
    return ['H', ...v3.add(p, v3.mul(v3.add(v3.mul(u, .334), v3.add(v3.mul(v, .943 * Math.cos(phi)), v3.mul(w, .943 * Math.sin(phi)))), 2.9))];
  });
}
const cvdMethyl = (p, u) => [['C', ...p], ...cvdMethylH(p, u)];
const cvdMetalMethyls = (metal) => [[metal, 0, 0, 0], ...[0, 120, 240].flatMap((a) => {
  const u = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180), 0];
  return cvdMethyl(v3.mul(u, 5.8), u);
})];
function cvdAmide(metal) {
  return [[metal, 0, 0, 0], ...CVD_TET.flatMap((u) => {
    const n = v3.mul(u, 6), v = cvdPerp(u);
    return [['N', ...n], ...[1, -1].map((sgn) => ['C', ...v3.add(n, v3.add(v3.mul(u, 1.9), v3.mul(v, 3.4 * sgn)))])];
  })];
}
const cvdRing = (r, plane = 'xy', offset = 0) => Array.from({ length: 6 }, (_, i) => {
  const a = Math.cos(i * Math.PI / 3) * r, b = Math.sin(i * Math.PI / 3) * r;
  return ['C', ...(plane === 'xy' ? [a, b, offset] : [a, offset, b])];
});

// Atom positions [element, x, y, z]; hydrogens are left out of the larger
// organic ligands (TDMA-, ethyl, ethoxy, butyl groups) to keep them legible.
const CVD_MOLECULES = {
  H2: [['H', -1.9, 0, 0], ['H', 1.9, 0, 0]], N2: [['N', -2.3, 0, 0], ['N', 2.3, 0, 0]], O2: [['O', -2.3, 0, 0], ['O', 2.3, 0, 0]],
  H: [['H', 0, 0, 0]], O: [['O', 0, 0, 0]], Si: [['Si', 0, 0, 0]], Ar: [['Ar', 0, 0, 0]],
  HCl: [['Cl', 1.2, 0, 0], ['H', -3.4, 0, 0]], HF: [['F', 1, 0, 0], ['H', -2.9, 0, 0]],
  H2O: [['O', 0, -.8, 0], ['H', -3.3, 2.1, 0], ['H', 3.3, 2.1, 0]],
  NH3: cvdPyramid('N', ['H', 'H', 'H'], 4.2), NH2: [['N', 0, 0, 0], ['H', -3.6, 2.4, 0], ['H', 3.6, 2.4, 0]],
  SiH4: cvdTet('Si', ['H', 'H', 'H', 'H'], 5), SiH3: cvdPyramid('Si', ['H', 'H', 'H'], 5, .2), SiH2Cl2: cvdTet('Si', ['H', 'Cl', 'H', 'Cl'], 5),
  CH4: cvdTet('C', ['H', 'H', 'H', 'H'], 4.2),
  C2H4: [['C', -2.4, 0, 0], ['C', 2.4, 0, 0], ['H', -5, -3.6, 0], ['H', -5, 3.6, 0], ['H', 5, -3.6, 0], ['H', 5, 3.6, 0]],
  C2H6: [['C', -2.7, 0, 0], ['C', 2.7, 0, 0], ...cvdMethylH([-2.7, 0, 0], [-1, 0, 0]), ...cvdMethylH([2.7, 0, 0], [1, 0, 0])],
  N2O: [['N', -4.6, 0, 0], ['N', -.2, 0, 0], ['O', 4.4, 0, 0]],
  AsH3: cvdPyramid('As', ['H', 'H', 'H'], 5, .38), TiCl4: cvdTet('Ti', ['Cl', 'Cl', 'Cl', 'Cl'], 5.6), TiCl3: cvdPyramid('Ti', ['Cl', 'Cl', 'Cl'], 5.6, .15),
  WF6: [['W', 0, 0, 0], ...[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((u) => ['F', ...v3.mul(u, 6.6)])],
  TMA: cvdMetalMethyls('Al'), TMGa: cvdMetalMethyls('Ga'), TDMAHf: cvdAmide('Hf'), TDMAT: cvdAmide('Ti'),
  HNMe2: [['N', 0, 0, 0], ...cvdMethyl([-4.2, 1.6, 1.4], v3.norm([-4.2, 1.6, 1.4])), ...cvdMethyl([4.2, 1.6, 1.4], v3.norm([4.2, 1.6, 1.4])), ['H', 0, 1.2, -3.4]],
  DEZ: [['Zn', 0, 0, 0], ['C', -5.4, .8, 0], ['C', -8.6, -1.6, 1.4], ['C', 5.4, -.8, 0], ['C', 8.6, 1.6, -1.4]],
  TEOS: [['Si', 0, 0, 0], ...CVD_TET.flatMap((u) => {
    const o = v3.mul(u, 4.6), v = cvdPerp(u);
    const c1 = v3.add(o, v3.mul(v3.norm(v3.add(u, v)), 3.4)), c2 = v3.add(c1, v3.mul(v3.norm(v3.add(u, v3.mul(v, -.6))), 3.2));
    return [['O', ...o], ['C', ...c1], ['C', ...c2]];
  })],
  BBC: [['Cr', 0, 0, 0], ...cvdRing(4.4, 'xz', -3.4), ...cvdRing(4.4, 'xz', 3.4)],
  C6H6: [...cvdRing(4.4), ...Array.from({ length: 6 }, (_, i) => ['H', 7.6 * Math.cos(i * Math.PI / 3), 7.6 * Math.sin(i * Math.PI / 3), 0])],
  MBTC: [['Sn', 0, 0, 0], ...CVD_TET.slice(0, 3).map((u) => ['Cl', ...v3.mul(u, 6.2)]),
    ...[0, 1, 2, 3].map((k) => { const u = CVD_TET[3], v = cvdPerp(u); return ['C', ...v3.add(v3.mul(u, 5.4 + 2.6 * k), v3.mul(v, k % 2 ? 1.6 : -.4))]; })],
};
// Activated species and the molecule they come from.
const CVD_ACTIVATED_FROM = { SiH3: 'SiH4', NH2: 'NH3', O: ['N2O', 'O2'], Si: 'SiH4', H: 'H2', TiCl3: 'TiCl4' };
const CVD_RADICALS = new Set(['SiH3', 'NH2', 'O', 'Si', 'H', 'TiCl3']);
// Every molecule is scaled to fit the bore of the feed pipes.
const CVD_MOLECULE_SCALE = Object.fromEntries(Object.entries(CVD_MOLECULES).map(([id, atoms]) => {
  const extent = Math.max(...atoms.map(([el, x, y, z]) => Math.hypot(x, y, z) + CVD_ATOM[el][1]));
  return [id, Math.min(1.2, 7.2 / extent)];
}));

// Rotate by a about the vertical axis and b about the horizontal axis, with a
// little perspective; atoms are drawn back to front.
function cvdProject(id, a, b, scale) {
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  return (CVD_MOLECULES[id] ?? CVD_MOLECULES.N2).map(([el, x, y, z]) => {
    const x1 = ca * x + sa * z, z1 = -sa * x + ca * z;
    const y2 = cb * y - sb * z1, z2 = sb * y + cb * z1;
    const depth = 1 + z2 / 60;
    return { el, x: x1 * scale * depth, y: y2 * scale * depth, z: z2, r: CVD_ATOM[el][1] * scale * depth };
  }).sort((p, q) => p.z - q.z);
}
function cvdMoleculeAtoms(id, x, y, a, b, scale, opacity = 1) {
  const atoms = cvdProject(id, a, b, scale * (CVD_MOLECULE_SCALE[id] ?? 1));
  const halo = CVD_RADICALS.has(id)
    ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(Math.max(...atoms.map((p) => Math.hypot(p.x, p.y) + p.r)) + 3.5).toFixed(1)}" fill="url(#cvd-radical)"/>` : '';
  return `<g class="cvd-molecule"${opacity < 1 ? ` opacity="${opacity.toFixed(2)}"` : ''}>${halo}${atoms.map((p) =>
    `<circle cx="${(x + p.x).toFixed(1)}" cy="${(y + p.y).toFixed(1)}" r="${p.r.toFixed(2)}" fill="url(#cvd-atom-${p.el})"/>`).join('')}</g>`;
}
const cvdShade = (hex, k) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `#${c.map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0')).join('')}`;
};
// Shaded spheres, one gradient per element.
export const cvdMoleculeGradients = `<radialGradient id="cvd-radical"><stop offset="0" stop-color="#fff3a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
  ${Object.entries(CVD_ATOM).map(([el, [hex]]) => `<radialGradient id="cvd-atom-${el}" cx=".36" cy=".32" r=".72"><stop offset="0" stop-color="${cvdShade(hex, .6)}"/><stop offset=".5" stop-color="${hex}"/><stop offset="1" stop-color="${cvdShade(hex, -.5)}"/></radialGradient>`).join('')}`;

export function cvdMoleculeGlyph(id) {
  return cvdMoleculeAtoms(id, 0, 0, .55, .45, 1.3);
}

// Roles in the legend, in the order they appear.
export function cvdMoleculeLegend(recipe) {
  const s = recipe.species ?? {};
  const roles = [['pre', 'precursor'], ['co', 'co-reactant'], ['carrier', s.carrierRole ?? 'carrier gas'], ['act', 'activated'], ['act2', 'activated'], ['by', 'by-product'], ['by2', 'by-product']];
  const seen = new Set();
  return roles.filter(([key]) => s[key] && !seen.has(s[key]) && seen.add(s[key])).map(([key, role]) =>
    `<span class="cvd-mol-key"><svg viewBox="-13 -13 26 26" aria-hidden="true"><defs>${cvdMoleculeGradients}</defs>${cvdMoleculeGlyph(s[key])}</svg>${CVD_SPECIES_NAMES[s[key]] ?? s[key]}<small>${role}</small></span>`).join('');
}

const cvdRand = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const cvdLerp = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
function cvdAlong(points, q) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let left = Math.max(0, Math.min(1, q)) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) return cvdLerp(points[i], points[i + 1], lengths[i] ? Math.min(1, left / lengths[i]) : 1);
    left -= lengths[i];
  }
  return points[0];
}
// Fraction of a path's length reached at a given waypoint.
function cvdWaypointFraction(points, index) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  return total ? lengths.slice(0, index).reduce((a, b) => a + b, 0) / total : 0;
}


// Where molecules meet the growing film and leave, per reactor. The feed line
// (cvdFeeds) brings them to the inlet; in(i, site, role) continues inside the
// reactor towards the edge of the boundary layer; surface(i) is the adsorption
// site; out(p, i) leads to the exhaust; carrier(i) is the carrier gas route
// inside the reactor. act is the waypoint of in() where activation happens.
function cvdMoleculeGeometry(s, method) {
  const r = cvdRand;
  const coldOut = (p) => [p, [p[0] + (p[0] > 310 ? 25 : -20), 268], [462, 288], [478, 350], [530, 350]];
  const hole = (i) => 200 + 22 * Math.floor(r(i, 2) * 11);
  switch (method) {
    case 'apcvd': return {
      surface: (i) => [176 + 258 * r(i, 1), 290], approach: 22,
      in: (i, [x]) => [[Math.max(112, x - 80), 252 + 10 * r(i, 3)]],
      out: (p, i) => [p, [p[0] + 40, 262 - 14 * r(i, 4)], [520, 250], [606, 250]],
      carrier: (i) => [[300, 222 + 60 * r(i, 2)], [520, 250], [606, 250]] };
    case 'lpcvd': {
      if (s.reactor === 'cold') return cvdMoleculeGeometry(s, 'cold');
      const n = Math.round(Math.min(40, s.wafers / 3.5));
      return {
        surface: (i) => { const k = Math.floor(r(i, 1) * n); const x = 150 + k * (320 / Math.max(1, n - 1)); const side = r(i, 2) < .5 && k > 0 ? -1 : 1;
          return [x + (side > 0 ? 3.5 : -1.2), 236 + 88 * r(i, 3), side]; },
        approach: 9, horizontal: true,
        in: (i) => [[122, 236 + 40 * r(i, 4)]],
        out: (p, i) => [p, [p[0] + 6, p[1] + (r(i, 5) - .5) * 20], [506, 280], [585, 280], [585, 290]],
        carrier: (i) => [[124, 230 + 100 * r(i, 1)], [500, 230 + 100 * r(i, 2)], [585, 280], [585, 290]] };
    }
    case 'cold': case 'pecvd': case 'ald': return {
      surface: (i) => [224 + 172 * r(i, 1), 290], approach: 24, act: method === 'pecvd' ? 0 : null,
      in: (i) => [[hole(i), 163]],
      out: (p) => coldOut(p),
      carrier: (i) => [[hole(i), 163], [hole(i) + (r(i, 3) - .5) * 50, 272], [462, 288], [478, 350], [530, 350]] };
    case 'hwcvd': {
      const yf = 300 - s.d * 1.6;
      return {
        surface: (i) => [224 + 172 * r(i, 1), 145], approach: -24, act: 1,
        in: (i, [x]) => [[hole(i), 328], [(hole(i) + x) / 2 + (r(i, 3) - .5) * 30, yf]],
        out: (p, i) => [p, [p[0] + 10, 168 + 20 * r(i, 4)], [470, 214], [490, 230], [537, 230]],
        carrier: (i) => [[hole(i), 328], [hole(i) + (r(i, 3) - .5) * 40, yf], [hole(i), 190], [470, 214], [490, 230], [537, 230]] };
    }
    case 'photo': return {
      surface: (i) => [224 + 172 * r(i, 1), 290], approach: 24, act: 1,
      in: (i, [x], role) => { const y = role === 'co' ? 322 : 260; return [[150, y], [Math.max(205, x - 40), 250 + 10 * r(i, 3)]]; },
      out: (p) => coldOut(p),
      carrier: (i) => [[150, 322], [300, 250 + 30 * r(i, 1)], [478, 350], [530, 350]] };
    case 'excimer': {
      // O₂ or NH₃ rises into the light and is split; SiH₄ passes the light unchanged and meets the radicals near the wafer.
      const { wafer, ring, purge } = cvdXe(s);
      const out = (p, i) => [p, [p[0] + (p[0] > 310 ? 30 : -30), wafer + 2 - 6 * r(i, 4)], [440, 388], [455, 395], [455, 410]];
      return {
        surface: (i) => [230 + 160 * r(i, 1), wafer - 2], approach: 18, act: 1,
        in: (i, [x], role) => (role === 'co' ? [[200 + 220 * r(i, 3), ring - 2], [200 + 220 * r(i, 5), Math.max(purge + 10, ring - 40 - 30 * r(i, 6))]] : [[200 + 220 * r(i, 3), ring + 2]]),
        out,
        carrier: (i) => [[200 + 220 * r(i, 1), ring], [200 + 220 * r(i, 2), (ring + purge) / 2 + 10 * r(i, 3)], [440, 388], [455, 395], [455, 410]],
        streams: s.purge ? [{ id: 'Ar', n: 6, path: (i) => [[600, purge], [422, purge], [200 + 220 * r(i, 7), purge + 6], [140 + 20 * r(i, 8), purge + 40], [150, 380], [440, 388], [455, 410]] }] : [] };
    }
    case 'bubbler': return {
      surface: (i) => [362 + 96 * r(i, 1), 290], approach: 20,
      in: (i, [x]) => [[300, 262], [Math.max(306, x - 60), 260 + 10 * r(i, 3)]],
      out: (p, i) => [p, [p[0] + 30, 266], [598, 250 + 24 * r(i, 4)]],
      carrier: (i) => [[300, 262], [450, 240 + 60 * r(i, 1)], [598, 245 + 50 * r(i, 2)]] };
    case 'dli': return {
      surface: (i) => [306 + 262 * r(i, 1), 351], approach: 13,
      in: (i, [x]) => [[Math.max(304, x - 50), 334 + 4 * r(i, 3)]],
      out: (p, i) => [p, [p[0] + 20, 334], [576, 343], [590, 343], [590, 404]],
      carrier: (i) => [[420, 318 + 28 * r(i, 1)], [570, 322 + 28 * r(i, 2)], [590, 343], [590, 404]] };
    case 'aacvd': return {
      surface: (i) => [304 + 202 * r(i, 1), 288], approach: 10,
      in: (i, [x]) => [[250, 279], [Math.max(256, x - 50), 280]],
      out: (p, i) => [p, [p[0] + 25, 280], [570, 294], [606, 296]],
      carrier: (i) => [[250, 279], [400 + 100 * r(i, 1), 276 + 12 * r(i, 2)], [570, 294], [606, 296]] };
    default: return null;
  }
}

// ALD runs show one slowed-down cycle: precursor pulse, purge, co-reactant pulse, purge (2 s each).
export const CVD_ALD_DISPLAY_CYCLE = 8;
export function cvdAldDisplayPhase(t) {
  return ['A', 'P1', 'B', 'P2'][Math.floor(((t % CVD_ALD_DISPLAY_CYCLE) + CVD_ALD_DISPLAY_CYCLE) % CVD_ALD_DISPLAY_CYCLE / 2)];
}

// angle (degrees) turns the molecule about the vertical axis; the second axis
// turns at a different rate, so it tumbles in 3D.
function cvdMoleculeUse(id, [x, y], angle, scale = 1, opacity = 1, seed = 0) {
  const a = angle * Math.PI / 180;
  return cvdMoleculeAtoms(id, x, y, a, .63 * a + seed, scale, opacity);
}

const cvdActivated = (species, id) => Object.entries(CVD_ACTIVATED_FROM).find(([act, parent]) => [parent].flat().includes(id) && (species.act === act || species.act2 === act))?.[0];

// One reagent molecule at life fraction u: along the feed line, into the
// reactor, across the boundary layer, then it adsorbs and reacts (leaving a
// by-product) or drifts out.
function cvdReagentMarkup(geo, feed, species, i, role, u, t, reactFraction) {
  const id = species[role];
  const site = geo.surface(i);
  const [sx, sy] = site;
  const approach = geo.horizontal ? [sx + site[2] * geo.approach, sy] : [sx + (cvdRand(i, 6) - .5) * 20, sy - geo.approach];
  const route = feed.routes[role] ?? feed.routes.pre ?? [];
  const path = [...route, ...geo.in(i, site, role), approach];
  const activated = cvdActivated(species, id);
  const actAt = geo.act != null && activated ? cvdWaypointFraction(path, route.length + geo.act) : Infinity;
  const spin = 60 + 90 * cvdRand(i, 7), phase = 360 * cvdRand(i, 8), seed = 6 * cvdRand(i, 16);
  const use = (glyph, p, angle, scale, opacity) => cvdMoleculeUse(glyph, p, angle, scale, opacity, seed);
  const wobble = (amp, f = 1.3) => [amp * Math.sin(t * f * 2.1 + phase), amp * Math.cos(t * f * 1.7 + phase * .7)];
  const reacts = cvdRand(i, 9) < reactFraction;
  if (u < .58) {
    const q = u / .58;
    const [x, y] = cvdAlong(path, q), [wx, wy] = wobble(1);
    return use(q >= actAt ? activated : id, [x + wx, y + wy], t * spin + phase);
  }
  const glyph = activated && geo.act != null ? activated : id;
  if (u < .74) {
    // Diffusion across the boundary layer: a random walk towards the surface.
    const q = (u - .58) / .16;
    const [x, y] = cvdLerp(approach, [sx, sy], reacts ? q : .6 * Math.sin(Math.PI * q));
    const amp = 5 * (1 - q * .7);
    const jx = amp * Math.sin(t * 9.1 + phase) * Math.sin(t * 2.3 + i);
    const jy = amp * .6 * Math.cos(t * 7.7 + phase);
    return use(glyph, [x + jx, y + (geo.horizontal ? jx * .3 : jy)], t * spin * 1.8 + phase);
  }
  if (!reacts) {
    const q = (u - .74) / .26;
    const [x, y] = cvdAlong(geo.out(cvdLerp(approach, [sx, sy], .3), i), q), [wx, wy] = wobble(1.5);
    return use(glyph, [x + wx, y + wy], t * spin + phase, 1, q > .9 ? (1 - q) * 10 : 1);
  }
  let markup = '';
  if (u < .82) {
    const q = (u - .74) / .08;
    markup += use(glyph, [sx, sy - (geo.approach < 0 ? -2 : geo.horizontal ? 0 : 2)], phase, 1 - .45 * q, 1 - .8 * q);
  }
  const by = (species.by2 && i % 2) ? species.by2 : species.by;
  if (u >= .79 && by) {
    const q = (u - .79) / .21;
    const [x, y] = cvdAlong(geo.out([sx, sy], i), q), [wx, wy] = wobble(1.5, 1.6);
    markup += use(by, [x + wx * q, y + wy * q], t * spin + phase, 1, Math.min(1, q * 6) * (q > .9 ? (1 - q) * 10 : 1));
  }
  return markup;
}

// A molecule is drawn only once its trip started after the feed opened (age ≤ fed),
// so the lines fill from the inlet when a run starts.
export function cvdMoleculesMarkup(settings, rates, t, method, fed = Infinity) {
  if (!(fed > 0)) return '';
  const recipe = rates.recipe;
  const species = recipe.species;
  const geo = species && cvdMoleculeGeometry(settings, method);
  if (!geo) return '';
  const feed = cvdFeeds(settings, recipe, method);
  const carriers = [], reagents = [];
  const carrierId = species.carrier ?? (method === 'ald' ? 'N2' : null);
  if (carrierId) {
    const route = feed.routes.carrier ?? feed.routes.pre ?? [];
    const activated = cvdActivated(species, carrierId);
    const n = method === 'ald' ? 10 : 8;
    for (let i = 0; i < n; i++) {
      const period = 4.2 + cvdRand(i, 11);
      const q = ((t / period + cvdRand(i, 12)) % 1);
      if (q * period > fed) continue;
      const path = [...route, ...geo.carrier(i)];
      const actAt = geo.act != null && activated ? cvdWaypointFraction(path, route.length + geo.act) : Infinity;
      const [x, y] = cvdAlong(path, q);
      carriers.push(cvdMoleculeUse(q >= actAt ? activated : carrierId, [x + Math.sin(t * 2 + i), y + Math.cos(t * 1.7 + i)], t * 70 + 50 * i, 1, .8, i));
    }
  }
  for (const stream of geo.streams ?? []) {
    for (let i = 0; i < stream.n; i++) {
      const period = 5 + cvdRand(i, 17);
      const q = (t / period + cvdRand(i, 18)) % 1;
      if (q * period > fed) continue;
      const [x, y] = cvdAlong(stream.path(i), q);
      carriers.push(cvdMoleculeUse(stream.id, [x, y], t * 60 + 40 * i, 1, q > .92 ? (1 - q) * 12 : .85, i));
    }
  }
  if (method === 'ald') {
    // Each pulse sends one burst; half of it finds no free sites and is purged.
    const tc = ((t % CVD_ALD_DISPLAY_CYCLE) + CVD_ALD_DISPLAY_CYCLE) % CVD_ALD_DISPLAY_CYCLE;
    for (let i = 0; i < 24; i++) {
      const role = i < 12 ? 'pre' : 'co';
      const start = (role === 'pre' ? 0 : 4) + 1.4 * cvdRand(i, 13);
      const local = ((tc - start) % CVD_ALD_DISPLAY_CYCLE + CVD_ALD_DISPLAY_CYCLE) % CVD_ALD_DISPLAY_CYCLE;
      if (local < 3.6 && local <= fed) reagents.push(cvdReagentMarkup(geo, feed, species, i, role, local / 3.6, t, .5));
    }
  } else {
    for (let i = 0; i < 18; i++) {
      const role = species.co && i % 3 === 2 ? 'co' : 'pre';
      const period = 5 + 1.4 * cvdRand(i, 14);
      const u = (t / period + cvdRand(i, 15)) % 1;
      if (u * period <= fed) reagents.push(cvdReagentMarkup(geo, feed, species, i, role, u, t, .65));
    }
  }
  return carriers.join('') + reagents.join('');
}
