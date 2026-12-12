// vieV – technische Zeichnungen und Marke als SVG, erzeugt aus denselben Maßen wie das 3D-Modell.
import { fmt } from './system.js';

// Rechteck mit vier einzelnen Eckradien [oben links, oben rechts, unten rechts, unten links]
export function rr(x0, y0, x1, y1, [tl, tr, br, bl]) {
  const a = (r, x, y) => (r ? `A${r},${r} 0 0 1 ${x},${y}` : '');
  return `M${x0 + tl},${y0}H${x1 - tr}${a(tr, x1, y0 + tr)}V${y1 - br}${a(br, x1 - br, y1)}` +
         `H${x0 + bl}${a(bl, x0, y1 - bl)}V${y0 + tl}${a(tl, x0 + tl, y0)}Z`;
}

const INK = 'var(--ink)', MUTED = 'var(--n-55)', FAINT = 'var(--n-87)';
const T = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-size="${o.size ?? 2.3}" text-anchor="${o.anchor ?? 'middle'}" ` +
  `fill="${o.fill ?? INK}" font-weight="${o.weight ?? 550}"${o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ''}>${s}</text>`;
const LINE = (x1, y1, x2, y2, o = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.stroke ?? MUTED}" stroke-width="${o.w ?? 0.15}"` +
  `${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;

// Maßlinien
function dimH(x1, x2, y, label, o = {}) {
  const t = 0.8;
  return LINE(x1, y, x2, y) + LINE(x1, y - t, x1, y + t) + LINE(x2, y - t, x2, y + t) +
    (o.from !== undefined ? LINE(x1, o.from, x1, y, { stroke: FAINT }) + LINE(x2, o.from, x2, y, { stroke: FAINT }) : '') +
    T((x1 + x2) / 2, y + (o.below ? 3 : -1.1), label, o);
}
function dimV(y1, y2, x, label, o = {}) {
  const t = 0.8, ym = (y1 + y2) / 2;
  return LINE(x, y1, x, y2) + LINE(x - t, y1, x + t, y1) + LINE(x - t, y2, x + t, y2) +
    (o.from !== undefined ? LINE(o.from, y1, x, y1, { stroke: FAINT }) + LINE(o.from, y2, x, y2, { stroke: FAINT }) : '') +
    T(x + (o.left ? -1.1 : 3), ym, label, { ...o, rot: -90 });
}

// Draufsicht. Koordinaten: x quer (−25 … 25), y in SVG von hinten (0) nach vorn (80).
export function topView(m, c = {}, o = {}) {
  const { body = 'none', head = body, metal = 'none', accent = metal, hinge = metal, port = metal, stroke = 'none', sw = 0.25, big = m.R_DIAL } = c;
  const { angle = 0, detail = true } = o;
  const Y = (y) => m.L - y, g = m.T / 2, s = `stroke="${stroke}" stroke-width="${sw}"`;
  const py = Y(m.PIVOT_Y);
  const btn = m.BTN_Y.map((y0) => `<path d="${rr(m.XL - m.BTN_W / 2, Y(y0 + m.BTN_D), m.XL + m.BTN_W / 2, Y(y0),
    [m.BTN_R, m.BTN_RBIG, m.BTN_R, m.BTN_R])}" fill="${metal}" ${s}/>`).join('');
  const left =
    `<path d="${rr(-m.WH, 0, -g, m.L, [m.R_CORNER, 0, 0, m.R_CORNER])}" fill="${body}" ${s}/>` +
    (head !== body ? `<path d="${rr(-m.WH, 0, -g, Y(m.SPLIT_Y), [m.R_CORNER, 0, 0, 0])}" fill="${head}"/>` : '') +
    (detail ? btn : '');
  const right =
    `<path d="${rr(g, 0, m.WH, m.L, [0, big, m.R_CORNER, 0])}" fill="${body}" ${s}/>` +
    (head !== body ? `<path d="${rr(g, 0, m.WH, Y(m.SPLIT_Y), [0, big, 0, 0])}" fill="${head}"/>` : '') +
    (detail ? `<circle cx="${m.DIAL_C[0]}" cy="${Y(m.DIAL_C[1])}" r="${m.R_DIAL}" fill="${accent}" ${s}/>` +
      `<rect x="${m.WH + m.T}" y="${Y(m.KNOB_Y + m.KNOB_L / 2)}" width="${m.KNOB_T - m.T}" height="${m.KNOB_L}" rx="0.5" fill="${metal}" ${s}/>` : '');
  return `<g transform="rotate(${-angle / 2} 0 ${py})">${left}</g><g transform="rotate(${angle / 2} 0 ${py})">${right}</g>` +
    (detail ? `<circle cx="0" cy="${py}" r="${m.HINGE_R}" fill="${hinge}" ${s}/><circle cx="0" cy="${py}" r="${m.PIN_R}" fill="${port}" ${s}/>` : '');
}

export function svg(viewBox, inner, cls = '') {
  return `<svg class="${cls}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" font-family="Zalando Sans, sans-serif">${inner}</svg>`;
}

// 1 · Draufsicht mit Bemaßung
export function drawingTop(m) {
  const Y = (y) => m.L - y, xl = -m.WH, xr = m.WH;
  let g = '';
  for (let i = 1; i < 8; i++) g += LINE(xl, i * 10, xr, i * 10, { stroke: FAINT, w: 0.1 });       // 1-cm-Modul
  for (let i = -2; i <= 2; i++) if (i) g += LINE(i * 10, 0, i * 10, m.L, { stroke: FAINT, w: 0.1 });
  g += topView(m, { body: 'var(--surface)', metal: 'var(--n-87)', port: 'var(--surface)', stroke: INK });
  g += LINE(xl - 12, Y(m.SPLIT_Y), xr + 1, Y(m.SPLIT_Y), { stroke: INK, dash: '1 1', w: 0.2 });
  // Breite
  g += dimH(xl, 0, m.L + 5, '25', { from: m.L }) + dimH(0, xr, m.L + 5, '25', { from: m.L });
  g += dimH(xl, xr, m.L + 10, '50', { below: false });
  // Länge und Schlitz rechts
  g += dimV(Y(m.SLOT_Y0 + m.SLOT_L), Y(m.SLOT_Y0), xr + 6, '34', { from: xr });
  g += dimV(0, m.L, xr + 12, '80', { from: xr });
  // Knopfkanten als Ordinaten links
  [0, ...m.BTN_Y].forEach((y) => {
    g += LINE(xl - 5, Y(y), xl - 1, Y(y)) + T(xl - 6, Y(y) + 0.8, fmt(y), { anchor: 'end' });
  });
  // Teilung 2/3 : 1/3
  g += dimV(0, Y(m.SPLIT_Y), xl - 14, '1/3', { left: true }) + dimV(Y(m.SPLIT_Y), m.L, xl - 14, '2/3', { left: true });
  // Knopfmaße
  const bx0 = m.XL - m.BTN_W / 2, bx1 = m.XL + m.BTN_W / 2, top = Y(m.BTN_Y[2] + m.BTN_D);
  g += dimH(bx0, bx1, top - 3, `${fmt(m.BTN_W)} = 2/3`, { from: top });
  g += dimV(Y(m.BTN_Y[0] + m.BTN_D), Y(m.BTN_Y[0]), 5, fmt(m.BTN_D), { from: bx1 });
  // Radien
  g += T(m.DIAL_C[0], Y(m.DIAL_C[1]) + 0.8, `R ${fmt(m.R_DIAL)}`) + T(xr + 2, m.L + 2.6, 'R 2', { anchor: 'start', fill: MUTED });
  return svg('-45 -4 91 99', g, 'drawing');
}

// 2 · Ansichten: Seite, Front, Rückseite im selben Maßstab
export function drawingViews(m) {
  const Z = (z) => m.H - z;
  let g = '';
  // Seite rechts, Front links im Bild
  const e = m.R_EDGE, lip = m.DIAL_C[1] - m.DIAL_CUT;
  g += `<g transform="translate(10 8)">` +
    `<path d="${rr(-m.HINGE_R, 0, 0.5, m.H, [0, 0, 0, 0])}" fill="var(--n-87)" stroke="${INK}" stroke-width="0.25"/>` +
    `<path d="${rr(0, 0, m.L, m.H, [e, e, e, e])}" fill="var(--surface)" stroke="${INK}" stroke-width="0.25"/>` +
    `<path d="${rr(lip, 0, m.L, m.DIAL_H, [0, e, 0, 0])}" fill="var(--n-87)" stroke="${INK}" stroke-width="0.25"/>` +
    `<path d="${rr(m.SLOT_Y0, Z(m.H / 2 + m.SLOT_H / 2), m.SLOT_Y0 + m.SLOT_L, Z(m.H / 2 - m.SLOT_H / 2), [1, 1, 1, 1])}" fill="var(--n-92)" stroke="${INK}" stroke-width="0.2"/>` +
    `<path d="${rr(m.KNOB_Y - m.KNOB_L / 2, Z(m.H / 2 + m.KNOB_H / 2), m.KNOB_Y + m.KNOB_L / 2, Z(m.H / 2 - m.KNOB_H / 2), [1, 1, 1, 1])}" fill="var(--n-87)" stroke="${INK}" stroke-width="0.25"/>` +
    LINE(m.SPLIT_Y, -2, m.SPLIT_Y, m.H + 2, { stroke: INK, dash: '1 1', w: 0.2 }) +
    dimH(0, m.SLOT_Y0, -3, '8', { from: 0 }) + dimH(m.SLOT_Y0, m.SLOT_Y0 + m.SLOT_L, -3, '34', { from: 0 }) +
    dimH(0, m.L, m.H + 4, '80', { from: m.H, below: true }) +
    dimV(0, m.H, -4, '10', { from: 0, left: true }) + dimV(0, m.DIAL_H, m.L + 4, '3', { from: m.L }) +
    T(m.KNOB_Y, m.H + 3, '8 × 5', { fill: MUTED }) + T(m.SPLIT_Y + 1.5, -0.6, '2/3', { anchor: 'start', fill: MUTED }) +
    T(-m.HINGE_R, -9, 'Seite', { anchor: 'start', fill: MUTED }) + `</g>`;
  // Front
  const hs = m.HINGE_SPLIT, hr = m.HINGE_R, g2 = m.T / 2;
  g += `<g transform="translate(35 42)">` +
    `<path d="${rr(-m.WH, 0, -g2, m.H, [e, 0, 0, e])}" fill="var(--surface)" stroke="${INK}" stroke-width="0.25"/>` +
    `<path d="${rr(g2, 0, m.WH, m.H, [0, e, e, 0])}" fill="var(--surface)" stroke="${INK}" stroke-width="0.25"/>` +
    `<path d="${rr(-hr, 0, hr, m.H, [0, 0, 0, 0])}" fill="var(--n-87)" stroke="${INK}" stroke-width="0.25"/>` +
    LINE(-hr, Z(hs[0]), hr, Z(hs[0]), { stroke: INK, w: 0.2 }) + LINE(-hr, Z(hs[0] + hs[1]), hr, Z(hs[0] + hs[1]), { stroke: INK, w: 0.2 }) +
    `<path d="${rr(m.XL - m.USB_W / 2, Z(m.H / 2 + m.USB_H / 2), m.XL + m.USB_W / 2, Z(m.H / 2 - m.USB_H / 2), [1.63, 1.63, 1.63, 1.63])}" fill="var(--n-92)" stroke="${INK}" stroke-width="0.2"/>` +
    dimV(Z(hs[0]), m.H, hr + 3, '2') + dimV(Z(hs[0] + hs[1]), Z(hs[0]), hr + 3, '5') + dimV(0, Z(hs[0] + hs[1]), hr + 3, '3') +
    dimH(m.XL - m.USB_W / 2, m.XL + m.USB_W / 2, -3, 'USB-C', { from: 0 }) +
    dimH(-m.WH, m.WH, m.H + 4, '50', { from: m.H, below: true }) +
    T(-m.WH, -9, 'Front', { anchor: 'start', fill: MUTED }) + `</g>`;
  // Rückseite, gespiegelt gesehen
  const c1 = m.CAM_X, c2 = m.LASER_X;
  g += `<g transform="translate(95 42)">` +
    `<path d="${rr(-m.WH, 0, -g2, m.H, [e, 0, 0, e])}" fill="var(--surface)" stroke="${INK}" stroke-width="0.25"/>` +
    `<path d="${rr(g2, 0, m.WH, m.H, [0, e, e, 0])}" fill="var(--surface)" stroke="${INK}" stroke-width="0.25"/>` +
    `<path d="${rr(-m.WH, 0, -(m.DIAL_C[0] - m.DIAL_CUT), m.DIAL_H, [e, 0, 0, 0])}" fill="var(--n-87)" stroke="${INK}" stroke-width="0.25"/>` +
    [[c1, m.CAM_RING, m.CAM_LENS], [c2, m.LASER_RING, m.LASER_D]].map(([c, ring, lens]) =>
      `<circle cx="${-c}" cy="${m.H / 2}" r="${ring / 2}" fill="var(--n-87)" stroke="${INK}" stroke-width="0.2"/>` +
      `<circle cx="${-c}" cy="${m.H / 2}" r="${lens / 2}" fill="${INK}"/>`).join('') +
    `<circle cx="${-m.XL}" cy="${m.H / 2}" r="${m.MIC_D / 2}" fill="${INK}"/>` +
    dimH(-c1, 0, -3, '3', { from: 0 }) + dimH(-c2, 0, -6.5, '8', { from: 0 }) +
    dimV(0, m.DIAL_H, -m.WH - 4, '3', { from: -m.WH, left: true }) +
    dimH(-m.WH, m.WH, m.H + 4, '50', { from: m.H, below: true }) +
    T(m.WH, -9, 'Rückseite', { anchor: 'end', fill: MUTED }) + `</g>`;
  return svg('0 -4 130 64', g, 'drawing');
}

// 3 · Selbstähnlichkeit: Gerät, Knopf, Karte – dieselbe Form
export function drawingSimilar(m) {
  const k = m.K, lab = { fill: MUTED, size: 3.4, anchor: 'start' };
  let g = `<path d="${rr(0, 0, 50, 80, [m.R_CORNER, m.R_DIAL, m.R_CORNER, m.R_CORNER])}" fill="var(--surface)" stroke="${INK}" stroke-width="0.4"/>` +
    T(0, 87, 'Gerät · 1 : 1', lab);
  g += `<path d="${rr(60, 80 - 50 * k, 60 + 80 * k, 80, [m.BTN_R, m.BTN_RBIG, m.BTN_R, m.BTN_R])}" fill="${INK}"/>` +
    T(60, 87, 'Knopf · 1 : 4,8', lab);
  g += `<path d="${rr(0, 98, 80, 148, [3.2, 13.6, 3.2, 3.2])}" fill="var(--n-87)" stroke="${INK}" stroke-width="0.4"/>` +
    T(0, 155, 'Kachel · Ecken 13 und 55 px', lab);
  return svg('-2 -2 104 160', g, 'drawing');
}

// Marke: das geöffnete Gerät von oben. 36° = goldenes Dreieck.
export function mark(m, fill = 'currentColor', angle = 36) {
  return svg('-48.6 3.9 97.2 83.8', topView(m, { body: fill, metal: fill }, { angle, detail: false }) +
    `<circle cx="0" cy="${m.L - m.PIVOT_Y}" r="${m.HINGE_R}" fill="${fill}"/>`, 'mark');
}

// Marke ab V2: ohne Scharnier, die große Ecke oben rechts noch größer (21 statt 10)
export function markV(m, fill = 'currentColor', big = 21, angle = 36) {
  return svg('-48.6 3.9 97.2 83.8', topView(m, { body: fill, metal: fill, big }, { angle, detail: false }), 'mark');
}

// Konstruktion der Marke
export function drawingMark(m) {
  const py = m.L - m.PIVOT_Y, a = 18 * Math.PI / 180, len = m.L - m.PIVOT_Y;
  const bx = Math.sin(a) * len, by = py - Math.cos(a) * len;
  let g = topView(m, { body: 'var(--ink)', metal: 'var(--ink)' }, { angle: 36, detail: false }) +
    `<circle cx="0" cy="${py}" r="${m.HINGE_R}" fill="var(--ink)"/>`;
  g += `<path d="M0,${py}L${-bx},${by}L${bx},${by}Z" fill="var(--n-87)" stroke="var(--ink)" stroke-width="0.3" stroke-dasharray="1.3 1.3"/>`;
  g += T(0, by - 3, `Öffnung ${fmt(2 * bx, 1)} mm = Schenkel / φ`, { fill: MUTED, size: 3.4 }) + T(0, by + 26, '36°', { size: 5 });
  return svg('-56 -10 112 104', g, 'drawing');
}

// Flache Draufsicht in einer Farbwelt
export function flat(m, cw, angle = 0) {
  return svg('-34 -4 68 90', topView(m, { body: cw.body, head: cw.head, metal: cw.metal, accent: cw.accent, hinge: cw.body, port: cw.head }, { angle }), 'flat');
}
