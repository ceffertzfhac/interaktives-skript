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

## 2026-12-05 – Projekt eingerichtet
- Ziel: Projekt für die Session-Skills ausstatten (`/project-setup`).
- Erledigt: `SESSION_LOG.md` angelegt; `CLAUDE.md` um Arbeitsgedächtnis, Backlogs (`BACKLOG.md`), Vault und Projektspezifische Regeln ergänzt; neuer iCloud-Vault „Interaktives Skript“ angelegt; `.gitignore` ergänzt; Status-/Datumsfelder in allen 32 Items von `backlog/` (aus der Git-Historie); Vorlagenregeln P3–P5 als unnummerierte Punkte in `## Arbeitsregeln`.
- Offen/Probleme: `doku_drift_check.py` meldet drei vorbestehende Abweichungen (README 35 statt 36 Aspekt-Figuren, „Vier Themenkomplexe“ vs. 5 TK-Nummern); P17 steht im Index unter „Offen“, meldet aber 4/0 („durch“).
- Nächster Schritt: `/session-start`.
- Regelprüfung: entfällt (Einrichtung)
- Stand: a87827a
