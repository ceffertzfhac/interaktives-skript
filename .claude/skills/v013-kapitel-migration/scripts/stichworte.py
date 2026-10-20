#!/usr/bin/env python3
"""stichworte.py — Stichwort-Markierungen fuer das Stichwortverzeichnis
(BACKLOG P12-D3).

Im Druckskript entsteht jeder Indexeintrag aus \\point{Begriff} (fett + Rand-
notiz + Index) oder \\mar{Begriff} (nur Randnotiz + Index), s.
Physik_skript_header_gmni_v3.tex. Das WIP setzt \\point als <strong> und laesst
\\mar entfallen (MIGRATION-Runbook). Dieses Skript traegt die Indexstellen ins
WIP nach, OHNE sichtbare Aenderung:

  \\point{X}  ->  <strong data-stichwort="X">X</strong>   (vorhandenes <strong>)
  \\mar{X}    ->  <span class="stichwort-anker" data-stichwort="X"></span>
                 vor der Textstelle, an der die Randnotiz im Druck steht

Das Register selbst baut src/stichworte.js zur Laufzeit aus diesen Attributen.

Zuordnung: je Quelldatei (nur die vom Master per \\input eingebundenen) wird
jede Stelle ueber den Text danach im zugehoerigen Fragment gesucht (Wortfolge,
unscharf). Ein \\point muss auf ein <strong> mit gleichem Text fallen.

  python3 stichworte.py            # Probelauf: Bericht, schreibt nichts
  python3 stichworte.py --schreiben
  python3 stichworte.py --datei ch_01_01   # nur Fragmente, deren Name passt

Schon markierte Stellen (data-stichwort vorhanden) werden uebersprungen —
das Skript ist wiederholbar, z. B. nach einer Kapitelmigration.
"""
import argparse, difflib, html, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
SRC = ROOT / 'Input' / 'v0.13'
CH = ROOT / 'InteraktivesSkript_WIP' / 'chapters'

# Fragmente ohne Quellverweis im Kopf (Altbestand)
EXTRA_MAP = {'pskript_mech_kin_dreh_und_kreis_v1.tex': 'ch_01_kreisbewegungen.html'}


def fragment_map():
    m = dict(EXTRA_MAP)
    for f in sorted(CH.glob('ch_*.html')):
        hit = re.search(r'pskript_[a-z0-9_]*\.tex', f.read_text(encoding='utf-8')[:3000])
        if hit and hit.group(0) not in m:
            m[hit.group(0)] = f.name
    return m


def eingebundene_dateien():
    master = re.sub(r'(?<!\\)%.*', '', (SRC / 'Physik_pskript_v0.13.tex').read_text(encoding='utf-8'))
    out = []
    for f in re.findall(r'\\input\{([^}]+)\}', master):
        if f.startswith('pskript'):
            out.append(f if f.endswith('.tex') else f + '.tex')
    return out


def arg_ende(s, i):
    """Index hinter der schliessenden Klammer eines {…}-Arguments ab s[i]=='{'."""
    tiefe = 0
    for j in range(i, len(s)):
        if s[j] == '{' and (j == 0 or s[j - 1] != '\\'):
            tiefe += 1
        elif s[j] == '}' and s[j - 1] != '\\':
            tiefe -= 1
            if tiefe == 0:
                return j + 1
    return len(s)


def tex_text(s):
    """LaTeX grob zu Fliesstext-Woertern (fuer den Kontextvergleich)."""
    s = re.sub(r'\\(point|mar)\{', '{', s)
    s = re.sub(r'\\footnote\{[^{}]*\}', ' ', s)
    s = re.sub(r'\$[^$]*\$|\\\(.*?\\\)', ' ', s)
    s = re.sub(r'\\[a-zA-Z]+\*?(\[[^\]]*\])?', ' ', s)
    s = s.replace('~', ' ').replace(',,', '').replace("''", '')
    s = re.sub(r'[{}\\]', ' ', s)
    return woerter(s)


def woerter(s):
    return re.findall(r'[A-Za-zÄÖÜäöüß0-9]+', s.lower())


# Freigegebene Korrekturen von Indexbegriffen der Vorlage (QUELLEN_FEHLER.md,
# 1.2 Nr. 5 und 1.6 Nr. 3, Nutzerfreigabe 2026-10-20): das WIP traegt die
# korrigierte Form; ohne diese Tabelle wuerde ein erneuter Lauf die Stelle als
# unmarkiert ansehen und doppelt markieren.
KORREKTUR = {
    'Trägheitskraft/ Scheinkreaft': 'Trägheitskraft/Scheinkraft',
    "Drittes Newton'sche Gesetz": "Drittes Newton'sches Gesetz",
}


def begriff_klar(b):
    b = b.replace('\\&', '&').replace('~', ' ').replace('\xa0', ' ')
    b = re.sub(r'\\[a-zA-Z]+\{([^}]*)\}', r'\1', b)
    b = re.sub(r'\s+', ' ', b).strip()
    return KORREKTUR.get(b, b)


def quellstellen(tex):
    s = re.sub(r'(?<!\\)%.*', '', tex)
    out = []
    for m in re.finditer(r'\\(point|mar)\{', s):
        a = m.end() - 1
        e = arg_ende(s, a)
        begriff = begriff_klar(s[a + 1:e - 1])
        danach = tex_text(s[e:e + 600])[:14]
        davor = tex_text(s[max(0, m.start() - 400):m.start()])[-10:]
        out.append({'art': m.group(1), 'begriff': begriff, 'danach': danach, 'davor': davor})
    return out


class Fragment:
    """HTML mit Wortindex: jedes Wort kennt seine Zeichenposition im HTML."""
    def __init__(self, text):
        self.text = text
        self.neu_index()

    def neu_index(self):
        t = self.text
        self.w, self.pos = [], []
        # Kommentare und Tags ueberspringen, Inline-Mathe als Luecke
        for m in re.finditer(r'<!--.*?-->|<[^>]+>|\\\(.*?\\\)|\\\[.*?\\\]|\\begin\{(equation|align)\*?\}.*?\\end\{\1\*?\}|&[a-z#0-9]+;|[A-Za-zÄÖÜäöüß0-9]+', t, re.S):
            g = m.group(0)
            if g[0] in '<\\&':
                continue
            self.w.append(g.lower()); self.pos.append(m.start())

    def suche(self, folge, ab=0):
        """Bester Startindex (Wortindex) fuer die Wortfolge, mit Guete 0..1."""
        if not folge:
            return None, 0
        n = len(folge)
        erstes = set(folge[:3])
        best, guete = None, 0
        for i in range(ab, len(self.w) - n + 1):
            if self.w[i] not in erstes and self.w[i + 1] not in erstes:
                continue
            r = difflib.SequenceMatcher(None, folge, self.w[i:i + n], autojunk=False).ratio()
            if r > guete:
                best, guete = i, r
        return best, guete


STRONG = re.compile(r'<strong(\s[^>]*)?>(.*?)</strong>', re.S)


def text_von(h):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', h))).strip()


def bearbeite(tex_name, frag_name, schreiben, bericht):
    frag_pfad = CH / frag_name
    fr = Fragment(frag_pfad.read_text(encoding='utf-8'))
    stellen = quellstellen((SRC / tex_name).read_text(encoding='utf-8'))
    ok = 0
    einfuegen = []   # (zeichenpos, text_alt_len, neuer_text)
    # Schon vorhandene Markierungen je (Art, Begriff) verrechnen -> wiederholbar
    vorhanden = {}
    for m in re.finditer(r'<(strong|span class="stichwort-anker")[^>]*data-stichwort="([^"]*)"', fr.text):
        k = ('point' if m.group(1) == 'strong' else 'mar', html.unescape(m.group(2)))
        vorhanden[k] = vorhanden.get(k, 0) + 1
    for st in stellen:
        b = st['begriff']
        k = (st['art'], b)
        if vorhanden.get(k, 0) > 0:
            vorhanden[k] -= 1; ok += 1; continue
        if st['art'] == 'point':
            # Kandidaten: <strong> mit gleichem Text, nach Kontext gewichtet
            # Erst exakter Text; sonst eine Beugungsform (das WIP hat z. B.
            # „mathematischer" zu „mathematischen Definitionsbereich" korrigiert)
            kandid = []
            for m in STRONG.finditer(fr.text):
                t = text_von(m.group(2))
                if m.group(1) and 'data-stichwort' in m.group(1):
                    continue
                if t != b and not (t.lower().rstrip(':')[:4] == b.lower()[:4]
                                   and difflib.SequenceMatcher(None, t.lower().rstrip(':'), b.lower()).ratio() >= 0.88):
                    continue
                wi = next((k for k, p in enumerate(fr.pos) if p >= m.end()), len(fr.w))
                nach = fr.w[wi:wi + len(st['danach'])]
                vor = fr.w[max(0, wi - len(woerter(b)) - len(st['davor'])):max(0, wi - len(woerter(b)))]
                g = (difflib.SequenceMatcher(None, st['danach'], nach).ratio()
                     + difflib.SequenceMatcher(None, st['davor'], vor).ratio()) / 2
                kandid.append((g, m))
            if not kandid:
                bericht.append(f'  ✗ \\point „{b}" — kein <strong> mit diesem Text')
                continue
            g, m = max(kandid, key=lambda x: x[0])
            exakt = text_von(m.group(2)) == b
            if (g < 0.35 and len(kandid) > 1) or (not exakt and g < 0.6):
                bericht.append(f'  ? \\point „{b}" — {len(kandid)} Kandidaten, bester Kontext {g:.2f}')
                continue
            alt = m.group(0)
            neu = alt.replace('<strong', f'<strong data-stichwort="{html.escape(b, quote=True)}"', 1)
            einfuegen.append((m.start(), len(alt), neu)); ok += 1
        else:
            i, g = fr.suche(st['danach'])
            if i is None or g < 0.6:
                # Rueckfall: direkt danach folgt Formel oder Abbildung -> ueber
                # den Text DAVOR suchen und den Anker hinter dessen Ende setzen
                j, g2 = fr.suche(st['davor'])
                if j is not None and g2 >= 0.7 and j + len(st['davor']) < len(fr.w):
                    letztes = j + len(st['davor']) - 1
                    i, g = letztes, g2
                    ende = fr.pos[letztes] + len(fr.w[letztes])
                    anker = f'<span class="stichwort-anker" data-stichwort="{html.escape(b, quote=True)}"></span>'
                    einfuegen.append((ende, 0, anker)); ok += 1
                    continue
            if i is None or g < 0.6:
                bericht.append(f'  ✗ \\mar „{b}" — Textstelle nicht gefunden (Guete {g:.2f}): {" ".join(st["danach"][:8])}')
                continue
            anker = f'<span class="stichwort-anker" data-stichwort="{html.escape(b, quote=True)}"></span>'
            einfuegen.append((fr.pos[i], 0, anker)); ok += 1
    # Ein Anker darf nicht IN einer Ueberschrift landen (Abschnittsnummer/Titel
    # zerrissen, z. B. „1.3.1 ▮Die Arbeit") -> hinter deren schliessendes Tag.
    kopf = [(m.start(), m.end()) for m in re.finditer(r'<h[1-6][^>]*>.*?</h[1-6]>', fr.text, re.S)]
    einfuegen = [((next((e for a_, e in kopf if a_ < p < e), p)) if l == 0 else p, l, t)
                 for p, l, t in einfuegen]
    # doppelte Treffer (zwei Stellen auf dasselbe <strong>) verhindern
    gesehen = set()
    for p, l, t in sorted(einfuegen, key=lambda x: -x[0]):
        if (p, l) in gesehen:
            bericht.append(f'  ✗ doppelt zugeordnet bei Zeichen {p}'); ok -= 1; continue
        gesehen.add((p, l))
        fr.text = fr.text[:p] + t + fr.text[p + l:]
    if schreiben and einfuegen:
        frag_pfad.write_text(fr.text, encoding='utf-8')
    return ok, len(stellen)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--schreiben', action='store_true')
    ap.add_argument('--datei', default='')
    a = ap.parse_args()
    fm = fragment_map()
    gesamt_ok = gesamt = 0
    for tex in eingebundene_dateien():
        frag = fm.get(tex)
        if not frag or a.datei not in frag:
            continue
        bericht = []
        ok, n = bearbeite(tex, frag, a.schreiben, bericht)
        if n:
            print(f'{frag}: {ok}/{n}')
            for z in bericht:
                print(z)
        gesamt_ok += ok; gesamt += n
    print(f'\ngesamt {gesamt_ok}/{gesamt} zugeordnet' + ('' if a.schreiben else ' (Probelauf, nichts geschrieben)'))
    return 0 if gesamt_ok == gesamt else 1


if __name__ == '__main__':
    sys.exit(main())
