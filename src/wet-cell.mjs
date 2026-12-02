// Schematic cells and baths for The Wet Lab. Drawings are not to scale.
import { cvdNote, cvdBox, cvdFlow, cvdDefs, cvdFmt } from './cvd-chamber.mjs';
import { wetSolGel } from './wet-model.mjs';

const wetDefs = `<defs>
  <linearGradient id="wet-liquid" x2="0" y2="1"><stop stop-color="#4f9ad8" stop-opacity=".42"/><stop offset="1" stop-color="#2d6aa3" stop-opacity=".55"/></linearGradient>
  <linearGradient id="wet-sol" x2="0" y2="1"><stop stop-color="#cfe6f5" stop-opacity=".35"/><stop offset="1" stop-color="#9cc7e6" stop-opacity=".5"/></linearGradient>
  <linearGradient id="wet-oil" x2="0" y2="1"><stop stop-color="#c98d3a" stop-opacity=".35"/><stop offset="1" stop-color="#a86a20" stop-opacity=".5"/></linearGradient>
</defs>`;

const wetBubbles = (x, y, n, cls, anim, spread = 8, rise = 140) => Array.from({ length: n }, (_, i) => {
  const bx = x + ((i * 37) % (2 * spread + 1)) - spread, r = 2 + (i % 3);
  const dur = 1.6 + (i % 4) * 0.4;
  return `<circle class="wet-bubble ${cls}" cx="${bx}" cy="${y - (i * 23) % rise}" r="${r}">${anim
    ? `<animate attributeName="cy" from="${y}" to="${y - rise}" dur="${dur}s" begin="${(-dur * i / n).toFixed(2)}s" repeatCount="indefinite"/>` : ''}</circle>`;
}).join('');

function wetHeater(x, y, w, T) {
  return `<path class="cvd-coil" d="${Array.from({ length: Math.floor(w / 28) }, (_, i) => `M${x + 10 + i * 28} ${y}c-9 10 9 10 0 20`).join('')}"/>`
    + cvdNote(`Heater · ${cvdFmt(T)} °C`, x + w / 2, y + 40, '', 'middle');
}

function wetSupply(x, y, title, lines, kind = 'rf') {
  return `<g class="cvd-box ${kind}"><rect x="${x}" y="${y}" width="190" height="${22 + 16 * lines.length}" rx="7"/>
    <text class="cvd-box-title" x="${x + 10}" y="${y + 17}">${title}</text>
    ${lines.map((l, i) => `<text class="cvd-box-value" x="${x + 10}" y="${y + 34 + 16 * i}">${l}</text>`).join('')}</g>`;
}

function wetAgitation(kind, anim) {
  if (kind === 'air') return `<path class="cvd-line" d="M150 392H470"/>${wetBubbles(310, 385, 14, 'air', anim, 150, 170)}${cvdNote('Air sparger', 160, 425, '', 'start')}`;
  if (kind === 'stir') return `<rect class="wet-stirbar" x="285" y="386" width="50" height="9" rx="4">${anim ? '<animateTransform attributeName="transform" type="rotate" from="0 310 390" to="360 310 390" dur="0.8s" repeatCount="indefinite"/>' : ''}</rect>${cvdNote('Stirrer', 345, 425, '', 'start')}`;
  if (kind === 'rotate') return `<path class="wet-rotate" d="M470 205a30 12 0 1 1-1 0" marker-end="url(#cvd-arrowhead)"/>${cvdNote('Cathode rotates', 470, 160, '', 'middle')}`;
  return cvdNote('No agitation: natural convection only', 310, 425, '', 'middle');
}

function wetDrawPlating(s, r, film, anim) {
  const anodize = r.recipe.method === 'anodize';
  const pulse = r.recipe.method === 'pulse';
  const ion = anodize ? 'H⁺' : r.recipe.metal === 'Ag' ? '[Ag(L)ₙ]' : `${r.recipe.metal}²⁺`;
  const deltaPx = anodize ? 0 : Math.max(5, Math.min(34, r.delta * 1e6 / 5));
  const bubbles = !anodize && r.load > 0.8 ? wetBubbles(447, 360, 10, 'h2', anim, 6, 170) : anodize ? wetBubbles(166, 360, 8, 'h2', anim, 5, 160) : '';
  const lines = anodize
    ? [`U = ${cvdFmt(r.U, 1)} V`, `j = ${cvdFmt(r.j, 2)} A/dm²`]
    : pulse ? [`j_p = ${cvdFmt(s.jp, 1)} A/dm² · θ = ${cvdFmt(s.duty)} %`, `t_on = ${r.tOn < 1e-3 ? `${cvdFmt(r.tOn * 1e6)} µs` : `${cvdFmt(r.tOn * 1e3, 1)} ms`}`]
      : [`j = ${cvdFmt(s.j, 1)} A/dm²`, `U = ${cvdFmt(r.cell.total, 2)} V`];
  const film2 = anodize ? `<rect x="452" y="186" width="5" height="188" fill="${film}"/>` : `<rect x="436" y="186" width="5" height="188" fill="${film}"/>`;
  return `${cvdDefs}${wetDefs}
    <rect class="wet-tank" x="110" y="160" width="400" height="250" rx="10"/>
    <rect x="112" y="190" width="396" height="218" rx="8" fill="url(#wet-liquid)"/>
    ${anodize ? '' : `<rect class="wet-nernst" x="${441 - deltaPx}" y="190" width="${deltaPx}" height="186"/>`}
    <rect class="wet-anode" x="158" y="180" width="16" height="196" rx="2"/>
    <rect class="wet-cathode" x="441" y="180" width="11" height="196" rx="2"/>${film2}
    ${cvdFlow('wet-ions', 'M180 230H432M180 300H432M180 350H432', 'precursor', 12, 4, anim)}
    ${bubbles}
    ${wetAgitation(anodize ? 'air' : s.agitation, anim)}
    ${wetSupply(215, 30, pulse ? 'Pulse rectifier' : 'DC supply', lines)}
    <path class="cvd-line" d="M215 60H166V180M405 60H446V180"/>
    <text class="wet-pole" x="166" y="${anodize ? 112 : 112}" text-anchor="middle">${anodize ? '−' : '+'}</text>
    <text class="wet-pole" x="446" y="112" text-anchor="middle">${anodize ? '+' : '−'}</text>
    ${pulse ? `<path class="wet-wave" d="M245 ${34 + 50}h0" />` : ''}
    ${cvdNote(anodize ? 'Cathode (Pb)' : `Anode (${r.recipe.metal})`, 150, 152, '', 'end')}
    ${cvdNote(anodize ? 'Al part = anode' : 'Workpiece = cathode', 470, 152, '', 'start')}
    ${anodize ? cvdNote(`${r.recipe.electrolyte}`, 310, 210, '', 'middle') : cvdNote(`Nernst layer δN ≈ ${cvdFmt(r.delta * 1e6)} µm`, 425, 372, '', 'end')}
    ${cvdNote(ion, 300, 222, '', 'middle')}
    ${!anodize && r.load > 0.8 ? cvdNote('H₂ bubbles', 470, 250, '', 'start') : ''}
    ${anodize ? cvdNote('H₂', 186, 250, '', 'start') : ''}
    ${wetHeater(150, 430, 330, s.T)}`;
}

function wetDrawElectroless(s, r, film, anim) {
  const disp = r.recipe.method === 'displace';
  const plating = disp || r.started;
  const h2 = !disp && plating && r.rate > 0.2 ? wetBubbles(310, 330, 12, 'h2', anim, 30, 150) : '';
  const decomp = !disp && r.instability > 4 ? Array.from({ length: 30 }, (_, i) => `<circle class="wet-precip" cx="${150 + (i * 47) % 320}" cy="${230 + (i * 29) % 150}" r="2"/>`).join('') : '';
  const pd = s.activation === 'pd' ? Array.from({ length: 16 }, (_, i) => `<circle class="wet-pd" cx="${282 + (i % 2) * 52}" cy="${200 + i * 9}" r="2"/>`).join('') : '';
  return `${cvdDefs}${wetDefs}
    <rect class="wet-tank" x="100" y="180" width="420" height="230" rx="10"/>
    <rect x="102" y="200" width="416" height="208" rx="8" fill="url(#wet-oil)"/>
    <path class="wet-beaker" d="M140 150V385q0 12 12 12H468q12 0 12-12V150"/>
    <rect x="142" y="190" width="336" height="205" rx="6" fill="url(#wet-liquid)"/>
    <path class="cvd-line" d="M310 70V160M260 160H360"/>
    <rect class="wet-part" x="280" y="160" width="60" height="160" rx="4"/>
    <rect x="276" y="176" width="4" height="144" fill="${film}"/><rect x="340" y="176" width="4" height="144" fill="${film}"/>
    <rect x="280" y="318" width="60" height="4" fill="${film}"/>
    ${pd}${h2}${decomp}
    <rect class="wet-thermo" x="430" y="110" width="8" height="200" rx="4"/><circle class="wet-thermo-bulb" cx="434" cy="314" r="9"/>
    ${cvdNote(`${cvdFmt(s.T)} °C`, 446, 120, '', 'start')}
    ${cvdNote(r.recipe.method === 'displace' ? r.recipe.reaction : `Reducing agent: ${r.recipe.reducer}`, 310, 60, '', 'middle')}
    ${cvdNote('No power supply', 160, 120, '', 'start')}
    ${cvdNote('Part on rack', 350, 150, '', 'start')}
    ${!disp && plating && r.rate > 0.2 ? cvdNote('H₂ from the reaction', 160, 230, '', 'start') : ''}
    ${s.activation === 'pd' ? cvdNote('Pd nuclei (catalyst)', 270, 345, '', 'end') : ''}
    ${!plating ? cvdNote('No reaction: surface not catalytic', 310, 370, '', 'middle') : ''}
    ${decomp ? cvdNote('Bath decomposing', 470, 370, '', 'end') : ''}
    ${cvdNote('Water bath on hot plate', 310, 440, '', 'middle')}`;
}

// --- Sol-gel coating: dip and spin -------------------------------------------
// Both drawings follow the run progress q (0–1): each coating cycle, then firing
// in the last fifth. Without a run (q = null) a representative moment is shown.
// The time axis is compressed; thicknesses come from the model.

const wetClamp01 = (u) => Math.max(0, Math.min(1, u));
const wetMix = (a, b, u) => a + (b - a) * u;
const wetEase = (u) => { const x = wetClamp01(u); return x * x * (3 - 2 * x); };
const wetLogMix = (a, b, u) => Math.exp(wetMix(Math.log(a), Math.log(b), wetClamp01(u)));
const wetHash = (i, k) => { const x = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); };
const WET_SOL_N = 1.38; // ethanol-rich sol, approximate

function wetCoatSchedule(q, layers, still) {
  if (q == null) return { layer: layers - 1, u: still, fire: 0, still: true };
  const coatEnd = 0.8;
  if (q >= coatEnd) return { layer: layers - 1, u: 1, fire: (q - coatEnd) / (1 - coatEnd) };
  const x = q / coatEnd * layers;
  const layer = Math.min(layers - 1, Math.floor(x));
  return { layer, u: x - layer, fire: 0 };
}

// Thicknesses in nm: dried gel per coating (before firing) and fired per coating.
function wetCoatThickness(s, r) {
  const gel = wetSolGel({ ...s, Tfire: 25 }, r.recipe).perLayer * 1e9;
  return { wet: r.wet * 1e9, gel, fired: r.perLayer * 1e9 };
}

function wetLcd(x, y, w, label, value, unit = '') {
  return `<g class="cvd-mfc"><rect x="${x}" y="${y}" width="${w}" height="44" rx="5"/>
    <text x="${x + w / 2}" y="${y + 14}" text-anchor="middle">${label}</text>
    <rect class="cvd-lcd" x="${x + 5}" y="${y + 20}" width="${w - 10}" height="19" rx="2"/>
    <text class="cvd-lcd-digits" x="${x + w / 2}" y="${y + 34}" text-anchor="middle">${value}${unit ? `<tspan class="cvd-lcd-unit" dx="2">${unit}</tspan>` : ''}</text></g>`;
}
const wetNmText = (nm) => (nm >= 1000 ? [cvdFmt(nm / 1000, nm >= 10000 ? 0 : 1), 'µm'] : [cvdFmt(nm), 'nm']);

function wetFurnace(x, y, s, fire) {
  const glow = fire > 0 ? Math.sin(Math.PI * Math.min(1, fire * 1.1)) : 0;
  return `<g class="wet-furnace"><rect x="${x}" y="${y}" width="150" height="44" rx="7" class="wet-furnace-body"/>
    <rect x="${x + 6}" y="${y + 30}" width="138" height="8" rx="3" fill="#ff8a3d" opacity="${(0.15 + 0.85 * glow).toFixed(2)}"/>
    <text class="cvd-box-title" x="${x + 10}" y="${y + 17}">Firing</text>
    <text class="cvd-box-value" x="${x + 70}" y="${y + 17}">${cvdFmt(s.Tfire)} °C</text></g>`;
}

// Interference tint of a film; thick liquid films show no colour fringes.
const wetTint = (tint, nm, n) => (nm > 1600 ? '#9cc7e6' : tint(nm, n));

function wetDrawDip(s, r, film, anim, phase, { q = null, t = 0, tint = () => film } = {}) {
  const layers = s.layers;
  const sch = wetCoatSchedule(q, layers, 0.62);
  const th = wetCoatThickness(s, r);
  const perLayer = wetMix(th.gel, th.fired, sch.fire);
  const done = sch.layer * perLayer; // earlier coatings
  // Slide travel: raised (top 40) ↔ lowered (top 185); the bath surface is at y = 300.
  const top0 = 40, top1 = 185, H = 210, surface = 300, dryLen = 42;
  const u = sch.u;
  const stage = u < 0.18 ? 'down' : u < 0.28 ? 'dwell' : u < 0.85 ? 'up' : 'dry';
  const top = q === 0 ? top0 : stage === 'down' ? wetMix(top0, top1, wetEase(u / 0.18)) : stage === 'dwell' ? top1 : stage === 'up' ? wetMix(top1, top0, (u - 0.28) / 0.57) : top0;
  const bottom = top + H;
  const bandTop = bottom - (top1 + H - surface); // coated band: the part of the slide that was immersed
  const started = q !== 0;
  const thisCoatOut = started && (stage === 'up' || stage === 'dry');
  // Part of the current coating already out of the bath, and its wet zone.
  const outLen = thisCoatOut ? Math.max(0, Math.min(surface, bottom) - bandTop) : 0;
  const wetShrink = stage === 'dry' ? 1 - wetClamp01((u - 0.85) / 0.1) : 1;
  const wetLen = Math.min(dryLen, outLen) * wetShrink;
  const wetBottom = Math.min(surface, bottom);
  const dried = done + (thisCoatOut ? perLayer : 0);
  const sub = s.substrate === 'glass' ? 'glass' : '';
  const prevColour = done > 0 ? wetTint(tint, done, r.n) : null;
  const newColour = wetTint(tint, done + perLayer, r.n);
  // Coloured bands on the slide face.
  let bands = '';
  if (prevColour) bands += `<rect x="275" y="${bandTop.toFixed(1)}" width="70" height="${(bottom - bandTop).toFixed(1)}" fill="${prevColour}" opacity=".9"/>`;
  if (thisCoatOut) {
    const freshTop = bandTop, freshBottom = wetBottom - wetLen;
    if (freshBottom > freshTop) bands += `<rect x="275" y="${freshTop.toFixed(1)}" width="70" height="${(freshBottom - freshTop).toFixed(1)}" fill="${newColour}"/>`;
    // Wet zone: the film thins from the entrained thickness to the gel, so colour fringes run across it.
    const n = 10;
    for (let i = 0; i < n && wetLen > 0.5; i++) {
      const f0 = i / n, f1 = (i + 1) / n;
      const nm = done + wetLogMix(th.wet, th.gel, 1 - (f0 + f1) / 2);
      bands += `<rect x="275" y="${(wetBottom - wetLen * f1).toFixed(1)}" width="70" height="${(wetLen / n + 0.6).toFixed(1)}" fill="${wetTint(tint, nm, WET_SOL_N)}"/>`;
    }
  }
  // Solvent vapour leaving the wet zone.
  const vapour = (anim && wetLen > 4) ? Array.from({ length: 10 }, (_, i) => {
    const life = ((t * 0.7 + wetHash(i, 1)) % 1);
    const x = 275 + 70 * wetHash(i, 2) + 8 * Math.sin(t * 2 + i);
    const y = wetBottom - wetLen * wetHash(i, 3) - 34 * life;
    return `<circle class="wet-vapour" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.6 + 2 * life).toFixed(1)}" opacity="${(0.55 * (1 - life)).toFixed(2)}"/>`;
  }).join('') : '';
  // A drop drains from the lower edge once the slide is out.
  const drop = started && stage === 'dry' ? `<path class="wet-drop" d="M296 ${bottom}q14 ${(10 * (1 - wetClamp01((u - 0.85) / 0.15))).toFixed(1)} 28 0Z"/>` : '';
  const immersed = bottom > surface;
  const meniscus = immersed ? `<path class="wet-meniscus" d="M248 ${surface}q24 0 27 ${stage === 'up' ? -12 : -6}M372 ${surface}q-24 0-27 ${stage === 'up' ? -12 : -6}"/>
    <path class="wet-meniscus" d="M275 ${surface - (stage === 'up' ? 9 : 4)}q35 ${stage === 'up' ? 6 : 3} 70 0"/>` : '';
  // Carriage, lead screw and arm.
  const screw = Array.from({ length: 26 }, (_, i) => { const y = 46 + ((i * 15 + top * 0.6) % 375); return `<path class="wet-thread" d="M472 ${y.toFixed(1)}l16 5"/>`; }).join('');
  const speedText = stage === 'up' && started ? cvdFmt(s.U, s.U < 1 ? 2 : 1) : stage === 'down' && started ? 'fast' : '0';
  const stageName = !started ? 'Ready' : sch.fire > 0 ? 'Firing' : { down: 'Immersing', dwell: 'Dwell', up: 'Withdrawing', dry: 'Drying' }[stage];
  return `${cvdDefs}${wetDefs}
    <rect class="wet-frame" x="470" y="30" width="20" height="395" rx="3"/>${screw}
    <rect class="cvd-box-frame wet-motor" x="440" y="12" width="80" height="26" rx="5"/>
    <text class="wet-label" x="480" y="30" text-anchor="middle">Motor</text>
    <rect class="wet-carriage" x="456" y="${(top - 30).toFixed(1)}" width="48" height="24" rx="4"/>
    <path class="cvd-line" d="M456 ${(top - 18).toFixed(1)}H310V${(top + 2).toFixed(1)}"/>
    <rect class="wet-clamp" x="296" y="${(top - 4).toFixed(1)}" width="28" height="14" rx="2"/>
    <rect class="wet-substrate ${sub}" x="275" y="${top.toFixed(1)}" width="70" height="${H}" rx="2"/>
    ${bands}
    <rect x="190" y="${surface}" width="240" height="${410 - surface}" fill="url(#wet-sol)" class="wet-sol-bath"/>
    <path class="wet-beaker" d="M190 255V402q0 8 8 8H422q8 0 8-8V255"/>
    ${meniscus}${drop}${vapour}
    ${wetDipInset(s, r, stage, started, anim, t, tint, done, th)}
    ${wetLcd(512, 60, 100, 'Withdrawal U', speedText, speedText === 'fast' || speedText === '0' ? '' : 'mm/s')}
    ${wetLcd(512, 116, 100, 'Film h', ...wetNmText(dried))}
    ${wetLcd(512, 172, 100, `Coating ${Math.min(layers, sch.layer + 1)} of ${layers}`, stageName)}
    ${wetFurnace(30, 400, s, sch.fire)}
    ${cvdNote('Sol', 420, 395, '', 'end')}
    ${thisCoatOut && wetLen > 26 ? cvdNote('Drying line', 352, wetBottom - wetLen + 4, '', 'start') : ''}
    ${thisCoatOut && wetLen > 26 ? cvdNote('Wet film', 352, wetBottom - 6, '', 'start') : ''}
    ${cvdNote('Time compressed', 562, 236, '', 'middle')}`;
}

// Side view of the meniscus during withdrawal, enlarged (after Brinker et al.).
function wetDipInset(s, r, stage, started, anim, t, tint, done, th) {
  const cx = 100, cy = 160, R = 76, wall = 92, wall2 = 108, level = 205, contact = 182, dryY = 104;
  const up = started && stage === 'up';
  const filmColour = wetTint(tint, done + th.gel, r.n);
  const wedge = (side) => {
    const x = side < 0 ? wall : wall2, k = side;
    return `<path class="wet-entrained" d="M${x} ${contact}C${x + 9 * k} ${contact - 10} ${x + 4 * k} ${dryY + 25} ${x + 2 * k} ${dryY}L${x} ${dryY}Z"/>
      <rect x="${side < 0 ? x - 2 : x}" y="${cy - R}" width="2" height="${dryY - (cy - R)}" fill="${filmColour}"/>`;
  };
  const bath = `<path class="wet-sol-side" d="M20 ${level}H${wall - 18}Q${wall - 4} ${level} ${wall} ${up ? contact : level - 8}V260H20Z"/>
    <path class="wet-sol-side" d="M220 ${level}H${wall2 + 18}Q${wall2 + 4} ${level} ${wall2} ${up ? contact : level - 8}V260H220Z"/>`;
  // Streamlines: liquid next to the wall is dragged up into the film; further out it turns back at the stagnation point.
  const flow = up && anim ? Array.from({ length: 14 }, (_, i) => {
    const side = i % 2 ? 1 : -1, inner = i % 4 < 2;
    const life = (t * 0.45 + wetHash(i, 4)) % 1;
    const x0 = side < 0 ? wall : wall2;
    let x, y;
    if (inner) { x = x0 + side * 3; y = wetMix(250, contact - 8, life); }
    else {
      const a = life * Math.PI; // up, then away and down
      x = x0 + side * (12 + 14 * (1 - Math.cos(a)) / 2 + 6 * Math.sin(a));
      y = wetMix(250, level + 4, Math.sin(a));
    }
    return `<circle class="wet-flow-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2"/>`;
  }).join('') : '';
  const vapour = up && anim ? Array.from({ length: 8 }, (_, i) => {
    const side = i % 2 ? 1 : -1, life = (t * 0.6 + wetHash(i, 5)) % 1;
    const x0 = side < 0 ? wall - 4 : wall2 + 4;
    const y0 = wetMix(contact - 6, dryY + 6, wetHash(i, 6));
    return `<circle class="wet-vapour" cx="${(x0 + side * 22 * life).toFixed(1)}" cy="${(y0 - 10 * life).toFixed(1)}" r="${(1.5 + life).toFixed(1)}" opacity="${(0.6 * (1 - life)).toFixed(2)}"/>`;
  }).join('') : '';
  return `<defs><clipPath id="wet-inset-clip"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>
    <g class="wet-inset"><circle cx="${cx}" cy="${cy}" r="${R}" class="wet-inset-bg"/>
    <g clip-path="url(#wet-inset-clip)">
      <rect class="wet-substrate" x="${wall}" y="${cy - R}" width="${wall2 - wall}" height="${2 * R}"/>
      ${bath}${up ? wedge(-1) + wedge(1) : ''}${flow}${vapour}
      ${up ? `<path class="wet-drying-line" d="M${wall - 22} ${dryY}H${wall2 + 22}"/>` : ''}
      ${up ? `<circle class="wet-stagnation" cx="${wall - 15}" cy="${level - 2}" r="2.6"/><circle class="wet-stagnation" cx="${wall2 + 15}" cy="${level - 2}" r="2.6"/>` : ''}
      <path class="wet-arrow" d="M${cx} ${cy + 40}V${cy - 8}" marker-end="url(#cvd-arrowhead)" opacity="${up ? 1 : 0}"/>
    </g><circle cx="${cx}" cy="${cy}" r="${R}" class="wet-inset-ring"/></g>
    ${cvdNote('Meniscus, side view', cx, cy + R + 18, '', 'middle', '(enlarged)')}
    ${up ? cvdNote('Drying line', cx + R + 6, dryY + 4, `M${cx + R + 4} ${dryY}H${wall2 + 24}`, 'start') : ''}
    ${up ? cvdNote('Stagnation', cx + R + 6, level + 12, `M${cx + R + 4} ${level + 8}L${wall2 + 18} ${level}`, 'start', 'point') : ''}
    ${up ? cvdNote('Entrained', cx + R + 6, contact - 22, `M${cx + R + 4} ${contact - 26}L${wall2 + 6} ${contact - 26}`, 'start', 'film') : ''}`;
}

function wetDrawSpin(s, r, film, anim, phase, { q = null, t = 0, tint = () => film } = {}) {
  const layers = s.layers;
  const sch = wetCoatSchedule(q, layers, 0.45);
  const th = wetCoatThickness(s, r);
  const perLayer = wetMix(th.gel, th.fired, sch.fire);
  const done = sch.layer * perLayer;
  const started = q !== 0;
  const u = started ? sch.u : 0;
  const cx = 300, cy = 250, R = 150, k = 0.3; // wafer centre, radius, view tilt
  const P = (rad, a) => [cx + rad * Math.cos(a), cy + rad * Math.sin(a) * k];
  // Spin profile per coating: dispense, spin-up, spin-off (outflow), evaporation, stop.
  const w = u < 0.2 ? 0 : u < 0.3 ? (u - 0.2) / 0.1 : u < 0.85 ? 1 : 1 - (u - 0.85) / 0.15;
  const W = u < 0.2 ? 0 : u < 0.3 ? 0.5 * (u - 0.2) ** 2 / 0.1 : u < 0.85 ? 0.05 + (u - 0.3) : 0.6 + (u - 0.85) - 0.5 * (u - 0.85) ** 2 / 0.15;
  const theta = sch.still ? 0.7 : 2 * Math.PI * 9 * W;
  const stage = !started ? 'Ready' : sch.fire > 0 ? 'Firing' : u < 0.2 ? 'Dispense' : u < 0.3 ? 'Spin-up' : u < 0.6 ? 'Spin-off' : u < 0.85 ? 'Evaporation' : 'Stop';
  // Liquid on the wafer: puddle radius and thickness (outflow after Emslie, Bonner and Peck; time compressed).
  const h0 = 20000;
  const puddle = !started ? 0 : u < 0.2 ? 0.55 * Math.sqrt(u / 0.2) : u < 0.3 ? wetMix(0.55, 1, (u - 0.2) / 0.1) : 1;
  const kappa = (h0 / th.wet) ** 2 - 1;
  const h = !started ? 0 : u < 0.3 ? h0 : u < 0.6 ? h0 / Math.sqrt(1 + kappa * (u - 0.3) / 0.3) : u < 0.85 ? wetLogMix(th.wet, th.gel, (u - 0.6) / 0.25) : th.gel;
  const current = sch.fire > 0 ? perLayer : h;
  const total = done + current;
  const sub = s.substrate === 'glass' ? 'glass' : '';
  const dryAbove = done > 0 ? wetTint(tint, done, r.n) : null;
  const nLiquid = u >= 0.85 || sch.fire > 0 ? r.n : WET_SOL_N;
  const filmFill = puddle > 0 ? wetTint(tint, total, nLiquid) : null;
  const ellipse = (rad, attrs) => `<ellipse cx="${cx}" cy="${cy}" rx="${rad.toFixed(1)}" ry="${(rad * k).toFixed(1)}" ${attrs}/>`;
  // Radial striations and the wafer notch turn with the wafer.
  const marks = Array.from({ length: 6 }, (_, i) => {
    const a = theta + i * Math.PI / 3, [x1, y1] = P(R * 0.25, a), [x2, y2] = P(R * 0.9, a);
    return `<path class="wet-striation" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  }).join('');
  const [nx, ny] = P(R - 4, theta);
  const notch = `<circle class="wet-notch" cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="4"/>`;
  // Droplets thrown off the edge fly tangentially to the bowl wall.
  const fling = started && !sch.fire ? Array.from({ length: 22 }, (_, i) => {
    const launch = 0.3 + 0.32 * (i / 22) ** 1.6; // fewer as the outflow slows
    const flight = (u - launch) / 0.035;
    if (flight < 0 || flight > 1) return '';
    const a = 2 * Math.PI * wetHash(i, 7);
    const sx = R * Math.cos(a) - 70 * flight * Math.sin(a) + 18 * flight * Math.cos(a);
    const sy = R * Math.sin(a) + 70 * flight * Math.cos(a) + 18 * flight * Math.sin(a);
    return `<circle class="wet-fling" cx="${(cx + sx).toFixed(1)}" cy="${(cy + sy * k).toFixed(1)}" r="${(2.6 - flight).toFixed(1)}" opacity="${(1 - flight * 0.6).toFixed(2)}"/>`;
  }).join('') : '';
  const vapour = started && anim && u > 0.45 && u < 0.92 && !sch.fire ? Array.from({ length: 14 }, (_, i) => {
    const life = (t * 0.6 + wetHash(i, 8)) % 1;
    const [x, y] = P(R * 0.9 * Math.sqrt(wetHash(i, 9)), 2 * Math.PI * wetHash(i, 10));
    return `<circle class="wet-vapour" cx="${(x + 6 * Math.sin(t + i)).toFixed(1)}" cy="${(y - 6 - 46 * life).toFixed(1)}" r="${(1.8 + 2.4 * life).toFixed(1)}" opacity="${(0.5 * (1 - life)).toFixed(2)}"/>`;
  }).join('') : '';
  // Dispense nozzle and falling sol.
  const nozzleIn = started && u < 0.24 && !sch.fire;
  const nozzleX = nozzleIn ? cx : cx + 165;
  const stream = started && u < 0.18 && !sch.fire ? Array.from({ length: 6 }, (_, i) => {
    const y = 132 + ((t * 160 + i * 20) % 118);
    return `<circle class="wet-fling" cx="${cx}" cy="${y.toFixed(1)}" r="3.2"/>`;
  }).join('') : '';
  const rpm = Math.round(s.rpm * w);
  const bead = filmFill && u >= 0.3 && u < 0.85 ? ellipse(R * 0.965, `fill="none" stroke="#cfe6f5" stroke-opacity=".55" stroke-width="3"`) : '';
  return `${cvdDefs}${wetDefs}
    <path class="wet-bowl" d="M${cx - 215} ${cy}V${cy + 95}q0 18 18 18H${cx + 197}q18 0 18-18V${cy}"/>
    ${ellipse(215, 'class="wet-bowl-rim back"')}
    <rect class="cvd-chuck" x="${cx - 22}" y="${cy + 6}" width="44" height="${300 + 60 - cy}"/>
    <rect class="wet-spin-motor" x="${cx - 60}" y="370" width="120" height="44" rx="6"/>
    <text class="wet-label" x="${cx}" y="397" text-anchor="middle">Spin motor</text>
    <ellipse class="wet-substrate ${sub}" cx="${cx}" cy="${cy + 4}" rx="${R}" ry="${R * k}"/>
    ${ellipse(R, `class="wet-substrate-top ${sub}"`)}
    ${dryAbove ? ellipse(R, `fill="${dryAbove}" opacity=".9"`) : ''}
    ${filmFill ? ellipse(R * puddle, `fill="${filmFill}" opacity="${u < 0.3 ? 0.85 : 0.95}"`) : ''}
    ${bead}${marks}${notch}${fling}${vapour}
    <path class="wet-bowl-front" d="M${cx - 215} ${cy}a215 ${215 * k} 0 0 0 430 0"/>
    <g class="wet-nozzle" transform="translate(${nozzleX - cx} ${nozzleIn ? 0 : -14})" opacity="${nozzleIn ? 1 : 0.55}"><path class="wet-pipette" d="M${cx - 8} 40h16v80l-8 12-8-12Z"/><path class="cvd-line" d="M${cx} 20V40"/></g>
    ${stream}
    ${wetLcd(512, 40, 100, 'Spin speed', cvdFmt(rpm), 'rpm')}
    ${wetLcd(512, 96, 100, 'Film h', ...wetNmText(total))}
    ${wetLcd(512, 152, 100, `Coating ${Math.min(layers, sch.layer + 1)} of ${layers}`, stage)}
    ${wetFurnace(30, 400, s, sch.fire)}
    ${cvdNote('Catch bowl', cx - 200, cy + 88, '', 'start')}
    ${cvdNote('Vacuum chuck', cx + 30, cy + 100, '', 'start')}
    ${nozzleIn ? cvdNote('Sol dispense', cx + 16, 70, '', 'start') : ''}
    ${fling ? cvdNote('Excess sol', cx + 200, cy + 76, '', 'end', 'thrown off') : ''}
    ${vapour ? cvdNote('Solvent evaporates', cx - R, cy - 70, '', 'start') : ''}
    ${cvdNote('Time compressed,', 562, 214, '', 'middle', 'rotation slowed')}`;
}

function wetDrawCbd(s, r, film, anim) {
  const milky = r.mode?.key === 'powder' ? 0.55 : r.mode?.key === 'cluster' ? 0.25 : 0.08;
  const particles = Array.from({ length: Math.round(60 * milky) }, (_, i) => `<circle class="wet-precip yellow" cx="${180 + (i * 53) % 260}" cy="${215 + (i * 31) % 160}" r="1.8"/>`).join('');
  return `${cvdDefs}${wetDefs}
    <rect class="wet-tank" x="110" y="190" width="400" height="220" rx="10"/>
    <rect x="112" y="210" width="396" height="198" rx="8" fill="url(#wet-oil)"/>
    <path class="wet-beaker" d="M160 150V385q0 12 12 12H448q12 0 12-12V150"/>
    <rect x="162" y="200" width="296" height="195" rx="6" fill="url(#wet-liquid)"/>
    <rect x="162" y="200" width="296" height="195" rx="6" class="wet-cloud" style="opacity:${milky}"/>
    ${particles}
    <path class="cvd-line" d="M250 100V170M370 100V170M230 100H390"/>
    ${[250, 370].map((x) => `<rect class="wet-substrate glass" x="${x - 6}" y="170" width="12" height="170"/><rect x="${x - 9}" y="200" width="3" height="140" fill="${film}"/><rect x="${x + 6}" y="200" width="3" height="140" fill="${film}"/>`).join('')}
    ${s.stir === 'on' ? `<rect class="wet-stirbar" x="285" y="380" width="50" height="9" rx="4">${anim ? '<animateTransform attributeName="transform" type="rotate" from="0 310 384" to="360 310 384" dur="0.9s" repeatCount="indefinite"/>' : ''}</rect>` : ''}
    <rect class="wet-thermo" x="420" y="110" width="8" height="200" rx="4"/><circle class="wet-thermo-bulb" cx="424" cy="314" r="9"/>
    ${cvdNote(`${cvdFmt(s.T)} °C`, 436, 120, '', 'start')}
    ${cvdNote('Substrates', 200, 140, '', 'end')}
    ${cvdNote('Cd²⁺ + NH₃ + thiourea', 310, 60, '', 'middle')}
    ${cvdNote(r.mode.label, 310, 80, '', 'middle')}
    ${cvdNote('Oil bath on stirring hot plate', 310, 440, '', 'middle')}`;
}

function wetDrawSilar(s, r, film, anim, phase) {
  const beakers = [['Cd²⁺', 'cation'], ['H₂O', 'rinse'], ['S²⁻', 'anion'], ['H₂O', 'rinse']];
  const at = phase ?? 0;
  return `${cvdDefs}${wetDefs}
    ${beakers.map(([label, cls], i) => {
    const x = 70 + i * 130;
    return `<rect class="wet-beaker-fill ${cls}" x="${x}" y="300" width="100" height="90" rx="6"/>
      <path class="wet-beaker" d="M${x} 270V382q0 8 8 8H${x + 92}q8 0 8-8V270"/>
      <text class="wet-label" x="${x + 50}" y="420" text-anchor="middle">${label}</text>
      ${i === at ? `<rect class="wet-substrate glass" x="${x + 44}" y="230" width="12" height="130"/><rect x="${x + 41}" y="250" width="3" height="110" fill="${film}"/><rect x="${x + 56}" y="250" width="3" height="110" fill="${film}"/>` : ''}`;
  }).join('')}
    <path class="cvd-line" d="M60 120H580"/>
    <path class="cvd-line" d="M${70 + at * 130 + 50} 120V230"/>
    ${cvdNote('Dipping arm', 320, 100, '', 'middle')}
    ${cvdNote(`Cycle: ${cvdFmt(s.tA)} s + ${cvdFmt(s.rinse)} s + ${cvdFmt(s.tB)} s + ${cvdFmt(s.rinse)} s`, 320, 160, '', 'middle')}`;
}

export function wetCellMarkup(settings, rates, filmColour, { animate = false, phase = null, coat = {} } = {}) {
  const m = rates.recipe.method;
  const draw = { dc: wetDrawPlating, pulse: wetDrawPlating, anodize: wetDrawPlating, eless: wetDrawElectroless, displace: wetDrawElectroless,
    dip: wetDrawDip, spin: wetDrawSpin, cbd: wetDrawCbd, silar: wetDrawSilar }[m];
  return `<svg viewBox="0 0 620 465" role="img" aria-label="Schematic ${rates.recipe.label} set-up">${draw(settings, rates, filmColour, animate, phase, coat)}</svg>`;
}
