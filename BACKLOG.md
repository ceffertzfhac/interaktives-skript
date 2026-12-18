# Backlog — InteraktivesSkript_WIP

Entstanden aus dem initialen Code-Review (Stand: Legacy/WIP-Split). Ziel: Modernisierung nach State-of-the-art Web-Dev in den Dimensionen **Performanz, Aktualität, Wartbarkeit** und – besondere Priorität – **Token-Effizienz beim Arbeiten im WIP** (Kosten für Agenten-Edits).

> **Skalierbarkeits-Vorgabe (hard constraint):** Das finale Skript wird **deutlich größer** — ein *komplettes* Skript mit **15+ Kapiteln** und **vielen weiteren Abbildungen**; das klassische PDF-Skript hat **fast 400 Seiten**, d. h. auch der Prosa-Umfang ist in dieser Größenordnung. Stand **bei Entstehung dieses Backlogs** (Legacy/WIP-Split): ~9 Abschnitte, 11 interaktive Figuren, eine 2787-Zeilen-`script.js` und eine 1558-Zeilen-`index.html`. Stand **2026-07-30**: 17 Kapitel-Fragmente, 16 interaktive Aspekt-Figuren auf vier Motoren, keine `script.js` mehr (modularisiertes ESM), `index.html` 352 Zeilen (reine Shell) — die Monolith-Punkte sind also erledigt, die Skalierungs-Vorgabe bleibt. Die heutige Monolith- + Copy-Paste-pro-Figur-Architektur skaliert *nicht* dorthin (`script.js` → Zehntausende Zeilen, Figuren-Familien vervielfachen sich, `index.html` → Zehntausende Zeilen Prosa, nicht mehr in einem Edit-Context handhabbar). **Jedes Architektur-Item ist gegen das ~400-Seiten-/15+-Kapitel-Ziel zu bewerten; Hinzufügen eines Kapitels/ einer Figur muss O(1) Dateien und kleine Token-Kosten sein, nicht O(Größe-der-Gesamtdatei). Modularisieren muss sowohl Figuren-Logik *als auch* Prosa-Inhalt.**

Alle Änderungen **nur in `InteraktivesSkript_WIP/`**. `InteraktivesSkript_legacy/` bleibt eingefrorene Referenz.

Legende: Aufwand S/M/L · Risiko niedrig/mittel/hoch · Gewinn bezieht sich auf Laufzeit (L) bzw. Token/Edit (T)

---

## Diese Datei ist der Index

**Ein Item = eine Datei in `backlog/`.** Hier stehen nur Titel, Status und ein
Satz dazu — die Details, Begründungen und Sub-Tasks liegen in der jeweiligen
Datei (P18-6: das ganze Backlog auf einmal zu laden kostete ~33k Token, davon
rund 60 % abgeschlossene Historie).

Die Zahlen in „Sub-Tasks" sind **erledigt/offen**. Dateien **nicht umbenennen** —
die Links hier zeigen auf den Pfad.

### Offen

| Item | Sub-Tasks | Worum es geht |
|---|---|---|
| [P12 — Komplett-Integration aller noch fehlenden v0.13-Inhalte](backlog/P12-restliche-v013-inhalte.md) | 37/4 | Prosa vollständig (114/114 Unterabschnitte); Abb. 1.24 Atwood (v1.59.0), 1.25 Umlenkrollen (v1.60.0), 1.71/1.72 Rollbewegung (v1.62.0) und der Stoß in 1.7.1 (v1.63.0, unnummeriert) und Abb. 2.4 parallele Leiter (v1.66.0, Kleinfigur) interaktiv; Vorwort (v1.64.0) und Stichwortverzeichnis (v1.65.0) stehen; offen: interaktive Figuren je Abschnitt, Quasi-Content, Asset-Pipeline, Verifikation |
| [P21 — Druckskript und interaktives Skript synchron halten](backlog/P21-statisches-skript-nachziehen.md) | 15/1 | **Pflichtregister:** jede inhaltliche Abweichung des WIP von v0.13 bekommt hier einen abhakbaren Eintrag (Regel in der Wurzel-`CLAUDE.md`); Stand 2026-10-15: **alles druckseitig nachgezogen** (Quell-Repo `da24e5f`…`c24854d`, nummernneutral gegengeprüft, gepusht 2026-12-05); P21-13 (Abb. 1.71/1.72 interaktiv) ohne Druckfolge; das Register bleibt für künftige Abweichungen; P21-14 (Vorwort) und P21-15 (Indexbegriffe) im Quell-Repo erledigt 2026-12-09 (`8e6118a`, `c81ab0e`); **offen: P21-16** PDF-Neubau, nur mit TeX Live 2023 (VM) |
| [P26 — Sync-Schuld Quelle → WIP nachziehen](backlog/P26-quelle-nach-wip-nachziehen.md) | 4/1 | **Gegenrichtung zu P21.** Runde `1c64edd`→`e764b98`: Anhang A übernommen (P26-4, v1.58.0, klickbare Entscheidungsbäume); offen nur der Kastenstandard (P26-5, Design, Host) — danach Anker setzen |
| [P29 — Abbildungslücken: neue Abbildungen vorschlagen und nachhalten](backlog/P29-abbildungsluecken.md) | 1/0 | **Pflichtregister** für neue Abbildungen ohne Druck-Gegenstück (Skill `abbildungsluecken`): vom Vorschlag bis WIP **und** Druckskript; P29-1 Stoß 1.7.1 (bewusst nur interaktiv) |
| [P13 — Text- & Formel-Marker für Studierende](backlog/P13-marker-und-notizbuch.md) | 13/6 | 6 Textmarkerfarben (Reihen je Farbpalette und Modus seit v2.0.1, P13-6), persistent, lokal oder global einstellbar; Formelzeilen seit v1.72.0 (P13-3); Radierer, Rückgängig, Farbleiste bei Auswahl seit v1.73.0 (P13-5); Druck mit Markierungen seit v2.1.0 (P13-7); Sichern/Löschen/verwaiste seit v2.2.0 (P13-9); Notizbuch-Ansicht seit v2.3.0 (P13-N1); Einträge mit gesetzter Formelzeile, Satz, Sprung und Rückweg seit v2.4.0 (P13-N2); Notizen an Markierungen und freie Notizen mit Formeln seit v2.5.0 (P13-N3a), als Karten am Rand seit v2.6.0 (P13-N3b); eigene Farbnamen und #tags in Notizen seit v2.7.0 (P13-N7); plus Notizbuch als Sammelansicht der Markierungen mit Rand- und freien Notizen (P13-N); Klärung P13-0 und P13-N0 erledigt 2026-12-14 |
| [P30 — Neue Simulationen aus dem Sim-Projekt einbauen](backlog/P30-simulationen-einbauen.md) | 0/5 | Mechanismus, der neue Sims/Animationen aus `Projects_InteraktiveSimulation` erkennt (Kopie in `Input/` hinkt 6 Sims hinterher) und an passender Stelle einbaut; Klärung P30-0 steht aus |
| [P16 — Wurf-/Fall-Figuren interaktiv (Kap. 1.1)](backlog/P16-wurf-fall-figuren.md) | 18/1 | alle Figuren stehen, automatisiert verifiziert (P16-10) und gesichtet (P16-11, Dezimalkomma-Fix v1.57.19); offen nur optische Geschmacksfragen (P16-12) |
| [P6 — Cross-Referenzing & Verweissystem („Karte der Physik")](backlog/P6-cross-referenzing.md) | — | großes Paket, noch Vision: einheitliches datengetriebenes Verweismodell statt heutiger Ad-hoc-Mechanismen |
| [P3 — Offene Punkte aus der Verifikation Kapitel 1.4](backlog/P3-verifikation-kapitel-1.4.md) | 16/1 | offen nur noch die Browser-Phasen (Wort-für-Wort gegen PDF, Druck, Sicht) |
| [P25 — Restpunkte der Design-Angleichung](backlog/P25-design-angleichung-restpunkte.md) | 2/6 | nach v1.45.0–v1.48.0: Stern-Kollision `motivation`/`wichtig` (E1), Lupe Kopfleiste/„Beispiel“ (P25-6), Textmarker-Symbol neben Stift (P25-7); Suchmarkierung jetzt Teal (P25-8, v1.70.1), Web-Entsprechung für `\point` (F3), Icon-Größe und Schatten als benannte Divergenzen; `lernziel` ist seit v1.49.0 in Gebrauch |
| [P19 — Doku-Hygiene: Restbefunde aus dem Review nach P18](backlog/P19-doku-hygiene.md) | 5/8 | P19-1..4 erledigt (`gcN` als abgelöst markiert, eine Quelle je Tatsache, Verifikations-O(n)-Muster aufgelöst, Drift-Wächter `doku_drift_check.py`); offen nur noch P19-5 Beobachtungsposten (`src/CLAUDE.md`-Größe, `CHANGES`-Rolle — triggert bei >20 KB) |
| [P-Aspekt-Bus — Abb. 1.2 Strichmännchen als Mitfahrer](backlog/PA-aspekt-bus-strichmaennchen.md) | 0/3 | **niedrige Priorität** (Nutzervorgabe 2026-10-14) — Ausbau der Busfahrt-Figur (Kap. 1.1) |

### Erledigt

| Item | Sub-Tasks | Worum es ging |
|---|---|---|
| [P27 — Interaktive Figuren rasten beim Scrollen ein](backlog/P27-scroll-snap-figuren.md) | 4/0 | Scroll-Snap `proximity` unter der Kopfleiste (v1.51.0, Sprünge ausgenommen v1.64.1); Gegenmessung 515/515 grün, bei reduzierter Bewegung bewusst unverändert (2026-12-14) |
| [P28 — Formelsatz in SVG-Diagrammen](backlog/P28-formelsatz-in-diagrammen.md) | 6/0 | alle acht Motoren setzen Beschriftungen per MathJax (`setTexLabel`, kein `foreignObject`, v1.57.0–v1.57.17); Design-System `## 4` nachgetragen (P28-5, 2026-12-09); Sim-Repo läuft dort als I18 |
| [P5 — Bekannte Fehler (Interaktivität / Shell)](backlog/P5-bekannte-fehler.md) | 10/0 | zuletzt: Live-Fassung hing auf v1.57.18, weil der Pages-Lauf vom 05.12. scheiterte — neu gepusht, Lauf grün, live v1.68.6 (P5-10) |
| [P15 — Weiße Hintergründe aus Nicht-Foto-Abbildungen entfernen](backlog/P15-weisse-hintergruende.md) | 7/0 | per CSS gelöst (v1.58.1): hell `multiply` mit Papier/Kasten, dunkel Fotos nicht mehr invertiert; Fotos tragen `class="grafik foto"` |
| [P24 — Schiene „Auf dieser Seite“: Piktogramme statt langer Texte](backlog/P24-schiene-piktogramme.md) | 6/0 | Piktogramm je Typ + Nummer + Kurztitel, auf zwei Zeilen geklemmt; 182 Einträge, davon 0 mit rohem LaTeX und 0 über zwei Zeilen |
| [P22 — Ladezeit: Bilder und MathJax beim Seitenstart](backlog/P22-ladezeit-und-assets.md) | 7/0 | 38,9 MB → 0,8–2,8 MB, drei volle Typeset-Durchgänge auf einen reduziert, dann seitenweises Setzen: Startseite fertig nach 1,0 s statt 7,7 s (lokal) |
| [P23 — Startzustand: Roh-Flash, letzte Seite, robustes Fragment-Laden](backlog/P23-startzustand.md) | 3/0 | Ladeblende bis der Startzustand steht (0 Frames mit rohem LaTeX statt ~5 s), zuletzt gelesene Seite aus `localStorage`, Wiederholversuch + sichtbarer Fehler beim Fragment-Laden |
| [P17 — Weitere interaktive Figuren aus Kap. 1.1](backlog/P17-weitere-figuren-kap-1.1.md) | 5/0 | Abb. 1.8, 1.10 und 1.15 interaktiv (1.15 auf dem `ableitung`-Motor); verifiziert über P16-10/P16-11 (2026-10-14) |
| [P0 — Quick Wins & Risikoreduktion](backlog/P0-quick-wins.md) | 7/0 | kleine, risikoarme Aufräumarbeiten |
| [P1 — Struktur & Token-Effizienz](backlog/P1-struktur-token-effizienz.md) | 9/0 | Modularisierung, Figuren-Fabrik, Globals einfrieden |
| [P2 — Aktualität, Responsivität, A11y](backlog/P2-aktualitaet-responsiv-a11y.md) | 8/0 | Tablet-Breakpoint, echte Buttons, `lang`, Safari-Workaround |
| [P4 — Abschnitt 1.5 fertig migrieren](backlog/P4-abschnitt-1.5-migrieren.md) | 13/0 | v0.13 „Dynamik der Drehbewegung und Rotation starrer Körper" |
| [P7 — Kapitel 0 („Grundlagen") migrieren](backlog/P7-kapitel-0-grundlagen.md) | 10/0 | Migration + QR-Druck + Druck-Auswahl-Dropdown + Sim-Link zur Stand-alone-Sim je Aspekt-Figur |
| [P8 — Inhaltsverzeichnis: 3-stufige Hierarchie](backlog/P8-inhaltsverzeichnis-hierarchie.md) | 6/0 | Themenkomplex → Kapitel → Abschnitt |
| [P9 — Schiene gefenstert](backlog/P9-schiene-gefenstert.md) | 3/0 | Vorgänger + aktives Kapitel + Nachfolger |
| [P10 — Fortschrittsleiste in der Top-Bar](backlog/P10-fortschrittsleiste.md) | 2/0 | je nach Platz kürzen/strecken |
| [P11 — Schmaler Header (≤ 1024 px)](backlog/P11-schmaler-header.md) | 2/0 | Brand verdichten + Width-Buttons S/M/L |
| [P20 — Hover-Erklärungen für Icon-Bedienelemente](backlog/P20-hover-tooltips.md) | 5/0 | `src/tooltip.js` löst `title` ab; 116 Elemente, Hover **und** Tastaturfokus |
| [P14 — Formel-Überstand je Width-Modus](backlog/P14-formel-ueberstand.md) | 5/0 | Mess-Werkzeug (Stufe 4b) + Behebung; 0 Übersteher in allen Modi, gegen Spalte und Boxrand |
| [P18 — Dokumentations-Architektur context-freundlich umbauen](backlog/P18-doku-architektur.md) | 8/0 | Wurzel-`CLAUDE.md` −82 %, Subsystem-Doku in verschachtelte `CLAUDE.md`, Doku-Index, Backlog-Split |
| [P-Aspekt-Figuren — Optik & Interaktion (Kap. 1.4)](backlog/PA-aspekt-figuren-optik.md) | 12/0 | ω-Regler, kapitelkonsistente CVD-Palette, Stoppuhr, Vektorstrichstärken-Regel, neue Figuren 1.46–1.51, Pause-Design in der Runbar |

### Grundlage

| Datei | Inhalt |
|---|---|
| [Zielarchitektur (skalierbar auf 15+ Kapitel)](backlog/zielarchitektur.md) | die Struktur, gegen die alle Architektur-Items zu bewerten sind — leitet die P1-Items |

---

## Reihenfolge

P0–P2, der ursprüngliche Fahrplan, sind erledigt. Heute gilt: **die Tabelle
„Offen“ ist nach Vorrang sortiert** — oben steht, was als Nächstes dran ist,
unten das Zurückgestellte (P-Aspekt-Bus, Nutzervorgabe 2026-10-14).
`/session-start` schlägt das erste nicht blockierte Item dieser Tabelle vor
(„in Arbeit“ vor „offen“). P21 und P29 sind **Pflichtregister** ohne Ende:
sie stehen „in Arbeit“, solange es Einträge gibt, und sind kein Arbeitspaket
für sich.

Vor jedem Struktur-Refactor: Legacy-Ordner als Referenz sicher, Änderungen im Browser pro Figur verifizieren (`python3 -m http.server` aus `InteraktivesSkript_WIP/`).

---

## Ein Item hinzufügen

Neue Datei `backlog/PNN-<slug>.md` mit `## PNN — Titel` als erster Überschrift
(plus dem Kommentar-Header der bestehenden Dateien) und direkt darunter den
Feldern `- Status: offen`, `- Angelegt: JJJJ-MM-TT`, `- Begonnen: –`,
`- Erledigt: –` (Grundlage der Metriken von `/session-start`; bei jedem
Statuswechsel nachziehen, s. Arbeitsregel „Backlog sofort nachziehen“ in
`CLAUDE.md`), dann **eine Zeile** in der passenden Tabelle oben. Der Index darf nicht mit den Items mitwachsen — je Item
höchstens eine Zeile, Details gehören in die Item-Datei.
