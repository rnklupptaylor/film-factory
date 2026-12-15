import { POSITIONS, WAFER_RADIUS_CM } from './physics.mjs';

const PALETTE = ['var(--plot)', 'var(--loss)'];
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const decimal = (n, digits = 2) => Number(n.toFixed(digits)).toString().replace('-', '−');
export function sci(n, digits = 1) {
  const [mantissa, exponent] = n.toExponential(digits).split('e');
  const superscript = '-0123456789';
  return `${Number(mantissa)} × 10${String(Number(exponent)).split('').map((ch) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'[superscript.indexOf(ch)]).join('')}`;
}

function axisLabel(n) {
  if (n === 0) return '0';
  if (Math.abs(n) < .01 || Math.abs(n) >= 1e4) return n.toExponential(0).replace('e+', 'e');
  return decimal(n, Math.abs(n) < 10 ? 2 : 1);
}

function pointsPath(points, px, py) {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join(' ');
}

export function labelledPointsMarkup(markers, position, right, top) {
  const coincident = new Map();
  for (const marker of markers) {
    const [cx, cy] = position(marker.point);
    const key = `${cx.toFixed(1)}:${cy.toFixed(1)}`;
    if (!coincident.has(key)) coincident.set(key, { cx, cy, points: [] });
    coincident.get(key).points.push(marker);
  }
  return [...coincident.values()].map(({ cx, cy, points }) => {
    const symbols = points.slice(0, 3).map(({ colour }, i) =>
      `<circle class="comparison-point" cx="${cx}" cy="${cy}" r="${4 + 2.4 * i}" fill="${i ? 'none' : colour}" stroke="${i ? colour : 'var(--surface)'}"/>`).join('');
    const leftOfPoint = cx > right - 28;
    const number = points.length > 3 ? `${points.length} points` : points.map(({ label }) => label).join('/');
    const label = markers.length <= 12
      ? `<text class="comparison-point-number" x="${cx + (leftOfPoint ? -9 : 9)}" y="${cy + (cy < top + 12 ? 13 : -7)}" text-anchor="${leftOfPoint ? 'end' : 'start'}">${number}</text>` : '';
    const title = points.map(({ label, detail }) => `${label}. ${detail}`).join(' · ');
    return `<g><title>${title}</title>${symbols}${label}</g>`;
  }).join('');
}

export function chartMarkup({ title, xLabel, yLabel, xDomain, yDomain, log = false, xLog = false, lines = [], dots, marker, baseline, xReverse = false, labels = [], vlines = [], scatter = [], topAxis = null, yLabelSide = false, rightAxis = null }) {
  const x0 = yLabelSide ? 80 : 59, x1 = rightAxis ? 335 : 365, y0 = 38, y1 = 244;
  const px = (x) => (xReverse ? x1 - (x1 - x0) * (x - xDomain[0]) / (xDomain[1] - xDomain[0]) : x0 + (x1 - x0) * (x - xDomain[0]) / (xDomain[1] - xDomain[0]));
  const py = (y) => y1 - (y1 - y0) * (y - yDomain[0]) / (yDomain[1] - yDomain[0]);
  const tickLabel = (value, logarithmic) => {
    if (logarithmic) return sci(10 ** value, 0);
    if (!dots || value === 0) return axisLabel(value);
    const magnitude = Math.abs(value);
    return magnitude < .001 || magnitude >= 1e4 ? sci(value, 2)
      : Number(value.toPrecision(4)).toString().replace('-', '−');
  };
  const grid = range(5, (i) => {
    const y = yDomain[0] + (yDomain[1] - yDomain[0]) * i / 4;
    const x = xDomain[0] + (xDomain[1] - xDomain[0]) * i / 4;
    return `<path d="M${x0} ${py(y)}H${x1}M${px(x)} ${y0}V${y1}" fill="none" stroke="var(--grid)"/>
      <text x="${x0 - 8}" y="${py(y) + 4}" text-anchor="end">${tickLabel(y, log)}</text>
      <text x="${px(x)}" y="${y1 + 20}" text-anchor="middle">${tickLabel(x, xLog)}</text>`;
  }).join('');
  const curves = lines.map((line) => `<path d="${pointsPath(line.points, px, py)}" stroke="${line.stroke ?? PALETTE[line.colour ?? 0]}" stroke-width="${line.dotted ? 2.6 : line.dashed ? 2 : 2.8}" ${line.dotted ? 'stroke-dasharray="0.1 5.5"' : line.dashed ? 'stroke-dasharray="6 5"' : ''} fill="none" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
  const cursor = marker ? `<path d="M${px(marker[0])} ${y0}V${y1}" stroke="var(--muted)" stroke-opacity=".5" stroke-dasharray="3 4"/><circle cx="${px(marker[0])}" cy="${py(marker[1])}" r="5" fill="var(--plot)" stroke="var(--surface)" stroke-width="2"/>` : '';
  const points = dots ? labelledPointsMarkup(dots, ([x, y]) => [px(x), py(y)], x1, y0) : '';
  const spots = scatter.map(({ points: pts, fill = 'var(--ink)', r = 2.1, hollow = false }) => pts.map(([x, y]) => (hollow
    ? `<circle cx="${px(x).toFixed(1)}" cy="${py(y).toFixed(1)}" r="${r}" fill="var(--surface)" stroke="${fill}" stroke-width="1.8"/>`
    : `<circle cx="${px(x).toFixed(1)}" cy="${py(y).toFixed(1)}" r="${r}" fill="${fill}" fill-opacity=".75"/>`)).join('')).join('');
  const clampY = (y) => Math.min(y1 - 4, Math.max(y0 + 10, y));
  const marks = vlines.map(({ x, label, stroke = 'var(--muted)' }, i) => `<path d="M${px(x).toFixed(1)} ${y0}V${y1}" stroke="${stroke}" stroke-dasharray="4 4"/>${label ? `<text class="chart-note" x="${(px(x) + 3).toFixed(1)}" y="${y0 + 11 + 13 * (i % 2)}">${label}</text>` : ''}`).join('')
    + labels.map(({ x, y, text, anchor = 'middle' }) => `<text class="chart-note" x="${px(x).toFixed(1)}" y="${clampY(py(y) - 6).toFixed(1)}" text-anchor="${anchor}">${text}</text>`).join('');
  // Optional second scale along the top edge, e.g. temperature above 1000/T.
  let lastTop = -Infinity;
  const topTicks = topAxis ? topAxis.ticks.filter(([x]) => x >= Math.min(...xDomain) && x <= Math.max(...xDomain))
    .sort((a, b) => px(a[0]) - px(b[0])).filter(([x]) => { if (px(x) - lastTop < 30) return false; lastTop = px(x); return true; }) : [];
  const top = topAxis ? topTicks.map(([x, text]) =>
    `<path d="M${px(x).toFixed(1)} ${y0}v-5" stroke="var(--muted)"/><text class="chart-top" x="${px(x).toFixed(1)}" y="${y0 - 8}" text-anchor="middle">${text}</text>`).join('')
    + `<path d="M${x0} ${y0}H${x1}" stroke="var(--muted)" opacity=".55"/><text class="chart-top major" x="${x1}" y="18" text-anchor="end">${topAxis.label}</text>` : '';
  // Optional second quantity on a right-hand scale: { label, domain, stroke, lines, scatter, marker, baseline }.
  let right = '';
  if (rightAxis) {
    const [lo, hi] = rightAxis.domain, col = rightAxis.stroke ?? 'var(--loss)';
    const qy = (y) => y1 - (y1 - y0) * (y - lo) / (hi - lo);
    const fmt = (v) => Number(v.toPrecision(3)).toString();
    right = range(5, (i) => { const v = lo + (hi - lo) * i / 4; return `<text x="${x1 + 6}" y="${qy(v) + 4}" text-anchor="start" fill="${col}">${fmt(v)}</text>`; }).join('')
      + `<path d="M${x1} ${y0}V${y1}" stroke="${col}" opacity=".55"/><text class="major" x="389" y="19" text-anchor="end" fill="${col}">${rightAxis.label}</text>`
      + (rightAxis.baseline !== undefined ? `<path d="M${x0} ${qy(rightAxis.baseline)}H${x1}" stroke="${col}" stroke-dasharray="4 5" opacity=".45"/>` : '')
      + (rightAxis.lines ?? []).map((line) => `<path d="${pointsPath(line.points, px, qy)}" stroke="${line.stroke ?? col}" stroke-width="${line.dashed ? 2 : 2.8}" ${line.dashed ? 'stroke-dasharray="6 5"' : ''} fill="none" stroke-linejoin="round" stroke-linecap="round"/>`).join('')
      + (rightAxis.scatter ?? []).map(({ points: pts, fill = col, r = 4, square = false }) => pts.map(([x, y]) => (square
        ? `<rect x="${(px(x) - r).toFixed(1)}" y="${(qy(y) - r).toFixed(1)}" width="${2 * r}" height="${2 * r}" fill="var(--surface)" stroke="${fill}" stroke-width="1.8"/>`
        : `<circle cx="${px(x).toFixed(1)}" cy="${qy(y).toFixed(1)}" r="${r}" fill="var(--surface)" stroke="${fill}" stroke-width="1.8"/>`)).join('')).join('')
      + (rightAxis.marker ? `<circle cx="${px(rightAxis.marker[0])}" cy="${qy(rightAxis.marker[1])}" r="5" fill="${col}" stroke="var(--surface)" stroke-width="2"/>` : '');
  }
  return `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="${title}. ${yLabel}${rightAxis ? ` and ${rightAxis.label}` : ''} by ${xLabel}.">
    ${yLabelSide ? `<text class="major" transform="translate(14 ${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">${yLabel}</text>` : `<text class="major" x="11" y="19">${yLabel}</text>`}${grid}${top}
    ${baseline !== undefined ? `<path d="M${x0} ${py(baseline)}H${x1}" stroke="var(--muted)" stroke-dasharray="4 5" opacity=".55"/>` : ''}
    <path d="M${x0} ${y0}V${y1}H${x1}" stroke="var(--muted)" opacity=".55" fill="none"/>${scatter.some((sc) => sc.hollow) ? `${curves}${spots}` : `${spots}${curves}`}${marks}${cursor}${points}${right}
    <text class="major" x="${(x0 + x1) / 2}" y="286" text-anchor="middle">${xLabel}</text>
  </svg>`;
}

export function growthPlot(history, duration) {
  const max = Math.max(.02, ...history.map(p => p[1]));
  return chartMarkup({ title: 'Film growth at centre', xLabel: 'Time t (s)', yLabel: 'Thickness h (nm)', xDomain: [0,duration], yDomain: [0,max * 1.13],
    lines: [{ points: history }], marker: history.at(-1) });
}

export function profilePlot(profile) {
  const points = POSITIONS.map((x, i) => [x * 10, profile[i]]);
  return chartMarkup({ title: 'Wafer thickness profile', xLabel: 'Position x (mm)', yLabel: 'Thickness h (nm)', xDomain: [-10 * WAFER_RADIUS_CM, 10 * WAFER_RADIUS_CM],
    yDomain: [0, Math.max(.02, ...profile) * 1.13], lines: [{ points }] });
}
