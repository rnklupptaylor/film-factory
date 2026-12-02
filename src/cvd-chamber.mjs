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

// Moving gas parcels along a path, shown while a Growth run is active.
export function cvdFlow(id, d, cls, count, seconds, animate) {
  const path = `<path id="${id}" class="cvd-flow-path" d="${d}"/>`;
  if (!animate) return path;
  const dots = Array.from({ length: count }, (_, i) =>
    `<circle class="cvd-gas ${cls}" r="3.4"><animateMotion dur="${seconds}s" begin="${(-seconds * i / count).toFixed(2)}s" repeatCount="indefinite"><mpath href="#${id}"/></animateMotion></circle>`).join('');
  return path + dots;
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

function cvdDrawApcvd(s, r, film, anim) {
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
    ${cvdMfc(52, 150, 'SiH₄')}${cvdMfc(112, 150, 'H₂')}
    <path class="cvd-line" d="M52 161v77M112 161v77"/>
    ${cvdBox(430, 400, 150, 'RF induction', `${cvdFmt(s.T)} °C susceptor`)}
    <path class="heat-wire" d="M430 420H330v-34" stroke="#ffcd9d"/>
    ${cvdNote('Graphite susceptor', 170, 345, '', 'start')}
    ${cvdNote('Boundary layer δ', 150, 192, 'M226 196l40 58')}
    ${cvdNote('Exhaust to scrubber', 590, 228, '', 'end')}
    ${cvdNote(s.tilt ? 'Tilted susceptor keeps δ nearly constant' : 'δ grows downstream', 310, 438, '', 'middle')}
    ${cvdNote('Gas inlet', 30, 228)}
    <text class="chamber-label minor" x="310" y="226" text-anchor="middle">Quartz reactor · 1 atm</text>`;
}

function cvdDrawLpcvdHot(s, r, film, anim) {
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
    ${s.recipe === 'nitride' ? `${cvdMfc(50, 120, 'SiH₂Cl₂')}${cvdMfc(110, 120, 'NH₃')}<path class="cvd-line" d="M50 131v114M110 131v114H100"/>` : `${cvdMfc(60, 120, 'SiH₄')}<path class="cvd-line" d="M60 131v114"/>`}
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

function cvdDrawLpcvdCold(s, r, film, anim) {
  const mfcs = s.recipe === 'nitride' ? `${cvdMfc(270, 40, 'SiH₂Cl₂')}${cvdMfc(350, 40, 'NH₃')}<path class="cvd-line" d="M270 51v9h80v-9"/>` : `${cvdMfc(310, 40, 'SiH₄')}`;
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
  const mfcs = lf ? `${cvdMfc(230, 40, 'TiCl₄')}${cvdMfc(310, 40, 'CH₄')}${cvdMfc(390, 40, 'H₂')}<path class="cvd-line" d="M230 51v9h160v-9"/>`
    : `${cvdMfc(270, 40, 'SiH₄')}${cvdMfc(350, 40, 'NH₃')}<path class="cvd-line" d="M270 51v9h80v-9"/>`;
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
    <text class="chamber-label minor" x="244" y="94" text-anchor="middle">TMA</text>
    <text class="chamber-label minor" x="376" y="94" text-anchor="middle">H₂O</text>
    <text class="chamber-label minor" x="335" y="36">N₂ purge</text>
    <path class="cvd-line" d="M244 72v10h132V72M310 42v98"/>
    ${cvdNote(phase ? { A: 'TMA pulse', P1: 'Purge', B: 'H₂O pulse', P2: 'Purge' }[phase] : 'Valves closed', 470, 210, '', 'middle')}`;
  const gas = phase === 'A' ? 'precursor' : phase === 'B' ? 'second' : 'carrier';
  return cvdDrawColdChamber(s, r, film, anim, { title: 'ALD chamber · ≈ 1 mbar N₂', heater: `${cvdFmt(s.T)} °C chuck`, extra, gas, inlet: 'Gas distribution' });
}

export function cvdChamberMarkup(settings, rates, filmColour, { animate = false, phase = null } = {}) {
  const recipe = rates.recipe;
  const draw = {
    apcvd: cvdDrawApcvd, pecvd: cvdDrawPecvd, hwcvd: cvdDrawHwcvd, photo: cvdDrawPhoto, bubbler: cvdDrawBubbler,
    dli: cvdDrawDli, aacvd: cvdDrawAacvd, ald: cvdDrawAld,
    lpcvd: settings.reactor === 'cold' ? cvdDrawLpcvdCold : cvdDrawLpcvdHot,
  }[recipe.method];
  return `<svg viewBox="0 0 620 465" role="img" aria-label="Schematic ${recipe.method} reactor">${draw(settings, rates, filmColour, animate, recipe, phase)}</svg>`;
}
