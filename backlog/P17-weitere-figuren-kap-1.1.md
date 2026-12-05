<!-- Teil von ../BACKLOG.md (Index). Nicht umbenennen: der Index verlinkt diesen Pfad. -->
## P17 — Weitere interaktive Figuren aus Kap. 1.1 (Kinematik, nicht Wurf/Fall)

- Status: erledigt
- Angelegt: 2026-07-30
- Begonnen: 2026-08-28
- Erledigt: 2026-10-14

Eingetragen 2026-07-30 nach Nutzervorgabe + Kandidatur-Untersuchung von Kap. 1.1
(alle 20 Abbildungen inventarisiert). Ergänzt **P16** (Wurf/Fall) um drei weitere
interaktive Aspekt-Figuren, die aus derselben Untersuchung hervorgingen.
Betroffen: `src/figures/aspekt_*.js|.css` + `chapters/ch_01_01_kinematik.html`
(Static jeweils `.nur-druck`, interaktiv `.nur-bildschirm`).

**Kandidatur-Entscheidung 2026-07-30 (Nutzervorgabe):**
- **Aufgenommen:** 1.15, 1.10, 1.8 (s.u.).
- **Nicht aufgenommen (bleiben statisch):** 1.11 Rutsche-Foto, 1.13 Spur-im-Schnee
  (Konzept, durch 1.14/P16 interaktiv abgedeckt), 1.16 Tachometer-Foto — alles
  Fotos/Konzept-Bilder ohne parameterabhängiges Verhalten.
- **Nicht aufgenommen (bedingt geeignet, bewusst weggelassen):** 1.12 Schraubenbewegung
  (3D, didaktisch wertvoll, Motor `kreis_spiral` existiert — falls später gewünscht,
  nachrüsten); 1.17 Vorzeichen der Geschwindigkeit (schwacher Kandidat, nur kleine
  Toggle-Figur — bewusst statisch gelassen).

**Vorlagen-Hierarchie** [[feedback-vorlagen-hierarchie]] pro Figur (alle drei
Vorbilder prüfen): (1) nächste Aspekt-Figur *nach Interaktionsmuster*; (2) die
Stand-alone-Sim; (3) die statische v0.13-Abbildung; (4) Legacy. **„wie Abb. X" =
pixel-identisch.**

### Sub-Tasks

- [x] **P17-4 Abb. 1.8: das Diagramm ist das schmalste aller Figuren** *(S–M)*
  — **erledigt 2026-09-14** (Breite v1.50.1, Beschriftung
  v1.50.3). Nutzerentscheidung: **Weg (2)**, die viewBox des Diagramms wird
  breiter (GRAPH_W_VERT = 560 statt 410), die Höhenbindung bleibt. Ergebnis
  nachgemessen: Diagramm 41 % → 51 % (normal), 32 % → 44 % (breit); die Figur
  ist in keinem Modus mehr die schmalste. Die Figur zu 3.1.5 ist unverändert
  (86/76 %), es war nur der vertikale Aufbau betroffen.
  **Ursprünglicher Befund**, nachgemessen mit `breiten_check.mjs`
  (gezeichnete Breite des Diagramms, Anteil an der verfügbaren Breite):

  | Figur | schmal | normal | breit |
  |---|---|---|---|
  | `aspekt-federpendel-kinematik` (Abb. 1.8) | 49 % | **41 %** | **32 %** |
  | nächstschmalere Figur | 38 % | 52 % | 38 % |
  | `aspekt-federpendel` (3.1.5, waagerecht) | 80 % | 76 % | 56 % |
  | Median der übrigen Figuren | ~54 % | ~55 % | ~52 % |

  In **normal** und **breit** ist sie damit das Minimum über alle 25 Figuren,
  in normal mit 11 Punkten Abstand zur nächsten.

  **Ursache (gelesen, nicht geraten):** im vertikalen Aufbau werden Szene *und*
  Diagramm über die **Höhe** bemessen (`height: min(52vh, 480px)`,
  `width: auto`, s. Block „VERTIKALER Aufbau" in `aspekt_federpendel.css`).
  Das Diagramm-SVG ist dort hochformatig (viewBox 410×700), seine gezeichnete
  Breite ist also an die Höhe gekoppelt und kann waagerechten Platz nicht
  nutzen. Das ist kein Versehen: die Höhenbindung stellt die \(y\)-Achse des
  Diagramms **auf dieselbe Höhe wie die Bewegung in der Szene** — Auslenkung
  links und Auslenkung rechts liegen auf einer Linie. Die Zeitachse bezahlt das.

  **Zu entscheiden** (Autorenfrage, nicht technisch):
  1. **So lassen** — die Kopplung der beiden \(y\)-Achsen ist das didaktische
     Argument der Figur.
  2. **Diagramm-viewBox im vertikalen Aufbau breiter** (z. B. 560×700): die
     \(y\)-Achsen bleiben auf gleicher Höhe, die Zeitachse bekommt Platz.
     Kleinster Eingriff, wirkt in allen Modi.
  3. **Im Breit-Modus über die Breite bemessen** und die größere Höhe in Kauf
     nehmen — bricht die Höhenbindung genau dort, wo am meisten Platz ist.

  **Nebenbefund, erledigt 2026-09-14 (v1.50.3):** die Beschriftung
  „\(y=0\) (Ruhelage)" überlappte eine Linie — nachgemessen war es **nicht**
  der Achsenpfeil, sondern die **Ruhelage-Linie selbst**: die 155 px breite
  Beschriftung war mit `text-anchor:middle` auf `animCenterX+120` zentriert und
  begann damit bei +27, während die Linie erst bei +80 endet. Ihr linkes Drittel
  lag also auf der Linie — es sah aus wie durchgestrichen. Jetzt steht sie mit
  `text-anchor:start` am Linienende + 8 px; dieselbe Korrektur für die
  Umkehrpunkt-Beschriftungen \(\pm y_0\), die mit derselben Zentrierung 3 px
  über ihr Linienende ragten.
  Damit die volle Beschriftung rechts Platz hat, ist die Szenen-viewBox von
  300 auf 345 verbreitert (sie endet bei x≈469, die alte rechte Kante lag bei
  435). Nebenwirkung, die hier willkommen ist: die Szene füllt ihre Spalte
  besser — 44 % → 51 % gezeichnete Breite in normal.

- [x] **P17-1 Aspekt-Figur Abb. 1.15 — Sekante vs. Tangente** — **erledigt
  2026-09-14** (Motor `4e02b28`, Kurve `2580d54`, Figur `263c105`, v1.53.0).
  **Achter Motor** (`src/figures/ableitung/`, 527 Zeilen, der erste zeitlose).
  Die Kurve ist die der gedruckten Abbildung: sie nennt ihre Funktionsgleichung
  im Titel, und die Figur trifft deren Werte (Tangente −0,663 m/s, Sekante
  +0,107 m/s, Δt = 8,00 s, Δx = 0,85 m). Δt gegen null gezogen laufen die
  Zahlen zusammen — bei Δt = 1,2 s steht die Sekante schon bei −0,633.
  **Nutzerfreigabe** zur Analyse der Original-Abbildung eingeholt; ohne sie wäre
  die Kurve geraten worden (keine der vier Sim-Funktionen erfüllt die Aussage
  der Bildunterschrift). Bildunterschrift → P21-A11.
  *(Ursprüngliche Beschreibung:)* — Sekante vs. Tangente (Durchschnitts- vs.
  Momentangeschwindigkeit, Unterabschnitt 1.1.10 „Geschwindigkeit"). Statisches
  `fig-kinematik_geschwindigkeit_unterschied_durchschnitt_momentan` interaktiv
  nachbauen. Slider: Intervallgrenzen t₁/t₂ für die Sekante + Zeitpunkt t für die
  Tangente an einer x(t)-Kurve; Δt→0-Übergang zeigt die Konvergenz Sekante→Tangente.
  **Motor: `ableitung_simulation` neu portieren** (`src/figures/ableitung/`,
  reuse `../kreisbewegung/lib/*`; deckt auch P12-E8-Hilfssim). Caption verweist
  selbst auf eine ILIAS-Animation, die ersetzt wird. *(L — Motor + Figur)*
- [x] **P17-2 Aspekt-Figur Abb. 1.10 — Kreisbewegung x(t)/y(t)-Komponenten +
  Bahn** (Unterabschnitt 1.1.7 „Die Strecke") — **erledigt 2026-09-14**
  (`b14f750`, v1.50.0). **Entscheidung des Nutzers vorab:** Bahn **dauerhaft
  daneben** statt umschaltbar (der Zusammenhang soll ohne Bedienhandlung
  sichtbar sein — genau das sagt der Fließtext darunter), Zeitsteuerung mit
  **Play/Pause + Zeitregler wie Abb. 1.39**.
  **Kein neues Modul:** `aspekt_weg_zeit.js` zeigt dieselbe Kombination bereits
  und wurde zum **Familien-Modul** erweitert (Muster wie `aspekt_federpendel`
  für 1.8/3.1.5); die Unterschiede hängen an `data-kontext="kinematik"`,
  `data-radius`, `data-periode`. Gegating: kein ω-Regler, kein Winkelbogen,
  keine φ-Zeile — beide Größen sind in 1.1 noch nicht eingeführt; der Ortsvektor
  heißt dort `\vec s`.
  **Beim Bauen gefunden:** die CSS war exakt auf `[data-aspekt="weg-zeit"]`
  gescopt, die zweite Figur bekam dadurch weder Layout noch Kurvenfarben
  (beide Kurven schwarz, Szene über statt neben dem Diagramm) → Präfix-Selektor
  `[data-aspekt^="weg-zeit"]`. **Lehre für das nächste Familien-Modul:** beim
  Aufteilen einer Fabrik in zwei Aspekt-Namen ist die CSS die zweite Stelle, die
  mitwandern muss.
  Geprüft: `figur_smoke` beide Varianten, `dom_harness` unverändert,
  `breiten_check` 81/67/47 %, Screenshots normal + breit gesichtet.
  Bildunterschrift-Zusatz → **P21-A9**.
- [x] **P17-3 Aspekt-Figur Abb. 1.8 — Feder-Masse-Pendel** — **erledigt
  2026-08-28 (v1.38.0)**: `data-aspekt="federpendel-kinematik"` auf DERSELBEN
  Fabrik wie die Figur zu 3.1.5 (`aspekt_federpendel.js` ist damit ein
  Familien-Modul, s. Regel in `src/figures/CLAUDE.md`); Unterschiede als
  data-Attribute am Platzhalter: `data-aufbau="vertikal"`, `data-regler="T"`,
  `data-y0`, `data-periode`.
  **Kern der Aspekt-Reduktion:** in 1.1.7 gibt es weder Masse noch
  Federkonstante — das Skript gibt dort y(t)=y₀·cos(2πt/T). Die Figur dreht die
  Rechnung des Motors deshalb um: T ist der Regler, m bleibt fest (1 kg) und
  k = m(2π/T)² folgt daraus. Die m/k-abhaengige Optik (Massengroesse,
  Federstaerke) laeuft in dieser Variante bewusst NICHT mit, und die Hilfslinie
  „Feder entspannt" ist ausgeblendet (sie zeigt die statische Dehnung durch die
  Gewichtskraft — Dynamik, nicht Kinematik). T-Bereich 0,8-2,5 s: ein vertikales
  Federpendel haengt mit wachsender Periodendauer zwangslaeufig weiter durch
  (δL = g(T/2π)²), oberhalb skaliert der Motor die Szene sichtbar kleiner.
  Geprueft: Smoke, `node --check`, `dom_harness` (88 Abbildungen unveraendert),
  Headless-Chromium ohne Konsolenfehler — T-Regler und Live-Analyse stimmen
  ueberein (1,70 s), Formelkarte zeigt die Fliesstext-Formel, Szene und Diagramm
  stehen als zwei Hochformate buendig nebeneinander.
  **Zwei Fehler in der Sicht-Pruefung gefunden und behoben (v1.38.2):**
  1. **Die Diagrammkurve war unsichtbar — in BEIDEN Figuren dieses Motors, seit
     dem Port (P12-E6).** `render.js` faerbt die Kurve inline mit
     `style.stroke = 'var(--accent)'`; dieser Token stammt aus der nicht
     mitportierten design-system.css der Stand-alone-Sim und war im Skript
     undefiniert. Eine undefinierte `var()` macht die Deklaration ungueltig,
     `stroke` faellt auf den ererbten Wert `none` zurueck — Kurve weg, ohne
     Fehlermeldung. Behoben durch eine Vokabel-Bruecke im Figuren-Scope
     (`--accent`, `--c-ekin/-epot/-etot` -> `--kb-*`), statt den Motor
     umzuschreiben; die Energiefarben stehen damit auch fuer 3.1.9 bereit.
  2. **Diagrammtitel sagte „x(t)" auch im vertikalen Aufbau**, waehrend die
     Achse daneben korrekt „y" trug. `graphTitles` gibt es jetzt je Aufbau,
     wie `graphAxisLabels` (PORT-AENDERUNG in constants.js/render.js).

  **Regression beim Umbau gefunden und behoben:** das Stylesheet ist jetzt auf
  `data-motor="federpendel"` gescopt (beide Figuren sehen gleich aus); der
  3.1.5-Platzhalter brauchte dieses Attribut nachgetragen, sonst verlor die
  bestehende Figur ihr komplettes Styling. Nachgemessen: 3.1.5 steht wieder
  gestapelt mit ihren alten Maßen.
  *Urspruengliche Aufgabenbeschreibung (2026-07-30): harmonische
  s(t) = y₀·cos(2πt/T), Slider Amplitude y₀ + Periodendauer T; nicht-parabolische
  Bewegung als Kontrast zu den Wurf-/Fall-Parabeln (P16). Motor `federpendel`
  seit P12-E6 portiert — nur die Aspekt-Figur, kein neuer Motor.* *(M)*

- [x] **P17-5 Verifikation** — pro Figur: Static `.nur-druck` + `data-figref`-
  Übertrag, `node --check`, Smoke, Nummerierung (keine Regression), CVD-Palette
  (P-AF-2), Stufe 5 (Sicht) nur nach Freigabe „JA" [[feedback-screenshot-freigabe]]. *(M)*
  — **erledigt 2026-10-14** über [P16](P16-wurf-fall-figuren.md): P16-10
  (automatisiert, alle 15 Figuren von Kap. 1.1 einschließlich 1.8, 1.10, 1.15)
  und P16-11 (Sichtprüfung, 60 Aufnahmen, vom Nutzer freigegeben). Abgehakt
  beim nachgeholten Session-Review 2026-12-05; bis dahin trug der Sub-Task
  dieselbe ID wie der erledigte P17-4 (Abb. 1.8, Diagrammbreite) und hieß
  deshalb auch „P17-4“.

**Bearbeitungsreihenfolge (2026-08-28):** P17-1..3 werden **nicht am Stueck**
abgearbeitet, sondern an ihrer Position in der Abbildungsreihenfolge von Kap. 1.1,
verzahnt mit P16 — die gemeinsame Queue steht in
[P16](P16-wurf-fall-figuren.md) („Bearbeitungsreihenfolge"). Reihenfolge dort:
1.8 = P17-3, 1.10 = P17-2, 1.15 = P17-1.

**Querverweis:** P17-2 (1.10) und P16 (Wurf/Fall) nutzen beide `kreisbewegung`- bzw.
die Wurf-Motoren per `createRuntime()` — die Motoren bleiben Singleton, jede
Aspekt-Figur bekommt ihre eigene Instanz (idPrefix), wie bei 1.38–1.51 etabliert.

---

