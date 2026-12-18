// notiz_rand.js — Notizen am Rand der aktiven Seite (BACKLOG P13-N3b, Antwort
// N4: NO3).
//
// Breiter als 1024 px: jede Notiz an einer Markierung der aktiven Seite steht
// als Karte in der rechten Marginalienspalte (#nb_rand unter den
// .anmerkung-Boxen, shell.js), auf der Höhe ihrer Markierung; Karten, die
// sich überlappen würden, rücken nach unten. Tippen auf die Notiz öffnet ihr
// Textfeld (notiz.js), gespeichert wird wie im Notizbuch.
//
// Bis 1024 px gibt es keine Marginalienspalte: dann steht neben der
// Markierung ein kleines Notizsymbol, Tippen öffnet dieselbe Karte als
// schwebendes Feld darunter (Esc, ✕ oder Tippen daneben schließt).
//
// Das Skript-DOM bleibt unberührt: Symbole liegen in einer eigenen Ebene an
// <body> (#nb_symbole, Dokumentkoordinaten), nicht im Text — die Lesefassung
// der Markierungen (marker_speicher.js), die Nummerierung und die Suche sehen
// sie nie. Eine Markierung „im ganzen Skript“ bekommt ihre Karte an ihrem
// ersten Vorkommen auf der Seite.
//
// Skalierbarkeit (Antwort N8): nur die aktive Seite, gebaut bei
// "pagechange", "seitegesetzt" (erst dann stehen die Markierungen im DOM) und
// "markerstand"; Lage neu bei Größenänderung der Seite (ResizeObserver) und
// des Fensters, gebündelt auf ein Bild. Solange ein Textfeld offen ist, wird
// nicht neu gebaut.

import { ge } from './core.js';
import { getCurrentPage } from './pages.js';
import { marginalie_sichtbarkeit } from './shell.js';
import { alle_notizen, setze_notiz } from './marker_speicher.js';
import { notiz_text_el, bearbeite } from './notiz.js';
import { FARBEN } from './marker.js';

const SCHMAL = window.matchMedia("(max-width: 1024px)");
const ABSTAND = 8;              // px zwischen zwei Karten
let karten = [];                // [{ n, ziel }] der aktiven Seite, nach Lage
let bild = 0;
let beobachter = null;
let offen = null;               // Id der Notiz im schwebenden Feld (schmal)
let speichert = false;          // eigene Änderung: markerstand nicht neu bauen

const farbname = id => (FARBEN.find(f => f.id === id) || {}).name || id;

function ziel_von(seite, id) {
    const sel = 'mark.marker[data-mid="' + CSS.escape(id) + '"], rect.marker_zeile[data-mid="' + CSS.escape(id) + '"]';
    return seite.querySelector(sel);
}

function editiert() {
    const a = document.activeElement;
    return !!(a && a.classList && a.classList.contains("nb_feld") && a.closest("#nb_rand, #nb_rand_pop"));
}

// ── Aufbau ──────────────────────────────────────────────────────────────────
function karte_el(k) {
    const { n, ziel } = k;
    const el = document.createElement("div");
    el.className = "nb_karte";
    el.dataset.id = n.id;
    const farbe = ziel.dataset.farbe || (n.zitat && n.zitat.farbe) || "";
    el.dataset.farbe = farbe;
    const kopf = document.createElement("div");
    kopf.className = "nb_karte_kopf";
    const z = n.zitat || {};
    kopf.textContent = z.art === "formel" ? "Formel, Zeile " + ((z.zeile || 0) + 1)
        : "„" + ((z.text || "").length > 40 ? z.text.slice(0, 38) + " …" : z.text || "") + "“";
    kopf.title = "Notiz zur Markierung (" + farbname(farbe) + ")";
    const platz = document.createElement("div");
    platz.className = "nb_notiz_platz";
    el.append(kopf, platz);
    zeige(platz, n);
    return el;
}

function zeige(platz, n) {
    platz.textContent = "";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "nb_notiz";
    b.dataset.action = "randnotiz_bearbeiten";
    b.dataset.id = n.id;
    b.setAttribute("aria-label", "Notiz bearbeiten: " + n.text);
    b.appendChild(notiz_text_el(n.text));
    platz.appendChild(b);
}

function baue() {
    if (editiert()) return;
    const seite = getCurrentPage();
    const rand = ge("nb_rand");
    const ebene = ge("nb_symbole");
    if (!rand || !ebene) return;
    rand.textContent = "";
    ebene.textContent = "";
    schliesse_pop();
    karten = [];
    if (seite && seite.el.dataset.typeset === "1") {
        alle_notizen().forEach(n => {
            if (n.art !== "markierung") return;
            const ziel = ziel_von(seite.el, n.bezug);
            if (ziel) karten.push({ n, ziel });
        });
    }
    if (beobachter) beobachter.disconnect();
    if (karten.length && seite) {
        if (!beobachter) beobachter = new ResizeObserver(plane_lage);
        beobachter.observe(seite.el);
        beobachter.observe(rand);
    }
    if (SCHMAL.matches) karten.forEach(k => ebene.appendChild(symbol_el(k)));
    else karten.forEach(k => { k.el = karte_el(k); rand.appendChild(k.el); });
    marginalie_sichtbarkeit();
    plane_lage();
}

function symbol_el(k) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "nb_symbol";
    b.dataset.action = "randnotiz_symbol";
    b.dataset.id = k.n.id;
    b.dataset.farbe = k.ziel.dataset.farbe || "";
    b.setAttribute("aria-label", "Notiz zeigen: " + k.n.text);
    b.dataset.tip = "Notiz";
    b.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/></svg>';
    k.el = b;
    return b;
}

// ── Lage ────────────────────────────────────────────────────────────────────
function plane_lage() {
    if (bild) return;
    bild = requestAnimationFrame(() => { bild = 0; lage(); });
}

function lage() {
    const rand = ge("nb_rand");
    if (!rand) return;
    const sichtbar = karten.filter(k => k.el && k.ziel.isConnected && k.ziel.getClientRects().length);
    if (SCHMAL.matches) {
        // Symbol als Plakette auf der rechten oberen Ecke der letzten Zeile
        // der Markierung: es deckt nur die eigene Markierung, nie das
        // Folgewort. Dokumentkoordinaten (die Ebene hängt an <body>).
        karten.forEach(k => { if (k.el) k.el.hidden = !sichtbar.includes(k); });
        sichtbar.forEach(k => {
            const r = Array.from(k.ziel.getClientRects()).pop();
            k.el.style.left = Math.round(r.right + window.scrollX - 12) + "px";
            k.el.style.top = Math.round(r.top + window.scrollY - 10) + "px";
        });
        if (offen) setze_pop_lage();
        return;
    }
    const oben = rand.getBoundingClientRect().top;
    sichtbar.sort((a, b) => a.ziel.getBoundingClientRect().top - b.ziel.getBoundingClientRect().top);
    let frei = 0;
    sichtbar.forEach(k => {
        const soll = k.ziel.getBoundingClientRect().top - oben - 4;
        const y = Math.max(soll, frei);
        k.el.style.top = Math.round(y) + "px";
        k.el.hidden = false;
        frei = y + k.el.offsetHeight + ABSTAND;
    });
    karten.forEach(k => { if (k.el && !sichtbar.includes(k)) k.el.hidden = true; });
    rand.style.height = Math.max(0, frei - ABSTAND) + "px";
}

// ── Schwebendes Feld (schmal) ───────────────────────────────────────────────
function oeffne_pop(id) {
    const k = karten.find(x => x.n.id === id);
    const pop = ge("nb_rand_pop");
    if (!k || !pop) return;
    schliesse_pop();
    offen = id;
    const karte = karte_el(k);
    const zu = document.createElement("button");
    zu.type = "button";
    zu.className = "nb_karte_zu";
    zu.dataset.action = "randnotiz_zu";
    zu.setAttribute("aria-label", "Notiz schließen");
    zu.textContent = "✕";
    karte.querySelector(".nb_karte_kopf").appendChild(zu);
    pop.appendChild(karte);
    pop.hidden = false;
    setze_pop_lage();
    const b = karte.querySelector(".nb_notiz");
    if (b) b.focus({ preventScroll: true });
}

function setze_pop_lage() {
    const pop = ge("nb_rand_pop");
    const k = karten.find(x => x.n.id === offen);
    if (!pop || !k || !k.el) return;
    const r = k.el.getBoundingClientRect();
    const breite = Math.min(300, window.innerWidth - 24);
    const links = Math.max(12, Math.min(r.right - breite, window.innerWidth - breite - 12));
    pop.style.width = breite + "px";
    pop.style.left = Math.round(links + window.scrollX) + "px";
    pop.style.top = Math.round(r.bottom + window.scrollY + 6) + "px";
}

function schliesse_pop(fokus) {
    const pop = ge("nb_rand_pop");
    if (!pop || pop.hidden) return;
    const id = offen;
    pop.hidden = true;
    pop.textContent = "";
    offen = null;
    if (fokus) {
        const s = document.querySelector('#nb_symbole .nb_symbol[data-id="' + CSS.escape(id) + '"]');
        if (s) s.focus({ preventScroll: true });
    }
}

// ── Bearbeiten ──────────────────────────────────────────────────────────────
function bearbeite_karte(id, knopf) {
    const k = karten.find(x => x.n.id === id);
    const platz = knopf && knopf.closest(".nb_notiz_platz");
    if (!k || !platz) return;
    bearbeite(platz, k.n.text, (text, grund) => {
        speichert = true;
        try { setze_notiz({ ...k.n, text }); } finally { speichert = false; }
        if (!text.trim()) {
            // Notiz gelöscht: Karte (bzw. Feld und Symbol) verschwindet.
            if (offen === id) schliesse_pop();
            setTimeout(baue, 0);
            return;
        }
        k.n = { ...k.n, text: text.replace(/\s+$/, "") };
        zeige(platz, k.n);
        if (grund !== "blur") { const b = platz.querySelector("button"); if (b) b.focus({ preventScroll: true }); }
        plane_lage();
    });
    plane_lage();
}

// data-action="randnotiz_*" (main.js)
export function randnotiz_aktion(el) {
    switch (el.dataset.action) {
        case "randnotiz_bearbeiten": bearbeite_karte(el.dataset.id, el); break;
        case "randnotiz_symbol":
            if (offen === el.dataset.id) schliesse_pop(true); else oeffne_pop(el.dataset.id);
            break;
        case "randnotiz_zu": schliesse_pop(true); break;
    }
}

export function init_notiz_rand() {
    if (new URLSearchParams(location.search).get("print") === "true") return;
    document.addEventListener("pagechange", () => requestAnimationFrame(baue));
    document.addEventListener("seitegesetzt", e => {
        const s = getCurrentPage();
        if (s && e.detail && e.detail.el === s.el) baue();
    });
    document.addEventListener("markerstand", () => { if (!speichert && !editiert()) baue(); });
    window.addEventListener("resize", plane_lage);
    SCHMAL.addEventListener("change", baue);
    // Schwebendes Feld: Tippen daneben und Esc schließen
    document.addEventListener("pointerdown", e => {
        if (!offen) return;
        if (e.target.closest && e.target.closest("#nb_rand_pop, #nb_symbole")) return;
        schliesse_pop();
    });
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && offen && !editiert()) schliesse_pop(true);
    });
    baue();
}
