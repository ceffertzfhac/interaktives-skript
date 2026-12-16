// notizbuch.js — Notizbuch zum Textmarker (BACKLOG P13-N), Grundgerüst P13-N1,
// Einträge aus Markierungen P13-N2.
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
// Noch NICHT hier: Notizen (N3), Ordnen/Filtern/Bearbeiten (N4), Druck und
// Export (N5). Skalierbarkeit (Antwort N8): aufgebaut wird erst beim Öffnen,
// ohne Listener je Eintrag (data-action über main.js).

import { ge, show, hide } from './core.js';
import { getPages } from './pages.js';
import { toggle_body_scroll, toc } from './ui.js';
import { FARBEN } from './marker.js';
import { export_daten } from './marker_speicher.js';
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

// Einträge aus dem Markierungsstand, nur in den gewählten Farben (NA3).
function eintraege() {
    const d = export_daten();
    const liste = [];
    d.global.forEach(g => liste.push({ art: "global", farbe: g.farbe, text: g.text, seite: null, id: g.id }));
    d.lokal.forEach(e => liste.push({ art: "wort", farbe: e.farbe, text: e.text, vor: e.vor, nach: e.nach,
                                      seite: e.seite, id: e.id, verwaist: !!e.verwaist }));
    d.formeln.forEach(e => liste.push({ art: "formel", farbe: e.farbe, text: e.tex, zeile: e.zeile, seite: e.seite, id: e.id, verwaist: !!e.verwaist }));
    return farbwahl ? liste.filter(e => farbwahl.has(e.farbe)) : liste;
}

const farbname = id => (FARBEN.find(f => f.id === id) || {}).name || id;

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

function setze_inline(platz, tex) {
    const mj = window.MathJax;
    if (!(mj && mj.tex2svgPromise && mj.startup && mj.startup.promise)) return;
    const schluessel = "inline\0" + tex;
    const fertig = formel_cache.has(schluessel)
        ? Promise.resolve(formel_cache.get(schluessel))
        : mj.startup.promise.then(() => mj.tex2svgPromise(tex, { display: false }))
            .then(k => { const gut = k && !k.querySelector('[data-mml-node="merror"]') ? k : null; formel_cache.set(schluessel, gut); return gut; })
            .catch(() => { formel_cache.set(schluessel, null); return null; });
    fertig.then(k => {
        if (!k || !platz.isConnected) return;
        platz.textContent = "";
        platz.appendChild(k.cloneNode(true));
    });
}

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

function eintrag_el(e) {
    const li = document.createElement("li");
    li.className = "nb_eintrag";
    li.dataset.farbe = e.farbe;
    li.dataset.id = e.id;
    // Verwaiste Einträge haben keine Stelle: kein Sprung, also kein Knopf.
    const k = document.createElement(e.verwaist ? "div" : "button");
    k.className = "nb_knopf";
    if (!e.verwaist) {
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
        (e.verwaist ? " · im Text nicht mehr gefunden" : "");
    k.appendChild(info);
    li.appendChild(k);
    if (e.art === "formel") setze_formel(zitat, e.text, e.zeile);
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
            : farbwahl
                ? "Keine Markierung in den Farben, die ins Notizbuch gehen (Einstellungen, Abschnitt Notizbuch)."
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
        b.setAttribute("aria-label", f.name);
        b.dataset.tip = f.name;
        b.textContent = f.kurz;
        wahl.appendChild(b);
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
}
