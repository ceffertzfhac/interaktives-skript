// main.js — Entry-Point (ESM). Importiert die Module und alle Figuren (die
// ihre updateN/animateN/clearN beim Laden auf window registrieren), definiert
// den zentralen Event-Binder (data-action) und init(), und registriert die
// afterprint-/hashchange-Listener. Module sind defer -> DOM bereit; init()
// am Modul-Ende ersetzt das ehemalige <body onload="init()">.

import { ge, interaktiv, generate_highlight_boxes, safari_bug, make_static,
         update_all, toggle_darkmode, test, reload_mathjax, reset, hide,
         init_text_size_controls, adjust_text_size, set_width_mode,
         init_width_mode, toggle_settings, close_settings, set_palette,
         init_palette, typeset_seite, kopf_hoehe } from './core.js';
import { generate_toc, offsetAnchor, scrollToAnchor, toc, toc_filter, kontakt, close_zoom, zoom, pause, suche_oeffnen, init_suche_tasten } from './ui.js';
import { init_suche } from './suche.js';
import { init_print, check_print, from_qr, toggle_print_menu, close_print_menu, print_scope } from './print.js';
import { paginate, showPage, getCurrentPage } from './pages.js';
import { init_shell, toggle_drawer, close_drawer, chapter_prev, chapter_next, goto_page } from './shell.js';
import { init_figure_panels, toggle_panel } from './figures/panels.js';
import { init_numbering, resolve_eq_refs } from './numbering.js';
import { loadChapters, typesetAfterLoad } from './chapters.js';
import { init_center } from './center.js';
import { init_footnotes, toggle_footnote } from './footnotes.js';
import { init_tooltips } from './tooltip.js';
import { init_marker, toggle_markiermodus, beende_markiermodus, set_marker_farbe, set_marker_reichweite, set_marker_farbleiste, toggle_druck_markierungen } from './marker.js';
import { init_marker_wort } from './marker_wort.js';
import { init_marker_formel } from './marker_formel.js';
import { init_marker_speicher, rueckgaengig } from './marker_speicher.js';
import { init_marker_auswahl, markiere_auswahl } from './marker_auswahl.js';
import { init_marker_einstellungen, marker_einstellung } from './marker_einstellungen.js';
import { init_notizbuch, toggle_notizbuch, schliesse_notizbuch, notizbuch_aktion } from './notizbuch.js';
import { init_notiz_rand, randnotiz_aktion } from './notiz_rand.js';
import { toggle_aspekt, close_aspekt_overlay, toggle_analyse, toggle_panel_left, buildKreisbahnFig, apply_farbwoerter } from './figures/aspekt_kreisbahn.js';
import { buildWegZeitFig } from './figures/aspekt_weg_zeit.js';
import { buildWinkelZeitFig } from './figures/aspekt_winkel_zeit.js';
import { buildVxVyZeitFig } from './figures/aspekt_vxvy_zeit.js';
import { buildAxAyZeitFig } from './figures/aspekt_axay_zeit.js';
import { buildBetragVZeitFig } from './figures/aspekt_betragv_zeit.js';
import { buildBetragAZeitFig } from './figures/aspekt_betraga_zeit.js';
import { buildOmegaZeitFig } from './figures/aspekt_omega_zeit.js';
import { buildPeriodendauerFig } from './figures/aspekt_periodendauer.js';
import { buildAxAyWinkelbeschlFig } from './figures/aspekt_axay_winkelbeschl.js';
import { buildAratWinkelbeschlFig } from './figures/aspekt_arat_winkelbeschl.js';
// Abb. 1.59 — erste Figur auf dem ZWEITEN Motor (kreis_spiral, ISO-3D-Ansicht
// mit Drehachse). Der Import zieht diesen Motor mit ins Bundle; er ist
// unabhaengig vom Kreisbewegungs-Motor (eigener Store-Singleton).
import { buildAlphaOmegaFig } from './figures/aspekt_alpha_omega.js';
// Abb. 1.57 — „Winkelgeschwindigkeit als Vektor" (\vec v = \vec\omega\times\vec r,
// ISO-3D). Baut auf demselben kreis_spiral-Motor auf wie 1.59 (\alpha=0 fix).
import { buildOmegaVektorFig } from './figures/aspekt_omega_vektor.js';
// Abb. 1.58 — „Zentripetalbeschleunigung als Kreuzprodukt" (\vec a_ZP = \vec\omega
// \times \vec v, ISO-3D). Baut auf demselben kreis_spiral-Motor auf wie 1.57/1.59
// (\alpha=0 fix); die Aussage ist die Vorzeichenunabhaengigkeit von \vec a_ZP.
import { buildZentripetalkreuzFig } from './figures/aspekt_zentripetalkreuz.js';
// Abb. 1.1 (1.1.4 „Der Ort") — Grundbegriffe der Kinematik. EIGENER, dritter
// Motor (src/figures/grundbegriffe/): eine beliebige Bahnkurve statt einer
// Kreis-/Spiralbahn, s. Kopfkommentar von aspekt_grundbegriffe.js.
import { buildGrundbegriffeFig } from './figures/aspekt_grundbegriffe.js';
// Abb. 1.2 (1.1.7 „Die Strecke") — Busfahrt Linie 42, Weg-Zeit-Diagramm.
// EIGENER, vierter Motor (src/figures/bus_weg_zeit/): ein t-x-Diagramm +
// Straßenszene mit wanderndem Bus statt einer Bahnkurve; strukturmodelliert
// auf grundbegriffe/, s. Kopfkommentar von aspekt_bus_weg_zeit.js.
import { buildBusWegZeitFig } from './figures/aspekt_bus_weg_zeit.js';
// Abschnitt 3.1.5 „Horizontales Feder-Masse-System" — erste Figur des FUENFTEN
// Motors (src/figures/federpendel/) und erste Aspekt-Figur OHNE statisches
// Pendant: 3.1.5 hat in v0.13 keine Abbildung, der Platzhalter traegt daher
// kein data-figref und bleibt unnummeriert (s. aspekt_federpendel.js).
// Zweite Verwenderin desselben Moduls: Abb. 1.8 in 1.1.7 („Die Strecke") —
// vertikaler Aufbau, Regler Amplitude + Periodendauer statt Masse + Feder-
// konstante (Kinematik-Sicht, s. Kopfkommentar von aspekt_federpendel.js).
import { buildFederpendelFig } from './figures/aspekt_federpendel.js';
// Abb. 1.3 + 1.4-1.7 (1.1.7 „Die Strecke") — freier Fall und senkrechter Wurf
// auf dem SECHSTEN Motor (src/figures/freier_fall/): vertikale Szene + t-
// Diagramm mit waehlbarer Achsenkonvention. EINE Fabrik traegt alle fuenf
// Figuren; was sie unterscheidet (Achsenwahl, v0, h0), steht als data-Attribut
// am Platzhalter im Kapitel — Begruendung im Kopfkommentar des Moduls. Deshalb
// zeigen hier ZWEI Aspekt-Namen auf dieselbe Fabrik: die Namen benennen den
// physikalischen Fall (Fall bzw. Wurf), der Code ist derselbe.
import { buildFreierFallFig } from './figures/aspekt_freier_fall.js';
import { buildSchraegerWurfFig } from './figures/aspekt_schraeger_wurf.js';
import { buildAbleitungFig } from './figures/aspekt_ableitung.js';
import { buildAtwoodFig } from './figures/aspekt_atwood.js';
import { buildRollenFig } from './figures/aspekt_rollen.js';
import { buildStossFig } from './figures/aspekt_stoss.js';
import { init_stichwortverzeichnis } from './stichworte.js';
import { buildUmlenkrollenFig } from './figures/aspekt_umlenkrollen.js';
// Kleinfiguren (Skill interaktive-kleinfigur): EINE Fabrik fuer alle, die
// Figur waehlt data-klein; Register in figures/klein/index.js. Bewusst ohne
// Eintrag in ASPEKT_SIM_URLS — Kleinfiguren leben nur im Skript.
import { buildKleinFig } from './figures/klein/index.js';

// Aspekt-Figuren: jede .aspekt-figur wird ueber data-aspekt einer Factory
// zugeordnet, die ihre EIGENE Motor-Instanz (Prefix + storeInstance) baut
// (s. kreisbewegung/runtime.js) -> beliebig viele Figuren, auch auf derselben
// Seite, sind vollstaendig unabhaengig. Eager-Bau aller Figuren beim Init.
const ASPEKT_FACTORIES = { 'kreisbahn': buildKreisbahnFig, 'weg-zeit': buildWegZeitFig, 'weg-zeit-kinematik': buildWegZeitFig, 'winkel-zeit': buildWinkelZeitFig, 'vxvy-zeit': buildVxVyZeitFig, 'axay-zeit': buildAxAyZeitFig, 'betragv-zeit': buildBetragVZeitFig, 'betrag-a-zeit': buildBetragAZeitFig, 'omega-zeit': buildOmegaZeitFig, 'periodendauer': buildPeriodendauerFig, 'axay-winkelbeschl': buildAxAyWinkelbeschlFig, 'arat-winkelbeschl': buildAratWinkelbeschlFig, 'alpha-omega': buildAlphaOmegaFig, 'omega-vektor': buildOmegaVektorFig, 'zentripetalkreuz': buildZentripetalkreuzFig, 'grundbegriffe': buildGrundbegriffeFig, 'bus_weg_zeit': buildBusWegZeitFig, 'federpendel': buildFederpendelFig, 'federpendel-kinematik': buildFederpendelFig, 'freier-fall': buildFreierFallFig, 'senkrechter-wurf': buildFreierFallFig, 'schraeger-wurf': buildSchraegerWurfFig, 'schraeger-wurf-bahn': buildSchraegerWurfFig, 'schraeger-wurf-vektor': buildSchraegerWurfFig, 'schraeger-wurf-geschw': buildSchraegerWurfFig, 'ableitung': buildAbleitungFig, 'atwood': buildAtwoodFig, 'umlenkrollen': buildUmlenkrollenFig, 'rollen-auflage': buildRollenFig, 'rollen-schwerpunkt': buildRollenFig, 'stoss': buildStossFig, 'klein': buildKleinFig };

// Stand-alone-Simulationen je Aspekt-Figur (P7-Rest, Nutzervorgabe 2026-07-30).
// Die Sims leben unter SIM_BASE (die Index-Datei dort listet alle 16); eine
// Aspekt-Figur linkt auf die Stand-alone-Sim ihres Motors — das „volle" Pendant
// zur interaktiven Aspekt-Figur. bus_weg_zeit ist figur-only (keine passende
// Sim, s. aspekt_bus_weg_zeit.js) -> kein Eintrag, dort erscheint kein Sim-Button.
const SIM_BASE = 'https://ceffertzfhac.github.io/Projects_InteraktiveSimulation/';
const ASPEKT_SIM_URLS = {
    // kreisbewegung-Motor -> „Ebene Kreisbewegung"
    'kreisbahn': SIM_BASE + 'sim_kreisbewegung/index.html',
    'weg-zeit':  SIM_BASE + 'sim_kreisbewegung/index.html',
    'weg-zeit-kinematik': SIM_BASE + 'sim_kreisbewegung/index.html',
    'winkel-zeit': SIM_BASE + 'sim_kreisbewegung/index.html',
    'vxvy-zeit': SIM_BASE + 'sim_kreisbewegung/index.html',
    'axay-zeit': SIM_BASE + 'sim_kreisbewegung/index.html',
    'betragv-zeit': SIM_BASE + 'sim_kreisbewegung/index.html',
    'betrag-a-zeit': SIM_BASE + 'sim_kreisbewegung/index.html',
    'omega-zeit': SIM_BASE + 'sim_kreisbewegung/index.html',
    'periodendauer': SIM_BASE + 'sim_kreisbewegung/index.html',
    // kreis_spiral-Motor -> „Kreis- und Spiralbewegung"
    'axay-winkelbeschl': SIM_BASE + 'sim_kreis_spiralbewegung/index.html',
    'arat-winkelbeschl': SIM_BASE + 'sim_kreis_spiralbewegung/index.html',
    'omega-vektor': SIM_BASE + 'sim_kreis_spiralbewegung/index.html',
    'zentripetalkreuz': SIM_BASE + 'sim_kreis_spiralbewegung/index.html',
    'alpha-omega': SIM_BASE + 'sim_kreis_spiralbewegung/index.html',
    // grundbegriffe-Motor -> „Grundbegriffe der Kinematik"
    'grundbegriffe': SIM_BASE + 'sim_grundbegriffe_kinematik/index.html',
    // federpendel-Motor -> „Federpendel" (beide Aspekt-Namen)
    'federpendel': SIM_BASE + 'sim_federpendel/index.html',
    'federpendel-kinematik': SIM_BASE + 'sim_federpendel/index.html',
    // freier_fall-Motor -> „Freier Fall / Senkrechter Wurf" (beide Aspekt-Namen)
    'freier-fall': SIM_BASE + 'sim_freier_fall/index.html',
    'senkrechter-wurf': SIM_BASE + 'sim_freier_fall/index.html',
    // schraeger_wurf-Motor -> „Schräger Wurf"
    'schraeger-wurf': SIM_BASE + 'sim_schraeger_wurf/index.html',
    'schraeger-wurf-bahn': SIM_BASE + 'sim_schraeger_wurf/index.html',
    'schraeger-wurf-vektor': SIM_BASE + 'sim_schraeger_wurf/index.html',
    'schraeger-wurf-geschw': SIM_BASE + 'sim_schraeger_wurf/index.html',
    // atwood-Motor -> „Atwood-Maschine" (Kap. 1.2, P12-E2)
    'atwood': SIM_BASE + 'sim_atwood/index.html',
    // umlenkrollen-Motor -> „Statisches Kräftegleichgewicht“ (Kap. 1.2, P12-E2)
    'umlenkrollen': SIM_BASE + 'sim_3massen_umlenkrollen/index.html',
    // rollen-Motor -> „Rollende Körper“ (Kap. 1.5.13, P12-E3)
    'rollen-auflage': SIM_BASE + 'sim_rolling_bodies/index.html',
    'rollen-schwerpunkt': SIM_BASE + 'sim_rolling_bodies/index.html',
    // stoss-Motor -> „Elastischer Stoß“ (Kap. 1.7.1, P12-E4)
    'stoss': SIM_BASE + 'sim_stoss/index.html',
    // Kleinfigur parallele Leiter (Abb. 2.3.2) -> „Lorentzkraft: parallele Leiter“ (P12-E5)
    'klein:parallele_leiter': SIM_BASE + 'sim_lorentz_force/index.html',
    // ableitung-Motor: KEIN Eintrag. Die Stand-alone-Sim ist unter SIM_BASE
    // noch nicht veroeffentlicht (sie steht als Hilfs-Sim in P12-E8); ein
    // geratener Pfad waere ein toter Link. Sobald sie dort liegt, hier
    // eintragen -- dann erscheint der Sim-Knopf von selbst.
    // bus_weg_zeit: figur-only, keine Stand-alone-Sim -> kein Eintrag
};

function init_aspekt_figuren() {
    document.querySelectorAll('.aspekt-figur[data-aspekt]').forEach(fig => {
        const build = ASPEKT_FACTORIES[fig.dataset.aspekt];
        if (build) build(fig);
        // Sim-Link (↗ im Kasten) zur Stand-alone-Sim, neben der Lupe (gleicher
        // Anker: runbar wenn vorhanden, sonst .aspekt-scene — wie die Lupe selbst
        // in jeder Factory eingehaengt). Externer Link in neuem Tab; nur wenn ein
        // URL-Eintrag existiert (bus_weg_zeit hat keinen).
        // Kleinfiguren teilen sich data-aspekt="klein"; ihr Eintrag heisst
        // 'klein:<name>' (nur, wo es eine passende veroeffentlichte Sim gibt).
        const simUrl = ASPEKT_SIM_URLS[fig.dataset.aspekt === 'klein'
            ? 'klein:' + fig.dataset.klein : fig.dataset.aspekt];
        if (simUrl) {
            const lupe = fig.querySelector('.aspekt-lupe');
            const anchor = (lupe && lupe.parentElement) || fig.querySelector('.aspekt-runbar') || fig;
            const a = document.createElement('a');
            a.className = 'aspekt-simlink';
            a.href = simUrl;
            a.target = '_blank'; a.rel = 'noopener noreferrer';
            a.setAttribute('aria-label', 'Zur Stand-alone-Simulation');
            a.dataset.tip = 'Stand-alone-Simulation';
            a.dataset.tipDesc = 'Öffnet die vollständige Simulation in einem neuen Tab';
            a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
            if (lupe) {
                // In der Runbar drueckt der Sim-Link per margin-left:auto das
                // Cluster nach rechts; die Lupe rueckt mit 8 px Abstand hinter.
                if (anchor.classList.contains('aspekt-runbar')) lupe.style.marginLeft = '8px';
                lupe.before(a);
            } else {
                anchor.appendChild(a);
            }
        }
        // Linkes Bedienfeld einklappbar (seitlich): Kopf-Taste ins linke Panel
        // setzen — spart Platz fuer Simulation/Diagramm. Generisch fuer jede
        // .aspekt-figur (s. toggle_panel_left in aspekt_kreisbahn.js).
        // Default EINGEKLAPPT (Nutzervorgabe) -- gilt nur im Fliesstext-Modus,
        // beim Oeffnen der Lupe klappt openOverlay() beide Panels wieder auf
        // (s. aspekt_kreisbahn.js), unveraendert zum bisherigen Zoom-Verhalten.
        const pl = fig.querySelector('.aspekt-panel-left');
        if (pl && !pl.querySelector('.panel-header')) {
            const hdr = document.createElement('button');
            hdr.type = 'button';
            hdr.className = 'panel-header panel-header-left';
            hdr.dataset.action = 'toggle_panel_left';
            hdr.setAttribute('aria-expanded', 'false');
            hdr.dataset.tip = 'Bedienung ein-/ausklappen';
            hdr.innerHTML = '<span class="ph-label">Bedienung</span>' +
                '<svg class="ph-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 4 L8 8 L13 12"/><path d="M8 4 L3 8 L8 12"/></svg>';
            pl.prepend(hdr);
            pl.classList.add('collapsed');
        }
        // Rechtes Analyse-Panel: gleicher Default (eingeklappt im Fliesstext,
        // aufgeklappt im Zoom). Der Button/aria-expanded steht bereits im
        // PANEL_RIGHT-Template jeder Figur (dort "true", da vor dieser
        // Nutzervorgabe geschrieben) -- hier zentral auf den neuen Default
        // korrigiert, statt in 6 Dateien einzeln.
        const prPanel = fig.querySelector('.aspekt-panel-right');
        const prBtn = prPanel && prPanel.querySelector('.panel-header[data-action="toggle_analyse"]');
        if (prBtn) {
            prBtn.setAttribute('aria-expanded', 'false');
            prPanel.classList.add('collapsed');
        }
        // Physik-Sektion im rechten Panel (nur wenn die Figur relevante
        // Gleichungen deklariert). Der Inhalt — die gerenderten Formeln — wird
        // erst nach dem MathJax-Typeset von fill_physik_panels() eingefuellt
        // (s. unten), weil die Gleichungen im DOM erst dann existieren.
        if (fig.dataset.eqs) {
            const body = fig.querySelector('.aspekt-panel-right .panel-body');
            // Manche Aspekt-Figuren bringen bereits einen statischen Physik-Block
            // (.formula-box) mit. Dann keine zweite Physik-Sektion erzeugen.
            const hasStaticPhysik = body && !!body.querySelector('.formula-box');
            if (body && !hasStaticPhysik && !body.querySelector('.physik-list')) {
                const sec = document.createElement('div');
                sec.className = 'panel-section';
                const lbl = document.createElement('div');
                lbl.className = 'panel-label';
                lbl.textContent = 'Physik';
                const list = document.createElement('div');
                list.className = 'physik-list';
                list.id = fig.id + '-physik';
                sec.appendChild(lbl);
                sec.appendChild(list);
                body.insertBefore(sec, body.firstChild);
            }
        }
    });
}

// Fuellt die Physik-Sektionen der rechten Seitenleisten: pro .aspekt-figur
// werden die in data-eqs genannten Gleichungen UNNUMMERIERT gerendert —
// LaTeX-Quelle aus window.eq_latex (s. chapters.js::captureEqLatex, vor dem
// MathJax-Typeset vom rohen Kapitel-HTML erfasst) als \[...\] neu gesetzt,
// ohne Formelnummer, optisch an die Stand-alone-Vorlagen angelehnt. So
// steht wirklich nur die Formel, die zur aktuellen Figur an der aktuellen
// Skriptstelle gehoert. Laeuft erst, nachdem MathJax fertig ist (aufgerufen
// aus chapters.js::typesetAfterLoad, analog window.resolve_eq_refs).
// Idempotent via dataset.filled; gibt das Typeset-Promise zurueck.
function fill_physik_panels() {
    const src = window.eq_latex || {};
    const jobs = [];
    document.querySelectorAll('.aspekt-figur[data-eqs]').forEach(fig => {
        const box = fig.querySelector('.physik-list');
        if (!box || box.dataset.filled) return;
        const want = fig.dataset.eqs.trim().split(/\s+/);
        let any = false;
        want.forEach(key => {
            const displayMath = src[key];
            if (!displayMath) return;
            const el = document.createElement('div');
            el.className = 'physik-eq';
            el.textContent = displayMath;   // schon \[...\] bzw. \begin{align*}…\end{align*}
            box.appendChild(el);
            any = true;
        });
        if (any) { box.dataset.filled = '1'; jobs.push(box); }
    });
    if (jobs.length && window.MathJax && window.MathJax.typesetPromise) {
        return window.MathJax.typesetPromise(jobs);
    }
}
window.fill_physik_panels = fill_physik_panels;

// Nach init_numbering: Nummer der zugehoerigen statischen Abbildung (data-figref)
// in die interaktive Bildunterschrift uebernehmen (am Bildschirm sichtbar).
function label_aspekt_figuren() {
    document.querySelectorAll('.aspekt-figur[data-figref]').forEach(fig => {
        const ref = document.getElementById(fig.dataset.figref);
        const label = ref && ref.querySelector('.fig-label');
        const cap = fig.querySelector('.aspekt-caption');
        if (!label || !cap) return;
        let badge = cap.querySelector(':scope > .fig-label');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'fig-label';
            cap.insertBefore(document.createTextNode(' '), cap.firstChild);
            cap.insertBefore(badge, cap.firstChild);
        }
        badge.textContent = label.textContent;
    });
}

// Figuren laden (Seiteneffekt: Registrierung von updateN/animateN/clearN).
// Seit v1.7 ist Kapitel 1.4 rein statisch (v0.13-Abbildungen, keine
// interaktiven gcN-Container). Die fig_NN-Module + Kreisbewegung-Figur
// bleiben auf der Platte und werden schrittweise wieder eingebunden, sobald
// die entsprechenden interaktiven Grafiken zurueckkehren — dann hier die
// Imports wieder aktivieren:
//   import './figures/fig_1.js';
//   import './figures/fig_3.js';
//   import './figures/fig_4.js';
//   import './figures/fig_5.js';
//   import './figures/fig_6.js';
//   import './figures/fig_8.js';
//   import './figures/fig_9.js';
//   import { initKreisbewegung } from './figures/kreisbewegung/ui.js';

// Zentrales Event-Binding (Stage 2): Inline-Handler sind durch data-action-
// Attribute ersetzt; ein delegierter Listener je Event-Typ dispatcht an die
// globalen Funktionen. data-event="change" markiert <select>/Radio, die wie
// bisher nur auf change (nicht input) reagieren sollen.
function fig_call(prefix, fig, arg) {
    const fn = window[prefix + fig];
    if (!fn) return;
    if (arg !== undefined && arg !== null && arg !== "") fn(arg);
    else fn();
}

function bind_events() {
    document.addEventListener("click", dispatch_click);
    document.addEventListener("input", dispatch_input);
    document.addEventListener("change", dispatch_change);
    // Escape schliesst das Einstellungen-Popover (und andere Einblendungen,
    // die close_* anbieten), ohne dass ein expliziter Schliessen-Klick noetig ist.
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { close_settings(); close_print_menu(); beende_markiermodus(); schliesse_notizbuch(); }
    });
}

function dispatch_input(e) {
    const el = e.target.closest("[data-action]");
    if (!el || el.dataset.event === "change") return;
    if (el.dataset.action === "update") fig_call("update", el.dataset.fig, el.dataset.arg);
    else if (el.dataset.action === "animate") fig_call("animate", el.dataset.fig);
    else if (el.dataset.action === "toc_search") toc_filter(el.value);
}

function dispatch_change(e) {
    const el = e.target.closest("[data-action]");
    if (!el || el.dataset.event !== "change") return;
    if (el.dataset.action === "update") fig_call("update", el.dataset.fig, el.dataset.arg);
}

function dispatch_click(e) {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    switch (el.dataset.action) {
        case "toc": toc(); break;
        case "init_print": init_print(); break;
        case "toggle_print_menu": toggle_print_menu(); break;
        case "close_print_menu": close_print_menu(); break;
        case "print_scope": print_scope(el.dataset.arg); break;
        case "kontakt": kontakt(); break;
        case "adjust_text_size": adjust_text_size(parseInt(el.dataset.step, 10) || 0); break;
        case "set_width_mode": set_width_mode(el.dataset.mode); break;
        case "set_palette": set_palette(el.dataset.palette); break;
        case "toggle_darkmode": toggle_darkmode(); break;
        case "toggle_settings": toggle_settings(); break;
        case "close_settings": close_settings(); break;
        case "close_zoom": close_zoom(); break;
        case "test": test(); break;
        case "reload-mathjax": reload_mathjax(); break;
        case "reset": reset(); break;
        case "clear": fig_call("clear", el.dataset.fig); break;
        case "zoom": zoom(el.parentElement.parentElement); break;
        case "pause-animate": pause(el); fig_call("animate", el.dataset.fig); break;
        case "hide": hide(el.dataset.target); break;
        case "toggle_panel": toggle_panel(el); break;
        case "toggle_footnote": toggle_footnote(el); break;
        case "toggle_aspekt": toggle_aspekt(el); break;
        case "close_aspekt_overlay": if (e.target === el) close_aspekt_overlay(); break;
        case "toggle_analyse": toggle_analyse(el); break;
        case "toggle_panel_left": toggle_panel_left(el); break;
        case "toggle_drawer": toggle_drawer(); break;
        case "close_drawer": close_drawer(); break;
        case "chapter_prev": chapter_prev(); break;
        case "chapter_next": chapter_next(); break;
        case "goto_page": goto_page(el.dataset.arg); break;
        case "suche": suche_oeffnen(); break;
        case "markiermodus": toggle_markiermodus(); break;
        case "marker_farbe": set_marker_farbe(el.dataset.arg); break;
        case "marker_reichweite": set_marker_reichweite(el.dataset.arg); break;
        case "marker_farbleiste": set_marker_farbleiste(el.dataset.arg); break;
        case "druck_markierungen": toggle_druck_markierungen(); break;
        case "marker_einstellung": marker_einstellung(el); break;
        case "notizbuch": toggle_notizbuch(); break;
        case "notizbuch_eintrag":
        case "notizbuch_zurueck":
        case "notizbuch_zurueck_weg":
        case "notizbuch_farben":
        case "notizbuch_farbe":
        case "notizbuch_satz":
        case "notiz_bearbeiten":
        case "notiz_frei":
        case "notiz_tag": notizbuch_aktion(el); break;
        case "randnotiz_bearbeiten":
        case "randnotiz_symbol":
        case "randnotiz_zu": randnotiz_aktion(el); break;
        case "marker_rueckgaengig": rueckgaengig(); break;
        case "marker_auswahl": markiere_auswahl(el.dataset.arg); break;
        default: break;
    }
}

// ── Seitenweises Setzen (BACKLOG P22-3c) ────────────────────────────────────
// Beim Start wird nur die AKTIVE Seite gesetzt, der Rest beim Blaettern. Vorher
// lief MathJax ueber alle 137 Seiten, obwohl immer nur eine sichtbar ist.
//
// Der Druck-Tab ist ausgenommen: print.js klont #container, und im Ausdruck
// muessen ALLE Seiten gesetzt sein -- dort bleibt es beim Voll-Lauf
// (reload_mathjax), der zugleich jede Seite als gesetzt markiert.
const istDruckTab = new URLSearchParams(location.search).get("print") === "true";

function startlauf() {
    if (istDruckTab) return reload_mathjax();
    return typeset_seite(seitenElement(getCurrentPage()));
}

function seitenElement(page) { return page ? page.el : null; }

// Beim Seitenwechsel die neue Seite nachsetzen. typeset_seite() ist gegen
// Doppelaufrufe abgesichert (data-typeset am Seitenknoten), der Aufruf darf
// also bedenkenlos bei jedem Wechsel kommen. Delegiert am document, weil
// pages.js den Wechsel als CustomEvent meldet (kein Import, s. src/CLAUDE.md).
document.addEventListener("pagechange", (event) => {
    if (istDruckTab) return;
    typeset_seite(seitenElement(event.detail && event.detail.page));
});

// ── Ladeblende (BACKLOG P23-1) ──────────────────────────────────────────────
// #paper bleibt verdeckt, bis der Startzustand steht. Bewusst HIER geschaltet
// und nicht als Klasse im ausgelieferten HTML: laedt das Modul nicht (alter
// Browser, Netzfehler, Syntaxfehler), bleibt der Inhalt sichtbar statt hinter
// einer Blende, die niemand mehr wegnimmt.
const LADEBLENDE_NOTAUS_MS = 20000;
let ladeblendeNotaus = null;

function ladeblende_an() {
    const el = ge("app_loading");
    if (!el) return;
    document.body.classList.add("app-loading");
    el.hidden = false;
    const paper = ge("paper");
    if (paper) paper.setAttribute("aria-busy", "true");
    // NOTAUS: was auch immer in init() schiefgeht (fehlendes Fragment,
    // MathJax-CDN nicht erreichbar, Ausnahme in einer Figur) -- nach dieser
    // Frist wird die Blende bedingungslos entfernt. Eine Ladeanzeige, die
    // haengen bleibt, ist schlimmer als der Zustand, den sie verdeckt.
    ladeblendeNotaus = setTimeout(() => {
        console.warn("[start] Startzustand nach " + (LADEBLENDE_NOTAUS_MS / 1000) +
                     " s nicht fertig -- Ladeblende wird trotzdem entfernt.");
        ladeblende_aus();
    }, LADEBLENDE_NOTAUS_MS);
}

function ladeblende_aus() {
    if (ladeblendeNotaus) { clearTimeout(ladeblendeNotaus); ladeblendeNotaus = null; }
    const el = ge("app_loading");
    if (el) el.hidden = true;
    document.body.classList.remove("app-loading");
    const paper = ge("paper");
    if (paper) paper.removeAttribute("aria-busy");
}

// Vorwort (ch_00_vorwort.html): \aktuellesSemester rechnet der Druck aus dem
// Datum (ab Juli das neue Wintersemester), \today wird im WIP zur Version
// der Kopfleiste. Beides nach loadChapters(), vor dem ersten Typeset.
function fill_vorwort_platzhalter() {
    const d = new Date(), j = d.getFullYear();
    const semester = d.getMonth() + 1 > 6 ? `Wintersemester ${j}/${j + 1}` : `Wintersemester ${j - 1}/${j}`;
    document.querySelectorAll('.aktuelles-semester').forEach(e => { e.textContent = semester; });
    const v = document.getElementById('header_version');
    document.querySelectorAll('.skript-version').forEach(e => { e.textContent = v ? 'Version ' + v.textContent.trim() : ''; });
}

async function init() {
    ladeblende_an();
    bind_events();
    init_text_size_controls();
    init_width_mode();
    init_palette();
    init_marker();        // Markiermodus + Markierleiste (P13)
    init_marker_formel(); // Formel-Lock (P13-3) — VOR marker_wort, s. marker_formel.js
    init_marker_wort();   // Wort-Lock: Ziehen/Tippen markiert (P13-2)
    init_marker_speicher();   // laden/speichern, je gesetzter Seite herstellen (P13-4)
    init_marker_auswahl();    // Farbleiste bei Auswahl (B2) + Enter im Modus (P13-5/6)
    init_marker_einstellungen();  // Sichern, Alle löschen, verwaiste (P13-9)
    init_notizbuch();     // Notizbuch-Ansicht (P13-N1)
    // Kapitel-Fragmente holen + injizieren + flachen, BEVOR irgendetwas auf
    // den Kapitel-DOM loslaeuft (highlight boxes, paginate, toc, shell,
    // figure panels, numbering). await, damit die Injektion steht.
    await loadChapters();
    fill_vorwort_platzhalter();
    generate_highlight_boxes();
    safari_bug();
    // paginate() muss vor generate_toc()/init_shell() laufen: beide lesen das
    // Seitenregister (h2/h3 -> .chapter-page) auf, das paginate() aufbaut.
    paginate();
    init_stichwortverzeichnis();   // braucht das Seitenregister (Abschnittsnummern)
    generate_toc();
    init_figure_panels();
    init_footnotes();
    init_aspekt_figuren();
    init_numbering();
    label_aspekt_figuren();   // Nummer der statischen Abb. in die interaktive Bildunterschrift
    // Suchindex: nach Nummerierung und Bildunterschriften, VOR dem ersten
    // MathJax-Lauf (Inline-Formeln noch als TeX-Quelle lesbar)
    init_suche();
    init_suche_tasten();
    // Farb-Nennungen der persistenten Palette in die (gerade gebauten) Captions
    // setzen, BEVOR MathJax typesetAfterLoad() läuft (die reinen Wort-Spans
    // fasst MathJax nicht an). init_palette() lief früher, fand noch keine
    // .farbwort → no-op; hier sind die Captions da.
    apply_farbwoerter();
    // NACH init_numbering: die Schiene („Auf dieser Seite") liest .highlight_box_title,
    // das init_numbering erst setzt. Stand init_shell() bisher UEBER init_numbering(),
    // zeigte die Schiene beim ersten Laden nur den Box-Typ („Beispiel") ohne
    // Nummer/Titel (s. BACKLOG P5). paginate() bleibt vorher (Seitenregister).
    init_shell();
    init_notiz_rand();    // Notizkarten am Rand der aktiven Seite (P13-N3b), nach der Shell
    // Auto-Zentrierung des Papierbereichs (nach init_shell, Layout steht);
    // center.js staffelt selbst per rAF, damit der Überlauf messbar ist.
    // Tooltips zuletzt: der Listener haengt delegiert an document und deckt
    // damit auch alles ab, was init_aspekt_figuren() erst zur Laufzeit baut.
    init_tooltips();
    init_center();
    // Kopfhoehe als CSS-Variable bereitstellen (core.js::kopf_hoehe). Nach
    // init_shell(), weil die Leiste erst dann ihre endgueltige Hoehe hat; bei
    // Groessenaenderung nachziehen, damit das Einrasten der Figuren (P27) und
    // die Sprungziele denselben Abstand behalten.
    kopf_hoehe();
    window.addEventListener("resize", kopf_hoehe, { passive: true });
    // Injizierte Formeln re-typesetzen, sobald MathJax bereit ist (Gate wie
    // numbering.js). renumber laeuft ueber reload_mathjax mit.
    // Die Ladeblende faellt, wenn dieser Lauf durch ist -- dann steht die
    // richtige Seite mit gesetzten Formeln da. Frueher (direkt nach paginate())
    // waere theoretisch moeglich, bringt aber nichts: der Hauptthread ist bis
    // zum Ende des Typesets ohnehin belegt, es gaebe also nur ein Zwischenbild
    // mit rohem LaTeX. .catch/.finally, damit ein Fehler im Typeset die Blende
    // nicht stehen laesst (der Notaus-Timer greift sonst erst nach 20 s).
    typesetAfterLoad(startlauf).finally(ladeblende_aus);
    offsetAnchor();
    make_static();
    if(interaktiv) {
        update_all();
        // initKreisbewegung() entfaellt v1.7 (kein gc10-Container mehr in
        // Kapitel 1.4); s. auskommentierte Imports oben.
    }
    from_qr();
    check_print();
}

// afterprint: Druck-Parameter aus der URL entfernen (wie im Original auf
// Top-Level registriert, vor init -- Reihenfolge fuer diese Listener unkritisch).
window.addEventListener('afterprint', (event) => {
    window.history.replaceState(null, null, window.location.pathname);
});
window.addEventListener("hashchange", offsetAnchor);

// Seitenbewusste Sprungmarken: das Skript zeigt immer nur eine .chapter-page,
// ein reiner #anker-Link wuerde bei einem Ziel auf einer anderen Seite ins
// Leere laufen. Daher zentral abfangen -- erst die Zielseite einblenden, dann
// zum Element scrollen. Deckt alle Querverweise ab (Abbildung/Abschnitt/Formel)
// und bleibt gueltig fuer alles, was kuenftig #-Links erzeugt.
document.addEventListener('click', (event) => {
    const a = event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!a) return;
    const raw = a.getAttribute('href').slice(1);
    if (!raw) return;
    const id = decodeURIComponent(raw);
    // Ziel ist entweder ein Element mit dieser id (Abbildung #fig-…, Formel
    // #eq-…) ODER eine Seite, die ihre id nur als data-page-id traegt
    // (Abschnitts-Links #p-1-4-5 -- pages.js setzt kein id-Attribut). Beide
    // Faelle abdecken, sonst navigieren Abschnitts-Links nicht.
    let target = document.getElementById(id);
    // Zeigt der Verweis auf eine Abbildung, die am BILDSCHIRM unsichtbar ist
    // (class="nur-druck" — der Druck-Fallback einer interaktiven Figur), dann
    // auf die interaktive Figur ausweichen, die sie ersetzt: sie traegt die
    // Zuordnung als data-figref. Ohne das lieferte getBoundingClientRect() des
    // versteckten Elements ein Null-Rechteck, und der Sprung landete am
    // Seitenanfang statt bei der Abbildung (Nutzermeldung 2026-08-31: "auch
    // spruenge ueber marken im text funktionieren nicht zuverlaessig ... siehe
    // Abbildung 1.5 bis Abbildung 1.7").
    if (target && !target.offsetParent && getComputedStyle(target).display === 'none') {
        const ersatz = document.querySelector('.aspekt-figur[data-figref="' +
            (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
        if (ersatz) target = ersatz;
    }
    const pageEl = (target && target.closest('.chapter-page'))
        || document.querySelector('.chapter-page[data-page-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    // Formelverweis auf eine noch nicht gesetzte Seite: #eq-… legt MathJax erst
    // beim Setzen an (seitenweises Setzen, P22-3c), also weder Element noch
    // Seite gefunden. Die Seite steht in window.eq_labels (aus der Quelle,
    // numbering.js) -- hinwechseln und nach dem Satz springen. Vorher setzte
    // der Klick nur den Hash (19 von 103 Verweisen, BACKLOG P5-9).
    if (!target && !pageEl && id.startsWith('eq-')) {
        const info = (window.eq_labels || {})[id.slice(3)];
        const zielSeite = info && info.seite && document.querySelector('.chapter-page[data-page-id="' +
            (window.CSS && CSS.escape ? CSS.escape(info.seite) : info.seite) + '"]');
        if (!zielSeite) return;
        event.preventDefault();
        showPage(info.seite);
        typeset_seite(zielSeite).then(() => {
            const formel = document.getElementById(id);
            if (formel) scrollToAnchor(formel);
        });
        return;
    }
    if (!target && !pageEl) return;
    event.preventDefault();
    if (pageEl && pageEl.dataset.pageId) showPage(pageEl.dataset.pageId);
    // Ist das Ziel ein Element innerhalb der Seite (nicht die Seite selbst),
    // dorthin scrollen — mit der Oberkante dicht unter die klebende Kopfleiste
    // (ui.js::scrollToAnchor). Vorher stand hier scrollIntoView({block:
    // 'center'}) plus ein blindes offsetAnchor(): das ZENTRIERT das Ziel, und
    // eine Box, die hoeher ist als das Fenster, verliert dabei ihren Anfang
    // nach oben aus dem Bild. Betraf beide Sprungarten gleichermassen — die
    // Schiene ("1.2.5 Kraeftezerlegung 2 springt zu tief") und die
    // Querverweise im Fliesstext ("siehe Abbildung 1.5").
    if (target && target !== pageEl) scrollToAnchor(target);
});

init();