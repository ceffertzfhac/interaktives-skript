<!-- Teil von ../BACKLOG.md (Index). Nicht umbenennen: der Index verlinkt diesen Pfad. -->
## P5 — Bekannte Fehler (Interaktivitaet / Shell)

- Status: erledigt
- Angelegt: 2026-07-22
- Begonnen: 2026-07-23
- Erledigt: 2026-12-09

- [x] **Schiene „Auf dieser Seite" zeigt beim ERSTEN Laden nur den Box-Typ.** Nach dem Neuladen steht in der linken Schiene oft nur „Wichtig", „Beispiel" … ohne Titel; nach Hin-und-Herspringen dann korrekt „Beispiel: …". **Ursache:** `main.js::init()` ruft `init_shell()` (baut die Schiene, liest `.highlight_box_title`) **vor** `init_numbering()`, das die Box-Titel erst auf „Beispiel 1.4.1: Titel" setzt. **Fix-Richtung:** `init_shell()` nach `init_numbering()` aufrufen oder nach der Nummerierung einen Schienen-Refresh ausloesen. *(S)* — *Fix (quick-wins, 2026-07-23, Commit `d0c53d1`): `init_shell()` in `init()` hinter `init_numbering()`+`label_aspekt_figuren()` verschoben; `paginate()` bleibt vorher (Seitenregister). Zwischenschritte (figure panels/footnotes/aspekt) brauchen die Schiene nicht.*
- [x] **Eine Formel im Fliesstext fehlte dauerhaft — rohes `<` in Inline-Mathe.**
  **Gefunden und behoben 2026-09-14 (v1.49.5)** beim Verifikationslauf P21-3.
  In 2.2.7 stand `\(r_B<r_A\)`. Der HTML-Parser liest `<r_A\)` als
  Tag-Anfang: im Browser endete der Absatz nach „… im Abstand \(r_B", die
  Formel blieb roher Quelltext und der Rest des Satzes verschwand im
  Pseudo-Element. **Gleiches Symptom wie beim Eintrag darunter, andere
  Ursache** — hier deterministisch, nicht sporadisch, und nicht von MathJax
  abhaengig.
  **Warum es so lange unentdeckt blieb:** der Browser repariert stillschweigend,
  die Seite sieht „nur etwas kurz" aus. Aufgefallen ist es erst, weil der
  lite-Parser von MathJax beim Einlesen des Fragments abbricht (Stufe 2 des
  Verifikations-Skills) und `jsdom` drei unmoegliche Attributnamen meldete.
  **Regel daraus:** `<` in Inline-Mathe immer als `&lt;`; ein `<` bricht nur,
  wenn direkt ein Buchstabe folgt, also sind `\(k<0\)` & Co. heute harmlos und
  morgen eine Falle. Alle sieben Fundstellen sind umgestellt.
  **Gegenmessung** (`scratchpad/rohtex.mjs`, im Commit beschrieben): ueber alle
  137 Seiten 0 Stellen mit rohem TeX im Text, 0 verdaechtige Attributnamen
  (vorher 3).
- [x] **Abb. 1.8 und 1.9: die Achsen hatten keine Pfeilspitzen.**
  **Nutzerbefund 2026-09-14, behoben am selben Tag (v1.50.2).** Betroffen waren
  nicht nur die Diagramm-Achsen: in Abb. 1.9 fehlten sie auch am
  Koordinatensystem der Szene. Alle Figuren des `kreisbewegung`-Motors zeigen Pfeile an Zeit- und
  Werteachse, die beiden anderen nicht.
  **Ursache — derselbe Port-Fehler in zwei Motoren:** die Marker-Referenz im
  Motor traegt den Instanz-Prefix nicht mit, den die Aspekt-Figur den IDs gibt.
  Die Referenz zeigt damit ins Leere, und SVG zeichnet stillschweigend nichts.
  - `federpendel/render.js` (2×): `url(#graph-arrowhead)` — die Figur definiert
    `<marker id="kb_graph-arrowhead">`, aus dem beim Bau `fp<n>_graph-arrowhead`
    wird.
  - `schraeger_wurf/render.js` (3×): `url(#arrowhead)` — die Figur definiert
    `sw_arrow-vel` / `sw_arrow-acc` / `sw_arrow-coord`; ein Marker fuer die
    Diagramm-Achsen fehlt dort ganz und muss ergaenzt werden.
  - Richtig macht es `kreisbewegung/render.js`:
    `url(#${store.idPrefix}graph-arrowhead)`.
  **Das ist derselbe Fehler, der bei P16-3 fuer die SZENEN-Pfeile behoben wurde**
  („sonst zeigen die Achsenpfeile jeder zweiten Figur ins Leere") — nur fuer die
  DIAGRAMM-Achsen und in zwei weiteren Motoren nachgeblieben.
  **Umgesetzt:** beide Motoren referenzieren jetzt über `store.idPrefix`; im
  `schraeger_wurf`-Skelett ist ein eigener `sw_graph-arrowhead` ergänzt (die Sim
  nahm für Szene und Diagramm denselben Marker, den die Figur gar nicht kennt)
  plus die CSS-Füllung. Geprüft: `figur_smoke` beide Figuren fehlerfrei,
  Screenshots beider Figuren gesichtet — Spitzen an Zeit- und Werteachse, in
  1.9 auch an den Szenen-Achsen.
  **Gegenprobe über alle Motoren:**
  `grep -rn "url(#" src/figures/*/render.js | grep -v idPrefix` findet nur noch
  Kommentare. Die Prüfung gehört in die Checkliste jedes künftigen Ports.

- [x] **Formeln im Fliesstext fehlen sporadisch, Formeln in Boxen sind da.**
  **Erledigt 2026-10-14 — Ursache beseitigt (v1.38.3/1.39.0), unter Last
  gegengemessen, s. „Abschluss" am Ende des Eintrags.**
  Beobachtet 2026-08-28 vom Nutzer (VS-Code-Live-Server, Port 5500,
  `#p-1-1-7`): im Fliesstext keine Formeln, in den Boxen schon. Beim naechsten
  Laden **von selbst wieder korrekt** — also sporadisch, nicht reproduziert.

  **Statisch ausgeschlossen** (geprueft 2026-08-28): LaTeX-Umgebungen in allen
  Fragmenten balanciert (Kap. 1.1: 180× `\begin` / 180× `\end`, pro Typ
  gleich), Inline-Delimiter `\(`/`\)` in allen Kapiteln balanciert, kein CSS
  blendet `mjx-container` aus, Init-Reihenfolge korrekt
  (`typesetAfterLoad()` laeuft zuletzt und setzt per `typesetPromise()` das
  ganze Dokument, nicht einzelne Bereiche).

  **Verdacht:** Wettlauf zwischen dem `async` vom CDN geladenen MathJax und den
  zur Laufzeit per `fetch` injizierten Kapiteln. Kandidat ist
  `core.js::typeset_alles()`: es setzt erst `document.state(0)` (macht **alle**
  gerenderte Mathematik wieder zu Quelltext) und rendert dann per
  `typesetPromise()` neu. Wird dieser Lauf unterbrochen oder ueberholt
  (zweiter, ueberlappender Aufruf), bleibt Mathematik als Quelltext stehen —
  waehrend `main.js::fill_physik_panels()` seine Boxen *separat* mit
  `typesetPromise(jobs)` setzt und darum trotzdem gerendert aussieht. Das
  erklaert genau die beobachtete Aufteilung Boxen-ja/Prosa-nein.

  **Nicht als „nur beim Arbeiten" abhaken:** solche Rennen entscheidet die
  Netzwerklatenz, und die schwankt in der Produktivversion (GitHub Pages +
  jsdelivr) staerker als auf localhost. Live Server ist hier nicht der
  ausschlaggebende Unterschied.

  **Neuer Beleg (2026-08-28, headless Chromium):** beim Bauen von P16-3/P16-4
  trat in etwa jedem fuenften Seitenaufruf genau EIN Konsolenfehler auf —
  `TypeError: Cannot read properties of null (reading 'replaceChild')`, ohne
  Bezug zu einer Aspekt-Figur (er tritt auch ohne Interaktion auf, und die
  Figuren bauen sich vollstaendig). `replaceChild` steht in keinem Projekt-
  Modul (`grep` ueber `src/`), kommt also aus MathJax selbst: es ersetzt beim
  Typesetten den Quelltext-Knoten durch den gerenderten — laeuft dabei ein
  zweiter, ueberlappender Durchgang, ist der Elternknoten schon weg. Das ist
  genau der oben vermutete Wettlauf, jetzt mit Fehlermeldung. Reproduktion:
  Seite mehrfach mit `waitUntil:'networkidle'` laden und `page.on('pageerror')`
  mitschreiben.

  **Beim naechsten Auftreten in der Konsole ausfuehren** (trennt die
  Hypothesen in einem Schritt — gerendert vs. Quelltext vs. MathJax-Zustand):
  ```js
  console.log('mjx:', document.querySelectorAll('mjx-container').length,
              'roh:', (document.body.innerHTML.match(/\\begin\{equation\}/g)||[]).length,
              'state:', window.MathJax?.startup?.document?.state?.(),
              'MathJax:', !!window.MathJax);
  ```
  `mjx: 0` + `roh: >0` = nicht getypesetzt (Rennen bestaetigt); `mjx: >0` =
  gerendert, aber unsichtbar (dann CSS/Layout). *(M — erst mit Messwert)*

  **Was jetzt anders ist (2026-08-31, aus BACKLOG P22-3):** beim Messen der
  Ladezeit fiel auf, dass MathJax beim Start **von sich aus** das gesamte
  Dokument setzte — die Konfiguration in `index.html` hatte kein
  `startup: { typeset: false }`. Dieser Auto-Lauf ist genau der zweite,
  überlappende Durchgang, den die Analyse oben vermutet hatte: er startet,
  während `chapters.js::typesetAfterLoad()` seinen eigenen Lauf mit
  `document.state(0)` führt, und beide greifen auf dieselben Knoten zu — daher
  der MathJax-interne `replaceChild`-Fehler. Der Auto-Lauf ist mit v1.38.3
  abgeschaltet (P22-3a), und mit v1.39.0 entfällt zusätzlich der zweite
  Durchgang der Nummerierung (P22-3b); beim Start läuft jetzt **genau ein**
  Typeset. In den Messläufen danach: kein Konsolenfehler, 4925 von 4925
  Formeln gesetzt, keine rohe LaTeX-Quelle mehr im gerenderten DOM (die drei
  verbliebenen `\begin{equation}` stehen in HTML-Kommentaren).

  **Warum trotzdem nicht abgehakt:** der Fehler war sporadisch (rund jeder
  fünfte Aufruf), ein fehlerfreier Messlauf beweist also wenig. Abhaken erst,
  wenn er über längere Zeit an der veröffentlichten Fassung nicht mehr
  auftritt — der Messbefehl oben bleibt dafuer stehen. Sollte er wieder
  auftreten, ist die nächste Verdächtige `main.js::fill_physik_panels()`:
  sie setzt ihre Boxen weiterhin mit einem **eigenen** `typesetPromise(jobs)`,
  allerdings erst in der `.then()`-Kette hinter `reload_mathjax` — also
  nachgelagert, nicht überlappend.

  **Abschluss (2026-10-14, v1.57.18): Belastungstest statt Abwarten.**
  Neues Werkzeug `formel_stress.mjs` (Stufe 4e im Verifikations-Skill). Es
  wiederholt den unguenstigsten Ablauf: jsdelivr kuenstlich um 0–3 s
  verzoegert, Start auf zufaelliger Seite, 40 Seitenwechsel im Abstand
  0–60 ms — einmal **waehrend** MathJax laedt, einmal **danach**, sodass sich
  die `typeset_seite`-Laeufe ueberlappen und um `eq_run_index` konkurrieren.
  Geprueft gegen eine langsame Referenz (137 Seiten, 947 Nummern): sichtbare
  Seite ohne rohen TeX, gesetzte Seiten ohne rohen TeX, **identische
  Gleichungsnummern**, keine Konsolenmeldung.
  *Ergebnis: 49 Laeufe (25 waehrend, 24 nach dem Laden), ~1700 Seitenwechsel,
  0 Befunde, 0 Meldungen.* Bei der frueheren Rate (rund jeder fuenfte Aufruf)
  waere die Chance, 49-mal in Folge nichts zu sehen, ≈ 2·10⁻⁵.
  Warum die Ueberlappung harmlos ist: sind die MathJax-Komponenten geladen,
  laeuft `typesetPromise([el])` synchron am Stueck durch, ein zweiter Lauf
  kann sich nicht dazwischenschieben. **Theoretischer Restfall:** eine
  TeX-Erweiterung, die erst beim ersten Gebrauch per `autoload` nachgeladen
  wird, macht den Lauf asynchron (MathJax-„retry") — dann koennte ein
  Seitenwechsel genau in dieser Luecke den Laufindex verschieben. Nicht
  beobachtet; faellt es je auf, ist die Abhilfe, die Laeufe zu verketten
  (`MathJax.startup.promise = MathJax.startup.promise.then(...)`, wie in der
  MathJax-Doku empfohlen). Messfalle beim Bau: wer misst, bevor die
  Ladeblende faellt, findet „rohen TeX auf der sichtbaren Seite", den niemand
  sieht — die ersten Testlaeufe zeigten genau diesen Scheinbefund.

- [x] **Sprungmarken landen nicht am Ziel.** Gemeldet vom Nutzer 2026-08-31:
  *„1.2.5 Kraeftezerlegung 2 springt zu tief"* und *„auch spruenge ueber
  marken im text funktionieren nicht zuverlaessig … siehe Abbildung 1.5 bis
  Abbildung 1.7"*. **Drei getrennte Ursachen**, alle gemessen:
  1. `main.js` zentrierte das Ziel (`scrollIntoView({block:'center'})`) und zog
     danach blind 70 px ab. Ein Ziel, das hoeher ist als das Fenster, verliert
     beim Zentrieren seinen ANFANG nach oben — Oberkante von „Kraeftezerlegung
     2" 262 px **oberhalb** der Kopfleiste, waehrend 1.2.4 auf derselben Seite
     134 px darunter lag.
  2. Verweise auf `.nur-druck`-Abbildungen (der Druck-Fallback einer
     interaktiven Figur) zielten auf ein `display:none`-Element; dessen
     `getBoundingClientRect()` ist ein Null-Rechteck, der Sprung landete am
     Seitenanfang. Betraf die Abbildungen 1.5–1.7.
  3. Die Kapitelbilder tragen `loading="lazy"` (P22-1) und sind im Moment des
     Sprungs 0 px hoch. Wachsen sie OBERHALB des Ziels nach, rutscht das Ziel
     weg — bei Abb. 1.12 um 1547 px, der Sprung landete 375 px zu tief.
  *Fix (2026-09-01, v1.44.3, Commit `8fb5c01`):* `ui.js::scrollToAnchor` setzt
  die Oberkante mit der **tatsaechlichen** Kopfhoehe dicht unter die Leiste
  (`ANKER_LUFT = 12`) und **fasst nach**, solange die Bilder das Layout noch
  verschieben — getrieben von deren `load`-Ereignis (Erfassungsphase, Fenster
  2,5 s), nicht von einem festen Zeitpunkt. Abgebrochen wird an den
  **Eingabe**-Ereignissen (`wheel`/`touchstart`/`keydown`/`mousedown`), nicht
  an einer veraenderten Scroll-Position: das Nachwachsen verschiebt die
  Position selbst (Chrome verankert den Scroll), was der erste Anlauf als
  „Nutzer scrollt" missdeutete und deshalb zu frueh aufgab. `main.js` lenkt
  Verweise auf unsichtbare Abbildungen ueber `data-figref` auf die interaktive
  Figur um, die sie ersetzt. *Gegenmessung (`sprung_ziele.mjs`, Stufe 4c im
  Verifikations-Skill, alle 137 Seiten): 364 Schienen-Spruenge + 50
  Querverweise, **0** danebengegangen (Ziel 0–40 px unter der Kopfleiste),
  18 Verweise auf versteckte Abbildungen korrekt umgelenkt, 0
  Konsolenfehler. Dieselbe Messung auf dem Stand davor (33a9083): −232 px
  bei „1.2.5 Kraeftezerlegung 2", +911 px bei Abb. 1.12.*
  *Nachgemessen 2026-09-03 auf v1.48.0 (Design-Angleichung): **425** Spruenge
  statt 414, **0** danebengegangen. Die Zahl ist gestiegen, weil
  `.rechenbeispiel` als eigener Kastentyp 28 zusaetzliche Schienen-Eintraege
  erzeugt (im DOM doppelt, s. u.). Die Zahlen oben bleiben als Protokoll der
  Messung vom 2026-09-01 stehen — wer heute nachmisst, bekommt 425.*
- [x] **Schienen-Eintrag ist nur ein Wortfragment.** Der Kurztitel (P24)
  trennte an der oeffnenden Klammer — in deutscher Prosa steht die mitten im
  Satz, und Inline-Mathematik ist im Quelltext selbst eine Klammer. Aus
  „Die \(x\)-Komponente …" wurde der Eintrag „Die". *Fix (2026-09-01,
  v1.44.4, Commit `e58e358`):* Inline-Mathematik wird vor dem Trennen entpackt,
  getrennt wird an Doppelpunkt/Semikolon/Komma/Satzende, ein Bruchstueck unter
  12 Zeichen wird verworfen, harte Grenze 60 statt 90 Zeichen. *Gegenmessung:
  182 Eintraege auf 74 Seiten (im DOM 364 — die Schiene wird zweimal
  gerendert, Desktop-Spalte und Tablet-Schublade), 0 mit rohem LaTeX, 0 ueber zwei Zeilen, 0 ohne
  Piktogramm; laengster Eintrag 84 statt 101 Zeichen.*
- [x] **Formeln wirken groesser als der Fliesstext.** Gemeldet vom Nutzer
  2026-09-01 (*„formeln und zahlen, die in der formelumgebung stehen[,] sind
  scheinbar groesser als fliesstextbuchstaben und zahlen"*, Modus normal,
  Stufe 2/5). **Nachgemessen und bestaetigt** (16 px Fliesstext, Median ueber
  alle Glyphen von p-1-4-2): Ziffer „1" 11,46 px in der Formel gegen 10,50 px
  im Text (+9 %), Versalhoehe +12 %, x-Hoehe +4 %. **Ursache:** MathJax
  bemisst sein SVG in `ex` und trifft damit die x-Hoehe der Fliesstextschrift
  *genau* — aber die TeX-Schrift baut ueber der x-Hoehe hoeher als Source
  Serif 4. *Fix (2026-09-01, v1.44.5, Commit `a4f4b29`):* `svg: { scale: 0.92 }`
  in der MathJax-Konfiguration, gewaehlt so, dass die **Ziffern** zur Deckung
  kommen (aufrecht in beiden Welten, darum der auffaelligste Vergleich).
  Danach: Ziffer +0,4 %, Versal +3 %, x-Hoehe −0,5 %. `formel_ueberstand.mjs`
  ueber alle 137 Seiten in allen drei Breiten-Modi: 0 Uebersteher.


---
- [x] **Lupe vor dem Seiten-Typeset geöffnet → Overlay bleibt dauerhaft rohes
  LaTeX.** Gefunden 2026-10-20 bei der Sichtprüfung von Abb. 1.71 (ebenso
  Abb. 1.24, also motorunabhängig): Lupe im selben Takt wie der Seitenwechsel
  geklickt → Bedienung, Analyse und Unterschrift im Overlay zeigen `\(t\)`,
  auch 13 s später noch (0 `mjx-container`). 50 ms nach dem Seitenwechsel
  geklickt ist alles gesetzt — von Hand kaum auslösbar, denkbar bei langsamem
  Gerät oder MathJax-Erstladen. **Fix-Richtung:** beim Öffnen der Lupe das
  Overlay typesetten, falls es noch `\(` ohne `mjx-container` enthält (bzw.
  nach dem Seiten-Typeset nachziehen). Das Screenshot-Werkzeug
  `figur_screenshot.mjs` öffnet die Lupe seitdem erst nach dem Satz. *(S)*
  — *Fix 2026-10-20 (v1.63.1): Ursache war, dass `openOverlay()` die Figur aus
  der `.chapter-page` heraushängt und `core.js::typeset_seite(el)` nur die
  Seite setzt. Die Lupe merkt sich jetzt die Herkunftsseite
  (`data-aus-seite`), `typeset_seite` nimmt solche Overlay-Figuren mit.
  Gemessen: Lupe im selben Takt wie der Seitenwechsel → 29/29 Formeln gesetzt
  (vorher 0), Gleichungsnummern der Seite identisch zum Normalfall
  (1.5.65 ff.), keine Konsolenfehler.*
- [x] **P5-9 Formelverweis auf eine noch nicht gesetzte Seite springt nicht.**
  *Gefunden 2026-12-05 bei P12-G4.* Der Text „(1.1.58)“ steht richtig da
  (`numbering.js::resolve_eq_refs` liest `window.eq_labels`), das Ziel
  `#eq-<label>` legt MathJax aber erst beim Setzen der Zielseite an
  (seitenweises Setzen, P22-3c). Der Klick-Handler in `main.js` (Anker-Handler
  am Dateiende) findet weder Element noch `data-page-id` und bricht ab; der
  Browser setzt nur den Hash. Gemessen: 19 der 103 Formelverweise zeigen auf
  eine andere Seite, im frischen Fenster ohne Wirkung — z. B. (1.1.58) aus
  p-1-1-12, (1.5.18) aus p-1-5-4, (3.1.8) aus p-3-1-5. Funktioniert nur,
  wenn die Zielseite in der Sitzung schon offen war. **Fix-Richtung:** im
  Handler bei `#eq-…` ohne Element die Zielseite aus der Quelle bestimmen
  (ungesetzte Seiten tragen noch `\label{…}` im Text, oder eine Label→Seite-
  Tabelle beim Zählen in `renumber_equations()` ablegen), `showPage()`, nach
  `typeset_seite` scrollen. Prüfen: alle 19 im frischen Fenster. *(S)*
  *Fix 2026-12-05 (v1.68.6):* `numbering.js` legt je Label die Seite ab
  (`eq_labels[…].seite`), `core.js::typeset_seite` liefert bei laufendem
  Satz dessen Promise (`el._satz`), der Anker-Handler in `main.js`
  wechselt bei `#eq-…` ohne Element zur Zielseite und springt nach dem Satz.
  Gemessen, jeder Verweis im frischen Fenster: 19/19 auf der Zielseite bei
  der Formel (18 mit 12 px unter der Kopfleiste, (1.5.18) am Dokumentende so
  weit wie möglich: `scrollY` = Maximum); keine JS-Fehler. Regression:
  947 Gleichungsnummern, 0 roher TeX, Stufe 4e grün.

- [x] **P5-10 Veröffentlichte Fassung hängt auf v1.57.18 — Pages-Lauf vom
  05.12. gescheitert.** *Gefunden 2026-12-09*, als der User meldete, die
  Animation zur Rollbewegung „startet gar nicht“. Lokal startet sie in
  Chrome und WebKit in allen Varianten (Klick, Direktstart mit verzögertem
  MathJax, Lupe, Neustart nach Auto-Stopp). Die Live-Seite
  `https://ceffertzfhac.github.io/interaktives-skript/` zeigt aber
  `v1.57.18` (Lauf vom 08.10.): Abb. 1.24/1.25/1.71/1.72, Stoß, Anhang A,
  Vorwort, Index und alles danach fehlen dort. Ursache: der Workflow
  `GitHub Pages` zum Push `74e9c58` (Run 47504665244) scheiterte im Schritt
  `deploy-pages@v4` mit „No artifacts named "github-pages" were found“;
  danach lief keiner mehr (die späteren Pushes änderten nichts unter
  `InteraktivesSkript_WIP/`). Seitdem merkt es niemand, weil nach einem Push
  niemand den Lauf prüft. **Fix-Richtung:** Lauf neu starten (`gh run rerun`);
  scheitert er wieder, die Actions auf aktuelle Hauptversionen heben
  (`upload-pages-artifact`, `deploy-pages`, `checkout` – Warnung Node 20).
  Danach die Live-Version gegen `#header_version` prüfen und die Prüfung in
  den Push-Ablauf aufnehmen. *(S)*
  *Behoben 2026-12-09:* nach Freigabe 13 Commits bis `8f05a21` gepusht; der
  Pages-Lauf 48312195396 lief durch (20 s), also war es eine einmalige
  Störung, die Actions blieben unverändert. Live geprüft: `#header_version`
  = v1.68.6; Abb. 1.71 und 1.72 starten per Mausklick in Chrome und WebKit
  (1600 und 1280 px breit), t nach 0,6 s ≈ 0,6 s, keine JS-Fehler. Die
  Prüfung des Pages-Laufs nach jedem Push ist noch nicht im Push-Ablauf
  verankert (Vorschlag fürs Review).
