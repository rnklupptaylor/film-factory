// Schematic cells and baths for The Wet Lab. Drawings are not to scale.
import { cvdNote, cvdBox, cvdFlow, cvdDefs, cvdFmt } from './cvd-chamber.mjs';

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

function wetDrawDip(s, r, film, anim) {
  const y = anim ? `<animateTransform attributeName="transform" type="translate" from="0 30" to="0 -30" dur="6s" repeatCount="indefinite"/>` : '';
  return `${cvdDefs}${wetDefs}
    <rect class="wet-frame" x="430" y="40" width="20" height="360"/>
    <rect class="cvd-box-frame wet-motor" x="380" y="40" width="120" height="44" rx="6"/>
    <text class="wet-label" x="440" y="67" text-anchor="middle">Motor stage</text>
    <g>${y}
      <path class="cvd-line" d="M440 84V120H310V150"/>
      <rect class="wet-substrate" x="298" y="150" width="24" height="200"/>
      <rect x="292" y="150" width="6" height="150" fill="${film}"/><rect x="322" y="150" width="6" height="150" fill="${film}"/>
    </g>
    <rect class="wet-beaker-fill" x="200" y="300" width="220" height="100" rx="6" fill="url(#wet-sol)"/>
    <path class="wet-beaker" d="M200 270V392q0 8 8 8H412q8 0 8-8V270"/>
    <path class="wet-meniscus" d="M270 300q20 0 22-14M350 300q-20 0-22-14"/>
    <path class="wet-arrow" d="M250 250V170" marker-end="url(#cvd-arrowhead)"/>
    ${cvdNote(`U = ${cvdFmt(s.U, 2)} mm/s`, 240, 210, '', 'end')}
    ${cvdNote('Sol', 410, 380, '', 'end')}
    ${cvdNote('Drying line', 340, 250, '', 'start')}
    ${cvdNote('Entrained film', 340, 200, '', 'start')}
    ${cvdBox(40, 330, 140, 'Firing', `${cvdFmt(s.Tfire)} °C`)}
    ${cvdNote(`${s.layers} coating${s.layers > 1 ? 's' : ''}`, 110, 395, '', 'middle')}`;
}

function wetDrawSpin(s, r, film, anim) {
  const period = Math.max(0.4, 60 / s.rpm * 10); // slowed down for display
  const orbit = 'M440 288a130 16 0 1 1 -260 0a130 16 0 1 1 260 0';
  return `${cvdDefs}${wetDefs}
    <path class="wet-bowl" d="M120 230V350q0 14 14 14H486q14 0 14-14V230"/>
    <rect class="cvd-chuck" x="290" y="300" width="40" height="70"/>
    <ellipse class="wet-substrate" cx="310" cy="292" rx="130" ry="16"/>
    <ellipse cx="310" cy="286" rx="130" ry="16" fill="${film}"/>
    <ellipse cx="310" cy="286" rx="130" ry="16" fill="none" stroke="var(--line)"/>
    ${anim ? `<circle r="4" class="wet-mark"><animateMotion dur="${period.toFixed(2)}s" repeatCount="indefinite" path="${orbit.replace('288', '286')}"/></circle>` : '<circle cx="420" cy="295" r="4" class="wet-mark"/>'}
    <path class="wet-pipette" d="M300 120h20v60l-10 18-10-18Z"/>
    ${anim ? `<circle class="cvd-droplet" cx="310" cy="210" r="5"><animate attributeName="cy" from="205" to="280" dur="1s" repeatCount="indefinite"/></circle>` : ''}
    ${anim ? wetBubbles(170, 286, 4, 'fling', anim, 30, 40) + wetBubbles(450, 286, 4, 'fling', anim, 30, 40) : ''}
    <path class="wet-rotate" d="M230 330a80 16 0 1 0 160 0" marker-end="url(#cvd-arrowhead)"/>
    ${cvdNote(`ω = ${cvdFmt(s.rpm)} rpm`, 310, 400, '', 'middle')}
    ${cvdNote('Vacuum chuck', 340, 360, '', 'start')}
    ${cvdNote('Sol drop', 330, 140, '', 'start')}
    ${cvdNote('Excess sol flung off', 120, 220, '', 'start')}
    ${cvdBox(440, 60, 140, 'Firing', `${cvdFmt(s.Tfire)} °C`)}`;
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

export function wetCellMarkup(settings, rates, filmColour, { animate = false, phase = null } = {}) {
  const m = rates.recipe.method;
  const draw = { dc: wetDrawPlating, pulse: wetDrawPlating, anodize: wetDrawPlating, eless: wetDrawElectroless, displace: wetDrawElectroless,
    dip: wetDrawDip, spin: wetDrawSpin, cbd: wetDrawCbd, silar: wetDrawSilar }[m];
  return `<svg viewBox="0 0 620 465" role="img" aria-label="Schematic ${rates.recipe.label} set-up">${draw(settings, rates, filmColour, animate, phase)}</svg>`;
}
