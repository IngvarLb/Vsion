// Vsion V2 – gesammelte Gedanken und Steckteil-Ideen. Alles, was im Gespräch genannt wurde, steht hier als Karte.

// Gedanken zum Konzept. stand: 'offen' | 'entschieden' | 'verworfen'
export const THOUGHTS = [
  { title: 'Zeigen statt tippen', stand: 'entschieden',
    text: 'Eine haptische Schnittstelle zur KI: Kamera und Laserpunkt zeigen, worüber man spricht – im Raum wie am Bildschirm.' },
  { title: 'Stecken statt klappen', stand: 'entschieden',
    text: 'Ein magnetisches Andocksystem ersetzt das Scharnier: fünf Kontakte, zwei Magnete, ein Klick.' },
  { title: 'Kern und Zusatzmodul', stand: 'entschieden', art: 'halves',
    text: 'Die rechte Hälfte ist der Kern, den jeder kauft: Drehrad, Kamera, Laser. Links dockt an, was man braucht.' },
  { title: 'Bedienflächen sind Module', stand: 'entschieden', art: 'section',
    text: 'Oben und an der Seite klippen Flächen an – auf beiden Hälften, links gespiegelt.' },
  { title: 'Verbindungen zeigen', stand: 'entschieden', art: 'dock',
    text: 'Zwei Steckbilder: Kern und Zusatzmodul docken über eine Leiste. Die Flächen klippen über Ringmagnet, Mittelkontakt und zwei Passstifte.' },
  { title: 'Reparierbar', stand: 'entschieden',
    text: 'Unter jeder Hälfte sitzt ein Bodendeckel. Seine Fuge folgt der Außenkante im Abstand der Wandstärke, in den Ecken sitzen Schrauben.' },
  { title: 'Runde Seitenteile', stand: 'entschieden',
    text: 'Nur die seitlichen Ansteckteile sind mit 2 mm gerundet, damit es besser in der Hand liegt. Alles andere bleibt kantig.' },
  { title: 'Vsion', stand: 'entschieden', art: 'word',
    text: 'Die neue Wortmarke. Geschrieben V-sion, gesprochen wie Vision.' },
];

// Steckteile: jede genannte Idee. ort: wo es sitzt. stand: wie weit das 3D-Modell ist.
export const PARTS = [
  { title: 'Infrarot', ort: 'Zusatzmodul', stand: 'Platzhalterform', art: 'f-infrarot',
    text: 'Das erste Zusatzmodul: Infrarot-Ausgang vorn, dazu drei Knöpfe auf der Fläche.' },
  { title: 'Zweite Kamera', ort: 'Zusatzmodul', stand: 'Platzhalterform', art: 'f-kamera',
    text: 'Zwei Kameras sehen Tiefe: 3D-Scans werden möglich, und die KI schätzt Entfernungen besser ein.' },
  { title: 'LiDAR', ort: 'Zusatzmodul', stand: 'Platzhalterform', art: 'f-lidar',
    text: 'Misst Abstände direkt.' },
  { title: 'Besseres Mikrofon', ort: 'Zusatzmodul', stand: 'Platzhalterform', art: 'f-mikrofon',
    text: 'Ein zusätzliches, besseres Mikrofon.' },
  { title: 'Taschenlampe', ort: 'Zusatzmodul', stand: 'Platzhalterform', art: 'f-licht',
    text: 'Licht nach vorn, dort wo man hinzeigt.' },
  { title: 'Lichtbogenfeuerzeug', ort: 'Zusatzmodul', stand: 'Platzhalterform', art: 'f-lichtbogen',
    text: 'Zwei Elektroden im Kopf des Moduls.' },
  { title: 'Pixelanzeige', ort: 'Fläche oben · Kern', stand: 'gebaut', art: 'p-anzeige',
    text: '8 × 21 grobe Punkte für ruhige Rückmeldung.' },
  { title: 'Drei Knöpfe', ort: 'Fläche oben', stand: 'gebaut', art: 'p-knoepfe',
    text: 'Die Knöpfe aus V1, jeder das Gerät im Kleinen.' },
  { title: 'Zahlenblock', ort: 'Fläche oben · Zusatzmodul', stand: 'Form steht, Material offen', art: 'p-zahlen',
    text: 'Tasten 0 bis 9 in zwei Spalten zu 8 mm, noch ohne Beschriftung.' },
  { title: 'Lautsprecher', ort: 'Fläche oben · Zusatzmodul', stand: 'gebaut', art: 'p-lautsprecher',
    text: 'Ein Lautsprecher über die ganze Fläche: Drahtgeflecht in einem Metallrahmen von 1 mm.' },
  { title: 'Schieberegler', ort: 'Seitenteil', stand: 'gebaut', art: 's-regler',
    text: 'Schlitz 34 mm, Kappe 8 × 5 mm.' },
  { title: 'Kunstleder', ort: 'Seitenteil', stand: 'gebaut', art: 's-leder',
    text: 'Das ganze Seitenteil ist mit dunklem, genarbtem Kunstleder bezogen. Es liegt weicher in der Hand als Metall.' },
];

// Der Baukasten: Teile und ihre Ausführungen. Die Namen entsprechen den Objekten im Modell (assets/v2.glb).
export const SLOTS = {
  modul: { label: 'Zusatzmodul', prefix: 'Feature_', options: [['', 'Keines'], ['Infrarot', 'Infrarot'], ['Kamera', 'Zweite Kamera'],
    ['Lidar', 'LiDAR'], ['Mikrofon', 'Mikrofon'], ['Licht', 'Taschenlampe'], ['Lichtbogen', 'Lichtbogen']] },
  kernOben: { label: 'Kern oben', prefix: 'KernOben_', options: [['Display', 'Pixelanzeige'], ['Glatt', 'Glatt'], ['Knoepfe', 'Drei Knöpfe']] },
  kernSeite: { label: 'Kern Seite', prefix: 'KernSeite_', options: [['Glatt', 'Glatt'], ['Regler', 'Schieberegler'], ['Leder', 'Kunstleder']] },
  modulOben: { label: 'Modul oben', prefix: 'ModulOben_', options: [['Glatt', 'Glatt'], ['Knoepfe', 'Drei Knöpfe'],
    ['Zahlenblock', 'Zahlenblock'], ['Lautsprecher', 'Lautsprecher']] },
  modulSeite: { label: 'Modul Seite', prefix: 'ModulSeite_', options: [['Glatt', 'Glatt'], ['Regler', 'Schieberegler'], ['Leder', 'Kunstleder']] },
};

// Ausgangsaufbau: Kern mit Pixelanzeige und Schieberegler, daran das erste Zusatzmodul – drei Knöpfe mit Infrarot
export const START = { modul: 'Infrarot', kernOben: 'Display', kernSeite: 'Regler', modulOben: 'Lautsprecher', modulSeite: 'Leder' };   // wie im Film im Kopfbereich
