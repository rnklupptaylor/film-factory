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

function cvdMfc(x, y, label) {
  return `<g class="cvd-mfc"><rect x="${x - 17}" y="${y - 11}" width="34" height="22" rx="4"/><text x="${x}" y="${y + 4}" text-anchor="middle">MFC</text></g>
    <text class="chamber-label minor" x="${x}" y="${y - 17}" text-anchor="middle">${label}</text>`;
}

function cvdPump(x, y, label = 'To pump') {
  return `<g class="cvd-pump"><circle cx="${x}" cy="${y}" r="15"/><path d="M${x - 8} ${y + 5}l8-12 8 12"/></g>
    <text class="chamber-label minor" x="${x}" y="${y + 32}" text-anchor="middle">${label}</text>`;
}

// Gas path through a reactor (invisible); the molecules layer shows the gas.
export function cvdFlow(id, d) {
  return `<path id="${id}" class="cvd-flow-path" d="${d}"/>`;
}

// Mass-flow controllers for the gases of a recipe, in a row above an inlet.
const cvdGasLabel = (id) => CVD_SPECIES_NAMES[id] ?? id;
function cvdGases(recipe) {
  const s = recipe.species ?? {};
  return [s.pre, s.co, s.carrier].filter(Boolean);
}
function cvdMfcRow(recipe, cx, y) {
  const gases = cvdGases(recipe);
  const xs = gases.map((_, i) => cx + 80 * (i - (gases.length - 1) / 2));
  return gases.map((id, i) => cvdMfc(xs[i], y, cvdGasLabel(id))).join('')
    + (gases.length > 1 ? `<path class="cvd-line" d="M${xs[0]} ${y + 11}v9H${xs.at(-1)}v-9"/>` : '');
}

function cvdWafer(x, y, w, colour, label = true) {
  return `<rect class="cvd-wafer" x="${x}" y="${y}" width="${w}" height="6" rx="1.5"/>
    <rect x="${x}" y="${y - 3}" width="${w}" height="3.5" rx="1" fill="${colour}" class="cvd-film"/>
    ${label ? '' : ''}`;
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

export const cvdDefs = `<defs>
  <marker id="cvd-arrowhead" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#b6cbe2"/></marker>
  <radialGradient id="cvd-plasma"><stop offset="0" stop-color="#d8a4ff" stop-opacity=".75"/><stop offset="1" stop-color="#8f6bd9" stop-opacity=".08"/></radialGradient>
  <radialGradient id="cvd-glow"><stop offset="0" stop-color="#fff2b0"/><stop offset=".45" stop-color="#ffb24a" stop-opacity=".8"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>
  <linearGradient id="cvd-uv" x2="0" y2="1"><stop stop-color="#b9a4ff" stop-opacity=".55"/><stop offset="1" stop-color="#b9a4ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="cvd-hot" x2="0" y2="1"><stop stop-color="#ff9a4d" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a4d" stop-opacity=".05"/></linearGradient>
</defs>`;

export const cvdFmt = (x, d = 0) => Number(x.toFixed(d)).toString().replace('-', '−');

// --- Individual reactors ----------------------------------------------------

function cvdDrawApcvd(s, r, film, anim, recipe) {
  const tilt = s.tilt ? 9 : 0;
  const susceptor = `<g transform="rotate(${-tilt} 310 300)">
    <rect class="cvd-susceptor" x="170" y="300" width="280" height="22" rx="3"/>
    ${[200, 270, 340, 410].map((x) => cvdWafer(x - 28, 294, 56, film)).join('')}
    ${cvdBoundaryLayer(170, 450, 291, 34 * Math.min(1.6, Math.sqrt(10 / s.flow)), !s.tilt)}
  </g>`;
  return `${cvdDefs}
    <rect class="cvd-tube" x="96" y="205" width="430" height="150" rx="16"/>
    <path class="cvd-coil" d="${Array.from({ length: 9 }, (_, i) => `M${180 + i * 33} 362c-10 12 10 12 0 24`).join('')}"/>
    ${susceptor}
    ${cvdFlow('cvd-ap-flow', 'M40 250H560', 'precursor', 10, 3, anim)}
    ${cvdFlow('cvd-ap-flow2', 'M40 275H560', 'carrier', 10, 3.4, anim)}
    <path class="cvd-line" d="M30 238H96M526 238h64"/>
    ${cvdGases(recipe).map((id, i) => `${cvdMfc(46 + 56 * i, 150, cvdGasLabel(id))}<path class="cvd-line" d="M${46 + 56 * i} 161v77"/>`).join('')}
    ${cvdBox(430, 400, 150, 'RF induction', `${cvdFmt(s.T)} °C susceptor`)}
    <path class="heat-wire" d="M430 420H330v-34" stroke="#ffcd9d"/>
    ${cvdNote('Graphite susceptor', 170, 345, '', 'start')}
    ${cvdNote('Boundary layer δ', 150, 192, 'M226 196l40 58')}
    ${cvdNote('Exhaust to scrubber', 590, 228, '', 'end')}
    ${cvdNote(s.tilt ? 'Tilted susceptor keeps δ nearly constant' : 'δ grows downstream', 310, 438, '', 'middle')}
    ${cvdNote('Gas inlet', 30, 228)}
    <text class="chamber-label minor" x="310" y="226" text-anchor="middle">Quartz reactor · 1 atm</text>`;
}

function cvdDrawLpcvdHot(s, r, film, anim, recipe) {
  const n = Math.round(Math.min(40, s.wafers / 3.5));
  const zones = [s.T - s.ramp / 2, s.T, s.T + s.ramp / 2];
  const wafers = Array.from({ length: n }, (_, i) => {
    const x = 150 + i * (320 / Math.max(1, n - 1));
    return `<rect class="cvd-wafer-vert" x="${x.toFixed(1)}" y="228" width="3" height="104" rx="1"/><rect x="${(x - 1.2).toFixed(1)}" y="228" width="1.2" height="104" fill="${film}"/>`;
  }).join('');
  return `${cvdDefs}
    ${zones.map((T, i) => `<rect class="cvd-heater" x="${120 + i * 128}" y="178" width="124" height="22" rx="4"/><rect class="cvd-heater" x="${120 + i * 128}" y="360" width="124" height="22" rx="4"/>
      <text class="chamber-label minor" x="${182 + i * 128}" y="172" text-anchor="middle">Zone ${i + 1} · ${cvdFmt(T)} °C</text>`).join('')}
    <rect x="120" y="200" width="380" height="160" fill="url(#cvd-hot)"/>
    <rect class="cvd-tube" x="100" y="208" width="420" height="144" rx="18"/>
    <rect class="cvd-boat" x="140" y="332" width="340" height="9" rx="2"/>
    ${wafers}
    ${cvdFlow('cvd-lp-flow', 'M40 245H600', 'precursor', 12, 4, anim)}
    ${cvdFlow('cvd-lp-flow2', 'M40 315H600', 'second', 12, 4.4, anim && s.recipe === 'nitride')}
    <path class="cvd-line" d="M40 245H100M520 280h60"/>
    ${cvdGases(recipe).map((id, i) => `${cvdMfc(50 + 60 * i, 120, cvdGasLabel(id))}<path class="cvd-line" d="M${50 + 60 * i} 131v114${i ? 'H100' : ''}"/>`).join('')}
    ${cvdPump(585, 300)}
    ${cvdNote('Wafers stand vertically in a quartz boat', 310, 412, '', 'middle')}
    ${cvdNote(`Load end`, 112, 400, '', 'start')}${cvdNote('Pump end', 508, 400, '', 'end')}
    <text class="chamber-label minor" x="310" y="226" text-anchor="middle">Hot-wall quartz tube · ${cvdFmt(s.p, 2)} mbar</text>
    ${cvdNote('Gas depletes along the load', 310, 446, '', 'middle')}`;
}

function cvdDrawColdChamber(s, r, film, anim, { title, heater, extra = '', gas = 'precursor', inlet = 'Showerhead', mfcs = '' }) {
  return `${cvdDefs}
    <rect class="cvd-chamber" x="130" y="110" width="360" height="270" rx="22"/>
    <rect class="cvd-showerhead" x="190" y="140" width="240" height="18" rx="3"/>
    ${Array.from({ length: 11 }, (_, i) => `<circle class="cvd-hole" cx="${200 + i * 22}" cy="159" r="2"/>`).join('')}
    <rect class="cvd-chuck" x="200" y="300" width="220" height="26" rx="4"/>
    ${cvdWafer(220, 294, 180, film)}
    ${extra}
    ${cvdFlow('cvd-cold-flow', 'M310 100V160C310 220 260 260 230 292', gas, 6, 2.4, anim)}
    ${cvdFlow('cvd-cold-flow2', 'M310 100V160C310 220 360 260 390 292', gas, 6, 2.6, anim)}
    <path class="cvd-line" d="M310 60V140"/>
    ${mfcs}
    ${cvdPump(530, 350)}<path class="cvd-line" d="M490 350h25"/>
    ${cvdBox(36, 380, 140, 'Heater', heater)}<path class="heat-wire" d="M176 400h60v-74" stroke="#ffcd9d"/>
    ${cvdNote(inlet, 440, 182, 'M452 172l-20-12', 'start')}
    <text class="chamber-label minor" x="310" y="128" text-anchor="middle">${title}</text>`;
}

function cvdDrawLpcvdCold(s, r, film, anim, recipe) {
  const mfcs = cvdMfcRow(recipe, 310, 40);
  return cvdDrawColdChamber(s, r, film, anim, { title: `Cold-wall chamber · ${cvdFmt(s.p, 2)} mbar`, heater: `${cvdFmt(s.T)} °C wafer`, mfcs });
}

function cvdDrawPecvd(s, r, film, anim, recipe) {
  const glow = Math.min(1, s.power / 120);
  const lf = s.recipe === 'pecvdTiC';
  const extra = `<rect x="196" y="170" width="228" height="118" fill="url(#cvd-plasma)" opacity="${(.25 + .75 * glow).toFixed(2)}" class="cvd-plasma"/>
    <path class="voltage-wire" d="M430 149H520V92"/>
    ${cvdBox(470, 50, 140, lf ? 'LF supply' : 'RF + matching', `${cvdFmt(s.power)} W · ${lf ? '60 Hz' : '13.56 MHz'}`, 'rf')}
    <path class="ground-wire" d="M200 326v20"/><text class="chamber-label minor" x="160" y="352">Grounded</text>
    ${cvdNote('Plasma', 228, 232)}
    ${cvdNote('18 mm gap', 440, 230, 'M438 226l-14-50')}`;
  const mfcs = cvdMfcRow(recipe, 310, 40);
  return cvdDrawColdChamber(s, r, film, anim, { title: `Parallel-plate PECVD · ${cvdFmt(s.p, 1)} mbar`, heater: `${cvdFmt(s.T)} °C electrode`, extra, mfcs, inlet: 'Powered showerhead' });
}

function cvdDrawHwcvd(s, r, film, anim) {
  const glow = Math.max(0, Math.min(1, (s.Tw - 1300) / 800));
  const y = 300 - s.d * 1.6;
  const filaments = [230, 280, 330, 380].map((x) => `<circle cx="${x}" cy="${y.toFixed(1)}" r="${(14 * glow + 4).toFixed(1)}" fill="url(#cvd-glow)" opacity="${(.3 + .7 * glow).toFixed(2)}"/><circle class="cvd-filament" cx="${x}" cy="${y.toFixed(1)}" r="3.2"/>`).join('');
  return `${cvdDefs}
    <rect class="cvd-chamber" x="130" y="80" width="360" height="300" rx="22"/>
    <rect class="cvd-chuck" x="200" y="110" width="220" height="24" rx="4"/>
    <g transform="translate(0 0)"><rect class="cvd-wafer" x="220" y="134" width="180" height="6" rx="1.5"/><rect x="220" y="140" width="180" height="3.5" fill="${film}"/></g>
    ${filaments}
    <rect class="cvd-showerhead" x="190" y="330" width="240" height="16" rx="3"/>
    ${cvdFlow('cvd-hw-flow', `M310 360V${(y + 8).toFixed(0)}L300 146`, 'precursor', 7, 2.4, anim)}
    ${cvdFlow('cvd-hw-flow2', `M250 340L232 ${(y + 6).toFixed(0)}L240 146`, 'radical', 6, 2.2, anim)}
    <path class="cvd-line" d="M310 346v70"/>${cvdMfc(270, 430, 'SiH₄')}${cvdMfc(350, 430, 'H₂')}<path class="cvd-line" d="M270 419v-3h80v3"/>
    ${cvdPump(535, 230)}<path class="cvd-line" d="M490 230h30"/>
    ${cvdBox(36, 210, 140, `${s.wire} filaments`, `${cvdFmt(s.Tw)} °C`, 'glow')}<path class="heat-wire" d="M176 230h40v${(y - 230).toFixed(0)}h10" stroke="#ffcd9d"/>
    ${cvdBox(36, 90, 140, 'Substrate heater', `${cvdFmt(s.T)} °C`)}<path class="heat-wire" d="M176 110h24" stroke="#ffcd9d"/>
    ${cvdNote(`d = ${cvdFmt(s.d)} mm`, 440, (y + 138) / 2 + 4, `M436 ${(y + 136) / 2}`)}
    <path class="cvd-dimension" d="M432 143V${(y - 4).toFixed(0)}"/>
    ${cvdNote('Gas showerhead', 440, 342)}
    <text class="chamber-label minor" x="310" y="98" text-anchor="middle">Hot-wire chamber · ${cvdFmt(s.p, 3)} mbar</text>`;
}

function cvdDrawPhoto(s, r, film, anim) {
  const on = s.lamp / 100;
  const extra = `<rect class="cvd-lamp" x="200" y="64" width="220" height="22" rx="11" opacity="${(.35 + .65 * on).toFixed(2)}"/>
    <rect class="cvd-window" x="200" y="104" width="220" height="10" rx="2"/>
    <rect x="200" y="114" width="220" height="180" fill="url(#cvd-uv)" opacity="${on.toFixed(2)}"/>
    ${cvdNote('Low-pressure Hg lamp · 253.7 nm', 310, 56, '', 'middle')}
    ${cvdNote('Quartz window', 430, 112)}
    <g class="cvd-hg"><rect x="40" y="150" width="54" height="34" rx="6"/><text x="67" y="172" text-anchor="middle">Hg</text></g>
    <path class="cvd-line" d="M94 167H130"/>
    ${cvdNote('Hg reservoir', 40, 205)}`;
  const mfcs = `${cvdMfc(46, 260, 'SiH₄')}${cvdMfc(46, 320, 'N₂O')}<path class="cvd-line" d="M63 260H130M63 320H130"/>`;
  return `${cvdDefs}
    <rect class="cvd-chamber" x="130" y="100" width="360" height="280" rx="22"/>
    ${extra}${mfcs}
    <rect class="cvd-chuck" x="200" y="300" width="220" height="26" rx="4"/>
    ${cvdWafer(220, 294, 180, film)}
    ${cvdFlow('cvd-ph-flow', 'M60 260H160C220 260 230 290 250 292', 'precursor', 6, 2.4, anim)}
    ${cvdFlow('cvd-ph-flow2', 'M60 320H160C230 320 330 270 380 292', 'second', 6, 2.8, anim)}
    ${cvdPump(530, 350)}<path class="cvd-line" d="M490 350h25"/>
    ${cvdBox(36, 390, 140, 'Heater', `${cvdFmt(s.T)} °C`)}<path class="heat-wire" d="M176 410h60v-84" stroke="#ffcd9d"/>
    <text class="chamber-label minor" x="310" y="138" text-anchor="middle">Photo-CVD chamber · ${cvdFmt(s.p, 1)} mbar</text>`;
}

function cvdDrawBubbler(s, r, film, anim) {
  const warm = s.line > s.bubblerT;
  return `${cvdDefs}
    ${cvdMfc(52, 90, 'H₂ carrier')}
    <path class="cvd-line" d="M69 90H110V180"/>
    <rect class="cvd-bath" x="70" y="150" width="96" height="130" rx="10"/>
    <rect class="cvd-bubbler" x="92" y="160" width="52" height="100" rx="12"/>
    <rect class="cvd-liquid" x="94" y="205" width="48" height="53" rx="10"/>
    <path class="cvd-line" d="M110 180V248M126 166V120H250"/>
    ${anim ? Array.from({ length: 5 }, (_, i) => `<circle class="cvd-bubble" cx="${110 + (i % 2) * 4}" r="3"><animate attributeName="cy" values="250;206" dur="1.2s" begin="${-0.24 * i}s" repeatCount="indefinite"/></circle>`).join('') : ''}
    ${cvdNote(`TMGa bath · ${cvdFmt(s.bubblerT)} °C`, 118, 300, '', 'middle')}
    ${cvdNote(`Bubbler at ${cvdFmt(s.bubblerP)} mbar`, 118, 316, '', 'middle')}
    <path class="cvd-line ${warm ? 'heated' : 'cold'}" d="M250 120H300V230"/>
    ${cvdNote(`Line ${cvdFmt(s.line)} °C${warm ? '' : ' · too cold'}`, 262, 108)}
    ${cvdMfc(380, 90, 'H₂ push')}${cvdMfc(470, 90, 'AsH₃')}
    <path class="cvd-line" d="M380 101V150H300M470 101V150H380"/>
    <rect class="cvd-tube" x="220" y="230" width="380" height="120" rx="16"/>
    <rect class="cvd-susceptor" x="330" y="300" width="160" height="20" rx="3"/>
    ${cvdWafer(360, 294, 100, film)}
    ${cvdBoundaryLayer(330, 490, 291, 22, false)}
    ${cvdFlow('cvd-mo-flow', 'M126 166V120H300V262H600', 'precursor', 10, 3.4, anim)}
    ${cvdFlow('cvd-mo-flow2', 'M470 101V150H300V280H600', 'second', 8, 3.8, anim)}
    ${cvdBox(400, 380, 160, 'RF susceptor', `${cvdFmt(s.T)} °C · ${cvdFmt(s.p)} mbar`)}<path class="heat-wire" d="M410 380V322" stroke="#ffcd9d"/>
    ${cvdNote('Horizontal cold-wall reactor', 410, 248, '', 'middle')}`;
}

function cvdDrawDli(s, r, film, anim) {
  return `${cvdDefs}
    <g class="cvd-tank"><rect x="40" y="70" width="70" height="90" rx="10"/><rect class="cvd-liquid" x="44" y="110" width="62" height="46" rx="8"/></g>
    ${cvdNote('BBC in toluene', 75, 182, '', 'middle')}${cvdNote('N₂ pressurised', 75, 60, '', 'middle')}
    <path class="cvd-line" d="M110 130H170"/>
    <g class="cvd-mfc"><rect x="170" y="118" width="40" height="24" rx="4"/><text x="190" y="134" text-anchor="middle">LFM</text></g>
    <path class="cvd-line" d="M210 130H250V180"/>
    <g class="cvd-injector"><rect x="236" y="180" width="28" height="30" rx="4"/></g>
    ${cvdNote(`Injector · ${cvdFmt(s.freq)} Hz, ${cvdFmt(s.open, 1)} ms`, 280, 196)}
    ${cvdMfc(330, 120, 'N₂ carrier')}<path class="cvd-line" d="M330 131v24H264v30"/>
    <rect class="cvd-vaporiser" x="200" y="214" width="100" height="70" rx="8"/>
    ${anim ? Array.from({ length: 6 }, (_, i) => `<circle class="cvd-droplet" cx="${236 + i * 6}" r="2.4"><animate attributeName="cy" values="216;270" dur="0.8s" begin="${-0.13 * i}s" repeatCount="indefinite"/></circle>`).join('') : ''}
    ${cvdNote(`Vaporiser ${cvdFmt(s.vaporiser)} °C`, 250, 302, '', 'middle')}
    <path class="cvd-line heated" d="M250 284V330H300"/>
    ${[0, 1, 2].map((i) => `<rect class="cvd-heater" x="${300 + i * 92}" y="296" width="88" height="14" rx="4"/><rect class="cvd-heater" x="${300 + i * 92}" y="378" width="88" height="14" rx="4"/>`).join('')}
    <rect class="cvd-tube" x="296" y="312" width="284" height="62" rx="12"/>
    <rect x="300" y="352" width="276" height="5" fill="${film}"/>
    ${cvdFlow('cvd-dli-flow', 'M250 290V330H600', 'precursor', 10, 3, anim)}
    ${cvdPump(590, 418)}<path class="cvd-line" d="M580 343h10v60"/>
    ${cvdBox(330, 404, 170, 'Hot-wall furnace', `${cvdFmt(s.T)} °C · ${cvdFmt(s.p)} mbar`)}
    ${cvdNote('Coating along the tube wall', 440, 290, 'M440 294v56', 'middle')}`;
}

function cvdDrawAacvd(s, r, film, anim) {
  return `${cvdDefs}
    ${cvdMfc(52, 90, 'Air')}
    <path class="cvd-line" d="M69 90H120V190"/>
    <path class="cvd-flask" d="M100 190h60v20l18 70H82l18-70Z"/>
    <path class="cvd-liquid-shape" d="M88 258h84l6 22H82Z"/>
    <rect class="cvd-piezo" x="84" y="282" width="92" height="14" rx="3"/>
    ${cvdNote(`Nebuliser ${s.freq} MHz`, 130, 316, '', 'middle')}
    ${cvdNote(`Droplets ≈ ${r.droplet.toFixed(1)} µm`, 130, 332, '', 'middle')}
    ${anim ? Array.from({ length: 8 }, (_, i) => `<circle class="cvd-droplet" cx="${112 + (i % 4) * 10}" r="2"><animate attributeName="cy" values="254;200" dur="1.4s" begin="${-0.17 * i}s" repeatCount="indefinite"/></circle>`).join('') : ''}
    <path class="cvd-line" d="M140 190V150H250V250"/>
    <rect class="cvd-chamber" x="220" y="230" width="360" height="130" rx="14"/>
    <rect class="cvd-topplate" x="290" y="262" width="230" height="8" rx="2"/>
    ${cvdNote('Top plate 8 mm above', 405, 254, '', 'middle')}
    <rect class="cvd-chuck" x="280" y="304" width="250" height="30" rx="4"/>
    <rect class="cvd-glass" x="300" y="292" width="210" height="10" rx="1.5"/><rect x="300" y="289" width="210" height="3.5" fill="${film}"/>
    ${cvdFlow('cvd-aa-flow', 'M140 196V150H250V282H580', 'droplet', 10, 3.6, anim)}
    ${cvdBox(400, 384, 170, 'Carbon block heater', `${cvdFmt(s.T)} °C`)}<path class="heat-wire" d="M410 384v-50" stroke="#ffcd9d"/>
    ${cvdNote('Exhaust', 590, 300, '', 'end')}
    <text class="chamber-label minor" x="405" y="350" text-anchor="middle">Cold-wall reactor · 1 atm</text>`;
}

function cvdDrawAld(s, r, film, anim, recipe, phase) {
  const open = (p) => phase === p ? 'open' : '';
  const extra = `<g class="cvd-valve ${open('A')}"><rect x="231" y="52" width="26" height="20" rx="3"/></g>
    <g class="cvd-valve ${open('B')}"><rect x="363" y="52" width="26" height="20" rx="3"/></g>
    <g class="cvd-valve ${open('P1') || open('P2')}"><rect x="297" y="22" width="26" height="20" rx="3"/></g>
    <text class="chamber-label minor" x="244" y="94" text-anchor="middle">${recipe.precursor}</text>
    <text class="chamber-label minor" x="376" y="94" text-anchor="middle">${recipe.second ?? 'H₂O'}</text>
    <text class="chamber-label minor" x="335" y="36">N₂ purge</text>
    <path class="cvd-line" d="M244 72v10h132V72M310 42v98"/>
    ${cvdNote(phase ? { A: `${recipe.precursor} pulse`, P1: 'N₂ purge', B: `${recipe.second ?? 'H₂O'} pulse`, P2: 'N₂ purge' }[phase] : 'Valves closed', 470, 210, '', 'middle', phase ? 'Cycle slowed down' : '')}`;
  const gas = phase === 'A' ? 'precursor' : phase === 'B' ? 'second' : 'carrier';
  return cvdDrawColdChamber(s, r, film, anim, { title: 'ALD chamber · ≈ 1 mbar N₂', heater: `${cvdFmt(s.T)} °C chuck`, extra, gas, inlet: 'Gas distribution' });
}

export function cvdChamberMarkup(settings, rates, filmColour, { animate = false, phase = null, t = 1.7 } = {}) {
  const recipe = rates.recipe;
  const draw = {
    apcvd: cvdDrawApcvd, pecvd: cvdDrawPecvd, hwcvd: cvdDrawHwcvd, photo: cvdDrawPhoto, bubbler: cvdDrawBubbler,
    dli: cvdDrawDli, aacvd: cvdDrawAacvd, ald: cvdDrawAld,
    lpcvd: settings.reactor === 'cold' ? cvdDrawLpcvdCold : cvdDrawLpcvdHot,
  }[recipe.method];
  return `<svg viewBox="0 0 620 465" role="img" aria-label="Schematic ${recipe.method} reactor with the gas molecules">${draw(settings, rates, filmColour, animate, recipe, phase)}
    ${cvdMoleculeDefs(recipe)}<g id="cvd-molecules" class="cvd-molecules" aria-hidden="true">${cvdMoleculesMarkup(settings, rates, t, recipe.method)}</g></svg>`;
}

// --- Molecules ----------------------------------------------------------------
// Reagents (as supplied or activated), carrier gas and by-products move through
// the reactor. Positions follow from the time t (s), so every frame can be drawn
// afresh. Atom colours follow the usual CPK convention; sizes and speeds are
// schematic, and molecules are drawn as flat projections.

const CVD_ATOM = {
  H: ['#eef2f7', 1.9], C: ['#9aa3ad', 2.9], N: ['#5b84ff', 2.8], O: ['#ff5a4f', 2.8], F: ['#a6e86b', 2.6], Cl: ['#46d66a', 3.3],
  Si: ['#e8c39e', 3.7], Al: ['#d4b8b8', 3.6], Ga: ['#d29a9a', 3.7], As: ['#c08ae6', 3.6], Ti: ['#c4c9cf', 3.9], Hf: ['#59c8ff', 4.3],
  Zn: ['#9da2d6', 3.7], W: ['#3a9ee8', 4.3], Sn: ['#9fb3b3', 4.2], Cr: ['#a9b8e0', 3.9],
};
const cvdPolar = (d, deg) => [d * Math.cos(deg * Math.PI / 180), d * Math.sin(deg * Math.PI / 180)];
function cvdTet(centre, [back, ...front], d) {
  return [[back, d * .35, -d * .32], [centre, 0, 0], ...front.map((el, i) => [el, ...cvdPolar(d * (el === 'H' ? 1 : 1.25), -90 + 120 * i)])];
}
const cvdTri = (centre, el, d, start = -90) => [[centre, 0, 0], ...[0, 1, 2].map((i) => [el, ...cvdPolar(d, start + 120 * i)])];
function cvdMethyl(x, y, deg) {
  return [['C', x, y], ...[-55, 0, 55].map((a) => ['H', x + 2.9 * Math.cos((deg + a) * Math.PI / 180), y + 2.9 * Math.sin((deg + a) * Math.PI / 180)])];
}
const cvdMetalMethyls = (metal) => [[metal, 0, 0], ...[-90, 30, 150].flatMap((a) => cvdMethyl(...cvdPolar(5.8, a), a))];
function cvdAmide(metal) {
  const arms = [45, 135, 225, 315].map((a) => { const [x, y] = cvdPolar(6, a); return { x, y, a }; });
  return [...arms.flatMap(({ x, y, a }) => [-40, 40].map((b) => ['C', x + 3.9 * Math.cos((a + b) * Math.PI / 180), y + 3.9 * Math.sin((a + b) * Math.PI / 180)])),
    ...arms.map(({ x, y }) => ['N', x, y]), [metal, 0, 0]];
}
const cvdRing = (r, squash = 1, dy = 0) => Array.from({ length: 6 }, (_, i) => ['C', r * Math.cos(i * Math.PI / 3), dy + squash * r * Math.sin(i * Math.PI / 3)]);

const CVD_GLYPHS = {
  H2: [['H', -1.9, 0], ['H', 1.9, 0]], N2: [['N', -2.3, 0], ['N', 2.3, 0]], O2: [['O', -2.3, 0], ['O', 2.3, 0]],
  H: [['H', 0, 0]], O: [['O', 0, 0]], Si: [['Si', 0, 0]],
  HCl: [['Cl', 1.2, 0], ['H', -3.4, 0]], HF: [['F', 1, 0], ['H', -2.9, 0]],
  H2O: [['O', 0, -.8], ['H', -3.3, 2.1], ['H', 3.3, 2.1]],
  NH3: cvdTri('N', 'H', 4.2), NH2: [['N', 0, 0], ['H', -3.6, 2.4], ['H', 3.6, 2.4]],
  SiH4: cvdTet('Si', ['H', 'H', 'H', 'H'], 5), SiH3: cvdTri('Si', 'H', 5, 90), SiH2Cl2: cvdTet('Si', ['H', 'Cl', 'Cl', 'H'], 5),
  CH4: cvdTet('C', ['H', 'H', 'H', 'H'], 4.2),
  C2H4: [['H', -5, -3.6], ['H', -5, 3.6], ['H', 5, -3.6], ['H', 5, 3.6], ['C', -2.4, 0], ['C', 2.4, 0]],
  C2H6: [['H', -5.6, -3], ['H', -5.6, 3], ['H', -2.6, -4.4], ['C', -2.7, 0], ['H', 5.6, -3], ['H', 5.6, 3], ['H', 2.6, 4.4], ['C', 2.7, 0]],
  N2O: [['N', -4.6, 0], ['N', -.2, 0], ['O', 4.4, 0]],
  AsH3: cvdTri('As', 'H', 5), TiCl4: cvdTet('Ti', ['Cl', 'Cl', 'Cl', 'Cl'], 5.6), TiCl3: cvdTri('Ti', 'Cl', 6.8, 90),
  WF6: [['F', -2.6, -2.6], ['F', 2.6, 2.6], ['W', 0, 0], ['F', 0, -6.6], ['F', 0, 6.6], ['F', -6.6, 0], ['F', 6.6, 0]],
  TMA: cvdMetalMethyls('Al'), TMGa: cvdMetalMethyls('Ga'), TDMAHf: cvdAmide('Hf'), TDMAT: cvdAmide('Ti'),
  HNMe2: [['C', -4.4, 2.4], ['C', 4.4, 2.4], ['N', 0, 0], ['H', 0, -3.6]],
  DEZ: [['C', -9, 2.2], ['C', -5.4, -.6], ['C', 5.4, .6], ['C', 9, -2.2], ['Zn', 0, 0]],
  TEOS: [...[45, 135, 225, 315].flatMap((a) => { const [x, y] = cvdPolar(4.6, a); const [x1, y1] = [x + 3.4 * Math.cos((a + 30) * Math.PI / 180), y + 3.4 * Math.sin((a + 30) * Math.PI / 180)];
    return [['C', x1 + 3.2 * Math.cos((a - 25) * Math.PI / 180), y1 + 3.2 * Math.sin((a - 25) * Math.PI / 180)], ['C', x1, y1], ['O', x, y]]; }), ['Si', 0, 0]],
  BBC: [...cvdRing(5, .32, -5), ['Cr', 0, 0], ...cvdRing(5, .32, 5)],
  C6H6: [...Array.from({ length: 6 }, (_, i) => ['H', ...cvdPolar(7.6, 60 * i)]), ...cvdRing(4.4)],
  MBTC: [['C', 2.8, -14.6], ['C', 0, -11.6], ['C', 2.8, -8.6], ['C', 0, -5.6], ...[30, 150, 90].map((a) => ['Cl', ...cvdPolar(6.2, a)]), ['Sn', 0, 0]],
};
export const CVD_SPECIES_NAMES = {
  SiH4: 'SiH₄', SiH3: 'SiH₃', SiH2Cl2: 'SiH₂Cl₂', NH3: 'NH₃', NH2: 'NH₂', H2: 'H₂', N2: 'N₂', O2: 'O₂', N2O: 'N₂O', HCl: 'HCl', H2O: 'H₂O', HF: 'HF',
  CH4: 'CH₄', C2H4: 'C₂H₄', C2H6: 'C₂H₆', TEOS: 'TEOS', WF6: 'WF₆', TMA: 'Al(CH₃)₃', TMGa: 'Ga(CH₃)₃', AsH3: 'AsH₃', TiCl4: 'TiCl₄', TiCl3: 'TiCl₃',
  TDMAHf: 'Hf(N(CH₃)₂)₄', TDMAT: 'Ti(N(CH₃)₂)₄', DEZ: 'Zn(C₂H₅)₂', HNMe2: 'HN(CH₃)₂', BBC: 'Cr(C₆H₆)₂', C6H6: 'C₆H₆', MBTC: 'C₄H₉SnCl₃', O: 'O', H: 'H', Si: 'Si',
};
// Activated species and the molecule they come from.
const CVD_ACTIVATED_FROM = { SiH3: 'SiH4', NH2: 'NH3', O: 'N2O', Si: 'SiH4', H: 'H2', TiCl3: 'TiCl4' };
const CVD_RADICALS = new Set(['SiH3', 'NH2', 'O', 'Si', 'H', 'TiCl3']);

function cvdGlyphAtoms(id) {
  return (CVD_GLYPHS[id] ?? CVD_GLYPHS.N2).map(([el, x, y]) => {
    const [fill, r] = CVD_ATOM[el];
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}"/>`;
  }).join('');
}
const cvdGlyphHalo = (id) => CVD_RADICALS.has(id) ? `<circle r="${id === 'H' || id === 'O' || id === 'Si' ? 7 : 10}" fill="url(#cvd-radical)"/>` : '';

export function cvdMoleculeGlyph(id) {
  return `${cvdGlyphHalo(id)}<g class="cvd-atoms">${cvdGlyphAtoms(id)}</g>`;
}

// Roles in the legend, in the order they appear.
export function cvdMoleculeLegend(recipe) {
  const s = recipe.species ?? {};
  const roles = [['pre', 'precursor'], ['co', 'co-reactant'], ['carrier', 'carrier gas'], ['act', 'activated'], ['act2', 'activated'], ['by', 'by-product'], ['by2', 'by-product']];
  const seen = new Set();
  return roles.filter(([key]) => s[key] && !seen.has(s[key]) && seen.add(s[key])).map(([key, role]) =>
    `<span class="cvd-mol-key"><svg viewBox="-15 -15 30 30" aria-hidden="true">${cvdMoleculeGlyph(s[key])}</svg>${CVD_SPECIES_NAMES[s[key]] ?? s[key]}<small>${role}</small></span>`).join('');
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

// Where molecules enter, meet the growing film and leave, per reactor.
// in(i): inlet → edge of the boundary layer; surface(i): adsorption site; out(p, i): → exhaust.
function cvdMoleculeGeometry(s, method) {
  const r = cvdRand;
  const coldOut = (p) => [p, [p[0] + (p[0] > 310 ? 25 : -20), 268], [462, 288], [474, 344], [528, 350]];
  switch (method) {
    case 'apcvd': return {
      surface: (i) => [176 + 258 * r(i, 1), 290], approach: 22,
      in: (i, [x]) => [[30, 232 + 46 * r(i, 2)], [Math.max(60, x - 80), 248 + 16 * r(i, 3)]],
      out: (p, i) => [p, [p[0] + 40, 262 - 14 * r(i, 4)], [590, 236 + 10 * r(i, 5)]],
      carrier: (i) => [[30, 222 + 60 * r(i, 1)], [300, 222 + 60 * r(i, 2)], [590, 228 + 20 * r(i, 3)]] };
    case 'lpcvd': {
      if (s.reactor === 'cold') return { ...cvdMoleculeGeometry(s, 'cold') };
      const n = Math.round(Math.min(40, s.wafers / 3.5));
      return {
        surface: (i) => { const k = Math.floor(r(i, 1) * n); const x = 150 + k * (320 / Math.max(1, n - 1)); const side = r(i, 2) < .5 && k > 0 ? -1 : 1;
          return [x + (side > 0 ? 3.5 : -1.2), 236 + 88 * r(i, 3), side]; },
        approach: 9, horizontal: true,
        in: (i) => [[40, 245], [104, 236 + 40 * r(i, 4)]],
        out: (p, i) => [p, [p[0] + 6, p[1] + (r(i, 5) - .5) * 20], [508, 280], [580, 280]],
        carrier: (i) => [[40, 245], [104, 230 + 100 * r(i, 1)], [500, 230 + 100 * r(i, 2)], [580, 280]] };
    }
    case 'cold': case 'pecvd': case 'ald': return {
      surface: (i) => [224 + 172 * r(i, 1), 290], approach: 24, act: method === 'pecvd' ? 2 : null,
      in: (i, site, role) => { const hx = 200 + 22 * Math.floor(r(i, 2) * 11);
        const feed = method === 'ald' ? [[role === 'co' ? 376 : 244, 74], [role === 'co' ? 376 : 244, 82], [310, 82]] : [[310, 62]];
        return [...feed, [310, 140], [hx, 163]]; },
      out: (p) => coldOut(p),
      carrier: (i) => { const hx = 200 + 22 * Math.floor(r(i, 2) * 11); return [[310, 62], [310, 140], [hx, 163], [hx + (r(i, 3) - .5) * 50, 272], [462, 288], [474, 344], [528, 350]]; } };
    case 'hwcvd': {
      const yf = 300 - s.d * 1.6;
      return {
        surface: (i) => [224 + 172 * r(i, 1), 145], approach: -24, act: 3,
        in: (i, [x]) => { const hx = 200 + 22 * Math.floor(r(i, 2) * 11); return [[310, 412], [310, 346], [hx, 328], [(hx + x) / 2 + (r(i, 3) - .5) * 30, yf]]; },
        out: (p, i) => [p, [p[0] + 10, 168 + 20 * r(i, 4)], [470, 214], [520, 230]],
        carrier: (i) => { const hx = 200 + 22 * Math.floor(r(i, 2) * 11); return [[310, 412], [310, 346], [hx, 328], [hx + (r(i, 3) - .5) * 40, yf], [hx, 190], [470, 214], [520, 230]]; } };
    }
    case 'photo': return {
      surface: (i) => [224 + 172 * r(i, 1), 290], approach: 24, act: 2,
      in: (i, [x], id) => { const y = id === 'pre' ? 260 : 320; return [[62, y], [150, y], [Math.max(205, x - 40), 250 + 10 * r(i, 3)]]; },
      out: (p) => coldOut(p),
      carrier: (i) => [[62, 320], [150, 320], [300, 250 + 30 * r(i, 1)], [474, 344], [528, 350]] };
    case 'bubbler': return {
      surface: (i) => [362 + 96 * r(i, 1), 290], approach: 20,
      in: (i, [x], id) => [[id === 'co' ? 470 : 300, 240], [300, 262], [Math.max(306, x - 60), 260 + 10 * r(i, 3)]],
      out: (p, i) => [p, [p[0] + 30, 266], [598, 250 + 24 * r(i, 4)]],
      carrier: (i) => [[300, 240], [300, 262], [450, 240 + 60 * r(i, 1)], [598, 245 + 50 * r(i, 2)]] };
    case 'dli': return {
      surface: (i) => [306 + 262 * r(i, 1), 351], approach: 13,
      in: (i, [x]) => [[250, 292], [250, 330], [Math.max(300, x - 50), 334 + 4 * r(i, 3)]],
      out: (p, i) => [p, [p[0] + 20, 334], [598, 343]],
      carrier: (i) => [[250, 292], [250, 330], [420, 318 + 28 * r(i, 1)], [598, 322 + 28 * r(i, 2)]] };
    case 'aacvd': return {
      surface: (i) => [304 + 202 * r(i, 1), 288], approach: 10,
      in: (i, [x]) => [[140, 192], [140, 150], [250, 150], [250, 279], [Math.max(256, x - 50), 280]],
      out: (p, i) => [p, [p[0] + 25, 280], [590, 292 + 6 * r(i, 4)]],
      carrier: (i) => [[140, 192], [140, 150], [250, 150], [250, 279], [590, 276 + 12 * r(i, 1)]] };
    default: return null;
  }
}

// ALD runs show one slowed-down cycle: precursor pulse, purge, co-reactant pulse, purge (2 s each).
export const CVD_ALD_DISPLAY_CYCLE = 8;
export function cvdAldDisplayPhase(t) {
  return ['A', 'P1', 'B', 'P2'][Math.floor(((t % CVD_ALD_DISPLAY_CYCLE) + CVD_ALD_DISPLAY_CYCLE) % CVD_ALD_DISPLAY_CYCLE / 2)];
}

const CVD_MOLECULE_SCALE = 1.45; // molecules are drawn far larger than the reactor scale
function cvdMoleculeUse(id, [x, y], angle, scale = 1, opacity = 1) {
  return `<use href="#cvd-mol-${id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(angle % 360).toFixed(0)}) scale(${(scale * CVD_MOLECULE_SCALE).toFixed(2)})"${opacity < 1 ? ` opacity="${opacity.toFixed(2)}"` : ''}/>`;
}

// One reagent molecule at life fraction u: in through the gas, across the
// boundary layer, adsorbs and reacts (leaving a by-product) or drifts out.
function cvdReagentMarkup(geo, species, i, role, u, t, reactFraction) {
  const id = species[role];
  const site = geo.surface(i);
  const [sx, sy] = site;
  const approach = geo.horizontal ? [sx + site[2] * geo.approach, sy] : [sx + (cvdRand(i, 6) - .5) * 20, sy - geo.approach];
  const path = [...geo.in(i, site, role), approach];
  const activated = Object.entries(CVD_ACTIVATED_FROM).find(([act, parent]) => parent === id && (species.act === act || species.act2 === act))?.[0];
  const actAt = geo.act != null && activated ? cvdWaypointFraction(path, geo.act) : Infinity;
  const spin = 60 + 90 * cvdRand(i, 7), phase = 360 * cvdRand(i, 8);
  const wobble = (amp, f = 1.3) => [amp * Math.sin(t * f * 2.1 + phase), amp * Math.cos(t * f * 1.7 + phase * .7)];
  const reacts = cvdRand(i, 9) < reactFraction;
  if (u < .5) {
    const q = u / .5;
    const [x, y] = cvdAlong(path, q), [wx, wy] = wobble(2.2);
    return cvdMoleculeUse(q >= actAt ? activated : id, [x + wx, y + wy], t * spin + phase);
  }
  const glyph = activated && geo.act != null ? activated : id;
  if (u < .7) {
    // Diffusion across the boundary layer: a random walk towards the surface.
    const q = (u - .5) / .2;
    const [x, y] = cvdLerp(approach, [sx, sy], reacts ? q : .6 * Math.sin(Math.PI * q));
    const amp = 5 * (1 - q * .7);
    const jx = amp * Math.sin(t * 9.1 + phase) * Math.sin(t * 2.3 + i);
    const jy = amp * .6 * Math.cos(t * 7.7 + phase);
    return cvdMoleculeUse(glyph, [x + jx, y + (geo.horizontal ? jx * .3 : jy)], t * spin * 1.8 + phase);
  }
  if (!reacts) {
    const q = (u - .7) / .3;
    const [x, y] = cvdAlong(geo.out(cvdLerp(approach, [sx, sy], .3), i), q), [wx, wy] = wobble(2);
    return cvdMoleculeUse(glyph, [x + wx, y + wy], t * spin + phase, 1, q > .9 ? (1 - q) * 10 : 1);
  }
  let markup = '';
  if (u < .8) {
    const q = (u - .7) / .1;
    markup += cvdMoleculeUse(glyph, [sx, sy - (geo.approach < 0 ? -2 : geo.horizontal ? 0 : 2)], phase, 1 - .45 * q, 1 - .8 * q);
  }
  const by = (species.by2 && i % 2) ? species.by2 : species.by;
  if (u >= .76 && by) {
    const q = (u - .76) / .24;
    const [x, y] = cvdAlong(geo.out([sx, sy], i), q), [wx, wy] = wobble(1.8, 1.6);
    markup += cvdMoleculeUse(by, [x + wx * q, y + wy * q], t * spin + phase, 1, Math.min(1, q * 6) * (q > .9 ? (1 - q) * 10 : 1));
  }
  return markup;
}

export function cvdMoleculesMarkup(settings, rates, t, method) {
  const species = rates.recipe.species;
  const geo = species && cvdMoleculeGeometry(settings, method);
  if (!geo) return '';
  const carriers = [], reagents = [];
  const carrierId = species.carrier ?? (method === 'ald' ? 'N2' : null);
  if (carrierId) {
    const n = method === 'ald' ? 10 : 7;
    for (let i = 0; i < n; i++) {
      const period = 3.4 + cvdRand(i, 11);
      const q = ((t / period + cvdRand(i, 12)) % 1);
      const path = geo.carrier(i);
      const activated = Object.entries(CVD_ACTIVATED_FROM).find(([act, parent]) => parent === carrierId && (species.act === act || species.act2 === act))?.[0];
      const actAt = geo.act != null && activated ? cvdWaypointFraction(path, geo.act) : Infinity;
      const [x, y] = cvdAlong(path, q);
      carriers.push(cvdMoleculeUse(q >= actAt ? activated : carrierId, [x + 2 * Math.sin(t * 2 + i), y + 2 * Math.cos(t * 1.7 + i)], t * 70 + 50 * i, 1, method === 'ald' ? .7 : .6));
    }
  }
  if (method === 'ald') {
    // Each pulse sends one burst; half of it finds no free sites and is purged.
    const tc = ((t % CVD_ALD_DISPLAY_CYCLE) + CVD_ALD_DISPLAY_CYCLE) % CVD_ALD_DISPLAY_CYCLE;
    for (let i = 0; i < 24; i++) {
      const role = i < 12 ? 'pre' : 'co';
      const start = (role === 'pre' ? 0 : 4) + 1.6 * cvdRand(i, 13);
      const local = ((tc - start) % CVD_ALD_DISPLAY_CYCLE + CVD_ALD_DISPLAY_CYCLE) % CVD_ALD_DISPLAY_CYCLE;
      if (local < 3.4) reagents.push(cvdReagentMarkup(geo, species, i, role, local / 3.4, t, .5));
    }
  } else {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const role = species.co && i % 3 === 2 ? 'co' : 'pre';
      const period = 4.2 + 1.2 * cvdRand(i, 14);
      reagents.push(cvdReagentMarkup(geo, species, i, role, (t / period + cvdRand(i, 15)) % 1, t, .65));
    }
  }
  return carriers.join('') + reagents.join('');
}

// Glyph definitions for the species of one recipe, referenced by <use>.
export function cvdMoleculeDefs(recipe) {
  const ids = new Set(Object.values(recipe.species ?? {}));
  if (recipe.method === 'ald') ids.add('N2');
  return `<defs><radialGradient id="cvd-radical"><stop offset="0" stop-color="#fff3a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
    ${[...ids].map((id) => `<g id="cvd-mol-${id}" class="cvd-molecule">${cvdMoleculeGlyph(id)}</g>`).join('')}</defs>`;
}
