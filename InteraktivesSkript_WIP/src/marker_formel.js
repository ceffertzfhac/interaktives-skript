// marker_formel.js — Formel-Lock des Textmarkers (BACKLOG P13-3).
//
// Im Markiermodus (marker.js) markiert in einer abgesetzten Formel
//   - Tippen eine Zeile (Z1); eine einzeilige Formel ist eine Zeile,
//   - Ziehen über mehrere Zeilen eines align-Blocks diese Zeilen (Z2).
// Jede Zeile ist eine eigene Markierung (Antwort 2: „gespeichert wird immer je
// Zeile“). Tippen auf eine Zeile in der aktiven Farbe hebt sie auf (L2), eine
// andere Farbe übermalt (Ü1). Bei Reichweite „global“ färbt die Markierung
// zusätzlich alle Verweise auf die Gleichungsnummer im Text (F2). Der
// Radierer (L1) hebt die Markierungen der getippten bzw. gezogenen Zeilen auf.
//
// Was eine ZEILE ist: steht direkt unter <math> eine Tabelle (equation mit
// Nummer, align, align*), ist jede ihrer Zeilen (mlabeledtr/mtr) eine Zeile —
// die Zeilen innerer Tabellen (split, aligned, Matrizen) gehören zu ihrer
// äußeren Zeile. Sonst ist die ganze Formel eine Zeile.
//
// DOM-Modell: ein <rect class="marker_zeile" data-farbe data-mid> als ERSTES
// Kind der Zeilengruppe im MathJax-SVG, also hinter den Glyphen. Es liegt in
// den Koordinaten der Zeile (getBBox), wächst darum mit Textgröße und
// Spaltenbreite mit und verändert weder Satz noch Nummern — es ist ein
// zusätzliches Grafikelement, kein Eingriff in die Formelstruktur.
// Verweise (F2) tragen die Farbe als Attribute am <a class="xref"> selbst
// (class marker, data-farbe/-mid, data-art="verweis"): numbering.js setzt
// ihren Text bei jedem Seitensatz neu, ein <mark> darin ginge dabei verloren.
//
// Wiedergefunden wird eine Zeile über den TeX-Quelltext ihrer Formel, die
// wievielte Formel mit diesem Quelltext auf der Seite sie ist, und die
// Zeilennummer darin — nicht über die Gleichungsnummer, die sich verschiebt,
// sobald davor eine Gleichung dazukommt. Ändert sich der Quelltext, wird die
// Markierung verwaist (wie bei Wörtern, Antwort 5, V2).

import { aktive_markerfarbe, reichweite, RADIERER } from './marker.js';
import { vorher } from './marker_wort.js';

const SVG_NS = "http://www.w3.org/2000/svg";
// Abgesetzte Formeln, die NICHT markierbar sind: laufende Figuren (M5),
// Entscheidungsbäume/Register/Titel (M6).
const AUS_SEL = '.aspekt-figur, .eb, .stichwortverzeichnis, .titelblock';
// Rand der Fläche um die Zeile, in MathJax-Einheiten (1000 = 1 em): etwas
// Luft links/rechts wie ein Marker-Strich, oben/unten knapp, damit sich
// Nachbarzeilen eines align-Blocks nicht überdecken.
const RAND_X = 180, RAND_Y = 90, ECKE = 60;

let zaehler = 0;
let start = null;           // { mj, i, j }: Zeile, auf der die Geste begann, und die letzte unter dem Zeiger

function neue_id() { return "f" + Date.now().toString(36) + (zaehler++).toString(36); }

// detail.seiten: die Seite der Formel — marker_speicher.js liest nur sie neu (P13-8d).
function melde(mj) {
    const s = mj && mj.closest('.chapter-page');
    document.dispatchEvent(new CustomEvent("markerchange", { detail: { seiten: s ? [s.dataset.pageId] : [] } }));
}

function knoten_art(el) { return el.getAttribute && el.getAttribute("data-mml-node"); }

// ── Formeln und Zeilen ──────────────────────────────────────────────────────
function abgesetzte_formel(n) {
    const el = n && (n.nodeType === 1 ? n : n.parentElement);
    const mj = el && el.closest('mjx-container[display="true"]');
    if (!mj || !mj.closest('#paper') || mj.closest(AUS_SEL)) return null;
    const seite = mj.closest('.chapter-page');
    return !seite || seite.dataset.typeset === "1" ? mj : null;
}

export function zeilen(mj) {
    const math = mj.querySelector('g[data-mml-node="math"]');
    if (!math) return [];
    const tab = Array.from(math.children).find(c => knoten_art(c) === "mtable");
    if (tab) {
        const z = Array.from(tab.querySelectorAll('[data-mml-node="mlabeledtr"], [data-mml-node="mtr"]'))
            .filter(r => r.parentElement.closest('[data-mml-node="mtable"]') === tab);
        if (z.length) return z;
    }
    return [math];
}

// Zeile auf Höhe y (Bildschirm); außerhalb des Blocks die nächstgelegene —
// ein Ziehen über das Blockende hinaus endet so auf der letzten Zeile.
function zeile_bei(z, y) {
    let beste = 0, abstand = Infinity;
    z.forEach((r, i) => {
        const b = r.getBoundingClientRect();
        const d = y < b.top ? b.top - y : y > b.bottom ? y - b.bottom : 0;
        if (d < abstand) { abstand = d; beste = i; }
    });
    return beste;
}

// \label der Zeile, falls sie eine nummerierte Zeile mit Label ist. MathJax
// hängt die Nummern als eigene Gruppe an (g[data-labels]), in der Reihenfolge
// der nummerierten Zeilen; ihre id ist "eq-" + Label (index.html, tagformat.id).
function etikett(mj, z, k) {
    if (knoten_art(z[k]) !== "mlabeledtr") return null;
    const nr = z.slice(0, k + 1).filter(r => knoten_art(r) === "mlabeledtr").length - 1;
    const tag = mj.querySelectorAll('g[data-labels] > [data-mml-node="mtd"]')[nr];
    const name = tag && tag.id && tag.id.startsWith("eq-") ? tag.id.slice(3) : null;
    // Ohne \label bildet MathJax die id aus der Nummer — darauf verweist nichts.
    return name && window.eq_labels && window.eq_labels[name] ? name : null;
}

// TeX-Quelltext einer gesetzten Formel, Leerraum zusammengezogen.
const tex_cache = new WeakMap();
function tex_von(mj) {
    if (tex_cache.has(mj)) return tex_cache.get(mj);
    let tex = null;
    try {
        const doc = window.MathJax.startup.document;
        const item = doc.getMathItemsWithin([mj]).find(m => m.typesetRoot === mj)
            || Array.from(doc.math).find(m => m.typesetRoot === mj);
        if (item) tex = String(item.math).replace(/\s+/g, " ").trim();
    } catch (_) { /* MathJax nicht bereit: Formel bleibt unbekannt */ }
    if (tex !== null) tex_cache.set(mj, tex);
    return tex;
}

// Markierbare abgesetzte Formeln einer Seite, nach Quelltext gruppiert.
function formeln_nach_tex(seite) {
    const karte = new Map();
    seite.querySelectorAll('mjx-container[display="true"]').forEach(mj => {
        if (!abgesetzte_formel(mj)) return;
        const tex = tex_von(mj);
        if (tex === null) return;
        if (!karte.has(tex)) karte.set(tex, []);
        karte.get(tex).push(mj);
    });
    return karte;
}

// ── Färben ──────────────────────────────────────────────────────────────────
function markierung_von(zeile) { return zeile.querySelector(':scope > rect.marker_zeile'); }

function faerbe_verweise(wurzel, name, farbe, mid) {
    wurzel.querySelectorAll('a[data-ref-eq="' + CSS.escape(name) + '"]').forEach(a => {
        a.classList.add("marker");
        a.dataset.farbe = farbe;
        a.dataset.mid = mid;
        a.dataset.art = "verweis";
    });
}

function hebe_auf(mid) {
    document.querySelectorAll('rect.marker_zeile[data-mid="' + mid + '"]').forEach(r => r.remove());
    document.querySelectorAll('a.marker[data-art="verweis"][data-mid="' + mid + '"]').forEach(a => {
        a.classList.remove("marker");
        delete a.dataset.farbe;
        delete a.dataset.mid;
        delete a.dataset.art;
    });
}

// Hinterlegt Zeile k; eine vorhandene Markierung der Zeile wird ersetzt (Ü1).
function male(mj, z, k, farbe, mid, verweise) {
    const zeile = z[k];
    const alt = markierung_von(zeile);
    if (alt) hebe_auf(alt.dataset.mid);
    const b = zeile.getBBox();
    const r = document.createElementNS(SVG_NS, "rect");
    r.setAttribute("class", "marker_zeile");
    r.setAttribute("x", b.x - RAND_X);
    r.setAttribute("y", b.y - RAND_Y);
    r.setAttribute("width", b.width + 2 * RAND_X);
    r.setAttribute("height", b.height + 2 * RAND_Y);
    r.setAttribute("rx", ECKE);
    r.dataset.farbe = farbe;
    r.dataset.mid = mid;
    r.dataset.zeile = k;
    const name = etikett(mj, z, k);
    if (name) r.dataset.etikett = name;
    if (verweise) {
        r.dataset.verweise = "1";
        if (name) faerbe_verweise(document, name, farbe, mid);
    }
    zeile.insertBefore(r, zeile.firstChild);
}

function markiere(mj, a, b, farbe) {
    const z = zeilen(mj);
    if (!z.length) return;
    vorher();                       // s. marker_wort.js::vorher
    if (farbe === RADIERER) {
        let weg = 0;
        for (let k = a; k <= b; k++) {
            const alt = markierung_von(z[k]);
            if (alt) { hebe_auf(alt.dataset.mid); weg++; }
        }
        if (weg) melde(mj);
        return;
    }
    if (a === b) {
        const alt = markierung_von(z[a]);
        if (alt && alt.dataset.farbe === farbe) { hebe_auf(alt.dataset.mid); melde(mj); return; }   // L2
    }
    const verweise = reichweite() === "global";
    for (let k = a; k <= b; k++) male(mj, z, k, farbe, neue_id(), verweise);
    melde(mj);
}

// ── Für marker_speicher.js ──────────────────────────────────────────────────
// Rückgängig: alle Zeilenflächen und gefärbten Verweise entfernen.
export function entferne_alle_formeln(wurzel) {
    wurzel.querySelectorAll('rect.marker_zeile').forEach(r => r.remove());
    wurzel.querySelectorAll('a.marker[data-art="verweis"]').forEach(a => {
        a.classList.remove("marker");
        delete a.dataset.farbe;
        delete a.dataset.mid;
        delete a.dataset.art;
    });
}

// Einträge { id, farbe, seite, tex, nr, zeile, etikett?, verweise? } aus dem DOM
// einer gesetzten Seite.
export function formel_eintraege(seite) {
    const liste = [];
    formeln_nach_tex(seite).forEach((formeln, tex) => {
        formeln.forEach((mj, nr) => {
            mj.querySelectorAll("rect.marker_zeile").forEach(r => {
                const e = { id: r.dataset.mid, farbe: r.dataset.farbe, seite: seite.dataset.pageId,
                            tex, nr, zeile: Number(r.dataset.zeile) };
                if (r.dataset.etikett) e.etikett = r.dataset.etikett;
                if (r.dataset.verweise) e.verweise = true;
                liste.push(e);
            });
        });
    });
    return liste;
}

// Stellt die Einträge EINER Seite her; nicht auffindbare werden als
// `verwaist` markiert, wiedergefundene verlieren die Marke.
export function stelle_formeln_her(seite, eintraege) {
    if (!eintraege.length) return;
    const karte = formeln_nach_tex(seite);
    eintraege.forEach(e => {
        const mj = (karte.get(e.tex) || [])[e.nr];
        const z = mj ? zeilen(mj) : [];
        if (!(e.zeile >= 0 && e.zeile < z.length)) { e.verwaist = true; return; }
        delete e.verwaist;
        male(mj, z, e.zeile, e.farbe, e.id, !!e.verweise);
    });
}

// Färbt in einem Seitenknoten die Verweise aller Einträge mit F2 — auch der
// Formeln anderer, noch nicht besuchter Seiten.
export function stelle_verweise_her(wurzel, eintraege) {
    eintraege.forEach(e => {
        if (e.verweise && e.etikett && !e.verwaist) faerbe_verweise(wurzel, e.etikett, e.farbe, e.id);
    });
}

// ── Gesten ──────────────────────────────────────────────────────────────────
// Muss VOR marker_wort.js registriert werden (main.js): pointerup einer
// Formelgeste stoppt die übrigen Listener, damit marker_wort.js eine
// Auswahl, die über den Formelrand hinausreicht, nicht als Wortgruppe färbt.
// VORSCHAU während des Ziehens (P13-8d): die überstrichenen Zeilen bekommen
// sofort eine halbtransparente Fläche (rect.marker_vorschau, eigene Klasse,
// damit formel_eintraege sie nie für eine Markierung hält). Neu gezeichnet
// nur, wenn sich die Zeile unter dem Zeiger ändert.
function entferne_vorschau() {
    document.querySelectorAll("rect.marker_vorschau").forEach(r => r.remove());
}

function zeige_vorschau(mj, a, b) {
    entferne_vorschau();
    const z = zeilen(mj);
    const werkzeug = aktive_markerfarbe();
    for (let k = Math.min(a, b); k <= Math.max(a, b); k++) {
        const alt = markierung_von(z[k]);
        const bb = alt ? null : z[k].getBBox();
        const r = document.createElementNS(SVG_NS, "rect");
        r.setAttribute("class", "marker_vorschau");
        r.setAttribute("x", alt ? alt.getAttribute("x") : bb.x - RAND_X);
        r.setAttribute("y", alt ? alt.getAttribute("y") : bb.y - RAND_Y);
        r.setAttribute("width", alt ? alt.getAttribute("width") : bb.width + 2 * RAND_X);
        r.setAttribute("height", alt ? alt.getAttribute("height") : bb.height + 2 * RAND_Y);
        r.setAttribute("rx", ECKE);
        r.dataset.farbe = werkzeug;
        z[k].insertBefore(r, alt ? alt.nextSibling : z[k].firstChild);
    }
}

function bei_pointerdown(e) {
    start = null;
    if (!aktive_markerfarbe() || e.button) return;
    const mj = abgesetzte_formel(e.target);
    if (!mj) return;
    const i = zeile_bei(zeilen(mj), e.clientY);
    start = { mj, i, j: i };
    zeige_vorschau(mj, i, i);
}

function bei_pointermove(e) {
    if (!start) return;
    const j = zeile_bei(zeilen(start.mj), e.clientY);
    if (j === start.j) return;
    start.j = j;
    zeige_vorschau(start.mj, start.i, j);
}

function bei_pointerup(e) {
    if (!start) return;
    const { mj, i } = start;
    start = null;
    entferne_vorschau();
    const farbe = aktive_markerfarbe();
    if (!farbe || !mj.isConnected) return;
    e.stopImmediatePropagation();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) sel.removeAllRanges();
    const j = zeile_bei(zeilen(mj), e.clientY);
    markiere(mj, Math.min(i, j), Math.max(i, j), farbe);
}

// Der Klick nach der Geste: nichts weiter auslösen (die Formel ist markiert).
function bei_klick(e) {
    if (!aktive_markerfarbe() || !abgesetzte_formel(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
}

export function init_marker_formel() {
    document.addEventListener("pointercancel", () => { start = null; entferne_vorschau(); }, true);
    document.addEventListener("pointerdown", bei_pointerdown, true);
    document.addEventListener("pointermove", bei_pointermove, true);
    document.addEventListener("pointerup", bei_pointerup, true);
    document.addEventListener("click", bei_klick, true);
}
