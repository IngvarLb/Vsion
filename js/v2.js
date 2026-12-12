// Vsion V2 – Seite für die neuen Gedanken, mit 3D-Baukasten.
import * as THREE from 'three';
import { loadSystem, state } from './system.js';
import { markV, svg, rr } from './drawings.js';
import { startDots } from './dots.js';
import { startDurchblick } from './durchblick.js';
import { THOUGHTS, PARTS, SLOTS, START } from './v2-data.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

startDots();
const sys = await loadSystem();
const m = sys.mm;
const v2 = (await (await fetch('system-v2.json')).json()).mm;

const ORANGE = '#E34C2C';

// ── Kleine Zeichnungen für die Karten ─────────────────
const GREY = { kern: 'var(--n-21)', oben: 'var(--n-55)', seite: 'var(--n-79)' };
const half = (s) => {                                     // Querschnitt einer Hälfte: Kern, Fläche oben, Fläche seitlich
  const x = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
  const [k0, k1] = x(v2.T / 2, v2.X_SIDE), [s0, s1] = x(v2.X_SIDE + 0.3, v2.WH);
  return `<rect x="${k0}" y="${v2.H - v2.Z_TOP}" width="${k1 - k0}" height="${v2.Z_TOP}" fill="${GREY.kern}"/>` +
    `<rect x="${k0}" y="0" width="${k1 - k0}" height="${v2.H - v2.Z_TOP - 0.3}" fill="${GREY.oben}"/>` +
    `<rect x="${s0}" y="0" width="${s1 - s0}" height="${v2.H}" fill="${GREY.seite}"/>`;
};
const PW = v2.X_SIDE - v2.T / 2, PL = v2.SPLIT_Y - 0.1, LIGHT = 'var(--n-79)';
const plate = (inner) => svg(`-2 -2 ${PW + 4} ${PL + 4}`, `<rect width="${PW}" height="${PL}" rx="0.5" fill="${GREY.kern}"/>${inner}`, 'drawing');
const flank = (inner) => svg(`-2 -8 ${PL + 4} 26`, `<rect width="${PL}" height="10" rx="2" fill="${GREY.kern}"/>${inner}`, 'drawing');
const face = (inner) => svg('-2 -6 29 22', `<rect width="25" height="10" rx="0.5" fill="${GREY.kern}"/><rect x="6" y="2.5" width="13" height="5" rx="2.5" fill="var(--n-13)"/>${inner}`, 'drawing');
// Raster aus cols × rows Feldern, mittig auf der Fläche. size = Feldgröße (0: nur Mittelpunkte), pitch = Abstand der Mitten
function cells(cols, rows, size, pitch, draw) {
  const x0 = (PW - (cols - 1) * pitch - size) / 2, y0 = (PL - (rows - 1) * pitch - size) / 2;
  let out = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out += draw(x0 + c * pitch, y0 + r * pitch, c, r);
  return out;
}
const ART = {
  section: () => svg('-27 -3 54 16', half(1) + half(-1), 'drawing'),
  halves: () => svg('-30 -3 60 86',
    `<path d="${rr(0.5, 0, 25, 80, [0, 10, 2, 0])}" fill="${GREY.kern}"/><circle cx="15" cy="10" r="10" fill="#E34C2C"/>` +
    `<path d="${rr(-25, 0, -4.5, 80, [2, 0, 0, 2])}" fill="none" stroke="var(--n-55)" stroke-width="0.5" stroke-dasharray="2 2"/>`, 'drawing'),
  dock: () => svg('-16 -6 32 12',
    `<rect x="-14" y="-1.5" width="28" height="3" rx="1.5" fill="${GREY.seite}"/>` +
    [-4, -2, 0, 2, 4].map((x) => `<circle cx="${x}" cy="0" r="0.6" fill="${GREY.kern}"/>`).join('') +
    `<circle cx="-11" cy="0" r="1.2" fill="${GREY.oben}"/><circle cx="11" cy="0" r="1.2" fill="${GREY.oben}"/>`, 'drawing'),
  word: () => `<span class="mock__word" style="font-size:var(--t-55)">${markV(m, ORANGE)}sion</span>`,
  // Fläche oben, von oben gesehen (Kopf oben)
  'p-knoepfe': () => plate([8, 21, 34].map((y) => `<rect x="${PW / 2 - 8.33}" y="${PL - y - 10.42}" width="16.67" height="10.42" rx="0.6" fill="${LIGHT}"/>`).join('')),
  'p-zahlen': () => plate(cells(2, 5, 8, 10, (x, y) => `<rect x="${x}" y="${y}" width="8" height="8" rx="1" fill="${LIGHT}"/>`)),
  // Drahtgeflecht im Rahmen von 1 mm: 19 Drähte im Abstand 1, gegenphasig geschwungen (Ausschlag 0,618, Windung 2 mm)
  'p-lautsprecher': () => plate(`<rect x="1" y="1" width="${PW - 2}" height="${PL - 2}" rx="1" fill="var(--n-13)"/>` +
    Array.from({ length: 19 }, (_, i) => {
      const x0 = PW / 2 - 9 + i;
      let d = '';
      for (let y = 1.2; y <= PL - 1.2; y += 0.25) d += `${d ? 'L' : 'M'}${(x0 + 0.618 * Math.sin(Math.PI * (y - PL / 2) + i * Math.PI)).toFixed(2)} ${y.toFixed(2)}`;
      return `<path d="${d}" fill="none" stroke="${LIGHT}" stroke-width="0.34"/>`;
    }).join('')),
  'p-anzeige': () => plate(cells(8, 21, 0, v2.PX_PITCH, (x, y, c, r) =>
    `<rect x="${x - 0.9}" y="${y - 0.9}" width="1.8" height="1.8" fill="${Math.abs(c - 3.5) + Math.abs(r - 10) < 4 ? LIGHT : 'var(--n-34)'}"/>`)),
  // Seitenteil, von der Seite gesehen
  's-regler': () => flank(`<rect x="8" y="4" width="34" height="2" rx="1" fill="var(--n-13)"/><rect x="17" y="2.5" width="8" height="5" rx="1" fill="${LIGHT}"/>`),
  // das ganze Seitenteil bezogen: Narbung als versetzte Punkte
  's-leder': () => flank(`<rect width="${PL}" height="10" rx="2" fill="var(--n-34)"/>` +
    Array.from({ length: 5 }, (_, r) => Array.from({ length: 26 }, (_, c) =>
      `<circle cx="${(1.6 + c * 2 + (r % 2)).toFixed(1)}" cy="${1.4 + r * 1.8}" r="0.34" fill="var(--n-55)"/>`).join('')).join('')),
  // Hauptfunktion im Kopf des Zusatzmoduls, von vorn gesehen
  'f-kamera': () => face(`<circle cx="12.5" cy="5" r="1.5" fill="${LIGHT}"/><circle cx="12.5" cy="5" r="0.8" fill="var(--n-13)"/>`),
  'f-lidar': () => face([9.5, 15.5].map((x) => `<circle cx="${x}" cy="5" r="1" fill="${LIGHT}"/>`).join('') + `<rect x="11.5" y="4" width="2" height="2" rx="0.4" fill="var(--n-55)"/>`),
  'f-infrarot': () => face(`<circle cx="12.5" cy="5" r="1.5" fill="var(--n-55)"/>`),
  'f-mikrofon': () => face([-4, -2, 0, 2, 4].map((d) => `<circle cx="${12.5 + d}" cy="5" r="0.5" fill="${LIGHT}"/>`).join('')),
  'f-licht': () => face(`<circle cx="12.5" cy="5" r="2.2" fill="${LIGHT}"/>`),
  'f-lichtbogen': () => face([11, 14].map((x) => `<circle cx="${x}" cy="5" r="0.6" fill="${LIGHT}"/>`).join('')),
};

const hydrate = (root = document) => {
  // das V ist das Bildzeichen: in der Kopfzeile orange, im großen Schriftzug ruhig in der Schriftfarbe
  $$('[data-wordmark]', root).forEach((el) => { el.innerHTML = `${markV(m, el.dataset.wordmark === 'ruhig' ? 'currentColor' : ORANGE)}sion`; });
  $$('[data-parts]', root).forEach((el) => {
    el.innerHTML = PARTS.map((t) => `<article class="idea"><span class="label">${t.ort} · ${t.stand}</span>
      <div class="idea__art">${ART[t.art]()}</div><h3>${t.title}</h3><p class="small">${t.text}</p></article>`).join('');
  });
  $$('[data-thoughts]', root).forEach((el) => {
    el.innerHTML = THOUGHTS.map((t, i) => `<article class="idea"><span class="label">Gedanke ${i + 1} · ${t.stand}</span>
      <div class="idea__art">${t.art ? ART[t.art]() : ''}</div><h3>${t.title}</h3><p class="small">${t.text}</p></article>`).join('');
  });
};
hydrate();

// ── Zweite Schicht ────────────────────────────────────
const sheet = $('#sheet');
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]') || e.target.closest('.menu a')) { sheet.close(); return; }
  if (e.target === sheet) {
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
    return;
  }
  const opener = e.target.closest('[data-sheet]');
  if (!opener) return;
  const tpl = document.getElementById(opener.dataset.sheet);
  sheet.innerHTML = '<button class="chip sheet__close" data-close>Schließen</button>';
  sheet.append(tpl.content.cloneNode(true));
  hydrate(sheet);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
});

// ── Pixelanzeige: 8 × 21 grobe Punkte, fünf ruhige Rückmeldungen ──
// Ruhig heißt: langsame Bewegung, Punkte blenden weich ein und aus, Szenen gehen ineinander über.
// Form der Punkte: quadratisch. Zum Vergleich mit runden Punkten die Seite mit ?pixel=rund öffnen.
const COLS = v2.PX_COLS, ROWS = v2.PX_ROWS, DOT = 21;
const ROUND = new URLSearchParams(location.search).get('pixel') === 'rund';
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
function makeDisplay() {
  const canvas = document.createElement('canvas');
  canvas.width = COLS * DOT; canvas.height = ROWS * DOT;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;                                        // Zeile 0 liegt am Kopf des Geräts
  tex.colorSpace = THREE.SRGBColorSpace;
  const grid = new Float32Array(COLS * ROWS), shown = new Float32Array(COLS * ROWS);
  const set = (x, y, v = 1) => { if (x >= 0 && x < COLS && y >= 0 && y < ROWS) grid[y * COLS + x] = Math.max(grid[y * COLS + x], v); };
  const digit = (n, x0, y0) => { for (let i = 0; i < 15; i++) if (DIGITS[n][i] === '1') set(x0 + (i % 3), y0 + Math.floor(i / 3)); };
  const mid = Math.round((ROWS - 1) / 2);
  const SCENES = [
    ['Zuhören', (t) => {                                    // Pegel: acht Säulen atmen langsam um die Mitte
      for (let x = 0; x < COLS; x++) {
        const h = 1 + Math.round((0.5 + 0.5 * Math.sin(t * 1.3 + x * 0.9)) * 3);
        for (let dy = -h; dy <= h; dy++) set(x, mid + dy, 1 - Math.abs(dy) / (h + 1) * 0.6);
      }
    }],
    ['Zeigen', (t) => {                                     // Ziel: ein Ring wandert langsam nach außen
      const r = (t * 1.3) % 8;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (Math.abs(Math.hypot(x - 3.5, y - mid + 0.5) - r) < 0.6) set(x, y, 1 - r / 8);
      }
      for (const [x, y] of [[3, mid - 1], [4, mid - 1], [3, mid], [4, mid]]) set(x, y);
    }],
    ['Denken', (t) => {                                     // eine Welle zieht langsam über die Länge
      for (let y = 0; y < ROWS; y++) set(Math.round(3.5 + 2.5 * Math.sin(y * 0.5 - t * 1.1)), y);
    }],
    ['Wert', (t) => {                                       // Zahl und Balken, wie beim Drehen am Rad
      const val = Math.round(50 + 21 * Math.sin(t * 0.5));
      digit(Math.floor(val / 10), 1, 2); digit(val % 10, 5, 2);
      const rows = 11, full = Math.round(val / 99 * rows);
      for (let i = 0; i < rows; i++) for (let x = 2; x <= 5; x++) set(x, 19 - i, i < full ? 1 : 0.13);
    }],
    ['Fertig', (t) => {                                     // Haken wird gezeichnet und bleibt stehen
      const path = [[1, 10], [2, 11], [3, 12], [4, 11], [5, 10], [6, 9], [6, 8]];
      path.slice(0, Math.floor(t * 5)).forEach(([x, y]) => { set(x, y); set(x, y - 1); });
    }],
  ];
  const LEN = 8;                                            // Sekunden je Szene
  let last = -1, name = '';
  return {
    tex,
    get name() { return name; },
    update(time) {
      const f = Math.floor(time * 21);
      if (f === last) return;
      last = f;
      grid.fill(0);
      const t = time % LEN;
      const [n, draw] = SCENES[Math.floor(time / LEN) % SCENES.length];
      name = n;
      draw(t);
      const fade = Math.min(1, t / 0.8, (LEN - t) / 0.8);  // Szenen blenden ineinander
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x;
        shown[i] += (grid[i] * fade - shown[i]) * 0.21;     // jeder Punkt folgt seinem Ziel weich
        const g = Math.round(255 * (0.04 + 0.96 * shown[i]));
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        if (ROUND) {
          ctx.beginPath();
          ctx.arc((x + 0.5) * DOT, (y + 0.5) * DOT, DOT * 0.34, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect((x + 0.13) * DOT, (y + 0.13) * DOT, DOT * 0.74, DOT * 0.74);
        }
      }
      tex.needsUpdate = true;
    },
  };
}
const display = makeDisplay();
const clock0 = performance.now();
const tickDisplay = () => display.update((performance.now() - clock0) / 1000);
function attachDisplay(dev) {                               // das Pixelfeld leuchtet aus der Platte heraus
  const feld = dev.userData.root.getObjectByName('KernOben_Display_Feld');
  if (!feld) return;
  feld.material = new THREE.MeshPhysicalMaterial({ color: state.colorway.body, roughness: 0.55, metalness: 0.55,
    emissive: '#F2F2F2', emissiveMap: display.tex, emissiveIntensity: 0.89 });
  feld.castShadow = false;
}

// ── 3D ────────────────────────────────────────────────
const { Viewer, makeDevice } = await import('./viewer.js');
const URL_V2 = 'assets/v2.glb';

// Ein Aufbau: zeigt je Teil genau eine Ausführung. Wechsel werden als kurzes Andocken gezeigt.
function makeBuild(dev, config) {
  const root = dev.userData.root, part = (n) => root.getObjectByName(n);
  const modul = part('Modul');
  const anim = new Map();
  const track = (o) => anim.get(o) ?? anim.set(o, { base: o.position.clone(), off: new THREE.Vector3(), to: new THREE.Vector3(), hide: false }).get(o);
  // Richtung, aus der ein Teil andockt (Einheit Meter im Modell): von oben, von der Seite, von links
  const FROM = { kernOben: [0, 0.013, 0], modulOben: [0, 0.013, 0], kernSeite: [0.013, 0, 0], modulSeite: [-0.013, 0, 0], modul: [-0.034, 0, 0] };
  const show = (o, from) => { const a = track(o); o.visible = true; a.hide = false; a.off.set(...from); a.to.set(0, 0, 0); };
  const apply = (slot, animate = true) => {
    const { prefix, options } = SLOTS[slot];
    if (slot === 'modul') {
      for (const [id] of options) if (id) part(prefix + id).visible = id === config.modul;
      const a = track(modul);
      if (config.modul) show(modul, animate ? FROM.modul : [0, 0, 0]);
      else if (animate) { a.to.set(...FROM.modul).multiplyScalar(1.6); a.hide = true; } else modul.visible = false;
      return;
    }
    for (const [id] of options) {
      const o = part(prefix + id);
      if (id === config[slot]) show(o, animate ? FROM[slot] : [0, 0, 0]); else { o.visible = false; track(o).hide = false; }
    }
  };
  Object.keys(SLOTS).forEach((s) => apply(s, false));
  return {
    config, modul, track,
    set(slot, id) { config[slot] = id; apply(slot); },
    frame() {
      for (const [o, a] of anim) {
        a.off.lerp(a.to, 0.16);
        o.position.copy(a.base).add(a.off);
        if (o.userData.lift) o.position.add(o.userData.lift);      // zusätzlich gelöst: Mausnähe oder ausgewählt
        if (a.hide && a.off.distanceTo(a.to) < 1e-4) { o.visible = false; a.hide = false; }
      }
    },
  };
}

// Kopfbereich: das Video läuft in Dauerschleife. Wer weniger Bewegung wünscht, sieht das Standbild.
{
  const film = $('.hero__video');
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (film && ruhig) { film.removeAttribute('autoplay'); film.pause(); }
  // Durchblick: derselbe Film als Blender-Modell liegt darunter und zeigt sich unter dem Mauszeiger in großen Pixeln
  const technik = $('.hero__technik'), blick = $('.hero__blick');
  if (film && technik && blick && !ruhig && document.documentElement.dataset.dots) {
    // das untere Video kommt als Ganzes (siehe v2.html); schlägt das fehl, lädt es wie ein gewöhnliches Video
    (window.vsionTechnik ?? Promise.resolve(null)).then((b) => { technik.src = b ? URL.createObjectURL(b) : technik.dataset.src; });
    startDurchblick(film.closest('.screen'), film, technik, blick);
  }
  // Musik: Browser lassen ein Video nur stumm von selbst starten. Die Musik kommt deshalb erst auf Knopfdruck dazu.
  const ton = $('[data-ton]');
  if (film && ton) ton.addEventListener('click', () => {
    film.muted = !film.muted;
    if (!film.muted) { film.volume = 0.8; film.play().catch(() => {}); }
    ton.setAttribute('aria-pressed', String(!film.muted));
    ton.setAttribute('aria-label', film.muted ? 'Musik einschalten' : 'Musik ausschalten');
    ton.title = ton.getAttribute('aria-label');
  });
  // Lesbarkeit: Das Video wechselt zwischen hellem Raum und dunklen Nahaufnahmen des Geräts. Schriftzug, Knopf und Kopfzeile
  // messen deshalb die Helligkeit des Bilds unter sich und wechseln zwischen dunkler und heller Schrift.
  if (film) {
    const hero = film.closest('.screen'), kopf = $('.top');
    const probe = document.createElement('canvas'); probe.width = 48; probe.height = 27;
    const pc = probe.getContext('2d', { willReadFrequently: true });
    const hell = (el, pad = 0) => {                               // mittlere Helligkeit des Videos unter einem Element (0 … 1)
      const h = hero.getBoundingClientRect(), r = el.getBoundingClientRect();
      const k = Math.max(h.width / film.videoWidth, h.height / film.videoHeight);        // object-fit: cover
      const ox = (h.width - film.videoWidth * k) / 2, oy = (h.height - film.videoHeight * k) / 2;
      const u = (x) => Math.min(47, Math.max(0, Math.round(((x - h.left - ox) / k) / film.videoWidth * 48)));
      const v = (y) => Math.min(26, Math.max(0, Math.round(((y - h.top - oy) / k) / film.videoHeight * 27)));
      const x0 = u(r.left - pad), x1 = Math.max(u(r.right + pad), x0 + 1), y0 = v(r.top - pad), y1 = Math.max(v(r.bottom + pad), y0 + 1);
      const d = pc.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      return sum / (d.length / 4) / 255;
    };
    const stand = {};
    const setze = (name, wert, ziel, attr) => {                    // mit Abstand zwischen den Schwellen, damit nichts flackert
      stand[name] = wert < 0.42 ? 'hell' : wert > 0.52 ? 'dunkel' : (stand[name] ?? 'dunkel');
      ziel.dataset[attr] = stand[name];
    };
    setInterval(() => {
      const h = hero.getBoundingClientRect();
      if (h.bottom < 55) { kopf.dataset.links = kopf.dataset.rechts = 'dunkel'; return; }    // der Kopfbereich ist weggerollt
      if (film.readyState < 2 || !film.videoWidth || h.top > innerHeight) return;
      try { pc.drawImage(film, 0, 0, 48, 27); } catch { return; }
      {                                                               // Punkteraster über dem Video: Ton nach der mittleren Helligkeit des Bilds
        const d = pc.getImageData(0, 0, 48, 27).data; let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        const mittel = sum / (d.length / 4) / 255;
        stand.ton = mittel < 0.40 ? 0.13 : mittel > 0.50 ? 0.87 : (stand.ton ?? 0.87);
        hero.dataset.ton = String(stand.ton);
      }
      setze('titel', hell($('.title', hero), 8), hero, 'titel');
      setze('knopf', hell($('.more', hero), 8), hero, 'knopf');
      if (h.top > -55) {                                              // Kopfzeile: links (Wortmarke, Versionen) und rechts (Menü) getrennt
        setze('links', (hell($('.wordmark', kopf), 5) + hell($('.tabs', kopf), 5)) / 2, kopf, 'links');
        setze('rechts', hell($('.top__menu', kopf), 5), kopf, 'rechts');
      }
    }, 144);
  }
}

// Auswahl: das Gerät steht zusammengebaut. Ein Teil löst sich, je näher der Mauszeiger ihm kommt – auch mehrere zugleich.
// Ein Klick auf ein Teil wählt es aus: es bleibt gelöst, und unten erscheinen die Ausführungen, die es ersetzen können.
// Ein Klick auf eine Ausführung tauscht das Teil; es dockt an.
{
  const canvas = $('#v-builder');
  const v = new Viewer(canvas, { position: [-84, 92, -150], target: [0, 8, 0], aspect: 1.6, fov: 34, shadowExtent: 220, envRotation: Math.PI, shift: [0, 0.05] });
  const d = await makeDevice(state.colorway, URL_V2, { accentMetal: true });
  const build = makeBuild(d, { ...START });
  attachDisplay(d);
  d.rotation.set(-0.21, 0.4, 0);
  d.position.y = 21;
  v.scene.add(d);
  d.updateMatrixWorld(true);
  const root = d.userData.root;
  const variants = (slot) => SLOTS[slot].options.filter(([id]) => id).map(([id]) => SLOTS[slot].prefix + id);
  // Teil: Objekte im Modell, Richtung (x quer, y hoch, z nach hinten), Weg in Metern
  const SPEC = {
    modul: [['Modul'], [-1, 0, 0], 0.008],
    kernOben: [variants('kernOben'), [0, 1, 0], 0.013],
    kernSeite: [variants('kernSeite'), [1, 0, 0], 0.013],
    modulOben: [variants('modulOben'), [0, 1, 0], 0.013],
    modulSeite: [variants('modulSeite'), [-1, 0, 0], 0.013],
  };
  const groups = Object.entries(SPEC).map(([slot, [list, dir, way]]) => {
    const objs = list.map((n) => root.getObjectByName(n)).filter(Boolean);
    objs.forEach((o) => { build.track(o); o.userData.lift = new THREE.Vector3(); });
    const shown = objs.find((o) => o.visible) ?? objs[0];
    const anchor = new THREE.Object3D();                       // bleibt an der zusammengebauten Stelle: daran misst sich die Nähe
    shown.parent.add(anchor);
    anchor.position.copy(shown.parent.worldToLocal(new THREE.Box3().setFromObject(shown).getCenter(new THREE.Vector3())));
    return { slot, objs, dir: new THREE.Vector3(...dir), way, anchor, cur: 0 };
  });

  let active = null;                                           // der gewählte Steckplatz
  const optsEl = $('[data-options]'), labelEl = $('[data-slot-label]'), sumEl = $('[data-summary]');
  const ARTOF = { Infrarot: 'f-infrarot', Kamera: 'f-kamera', Lidar: 'f-lidar', Mikrofon: 'f-mikrofon', Licht: 'f-licht', Lichtbogen: 'f-lichtbogen',
    Display: 'p-anzeige', Knoepfe: 'p-knoepfe', Zahlenblock: 'p-zahlen', Lautsprecher: 'p-lautsprecher', Regler: 's-regler', Leder: 's-leder' };
  const art = (slot, id) => (ARTOF[id] ? ART[ARTOF[id]]()
    : slot === 'modul' ? svg('-2 -6 29 22', '<rect width="25" height="10" rx="0.5" fill="none" stroke="var(--n-55)" stroke-width="0.5" stroke-dasharray="2 2"/>', 'drawing')
    : slot.endsWith('Oben') ? plate('') : flank(''));
  const name = (slot) => SLOTS[slot].options.find(([id]) => id === build.config[slot])[1];
  const gone = (slot) => !build.config.modul && slot !== 'modul' && slot.startsWith('modul');   // ohne Zusatzmodul gibt es dessen Flächen nicht
  const render = () => {
    if (active && gone(active)) active = 'modul';
    labelEl.textContent = active ? SLOTS[active].label : '';
    optsEl.innerHTML = active ? SLOTS[active].options.map(([id, label]) =>
      `<button class="pick" data-option="${id}" aria-pressed="${id === build.config[active]}">${art(active, id)}<span>${label}</span></button>`).join('') : '';
    sumEl.innerHTML = `<b>Kern</b> · oben ${name('kernOben')}, Seite ${name('kernSeite')}<br>` +
      (build.config.modul ? `<b>${name('modul')}</b> · oben ${name('modulOben')}, Seite ${name('modulSeite')}` : 'Kein Zusatzmodul');
  };
  optsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-option]');
    if (!b || !active) return;
    build.set(active, b.dataset.option);
    render();
  });
  render();

  let pointer = null;
  addEventListener('pointermove', (e) => { pointer = [e.clientX, e.clientY]; }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer = null; });
  addEventListener('blur', () => { pointer = null; });
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const w = new THREE.Vector3();
  v.onFrame = () => {
    tickDisplay();
    const r = canvas.getBoundingClientRect();
    for (const g of groups) {
      let near = 0;
      if (pointer && !gone(g.slot)) {
        g.anchor.getWorldPosition(w).project(v.camera);
        const px = r.left + (w.x + 1) / 2 * r.width, py = r.top + (1 - w.y) / 2 * r.height;
        near = 1 - smooth(55, 233, Math.hypot(pointer[0] - px, pointer[1] - py));   // voll ab 55 px, nichts ab 233 px
      }
      g.cur += ((g.slot === active ? 1 : near) - g.cur) * 0.13;                      // das gewählte Teil bleibt gelöst
      g.objs.forEach((o) => o.userData.lift.copy(g.dir).multiplyScalar(g.cur * g.way));
    }
    build.frame();
  };

  // Teil im Modell anklicken wählt es aus; ein Klick daneben hebt die Auswahl auf
  const slotOf = (o) => {
    for (; o; o = o.parent) {
      const n = o.name ?? '';
      if (n.startsWith('KernOben')) return 'kernOben';
      if (n.startsWith('KernSeite')) return 'kernSeite';
      if (n.startsWith('ModulOben')) return 'modulOben';
      if (n.startsWith('ModulSeite')) return 'modulSeite';
      if (n.startsWith('Feature') || n === 'Modul' || n.startsWith('Modul_')) return 'modul';
      if (n === 'Kern' && !build.config.modul) return 'modul';          // ohne Zusatzmodul: am Kern wählt man, was andockt
    }
    return null;
  };
  const ray = new THREE.Raycaster();
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;   // gezogen: das war Drehen, kein Klick
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), v.camera);
    const hit = ray.intersectObject(d, true).find((h) => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; });
    active = (hit && slotOf(hit.object)) || null;
    render();
  });
  window.vsionBuild = build;                                  // zum Ausprobieren in der Konsole
  window.vsionPick = (slot) => { active = slot; render(); };
}
// Reparatur: das Gerät liegt auf dem Rücken, man sieht Bodendeckel, Fuge und Schrauben
{
  const v = new Viewer($('#v-repair'), { position: [96, 150, 150], target: [0, 4, 0], aspect: 1.6, fov: 21, shadowExtent: 200, zoom: 0.89, shift: [0.08, 0.1] });
  const d = await makeDevice(state.colorway, URL_V2, { accentMetal: true });
  makeBuild(d, { ...START });
  attachDisplay(d);
  d.rotation.z = Math.PI;                                    // auf den Rücken gedreht
  d.position.y = v2.H;
  v.scene.add(d);
}
document.documentElement.dataset.ready = '1';
