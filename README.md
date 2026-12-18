# Interaktives Physik-Skript — Drehbewegungen auf Kreisbahnen

[![GitHub Pages](https://github.com/ceffertzfhac/interaktives-skript/actions/workflows/pages.yml/badge.svg)](https://github.com/ceffertzfhac/interaktives-skript/actions/workflows/pages.yml)

Ein Vorlesungsskript, das man **anfassen** kann: Statt statischer Abbildungen
stehen im Text interaktive Grafiken, in denen sich Größen wie Ort, Zeit, Winkel
oder Felder verstellen lassen und Vektoren, Bahnkurven und Diagramme sofort
mitlaufen. Entstanden für die Physik-Vorlesung im Fachbereich 8 der
**FH Aachen** (Prof. Dr. rer. nat. C. Effertz).

**→ [Skript öffnen](https://ceffertzfhac.github.io/interaktives-skript/)**

> ### ⚠️ Prototyp
>
> Dieses Skript ist ein **Prototyp** — und zwar in beidem: in der technischen
> Umsetzung **und in den Inhalten**. Texte, Formeln, Abbildungen und
> Simulationen sind ein **Arbeitsstand**, keine fertige, redigierte
> Ausarbeitung. Rechne mit Fehlern, Lücken, provisorischen Formulierungen und
> Abschnitten, die sich noch grundlegend ändern. Nichts davon ist als
> abgeschlossenes Lehrmaterial zu verstehen. Siehe
> [`DISCLAIMER.md`](DISCLAIMER.md).

![Screenshot: Abschnitt 1.4.1 mit der interaktiven Kreisbahn-Figur](.github/readme-screenshot.png)

## Was drin ist (Arbeitsstand)

- **Vorwort, vier Themenkomplexe, ein Anhang und ein Stichwortverzeichnis** (Stand: 20 Kapitel-Fragmente, aus dem
  LaTeX-Skript `v0.13` transkribiert): **TK 0** Grundlagen, **TK 1** Mechanik
  (Kinematik, Dynamik, Bezugssysteme/Scheinkräfte, Stöße, Gravitation,
  Drehbewegung/Kreisbahnen), **TK 2** Elektromagnetismus, **TK 3** Schwingungen
  & Wellen, **Anhang A** Systematisches Lösen von Physikaufgaben — dessen sechs
  Entscheidungsbäume sind klickbar und führen direkt in das passende Kapitel —
  Formeln in LaTeX-Satz (MathJax), Kästen für Lernziel, Beispiel,
  Rechenbeispiel, Wichtig, Zusammenfassung, Aufgabe und Bemerkung — wo die
  Vorlage ein Lernziel setzt, steht es am Anfang des Abschnitts.
- **35 interaktive Aspekt-Figuren** auf zwölf Motoren: `kreisbewegung`
  (2D, Abb. 1.10 und 1.38–1.51), `kreis_spiral` (ISO-3D, Abb. 1.57–1.59),
  `grundbegriffe` (2D, Abb. 1.1), `bus_weg_zeit` (Abb. 1.2),
  `federpendel` (harmonische Schwingung, Abb. 1.8 und Abschnitt 3.1.5),
  `freier_fall` (freier Fall und senkrechter Wurf, Abb. 1.3–1.7, dazu das
  Geschwindigkeits-Zeit-Diagramm des senkrechten Wurfs, Abb. 1.19) und
  `schraeger_wurf` (Flugbahn mit den beiden Weg-Zeit-Diagrammen, Abb. 1.9, die Bahnkurve \(y(x)\), Abb. 1.14, Orts- und Geschwindigkeitsvektor mit umschaltbarem Ursprung, Abb. 1.18, und die Geschwindigkeits-Zeit-Diagramme \(v_y(t)\)/\(v_x(t)\), Abb. 1.20) und `ableitung`
  (Sekante, Tangente und der Grenzübergang, Abb. 1.15), `atwood` (Atwood'sche
  Fallmaschine mit Kraftpfeilen und v(t), Abb. 1.24), `umlenkrollen`
  (Kräftegleichgewicht mit zwei Rollen und drei Massen, Abb. 1.25), `rollen`
  (Rollbewegung auf der schiefen Ebene mit Kräften, Drehmoment und v(t), Drehachse
  im Auflagepunkt bzw. im Schwerpunkt, Abb. 1.71 und 1.72) und `stoss`
  (zentraler elastischer Stoß zweier Gleiter mit den Spezialfällen des Textes,
  unnummeriert in Abschnitt 1.7.1) — dazu die erste **Kleinfigur** ohne eigenen
  Motor (Kraft zwischen parallelen Leitern, Abb. 2.4) — mit Reglern,
  Ablaufsteuerung, Analyse-Werten und Vergleichskurven; je Figur ein Link zur
  zugehörigen vollständigen Stand-alone-Simulation.
- **Lesekomfort**: Kapitelnavigation mit Seitenfortschritt, Inhaltsverzeichnis
  und Volltextsuche über das ganze Skript (Lupe in der Kopfleiste, Strg+K;
  Sprung an die Fundstelle mit markiertem Suchwort), Stichwortverzeichnis mit allen Begriffen des Druckindex (Sprung an
  die Fundstelle), drei Spaltenbreiten, fünf Textgrößen, Dunkelmodus, wählbare
  Farbpaletten (auch CVD).
- **Textmarker** (im Aufbau, seit v1.69.0): Wörter, Wortgruppen und Formeln im
  Fließtext in sechs Textmarkerfarben markieren — nur an der Stelle oder für
  dasselbe Wort im ganzen Skript —, dazu einzelne Zeilen abgesetzter Formeln
  (seit v1.72.0, auf Wunsch samt allen Verweisen auf ihre Nummer), im Browser
  gespeichert; mit Radierer, Rückgängig und auf Wunsch einer Farbleiste an
  jeder Textauswahl (v1.73.0), Farbtöne passend zur gewählten Farbpalette
  (v2.0.1). Markierungen lassen sich mitdrucken (v2.1.0) und als Datei
  sichern und wieder einspielen (v2.2.0). Mit dem Textmarker ist das Skript
  bei Version 2. Ein **Notizbuch** (seit v2.3.0, im Aufbau) zeigt alle
  Markierungen als Vollbild-Ansicht mit Suche, nach Abschnitt geordnet;
  seit v2.4.0 mit gesetzten Formelzeilen, dem Satz um ein markiertes Wort,
  Sprung zur Stelle und zurück sowie einer Auswahl, welche Farben ins
  Notizbuch gehen. Seit v2.5.0 lassen sich dort eigene Notizen schreiben,
  zu einer Markierung oder frei, mit Formeln zwischen `$…$`; seit v2.6.0
  stehen sie auch als Karten am Seitenrand neben ihrer Markierung (auf dem
  Tablet als Symbol). Seit v2.7.0 bekommen die Farben auf Wunsch eigene
  Namen (etwa Gelb = „noch lernen“), und `#tags` in Notizen lassen sich im
  Notizbuch filtern. Randnotizen ohne Markierung folgen (`BACKLOG.md`,
  P13-N3c).
- **Gemeinsame Gestaltung mit dem gedruckten Skript** (seit v1.48.0): dieselben
  Schriften wie im LaTeX-Satz (TeX Gyre Pagella und Heros — die OpenType-
  Fassungen von Palatino und Helvetica, selbst gehostet, kein Fremd-CDN), die
  Rollen-Farbpalette und der Akzentbalken des Kastensystems, die gemeinsame
  Piktogramm-Bibliothek und das Emblem des Lehr- und Forschungsgebiets im Kopf.
  Der Soll-Zustand steht im Design-System-Repo `physik-design-system`.
- **Druckansicht** mit QR-Codes, die vom Papier zurück zur jeweiligen
  interaktiven Grafik führen.

Das Skript wächst auf **15+ Kapitel**; der aktuelle Stand ist ein
Ausschnitt daraus. Geplantes und Offenes steht in [`BACKLOG.md`](BACKLOG.md).

## Lokal starten

Es gibt **nichts zu bauen** — kein Paketmanager, kein Bundler, kein Build-Schritt.
Ein beliebiger statischer Server genügt:

```bash
cd InteraktivesSkript_WIP
python3 -m http.server 8000
# http://localhost:8000/ öffnen
```

> **Wichtig:** Die Kapiteltexte werden zur Laufzeit per `fetch()` nachgeladen.
> Ein Doppelklick auf `index.html` (`file://`) zeigt deshalb nur das leere
> Grundgerüst — es braucht einen `http(s)`-Server. MathJax kommt von einem CDN,
> für den Formelsatz ist also eine Internetverbindung nötig; die Schriften
> liegen dagegen im Repo (`InteraktivesSkript_WIP/src/fonts/`).

## Aufbau des Repositorys

| Pfad | Inhalt |
|---|---|
| `InteraktivesSkript_WIP/` | **die Site** — hier finden alle Änderungen statt |
| `InteraktivesSkript_WIP/index.html` | Grundgerüst (Kopfleiste, Overlays, Kapitel-Platzhalter) |
| `InteraktivesSkript_WIP/chapters/` | 20 HTML-Fragmente (Vorwort, TK 0–3, Anhang A, Stichwortverzeichnis), zur Laufzeit eingehängt |
| `InteraktivesSkript_WIP/src/` | ES-Module: `main.js` + Kern, Seiten, Shell, Druck, `figures/` (12 Motoren + 35 Aspekt-Figuren) |
| `InteraktivesSkript_WIP/bilder/` | statische Abbildungen (auch Druck-Fallback) |
| `BACKLOG.md` | Roadmap und offene Punkte (Index; ein Item je Datei in `backlog/`) |
| `DOKUMENTATION.md` | Index aller Dokus mit „lies das, wenn …" — der Einstieg |
| `CLAUDE.md` | Arbeitsregeln + Wegweiser; die Subsystem-Details stehen in je einer `CLAUDE.md` neben dem Code (`chapters/`, `src/`, `src/figures/`) |

## Technik

Reines HTML/CSS/**Vanilla JavaScript** als native ES-Module, ohne Framework und
ohne Build-Schritt — bewusst so entschieden, damit das Skript ohne Toolchain
wartbar und langlebig bleibt. Alle Grafiken sind handgeschriebenes SVG/DOM.
Fremdcode: **MathJax v3** (Formelsatz, per CDN) und **qrjs2** (QR-Codes im
Druck, lokal unter `src/vendor/`).

Eine Figur oder ein Kapitel hinzuzufügen kostet bewusst nur **eine Datei plus
eine Zeile** — die Anleitungen dazu liegen im Repository:

- [`MIGRATION_v0.13_nach_HTML.md`](InteraktivesSkript_WIP/MIGRATION_v0.13_nach_HTML.md) — ein Kapitel aus dem LaTeX-Skript übernehmen
- [`INTERAKTIVE_ASPEKT_FIGUREN.md`](InteraktivesSkript_WIP/INTERAKTIVE_ASPEKT_FIGUREN.md) — eine interaktive Figur bauen
- [`VERIFIKATION_kapitel_1.4.md`](InteraktivesSkript_WIP/VERIFIKATION_kapitel_1.4.md) — Prüfplan für ein migriertes Kapitel

## Veröffentlichung

Der Workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml)
veröffentlicht `InteraktivesSkript_WIP/` bei jedem Push auf `main` als GitHub
Pages. Er lässt sich unter *Actions → GitHub Pages → Run workflow* auch manuell
aus einem anderen Branch auslösen.

## Mitwirken

Fehler und Verbesserungsvorschläge gern als
[Issue](https://github.com/ceffertzfhac/interaktives-skript/issues). Bei
Änderungen: kleine, thematisch getrennte Commits, deutsche Commit-Messages,
und vor größeren Umbauten ein Blick in `CLAUDE.md` und die Runbooks oben.

> Das Quellmaterial (LaTeX-Fassung des Skripts, Stand-alone-Simulationen,
> eingefrorener Alt-Stand) liegt in einem lokalen `Input/`-Ordner und ist
> **bewusst nicht Teil dieses Repositorys**.

## Haftungsausschluss

Lehr- und Übungsmaterial im **Prototyp-Stadium**, bereitgestellt „wie besehen"
— **ohne Gewährleistung und ohne Haftungsübernahme**. Insbesondere sind die interaktiven Simulationen
didaktisch vereinfachte Modelle und liefern **keine** physikalisch belastbaren
Berechnungen; das Skript ersetzt weder die Vorlesung noch die offiziellen
Veranstaltungsunterlagen. Vollständiger Text: **[`DISCLAIMER.md`](DISCLAIMER.md)**.

## Lizenz

[![Lizenz: CC BY-NC-SA 4.0](https://img.shields.io/badge/Lizenz-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de)

**[Creative Commons Namensnennung – Nicht kommerziell – Weitergabe unter
gleichen Bedingungen 4.0 International](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de)**
(CC BY-NC-SA 4.0), siehe [`LICENSE`](LICENSE). Das gilt für Texte, Abbildungen
und Quellcode dieses Repositorys.

Kurz gefasst: Weitergabe und Bearbeitung sind erlaubt, wenn **Urheber und
Lizenz genannt** werden, die Nutzung **nicht kommerziell** erfolgt und
Bearbeitungen **unter derselben Lizenz** weitergegeben werden.

Namensnennung z. B.: *„Interaktives Physik-Skript – Drehbewegungen auf
Kreisbahnen" von C. Effertz, FH Aachen, lizenziert unter CC BY-NC-SA 4.0.*

Nicht von dieser Lizenz erfasst sind eingebundene Fremdkomponenten, die unter
ihren eigenen Lizenzen stehen: **MathJax** (Apache-2.0) und **qrjs2** (MIT,
siehe `InteraktivesSkript_WIP/src/vendor/README.md`).
