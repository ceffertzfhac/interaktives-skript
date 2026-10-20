# Quellen-Fehler (v0.13)

Verzeichnis der Tipp-, Sprach- und Sachfehler, die in der Vorlage
`Input/v0.13/` (LaTeX-Quellen des „Physik_pskript_v0.13") gefunden wurden.
Dies ist eine **lebende Dokumentation** — Funde werden nachgetragen.

> **Fundstellen werden über Anker festgemacht, nicht über Zeilennummern.**
> Die Spalte **Quelle (Abschnitt)** nennt die umgebende LaTeX-Gliederungsebene,
> die Spalte **Stelle** den Wortlaut. Zeilennummern verschieben sich bei jeder
> Änderung der Quelle — dieses Register stand deshalb schon einmal um wenige
> Zeilen daneben (umgestellt 2026-09-10, als der Zugriff auf den maßgeblichen
> Quellstand umgezogen wurde, s. `../QUELLE_v013.md`). Dieselbe Regel gilt für
> P21-Einträge, s. `chapters/CLAUDE.md`. Wo eine Quelldatei keine eigene
> Gliederung hat (die drei „Einleitung und Motivation"-Dateien, `wellen.tex` —
> der Master setzt dort die `\section`), steht **Datei = Abschnitt**.

## Konvention bei der Migration

Die WIP-Übertragung der Kapitel aus `Input/v0.13/` ist **grundsätzlich 1:1**,
d. h. Quellenfehler werden **bewusst unverändert** mit übernommen, nicht
stillschweigend korrigiert (Nutzervorgabe: die Vorlage ist die Referenz). Eine
spätere Korrektur erfolgt nur auf ausdrückliche Freigabe, dann **in der Quelle
wie im WIP** gemeinsam, damit beide nicht auseinanderlaufen.

**Diese Regel wurde jedoch nicht überall gleich streng angewandt.** Die Spalte
**WIP** in jeder Tabelle hält daher fest, wie es tatsächlich steht:

- **erhalten** — der Quellfehler steht (absichtlich) unverändert im WIP-HTML.
- **korrigiert** — der Quellfehler wurde bei der Migration bereits (still)
  behoben; im WIP-HTML steht die richtige Form. Betrifft v. a. **Abschnitt 1.5**
  (`ch_02_dynamik_drehbewegung.html`), der als einziger vollständig migrierter
  Abschnitt bei der Übertragung durchgehend korrekturgelesen wurde, sowie einen
  xref-bedingten Sonderfall in 2.2 (s. dort).

Aufgenommen werden:
- **Typo / Rechtschreibung** (T) — falsche Buchstaben, vertauscht, vergessen.
- **Sprache / Grammatik / Ausdruck** (S) — z. B. unleserliche Anführungszeichen,
  falscher Fachbegriff, alte Rechtschreibung, Satzfehler.
- **Sachlich** (F) — inhaltlich/physikalisch falsch, falls es auffällt
  (keine systematische Fachprüfung, nur offensichtliche Funde).

## Zur Erhebungsmethode (Vollständigkeit)

Die Funde ab TK 1 wurden halbautomatisch erhoben: deutscher Rechtschreib-Check
(`nspell` + `dictionary-de`) über die per `detex` von LaTeX befreiten Quellen,
Filterung auf Editierdistanz 1–2 zu einem echten Wörterbuchwort, danach
manuelle Triage und Abgleich jeder Fundstelle gegen die Quelle **und** das
WIP-HTML.

**Grenze:** Vertipper *innerhalb von Komposita* rutschen durch — steht das
korrekte Kompositum nicht im Grundwörterbuch, gibt es keinen Vorschlag und der
Fehler wird nicht gemeldet (z. B. „Volumenmassedichte", „Gleichzeitszeichen" in
Kap. 0 wurden nur durch Lesen gefunden). Die Listen sind daher **nicht garantiert
vollständig**, decken aber die einfachen Wort-Tippfehler zuverlässig ab.

---

## Kapitel 0 — Grundlagen

Quelle: `Input/v0.13/pskript_grundlagen_gmni_v2.tex`
WIP: `InteraktivesSkript_WIP/chapters/ch_00_grundlagen.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | § Rechnen mit Zehnerpotenzen | „in unserem **Bespiel** also" | „Bespiel" statt „Beispiel" | Beispiel | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 2 | T | § Die Defintion von Ampere | `\subsubsection*{Die **Defintion** von Ampere}` | „Defintion" | Definition | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | T | § Die Defintion von Ampere | „Wir **wefrden** uns die **Defintion** des Ampere" | „wefrden" + „Defintion" (zwei Fehler in einem Satz) | werden / Definition | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) — „Defintion des Ampere" stand 2× im Text (auch im ersten Satz unter der Überschrift), beide korrigiert |
| 4 | T | § Dichten | Formel-Label: `\text{**Volumenmassedichte**}` | „Volumenmassedichte" („n" in „massen" fehlt) | Volumenmassendichte | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 5 | T | § Dichten | „Während die **Volumenmassedichte** eine universelle …" | wie Nr. 4, im Fließtext | Volumenmassendichte | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 6 | T | § Das Gleichzeitszeichen mit Ausrufezeichen | `\subsection*{Das **Gleichzeitszeichen** mit Ausrufezeichen}` | „Gleichzeitszeichen" („heit" → „zeit") | Gleichheitszeichen | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 7 | S | § Das Gleichzeitszeichen mit Ausrufezeichen | „… liest sich als `,,f(x) sei gleich'' b''`." | Schluss-Anführungszeichen sitzt zu früh (nach „gleich"), danach ein verwaistes `b''` — die Lesart „f(x) sei gleich b" wird zerstückelt | „f(x) sei gleich b" | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 8 | T | § Weitere mathematische Grundlagen | „\item **Trignonometrische** Funktionen und ihre Eigenschaften" | „Trignonometrische" (zusätzliches „n") | Trigonometrische | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |

Nr. 4/5 sind dieselbe Wurzel (Formel-Label Z. 390 + Fließtext Z. 420). Nr. 7 ist
ein Satzzeichenfehler; das WIP gibt die unreine Lesart mit einzelnen
typografischen Anführungszeichen wieder (s. `ch_00_grundlagen.html`).

---

## TK 1 — Mechanik

### 1.0 Einleitung und Motivation

Quelle: `pskript_mech_einleitung_und_motivation_gmni.tex` · WIP: `ch_01_00_einleitung.html`

*Keine einfachen Wort-Tippfehler gefunden.*

### 1.1 Kinematik

Quelle: `pskript_mech_kinematik_gmni_v4.tex` · WIP: `ch_01_01_kinematik.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | § Die Strecke | „Nullpunkt auf dem **Erboden**" | „d" fehlt | Erdboden | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 2 | T | § Die Strecke | „ein Kind auf einer **schräubenförmigen** Rutsche" | „ä" statt „au" | schraubenförmigen | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | T | § Geschwindigkeit | „(gepunktete Linie), die **offensichtilch** positiv ist" | Buchstabendreher | offensichtlich | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 4 | T | § Geschwindigkeit | „vom … Koordinatensystems **abhänt**" | „g" fehlt | abhängt | **korrigiert** in der interaktiven Unterschrift von Abb. 1.18 (2026-09-26, P16-8); die statische `.nur-druck`-Unterschrift ist unverändert v0.13 — seit 2026-10-15 auch statisch (v1.61.4) und im Druck korrigiert (`bf2de76`) |
| 5 | S | § Die Strecke | Bildunterschriften der vier Wurf-Abbildungen: „Das Objekt wird aus der Höhe \(h_0=20\,\mathrm{m}\) **losgelassen**" | Das Objekt wird nicht losgelassen, sondern mit \(v_0=10\,\mathrm{m/s}\) nach oben **geworfen** — dieselbe Unterschrift nennt die Anfangsgeschwindigkeit im Satz davor. Wortlaut aus der Freier-Fall-Unterschrift übernommen (Zeile 184), wo er richtig ist. | „abgeworfen" (oder „geworfen") | **korrigiert** in den interaktiven Bildunterschriften (dort „abgeworfen"); die statischen `.nur-druck`-Unterschriften sind unverändert v0.13 |
| 6 | S | Bildunterschrift Abb. 1.9 (schräger Wurf) | „Zu sehen ist **links** die Flugbahn des Objektes …, und **links** die beiden Weg-Zeit-Diagramme" | Zweimal „links"; die Diagramme stehen in der Abbildung rechts. | „… und **rechts** die beiden Weg-Zeit-Diagramme" | **korrigiert** in der interaktiven Bildunterschrift (die dort ohnehin ohne Seitenangabe auskommt, s. u.); die statische `.nur-druck`-Unterschrift ist unverändert v0.13 |
| 7 | S | Bildunterschrift Abb. 1.19 (`fig:geschw_zeit_diagramm_senkr_wurf`) | „\(t_\textrm{Wurf}=\frac{v_0}{g}+\sqrt{\left(\frac{v_0}{g}^2 \right)+\frac{2\cdot h_0}{g}}\)“ | Das Quadrat steht am Bruch statt an der Klammer: `\frac{v_0}{g}^2` setzt die 2 als Exponent hinter den Bruch *in* die Klammer, gemeint ist \((v_0/g)^2\). Nachgerechnet: nur mit \((v_0/g)^2\) ergibt sich das angegebene \(t_\textrm{Wurf}=2{,}77\,\mathrm{s}\). | `\left(\frac{v_0}{g}\right)^2` | **korrigiert** in der interaktiven Bildunterschrift (2026-09-26, P16-5); die statische `.nur-druck`-Unterschrift ist unverändert v0.13 — seit 2026-10-15 auch statisch (v1.61.4) und im Druck korrigiert (`bf2de76`) |
| 8 | S | Bildunterschrift Abb. 1.18 (`fig:geschwindigkeit_tangential`) | „… ist immer eine Tangente an die Bahnkurve **Im** Vergleich … dass der Ortsvektor **vom Wahl** des Koordinatensystems …“ | Zwei Fehler neben Nr. 4 in derselben Unterschrift: nach „Bahnkurve“ fehlt der Satzpunkt, und „vom Wahl“ ist der falsche Kasus. | „… Tangente an die Bahnkurve**.** Im Vergleich … dass der Ortsvektor **von der Wahl** des Koordinatensystems **abhängt** …“ | **korrigiert** in der interaktiven Bildunterschrift (2026-09-26, P16-8); die statische `.nur-druck`-Unterschrift ist unverändert v0.13 — seit 2026-10-15 auch statisch (v1.61.4) und im Druck korrigiert (`bf2de76`, `c24854d`) |
| 9 | T | Bildunterschrift Abb. 1.20 (`figure` mit `kinematik_geschwindigkeit_zeit_diagramm_schraeger_wurf.png`, ohne `\label`) | „Statt nur einem **Geschwindigkeits-Zeit Diagramm**, wie wir es …“ | Durchkopplung unvollständig: derselbe Begriff steht im Satz davor und in der Unterschrift selbst mit Bindestrich („Geschwindigkeits-Zeit-Diagramme“). | „Geschwindigkeits-Zeit-Diagramm“ | **korrigiert** in der interaktiven Bildunterschrift (2026-09-26, P16-9); die statische `.nur-druck`-Unterschrift ist unverändert v0.13 — seit 2026-10-15 auch statisch (v1.61.4) und im Druck korrigiert (`bf2de76`) |
| 10 | T | Fußnoten in 1.1.7 (drei) und Unterschrift von `fig:geschwindigmomentandurchschnitt` | „unter \emph{**Zusatzmaterialieren** - Interaktive Animationen zur Physik am FB 8}" (4×) | Dreher/Silbe zu viel | Zusatzmaterialien | korrigiert (2026-10-15, mit der Umstellung der ILIAS-Verweise, P21-A16, Druck erledigt `5aa9885`) |

### 1.2 Dynamik: Impuls und Kraft

Quelle: `pskript_mech_dyn_kraft_impuls_gmni_v3.tex` · WIP: `ch_01_02_dynamik_impuls_kraft.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | S | § Die Seilkraft | „Das **heisst**, dass das Seil …" | „ss" statt „ß" | heißt | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 2 | S | § Kiste auf schiefer Ebene mit Reibung | Bildunterschrift „Abbildung zum **Beispiel**: Kiste auf einer schiefen Ebene mit Reibung" | Der Kasten ist seit der Aufteilung D5 (Quell-Commit 1aceec7) ein `\brbsp`, wird also als „Rechenbeispiel" gesetzt; das Wort in der Unterschrift hat die Quelle nur in `pskript_mech_dyn_energie_arbeit_gmni_v3.tex` nachgezogen (Commit 2e6b8b7), hier nicht. | „Abbildung zum **Rechenbeispiel**: …" | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 3 | S | § Kiste auf schiefer Ebene mit Reibung | Bildunterschrift „Abbildung **zum Lösung des Beispiels**: Kiste auf einer schiefen Ebene mit Reibung, mit eingezeichneten Kräften …" | Zwei Fehler in einer Unterschrift: falscher Kasus („zum Lösung") und dasselbe nicht nachgezogene Wort wie in Nr. 2. | „Abbildung **zur Lösung des Rechenbeispiels**: …" | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 4 | T | § Umlenkrollen, Beispiel „Zwei Umlenkrollen und drei Massen" | Fließtext **und** Bildunterschrift (`fig_zwei_umlenkrollen`): „… mit zwei gleichen **Maßen** außen und einer größeren Masse in der Mitte" | „Maßen" statt „Massen" (beide Stellen; gefunden 2026-10-15 beim Bau der interaktiven Abb. 1.25, P12-E2 — die interaktive Unterschrift übernimmt den Fehler mit) | „… zwei gleichen **Massen** außen …" | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 5 | S | § Das dritte Newton'sche Gesetz, Randnotiz | `\mar{Drittes Newton'sche Gesetz}` (→ Stichwortverzeichnis) | Endung fehlt (vgl. „Erstes Newton'sches Gesetz") | Drittes Newton'sches Gesetz | korrigiert (Nutzerfreigabe 2026-10-20, v1.66.1, Stichwort im Register; Druck: P21-A20) |

### 1.3 Dynamik: Arbeit, Leistung, Energie

Quelle: `pskript_mech_dyn_energie_arbeit_gmni_v3.tex` · WIP: `ch_01_03_dynamik_arbeit_energie.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | S | § Die potentielle Energie | „**Konservativ heisst** so viel wie …" | „ss" statt „ß" | heißt | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |

### 1.4 Kinematik der Drehbewegung / Kreisbahnen

Quelle: `pskript_mech_kin_dreh_und_kreis_v1.tex` · WIP: `ch_01_kreisbewegungen.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | § Die Kreisbahn | „einsetzen und die **draus** resultierenden …" | „draus" statt „daraus" | daraus | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |

### 1.5 Dynamik der Drehbewegung / Rotation

Quelle: `pskript_mech_dyn_drehung_und_rotation_v1.tex` · WIP: `ch_02_dynamik_drehbewegung.html`

**Besonderheit:** Dieser Abschnitt wurde bei der Migration korrekturgelesen —
die meisten Quellfehler sind im WIP **korrigiert** (Status „korrigiert"), nur
wenige blieben erhalten. Der einzige migrierte Abschnitt, der so von der
1:1-Konvention abweicht.

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | S | § Starre Körper | „den starren Körper **physiklaisch** beschreiben" | Buchstabendreher | physikalisch | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 2 | T | § Starre Körper | „und **numerieren** diese Würfel" | alte Rechtschreibung | nummerieren | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | T/S | § Starre Körper | „die Dichte ist im **allgmeinen einen Funktoin** des Orts" | „allgmeinen" (e fehlt); „einen Funktoin" (Dreher + „einen"→„eine") | allgemeinen / eine Funktion | erhalten |
| 4 | S | § Starre Körper | „das Volumenintegral **heisst** unter anderem" | „ss" statt „ß" | heißt | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 5 | T | § Das Massenträgheitsmoment eines starren Körpers | „auch ohne **detailierte** Berechnung" | ein „l" fehlt | detaillierte | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 6 | T | § Drehimpuls und (Massen-)Trägheitsmoment | „zum Quadrat des **Abstandses**" | zusätzliches „s" | Abstandes | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 7 | T | § Drehmoment | „in unserer **Vorstellunng** massenlose Achse" | Doppel-„n" | Vorstellung | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 8 | T | § Drehmoment | „bei **deisem** Abstand … Die Kraft **bewerkt** …" | „deisem" (Dreher); „bewerkt" statt „bewirkt" | diesem / bewirkt | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 9 | T | § Drehmoment | „Unserer **Defintion** folgend" | „i" fehlt | Definition | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 10 | T | § Die Kippbedingung bei starren Körpern | „kann ein **Volumnen** definiert werden" | „mn" statt „m" | Volumen | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 11 | T | § Drehimpulserhaltung | „Masse A **befidnet** sich" | Buchstabendreher | befindet | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 12 | T | § Drehende Räder | „die **Acshse** nicht rotieren" | Buchstabendreher | Achse | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 13 | T | § Rollbewegung | „**Beachsten** Sie, dass …" | zusätzliches „s" | Beachten | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 14 | T | § Rollbewegung | „beiden Herleitungen **nuzten** wir" | „nuzten" | nutzten | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 15 | T | § Rollbewegung | „nur auf die **Kompoente** der Gewichtskraft" | „n" fehlt | Komponente | korrigiert; Druck korrigiert 2026-10-15 (`bf2de76`) |
| 16 | F | § Rollbewegung, Unterschrift `fig:skript_rotation_rollbewegung_schritt5` (Abb. 1.71) und Grafik `rollbewegung_schritt5` | „Haftreibungskräfte …, welche die Hangabtriebskraft am Auflagepunkt … **kompensieren**"; die Grafik zeichnet \(F_R\) etwa so lang wie \(F_H\) | Würde die Haftreibung \(F_H\) kompensieren, wäre die Summe der Kräfte entlang der Ebene null und der Schwerpunkt würde nicht beschleunigen. Für reines Rollen gilt \(F_R = F_H\cdot k/(1+k)\) mit \(J_S = k\,m r^2\), beim Vollzylinder also \(F_R = F_H/3\) | „…, welche am Auflagepunkt der Hangabtriebskraft **entgegenwirken** (beim Vollzylinder mit einem Drittel ihres Betrags)"; \(F_R\) in der Grafik entsprechend kürzer | erhalten (Unterschrift 1:1). Die interaktive Fassung (v1.62.0, Motor `rollen`) zeichnet \(F_R\) maßstäblich als \(F_H/3\). Befund vom Nutzer bestätigt 2026-10-20; eine Textkorrektur braucht eine eigene Freigabe |

### 1.6 Bezugsysteme und Scheinkräfte

Quelle: `pskript_mech_bezugsysteme_und_scheinkraefte.tex` · WIP: `ch_01_06_bezugsysteme_scheinkraefte.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | § Nicht-inertiale Bezugssysteme und Scheinkräfte | „Ein **weiters** Bezugsystem bewegt sich …" | „e" fehlt (Adjektiv) | weiteres | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 2 | T | 277–278 | Beispiel-Titel „**Druchfluss**messer auf Basis …" | Buchstabendreher | Durchflussmesser | korrigiert (2×) (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | T | § Nicht-inertiale Bezugssysteme und Scheinkräfte, Randnotiz | `\mar{Trägheitskraft/ Scheinkreaft}` (→ Stichwortverzeichnis) | Buchstabendreher „Scheinkreaft", Leerzeichen nach „/" | Trägheitskraft/Scheinkraft | korrigiert (Nutzerfreigabe 2026-10-20, v1.66.1, Stichwort im Register; Druck: P21-A20) |

### 1.7 Stöße

Quelle: `pskript_mech_dyn_stoesse.tex` · WIP: `ch_01_07_stoesse.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | § Elastische Stöße | „da jedoch keine **äußerden** Kräfte wirken" | zusätzliches „d" | äußeren | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 2 | T | § Elastische Stöße | „zur **Verfüggung** stehenden Mittel" | Doppel-„g" | Verfügung | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | T | § Stoß gleicher Massen | „mit … Geschwindigkeit frontal **aufeinadner**" | Dreher „dn"→„nd" | aufeinander | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |

### 1.8 Gravitation

Quelle: `pskript_mech_gravitation_v1.tex` · WIP: `ch_01_08_gravitation.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | § Die Gravitationsbeschleunigung | „**Draus** ergibt sich …" | „a" fehlt | Daraus | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |

---

## TK 2 — Elektromagnetismus

### 2.0 Einleitung und Motivation

Quelle: `pskript_em_einleitung_und_motivation.tex` · WIP: `ch_03_00_einleitung.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | Datei = Abschnitt | „in Fahr- und Flugzeugen, in **Robotoren**" | „Robotoren" statt „Robotern" | Robotern | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 2 | T | Datei = Abschnitt | „der Elektrostatik, der **Elekrodynamik**" | „t" fehlt | Elektrodynamik | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | S | Datei = Abschnitt | „von großer **Bedeuten**" | falsche Endung | Bedeutung | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |

### 2.1 Grundlagen der Elektrizitätslehre

Quelle: `pskript_em_grundlagen_der_elektrizitaetslehre.tex` · WIP: `ch_03_01_grundlagen_elektrizitaetslehre.html`

*Keine einfachen Wort-Tippfehler gefunden (Komposita-interne Fehler nicht ausgeschlossen, s. Methodenhinweis).*

### 2.2 Elektrostatik

Quelle: `pskript_em_elektrostatik.tex` · WIP: `ch_03_02_elektrostatik.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | § Ladungsdichten | „also eine **insgesammt** große Ladungsmenge" | Doppel-„m" | insgesamt | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 2 | T | § Die Coulomb-Kraft | „Objekte wir zum **Bespiel** Blätter" | „i" fehlt | Beispiel | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | T | § Anmerkung | Beispiel-Titel „**Überlagung** von Feldern" | „er" fehlt | Überlagerung | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 4 | S | § Der elektrische Dipol | „**Vektorell** gilt:" | falsche Endung | Vektoriell | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 5 | T | § Das elektrische Potential | „Ladung bei der **Bewegun** von A nach B" | „g" fehlt | Bewegung | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 6 | T | § Das elektrische Potential | „$\pm\sigma$ im **Berag** gleich" | Dreher | Betrag | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 7 | S | § Die Kapazität | „… befindet, **heisst** \point{Kondensator}" | „ss" statt „ß" | heißt | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 8 | S | § Die Kapazität | „anderererseits: **wieviel** Potentialdifferenz" | Getrenntschreibung | wie viel | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 9 | T | § Ladungsdichten | „hatten wir schon in **Abschnit** \ref{…}" | „t" fehlt — im WIP wurde das getippte Wort durch den `data-ref-sec`-Querverweis ersetzt (rendert „Abschnitt N"), der Fehler existiert dort nicht mehr | Abschnitt | korrigiert (via xref); Druck korrigiert 2026-10-15 (`bf2de76`) |

Anmerkung zu Nr. 8: „anderererseits" (Z. 562) trägt zusätzlich ein zu viel
gesetztes „er" — steht so im Fließtext wie im WIP (erhalten).

### 2.3 Elektrodynamik und Magnetismus

Quelle: `pskript_em_elektrodynamik_und_magnetismus.tex` · WIP: `ch_03_03_elektrodynamik_magnetismus.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | § Stromstärke und Stromdichte | „der Platten des **Kondesators**, so **herscht** zwischen …" | „Kondesators" (n fehlt); „herscht" (r fehlt) | Kondensators / herrscht | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 2 | T | § Stromstärke und Stromdichte | „da man heute **weiss**, dass …" | „ss" statt „ß" | weiß | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | T | § Stromstärke und Stromdichte | „… installation **beützt** wird" | „n" fehlt | benützt | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 4 | T | § Stromstärke und Stromdichte | „auf den ersten Blick der **Intiution**" | Buchstabendreher | Intuition | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 5 | T | 20 / 32 / 412 | „**Defintion**" | „i" fehlt | Definition | korrigiert (3×) (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 6 | T | § Die magnetische Induktion | „**Wäherend** die Kraft immer …" | zusätzliches „e" | Während | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 7 | T | § Die magnetische Induktion | „im Raum ab, der **betrachet** wird" | „t" fehlt | betrachtet | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 8 | T | § Die magnetische Induktion | „Die **magentische Indukltion** ist zylindersymmetrisch" | „magentische" (Dreher); „Indukltion" (zusätzliches „l") | magnetische / Induktion | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 9 | T | § Die magnetische Induktion | „das Sie vielleicht schon **kennnen**" | Dreifach-„n" | kennen | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 10 | T | § Magnetismus in Materie | „ein **einzeles** Atom" | „n" fehlt | einzelnes | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |

Ausgeschlossen als Nicht-Fehler: „**Weiss**'sche Bezirke" (Z. 783/838) —
Eigenname des Physikers Pierre Weiss, korrekt.

---

## TK 3 — Schwingungen und Wellen

### 3.0 Einleitung und Motivation

Quelle: `pskript_sw_einleitung_und_motivation.tex` · WIP: `ch_04_00_einleitung.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | Datei = Abschnitt | „dass das **Feder Masse**-Pendel eine periodische Bewegung ausführt" | Bindestrich fehlt | Feder-Masse-Pendel | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 2 | T | Datei = Abschnitt | „im freien Fall die Masse **die Masse** von einer …" | Wortdopplung | (einmal „die Masse") | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | T | Datei = Abschnitt | „von einer **Strart**höhe bis zum Boden fällt" | Buchstabendreher | Starthöhe | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 4 | S | Datei = Abschnitt | „ist jedoch nur **ein einzige** Beispiel" | falsche Flexion | ein einziges | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 5 | T | Datei = Abschnitt | „bei der **c**harakterisierung von Materialien" | Kleinschreibung (Substantiv) | Charakterisierung | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |

---

### 3.1 Schwingungen

Quelle: `pskript_sw_schwingungen.tex` · WIP: `ch_04_01_schwingungen.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | § Harmonische Schwingungen | „Gilt oben **dargesellte** Proportionalität" | Buchstabendreher (t fehlt) | dargestellte | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 2 | T | § Harmonische Schwingungen | „unter **Anwednung** des zweiten Newtonschen Gesetzes" | n fehlt | Anwendung | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 3 | T | § Kreisfrequenz, Frequenz und Periode | „müssen wir uns **zunäcsht** klar machen" | Buchstabendreher (cs statt n) | zunächst | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 4 | T | § Das Fadenpendel | „Die Auslenkung des **Fadenpedels** aus seiner Ruhelage" | n fehlt | Fadenpendels | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 5 | S | § Das Fadenpendel | „Es handelt sich also, das sieht man an den Eigenschaften …, um eine Rückstellkraft" | Satzbau (Einschub bricht „es handelt sich um") | (umformulieren) | erhalten — bewusst (Nutzerentscheidung 2026-10-15: Satzbau bleibt, in beiden Fassungen) |
| 6 | S | § Das Fadenpendel | „Es handelt sich also **bei Schwingung** des Fadenpendels" | „der" fehlt | bei der Schwingung | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 7 | F | § Horizontales Feder-Masse-System | „(siehe Abbildung \ref{fig:feder_masse_schwingung_horizontal})" | Referenz auf **nicht existente** Abbildung (es gibt nur das vertikale Feder-Masse-Pendel, Abb. 3.3); im PDF „Abbildung ??" | (Klammusdruck weglassen) | korrigiert — Klammusdruck „(siehe Abbildung …)" weggelassen, Sachtext unverändert; in ch_04_01-Kopf dokumentiert |
| 8 | T | § Harmonische Schwingungen | „die Funktion \ref{eq:allg_loesung_harmonische_schwingung2}" | Label-Tippfehler (Unterstrich vor der 2 fehlt) → undefiniertes Label | eq:allg_loesung_harmonische_schwingung_2 | korrigiert — data-ref-eq zeigt auf die offensichtlich gemeinte Kosinus-Form (Z. 359 verwendet sie korrekt); in ch_04_01-Kopf dokumentiert |
| 9 | S | § Anfangsbedingungen und Anfangswertprobleme | „(Gleichung \ref{…_2}) und Gleichung \ref{…})" | Klammerfehler (unebenmäßige Klammern) | (Kommasetzung) | korrigiert — xref-bedingt zu „, (3.1.16) und (3.1.15)," umgeformt (Deskriptor-Verdopplung vermieden) |

---

### 3.2 Wellen

Quelle: `pskript_sw_wellen.tex` · WIP: `ch_04_02_wellen.html`

Die v0.13-Quelle enthält **keinen Inhalt** zu „Wellen" — die Datei besteht nur
aus dem Vermerk, dass das Kapitel im WS 2025/26 nicht behandelt wurde. Der
Abschnitt wurde als **Platzhalter-Stub** (h2 + Quellnotiz) migriert.

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | T | Datei = Abschnitt | „wird dieser **Abschitt** zunächst ausgelassen" | n fehlt | Abschnitt | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |

---

## Anhang A — Systematisches Lösen von Physikaufgaben

Quelle: `pskript_anhang_loesungsstrategie_v1.tex` (Stand `e764b98`) · WIP: `ch_A_loesungsstrategie.html`

| # | Art | Quelle (Abschnitt) | Stelle | Befund | Korrekt | WIP |
|---|-----|----------------|--------|--------|---------|-----|
| 1 | S | § Aufgabenstellung erfassen | „wieviel signifikante Stellen" | Getrennt- und Pluralschreibung | wie viele signifikante Stellen | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 2 | S | § Aufgabenstellung erfassen | „ob **eine** Vektor oder ein Skalar" | Genus | ein Vektor | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 3 | T | § Aufgabenstellung erfassen | „sollten Sie sich darüber **gedanken** machen" | Großschreibung | Gedanken | korrigiert (Freigabe Tippfehler 2026-10-15, v1.61.2; Druck: P21-A17, erledigt `bf2de76`) |
| 4 | S | § Einordnung › Rotiert, Kasten „Vorgehen bei Drehbewegungen …" | „muss noch \(m\cdot d^2\) **zu vorher** ermittelten Massenträgheitsmoment addiert werden" | Artikel fehlt | zum vorher ermittelten | korrigiert (Freigabe Sprachfälle 2026-10-15, v1.61.3; Druck: P21-A18, erledigt `ebbada7`) |
| 5 | F | § Einordnung, `fig:diagramm1`, Knoten „Mechanik" | „Kap.~\ref{chap_schwingungen}" | `\label{chap_schwingungen}` steht in `pskript_sw_schwingungen.tex`, also hinter `\section{Schwingungen}` — `\ref` liefert die **Abschnitts**nummer, im PDF steht „Kap. 3.1" | Abschn.~\ref{sec_sw_schwingungen} (Abschn. 3.1) | korrigiert — „Abschn. 3.1" auf dieselbe Zielseite; P21-6 |

---

## Noch nicht migriert

- **Kapitel „Dynamik der Drehbewegung" (ch_02-Gerüst `ch_02_kinematik_starrer_koerper.html`)** — Altgerüst, nicht Teil der aktiven Migration.

*(Funde bei der jeweiligen Migration hier nachtragen.)*
