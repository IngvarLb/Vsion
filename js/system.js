// vieV – Daten. Die Maße kommen aus system.json, die Blender beim Bauen des Modells schreibt.
// Website, Zeichnungen und 3D-Modell haben damit dieselbe Quelle.

export const PHI = (1 + Math.sqrt(5)) / 2;
export const FIB = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233];

export async function loadSystem() {
  const res = await fetch('system.json');
  return res.json();
}

export const fmt = (v, d = 2) =>
  Number(v).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: d });

// Eine Variante. Regel: Gehäuse, Kopf und Scharnier in einem Anthrazit, Knöpfe und Regler eine Stufe dunkler,
// nur das Drehrad trägt Farbe. Die Grautöne sind rein (R = G = B), damit nichts bläulich wirkt.
// Nie reines Schwarz, nie reines Weiß. Helligkeiten und Orange sind aus dem Referenzbild gemessen.
export const COLORWAYS = [
  { id: 'anthrazit-orange', name: 'Anthrazit · Orange', body: '#333333', head: '#333333', metal: '#262626', accent: '#E34C2C',
    parts: ['Anthrazit', 'Dunkel', 'Orange'] },
];

// Gemerkte Ideen: frühere Stände, die nicht verloren gehen sollen
const A = '#333333', H = '#E0E2E4';
export const IDEAS = [
  { title: 'Zwei Drittel, ein Drittel', text: 'Der Körper in zwei neutralen Tönen: vorn zwei Drittel, der Kopf ein Drittel. Nur das Drehrad trägt Farbe.',
    variants: [{ body: H, head: A, metal: A, accent: '#71E5E8' }, { body: A, head: H, metal: H, accent: '#E34C2C' }] },
  { title: 'Drei Farben fürs Rad', text: 'Dieselbe Teilung, das Rad in Türkis, Orange oder Gelb.',
    variants: ['#71E5E8', '#E34C2C', '#FBFE65'].map((accent) => ({ body: H, head: A, metal: A, accent })) },
  { title: 'Die Farbe trägt', text: 'Umgekehrt: Der Körper ist farbig, die Bedienteile sind hellgrau.',
    variants: ['#DA492B', '#45A099'].map((c) => ({ body: c, head: c, metal: H, accent: H })) },
  { title: 'Gelb als Signal', text: 'Anthrazit mit gelben Bedienteilen – der frühere Markenton.',
    variants: [{ body: A, head: A, metal: '#FBFE65', accent: '#FBFE65' }] },
  { title: 'Mattes Plastik', text: 'Der Körper durchgefärbt und ohne Korn statt aus gestrahltem Metall.',
    variants: [{ body: H, head: H, metal: A, accent: '#E34C2C' }] },
];

// Anteile an der sichtbaren Oberfläche: Gehäuse (Körper, Kopf, Scharnier), dunkle Bedienteile, Farbe
export function sharesOf(sys) {
  const a = sys.anteile;
  const haus = a.Koerper + a.Kopf;
  return [haus, 100 - haus - a.Akzent, a.Akzent];
}

export const state = {
  colorway: COLORWAYS[0],
  set(id) {
    const cw = COLORWAYS.find((c) => c.id === id);
    if (!cw || cw === this.colorway) return;
    this.colorway = cw;
    document.dispatchEvent(new CustomEvent('viev:colorway', { detail: cw }));
  },
};

// Jedes Maß mit seiner Herleitung. Gruppe · Maß · Wert · Regel
export function derivations(s) {
  const m = s.mm;
  return [
    ['Körper', 'Länge', '80 mm', '8 cm – Vorgabe und Zahl der Reihe'],
    ['Körper', 'Breite', '50 mm', '5 cm – Nachbar von 8, Verhältnis 8 : 5 ≈ φ'],
    ['Körper', 'Höhe', '10 mm', '1 cm – Anfang der Reihe'],
    ['Körper', 'Hälfte', '25 mm', 'Breite 1 : 1 geteilt, das Scharnier halbiert'],
    ['Körper', 'Kantenradius', '1 mm', 'Reihe: 1'],
    ['Körper', 'Eckradius', '2 mm', 'Reihe: 2'],
    ['Körper', 'Große Ecke', '10 mm', '1 cm = Höhe, zugleich Radius des Drehrads'],
    ['Körper', 'Farbteilung', `${fmt(m.SPLIT_Y, 1)} mm`, '2/3 der Länge – gemerkte Idee, derzeit ein Ton'],
    ['Knopf', 'Anzahl', '3', 'Reihe: 3'],
    ['Knopf', 'Breite', `${fmt(m.BTN_W)} mm`, '2/3 der Hälfte (Verhältnis 2 : 3)'],
    ['Knopf', 'Tiefe', `${fmt(m.BTN_D)} mm`, 'Breite × 5/8 – gleiche Proportion wie das Gerät'],
    ['Knopf', 'Dicke', `${fmt(m.BTN_T)} mm`, 'Gerätehöhe × 1/4,8 – derselbe Maßstab in der dritten Achse'],
    ['Knopf', 'Ecken', `${fmt(m.BTN_R)} / ${fmt(m.BTN_RBIG)} mm`, '2 mm und 10 mm im Maßstab 1 : 4,8'],
    ['Knopf', 'Überstand', '1 mm', 'Reihe: 1'],
    ['Knopf', 'Vorderkanten', '8 · 21 · 34 mm', 'Reihe: 8, 21, 34 – Schritt 13'],
    ['Drehrad', 'Durchmesser', '20 mm', '2 cm – Reihe: 2, in Zentimetern wie der Körper'],
    ['Drehrad', 'Höhe', '3 mm', 'Reihe: 3 – bleibt unter einem Drittel der Höhe'],
    ['Drehrad', 'Rillen', '55', 'Reihe: 55, Rillenband 2 mm hoch'],
    ['Drehrad', 'Ausschnitt', '8 mm', 'Reihe: 8 – das Gehäuse endet 8 mm vor der Achse'],
    ['Drehrad', 'Farbe', 'Akzent', 'Das einzige farbige Teil'],
    ['Regler', 'Schlitz', '34 × 2 mm', 'Reihe: 34 und 2, beginnt bei 8 mm wie der erste Knopf'],
    ['Regler', 'Kappe', '8 × 5 × 2 mm', '8 : 5 wie das Gerät, 3 Rillen'],
    ['Scharnier', 'Radius', '3 mm', 'Reihe: 3'],
    ['Scharnier', 'Segmente', '2 + 5 + 3 mm', 'Drei Zahlen der Reihe, Summe 10 = Höhe. Oben 3 wie das Drehrad'],
    ['Scharnier', 'Achse', '0 mm', 'In der Stirnfläche – nur so klappen die Hälften um 180° in eine Linie. Die Trommel steht 3 mm vor'],
    ['Scharnier', 'Öffnung', '36° · 180°', 'Bei 36° goldenes Dreieck: Schenkel : Öffnung = φ. Bei 180° gestreckt'],
    ['Kamera', 'Lage', '3 mm', 'Reihe: 3, gemessen von der Fuge'],
    ['Kamera', 'Ring / Linse', 'Ø 3 / Ø 2 mm', 'Reihe: 3 und 2'],
    ['Laser', 'Lage', '8 mm', 'Reihe: 8, neben der Kamera'],
    ['Laser', 'Ring / Austritt', 'Ø 2 / Ø 1 mm', 'Reihe: 2 und 1'],
    ['Mikrofon', 'Öffnung', 'Ø 1 mm', 'Reihe: 1, mittig in der Hälfte'],
    ['Magnet', 'Scheibe', 'Ø 5 × 1 mm', 'Reihe: 5 und 1, bei 55 mm'],
    ['Ausnahme', 'USB-C', '8,94 × 3,26 mm', 'Norm, nicht frei wählbar'],
    ['Ausnahme', 'Fuge', '0,2 mm', 'Fertigungsluft zwischen beweglichen Teilen – zugleich 1 mm im Maßstab 1 : 4,8'],
  ];
}
