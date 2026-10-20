// ui.js — Inhaltsverzeichnis, Kontakt-Anker, Zoom-Overlay, Pause-Button.
// close_zoom() ruft update_all() (core), daher Abhaengigkeit auf core.
// generate_toc()/toc() bauen das Akkordeon aus dem pages.js-Seitenregister
// (Kapitel = h2-Ueberschrift, Unterabschnitte = h3), Klicks navigieren ueber
// showPage() statt per Anker-Sprung -- andere Seiten sind per Paginierung
// display:none, ein reiner Anker-Sprung wuerde ins Leere zeigen.

import { ge, show, hide, toggle_visibility, update_all, kopf_hoehe, ANKER_LUFT } from './core.js';
import { getPages, showPage, getCurrentPage, titelNummer } from './pages.js';
import { zeige_volltext, markierung_loeschen } from './suche.js';

export let zoom_enabled = false;

export function toggle_body_scroll() {
    const cl = document.body.classList;
    if(cl.contains("no_scroll")) {
        cl.remove("no_scroll");
    }
    else {
        cl.add("no_scroll");
    }
}

export function zoom(parent_gc) {
    const scource_div = parent_gc;
    show("zoom_overlay");
    const target_div = ge("zoom_content");
    target_div.innerHTML = scource_div.innerHTML;
    target_div.firstElementChild.setAttribute("style","position:static;");
    //target_div.firstElementChild.classList.add("grafik-inner-zoom");
    show("zoom");
    if(zoom_enabled) {
        close_zoom();
        zoom_enabled = false;
    }
    else {
        zoom_enabled = true;
        toggle_body_scroll();
    }

    let wh = window.innerHeight-80;
    let ww = window.innerWidth-80;
    let th = target_div.clientHeight;
    let tw = target_div.clientWidth;
    let zoom_faktor = 1;
    zoom_faktor = Math.min(wh/th,ww/tw);
    if(zoom_faktor > 3){
        zoom_faktor = 3;
    }

    target_div.setAttribute("style","transform: scale("+zoom_faktor+");");
    ge("zoom").setAttribute("style","width: " + (zoom_faktor*tw+20) + "px;height: " + (zoom_faktor*th+20) + "px;");
    const zb = document.querySelector(".zoom_button");
    zb.classList.add("zoom_minimize");
    zb.setAttribute("aria-label", "Abbildung verkleinern");


}

export function close_zoom(){
    toggle_body_scroll();
    hide("zoom_overlay");
    hide("zoom");
    zoom_enabled = false;
    ge("zoom_content").innerHTML="";
    update_all();
}

// toc() oeffnet/schliesst den TOC-Vollbild-"Screen" (v2.1, Mockup-Vorlage:
// eigene Ansicht statt schmalem Slide-over, s. styles.css). Bug-Fix (BACKLOG.md
// P2, aus der urspruenglichen Slide-over-Version uebernommen): die
// Schliessen-Animation muss ablaufen, bevor "hidden" gesetzt wird, und
// toggle_body_scroll() laeuft symmetrisch zu zoom()/close_zoom().
const TOC_ANIM_MS = 300;
let toc_hide_timer = null;

export function toc(){
    const container = ge("toc_container");
    if(container.classList.contains("hidden")) {
        clearTimeout(toc_hide_timer);
        container.classList.remove("toc_hiding");
        generate_toc(); // aktuelle Seite kann sich seit dem letzten Aufbau geaendert haben (Rail/Pagenav-Navigation)
        markierung_loeschen();   // Suchwort-Markierung des letzten Treffers
        show("toc_container");
        document.body.classList.add("toc-open"); // blendet #header aus, s. styles.css
        toggle_body_scroll();
        const search = ge("toc_search");
        if (search) { search.value = ""; search.focus({ preventScroll: true }); }
    }
    else {
        container.classList.add("toc_hiding");
        document.body.classList.remove("toc-open");
        toggle_body_scroll();
        toc_hide_timer = setTimeout(() => {
            hide("toc_container");
            container.classList.remove("toc_hiding");
        }, TOC_ANIM_MS);
    }
}

// generate_toc() baut ein Akkordeon aus dem pages.js-Seitenregister: eine
// Gruppe pro h2-Seite (Kapitel), darunter ihre h3-Seiten (Unterabschnitte) als
// Links. Generisch aus .inhaltsverzeichnis abgeleitet -- ein neues Kapitel
// (weiteres h2 + h3-Folge in einer kuenftigen chapters/ch_NN-Datei) erscheint
// hier automatisch als weitere Gruppe, ohne Code-Aenderung.
export function generate_toc(){
    const toc_c = ge("toc_content");
    if (!toc_c) return [];
    toc_c.innerHTML = "";
    const inner = document.createElement("div");
    inner.id = "toc_content_inner";
    toc_c.appendChild(inner);

    const pages = getPages();
    const current = getCurrentPage();
    // Kapitel-Gruppen (h2 + ihre h3-Subs) — unverändert wie vor P8.
    const groups = [];
    let cur = null;
    pages.forEach(p => {
        if (p.level === "h2") { cur = { chapter: p, subs: [] }; groups.push(cur); }
        else if (cur) cur.subs.push(p);
        else { cur = { chapter: p, subs: [] }; groups.push(cur); }
    });

    // Kapitel-Gruppen nach Themenkomplex (v0.13-\chapter, page.tk) bündeln —
    // die äussere Ebene des 3-stufigen TOC. Aufeinanderfolgende Kapitel
    // desselben TK werden zusammengefasst (Erstauftreten-Reihenfolge bleibt
    // erhalten); Kapitel ohne tk (===null) werden ohne TK-Hülle direkt
    // gerendert (robust, Verhalten wie vor P8).
    const tkGroups = [];
    groups.forEach(g => {
        const tk = g.chapter.tk;
        const last = tkGroups[tkGroups.length - 1];
        if (last && last.tk && tk && last.tk.num === tk.num && last.tk.title === tk.title) {
            last.kapitel.push(g);
        } else {
            tkGroups.push({ tk, kapitel: [g] });
        }
    });

    tkGroups.forEach(entry => {
        if (!entry.tk) {
            entry.kapitel.forEach(g => (g.subs.length
                ? renderTocKapitel(g, inner, current)
                : renderTocEinzelseite(g, inner, current)));
            return;
        }
        const tkEl = document.createElement("div");
        tkEl.className = "toc_tk_group";
        tkEl.dataset.tocSearch = (entry.tk.title + " " +
            entry.kapitel.map(k => k.chapter.title + " " + k.subs.map(s => s.title).join(" ")).join(" ")
        ).toLowerCase();
        const tkBtn = document.createElement("button");
        tkBtn.type = "button";
        tkBtn.className = "toc_tk_header";
        tkBtn.innerHTML =
            "<span class='toc_tk_number'>" + entry.tk.num + "</span>" +
            "<span class='toc_tk_title'>" + entry.tk.title + "</span>" +
            "<span class='toc_tk_chevron'>▾</span>";
        tkEl.appendChild(tkBtn);
        const tkBody = document.createElement("div");
        tkBody.className = "toc_tk_body";
        entry.kapitel.forEach(g => renderTocKapitel(g, tkBody, current));
        tkEl.appendChild(tkBody);
        inner.appendChild(tkEl);
        // Auto-Collapse: nur der TK, der die aktuelle Seite enthaelt, steht
        // offen (analog toc_group_collapsed bei den Kapiteln). Klick auf den
        // TK-Header schaltet nur auf/zu — er navigiert NICHT (Nutzervorgabe).
        const isCurrentTk = entry.kapitel.some(g => g.chapter === current || g.subs.includes(current));
        if (!isCurrentTk) tkEl.classList.add("toc_tk_collapsed");
        tkBtn.addEventListener("click", () => tkEl.classList.toggle("toc_tk_collapsed"));
    });

    syncTocState();
    return pages;
}

// Rendert eine Kapitel-Gruppe (h2-Karte + ihre h3-Abschnitts-Links) in
// `container` — der ehemalige Rumpf von generate_toc, nun gemeinsam fuer
// TK-gebündelte und TK-lose Kapitel. Logik identisch zu vor P8: Header mit
// "Kap. <n>"-Nummer + Titel; mit Abschnitten = reiner Toggle, ohne
// Abschnitte (Intro-Seite) = goto_page; Abschnitte = goto_page-Blätter.
function renderTocKapitel(g, container, current) {
    const isCurrentGroup = g.chapter === current || g.subs.includes(current);
    const groupEl = document.createElement("div");
    groupEl.className = "toc_group" + (isCurrentGroup ? " toc_group_current" : "");
    groupEl.dataset.tocSearch = (g.chapter.title + " " + g.subs.map(s => s.title).join(" ")).toLowerCase();

    const nummer = titelNummer(g.chapter.title);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toc_group_header";
    btn.innerHTML =
        "<span class='toc_group_number'>" + (nummer ? "Kap. " + nummer : "") + "</span>" +
        "<span class='toc_group_title'>" + (nummer ? g.chapter.title.trim().slice(nummer.length).trim() : g.chapter.title) + "</span>" +
        "<span class='toc_group_chevron'>▾</span>";
    groupEl.appendChild(btn);

    const body = document.createElement("div");
    body.className = "toc_group_body";
    g.subs.forEach(sub => {
        const isCurrentSub = sub === current;
        const a = document.createElement("a");
        a.href = "#" + sub.id;
        a.className = "toc_sub_link" + (isCurrentSub ? " toc_sub_current" : "");
        a.innerHTML = "<span class='toc_sub_marker'>" + (isCurrentSub ? "●" : "○") + "</span>" + sub.title;
        a.dataset.action = "goto_page";
        a.dataset.arg = sub.id;
        a.addEventListener("click", () => toc());
        body.appendChild(a);
    });
    if (g.subs.length === 0) {
        // Kapitel ohne Unterabschnitte (z.B. reine Intro-Seite): Klick auf
        // die Kopfzeile selbst navigiert.
        btn.dataset.action = "goto_page";
        btn.dataset.arg = g.chapter.id;
        btn.addEventListener("click", () => toc());
    }
    groupEl.appendChild(body);
    container.appendChild(groupEl);

    if (!isCurrentGroup) groupEl.classList.add("toc_group_collapsed");
    btn.addEventListener("click", () => {
        if (g.subs.length === 0) return; // navigiert bereits, s.o.
        groupEl.classList.toggle("toc_group_collapsed");
    });
}

// Einzelseite ohne Themenkomplex und ohne Abschnitte (Vorwort, P12-D1): eine
// Zeile in der Optik der Themenkomplex-Koepfe, die direkt navigiert -- als
// Kapitelkarte stuende sie mit leerem, aufgeklapptem Rumpf da. Bleibt eine
// .toc_group, damit toc_filter() sie wie jedes Kapitel findet.
function renderTocEinzelseite(g, container, current) {
    const el = document.createElement("div");
    el.className = "toc_group toc_einzelseite" + (g.chapter === current ? " toc_group_current" : "");
    el.dataset.tocSearch = g.chapter.title.toLowerCase();
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toc_tk_header";
    btn.innerHTML = "<span class='toc_tk_title'>" + g.chapter.title + "</span>";
    btn.dataset.action = "goto_page";
    btn.dataset.arg = g.chapter.id;
    btn.addEventListener("click", () => toc());
    el.appendChild(btn);
    container.appendChild(el);
}

// Suche oeffnen: Lupe in der Kopfleiste (data-action="suche"), Strg+K / Cmd+K
// und „/" ausserhalb von Eingabefeldern. Das Suchfeld ist das des
// Inhaltsverzeichnisses, es sucht in Titeln UND im Text (suche.js).
// Strg+F bleibt bewusst die Browsersuche (findet nur auf der aktuellen Seite).
export function suche_oeffnen() {
    if (ge("toc_container").classList.contains("hidden")) toc();
    const f = ge("toc_search");
    if (f) { f.focus({ preventScroll: true }); f.select(); }
}
export function init_suche_tasten() {
    document.addEventListener("keydown", e => {
        const tippt = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
        if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !tippt)) {
            e.preventDefault();
            suche_oeffnen();
        }
    });
}

// Position-Anzeige in der TOC-Leiste: die aktuelle Seite, keine erfundene
// "% gelesen"-Kennzahl (dafuer gibt es keine echte Fortschritts-Verfolgung,
// s. CLAUDE.md-Entscheidung gegen erfundene Status-Icons).
function syncTocState() {
    const posEl = ge("toc_position");
    if (!posEl) return;
    const pages = getPages();
    const current = getCurrentPage();
    if (!current) { posEl.textContent = ""; return; }
    const idx = pages.indexOf(current) + 1;
    posEl.textContent = "Aktuell: " + current.title + " · " + idx + "/" + pages.length;
}

// Live-Filter (data-action="toc_search", input-Event ueber den zentralen
// Binder in main.js): Gruppen ohne Treffer im Titel/Unterabschnitte werden
// ausgeblendet, Treffer-Gruppen automatisch aufgeklappt.
export function toc_filter(query) {
    const inner = ge("toc_content_inner");
    if (!inner) return;
    const q = query.trim().toLowerCase();
    const groups = Array.from(inner.querySelectorAll(".toc_group"));
    let anyVisible = false;
    groups.forEach(g => {
        const matches = q === "" || (g.dataset.tocSearch || "").includes(q);
        g.style.display = matches ? "" : "none";
        if (matches) anyVisible = true;
        if (q !== "" && matches) g.classList.remove("toc_group_collapsed");
    });
    // Themenkomplex-Ebene (P8): ein TK wird gezeigt + aufgeklappt, sobald
    // eines seiner Kapitel getroffen ist; ohne Treffer ausgeblendet. TK-lose
    // Kapitel (kein .toc_tk_group-Elter) werden oben schon direkt behandelt.
    const tkGroups = Array.from(inner.querySelectorAll(".toc_tk_group"));
    tkGroups.forEach(tk => {
        const childShown = tk.querySelector(".toc_group:not([style*='display: none'])") !== null;
        // querySelector findet .toc_group auch in nicht-direkten Kindern, aber
        // hier sind die Kapitel direkte .toc_tk_body-Kinder — sicher genug.
        const shown = q === "" ? true : childShown;
        tk.style.display = shown ? "" : "none";
        if (shown && q !== "") tk.classList.remove("toc_tk_collapsed");
    });
    // Volltext (suche.js): Treffer im Text unter den Kapiteltreffern; ein Klick
    // schliesst das Inhaltsverzeichnis und springt an die Fundstelle.
    if (q !== "" && zeige_volltext(inner, query, toc) > 0) anyVisible = true;
    else if (q === "") { const v = inner.querySelector(".toc_volltext"); if (v) v.remove(); }
    let empty = inner.querySelector(".toc_empty_state");
    if (!anyVisible) {
        if (!empty) {
            empty = document.createElement("div");
            empty.className = "toc_empty_state";
            empty.textContent = "Keine Treffer für „" + query.trim() + "“.";
            inner.appendChild(empty);
        } else {
            empty.textContent = "Keine Treffer für „" + query.trim() + "“.";
        }
    } else if (empty) {
        empty.remove();
    }
}
// Baut den mailto-Betreff des Kontakt-Links beim Oeffnen dynamisch: aktuelle
// Version (aus #header_version) + aktueller Abschnitt (aktive Seite), damit eine
// Rueckmeldung sofort Version und Fundstelle mitliefert. Faellt still auf den
// statischen href zurueck, falls das Element/die Seite (noch) nicht da ist.
function update_kontakt_mail() {
    const link = ge('kontakt_mail');
    if (!link) return;
    const version = (ge('header_version')?.textContent || '').trim();
    const page = getCurrentPage();
    const parts = ['[Interaktives Skript]'];
    if (version) parts.push(version);
    if (page && page.title) parts.push('Abschnitt ' + page.title);
    link.href = 'mailto:c.effertz@fh-aachen.de?subject=' + encodeURIComponent(parts.join(' – '));
}
export function kontakt() {
    update_kontakt_mail();
    if(window.scrollY >= 70) {
        show("kontakt");
    }
    else {
        toggle_visibility("kontakt");
    }
    window.scrollTo(0, 0);

}
// Sprungziele unter der klebenden Kopfleiste positionieren.
//
// Vorher: scrollIntoView({block:'center'}) im Klick-Handler plus hier blind
// 70 px abziehen. Das ging bei kleinen Zielen knapp auf und bei hohen Zielen
// gar nicht — eine Box, die hoeher ist als das Fenster, wird beim Zentrieren
// mit ihrem ANFANG aus dem Bild geschoben. Gemessen an 1.2.5
// "Kraeftezerlegung 2": die Oberkante landete 262 px OBERHALB der Kopfleiste,
// waehrend 1.2.4 auf derselben Seite 134 px darunter lag (Nutzermeldung
// 2026-08-31: "springt zu tief").
//
// Jetzt wird die Oberkante des Ziels bewusst dicht unter die Kopfleiste
// gesetzt, mit deren TATSAECHLICHER Hoehe statt der Konstanten 70 (der Kopf
// ist 64 px hoch und aendert sich mit der Textgroesse).
// ANKER_LUFT liegt in core.js: dasselbe Mass steuert das Einrasten (P27).
// Wie lange nach dem Sprung noch nachgefasst wird (s.u.). 2,5 s deckt das
// Nachladen der Bilder auch ueber eine langsame Leitung ab; abgebrochen wird
// ohnehin, sobald der Nutzer selbst etwas tut.
const ANKER_FENSTER = 2500;
let anker_laeuft = null;     // beendet den vorigen Sprung, wenn ein neuer kommt

// Eigene Bedienung, die das Einrasten (P27) nach einem Sprung wieder freigibt.
const EINGABE = ['wheel', 'touchstart', 'keydown', 'mousedown'];

export function scrollToAnchor(el) {
    if (!el) return;
    if (anker_laeuft) anker_laeuft();
    // Dieselbe Quelle wie die CSS-Variable --kopf-h (core.js::kopf_hoehe): der
    // Sprung hier und das Einrasten aus P27 muessen denselben Abstand meinen,
    // sonst springt ein Verweis an eine andere Stelle, als das Scrollen einrastet.
    const ziel = () => Math.max(0, el.getBoundingClientRect().top + window.scrollY - kopf_hoehe() - ANKER_LUFT);

    // Einrasten der Figuren (P27, scroll-snap proximity) fuer den Sprung
    // abschalten: liegt das Ziel bis ~400 px neben einer Figur, zog der Browser
    // den Sprung sonst auf die Figur (gemessen 2026-10-20 am Stichwort „Bahn":
    // angefordert 311, gelandet 493). Wieder an erst mit der naechsten EIGENEN
    // Bedienung — beim blossen Wiedereinschalten koennte der Browser sofort
    // nachrasten.
    const wurzel = document.documentElement;
    if (!wurzel.classList.contains('anker-sprung')) {
        wurzel.classList.add('anker-sprung');
        const snapAn = () => {
            wurzel.classList.remove('anker-sprung');
            EINGABE.forEach(t => window.removeEventListener(t, snapAn, true));
        };
        EINGABE.forEach(t => window.addEventListener(t, snapAn, true));
    }
    window.scrollTo(window.scrollX, ziel());
    // Gemerkt wird die ERREICHTE Position, nicht die gewuenschte: liegt das
    // Ziel nahe am Dokumentende, kappt der Browser den Sprung.
    let zuletzt = window.scrollY;
    let aus = false;

    // NACHFASSEN, weil sich das Layout nach dem Sprung noch aendert: die
    // Kapitelbilder tragen loading="lazy" (BACKLOG P22-1) und sind im Moment
    // des Sprungs 0 px hoch. Waechst ein Bild OBERHALB des Ziels, rutscht das
    // Ziel nach unten und der Sprung landet zu tief — gemessen an Abb. 1.12:
    // 375 px statt 12 px unter der Kopfleiste, weil die Bilder darueber
    // zusammen 1547 px nachwuchsen (Nutzermeldung 2026-08-31).
    const nachfassen = () => {
        if (aus) return;
        const neu = ziel();
        if (Math.abs(neu - zuletzt) < 2) return;   // steht schon richtig
        window.scrollTo(window.scrollX, neu);
        zuletzt = window.scrollY;
    };
    // Abbruch bei EIGENER Bedienung. Bewusst an den Eingabe-Ereignissen und
    // nicht an einer veraenderten Scroll-Position: das Nachwachsen der Bilder
    // verschiebt die Position selbst (Chrome verankert den Scroll), was als
    // "Nutzer scrollt" missgedeutet wuerde — genau daran scheiterte der erste
    // Anlauf.
    const EINGRIFF = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    let schluss = 0;
    const beenden = () => {
        if (aus) return;
        aus = true;
        document.removeEventListener('load', nachfassen, true);
        EINGRIFF.forEach(t => window.removeEventListener(t, beenden, true));
        clearTimeout(schluss);
        if (anker_laeuft === beenden) anker_laeuft = null;
    };
    // Jedes Bild meldet sich selbst, sobald es seine Hoehe hat — verlaesslicher
    // als ein fester Zeitpunkt (ein einzelnes setTimeout(400) traf Abb. 1.12
    // nicht, die Bilder darueber brauchten laenger). load steigt nicht auf,
    // deshalb in der Erfassungsphase am document.
    document.addEventListener('load', nachfassen, true);
    EINGRIFF.forEach(t => window.addEventListener(t, beenden, true));
    schluss = setTimeout(beenden, ANKER_FENSTER);
    anker_laeuft = beenden;

    requestAnimationFrame(() => { nachfassen(); requestAnimationFrame(nachfassen); });
    [120, 400, 900, 1600].forEach(ms => setTimeout(nachfassen, ms));
}

export function offsetAnchor() {
    if (!location.hash || location.hash.length < 2) return;
    let el = null;
    try { el = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { /* kaputter Hash */ }
    // Kein Ziel (z. B. ein Seiten-Hash wie #p-1-2-5, den pages.js verarbeitet)
    // -> nichts tun. Vorher wurde auch dann gescrollt, was den Seitenwechsel
    // um 70 px verschob.
    if (el) scrollToAnchor(el);
}

export function pause(button) {
    //let gc_id = button.parentElement.parentElement.id.replace("gc","");
    if(button.value == "Pause") {
        button.value = "Play";
    }

    else if(button.value == "Play") {
        button.value = "Pause";
    }

    else {
        alert("ERROR: Pause Button unexpected value");
        }
}