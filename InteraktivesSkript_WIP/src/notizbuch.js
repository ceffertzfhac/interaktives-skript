// notizbuch.js — Notizbuch zum Textmarker (BACKLOG P13-N), Grundgerüst P13-N1,
// Einträge aus Markierungen P13-N2, Notizen P13-N3.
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
// Ein Eintrag (Antwort N3): Zitat auf der Markerfarbe (NE1) — eine Formelzeile
// wie im Skript gesetzt —, auf Wunsch der Satz um die Markierung grau (NE2,
// Schalter, Voreinstellung an; der Satz kommt aus dem Index der Volltextsuche,
// suche.js::satz_um, sonst aus dem gespeicherten Kontext), darunter Farbe und
// Ort. Tippen springt zur Stelle, unten links führt „Zurück zum Notizbuch“
// an denselben Eintrag (NS1/NS2, notizbuch_sprung.js).
//
// Schalter im Einstellungs-Popover, Abschnitt „Notizbuch“: „Ins Notizbuch:
// alle Farben / ausgewählte Farben“ (NA3, Voreinstellung alle) und „Satz um
// die Markierung“ (NE2). Beide in localStorage.
//
// FORMELZEILEN SETZEN: MathJax.tex2svgPromise auf die eine Zeile, ohne
// \label/\tag und außerhalb nummerierter Umgebungen (align-Zeilen in
// aligned). Ohne Nummer ruft MathJax tagformat.number() nicht auf, also
// bleiben eq_run_index und die Gleichungsnummern des Skripts unberührt — der
// Grund, warum die Zeile nicht einfach noch einmal als Gleichung gesetzt
// wird. Es ist kein typesetPromise() auf das Dokument (Regel in
// src/CLAUDE.md), sondern eine Umwandlung eines Strings in einen losen
// Knoten. Ohne MathJax oder bei einem Satzfehler bleibt der TeX-Quelltext.
//
// NOTIZEN (P13-N3, Antwort N2): unter jedem Eintrag „+ Notiz“ (NF1); eine
// Notiz steht darunter und öffnet beim Tippen ihr Textfeld (notiz.js, Text
// und Formeln $…$). Freie Notizen (NF3) über „Neue Notiz“, als eigene Gruppe
// ganz oben (Antwort N5). Ein Eintrag mit Notiz erscheint auch, wenn seine
// Farbe nicht ins Notizbuch geht (NA3) — die Notiz ist eigener Inhalt und
// soll nicht still verschwinden; ist seine Markierung entfernt, steht das
// gespeicherte Zitat mit Hinweis (NK1). Die Suche findet auch Notiztext.
//
// FARBNAMEN UND TAGS (P13-N7): statt „Gelb“ steht der eigene Name der Farbe
// (marker.js::farbname), die Suche findet ihn. Oben links stehen alle Tags
// der Notizen als Knöpfe; Tippen filtert auf „#tag“ (genau dieses Tag, nicht
// Wörter, die damit beginnen), noch einmal Tippen hebt den Filter auf.
//
// Karten am Rand: notiz_rand.js (N3b). Noch NICHT hier: Randnotizen (N3c),
// Ordnen/Filtern/Löschen mit Rückfrage (N4), Druck und Export (N5). Skalierbarkeit (Antwort N8): aufgebaut wird erst beim Öffnen,
// ohne Listener je Eintrag (data-action über main.js).

import { ge, show, hide } from './core.js';
import { getPages } from './pages.js';
import { toggle_body_scroll, toc } from './ui.js';
import { FARBEN, farbname } from './marker.js';
import { export_daten, alle_notizen, setze_notiz, neue_notiz_id } from './marker_speicher.js';
import { notiz_text_el, bearbeite, setze_tex, tags_von } from './notiz.js';
import { satz_um } from './suche.js';
import { springe_zu, suche_nach, zeige_rueckweg, verstecke_rueckweg, rueckweg } from './notizbuch_sprung.js';

const ANIM_MS = 300;            // wie TOC_ANIM_MS in ui.js
const FORMEL = "￼";        // Platzhalter einer Inline-Formel (marker_speicher.js)
const FARBEN_KEY = "skript_notizbuch_farben";   // "alle" oder JSON-Liste der Farb-Ids
const SATZ_KEY = "skript_notizbuch_satz";       // "an" (Voreinstellung) / "aus"
let schliess_timer = null;
let farbwahl = null;            // null = alle Farben, sonst Set der Farb-Ids
let satz_zeigen = true;

export function notizbuch_offen() {
    const c = ge("notizbuch_container");
    return !!c && !c.classList.contains("hidden") && !c.classList.contains("toc_hiding");
}

let aktuelle = new Map();       // Id → Eintrag der zuletzt gebauten Ansicht

// Einträge aus dem Markierungsstand, nur in den gewählten Farben (NA3) — außer
// sie tragen eine Notiz; dazu Notizen entfernter Markierungen (NK1) und freie
// Notizen (NF3).
function eintraege() {
    const d = export_daten();
    const notizen = alle_notizen();
    const an = new Map(notizen.filter(n => n.art === "markierung").map(n => [n.bezug, n]));
    const liste = [];
    d.global.forEach(g => liste.push({ art: "global", farbe: g.farbe, text: g.text, seite: null, id: g.id }));
    d.lokal.forEach(e => liste.push({ art: "wort", farbe: e.farbe, text: e.text, vor: e.vor, nach: e.nach,
                                      seite: e.seite, id: e.id, verwaist: !!e.verwaist }));
    d.formeln.forEach(e => liste.push({ art: "formel", farbe: e.farbe, text: e.tex, zeile: e.zeile, seite: e.seite, id: e.id, verwaist: !!e.verwaist }));
    liste.forEach(e => { e.notiz = an.get(e.id) || null; an.delete(e.id); });
    an.forEach(n => {
        const z = n.zitat || { art: "wort", farbe: "gelb", text: "", seite: null };
        liste.push({ art: z.art, farbe: z.farbe, text: z.text, vor: z.vor, zeile: z.zeile,
                     seite: z.art === "global" ? null : z.seite, id: n.id, entfernt: true, notiz: n });
    });
    notizen.filter(n => n.art === "frei").forEach(n =>
        liste.push({ art: "frei", farbe: "", text: "", seite: undefined, id: n.id, notiz: n }));
    return farbwahl ? liste.filter(e => e.notiz || farbwahl.has(e.farbe)) : liste;
}

// Momentaufnahme des Zitats für eine Notiz (NK1).
function zitat_von(e) {
    const z = { art: e.art, farbe: e.farbe, text: e.text, seite: e.seite };
    if (e.art === "formel") z.zeile = e.zeile;
    if (e.art === "wort") z.vor = e.vor;
    return z;
}


// ── Formelzeile als TeX für sich ────────────────────────────────────────────
// Teilt an \\ der obersten Ebene (nicht in {…} oder inneren Umgebungen wie
// aligned, cases, Matrizen); ein optionaler Zeilenabstand [..] fällt weg.
function zeilen_der_umgebung(s) {
    const teile = [];
    let tiefe = 0, umg = 0, a = 0;
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (c === "\\") {
            if (s.startsWith("\\begin{", i)) umg++;
            else if (s.startsWith("\\end{", i)) umg--;
            else if (s[i + 1] === "\\" && !tiefe && !umg) { teile.push(s.slice(a, i)); a = i + 2; i++; continue; }
            i++;                          // maskiertes Zeichen überspringen (\{ \\ …)
            continue;
        }
        if (c === "{") tiefe++;
        else if (c === "}") tiefe--;
    }
    teile.push(s.slice(a));
    return teile.map(t => t.replace(/^\s*\[[^\]]*\]/, "")).filter(t => t.trim());
}

const UMGEBUNG = /^\\begin\{(align|alignat|flalign|gather|eqnarray|multline)(\*?)\}(\{[^{}]*\})?([\s\S]*)\\end\{\1\2\}$/;
const EQUATION = /^\\begin\{equation\*?\}([\s\S]*)\\end\{equation\*?\}$/;

export function formel_zeile(tex, zeile) {
    const t = tex.replace(/\\label\{[^{}]*\}/g, "").replace(/\\tag\*?\{[^{}]*\}/g, "")
                 .replace(/\\(?:nonumber|notag)\b/g, "").trim();
    let m = t.match(UMGEBUNG);
    if (m) {
        const z = zeilen_der_umgebung(m[4])[zeile];
        if (z === undefined) return t.replace(/^\\begin\{(\w+)\*?\}/, "\\begin{$1*}").replace(/\\end\{(\w+)\*?\}$/, "\\end{$1*}");
        if (m[1] === "gather" || m[1] === "multline") return z;
        if (m[1] === "alignat") return "\\begin{alignedat}" + (m[3] || "{1}") + z + "\\end{alignedat}";
        return "\\begin{aligned}" + z + "\\end{aligned}";
    }
    m = t.match(EQUATION);
    return m ? m[1] : t;
}

const formel_cache = new Map();   // "tex\0zeile" → gesetzter Knoten (Vorlage zum Klonen)

function setze_formel(platz, tex, zeile) {
    const mj = window.MathJax;
    if (!(mj && mj.tex2svgPromise && mj.startup && mj.startup.promise)) return Promise.resolve();
    const schluessel = tex + "\0" + zeile;
    const fertig = formel_cache.has(schluessel)
        ? Promise.resolve(formel_cache.get(schluessel))
        : mj.startup.promise.then(() => mj.tex2svgPromise(formel_zeile(tex, zeile), { display: true }))
            .then(knoten => {
                const gut = knoten && !knoten.querySelector('[data-mml-node="merror"]') ? knoten : null;
                formel_cache.set(schluessel, gut);
                return gut;
            })
            .catch(() => { formel_cache.set(schluessel, null); return null; });
    return fertig.then(knoten => {
        if (!knoten || !platz.isConnected) return;
        platz.textContent = "";
        platz.appendChild(knoten.cloneNode(true));
        platz.classList.add("nb_formel_gesetzt");
    });
}

// ── Ein Eintrag ─────────────────────────────────────────────────────────────
// Text mit Platzhaltern in ein Element: Textstücke und Inline-Formeln, diese
// erst als TeX, dann (async) gesetzt — tex2svgPromise ohne display, ohne Nummer.
function mit_formeln(el, s, tex) {
    s.split(FORMEL).forEach((stueck, k, alle) => {
        if (stueck) el.append(stueck);
        if (k === alle.length - 1) return;
        const f = document.createElement("span");
        f.className = "nb_inline";
        const t = tex && tex[k];
        f.textContent = t ? "\\(" + t + "\\)" : "[Formel]";
        el.appendChild(f);
        if (t) setze_inline(f, t);
    });
    return el;
}

function setze_inline(platz, tex) { setze_tex(platz, tex, false); }

// Gespeicherter Kontext als Rückfall, an Wortgrenzen gekürzt (die 32 Zeichen
// beginnen sonst mitten im Wort).
function rueckfall(e) {
    const v = e.vor || "", n = e.nach || "";
    const vs = v.indexOf(" ");
    const ns = n.lastIndexOf(" ");
    return { vor: "… " + (vs >= 0 ? v.slice(vs + 1) : v).trimStart(), kern: e.text,
             nach: (ns > 0 ? n.slice(0, ns) : n).trimEnd() + " …", vorTex: [], kernTex: [], nachTex: [] };
}

function zitat_el(e) {
    if (e.art === "formel") {
        const z = document.createElement("span");
        z.className = "nb_zitat nb_formel";
        z.textContent = e.text.length > 140 ? e.text.slice(0, 137) + " …" : e.text;
        return z;
    }
    const z = document.createElement("span");
    z.className = "nb_zitat";
    if (e.art !== "wort") {
        z.textContent = "„" + e.text + "“";
        return z;
    }
    // Der Satz aus dem Index liefert auch das TeX der Inline-Formeln — für
    // das Wort allein ebenso wie für den Satz (NE2).
    const satz = satz_um(e.seite, e.text, e.vor, e.nach);
    if (!satz_zeigen) {
        z.append("„");
        mit_formeln(z, e.text, satz && satz.kernTex);
        z.append("“");
        return z;
    }
    const st = satz || rueckfall(e);
    mit_formeln(z, st.kern, st.kernTex);
    const s = document.createElement("span");
    s.className = "nb_satz";
    s.append("„");
    mit_formeln(s, st.vor, st.vorTex);
    s.appendChild(z);
    mit_formeln(s, st.nach, st.nachTex);
    s.append("“");
    return s;
}

// Notiz eines Eintrags bzw. „+ Notiz“ (NF1) in `platz`.
function zeige_notiz(platz, e) {
    platz.textContent = "";
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.action = "notiz_bearbeiten";
    b.dataset.id = e.id;
    if (e.notiz) {
        b.className = "nb_notiz";
        b.setAttribute("aria-label", "Notiz bearbeiten: " + e.notiz.text);
        b.appendChild(notiz_text_el(e.notiz.text));
    } else {
        b.className = "nb_notiz_neu";
        b.textContent = "+ Notiz";
        b.setAttribute("aria-label", "Notiz zu dieser Markierung schreiben");
    }
    platz.appendChild(b);
}

function eintrag_el(e) {
    const li = document.createElement("li");
    li.className = "nb_eintrag";
    li.dataset.farbe = e.farbe;
    li.dataset.id = e.id;
    if (e.art === "frei") {
        li.classList.add("nb_frei");
        const platz = document.createElement("div");
        platz.className = "nb_notiz_platz";
        li.appendChild(platz);
        zeige_notiz(platz, e);
        return li;
    }
    // Verwaiste und entfernte Einträge haben keine Stelle: kein Sprung, also kein Knopf.
    const ohne_stelle = e.verwaist || e.entfernt;
    const k = document.createElement(ohne_stelle ? "div" : "button");
    k.className = "nb_knopf";
    if (!ohne_stelle) {
        k.type = "button";
        k.dataset.action = "notizbuch_eintrag";
        k.dataset.id = e.id;
        k.dataset.art = e.art;
        if (e.seite) k.dataset.seite = e.seite;
        if (e.art === "global") k.dataset.text = e.text;
    }
    const zitat = zitat_el(e);
    k.appendChild(zitat);
    const info = document.createElement("span");
    info.className = "nb_info";
    info.textContent = farbname(e.farbe) +
        (e.art === "global" ? " · im ganzen Skript · Fundstellen suchen" : "") +
        (e.art === "formel" ? " · Formel, Zeile " + (e.zeile + 1) : "") +
        (e.verwaist ? " · im Text nicht mehr gefunden" : "") +
        (e.entfernt ? " · Markierung entfernt, die Notiz bleibt" : "");
    k.appendChild(info);
    li.appendChild(k);
    if (e.art === "formel") setze_formel(zitat, e.text, e.zeile);
    const platz = document.createElement("div");
    platz.className = "nb_notiz_platz";
    li.appendChild(platz);
    zeige_notiz(platz, e);
    return li;
}

const NUR_TAG = /^#[\p{L}\p{N}_-]+$/u;
function enthaelt(e, f) {
    if (NUR_TAG.test(f)) return !!e.notiz && tags_von(e.notiz.text).includes(f.slice(1));
    return e.text.toLowerCase().includes(f) || (!!e.notiz && e.notiz.text.toLowerCase().includes(f))
        || (!!e.farbe && farbname(e.farbe).toLowerCase().includes(f));
}

// Tag-Knöpfe aller Notizen (mit Anzahl) in die Leiste oben.
function zeige_tags() {
    const leiste = document.querySelector("#notizbuch_content .nb_leiste");
    if (!leiste) return;
    let box = leiste.querySelector(".nb_tags");
    if (!box) {
        box = document.createElement("div");
        box.className = "nb_tags";
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", "Nach Tag filtern");
        leiste.prepend(box);
    }
    box.textContent = "";
    const zahl = new Map();
    aktuelle.forEach(e => { if (e.notiz) tags_von(e.notiz.text).forEach(t => zahl.set(t, (zahl.get(t) || 0) + 1)); });
    const suche = ge("notizbuch_suche");
    const aktiv = suche ? suche.value.trim().toLowerCase() : "";
    Array.from(zahl.keys()).sort((a, b) => a.localeCompare(b, "de")).forEach(t => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "nb_tag nb_tag_knopf";
        b.dataset.action = "notiz_tag";
        b.dataset.arg = t;
        b.setAttribute("aria-pressed", aktiv === "#" + t ? "true" : "false");
        b.textContent = "#" + t;
        const n = document.createElement("span");
        n.className = "nb_tag_zahl";
        n.textContent = zahl.get(t);
        b.appendChild(n);
        box.appendChild(b);
    });
}

function neue_notiz_knopf() {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "nb_neu";
    b.dataset.action = "notiz_frei";
    b.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>';
    b.append("Neue Notiz");
    b.setAttribute("aria-label", "Neue freie Notiz ohne Ort");
    return b;
}

function gruppe_el(k, titel) {
    const g = document.createElement("section");
    g.className = "nb_gruppe";
    g.dataset.gruppe = k;
    const h = document.createElement("h3");
    h.className = "nb_ort";
    h.textContent = titel;
    const ul = document.createElement("ul");
    ul.className = "nb_liste";
    g.append(h, ul);
    return g;
}

function zeige_anzahl(gezeigt, alle, gefiltert) {
    const anzahl = ge("notizbuch_anzahl");
    if (anzahl) anzahl.textContent = gefiltert ? gezeigt + " von " + alle : alle + (alle === 1 ? " Eintrag" : " Einträge");
}

function baue(filter) {
    const ziel = ge("notizbuch_content");
    if (!ziel) return;
    ziel.textContent = "";
    const inner = document.createElement("div");
    inner.className = "nb_inner";
    ziel.appendChild(inner);
    const leiste = document.createElement("div");
    leiste.className = "nb_leiste";
    leiste.appendChild(neue_notiz_knopf());
    inner.appendChild(leiste);
    const alle = eintraege();
    aktuelle = new Map(alle.map(e => [e.id, e]));
    zeige_tags();
    const f = (filter || "").trim().toLowerCase();
    const liste = f ? alle.filter(e => enthaelt(e, f)) : alle;
    zeige_anzahl(liste.length, alle.length, !!f);
    if (!liste.length) {
        const leer = document.createElement("p");
        leer.className = "nb_leer";
        leer.textContent = alle.length
            ? "Kein Eintrag enthält „" + filter.trim() + "“."
            : farbwahl
                ? "Keine Markierung in den Farben, die ins Notizbuch gehen (Einstellungen, Abschnitt Notizbuch)."
                : "Noch keine Einträge. Was im Markiermodus markiert wird, erscheint hier, nach Abschnitt geordnet; eigene Notizen ohne Ort über „Neue Notiz“.";
        inner.appendChild(leer);
        return;
    }
    // Ordnung nach Ort: freie Notizen zuerst (Antwort N5), dann global,
    // dann Seitenregister-Reihenfolge, innerhalb einer Seite in der
    // Reihenfolge des Entstehens (Id).
    const seiten = getPages();
    const rang = new Map(seiten.map((p, i) => [p.id, i]));
    const gruppen = new Map();
    liste.forEach(e => {
        const k = gruppen_schluessel(e);
        if (!gruppen.has(k)) gruppen.set(k, []);
        gruppen.get(k).push(e);
    });
    const platz = k => k === FREI ? -2 : k === "" ? -1 : rang.has(k) ? rang.get(k) : 1e9;
    Array.from(gruppen.keys()).sort((a, b) => platz(a) - platz(b)).forEach(k => {
        const seite = seiten.find(p => p.id === k);
        const g = gruppe_el(k, k === FREI ? "Freie Notizen" : k === "" ? "Im ganzen Skript" : seite ? seite.title : k);
        const ul = g.querySelector(".nb_liste");
        // Ids beginnen mit einem Buchstaben je Art (m Wort, f Formel, n Notiz), dann der Zeit
        gruppen.get(k).sort((a, b) => (a.id.slice(1) < b.id.slice(1) ? -1 : 1)).forEach(e => ul.appendChild(eintrag_el(e)));
        inner.appendChild(g);
    });
}

const FREI = "frei:";           // Gruppenschlüssel der freien Notizen (keine Seiten-Id)
function gruppen_schluessel(e) { return e.art === "frei" ? FREI : e.seite === null ? "" : e.seite; }

// ── Notizen bearbeiten (NF1, NF3) ───────────────────────────────────────────
let speichert = false;          // eigene Änderung: markerstand nicht neu bauen

function li_von(id) {
    return document.querySelector('#notizbuch_content .nb_eintrag[data-id="' + CSS.escape(id) + '"]');
}

function bearbeite_eintrag(e) {
    const li = li_von(e.id);
    const platz = li && li.querySelector(".nb_notiz_platz");
    if (!platz) return;
    bearbeite(platz, e.notiz ? e.notiz.text : "", (text, grund) => {
        const n = e.notiz
            ? { ...e.notiz, text }
            : e.art === "frei"
                ? { id: e.id, art: "frei", text }
                : { id: neue_notiz_id(), art: "markierung", bezug: e.id, zitat: zitat_von(e), text };
        speichert = true;
        try { setze_notiz(n); } finally { speichert = false; }
        const leer = !text.trim();
        if (leer && (e.art === "frei" || e.entfernt)) {
            // Ohne Notiz bleibt von einem freien oder entfernten Eintrag nichts.
            const g = li.closest(".nb_gruppe");
            li.remove();
            aktuelle.delete(e.id);
            if (g && !g.querySelector(".nb_eintrag")) g.remove();
            zeige_anzahl(aktuelle.size, aktuelle.size, false);
            if (grund !== "blur") { const b = document.querySelector('#notizbuch_content .nb_neu'); if (b) b.focus({ preventScroll: true }); }
            return;
        }
        e.notiz = leer ? null : { ...n, text: text.replace(/\s+$/, "") };
        zeige_notiz(platz, e);
        zeige_tags();
        if (grund !== "blur") { const b = platz.querySelector("button"); if (b) b.focus({ preventScroll: true }); }
    });
}

// NF3: neue freie Notiz oben in ihrer Gruppe, gleich im Textfeld.
function neue_freie_notiz() {
    const suche = ge("notizbuch_suche");
    if (suche && suche.value) { suche.value = ""; baue(""); }
    const inner = document.querySelector("#notizbuch_content .nb_inner");
    if (!inner) return;
    const leer = inner.querySelector(".nb_leer");
    if (leer) leer.remove();
    let g = inner.querySelector('.nb_gruppe[data-gruppe="' + FREI + '"]');
    if (!g) {
        g = gruppe_el(FREI, "Freie Notizen");
        inner.querySelector(".nb_leiste").after(g);
    }
    const e = { art: "frei", farbe: "", text: "", id: neue_notiz_id(), notiz: null };
    aktuelle.set(e.id, e);
    g.querySelector(".nb_liste").appendChild(eintrag_el(e));
    zeige_anzahl(aktuelle.size, aktuelle.size, false);
    bearbeite_eintrag(e);
}

// Rückgängig, Import, Löschen ersetzen den ganzen Stand: Ansicht neu bauen.
function bei_stand(ev) {
    if (ev.detail && ev.detail.quelle === "namen") beschrifte_farbwahl();
    if (speichert || !notizbuch_offen() || !ev.detail || !["stand", "namen"].includes(ev.detail.quelle)) return;
    const suche = ge("notizbuch_suche");
    baue(suche ? suche.value : "");
}

// ── Öffnen, Schließen ───────────────────────────────────────────────────────
function oeffne(filter) {
    const c = ge("notizbuch_container");
    if (!c) return;
    clearTimeout(schliess_timer);
    c.classList.remove("toc_hiding");
    const suche = ge("notizbuch_suche");
    if (suche) suche.value = filter;
    baue(filter);
    show("notizbuch_container");
    document.body.classList.add("notizbuch-open");
    toggle_body_scroll();
}

// data-action="notizbuch" (Kopfleisten-Taste und ✕): öffnen/schließen.
export function toggle_notizbuch() {
    const c = ge("notizbuch_container");
    if (!c) return;
    if (c.classList.contains("hidden")) {
        verstecke_rueckweg();
        oeffne("");
        const suche = ge("notizbuch_suche");
        if (suche) suche.focus({ preventScroll: true });
    } else schliesse_notizbuch();
}

export function schliesse_notizbuch(fokus = true) {
    const c = ge("notizbuch_container");
    if (!c || c.classList.contains("hidden") || c.classList.contains("toc_hiding")) return;
    c.classList.add("toc_hiding");
    document.body.classList.remove("notizbuch-open");
    toggle_body_scroll();
    schliess_timer = setTimeout(() => {
        hide("notizbuch_container");
        c.classList.remove("toc_hiding");
    }, ANIM_MS);
    if (!fokus) return;
    const t = document.querySelector('.icon_button[data-action="notizbuch"]');
    if (t) t.focus({ preventScroll: true });
}

// NS2: zurück an denselben Eintrag, mit derselben Suche.
function zurueck() {
    const w = rueckweg();
    if (!w) return;
    if (!ge("toc_container").classList.contains("hidden")) toc();   // Suche einer globalen Markierung
    oeffne(w.filter);
    const li = document.querySelector('#notizbuch_content .nb_eintrag[data-id="' + CSS.escape(w.id) + '"]');
    if (!li) return;
    li.scrollIntoView({ block: "center" });
    const k = li.querySelector(".nb_knopf");
    if (k && k.focus) k.focus({ preventScroll: true });
    li.classList.remove("nb-zurueck");
    void li.offsetWidth;
    li.classList.add("nb-zurueck");
}

// ── Einstellungen (NA3, NE2) ────────────────────────────────────────────────
function speichere_einstellungen() {
    try {
        localStorage.setItem(FARBEN_KEY, farbwahl ? JSON.stringify(Array.from(farbwahl)) : "alle");
        localStorage.setItem(SATZ_KEY, satz_zeigen ? "an" : "aus");
    } catch (_) {}
}

function zeige_einstellungen() {
    const druecke = (el, an) => { el.setAttribute("aria-pressed", an ? "true" : "false"); el.classList.toggle("active", an); };
    document.querySelectorAll('[data-action="notizbuch_farben"]').forEach(el =>
        druecke(el, (el.dataset.arg === "auswahl") === !!farbwahl));
    document.querySelectorAll('[data-action="notizbuch_satz"]').forEach(el =>
        druecke(el, (el.dataset.arg === "an") === satz_zeigen));
    const wahl = ge("nb_farbwahl");
    if (wahl) {
        wahl.hidden = !farbwahl;
        wahl.querySelectorAll('[data-action="notizbuch_farbe"]').forEach(el =>
            el.setAttribute("aria-pressed", farbwahl && farbwahl.has(el.dataset.arg) ? "true" : "false"));
    }
}

function baue_farbwahl() {
    const wahl = ge("nb_farbwahl");
    if (!wahl || wahl.childElementCount) return;
    FARBEN.forEach(f => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "marker_farbe";
        b.dataset.action = "notizbuch_farbe";
        b.dataset.arg = f.id;
        b.textContent = f.kurz;
        wahl.appendChild(b);
    });
    beschrifte_farbwahl();
}

function beschrifte_farbwahl() {
    document.querySelectorAll('#nb_farbwahl [data-action="notizbuch_farbe"]').forEach(b => {
        const f = FARBEN.find(x => x.id === b.dataset.arg);
        const n = farbname(f.id);
        b.setAttribute("aria-label", n === f.name ? f.name : f.name + " („" + n + "“)");
        b.dataset.tip = n;
        if (n !== f.name) b.dataset.tipDesc = f.name; else delete b.dataset.tipDesc;
    });
}

// data-action="notizbuch_*" außer "notizbuch" (main.js)
export function notizbuch_aktion(el) {
    switch (el.dataset.action) {
        case "notizbuch_eintrag": {
            const suche = ge("notizbuch_suche");
            zeige_rueckweg(el.dataset.id, suche ? suche.value : "");
            schliesse_notizbuch(false);
            if (el.dataset.art === "global") suche_nach(el.dataset.text);
            else springe_zu(el.dataset.id, el.dataset.seite);
            break;
        }
        case "notizbuch_zurueck": zurueck(); break;
        case "notiz_bearbeiten": { const e = aktuelle.get(el.dataset.id); if (e) bearbeite_eintrag(e); break; }
        case "notiz_frei": neue_freie_notiz(); break;
        case "notiz_tag": {
            const suche = ge("notizbuch_suche");
            const t = "#" + el.dataset.arg;
            const neu = suche && suche.value.trim().toLowerCase() === t ? "" : t;
            if (suche) suche.value = neu;
            baue(neu);
            const k = document.querySelector('#notizbuch_content .nb_tag_knopf[data-arg="' + CSS.escape(el.dataset.arg) + '"]');
            if (k) k.focus({ preventScroll: true });
            break;
        }
        case "notizbuch_zurueck_weg": rueckweg(); break;
        case "notizbuch_farben":
            // „ausgewählte“: zuerst alle sechs an, man nimmt weg, was nicht hinein soll
            farbwahl = el.dataset.arg === "auswahl" ? (farbwahl || new Set(FARBEN.map(f => f.id))) : null;
            speichere_einstellungen(); zeige_einstellungen(); break;
        case "notizbuch_farbe":
            if (!farbwahl) break;
            if (farbwahl.has(el.dataset.arg)) farbwahl.delete(el.dataset.arg);
            else farbwahl.add(el.dataset.arg);
            speichere_einstellungen(); zeige_einstellungen(); break;
        case "notizbuch_satz":
            satz_zeigen = el.dataset.arg === "an";
            speichere_einstellungen(); zeige_einstellungen(); break;
    }
}

function lade_einstellungen() {
    try {
        const f = localStorage.getItem(FARBEN_KEY);
        if (f && f !== "alle") {
            const ids = JSON.parse(f).filter(id => FARBEN.some(x => x.id === id));
            farbwahl = new Set(ids);
        }
        satz_zeigen = localStorage.getItem(SATZ_KEY) !== "aus";
    } catch (_) { farbwahl = null; satz_zeigen = true; }
}

export function init_notizbuch() {
    lade_einstellungen();
    baue_farbwahl();
    zeige_einstellungen();
    const suche = ge("notizbuch_suche");
    if (suche) suche.addEventListener("input", () => baue(suche.value));
    document.addEventListener("markerstand", bei_stand);
}
