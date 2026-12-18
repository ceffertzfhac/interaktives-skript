# Session-Log: interaktives-skript

<!--
Format eines Eintrags (geschrieben von /session-review, neuester Eintrag oben):

## JJJJ-MM-TT – <Kurztitel>
- Ziel: <was die Session erreichen sollte, ein Satz>
- Erledigt: <Ergebnisse mit Backlog-IDs, z. B. ST-1.2, IT-1.2.1>
- Offen/Probleme: <was nicht fertig wurde oder hakt; „–“ wenn nichts>
- Nächster Schritt: <eine konkrete nächste Story oder Handlung>
- Regelprüfung: <„alle eingehalten“ oder Verstöße mit Regel-Nummer und was nachgezogen bzw. nachgeschärft wurde>
- Stand: <Kurz-Hash des letzten Arbeits-Commits vor diesem Eintrag>

Bei einem Review, das /session-start nachholt, lautet die Überschrift
„## JJJJ-MM-TT – <Kurztitel> (nachgeholt)“ und die Regelprüfung vermerkt,
dass Gesprächsregeln nicht prüfbar waren.

Mehrere Reviews pro Tag ergeben mehrere Einträge. Jeder Eintrag bleibt
bei wenigen Zeilen.
-->

## 2026-12-16 – P13-N2 Notizbuch-Einträge, iPad-Befunde (nachgeholt)
- Ziel: P13-N2 (Notizbuch-Einträge aus Markierungen) umsetzen und die Befunde aus dem iPad-Test (P13-8c) aufnehmen.
- Erledigt: Einstellungs-Popover scrollt in sich, v2.3.2 (`2f39046`); P13-N2 Einträge mit Formel, Satz, Sprung und Rückweg, v2.4.0 (`18ec5e8`); README (`93cb473`); P13-8e/8f aus dem iPad-Test angelegt (`074dc9a`); P13-N2a Inline-Formeln im Notizbuch gesetzt, v2.4.1 (`af029c4`); Design-System `0de6b46`, `560fe8c`; Vault-Notiz „Notizbuch als Sammelansicht der Markierungen“ fortgeschrieben; gepusht bis `93cb473`, live v2.4.0.
- Offen/Probleme: P13-8c Freigabe „JA“ steht aus; P13-8e (Vorschau in Safari) nur am Gerät prüfbar; P13-8f nach Test von v2.4.1 bestätigen oder schließen; `074dc9a`, `af029c4` und Design-System `560fe8c` nicht gepusht.
- Nächster Schritt: iPad-Test des Users auf v2.4.1 (P13-8c/8e/8f), parallel P13-N3 (Notizen).
- Regelprüfung: Gesprächsregeln (G1–G6, Push-Freigabe, Review-Frage) nicht prüfbar (nachgeholt). Eingehalten: Nur WIP; kleinschrittig (Fix, Feature, README, Backlog je eigener Commit); Pages-Lauf `93cb473` grün, live v2.4.0 geprüft; Versionierung 2.3.2/2.4.0/2.4.1; README/Drift 7/7; keine Druckabweichung, keine neue Abbildung; Backlog je Commit, Index 12/5 stimmt; Vault fortgeschrieben; Design-System je Gestaltungsänderung (Popover-Scroll ohne neue Gestaltung); kein Item abgeschlossen.
- Stand: af029c4

## 2026-12-15 – P13 Textmarker bis v2.3.1, Notizbuch-Grundgerüst (nachgeholt)
- Ziel: P13 fortsetzen: Formelzeilen, Auswahl-UI, Farbreihen, Druck, Sichern, Touch, Verifikation, Notizbuch-Grundgerüst.
- Erledigt: P13-3 Formelzeilen v1.72.0 (`0117f83`); P13-5 Radierer/Rückgängig/Farbleiste v1.73.0 (`1f46e7a`); v2.0.0 auf Ansage des Users, MAJOR-Regel in CLAUDE.md (`b5af3b8`); P13-6 Farbreihen je Palette v2.0.1 (`70e2ad9`); P13-7 Druck mit Markierungen v2.1.0 (`df0ab5e`); P13-9 Sichern/Alle löschen/verwaiste v2.2.0 (`16944dc`); P13-8a Finger-Ziehen v2.2.1 (`858c62c`); P13-8b Marker-Harness (`6b9bde8`); P13-N1 Notizbuch-Ansicht v2.3.0 (`266b344`); P13-8d träges Markieren v2.3.1 (`1725a2f`, `8f55551`); README je Stand (`5922921`, `536ed82`, `ae3b765`, `a64f3f3`); Design-System `dc169ac`…`3bc27bf`; Vault-Notiz „Markierfunktion wie ein Textmarker“ fortgeschrieben; alles gepusht, live v2.3.1.
- Offen/Probleme: P13-8c Sicht am iPad/Desktop durch den User, Freigabe „JA“ steht aus (erster Test: „nicht wirklich responsiv“, darauf P13-8d); Formelzeilen im Notizbuch noch als TeX (→ P13-N2).
- Nächster Schritt: P13-8c (iPad-Test des Users auf v2.3.1), parallel P13-N2 (Einträge aus Markierungen).
- Regelprüfung: Gesprächsregeln (G1–G6, Push-Freigabe, Review-Frage) nicht prüfbar (nachgeholt). Eingehalten: Nur WIP; kleinschrittig (Feature, README, Doku je eigener Commit); Pages-Läufe grün, live v2.3.1 geprüft; Versionierung 1.72.0–2.3.1, MAJOR auf Ansage; README/Drift 7/7; keine Druckabweichung, keine neue Abbildung; Backlog je Commit mit Sub-Task-Zahl 11/6; Vault fortgeschrieben; Design-System je Gestaltungsänderung; kein Item abgeschlossen.
- Stand: 8f55551

## 2026-12-14 – P13 Textmarker: Klärung, Grundgerüst, Markieren, Speichern
- Ziel: P13 (Textmarker und Notizbuch) klären und die ersten Sub-Tasks umsetzen.
- Erledigt: P13-0 und P13-N0 mit dem User geklärt, Varianten einstellbar (`ee8ec63`, `a104893`, `4fd6383`); P13-1 Markiermodus, sechs Farben, v1.69.0 (`d01546e`); P13-2 Wörter und Inline-Formeln lokal/global, v1.70.0 (`8148bf9`); P13-4 Speicherung, v1.71.0 (`7f5e09a`); P25-7/P25-8 angelegt, P25-8 Suchtreffer Teal, v1.70.1 (`2ad234d`, `303c436`); README (`fff7b97`); Design-System `148362d`, `872c32b`; Vault-Notizen „Markierfunktion wie ein Textmarker“, „Notizbuch als Sammelansicht der Markierungen“.
- Offen/Probleme: Touch/iPad ungeprüft (P13-8); Markierleiste verdeckt bei 1000 px Text (P13-5); Dunkel-Gelb/-Orange trüb (P13-6); Druck-Tab stellt keine Markierungen her (P13-7); `sprung_ziele.mjs` braucht auf diesem Mac `CHROMIUM_PATH`; 9 + 2 Commits nicht gepusht.
- Nächster Schritt: P13-3 (Formelzeilen markieren).
- Regelprüfung: Verletzt G5 — dreimal „Womit soll es in P13 … weitergehen?“ ohne Projekt und ohne abgeschlossenen Sub-Task (nach P13-N0, P13-1, P13-2) → nach Freigabe nachgeschärft (claude-skills `93cbf39`). Eingehalten: G1–G4, G6; Nur WIP; kleinschrittig; Push nur nach Freigabe (P27-Stand, Pages-Lauf nicht ausgelöst, live geprüft); Versionierung 1.69.0–1.71.0; README/Drift 7/7; keine Druckabweichung; Backlog je Commit, Datumsfelder; Vault genannt; Design-System nachgezogen, Kollisionen als P25-7/8; kein Item abgeschlossen außer P27 (Review-Frage gestellt).
- Stand: fff7b97

## 2026-12-14 – P27 abgeschlossen
- Ziel: P27-3 (Gegenmessung Scroll-Snap) nachholen und P27 schließen.
- Erledigt: P27-3 `sprung_ziele.mjs` auf v1.68.7: 515/515 Sprünge auf 146 Seiten in Toleranz (`f07716d`); Haken 5 als P27-4 angelegt und nach Entscheidung des Users „so lassen“ erledigt, P27 4/0 erledigt (`1eab299`); Vault-Notiz „Figuren rasten an, auch bei reduzierter Bewegung“.
- Offen/Probleme: P21-16 PDF-Neubau nur mit TeX Live 2023 (VM); `sprung_ziele.mjs` lief auf diesem Mac nur mit `CHROMIUM_PATH` auf das installierte Chrome.
- Nächster Schritt: P13-0 (Klärung der sieben offenen Fragen zu Marker und Notizbuch), das nächste nicht blockierte Item im Index nach P29.
- Regelprüfung: alle eingehalten (G1–G6; Nur WIP, WIP-Code unverändert, daher keine Versionsstufe; kleinschrittig, P27-4 als Sub-Task desselben Items im Commit von P27-3; kein Push; README/Drift 7/7; keine Druckabweichung; Backlog und Index im selben Commit, Datumsfelder gesetzt; Vault-Notiz geschrieben und genannt; Design-System: keine Gestaltungsänderung; Review-Frage nach P27 gestellt).
- Stand: 1eab299

## 2026-12-09 – P28 abgeschlossen
- Ziel: P28-5 (Design-System `## 4`, Formelsatz in Diagrammen) nachtragen und damit P28 schließen.
- Erledigt: Design-System Abschnitt „Nachtrag 2026-09-27: Formelsatz in Diagrammen“ (Design-System `9d9e01c`, Schriftangaben am WIP-Code geprüft); P28 erledigt 6/0, Sim-Repo-Teil als I18 an `Projects_InteraktiveSimulation` übergeben (`3c014db`); Vault-Notiz „Formelsatz in Diagrammen per MathJax“.
- Offen/Probleme: P21-16 PDF-Neubau nur mit TeX Live 2023 (VM); `3c014db` und Design-System `9d9e01c` nicht gepusht.
- Nächster Schritt: P27-3 (Gegenmessung Scroll-Snap), das nächste nicht blockierte Item im Index nach P12/P21/P26.
- Regelprüfung: alle eingehalten (G1–G6; Nur WIP, WIP-Code unverändert, daher keine Versionsstufe; kleinschrittig; kein Push ohne Freigabe; README/Drift 7/7; keine Druckabweichung, kein P21; Backlog im selben Commit; Vault-Notiz geschrieben und genannt; Design-System nachgezogen; Review-Frage nach P28 gestellt).
- Stand: 3c014db

## 2026-12-09 – P12-E10 und P21-14/15
- Ziel: nach dem ersten Review P12-E10 beheben und den nächsten freien Punkt (P21-14/15) im Druckskript nachziehen.
- Erledigt: P12-E10 Koordinatensystem der Rollbewegung aus der Endlage des Körpers, v1.68.7 live (`d7d0448`); P21-14 Vorwort und P21-15 zwei Indexbegriffe im Quell-Repo (`8e6118a`, `c81ab0e`), Backlog und Quellanker (`c9651e6`, `3e88254`); alle Pushes nach Freigabe, Pages-Lauf je geprüft.
- Offen/Probleme: P21-16 PDF-Neubau nur mit TeX Live 2023 auf der VM (Mac hat 2021: Kapitel 0 „0.1“ statt „1“, 4 Index-Fehler); Wahl des nächsten Punkts steht aus (Vorschlag P28-5).
- Nächster Schritt: P28-5 (Design-System `## 4`, Formelsatz in Diagrammen) — von diesem Mac aus erreichbar.
- Regelprüfung: alle eingehalten (G1–G6; Nur WIP bzw. Druckskript über den P21-Weg; kleinschrittig; Push nur nach Freigabe mit Pages-Prüfung; Versionierung; README/Drift 7/7; Druckskript-Sync; Backlog im selben Commit; Vault: nichts mit Bestand über das Projekt hinaus; Design-System: keine Gestaltungsänderung; kein Item abgeschlossen, daher keine Review-Frage).
- Stand: 3e88254

## 2026-12-09 – Rollbewegung „startet nicht“: Live-Fassung veraltet
- Ziel: weitermachen, wo die Arbeit stand, dann den Fehler in der Animation zur Drehbewegung finden.
- Erledigt: (05.12., nach dem letzten Review) P12-E7/E8/F1–F4/G1/G2/G4, P5-9 (v1.68.5–v1.68.6); (09.12.) Rollbewegung Abb. 1.71/1.72 geprüft, lokal ohne Fehler, neu P12-E10 (`007456c`); Ursache „startet nicht“: Pages-Lauf vom 05.12. gescheitert, live v1.57.18 → P5-10, nach Freigabe gepusht, live v1.68.6 (`8f05a21`, `2d78d23`); Drift-Wächter unter Python 3.8 repariert (`02a11bd`).
- Offen/Probleme: P12-E10 offen; alle übrigen P12-Punkte blockiert (E2 später, E7 Quelle, E9 Entscheidung, G3 „JA“); Claude nannte vor dem Push 14 statt 13 Commits.
- Nächster Schritt: P12-E10 (Label F_H in Abb. 1.72 am Ende).
- Regelprüfung: Verletzt: Session ohne `/session-start` begonnen → Arbeitsgedächtnis nachgeschärft (`18c5999`); G5 (Rückfrage „Welcher Fehler in der Animation zur Drehbewegung ist gemeint?“ ohne Abbildungsnummer) → Vorschlag an den User. Ergänzt: Pages-Lauf nach jedem Push prüfen (`877508f`). Eingehalten: G1–G4, G6, Nur WIP, kleinschrittig, Push nur nach Freigabe, Versionierung, README/Drift (7/7 grün), Druckskript-Sync, Backlog, Vault (E7-Entscheidung als Notiz vom 05.12.), Design-System (keine Gestaltung), Review-Frage nach P5. Für die Commits vom 05.12. Gesprächsregeln nicht prüfbar.
- Stand: 877508f

## 2026-12-05 – Einrichtung, Oktober-Review, Pushes, Session-Start
- Ziel: Session-Skills einrichten, lose Fäden vor dem ersten Session-Start schließen.
- Erledigt: P12-E1 erledigt über P16, `geschwindigkeit` bewusst verworfen (`a6cf6bb`); globale Regeln G3 (`edf1dd7`) und G5 (`0e8357b`) im Repo `claude-skills` nachgeschärft.
- Offen/Probleme: `claude-skills` 2 Commits nicht gepusht; Story-Wahl aus `/session-start` steht aus (Vorschlag P12).
- Nächster Schritt: P12 (Komplett-Integration v0.13), nächstes offenes Item P12-E2 (Rest `atwood_energy`, laut Nutzer „später“) bzw. P12-E7/E8.
- Regelprüfung: Verletzt G3 („… A–E oder ein anderer Pfad?“ aus Skill-Vorlage) und G5 (Fragen mit Verweiswort: „Soll Claude damit beginnen?“, „… ihn pushen?“, „… sie nach origin pushen?“) – beide nach Freigabe nachgeschärft. Alle übrigen G- und Projektregeln eingehalten; Pushes je mit ausdrücklicher Freigabe.
- Stand: a6cf6bb

## 2026-12-05 – Pushes und P21-Vermerk (nachgeholt)
- Ziel: lose Fäden nach dem Review schließen: Pushes und P21-Vermerk.
- Erledigt: gepusht nach Freigabe: interaktives-skript (77 Commits bis `74e9c58`), physik-design-system (`4e2576b`), Project_Script (7 Commits `e764b98`…`c24854d`); P21-Vermerk „noch nicht gepusht“ aktualisiert (`eb11363`).
- Offen/Probleme: –
- Nächster Schritt: P12 (Komplett-Integration v0.13).
- Regelprüfung: alle eingehalten; Pushes je mit ausdrücklicher Freigabe. Gesprächsregeln nicht geprüft (nachgeholt).
- Stand: eb11363

## 2026-12-05 – Arbeit 14.–20.10. (P12-Figuren, Anhang A, Vorwort, Index, Suche, Abb. 2.4) (nachgeholt)
- Ziel: Review der 65 nicht gepushten Commits `f2ced2a`…`3cb6382` (v1.57.18 → v1.68.4), die vor der Einrichtung des Logs entstanden.
- Erledigt: Design-System `## 4` nachgetragen (Design-System-Repo `4e2576b`), daraus P25-6 Lupe/„Beispiel“ (`da8a158`); Drift-Wächter repariert, 7/7 grün (`19a09b5`); P17 erledigt, P17-5 Verifikation über P16-10/11, doppelte ID behoben (`25ffa80`); Regeln nachgeschärft (`6457841`); DOKUMENTATION um SESSION_LOG (`f141828`); BACKLOG Reihenfolge und Item-Felder (`c126896`).
- Offen/Probleme: 77 Commits nicht gepusht (mit diesem Log-Commit) (letzter Push 2026-10-08); Druckskript-Repo `Project_Script` 7 Commits voraus; P25-6 braucht eine Design-Entscheidung.
- Nächster Schritt: `/session-start` – laut Index P12 (Komplett-Integration v0.13, interaktive Figuren je Abschnitt).
- Regelprüfung: G1–G5 nicht prüfbar (nachgeholt, kein Gesprächsverlauf); G6 eingehalten (keine Kästen angelegt oder umgebaut). Verletzt und nachgeschärft: Kleinschrittig (Bündel `29aeea9`, `0bc8fe6`, `061c64e`; nicht aufgespalten, weil die Historie über 65 Commits umgeschrieben werden müsste) · README/Drift-Wächter (seit `85364f1` rot, unbemerkt) · Design-System `## 4` (fünf Gestaltungsänderungen fehlten) · Backlog (P17-Verifikation nicht abgehakt, ID doppelt). Eingehalten: Nur WIP, Versionierung (dreistellig, lückenlos), nicht pushen, Druckskript-Sync P21/P29 (Kleinfigur-Ausnahme korrekt angewandt), Sprache. Vault- und Review-Regel erst seit 2026-12-05.
- Stand: c126896

## 2026-12-05 – Projekt eingerichtet
- Ziel: Projekt für die Session-Skills ausstatten (`/project-setup`).
- Erledigt: `SESSION_LOG.md` angelegt; `CLAUDE.md` um Arbeitsgedächtnis, Backlogs (`BACKLOG.md`), Vault und Projektspezifische Regeln ergänzt; neuer iCloud-Vault „Interaktives Skript“ angelegt; `.gitignore` ergänzt; Status-/Datumsfelder in allen 32 Items von `backlog/` (aus der Git-Historie); Vorlagenregeln P3–P5 als unnummerierte Punkte in `## Arbeitsregeln`.
- Offen/Probleme: `doku_drift_check.py` meldet drei vorbestehende Abweichungen (README 35 statt 36 Aspekt-Figuren, „Vier Themenkomplexe“ vs. 5 TK-Nummern); P17 steht im Index unter „Offen“, meldet aber 4/0 („durch“).
- Nächster Schritt: `/session-start`.
- Regelprüfung: entfällt (Einrichtung)
- Stand: a87827a
