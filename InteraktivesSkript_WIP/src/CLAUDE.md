# Code (`src/`)

Gilt zusätzlich zu `InteraktivesSkript_WIP/CLAUDE.md` und der Wurzel-`CLAUDE.md`.
Figuren haben eigene Regeln: `src/figures/CLAUDE.md`. Nummerierung, Querverweise
und Formelsatz gehören zur Kapitel-Autorenschaft: `../chapters/CLAUDE.md`.

Architektur: ESM-Module + Kapitel-App-Shell + Figuren-Fabrik.

## Module layout

WIP ships as native ESM (no build step, no bundler). `index.html` loads
`<script type="module" src="src/main.js">`; modules are deferred, so `main.js`
calls `init()` at the end of the module (no `<body onload>`). MathJax stays a
classic CDN `<script>` tag and qrjs2 a classic local one
(`src/vendor/qrjs2.min.js`) → globals `window.MathJax` / `window.QRCode`.

```
main.js        entry: init() (async), central data-action binder, afterprint/hashchange listeners
chapters.js    loadChapters() — fetches chapters/ch_NN_*.html at runtime, injects +
               flattens each into its <div data-chapter> placeholder in #paper so the
               fragment nodes become direct #paper children (paginate() unmodified);
               typesetAfterLoad() re-typesets injected formulas via MathJax.startup.promise
               gate (mirrors numbering.js) -> reload_mathjax (imports core only);
               captureEqLatex() sammelt vor dem Typeset window.eq_latex aus jeder
               \label-tragenden Gleichung (Quelle der dynamischen .physik-list)
core.js        state (interaktiv, darkmode_on, linspace, speed_factor), ge/show/hide,
               generate_highlight_boxes, safari_bug, degree_to_fraction, make_static,
               test, reload_mathjax, toggle_darkmode, reset, set_width_mode, update_all,
               metrics_for_level/apply_text_size, toggle_settings/close_settings,
               set_palette/init_palette
transform.js   to2d, transform_line, transform_polyline, ga  (imports ge from core)
pages.js       paginate() — groups #paper into one-subsection-per-page .chapter-page
               units (h2 = chapter intro, h3 = subsection); showPage/getPages/next/prev;
               showAllPagesForPrint/restorePagination for the print flow
shell.js       chapter app bar (breadcrumb/progress/hamburger), left rail (on-page
               landmarks + chapter mini-nav), right marginalia (reparents .anmerkung
               boxes of the active page), tablet drawer; reacts to pages.js's
               "pagechange" CustomEvent (no import of pages.js internals beyond its API)
ui.js          toc (full-screen accordion + search filter, built from pages.js's page
               registry), generate_toc, toc_filter, kontakt, scrollToAnchor/offsetAnchor
               (Sprungziel dicht unter die klebende Kopfleiste, mit Nachfassen, solange
               die lazy geladenen Bilder das Layout noch verschieben),
               toggle_body_scroll, zoom, close_zoom, pause
numbering.js   init_numbering() — Box-, Abbildungs- und Bildnummerierung auf Basis der
               Seitenregistratur von pages.js; renumber_equations(). Die v0.13-Zähler-
               Scopes sind NICHT einheitlich — die Regeln stehen in ../chapters/CLAUDE.md,
               die ausführliche Herleitung im Kopfkommentar von numbering.js selbst
print.js       init_print, check_print, print_page, create_qr, from_qr, findGetParameter
center.js      Auto-Zentrierung des Papierbereichs (#content) im Fenster. (A) Fenster
               breiter als das Papier: nichts zu tun (CSS margin:auto; der Rail-Offset
               von #paper wurde bewusst NICHT ausgeglichen — das hätte eine dauerhafte
               leere rechte Rinne erzeugt). (B) Fenster schmaler → horizontaler Überlauf:
               initiale Scroll-Lage mittig (window.scrollX = Überlauf/2); sobald der
               NUTZER horizontal scrollt, ist die Auto-Zentrierung für die Sitzung aus.
               Ein Breiten-Modus-Wechsel ist ein expliziter Layout-Wechsel (kein "aktives
               Scrollen") und setzt die Aussetzung zurück. Kein Import — Rückführung aus
               set_width_mode läuft zyklusfrei über window.center_recenter.
suche.js       Volltextsuche: init_suche() indiziert nach der Nummerierung und VOR
               dem ersten MathJax-Lauf die Textbloecke aller Seiten (Inline-TeX zu
               Text vereinfacht); zeige_volltext() haengt die Treffer an das
               Suchfeld des Inhaltsverzeichnisses (ui.js::toc_filter). Oeffnen per
               Lupe/Strg+K/„/" in ui.js::suche_oeffnen; Markierung an der Fundstelle
               ueber die CSS Custom Highlight API (kein DOM-Eingriff)
               satz_um() liefert dem Notizbuch den Satz um eine Markierung aus dem Index
stichworte.js  init_stichwortverzeichnis() — baut nach paginate() das Register
               (ch_Z_stichwortverzeichnis.html) aus allen [data-stichwort] der
               Kapitel (\point/\mar der Quelle, gesetzt von stichworte.py);
               Links sind #sw-<n>, gesprungen wird ueber den Anker-Handler in main.js
footnotes.js   Fußnoten als aufklappbare Info-Marker: aus <span class="fussnote"> im
               Fließtext (v0.13-\footnote-Stellen) wird ein kleines (i), das den Text
               unter dem Absatz aufklappt. Umwandlung im JS statt im Kapitel-Markup,
               damit sie für jedes künftige Kapitel automatisch gilt (O(1)). Reihenfolge
               in main.js: nach loadChapters()/paginate(), damit die Absätze stehen.
marker.js      Textmarker (BACKLOG P13): FARBEN (einzige Liste), Markiermodus
               (<html data-markier="<farbe>|radierer">, Esc beendet), Markierleiste an
               <body> unten mittig (Farben, Radierer, Rückgängig; ein Tab-Halt,
               Pfeiltasten); Farbwerte und Leistenoptik in marker.css; Einstellungen
               Reichweite und Farbleiste bei Auswahl; eigene Farbnamen (P13-N7,
               farbname()/setze_farbnamen, gespeichert im Stand als `namen`)
marker_wort.js Wort-Lock (P13-2): Ziehen/Tippen im Modus färbt Wörter und Inline-
               Formeln (<mark class="marker" data-mid> um je EINEN Knoten), lokal
               oder global; nur auf gesetzten Seiten; meldet "markerchange"
marker_formel.js Formel-Lock (P13-3): Tippen/Ziehen in abgesetzten Formeln hinterlegt
               Zeilen (<rect class="marker_zeile"> als erstes Kind der Zeile im
               MathJax-SVG); Wiederfinden über TeX-Quelltext + Vorkommen + Zeile;
               F2 färbt <a data-ref-eq> per Attribut; vor marker_wort registrieren
marker_speicher.js Speicherung (P13-4): ein localStorage-Schlüssel mit Version;
               lokale Stellen über Wortlaut + Kontext der „Lesefassung“, verwaiste
               bleiben; Herstellen je Seite beim Event "seitegesetzt" (core.js);
               Rückgängig (Verlauf der Stände, Strg/Cmd+Z) stellt daraus neu her;
               eingelesen wird NACH dem Zeichnen und nur für detail.seiten von
               "markerchange"; "markervorher" (marker_wort.js::vorher) liest eine
               offene Änderung ein, bevor die nächste ins DOM kommt (P13-8d);
               im Druck-Tab nur Herstellen im Klon beim Event "allesgesetzt" (core.js)
marker_auswahl.js schwebende Farbleiste an einer Textauswahl außerhalb des Modus
               (B2, Einstellung) und Enter markiert eine Auswahl im Modus
marker_einstellungen.js Abschnitt „Markieren“ im Popover: Export/Import (JSON,
               zusammenführen), Alle löschen mit Rückfrage, verwaiste Markierungen;
               Daten in marker_speicher.js, Aktualisierung über Event "markerstand"
notizbuch.js   Notizbuch (P13-N): Vollbild-Ansicht wie das TOC (Rahmen geteilt, Inhalt
               in notizbuch.css), Taste „Notizbuch“, Suchfeld; baut beim Öffnen aus
               marker_speicher.js::export_daten (keine eigene Kopie der Markierungen);
               Formelzeilen per MathJax.tex2svgPromise OHNE Nummer (eq_run_index bleibt
               unberührt), Satz um ein Wort aus suche.js::satz_um; Schalter „Ins
               Notizbuch“/„Satz um die Markierung“ im Popover-Abschnitt „Notizbuch“
notiz.js       eine Notiz zeigen (Text, Formeln $…$/$$…$$ per tex2svgPromise, ohne
               Nummer) und bearbeiten (Textfeld, Speichern beim Verlassen, leer =
               löschen), #tags im Text (tags_von, nicht in Formeln); kennt keine Ansicht. Notizen liegen im Stand von
               marker_speicher.js (`notizen`, setze_notiz = ein Rückgängig-Schritt,
               umhaenge() beim Übermalen); Notizbuch baut nur bei markerstand
               detail.quelle "stand" neu
notiz_rand.js  Notizkarten der aktiven Seite in #nb_rand (Marginalienspalte, auf
               Höhe der Markierung, nachrückend); bis 1024 px Symbole in #nb_symbole an
               <body> + schwebendes Feld #nb_rand_pop — nie im Skript-DOM (Lesefassung,
               Nummern, Suche unberührt); Spalte sichtbar über shell.js::marginalie_sichtbarkeit
notizbuch_sprung.js Sprung aus dem Notizbuch zur Markierung (showPage + typeset_seite +
               scrollToAnchor, Aufleuchten .nb-ziel), globale Markierung → Volltextsuche;
               Rückweg-Taste #nb_rueckweg; importiert notizbuch.js nicht (zyklenfrei)
figures/       s. figures/CLAUDE.md
styles.css     Stile; darkmode.css wird geladen, aber `disabled`, und zur Laufzeit
darkmode.css   umgeschaltet (toggle_darkmode über den <link id="darkmode_stylesheet">)
vendor/        qrjs2.min.js — lokal vendort, s. vendor/README.md
assets/        SVG/PNG-Icons, die in die Highlight-Boxen injiziert werden
```

## Dependency graph

Acyclic: `core` ← `transform` ← `factory`; `core` ← `pages` ← `ui`,`shell`,`numbering`;
`chapters` ← `core` (only `reload_mathjax`); `core`,`ui`,`pages`,`shell` ← `print`;
everything ← `main`.

Was ihn zyklenfrei hält:

- `update_all` (core) dispatcht über `window.updateN` statt Figurenmodule zu
  importieren — die Figurenmodule werden von `main.js` per Side-Effect-Import
  geladen, damit ihre `window`-Registrierung vor `init()` läuft.
- `shell.js` importiert nie `ui.js`/`print.js`; Seitenwechsel laufen über ein
  `pagechange`-`CustomEvent` auf `document` statt über einen direkten Import,
  damit `print.js` von `pages.js` **und** `shell.js` abhängen darf.
- `numbering.js` importiert nie `core.js::reload_mathjax()`, sondern legt
  `window.renumber_equations` ab (`core.js` greift zur Laufzeit darauf zu) —
  das vermeidet den Zyklus `core`→`numbering`→`pages`→`core`.
- `center.js` importiert gar nichts und wird über `window.center_recenter`
  zurückgerufen.

## Central event binding (data-action)

Es gibt **keine** inline-`oninput`/`onclick`-Handler. `index.html` markiert
Elemente mit `data-action` (+ `data-fig`, optional `data-arg`,
`data-event="change"` für `<select>`/Radio). `main.js` hängt je einen
delegierten Listener für `click`/`input`/`change` an und dispatcht auf die
Funktion oder auf `fig_call(prefix, fig, arg)` → `window[prefix+fig]`.
`make_static()` injiziert `data-action="zoom"`, damit der delegierte Binder auch
die Zoom-Buttons im statischen Modus abdeckt. `data-action="goto_page"` +
`data-arg="<page-id>"` (Schiene, TOC-Akkordeon und Ad-hoc-Querverweise im
Fließtext) navigiert über `shell.js::goto_page` → `pages.js::showPage`.

## Chapter pagination (one subsection per page)

Kapitel-Prosa liegt je Kapitel in `chapters/ch_NN_*.html` und wird von
`chapters.js::loadChapters()` vor `paginate()` nach `#paper` geladen und
eingeebnet. `pages.js::paginate()` gruppiert das DOM von `#paper` zur Laufzeit in
`.chapter-page`-Einheiten, eine je `.inhaltsverzeichnis`-Überschrift (h2 =
Kapiteleinstieg, h3 = Unterabschnitt) samt zugehörigem `<section>`, und zeigt
genau eine davon (`display:none` auf dem Rest).

Die Gruppierung läuft von jeder Überschrift zu ihrem `<section>`, statt eine
feste Verschachtelung anzunehmen; ein zweiter Durchgang (`foldStraySiblings`)
faltet losen Top-Level-Inhalt zwischen Sections in die vorangehende Seite — das
handgeschriebene Markup hat einige solcher Streugeschwister (z. B. eine
`.zusammenfassung`-Box nach einem `</section>` und vor der nächsten
Überschrift), die sonst auf jeder Seite sichtbar blieben.

Der Druck (`print.js::print_page`) ruft `showAllPagesForPrint()` auf, bevor er
`#container` klont, damit die Ausgabe jeden Unterabschnitt enthält, nicht nur den
aktiven.

## Chapter app shell (header, rail, marginalia, TOC)

`#header` ist **eine** zusammengeführte 64-px-Leiste (Branding-Eyebrow/Titel,
ein Trenner, Breadcrumb + „Seite x/y" aus `shell.js::init_shell()`, ein dezenter
`#header_pagenav`-Zurück/Weiter-Pager oben rechts, dessen
`data-action="chapter_prev/next"` die untere `.chapter-pagenav` spiegelt und
dessen Disabled-Zustand `shell.js::renderPrevNext()` damit synchron hält, die
Toolbar-/Textgrößen-/Breiten-/Darkmode-Bedienelemente und ein Hamburger, der nur
unterhalb des Tablet-Breakpoints erscheint) — bewusst **eine** Leiste, nicht zwei
gestapelte, passend zur Ein-App-Bar-Struktur des importierten Claude-Design-Mockups.

Die linke Schiene (Landmarken der aktiven Seite, erzeugt aus Highlight-Box-Titeln
und `data-title`s der Figuren; eine Kapitel-Mini-Navigation mit den
Geschwister-h3-Seiten) ist `position: sticky`, damit sie beim Scrollen eines
langen Unterabschnitts angedockt bleibt — **`#content` darf dafür niemals ein
`overflow` außer `visible` bekommen**, sonst bricht Sticky auf diesem
Nachfahren (einmal passiert, s. Kommentar an `#content` in `styles.css`).

Die rechte Marginalienspalte **verschiebt** die `.anmerkung`-Boxen der aktiven
Seite in eine seitliche Kartenliste (kein Klon); `shell.js::restoreMarginalia()`
setzt sie vor dem Drucken zurück.

Unterhalb des Tablet-Breakpoints (`@media (max-width: 1024px)`) verstecken sich
Schiene und Marginalien, und derselbe Schienen-Inhalt wird stattdessen in eine
einfahrende Schublade gerendert (`data-action="toggle_drawer"`).

Das Inhaltsverzeichnis (`ui.js::generate_toc()`/`toc()`, geöffnet über den
bestehenden Toolbar-Knopf `data-action="toc"`) ist eine Vollbild-Ansicht (kein
Overlay-Panel), auf die Maße von `#content` bemessen, mit eigenem Suchfeld
(`ui.js::toc_filter()`) und einem echten Akkordeon, generisch aus der
Seitenregistratur gebaut — eine Gruppe je h2-Kapitel, verschachtelte h3-Links,
aktuelles Kapitel/Seite hervorgehoben. Ein künftiges Kapitel braucht damit
**null** TOC-Codeänderungen, nur ein weiteres `.inhaltsverzeichnis`-h2 in seinem
eigenen `chapters/ch_NN.html`. `#header` versteckt sich, solange das TOC offen
ist (`body.toc-open`), weil die TOC-Ansicht ihre eigene Leiste hat — eine Leiste
pro Ansicht, nie zwei.

## Static vs. interactive mode

> **Abgelöst seit v1.7:** der `gcN`-Container-Swap ist historisch — es gibt
> keine `id="gcN"`-Container mehr in `chapters/*.html`, sodass `make_static()`s
> `set()`-Aufrufe alle null-guarded no-oppen (`core.js:149-154`); die Funktion
> macht live nur noch `reload_mathjax()`. Der `interaktiv`/`test()`-Toggle
> (s. u.) funktioniert noch, hat aber keine `gcN`-Figuren mehr zum Umschalten.
> Interaktive Figuren sind heute **Aspekt-Figuren** (s. `figures/CLAUDE.md` +
> Runbook). Die folgenden Absätze beschreiben die Legacy-Mechanik als Referenz.

`interaktiv` (exportiertes `let` in `core.js`) schaltet das ganze Dokument
zwischen interaktiven SVG-Figuren und statischen Bildern um. Ist es `false`,
überschreibt `make_static()` das `innerHTML` jedes `gcN`-Containers mit einem
`<img class="grafik">` aus `bilder/` (plus Zoom-Knopf) und typesetzt MathJax neu.
gc10 (Kreisbewegung) hat kein statisches Bildäquivalent und bleibt auch im
statischen Modus bewusst interaktiv — keine volle Parität mit den anderen
Figuren, inline in `core.js` dokumentiert.

Zwei Easter-Egg-Umschalter stecken in der *Kontakt*-Box: ein Klick auf die
getarnten Buchstaben „Fa**ll**" ruft `test()` (kippt `interaktiv` und führt
`make_static()` erneut aus — der einzige Laufzeitweg in den statischen Modus
ohne Codeänderung), „**tt**" in „bitte" ruft `reload_mathjax()`, um alle Formeln
neu zu rendern.

## 3D → 2D projection

> **Abgelöst seit v1.7:** `transform.js` (`to2d`/`transform_line`/
> `transform_polyline`) und die `fig_NN.js`-Konsumenten werden von `main.js`
> nicht importiert; ein `selectN`-Dropdown gibt es im Dokument nicht mehr.
> Die ISO-3D-Projektion der heutigen Aspekt-Figuren läuft im Motor
> `kreis_spiral/` (`projectISO`, s. `figures/CLAUDE.md`). Folgender Absatz
> beschreibt die Legacy-Projektion als Referenz.

`to2d(d3, perspective)` projiziert einen 3D-Punkt `[x,y,z]` auf 2D-Bildschirm-
koordinaten; `perspective` ∈ {1,2,3,4} wählt die Ansicht, gesteuert vom
`selectN`-Dropdown je Figur (in jedem Render gelesen). `transform_line` /
`transform_polyline` wenden das auf SVG-Elemente an. Nicht alle Figuren nutzen
3D; gc1/gc9 sind reine 2D-Polarplots.

## Highlight-Boxen, TOC, Druck, QR, Zoom, Darkmode

- `generate_highlight_boxes()` findet jedes Element mit einer der Klassen aus
  `BOX_ICONS` (`lernziel`, `motivation`, `wiederholung`, `beispiel`,
  `rechenbeispiel`, `zusammenfassung`, `aufgabe`, `anmerkung`, `wichtig`,
  `bemerkung`) und injiziert ein Icon (`src/assets/*.svg`) plus einen
  großgeschriebenen Titel vor dessen ursprünglichem Inhalt. Für einen neuen
  Boxtyp einen Eintrag in `BOX_ICONS` aufnehmen — **und die weiteren
  Stellen**, s. u.
  **Die Icon-Zuordnung gehört nicht mehr diesem Repo allein:** maßgeblich ist
  E1 im `physik-design-system` (ein Piktogramm bedeutet eine Sache, über alle
  fünf Artefakte), und die SVG-Bibliothek in `assets/` ist nach E3 die Quelle,
  aus der auch die PDFs der LaTeX-Seite erzeugt werden. Wer hier ein Icon
  ändert, ändert es für vier Dokumente. Begründungen stehen im Kopf von
  `BOX_ICONS`.
- Das TOC wird zur Laufzeit von `generate_toc()` als Akkordeon aus der
  Seitenregistratur von `pages.js` gebaut, die ihrerseits aus jedem Element mit
  der Klasse `inhaltsverzeichnis` entsteht (die `<h2>`/`<h3>`-Überschriften).
- Druckablauf: `init_print()` (Toolbar „Drucken") öffnet die aktuelle URL mit
  `?print=true` in einem neuen Tab; `check_print()` erkennt den Parameter und
  ruft `print_page()`, das `#container` nach `#print_container` klont,
  Zoom-Knöpfe entfernt und je `gcN` einen QR-Code (über das vendorte qrjs2)
  erzeugt, der auf `?g=gcN` zurückverweist. `from_qr()` behandelt den Rückweg:
  wer über einen QR-Link ankommt, bekommt die Zielfigur tief gezoomt.
- `zoom(parent_gc)` klont eine Figur ins `#zoom`-Overlay und skaliert sie
  passend zum Viewport; `close_zoom()` baut ab und führt `update_all()` erneut aus.
- Darkmode schaltet `toggle_darkmode()` durch Aktivieren/Deaktivieren des
  `darkmode.css`-`<link>` (id `darkmode_stylesheet`).

> **Box-Klassenlisten synchron halten:** *sieben* unabhängige Stellen zählen
> Boxklassen auf — `core.js::BOX_ICONS` (Icons), `numbering.js::BOX_LABELS`
> (Titel **und** eigener Zähler), in `styles.css` die Kartenoptik samt
> 50-px-Icon-Rinne, die Ton-/Flächenton-Zuordnung (`--box-accent`/`--box-ton`),
> die Druckcontainer-Regel und die `mjx-container[display="true"]`-Regel „keine
> Box in der Box", dazu **zwei** Selektoren in `shell.js::landmarksFor` (die
> Schiene selbst und `BOX_SEL`, das eigenständige Abbildungen von solchen in
> Boxen trennt) — und im Dunkelmodus `darkmode.css` (Rahmenfarbe + Flächenton
> je Typ). Eine zu vergessen ist **still**: eine Box ohne CSS-Regel verliert
> Rahmen *und* Icon, und ihr Icon entkommt in die Schiene; eine ohne
> `BOX_LABELS`-Eintrag bekommt keine Nummer. Beim Hinzufügen eines Typs alle
> greppen. (Die v0.13-Typen `bemerkung`/`wichtig` kamen so in v1.7 dazu,
> `rechenbeispiel` in v1.47.0.)
> **Ein eigener Zähler verschiebt fremde Nummern:** `rechenbeispiel` hat 28
> Kästen aus `beispiel` herausgelöst, also zählt `beispiel` seither anders.
> Das ist beabsichtigt und im Druckskript genauso — aber wer einen Typ
> aufteilt, muss die Querverweise (`data-ref-box`) mitprüfen.

## Seitenweises Setzen der Formeln (v1.42, BACKLOG P22-3c)

Beim Start setzt MathJax nur die **aktive** Seite, den Rest beim Blättern
(`main.js` hört auf `pagechange` → `core.js::typeset_seite`). Vorher lief der
Startlauf über alle 137 Seiten, obwohl immer nur eine sichtbar ist.

Der Kniff steckt im **Versatz**: `tagformat.number()` (`index.html`) bekommt von
MathJax nur einen laufenden Zähler und schlägt damit in `window.eq_tag_map`
nach. Ein Teil-Typeset, das stur bei 0 begänne, gäbe der ersten Gleichung der
Seite die Nummer der ersten Gleichung des *Skripts*. `numbering.js` legt darum
je Seite ab, wie viele Nummern vor ihr liegen (`window.eq_page_offset`);
`typeset_seite()` belegt `eq_run_index` damit vor. `data-typeset="1"` am
Seitenknoten verhindert Doppelläufe.

Fünf Dinge hängen daran und dürfen nicht einzeln geändert werden:

- **`typeset_seite()` darf niemals `document.state(0)` oder `texReset()`
  rufen** — beide wirken dokumentweit und würden die schon gesetzten Seiten
  wieder zu Quelltext machen bzw. das Label-Register leeren. Der Voll-Lauf
  (`reload_mathjax`) tut das weiterhin und markiert danach alle Seiten als
  gesetzt.
- **Schritt 1 von `renumber_equations()` ist gecacht** (`tagsProSeite`): sobald
  eine Seite gesetzt ist, ist ihre LaTeX-Quelle weg — ein zweiter Zähllauf
  würde sie mit *null* Nummern verbuchen und alle folgenden Seiten verschieben.
- **`resolve_eq_refs()` liest `window.eq_labels`** (aus der Quelle), nicht mehr
  primär MathJax' `allLabels`: das kennt nur die schon gesetzten Seiten, ein
  Verweis auf eine nie besuchte Seite fiele sonst aus.
- **Der Druck-Tab ist ausgenommen** (`?print=true` → `reload_mathjax`): im
  Ausdruck müssen alle Seiten gesetzt sein.
- **Formelverweise auf ungesetzte Seiten** (P5-9): `#eq-…` gibt es erst nach
  dem Satz der Zielseite. `eq_labels[label].seite` nennt sie, der
  Anker-Handler in `main.js` wechselt hin und wartet auf
  `typeset_seite()` — das deshalb bei einem **laufenden** Satz dessen
  Promise (`el._satz`) liefert, nicht ein sofort erfülltes.

Gemessen (lokal, kalt, 137 Seiten): Zeit bis zur fertigen Startseite
**7,70 s → 1,02 s**; 22 stichprobenartig angefahrene Seiten stimmen in allen
Formelnummern mit dem Voll-Lauf überein, 101 Formelverweise lösen auf, davon
auch die auf nie besuchte Seiten.

## Startzustand: Ladeblende und zuletzt gelesene Seite (v1.40/v1.41)

`main.js::init()` legt als Erstes eine **Ladeblende** über `#paper`
(`#app_loading`, `body.app-loading`) und nimmt sie, wenn der erste
MathJax-Lauf durch ist (`typesetAfterLoad().finally(...)`; die Funktion liefert
seither ein Promise). Grund: `chapters.js::loadChapters()` hängt die 17
Fragmente einzeln ein, sobald ihr `fetch` zurückkommt — dazwischen zeichnet der
Browser, und bis `paginate()` lief, stand ~5 s lang das *ganze* Skript
unpaginiert mit rohem LaTeX da, oben derjenige Abschnitt, dessen `fetch`
zufällig zuerst ankam (BACKLOG P23-1).

Drei Eigenschaften sind Absicht und dürfen nicht wegoptimiert werden:

- **Geschaltet wird aus dem JS, nicht per Klasse im ausgelieferten HTML.** Lädt
  das Modul nicht, bleibt der Inhalt sichtbar — statt hinter einer Blende, die
  niemand mehr wegnimmt.
- **Zwei Notausgänge:** ein 20-s-Timer in `main.js` und ein `.catch` im
  Typeset-Startlauf. Eine hängende Ladeanzeige ist schlimmer als der Zustand,
  den sie verdeckt. **Wer die Bedingung zum Aufziehen ändert, braucht weiterhin
  einen Pfad, der sie in jedem Fehlerfall entfernt.**
- **`visibility: hidden`, nicht `display: none`** — die Blende darf das Layout
  nicht verändern: `center.js` misst während `init()` den Überlauf von
  `#content`, und der Formel-Überstand (P14) hängt an denselben Breiten.

Die Blende nutzt ausschließlich vorhandene Farb-Token (`--paper-outer`,
`--ink-2`, `--teal-tint-2`, `--teal`), die `darkmode.css` bereits überschreibt —
deshalb braucht sie **keine** eigene Darkmode-Regel.

**Zuletzt gelesene Seite** (`pages.js`): `showPage()` schreibt die Seiten-Id nach
`localStorage` (`skript_last_page`, gleiches Muster wie
`skript_width_mode`/`-palette`/`-text_level`), `paginate()` wählt die Startseite
in der Rangfolge **`location.hash` → gemerkte Seite → erste Seite** — ein
ausdrücklich geteilter Link gewinnt immer. Der gemerkte Wert wird gegen das
Seitenregister geprüft (nach einer Migration zeigt eine alte Id ins Leere), alle
`localStorage`-Zugriffe sind gekapselt (privates Fenster/Speicher aus wirft),
und der **Druck-Tab schreibt den Merker nicht** (`?print=true`): er blendet alle
Seiten ein und springt für den QR-Rückweg ggf. woandershin — das ist kein
Lesevorgang.

## Weitere Code-Konventionen

- **Accessibility (v1.6)**: `<html lang="de">` ist gesetzt. Alle
  Toolbar-Bedienelemente (Inhaltsverzeichnis/Drucken/Kontakt), der
  Darkmode-Umschalter und jeder Zoom-Knopf (auch die, die `make_static()` für
  statische Figuren erzeugt) sind echte `<button type="button">` mit
  `aria-label` — fokussierbar per Tastatur, mit Enter auslösbar. Inline-`on*`-
  Handler gibt es nicht (s. „Central event binding"). CSS-Button-Resets
  (`.navbar_button`, `.darkmode_icon`, `.zoom_button`) entfernen die
  Browser-Defaults, sodass die vorhandenen Hintergrund-/Icon-Stile erhalten bleiben.
- **Safari-foreignObject-Workaround (beibehalten v1.6)**: `core.js::safari_bug()`
  erkennt Safari per UA-Sniff und gibt `.fo_inner`-Elementen die Klasse `.fixed`
  (150 px Randverschiebung), um Safaris Fehlpositionierung von HTML-Text in
  SVG-`<foreignObject>` auszugleichen. Das ist eine *Rendering*-Eigenart, keine
  fehlende API — `@supports` kann sie nicht erkennen, der UA-Sniff ist der
  pragmatische Ausweg und inline dokumentiert. Neu bewerten, falls eine reine
  CSS-Lösung für foreignObject bekannt wird. Nicht-Safari-Browser bleiben
  unverändert (kein `.fixed`).
- **Responsive scope (v1.6)**: **Desktop/Tablet-only per Entscheidung** — keine
  Telefonunterstützung. Das Viewport-Meta (`width=device-width, initial-scale=1`)
  ist korrekt; der einzige responsive Breakpoint ist `@media (max-width: 1024px)`
  (Tablet), der Schiene + Marginalien gegen eine einfahrende Schublade tauscht.
  Kein telefonspezifisches CSS hinzufügen, ohne diese Entscheidung neu zu
  bewerten.
- **Breiten-Modus + Druck entkoppeln**: `core.js::set_width_mode`
  (schmal/normal/breit) setzt inline `width` auf `#content`, inline
  `--paper-max-width` auf `#paper`, persistiert nach `localStorage` und setzt
  `<html data-width-mode="…">` — das **CSS-Signal** für modusabhängige Regeln
  (immer über `:root[data-width-mode="…"]` selektieren, nie über JS-Klassen).
  Die Textskalierung (`core.js::metrics_for_level`/`apply_text_size`, 5 Stufen)
  legt zwei Skalen auf `#paper`: `--paper-font-size`/`-line-height` für die Prosa
  und `--paper-graphics-scale`/`-line-scale` (sanfter) für UI-/SVG-Text.
  **Der Druck muss vom Breiten-Modus entkoppelt sein**: `print.js::print_page`
  entfernt die inline `#content`-Breite und `--paper-max-width` aus dem Klon (sie
  gewönnen durch Inline-Spezifität, und der Ausdruck folgte dem Bildschirmmodus);
  die Druckspalte ist feste 700 px in `styles.css`, mit `#fff`-Hintergründen zur
  Tonerersparnis.
- **Einstellungen-Popover (v1.24/v1.25)**: Textgröße, Ansichtsbreite und
  Farbpalette sitzen im Einstellungen-Popover (`#settings`, Zahnrad in
  `#toolbar`; `core.js::toggle_settings`/`close_settings`, Escape schließt), alle
  drei persistiert (`skript_text_level` / `skript_width_mode` / `skript_palette`).
  `core.js::set_palette`/`init_palette` setzt `<html data-palette="normal|deuter|tritan">`;
  `toggle_darkmode` hält zusätzlich `<html data-darkmode="0|1">` synchron — ein
  rein additives Wurzel-Signal, ohne das die Paletten-Overrides keinen
  Hell/Dunkel-Selektor hätten. Was die Paletten dann tun: `figures/CLAUDE.md`.
- **MathJax-Hinweis**: `reload_mathjax()` nutzt die MathJax-**v3**-API
  (`MathJax.typesetPromise()`, abgesichert für den Fall, dass MathJax noch nicht
  geladen ist). Es rendert alle Formeln neu und hängt am „tt"-Easter-Egg in der
  Kontakt-Box sowie an `make_static()`. (Früher rief das die v2-API
  `MathJax.Hub.Queue(...)`, die unter v3 wirkungslos war — behoben.)
- **Genau EIN Typeset-Durchgang beim Start (v1.39.0, BACKLOG P22-3)** — das ist
  eine Leistungs-*und* eine Korrektheitsregel, beide Hälften sind nötig:
  `index.html` setzt `startup: { typeset: false }` (MathJax soll nicht von sich
  aus loslaufen; die Kapitel sind zu diesem Zeitpunkt noch gar nicht per `fetch`
  da), und `numbering.js::renumber_equations()` baut `eq_tag_map` **vor** dem
  Typeset aus der LaTeX-Quelle statt danach aus dem gesetzten DOM — damit
  entfällt der zweite Durchgang, der bis v1.38.2 nur zum Zählen lief. Gemessen
  über das ganze Skript (137 Seiten, 4925 Formeln, headless Chromium):
  Formeln gesetzt nach **19,6 s → 8,2 s**. Der Nebeneffekt ist der wichtigere:
  überlappende Durchgänge gibt es nicht mehr, also auch nicht mehr den
  MathJax-internen `replaceChild`-Fehler aus `backlog/P5-bekannte-fehler.md`.
  **Wer hier einen weiteren `typesetPromise()`-Aufruf ergänzt, muss begründen,
  warum er sich nicht mit dem Startlauf überschneidet.**
- **`eq_tag_map` folgt der DOKUMENT-Reihenfolge, nicht dem Seitenregister
  (v1.39.1)** — `tagformat.number()` bekommt von MathJax nur einen laufenden
  Zähler ohne Kontext (s. `index.html`), also muss die Zuordnung „laufende
  Nummer → 1.4.3" genau der Reihenfolge folgen, in der MathJax die Formeln
  antrifft. Im **Druck-Tab** ist das nicht das Seitenregister: `print.js`
  klont `#container` nach `#print_container`, und das steht in `index.html`
  **vor** `#container` — beim Teildruck („Was drucken?") entfernt
  `applyPrintScope()` daraus außerdem Seiten. `renumber_equations()` ermittelt
  deshalb erst die *autoritativen* Nummern je Seite aus dem Register und legt
  sie dann in Dokumentreihenfolge über alle vorhandenen `.chapter-page`;
  `print_page()` ruft es nach dem Klonen erneut auf. **Wer eine zweite Kopie
  des Kapitel-DOM ins Dokument stellt oder Seiten aus einer bestehenden
  entfernt, muss `window.renumber_equations()` danach aufrufen** — sonst
  verschieben sich alle Formelnummern (der Abschnittsdruck der Lorentzkraft
  zeigte so 0.1.1 statt 2.3.14).
