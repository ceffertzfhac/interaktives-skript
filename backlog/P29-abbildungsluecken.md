<!-- Teil von ../BACKLOG.md (Index). Nicht umbenennen: der Index verlinkt diesen Pfad. -->
## P29 — Abbildungslücken: neue Abbildungen vorschlagen und in beiden Fassungen nachhalten

Eingetragen 2026-10-15 nach Nutzervorgabe: *„baue mir außerdem einen skill, der
stellen identifiziert, bei denen abbildungen hilfreich sein könnten, bei denen
es aber noch keine abbildung gibt. der skill soll dann eine abbildung
vorschlagen, welche von anderen skills umgesetzt werden müssen. diese
abbildungen müssen natürlich auch im statischen skript erzeugt werden, daher
muss das unbedingt nachgehalten werden."*

**Dieses Register ist die Nachhaltung.** Jede vorgeschlagene Abbildung steht
hier, vom Vorschlag bis zu dem Zeitpunkt, an dem sie **im WIP und im
Druckskript** steht. Eine neue Abbildung verschiebt in beiden Fassungen alle
folgenden Abbildungsnummern des Kapitels — steht sie nur in einer, zeigen ab da
Nummern und Querverweise auf Verschiedenes. Deshalb ist ein Eintrag erst
**erledigt**, wenn der zugehörige P21-Eintrag druckseitig abgehakt ist.

Werkzeug: Skill `abbildungsluecken` (Suche, Vorschlag, Eintrag hier);
umgesetzt wird von `interaktive-kleinfigur`, `interaktive-aspekt-figur` oder
— rein statisch — über eine Zeichnung + `v013-abbildungen`.
Konsistenzprüfung: `python3 .claude/skills/abbildungsluecken/scripts/kandidaten.py --register`.

### Status-Lebenslauf

`vorgeschlagen` → `angenommen` (Nutzer) → `umgesetzt` (WIP-Commit, P21-Eintrag
angelegt) → `erledigt` (P21 druckseitig abgehakt, Haken unten gesetzt).
Daneben `abgelehnt` (mit Grund) — bleibt stehen, damit die Stelle nicht erneut
vorgeschlagen wird (`kandidaten.py` blendet alle geführten Stellen aus).

### Eintragsformat

```markdown
#### P29-<n> · <Abschnitt>: <Abbildungsidee in wenigen Worten>

- **Stelle:** `<fragment>.html` · <Titel des Unterabschnitts oder Kastens, exakt wie im HTML>
- **Status:** vorgeschlagen · <Datum>
- **Vorschlag:** was die Abbildung zeigt und welche Textstelle sie trägt
  (wörtlicher Anker: die ersten Worte des Absatzes).
- **Umsetzung:** interaktiv-klein → Skill `interaktive-kleinfigur` (Fall B) ·
  interaktiv mit Motor → `interaktive-aspekt-figur` · nur statisch → Zeichnung + `v013-abbildungen`
- **Druck:** Zieldatei `Input/v0.13/<datei>.tex`, Stelle (`\label`/Anker),
  Nummernwirkung („alle folgenden Abbildungen des Kapitels +1").
- [ ] **Druckskript nachgezogen** → P21-<…>
```

### Einträge

*(noch keine)*
