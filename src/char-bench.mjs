// Schematic instruments for The Inspection Room. Drawings are not to scale.
// During a measurement every drawing is recomputed from the progress p (0–1)
// and the elapsed time t (s), so the instrument visibly does what it measures.
// The readouts show the sample's own numbers (data from the measurement model).
import { cvdNote, cvdDefs, cvdFmt } from './cvd-chamber.mjs';
import { CHR_CSI_LAMBDA, CHR_CSI_COHERENCE } from './char-model.mjs';

const chrDefs = `<defs>
  <marker id="chr-arrow-light" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#ffe07a"/></marker>
  <marker id="chr-arrow-xray" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#c9b6ff"/></marker>
  <marker id="chr-arrow-e" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#7fe0b5"/></marker>
  <marker id="chr-arrow-load" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#ffb27a"/></marker>
  <radialGradient id="chr-volume" cy=".35" r=".7"><stop offset="0" stop-color="#7fe0ff" stop-opacity=".55"/><stop offset="1" stop-color="#7fe0ff" stop-opacity=".04"/></radialGradient>
  <linearGradient id="chr-rainbow"><stop offset="0" stop-color="#7a4dff"/><stop offset=".12" stop-color="#3d6bff"/><stop offset=".25" stop-color="#2fd0ff"/><stop offset=".37" stop-color="#3ee06b"/><stop offset=".48" stop-color="#ffe14a"/><stop offset=".6" stop-color="#ff7a2a"/><stop offset=".72" stop-color="#d9262c"/><stop offset="1" stop-color="#5a1010"/></linearGradient>
</defs>`;

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mix = (a, b, f) => a + (b - a) * f;
// Moving dashes along a beam while measuring (direction of travel = path direction).
const flow = (a, speed = 70) => (a ? ` stroke-dasharray="12 9" stroke-dashoffset="${f1(-a.t * speed)}"` : '');
// Deterministic pseudo-random numbers for drawn textures.
const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// Linear interpolation in a table of [x, …] rows (x increasing), column col.
function chrAt(rows, x, col = 1) {
  if (!rows?.length) return 0;
  if (x <= rows[0][0]) return rows[0][col];
  for (let i = 1; i < rows.length; i++) {
    if (x <= rows[i][0]) { const [x0, x1] = [rows[i - 1][0], rows[i][0]]; return mix(rows[i - 1][col], rows[i][col], (x - x0) / (x1 - x0 || 1)); }
  }
  return rows[rows.length - 1][col];
}

// Digital readout, as on the Wet Lab and Reaction Room hardware.
function chrLcd(x, y, w, label, value, unit = '') {
  return `<g class="cvd-mfc"><rect x="${x}" y="${y}" width="${w}" height="44" rx="5"/>
    <text x="${x + w / 2}" y="${y + 14}" text-anchor="middle">${label}</text>
    <rect class="cvd-lcd" x="${x + 5}" y="${y + 20}" width="${w - 10}" height="19" rx="2"/>
    <text class="cvd-lcd-digits" x="${x + w / 2}" y="${y + 34}" text-anchor="middle">${value}${unit ? `<tspan class="cvd-lcd-unit" dx="2">${unit}</tspan>` : ''}</text></g>`;
}

// Small screen with live traces: series = [{ pts: [[x, y]], stroke, width }].
function chrScope(x, y, w, h, title, series, { xr, yr, cursor = null } = {}) {
  const X = (v) => x + 6 + (w - 12) * (v - xr[0]) / (xr[1] - xr[0]);
  const Y = (v) => y + h - 6 - (h - 22) * clamp01((v - yr[0]) / (yr[1] - yr[0]));
  const lines = series.map(({ pts, stroke, width = 1.8 }) => (pts.length > 1
    ? `<polyline points="${pts.map(([u, v]) => `${f1(X(u))},${f1(Y(v))}`).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>` : '')).join('');
  return `<g class="chr-scope"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>
    <text x="${x + 8}" y="${y + 13}">${title}</text>${lines}
    ${cursor != null ? `<path class="chr-cursor" d="M${f1(X(cursor))} ${y + 18}V${y + h - 4}"/>` : ''}</g>`;
}

// Colour of light of wavelength nm (UV and IR drawn as muted violet and red).
function chrLambdaColour(nm) {
  if (nm < 380) return '#b9a6ff';
  if (nm > 750) return '#d77a7a';
  const stops = [[380, [122, 77, 255]], [440, [61, 107, 255]], [490, [47, 208, 255]], [530, [62, 224, 107]], [575, [255, 225, 74]], [610, [255, 122, 42]], [650, [230, 40, 40]], [750, [150, 20, 20]]];
  let i = 1; while (i < stops.length - 1 && nm > stops[i][0]) i++;
  const [[a, ca], [b, cb]] = [stops[i - 1], stops[i]];
  const f = clamp01((nm - a) / (b - a));
  return `rgb(${ca.map((c, k) => Math.round(mix(c, cb[k], f))).join(',')})`;
}

// ---------------------------------------------------------------- profilometry

// Stylus profilometer: a motorised stage carries the sample under a fixed
// stylus; the arm pivots and moves the core of the LVDT, which records the height.
function chrDrawStylus(s, d, film, a) {
  const p = a ? a.p : 1;
  const xs = d.x ?? [-200, 200], truth = d.truth ?? [0, 0], meas = d.measured ?? [0, 0];
  const step = Math.max(1, d.stepNm ?? 100);
  const k = 30 / step; // drawn px per nm: the step is drawn 30 px high, roughness to the same scale
  const sub = 330, tipX = 300;
  const sx = (um) => 110 + um; // sample coordinate (scan −200…200 µm drawn 1 px per µm)
  const scanUm = -200 + 400 * p;
  const shift = tipX - sx(scanUm);
  const rowsT = xs.map((x, i) => [x, truth[i]]), rowsM = xs.map((x, i) => [x, meas[i]]);
  const z = chrAt(rowsM, scanUm);
  const apex = sub - k * z;
  // Sample surface (true heights), extended flat beyond the scan.
  const top = [[sx(-420), sub - k * truth[0]], ...xs.map((x, i) => [sx(x), sub - k * truth[i]]), [sx(420), sub - k * truth[truth.length - 1]]];
  const surface = top.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');
  const filmTop = top.filter(([x]) => chrAt(rowsT, x - 110) > step / 2 || x > sx(200));
  const filmPoly = filmTop.length ? `${f1(filmTop[0][0])},${sub} ${filmTop.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ')} ${f1(filmTop[filmTop.length - 1][0])},${sub}` : '';
  // Arm: tip at the left, pivot, LVDT core on the short right-hand lever.
  const pivot = [430, sub - 15 - 70];
  const armTip = [tipX, apex - 52];
  const lever = 0.55;
  const core = [505, pivot[1] + (pivot[1] - armTip[1]) * lever * 0.4];
  const threads = Array.from({ length: 34 }, (_, i) => { const x = 40 + ((i * 16 + shift * 0.8) % 544 + 544) % 544; return `<path class="wet-thread" d="M${f1(x)} 405l6 10"/>`; }).join('');
  const trace = rowsM.filter(([x]) => x <= scanUm + 1e-9).map(([x, v]) => [x, v]);
  const lo = Math.min(...meas), hi = Math.max(...meas);
  return `${cvdDefs}${chrDefs}
    <g transform="translate(${f1(shift)} 0)">
      <path class="chr-sample" d="M${sx(-420)} ${sub + 40}V${f1(top[0][1])}L${surface.replace(/^[^ ]+ /, '')}V${sub + 40}Z"/>
      ${filmPoly ? `<polygon points="${filmPoly}" fill="${film}" class="chr-film"/>` : ''}
      <rect class="chr-part" x="${sx(-420)}" y="${sub + 40}" width="840" height="16" rx="3"/>
      <g class="chamber-annotation"><text class="chamber-label minor" x="${sx(-110)}" y="${sub + 26}" text-anchor="middle">Substrate</text><text class="chamber-label minor" x="${sx(110)}" y="${sub + 26}" text-anchor="middle">Film (masked edge)</text></g>
    </g>
    <rect class="chr-part" x="24" y="398" width="46" height="26" rx="4"/>
    <rect class="wet-frame" x="70" y="404" width="520" height="12" rx="3"/>${threads}
    <path class="chr-arm" d="M${f1(armTip[0])} ${f1(armTip[1])}L${pivot[0]} ${f1(pivot[1])}L${f1(core[0])} ${f1(core[1])}"/>
    <path class="chr-part" d="M${tipX} ${f1(armTip[1])}V${f1(apex - 26)}" stroke-width="3"/>
    <path class="chr-diamond" d="M${tipX - 8} ${f1(apex - 26)}L${tipX - 2} ${f1(apex - 2)}Q${tipX} ${f1(apex + 0.5)} ${tipX + 2} ${f1(apex - 2)}L${tipX + 8} ${f1(apex - 26)}Z"/>
    <path class="chr-part" d="M${pivot[0] - 10} ${f1(pivot[1] + 18)}L${pivot[0]} ${f1(pivot[1])}L${pivot[0] + 10} ${f1(pivot[1] + 18)}Z"/>
    <circle class="chr-part" cx="${pivot[0]}" cy="${f1(pivot[1])}" r="4"/>
    <rect class="chr-coil" x="490" y="${f1(pivot[1] - 34)}" width="30" height="68" rx="4"/>
    ${Array.from({ length: 7 }, (_, i) => `<path class="chr-winding" d="M490 ${f1(pivot[1] - 28 + i * 9)}h30"/>`).join('')}
    <rect class="chr-core" x="500" y="${f1(core[1] - 14)}" width="10" height="28" rx="2"/>
    <path class="chr-load" d="M${tipX} ${f1(armTip[1] - 46)}V${f1(armTip[1] - 6)}" marker-end="url(#chr-arrow-load)"/>
    ${chrScope(350, 24, 250, 110, 'LVDT signal: height z along the scan', [{ pts: trace, stroke: '#7fe0b5' }], { xr: [-200, 200], yr: [lo - 0.12 * (hi - lo || 1), hi + 0.12 * (hi - lo || 1)], cursor: a ? scanUm : null })}
    ${chrLcd(20, 24, 108, 'Position x', cvdFmt(scanUm, 0), 'µm')}
    ${chrLcd(20, 80, 108, 'Height z', cvdFmt(z, Math.abs(z) < 10 ? 1 : 0), 'nm')}
    ${cvdNote(`Stylus force ${cvdFmt(s.force, 2)} mg`, tipX - 10, f1(armTip[1] - 30), '', 'end')}
    ${cvdNote(`Diamond tip, r = ${s.radius} µm`, tipX - 14, f1(apex - 8), '', 'end')}
    ${cvdNote('Pivot', pivot[0], f1(pivot[1] + 34), '', 'middle')}
    ${cvdNote('LVDT', 528, f1(pivot[1] - 4), '', 'start', 'coil and core')}
    ${cvdNote('Motor', 47, 440, '', 'middle')}
    ${cvdNote('The stage moves the sample under the stylus', 330, 444, '', 'middle')}`;
}

// Coherence scanning interferometry: a piezo moves the Mirau objective down;
// each camera pixel shows fringes when its surface is at equal optical path to
// the reference mirror. The fringe packets of substrate and film are one step apart.
function chrDrawCsi(s, d, film, a) {
  const p = a ? a.p : 0.5;
  const step = Math.max(0, d.stepNm ?? 300);
  const lam = CHR_CSI_LAMBDA, sig = CHR_CSI_COHERENCE / 2.355;
  const zTop = step + 2500, range = step + 5000;
  const plane = zTop - range * p; // height of the equal-path plane above the substrate (nm)
  const zDraw = -12 + 24 * p;
  const signal = (zp, zs) => 1 + 0.9 * Math.exp(-(((zp - zs) / (sig * 1.6)) ** 2) / 2) * Math.cos(4 * Math.PI * (zp - zs) / lam);
  const env = (zs) => Math.exp(-(((plane - zs) / (sig * 1.6)) ** 2) / 2);
  const n = 240;
  const curve = (zs) => Array.from({ length: n + 1 }, (_, i) => zTop - range * i / n).filter((zp) => !a || zp >= plane).map((zp) => [zTop - zp, signal(zp, zs)]);
  const fringes = (x0, zs) => Array.from({ length: 16 }, (_, i) => {
    const ph = 4 * Math.PI * (plane - zs) / lam + i * 0.75;
    const v = a ? env(zs) * (0.5 + 0.5 * Math.cos(ph)) : 0;
    return `<rect x="${f1(x0 + i * 6.5)}" y="44" width="6.6" height="62" fill="#fff6d0" opacity="${f1(0.85 * v)}"/>`;
  }).join('');
  const cSub = env(0), cFilm = env(step);
  const caption = !a ? 'Fringes appear at equal path length' : cFilm > 0.3 ? 'Fringes on the film' : cSub > 0.3 ? 'Fringes on the substrate' : 'Scanning…';
  const piezo = Array.from({ length: 5 }, (_, i) => `<rect class="chr-piezo" x="288" y="${f1(178 + i * (22 + zDraw) / 5)}" width="44" height="${f1((22 + zDraw) / 5 - 1)}"/>`).join('');
  return `${cvdDefs}${chrDefs}
    <rect class="chr-part" x="282" y="26" width="56" height="40" rx="5"/><path class="chr-sensor" d="M290 62h40"/>
    <ellipse class="chr-lens" cx="310" cy="96" rx="24" ry="5"/>
    <path class="chr-beam light" d="M310 66V135"${flow(a, -50)}/>
    <rect class="chr-part" x="294" y="135" width="32" height="32" fill-opacity=".5"/><path class="chr-part" d="M294 167L326 135"/>
    <circle class="cvd-lamp" cx="70" cy="151" r="13"/>
    <ellipse class="chr-lens" cx="150" cy="151" rx="5" ry="20"/>
    <path class="chr-beam light" d="M84 151H306" marker-end="url(#chr-arrow-light)"${flow(a, 60)}/>
    <rect class="chr-part" x="282" y="170" width="56" height="8"/>${piezo}
    <g transform="translate(0 ${f1(zDraw)})">
      <path class="chr-part" d="M282 200h56v44l-8 16h-40l-8-16Z" fill-opacity=".55"/>
      <ellipse class="chr-lens" cx="310" cy="222" rx="22" ry="5"/>
      <path class="chr-ref-plate" d="M290 248h40"/><circle class="chr-ref-mirror" cx="310" cy="248" r="3.5"/>
      <path class="chr-bs-plate" d="M286 258h48"/>
      <path class="chr-beam light thin" d="M302 226L306 258M318 226L314 258"${flow(a, 30)}/>
      <path class="chr-beam light thin" d="M306 258L310 249L314 258" opacity=".8"/>
      <path class="chr-beam light thin" d="M306 258L${f1(304 + 0)} ${f1(318 - zDraw - 12)}M314 258L${f1(316)} ${f1(318 - zDraw - 12)}"${flow(a, 30)}/>
    </g>
    <rect class="chr-sample" x="160" y="320" width="280" height="40"/>
    <rect x="310" y="296" width="130" height="24" fill="${film}" class="chr-film"/>
    <rect class="chr-part" x="150" y="360" width="300" height="12" rx="3"/>
    <rect class="chr-part" x="380" y="40" width="220" height="70" rx="4"/>
    <rect x="384" y="44" width="104" height="62" fill="#5d6876"/><rect x="492" y="44" width="104" height="62" fill="${film}" opacity=".85"/>
    ${fringes(384, 0)}${fringes(492, step)}
    ${chrScope(380, 158, 220, 104, 'Intensity of one pixel during the scan', [{ pts: curve(0), stroke: '#b6cbe2', width: 1.4 }, { pts: curve(step), stroke: '#ffe07a', width: 1.4 }], { xr: [0, range], yr: [0, 2.1], cursor: a ? zTop - plane : null })}
    ${chrLcd(20, 230, 120, 'Piezo travel', cvdFmt((zTop - plane) / 1000, 2), 'µm')}
    ${cvdNote('Camera image', 490, 128, '', 'middle', caption)}
    ${cvdNote('Camera', 274, 50, '', 'end')}
    ${cvdNote('Tube lens', 280, 100, '', 'end')}
    ${cvdNote('White LED', 70, 182, '', 'middle')}
    ${cvdNote('Beam splitter', 270, 128, '', 'end')}
    ${cvdNote('Piezo', 278, 194, '', 'end')}
    ${cvdNote(`${s.objectiveLabel}`, 276, f1(226 + zDraw), '', 'end')}
    ${cvdNote('Reference mirror', 276, f1(250 + zDraw), '', 'end')}
    ${cvdNote('Grey: substrate. Yellow: film', 490, 280, '', 'middle', 'Packets one step height apart')}
    ${cvdNote('Substrate', 235, 345, '', 'middle')}
    ${cvdNote('Film', 375, 345, '', 'middle')}`;
}

// ---------------------------------------------------------------- ellipsometry

// Spectroscopic ellipsometer with a rotating compensator. Linear light becomes
// elliptical on reflection; the spectrometer steps through the wavelengths.
function chrDrawSe(s, d, film, a) {
  const th = s.theta * Math.PI / 180;
  const cx0 = 250, cy0 = 300, L = 180;
  const sx = cx0 - L * Math.sin(th), sy = cy0 - L * Math.cos(th);
  const ex = cx0 + L * Math.sin(th), ey = sy;
  const at = (f, sign) => [cx0 + sign * L * f * Math.sin(th), cy0 - L * f * Math.cos(th)];
  const [px, py] = at(0.62, -1), [ax, ay] = at(0.62, 1), [mx, my] = at(0.32, -1), [rx, ry] = at(0.32, 1);
  const lambda = a ? 300 + 700 * a.p : 633;
  const colour = chrLambdaColour(lambda);
  const psi = chrAt(d.data, lambda, 1), delta = chrAt(d.data, lambda, 2);
  const t = a ? a.t : 0.4;
  const spin = (t * 220) % 360;
  // E-field: linear (oscillating) before the sample, elliptical (rotating) after.
  const lin = Math.sin(t * 9);
  const eA = 13 * Math.cos(t * 9), eB = 13 * Math.tan(psi * Math.PI / 180) * Math.cos(t * 9 + delta * Math.PI / 180);
  const ellipsePts = Array.from({ length: 25 }, (_, i) => { const w = i / 24 * 2 * Math.PI; return `${f1(rx + 13 * Math.cos(w) + 16)},${f1(ry - 13 * Math.tan(psi * Math.PI / 180) * Math.cos(w + delta * Math.PI / 180) * 0.8 - 14)}`; }).join(' ');
  const beam = `stroke="${colour}"`;
  // Inset: two reflections, at the surface and at the film–substrate interface.
  const ix = 410, iy = 344;
  return `${cvdDefs}${chrDefs}
    <rect class="chr-sample" x="120" y="${cy0}" width="260" height="34"/>
    <rect x="120" y="${cy0 - 10}" width="260" height="10" fill="${film}" class="chr-film"/>
    <rect class="chr-part" x="140" y="${cy0 + 34}" width="220" height="12" rx="3"/>
    <path class="cvd-dimension" d="M${cx0} ${cy0 - 10}V${cy0 - 170}"/>
    <path class="chr-beam" ${beam} d="M${f1(sx)} ${f1(sy)}L${cx0} ${cy0 - 10}"${flow(a)}/>
    <path class="chr-beam" ${beam} d="M${cx0} ${cy0 - 10}L${f1(ex)} ${f1(ey)}"${flow(a)}/>
    <circle class="cvd-lamp" cx="${f1(sx)}" cy="${f1(sy)}" r="14"/>
    <rect class="chr-part" x="${f1(px - 16)}" y="${f1(py - 10)}" width="32" height="20" transform="rotate(${-s.theta + 90} ${f1(px)} ${f1(py)})"/>
    <rect class="chr-part" x="${f1(ax - 16)}" y="${f1(ay - 10)}" width="32" height="20" transform="rotate(${s.theta - 90} ${f1(ax)} ${f1(ay)})"/>
    <ellipse class="chr-pol" cx="${f1(ax + 30)}" cy="${f1(ay - 18)}" rx="12" ry="5" transform="rotate(${f1(spin)} ${f1(ax + 30)} ${f1(ay - 18)})"/>
    <path class="chr-pol" d="M${f1(mx - 16 - 9 * lin)} ${f1(my - 14 + 9 * lin)}L${f1(mx - 16 + 9 * lin)} ${f1(my - 14 - 9 * lin)}" stroke="${colour}"/>
    <polyline class="chr-pol faint" points="${ellipsePts}"/>
    <path class="chr-pol" d="M${f1(rx + 16)} ${f1(ry - 14)}l${f1(eA)} ${f1(-eB * 0.8)}" stroke="${colour}" marker-end="url(#chr-arrow-light)"/>
    <g transform="translate(${f1(ex - 30)} ${f1(ey - 58)})">
      <rect class="chr-part" width="92" height="56" rx="6"/>
      <path class="chr-part" d="M10 40l16 -22" stroke-width="2.4"/>
      <rect x="40" y="38" width="46" height="9" fill="url(#chr-rainbow)" opacity=".9"/>
      <path class="chr-cursor" d="M${f1(40 + 46 * (lambda - 300) / 700)} 34v17"/>
    </g>
    <path class="cvd-dimension" d="M${cx0} ${cy0 - 70}A60 60 0 0 0 ${f1(cx0 - 60 * Math.sin(th))} ${f1(cy0 - 10 - 60 * Math.cos(th))}"/>
    ${chrLcd(300, 20, 120, 'Wavelength λ', cvdFmt(lambda, 0), 'nm')}
    ${chrLcd(428, 20, 84, 'Ψ', cvdFmt(psi, 1), '°')}${chrLcd(520, 20, 84, 'Δ', cvdFmt(delta, 1), '°')}
    <g transform="translate(${ix} ${iy})">
      <rect class="chr-part" width="194" height="96" rx="6" fill-opacity=".45"/>
      <rect class="chr-sample" x="4" y="60" width="186" height="32"/>
      <rect x="4" y="34" width="186" height="26" fill="${film}" class="chr-film"/>
      <path class="chr-beam thin" ${beam} d="M20 6L58 34L80 60L102 34L140 6"${flow(a, 30)}/>
      <path class="chr-beam thin" ${beam} d="M58 34L96 6" opacity=".85"/>
    </g>
    ${cvdNote(`θ = ${cvdFmt(s.theta)}°`, cx0 - 20, cy0 - 84, '', 'end')}
    ${cvdNote('Lamp', f1(sx), f1(sy - 22), '', 'middle')}
    ${cvdNote('Polariser', f1(px - 4), f1(py + 24), '', 'middle')}
    ${cvdNote('Rotating compensator', f1(ax + 18), f1(ay + 4), '', 'start', 'and analyser')}
    ${cvdNote('Spectrometer', f1(ex + 16), f1(ey - 66), '', 'middle')}
    ${cvdNote('Linear', f1(mx - 16), f1(my - 32), '', 'middle')}
    ${cvdNote('Elliptical', f1(rx + 16), f1(ry - 36), '', 'middle')}
    ${cvdNote('Sample', 160, cy0 + 24, '', 'middle')}
    ${cvdNote('Zoom: surface and interface', ix + 97, iy - 22, '', 'middle', 'reflections interfere → Ψ, Δ')}
    ${cvdNote('ρ = r<tspan baseline-shift="sub" font-size="10">p</tspan>/r<tspan baseline-shift="sub" font-size="10">s</tspan> = tan Ψ e<tspan baseline-shift="super" font-size="10">iΔ</tspan>', 24, 440, '', 'start')}`;
}

// ---------------------------------------------------------------- X-rays

// X-ray reflectivity: θ–2θ geometry on a goniometer. The tube and the detector
// rise together; the reflectivity falls steeply with Kiessig fringes.
function chrDrawXrr(s, d, film, a) {
  const data = d.data ?? [];
  const twoTheta = a ? 0.1 + a.p * 5.9 : Math.max(0.1, s.angle ?? 1);
  const logR = Math.log10(Math.max(1e-12, chrAt(data, twoTheta)));
  const alpha = (4 + 1.6 * twoTheta) * Math.PI / 180; // drawn angle, exaggerated
  const cx0 = 310, surf = 230, R = 200;
  const tx = cx0 - R * Math.cos(alpha), ty = surf - R * Math.sin(alpha);
  const dx = cx0 + R * Math.cos(alpha), dy = ty;
  const deg = alpha * 180 / Math.PI;
  // In phase or out of phase: is R above or below its local trend?
  const trend = (Math.log10(Math.max(1e-12, chrAt(data, twoTheta - 0.06))) + Math.log10(Math.max(1e-12, chrAt(data, twoTheta + 0.06)))) / 2;
  const bright = clamp01(0.5 + 4 * (logR - trend));
  const glow = clamp01((logR + 8) / 8);
  const curve = data.filter(([tt]) => !a || tt <= twoTheta).map(([tt, r]) => [tt, Math.log10(Math.max(1e-12, r))]);
  const ix = 400, iy = 330, iw = 200, tf = 22;
  const inA = 28 * Math.PI / 180, inB = 22 * Math.PI / 180;
  const q = [ix + 34, iy + 30], i1 = [q[0] + tf / Math.tan(inB), iy + 30 + tf], c2 = [q[0] + 2 * tf / Math.tan(inB), iy + 30];
  const ray = (x, y, ang, len) => `${f1(x - len * Math.cos(ang))} ${f1(y - len * Math.sin(ang))}`;
  return `${cvdDefs}${chrDefs}
    <path class="chr-gonio" d="M${cx0 - R} ${surf}A${R} ${R} 0 0 1 ${cx0 + R} ${surf}"/>
    ${chrSample(190, surf + 6, 240, 6, film, { h: 26 })}
    <rect class="chr-part" x="200" y="${surf + 32}" width="220" height="12" rx="3"/>
    <path class="cvd-dimension" d="M${cx0 - 140} ${surf}H${cx0 + 140}"/>
    <g transform="rotate(${f1(deg)} ${f1(tx)} ${f1(ty)})"><rect class="chr-part" x="${f1(tx - 76)}" y="${f1(ty - 22)}" width="62" height="44" rx="6"/>
      <rect class="chr-slit" x="${f1(tx - 8)}" y="${f1(ty - 12)}" width="4" height="24"/></g>
    <g transform="rotate(${f1(-deg)} ${f1(dx)} ${f1(dy)})"><rect class="chr-slit" x="${f1(dx + 4)}" y="${f1(dy - 12)}" width="4" height="24"/>
      <rect class="chr-part" x="${f1(dx + 14)}" y="${f1(dy - 20)}" width="52" height="40" rx="6"/>
      <circle cx="${f1(dx + 26)}" cy="${f1(dy)}" r="6" fill="#c9b6ff" opacity="${f1(a ? 0.15 + 0.85 * glow : 0.3)}"/></g>
    <path class="chr-beam xray" d="M${f1(tx)} ${f1(ty)}L${cx0} ${surf}" marker-end="url(#chr-arrow-xray)"${flow(a, 90)}/>
    <path class="chr-beam xray" d="M${cx0} ${surf}L${f1(dx)} ${f1(dy)}" marker-end="url(#chr-arrow-xray)" opacity="${f1(a ? 0.25 + 0.75 * glow : 1)}"${flow(a, 90)}/>
    <path class="cvd-dimension" d="M${cx0 - 80} ${surf}A80 80 0 0 1 ${f1(cx0 - 80 * Math.cos(alpha))} ${f1(surf - 80 * Math.sin(alpha))}"/>
    <path class="cvd-dimension" d="M${cx0 + 80} ${surf}A80 80 0 0 0 ${f1(cx0 + 80 * Math.cos(alpha))} ${f1(surf - 80 * Math.sin(alpha))}"/>
    ${cvdNote('θ', f1(cx0 - 86), f1(surf + 16), '', 'end')}${cvdNote('θ', f1(cx0 + 86), f1(surf + 16), '', 'start')}
    ${chrLcd(200, 16, 104, 'Detector 2θ', cvdFmt(twoTheta, 2), '°')}
    ${chrLcd(316, 16, 104, 'Reflectivity', `10<tspan baseline-shift="super" font-size="8">${cvdFmt(logR, 1)}</tspan>`)}
    ${chrScope(20, 320, 230, 110, 'log R against 2θ', [{ pts: curve, stroke: '#c9b6ff' }], { xr: [0, 6], yr: [-8, 0.3], cursor: a ? twoTheta : null })}
    <rect class="chr-part" x="${ix}" y="${iy}" width="${iw}" height="95" rx="6" fill-opacity=".45"/>
    <rect class="chr-sample" x="${ix + 4}" y="${iy + 30 + tf}" width="${iw - 8}" height="${95 - 34 - tf}"/>
    <rect x="${ix + 4}" y="${iy + 30}" width="${iw - 8}" height="${tf}" fill="${film}" class="chr-film"/>
    <path class="chr-beam xray thin" d="M${ray(...c2, inA, 50)}L${f1(c2[0])} ${f1(c2[1])}"/>
    <path class="chr-beam xray thin" d="M${ray(...q, inA, 30)}L${f1(q[0])} ${f1(q[1])}L${f1(i1[0])} ${f1(i1[1])}L${f1(c2[0])} ${f1(c2[1])}" opacity=".75"/>
    <path class="chr-beam xray" d="M${f1(c2[0])} ${f1(c2[1])}L${f1(c2[0] + 46 * Math.cos(inA))} ${f1(c2[1] - 46 * Math.sin(inA))}" stroke-width="${f1(a ? 1 + 4 * bright : 2)}" marker-end="url(#chr-arrow-xray)"/>
    ${cvdNote('Cu Kα tube, λ = 0.154 nm', 20, 130, '', 'start')}
    ${cvdNote('Detector on the 2θ arm', 600, 130, '', 'end')}
    ${cvdNote(a ? 'θ–2θ scan: tube and detector rise together' : 'Specular reflection: exit angle = incidence angle', 310, 84, '', 'middle')}
    ${cvdNote('Sample', 220, surf + 60, '', 'middle')}
    ${cvdNote(a && bright > 0.6 ? 'Zoom: reflections in phase' : a && bright < 0.4 ? 'Zoom: reflections out of phase' : 'Zoom: two reflections', ix + iw / 2, iy - 22, '', 'middle', 'interfere: Kiessig fringes')}
    ${cvdNote('Angles drawn much larger than real (θ < 3°)', 20, 454, '', 'start')}`;
}

function chrSample(x, y, w, filmPx, film, { h = 40 } = {}) {
  return `<rect class="chr-sample" x="${x}" y="${y}" width="${w}" height="${h}"/>
    <rect x="${x}" y="${y - filmPx}" width="${w}" height="${filmPx}" fill="${film}" class="chr-film"/>`;
}

// XPS: X-rays eject core electrons; the lens and the hemispherical analyser
// pass only electrons of one kinetic energy, which is swept through the spectrum.
function chrDrawXps(s, d, film, a) {
  const hv = d.hv ?? 1486.6, peaks = d.peaks ?? [];
  const top = Math.min(1100, hv - 30);
  const BE = a ? top * (1 - a.p) : (peaks.find((q) => q.label?.startsWith('O 1s'))?.BE ?? 530);
  const Ek = hv - BE - 4.5;
  const maxA = Math.max(1e-9, ...peaks.map((q) => q.area));
  const near = (b) => peaks.reduce((acc, q) => acc + q.area / maxA * Math.exp(-(((b - q.BE) / 6) ** 2)), 0); // peaks drawn wider than real so the sweep is visible
  const counts = clamp01(near(BE));
  const hit = peaks.filter((q) => Math.abs(q.BE - BE) < 10).sort((x, y) => y.area - x.area)[0];
  const t = a ? a.t : 0.3;
  const S = [250, 370]; // analysis spot
  const tilt = 90 - s.takeoff;
  const C = [320, 196], Rm = 70; // analyser centre and mean radius
  const entry = [250, 196];
  // An electron entering the analyser on a circle of radius r (r = Rm passes).
  const orbit = (r, f) => {
    const c = [entry[0] + r, entry[1]];
    let phi = Math.PI * f, pos = null;
    for (let k = 0; k <= 60; k++) {
      const ph = Math.min(phi, Math.PI * k / 60);
      const q = [c[0] - r * Math.cos(ph), c[1] - r * Math.sin(ph)];
      const dist = Math.hypot(q[0] - C[0], q[1] - C[1]);
      pos = q;
      if (dist < Rm - 20 || dist > Rm + 20) break;
      if (ph >= phi) break;
    }
    return pos;
  };
  const electrons = [];
  if (a) {
    const n = 3 + Math.round(6 * counts);
    for (let i = 0; i < 9; i++) {
      const kind = i < n ? 0 : i % 2 ? 1 : 2; // 0 passes, 1 too slow, 2 too fast
      const f = (t * 0.7 + i / 9) % 1;
      let pos;
      if (f < 0.45) { const g = f / 0.45; pos = [mix(S[0], entry[0], g), mix(S[1] - 8, entry[1], g)]; }
      else pos = orbit(kind === 0 ? Rm : kind === 1 ? Rm - 26 : Rm + 26, (f - 0.45) / 0.55);
      electrons.push(`<circle class="chr-electron${kind ? ' lost' : ''}" r="3.2" cx="${f1(pos[0])}" cy="${f1(pos[1])}"/>`);
    }
  }
  const half = (r) => `M${C[0] - r} ${C[1]}A${r} ${r} 0 0 1 ${C[0] + r} ${C[1]}`;
  // Inset: energy levels. Photon in, core electron out above the vacuum level.
  const ex0 = 452, ey0 = 214;
  const rise = a ? (t * 0.8) % 1 : 0.8;
  return `${cvdDefs}${chrDefs}
    <rect class="cvd-chamber" x="20" y="20" width="420" height="420" rx="24" fill-opacity=".35"/>
    <g transform="rotate(${f1(tilt)} ${S[0]} ${S[1]})">${chrSample(180, S[1], 140, 8, film, { h: 26 })}<rect class="chr-part" x="190" y="${S[1] + 26}" width="120" height="12" rx="3"/></g>
    <g transform="rotate(32 92 300)"><rect class="chr-part" x="40" y="280" width="90" height="40" rx="6"/><rect class="chr-anode" x="118" y="288" width="10" height="24"/></g>
    <path class="chr-beam xray" d="M128 316L${S[0] - 6} ${S[1] - 6}" marker-end="url(#chr-arrow-xray)"${flow(a, 90)}/>
    ${Array.from({ length: 4 }, (_, i) => `<rect class="chr-part" x="${entry[0] - 18}" y="${222 + i * 26}" width="36" height="14" rx="3"/>`).join('')}
    <path class="chr-hemi" d="${half(Rm + 24)}"/><path class="chr-hemi" d="${half(Rm - 24)}"/>
    <path class="cvd-dimension" d="${half(Rm)}"/>
    <rect class="chr-part" x="${C[0] + Rm - 18}" y="${C[1] + 4}" width="36" height="16" rx="3"/>
    <rect class="chr-mcp" x="${C[0] + Rm - 14}" y="${C[1] + 2}" width="28" height="4" opacity="${f1(a ? 0.3 + 0.7 * counts : 0.3)}"/>
    ${electrons.join('')}
    ${chrLcd(452, 24, 152, 'Binding energy E<tspan baseline-shift="sub" font-size="8">B</tspan>', cvdFmt(BE, 1), 'eV')}
    ${chrLcd(452, 76, 152, 'Kinetic energy E<tspan baseline-shift="sub" font-size="8">k</tspan>', cvdFmt(Ek, 1), 'eV')}
    ${chrLcd(452, 128, 152, 'Peak', hit && counts > 0.08 ? hit.label : '—')}
    <rect class="chr-meter" x="457" y="182" width="142" height="8" rx="3"/><rect class="chr-meter-fill" x="457" y="182" width="${f1(142 * counts)}" height="8" rx="3"/>
    <g transform="translate(${ex0} ${ey0})">
      <rect class="chr-part" width="152" height="140" rx="6" fill-opacity=".45"/>
      <path class="chr-level" d="M10 34H142"/><path class="chr-level" d="M10 60H142"/><path class="chr-level core" d="M10 116H142"/>
      <text class="chr-level-text" x="12" y="30">Vacuum level</text><text class="chr-level-text" x="12" y="56">Fermi level</text><text class="chr-level-text" x="12" y="112">Core level</text>
      <path class="chr-beam xray thin" d="M30 136q5 -5 10 0t10 0t10 0" marker-end="url(#chr-arrow-xray)"/>
      <path class="cvd-dimension" d="M112 60V116M130 34V60"/>
      <circle class="chr-electron" r="3.5" cx="84" cy="${f1(mix(116, 12, rise))}"/>
      <text class="chr-level-text" x="116" y="92">E<tspan baseline-shift="sub" font-size="7">B</tspan></text>
      <text class="chr-level-text" x="134" y="51">φ</text>
    </g>
    ${cvdNote(`${s.source === 'mg' ? 'Mg' : 'Al'} Kα, hν = ${cvdFmt(hv, 1)} eV`, 40, 260, '', 'start')}
    ${cvdNote(`Take-off angle θ = ${cvdFmt(s.takeoff)}°`, 40, 428, '', 'start')}
    ${cvdNote('Electron lens', 222, 300, '', 'end')}
    ${cvdNote('Hemispherical analyser', C[0], C[1] - Rm - 52, '', 'middle', 'only one kinetic energy passes')}
    ${cvdNote('Detector', C[0] + Rm, C[1] + 36, '', 'middle')}
    ${cvdNote('Ultra-high vacuum', 428, 428, '', 'end')}
    ${cvdNote('E<tspan baseline-shift="sub" font-size="10">k</tspan> = hν − E<tspan baseline-shift="sub" font-size="10">B</tspan> − φ', ex0 + 76, ey0 + 160, '', 'middle')}`;
}

// ---------------------------------------------------------------- microscopy

// Grain texture of the SEM image (deterministic): brighter grain boundaries
// (edge effect for secondary electrons).
const CHR_SEM_W = 32, CHR_SEM_H = 24;
const chrSemTexture = (() => {
  const seeds = Array.from({ length: 22 }, (_, i) => [hash(i + 1) * CHR_SEM_W, hash(i + 50) * CHR_SEM_H, hash(i + 90)]);
  return Array.from({ length: CHR_SEM_W * CHR_SEM_H }, (_, i) => {
    const x = i % CHR_SEM_W + 0.5, y = Math.floor(i / CHR_SEM_W) + 0.5;
    const ds = seeds.map(([sx, sy, g]) => [Math.hypot(x - sx, y - sy), g]).sort((u, v) => u[0] - v[0]);
    const edge = ds[1][0] - ds[0][0] < 0.9 ? 1 : 0;
    return [ds[0][1], edge];
  });
})();

// SEM: gun, condenser, scan coils and objective; the beam rasters the surface,
// the interaction volume emits SE, BSE and X-rays, and the image builds line by line.
function chrDrawSem(s, d, film, a) {
  const depth = Math.min(130, 26 + (d.rangeNm ?? 500) / 40);
  const filmPx = Math.min(36, Math.max(4, (d.filmNm ?? 50) / 40));
  const surf = 300 - filmPx;
  const p = a ? a.p : 1;
  const W = CHR_SEM_W, H = CHR_SEM_H;
  const row = Math.min(H - 1, Math.floor(p * H));
  const u = a ? (p * H) % 1 : 0.5;
  const bx = 220 + 180 * u;
  const eta = d.eta ?? 0.3;
  const pixels = chrSemTexture.map(([g, edge], i) => {
    const r = Math.floor(i / W), c = i % W;
    if (a && (r > row || (r === row && c / W > u))) return '';
    const v = Math.round(70 + 70 * eta + 60 * g + 70 * edge);
    return `<rect x="${24 + c * 5}" y="${30 + r * 5}" width="5.2" height="5.2" fill="rgb(${v},${v},${v})"/>`;
  }).join('');
  // Electron trajectories inside the interaction volume (redrawn 6× per second).
  const seed = a ? Math.floor(a.t * 6) : 0;
  const paths = Array.from({ length: 7 }, (_, j) => {
    let x = bx, y = surf, ang = Math.PI / 2;
    const pts = [[x, y]];
    for (let k = 0; k < 9; k++) {
      ang += (hash(seed * 31 + j * 7 + k) - 0.5) * 1.9;
      x += Math.cos(ang) * depth / 6; y += Math.sin(ang) * depth / 6;
      if (y < surf) { y = surf; pts.push([x, y]); break; }
      pts.push([x, y]);
    }
    return `<polyline class="chr-trajectory" points="${pts.map(([px, py]) => `${f1(px)},${f1(py)}`).join(' ')}"/>`;
  }).join('');
  const t = a ? a.t : 0;
  // Secondary electrons curve to the Everhart–Thornley detector, BSE fly straight up.
  const se = a ? Array.from({ length: 6 }, (_, i) => {
    const f = (t * 1.4 + i / 6) % 1;
    const x = mix(bx, 130, f), y = surf - 4 - 70 * Math.sin(f * Math.PI / 2) * (1 - 0.3 * f);
    return `<circle class="chr-electron" r="2.6" cx="${f1(x)}" cy="${f1(y)}" opacity="${f1(1 - f * 0.4)}"/>`;
  }).join('') : '';
  const bse = a ? Array.from({ length: 3 }, (_, i) => {
    const f = (t * 1.8 + i / 3) % 1, side = i % 2 ? 1 : -1;
    return `<circle class="chr-electron bse" r="2.8" cx="${f1(bx + side * 30 * f)}" cy="${f1(surf - 4 - 60 * f)}"/>`;
  }).join('') : '';
  const xray = a ? `<path class="chr-xray-wave" d="M${f1(bx)} ${f1(surf - 2)}${Array.from({ length: 8 }, (_, i) => `q${f1((490 - bx) / 16)} ${i % 2 ? 6 : -6} ${f1((490 - bx) / 8)} ${f1(-8)}`).join('')}" stroke-dashoffset="${f1(-t * 80)}"/>` : '';
  const beamTop = 168;
  return `${cvdDefs}${chrDefs}
    <path class="chr-column" d="M282 24h56v56l-8 8v24l-8 8v26l-6 6v22l-8 12h-4l-8-12v-22l-6-6v-26l-8-8v-24l-8-8Z"/>
    <path class="chr-filament" d="M302 40l8 12 8-12"/>
    <rect class="chr-coil" x="276" y="96" width="14" height="16" rx="3"/><rect class="chr-coil" x="330" y="96" width="14" height="16" rx="3"/>
    <rect class="chr-coil small" x="288" y="${beamTop - 32}" width="10" height="10" rx="2"/><rect class="chr-coil small" x="322" y="${beamTop - 32}" width="10" height="10" rx="2"/>
    <path class="chr-beam electron thin" d="M310 52V${beamTop - 22}"${flow(a, 120)}/>
    <path class="chr-cone" d="M306 ${beamTop - 22}L${f1(bx - 1)} ${f1(surf)}L${f1(bx + 1)} ${f1(surf)}L314 ${beamTop - 22}Z"/>
    <path class="chr-beam electron thin" d="M310 ${beamTop - 22}L${f1(bx)} ${f1(surf)}"${flow(a, 120)}/>
    <rect class="chr-sample" x="150" y="${f1(surf)}" width="320" height="${f1(110 + filmPx)}" fill-opacity=".9"/>
    <rect x="150" y="${f1(surf)}" width="320" height="${f1(filmPx)}" fill="${film}" class="chr-film"/>
    <path d="M${f1(bx)} ${f1(surf)}C${f1(bx - 6)} ${f1(surf + depth * 0.15)} ${f1(bx - depth * 0.62)} ${f1(surf + depth * 0.35)} ${f1(bx - depth * 0.5)} ${f1(surf + depth * 0.7)}C${f1(bx - depth * 0.3)} ${f1(surf + depth * 1.05)} ${f1(bx + depth * 0.3)} ${f1(surf + depth * 1.05)} ${f1(bx + depth * 0.5)} ${f1(surf + depth * 0.7)}C${f1(bx + depth * 0.62)} ${f1(surf + depth * 0.35)} ${f1(bx + 6)} ${f1(surf + depth * 0.15)} ${f1(bx)} ${f1(surf)}Z" fill="url(#chr-volume)" stroke="#7fe0ff" stroke-opacity=".5"/>
    ${paths}
    <path class="chr-part" d="M262 206h34M324 206h34" stroke-width="5"/>
    <g transform="rotate(-25 128 214)"><rect class="chr-part" x="104" y="198" width="48" height="32" rx="6"/><path class="chr-grid" d="M152 202v24"/></g>
    <rect class="chr-part" x="476" y="214" width="56" height="36" rx="6" transform="rotate(-20 504 232)"/>
    ${se}${bse}${xray}
    <rect class="chr-part" x="20" y="26" width="168" height="128" rx="3"/>${pixels}
    ${a ? `<path class="chr-cursor" d="M24 ${f1(30 + row * 5 + 2.5)}h${f1(160 * u)}"/>` : ''}
    ${chrLcd(500, 24, 104, 'E<tspan baseline-shift="sub" font-size="8">0</tspan>', cvdFmt(s.kV), 'kV')}
    ${chrLcd(500, 76, 104, 'Scan line', a ? `${row + 1} / ${H}` : `${H} / ${H}`)}
    ${cvdNote(a ? 'Image builds line by line' : 'SEM image', 104, 172, '', 'middle')}
    ${cvdNote('Electron gun', 274, 40, '', 'end')}
    ${cvdNote('Condenser lens', 350, 108, '', 'start')}
    ${cvdNote('Scan coils', 340, 142, '', 'start')}
    ${cvdNote('Objective lens', 362, 200, '', 'start')}
    ${cvdNote('BSE detector', 256, 226, '', 'end')}
    ${cvdNote('Everhart–Thornley', 104, 256, '', 'middle', 'secondary electrons')}
    ${cvdNote('EDS', 534, 270, '', 'middle', 'X-rays')}
    ${cvdNote(`Interaction volume, R ≈ ${d.rangeNm >= 1000 ? `${cvdFmt(d.rangeNm / 1000, 2)} µm` : `${cvdFmt(d.rangeNm)} nm`}`, 310, 448, '', 'middle')}`;
}

// AFM: the scanner moves the head (cantilever, laser and photodiode) across the
// surface line by line; feedback keeps the deflection (or tapping amplitude)
// constant, so the z travel of the scanner is the height image.
function chrDrawAfm(s, d, film, a) {
  const m = d.m ?? 32, grid = d.grid ?? new Array(m * m).fill(0);
  const lo = d.lo ?? 0, hi = d.hi ?? 1, span = hi - lo || 1;
  const p = a ? a.p : 0.62;
  const line = Math.min(m - 1, Math.floor(p * m));
  const u = (p * m) % 1;
  const x0 = 150, x1 = 420, base = 330;
  const hn = (i) => (grid[Math.max(0, Math.min(m - 1, i)) + line * m] - lo) / span;
  const rowAt = (f) => { const v = f * (m - 1), i = Math.floor(v); return mix(hn(i), hn(i + 1), v - i); };
  const surfY = (f) => base - 6 - 26 * rowAt(f);
  const tipX = mix(x0 + 20, x1 - 20, u);
  const fu = (tipX - x0) / (x1 - x0);
  const tapping = s.mode === 'tapping';
  const t = a ? a.t : 0;
  const osc = a && tapping ? 4 * Math.abs(Math.sin(t * Math.PI * 9)) : 0;
  const apex = surfY(fu) - osc;
  const slope = (rowAt(Math.min(1, fu + 0.03)) - rowAt(Math.max(0, fu - 0.03))) * 6;
  const err = a ? (tapping ? 2 * Math.sin(t * Math.PI * 9) : 0) + slope * 6 : 0;
  const surface = Array.from({ length: 61 }, (_, i) => `${f1(x0 + (x1 - x0) * i / 60)},${f1(surfY(i / 60))}`).join(' ');
  const pixels = grid.map((v, i) => {
    const r = Math.floor(i / m), c = i % m;
    if (a && (r > line || (r === line && c / m > u))) return '';
    const g = Math.round(30 + 210 * (v - lo) / span);
    return `<rect x="${440 + c * 5}" y="${236 + r * 5}" width="5.2" height="5.2" fill="rgb(${g},${g},${g})"/>`;
  }).join('');
  const zNm = lo + span * rowAt(fu);
  const bend = -err * 0.5;
  return `${cvdDefs}${chrDefs}
    <rect class="chr-sample" x="${x0 - 10}" y="${base}" width="${x1 - x0 + 20}" height="36"/>
    <path d="M${x0} ${base}V${f1(surfY(0))}L${surface}L${x1} ${base}Z" fill="${film}" class="chr-film"/>
    <g transform="translate(${f1(tipX)} ${f1(apex)})">
      <rect class="chr-piezo-tube" x="-96" y="-170" width="40" height="${f1(124 - osc * 0)}" rx="6"/>
      ${Array.from({ length: 6 }, (_, i) => `<path class="chr-winding" d="M-96 ${-160 + i * 20}h40"/>`).join('')}
      <rect class="chr-part" x="-118" y="-48" width="40" height="16" rx="3"/>
      <path class="chr-cantilever" d="M-80 -38Q-40 -38 ${f1(0)} ${f1(-26 + bend)}"/>
      <path class="chr-diamond" d="M-7 ${f1(-26 + bend)}L0 0L7 ${f1(-26 + bend)}Z"/>
      <rect class="chr-part" x="-150" y="-124" width="26" height="22" rx="4"/>
      <path class="chr-laser" d="M-124 -113L-4 ${f1(-28 + bend)}L66 ${f1(-118 + err * 2.2)}"/>
      <g transform="translate(44 -140)"><rect class="chr-part" width="44" height="44"/><path class="cvd-line" d="M22 0V44M0 22H44"/></g>
      <circle cx="66" cy="${f1(-118 + err * 2.2)}" r="4.5" fill="#ff6b6b"/>
    </g>
    <rect class="chr-part" x="436" y="232" width="168" height="168" rx="3"/>${pixels}
    ${a ? `<path class="chr-cursor" d="M440 ${f1(236 + line * 5 + 2.5)}h${f1(160 * u)}"/>` : ''}
    ${chrLcd(20, 24, 120, 'Height z', cvdFmt(zNm, Math.abs(zNm) < 10 ? 1 : 0), 'nm')}
    ${chrLcd(20, 76, 120, 'Scan line', a ? `${line + 1} / ${m}` : `${m} / ${m}`)}
    ${chrLcd(468, 24, 136, 'Feedback', tapping ? 'Amplitude' : 'Deflection')}
    ${cvdNote('Piezo scanner (x, y, z)', f1(tipX - 76), f1(apex - 180), '', 'middle')}
    ${cvdNote('Laser', f1(tipX - 137), f1(apex - 132), '', 'middle')}
    ${cvdNote('Photodiode', f1(tipX + 66), f1(apex - 150), '', 'middle')}
    ${cvdNote(`${tapping ? 'Tapping' : 'Contact'} mode, tip radius ${s.tip} nm`, x0 - 10, base + 56, '', 'start', `Scan ${cvdFmt(s.scan, 1)} µm × ${cvdFmt(s.scan, 1)} µm`)}
    ${cvdNote('Height image', 520, 420, '', 'middle', a ? 'builds line by line' : '')}`;
}

// ---------------------------------------------------------------- adhesion

// Cross-cut tape test: a six-blade cutter cuts the lattice twice, tape is
// pressed on and rubbed, then pulled off at about 60°.
function chrDrawTape(s, d, film, a) {
  const p = a ? a.p : 1;
  const cells = 5, size = 34, x0 = 80, y0 = 110;
  const removed = d.removedCells ?? [];
  const peel = clamp01((p - 0.45) / 0.17); // peel front moves across the lattice (top to bottom)
  const front = y0 - 15 + (cells * size + 30) * peel;
  const grid = Array.from({ length: cells * cells }, (_, i) => {
    const cx0 = x0 + (i % cells) * size, cy0 = y0 + Math.floor(i / cells) * size;
    const r = a && cy0 + size / 2 > front ? 0 : removed[i] ?? 0;
    const w = (size - 4) * Math.min(1, r * 1.1);
    return `<rect x="${cx0 + 2}" y="${cy0 + 2}" width="${size - 4}" height="${size - 4}" fill="${film}"/>${r > 0 ? `<rect class="chr-bare" x="${cx0 + 2}" y="${cy0 + 2}" width="${f1(w)}" height="${f1(w)}"/>` : ''}`;
  }).join('');
  const span = cells * size + 20;
  const cutV = clamp01(p / 0.14), cutH = clamp01((p - 0.15) / 0.14);
  const cuts = Array.from({ length: cells + 1 }, (_, i) => `M${x0 + i * size} ${y0 - 10}v${f1(span * cutV)}`).join('')
    + (cutH > 0 ? Array.from({ length: cells + 1 }, (_, i) => `M${x0 - 10} ${y0 + i * size}h${f1(span * cutH)}`).join('') : '');
  let cutter = '';
  if (a && p < 0.3) {
    const teeth = Array.from({ length: cells + 1 }, (_, i) => `M${i * size - 4} 0L${i * size} 14L${i * size + 4} 0`).join('');
    const tool = `<rect class="chr-part" x="-14" y="-30" width="${cells * size + 28}" height="30" rx="5"/><path class="chr-diamond" d="${teeth}"/>`;
    cutter = p < 0.15
      ? `<g transform="translate(${x0} ${f1(y0 - 24 + span * cutV)})">${tool}</g>`
      : `<g transform="translate(${f1(x0 - 24 + span * cutH)} ${y0 + cells * size}) rotate(-90)">${tool}</g>`;
  }
  const lay = clamp01((p - 0.3) / 0.06);
  const tapeOn = a && p >= 0.3 && p < 0.62;
  const tapeTop = tapeOn ? `<rect class="chr-tape" x="${x0 - 18}" y="${f1(Math.max(front, y0 - 15))}" width="${cells * size + 36}" height="${f1(Math.max(0, (y0 - 15 + (cells * size + 30) * lay) - Math.max(front, y0 - 15)))}"/>` : '';
  const rub = a && p >= 0.36 && p < 0.45 ? (() => { const f = (p - 0.36) / 0.09; const x = x0 + cells * size / 2 + 60 * Math.sin(f * Math.PI * 8); return `<circle class="chr-eraser" cx="${f1(x)}" cy="${f1(y0 + f * cells * size)}" r="14"/>`; })() : '';
  // Side view: the tape peels from left to right at about 60°, carrying flakes.
  const sx0 = 360, sx1 = 590, sy = 330;
  const frontX = a ? (p < 0.45 ? sx0 : p < 0.62 ? mix(sx0, sx1, peel) : sx1) : sx1;
  const ang = 60 * Math.PI / 180;
  const lifted = frontX - sx0;
  const hasTape = a && p >= 0.3 && p < 0.7;
  const pct = d.pct ?? 0;
  const flakes = Array.from({ length: Math.round(Math.min(10, pct / 8 + (pct > 0.5 ? 1 : 0))) }, (_, i) => {
    const f = (i + 0.5) / 10;
    if (f * (sx1 - sx0) > lifted) return '';
    const l = lifted - f * (sx1 - sx0);
    return `<rect x="${f1(frontX - l * Math.cos(ang) - 4)}" y="${f1(sy - 8 - l * Math.sin(ang) + 6)}" width="9" height="4" fill="${film}" transform="rotate(-60 ${f1(frontX - l * Math.cos(ang))} ${f1(sy - 8 - l * Math.sin(ang))})"/>`;
  }).join('');
  const side = hasTape ? `<path class="chr-tape" d="M${f1(frontX)} ${sy - 8}H${sx1}v-6H${f1(frontX)}Z"/>
    <path class="chr-tape-line" d="M${f1(frontX)} ${sy - 11}l${f1(-lifted * Math.cos(ang))} ${f1(-lifted * Math.sin(ang))}"/>${flakes}` : '';
  const pull = a && p >= 0.45 && p < 0.62 ? `<path class="chr-load" d="M${f1(frontX - lifted * Math.cos(ang))} ${f1(sy - 11 - lifted * Math.sin(ang))}l-14 -24" marker-end="url(#chr-arrow-load)"/>` : '';
  const lens = a && p >= 0.64 ? (() => { const f = (p - 0.64) / 0.36; const x = x0 + cells * size / 2 + 50 * Math.cos(f * 7), y = y0 + cells * size / 2 + 50 * Math.sin(f * 5); return `<circle class="chr-lens-glass" cx="${f1(x)}" cy="${f1(y)}" r="30"/><path class="chr-part" d="M${f1(x + 21)} ${f1(y + 21)}l22 22" stroke-width="6"/>`; })() : '';
  const stage = !a ? 'Result after pulling the tape' : p < 0.3 ? 'Cutting the lattice' : p < 0.36 ? 'Tape laid on' : p < 0.45 ? 'Tape rubbed down' : p < 0.62 ? 'Pulling the tape off at ≈ 60°' : 'Inspecting the lattice';
  const done = !a || p > 0.8;
  return `${cvdDefs}${chrDefs}
    <rect class="chr-sample" x="${x0 - 22}" y="${y0 - 22}" width="${cells * size + 44}" height="${cells * size + 44}"/>${grid}
    <path class="chr-cut" d="${cuts}"/>
    ${tapeTop}${rub}${cutter}${lens}
    ${chrSample(sx0, sy, sx1 - sx0, 8, film)}${side}${pull}
    ${chrLcd(370, 40, 220, 'Step', stage)}
    ${chrLcd(370, 96, 106, 'Area detached', done ? cvdFmt(pct, pct < 1 ? 1 : 0) : '—', done ? '%' : '')}
    ${chrLcd(484, 96, 106, 'ISO 2409 class', done ? String(d.iso ?? 0) : '—')}
    ${cvdNote(`Lattice: 6 × 6 cuts, ${s.spacing} mm apart`, x0 + cells * size / 2, y0 + cells * size + 46, '', 'middle')}
    ${cvdNote('Side view', (sx0 + sx1) / 2, sy + 64, '', 'middle', 'cuts go through to the substrate')}`;
}

// Scratch test: the diamond moves along the track under a rising normal load.
// The microscope view of the track shows cracks (Lc1), chipping (Lc2) and
// removal (Lc3); acoustic emission and friction are recorded.
function chrDrawScratch(s, d, film, a) {
  const p = a ? a.p : 1;
  const x0 = 100, x1 = 480, surf = 250;
  const tipX = x0 + (x1 - x0) * p;
  const [l1, l2, l3] = d.lc ?? [0.3, 0.5, 0.8];
  const Lc = d.Lc ?? [30, 50, 80];
  const at = (f) => x0 + (x1 - x0) * f;
  const max = Number(s.maxLoad);
  const load = max * p;
  const pts = d.pts ?? [];
  const now = pts.filter(([L]) => L <= load + 1e-9);
  const mu = now.length ? now[now.length - 1][1] : 0;
  // Top view of the track (microscope), y centred at ty.
  const ty = 335;
  const width = (f) => 3 + 9 * Math.sqrt(Math.max(0, f));
  const end = Math.min(tipX, x1);
  const track = `<path class="chr-groove" d="M${x0} ${ty}${Array.from({ length: 41 }, (_, i) => { const x = mix(x0, end, i / 40); return `L${f1(x)} ${f1(ty - width((x - x0) / (x1 - x0)) / 2)}`; }).join('')}${Array.from({ length: 41 }, (_, i) => { const x = mix(end, x0, i / 40); return `L${f1(x)} ${f1(ty + width((x - x0) / (x1 - x0)) / 2)}`; }).join('')}Z"/>`;
  const marks = [];
  for (let x = at(l1); x < Math.min(end, at(Math.min(1, l3))); x += 9) {
    const w = width((x - x0) / (x1 - x0)) / 2;
    marks.push(`<path class="chr-crack" d="M${f1(x)} ${f1(ty - w)}q-5 ${f1(w)} 0 ${f1(2 * w)}" stroke-width="1.3"/>`);
  }
  for (let x = at(l2); x < Math.min(end, at(Math.min(1, l3))); x += 14) {
    const w = width((x - x0) / (x1 - x0)) / 2, side = hash(x) > 0.5 ? 1 : -1;
    marks.push(`<path class="chr-chip" d="M${f1(x)} ${f1(ty + side * w)}q5 ${f1(side * (5 + 5 * hash(x + 1)))} ${f1(10 + 4 * hash(x + 2))} 0Z"/>`);
  }
  const bare = end > at(l3) ? `<rect class="chr-bare" x="${f1(at(l3))}" y="${f1(ty - width(l3) / 2 + 1)}" width="${f1(end - at(l3))}" height="${f1(width(l3) - 2)}"/>` : '';
  const ticks = [l1, l2, l3].map((f, i) => (f <= 1 && end >= at(f) ? `<path class="chr-cursor" d="M${f1(at(f))} ${ty + 14}v10"/><text class="chr-tick" x="${f1(at(f))}" y="${ty + 36}" text-anchor="middle">L<tspan baseline-shift="sub" font-size="8">c${i + 1}</tspan> ${cvdFmt(Lc[i], 1)} N</text>` : '')).join('');
  const groove = 3 + 5 * p;
  const arrow = 30 + 40 * p;
  return `${cvdDefs}${chrDefs}
    ${chrSample(60, surf + 8, 460, 8, film, { h: 30 })}
    <path class="chr-track" d="M${x0} ${surf + 2}H${f1(tipX)}" stroke-width="${f1(groove)}"/>
    <g transform="translate(${f1(tipX - 310)} 0)">
      <rect class="chr-part" x="280" y="110" width="60" height="70" rx="6"/>
      <rect class="chr-part" x="344" y="140" width="26" height="22" rx="4"/>
      <path class="chr-diamond" d="M292 180L328 180L318 ${surf - 4}Q310 ${surf + 6} 302 ${surf - 4}Z"/>
      <path class="chr-load" d="M310 ${f1(104 - arrow)}V104" marker-end="url(#chr-arrow-load)" stroke-width="${f1(1.6 + 2.5 * p)}"/>
      ${a ? `<path class="chr-ae" d="M372 151${Array.from({ length: 6 }, (_, i) => `l4 ${i % 2 ? 1 : -1}${f1(2 + 8 * (now.length ? now[now.length - 1][2] : 0))}`).join('')}"/>` : ''}
    </g>
    <rect class="chr-part" x="${x0 - 20}" y="${ty - 26}" width="${x1 - x0 + 40}" height="52" rx="4" fill-opacity=".5"/>
    <rect x="${x0 - 16}" y="${ty - 22}" width="${x1 - x0 + 32}" height="44" fill="${film}" opacity=".9"/>
    ${track}${bare}${marks.join('')}${ticks}
    ${chrScope(20, 384, 270, 74, 'AE (red) and friction μ (green)', [{ pts: now.map(([L, , e]) => [L, e]), stroke: '#ff6b6b', width: 1.2 }, { pts: now.map(([L, m]) => [L, m * 2]), stroke: '#7fe0b5' }], { xr: [0, max], yr: [0, 1.2], cursor: a ? load : null })}
    ${chrLcd(20, 8, 116, 'Normal load', cvdFmt(load, 0), 'N')}
    ${chrLcd(144, 8, 100, 'Friction μ', cvdFmt(mu, 2))}
    ${cvdNote('AE sensor', f1(tipX + 62), 132, '', 'middle')}
    ${cvdNote('Microscope view of the track', 290, ty - 34, '', 'middle')}
    ${cvdNote('Cracks (L<tspan baseline-shift="sub" font-size="9">c1</tspan>), chipping (L<tspan baseline-shift="sub" font-size="9">c2</tspan>),', 455, 398, '', 'middle', 'removal (L<tspan baseline-shift="sub" font-size="8">c3</tspan>)')}
    ${cvdNote('Rockwell C diamond, r = 200 µm', 455, 432, '', 'middle', `${cvdFmt(s.rate)} N/min, 10 mm/min (ASTM C1624)`)}`;
}

// Four-point bend: the crosshead pushes the inner pins down; the load rises
// until a crack leaves the notch, kinks into the interface and runs along it
// at constant load.
function chrDrawBend(s, d, film, a) {
  const pts = d.pts ?? [[0, 0], [1, 1]];
  const Pc = d.Pc ?? 1;
  const p = a ? a.p : 1;
  const i = Math.min(pts.length - 1, Math.round(p * (pts.length - 1)));
  const [disp, P] = pts[i];
  const start = pts.findIndex(([, v]) => v >= 0.98 * Pc);
  let stop = start;
  for (let j = start; j < pts.length; j++) if (Math.abs(pts[j][1] - Pc) < 0.06 * Pc || pts[j][1] > 1.05 * Pc && j < start + 4) stop = j; else if (j > start + 4) break;
  const crackF = i < start ? 0 : clamp01((i - start) / Math.max(1, stop - start));
  const y = 300, hpx = 22;
  const outer = 90, inner = 200, L = 560, mid = (outer + L) / 2;
  const crack = (mid - inner) * crackF;
  const sag = 4 * Math.min(1, P / Pc) + 4 * crackF;
  const beam = (yy, h) => `<path class="chr-sample" d="M${outer - 30} ${yy}Q${mid} ${f1(yy + 2 * sag)} ${L + 30} ${yy}v${h}Q${mid} ${f1(yy + h + 2 * sag)} ${outer - 30} ${yy + h}Z"/>`;
  const head = 196 + sag * 1.4; // underside of the crosshead
  const curve = pts.slice(0, i + 1);
  const crackY = y + sag * 1.9;
  return `${cvdDefs}${chrDefs}
    <rect class="chr-part" x="${inner - 30}" y="${f1(head - 22)}" width="${L + outer - 2 * inner + 60}" height="22" rx="4"/>
    <rect class="chr-part" x="${mid - 34}" y="${f1(head - 58)}" width="68" height="36" rx="5"/>
    <path class="cvd-line" d="M${mid} 112V${f1(head - 58)}"/>
    <path class="chr-part" d="M${inner} ${f1(head)}V${f1(y - hpx - 26 + sag * 1.4)}M${L + outer - inner} ${f1(head)}V${f1(y - hpx - 26 + sag * 1.4)}" stroke-width="5"/>
    ${beam(y - hpx - 2, hpx)}
    <path d="M${outer - 30} ${y - 2}Q${mid} ${f1(y - 2 + 2 * sag)} ${L + 30} ${y - 2}v4Q${mid} ${f1(y + 2 + 2 * sag)} ${outer - 30} ${y + 2}Z" fill="${film}"/>
    ${beam(y + 2, hpx)}
    <path class="chr-notch" d="M${mid} ${f1(y - hpx - 2 + sag * 1.9)}V${f1(crackY - 2)}"/>
    ${crack > 0 ? `<path class="chr-crack" d="M${f1(mid - crack)} ${f1(crackY)}H${f1(mid + crack)}"/>` : ''}
    <circle class="chr-part" cx="${outer}" cy="${y + hpx + 16}" r="12"/><circle class="chr-part" cx="${L}" cy="${y + hpx + 16}" r="12"/>
    <circle class="chr-part" cx="${inner}" cy="${f1(y - hpx - 14 + sag * 1.4)}" r="12"/><circle class="chr-part" cx="${L + outer - inner}" cy="${f1(y - hpx - 14 + sag * 1.4)}" r="12"/>
    <rect class="chr-part" x="${outer - 40}" y="${y + hpx + 28}" width="${L - outer + 80}" height="18" rx="4"/>
    <path class="chr-load" d="M${mid + 50} ${f1(head - 70)}v28" marker-end="url(#chr-arrow-load)"/>
    <path class="cvd-dimension" d="M${outer} ${y + hpx + 56}H${inner}"/>
    ${chrScope(400, 20, 200, 104, 'Load P against displacement', [{ pts: curve, stroke: '#ffb27a' }], { xr: [0, pts[pts.length - 1][0]], yr: [0, 1.35 * Pc], cursor: a ? disp : null })}
    ${chrLcd(20, 20, 112, 'Load P', cvdFmt(P, P < 10 ? 2 : 1), 'N')}
    ${chrLcd(140, 20, 112, 'Displacement', cvdFmt(disp * 1000, 0), 'µm')}
    ${cvdNote(`L = ${cvdFmt(s.L)} mm`, (outer + inner) / 2, y + hpx + 74, '', 'middle')}
    ${cvdNote('Load cell', mid - 40, f1(head - 36), '', 'end')}
    ${cvdNote(!a ? 'Notch through the upper beam' : crackF === 0 ? 'Load rising' : crackF < 1 ? 'Crack runs along the interface at constant load' : 'Crack has reached the inner pins: load rises again', mid, 420, '', 'middle')}
    ${cvdNote('Interface crack', mid + 40, y - hpx - 44, `M${mid + 38} ${y - hpx - 40}L${mid + 22} ${f1(crackY - 1)}`, 'start')}
    ${cvdNote(`Si beams, h = ${cvdFmt(s.h, 2)} mm, b = ${cvdFmt(s.b)} mm`, mid, 446, '', 'middle')}`;
}

// anim: null when idle (static drawing of the finished measurement), else { p, t }.
export function chrBenchMarkup(method, settings, data, filmColour, anim = null) {
  const draw = { stylus: chrDrawStylus, csi: chrDrawCsi, se: chrDrawSe, xrr: chrDrawXrr, xps: chrDrawXps, sem: chrDrawSem, afm: chrDrawAfm,
    tape: chrDrawTape, scratch: chrDrawScratch, bend: chrDrawBend }[method];
  return `<svg class="chamber-svg cvd-svg chr-svg" viewBox="0 0 620 465" role="img" aria-label="Schematic of the instrument">${draw(settings, data, filmColour, anim)}</svg>`;
}
