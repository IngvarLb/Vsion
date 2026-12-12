// vieV – verbindet Daten, Zeichnungen, zweite Schicht und 3D-Ansichten.
import { loadSystem, COLORWAYS, IDEAS, FIB, state, derivations, sharesOf, fmt } from './system.js';
import { drawingTop, drawingViews, drawingSimilar, drawingMark, mark, flat, topView, svg } from './drawings.js';
import { startDots } from './dots.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

startDots();
const sys = await loadSystem();
const m = sys.mm;
const shares = sharesOf(sys);                       // erster Neutralton, zweiter Neutralton, Farbe
const drawings = { top: drawingTop, views: drawingViews, similar: drawingSimilar, mark: drawingMark };
const first = COLORWAYS[0];

const dot = (c) => `<i style="background:linear-gradient(90deg, ${c.body} 0 61.8%, ${c.accent} 61.8%)"></i>`;
const bar = (c) => `<span class="share">${[c.body, c.metal, c.accent].map((col, i) => `<span style="flex:${shares[i]};background:${col}"></span>`).join('')}</span>`;
const parts = (c) => c.parts.map((p, i) => `${p} ${fmt(shares[i], 0)}`).join(' · ');

// Platzhalter füllen – für die Seite und für jede geöffnete zweite Schicht
function hydrate(root = document) {
  $$('[data-drawing]', root).forEach((el) => { el.innerHTML = drawings[el.dataset.drawing](m); });
  $$('[data-mark]', root).forEach((el) => { el.innerHTML = mark(m); });
  $$('[data-wordmark]', root).forEach((el) => { el.innerHTML = `vie${mark(m)}`; });      // das V ist das Bildzeichen
  $$('[data-mock="poster"]', root).forEach((el) => {
    el.innerHTML = svg('-30 -3 60 90', topView(m, { body: 'none', metal: 'none', stroke: 'var(--n-87)', sw: 0.4 }), 'drawing');
  });
  $$('[data-mock="box"]', root).forEach((el) => {
    el.innerHTML = `<span class="mock__word">vie${mark(m)}</span>` + flat(m, first);
  });
  $$('[data-series]', root).forEach((el) => {
    el.innerHTML = FIB.slice(0, 10).map((f) => `<div style="--f:${f}" class="${[1, 5, 8].includes(f) ? 'on' : ''}"><span>${f}</span></div>`).join('');
  });
  $$('[data-derivations]', root).forEach((el) => {
    let last = '';
    el.innerHTML = derivations(sys).map(([grp, name, val, rule]) => {
      const head = grp !== last; last = grp;
      return `<tr class="${head ? 'first' : ''}"><td>${head ? grp : ''}</td><td>${name}</td><td>${val}</td><td>${rule}</td></tr>`;
    }).join('');
  });
  $$('[data-share]', root).forEach((el) => { el.textContent = `${fmt(sys.anteile[el.dataset.share], 1)} %`; });
  $$('[data-part]', root).forEach((el) => { el.textContent = `${fmt(shares[el.dataset.part], 0)} %`; });
  $$('[data-cw-chips]', root).forEach((box) => {
    const compact = 'compact' in box.dataset;
    box.innerHTML = COLORWAYS.map((c) =>
      `<button class="chip" data-cw="${c.id}" aria-pressed="${c === state.colorway}" title="${c.name}" aria-label="${c.name}">${dot(c)}${compact ? '' : c.name}</button>`).join('');
  });
  $$('[data-colorways]', root).forEach((el) => {
    el.innerHTML = COLORWAYS.map((c) => `<button class="cwrow" data-cw="${c.id}" aria-pressed="${c === state.colorway}">
      ${flat(m, c)}<span><h4>${c.name}</h4>${bar(c)}<span class="small">${parts(c)}</span></span></button>`).join('');
  });
  $$('[data-ideas]', root).forEach((el) => {
    el.innerHTML = IDEAS.map((idea, i) => `<article class="idea"><span class="label">Idee ${i + 1}</span>
      <div class="idea__art">${idea.variants.map((v) => flat(m, v)).join('')}</div>
      <h3>${idea.title}</h3><p class="small">${idea.text}</p></article>`).join('');
  });
  $$('[data-type]', root).forEach((el) => {
    el.innerHTML = [144, 89, 55, 34, 21, 13].map((s) =>
      `<div><span>${s}</span><span style="font-size:${s}px;font-weight:${s >= 89 ? 890 : s >= 34 ? 550 : 340};${s >= 89 ? 'font-stretch:125%' : ''}">vieV 8 : 5 : 1</span></div>`).join('');
  });
  $$('[data-space]', root).forEach((el) => {
    const all = [5, 8, 13, 21, 34, 55, 89, 144, 233];
    const list = el.dataset.space ? all.slice(2, 2 + Number(el.dataset.space)) : all;
    el.innerHTML = list.map((f) => `<div><span>${f}</span><i style="--f:${f}"></i></div>`).join('');
  });
  $$('[data-ramp]', root).forEach((el) => {
    el.innerHTML = [5, 8, 13, 21, 34, 55, 66, 79, 87, 92, 95, 97].map((l) => `<i style="background:hsl(0 0% ${l}%)" title="${l} %"></i>`).join('');
  });
}
hydrate();

// ── Farbwelt: ein Zustand für alle Ansichten ──────────
const syncColorway = () => {
  const c = state.colorway;
  $$('[data-cw]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cw === c.id));
  $$('[data-cw-info]').forEach((el) => {
    el.innerHTML = `<span class="label">${c.name}</span>${bar(c)}<span class="small">${parts(c)}</span>`;
  });
};
document.addEventListener('viev:colorway', syncColorway);
syncColorway();

// ── Zweite Schicht ────────────────────────────────────
const sheet = $('#sheet');
function openSheet(id) {
  const tpl = document.getElementById(id);
  if (!tpl) return;
  sheet.innerHTML = '<button class="chip sheet__close" data-close>Schließen</button>';
  sheet.append(tpl.content.cloneNode(true));
  sheet.classList.toggle('wide', 'wide' in tpl.dataset);
  hydrate(sheet);
  syncColorway();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
document.addEventListener('click', (e) => {
  const cw = e.target.closest('[data-cw]');
  if (cw) { state.set(cw.dataset.cw); return; }
  if (e.target.closest('[data-close]') || e.target.closest('.menu a')) { sheet.close(); return; }
  if (e.target === sheet) {                               // Klick neben die Schicht schließt sie
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
    return;
  }
  const opener = e.target.closest('[data-sheet]');
  if (opener) openSheet(opener.dataset.sheet);
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role="button"][data-sheet]')) {
    e.preventDefault();
    openSheet(e.target.dataset.sheet);
  }
});

// ── Kopfzeile: hell auf dunklen Bildschirmen ──────────
const top = $('.top');
const tone = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (en.isIntersecting) top.dataset.tone = en.target.matches('.screen--ink, .screen--world') ? 'light' : 'dark';
  }
}, { rootMargin: '0px 0px -92% 0px' });
$$('.screen').forEach((s) => tone.observe(s));

// ── Maß: Zeichnung umschalten ─────────────────────────
const stage = $('[data-drawing-stage]');
const showDrawing = (name) => { stage.innerHTML = drawings[name](m); };
showDrawing('top');
$('[data-drawtabs]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-draw]');
  if (!b) return;
  $$('[data-draw]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  showDrawing(b.dataset.draw);
});

// ── 3D ────────────────────────────────────────────────
const { Viewer, makeDevice } = await import('./viewer.js');
const devices = [];
document.addEventListener('viev:colorway', (e) => devices.forEach((d) => d.userData.setColorway(e.detail)));

// Start: das Gerät schwebt über dem Punkteraster, volle Fläche. Die Umgebung beleuchtet nur.
{
  const v = new Viewer($('#v-hero'), { position: [70, 96, 150], target: [0, 10, 0], aspect: 1.6, fov: 34, autoRotate: 0.5, shadowExtent: 180 });
  const d = await makeDevice(state.colorway);
  d.userData.setAngle(21);
  d.rotation.set(0.21, 0.55, 0);
  v.scene.add(d); devices.push(d);
  v.onFrame = (dt, t) => { d.position.y = 21 + Math.sin(t * 0.8) * 3; d.userData.spinDial(t * 0.5); };
}

// Produkt: Öffnung bis 180°, feste Ansichten
{
  const views = { iso: [122, 106, 163], top: [0, 290, 0.5], front: [0, 30, 270], back: [0, 30, -270], side: [270, 30, 0] };
  const v = new Viewer($('#v-product'), { position: views.iso, target: [0, 4, 0], aspect: 1, shadowExtent: 200 });
  const d = await makeDevice(state.colorway);
  v.scene.add(d); devices.push(d);
  const input = $('#angle'), out = $('[data-angle-out]');
  let view = 'iso';
  const frame = () => {
    // geöffnet wird das Gerät breiter und rückt nach vorn: Ausschnitt und Blickpunkt folgen
    const a = (Number(input.value) * Math.PI) / 360;
    const half = m.L * Math.sin(a) + m.WH * Math.cos(a);
    v.o.zoom = Math.min(0.72, 32 / half + 0.08);
    v.target.set(0, 4, 40 * Math.sin(a) ** 2);
    v.resize();
    return [0, 4, 40 * Math.sin(a) ** 2];
  };
  const update = () => {
    const deg = Number(input.value);
    d.userData.setAngle(deg);
    out.textContent = `${deg}°`;
    const t = frame();
    v.controls.target.set(...t);
  };
  input.addEventListener('input', update);
  update();
  $('[data-views]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    view = b.dataset.view;
    $$('[data-view]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    const t = frame();
    v.flyTo(views[view].map((p, i) => p + (i === 2 ? t[2] : 0)), t);
  });
}

// Farbe und Material: Nahansicht auf Drehrad und Oberfläche
{
  const v = new Viewer($('#v-detail'), { position: [128, 92, 44], target: [8, 2, -18], aspect: 1.6, fov: 21, shadowExtent: 120, shift: [0.13, 0.08], controls: true });
  const d = await makeDevice(state.colorway);
  v.scene.add(d); devices.push(d);
  v.onFrame = (dt, t) => d.userData.spinDial(t * 0.34);
}
document.documentElement.dataset.ready = '1';
