// Schematic instruments for The Inspection Room. Drawings are not to scale.
import { cvdNote, cvdBox, cvdDefs, cvdFmt } from './cvd-chamber.mjs';

const chrDefs = `<defs>
  <marker id="chr-arrow-light" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#ffe07a"/></marker>
  <marker id="chr-arrow-xray" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#c9b6ff"/></marker>
  <marker id="chr-arrow-e" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#7fe0b5"/></marker>
  <marker id="chr-arrow-load" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#ffb27a"/></marker>
  <radialGradient id="chr-volume"><stop offset="0" stop-color="#7fe0ff" stop-opacity=".55"/><stop offset="1" stop-color="#7fe0ff" stop-opacity=".06"/></radialGradient>
</defs>`;

// Substrate block with a film (optionally only on the right half: a step).
function chrSample(x, y, w, filmPx, film, { step = false, h = 40 } = {}) {
  const fx = step ? x + w / 2 : x;
  const fw = step ? w / 2 : w;
  return `<rect class="chr-sample" x="${x}" y="${y}" width="${w}" height="${h}"/>
    <rect x="${fx}" y="${y - filmPx}" width="${fw}" height="${filmPx}" fill="${film}" class="chr-film"/>`;
}

const chrScan = (anim, from, to, dur) => (anim ? `<animateTransform attributeName="transform" type="translate" values="${from} 0;${to} 0;${from} 0" dur="${dur}s" repeatCount="indefinite"/>` : '');

function chrDrawStylus(s, d, film, anim) {
  const tipX = 230;
  return `${cvdDefs}${chrDefs}
    ${chrSample(70, 330, 480, 26, film, { step: true })}
    <g>${chrScan(anim, -120, 200, 8)}
      <path class="cvd-line" d="M${tipX} 250H470"/>
      <circle class="chr-part" cx="470" cy="250" r="9"/>
      <path class="chr-diamond" d="M${tipX - 9} 252L${tipX} 302L${tipX + 9} 252Z"/>
      <rect class="chr-part" x="500" y="225" width="70" height="50" rx="5"/>
      <path class="cvd-line" d="M479 250H500"/>
      <path class="chr-load" d="M${tipX} 175V240" marker-end="url(#chr-arrow-load)"/>
    </g>
    ${cvdNote(`Stylus force ${cvdFmt(s.force, 2)} mg`, 150, 170, '', 'start')}
    ${cvdNote(`Diamond tip, r = ${s.radius} µm`, 150, 330 - 50, '', 'end')}
    ${cvdNote('Pivot and LVDT height sensor', 600, 205, '', 'end')}
    ${cvdNote('Substrate', 190, 380, '', 'middle')}
    ${cvdNote('Film (masked edge)', 430, 380, '', 'middle')}
    ${cvdNote('Scan direction →', 310, 120, '', 'middle')}
    ${cvdBox(40, 40, 160, 'Scan', '400 µm, 0.5 µm steps', 'rf')}`;
}

function chrDrawCsi(s, d, film, anim) {
  const z = anim ? '<animateTransform attributeName="transform" type="translate" values="0 -8;0 8;0 -8" dur="3s" repeatCount="indefinite"/>' : '';
  return `${cvdDefs}${chrDefs}
    <rect class="chr-part" x="270" y="40" width="80" height="50" rx="5"/>
    <g>${z}
      <rect class="chr-part" x="285" y="130" width="50" height="40"/>
      <path class="cvd-line" d="M275 210h70M280 230h60"/>
      <rect class="chr-part" x="278" y="180" width="64" height="70" rx="8" fill-opacity=".4"/>
      <circle cx="310" cy="205" r="5" fill="#ffe07a"/>
    </g>
    <path class="chr-beam light" d="M90 150H300" marker-end="url(#chr-arrow-light)"/>
    <path class="chr-part" d="M290 140l30 20" stroke-width="3"/>
    <path class="chr-beam light" d="M310 165V300M302 300V96" />
    <circle class="cvd-lamp" cx="80" cy="150" r="14" fill="#fff6d0"/>
    ${chrSample(160, 320, 300, 26, film, { step: true })}
    ${cvdNote('Camera', 360, 70, '', 'start')}
    ${cvdNote('White LED', 80, 185, '', 'middle')}
    ${cvdNote('Beam splitter', 340, 140, '', 'start')}
    ${cvdNote(`${s.objectiveLabel}`, 360, 215, '', 'start')}
    ${cvdNote('Piezo z-scan ↕', 272, 200, '', 'end')}
    ${cvdNote('Reference mirror', 360, 235, '', 'start')}
    ${cvdNote('Substrate', 235, 380, '', 'middle')}
    ${cvdNote('Film', 385, 380, '', 'middle')}`;
}

function chrDrawSe(s, d, film) {
  const th = s.theta * Math.PI / 180;
  const cx0 = 310, cy0 = 300, L = 210;
  const sx = cx0 - L * Math.sin(th), sy = cy0 - L * Math.cos(th);
  const ex = cx0 + L * Math.sin(th), ey = sy;
  const at = (f, sign) => [cx0 + sign * L * f * Math.sin(th), cy0 - L * f * Math.cos(th)];
  const [px, py] = at(0.55, -1), [ax, ay] = at(0.55, 1);
  return `${cvdDefs}${chrDefs}
    ${chrSample(150, cy0, 320, 12, film)}
    <path class="cvd-dimension" d="M${cx0} ${cy0 - 12}V${cy0 - 180}"/>
    <path class="chr-beam light" d="M${sx} ${sy}L${cx0} ${cy0 - 12}" marker-end="url(#chr-arrow-light)"/>
    <path class="chr-beam light" d="M${cx0} ${cy0 - 12}L${ex} ${ey}" marker-end="url(#chr-arrow-light)"/>
    <circle class="cvd-lamp" cx="${sx}" cy="${sy}" r="14" fill="#fff6d0"/>
    <rect class="chr-part" x="${px - 16}" y="${py - 10}" width="32" height="20" transform="rotate(${-s.theta + 90} ${px} ${py})"/>
    <rect class="chr-part" x="${ax - 16}" y="${ay - 10}" width="32" height="20" transform="rotate(${s.theta - 90} ${ax} ${ay})"/>
    <rect class="chr-part" x="${ex - 22}" y="${ey - 22}" width="44" height="44" rx="6"/>
    <path class="chr-pol" d="M${px - 28} ${py - 4}l10 -22"/>
    <ellipse class="chr-pol" cx="${ax + 34}" cy="${ay - 14}" rx="12" ry="6" transform="rotate(-30 ${ax + 34} ${ay - 14})"/>
    <path class="cvd-dimension" d="M${cx0} ${cy0 - 72}A60 60 0 0 0 ${cx0 - 60 * Math.sin(th)} ${cy0 - 12 - 60 * Math.cos(th)}"/>
    ${cvdNote(`θ = ${cvdFmt(s.theta)}°`, cx0 - 30, cy0 - 90, '', 'end')}
    ${cvdNote('Lamp', sx, sy - 22, '', 'middle')}
    ${cvdNote('Polariser (linear)', px - 20, py + 30, '', 'end')}
    ${cvdNote('Compensator, analyser', ax + 20, ay + 30, '', 'start', 'Light now elliptically polarised')}
    ${cvdNote('Spectrometer', ex, ey - 30, '', 'middle')}
    ${cvdNote('Sample', cx0, cy0 + 60, '', 'middle')}
    ${cvdNote('ρ = r<tspan baseline-shift="sub" font-size="10">p</tspan>/r<tspan baseline-shift="sub" font-size="10">s</tspan> = tan Ψ e<tspan baseline-shift="super" font-size="10">iΔ</tspan>', 310, 430, '', 'middle')}`;
}

function chrDrawXrr(s, d, film, anim) {
  const tt = Math.max(0.3, s.angle ?? 1);
  const tilt = 2 + tt * 2.4; // exaggerated
  return `${cvdDefs}${chrDefs}
    <rect class="chr-part" x="30" y="${270 - 40}" width="80" height="50" rx="6"/>
    <path class="chr-part" d="M150 ${255 - 18}v14M150 ${255 + 4}v14M470 ${255 - 18}v14M470 ${255 + 4}v14" stroke-width="4"/>
    <path class="chr-beam xray" d="M110 ${255 + tilt * 1.6}L310 255" marker-end="url(#chr-arrow-xray)"/>
    <path class="chr-beam xray" d="M310 255L520 ${255 - tilt * 1.7}" marker-end="url(#chr-arrow-xray)"/>
    ${chrSample(190, 258, 240, 6, film, { h: 30 })}
    <rect class="chr-part" x="520" y="${255 - tilt * 1.7 - 22}" width="60" height="44" rx="6"/>
    <path class="cvd-dimension" d="M310 255H560"/>
    ${cvdNote('Cu Kα tube, λ = 0.154 nm', 24, 215, '', 'start')}
    ${cvdNote('Mirror and slits', 150, 300, '', 'middle')}
    ${cvdNote('Detector on the 2θ arm', 550, 300, '', 'middle')}
    ${cvdNote('Sample', 310, 320, '', 'middle')}
    ${cvdNote('Grazing angles drawn much larger than real (θ < 3°)', 310, 400, '', 'middle')}
    ${cvdNote('Q = 4π sin θ / λ', 310, 160, '', 'middle')}`;
}

function chrDrawXps(s, d, film, anim) {
  const th = s.takeoff * Math.PI / 180;
  const cx0 = 310, cy0 = 330;
  const ex = cx0 + 220 * Math.cos(th), ey = cy0 - 220 * Math.sin(th);
  const e = anim ? Array.from({ length: 4 }, (_, i) => `<circle r="3.5" class="chr-electron"><animateMotion dur="1.6s" begin="${-0.4 * i}s" repeatCount="indefinite" path="M${cx0} ${cy0 - 8}L${ex} ${ey}"/></circle>`).join('') : '';
  return `${cvdDefs}${chrDefs}
    <rect class="cvd-chamber" x="40" y="40" width="540" height="380" rx="24" fill-opacity=".35"/>
    ${chrSample(200, cy0, 220, 10, film)}
    <rect class="chr-part" x="70" y="90" width="80" height="50" rx="6" transform="rotate(35 110 115)"/>
    <path class="chr-beam xray" d="M140 150L${cx0} ${cy0 - 10}" marker-end="url(#chr-arrow-xray)"/>
    <path class="chr-beam electron" d="M${cx0} ${cy0 - 10}L${ex} ${ey}" marker-end="url(#chr-arrow-e)"/>${e}
    <path class="chr-part" d="M${ex - 40} ${ey - 10}a40 40 0 0 1 80 0z" transform="rotate(${-s.takeoff + 90} ${ex} ${ey})"/>
    <path class="cvd-dimension" d="M${cx0 + 70} ${cy0 - 10}A70 70 0 0 0 ${cx0 + 70 * Math.cos(th)} ${cy0 - 10 - 70 * Math.sin(th)}"/>
    ${cvdNote(`${s.source === 'mg' ? 'Mg' : 'Al'} Kα, hν = ${s.source === 'mg' ? '1253.6' : '1486.6'} eV`, 120, 80, '', 'start')}
    ${cvdNote(`Take-off angle θ = ${cvdFmt(s.takeoff)}°`, cx0 + 80, cy0 - 30, '', 'start')}
    ${cvdNote('Hemispherical analyser', ex, ey - 50, '', 'middle')}
    ${cvdNote('Ultra-high vacuum', 560, 410, '', 'end')}
    ${cvdNote('E<tspan baseline-shift="sub" font-size="10">k</tspan> = hν − E<tspan baseline-shift="sub" font-size="10">B</tspan> − φ', 310, 400, '', 'middle')}`;
}

function chrDrawSem(s, d, film, anim) {
  const depth = Math.min(150, 30 + (d.rangeNm ?? 500) / 40);
  const filmPx = Math.min(40, Math.max(4, (d.filmNm ?? 50) / 40));
  return `${cvdDefs}${chrDefs}
    <path class="chr-part" d="M270 30h80v40l-10 10v40l-10 10v40l-10 10v30h-20v-30l-10-10v-40l-10-10v-40l-10-10z"/>
    <path class="chr-beam electron" d="M310 60V${300 - filmPx}" ${anim ? 'stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="24" to="0" dur=".6s" repeatCount="indefinite"/></path>' : '/>'}
    <rect class="chr-sample" x="150" y="${300 - filmPx}" width="320" height="${120 + filmPx}" fill-opacity=".9"/>
    <rect x="150" y="${300 - filmPx}" width="320" height="${filmPx}" fill="${film}" class="chr-film"/>
    <ellipse cx="310" cy="${300 - filmPx + depth / 2}" rx="${depth * 0.55}" ry="${depth / 2}" fill="url(#chr-volume)" stroke="#7fe0ff" stroke-opacity=".6"/>
    <rect class="chr-part" x="295" y="110" width="30" height="14"/>
    <path class="chr-part" d="M262 236h30M328 236h30" stroke-width="5"/>
    <rect class="chr-part" x="120" y="200" width="50" height="34" rx="6"/>
    <rect class="chr-part" x="460" y="190" width="56" height="40" rx="6" transform="rotate(-20 488 210)"/>
    ${cvdNote(`E₀ = ${cvdFmt(s.kV)} kV`, 380, 60, '', 'start')}
    ${cvdNote('In-lens SE detector', 380, 122, '', 'start')}
    ${cvdNote('Annular BSE detector', 360, 252, '', 'start')}
    ${cvdNote('Everhart–Thornley (SE)', 145, 190, '', 'middle')}
    ${cvdNote('EDS (X-rays)', 488, 175, '', 'middle')}
    ${cvdNote(`Interaction volume, R ≈ ${d.rangeNm >= 1000 ? `${cvdFmt(d.rangeNm / 1000, 2)} µm` : `${cvdFmt(d.rangeNm)} nm`}`, 310, 445, '', 'middle')}`;
}

function chrDrawAfm(s, d, film, anim) {
  const bob = anim ? '<animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur=".25s" repeatCount="indefinite"/>' : '';
  return `${cvdDefs}${chrDefs}
    <rect class="chr-part" x="250" y="40" width="120" height="90" rx="8"/>
    <g>${s.mode === 'tapping' ? bob : ''}
      <path class="chr-part" d="M180 210H330" stroke-width="6"/>
      <path class="chr-diamond" d="M318 213L326 262L334 213Z"/>
    </g>
    <path class="cvd-line" d="M310 130V175H300"/>
    <path class="chr-laser" d="M110 100L260 205L470 110"/>
    <rect class="chr-part" x="90" y="80" width="30" height="30" rx="4"/>
    <g transform="translate(470 85)"><rect class="chr-part" width="50" height="50"/><path class="cvd-line" d="M25 0V50M0 25H50"/></g>
    ${chrSample(130, 290, 360, 18, film)}
    ${cvdBox(430, 300 - 160 + 30, 150, 'Feedback', s.mode === 'tapping' ? 'Amplitude set-point' : 'Deflection set-point', 'rf')}
    ${cvdNote('Piezo scanner (x, y, z)', 310, 30, '', 'middle')}
    ${cvdNote('Laser', 105, 70, '', 'middle')}
    ${cvdNote('Four-quadrant photodiode', 495, 70, '', 'middle')}
    ${cvdNote(`Tip radius ${s.tip} nm`, 340, 262, '', 'start')}
    ${cvdNote(`${s.mode === 'tapping' ? 'Tapping' : 'Contact'} mode`, 180, 240, '', 'start')}
    ${cvdNote(`Scan ${cvdFmt(s.scan, 1)} µm × ${cvdFmt(s.scan, 1)} µm`, 310, 360, '', 'middle')}`;
}

function chrDrawTape(s, d, film) {
  const cells = 5, size = 34, x0 = 90, y0 = 90;
  const removed = d.removedCells ?? [];
  const grid = Array.from({ length: cells * cells }, (_, i) => {
    const cx0 = x0 + (i % cells) * size, cy0 = y0 + Math.floor(i / cells) * size;
    const r = removed[i] ?? 0;
    return `<rect x="${cx0 + 2}" y="${cy0 + 2}" width="${size - 4}" height="${size - 4}" fill="${film}"/>${r > 0 ? `<rect class="chr-bare" x="${cx0 + 2}" y="${cy0 + 2}" width="${(size - 4) * Math.min(1, r * 1.1)}" height="${(size - 4) * Math.min(1, r * 1.1)}"/>` : ''}`;
  }).join('');
  return `${cvdDefs}${chrDefs}
    <rect class="chr-sample" x="${x0 - 20}" y="${y0 - 20}" width="${cells * size + 40}" height="${cells * size + 40}"/>${grid}
    <path class="chr-cut" d="${Array.from({ length: cells + 1 }, (_, i) => `M${x0 + i * size} ${y0 - 10}V${y0 + cells * size + 10}M${x0 - 10} ${y0 + i * size}H${x0 + cells * size + 10}`).join('')}"/>
    <path class="chr-tape" d="M380 300L560 160L585 190L405 330Z"/>
    ${chrSample(360, 330, 230, 8, film)}
    <path class="chr-load" d="M560 175L600 120" marker-end="url(#chr-arrow-load)"/>
    ${cvdNote(`Lattice: 6 × 6 cuts, ${s.spacing} mm apart`, x0 + cells * size / 2, y0 + cells * size + 45, '', 'middle')}
    ${cvdNote('Tape pulled off at ≈ 60°', 470, 120, '', 'middle')}
    ${cvdNote('Cut through to the substrate', 470, 390, '', 'middle')}`;
}

function chrDrawScratch(s, d, film, anim) {
  const move = anim ? chrScan(true, -150, 150, 6) : '';
  return `${cvdDefs}${chrDefs}
    ${chrSample(60, 300, 500, 18, film)}
    <path class="chr-track" d="M120 291H460"/>
    <g>${move}
      <rect class="chr-part" x="280" y="110" width="60" height="70" rx="6"/>
      <path class="chr-diamond" d="M290 180L330 180L318 272Q310 284 302 272Z"/>
      <path class="chr-load" d="M310 60V105" marker-end="url(#chr-arrow-load)"/>
    </g>
    <rect class="chr-part" x="500" y="250" width="40" height="30" rx="4"/>
    ${cvdNote('Normal load rises along the track', 360, 60, '', 'start')}
    ${cvdNote('Load cell and friction sensor', 350, 145, '', 'start')}
    ${cvdNote('Rockwell C diamond, 200 µm radius', 240, 230, '', 'end')}
    ${cvdNote('Acoustic emission sensor', 520, 240, '', 'middle')}
    ${cvdNote('Scratch track', 140, 350, '', 'start')}
    ${cvdNote(`${cvdFmt(s.rate)} N/min, 10 mm/min (ASTM C1624)`, 310, 420, '', 'middle')}`;
}

function chrDrawBend(s, d, film, anim) {
  const y = 250, hpx = 22;
  const outer = 90, inner = 200, L = 560;
  const crack = d.crackPx ?? 0;
  return `${cvdDefs}${chrDefs}
    <rect class="chr-sample" x="${outer - 30}" y="${y - hpx - 2}" width="${L - outer + 60}" height="${hpx}"/>
    <rect x="${outer - 30}" y="${y - 2}" width="${L - outer + 60}" height="4" fill="${film}"/>
    <rect class="chr-sample" x="${outer - 30}" y="${y + 2}" width="${L - outer + 60}" height="${hpx}"/>
    <path class="chr-crack" d="M${(outer + L) / 2} ${y - hpx}V${y}M${(outer + L) / 2} ${y}h${crack}M${(outer + L) / 2} ${y}h${-crack}"/>
    <circle class="chr-part" cx="${outer}" cy="${y + hpx + 14}" r="12"/><circle class="chr-part" cx="${L}" cy="${y + hpx + 14}" r="12"/>
    <circle class="chr-part" cx="${inner}" cy="${y - hpx - 14}" r="12"/><circle class="chr-part" cx="${L + outer - inner}" cy="${y - hpx - 14}" r="12"/>
    <path class="chr-load" d="M${inner} ${y - 110}V${y - hpx - 30}M${L + outer - inner} ${y - 110}V${y - hpx - 30}" marker-end="url(#chr-arrow-load)"/>
    <path class="cvd-dimension" d="M${outer} ${y + 70}H${inner}"/>
    ${cvdNote(`L = ${cvdFmt(s.L)} mm`, (outer + inner) / 2, y + 90, '', 'middle')}
    ${cvdNote('P/2', inner, y - 120, '', 'middle')}${cvdNote('P/2', L + outer - inner, y - 120, '', 'middle')}
    ${cvdNote('Notch through the upper beam', (outer + L) / 2, y - hpx - 50, '', 'middle')}
    ${cvdNote('Interface crack', (outer + L) / 2 + 30, y + 50, '', 'start')}
    ${cvdNote(`Si beams, h = ${cvdFmt(s.h, 2)} mm, b = ${cvdFmt(s.b)} mm`, 310, 410, '', 'middle')}`;
}

export function chrBenchMarkup(method, settings, data, filmColour, { animate = false } = {}) {
  const draw = { stylus: chrDrawStylus, csi: chrDrawCsi, se: chrDrawSe, xrr: chrDrawXrr, xps: chrDrawXps, sem: chrDrawSem, afm: chrDrawAfm,
    tape: chrDrawTape, scratch: chrDrawScratch, bend: chrDrawBend }[method];
  return `<svg class="chamber-svg cvd-svg chr-svg" viewBox="0 0 620 465" role="img" aria-label="Schematic of the instrument">${draw(settings, data, filmColour, animate)}</svg>`;
}
