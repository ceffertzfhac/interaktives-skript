<!-- Teil von ../BACKLOG.md (Index). Nicht umbenennen: der Index verlinkt diesen Pfad. -->
## P29 — Abbildungslücken: neue Abbildungen vorschlagen und in beiden Fassungen nachhalten

- Status: in Arbeit
- Angelegt: 2026-10-15
- Begonnen: 2026-10-20
- Erledigt: –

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
Und `nur interaktiv` (Nutzerentscheidung je Figur, seit 2026-10-20): eine
**unnummerierte** Bildschirmfigur (`nur-bildschirm`, kein `data-figref`), die
die Abbildungszählung nicht berührt — kein P21-Eintrag, aber die Begründung
steht unter **Druck:** und der Haken ist gesetzt.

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

#### P29-1 · 1.7.1: zentraler elastischer Stoß als interaktiver Spielplatz

- **Stelle:** `ch_01_07_stoesse.html` · 1.7.1 Elastische Stöße, nach „Mit diesen
  Formeln kann nun, bei bekannten Anfangsbedingungen, …“
- **Status:** nur interaktiv · 2026-10-20 (`0958c97`, v1.63.0; Nutzerentscheidung
  2026-10-20)
- **Vorschlag:** Luftkissenbahn mit zwei Gleitern, v(t) beider Gleiter,
  Spezialfälle des Textes per Knopf (BACKLOG P12-E4).
- **Umsetzung:** interaktiv mit Motor → `interaktive-aspekt-figur` (Motor `stoss`)
- **Druck:** **keine Folge.** Die Figur ist unnummeriert (kein `data-figref`)
  und `nur-bildschirm` — die Abbildungszählung bleibt in beiden Fassungen
  identisch, der Fließtext ist unverändert, also kein P21-Eintrag. Muster wie
  die Federpendel-Figur in 3.1.5. Soll sie später doch ins Druckskript, wird
  sie nummeriert (dann alle folgenden Abbildungen des Kapitels +1) und braucht
  einen P21-Eintrag mit LaTeX-Block in `Input/v0.13/pskript_mech_dyn_stoesse.tex`.
- [x] **Druckskript nachgezogen** → entfällt (bewusst nur interaktiv)
