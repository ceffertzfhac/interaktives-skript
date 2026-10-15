---
name: abbildungsluecken
description: Stellen im interaktiven Skript finden, an denen eine Abbildung hilfreich wäre, es aber keine gibt, und dazu konkrete Abbildungen vorschlagen — die dann von anderen Skills umgesetzt werden (interaktive-kleinfigur, interaktive-aspekt-figur, v013-abbildungen). Jeder Vorschlag wird im Register backlog/P29-abbildungsluecken.md nachgehalten, bis die Abbildung im WIP UND im Druckskript steht. Nutzen bei „wo fehlen Abbildungen", „welche Stellen bräuchten ein Bild", „Abbildung vorschlagen", „Abschnitt anschaulicher machen", oder um den Stand der neuen Abbildungen zu prüfen.
---

# Abbildungslücken finden, vorschlagen, nachhalten

Diese Skill **schlägt vor und hält nach — sie baut nicht.** Umgesetzt wird von
anderen Skills. Ihr eigentlicher Wert ist das Register
`backlog/P29-abbildungsluecken.md`: eine neue Abbildung verschiebt in **beiden**
Fassungen alle folgenden Abbildungsnummern des Kapitels, also darf keine
zwischen WIP und Druckskript verloren gehen (Nutzervorgabe 2026-10-15:
*„muss unbedingt nachgehalten werden"*).

Nur `InteraktivesSkript_WIP/`, `backlog/` und `.claude/` verändern; `Input/`
ist lesend.

## Schritt 1 — Kandidaten (nicht das ganze Skript lesen)

```bash
python3 .claude/skills/abbildungsluecken/scripts/kandidaten.py ch_01_02 --top 15   # ein Fragment
python3 .claude/skills/abbildungsluecken/scripts/kandidaten.py --top 20            # alles
```

Das Skript läuft über die Fragmente und listet Unterabschnitte und Kästen
**ohne** Abbildung sowie lange bildlose Stücke zwischen zwei Abbildungen,
sortiert nach Punkten (Länge, Dichte anschaulicher Begriffe wie Kraft/Winkel/
Bahn/Feld, Formeldichte, Signale wie „stellen Sie sich vor"). Zusammenfassungen
und Lernziele sind ausgenommen, Stellen aus P29 (auch abgelehnte) ausgeblendet.
**Die Punkte sind ein Filter, kein Urteil.** Erst dann die Kandidaten lesen —
gezielt die genannte Stelle im Fragment, nicht das ganze Fragment.

## Schritt 2 — Beurteilen

Eine Abbildung lohnt sich, wenn der Text etwas **Räumliches, Gerichtetes oder
Verlaufendes** beschreibt, das man sich sonst selbst zeichnen müsste:
Kraftansatz mit mehreren Kräften, Geometrie (Winkel, Zerlegung, Bezugssystem),
Feldlinien, Bewegungsablauf, Diagrammverlauf, Versuchsaufbau. Sie lohnt sich
**nicht** für reine Definitionen, Herleitungen ohne Geometrie oder Stellen, an
denen eine Abbildung zwei Absätze vorher schon dasselbe zeigt (dann Verweis
statt neuer Abbildung). Fragen, die ein Vorschlag beantworten muss:

1. **Was genau zeigt sie?** (Elemente, Beschriftungen mit den Symbolen des
   Textes, Startwerte — so konkret, dass jemand sie zeichnen kann.)
2. **Welche Textstelle trägt sie?** (wörtlicher Anker: erste Worte des Absatzes.)
3. **Statisch oder interaktiv?** Interaktiv nur, wenn ein Parameter etwas
   lehrt („was passiert, wenn der Winkel wächst?"). Dann: **Kleinfigur**
   (eine Szene, wenige Regler, keine Sim) oder **Aspekt-Figur** (eine
   Stand-alone-Sim/ein Motor kann es schon — `src/figures/CLAUDE.md`,
   Motor-Tabelle, und `Input/Simulationen/`).
4. **Gibt es etwas wiederzuverwenden?** Bestehende Abbildung oder Figur
   (Memory „Vorlagen wiederverwenden — vorher prüfen"): eine vorhandene
   Kleinfigur/Aspekt-Figur mit anderem Startwert ist billiger als eine neue.

## Schritt 3 — Vorschlagen (eine Rückfrage)

Dem Nutzer die besten Vorschläge in **einer** AskUserQuestion
(`multiSelect: true`) vorlegen, je Option: Stelle, Bildidee in einem Satz,
statisch/klein/aspekt. Nicht mehr als vier pro Runde; der Rest kommt als
`vorgeschlagen` ins Register und kann später angenommen werden.

## Schritt 4 — Ins Register (für JEDEN Vorschlag, auch abgelehnte)

Eintrag in `backlog/P29-abbildungsluecken.md` nach dem Format dort:
- angenommen → Status `angenommen · <Datum>`, Umsetzungs-Skill benannt;
- abgelehnt → Status `abgelehnt · <Datum> (<Grund>)` — bleibt stehen, damit
  die Stelle nicht wieder vorgeschlagen wird;
- offen gelassen → `vorgeschlagen · <Datum>`.

`**Stelle:**` muss **Datei und Titel exakt** wie im HTML tragen (Kasten:
`data-title`, Abschnitt: Überschrift mit Nummer) — daran erkennt
`kandidaten.py` geführte Stellen. Den `BACKLOG.md`-Index (Zeile P29)
nachziehen: Zahl der Einträge je Status.

## Schritt 5 — Übergabe an den umsetzenden Skill

| Umsetzung | Skill | statische Fassung |
|---|---|---|
| interaktiv, klein | `interaktive-kleinfigur`, **Fall B** | `kleinfigur.mjs --export` (SVG/PDF/PNG) |
| interaktiv, Motor/Sim vorhanden | `interaktive-aspekt-figur` | dieselbe Exportfunktion: `kleinfigur.mjs --fig=<aspekt-id> --export=…` (sie fotografiert `svg.aspekt-svg` jeder Figur) |
| nur statisch | Zeichnung (SVG oder TikZ), Einbau nach `v013-abbildungen` | PNG fürs WIP, PDF/TikZ fürs Druckskript |

In **jedem** Fall gelten die Pflichten aus `interaktive-kleinfigur` Schritt 5,
Fall B — sie sind der Grund für dieses Register:
1. statische Abbildung im WIP (`.nur-druck` bei interaktiven, sonst normal);
2. absolute `data-figure-offset` später im Kapitel **+1**
   (`grep -n data-figure-offset InteraktivesSkript_WIP/chapters/*.html`);
3. **P21-Eintrag** mit Zieldatei, `\label`/Anker, Bilddatei und wörtlichem
   `figure`-Block, Status „entschieden: nachziehen", plus offene Sub-Task;
4. hier: Status `umgesetzt · <Datum> (WIP <commit>, v…)` und Verweis
   `→ P21-<…>` in die Druck-Zeile.

## Schritt 6 — Nachhalten

```bash
python3 .claude/skills/abbildungsluecken/scripts/kandidaten.py --register
```

meldet Einträge ohne Status, `umgesetzt`/`erledigt` ohne P21-Verweis und
`erledigt` mit offenem Druck-Haken. **Erledigt** ist ein Eintrag erst, wenn
der P21-Eintrag druckseitig abgehakt ist (Gegenprüfung nach `v013-verifikation`
auf beiden Seiten: gleiche Abbildungszahl, gleiche Nummer an derselben
Stelle). Diese Prüfung bei jedem Lauf der Skill und vor jedem Push ausführen.

## Abschluss

Register-Änderungen als `docs(backlog): P29 …` committen (eigener kleiner
Commit), die Umsetzung kommt mit ihrem eigenen Skill. Nicht pushen ohne
Freigabe.
