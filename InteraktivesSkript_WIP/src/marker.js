// marker.js — Textmarker für Studierende (BACKLOG P13), Grundgerüst (P13-1).
//
// Was hier steht: die sechs Farben, der Markiermodus (Antwort 3, B1) und die
// Markierleiste, die ihn bedient (Farben, Radierer, Rückgängig, P13-5), dazu
// die Einstellungen „Reichweite“ und „Farbleiste bei Auswahl“. Das Markieren
// steht in marker_wort.js (Wörter, P13-2) und marker_formel.js (Formelzeilen,
// P13-3), die Speicherung und das Rückgängig in marker_speicher.js (P13-4/5),
// die schwebende Farbleiste in marker_auswahl.js (B2). Alle Entscheidungen dazu: backlog/P13-marker-und-notizbuch.md,
// Abschnitt „Antworten (P13-0 …)“.
//
// Warum ein Modus: Tippen markiert ein ganzes Wort (E2, Z1). Wäre das immer
// scharf, setzte jedes Tippen beim Lesen eine Farbe und überdeckte die
// Querverweise. Solange der Modus aus ist, tut das Modul also nichts.
//
// Werkzeug: eine der Farben oder der Radierer (L1). aktive_markerfarbe()
// liefert dann "radierer"; die Teilmodule heben damit Markierungen auf.
//
// Signal für CSS und für die Teilmodule: <html data-markier="<farbe>">,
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
export const RADIERER = "radierer";

// Eigene Namen der Farben (P13-N7, Entscheidung C: Farbnamen plus #tags in
// Notizen): z. B. Gelb = „noch lernen“. Gespeichert werden sie im Stand von
// marker_speicher.js (Sicherungsdatei, Rückgängig), der sie hier setzt;
// angezeigt in Markierleiste, Farbleiste, Notizbuch und Randkarten.
let namen = {};             // Farb-Id → eigener Name (fehlt = Farbname)
export const NAME_MAX = 30;
export function farbname(id) {
    const f = FARBEN.find(x => x.id === id);
    return namen[id] || (f ? f.name : id);
}
export function eigener_farbname(id) { return namen[id] || ""; }
export function setze_farbnamen(neu) {
    namen = {};
    Object.keys(neu || {}).forEach(id => {
        const n = String(neu[id] || "").trim().slice(0, NAME_MAX);
        if (FARB_IDS.includes(id) && n) namen[id] = n;
    });
    zeige_farbnamen();
}
// Beschriftet alle Farbknöpfe der Leisten (Markierleiste, Farbleiste bei
// Auswahl): Tooltip = eigener Name, darunter der Farbname.
export function zeige_farbnamen() {
    document.querySelectorAll('#markierleiste .marker_farbe, #markier_auswahl .marker_farbe').forEach(b => {
        const f = FARBEN.find(x => x.id === b.dataset.arg);
        if (!f) return;
        const n = namen[f.id];
        b.dataset.tip = n || f.name;
        if (n) b.dataset.tipDesc = f.name; else delete b.dataset.tipDesc;
        b.setAttribute("aria-label", "Markieren in " + f.name + (n ? " („" + n + "“)" : ""));
    });
}

// Gemerkt wird nur die zuletzt gewählte Farbe, nicht der Modus selbst: nach
// einem Neuladen liest man zuerst, statt versehentlich zu markieren.
const FARBE_STORAGE_KEY = "skript_marker_farbe";

// Reichweite (Antwort 1, R1/R2): "lokal" (Voreinstellung) färbt nur die Stelle,
// "global" dasselbe Wort bzw. dieselbe Wortgruppe im ganzen Skript. Schalter im
// Einstellungs-Abschnitt „Markieren“; gelesen von marker_wort.js.
const REICHWEITE_STORAGE_KEY = "skript_marker_reichweite";
const REICHWEITEN = ["lokal", "global"];

// Farbleiste bei Auswahl (Antwort 3, B2): außerhalb des Modus erscheint an
// einer Textauswahl eine schwebende Farbleiste. Voreinstellung aus.
const FARBLEISTE_STORAGE_KEY = "skript_marker_farbleiste";

let farbe = "gelb";         // zuletzt gewählte Farbe (gemerkt)
let werkzeug = "gelb";      // Farbe oder RADIERER (nicht gemerkt)
let weite = "lokal";
let farbleiste = false;

// Kleine Strichsymbole (Lucide „eraser“, „undo-2“), Stil wie .icon_button.
const SYMBOL_RADIERER = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>';
const SYMBOL_ZURUECK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>';

function knopf(klasse, action, label, tip, desc) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = klasse;
    b.dataset.action = action;
    b.setAttribute("aria-label", label);
    b.dataset.tip = tip;
    if (desc) b.dataset.tipDesc = desc;
    return b;
}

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
    const trenner = () => { const t = document.createElement("span"); t.className = "marker_trenner"; return t; };
    leiste.appendChild(trenner());
    const rad = knopf("marker_werkzeug", "marker_farbe", "Radierer", "Radierer",
                      "Tippen oder Ziehen hebt Markierungen auf");
    rad.dataset.arg = RADIERER;
    rad.setAttribute("aria-pressed", "false");
    rad.innerHTML = SYMBOL_RADIERER;
    leiste.appendChild(rad);
    const zur = knopf("marker_werkzeug marker_rueckgaengig", "marker_rueckgaengig", "Rückgängig",
                      "Rückgängig", "Letzte Markierung oder Löschung (Strg/Cmd+Z)");
    zur.disabled = true;
    zur.innerHTML = SYMBOL_ZURUECK;
    leiste.appendChild(zur);
    leiste.appendChild(trenner());
    const ende = knopf("marker_ende", "markiermodus", "Markieren beenden", "Markieren beenden", "Auch mit Esc");
    ende.textContent = "×";
    leiste.appendChild(ende);
    // Tastatur (P13-6): eine Leiste ist EIN Tab-Halt; Pfeiltasten, Pos1 und
    // Ende wandern zwischen ihren Knöpfen (WAI-ARIA-Muster „toolbar“, mit
    // wanderndem tabindex: der zuletzt fokussierte Knopf ist der Tab-Halt).
    leiste.querySelectorAll("button").forEach(b => { b.tabIndex = -1; });
    leiste.addEventListener("focusin", e => {
        if (e.target.tagName !== "BUTTON") return;
        leiste.querySelectorAll("button").forEach(b => { b.tabIndex = b === e.target ? 0 : -1; });
    });
    leiste.addEventListener("keydown", e => {
        const knoepfe = Array.from(leiste.querySelectorAll("button:not([disabled])"));
        const i = knoepfe.indexOf(document.activeElement);
        if (i < 0) return;
        const ziel = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1,
                       Home: 0, End: knoepfe.length - 1 }[e.key];
        if (ziel === undefined) return;
        e.preventDefault();
        knoepfe[(ziel + knoepfe.length) % knoepfe.length].focus();
    });
    document.body.appendChild(leiste);
    zeige_farbnamen();
}

function zeige_zustand() {
    const an = markiermodus_an();
    const leiste = ge("markierleiste");
    if (leiste) leiste.hidden = !an;
    document.querySelectorAll('#markierleiste [data-action="marker_farbe"]').forEach(el => {
        el.setAttribute("aria-pressed", String(el.dataset.arg === werkzeug));
    });
    // Tab-Halt der Leiste: das aktive Werkzeug, solange der Fokus nicht in ihr ist.
    if (leiste && !leiste.contains(document.activeElement))
        leiste.querySelectorAll("button").forEach(b => {
            b.tabIndex = b.dataset.action === "marker_farbe" && b.dataset.arg === werkzeug ? 0 : -1;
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

// Druck mit Markierungen (Antwort 9, P3): Schalter im Druck-Menü,
// Voreinstellung an, letzte Wahl gemerkt; gelesen vom Druck-Tab
// (marker_speicher.js), der dieselbe Herkunft und damit denselben Speicher hat.
const DRUCK_STORAGE_KEY = "skript_druck_markierungen";

export function druck_mit_markierungen() {
    try { return localStorage.getItem(DRUCK_STORAGE_KEY) !== "aus"; } catch (_) { return true; }
}

function zeige_druck_schalter() {
    const an_ = druck_mit_markierungen();
    document.querySelectorAll('[data-action="druck_markierungen"]').forEach(el => {
        el.setAttribute("aria-checked", String(an_));
    });
}

export function toggle_druck_markierungen() {
    try { localStorage.setItem(DRUCK_STORAGE_KEY, druck_mit_markierungen() ? "aus" : "an"); } catch (_) {}
    zeige_druck_schalter();
}

export function farbleiste_bei_auswahl() { return farbleiste; }

export function set_marker_farbleiste(an_, persist = true) {
    farbleiste = an_ === true || an_ === "an";
    if (persist) { try { localStorage.setItem(FARBLEISTE_STORAGE_KEY, farbleiste ? "an" : "aus"); } catch (_) {} }
    document.querySelectorAll('[data-action="marker_farbleiste"]').forEach(el => {
        const an2 = (el.dataset.arg === "an") === farbleiste;
        el.classList.toggle("active", an2);
        el.setAttribute("aria-pressed", String(an2));
    });
}

export function init_marker() {
    farbe = lies_farbe();
    werkzeug = farbe;
    let fl = false;
    try { fl = localStorage.getItem(FARBLEISTE_STORAGE_KEY) === "an"; } catch (_) {}
    set_marker_farbleiste(fl, false);
    zeige_druck_schalter();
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
        document.documentElement.dataset.markier = werkzeug;
        zeige_zustand();
    }
}

export function beende_markiermodus() {
    if (!markiermodus_an()) return;
    // Lag der Fokus in der Leiste, die gleich verschwindet: zurück an die
    // Kopfleisten-Taste — sonst bliebe er (und sein Tooltip) im Nichts.
    const leiste = ge("markierleiste");
    const zurueck = leiste && leiste.contains(document.activeElement);
    delete document.documentElement.dataset.markier;
    zeige_zustand();
    if (zurueck) {
        const t = document.querySelector('.icon_button[data-action="markiermodus"]');
        if (t) t.focus(); else document.activeElement.blur();
    }
}

// Farbe oder Radierer wählen; schaltet den Modus mit ein, falls er aus war.
// Gemerkt wird nur eine Farbe: nach dem Neuladen beginnt man nie mit dem Radierer.
export function set_marker_farbe(id) {
    if (id !== RADIERER && !FARB_IDS.includes(id)) return;
    werkzeug = id;
    if (id !== RADIERER) {
        farbe = id;
        try { localStorage.setItem(FARBE_STORAGE_KEY, id); } catch (_) {}
    }
    document.documentElement.dataset.markier = werkzeug;
    zeige_zustand();
}

// Für marker_wort.js und marker_formel.js: das aktive Werkzeug — eine Farbe
// oder RADIERER —, null, wenn der Modus aus ist.
export function aktive_markerfarbe() {
    return markiermodus_an() ? werkzeug : null;
}
