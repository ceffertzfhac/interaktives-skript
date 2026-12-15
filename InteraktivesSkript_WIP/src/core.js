// core.js — zentrale Helfer, globaler State, Skript-Steuerung (statisch vs.
// interaktiv), Highlight-Boxen, Safari-Workaround, Bruchdarstellung, Darkmode,
// Breiten-Modus, Reset sowie update_all (dispatcht via window.updateN -- siehe
// figures/*).

// #content-Breite je Modus (wie zuvor in splitter.js erprobt); #container
// laeuft mit CONTAINER_SLACK mit, damit #content (margin:auto) nicht ueber
// einen schmaleren Elternrahmen hinaus zentriert werden muss.
const CONTENT_WIDTHS = { schmal: 1000, normal: 1280, breit: 1800 };
const CONTAINER_SLACK = 50;
// Lesespalten-Deckel: bei schmal/normal begrenzt ohnehin das Grid (Rail 220px +
// Marginalie 210px + Gaps/Padding) die Breite staerker als dieser Wert: er
// greift wirksam erst bei breit.
const PAPER_MAX_WIDTHS = { schmal: "710px", normal: "845px", breit: "1175px" };
const WIDTH_STORAGE_KEY = "skript_width_mode";
const PALETTE_STORAGE_KEY = "skript_palette";
const PALETTES = ["normal", "deuter", "tritan"];

export let interaktiv = true; //statisches oder interaktives Skript
export let darkmode_on = false;
export const linspace = 100;
export const speed_factor = 1;

// Darkmode-Signal an der Wurzel (rein additiv): der Darkmode toggelt weiterhin
// den <link disabled>, aber <html data-darkmode="0|1"> erlaubt den CVD-Paletten
// (aspekt_paletten.css) einen Hell/Dunkel-Zweig. Initial "0"; toggle_darkmode
// hält es synchron. Module sind defer -> document steh bereit.
document.documentElement.dataset.darkmode = "0";

const TEXT_LEVEL_MIN = 1;
const TEXT_LEVEL_MAX = 5;
const DEFAULT_TEXT_LEVEL = 2;
const TEXT_LEVEL_STORAGE_KEY = "skript_text_level";

let text_level = DEFAULT_TEXT_LEVEL;
let paper_base_font_size = null;
let paper_base_line_height = null;

export function ge(element_id) {
    return document.getElementById(element_id);
}

export function show(element_id) {
    ge(element_id).classList.remove("hidden");
}
export function hide(element_id) {
    ge(element_id).classList.add("hidden");
}
export function toggle_visibility(element_id) {
    if(ge(element_id).classList.contains("hidden")) {
        show(element_id);
    }
    else {
        hide(element_id);
    }
}

//foo -> Foo (aus generate_highlight_boxes herausgeloest, Modul-Scope)
function capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}

// Box-Typ -> Piktogramm. EINE Quelle fuer beide Verbraucher: die Boxen selbst
// (generate_highlight_boxes, unten) und die Schiene "Auf dieser Seite"
// (shell.js::landmarksFor, BACKLOG P24). Vorher stand die Liste nur lokal in
// der Funktion; ein zweiter Verbraucher haette sie abgeschrieben und waere
// beim naechsten neuen Boxtyp auseinandergelaufen (P18: Mengen an genau einer
// Stelle). Die Reihenfolge ist die Reihenfolge der Icon-Vergabe im Markup.
//
// MASSGEBLICH IST E1 im physik-design-system, nicht mehr v0.13: ein Piktogramm
// bedeutet EINE Sache, ueber alle fuenf Artefakte hinweg. Wer hier etwas
// aendert, aendert es fuer vier Dokumente -- die SVG-Bibliothek in assets/ ist
// nach E3 die Quelle, aus der auch die PDFs der LaTeX-Seite erzeugt werden.
//
// Zwei Zuordnungen sind am 2026-09-03 nachgezogen worden:
//   beispiel        pen -> lupe      Der Stift bedeutet "schreiben" und las
//                                    sich nicht als "hier zeigen wir es an
//                                    einem Fall"; er trug ausserdem
//                                    artefaktuebergreifend vier Dinge. Die
//                                    Lupe trifft die Geste. Entschieden im
//                                    Skript-Lauf nach optischer Pruefung des
//                                    gesetzten Skripts, hier nur uebernommen.
//   zusammenfassung noteblock -> reading
//                                    Das Ringbuch war ein Notbehelf, keine
//                                    Entscheidung (s. u.); es gehoert nach E1
//                                    exklusiv "Aufgabe/Uebung". Die lesende
//                                    Person trifft "rekapitulieren" genau.
//
// Die Lupe bedeutet damit ZWEI Dinge: "Beispiel" hier und "Gesucht" in den
// Musterloesungen. Das ist eine bewusste, in E1 begruendete Ausnahme und KEIN
// Fehler: die beiden Typen stehen nie im selben Dokument (die Musterloesungen
// haben keine Beispiel-Kaesten, dieses Skript keine Gesucht-Kaesten), innerhalb
// jedes Dokuments bleibt die Zuordnung also eindeutig.
//
// pen.svg ist dadurch frei und in keinem Artefakt mehr belegt -- ebenso seine
// Dublette anlage.svg, die trotz ihres Namens keine Bueroklammer ist, sondern
// eine zweite Fassung des Stifts. Beide bleiben liegen, bis die
// Praktikumsanleitung nachgezogen hat.
//
// OFFEN: motivation teilt sich den Stern mit wichtig. Nach E1 gehoert der
// Stern "Wichtig" exklusiv (Typ in zwei Artefakten). Solange motivation
// 0 Aufrufe hat, ist die Kollision latent -- sie ist zu entscheiden, bevor der
// Typ zum ersten Mal benutzt wird.
export const BOX_ICONS = {
    lernziel:         'target.svg',
    motivation:       'star.svg',
    wiederholung:     'head.svg',
    beispiel:         'lupe.svg',
    rechenbeispiel:   'calculator.svg',
    zusammenfassung:  'reading.svg',
    aufgabe:          'noteblock.svg',
    anmerkung:        'eye.svg',
    wichtig:          'star.svg',
    bemerkung:        'eye.svg',
};

export function generate_highlight_boxes() {
    // Die Zuordnung steht in BOX_ICONS (oben), samt Begruendung.
    // motivation/wiederholung/anmerkung bleiben fuer aeltere Fragmente stehen;
    // sie haben in den 17 Kapiteln null Aufrufe, werden aber bewusst behalten
    // (Autorentscheidung 2026-09-03) -- .anmerkung traegt ausserdem die
    // Marginalien-Mechanik in shell.js/print.js.
    //
    // Historische Notiz, weil sie in mehreren Dokumenten zitiert wurde: hier
    // stand, v0.13 nutze fuer die Zusammenfassung ein bulb-Icon, "das hier
    // nicht vorliegt", weshalb das Ringbuch einspringe. Das stimmte nicht --
    // bulb.svg liegt seit jeher in assets/ und traegt dasselbe Datum wie die
    // uebrigen Icons. Der Notbehelf war also vermeidbar. Er ist mit dem
    // Wechsel auf reading.svg ohnehin erledigt; die Gluehbirne geht nach E1 an
    // "Hinweis/Ansatz" und bleibt hier vorerst unbenutzt.
    const boxes = Object.entries(BOX_ICONS);

    for (let l=0; l < boxes.length; l++) {
        const a = document.getElementsByClassName(boxes[l][0]);
        for (let i=0; i < a.length; i++) {
            const a_content = a[i].innerHTML;
            a[i].innerHTML="";
            // Zwei Spans: .hb-type traegt den Typ ("Bemerkung 1.4.3") und wird
            // per CSS in Versalien gesetzt, .hb-name den boxeigenen Titel aus
            // data-title -- der bleibt Gross/klein (s. styles.css). Die
            // Nummerierung fuellt beide Spans spaeter neu (numbering.js).
            const a_title = document.createElement("div");
            a_title.setAttribute("class","highlight_box_title");
            const a_type = document.createElement("span");
            a_type.setAttribute("class","hb-type");
            a_type.textContent = capitalizeFirstLetter(boxes[l][0]);
            a_title.appendChild(a_type);
            a[i].appendChild(a_title);

            const a_img = document.createElement("img");
            a_img.setAttribute("src","src/assets/" + boxes[l][1]);
            a_img.setAttribute("class","highlight_box_img");
            a[i].appendChild(a_img);

            a[i].innerHTML+=a_content;
        }
    }
}

// Safari mis-positoniert HTML-Text innerhalb von <foreignObject> in SVG
// (Render-Verhalten, keine fehlende API) -> @supports kann das nicht
// detektieren, deshalb hier UA-Sniff als pragmatischer Workaround: auf
// Safari wird .fo_inner die Klasse .fixed gegeben (150px-Margin-Shift, s.
// styles.css). Revidieren, sobald ein CSS-only-Fix fuer foreignObject
// bekannt ist. Auf Nicht-Safari bleibt alles unveraendert (kein .fixed).
export function safari_bug() {
    const IS_SAFARI = /Safari/.test(navigator.userAgent) && /Apple Computer/.test(navigator.vendor);
    const fo = document.getElementsByClassName("fo_inner");
    if(IS_SAFARI){
        for(let i = 0;i<fo.length;i++) {
            fo[i].classList.add("fixed");
        }
    }
}

export function degree_to_fraction(value){ //180 -> 1/2 , 181 -> 181/360
    const gcd = gcd_rec(value,180);
    const z = parseInt(value/gcd);
    const n = parseInt(180/gcd);
    let r;
    if(z==0) {
        r = 0;
    }
    else if(n == 1) {
        r = z;
    }
    else {
        r = z + "/" + n;
    }
    return r;
}
function gcd_rec(a, b) { //größter gemeinsamer Teiler
    if (b) {
        return gcd_rec(b, a % b);
    } else {
        return Math.abs(a);
    }
}

export function make_static(){ //interaktives Skript statisch machen für Evaluation
    if(!interaktiv){
        // Seit v1.7 enthaelt Kapitel 1.4 keine interaktiven gcN-Container mehr
        // (reine v0.13-Abbildungen); ge("gcN") liefert dann null. set() hebt
        // sich sicher darueber, damit test()/Statischer-Modus nicht crasht.
        const set = (id, html) => { const el = ge(id); if (el) el.innerHTML = html; };
        set("gc4", '<div class="grafik-container-inner"><button type="button" class="zoom_button zoom_maximize" data-action="zoom" aria-label="Abbildung vergrößern"></button><img src="bilder/image002.png" class="grafik" id="" draggable="false"><br><img src="bilder/image003.png" class="grafik" id="" draggable="false"></div>');

        set("gc1", '<div class="grafik-container-inner"><button type="button" class="zoom_button zoom_maximize" data-action="zoom" aria-label="Abbildung vergrößern"></button><img src="bilder/phi_0.png" class="grafik" id="" draggable="false"><br></div>');

        set("gc9", '<div class="grafik-container-inner"><button type="button" class="zoom_button zoom_maximize" data-action="zoom" aria-label="Abbildung vergrößern"></button><img src="bilder/kreis-xy_koord.png" class="grafik" id="" draggable="false"><br></div>');

        set("gc31", '<div class="grafik-container-inner"><button type="button" class="zoom_button zoom_maximize" data-action="zoom" aria-label="Abbildung vergrößern"></button><img src="bilder/geschwindigkeit.png" class="grafik" id="" draggable="false"></div>');

        set("gc32", '<div class="grafik-container-inner"><button type="button" class="zoom_button zoom_maximize" data-action="zoom" aria-label="Abbildung vergrößern"></button><img src="bilder/winkelgeschwindigkeit_v.png" class="grafik" id="" draggable="false"></div>');

        set("gc51", '<div class="grafik-container-inner"><button type="button" class="zoom_button zoom_maximize" data-action="zoom" aria-label="Abbildung vergrößern"></button><img src="bilder/beschleunigung.png" class="grafik" id="" draggable="false"></div>');

        set("gc3", '<div class="grafik-container-inner"><button type="button" class="zoom_button zoom_maximize" data-action="zoom" aria-label="Abbildung vergrößern"></button><img src="bilder/omega_vektor.png" class="grafik" id="" draggable="false"></div>');

        set("gc5", '<div class="grafik-container-inner"><button type="button" class="zoom_button zoom_maximize" data-action="zoom" aria-label="Abbildung vergrößern"></button><img src="bilder/winkelbeschleunigung.png" class="grafik" id="" draggable="false"></div>');

        set("gc6", "");

        set("gc8", '<div class="grafik-container-inner"><button type="button" class="zoom_button zoom_maximize" data-action="zoom" aria-label="Abbildung vergrößern"></button><img src="bilder/radialgeschwindigkeit.png" class="grafik" id="" draggable="false"></div>');

        // gc10 (Kreisbewegung, src/figures/kreisbewegung/) hat kein statisches
        // Bild-Pendant und bleibt bewusst interaktiv, auch im statischen Modus
        // (keine 1:1-Parität zu den anderen Figuren, s. CLAUDE.md).

        reload_mathjax();
    }
}

// Osterei (Evaluation): Im Kontakt-Block sind einzelne Buchstaben klickbar.
//  - "ll" in "Falls"  -> test()           schaltet interaktiv/statisch um (make_static)
//  - "tt" in "bitte"  -> reload_mathjax()  re-rendert alle Formeln
// Bewusst gehalten, da test() der einzige Runtime-Weg ist, den statischen Modus
// (interaktiv=false) ohne Code-Änderung einzuschalten.
export function test(){
    interaktiv = !interaktiv;
    make_static();
}
// MathJax v3 hat kein MathJax.Hub mehr (v2-API). typesetPromise() rendert
// (bzw. re-rendert) alle Formeln im Dokument; ohne geladenes MathJax no-op.
// Vollstaendiges Neu-Setzen. Wichtig: ein blosses typesetPromise() rendert
// nur NEU hinzugekommene Mathematik -- bereits gesetzte Formeln laesst es
// unberuehrt. Fuer ein echtes Re-Rendering muss der Dokumentzustand
// zurueckgesetzt werden (document.state(0)); texReset() setzt zusaetzlich den
// Gleichungszaehler auf 0, damit die laufenden Nummern wieder bei 1 beginnen
// und zur Zuordnung window.eq_tag_map passen. Ohne texReset zaehlte ein
// zweiter Aufruf bei 89 weiter, die Zuordnung griff ins Leere und der zweite
// Abschnitt lief mit fortlaufenden Nummern statt bei 1.5.1 weiter -- das gilt
// weiterhin fuer jeden WIEDERHOLTEN Aufruf (Osterei "tt" in "bitte").
function typeset_alles() {
    // Laufindex fuer tagformat.number (s. index.html) vor jedem Lauf auf null.
    window.eq_run_index = 0;
    if (MathJax.startup && MathJax.startup.document && MathJax.startup.document.state) {
        MathJax.startup.document.state(0);
    }
    if (MathJax.texReset) MathJax.texReset();
    return MathJax.typesetPromise();
}

// EINE Seite setzen statt des ganzen Dokuments (BACKLOG P22-3c). Der Trick
// steckt im Versatz: tagformat.number() in index.html zaehlt window.eq_run_index
// hoch und schlaegt damit in window.eq_tag_map nach. Beginnt ein Teil-Typeset
// stur bei 0, traegt die erste Gleichung der Seite die Nummer der ERSTEN
// Gleichung des Skripts. numbering.js legt darum je Seite ab, wie viele Nummern
// vor ihr liegen (window.eq_page_offset) -- damit landet der Laufindex genau auf
// den Eintraegen dieser Seite.
// Bewusst OHNE document.state(0)/texReset(): beide wirken dokumentweit und
// wuerden die bereits gesetzten Seiten wieder zu Quelltext machen bzw. das
// Label-Register leeren.
export function typeset_seite(el) {
    if (!(window.MathJax && MathJax.typesetPromise) || !el) return Promise.resolve();
    // Schon gesetzt ODER gerade im Satz: den laufenden Satz zurueckgeben, nicht
    // ein sofort erfuelltes Promise -- wer nach dem Seitenwechsel auf ein
    // Element der Seite wartet (Formelverweis, main.js, BACKLOG P5-9), kaeme
    // sonst vor MathJax an.
    if (el.dataset.typeset === "1") return el._satz || Promise.resolve();
    el.dataset.typeset = "1";
    const versatz = (window.eq_page_offset || {})[el.dataset.pageId];
    window.eq_run_index = versatz || 0;
    // Eine Aspekt-Figur dieser Seite, die gerade in der Lupe steht, ist aus der
    // Seite herausgehaengt -- ohne sie bliebe das Overlay rohes LaTeX (BACKLOG
    // P5, 2026-10-20). Ihre Formeln sind unnummeriert, der Versatz bleibt gueltig.
    const ziele = [el, ...Array.from(document.querySelectorAll('.aspekt-im-overlay'))
        .filter(f => f.dataset.ausSeite && f.dataset.ausSeite === el.dataset.pageId)];
    el._satz = MathJax.typesetPromise(ziele)
        .then(() => {
            if (window.resolve_eq_refs) window.resolve_eq_refs();
            // Signal "diese Seite ist gesetzt" -- erst jetzt darf der Textmarker
            // (marker_speicher.js, P13-4) dort faerben, vorher stuende rohes TeX
            // im Text. Event statt Import, damit core.js nichts vom Marker weiss.
            document.dispatchEvent(new CustomEvent("seitegesetzt", { detail: { el } }));
        })
        .catch(err => {
            // Beim Scheitern die Markierung zuruecknehmen, damit ein spaeterer
            // Besuch der Seite es erneut versucht.
            el.dataset.typeset = "0";
            el._satz = null;
            console.warn("[mathjax] Seite " + el.dataset.pageId + " konnte nicht gesetzt werden:", err);
        });
    return el._satz;
}

export function reload_mathjax(){
    if (!(window.MathJax && MathJax.typesetPromise)) return Promise.resolve();
    // EIN Durchgang. Die Zuordnung "laufende Nummer -> 1.4.3" steht schon:
    // numbering.js::renumber_equations() baut sie aus der LaTeX-Quelle, bevor
    // MathJax laeuft (window-Bruecke statt Import, s. numbering.js), und
    // init_numbering() ruft sie in main.js::init() vor typesetAfterLoad() auf.
    // Bis v1.38.2 lief hier stattdessen ein zweiter voller Durchgang, nur um
    // die im ersten gesetzten Zeilen zu zaehlen -- 5,4 s Hauptthread ueber dem
    // ganzen Skript (BACKLOG P22-3b). Der Aufruf hier ist die Absicherung fuer
    // den Fall, dass reload_mathjax() ohne vorheriges init_numbering() laeuft;
    // eine bereits gebaute Zuordnung laesst er unangetastet.
    if (window.renumber_equations) window.renumber_equations();
    // Voll-Lauf: danach ist JEDE Seite gesetzt -- markieren, damit ein
    // Seitenwechsel sie nicht ein zweites Mal setzt (BACKLOG P22-3c).
    document.querySelectorAll('.chapter-page').forEach(el => { el.dataset.typeset = "1"; });
    return typeset_alles().then(() => {
        // Formelverweise (<a data-ref-eq>) zeigen erst nach dem Typeset die
        // richtige Nummer -- MathJax vergibt sie beim Rendern.
        if (window.resolve_eq_refs) window.resolve_eq_refs();
        // Signal "alles gesetzt" -- der Druck-Tab stellt daran die Textmarker
        // im Druckklon her (marker_speicher.js, P13-7). Event statt Import.
        document.dispatchEvent(new CustomEvent("allesgesetzt"));
    });
}
export function toggle_darkmode(){
    darkmode_on = !darkmode_on;
    if(darkmode_on) {
        ge("darkmode_stylesheet").disabled=false
    }
    else {
        ge("darkmode_stylesheet").disabled=true
    }
    // Wurzel-Signal synchron halten (CVD-Paletten verzweigen Hell/Dunkel, s.o.).
    document.documentElement.dataset.darkmode = darkmode_on ? "1" : "0";
    // Farb-Nennungen in interaktiven Bildunterschriften nachführen (Wortmap je
    // Palette × Hell/Dunkel in aspekt_kreisbahn.js). Runtime-Global, kein Import
    // (core darf figures/* nicht importen — Zyklus).
    if (window.apply_farbwoerter) window.apply_farbwoerter();
}

// Einstellungen-Popover (Zahnrad-Taste im Header). Vorlage: der Tablet-Drawer
// (shell.js::toggle_drawer/close_drawer) -- Backdrop + Panel in #settings, per
// .hidden geschaltet. Die Lese-Einstellungen (Textgroesse, Ansichtsbreite,
// Farbpalette) liegen darin statt als direkte Header-Buttons.
export function toggle_settings() {
    const s = ge("settings");
    if (!s) return;
    s.classList.contains("hidden") ? show("settings") : hide("settings");
}
export function close_settings() { hide("settings"); }

function read_paper_metrics() {
    const paper = ge("paper");
    if (!paper) return null;
    if (paper_base_font_size === null || paper_base_line_height === null) {
        const computed = window.getComputedStyle(paper);
        paper_base_font_size = parseFloat(computed.fontSize) || 16;
        paper_base_line_height = parseFloat(computed.lineHeight);
        if (Number.isNaN(paper_base_line_height)) {
            paper_base_line_height = paper_base_font_size * 1.2;
        }
    }
    return paper;
}

function metrics_for_level(level) {
    // Stufenkurve (Nutzerwunsch):
    // - 1 und 2 bleiben wie bisher
    // - 5 entspricht dem frueheren Level 4 (1.4x)
    // - 3 und 4 liegen dazwischen
    const font_scale = [0, 0, 1, 1.13, 1.26, 1.4][level] || 1;
    const line_scale = [0, 0, 1, 1.13, 1.26, 1.4][level] || 1;
    const font_size = level === 1
        ? Math.max(1, paper_base_font_size - 1)
        : paper_base_font_size * font_scale;
    const line_height = level <= 2
        ? paper_base_line_height
        : paper_base_line_height * line_scale;
    return { font_size, line_height };
}

function sync_text_size_ui() {
    const status = ge("text_size_status");
    const minus = ge("text_size_minus");
    const plus = ge("text_size_plus");
    // Nur "n/5" — das Wort "Text" steckt in CSS (::before, s. styles.css), damit
    // es am schmalen Breakpoint platzsparend wegfallen kann, ohne die Zahl zu
    // beruehren.
    if (status) status.textContent = text_level + "/5";
    if (minus) minus.disabled = text_level <= TEXT_LEVEL_MIN;
    if (plus) plus.disabled = text_level >= TEXT_LEVEL_MAX;
}

function apply_text_size() {
    const paper = read_paper_metrics();
    if (!paper) return;
    const { font_size, line_height } = metrics_for_level(text_level);
    // Grafik-/Panel-/Regler-Texte sollen sanfter skalieren als der Fliesstext.
    // 1/2 unveraendert, danach nur leichte Schritte.
    const graphics_scale = [0, 1, 1, 1.04, 1.08, 1.12][text_level] || 1;
    // Zeilenabstand in Grafiktexten noch zusaetzlich gedaempft, damit die
    // UI-Elemente bei hohen Stufen kompakt bleiben.
    const graphics_line_scale = [0, 1, 1, 1.02, 1.04, 1.06][text_level] || 1;
    paper.style.setProperty("--paper-base-font-size", paper_base_font_size.toFixed(2) + "px");
    paper.style.setProperty("--paper-base-line-height", paper_base_line_height.toFixed(2) + "px");
    paper.style.setProperty("--paper-font-size", font_size.toFixed(2) + "px");
    paper.style.setProperty("--paper-line-height", line_height.toFixed(2) + "px");
    paper.style.setProperty("--paper-graphics-scale", graphics_scale.toFixed(3));
    paper.style.setProperty("--paper-graphics-line-scale", graphics_line_scale.toFixed(3));
    sync_text_size_ui();
    // Die Kopfleiste traegt den Titel in derselben Schriftgroessen-Familie und
    // waechst mit — der Snap-Abstand (P27) muss mitwachsen.
    kopf_hoehe();
    if (window.relayout_eq_numbers) window.relayout_eq_numbers();
}

export function init_text_size_controls() {
    // Persistierte Stufe wiederherstellen (rundet das Einstellungsmenue ab,
    // das die Textgroesse jetzt neben Palette und Breite buendelt).
    try {
        const s = localStorage.getItem(TEXT_LEVEL_STORAGE_KEY);
        const lvl = parseInt(s, 10);
        if (lvl >= TEXT_LEVEL_MIN && lvl <= TEXT_LEVEL_MAX) text_level = lvl;
    } catch (_) {}
    read_paper_metrics();
    apply_text_size();
}

// ── Hoehe der klebenden Kopfleiste — EINE Quelle fuer JS und CSS ────────────
// WARUM: die Kopfleiste ist nicht konstant hoch (64 px im Normalfall, waechst
// mit der Textgroesse und veraendert sich im schmalen Header). Bisher hat nur
// ui.js::scrollToAnchor sie gemessen; CSS hatte keinen Zugriff darauf. Fuer
// P27 (Figuren rasten unter der Leiste ein) braucht `scroll-margin-top` genau
// diesen Wert — und zwei getrennte Quellen liefen frueher oder spaeter
// auseinander. Diese Funktion MISST und schreibt das Ergebnis als
// `--kopf-h` an die Wurzel; sie ist damit die einzige Stelle, die es weiss.
// Luft zwischen Leistenunterkante und Zielelement. Gehoert hierher und nicht
// in ui.js: dasselbe Mass gilt fuer den Sprung (scrollToAnchor) UND fuer das
// Einrasten (P27) -- eine Zahl, zwei Verwendungen.
export const ANKER_LUFT = 12;

export function kopf_hoehe() {
    const kopf = ge("header");
    const h = kopf ? kopf.getBoundingClientRect().height : 0;
    const wurzel = document.documentElement.style;
    wurzel.setProperty("--kopf-h", h.toFixed(1) + "px");
    wurzel.setProperty("--anker-luft", ANKER_LUFT + "px");
    return h;
}

export function adjust_text_size(step) {
    if (!step) return;
    text_level = Math.min(TEXT_LEVEL_MAX, Math.max(TEXT_LEVEL_MIN, text_level + step));
    apply_text_size();
    try { localStorage.setItem(TEXT_LEVEL_STORAGE_KEY, String(text_level)); } catch (_) {}
}

// Breiten-Modus (v2.0): seit der Ablösung der Sticky-Grafikspalte (splitter.js)
// steuert Schmal/Normal/Extrabreit nur noch die max-width der Lesespalte
// #paper -- kein Splitter, kein --scale, kein Stapel-Cap mehr noetig.
function mark_active_width_segment(mode) {
    document.querySelectorAll('[data-action="set_width_mode"]').forEach(el => {
        el.classList.toggle("active", el.dataset.mode === mode);
    });
}

export function set_width_mode(mode, persist = true) {
    if (!CONTENT_WIDTHS[mode]) return;
    const contentW = CONTENT_WIDTHS[mode];
    const content = ge("content");
    const container = ge("container");
    const paper = ge("paper");
    if (content) content.style.width = contentW + "px";
    if (container) container.style.width = (contentW + CONTAINER_SLACK) + "px";
    if (paper) paper.style.setProperty("--paper-max-width", PAPER_MAX_WIDTHS[mode]);
    // Modus als CSS-Signal an der Wurzel (schmal/normal/breit) -- z. B. fuer
    // die Aspekt-Figuren, deren Layout (Regler links, Analyse rechts) vom
    // Breiten-Modus abhaengt.
    document.documentElement.dataset.widthMode = mode;
    mark_active_width_segment(mode);
    // Der schmale Header (<= 1024 px, P11) ist anders hoch als der breite.
    kopf_hoehe();
    if (persist) {
        try { localStorage.setItem(WIDTH_STORAGE_KEY, mode); } catch (_) {}
    }
    // Formelnummern koennen bei der neuen Spaltenbreite mit der Formel
    // kollidieren (oder jetzt wieder Platz haben) -- Bruecke zu numbering.js
    // (s. dortiger Kommentar zum core->numbering-Zyklus).
    if (window.relayout_eq_numbers) window.relayout_eq_numbers();
    // Breiten-Modus-Wechsel ist ein expliziter Layout-Wechsel (kein "aktives
    // Scrollen"): Auto-Zentrierung neu aufsetzen -- Bruecke zu center.js ohne
    // Import-Zyklus (s. dortigen Kommentar). Setzt die Nutzer-Aussetzung zurueck.
    if (window.center_recenter) window.center_recenter();
}

export function init_width_mode() {
    let mode = "normal";
    try {
        const s = localStorage.getItem(WIDTH_STORAGE_KEY);
        if (s && CONTENT_WIDTHS[s]) mode = s;
    } catch (_) {}
    set_width_mode(mode, false);
}

// Farbpalette (Normal + 2 CVD: Deuteranopia, Tritanopia). Vorlage:
// set_width_mode/init_width_mode. Das <html data-palette="…">-Signal steuert
// die Vektor-Farb-Override-Bloecke in aspekt_paletten.css (kein Re-Render
// noetig: CSS-Custom-Properties kaskadieren, SVG stroke/fill via var() werden
// automatisch neu aufgeloest).
function mark_active_palette(mode) {
    document.querySelectorAll('[data-action="set_palette"]').forEach(el => {
        el.classList.toggle("active", el.dataset.palette === mode);
    });
}
export function set_palette(mode, persist = true) {
    if (!PALETTES.includes(mode)) return;
    document.documentElement.dataset.palette = mode;
    mark_active_palette(mode);
    if (persist) {
        try { localStorage.setItem(PALETTE_STORAGE_KEY, mode); } catch (_) {}
    }
    // Farb-Nennungen in interaktiven Bildunterschriften nachführen (Wortmap je
    // Palette × Hell/Dunkel in aspekt_kreisbahn.js). Runtime-Global, kein Import.
    if (window.apply_farbwoerter) window.apply_farbwoerter();
}
export function init_palette() {
    let mode = "normal";
    try {
        const s = localStorage.getItem(PALETTE_STORAGE_KEY);
        if (s && PALETTES.includes(s)) mode = s;
    } catch (_) {}
    set_palette(mode, false);
}

export function reset(){
    window.history.pushState("", "", window.location.href.split("#")[0]);
    document.location.reload();
}

// Ruft jede interaktive Figur einmal auf. Die Figuren (figures/*) registrieren
// ihre updateN zur Ladezeit auf window; main.js importiert sie vor dem Aufruf
// von init(), sodass die Referenzen hier existieren. update_all selbst bleibt
// damit frei von Importen auf einzelne Figuren (keine Zyklen).
export function update_all() {
    // Seit v1.7 enthaelt Kapitel 1.4 keine interaktiven Figuren mehr (rein
    // statische v0.13-Abbildungen); die fig_NN-Module sind daher nicht mehr
    // in main.js importiert und window.updateN existiert nicht. Aufruf nur,
    // wenn die Figur registriert ist -> keine Crashes, sobald Figuren
    // schrittweise wieder eingebunden werden, greift das automatisch wieder.
    [1, 9, 3, 31, 32, 5, 51, 6, 8].forEach(n => {
        const fn = window['update' + n];
        if (typeof fn === 'function') fn();
    });
}