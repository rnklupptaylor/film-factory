// Schematic instruments for The Inspection Room. Drawings are not to scale.
// During a measurement every drawing is recomputed from the progress p (0–1)
// and the elapsed time t (s), so the instrument visibly does what it measures.
import { cvdNote, cvdBox, cvdDefs, cvdFmt } from './cvd-chamber.mjs';

const chrDefs = `<defs>
  <marker id="chr-arrow-light" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#ffe07a"/></marker>
  <marker id="chr-arrow-xray" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#c9b6ff"/></marker>
  <marker id="chr-arrow-e" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#7fe0b5"/></marker>
  <marker id="chr-arrow-load" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#ffb27a"/></marker>
  <radialGradient id="chr-volume"><stop offset="0" stop-color="#7fe0ff" stop-opacity=".55"/><stop offset="1" stop-color="#7fe0ff" stop-opacity=".06"/></radialGradient>
  <pattern id="chr-fringe" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="4" height="9" fill="#fff6d0"/></pattern>
</defs>`;

const f1 = (v) => v.toFixed(1);
// Moving dashes along a beam while measuring (direction of travel = path direction).
const flow = (a, speed = 70) => (a ? ` stroke-dasharray="12 9" stroke-dashoffset="${f1(-a.t * speed)}"` : '');
// n particles travelling along a straight line, evenly spaced in phase.
function travellers(a, [x0, y0, x1, y1], { n = 4, rate = 0.8, cls = 'chr-electron', r = 3.5, phase = 0 } = {}) {
  if (!a) return '';
  return Array.from({ length: n }, (_, i) => {
    const f = (a.t * rate + i / n + phase) % 1;
    return `<circle class="${cls}" r="${r}" cx="${f1(x0 + (x1 - x0) * f)}" cy="${f1(y0 + (y1 - y0) * f)}" opacity="${f1(Math.min(1, 4 * (1 - f)))}"/>`;
  }).join('');
}
// Deterministic pseudo-random numbers for drawn textures.
const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Substrate block with a film (optionally only on the right half: a step).
function chrSample(x, y, w, filmPx, film, { step = false, h = 40 } = {}) {
  const fx = step ? x + w / 2 : x;
  const fw = step ? w / 2 : w;
  return `<rect class="chr-sample" x="${x}" y="${y}" width="${w}" height="${h}"/>
    <rect x="${fx}" y="${y - filmPx}" width="${fw}" height="${filmPx}" fill="${film}" class="chr-film"/>`;
}

// Stylus profilometer: the stage carries the sample under a fixed stylus; the
// arm follows the surface and the LVDT records the height trace.
function chrDrawStylus(s, d, film, a) {
  const p = a ? a.p : 1;
  const tipX = 300, sub = 330, step = 26;
  const local = 110 + p * 420; // sample coordinate under the tip (sample spans 70–550, edge at 310)
  const shift = tipX - local;
  const heightAt = (x) => (x < 306 ? 0 : x > 314 ? step : step * (x - 306) / 8);
  const apex = sub - heightAt(local);
  const top = apex - 48;
  const trace = Array.from({ length: 61 }, (_, i) => { const u = i / 60; return u <= p + 1e-9 ? [380 + 200 * u, 105 - 2 * heightAt(110 + u * 420)] : null; }).filter(Boolean);
  return `${cvdDefs}${chrDefs}
    <g transform="translate(${f1(shift)} 0)">${chrSample(70, sub, 480, step, film, { step: true })}
      <g class="chamber-annotation"><text class="chamber-label minor" x="190" y="390" text-anchor="middle">Substrate</text><text class="chamber-label minor" x="430" y="390" text-anchor="middle">Film (masked edge)</text></g></g>
    <path class="cvd-line" d="M${tipX} ${f1(top)}L450 255"/>
    <circle class="chr-part" cx="450" cy="255" r="9"/>
    <path class="chr-diamond" d="M${tipX - 9} ${f1(top)}L${tipX} ${f1(apex)}L${tipX + 9} ${f1(top)}Z"/>
    <rect class="chr-part" x="480" y="230" width="70" height="50" rx="5"/>
    <path class="cvd-line" d="M459 255H480"/>
    <path class="chr-load" d="M${tipX} ${f1(top - 70)}V${f1(top - 8)}" marker-end="url(#chr-arrow-load)"/>
    <rect class="chr-part" x="370" y="40" width="220" height="80" rx="6" fill-opacity=".55"/>
    <polyline points="${trace.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ')}" fill="none" stroke="#7fe0b5" stroke-width="2.2"/>
    ${cvdNote('LVDT signal: height z along the scan', 480, 140, '', 'middle')}
    ${cvdNote(`Stylus force ${cvdFmt(s.force, 2)} mg`, tipX + 12, f1(top - 50), '', 'start')}
    ${cvdNote(`Diamond tip, r = ${s.radius} µm`, tipX - 16, f1(apex - 18), '', 'end')}
    ${cvdNote('Pivot and LVDT', 515, 222, '', 'middle')}
    ${cvdNote('The stage moves the sample under the stylus', 310, 440, '', 'middle')}
    ${cvdBox(40, 40, 170, 'Scan', '400 µm, 0.5 µm steps', 'rf')}`;
}

// Coherence scanning interferometry: the objective scans in z; each pixel shows
// fringes when its optical path equals the reference path.
function chrDrawCsi(s, d, film, a) {
  const p = a ? a.p : 0.5;
  const z = -16 + 32 * p; // objective height offset (down = positive)
  const contrast = (z0) => Math.exp(-(((z - z0) / 4) ** 2));
  const cSub = a ? contrast(8) : 0, cFilm = a ? contrast(-6) : 0;
  return `${cvdDefs}${chrDefs}
    <rect class="chr-part" x="270" y="40" width="80" height="50" rx="5"/>
    <g transform="translate(0 ${f1(z)})">
      <rect class="chr-part" x="285" y="130" width="50" height="40"/>
      <path class="cvd-line" d="M275 210h70M280 230h60"/>
      <rect class="chr-part" x="278" y="180" width="64" height="70" rx="8" fill-opacity=".4"/>
      <circle cx="310" cy="205" r="5" fill="#ffe07a"/>
      <path class="chr-beam light" d="M310 250V${f1(294 - z)}"${flow(a, 50)}/>
    </g>
    <path class="chr-beam light" d="M90 150H300" marker-end="url(#chr-arrow-light)"${flow(a, 60)}/>
    <path class="chr-part" d="M290 140l30 20" stroke-width="3"/>
    <path class="chr-beam light" d="M310 165V${f1(130 + z)}M302 128V96"/>
    <circle class="cvd-lamp" cx="80" cy="150" r="14" fill="#fff6d0"/>
    ${chrSample(160, 320, 300, 26, film, { step: true })}
    <rect class="chr-part" x="410" y="40" width="170" height="70" rx="4" fill-opacity=".8"/>
    <rect x="414" y="44" width="79" height="62" fill="#5d6876"/><rect x="497" y="44" width="79" height="62" fill="${film}" opacity=".85"/>
    <rect x="414" y="44" width="79" height="62" fill="url(#chr-fringe)" opacity="${f1(cSub)}"/><rect x="497" y="44" width="79" height="62" fill="url(#chr-fringe)" opacity="${f1(cFilm)}"/>
    ${cvdNote('Camera image', 495, 128, '', 'middle', a ? (cSub > 0.4 ? 'Fringes on the substrate' : cFilm > 0.4 ? 'Fringes on the film' : 'Scanning…') : 'Fringes appear at equal path length')}
    ${cvdNote('Camera', 262, 70, '', 'end')}
    ${cvdNote('White LED', 80, 185, '', 'middle')}
    ${cvdNote('Beam splitter', 340, 140, '', 'start')}
    ${cvdNote(`${s.objectiveLabel}`, 360, f1(215 + z), '', 'start')}
    ${cvdNote('Piezo z-scan ↕', 272, f1(200 + z), '', 'end')}
    ${cvdNote('Reference mirror', 360, f1(235 + z), '', 'start')}
    ${cvdNote('Substrate', 235, 380, '', 'middle')}
    ${cvdNote('Film', 385, 380, '', 'middle')}`;
}

// Spectroscopic ellipsometer with a rotating compensator.
function chrDrawSe(s, d, film, a) {
  const th = s.theta * Math.PI / 180;
  const cx0 = 310, cy0 = 300, L = 210;
  const sx = cx0 - L * Math.sin(th), sy = cy0 - L * Math.cos(th);
  const ex = cx0 + L * Math.sin(th), ey = sy;
  const at = (f, sign) => [cx0 + sign * L * f * Math.sin(th), cy0 - L * f * Math.cos(th)];
  const [px, py] = at(0.55, -1), [ax, ay] = at(0.55, 1);
  const spin = a ? (a.t * 220) % 360 : -30;
  const lambda = a ? `λ = ${Math.round(300 + 700 * a.p)} nm` : 'λ = 300–1000 nm';
  return `${cvdDefs}${chrDefs}
    ${chrSample(150, cy0, 320, 12, film)}
    <path class="cvd-dimension" d="M${cx0} ${cy0 - 12}V${cy0 - 180}"/>
    <path class="chr-beam light" d="M${f1(sx)} ${f1(sy)}L${cx0} ${cy0 - 12}" marker-end="url(#chr-arrow-light)"${flow(a)}/>
    <path class="chr-beam light" d="M${cx0} ${cy0 - 12}L${f1(ex)} ${f1(ey)}" marker-end="url(#chr-arrow-light)"${flow(a)}/>
    <circle class="cvd-lamp" cx="${f1(sx)}" cy="${f1(sy)}" r="14" fill="#fff6d0"/>
    <rect class="chr-part" x="${f1(px - 16)}" y="${f1(py - 10)}" width="32" height="20" transform="rotate(${-s.theta + 90} ${f1(px)} ${f1(py)})"/>
    <rect class="chr-part" x="${f1(ax - 16)}" y="${f1(ay - 10)}" width="32" height="20" transform="rotate(${s.theta - 90} ${f1(ax)} ${f1(ay)})"/>
    <rect class="chr-part" x="${f1(ex - 22)}" y="${f1(ey - 22)}" width="44" height="44" rx="6"/>
    <path class="chr-pol" d="M${f1(px - 28)} ${f1(py - 4)}l10 -22"/>
    <ellipse class="chr-pol" cx="${f1(ax + 34)}" cy="${f1(ay - 14)}" rx="12" ry="6" transform="rotate(${f1(spin)} ${f1(ax + 34)} ${f1(ay - 14)})"/>
    <path class="cvd-dimension" d="M${cx0} ${cy0 - 72}A60 60 0 0 0 ${f1(cx0 - 60 * Math.sin(th))} ${f1(cy0 - 12 - 60 * Math.cos(th))}"/>
    ${cvdNote(`θ = ${cvdFmt(s.theta)}°`, cx0 - 30, cy0 - 90, '', 'end')}
    ${cvdNote('Lamp', f1(sx), f1(sy - 22), '', 'middle')}
    ${cvdNote('Polariser (linear)', f1(px - 20), f1(py + 30), '', 'end')}
    ${cvdNote('Compensator + analyser', f1(ax - 10), f1(ay + 30), '', 'start', a ? 'Compensator rotating' : 'Light now elliptical')}
    ${cvdNote('Spectrometer', f1(ex), f1(ey - 44), '', 'middle', lambda)}
    ${cvdNote('Sample', cx0, cy0 + 60, '', 'middle')}
    ${cvdNote('ρ = r<tspan baseline-shift="sub" font-size="10">p</tspan>/r<tspan baseline-shift="sub" font-size="10">s</tspan> = tan Ψ e<tspan baseline-shift="super" font-size="10">iΔ</tspan>', 310, 430, '', 'middle')}`;
}

// X-ray reflectivity: θ–2θ reflection geometry. The tube and the detector arm
// move up together during the scan; the inset shows the two reflections that
// interfere to give Kiessig fringes.
function chrDrawXrr(s, d, film, a) {
  const twoTheta = a ? 0.1 + a.p * 5.9 : Math.max(0.1, s.angle ?? 1);
  const alpha = (4 + 1.6 * twoTheta) * Math.PI / 180; // drawn angle, exaggerated
  const cx0 = 310, surf = 250, R = 200;
  const tx = cx0 - R * Math.cos(alpha), ty = surf - R * Math.sin(alpha);
  const dx = cx0 + R * Math.cos(alpha), dy = ty;
  const deg = alpha * 180 / Math.PI;
  // Inset: surface and interface reflections at a large drawn angle.
  const ix = 380, iy = 345, iw = 200;
  const inA = 28 * Math.PI / 180, inB = 22 * Math.PI / 180, tf = 22;
  const q = [ix + 60, iy + 30], i1 = [q[0] + tf / Math.tan(inB), iy + 30 + tf], c2 = [q[0] + 2 * tf / Math.tan(inB), iy + 30];
  const ray = (x, y, ang, len) => `${f1(x - len * Math.cos(ang))} ${f1(y - len * Math.sin(ang))}`;
  return `${cvdDefs}${chrDefs}
    ${chrSample(170, surf + 10, 280, 10, film, { h: 30 })}
    <path class="cvd-dimension" d="M${cx0 - 150} ${surf}H${cx0 + 150}"/>
    <g transform="rotate(${f1(deg)} ${f1(tx)} ${f1(ty)})"><rect class="chr-part" x="${f1(tx - 70)}" y="${f1(ty - 22)}" width="70" height="44" rx="6"/></g>
    <g transform="rotate(${f1(-deg)} ${f1(dx)} ${f1(dy)})"><rect class="chr-part" x="${f1(dx)}" y="${f1(dy - 20)}" width="56" height="40" rx="6"/></g>
    <path class="chr-beam xray" d="M${f1(tx)} ${f1(ty)}L${cx0} ${surf}" marker-end="url(#chr-arrow-xray)"${flow(a, 90)}/>
    <path class="chr-beam xray" d="M${cx0} ${surf}L${f1(dx)} ${f1(dy)}" marker-end="url(#chr-arrow-xray)"${flow(a, 90)}/>
    <path class="cvd-dimension" d="M${cx0 - 90} ${surf}A90 90 0 0 1 ${f1(cx0 - 90 * Math.cos(alpha))} ${f1(surf - 90 * Math.sin(alpha))}"/>
    <path class="cvd-dimension" d="M${cx0 + 90} ${surf}A90 90 0 0 0 ${f1(cx0 + 90 * Math.cos(alpha))} ${f1(surf - 90 * Math.sin(alpha))}"/>
    ${cvdNote('θ', f1(cx0 - 96), f1(surf + 16), '', 'end')}${cvdNote('θ', f1(cx0 + 96), f1(surf + 16), '', 'start')}
    <rect class="chr-part" x="${ix}" y="${iy}" width="${iw}" height="95" rx="6" fill-opacity=".45"/>
    <rect class="chr-sample" x="${ix + 4}" y="${iy + 30 + tf}" width="${iw - 8}" height="${95 - 34 - tf}"/>
    <rect x="${ix + 4}" y="${iy + 30}" width="${iw - 8}" height="${tf}" fill="${film}" class="chr-film"/>
    <path class="chr-beam xray" d="M${ray(...c2, inA, 70)}L${f1(c2[0])} ${f1(c2[1])}" stroke-width="2"/>
    <path class="chr-beam xray" d="M${ray(...q, inA, 70)}L${f1(q[0])} ${f1(q[1])}L${f1(i1[0])} ${f1(i1[1])}L${f1(c2[0])} ${f1(c2[1])}" stroke-width="2" opacity=".75"/>
    <path class="chr-beam xray" d="M${f1(c2[0])} ${f1(c2[1])}L${f1(c2[0] + 70 * Math.cos(inA))} ${f1(c2[1] - 70 * Math.sin(inA))}" stroke-width="2" marker-end="url(#chr-arrow-xray)"/>
    ${cvdNote('Cu Kα tube, λ = 0.154 nm', 24, 120, '', 'start')}
    ${cvdNote('Detector on the 2θ arm', 596, 120, '', 'end')}
    ${cvdNote(`2θ = ${cvdFmt(twoTheta, 2)}°`, 310, 90, '', 'middle', a ? 'θ–2θ scan: tube and detector rise together' : 'Specular reflection: exit angle = incidence angle')}
    ${cvdNote('Sample', 200, 320, '', 'middle')}
    ${cvdNote('Zoom: reflections at the surface', ix + iw / 2, iy - 22, '', 'middle', 'and the interface interfere (Kiessig fringes)')}
    ${cvdNote('Angles drawn much larger than real (θ < 3°)', 24, 440, '', 'start')}`;
}

// XPS: X-rays in, photoelectrons out into the hemispherical analyser.
function chrDrawXps(s, d, film, a) {
  const th = s.takeoff * Math.PI / 180;
  const cx0 = 310, cy0 = 330;
  const ex = cx0 + 220 * Math.cos(th), ey = cy0 - 220 * Math.sin(th);
  return `${cvdDefs}${chrDefs}
    <rect class="cvd-chamber" x="40" y="40" width="540" height="380" rx="24" fill-opacity=".35"/>
    ${chrSample(200, cy0, 220, 10, film)}
    <rect class="chr-part" x="70" y="90" width="80" height="50" rx="6" transform="rotate(35 110 115)"/>
    <path class="chr-beam xray" d="M140 150L${cx0} ${cy0 - 10}" marker-end="url(#chr-arrow-xray)"${flow(a, 90)}/>
    <path class="chr-beam electron" d="M${cx0} ${cy0 - 10}L${f1(ex)} ${f1(ey)}" marker-end="url(#chr-arrow-e)" opacity="${a ? 0.35 : 1}"/>
    ${travellers(a, [cx0, cy0 - 10, ex, ey], { n: 6, rate: 0.9 })}
    <path class="chr-part" d="M${f1(ex - 40)} ${f1(ey - 10)}a40 40 0 0 1 80 0z" transform="rotate(${-s.takeoff + 90} ${f1(ex)} ${f1(ey)})"/>
    <path class="cvd-dimension" d="M${cx0 + 70} ${cy0 - 10}A70 70 0 0 0 ${f1(cx0 + 70 * Math.cos(th))} ${f1(cy0 - 10 - 70 * Math.sin(th))}"/>
    ${cvdNote(`${s.source === 'mg' ? 'Mg' : 'Al'} Kα, hν = ${s.source === 'mg' ? '1253.6' : '1486.6'} eV`, 120, 80, '', 'start')}
    ${cvdNote(`Take-off angle θ = ${cvdFmt(s.takeoff)}°`, cx0 + 80, cy0 - 30, '', 'start')}
    ${cvdNote('Hemispherical analyser', f1(ex), f1(ey - 64), '', 'middle', a ? `Counting electrons… ${Math.round(100 * a.p)} %` : '')}
    ${cvdNote('Ultra-high vacuum', 560, 410, '', 'end')}
    ${cvdNote('E<tspan baseline-shift="sub" font-size="10">k</tspan> = hν − E<tspan baseline-shift="sub" font-size="10">B</tspan> − φ', 310, 400, '', 'middle')}`;
}

// SEM: the scan coils raster the beam; signals go to the detectors and the
// image builds up line by line.
function chrDrawSem(s, d, film, a) {
  const depth = Math.min(150, 30 + (d.rangeNm ?? 500) / 40);
  const filmPx = Math.min(40, Math.max(4, (d.filmNm ?? 50) / 40));
  const surf = 300 - filmPx;
  const lines = 12;
  const p = a ? a.p : 1;
  const row = Math.min(lines - 1, Math.floor(p * lines));
  const u = a ? (p * lines) % 1 : 0.5;
  const bx = 220 + 180 * u;
  const pixels = Array.from({ length: lines * 16 }, (_, i) => {
    const r = Math.floor(i / 16), c = i % 16;
    if (a && (r > row || (r === row && c / 16 > u))) return '';
    const g = Math.round(90 + 90 * hash(i) * (d.bseGrey ?? 0.6));
    return `<rect x="${44 + c * 8}" y="${44 + r * 6}" width="8" height="6" fill="rgb(${g},${g},${g})"/>`;
  }).join('');
  return `${cvdDefs}${chrDefs}
    <path class="chr-part" d="M270 30h80v40l-10 10v40l-10 10v40l-10 10v30h-20v-30l-10-10v-40l-10-10v-40l-10-10z"/>
    <path class="chr-beam electron" d="M310 60V170L${f1(bx)} ${f1(surf)}"${flow(a, 120)}/>
    <rect class="chr-sample" x="150" y="${f1(surf)}" width="320" height="${f1(120 + filmPx)}" fill-opacity=".9"/>
    <rect x="150" y="${f1(surf)}" width="320" height="${f1(filmPx)}" fill="${film}" class="chr-film"/>
    <ellipse cx="${f1(bx)}" cy="${f1(surf + depth / 2)}" rx="${f1(depth * 0.55)}" ry="${f1(depth / 2)}" fill="url(#chr-volume)" stroke="#7fe0ff" stroke-opacity=".6"/>
    <rect class="chr-part" x="295" y="110" width="30" height="14"/>
    <path class="chr-part" d="M262 236h30M328 236h30" stroke-width="5"/>
    <rect class="chr-part" x="120" y="200" width="50" height="34" rx="6"/>
    <rect class="chr-part" x="460" y="190" width="56" height="40" rx="6" transform="rotate(-20 488 210)"/>
    ${travellers(a, [bx, surf - 2, 165, 225], { n: 5, rate: 1.3, r: 2.6 })}
    ${travellers(a, [bx, surf - 2, 300, 240], { n: 3, rate: 1.6, r: 2.6, phase: 0.3 })}
    ${a ? `<path d="M${f1(bx)} ${f1(surf - 2)}L470 214" stroke="#c9b6ff" stroke-width="2" stroke-dasharray="3 5" stroke-dashoffset="${f1(-a.t * 120)}"/>` : ''}
    <rect class="chr-part" x="40" y="40" width="136" height="80" rx="3"/>${pixels}
    ${cvdNote(a ? 'Image builds line by line' : 'SEM image', 108, 138, '', 'middle')}
    ${cvdNote(`E₀ = ${cvdFmt(s.kV)} kV`, 380, 60, '', 'start')}
    ${cvdNote('Scan coils raster the beam', 380, 92, '', 'start')}
    ${cvdNote('In-lens SE detector', 380, 122, '', 'start')}
    ${cvdNote('Annular BSE detector', 360, 252, '', 'start')}
    ${cvdNote('Everhart–Thornley (SE)', 145, 190, '', 'middle')}
    ${cvdNote('EDS (X-rays)', 488, 175, '', 'middle')}
    ${cvdNote(`Interaction volume, R ≈ ${d.rangeNm >= 1000 ? `${cvdFmt(d.rangeNm / 1000, 2)} µm` : `${cvdFmt(d.rangeNm)} nm`}`, 310, 445, '', 'middle')}`;
}

// AFM: the scanner moves the tip across the surface; the laser spot on the
// photodiode follows the cantilever deflection and the feedback keeps it constant.
function chrDrawAfm(s, d, film, a) {
  const filmTop = 272;
  const surfY = (x) => filmTop - 3.5 * (Math.sin(x / 9) + 0.6 * Math.sin(x / 23 + 1)) - 2;
  const p = a ? a.p : 0.5;
  const sweep = (p * 6) % 2; // three back-and-forth lines
  const tipX = 180 + 260 * (sweep < 1 ? sweep : 2 - sweep);
  const osc = a && s.mode === 'tapping' ? 5 * Math.abs(Math.sin(a.t * Math.PI * 7)) : 0;
  const apex = surfY(tipX) - osc;
  const dy = apex - 262; // cantilever shift (drawn), z feedback follows
  const baseX = tipX - 140;
  const reflect = [tipX - 18, 210 + dy];
  const spotY = 110 + Math.max(-20, Math.min(20, dy * 2.5));
  const surface = Array.from({ length: 73 }, (_, i) => { const x = 130 + 5 * i; return `${x},${f1(surfY(x))}`; }).join(' ');
  return `${cvdDefs}${chrDefs}
    <rect class="chr-part" x="${f1(baseX - 20)}" y="40" width="120" height="90" rx="8"/>
    <path class="cvd-line" d="M${f1(baseX + 40)} 130V${f1(200 + dy)}"/>
    <path class="chr-part" d="M${f1(baseX)} ${f1(205 + dy)}H${f1(tipX + 4)}" stroke-width="6"/>
    <path class="chr-diamond" d="M${f1(tipX - 8)} ${f1(208 + dy)}L${f1(tipX)} ${f1(apex)}L${f1(tipX + 8)} ${f1(208 + dy)}Z"/>
    <path class="chr-laser" d="M110 100L${f1(reflect[0])} ${f1(reflect[1])}L495 ${f1(spotY)}"/>
    <rect class="chr-part" x="90" y="80" width="30" height="30" rx="4"/>
    <g transform="translate(470 85)"><rect class="chr-part" width="50" height="50"/><path class="cvd-line" d="M25 0V50M0 25H50"/></g>
    <circle cx="495" cy="${f1(spotY)}" r="5" fill="#ff6b6b"/>
    <rect class="chr-sample" x="130" y="290" width="360" height="40"/>
    <path d="M130 290V${f1(surfY(130))}L${surface}L490 290Z" fill="${film}" class="chr-film"/>
    ${cvdBox(430, 300 - 160 + 30, 150, 'Feedback', s.mode === 'tapping' ? 'Amplitude set-point' : 'Deflection set-point', 'rf')}
    ${cvdNote('Piezo scanner (x, y, z)', f1(baseX + 40), 30, '', 'middle')}
    ${cvdNote('Laser', 105, 70, '', 'middle')}
    ${cvdNote('Four-quadrant photodiode', 495, 70, '', 'middle')}
    ${cvdNote(`Tip radius ${s.tip} nm`, f1(tipX + 14), f1(apex - 4), '', 'start')}
    ${cvdNote(`${s.mode === 'tapping' ? 'Tapping' : 'Contact'} mode`, 130, 250, '', 'start')}
    ${cvdNote(`Scan ${cvdFmt(s.scan, 1)} µm × ${cvdFmt(s.scan, 1)} µm`, 310, 360, '', 'middle', a ? 'The tip rasters line by line' : '')}`;
}

// Cross-cut tape test: cut the lattice, press the tape on, pull it off.
function chrDrawTape(s, d, film, a) {
  const p = a ? a.p : 1;
  const cells = 5, size = 34, x0 = 90, y0 = 90;
  const removed = d.removedCells ?? [];
  const grid = Array.from({ length: cells * cells }, (_, i) => {
    const cx0 = x0 + (i % cells) * size, cy0 = y0 + Math.floor(i / cells) * size;
    const r = removed[i] ?? 0;
    return `<rect x="${cx0 + 2}" y="${cy0 + 2}" width="${size - 4}" height="${size - 4}" fill="${film}"/>${r > 0 ? `<rect class="chr-bare" x="${cx0 + 2}" y="${cy0 + 2}" width="${(size - 4) * Math.min(1, r * 1.1)}" height="${(size - 4) * Math.min(1, r * 1.1)}"/>` : ''}`;
  }).join('');
  const span = cells * size + 20;
  const cutV = Math.min(1, p / 0.15), cutH = Math.max(0, Math.min(1, (p - 0.15) / 0.15));
  const cuts = Array.from({ length: cells + 1 }, (_, i) => `M${x0 + i * size} ${y0 - 10}v${f1(span * cutV)}`).join('')
    + (cutH > 0 ? Array.from({ length: cells + 1 }, (_, i) => `M${x0 - 10} ${y0 + i * size}h${f1(span * cutH)}`).join('') : '');
  const blade = a && p < 0.3 ? (p < 0.15 ? [x0 + cells * size / 2, y0 - 10 + span * cutV] : [x0 - 10 + span * cutH, y0 + cells * size / 2]) : null;
  const onTape = p >= 0.3 && p < 0.6;
  const peel = Math.max(0, Math.min(1, (p - 0.45) / 0.15)); // fraction pulled off
  const tapeTop = `<rect class="chr-tape" x="${x0 - 15}" y="${f1(y0 - 15 + (cells * size + 30) * peel)}" width="${cells * size + 30}" height="${f1((cells * size + 30) * (1 - peel))}"/>`;
  // Side view: the tape lies flat, then is pulled back at ≈ 60°.
  const ang = a ? (p < 0.45 ? 0 : 60 * peel) : 60;
  const side = `<g transform="rotate(${f1(-ang)} 380 322)"><path class="chr-tape" d="M380 314h200v8h-200z"/></g>`;
  const stage = !a ? 'Result after pulling the tape' : p < 0.3 ? 'Cutting the lattice' : p < 0.45 ? 'Tape pressed on' : p < 0.6 ? 'Pulling the tape off at ≈ 60°' : 'Inspecting the lattice';
  return `${cvdDefs}${chrDefs}
    <rect class="chr-sample" x="${x0 - 20}" y="${y0 - 20}" width="${cells * size + 40}" height="${cells * size + 40}"/>${grid}
    <path class="chr-cut" d="${cuts}"/>
    ${blade ? `<path class="chr-diamond" d="M${f1(blade[0] - 6)} ${f1(blade[1] - 26)}L${f1(blade[0])} ${f1(blade[1])}L${f1(blade[0] + 6)} ${f1(blade[1] - 26)}Z"/>` : ''}
    ${onTape ? tapeTop : ''}
    ${chrSample(360, 330, 230, 8, film)}${side}
    ${ang > 0 ? `<path class="chr-load" d="M${f1(380 + 200 * Math.cos(ang * Math.PI / 180))} ${f1(318 - 200 * Math.sin(ang * Math.PI / 180))}l${f1(30 * Math.cos(ang * Math.PI / 180))} ${f1(-30 * Math.sin(ang * Math.PI / 180))}" marker-end="url(#chr-arrow-load)"/>` : ''}
    ${cvdNote(`Lattice: 6 × 6 cuts, ${s.spacing} mm apart`, x0 + cells * size / 2, y0 + cells * size + 45, '', 'middle')}
    ${cvdNote(stage, 470, 80, '', 'middle')}
    ${cvdNote('Cut through to the substrate', 470, 390, '', 'middle')}`;
}

// Scratch test: the diamond moves along the track under a rising normal load;
// cracks (Lc1), chipping (Lc2) and removal (Lc3) appear where the load is reached.
function chrDrawScratch(s, d, film, a) {
  const p = a ? a.p : 1;
  const x0 = 120, x1 = 460, surf = 282;
  const tipX = x0 + (x1 - x0) * p;
  const [l1, l2, l3] = d.lc ?? [0.3, 0.5, 0.8];
  const at = (f) => x0 + (x1 - x0) * f;
  const marks = [];
  for (let x = at(l1); x < Math.min(tipX, at(Math.min(1, l2))); x += 12) marks.push(`<path class="chr-crack" d="M${f1(x)} ${surf + 3}l6 12" stroke-width="1.6"/>`);
  for (let x = at(l2); x < Math.min(tipX, at(Math.min(1, l3))); x += 18) marks.push(`<path class="chr-bare" d="M${f1(x)} ${surf}h${f1(8 + 6 * hash(x))}v${f1(4 + 3 * hash(x + 1))}h${f1(-8)}z"/>`);
  const removed = tipX > at(l3) ? `<rect class="chr-bare" x="${f1(at(l3))}" y="${surf}" width="${f1(tipX - at(l3))}" height="18"/>` : '';
  const load = s.maxLoad * p;
  const arrow = 30 + 40 * p;
  return `${cvdDefs}${chrDefs}
    ${chrSample(60, 300, 500, 18, film)}
    <path class="chr-track" d="M${x0} 291H${f1(tipX)}"/>${removed}${marks.join('')}
    <g transform="translate(${f1(tipX - 310)} 0)">
      <rect class="chr-part" x="280" y="110" width="60" height="70" rx="6"/>
      <path class="chr-diamond" d="M290 180L330 180L318 272Q310 284 302 272Z"/>
      <path class="chr-load" d="M310 ${f1(105 - arrow)}V105" marker-end="url(#chr-arrow-load)" stroke-width="${f1(1.6 + 2.5 * p)}"/>
    </g>
    <rect class="chr-part" x="500" y="250" width="40" height="30" rx="4"/>
    ${cvdNote(`Normal load L = ${cvdFmt(load, 0)} N`, 40, 60, '', 'start', 'rises linearly along the track')}
    ${cvdNote('Rockwell C diamond, 200 µm radius', 40, 230, '', 'start')}
    ${cvdNote('Acoustic emission sensor', 520, 240, '', 'middle')}
    ${cvdNote('Cracks (L<tspan baseline-shift="sub" font-size="9">c1</tspan>), chipping (L<tspan baseline-shift="sub" font-size="9">c2</tspan>), removal (L<tspan baseline-shift="sub" font-size="9">c3</tspan>)', 310, 360, '', 'middle')}
    ${cvdNote(`${cvdFmt(s.rate)} N/min, 10 mm/min (ASTM C1624)`, 310, 420, '', 'middle')}`;
}

// Four-point bend: the load rises until the interface crack runs at constant load.
function chrDrawBend(s, d, film, a) {
  const p = a ? a.p : 1;
  const y = 250, hpx = 22;
  const outer = 90, inner = 200, L = 560;
  const crack = d.crackPx ?? 0;
  const sag = 6 * Math.min(1, p / 0.35);
  const beam = (yy, h) => `<path class="chr-sample" d="M${outer - 30} ${yy}Q${(outer + L) / 2} ${f1(yy + 2 * sag)} ${L + 30} ${yy}v${h}Q${(outer + L) / 2} ${f1(yy + h + 2 * sag)} ${outer - 30} ${yy + h}Z"/>`;
  const arrow = 40 + 40 * Math.min(1, p / 0.35);
  return `${cvdDefs}${chrDefs}
    ${beam(y - hpx - 2, hpx)}
    <path d="M${outer - 30} ${y - 2}Q${(outer + L) / 2} ${f1(y - 2 + 2 * sag)} ${L + 30} ${y - 2}v4Q${(outer + L) / 2} ${f1(y + 2 + 2 * sag)} ${outer - 30} ${y + 2}Z" fill="${film}"/>
    ${beam(y + 2, hpx)}
    <path class="chr-crack" d="M${(outer + L) / 2} ${f1(y - hpx + sag)}V${f1(y + sag)}M${(outer + L) / 2} ${f1(y + sag)}h${f1(crack)}M${(outer + L) / 2} ${f1(y + sag)}h${f1(-crack)}"/>
    <circle class="chr-part" cx="${outer}" cy="${y + hpx + 14}" r="12"/><circle class="chr-part" cx="${L}" cy="${y + hpx + 14}" r="12"/>
    <circle class="chr-part" cx="${inner}" cy="${f1(y - hpx - 14 + sag)}" r="12"/><circle class="chr-part" cx="${L + outer - inner}" cy="${f1(y - hpx - 14 + sag)}" r="12"/>
    <path class="chr-load" d="M${inner} ${f1(y - hpx - 30 + sag - arrow)}V${f1(y - hpx - 30 + sag)}M${L + outer - inner} ${f1(y - hpx - 30 + sag - arrow)}V${f1(y - hpx - 30 + sag)}" marker-end="url(#chr-arrow-load)"/>
    <path class="cvd-dimension" d="M${outer} ${y + 70}H${inner}"/>
    ${cvdNote(`L = ${cvdFmt(s.L)} mm`, (outer + inner) / 2, y + 90, '', 'middle')}
    ${cvdNote('P/2', inner, 110, '', 'middle')}${cvdNote('P/2', L + outer - inner, 110, '', 'middle')}
    ${cvdNote(!a ? 'Notch through the upper beam' : p < 0.35 ? 'Load rising' : 'Crack runs along the interface at constant load', (outer + L) / 2, 60, '', 'middle')}
    ${cvdNote('Interface crack', (outer + L) / 2 + 30, y + 50, '', 'start')}
    ${cvdNote(`Si beams, h = ${cvdFmt(s.h, 2)} mm, b = ${cvdFmt(s.b)} mm`, 310, 410, '', 'middle')}`;
}

// anim: null when idle (static drawing of the finished measurement), else { p, t }.
export function chrBenchMarkup(method, settings, data, filmColour, anim = null) {
  const draw = { stylus: chrDrawStylus, csi: chrDrawCsi, se: chrDrawSe, xrr: chrDrawXrr, xps: chrDrawXps, sem: chrDrawSem, afm: chrDrawAfm,
    tape: chrDrawTape, scratch: chrDrawScratch, bend: chrDrawBend }[method];
  return `<svg class="chamber-svg cvd-svg chr-svg" viewBox="0 0 620 465" role="img" aria-label="Schematic of the instrument">${draw(settings, data, filmColour, anim)}</svg>`;
}
