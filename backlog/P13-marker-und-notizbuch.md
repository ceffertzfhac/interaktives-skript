<!-- Teil von ../BACKLOG.md (Index). Nicht umbenennen: der Index verlinkt diesen Pfad. -->
## P13 — Text- & Formel-Marker für Studierende (4 Farben, persistent)

- Status: in Arbeit
- Angelegt: 2026-07-24
- Begonnen: 2026-12-14
- Erledigt: –

Eingetragen 2026-07-24 nach Nutzervorgabe (Feature-Wunsch, **nur aufgenommen,
noch nicht umgesetzt**). Studierende sollen im Skript markieren wie mit einem
Textmarker — jedoch mit **Lock auf ganze Wörter** (Text) bzw. **eine
Formelzeile** (Formel) und **persistent** (über Seitenlade-Reload hinaus).

**Anforderungen (Nutzervorgabe):**
- **Vier Farben wählbar:** Neon-Gelb, Neon-Grün, Neon-Rosa, Hellblau.
  *(Abgelöst 2026-12-14: sechs klassische Textmarkerfarben, s. Antwort 3.)*
  („Neon" = leuchtende, helle Akzentfarben — sollen auf hell wie dunkel
  lesbar bleiben, s. Darkmode-Note.)
- **Text markieren:** Auswahl einer Farbe, dann Markierung auf ein **ganzes
  Wort** als „Lock" (nicht beliebiges Zeichen-Substring). „Lock" meint
  vermutlich: einmal gesetzt → fest verankert; idealerweise **alle Vorkommen
  desselben Wortes** im Skript werden in dieser Farbe markiert (globales
  Wort-Lock) — *Klärung nötig, s.u.*
- **Formel markieren:** Auswahl einer Farbe, dann Markierung auf **eine
  Formelzeile** als Lock (eine nummerierte Gleichung bzw. align-Zeile als
  Ganzes, nicht Teil-Ausdruck); analog vermutlich **alle Instanzen derselben
  Gleichung** (gleiche Nummer/`\label`).
- **Persistent:** Markierungen überleben einen Reload (Browser-Gerät, kein
  Server/Login) — `localStorage`. Scope: pro Skript/Dokument (nicht pro URL-
  Parameter). Beim Druck (print.js) Verhalten klären: Markierungen drucken?

**Offene Klärungsfragen (vor Umsetzung mit Nutzer klären — nicht jetzt):**
1. **Wort-Lock-Bedeutung:** alle Vorkommen desselben Wortes skriptweit (global)
   oder nur das eine angeklickte Wort? „Lock" + „ganze Wort" legt global nahe,
   aber das kann bei häufigen Wörtern („die", „der", „Masse") sehr laut
   werden — ggf. Mindestlänge / Nur-Substantive-Filter nötig.
2. **Formel-Lock-Bedeutung:** alle Instanzen derselben Gleichung (gleiche
   Nummer/`\label`) oder nur die eine angeklickte Formelzeile?
3. **Auswahl-UI:** Palette als Toolbar-Button „Markieren" + Farbauswahl
   (neben Textgröße/Breite), oder Kontext-Aktion bei Selektion/Klick auf
   Wort/Formel? Aktivierungsmodus (erst Farbe wählen, dann klicken vs.
   Klick → Menü → Farbe)?
4. **Entfernen / Überschreiben:** Wie wird eine Markierung wieder entfernt?
   Nochmal-Klick? Eigene „Löschen"-Aktion? Farbe neu wählen = überschreiben?
5. **Persistenz-Scope & Menge:** localStorage-Schlüsselstruktur; bei sehr
   vielen Markierungen Performance/Grenze (~5 MB) — ggf. warnen.
6. **Darkmode:** Neon-Farben müssen auf `--bg` (hell) UND `--bg-dark` (dunkel)
   lesbar sein; ggf. pro Modus leicht andere Deckkraft/Mischung.
7. **Interaktive Figuren / Slider:** Marker nur im Prosa-/Formel-Text oder
   auch in Aspekt-Figuren? (Empfehlung: nur Prosa + statische Formeln, nicht
   in live-SVG — zu instabil.)
8. **Inline-Formeln in einer Wortgruppe** (ergänzt 2026-12-14 aus Antwort 1):
   wird eine Formel im Fließtext (`\(…\)`), die in einer markierten
   Wortgruppe liegt, mitgefärbt, und kann eine Markierung dort beginnen oder
   enden?
9. **Druck** (ergänzt 2026-12-14; stand bisher nur unter „Ansatz-Ideen“ und
   in P13-7): werden Markierungen mitgedruckt (`print.js::print_page`)?

**Antworten (P13-0, ab 2026-12-14):**
Grundsatz (Nutzervorgabe 2026-12-14): wo der User mehrere Varianten wählt,
werden sie **einstellbar** — neuer Abschnitt „Markieren“ im Zahnrad-Popover
`#settings` (wie Textgröße/Breite/Palette, `localStorage`). Varianten, die
sich als Gesten nicht stören, sind immer aktiv und brauchen keinen Schalter.

1. **Wort-Lock: Gesten E1 + E2, Reichweite R1 + R2.**
   - E1 Wortgruppe per Ziehen, Auswahl rastet an Wortgrenzen ein; E2 ein Wort
     per Tippen. Beide Gesten immer aktiv, kein Schalter.
   - R1 lokal (nur diese Stelle, **Voreinstellung**) / R2 global (dasselbe
     Wort bzw. dieselbe Wortgruppe skriptweit, mit Filter gegen häufige
     Wörter: Mindestlänge oder Füllwortliste). → Schalter „Reichweite“.
   - Folge für P13-4: lokale Anker müssen eine Stelle wiederfinden
     (Abschnitt + Textkontext), globale nur den normalisierten Text.
2. **Formel-Lock: Gesten Z1 + Z2, Reichweite F1 + F2.**
   - Z1 eine Zeile per Tippen (einzeilige Formel = ganze Formel); Z2 mehrere
     Zeilen eines `align`-Blocks per Ziehen, bis zum ganzen Block. Beide
     immer aktiv. Gespeichert wird immer je Zeile. Verworfen: Z3 Block per
     Tippen (durch Z2 abgedeckt).
   - F1 lokal / F2 zusätzlich Verweise auf die Gleichungsnummer im Text
     mitfärben — **derselbe Schalter „Reichweite“** wie R1/R2 (global =
     Wörter skriptweit + Formelverweise). Verworfen: F3 inhaltsgleiche
     Formeln (gleicher TeX-Quelltext) — für Leser nicht vorhersehbar.
   - Technisch: Zeile hinterlegen, nicht in den MathJax-Satz eingreifen.
3. **Bedienweg: B1 immer, B2 als Schalter.**
   - B1 Markiermodus: Taste „Markieren“ in der Kopfleiste klappt die Farben
     auf; solange eine Farbe aktiv ist, markieren Ziehen und Tippen sofort;
     zweiter Druck oder Esc beendet. Immer aktiv. Nötig, weil Tippen (E2, Z1)
     sonst beim Lesen markieren und Querverweise überdecken würde.
   - B2 schwebende Farbleiste bei Auswahl/Tippen außerhalb des Modus →
     Schalter „Farbleiste bei Auswahl“, **Voreinstellung aus** (stört beim
     Kopieren, konkurriert auf dem iPad mit der Systemleiste).
   - **Farben (Nutzervorgabe 2026-12-14, ersetzt die vier Neonfarben oben):
     sechs Farben, klassische Textmarker** — angenommen das übliche
     6er-Set Gelb, Orange, Pink, Grün, Blau, Lila; genaue Töne für hell und
     dunkel in Frage 6.
4. **Entfernen/Überschreiben: L1, L2, L4, L5, Ü1 — alle immer aktiv.**
   - L1 Radierer neben den Farben in der Markierleiste (Ziehen/Tippen
     entfernt); L2 im Modus erneut Tippen auf eine Markierung in der aktiven
     Farbe hebt sie auf; L4 „Alle löschen“ im Einstellungs-Abschnitt
     „Markieren“, Bestätigung im Popover (kein Browser-Dialog); L5
     Rückgängig (Knopf in der Markierleiste + Strg/Cmd+Z) für die letzte
     Markierung bzw. Löschung.
   - Ü1 Markieren in anderer Farbe ersetzt die Farbe (wie beim Textmarker).
   - Verworfen: L3 Menü an der Markierung außerhalb des Modus (belegt das
     Tippen beim Lesen, widerspricht B1); Ü2 Überschreiben gesperrt.
5. **Speicherort/Bestand: S1 + S2, V2.**
   - S1 `localStorage` (Gerät + Browser, kein Server); Menge unkritisch
     (~150 B je Markierung, ~5 MB reichen für Zehntausende).
   - S2 Export/Import als Datei (zwei Knöpfe im Abschnitt „Markieren“) —
     Gerätewechsel und Sicherung vor dem Löschen der Browserdaten.
   - V2 verwaiste Markierungen (lokaler Anker nach Skript-Aktualisierung
     nicht mehr gefunden) bleiben gespeichert und werden im Abschnitt
     „Markieren“ mit Wortlaut gemeldet; kehrt der Text zurück, erscheinen
     sie wieder.
   - Verworfen: S3 Abgleich über Konto (bräuchte Server, widerspricht der
     statischen Seite ohne Build); V1 still verwerfen.
6. **Farbdarstellung: H1, D1, K2 + K3.**
   - H1 hell: klassische Textmarkertöne (Gelb, Orange, Pink, Grün, Blau,
     Lila) als halbdurchsichtige Fläche, Text bleibt dunkel.
   - D1 dunkel: dieselben Töne dunkler und entsättigt, heller Text bleibt
     lesbar.
   - K2 die Töne folgen der vorhandenen Einstellung „Farbpalette“ (Normal /
     Rot-Grün-Sichtig / Blau-Gelb-Sichtig): unter CVD-Paletten eine dort
     unterscheidbare Reihe, Name und Reihenfolge in der Markierleiste
     bleiben. K3 Kürzel je Farbe in der Markierleiste (G, O, P, Gr, B, L).
   - Verworfen: D2 leuchtende Fläche mit dunklem Text, D3 Unterstrich statt
     Fläche, auch als Schalter (Geschmack, kein Bedarf); K1 keine Anpassung.
   - Konkrete Farbwerte je Modus und Palette: Design-System-Arbeit in P13-6
     (Kontrast prüfen, `## 4` nachziehen).
7. **Markierbar: M1, M2, M3.**
   - M1 Fließtext, Listen, Fußnoten; M2 Text in Kästen (Merke, Beispiel,
     Lernziel, Motivation, …); M3 Bildunterschriften — bei interaktiven
     Figuren ohne die palettenabhängigen Farbnennungen (Anker ginge beim
     Umschalten verloren).
   - Verworfen: M4 Überschriften (Navigation, doppelt in Schiene/TOC); M5
     SVG-Texte laufender Figuren (kein fester Halt, entspricht der
     ursprünglichen Empfehlung zu Frage 7); M6 Anhang-A-Entscheidungsbäume
     und Register (Bedienelemente, Tippen belegt).
8. **Formeln im Fließtext: I1, I2, I3 — alle immer aktiv.** Eine Formel im
   Fließtext verhält sich wie ein Wort: I1 in einer markierten Wortgruppe
   mitgefärbt, I2 eine Markierung darf an ihr beginnen oder enden, I3 ein
   Tippen markiert sie allein. Bei Reichweite R2 (global) bleiben sie lokal
   (gleicher Inhalt in TeX nicht verlässlich erkennbar, wie F3). Verworfen:
   I4 Formeln aussparen.
9. **Druck: P3, Voreinstellung an.** Schalter „mit Markierungen“ im
   Druck-Menü „Was drucken?“ über den Umfangsknöpfen; merkt sich die letzte
   Wahl (`localStorage`). Gedruckt in den hellen Tönen der gewählten Palette,
   mit `print-color-adjust: exact` (sonst lassen Browser die Flächen weg).
   Verworfen: P1 immer, P2 nie.

**Ansatz-Ideen (zur Planung, NICHT umgesetzt):**
- **Modul:** neues ESM `src/marker.js`, side-effect-importiert von `main.js`
  (wie Figuren), registriert sich nach `loadChapters`+`paginate`+Typeset.
  Zentrale `data-action`-Binder-Erweiterung (keine Inline-Handler, s.
  CLAUDE.md): z. B. `data-action="marker_select_color"` + `data-color="…"`,
  `data-action="marker_toggle"` fürs Wort/Formel.
- **Wort-Lock:** Klick auf ein Wort im Prosa-`<p>` → `textContent`-Wort
  grenzflächen-bewusst einhüllen (`<mark class="marker" data-color="…">…</mark>`),
  NICHT innerHTML-Split (zerstört MathJax-/HTML-Struktur). Identifikation
  „gleiches Wort": normalisierter Token-Vergleich; nur Prosa-`<p>`/`<li>`,
  nicht Box-Titel/Überschriften/MathJax. Wortgrenzen per `Intl.Segmenter`
  oder Whitespace/Interpunktions-Split.
- **Formel-Lock:** nummerierte Gleichung = `<mjx-container>` mit
  `[data-mml-node="mlabeledtr"]` (s. numbering.js — dieselbe Markierung wie
  beim Gleichungszählen). Lock-Key = Gleichungsnummer (z. B. „1.4.12") aus
  `window.eq_tag_map` oder MathJax-Tag. Markierung = umgebender
  `<mjx-container>`-Klasse oder Hintergrund-Wrapper, NICHT in die MathML-
  Struktur eingreifen.
- **Persistenz:** `localStorage["skript_markers"]` = `{woerter:{gelb:[…],
  gruen:[…],…}, formeln:{gelb:["1.4.12",…],…}}`. Re-Apply nach Reload +
  nach jedem `reload_mathjax()` (re-typeset zerstört die Wrapper — Hook in
  core.js/numbering.js-Brücke, wie `window.renumber_equations`).
- **Skalierbarkeit (hard constraint, s. CLAUDE.md):** kein per-Wort-
  Event-Listener (O(Anzahl Wörter)) — ein delegierter Klick-Listener auf
  `#paper` prüft `e.target` Nähe zu Wort/Formel. Farben als CSS-Variablen
  auf `.marker[data-color="…"]` (4 Regeln, nicht 4×N). Darkmode-Schalter
  reicht via `:root[data-darkmode] .marker[data-color=…]`.
- **Druck:** in `print.js::print_page`-Klon Markierungen erhalten oder
  entfernen? Nutzer fragen; Default: erhalten (Studierende drucken ihre
  Markierungen mit).

**Sub-Tasks (Aufwand Schätzung — erst nach Klärung verlässlich):**
- [x] **P13-0 Klärung** — **erledigt 2026-12-14**: neun Fragen (7 ursprüngliche
  + Formeln im Fließtext + Druck) mit dem User geklärt, Ergebnis oben unter
  „Antworten“. *(S)*
- [x] **P13-1** `src/marker.js` Grundgerüst: 6 Farben als CSS-Variablen +
  `.marker`-Styling, Import in `main.js`, Aktivierungsmodus. *(S–M)* —
  **erledigt 2026-12-14 (v1.69.0):** `src/marker.js` (Farbliste `FARBEN`
  als einzige Quelle, Modus über `<html data-markier>`, zuletzt gewählte
  Farbe in `skript_marker_farbe`, der Modus selbst nicht) und
  `src/marker.css` (Token `--marker-<farbe>` hell/dunkel, `.marker`,
  Markierleiste) statt Regeln in `styles.css`/`darkmode.css` — eine Datei,
  über `[data-darkmode="1"]` umgeschaltet. Taste „Markieren“ in der
  Kopfleiste, Markierleiste mit Kürzeln (K3) und ×, Esc beendet. Kontrast
  Text/Fläche hell 9,4–14,9, dunkel 6,8–8,1 (im Kopf von `marker.css`).
  Headless geprüft: an/aus, Farbwahl, Esc, Reload (Farbe gemerkt, Modus
  aus), keine Konsolenfehler; Sicht hell/dunkel mit allen sechs Farben.
- [x] **P13-2** Wort-Lock: delegierter Klick-Listener, Wortgrenzen,
  `<mark>`-Einhüllung ohne Strukturzerstörung; Gesten E1/E2, Reichweite
  R1/R2 mit Füllwortfilter, Formeln im Fließtext wie Wörter (I1–I3);
  Bereiche M1–M3. *(M)* — **erledigt 2026-12-14 (v1.70.0):**
  `src/marker_wort.js`. Eine Markierung = alle `<mark class="marker">` mit
  derselben `data-mid`; jedes `<mark>` umschließt genau einen Knoten
  (Textstück oder ganze Inline-Formel), nie `<em>`/`<a>` — Übermalen und
  Aufheben bleiben einfach, MathJax' Satz bleibt unberührt. Gefärbt wird
  nur auf gesetzten Seiten (`data-typeset="1"`), sonst träfe ein `<mark>`
  rohes TeX; globale Regeln holen eine Seite nach ihrem Satz nach
  (`pagechange` → `typeset_seite`). Global: ganze Wörter, Groß/klein egal,
  Wortgruppe nur innerhalb eines Textknotens; Füllwortliste + Mindestlänge
  4, Stellen mit Formel bleiben lokal; bereits markierter Text bleibt.
  Im Modus übernimmt ein Klick auf markierbaren Text den Klick (Links
  springen nicht). Schalter „Reichweite“ (Nur die Stelle / Im ganzen
  Skript) im Einstellungs-Abschnitt „Markieren“ vorgezogen aus P13-9.
  Ü1 und L2 mit erledigt (dieselbe Färbe-Logik). Gespeichert wird noch
  nichts (P13-4); Änderungen melden `markerchange` auf `document`.
  Headless geprüft (1400×900, Seite 1.2.7/1.2.8): Tippen, Übermalen,
  Aufheben, Ziehen mit Einrasten, Inline-Formel, Link im Modus, global 29
  Treffer + Nachholen auf der Folgeseite, Füllwort „die“ bleibt lokal,
  Formeln intakt, keine Konsolenfehler. Noch offen für P13-8: Touch/iPad.
- [x] **P13-3** Formel-Lock: Gleichungszeilen-Identifikation via
  `[data-mml-node="mlabeledtr"]`/eq_tag_map, Wrapper ohne MathML-Eingriff;
  Gesten Z1/Z2, je Zeile gespeichert; F2 Verweise mitfärben. *(M)* —
  **erledigt 2026-12-15 (v1.72.0):** `src/marker_formel.js`. Zeile = jede
  Zeile (mlabeledtr/mtr) einer Tabelle direkt unter `<math>` (equation mit
  Nummer, align, align*); innere Tabellen (split, aligned, Matrizen) gehören
  zu ihrer Zeile, sonst ist die ganze Formel eine Zeile. Hinterlegt wird per
  `<rect class="marker_zeile">` als erstem Kind der Zeile im MathJax-SVG, in
  Zeilenkoordinaten (`getBBox`) — wächst mit Textgröße und Breite mit, kein
  Eingriff in den Satz. Gespeichert unter `formeln` im selben Schlüssel
  (`{id, farbe, seite, tex, nr, zeile, etikett?, verweise?}`, ohne
  Versionssprung): wiedergefunden über den TeX-Quelltext (aus MathJax'
  MathItem), das wievielte Vorkommen dieses Quelltexts auf der Seite und die
  Zeile — nicht über die Gleichungsnummer, die sich beim Einfügen einer
  Gleichung davor verschiebt; sonst verwaist (V2). F2 bei Reichweite
  „global“: `<a data-ref-eq>` bekommt `class="marker"` + `data-farbe`
  (Attribut statt `<mark>`, weil `resolve_eq_refs` den Linktext bei jedem
  Seitensatz neu schreibt), auf jeder gesetzten Seite hergestellt, auch für
  Formeln noch nicht besuchter Seiten. Im Modus beginnt in abgesetzten
  Formeln keine Textauswahl (`user-select: none`). Headless geprüft
  (1400×900, Seite 1.1.7): Tippen, Ziehen über drei Zeilen und über das
  Blockende hinaus, Aufheben, Übermalen, F2 mit Verweis (1.1.6), Neuladen
  identisch, Gleichungsnummern und Verweistexte unverändert, Wort-Tippen und
  Ziehen von Text in eine Formel (nur Wörter) unverändert, hell/dunkel, keine
  Konsolenfehler; über alle 146 Seiten 1001 abgesetzte Formeln, jede mit
  Quelltext, Zahl der nummerierten Zeilen = Zahl der Nummern. Grenze: die
  Gleichungsnummer selbst wird nicht hinterlegt (liegt in eigener
  MathJax-Gruppe).
- [x] **P13-4** Persistenz: localStorage-Schema, Re-Apply nach Reload +
  nach `reload_mathjax()` (Hook). *(M)* — **erledigt 2026-12-14 (v1.71.0):**
  `src/marker_speicher.js`, Schlüssel `skript_markierungen` =
  `{ v: 1, lokal: [{id, farbe, seite, text, vor, nach, verwaist?}],
  global: [{id, farbe, text}] }`. Lokale Stellen werden über ihren Wortlaut
  wiedergefunden (Text + je 32 Zeichen Kontext in der „Lesefassung“ der
  Seite: nur markierbarer Text, Leerraum zusammengezogen, Inline-Formel =
  ein Platzhalterzeichen), nicht über DOM-Pfade — robust gegen
  Markup-Änderungen. Nicht gefundene bleiben als `verwaist` gespeichert
  (V2) und kommen zurück, wenn der Text zurückkehrt. Herstellen je Seite
  beim neuen Event `seitegesetzt` aus `core.js::typeset_seite` (statt
  `pagechange`, weil erst nach dem Satz gefärbt werden darf): lokale in
  Entstehungsreihenfolge (Übermalen bleibt), dann globale Regeln.
  Gespeichert wird 300 ms nach jeder Änderung und beim Verlassen
  (`pagehide`); Seiten ohne Besuch in dieser Sitzung werden unverändert
  übernommen. Unlesbarer Speicher wird nach `skript_markierungen_unlesbar`
  gelegt, nicht überschrieben. Der Druck-Tab lädt und speichert nicht
  (→ P13-7). Headless geprüft: lokal/Übermalen/Inline-Formel/global nach
  Neuladen identisch, global auf der Folgeseite, verwaister und
  seitenfremder Eintrag bleiben, unlesbarer Speicher zur Seite gelegt.
  Grenzen, bewusst offen: (1) eine Markierung ist eine zusammenhängende
  Spanne — wird ihr übermalter Mittelteil später aufgehoben, färbt das
  Herstellen ihn wieder in der alten Farbe; (2) ändert sich eine
  Seiten-Id (neues Kapitel davor), wird die Stelle nur auf der alten
  Seite gesucht und verwaist.
- [x] **P13-5** *(L2 und Ü1 schon mit P13-2, v1.70.0)* Auswahl-UI: Markiermodus über Kopfleisten-Taste (B1),
  Markierleiste mit 6 Farben + Kürzeln, Radierer, Rückgängig (L1, L2, L5,
  Ü1); schwebende Farbleiste (B2) hinter Schalter; `data-action`. *(S–M)*
  Befund aus P13-1: bei 1000 px Fensterbreite verdeckt die Markierleiste
  (rechts unter der Kopfleiste) das rechte Ende der obersten Textzeile —
  Lage prüfen (z. B. unten mittig, schmaler, verschiebbar). —
  **erledigt 2026-12-15 (v1.73.0):** Markierleiste jetzt **unten mittig**
  (verdeckt bei 1000 px keine Lesezeile mehr), dahinter Trenner, Radierer,
  Rückgängig, ×. Radierer (L1) = Werkzeug `radierer` statt einer Farbe
  (`<html data-markier="radierer">`, nicht gemerkt): Tippen bzw. Ziehen hebt
  jede berührte Wort- oder Formelmarkierung **als Ganzes** auf (kein
  Teil-Radieren; eine globale Regel fällt damit überall). Rückgängig (L5) in
  `marker_speicher.js`: nach jeder Änderung liegt der Stand davor auf einem
  Verlauf (50 Schritte, nur Sitzung); Rückgängig entfernt alle Markierungen
  und stellt jede gesetzte Seite aus dem älteren Stand neu her — derselbe
  Weg wie nach dem Neuladen. Knopf (gesperrt bei leerem Verlauf) und
  Strg/Cmd+Z außer in Eingabefeldern. Schwebende Farbleiste (B2) in
  `marker_auswahl.js`: außerhalb des Modus über einer Textauswahl, sechs
  Farben + Radierer, Schalter „Farbleiste bei Auswahl“ (Aus/An, Voreinstellung
  aus) im Abschnitt „Markieren“ vorgezogen aus P13-9; nicht für Formelzeilen
  (lassen sich nicht auswählen). Mit erledigt aus P13-6 (Tastatur): die
  Markierleiste ist ein Tab-Halt mit Pfeiltasten/Pos1/Ende, Enter markiert
  im Modus eine vorhandene Auswahl, Esc gibt den Fokus an die
  Kopfleisten-Taste zurück. Headless geprüft (1000×800 und 1400×900, Seite
  1.1.7): Lage, Radierer auf Wort und über drei Formelzeilen, Radierer auf
  leerer Zeile färbt nicht, Rückgängig per Knopf, Strg+Z, Cmd+Z und über das
  Neuladen hinaus, Pfeiltasten, Enter, B2 an/aus, keine Konsolenfehler.
- [x] **P13-6** Darkmode + A11y (Tastatur, Kontrast Neon vs. bg, kein
  Slider-Konflikt). *(S)* *(Tastatur der Markierleiste und Enter schon mit
  P13-5, v1.73.0)*
  Befund aus P13-1: im Dunkelmodus wirken Gelb (`#4f480a`) und Orange
  (`#653a0c`) trüb und liegen nah beieinander — Töne nachschärfen, zusammen
  mit den Reihen je Farbpalette (K2). — **erledigt 2026-12-15 (v2.0.1):**
  sechs Farbreihen in `marker.css` (hell/dunkel × normal/deuter/tritan, über
  `<html data-palette>` und `data-darkmode`), gesucht per Optimierung über
  OKLCH (Farbtonband je Name, Mindestsättigung, Abstand zum Papier),
  bewertet mit ΔE76 unter derselben CVD-Simulation wie `cvd_check.mjs`.
  Ergebnis min. ΔE (simuliert): hell normal 26,4 (unverändert), deuter
  23,7 (vorher 5,0), tritan 22,9; dunkel normal 30,5 (vorher 20,0, Gelb
  jetzt Goldgelb `#725f02` statt Oliv, Orange `#8e4208`), deuter 17,8
  (vorher 0,9), tritan 23,6. Entscheidung: dunkel Textkontrast ≥ 4,5 (WCAG
  AA, erreicht 4,6) statt ≥ 6,8 — ein dunkles Gelb, das gelb aussieht,
  braucht Helligkeit. Kein Slider-Konflikt: im Modus lässt sich ein
  Figurenregler ziehen (0 → 1,17), es entsteht keine Markierung; Tippen in
  die Figur markiert nichts. Sicht: sechs Wörter in allen sechs Reihen
  fotografiert, berechnete Werte im DOM bestätigt.
- [x] **P13-7** Druckpfad: Schalter „mit Markierungen“ im Druck-Menü
  (Voreinstellung an), `print-color-adjust: exact`. *(S)* Seit P13-4:
  der Druck-Tab (`?print=true`) stellt nichts her — dort setzt
  `reload_mathjax` alle Seiten ohne `seitegesetzt`-Event, und der Klon in
  `#print_container` trägt dieselben Seiten-Ids ein zweites Mal. —
  **erledigt 2026-12-15 (v2.1.0):** Umschalter „Mit Markierungen“
  (`role="switch"`, Kästchen mit Haken) oben im Druck-Menü, Wahl in
  `skript_druck_markierungen` (`marker.js`). `core.js::reload_mathjax`
  meldet nach dem Voll-Lauf das neue Event `allesgesetzt`; der Druck-Tab
  lädt die Markierungen (speichert nie, kein Verlauf) und stellt sie bei
  jedem Signal nur im Klon `#print_container` neu her — vorher alles
  entfernen, weil MathJax dort mehr als einmal läuft und die Formeln
  ersetzt. Druckfarben: der Druck-Tab ist immer hell, die Töne folgen der
  gewählten Palette; `.marker`/`.marker_zeile` mit `print-color-adjust:
  exact`. Headless geprüft (Abschnittsdruck 1.1.7): an → Wort, Formelzeile
  und Verweis (1.1.6) im Klon, Druckmedium `exact` mit Hellton; aus → keine
  Markierung; Speicher durch den Druck-Tab unverändert; keine
  Konsolenfehler.
- [ ] **P13-8** Verifikation: DOM-Harness (Markierungen verändern
  Seitenzahl/Gl.-Nummern NICHT — kein Regression in numbering.js!) +
  Sicht (Stufe 5, Freigabe „JA"). *(M)* — **Stand 2026-12-15:**
  - [x] **P13-8a** Touch: emuliert (1024×768, CDP-Touch) markierte Tippen
    Wort und Formelzeile, aber Ziehen scrollte nur (E1, Z2 auf dem iPad
    tot). Behoben v2.2.1: im Modus `touch-action: pan-y pinch-zoom` auf
    `#paper` und `pinch-zoom` auf abgesetzten Formeln; ein waagerechter
    Finger-Strich markiert von Wortgrenze zu Wortgrenze
    (`marker_wort.js`, Zeigerbewegung statt Textauswahl), in Formeln
    markiert jeder Strich Zeilen; senkrecht im Text scrollt weiter, außerhalb
    des Modus unverändert; mit Finger keine Systemauswahl/kein Kontextmenü
    (`pointer: coarse`). Maus-Wege unverändert (Tests aus P13-3/P13-5
    wiederholt).
  - [x] **P13-8b** DOM-Harness:
    `.claude/skills/v013-verifikation/scripts/marker_harness.mjs` (Stufe 4f
    des Skills `v013-verifikation`). Lauf `--jede=1` am 2026-12-15 auf
    v2.2.1: 136 Wort- und 97 Formelzeilen-Markierungen, ein gefärbter
    Verweis; 146 Seiten, 947 Gleichungsnummern, 226 Verweise, 5502 Formeln,
    Abbildungs- und Kastennummern mit Markierungen und nach dem Neuladen
    unverändert, kein roher TeX, alle Markierungen hergestellt.
  - [ ] **P13-8c** Sicht am echten iPad und am Desktop durch den User,
    Freigabe „JA“ (Stufe 5): Markieren per Finger und Stift, Leiste unten,
    Farbleiste bei Auswahl gegen die Systemleiste von iPadOS, Druck.
    Erster Test des Users am iPad 2026-12-15 (v2.2.1): „Funktionalität ist
    da, nur fühlt sich das Markieren auf dem iPad nicht wirklich responsiv
    an“ → P13-8d; Freigabe steht aus.
    Zweiter Test des Users 2026-12-18 (v2.7.0, neun Schritte): Notiz an
    Markierung OK; freie Notiz und Rückgängig OK, „im Handling umständlich“
    → P13-N3e/N3f; Randkarte im Querformat OK; Symbol im schmalen Fenster
    (Split View, das iPad ist hochkant breiter als 1024 px) OK; Farbnamen OK;
    Tags OK; Umfärben/Radieren mit Notiz übersprungen (offen); Formel in
    Wortgruppe OK (→ P13-8f); Vorschau beim Ziehen: Mac-Maus OK, iPad NOK
    (→ P13-8e). Nebenbefunde: P13-8g, Wunsch P13-N3d. Freigabe „JA“ steht
    weiter aus.
  - [x] **P13-8d** *(angelegt 2026-12-15 aus P13-8c)* Markieren reagiert
    am iPad träge. Messung (headless, 1024×768, Seite 1.1.7): das Färben
    selbst < 1 ms; die Speicher-/Rückgängig-Logik danach läuft SYNCHRON vor
    dem Zeichnen (`marker_speicher.js::bei_aenderung` → `erfasse()` liest
    die Lesefassung JEDER hergestellten Seite neu, dazu `kopie()` als JSON):
    14 ms normal, 57 ms bei CPU ×4, 114 ms bei CPU ×4 nach zehn besuchten
    Seiten — wächst mit der Sitzung. Möglicher zweiter Anteil: beim Ziehen
    keine sichtbare Vorschau, Farbe erst nach dem Loslassen. Welcher Anteil
    gemeint ist, klärt Claude mit dem User, bevor umgebaut wird. — Der User
    nannte beide. **Erledigt 2026-12-15 (v2.3.1):** (A) nach einer Änderung
    läuft im selben Takt nur das Ablegen des schon fertigen Stands auf den
    Verlauf; Einlesen, Kopie und Speichern folgen nach dem nächsten Zeichnen
    und nur für die gemeldeten Seiten (`markerchange` trägt
    `detail.seiten`). Vor jeder DOM-Änderung meldet `marker_wort.js::vorher`
    das Event `markervorher`, damit eine noch offene Änderung eingelesen ist,
    bevor die nächste im DOM steht (sonst sprang Rückgängig einen Schritt zu
    weit — beim Bau gefunden). Synchron vor dem Zeichnen jetzt 0,8 / 2,4 /
    3,6 ms statt 14 / 57 / 114 ms (normal / CPU ×4 / CPU ×4 nach zehn
    Seiten). (B) Vorschau während der Geste in der aktiven Farbe: Finger im
    Text über die CSS Custom Highlight API (`marker-vorschau`, kein
    DOM-Eingriff; Safari ab 17.2), Maus über die eingefärbte `::selection`,
    Formelzeilen als halbtransparente `rect.marker_vorschau`; Radierer grau
    mit Durchstreichung. Geprüft: Vorschau während des Strichs da, danach
    weg, beim Scrollen keine; fünf Markierungen im selben Takt → fünf
    Rückgängig-Schritte; alle Tests aus P13-3/5/9/7/N1 und `marker_harness`
    über alle Seiten grün. Ob es sich am iPad jetzt flüssig anfühlt, zeigt
    P13-8c.
  - [x] **P13-8e** *(angelegt 2026-12-16 aus P13-8c)* Befund des Users nach
    dem Test von v2.4.0: „Vorschau während des Ziehens funktioniert auf
    iPad, Safari noch nicht“. Zu klären, welches Gerät und welcher Weg
    (Finger: `::highlight(marker-vorschau)`, Maus: `::selection`) betroffen
    ist; WebKit ist für Playwright auf diesem Mac nicht installiert, also
    nur am Gerät prüfbar. — Test 2026-12-18: Mac-Safari mit Maus OK, iPad
    mit Finger NOK. **Erledigt 2026-12-18 (v2.7.1):** Ursache in
    Playwright-WebKit nachgestellt (jetzt installiert): WebKit malt Custom
    Highlights nicht auf Text mit `user-select: none` (Minimalseite: mit
    Regel keine Fläche, ohne Regel gelb; Chrome malt in beiden Fällen), und
    genau diese Regel galt im Modus bei `pointer: coarse`. Jetzt dort nur
    noch `-webkit-touch-callout: none`; die Systemauswahl während eines
    Finger-Strichs unterbindet `marker_wort.js` per `selectstart`.
    WebKit mit Touch-Emulation: Vorschau sichtbar, mit der alten
    `marker.css` nicht; `marker_harness` grün. Ob iOS beim Strich jetzt
    trotzdem Lupe oder Auswahlgriffe zeigt, klärt der nächste iPad-Test
    (P13-8c).
  - [x] **P13-8f** *(angelegt 2026-12-16 aus P13-8c)* Befund des Users: die
    Formel in einer markierten Wortgruppe „wird auch nicht korrekt
    markiert“. Im Notizbuch behoben mit P13-N2a; im Text färbt Chromium die
    Inline-Formel mit (`<mark>` um `mjx-container`). Offen, ob am iPad der
    Text gemeint ist — nach dem Test von v2.4.1 bestätigen oder schließen.
    **Erledigt 2026-12-18:** im iPad-Test von v2.7.0 (Schritt 8) OK, im Text
    und im Notizbuch.
  - [x] **P13-8g** *(angelegt 2026-12-18, Nebenbefund des Users beim
    iPad-Test von v2.7.0)* Im Einstellungs-Popover kommt man auf dem iPad
    nicht bis ganz nach unten (Ansichtsbreite). Vermutete Ursache:
    `#settings_panel` begrenzt die Höhe mit `calc(100vh - 76px)`; `100vh` ist
    in Safari auf dem iPad die große Viewport-Höhe (ohne eingeblendete
    Leisten), der untere Rand liegt also unter der Safari-Leiste. Seit P13-N7
    ist das Popover zudem länger. Abhilfe: `100dvh` mit `100vh` als Rückfall,
    am iPad bestätigen lassen. **Erledigt 2026-12-18 (v2.7.2):** `100dvh` mit `100vh` als
    Rückfall, dazu ein zweiter Anteil, der überall galt: `#settings_panel`
    hatte `box-sizing: content-box`, `max-height` rechnete also ohne 30 px
    Innenabstand und 2 px Rahmen — das Ende lag auch am Desktop 20 px unter
    dem Fenster (gemessen bei 1032×700: Breiten-Knöpfe bis 703 px). Jetzt
    `border-box`: Ende bei 688 px, Knöpfe bis 671 px, in WebKit und Chrome.
    Am iPad im nächsten Test bestätigen.
- [x] **P13-9** Einstellungs-Abschnitt „Markieren“ im Popover `#settings`
  (angelegt 2026-12-14 aus P13-0): Schalter „Reichweite“ (lokal/global —
  **steht seit P13-2**, v1.70.0),
  „Farbleiste bei Auswahl“ (aus; **steht seit P13-5**, v1.73.0), „Alle löschen“ mit Bestätigung im
  Popover, Export/Import als Datei, Liste verwaister Markierungen. *(M)* —
  **erledigt 2026-12-15 (v2.2.0):** Bedienung in `src/marker_einstellungen.js`
  (`data-action="marker_einstellung"` + `data-arg`), Daten in
  `marker_speicher.js` (`alle_loeschen`, `export_daten`, `importiere`,
  `entferne_markierung`; jede Änderung als neuer Stand über den Verlauf,
  also rückgängig; neues Event `markerstand`). Export als
  `markierungen-interaktives-skript-<Datum>.json` (Speicherformat +
  `exportiert`). Import **führt zusammen** (gleiche Id: Datei gewinnt;
  globale Regel mit gleichem Text ersetzt), prüft Version, Farbe und
  Pflichtfelder; eine unlesbare Datei ändert nichts und wird gemeldet.
  „Alle Markierungen löschen …“ fragt im Popover mit Anzahl nach (Fokus auf
  „Löschen“), Meldung mit Hinweis auf Rückgängig. „Nicht mehr gefunden“
  listet verwaiste Wort- und Formelmarkierungen mit Wortlaut bzw. TeX,
  Seitentitel, Farbstrich und „Entfernen“; geprüft wird beim Besuch der
  Seite. Headless geprüft: Export (2 Wörter + 1 Formelzeile), Abbrechen,
  Löschen, Strg+Z, Import nach Löschen, kaputte Datei, zwei verwaiste
  Einträge nach Neuladen gelistet, einer entfernt und aus dem Speicher
  verschwunden, keine Konsolenfehler.

### P13-N — Notizbuch (begleitend zur Markierfunktion)

Eingetragen 2026-07-24 nach Nutzervorgabe (Feature-Wunsch, **nur aufgenommen,
noch nicht umgesetzt — muss noch gut ausgearbeitet werden**, s.u.). Ein
**Notizbuch** als Begleiter zur Markierfunktion (P13): Markierungen sollen
**initial in ein Notizbuch übertragen** werden können. Die Idee ist
bewusst noch roh — Ausarbeitung folgt später (Klärung mit Nutzer).

**Erste Stichpunkte (roh, wie vorgegeben):**
- **Notizbuch-Ansicht** im Skript: eine zusätzliche UI (ähnlich TOC/Kontakt
  — Vollbild oder Seitenleiste?), in der gesammelte Markierungen als
  Einträge erscheinen.
- **Übertrag aus Markierungen:** eine Markierung (Wort-Lock oder Formel-
  Lock in einer der vier Farben) kann „ins Notizbuch" übernommen werden —
  als Eintrag mit Kontext (Seiten-Verweis/Zitat, Farbe, ggf. eigener
  Freitext-Notiz dazu).
- **Persistent:** wie P13 über `localStorage`; Notizbuch = eigene Daten-
  Sektion (Markierungen bleiben Markierungen, Notizbuch bleibt Notizbuch —
  oder werden Markierungen nach Übertrag „verbraucht"? *Klärung nötig.*)
- **Eigene Notizen:** neben reinen Markierungs-Überträgen vermutlich auch
  freie Notizen (Studierende schreiben eigene Einträge ohne Markierung)?
  *Klärung nötig.*

**Offene Klärungsfragen (vor Ausarbeitung mit Nutzer klären — nicht jetzt):**
1. **Verhältnis Markierung ↔ Notizbuch:** ist das Notizbuch eine *Kopie*
   der Markierungen (Markierungen bleiben bestehen) oder ein *Ablage*-
   Ziel (Markierung wird „verschoben" / beim Übertrag entfernt)?
2. **Freitext-Notizen:** nur Überträge aus Markierungen, oder auch eigene
   Einträge ohne Markierung (reines Notizbuch)?
3. **Eintrags-Form:** was steht pro Eintrag? Wort/Formel-Text + Seiten-
   verweis + Farbe + Freitext? Springt ein Klick zurück zur Quell-Stelle?
4. **Ansicht-Ort:** eigene Toolbar-Taste „Notizbuch" (Vollbild wie TOC) oder
   Seitenleiste/Drawer? Beziehung zum bestehenden Drawer (P8)?
5. **Bearbeiten/Löschen:** Einträge nachträglich änderbar/löschbar? Sortier-
   bar (nach Farbe, Section, Datum)?
6. **Export:** Export als PDF/Text/Markdown (z. B. für Lernzettel)? Drucken
   über den bestehenden Druckpfad (print.js) — nur Notizbuch oder ganzes
   Skript + Notizbuch-Anhang?
7. **Persistenz-Menge:** Notizbuch + Markierungen zusammen in localStorage
   (~5 MB-Grenze, s. P13 Frage 5) — bei viel Text schnell voll; ggf.
   Kürzung/Export-Warnung.
8. **Skalierbarkeit:** delegierter Aufbau wie P13 (keine per-Eintrag-
   Listener); Notizbuch erst beim Öffnen aus localStorage rendern.

**Antworten (P13-N0, ab 2026-12-14; Kürzel mit N, Grundsatz wie P13-0:
mehrere gewählte Varianten werden einstellbar):**
1. **Übertrag und Kopplung: NA1 + NA3 als Schalter, NK1.**
   - NA1 jede Markierung erscheint automatisch als Eintrag; das Notizbuch ist
     die Sammelansicht aller Markierungen (gruppiert nach Abschnitt und
     Farbe). NA3 Schalter „Ins Notizbuch: alle Farben / ausgewählte Farben“,
     **Voreinstellung alle** — Farben bekommen auf Wunsch eine Bedeutung.
   - NK1 verknüpft: der Eintrag folgt der Markierung (Farbe ändern ändert
     ihn); wird die Markierung gelöscht, verschwindet der Eintrag, außer er
     trägt eine eigene Notiz — dann bleibt er mit Hinweis stehen.
   - Folge für P13-4/S2: eine Quelle der Wahrheit — die Markierung wird
     einmal gespeichert, das Notizbuch ergänzt nur Notizen.
   - Verworfen: NA2 Übertrag von Hand (NA3 leistet die Auswahl über die
     Farbe); NK2 unabhängige Kopie (läuft nach Korrekturen auseinander); NK3
     Verschieben (Markierung ginge im Text verloren).
2. **Eigene Notizen: NF1, NF2, NF3, NT1 + NT2 — alle immer aktiv.**
   - NF1 Notiz an einer Markierung; NF2 Randnotiz an einer Stelle ohne
     Markierung (Absatz, Formel, Abbildung) — im Text ein kleines Symbol am
     Rand, im Notizbuch ein Eintrag; NF3 freie Notiz ohne Ort (Lernplan,
     Frage an die Übung).
   - NT1 reiner Text, NT2 Formeln zwischen `$…$`, gesetzt mit MathJax.
   - Verworfen (vorerst): NT3 Markdown-Auszeichnung — eigene Darstellungs-
     und Druckfragen, kleiner Nutzen, später nachrüstbar.
3. **Eintrag und Sprung: NE1, NE3, NS1, NS2 immer; NE2 als Schalter.**
   - NE1 Zitat (Wortlaut bzw. Formelzeile wie im Skript gesetzt, in der
     Markierungsfarbe); NE3 Ort (Abschnittsnummer + Titel).
   - NE2 Satz um die Markierung grau dazu → Schalter „Satz um die
     Markierung zeigen“, **Voreinstellung an**.
   - NS1 Tippen springt zur Stelle (Weg der Querverweise, `scrollToAnchor`),
     die Stelle leuchtet kurz auf; NS2 Knopf „Zurück zum Notizbuch“ an
     denselben Eintrag.
   - NE4 Datum wird gespeichert (Sortierung), aber nicht angezeigt.
4. **Ort: NO1 + NO3 — beide immer aktiv.**
   - NO1 Vollbild-Ansicht wie das Inhaltsverzeichnis, Taste „Notizbuch“ in
     der Kopfleiste, mit Suchfeld (Überblick, Lernen aus dem Notizbuch).
   - NO3 Notizen zu Markierungen (NF1) und Randnotizen (NF2) als Karten in
     der rechten Marginalienspalte neben ihrer Stelle, wie `.anmerkung`;
     unter 1024 px ein Symbol im Text, Tippen öffnet die Notiz.
   - Verworfen: NO2 Gruppe in der Schiene (doppelt zu NO3, verlängert die
     Schiene, vgl. P24); NO4 eigene Seitenleiste (Umbau der Breiten-Modi,
     konkurriert mit der Marginalienspalte).
5. **Bearbeiten und Ordnen: NB1, NB2; NR1/NR2/NR3 als Umschalter; NR4, NR6.**
   - NB1 Notiz direkt im Eintrag bearbeiten (Speichern beim Verlassen);
     NB2 Eintrag löschen — aus einer Markierung löscht er die Markierung mit
     (NK1), bei reinen Notizen nur die Notiz; Rückgängig wie L5.
   - Umschalter oben in der Ansicht „Ordnen nach: Ort / Farbe / Datum“
     (NR1/NR2/NR3), **Voreinstellung Ort**, letzte Wahl gemerkt; freie
     Notizen (NF3) als eigene Gruppe ganz oben.
   - NR4 Farbfilter (Farbknöpfe), NR6 Volltextsuche in Zitaten und Notizen
     (Suchfeld aus NO1) — immer aktiv.
   - Verworfen: NB3 Handordnung freier Notizen (kollidiert mit den drei
     Ordnungen); NR5 Kapitelfilter (Ordnung nach Ort mit aufklappbaren
     Kapiteln leistet dasselbe).
6. **Export und Druck: NX1 immer, NX2 als Schalter, NX3 als Knopf.**
   - Die Sicherungsdatei aus S2 enthält die Notizen ohnehin (NK1).
   - NX1 neuer Umfang „Notizbuch“ im Druck-Menü: druckt die Ansicht in der
     aktuellen Ordnung und mit dem aktuellen Filter (PDF über „Als PDF
     sichern“).
   - NX2 Schalter „mit Notizen“ im Druck-Menü, **Voreinstellung an**:
     Randnotizen und Notizen zu Markierungen als kleine Kästen unter ihrer
     Stelle (wie `.anmerkung` im Druck, `restoreMarginalia()`).
   - NX3 Knopf „Als Markdown exportieren“ in der Notizbuch-Ansicht:
     Lernzettel mit Abschnittsüberschriften, Zitaten, Notizen, Formeln in TeX.
   - Verworfen: NX4 Notizbuch als Anhang an den Skriptdruck (NX1 leistet
     dasselbe als eigenen Druck).
7. **Speicher und Schutz vor Verlust: NP1, NP3, NP5 immer; NP4 als Schalter.**
   - NP1 Markierungen und Notizen unter **einem** `localStorage`-Schlüssel
     mit Versionsnummer (Formatänderungen migrierbar).
   - NP3 Hinweis ab 80 % Belegung mit Verweis auf den Export.
   - NP5 `navigator.storage.persist()` anfordern (Chrome/Firefox halten sich
     daran, Safari nur eingeschränkt).
   - NP4 Schalter „An Sicherung erinnern“, **Voreinstellung an**: dezenter
     Hinweis mit Export-Knopf nach 30 Tagen oder 50 neuen Einträgen seit der
     letzten Sicherung — fängt Safaris Löschung nach sieben Tagen ohne
     Besuch ab (Semesterferien).
   - Verworfen: NP2 IndexedDB (Platz reicht, `localStorage` bleibt einfacher).
8. **Skalierbarkeit: ohne Rückfrage festgelegt** (technische Vorgabe aus dem
   hard constraint der Wurzel-`CLAUDE.md`, keine Geschmacksfrage): ein
   delegierter Listener statt einem je Eintrag; die Notizbuch-Ansicht wird
   erst beim Öffnen aus dem Speicher aufgebaut; Marginalien-Karten (NO3) nur
   für die aktive Seite.

**Ansatz-Ideen (zur späteren Planung, NICHT umgesetzt):**
- **Modul:** neues ESM `src/notizbuch.js`, side-effect-importiert von
  `main.js`; nutzt dieselben `data-action`-Binder wie P13 (z. B.
  `data-action="notizbuch_open"`, `data-action="marker_to_notizbuch"`).
- **Daten:** `localStorage["skript_notizbuch"]` = `[einträge…]`, Eintrag =
  `{typ:'wort'|'formel'|'frei', text, section, farbe?, notiz?, angelegt}`.
- **Ansicht:** analog TOC (`ui.js::toc`) — Vollbild-Screen mit eigener Bar,
  Eintrags-Liste, pro Eintrag Aktionen (springen/bearbeiten/löschen).
- **Druck:** `print.js::print_page` erweitern: Option „Notizbuch drucken"
   (Klon des Notizbuch-Screens statt/zusätzlich zum Skript) — analog
   bestehendem `showAllPagesForPrint`.
- **A11y:** Notizbuch-Taste als `<button type="button" aria-label="…">`
  (wie alle Toolbar-Controls, s. CLAUDE.md); Tastatur bedienbar.

**Sub-Tasks (Aufwand Schätzung — erst nach Klärung verlässlich):**
- [x] **P13-N0 Ausarbeitung & Klärung** — **erledigt 2026-12-14**: acht Fragen
  geklärt (sieben mit dem User, Frage 8 technisch festgelegt), Ergebnis oben
  unter „Antworten (P13-N0 …)“. *(M)*
- [x] **P13-N1** `src/notizbuch.js` Grundgerüst + Vollbild-Ansicht wie TOC
  (NO1) mit Suchfeld + `data-action`-Einbindung + Taste „Notizbuch“. *(M)* —
  **erledigt 2026-12-15 (v2.3.0):** Taste „Notizbuch“ (Lucide „notebook-pen“)
  neben „Markieren“; Ansicht `#notizbuch_container` teilt Rahmen, Animation
  und Dunkelmodus mit dem TOC (Selektoren in `styles.css`/`darkmode.css`
  ergänzt, nicht kopiert), eigene Inhaltsoptik in `src/notizbuch.css`;
  `body.notizbuch-open` blendet `#header` aus; Esc/✕ schließt, Fokus zurück
  an die Taste. Inhalt beim Öffnen aus `marker_speicher.js::export_daten`
  (keine eigene Kopie, NK1): global zuerst, dann Abschnitte in
  Skript-Reihenfolge, je Abschnitt nach Entstehen; Eintrag = Zitat auf der
  Markerfarbe + Farbstrich + Zeile „Farbe · im ganzen Skript / Formel, Zeile
  n / im Text nicht mehr gefunden“; Suchfeld filtert nach Wortlaut, Zähler
  „n von m“, Leerzustand. Vorgezogen aus N2: NA1 (alle Markierungen
  erscheinen automatisch), NE3 (Ort). **Bewusst noch nicht:** Formelzeile
  gesetzt statt als TeX — das zweite Setzen einer nummerierten Formel
  verschöbe MathJax' laufende Nummern (`eq_run_index`), braucht Umbau auf
  `*`-Umgebung ohne `\label` (→ N2). Headless geprüft: Leerzustand, Esc,
  vier Einträge in zwei Gruppen in richtiger Reihenfolge, Suche, ✕, hell und
  dunkel, keine Konsolenfehler.
- [x] **P13-N2** Einträge aus Markierungen: automatisch (NA1), Farbauswahl
  (NA3), verknüpft (NK1); Eintrag mit Zitat, Ort, Satz um die Markierung
  (NE1–NE3), Sprung + Rückweg (NS1, NS2). *(M)* — **erledigt 2026-12-16
  (v2.4.0):** NE1 Formelzeile gesetzt: `notizbuch.js::formel_zeile` nimmt die
  Zeile aus dem gespeicherten TeX (Teilung an `\\` der obersten Ebene, ohne
  `\label`/`\tag`/`\nonumber`, align-Zeile in `aligned`, alignat in
  `alignedat`, equation ohne Umgebung) und setzt sie mit
  `MathJax.tex2svgPromise` als losen Knoten — ohne Nummer, also ohne Aufruf
  von `tagformat.number()`: `eq_run_index` und alle Gleichungsnummern
  bleiben unberührt (headless verglichen); ohne MathJax oder bei Satzfehler
  bleibt der TeX. NE2 Satz um ein markiertes Wort grau:
  `suche.js::satz_um` sucht ihn im Index der Volltextsuche (kennt auch nie
  besuchte Seiten), wählt das Vorkommen mit dem besten Kontext und erweitert
  bis zu den Satzgrenzen (Abkürzungen wie „z. B.“, „Abb.“ ausgenommen,
  über 110 Zeichen je Seite gekürzt); sonst der gespeicherte Kontext mit „…“.
  Inline-Formeln im markierten Text stehen als „[Formel]“. NK1 gilt durch
  die eine Quelle (N1). NS1: Eintrag ist ein Knopf; Sprung über
  `showPage` + `typeset_seite` (danach stehen die Markierungen im DOM),
  `scrollToAnchor` auf den Absatz um die Markierung (oder die Markierung,
  wenn sie sonst unter der Fenstermitte stünde), Aufleuchten als Ring in
  Teal (`.nb-ziel`, Wort und Formelzeile); globale Markierungen öffnen die
  Volltextsuche mit ihrem Wortlaut; verwaiste haben keinen Knopf. NS2:
  „Zurück zum Notizbuch“ unten links (`#nb_rueckweg`,
  `src/notizbuch_sprung.js`), öffnet das Notizbuch mit derselben Suche am
  selben Eintrag (Fokus, kurzes Aufleuchten), schließt dabei eine offene
  Suche; ✕ blendet ihn aus, Öffnen über die Taste ebenso. NA3 und NE2 als
  Abschnitt „Notizbuch“ im Einstellungs-Popover (`skript_notizbuch_farben`,
  `skript_notizbuch_satz`); „Ausgewählte Farben“ zeigt sechs Farbknöpfe,
  zunächst alle an. Dabei gefunden und vorab behoben (v2.3.2, eigener
  Commit): das Popover war schon seit P13-9 873 px hoch und bei 900 px
  Fensterhöhe unten abgeschnitten, es scrollt jetzt in sich. Headless geprüft (1400×900): drei Einträge, Formel gesetzt,
  Satz, Nummern unverändert, Sprung Wort/Formel mit Aufleuchten im Bild,
  Rückweg mit Fokus, globale Suche (80 Treffer) und zurück, Schalter nach
  Neuladen, Sprung auf eine nach dem Neuladen ungesetzte Seite, hell und
  dunkel, keine Konsolenfehler.
  - [x] **P13-N2a** *(angelegt 2026-12-16 aus P13-8c)* Befund des Users am
    iPad: eine Inline-Formel in einer markierten Wortgruppe erscheint im
    Notizbuch als „[Formel]“; der Satz fehlte dann (Rückfall auf 32 Zeichen
    Kontext, mitten im Wort beginnend). **Erledigt 2026-12-16 (v2.4.1):** der
    Index der Volltextsuche führt je Block zusätzlich die Lesefassung des
    Textmarkers (Inline-Formel = Platzhalter) samt TeX der Formeln
    (`suche.js::lesefassung`); `satz_um` sucht darin und liefert Satzteile
    und Markierung mit dem TeX ihrer Formeln. Das Notizbuch setzt sie mit
    `tex2svgPromise` (inline, ohne Nummer), auch bei Schalter „Satz“ aus;
    der Rückfall-Kontext beginnt und endet an Wortgrenzen. Headless geprüft
    („die Zahl 24 000 betrachten“, Abschnitt 0.1: Formel gesetzt auf
    Markerfläche, ganzer Satz) und P13-N2-Test erneut grün.
- [ ] **P13-N3** Notizen: an Markierungen (NF1), Randnotizen mit Symbol
  (NF2), freie Notizen (NF3); Text + Formeln `$…$` (NT1, NT2); Karten in der
  Marginalienspalte bzw. Symbol unter 1024 px (NO3). *(M)*
  Begonnen 2026-12-18, geteilt in drei Schritte:
  - [x] **P13-N3a** *(angelegt 2026-12-18)* Notizen im Notizbuch: an
    Markierungen (NF1) und frei (NF3), Text + Formeln (NT1, NT2), Speicher,
    Rückgängig, Sicherung. **Erledigt 2026-12-18 (v2.5.0):** Notizen liegen
    im Stand von `marker_speicher.js` (`notizen`, ohne Versionssprung wie
    `formeln`, NP1), also mit Rückgängig, Export, Import (zusammenführen,
    ungültige verworfen); „Alle Markierungen löschen“ lässt sie stehen.
    `setze_notiz` ist ein Rückgängig-Schritt, stellt aber keine Markierung
    neu her. Eine Notiz an einer Markierung trägt deren Id und eine
    Momentaufnahme des Zitats (NK1): radiert → Eintrag bleibt mit „Markierung
    entfernt, die Notiz bleibt“; übermalt (neue Id) → `umhaenge()` hängt sie an
    die Nachfolgerin mit gleichem Wortlaut an derselben Stelle, die Farbe
    folgt. Neues Modul `src/notiz.js`: Darstellung mit `$…$`/`$$…$$` über
    `tex2svgPromise` (ohne Nummer), `\$` als Dollar, Zeilenumbrüche bleiben;
    Bearbeiten als Textfeld, Speichern beim Verlassen, Esc/Strg+Enter
    beenden (Notizbuch bleibt offen, Fokus zurück auf die Notiz), leer =
    löschen (Grundform von NB1; Löschen mit Rückfrage bleibt in N4). Im
    Notizbuch „+ Notiz“ unter jedem Eintrag, „Neue Notiz“ oben, Gruppe
    „Freie Notizen“ ganz oben (Antwort N5); Suche auch im Notiztext;
    Einträge mit Notiz erscheinen auch in abgewählten Farben (NA3), weil die
    Notiz eigener Inhalt ist. Rückgängig/Import bei offenem Notizbuch baut die
    Ansicht neu (`markerstand` mit `detail.quelle`). Headless geprüft
    (1400×900, hell und dunkel): Notiz mit gesetzter Formel, Esc, freie Notiz
    mit Umbruch, Suche in Text und TeX, zweimal Strg+Z, Übermalen, Radieren,
    Neuladen, Export → Löschen → Import, 947 Gleichungsnummern unverändert,
    keine Konsolenfehler; `marker_harness` über 146 Seiten grün.
  - [x] **P13-N3b** *(angelegt 2026-12-18)* Karten am Rand (NO3): Notizen
    der aktiven Seite als Karten in der rechten Marginalienspalte neben ihrer
    Markierung (wie `.anmerkung`), unter 1024 px ein Symbol im Text, Tippen
    öffnet die Notiz; Bearbeiten in der Karte über `notiz.js`. **Erledigt
    2026-12-18 (v2.6.0):** neues Modul `src/notiz_rand.js`. Karten in
    `#nb_rand` unter den Anmerkungen, je auf der Höhe ihrer Markierung,
    überlappende rücken nach (8 px Abstand); Lage neu bei Seitenwechsel,
    `seitegesetzt`, `markerstand`, Fenster- und Seitengröße (ResizeObserver,
    gebündelt auf ein Bild). Die Spalte steht jetzt auch ohne Anmerkungen,
    sobald Karten da sind (`shell.js::marginalie_sichtbarkeit`). Bis 1024 px
    ein 18-px-Symbol in der Markerfarbe als Plakette auf der rechten oberen
    Ecke der Markierung (verdeckt kein Folgewort), Tippen öffnet die Karte als
    schwebendes Feld darunter (✕, Esc, Tippen daneben). Symbole und Feld
    liegen an `<body>`, nicht im Text: Lesefassung, Nummern und Suche sehen
    sie nie. Globale Markierung: Karte am ersten Vorkommen der Seite.
    Headless geprüft (1400×900 und 1000×800, hell und dunkel): zwei Karten
    ohne Überlappung, erste auf ±4 px an ihrer Markierung, auch nach
    Textgröße +1; Bearbeiten mit Esc und Fokus; Seitenwechsel hin und
    zurück; leere Notiz löscht die Karte, Strg+Z holt sie zurück; Symbole
    statt Spalte, Feld öffnet und schließt; Neuladen; keine Konsolenfehler
    außer Verbindungsabbrüchen des lokalen Servers beim Neuladen;
    `marker_harness` (146 Seiten, 947 Nummern) gleich, nur dieselben
    Serverabbrüche; P13-N3a-Test erneut grün.
  - [ ] **P13-N3c** *(angelegt 2026-12-18)* Randnotizen (NF2) an einer
    Stelle ohne Markierung (Absatz, Formel, Abbildung): Anlegen, Wiederfinden
    wie die Markierungen (Wortlaut + Kontext bzw. TeX), Symbol am Rand und
    Eintrag im Notizbuch. Wie man eine Randnotiz anlegt, mit dem User klären.
  - [ ] **P13-N3d** *(angelegt 2026-12-18, Wunsch des Users beim iPad-Test
    von v2.7.0)* Schalter „Notizen am Rand: An / Aus“ im
    Einstellungs-Abschnitt „Notizbuch“ (Voreinstellung an, gemerkt): aus
    blendet Karten und Symbole (`notiz_rand.js`) aus, die Notizen bleiben im
    Notizbuch.
  - [ ] **P13-N3e** *(angelegt 2026-12-18, Befund des Users beim iPad-Test
    von v2.7.0, Schritt 2: „im Handling umständlich“, Ursache A)* Rückgängig
    ohne Tastatur nur über Schließen → Markiermodus → Rückgängig-Pfeil →
    Öffnen. Abhilfe: eigener Rückgängig-Knopf in der Kopfleiste des
    Notizbuchs (`marker_speicher.js::rueckgaengig`, gesperrt ohne Verlauf).
  - [ ] **P13-N3f** *(angelegt 2026-12-18, derselbe Befund, Ursache C)*
    Kein sichtbares Ende beim Schreiben einer Notiz (Speichern nur durch
    Danebentippen). Abhilfe: Knopf „Fertig“ unter dem Textfeld (`notiz.js`),
    gilt für Notizbuch und Randkarten.
- [ ] **P13-N4** Bearbeiten/Löschen mit Rückgängig (NB1, NB2); Ordnen nach
  Ort/Farbe/Datum (NR1–NR3), Farbfilter (NR4), Volltextsuche (NR6). *(M)*
- [ ] **P13-N5** Persistenz (NP1, NP3, NP5, Sicherungserinnerung NP4) +
  Markdown-Export (NX3); Druck: Umfang „Notizbuch“ (NX1), Schalter „mit
  Notizen“ (NX2). *(M)*
- [ ] **P13-N6** Verifikation: DOM-Harness + Sicht (Stufe 5, Freigabe
  „JA"). *(M)*
- [x] **P13-N7** *(angelegt 2026-12-18, Wunsch des Users)* Farben eine
  Bedeutung geben: Studierende benennen die Farben selbst, z. B. Gelb =
  „Kinematik“, Rot = „noch lernen“, Grün = „nachfragen“ — oder statt dessen
  Tags an Markierungen und Notizen (Frage des Users). *(M)* — **Entschieden
  2026-12-18 nach Recherche (Vault „Farbnamen und Tags beim Markieren“):
  C — Farbnamen plus `#tags` im Notiztext.** Begründung: Markieren bleibt
  ein Tipp (benannte Marker wie Publica/Highlightwell bzw. Zotero-Plugins),
  feinere Ordnung über Tags im Notiztext wie bei Readwise, ohne eigene
  Tag-Bedienung am iPad; das Thema folgt schon aus dem Ort im Skript.
  **Erledigt 2026-12-18 (v2.7.0):** Einstellungen, Abschnitt „Markieren“,
  „Bedeutung der Farben“: je Farbe ein Textfeld (bis 30 Zeichen, leer =
  Farbname), gespeichert beim Verlassen bzw. mit Enter als Rückgängig-
  Schritt (`marker_speicher.js::setze_farbname`, Stand `namen`, also auch in
  Sicherungsdatei und Import; „Alle löschen“ lässt sie stehen). Angezeigt
  als Tooltip in Markierleiste und Farbleiste bei Auswahl (Farbname
  darunter), im Notizbuch statt des Farbnamens, im Farbwähler „Ins
  Notizbuch“ und an den Randkarten; die Notizbuch-Suche findet ihn. Tags:
  `#wort` im Notiztext (nicht in Formeln, nicht mitten im Wort wie „C#“,
  Bindestrich erlaubt) erscheint als Marke; oben links im Notizbuch alle
  Tags mit Anzahl als Filterknöpfe, Tippen filtert genau auf das Tag
  (`#klaus` trifft nicht `#klausur`), noch einmal Tippen hebt auf.
  Headless geprüft (1400×900): Namen speichern, Tooltip, Strg+Z, Anzeige im
  Notizbuch, Tag-Knöpfe und -Marken, Filter, Suche nach Farbname, Export →
  Import, Neuladen, keine Konsolenfehler; Tests von N3a und N3b erneut grün.
  Bewusst offen für N4: Farbfilter (NR4) und Ordnung nach Farbe (NR2), die
  dann die Namen zeigen.
- [ ] **P13-N8** *(angelegt 2026-12-18 aus P13-N7)* Vorgeschlagene
  Bedeutungen: ein vom Lehrenden vorgegebener Satz von Farbnamen (etwa
  Definition, Wichtig, noch lernen, nachfragen) als Voreinstellung bzw. per
  Knopf „Vorschlag übernehmen“ — wie die Tag-Sätze, die Lehrende bei
  Hypothesis vorgeben (Vault „Farbnamen und Tags beim Markieren“). Ob und
  welcher Satz, entscheidet der User. *(S)*

---

