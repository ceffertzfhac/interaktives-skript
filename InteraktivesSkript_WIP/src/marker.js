// marker.js — Textmarker für Studierende (BACKLOG P13), Grundgerüst (P13-1).
//
// Was hier steht: die sechs Farben, der Markiermodus (Antwort 3, B1) und die
// Markierleiste, die ihn bedient, dazu die Einstellung „Reichweite“. Das
// Markieren steht in marker_wort.js (Wörter, P13-2) und marker_formel.js
// (Formelzeilen, P13-3), die Speicherung in marker_speicher.js (P13-4). Was
// noch NICHT steht: Radierer/Rückgängig/schwebende Leiste (P13-5) und die
// Farbwerte je Farbpalette (P13-6). Alle Entscheidungen dazu: backlog/P13-marker-und-notizbuch.md,
// Abschnitt „Antworten (P13-0 …)“.
//
// Warum ein Modus: Tippen markiert ein ganzes Wort (E2, Z1). Wäre das immer
// scharf, setzte jedes Tippen beim Lesen eine Farbe und überdeckte die
// Querverweise. Solange der Modus aus ist, tut das Modul also nichts.
//
// Signal für CSS und für die späteren Teilmodule: <html data-markier="<farbe>">,
// solange der Modus an ist; fehlt das Attribut, ist er aus. Wie bei
// data-palette/data-darkmode wird nur über dieses Wurzel-Attribut selektiert.
//
// Die Farbliste steht nur hier (eine Quelle): die Leiste wird daraus gebaut,
// die Farbwerte selbst liegen als --marker-<id> in marker.css.

import { ge } from './core.js';

// Reihenfolge = Reihenfolge in der Leiste. kurz = Kürzel für Leser, die die
// Farben nicht sicher unterscheiden (Antwort 6, K3).
export const FARBEN = [
    { id: "gelb",   name: "Gelb",   kurz: "G"  },
    { id: "orange", name: "Orange", kurz: "O"  },
    { id: "pink",   name: "Pink",   kurz: "P"  },
    { id: "gruen",  name: "Grün",   kurz: "Gr" },
    { id: "blau",   name: "Blau",   kurz: "B"  },
    { id: "lila",   name: "Lila",   kurz: "L"  },
];
const FARB_IDS = FARBEN.map(f => f.id);

// Gemerkt wird nur die zuletzt gewählte Farbe, nicht der Modus selbst: nach
// einem Neuladen liest man zuerst, statt versehentlich zu markieren.
const FARBE_STORAGE_KEY = "skript_marker_farbe";

// Reichweite (Antwort 1, R1/R2): "lokal" (Voreinstellung) färbt nur die Stelle,
// "global" dasselbe Wort bzw. dieselbe Wortgruppe im ganzen Skript. Schalter im
// Einstellungs-Abschnitt „Markieren“; gelesen von marker_wort.js.
const REICHWEITE_STORAGE_KEY = "skript_marker_reichweite";
const REICHWEITEN = ["lokal", "global"];

let farbe = "gelb";
let weite = "lokal";

function lies_farbe() {
    try {
        const s = localStorage.getItem(FARBE_STORAGE_KEY);
        if (s && FARB_IDS.includes(s)) return s;
    } catch (_) {}
    return "gelb";
}

export function markiermodus_an() {
    return document.documentElement.hasAttribute("data-markier");
}

// Baut die Markierleiste aus FARBEN. Sie hängt direkt an <body> (nicht in
// #container), damit sie weder geklont noch gedruckt wird.
function baue_leiste() {
    if (ge("markierleiste")) return;
    const leiste = document.createElement("div");
    leiste.id = "markierleiste";
    leiste.setAttribute("role", "toolbar");
    leiste.setAttribute("aria-label", "Markierfarbe");
    leiste.hidden = true;
    for (const f of FARBEN) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "marker_farbe";
        b.dataset.action = "marker_farbe";
        b.dataset.arg = f.id;
        b.setAttribute("aria-label", "Markieren in " + f.name);
        b.setAttribute("aria-pressed", "false");
        b.dataset.tip = f.name;
        const k = document.createElement("span");
        k.className = "marker_kurz";
        k.textContent = f.kurz;
        b.appendChild(k);
        leiste.appendChild(b);
    }
    const ende = document.createElement("button");
    ende.type = "button";
    ende.className = "marker_ende";
    ende.dataset.action = "markiermodus";
    ende.setAttribute("aria-label", "Markieren beenden");
    ende.dataset.tip = "Markieren beenden";
    ende.dataset.tipDesc = "Auch mit Esc";
    ende.textContent = "×";
    leiste.appendChild(ende);
    document.body.appendChild(leiste);
}

function zeige_zustand() {
    const an = markiermodus_an();
    const leiste = ge("markierleiste");
    if (leiste) leiste.hidden = !an;
    document.querySelectorAll('[data-action="marker_farbe"]').forEach(el => {
        el.setAttribute("aria-pressed", String(el.dataset.arg === farbe));
    });
    document.querySelectorAll('[data-action="markiermodus"].icon_button').forEach(el => {
        el.setAttribute("aria-pressed", String(an));
        el.classList.toggle("active", an);
    });
}

export function reichweite() { return weite; }

export function set_marker_reichweite(w, persist = true) {
    if (!REICHWEITEN.includes(w)) return;
    weite = w;
    if (persist) { try { localStorage.setItem(REICHWEITE_STORAGE_KEY, w); } catch (_) {} }
    document.querySelectorAll('[data-action="marker_reichweite"]').forEach(el => {
        el.classList.toggle("active", el.dataset.arg === w);
        el.setAttribute("aria-pressed", String(el.dataset.arg === w));
    });
}

export function init_marker() {
    farbe = lies_farbe();
    let w = "lokal";
    try {
        const s = localStorage.getItem(REICHWEITE_STORAGE_KEY);
        if (REICHWEITEN.includes(s)) w = s;
    } catch (_) {}
    set_marker_reichweite(w, false);
    baue_leiste();
    zeige_zustand();
}

// Kopfleisten-Taste und × in der Leiste: Modus an/aus.
export function toggle_markiermodus() {
    if (markiermodus_an()) beende_markiermodus();
    else {
        document.documentElement.dataset.markier = farbe;
        zeige_zustand();
    }
}

export function beende_markiermodus() {
    if (!markiermodus_an()) return;
    delete document.documentElement.dataset.markier;
    zeige_zustand();
}

// Farbe wählen; schaltet den Modus mit ein, falls er aus war.
export function set_marker_farbe(id) {
    if (!FARB_IDS.includes(id)) return;
    farbe = id;
    try { localStorage.setItem(FARBE_STORAGE_KEY, id); } catch (_) {}
    document.documentElement.dataset.markier = farbe;
    zeige_zustand();
}

// Für marker_wort.js und marker_formel.js: die gerade aktive Farbe (null, wenn der Modus aus ist).
export function aktive_markerfarbe() {
    return markiermodus_an() ? farbe : null;
}
