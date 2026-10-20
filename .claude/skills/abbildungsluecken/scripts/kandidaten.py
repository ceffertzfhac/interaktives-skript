#!/usr/bin/env python3
"""kandidaten.py — Stellen im interaktiven Skript finden, an denen eine
Abbildung hilfreich sein koennte, es aber keine gibt (Skill abbildungsluecken).

Das Skript ENTSCHEIDET nichts. Es filtert die ~400 Seiten Prosa auf eine kurze,
nach Punkten sortierte Liste von Kandidaten, damit nur diese Stellen gelesen
und beurteilt werden muessen (Token-Effizienz). Einheiten:

  * Unterabschnitt (h3, sonst h2) ohne jede Abbildung,
  * Kasten (beispiel/rechenbeispiel/aufgabe/bemerkung/wichtig) ohne Abbildung,
  * langer Text-Abschnitt ZWISCHEN zwei Abbildungen in einem Unterabschnitt.

Punkte: Wortzahl, Dichte anschaulicher Begriffe (Kraft, Winkel, Bahn,
Komponente, schiefe Ebene, Feld, …), Formeldichte, ausdrueckliche
Vorstellungs-Signale („stellen Sie sich vor", „betrachten wir", „skizzieren").
Bereits im Register P29 gefuehrte Stellen (angenommen, abgelehnt, erledigt)
werden ausgeblendet — abgelehnte also nicht erneut vorgeschlagen.

Aufruf (aus der Repo-Wurzel):
  python3 .claude/skills/abbildungsluecken/scripts/kandidaten.py               # alle Fragmente
  python3 .claude/skills/abbildungsluecken/scripts/kandidaten.py ch_01_02      # nur passende Dateien
  python3 … --top 15 --min-woerter 150
  python3 … --register        # nur P29 pruefen (Status-/P21-Konsistenz), keine Suche
"""
import argparse
import html
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
CHAP = ROOT / 'InteraktivesSkript_WIP' / 'chapters'
REG = ROOT / 'backlog' / 'P29-abbildungsluecken.md'

KASTEN = {'beispiel', 'rechenbeispiel', 'aufgabe', 'bemerkung', 'wichtig'}
# Begriffe, bei denen ein Bild erfahrungsgemaess traegt (Geometrie, Richtung,
# Anordnung, Verlauf). Stamm-Suche, Kleinschreibung.
ANSCHAULICH = [
    'kraft', 'kräfte', 'vektor', 'komponente', 'zerleg', 'winkel', 'richtung', 'senkrecht',
    'parallel', 'bahn', 'kreis', 'radius', 'achse', 'koordinatensystem', 'ebene', 'schief',
    'rolle', 'seil', 'feder', 'pendel', 'hebel', 'drehmoment', 'schwerpunkt', 'auflage',
    'reibung', 'normalkraft', 'stoß', 'kollision', 'feld', 'feldlinie', 'ladung', 'leiter',
    'spule', 'kondensator', 'platte', 'strom', 'magnet', 'welle', 'schwingung', 'amplitude',
    'verlauf', 'diagramm', 'kurve', 'fläche', 'volumen', 'geschwindigkeit', 'beschleunigung',
    'bezugssystem', 'rotier', 'trajektorie', 'umlauf', 'gefälle', 'neigung',
]
SIGNAL = [
    'stellen sie sich', 'stellen wir uns', 'man stelle sich', 'betrachten wir', 'betrachten sie',
    'skizz', 'zeichn', 'wie man sieht', 'anschaulich', 'veranschaulich', 'man erkennt',
    'in der skizze', 'gedankenexperiment',
]
FORMEL = re.compile(r'\\\[|\$\$|\\begin\{(equation|align|gather)')


class Frag(HTMLParser):
    """Laeuft einmal durch ein Fragment und sammelt Einheiten mit Text, Formeln
    und Abbildungen. Abbildung = figure.abbildung oder .aspekt-figur."""

    def __init__(self, datei):
        super().__init__(convert_charrefs=True)
        self.datei = datei
        self.einheiten = []          # fertige Einheiten
        self.abschnitt = None        # aktueller Unterabschnitt
        self.kasten = []             # Stapel offener Kaesten (dict, tiefe)
        self.tiefe = 0
        self.in_kopf = None          # 'h2'/'h3' waehrend der Ueberschrift
        self.kopftext = ''
        self.skip = 0                # in <script>/<style>/<figcaption>

    # -- Einheiten --
    def neu(self, art, titel, anker):
        return {'datei': self.datei, 'art': art, 'titel': titel, 'anker': anker,
                'text': [], 'abb': 0, 'formeln': 0, 'segmente': [[]]}

    def schliesse_abschnitt(self):
        if self.abschnitt:
            self.einheiten.append(self.abschnitt)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        klassen = set((a.get('class') or '').split())
        if tag not in ('br', 'img', 'input', 'hr', 'meta', 'link', 'source'):
            self.tiefe += 1
        if tag in ('script', 'style', 'figcaption'):
            self.skip += 1
        if tag in ('h2', 'h3') and 'inhaltsverzeichnis' in klassen:
            self.in_kopf, self.kopftext = tag, ''
        istAbb = (tag == 'figure' and 'abbildung' in klassen) or 'aspekt-figur' in klassen
        if istAbb:
            if self.abschnitt:
                self.abschnitt['abb'] += 1
                self.abschnitt['segmente'].append([])
            for k in self.kasten:
                k['abb'] += 1
        if tag == 'div' and klassen & KASTEN:
            art = sorted(klassen & KASTEN)[0]
            k = self.neu('kasten:' + art, a.get('data-title') or art,
                         (self.abschnitt or {}).get('titel', '?'))
            k['tiefe'] = self.tiefe
            self.kasten.append(k)

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'figcaption'):
            self.skip = max(0, self.skip - 1)
        if self.in_kopf and tag == self.in_kopf:
            titel = re.sub(r'\s+', ' ', self.kopftext).strip()
            self.schliesse_abschnitt()
            self.abschnitt = self.neu('abschnitt', titel, titel)
            self.in_kopf = None
        if self.kasten and tag == 'div' and self.kasten[-1]['tiefe'] == self.tiefe:
            self.einheiten.append(self.kasten.pop())
        if tag not in ('br', 'img', 'input', 'hr', 'meta', 'link', 'source'):
            self.tiefe -= 1

    def handle_data(self, data):
        if self.in_kopf:
            self.kopftext += data
            return
        if self.skip:
            return
        for e in ([self.abschnitt] if self.abschnitt else []) + self.kasten:
            e['text'].append(data)
            e['segmente'][-1].append(data)

    def close(self):
        super().close()
        while self.kasten:
            self.einheiten.append(self.kasten.pop())
        self.schliesse_abschnitt()


# Einheiten, an denen keine neue Abbildung hingehoert: Zusammenfassungen
# (wiederholen nur) und Lernziele.
AUSGENOMMEN = re.compile(r'zusammenfassung|lernziel', re.I)


def bewerte(e, min_woerter):
    if AUSGENOMMEN.search(e['titel']) or e['art'] in ('kasten:zusammenfassung',):
        return None
    roh = ' '.join(e['text'])
    formeln = len(FORMEL.findall(roh))
    # Formeln nicht als Woerter zaehlen
    prosa = re.sub(r'\\\[.*?\\\]|\$\$.*?\$\$|\\\(.*?\\\)', ' ', roh, flags=re.S)
    woerter = re.findall(r'[A-Za-zÄÖÜäöüß]{2,}', prosa)
    n = len(woerter)
    if n < min_woerter:
        return None
    klein = prosa.lower()
    treffer = {b: klein.count(b) for b in ANSCHAULICH if b in klein}
    signale = [s for s in SIGNAL if s in klein]
    dichte = sum(treffer.values()) / max(n, 1) * 100
    # Dichte zaehlt erst mit Laenge: in einer 200-Wort-Zusammenfassung ist
    # jedes zweite Wort ein Fachbegriff, ohne dass dort ein Bild hingehoert.
    gewicht = min(n, 800) / 800
    punkte = min(n, 1200) / 100 + 3 * dichte * gewicht + 4 * len(signale) + 0.5 * min(formeln, 10)
    if e['art'] == 'abschnitt' and e['abb']:
        # Abschnitt hat Abbildungen: nur das laengste bildlose Segment zaehlt
        seg = max((' '.join(s) for s in e['segmente']), key=len)
        sw = len(re.findall(r'[A-Za-zÄÖÜäöüß]{2,}', seg))
        if sw < max(min_woerter, 400):
            return None
        punkte = min(sw, 1200) / 100 + 2 * dichte * gewicht + 4 * len(signale)
        art = 'langes bildloses Stück'
        n = sw
    else:
        if e['abb']:
            return None
        art = e['art']
    start = ' '.join(re.sub(r'\s+', ' ', prosa).strip().split()[:12])
    return {
        'punkte': round(punkte, 1), 'art': art, 'datei': e['datei'], 'titel': e['titel'],
        'anker': e['anker'], 'woerter': n, 'formeln': formeln, 'signale': signale,
        'begriffe': sorted(treffer, key=lambda b: -treffer[b])[:6], 'start': start,
    }


def register_schluessel():
    """Anker der schon gefuehrten Stellen: Zeilen '- **Stelle:** <datei> · <titel>'."""
    if not REG.exists():
        return set()
    t = REG.read_text(encoding='utf-8')
    return {(m.group(1).strip(), m.group(2).strip()) for m in
            re.finditer(r'\*\*Stelle:\*\*\s*`?([\w./-]+?)`?\s*·\s*(.+)', t)}


def pruefe_register():
    if not REG.exists():
        print(f'Register fehlt: {REG}')
        return 1
    t = REG.read_text(encoding='utf-8')
    eintraege = re.split(r'\n(?=#### )', t)
    probleme = 0
    for e in eintraege:
        if not e.startswith('#### '):
            continue
        kopf = e.splitlines()[0]
        status = re.search(r'\*\*Status:\*\*\s*([^\n·(]+)', e)
        s = status.group(1).strip().lower() if status else ''
        if not s:
            print(f'✗ ohne Status: {kopf}'); probleme += 1; continue
        # 'nur interaktiv': unnummerierte Bildschirmfigur ohne Druck-Gegenstueck
        # (Nutzerentscheidung je Figur) -> kein P21, aber die Begruendung muss
        # unter **Druck:** stehen und der Haken gesetzt sein.
        if s.startswith('nur interaktiv'):
            if not re.search(r'\*\*Druck:\*\*\s*\S', e) or '[x]' not in e:
                print(f'✗ nur interaktiv ohne Begruendung oder Haken: {kopf}'); probleme += 1
            continue
        if s.startswith(('umgesetzt', 'erledigt')) and not re.search(r'P21-(A\d+|\d+)', e):
            print(f'✗ {s} ohne P21-Verweis (Druck nicht nachgehalten): {kopf}'); probleme += 1
        if s.startswith('erledigt') and '[x]' not in e:
            print(f'✗ erledigt, aber Druck-Haken offen: {kopf}'); probleme += 1
    print('Register P29: ' + ('in Ordnung' if not probleme else f'{probleme} Befund(e)'))
    return 1 if probleme else 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('filter', nargs='*', help='Teil des Dateinamens, z. B. ch_01_02')
    ap.add_argument('--top', type=int, default=20)
    ap.add_argument('--min-woerter', type=int, default=180)
    ap.add_argument('--register', action='store_true')
    a = ap.parse_args()
    if a.register:
        sys.exit(pruefe_register())

    gefuehrt = register_schluessel()
    kandidaten = []
    for f in sorted(CHAP.glob('ch_*.html')):
        if a.filter and not any(x in f.name for x in a.filter):
            continue
        p = Frag(f.name)
        p.feed(f.read_text(encoding='utf-8'))
        p.close()
        for e in p.einheiten:
            k = bewerte(e, a.min_woerter)
            if not k:
                continue
            if (k['datei'], k['titel']) in gefuehrt or (k['datei'], k['anker']) in gefuehrt:
                continue
            kandidaten.append(k)
    kandidaten.sort(key=lambda k: -k['punkte'])
    print(f'{len(kandidaten)} Kandidaten (gezeigt: {min(a.top, len(kandidaten))}); '
          f'schon im Register P29: {len(gefuehrt)} Stellen ausgeblendet\n')
    for i, k in enumerate(kandidaten[:a.top], 1):
        ort = k['titel'] if k['art'] != 'abschnitt' and not k['art'].startswith('langes') else k['anker']
        print(f"{i:2}. [{k['punkte']:5}] {k['datei']} · {html.unescape(ort)}")
        if k['art'].startswith('kasten'):
            print(f"      {k['art']} „{k['titel']}“ in: {k['anker']}")
        else:
            print(f"      {k['art']}")
        print(f"      {k['woerter']} Wörter, {k['formeln']} Formeln; Begriffe: {', '.join(k['begriffe']) or '—'}"
              + (f"; Signale: {', '.join(k['signale'])}" if k['signale'] else ''))
        print(f"      beginnt: „{k['start']} …“")


if __name__ == '__main__':
    main()
