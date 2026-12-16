// notizbuch_sprung.js — Sprung aus dem Notizbuch zur Stelle und zurück
// (BACKLOG P13-N2, Antwort N3: NS1, NS2).
//
// NS1: Tippen auf einen Eintrag wechselt auf seine Seite, wartet auf deren
// Satz (core.js::typeset_seite — erst danach stehen die Markierungen im DOM,
// marker_speicher.js stellt sie beim Event "seitegesetzt" her), scrollt die
// Stelle dicht unter die Kopfleiste (ui.js::scrollToAnchor, derselbe Weg wie
// Querverweise) und lässt die Markierung kurz aufleuchten (.nb-ziel,
// notizbuch.css). Eine Markierung „im ganzen Skript“ hat keine eine Stelle:
// sie öffnet die Volltextsuche mit ihrem Wortlaut, die alle Fundstellen
// zeigt.
//
// NS2: nach jedem Sprung steht unten links „Zurück zum Notizbuch“; er öffnet
// das Notizbuch mit derselben Suche am selben Eintrag. Er bleibt, bis man ihn
// benutzt, mit ✕ wegnimmt oder das Notizbuch auf anderem Weg öffnet.
//
// Importiert notizbuch.js NICHT (zyklenfrei): die Taste löst
// data-action="notizbuch_zurueck" aus, notizbuch.js fragt rueckweg() ab.

import { ge, typeset_seite } from './core.js';
import { showPage } from './pages.js';
import { scrollToAnchor, suche_oeffnen, toc_filter } from './ui.js';

let weg = null;     // { id, filter }: Eintrag und Suchtext im Notizbuch

function aufleuchten(els) {
    els.forEach(el => {
        el.classList.remove("nb-ziel");
        void el.getBoundingClientRect();
        el.classList.add("nb-ziel");
    });
}

// Ziel des Scrollens: der Absatz um die Markierung, damit man sie im
// Zusammenhang liest — außer die Markierung stünde dann unterhalb der
// Fenstermitte (langer Absatz), dann sie selbst.
function scrollziel(el) {
    if (el.tagName.toLowerCase() === "rect") return el.closest("mjx-container") || el;
    const block = el.closest("p, li, figcaption, td, th, .highlight_box");
    if (!block) return el;
    const abstand = el.getBoundingClientRect().top - block.getBoundingClientRect().top;
    return abstand < window.innerHeight * 0.4 ? block : el;
}

// Sprung zu einer Markierung auf ihrer Seite (NS1).
export function springe_zu(id, seiten_id) {
    const sel = '.chapter-page[data-page-id="' + CSS.escape(seiten_id) + '"]';
    const seite = document.querySelector('#paper ' + sel);
    if (!seite) return;
    showPage(seiten_id);
    typeset_seite(seite).then(() => {
        const mid = CSS.escape(id);
        const ziele = Array.from(seite.querySelectorAll('mark.marker[data-mid="' + mid + '"], rect.marker_zeile[data-mid="' + mid + '"]'));
        if (!ziele.length) return;         // nicht (mehr) gefunden: Seitenanfang
        scrollToAnchor(scrollziel(ziele[0]));
        aufleuchten(ziele);
    });
}

// Markierung „im ganzen Skript“: Volltextsuche mit dem Wortlaut.
export function suche_nach(text) {
    suche_oeffnen();
    const f = ge("toc_search");
    if (!f) return;
    f.value = text;
    toc_filter(text);
}

// ── Rückweg (NS2) ───────────────────────────────────────────────────────────
export function zeige_rueckweg(id, filter) {
    weg = { id, filter };
    const r = ge("nb_rueckweg");
    if (r) r.hidden = false;
}

export function verstecke_rueckweg() {
    const r = ge("nb_rueckweg");
    if (r) r.hidden = true;
}

// Liefert den gemerkten Rückweg und vergisst ihn.
export function rueckweg() {
    const w = weg;
    weg = null;
    verstecke_rueckweg();
    return w;
}
