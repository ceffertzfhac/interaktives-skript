// marker_auswahl.js — Markieren einer vorhandenen Textauswahl (BACKLOG P13-5/P13-6).
//
// Zwei Wege, die beide von einer Auswahl im Text ausgehen statt von einer
// Geste im Markiermodus:
//   - Schwebende Farbleiste (Antwort 3, B2), nur bei eingeschalteter
//     Einstellung „Farbleiste bei Auswahl“ und AUSSERHALB des Modus: nach dem
//     Auswählen von Text erscheint über der Auswahl eine kleine Leiste mit den
//     sechs Farben und dem Radierer; ein Druck markiert die Auswahl. Formel-
//     zeilen lassen sich nicht auswählen, für sie bleibt der Modus.
//   - Tastatur (P13-6): im Modus markiert Enter eine Auswahl, die per
//     Tastatur entstanden ist (Umschalt+Pfeil mit Caret-Browsing).
// Die Färbelogik bleibt in marker_wort.js (markiere_bereich).

import { ge } from './core.js';
import { FARBEN, RADIERER, markiermodus_an, aktive_markerfarbe, farbleiste_bei_auswahl, zeige_farbnamen } from './marker.js';
import { markiere_bereich, markierbar } from './marker_wort.js';

let bereich = null;          // Auswahl, zu der die Leiste gerade steht

function auswahl_im_text() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0);
    const paper = ge("paper");
    if (!paper || !paper.contains(r.commonAncestorContainer)) return null;
    return markierbar(r.startContainer) || markierbar(r.endContainer) ? r : null;
}

function baue_leiste() {
    if (ge("markier_auswahl")) return ge("markier_auswahl");
    const leiste = document.createElement("div");
    leiste.id = "markier_auswahl";
    leiste.setAttribute("role", "toolbar");
    leiste.setAttribute("aria-label", "Auswahl markieren");
    leiste.hidden = true;
    const knopf = (arg, label, inhalt, klasse) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = klasse;
        b.dataset.action = "marker_auswahl";
        b.dataset.arg = arg;
        b.setAttribute("aria-label", label);
        b.dataset.tip = label;
        b.innerHTML = inhalt;
        leiste.appendChild(b);
    };
    FARBEN.forEach(f => knopf(f.id, "Markieren in " + f.name, '<span class="marker_kurz">' + f.kurz + '</span>', "marker_farbe"));
    // dasselbe Symbol wie in der Markierleiste
    const rad = document.querySelector('#markierleiste [data-arg="' + RADIERER + '"]');
    knopf(RADIERER, "Markierungen in der Auswahl aufheben", rad ? rad.innerHTML : "⌫", "marker_werkzeug");
    // Die Auswahl nicht verlieren, wenn man auf die Leiste drückt.
    leiste.addEventListener("pointerdown", e => e.preventDefault());
    document.body.appendChild(leiste);
    zeige_farbnamen();
    return leiste;
}

function verstecke() {
    bereich = null;
    const l = ge("markier_auswahl");
    if (l) l.hidden = true;
}

function zeige(r) {
    const leiste = baue_leiste();
    bereich = r.cloneRange();
    leiste.hidden = false;
    const b = r.getBoundingClientRect();
    const w = leiste.offsetWidth, h = leiste.offsetHeight;
    const kopf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--kopf-h")) || 64;
    // über der Auswahl, sonst darunter; waagerecht mittig, im Fenster gehalten
    let top = b.top - h - 8;
    if (top < kopf + 4) top = b.bottom + 8;
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, b.left + b.width / 2 - w / 2));
    leiste.style.top = top + "px";
    leiste.style.left = left + "px";
}

function pruefe() {
    if (markiermodus_an() || !farbleiste_bei_auswahl()) { verstecke(); return; }
    const r = auswahl_im_text();
    if (r) zeige(r); else verstecke();
}

// data-action="marker_auswahl" (main.js)
export function markiere_auswahl(farbe) {
    if (!bereich) return;
    const r = bereich;
    verstecke();
    window.getSelection().removeAllRanges();
    markiere_bereich(r, farbe);
}

export function init_marker_auswahl() {
    // Nach dem Loslassen bzw. einer Tastatur-Auswahl prüfen, nicht bei jeder
    // selectionchange: während des Ziehens soll die Leiste nicht mitwandern.
    document.addEventListener("pointerup", () => setTimeout(pruefe, 0));
    document.addEventListener("keyup", e => { if (e.shiftKey || e.key === "Shift") pruefe(); });
    document.addEventListener("selectionchange", () => { if (bereich && !auswahl_im_text()) verstecke(); });
    window.addEventListener("scroll", verstecke, { passive: true });
    window.addEventListener("resize", verstecke);
    document.addEventListener("keydown", e => {
        if (e.key === "Escape") { verstecke(); return; }
        // Tastatur im Modus: Enter markiert die Auswahl mit dem aktiven Werkzeug.
        if (e.key !== "Enter" || !markiermodus_an()) return;
        if (e.target && e.target.closest && e.target.closest("button, a, input, select, textarea")) return;
        const r = auswahl_im_text();
        if (!r) return;
        e.preventDefault();
        const kopie = r.cloneRange();
        window.getSelection().removeAllRanges();
        markiere_bereich(kopie, aktive_markerfarbe());
    });
}
