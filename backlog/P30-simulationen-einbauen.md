<!-- Teil von ../BACKLOG.md (Index). Nicht umbenennen: der Index verlinkt diesen Pfad. -->
## P30 — Neue Simulationen und Animationen aus dem Sim-Projekt an passender Stelle einbauen

- Status: offen
- Angelegt: 2026-12-18
- Begonnen: –
- Erledigt: –

Eingetragen 2026-12-18 nach Nutzervorgabe: *„wir brauchen übrigens auch einen
Mechanismus, der neue Simulationen oder Animationen aus dem Projekt
Simulationen in das Skript an sinnvoller Stelle einbaut.“*

**Ausgangslage (2026-12-18):**
- Die Simulationen entstehen im Repo `Projects_InteraktiveSimulation`
  (Nachbarordner auf dieser VM, letzter Commit `9cf2d3b` vom 2026-12-16).
  Das Skript kennt sie nur über die Kopie `Input/Simulationen/` vom
  2026-07-23 — die ist veraltet: Im Sim-Repo stehen 22 `Project_*`, in der
  Kopie 16. Neu seither: `busfahrt_simulation`, `integration_simulation`,
  `kreiskinematik_animation`, `messunsicherheit_animation`,
  `signifikante_stellen_animation`, `zykloide_simulation`.
- Welche Sims schon als Motor portiert sind, steht in
  `InteraktivesSkript_WIP/src/figures/CLAUDE.md`. Einbauen kann der Skill
  `interaktive-aspekt-figur` (eine Sim auf einen Kapitel-Aspekt reduziert);
  neue Abbildungen ohne Druck-Gegenstück hält das Register P29 nach,
  inhaltliche Abweichungen P21.
- Es fehlt das Bindeglied: Niemand merkt, dass eine Sim neu ist, und niemand
  schlägt vor, wo im Skript sie hingehört.

**Sub-Tasks:**
- [ ] **P30-0** Klärung mit dem User: Quelle (Sim-Repo direkt lesen statt
  der Kopie in `Input/`? `Input/` ist laut Wurzel-`CLAUDE.md` Referenz und
  darf nicht geändert werden), Auslöser (Abgleich bei `/session-start`, eigener
  Skill auf Aufruf, Hinweis aus dem Sim-Repo), was „sinnvolle Stelle“ heißt
  (vorhandene Abbildung ersetzen bzw. ergänzen, neue Abbildung neben einem
  Absatz, Verweis als Link), Freigabe vor jedem Einbau, Umgang mit
  Animationen (`*_animation`) gegenüber Simulationen.
- [ ] **P30-1** Abgleich: Inventar der Sims im Sim-Repo gegen die portierten
  Motoren und Figuren (`src/figures/CLAUDE.md`) — Liste „neu“, „geändert seit
  Port“ und „portiert“, mit Commit des Sim-Repos als Anker.
- [ ] **P30-2** Platzierung: je neuer Sim ein Vorschlag mit Abschnitt,
  Absatz bzw. Abbildungsnummer und Begründung, aus Thema und Kopfkommentar
  der Sim gegen Suchindex und Stichwortregister des Skripts; Ergebnis als
  Einträge im Register P29.
- [ ] **P30-3** Einbau der freigegebenen Vorschläge über die bestehenden
  Skills (`interaktive-aspekt-figur`, `interaktive-kleinfigur`), je ein
  eigener Commit mit P29/P21-Eintrag.
- [ ] **P30-4** Den Ablauf als Skill (oder Erweiterung von
  `abbildungsluecken`) festhalten, damit er für jede künftige Sim gleich
  läuft.
