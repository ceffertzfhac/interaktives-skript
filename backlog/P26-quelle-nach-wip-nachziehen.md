<!-- Teil von ../BACKLOG.md (Index). Nicht umbenennen: der Index verlinkt diesen Pfad. -->
## P26 — Sync-Schuld Quelle → WIP nachziehen

- Status: in Arbeit
- Angelegt: 2026-09-14
- Begonnen: 2026-09-14
- Erledigt: –

Angelegt 2026-09-14. **Gegenrichtung zu P21.** P21 führt die Abweichungen, die
das interaktive Skript aufgebaut hat und die das Druckskript nachziehen muss;
hier stehen die Änderungen, die **im Druckskript** entstanden sind und die das
WIP nachziehen muss.

**Warum getrennt von P21:** die beiden Richtungen haben verschiedene Auslöser
(hier: ein Commit im LaTeX-Repo; dort: eine Entscheidung im WIP), verschiedene
Bearbeiter und verschiedene Anker. Das Buchführungs-Instrument dieser Richtung
ist die Anker-Tabelle in `QUELLE_v013.md` (`ANKER_NACHGEZOGEN`): sie sagt, bis
zu welchem Quell-Commit das Delta übertragen ist. **Dieses Item hält die
Arbeitsposten, die Tabelle den Stand.** Ein Posten ist erst erledigt, wenn er
im WIP steht *und* der Anker nachgezogen ist.

**Zusammenhang mit P12:** P12 überträgt Inhalt, den das WIP **noch nie** hatte
(Migration). P26 überträgt Inhalt, den das WIP hatte und der sich in der Quelle
**geändert** hat. Wer hier arbeitet, prüft beides nicht doppelt.

---

### Runde `c6faf10` → `1c64edd` (14.09.2026, gepusht)

*(In `QUELLE_v013.md` heißt dieselbe Runde die „zweite" — die erste lief vor
diesem Register. Runden werden hier über die Commit-Spanne benannt, nicht
nummeriert.)*

**Ohne WIP-Anteil, geprüft am 2026-09-14** (hier nur, damit niemand sie ein
zweites Mal prüft):

| Quell-Commit | Was | Warum nichts zu tun |
|---|---|---|
| `6c3b90f`–`541c997` | AP1–AP6 der Übergabe | stammen **aus** dem WIP (P21), das WIP ist dort die Quelle |
| `bdb4229` | zwei Quellfehler in 1.1 | im WIP längst korrigiert, s. `QUELLEN_FEHLER.md` 1.1 Nr. 5/6 |
| `e5afc53` | fünf fehlende Bilder ins Repo | alle vier Abbildungen liegen im WIP bereits (`bilder/Flemings_right_hand_rule.png`, `…kippbedingung_1/2.png`, `Drehmoment_auf_Leiterschleife_Seitenansicht.png`); das Logo hat das WIP eigenständig (`d2db3fb`) |
| `65c798d`, `8b1ac66`, `830dcf9` | Neubauten des PDF | kein Inhalt — **aber** Verifikationsgrundlage, s. P26-2 |
| `54304e1`, `6b5566c`, `4063250` | AP8a–c, fünf doppelte `\label` | stammen **aus** diesem Register (P21-A8); im WIP waren die Labels nie doppelt |

### Runde `1c64edd` → `e764b98` (Bestandsaufnahme 14.10.2026, noch nicht nachgezogen)

27 Quell-Commits (28.09.–01.10.2026). Gefunden beim Lauf von
`quelle_pruefen.sh` während P16-10.

**Ohne WIP-Anteil, geprüft am 2026-10-14:**

| Quell-Commit | Was | Warum nichts zu tun |
|---|---|---|
| `e40973d` | Schwingungen: Label-Tippfehler `…schwingung2` → `…schwingung_2` | stammt **aus** dem WIP (P21-4, Quellfehler Nr. 8); das WIP verweist längst auf die Kosinus-Form (Fragmentkopf `ch_04_01_schwingungen.html`) |
| `432d30a` | Schwingungen: „(siehe Abbildung …)" gestrichen | stammt **aus** dem WIP (P21-4, Quellfehler Nr. 7); im WIP nie vorhanden |
| `7b5431e` | Schwingungen: `\label{chap_schwingungen}` ergänzt | reines Sprungziel für den Anhang, kein sichtbarer Text |
| `c8b0065` (Master-Teil) | `\label{sec_…}` an allen Kapiteln/Abschnitten | Sprungziele für den Anhang, kein sichtbarer Text; das WIP hat eigene Seiten-Ids |
| `cafbaaf` (Master-Teil) | Zeilenende nach `\end{document}` | kein Inhalt |
| `98b3c98` | Fußzeile mit Uhrzeit | Satzspiegel des Druckdokuments; das WIP hat keine Fußzeile |
| `72b341e`, `6221ed6`, `0214009`, `ab64dab`, `ccd4684` | Neubauten des PDF (431 → 435 → **449 Seiten**) | kein Inhalt — **aber** neue Verifikationsgrundlage; Kapitel 0–3 laut P21-5 nummernneutral, beim Zählen Präfix „A." herausfiltern |

**Mit WIP-Anteil — zu entscheiden:**

- [x] **P26-4 Anhang A „Systematisches Lösen von Physikaufgaben" ins WIP?**
  — **erledigt 2026-10-14 (v1.58.0, Branch `anhang-a`)**: Nutzerentscheidung
  „Ja", mit klickbaren Entscheidungsbäumen. Fragment
  `chapters/ch_A_loesungsstrategie.html` (TK „A", 7 Seiten); Vorarbeiten
  `titelNummer()` (Buchstaben-Kapitel), Kurzform-Verweise, Baum- und
  Hinweis-Stil. Im Browser gegen das PDF: Abb. A.1–A.6, Wichtig A.3.1–A.3.9,
  Beispiel A.3.1–A.3.6 und 16 Hinweise in Wert und Reihenfolge identisch, 0
  roher TeX, 0 Konsolenmeldungen, Klick Karte → Abschnitt und Karte → Baum
  geprüft; DOM-Harness: 201/201 Verweise aufgelöst, die übrigen Kapitel
  unverändert. Quellfehler: `QUELLEN_FEHLER.md` Anhang A (Nr. 5 korrigiert →
  P21-6). Offen bleibt hier nur P26-5; erst danach `ANKER_NACHGEZOGEN` setzen.
  *Ursprüngliche Fragestellung:*
  *(L, Nutzerentscheidung vorab)* — 17 Commits (`98e24ac`, `f676f4f`,
  `203c18d`, `035fe57`, `dc1df79`, `3f4063e`, `c8b0065`, `7c2b122`, `b0f2536`,
  `a05d391`, `9976bc2`, `e3211ff`, `4059deb`, `de79436`, `cafbaaf`, `26c30bd`,
  `ff4967b`), alle in `pskript_anhang_loesungsstrategie_v1.tex` (506 Zeilen) +
  Einbindung im Master nach den Wellen. Inhalt: sechs Abschnitte
  (Aufgabenstellung erfassen → Skizze → Einordnung mit Mechanik/E-Lehre →
  Vom Ansatz zur Lösung), **sechs TikZ-Entscheidungsbäume** (Abb. A.1–A.6),
  Kästen „Wichtig A.1.1–A.1.3", viele `\ref` auf Kapitel/Abschnitte des
  Skripts. **Stand 14.10.: kein „TODO" mehr in der Datei** — die sieben
  Platzhalter aus `f676f4f` sind ausgearbeitet. P21-5 hatte am 28.09. notiert
  „kein Gegenstück im interaktiven Skript"; das war eine Feststellung, keine
  Entscheidung. Zu klären: (a) soll das WIP einen Anhang bekommen (neuer
  Themenkomplex „A" in TOC/Nummerierung — `numbering.js` kennt bisher nur
  Ziffern-Präfixe), (b) die Entscheidungsbäume als PNG (Skill
  `v013-abbildungen`) oder als klickbare Navigation in die Kapitel — Letzteres
  wäre der eigentliche Mehrwert eines interaktiven Skripts.
- [ ] **P26-5 Kastenstandard „Akzentfläche" (`e764b98`)** *(S–M, Design)* —
  der Akzentstreifen der Kästen ist im Druck jetzt eine versetzte Vollkopie
  hinter der Box (1,6 mm, Rundung folgt der Box), festgelegt im
  `physik-design-system` („Kastenstandard: die Akzentfläche"). Ob das WIP
  nachzieht, entscheidet die Konvergenz-Entscheidung dort; dazu gehört P25.
  Nur auf dem Host prüfbar (iCloud).

### Sub-Tasks

- [x] **P26-1 Zehnerpotenzen 0.1: die beiden Beispielzahlen ausschreiben** *(S)*
  — **erledigt 2026-09-14** (`e46d382`, v1.49.3). Beide Gleichungen bleiben
  nummeriert, 0.1 führt weiter 12 Nummern; `formel_ueberstand.mjs` über alle
  drei Breiten-Modi: 0 Übersteher, die 31-stellige Zahl passt in die Spalte.
  Die Quelle war beim Nachziehen korrigiert (`1c64edd`, zehn Nullergruppen,
  im PDF nachgerechnet 9,1090E-31).
  **Quelle:** `pskript_grundlagen_gmni_v2.tex`, § „Rechnen mit Zehnerpotenzen"
  (Nutzeränderung vom 14.09.2026, Commits `155587c` + `1c64edd`).
  **Ziel:** `InteraktivesSkript_WIP/chapters/ch_00_grundlagen.html`, direkt unter
  `<h2 …>0.1 Rechnen mit Zehnerpotenzen</h2>`.

  **Was sich ändert.** Der Absatz begründet, *warum* man Zehnerpotenzen braucht
  — und zeigt die beiden Beispielzahlen bisher ausgerechnet in eben dieser
  Schreibweise (`9{,}109\cdot 10^{-31}\,\mathrm{kg}`). Die Quelle schreibt sie
  jetzt in voller Dezimalschreibweise aus; im `.tex` steht der Kommentar
  *„diese Zahlen unbedingt in Dezimalschreibweise stehen lassen, da sie als
  Beispiel dienen"*. Das WIP muss mit, sonst nimmt der Absatz sein eigenes
  Argument vorweg.

  **Einzusetzen** (die beiden vorhandenen `\begin{equation}`-Blöcke behalten
  und nur ihren Inhalt ersetzen; Ziffern in Dreiergruppen mit `\,`, wie in der
  Quelle):

  ```
  0{,}000\,000\,000\,000\,000\,000\,000\,000\,000\,000\,9109\,\mathrm{kg};
  ```
  ```
  1\,989\,000\,000\,000\,000\,000\,000\,000\,000\,000\,\mathrm{kg}.
  ```

  Dazu der Anschlusssatz: aus „während die Masse der Sonne extrem groß ist,
  etwa" wird „die Masse der Sonne ist dagegen extrem groß, etwa" (so steht es
  jetzt in der Quelle).

  **Nummerierung bleibt, wie sie ist** — geklärt am 14.09.2026: die Quelle
  setzt die beiden Zahlen weiter als **nummerierte** Gleichungen (`\be`/`\ee`,
  im `.tex` mit Kommentar begründet), nicht als `\[…\]`. Abschnitt 0.1 behält
  damit auf beiden Seiten seine **12** Gleichungsnummern; im WIP sind die
  beiden `equation`-Umgebungen also **unangetastet zu lassen**. (Der erste
  Entwurf dieses Eintrags ging noch von unnummerierten `\[…\]` aus — das ist
  erledigt, hier ist nichts mehr zu entscheiden.)

  **Zahlendreher, erledigt.** Die erste Fassung (`155587c`) hatte 27 Nullen
  nach dem Komma, also \(9{,}109\cdot 10^{-28}\) — eine Dreiergruppe fehlte.
  Mit `1c64edd` sind es zehn Gruppen; im neu gebauten PDF nachgerechnet
  9,1090E-31 bzw. 1,9890E+30. Nachgezogen wurde erst danach, der Fehler war
  also nie im WIP.

  **Erledigt, wenn:** beide Zahlen ausgeschrieben in Dezimalschreibweise
  stehen, die Elektronenmasse zehn Nullergruppen hat, Abschnitt 0.1 weiterhin
  12 Gleichungsnummern führt und der Absatz in beiden Fassungen dasselbe
  zeigt.

- [x] **P26-2 Anker und Verifikationsgrundlage nachziehen** *(S)* —
  **erledigt 2026-09-14**: `ANKER_NACHGEZOGEN` steht auf `1c64edd`, die
  Runde-2-Tabelle in `QUELLE_v013.md` nennt den einen Posten mit WIP-Anteil.
  `ANKER_VERIFIZIERT` bleibt auf `3122514`, bis ein Verifikationslauf gegen das
  neue PDF (421 Seiten, `1c64edd`) ihn nachzieht — das ist P21-3 bzw. P12-G.
  Auch der Hinweis zum `v013-verifikation`-Skill zeigt jetzt auf das neue PDF
  (vorher `4d83870`/419 Seiten).

- [x] **P26-3 Routine festhalten** *(S)* — **erledigt 2026-09-14**: der Abschnitt
  „Wenn die Quelle sich bewegt hat — der Weg" in `QUELLE_v013.md` nennt die vier
  Schritte (Delta ansehen → Posten hier anlegen, auch die *ohne* WIP-Anteil mit
  Grund → nachziehen → Anker setzen) und hält fest, dass `ANKER_VERIFIZIERT`
  sich dabei **nicht** mitbewegt.
