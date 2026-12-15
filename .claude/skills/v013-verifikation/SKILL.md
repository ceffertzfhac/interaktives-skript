---
name: v013-verifikation
description: Ein migriertes Kapitel des interaktiven Skripts gegen das v0.13-PDF prüfen — Gleichungs-, Abbildungs- und Boxnummern, LaTeX-Fehler, Pagination, Querverweise, Fußnoten, Bildbestand. Nutzen nach jeder Kapitelmigration und immer, wenn Nummerierung, Verweise oder Formelsatz zweifelhaft sind ("stimmt die Nummerierung", "Formel 1.4.1 ist im HTML Formel 1", "Abbildung kaputt").
---

# Verifikation eines migrierten Kapitels

Hintergrund und Fallstricke: `InteraktivesSkript_WIP/MIGRATION_v0.13_nach_HTML.md`,
Abschnitte 10 und 11. Die Regeln, gegen die geprüft wird (Zähler-Scopes, Offsets,
MathJax-Gleichungsnummern, Querverweis-Deskriptoren): `InteraktivesSkript_WIP/chapters/CLAUDE.md`.

> **Schritt 0 — Quelle prüfen.** `bash .claude/skills/_lib/quelle_pruefen.sh`
> Sagt, ob `Input/v0.13` auf den maßgeblichen Stand zeigt und ob er von dem
> Stand abweicht, gegen den das WIP verifiziert ist. Regel und Anker:
> `QUELLE_v013.md`. Ohne diesen Schritt arbeitet man womöglich gegen einen
> Altstand, ohne es zu merken.

## Der zentrale Denkfehler, den dieses Skill verhindern soll

> **„Lückenlos" ist nicht „richtig".**
> Eine Nummerierung kann in sich vollkommen schlüssig sein und trotzdem
> systematisch von der Quelle abweichen. Genau das ist passiert: alle
> Abbildungs- und Zusammenfassungsnummern folgten dem falschen Zähler, die
> Gleichungen waren ab (1.4.43) um vier versetzt — und eine Prüfung, die das
> HTML nur mit sich selbst verglich, meldete „bestanden".
>
> **Immer gegen das PDF prüfen, nie nur gegen sich selbst.**

## Vorbereitung

```bash
npm install --prefix /tmp mathjax-full jsdom playwright-core   # einmalig, ~30 s
npx --prefix /tmp playwright install chromium                  # einmalig, ~95 MB
cd InteraktivesSkript_WIP && python3 -c "import http.server as h; h.ThreadingHTTPServer.request_queue_size=256; h.test(h.SimpleHTTPRequestHandler, h.ThreadingHTTPServer, port=8000)" &
```

**Nicht** `python3 -m http.server` für die Browser-Stufen: Die Seite lädt
ihre ES-Module gleichzeitig, die Warteschlange des Standardservers (5) läuft
über, Chromium meldet `ERR_CONNECTION_RESET`, `main.js` bricht ab und es
entstehen **null Seiten** (gemessen 05.12.2026). Für `curl` und den
Handbetrieb reicht der Standardserver.

**Leere Messung ist kein Bestehen.** Liest ein Browser-Skript 0 Gleichungen
oder 0 Seiten, ist die Messung kaputt, nicht das WIP. Vom 20.10. bis
05.12.2026 griffen `gleichungsnummern.mjs`, `roher_tex.mjs` und
`formel_stress.mjs` die `<h2 data-page-id>` von Vorwort und
Stichwortverzeichnis statt der Seite und meldeten „keine Auffälligkeiten“.
Seiten immer über `.chapter-page[data-page-id]` wählen.

## Stufe 1 — Sollwerte aus dem PDF

```bash
python3 .claude/skills/v013-verifikation/scripts/referenznummern.py \
        Input/v0.13/Physik_pskript_v0.13.pdf 1.4
```

Liefert Gleichungen **pro Unterabschnitt**, Abbildungsbereich und Boxnummern.
Das ist das Prüfziel. Markiert automatisch Zähler, die kapitelweit laufen.

## Stufe 2 — IST-Werte aus dem HTML (MathJax offline)

```bash
node .claude/skills/v013-verifikation/scripts/mathjax_pruefen.cjs \
     InteraktivesSkript_WIP/chapters/ch_NN.html 1.4
```

Liefert TeX-Fehler, unaufgelöste Referenzen und Gleichungs-Tags pro
Unterabschnitt.

**Vergleich Stufe 1 gegen Stufe 2: Anzahl UND Spanne müssen je Unterabschnitt
übereinstimmen.** Nur so fällt ein Offset auf. Weicht ein Unterabschnitt ab und
alle folgenden sind um denselben Betrag verschoben, fehlen dort Gleichungen —
meist `\be…\ee`-Stellen, die zu Inline-Mathe degradiert wurden.

**Grenze:** läuft mit `AllPackages` und sieht Konfigurationsfehler der echten
Seite nicht (siehe Stufe 4).

**Zwei Grenzen, an denen dieser Weg ganz ausfällt** (gemessen 14.09.2026):
*ein* Abschnitts-Präfix je Aufruf — ein Fragment mit mehreren `h2` (etwa
`ch_00_grundlagen`) lässt sich damit nicht prüfen —, und der lite-Parser von
MathJax bricht an benannten Entities (`&uuml;` & Co.) mit „MathJax retry" ab,
weil er die Entity-Tabelle asynchron nachladen will. Betroffen sind mehrere
Fragmente. In beiden Fällen **Stufe 2b nehmen**, sie misst dasselbe am echten
Dokument.

## Stufe 2b — Gleichungsnummern aus dem echten Browser

```bash
node .claude/skills/v013-verifikation/scripts/gleichungsnummern.mjs --zaehlung
node .claude/skills/v013-verifikation/scripts/gleichungsnummern.mjs > ist.txt
```

Geht Seite für Seite über den Anker (MathJax setzt **seitenweise**, P22-3 —
wer alle Seiten einblendet und einmal liest, findet zwei Formeln statt
tausend) und liest jede gerenderte Nummer. `--zaehlung` gibt Anzahl und höchste
Nummer je Abschnitt aus: genau die Tabelle, die Stufe 1 als Soll liefert.

**Der Fallstrick, der hier eine Abweichung vortäuscht:** ein `align`-Block ist
EIN `mjx-container` mit MEHREREN Nummern. Wer je Container nur die erste liest,
zählt im ganzen Skript 802 statt 947 und hält das für einen Fehler des WIP.
Das Skript liest darum alle Treffer je Container und prüft je Seite gegen die
Zahl der von MathJax angelegten `mlabeledtr`-Zeilen; **Exit-Code 1**, sobald
beides auseinanderläuft.

## Stufe 3 — Laufzeit ohne Browser

```bash
node .claude/skills/v013-verifikation/scripts/dom_harness.mjs InteraktivesSkript_WIP
```

Baut das DOM wie `main.js::init()` auf und prüft: Seitenanzahl und -titel, lose
Elemente in `#paper`, Abbildungsnummern (Lücken/Sprünge), Boxnummern pro Typ
inklusive Reset am Kapitelwechsel, Fußnoten-Umwandlung samt Auf-/Zuklappen,
Querverweise mit und ohne Ziel.

Formelverweise (`data-ref-eq`) bleiben hier unaufgelöst — sie brauchen MathJax.

## Stufe 4 — Bilder

```bash
python3 .claude/skills/v013-abbildungen/scripts/bilder_pruefen.py \
        InteraktivesSkript_WIP/bilder InteraktivesSkript_WIP/chapters/ch_NN.html
# und: liefern alle referenzierten Pfade 200?
grep -o 'src="bilder/[^"]*"' InteraktivesSkript_WIP/chapters/ch_NN.html |
  sed 's/src="//;s/"//' | sort -u |
  while read r; do printf '%s %s\n' "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:8000/$r")" "$r"; done |
  grep -v '^200'
```

## Stufe 4b — Überstände über den Schreibbereich (echter Browser)

```bash
node .claude/skills/v013-verifikation/scripts/formel_ueberstand.mjs \
     --url=http://localhost:8000/index.html
```

Misst in headless Chromium **je Breiten-Modus** (schmal/normal/breit), welche
Elemente über die sichtbare Textspalte (`#content` abzüglich `padding-right`)
hinausragen — Formeln (Display und inline), Tabellen, Bilder, Boxen.

Bei Gleichungen wird **Nummer und Formelkörper getrennt** gemessen (P14-Kriterium
a gegen b) und die Gleichungsnummer mit ausgegeben:
`(1.1.57)  [NUR die Nummer]` bzw. `[Formelkörper]`. Grundlage ist der von
MathJax mit `data-labels="true"` markierte Teilbaum; die `eq-<nummer>`-id
stammt aus der `tagformat.id`-Konfiguration der Seite. Wichtig: die **Vorfahren**
der Nummer zählen nicht zum Körper — ihre Box umschließt die Nummer mit.

**Gemessen wird die Tinte, nicht die Container-Box.** Die `mjx-container`-Box
ist die Zeilenbox und ragt regelmäßig weit über die Glyphen hinaus: bei
(1.1.57) meldet sie +87,3 px, gezeichnet sind +11,6 px — zwei weitere
„Treffer" der ersten Fassung lagen sogar 2,6 bzw. 48,1 px *innerhalb* der
Spalte. Gegen den Container gemessen jagt man Gespenster.

`--gegen=box` misst Formeln gegen den Innenrand der umgebenden Highlight-Box
statt gegen die Textspalte — der Rand, der optisch zählt. Nur für Formeln:
Absätze und Boxtitel füllen ihre Box definitionsgemäß aus und würden sonst
reihenweise gemeldet (126 statt 3).

Gemeldet wird je Kette nur das äußerste Element. `--ohne-figuren` blendet die
absichtlich breiten `.aspekt-figur`-Container aus, `--max=0` zeigt alle Treffer,
`--json=<pfad>` schreibt das vollständige Ergebnis. **Exit-Code 1**, sobald ein
Modus Übersteher hat — damit taugt der Aufruf als Gate (BACKLOG P14-4).

Das Skript führt vor der Messung einen **Selbsttest** aus (absichtlich zu
breites Element einhängen und wiederfinden) und bricht mit Exit-Code 2 ab, wenn
der fehlschlägt: „0 Übersteher" soll nicht von einer kaputten Messung kommen
können.

**Grenze:** misst Geometrie, nicht Optik. Ob eine umgebrochene Formel *gut
aussieht*, entscheidet weiterhin Stufe 5.

## Stufe 4c — Sprungziele (echter Browser)

```bash
node .claude/skills/v013-verifikation/scripts/sprung_ziele.mjs \
     --url=http://localhost:8000/index.html
```

Klickt in headless Chromium **jeden** Eintrag der Schiene „Auf dieser Seite"
und jeden Querverweis im Fließtext (`a.xref` auf Abbildung/Box) und misst,
wo der Sprung landet: Abstand der Ziel-Oberkante zur Unterkante der klebenden
Kopfleiste. Soll 0…40 px (`ui.js` legt `ANKER_LUFT = 12` an), negativ heißt
„unter der Kopfleiste verschwunden", groß positiv „zu tief". Ziele am
Dokumentende sind ausgenommen — dort kappt der Browser den Sprung.

Drei Fallen, die das Skript bewusst behandelt (alle drei waren echte Fehler,
BACKLOG P5):

- **Versteckte Ziele.** Ein Verweis auf eine `.nur-druck`-Abbildung zeigt auf
  ein `display:none`-Element; gemessen wird — wie in `main.js` — die
  interaktive Figur, die sie über `data-figref` ersetzt.
- **Nachwachsende Bilder.** Die Kapitelbilder laden `lazy` und sind beim
  Sprung 0 px hoch. Deshalb wird erst nach `--ruhe` (Default 2000 ms)
  nachgemessen, nicht sofort.
- **Fensterhöhe.** Der Viewport ist bewusst 1400 × 900 px, also *Lesegröße*:
  ein zu hohes Fenster verdeckt genau den Fehler, um den es geht (ein Ziel,
  das höher ist als das Fenster).

Selbsttest wie bei 4b (Exit-Code 2), **Exit-Code 1** bei jedem danebengegangenen
Sprung. Gegenprobe beim Bau: auf dem Stand *vor* dem Fix (33a9083) meldet das
Skript für `p-1-2-5` −232 px und für `fig-schraubenbahn` +911 px, also genau
die vom Nutzer beschriebenen Symptome.

**Zählweise:** die Schiene wird **zweimal** gerendert (Desktop-Spalte und
Tablet-Schublade), das Skript klickt beide. Die Zahl der gemessenen Sprünge ist
darum doppelt so groß wie die Zahl der Einträge im Skript.

## Stufe 4d — Roher TeX im Fließtext (echter Browser)

```bash
node .claude/skills/v013-verifikation/scripts/roher_tex.mjs
```

Prüft jede Seite darauf, dass nach dem Setzen **kein** TeX-Quelltext mehr im
Text steht (`\(`, `\[`, `\begin{`). Zwei verschiedene Fehler enden in diesem
Symptom, beide schon vorgekommen (P5): ein überholter MathJax-Lauf, der
Quelltext liegen lässt — und ein rohes `<` in Inline-Mathe wie `\(r_B<r_A\)`,
das der HTML-Parser als Tag-Anfang liest, wodurch die Formel ungesetzt bleibt
und der Rest des Satzes im Pseudo-Element verschwindet. **Regel: `<` in
Inline-Mathe immer als `&lt;`** — es bricht nur, wenn direkt ein Buchstabe
folgt, `\(k<0\)` ist also heute harmlos und morgen eine Falle.

Selbsttest wie bei 4b (Exit-Code 2), **Exit-Code 1** bei jedem Fund.

## Stufe 4e — Setz-Wettläufe unter Last (echter Browser)

```bash
node .claude/skills/v013-verifikation/scripts/formel_stress.mjs            # ~6 min
node .claude/skills/v013-verifikation/scripts/formel_stress.mjs --modus=nachher --laeufe=30
```

4d besucht jede Seite brav nacheinander und trifft darum die **Timing**-Fehler
nicht, um die es in P5 ging. 4e wiederholt den ungünstigsten Ablauf: CDN
künstlich verzögert, Start auf zufälliger Seite, 40 Seitenwechsel im Abstand
0–60 ms — während MathJax noch lädt (`vorher`) bzw. danach, sodass sich die
Setz-Läufe der Seiten überlappen (`nachher`). Geprüft gegen eine langsame
Referenz: sichtbare Seite ohne rohen TeX, keine „gesetzt"-markierte Seite mit
rohem TeX, **dieselben Gleichungsnummern** wie in der Referenz (fängt einen
verdorbenen `eq_run_index`), keine Konsolenmeldungen. Nur durchgeblätterte
Seiten bleiben ungesetzt — gewollt, sie werden beim nächsten Besuch gesetzt.
Fällig nach jeder Änderung an `core.js::typeset_*`, `chapters.js::typesetAfterLoad`,
der MathJax-Konfiguration in `index.html` oder am Seitenwechsel (`pages.js`).
Selbsttest (Exit-Code 2), **Exit-Code 1** bei jedem Befund.

## Stufe 4f — Textmarker verändert nichts (echter Browser)

```bash
node .claude/skills/v013-verifikation/scripts/marker_harness.mjs            # jede 5. Seite, ~1 min
node .claude/skills/v013-verifikation/scripts/marker_harness.mjs --jede=1   # jede Seite
```

Der Textmarker (BACKLOG P13) greift in gesetzte Seiten ein — `<mark>` um Text
und Inline-Formeln, `<rect>` in Formel-SVGs, Attribute an Formelverweisen —,
und `numbering.js` liest Nummern aus genau diesem DOM. Das Skript setzt alle
Seiten, liest Seitenliste, Gleichungs-, Abbildungs- und Kastennummern,
Verweistexte, Formelzahl und rohen TeX, markiert dann Wörter und Formelzeilen
(dazu ein Wort global und eine Formelzeile mit Verweisen), liest erneut, lädt
neu und liest ein drittes Mal. Alle drei Stände müssen gleich sein, und nach
dem Neuladen muss jede Markierung wieder dastehen. Fällig nach jeder Änderung
an `src/marker*.js`, `numbering.js` oder am Seitensatz. **Exit-Code 1** bei
jedem Befund, 2 bei kaputter Messung. Erstlauf 2026-12-15: 146 Seiten,
947 Gleichungsnummern, 226 Verweise, 5502 Formeln, 233 Markiervorgänge — gleich.

## Stufe 5 — Nur im Browser

Diese Punkte kann **kein** Harness abdecken; sie müssen von einem Menschen
angesehen werden (oder per Chrome-Integration, falls verbunden). Prüfphasen in
dieser Reihenfolge (kapitelagnostisch; die kapitelspezifischen **Soll**werte
kommen aus Stufe 1):

1. **Rauchtest & Laden** — Seite öffnen, Konsole beobachten: keine 404 (insbes.
   `chapters/ch_NN.html`, `src/numbering.js`, `bilder/*`), keine JS-Fehler.
2. **Inhaltsparität vs. v0.13** — das PDF (Abschnitt X) neben der WIP-Seite
   öffnen. Pro Unterabschnitt Stichproben: Prosa wortgleich, alle h3-Titel
   vorhanden & nummeriert, Boxen-Texte und -Reihenfolge gleich.
   Konvertierungs-Sonderfälle prüfen: `\SI` als `n\,\mathrm{unit}`, deutsche
   Dezimalkommata `{,}`, `\point`/`\textcolor` korrekt umgesetzt.
3. **Formel-Tags** — erscheinen sie als `(X.Y.n)` oder als `(n)`? Bei `(n)` ist
   `tagformat` per `loader.load` geladen, aber nicht in `tex.packages`
   aktiviert. **Dieser Fehler ist offline unsichtbar.** `\ref`-Querverweise
   lösen zu klickbaren Links mit korrekter Nummer auf (nicht „??").
4. **Abbildungen & SVGs** — fortlaufend, in DOM/Lesereihenfolge, keine Lücke/
   Doppelung; hardcodierte Abbildungsnummern in der Prosa stimmen mit der
   tatsächlichen Zählung. Inline-SVGs (falls vorhanden) skalieren korrekt
   (`max-width:100%`/`height:auto`), Pfeilspitzen/Labels und Unicode-Math lesbar.
5. **Pagination & Navigation** — durch alle Seiten blättern (Weiter/Zurück,
   Kapitel-Mini-Nav, Schiene): jede Seite zeigt nur ihren `<section>`-Inhalt,
   keine verlorenen Sibling-Elemente (`foldStraySiblings` greift, z. B. eine
   Zusammenfassungs-Box nach `</section>`). Hash/Deep-Link auf eine Seite
   setzen, reload — gleiche Seite aktiv, Breadcrumb + „Seite x/y" korrekt.
6. **Druckfluss** — Toolbar „Drucken" → neuer Tab `?print=true`: enthält **alle**
   Unterabschnitte (nicht nur die aktive Seite), Formel-Tag-Nummerierung erhalten,
   keine abgeschnittenen SVGs, Marginalia restauriert. *(QR-Codes erzeugt
   `print.js` pro interaktivem Pendant — rein statische Kapitel ohne Aspekt-Figur
   haben erwartungsgemäß keine.)*
7. **TOC & Querverweise** — Inhaltsverzeichnis: Accordion mit Kapitel-Gruppe +
   verschachtelten h3-Links, aktive Seite hervorgehoben, Suche filtert. Prose-
   `#`-Links / `data-action="goto_page"` springen zur Zielseite.
8. **Responsive / Darkmode** — Fenster < 1024px (Tablet): Schiene/Marginalia
   versteckt, Drawer über ☰, keine Phone-CSS. Darkmode umschalten: kein
   Kontrast-Bruch, inline-SVGs + Boxen bleiben lesbar. Safari-foreignObject-Check
   nur falls Safari verfügbar (`.fo_inner`-Verschiebung nur in Safari über
   `.fixed`).

Konzentriert zusätzlich sichten: `\textcolor` sichtbar farbig? Bildgrößen
plausibel (nichts unscharf hochskaliert)? Layout ohne Kollisionen mit Schiene/
Toolbar und ohne leere Spalte?

## Stufe 6 — CSS und JS auf Selbstverletzung prüfen

```bash
for f in InteraktivesSkript_WIP/src/*.js; do node --check "$f" || echo "FEHLER $f"; done
python3 - <<'EOF'
import re
for f in ('InteraktivesSkript_WIP/src/styles.css','InteraktivesSkript_WIP/src/darkmode.css'):
    s=open(f).read(); ohne=re.sub(r'/\*.*?\*/','',s,flags=re.S)
    print(f,'Klammern balanciert:', ohne.count('{')==ohne.count('}'))
EOF
```

Hintergrund: ein `*/` **innerhalb** eines CSS-Kommentars (z. B. beim Schreiben
über `equation*/align*`) beendet ihn vorzeitig und macht die folgenden Regeln
wirkungslos. Der Test fällt darauf herein, wenn man nur `{`/`}` im Rohtext
zählt — deshalb erst Kommentare entfernen.

## Kontrastwerte rechnen statt schätzen

Bei neuen Farben (WCAG AA = 4,5:1 für Text unter 18,66 px), **hell und dunkel**:

```python
def lum(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]
    return .2126*c[0]+.7152*c[1]+.0722*c[2]
def cr(a,b):
    l=sorted([lum(a),lum(b)],reverse=True); return (l[0]+.05)/(l[1]+.05)
```

Im Darkmode kehren sich Mischungsverhältnisse um: was hell mit `--ink`
abgedunkelt wird, muss dunkel überwiegend `--ink` enthalten.

## Abschluss

Erst wenn Stufe 1 und 2 deckungsgleich sind, Stufe 3 und 4 fehlerfrei laufen
und Stufe 5 gesichtet wurde, gilt das Kapitel als migriert. Ergebnis im
Commit festhalten — mit Zahlen, nicht mit „geprüft".
