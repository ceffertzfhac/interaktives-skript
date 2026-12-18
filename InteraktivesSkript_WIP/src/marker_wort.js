// marker_wort.js — Wort-Lock des Textmarkers (BACKLOG P13-2).
//
// Im Markiermodus (marker.js) markiert
//   - Ziehen eine Wortgruppe; die Auswahl rastet an Wortgrenzen ein (E1),
//   - Tippen genau ein Wort (E2),
//   - eine Formel im Fließtext verhält sich dabei wie ein Wort (I1–I3).
// Reichweite (Einstellung, marker.js::reichweite): „lokal“ färbt nur die Stelle,
// „global“ dasselbe Wort bzw. dieselbe Wortgruppe im ganzen Skript (R2), außer
// Füllwörtern und Stellen mit Formeln — die bleiben lokal.
// Mit erledigt, weil sie dieselbe Färbe-Logik brauchen: Ü1 (andere Farbe
// übermalt) und L2 (Tippen auf eine Markierung in der aktiven Farbe hebt sie
// auf). Der Radierer (L1, P13-5) hebt jede getippte bzw. vom Ziehen
// berührte Markierung als Ganzes auf. Alle Entscheidungen:
// backlog/P13-marker-und-notizbuch.md, „Antworten“.
//
// DOM-Modell: eine Markierung ist eine Menge von <mark class="marker"
// data-farbe data-mid data-art>, die alle dieselbe data-mid tragen. Jedes
// <mark> umschließt GENAU EINEN Knoten — ein Textstück oder eine ganze
// Inline-Formel (<mjx-container>) —, nie Elemente wie <em> oder <a>; über
// Elementgrenzen hinweg entstehen mehrere <mark> mit derselben Id. Das hält
// Übermalen und Aufheben einfach und greift nie in MathJax' Satz ein.
//
// Jede Änderung meldet ein "markerchange"-Event auf document; daran docken
// die Speicherung (marker_speicher.js, P13-4) und später das Notizbuch an.
//
// Gefärbt wird nur auf GESETZTEN Seiten (data-typeset="1"): auf einer noch
// ungesetzten Seite stünde rohes TeX im Text, und ein <mark> mitten in
// \( … \) zerstörte die Formel. Globale Regeln holt marker_speicher.js beim
// Signal "seitegesetzt" auf einer Seite nach (wende_regeln_an).

import { ge } from './core.js';
import { aktive_markerfarbe, reichweite, RADIERER } from './marker.js';

// Markierbare Blöcke (Antwort 7: M1 Fließtext/Listen/Fußnoten, M2 Kästen —
// deren Absätze sind <p>/<li> —, M3 Bildunterschriften).
const BLOCK_SEL = 'p, li, dd, td, th, figcaption, .aspekt-caption, .subcap, .fussnote-item';
// Nie markierbar: Überschriften und Kastentitel (M4), Bedienelemente und
// Entscheidungsbäume/Register (M6), abgesetzte Formeln (P13-3), die
// palettenabhängigen Farbnennungen der Bildunterschriften (M3).
const AUS_SEL = 'h1, h2, h3, h4, h5, h6, .highlight_box_title, .eb, .stichwortverzeichnis, ' +
    '.titelblock, .farbwort, button, input, select, textarea, label, .hinweis-label, ' +
    'mjx-container[display="true"], .chapter-pagenav';

// Füllwörter: global markiert würden sie hunderte Stellen färben (R2-Filter).
const MIN_GLOBAL = 4;
const FUELLWOERTER = new Set(('der die das den dem des ein eine einer einen einem eines ' +
    'und oder aber auch als wie wenn dann dass weil denn doch noch nur schon sehr ' +
    'ist sind war waren wird werden wurde wurden hat haben hatte sein kann können muss ' +
    'mit von für auf aus bei nach über unter vor zum zur durch gegen ohne um bis ' +
    'sich nicht kein keine dies diese dieser dieses also hier dort man wir sie es er ' +
    'ihr ihre sein seine einem welche welcher welches jede jeder jedes').split(' '));

const WORTZEICHEN = /[\p{L}\p{N}_'’-]/u;

const regeln = [];          // globale Markierungen: { id, text, farbe }
let zaehler = 0;
let gezogen = false;        // diese Geste hat per Ziehen markiert: ihren Klick schlucken
let finger = null;          // Touch-/Stift-Geste: { x, y, weit } (P13-8)

function neue_id() { return "m" + Date.now().toString(36) + (zaehler++).toString(36); }

// detail.seiten: die Seiten-Ids, deren lokale Markierungen sich geändert
// haben — marker_speicher.js liest nur diese neu (P13-8d).
function seite_von(n) {
    if (typeof n === "string") return n;
    const el = element_von(n);
    const s = el && el.closest('.chapter-page');
    return s ? s.dataset.pageId : null;
}
// VOR jeder Änderung am DOM: marker_speicher.js liest eine noch offene
// frühere Änderung jetzt ein — danach stünde die neue schon mit im DOM
// und gelangte in den „Stand davor“ (Rückgängig spränge eine zu weit).
export function vorher() { document.dispatchEvent(new CustomEvent("markervorher")); }

function melde(...knoten) {
    const seiten = [...new Set(knoten.map(seite_von).filter(Boolean))];
    document.dispatchEvent(new CustomEvent("markerchange", { detail: { seiten } }));
}

// ── Was darf gefärbt werden? ────────────────────────────────────────────────
function element_von(n) { return n && (n.nodeType === 1 ? n : n.parentElement); }

export function inline_formel(n) {
    const el = element_von(n);
    const mj = el && el.closest('mjx-container');
    return mj && mj.getAttribute('display') !== 'true' ? mj : null;
}

export function markierbar(n) {
    const el = element_von(n);
    if (!el || !el.closest('#paper')) return false;
    if (el.closest(AUS_SEL)) return false;
    if (!el.closest(BLOCK_SEL)) return false;
    // Aspekt-Figuren: nur ihre Bildunterschrift, nie die laufende Figur (M5)
    if (el.closest('.aspekt-figur') && !el.closest('.aspekt-caption')) return false;
    const seite = el.closest('.chapter-page');
    return !seite || seite.dataset.typeset === "1";
}

// ── Wortgrenzen ─────────────────────────────────────────────────────────────
function wort_um(text, i) {
    let a = i, b = i;
    while (a > 0 && WORTZEICHEN.test(text[a - 1])) a--;
    while (b < text.length && WORTZEICHEN.test(text[b])) b++;
    return [a, b];
}

// Erweitert einen Bereich auf ganze Wörter bzw. ganze Inline-Formeln und
// schneidet Leerraum an den Rändern ab.
function auf_wortgrenzen(r) {
    const mjA = inline_formel(r.startContainer);
    if (mjA) r.setStartBefore(mjA);
    else if (r.startContainer.nodeType === 3) {
        const t = r.startContainer.data;
        let i = r.startOffset;
        while (i < t.length && /\s/.test(t[i])) i++;
        r.setStart(r.startContainer, wort_um(t, i)[0]);
    }
    const mjE = inline_formel(r.endContainer);
    if (mjE) r.setEndAfter(mjE);
    else if (r.endContainer.nodeType === 3) {
        const t = r.endContainer.data;
        let i = r.endOffset;
        while (i > 0 && /\s/.test(t[i - 1])) i--;
        r.setEnd(r.endContainer, wort_um(t, i)[1]);
    }
}

// ── Färben ──────────────────────────────────────────────────────────────────
// Stücke eines Bereichs: Textknoten (mit Von/Bis) und Inline-Formeln als Ganzes.
function stuecke(r) {
    const wurzel = element_von(r.commonAncestorContainer);
    const liste = [];
    const w = document.createTreeWalker(wurzel, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
            if (!r.intersectsNode(n)) return NodeFilter.FILTER_REJECT;
            if (n.nodeType === 1) {
                if (n.tagName === 'MJX-CONTAINER')
                    return n.getAttribute('display') === 'true' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
                return NodeFilter.FILTER_SKIP;
            }
            return NodeFilter.FILTER_ACCEPT;
        }
    });
    // Die Wurzel selbst kann eine Inline-Formel oder ein Textknoten sein.
    if (wurzel.tagName === 'MJX-CONTAINER') return markierbar(wurzel) ? [{ knoten: wurzel }] : [];
    let n;
    while ((n = w.nextNode())) {
        if (n.nodeType === 1) {
            if (markierbar(n)) liste.push({ knoten: n });
            continue;
        }
        if (inline_formel(n) || !markierbar(n)) continue;
        const von = n === r.startContainer ? r.startOffset : 0;
        const bis = n === r.endContainer ? r.endOffset : n.data.length;
        if (bis > von) liste.push({ knoten: n, von, bis });
    }
    if (r.startContainer.nodeType === 3 && r.startContainer === r.endContainer && !liste.length
        && markierbar(r.startContainer) && r.endOffset > r.startOffset)
        liste.push({ knoten: r.startContainer, von: r.startOffset, bis: r.endOffset });
    return liste;
}

function setze(mark, farbe, mid, art) {
    mark.className = "marker";
    mark.dataset.farbe = farbe;
    mark.dataset.mid = mid;
    mark.dataset.art = art;
}

// Färbt genau einen Knoten. Liegt er schon in einem <mark> (Ü1), wird dieses
// so aufgeteilt, dass der Knoten allein darin steht, und umgefärbt.
function faerbe_knoten(n, farbe, mid, art) {
    const alt = n.parentElement && n.parentElement.closest('mark.marker');
    if (alt) {
        const vor = [], nach = [];
        let k = alt.firstChild, gesehen = false;
        while (k) { if (k === n) gesehen = true; else (gesehen ? nach : vor).push(k); k = k.nextSibling; }
        for (const [teile, davor] of [[vor, true], [nach, false]]) {
            if (!teile.length) continue;
            const kopie = alt.cloneNode(false);
            teile.forEach(t => kopie.appendChild(t));
            alt.parentNode.insertBefore(kopie, davor ? alt : alt.nextSibling);
        }
        setze(alt, farbe, mid, art);
        return;
    }
    const m = document.createElement('mark');
    setze(m, farbe, mid, art);
    n.parentNode.insertBefore(m, n);
    m.appendChild(n);
}

// Auch für marker_speicher.js: färbt einen Bereich ohne Wortgrenzen-Anpassung.
export function wickle(r, farbe, mid, art) {
    const liste = stuecke(r);
    // Rückwärts, damit das Teilen eines Textknotens die Offsets der übrigen
    // Stücke nicht verschiebt.
    for (let i = liste.length - 1; i >= 0; i--) {
        let { knoten, von, bis } = liste[i];
        if (knoten.nodeType === 3) {
            if (bis < knoten.data.length) knoten.splitText(bis);
            if (von > 0) knoten = knoten.splitText(von);
        }
        faerbe_knoten(knoten, farbe, mid, art);
    }
    return liste.length;
}

function hebe_auf(mid) {
    const i = regeln.findIndex(g => g.id === mid);
    if (i >= 0) regeln.splice(i, 1);
    document.querySelectorAll('mark.marker[data-mid="' + mid + '"]').forEach(m => {
        const p = m.parentNode;
        while (m.firstChild) p.insertBefore(m.firstChild, m);
        p.removeChild(m);
        p.normalize();
    });
}

// Für marker_speicher.js (Rückgängig): alle Markierungen unter einer Wurzel
// entfernen, ohne die globalen Regeln anzufassen.
export function entferne_alle(wurzel) {
    wurzel.querySelectorAll('mark.marker').forEach(m => {
        const p = m.parentNode;
        while (m.firstChild) p.insertBefore(m.firstChild, m);
        p.removeChild(m);
        p.normalize();
    });
}

// ── Global ──────────────────────────────────────────────────────────────────
function normal(text) { return text.replace(/\s+/g, ' ').trim(); }

function global_erlaubt(r, text) {
    if (r.cloneContents().querySelector('mjx-container')) return false;   // I: Formeln bleiben lokal
    if (text.length < MIN_GLOBAL) return false;
    return text.toLowerCase().split(' ').some(w => w.length >= MIN_GLOBAL && !FUELLWOERTER.has(w));
}

function regex_fuer(text) {
    const kern = text.split(' ').map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
    return new RegExp('(?<![\\p{L}\\p{N}_])' + kern + '(?![\\p{L}\\p{N}_])', 'giu');
}

// Wendet eine globale Regel auf einen gesetzten Seitenknoten an. Bereits
// markierter Text bleibt, wie er ist — lokale Markierungen gewinnen.
function wende_an(wurzel, regel) {
    const re = regex_fuer(regel.text);
    const treffer = [];
    const w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
        if (inline_formel(n) || !markierbar(n) || n.parentElement.closest('mark.marker')) continue;
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(n.data))) treffer.push({ knoten: n, von: m.index, bis: m.index + m[0].length });
    }
    for (let i = treffer.length - 1; i >= 0; i--) {
        let { knoten, von, bis } = treffer[i];
        if (bis < knoten.data.length) knoten.splitText(bis);
        if (von > 0) knoten = knoten.splitText(von);
        faerbe_knoten(knoten, regel.farbe, regel.id, "global");
    }
}

// Für marker_speicher.js: globale Regeln lesen, beim Laden setzen, anwenden.
export function globale_regeln() { return regeln.map(g => ({ ...g })); }
export function setze_regeln(liste) { regeln.length = 0; liste.forEach(g => regeln.push({ ...g })); }
export function wende_regeln_an(el) { regeln.forEach(g => wende_an(el, g)); }

function gesetzte_seiten() {
    return Array.from(document.querySelectorAll('#paper .chapter-page[data-typeset="1"]'));
}

// ── Markieren ───────────────────────────────────────────────────────────────
// Radierer: jede Markierung, die der Bereich berührt, als Ganzes aufheben.
function radiere_bereich(r) {
    const mids = new Set();
    const innen = element_von(r.startContainer).closest('mark.marker');
    if (innen) mids.add(innen.dataset.mid);
    element_von(r.commonAncestorContainer).querySelectorAll('mark.marker').forEach(m => {
        if (r.intersectsNode(m)) mids.add(m.dataset.mid);
    });
    // Seiten vor dem Aufheben merken: danach hängen die <mark> nicht mehr im DOM
    const seiten = [];
    mids.forEach(mid => document.querySelectorAll('mark.marker[data-mid="' + mid + '"]').forEach(m => seiten.push(seite_von(m))));
    mids.forEach(hebe_auf);
    if (mids.size) melde(...seiten);
}

// Auch für marker_auswahl.js (schwebende Farbleiste, B2).
export function markiere_bereich(r, farbe) {
    auf_wortgrenzen(r);
    if (r.collapsed) return;
    vorher();
    if (farbe === RADIERER) { radiere_bereich(r); return; }
    const text = normal(r.toString());
    let mid = neue_id(), art = "lokal", regel = null;
    if (reichweite() === "global" && global_erlaubt(r, text)) {
        const alt = regeln.find(g => g.text.toLowerCase() === text.toLowerCase());
        if (alt) hebe_auf(alt.id);   // gleiche Wortgruppe neu markiert: alte Regel ersetzt
        regel = { id: mid, text, farbe };
        regeln.push(regel);
        art = "global";
    }
    const start = r.startContainer, ende = r.endContainer;
    if (!wickle(r, farbe, mid, art) && !regel) return;
    if (regel) gesetzte_seiten().forEach(s => wende_an(s, regel));
    melde(start, ende);
}

function caret_bei(x, y) {
    if (document.caretPositionFromPoint) {
        const p = document.caretPositionFromPoint(x, y);
        return p && { knoten: p.offsetNode, offset: p.offset };
    }
    if (document.caretRangeFromPoint) {
        const r = document.caretRangeFromPoint(x, y);
        return r && { knoten: r.startContainer, offset: r.startOffset };
    }
    return null;
}

function tippen(e, farbe) {
    const alt = e.target.closest('mark.marker');
    if (alt && (alt.dataset.farbe === farbe || farbe === RADIERER)) {   // L2, L1
        const seiten = Array.from(document.querySelectorAll('mark.marker[data-mid="' + alt.dataset.mid + '"]'), seite_von);
        vorher();
        hebe_auf(alt.dataset.mid);
        melde(...seiten);
        return;
    }
    if (farbe === RADIERER) return;
    const r = document.createRange();
    const mj = inline_formel(e.target);
    if (mj) {
        if (!markierbar(mj)) return;
        r.selectNode(mj);
    } else {
        const c = caret_bei(e.clientX, e.clientY);
        if (!c || c.knoten.nodeType !== 3 || !markierbar(c.knoten)) return;
        const [a, b] = wort_um(c.knoten.data, c.offset);
        if (a === b) return;
        r.setStart(c.knoten, a);
        r.setEnd(c.knoten, b);
    }
    markiere_bereich(r, farbe);
}

// Klick-Ziel, das der Modus übernimmt: markierbarer Text, eine Inline-Formel
// darin oder eine Markierung. Alles andere (Knöpfe, Figuren, Bilder) bleibt
// bedienbar wie sonst.
function uebernimmt(ziel) {
    if (!ziel || !ziel.closest('#paper')) return false;
    if (ziel.closest('mark.marker')) return true;
    const mj = inline_formel(ziel);
    if (mj) return markierbar(mj);
    if (ziel.closest('button, input, select, textarea, label')) return false;
    return markierbar(ziel);
}

// TOUCH (P13-8): ein Finger erzeugt beim Ziehen keine Textauswahl, er
// scrollt. Im Modus lässt marker.css auf dem Text darum nur senkrechtes
// Scrollen und Zoomen zu (touch-action: pan-y pinch-zoom); ein waagerechter
// Strich kommt so als Zeigerbewegung an und markiert von der Wortgrenze am
// Startpunkt bis zu der am Endpunkt. Ein senkrechter Strich scrollt weiter
// (der Browser meldet pointercancel). Tippen läuft wie mit der Maus über click.
// Bereich vom Startpunkt des Strichs bis (x, y), an Wortgrenzen eingerastet.
function strich_bereich(x, y) {
    const a = caret_bei(finger.x, finger.y), z = caret_bei(x, y);
    if (!a || !z || !markierbar(a.knoten) || !markierbar(z.knoten)) return null;
    const r = document.createRange();
    r.setStart(a.knoten, a.offset);
    r.setEnd(a.knoten, a.offset);
    const z_r = document.createRange();
    z_r.setStart(z.knoten, z.offset);
    if (r.compareBoundaryPoints(Range.START_TO_START, z_r) <= 0) r.setEnd(z.knoten, z.offset);
    else { r.setStart(z.knoten, z.offset); r.setEnd(a.knoten, a.offset); }
    auf_wortgrenzen(r);
    return r.collapsed ? null : r;
}

function strich_ende(e, farbe) {
    const r = strich_bereich(e.clientX, e.clientY);
    if (r) markiere_bereich(r, farbe);
}

// VORSCHAU während des Strichs (P13-8d): der Finger sieht sonst nichts, bis
// er loslässt — die Maus hat dafür die (in marker.css eingefärbte) Auswahl.
// Über die CSS Custom Highlight API wie die Suche (suche.js): kein Eingriff
// ins DOM, also nichts aufzuräumen, falls die Geste abbricht. Höchstens ein
// Neuberechnen je Bild. Ohne die API (Safari < 17.2) bleibt es beim Ergebnis
// nach dem Loslassen.
const VORSCHAU = "marker-vorschau";
const HAT_HIGHLIGHT = typeof CSS !== "undefined" && CSS.highlights && typeof Highlight === "function";
let vorschau_bild = 0;

function vorschau(r) {
    if (!HAT_HIGHLIGHT) return;
    if (r) CSS.highlights.set(VORSCHAU, new Highlight(r));
    else CSS.highlights.delete(VORSCHAU);
}

function vorschau_ende() {
    cancelAnimationFrame(vorschau_bild);
    vorschau_bild = 0;
    vorschau(null);
}

function bei_pointermove(e) {
    if (!finger) return;
    if (!finger.weit && Math.hypot(e.clientX - finger.x, e.clientY - finger.y) > 8) finger.weit = true;
    if (!finger.weit || !HAT_HIGHLIGHT) return;
    finger.bx = e.clientX;
    finger.by = e.clientY;
    if (vorschau_bild) return;
    vorschau_bild = requestAnimationFrame(() => {
        vorschau_bild = 0;
        if (finger) vorschau(strich_bereich(finger.bx, finger.by));
    });
}

function bei_pointerup(e) {
    const farbe = aktive_markerfarbe();
    if (!farbe) { finger = null; vorschau_ende(); return; }
    if (finger) {
        vorschau_ende();
        const weit = finger.weit;
        if (weit) { strich_ende(e, farbe); gezogen = true; }
        finger = null;
        if (weit) return;
    }
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const r = sel.getRangeAt(0).cloneRange();
    if (!ge('paper') || !ge('paper').contains(r.commonAncestorContainer)) return;
    sel.removeAllRanges();
    markiere_bereich(r, farbe);
    gezogen = true;
}

// Jede neue Geste beginnt ohne geschluckten Klick — auch wenn auf ein Ziehen
// über Elementgrenzen gar kein Klick folgte.
function bei_pointerdown(e) {
    gezogen = false;
    finger = null;
    if (e.pointerType !== "mouse" && aktive_markerfarbe() && uebernimmt(e.target))
        finger = { x: e.clientX, y: e.clientY, weit: false };
}

function bei_klick(e) {
    const farbe = aktive_markerfarbe();
    if (!farbe || !uebernimmt(e.target)) return;
    // Im Modus markiert ein Klick, statt einem Verweis zu folgen.
    e.preventDefault();
    e.stopPropagation();
    if (gezogen) { gezogen = false; return; }   // Klick am Ende eines Ziehens
    tippen(e, farbe);
}

export function init_marker_wort() {
    document.addEventListener("pointerdown", bei_pointerdown, true);
    document.addEventListener("pointermove", bei_pointermove, true);
    document.addEventListener("pointerup", bei_pointerup, true);
    document.addEventListener("pointercancel", () => { finger = null; vorschau_ende(); }, true);
    // Finger-Strich im Modus: keine Systemauswahl (Lupe, Griffe), die den
    // Strich überlagert. Früher per user-select: none, das aber in WebKit die
    // Vorschau unsichtbar machte (P13-8e, s. marker.css).
    document.addEventListener("selectstart", e => { if (finger && aktive_markerfarbe()) e.preventDefault(); }, true);
    document.addEventListener("click", bei_klick, true);
}
