---
name: interaktive-kleinfigur
description: Eine kleinere Abbildung des interaktiven Skripts als Animation oder Simulation umbauen, die NUR im Skript lebt (keine Stand-alone-Sim im Repo der interaktiven Simulationen, kein Sim-Link, kein eigener Motor) — eine Datei unter src/figures/klein/ auf der gemeinsamen Kleinfigur-Basis. Nutzen, wenn eine einfache Skizze (Vektoren, Kräfte, Geometrie, ein Bewegungsablauf, ein Diagramm mit einem Parameter) interaktiv oder animiert werden soll, für die es keine passende Stand-alone-Sim gibt — oder wenn eine NEUE Abbildung (Vorschlag aus dem Skill abbildungsluecken) interaktiv umgesetzt und zugleich als statische Abbildung fürs Druckskript erzeugt werden soll.
---

# Interaktive Kleinfigur

Eine **Kleinfigur** ist eine kleinere Abbildung, als Animation oder Simulation
umgebaut, die **nur im Skript lebt**: kein Projekt in
`Input/Simulationen/` bzw. im Repo der interaktiven Simulationen, kein
Sim-Link, kein Motor. Sie besteht aus **einer Datei** `src/figures/klein/<name>.js`
(eine Beschreibung `def`) plus **einer Registerzeile** in `src/figures/klein/index.js`.
Skelett, Panels, Lupe, Bildunterschrift, Ablaufleiste, Pfeile, Formelsatz der
Beschriftung, Layout und Darkmode liefert die Basis (`klein/basis.js`,
`klein/klein.css`) — `main.js`, `index.html` und die Stylesheets bleiben
unberührt.

Nur `InteraktivesSkript_WIP/` verändern; `Input/` ist lesend.

## Schritt 0 — Ist das eine Kleinfigur?

| Lage | Skill |
|---|---|
| Es gibt eine passende Stand-alone-Sim (`Input/Simulationen/Project_*`) oder einen Motor, der den Aspekt schon kann | **interaktive-aspekt-figur** (Motor wiederverwenden/feature-gaten) |
| Einfache Skizze, wenige Parameter, keine Sim — die Figur soll nur im Skript leben | **diese Skill** |
| Es gibt eine Sim, aber ihre Szene passt nicht zur Abbildung (z. B. Abb. 2.4: Sim „Leiter an der Decke", Abbildung zwei senkrechte Leiter) | **diese Skill** — Physik aus der Sim übernehmen, Sim-Link per `'klein:<name>'` in `main.js::ASPEKT_SIM_URLS` |
| Nur das statische Bild fehlt/ist kaputt | **v013-abbildungen** |

Faustregel Größe: eine Szene, bis etwa fünf Regler/Schalter, Zeichnung in
einer Funktion unter ~150 Zeilen. Wächst sie darüber hinaus (mehrere
Diagramme, vorab gerechnete Zeitreihen, Hover-Auswertung), ist sie keine
Kleinfigur mehr — dann einen Motor bauen (aspekt-figur-Skill), nicht die Basis
aufblähen.

## Schritt 1 — Klären (eine Rückfrage, nicht mehrere)

Mit dem Nutzer in **einer** AskUserQuestion klären, mit Empfehlung:
- **Aspekt**: der *eine* Sachverhalt, den die Figur sichtbar macht.
- **Regler/Schalter** und **Startzustand** (Standard: = statische Abbildung).
- **Animation** (`zeit`) ja/nein; Schleife oder Auto-Stopp.
- **Analyse/Formeln** ja/nein.

Und den **Fall** feststellen — er entscheidet über Schritt 5:
- **Fall A — es gibt ein statisches Äquivalent** (eine v0.13-Abbildung an
  dieser Stelle, im WIP als `<figure class="abbildung">`).
- **Fall B — es gibt keins** (neue Abbildung, z. B. aus dem Skill
  **abbildungsluecken**, Register `backlog/P29-abbildungsluecken.md`).

## Schritt 2 — Datei anlegen

```bash
cp .claude/skills/interaktive-kleinfigur/vorlage/kleinfigur_vorlage.js \
   InteraktivesSkript_WIP/src/figures/klein/<name>.js
```

Die Vorlage ist ein lauffähiges Beispiel (Kräfteparallelogramm) und trägt den
vollständigen `def`-Vertrag im Kopf. Kopfkommentar ausfüllen (Abbildung,
Abschnitt, Aspekt, Vorlage, Startzustand), Beispielhaftes ersetzen.

Regeln, die die Basis nicht für dich erzwingen kann:
- **Farben nur als vorhandene Tokens** (`'kb-v'`, `'kb-rx'`, `'kb-ry'`,
  `'kb-acc'`, `'kb-r'`, `'kb-traj'`, `'kb-point'`, `'kb-phi'`, `'k11-kurve'`,
  `'kb-text2'` …): die haben Hell-, Dunkel- und CVD-Zweige. Kapitelweit
  dieselbe Größe in derselben Farbe (Kraft in 1.2 = `--at-fg`/`--at-fs` gibt es
  nur auf Atwood/Umlenkrollen — für Kleinfiguren eine `--kb-*`-Farbe wählen und
  im Kopfkommentar begründen). **Neue Farbe** = neue Zweige in
  `darkmode.css`, `aspekt_paletten.css` und `cvd_check.mjs` (Spiegel), dann
  `node .claude/skills/interaktive-aspekt-figur/scripts/cvd_check.mjs`.
- **Strichstärken als Inline-Stil** (`style: { strokeWidth: '2' }`), nie als
  Attribut: `styles.css` setzt global `line, polyline, circle { stroke-width:
  1px }` und schlägt Attribute still (Abb. 1.25, v1.60.1). `z.pfeil()` erledigt
  das selbst.
- **Beschriftung nur über `z.text()`** (Formelsatz per `setTexLabel`, P28) —
  kein `<text>` mit Unicode-Index, kein `foreignObject`.
- **Formeln im Panel unnummeriert** (`\[…\]`), sonst verschiebt sich die
  Gleichungszählung des Abschnitts.
- **Werte mit Dezimalkomma** (`z.fmt`).

## Schritt 3 — Registrieren und einbauen

`src/figures/klein/index.js`: eine Import- und eine Registerzeile.

Kapitel-Fragment, **direkt vor** der statischen Abbildung:

```html
<div class="aspekt-figur nur-bildschirm" id="aspekt-klein-<name>" data-aspekt="klein"
     data-motor="klein" data-klein="<name>" data-title="<Titel> (interaktiv)"
     data-figref="<id-der-statischen-figure>" data-caption="<v0.13-Unterschrift + Bedienhinweis>"></div>
<figure class="abbildung nur-druck" id="<id-der-statischen-figure>"> … </figure>
```

`data-figref` überträgt die Nummer „Abb. x.n" der statischen Abbildung in die
interaktive Unterschrift. Die statische Abbildung bekommt `nur-druck` und
bleibt der Druck-Fallback (mit QR-Code zur Figur).

## Schritt 4 — Prüfen

```bash
cd InteraktivesSkript_WIP && python3 -m http.server 8765 &   # einmal
# vor dem Registrieren: die Datei in die offene Seite einhängen und durchspielen
node .claude/skills/interaktive-kleinfigur/scripts/kleinfigur.mjs --def=InteraktivesSkript_WIP/src/figures/klein/<name>.js
# danach an ihrer Stelle im Kapitel
node .claude/skills/interaktive-kleinfigur/scripts/kleinfigur.mjs --fig=aspekt-klein-<name>
node .claude/skills/interaktive-aspekt-figur/scripts/breiten_check.mjs --fig=aspekt-klein-<name>
node .claude/skills/v013-verifikation/scripts/dom_harness.mjs InteraktivesSkript_WIP   # Nummern
```

`kleinfigur.mjs` übt jeden Regler (min/max/Mitte), jeden Schalter, Start/
Lauf/Reset und meldet Konsolenfehler, Beschriftungen ohne Formelsatz und
Elemente außerhalb der viewBox (Exit ≠ 0 bei Fehlern). **Sicht** (Screenshot,
hell/dunkel/Lupe) nur mit ausdrücklicher Freigabe des Nutzers
(`--screenshot=<pfad>`); hinsehen schlägt messen.

## Schritt 5 — Statisches Skript (Nutzervorgabe 2026-10-15)

### Fall A — statisches Äquivalent vorhanden

**Die Angleichung muss nicht dokumentiert werden.** Was die Kleinfigur über die
gedruckte Abbildung hinaus zeigt (Regler, Animation, zusätzliche Formeln im
Panel, Bedienhinweise oder erklärende Sätze in der Unterschrift), braucht
**keinen** P21-Eintrag — die Ausnahme ist in `InteraktivesSkript_WIP/chapters/CLAUDE.md`
festgehalten. Weiterhin gilt: die v0.13-Unterschrift wird übernommen, nicht
umgeschrieben; ändert sich der **Fließtext**, ist das eine gewöhnliche
Abweichung und P21-pflichtig. Fehler der Vorlage → `QUELLEN_FEHLER.md`.

### Fall B — kein statisches Äquivalent → statische Abbildung erzeugen

Die Figur bekommt eine Nummer — **im Druck muss es sie auch geben**, sonst
zeigen ab hier alle Abbildungsnummern und Querverweise der beiden Fassungen
auf Verschiedenes. Ohne die folgenden Schritte ist die Figur **nicht fertig**:

1. **Export** der Startansicht (erzeugt Bilddateien → **vorher Freigabe**):
   ```bash
   node .claude/skills/interaktive-kleinfigur/scripts/kleinfigur.mjs --fig=aspekt-klein-<name> \
        --export=InteraktivesSkript_WIP/bilder/<name>   # -> .svg .pdf .png, auf den Inhalt zugeschnitten
   ```
   `--set=key=wert,…` / `--aus=schalter,…` stellen die Druckansicht ein, falls
   sie vom Startzustand abweicht.
2. **WIP**: `<figure class="abbildung nur-druck" id="fig-<name>">` mit
   `<img class="grafik" style="width:…%" src="bilder/<name>.png">` und der
   statischen Unterschrift (ohne Bedienhinweise) direkt hinter den
   Platzhalter. **Alle drei Dateien committen**: das PNG referenziert das WIP,
   die PDF ist die Übergabe ans Druckskript (Punkt 4), das SVG die editierbare
   Quelle — das Druckskript liegt in einem anderen (privaten) Repo und hat
   sonst keinen Ort, von dem es die Datei holt.
3. **Nummern-Offsets nachziehen**: liegt hinter der neuen Abbildung **im
   selben Kapitel** ein Abschnitts-h2 mit absolutem `data-figure-offset`
   (Stand 2026-10-15: `ch_01_kreisbewegungen.html` 37, `ch_02_dynamik_drehbewegung.html`
   60), jeden davon **+1** — sonst vergibt das WIP eine Nummer doppelt.
   `grep -n 'data-figure-offset' InteraktivesSkript_WIP/chapters/*.html`;
   Ergebnis mit `dom_harness.mjs` gegenprüfen (Abbildungen +1, keine Doppel).
4. **P21-Eintrag** (Register `backlog/P21-statisches-skript-nachziehen.md`,
   Status **entschieden: nachziehen**, plus offene Sub-Task) — *jemand, der
   nicht dabei war, muss ihn umsetzen können*:
   - Zieldatei unter `Input/v0.13/…tex`, Stelle über ein `\label` oder einen
     wörtlichen Anker (keine Zeilennummer);
   - die Bilddatei: `InteraktivesSkript_WIP/bilder/<name>.pdf` (mit Commit),
     Ziel `PSkriptBilder/<name>.pdf`;
   - der **wörtliche** LaTeX-Block:
     ```latex
     \begin{figure}[H]
         \centering
         \includegraphics[width=0.6\textwidth]{<name>.pdf}
         \caption{<statische Unterschrift>}
         \label{fig:<name>}
     \end{figure}
     ```
   - Nummernwirkung: „alle folgenden Abbildungen des Kapitels +1" und welche
     `\ref` betroffen sind.
5. Steht die Figur im Register **P29** (aus dem Skill abbildungsluecken),
   dort den Eintrag auf „umgesetzt (WIP <commit>, v…)" setzen und den
   P21-Eintrag verlinken.

## Schritt 6 — Abschluss

Kleinschrittig committen (Datei + Register + Kapitel = `feat(figur)`, Version
MINOR +1; Fall B mit P21-Eintrag im selben Commit), README-Zahl der
interaktiven Figuren nachziehen (`docs(readme)`, `doku_drift_check.py`).
Nicht pushen ohne Freigabe.

## Fallstricke (aus dem Bau der Basis, real aufgetreten)

- `querySelector('svg')` in einer Figur mit Ablaufleiste trifft das Symbol des
  Play-Knopfs, nicht die Szene — die Basis greift über die ID.
- `setTexLabel` spiegelt vom Anker nur Attribute, keinen Inline-Stil: Farbe und
  Größe stehen deshalb auf der umschließenden `<g>` (`z.text` macht das).
- Eine erst nachträglich eingehängte Figur (Testlauf mit `--def`) ist von der
  Seiten-Typesetzung nicht erfasst — das Testskript setzt nach; an ihrer echten
  Stelle im Kapitel erledigt das der Seiten-Typeset.
- Register statisch importieren, nicht per `import()`: die Abbildungsnummer
  wird direkt nach dem Bau in die Unterschrift gesetzt.
