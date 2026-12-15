// notizbuch.js — Notizbuch zum Textmarker (BACKLOG P13-N), Grundgerüst P13-N1.
//
// Eine Vollbild-Ansicht wie das Inhaltsverzeichnis (Antwort N4, NO1): Taste
// „Notizbuch“ in der Kopfleiste, eigene Kopfleiste mit Suchfeld, Esc oder ✕
// schließt. Den Rahmen (Größe, Animation, Dunkelmodus) teilt es mit dem TOC
// (styles.css/darkmode.css, #notizbuch_*); eigene Optik in notizbuch.css.
//
// Inhalt (Antwort N1, NA1/NK1): das Notizbuch ist die Sammelansicht ALLER
// Markierungen — es hat keine eigene Kopie, sondern liest beim Öffnen den
// Stand aus marker_speicher.js (eine Quelle der Wahrheit). Geordnet nach Ort
// (NR1, Voreinstellung): globale Markierungen zuerst, dann die Abschnitte in
// Skript-Reihenfolge. Die Suche filtert Einträge nach ihrem Wortlaut (NR6).
//
// Noch NICHT hier (P13-N2 ff.): Formelzeile gesetzt statt als TeX (NE1),
// Satz um die Markierung (NE2), Sprung zur Stelle und zurück (NS1/NS2),
// Farbauswahl (NA3), Notizen (N3), Ordnen/Filtern/Bearbeiten (N4), Druck und
// Export (N5). Skalierbarkeit (Antwort N8): aufgebaut wird erst beim Öffnen,
// ohne Listener je Eintrag.

import { ge, show, hide } from './core.js';
import { getPages } from './pages.js';
import { toggle_body_scroll } from './ui.js';
import { FARBEN } from './marker.js';
import { export_daten } from './marker_speicher.js';

const ANIM_MS = 300;            // wie TOC_ANIM_MS in ui.js
let schliess_timer = null;

export function notizbuch_offen() {
    const c = ge("notizbuch_container");
    return !!c && !c.classList.contains("hidden") && !c.classList.contains("toc_hiding");
}

// Einträge aus dem Markierungsstand: { art, farbe, text, seite, id }.
function eintraege() {
    const d = export_daten();
    const liste = [];
    d.global.forEach(g => liste.push({ art: "global", farbe: g.farbe, text: g.text, seite: null, id: g.id }));
    d.lokal.forEach(e => liste.push({ art: "wort", farbe: e.farbe, text: e.text, seite: e.seite, id: e.id, verwaist: !!e.verwaist }));
    d.formeln.forEach(e => liste.push({ art: "formel", farbe: e.farbe, text: e.tex, zeile: e.zeile, seite: e.seite, id: e.id, verwaist: !!e.verwaist }));
    return liste;
}

const farbname = id => (FARBEN.find(f => f.id === id) || {}).name || id;

function eintrag_el(e) {
    const li = document.createElement("li");
    li.className = "nb_eintrag";
    li.dataset.farbe = e.farbe;
    const zitat = document.createElement(e.art === "formel" ? "code" : "span");
    zitat.className = e.art === "formel" ? "nb_zitat nb_formel" : "nb_zitat";
    zitat.textContent = e.art === "formel"
        ? (e.text.length > 140 ? e.text.slice(0, 137) + " …" : e.text)
        : "„" + e.text + "“";
    li.appendChild(zitat);
    const info = document.createElement("span");
    info.className = "nb_info";
    info.textContent = farbname(e.farbe) +
        (e.art === "global" ? " · im ganzen Skript" : "") +
        (e.art === "formel" ? " · Formel, Zeile " + (e.zeile + 1) : "") +
        (e.verwaist ? " · im Text nicht mehr gefunden" : "");
    li.appendChild(info);
    return li;
}

function baue(filter) {
    const ziel = ge("notizbuch_content");
    if (!ziel) return;
    ziel.textContent = "";
    const inner = document.createElement("div");
    inner.className = "nb_inner";
    ziel.appendChild(inner);
    const alle = eintraege();
    const f = (filter || "").trim().toLowerCase();
    const liste = f ? alle.filter(e => e.text.toLowerCase().includes(f)) : alle;
    const anzahl = ge("notizbuch_anzahl");
    if (anzahl) anzahl.textContent = f ? liste.length + " von " + alle.length : alle.length + (alle.length === 1 ? " Eintrag" : " Einträge");
    if (!liste.length) {
        const leer = document.createElement("p");
        leer.className = "nb_leer";
        leer.textContent = alle.length
            ? "Kein Eintrag enthält „" + filter.trim() + "“."
            : "Noch keine Einträge. Was im Markiermodus markiert wird, erscheint hier, nach Abschnitt geordnet.";
        inner.appendChild(leer);
        return;
    }
    // Ordnung nach Ort: global zuerst, dann Seitenregister-Reihenfolge,
    // innerhalb einer Seite in der Reihenfolge des Entstehens (Id).
    const seiten = getPages();
    const rang = new Map(seiten.map((p, i) => [p.id, i]));
    const gruppen = new Map();
    liste.forEach(e => {
        const k = e.seite === null ? "" : e.seite;
        if (!gruppen.has(k)) gruppen.set(k, []);
        gruppen.get(k).push(e);
    });
    const schluessel = Array.from(gruppen.keys()).sort((a, b) =>
        (a === "" ? -1 : rang.has(a) ? rang.get(a) : 1e9) - (b === "" ? -1 : rang.has(b) ? rang.get(b) : 1e9));
    schluessel.forEach(k => {
        const g = document.createElement("section");
        g.className = "nb_gruppe";
        const h = document.createElement("h3");
        h.className = "nb_ort";
        const seite = seiten.find(p => p.id === k);
        h.textContent = k === "" ? "Im ganzen Skript" : seite ? seite.title : k;
        g.appendChild(h);
        const ul = document.createElement("ul");
        ul.className = "nb_liste";
        // Ids beginnen mit einem Buchstaben je Art (m Wort, f Formel), dann der Zeit
        gruppen.get(k).sort((a, b) => (a.id.slice(1) < b.id.slice(1) ? -1 : 1)).forEach(e => ul.appendChild(eintrag_el(e)));
        g.appendChild(ul);
        inner.appendChild(g);
    });
}

// data-action="notizbuch" (Kopfleisten-Taste und ✕): öffnen/schließen.
export function toggle_notizbuch() {
    const c = ge("notizbuch_container");
    if (!c) return;
    if (c.classList.contains("hidden")) {
        clearTimeout(schliess_timer);
        c.classList.remove("toc_hiding");
        const suche = ge("notizbuch_suche");
        if (suche) suche.value = "";
        baue("");
        show("notizbuch_container");
        document.body.classList.add("notizbuch-open");
        toggle_body_scroll();
        if (suche) suche.focus({ preventScroll: true });
    } else schliesse_notizbuch();
}

export function schliesse_notizbuch() {
    const c = ge("notizbuch_container");
    if (!c || c.classList.contains("hidden") || c.classList.contains("toc_hiding")) return;
    c.classList.add("toc_hiding");
    document.body.classList.remove("notizbuch-open");
    toggle_body_scroll();
    schliess_timer = setTimeout(() => {
        hide("notizbuch_container");
        c.classList.remove("toc_hiding");
    }, ANIM_MS);
    const t = document.querySelector('.icon_button[data-action="notizbuch"]');
    if (t) t.focus({ preventScroll: true });
}

export function init_notizbuch() {
    const suche = ge("notizbuch_suche");
    if (suche) suche.addEventListener("input", () => baue(suche.value));
}
