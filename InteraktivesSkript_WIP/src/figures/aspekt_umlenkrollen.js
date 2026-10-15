// aspekt_umlenkrollen.js — interaktive Aspekt-Figur des umlenkrollen-Motors:
// Abb. 1.25 „Zwei Umlenkrollen und drei Massen" in Abschnitt 1.2.7
// (Beispielbox „Zwei Umlenkrollen und drei Massen", BACKLOG P12-E2).
//
// Eine Szene: Decke, zwei Rollen, m1 links und m3 rechts am Seil, m2 haengt
// dazwischen. Die Lage von m2 und die Seilwinkel folgen aus dem
// Kraeftegleichgewicht (Cosinus-Satz im Kraeftedreieck) — es laeuft nichts ab,
// jeder Reglerzug zeigt sofort den neuen Gleichgewichtszustand.
//
// ASPEKT (Nutzerentscheidung 2026-10-15, P12-E2):
//   * Kraefte + Zerlegung: Gewichtskraefte, Seilkraefte und die x/y-Zerlegung
//     der beiden Seilkraefte an m2, dazu die Winkel α1/α3. Der Beispieltext
//     sagt genau das: „kann nur die y-Komponente der Seilkraft die
//     Gewichtskraft der Masse m2 kompensieren". Drei Schalter, damit man
//     schrittweise aufdecken kann; Start mit F_G und F_S an, Zerlegung aus.
//   * Regler: nur m1, m2, m3. Rollenabstand und Seillaenge fest auf dem
//     Sim-Standard (40 cm / 50 cm) — der Text handelt vom Massenverhaeltnis.
//   * Startwerte symmetrisch wie Abbildung und Text („zwei gleiche Massen
//     aussen und eine groessere Masse in der Mitte"): m1 = m3 = 1,5 kg,
//     m2 = 2,0 kg. Die Sim startet asymmetrisch (1,9 / 2,0 / 1,2).
//   * Analyse: Werte (inkl. der drei Gewichtskraefte, Nutzerwunsch
//     2026-10-15) UND Formeln (Kraeftegleichgewicht, Cosinus-Satz,
//     Dreiecksungleichung). Die Formeln hat das Druckskript nicht ->
//     „didaktischer Zusatz", P21-Eintrag (chapters/CLAUDE.md).
//
// VORLAGE (Kaskade, s. INTERAKTIVE_ASPEKT_FIGUREN.md §0a):
//   1. aspekt_ableitung.js — gleiches Interaktionsmuster (zeitlos, nur
//      Regler + Schalter, keine Ablaufleiste): Factory, Lupe in der Szene,
//      Steuerzeilen (vis-control-row) mit Klick auf die ganze Zeile.
//      Panel-Markup (Analyse, Legende) wie aspekt_atwood.js.
//   2. Stand-alone-Sim (Input/Simulationen/Project_3massen_umlenkrollen_
//      simulation v1.2.7): Szene, Kraefte, Winkel, Analyse und Formelblock
//      sind ihre — der Motor (src/figures/umlenkrollen/) zeichnet. Aus ihrer
//      ui.js (nicht portiert) ist nur nachgebaut, was die Figur braucht
//      (update() -> zeichne()).
//   3. Statische Abb. 1.25 (bilder/kraftverteilung.png) gibt den Startzustand
//      vor (symmetrisch). Farben: s. aspekt_umlenkrollen.css.
//
// BEWUSSTE ABWEICHUNGEN von der Sim:
//   * m2 per Regler statt per ±-Stepper — alle drei Massen gleich bedienbar.
//   * Kein Raster-Schalter, kein Schalter fuer die Komponentenwerte (die
//     Zahlen stehen im Analyse-Panel), kein Zoom-Readout.
//   * Ausschnitt statt der 900er-Buehne (umlenkrollen/constants.js, PORT 2).
//   * Ohne Gleichgewicht steht der Hinweis zusaetzlich mitten in der Szene
//     (Sim: nur im Analyse-Panel, s. Kommentar in der Factory).

import { store } from './umlenkrollen/state.js';
import { computeEquilibrium } from './umlenkrollen/physics.js';
import { drawBackground, updateScene, updateAnalysis, fitViewBox, fmt } from './umlenkrollen/render.js';
import {
    PIXELS_PER_CM, SVG_CENTER_X, PULLEY_DIST_CM, ROPE_LEN_CM,
    VIEW_X, VIEW_W, VIEW_H, PULLEY_Y, PULLEY_RADIUS,
} from './umlenkrollen/constants.js';
import { createRuntime } from './umlenkrollen/runtime.js';
import { ge } from '../core.js';

// Bereiche wie die Sim (m1/m3 Regler, m2 Stepper 0,1 kg), Startwerte s. Kopf.
const M_OUT_MIN = 1, M_OUT_MAX = 3, M_OUT_STEP = 0.01;
const M2_MIN = 1, M2_MAX = 4, M2_STEP = 0.1;
const M1_DEFAULT = 1.5, M2_DEFAULT = 2.0, M3_DEFAULT = 1.5;

// ── Szene ── 1:1 das main_svg der Sim (Geometrie, Z-Ordnung); nur die harten
// Farben stehen im CSS. Neu: <g id="ur_content_group"> um alles Bewegliche —
// der Zoom misst nur diese Gruppe (render.js PORT 7). Marker-IDs tragen den
// ur_-Platzhalter und werden mit dem ganzen Skelett prefixt. Das
// Koordinatensystem sitzt im Ausschnitt oben links (Sim: unten links bei
// x = 50, ausserhalb des Ausschnitts), zwischen Decke und linkem Seil.
const SVG_SCENE = `
<svg id="ur_main_svg" viewBox="${VIEW_X} 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="xMidYMin meet" class="aspekt-svg">
  <defs>
    <marker id="ur_arrowhead-gravity" markerWidth="5" markerHeight="3.5" refX="0" refY="1.75" orient="auto"><polygon points="0 0, 5 1.75, 0 3.5"/></marker>
    <marker id="ur_arrowhead-tension" markerWidth="5" markerHeight="3.5" refX="0" refY="1.75" orient="auto"><polygon points="0 0, 5 1.75, 0 3.5"/></marker>
    <marker id="ur_arrowhead-comp-h"  markerWidth="5" markerHeight="3.5" refX="0" refY="1.75" orient="auto"><polygon points="0 0, 5 1.75, 0 3.5"/></marker>
    <marker id="ur_arrowhead-comp-v"  markerWidth="5" markerHeight="3.5" refX="0" refY="1.75" orient="auto"><polygon points="0 0, 5 1.75, 0 3.5"/></marker>
    <marker id="ur_arrowhead-coords"  markerWidth="5" markerHeight="3.5" refX="0" refY="1.75" orient="auto"><polygon points="0 0, 5 1.75, 0 3.5"/></marker>
  </defs>
  <rect id="ur_ceiling" x="${VIEW_X}" y="20" width="${VIEW_W}" height="20"/>
  <polygon id="ur_pulley_mount_left"/>
  <polygon id="ur_pulley_mount_right"/>
  <circle id="ur_pulley_left" cx="250" cy="${PULLEY_Y}" r="${PULLEY_RADIUS}"/>
  <circle id="ur_pulley_right" cx="650" cy="${PULLEY_Y}" r="${PULLEY_RADIUS}"/>
  <circle id="ur_pulley_left_center" cx="250" cy="${PULLEY_Y}" r="3"/>
  <circle id="ur_pulley_right_center" cx="650" cy="${PULLEY_Y}" r="3"/>
  <g id="ur_content_group">
    <path id="ur_rope" fill="none" d=""/>
    <g id="ur_mass_left_group"><rect id="ur_mass_left" width="50" height="50" ry="4"/><text id="ur_mass_left_label" class="ur-mass-label" x="25" y="25" text-anchor="middle" dominant-baseline="middle"></text></g>
    <g id="ur_mass_right_group"><rect id="ur_mass_right" width="50" height="50" ry="4"/><text id="ur_mass_right_label" class="ur-mass-label" x="25" y="25" text-anchor="middle" dominant-baseline="middle"></text></g>
    <g id="ur_mass_middle_group"><rect id="ur_mass_middle" width="50" height="50" ry="4"/><text id="ur_mass_middle_label" class="ur-mass-label" x="25" y="25" text-anchor="middle" dominant-baseline="middle"></text></g>
    <g id="ur_force_vectors_group"></g>
    <g id="ur_angle_group"></g>
  </g>
  <g id="ur_coordinate_system_group">
    <line x1="140" y1="150" x2="190" y2="150" class="coordinate-axis" marker-end="url(#ur_arrowhead-coords)"/>
    <line x1="140" y1="150" x2="140" y2="100" class="coordinate-axis" marker-end="url(#ur_arrowhead-coords)"/>
    <text x="207" y="150" class="coordinate-label coordinate-label-x" text-anchor="start" dominant-baseline="middle"></text>
    <text x="140" y="82" class="coordinate-label coordinate-label-y" text-anchor="middle" dominant-baseline="auto"></text>
  </g>
</svg>`;

// ── Linkes Bedien-Panel ── drei Massen-Regler, drei Schalter, Annahmen,
// Legende (Farben wie Abb. 1.24, s. CSS).
const sliderRow = (key, label, min, max, step, val) => `
    <div class="slider-label">${label}</div>
    <div class="slider-row">
      <input id="ur_${key}_slider" type="range" min="${min}" max="${max}" step="${step}" value="${val}">
      <span class="slider-val" id="ur_${key}_value"></span>
    </div>`;
const ctrlRow = (key, cls, label, on) => `
    <div class="vis-control-row" id="ur_row_${key}">
      <input type="checkbox" id="ur_tog_${key}"${on ? ' checked' : ''}>
      <span class="vis-control-label ${cls}">${label}</span>
    </div>`;

const PANEL_LEFT = `
<div class="aspekt-panel aspekt-panel-left">
  <div class="panel-section">
    <div class="panel-label">Parameter</div>
    ${sliderRow('m1', 'Masse links \\(m_1\\)', M_OUT_MIN, M_OUT_MAX, M_OUT_STEP, M1_DEFAULT)}
    ${sliderRow('m2', 'Masse Mitte \\(m_2\\)', M2_MIN, M2_MAX, M2_STEP, M2_DEFAULT)}
    ${sliderRow('m3', 'Masse rechts \\(m_3\\)', M_OUT_MIN, M_OUT_MAX, M_OUT_STEP, M3_DEFAULT)}
    <div class="ur-hinweis">Annahmen: ideales (masseloses) Seil, reibungsfreie Rollen.</div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Darstellung</div>
    ${ctrlRow('gravity', 'ur-label-fg', 'Gewichtskräfte \\(\\vec F_G\\)', true)}
    ${ctrlRow('tension', 'ur-label-fs', 'Seilkräfte \\(\\vec F_S\\)', true)}
    ${ctrlRow('components', 'ur-label-comp', 'Zerlegung in \\(x\\) und \\(y\\)', false)}
  </div>
  <div class="panel-section">
    <div class="panel-label">Legende</div>
    <div class="legend-grid">
      <div class="legend-swatch" data-c="ur-fg"></div><div class="legend-label">Gewichtskraft \\(\\vec F_G\\)</div>
      <div class="legend-swatch" data-c="ur-fs"></div><div class="legend-label">Seilkraft \\(\\vec F_S\\)</div>
      <div class="legend-swatch" data-c="ur-ch"></div><div class="legend-label">\\(x\\)-Komponente</div>
      <div class="legend-swatch" data-c="ur-cv"></div><div class="legend-label">\\(y\\)-Komponente</div>
    </div>
  </div>
</div>`;

// ── Rechtes Analyse-Panel ── Wertzellen mit den MOTOR-IDs, updateAnalysis()
// fuellt sie; der Formelblock ist der der Sim (statisch, unnummeriert).
const PANEL_RIGHT = `
<div class="aspekt-panel aspekt-panel-right">
  <button type="button" class="panel-header" data-action="toggle_analyse" aria-expanded="true" data-tip="Analyse ein-/ausklappen">
    <svg class="ph-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4 L8 8 L3 12"/><path d="M8 4 L13 8 L8 12"/></svg>
    <span class="ph-label">Analyse</span>
  </button>
  <div class="panel-body">
    <div class="panel-section">
      <div class="panel-label">Gleichgewichtsanalyse</div>
      <div class="analysis-grid">
        <div class="analysis-cell key">Gewichtskraft \\(F_{G,1}\\)</div>     <div class="analysis-cell val" id="ur_gravity1_value"></div>
        <div class="analysis-cell key">Gewichtskraft \\(F_{G,2}\\)</div>     <div class="analysis-cell val" id="ur_gravity2_value"></div>
        <div class="analysis-cell key">Gewichtskraft \\(F_{G,3}\\)</div>     <div class="analysis-cell val" id="ur_gravity3_value"></div>
        <div class="analysis-cell key">Seilkraft links \\(F_{S,1}\\)</div>      <div class="analysis-cell val" id="ur_left_force"></div>
        <div class="analysis-cell key">Winkel links \\(\\alpha_1\\)</div>       <div class="analysis-cell val" id="ur_left_angle"></div>
        <div class="analysis-cell key">Seilkraft rechts \\(F_{S,3}\\)</div>     <div class="analysis-cell val" id="ur_right_force"></div>
        <div class="analysis-cell key">Winkel rechts \\(\\alpha_3\\)</div>      <div class="analysis-cell val" id="ur_right_angle"></div>
        <div class="analysis-cell key">Vertikalkräfte auf \\(m_2\\)</div>       <div class="analysis-cell val" id="ur_vertical_forces_value"></div>
        <div class="analysis-cell key">Horizontalkräfte auf \\(m_2\\)</div>     <div class="analysis-cell val" id="ur_horizontal_forces_value"></div>
      </div>
      <div class="ur-hinweis">Winkel \\(\\alpha\\) gegen die Horizontale.</div>
      <div class="ur-warnung" id="ur_equilibrium_warning" role="status">Kein statisches Gleichgewicht möglich!</div>
    </div>
    <div class="panel-section">
      <div class="panel-label">Physik</div>
      <div class="formula-box">
        <div class="formula-box-cap">Kräftegleichgewicht an \\(m_2\\)</div>
        <div class="ur-formel-note">Erstes Newton'sches Gesetz: ist \\(m_2\\) in Ruhe, so ist die Summe aller Kräfte auf \\(m_2\\) null.</div>
        <div>\\[\\vec F_{S,\\mathrm{li}}+\\vec F_{S,\\mathrm{re}}+\\vec F_{G,2}=\\vec 0\\]</div>
        <div class="ur-formel-note">Beträge (masseloses Seil, reibungsfreie Rollen — die Seilkraft ist auf jeder Seite überall gleich):</div>
        <div>\\[F_{S,\\mathrm{li}}=F_{S,1}=m_1 g\\]</div>
        <div>\\[F_{S,\\mathrm{re}}=F_{S,3}=m_3 g\\]</div>
        <div>\\[F_{G,2}=m_2 g\\]</div>
        <div class="ur-formel-note">Winkel \\(\\gamma\\) gegen die Senkrechte (Cosinus-Satz im Kräftedreieck), \\(\\alpha = 90^\\circ-\\gamma\\):</div>
        <div>\\[\\cos\\gamma_1=\\frac{F_{S,1}^2+F_{G,2}^2-F_{S,3}^2}{2\\,F_{S,1}F_{G,2}}\\]</div>
        <div>\\[\\cos\\gamma_3=\\frac{F_{S,3}^2+F_{G,2}^2-F_{S,1}^2}{2\\,F_{S,3}F_{G,2}}\\]</div>
        <div class="ur-formel-note">Gleichgewicht gibt es nur, wenn die drei Kräfte ein Dreieck bilden können:</div>
        <div>\\[F_{S,1}+F_{S,3}>F_{G,2}>\\left|F_{S,1}-F_{S,3}\\right|\\]</div>
      </div>
    </div>
  </div>
</div>`;

// ── Factory ─────────────────────────────────────────────────────────────────
export function buildUmlenkrollenFig(fig) {
    if (fig.dataset.built) return;
    fig.dataset.built = '1';

    const rt = createRuntime();
    const p = rt.prefix;

    const scene = document.createElement('div');
    fig.appendChild(scene);
    // EIN globaler Replace prefixt das ganze Skelett inkl. Marker-Referenzen.
    scene.innerHTML = (
        `<div class="aspekt-body">${PANEL_LEFT}` +
        `<div class="aspekt-main"><div class="aspekt-main-content">` +
        `<div class="aspekt-scene">${SVG_SCENE}</div></div></div>` +
        `${PANEL_RIGHT}</div>`
    ).replace(/ur_/g, p);
    rt.bindDom();

    // Lupe in der Szene (keine Ablaufleiste, wie Abb. 1.15).
    const lupe = document.createElement('button');
    lupe.type = 'button';
    lupe.className = 'aspekt-lupe';
    lupe.dataset.action = 'toggle_aspekt';
    lupe.setAttribute('aria-label', 'Figur vergrößern');
    lupe.dataset.tip = 'Figur vergrößern';
    lupe.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M21 21l-5.2-5.2"/></svg>';
    scene.querySelector('.aspekt-scene').appendChild(lupe);

    // Hinweis IN der Szene, wenn es kein Gleichgewicht gibt: die Sim zeigt ihn
    // nur im Analyse-Panel — das ist hier einklappbar (und in der schmalen
    // Lupe ausgeblendet), die leere Szene bliebe dann unerklaert.
    const warnung = document.createElement('div');
    warnung.className = 'ur-szenen-warnung';
    warnung.setAttribute('role', 'status');
    warnung.hidden = true;
    scene.querySelector('.aspekt-scene').appendChild(warnung);

    if (fig.dataset.caption) {
        const cap = document.createElement('div');
        cap.className = 'aspekt-caption';
        cap.innerHTML = fig.dataset.caption;
        scene.querySelector('.aspekt-body').appendChild(cap);
    }

    const sl = { m1: ge(p + 'm1_slider'), m2: ge(p + 'm2_slider'), m3: ge(p + 'm3_slider') };
    const tog = { gravity: ge(p + 'tog_gravity'), tension: ge(p + 'tog_tension'), components: ge(p + 'tog_components') };

    // -- = update() der Sim: Eingaben lesen, Gleichgewicht rechnen, zeichnen,
    //    Analyse fuellen, dann zoomen (nach updateScene steht die bbox fest).
    function zeichne() {
        rt.withStore(() => {
            store.m1 = parseFloat(sl.m1.value);
            store.m2 = parseFloat(sl.m2.value);
            store.m3 = parseFloat(sl.m3.value);
            store.pulleyDistCm = PULLEY_DIST_CM;
            store.ropeLenCm = ROPE_LEN_CM;
            store.showGravity = tog.gravity.checked;
            store.showTension = tog.tension.checked;
            store.showComponents = tog.components.checked;
            const pulleyDist = store.pulleyDistCm * PIXELS_PER_CM;
            store.equilibrium = computeEquilibrium(
                store.m1, store.m2, store.m3,
                SVG_CENTER_X - pulleyDist / 2, SVG_CENTER_X + pulleyDist / 2,
                store.ropeLenCm * PIXELS_PER_CM);
            updateScene();
            updateAnalysis();
            fitViewBox();
            const st = store.equilibrium && store.equilibrium.status;
            warnung.hidden = st === 'ok';
            warnung.textContent = st === 'collision'
                ? 'Kein Gleichgewicht: das Seil ist zu kurz.'
                : 'Kein Gleichgewicht: die drei Kräfte bilden kein Dreieck.';
        });
        ge(p + 'm1_value').textContent = `${fmt(parseFloat(sl.m1.value), 2)} kg`;
        ge(p + 'm2_value').textContent = `${fmt(parseFloat(sl.m2.value), 1)} kg`;
        ge(p + 'm3_value').textContent = `${fmt(parseFloat(sl.m3.value), 2)} kg`;
    }

    Object.values(sl).forEach(s => s.addEventListener('input', zeichne));
    Object.values(tog).forEach(t => t.addEventListener('change', zeichne));
    // Klick auf die Zeile schaltet die Checkbox mit (Vorlagen-Verhalten 1.15).
    for (const key of Object.keys(tog)) {
        const row = ge(p + 'row_' + key), box = tog[key];
        if (!row || !box) continue;
        row.addEventListener('click', e => {
            if (e.target !== box) { box.checked = !box.checked; box.dispatchEvent(new Event('change')); }
        });
    }

    rt.withStore(() => drawBackground());
    zeichne();

    // Neu zeichnen, wann immer sich die gemessenen Label-Boxen aendern: die
    // Kollisionsaufloesung und der Zoom (render.js) messen per getBBox, und
    // das liefert Unsinn, solange die Figur nicht sichtbar ist (Seite noch
    // nicht aufgeschlagen -> display:none) oder die Formeln noch Klartext-
    // Rueckfall sind (MathJax laedt noch). Die anderen Motoren messen nicht
    // und brauchen das deshalb nicht.
    const sichtbar = () => fig.offsetParent !== null || fig.classList.contains('aspekt-im-overlay');
    const spaeter = () => requestAnimationFrame(() => { if (sichtbar()) zeichne(); });
    fig.addEventListener('aspekt-overlay-toggled', spaeter);
    document.addEventListener('pagechange', spaeter);
    let versuche = 0;
    (function nachMathJax() {
        const pr = window.MathJax && window.MathJax.startup && window.MathJax.startup.promise;
        if (pr) pr.then(spaeter);
        else if (++versuche < 300) setTimeout(nachMathJax, 100);
    })();
}
