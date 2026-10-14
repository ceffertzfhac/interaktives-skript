// aspekt_atwood.js — interaktive Aspekt-Figur des atwood-Motors:
// Abb. 1.24 „Atwood'sche Fallmaschine" in Abschnitt 1.2.7 (Beispielbox „Die
// Atwood'sche Fallmaschine", BACKLOG P12-E2).
//
// Links die Szene der Stand-alone-Sim (Decke, Umlenkrolle, Seil, beide Massen,
// Lochblende, Boden, cm-Lineal, Stoppuhr) mit den Kraftpfeilen an beiden
// Massen, rechts das Geschwindigkeit-Zeit-Diagramm v1(t), v2(t). Waehrend die
// Massen laufen, WACHSEN beide Geraden mit.
//
// ASPEKT (Nutzerentscheidung 2026-10-14, P12-E2):
//   * Kraefte AN: Gewichtskraft, Seilkraft und die resultierende Kraft je
//     Masse — der Beispieltext erklaert genau das: Gewichtskraft nach unten,
//     Seilkraft nach oben, beidseitig gleich grosse Seilkraft.
//   * EIN Diagramm v(t) fuer BEIDE Massen (graphCfg mode '1', subject 'both'):
//     zwei Geraden, gleich steil, entgegengesetzt — „die Beschleunigung beider
//     Massen ist betragsmaessig gleich gross", direkt sichtbar.
//   * Regler: nur m1 und m2. Startwerte m1 = 4,8 kg < m2 = 5,2 kg passend zur
//     Bildunterschrift („m2 sei groesser als m1"); die Sim startet umgekehrt
//     (5,2 / 4,8). Starthoehen fest auf dem Sim-Standard (beide 250 cm).
//   * Analyse: nur Live-Werte, KEINE Formeln (keine Aussage, die das
//     Druckskript nicht hat -> kein P21-Eintrag).
//
// VORLAGE (Kaskade, s. INTERAKTIVE_ASPEKT_FIGUREN.md §0a):
//   1. aspekt_freier_fall.js — gleiches Interaktionsmuster (Szene | ein
//      t-Diagramm, Zeit-Regler ODER Play/Pause mit Auto-Stopp, Tempo-Pills,
//      Lupe in der Ablaufleiste, Hover nur im Overlay). Aufbau der Factory,
//      Panel-/Runbar-Markup und Ablaufsteuerung von dort.
//   2. Stand-alone-Sim (Input/Simulationen/Project_atwood_simulation v2.4.0):
//      Szene, Diagramm, Kraftpfeile, Farben und der Ablauf sind ihre — der
//      Motor (src/figures/atwood/) zeichnet, hier steht kein Zeichencode. Aus
//      ihrer ui.js (nicht portiert) ist nur nachgebaut, was die Figur braucht
//      (resetSim -> rebuild(), animate -> frame()).
//   3. Statische Abb. 1.24 (bilder/attwood.png): Rolle oben, m1 links, m2
//      rechts; keine Farben -> Farben aus der Sim (s. aspekt_atwood.css).
//
// BEWUSSTE ABWEICHUNGEN:
//   * Die Kurven wachsen mit der Zeit (Verhalten der Sim, wie Abb. 1.3-1.7).
//   * Zusaetzlicher Zeit-Regler (die Sim laeuft nur ab) — wie alle animierten
//     Aspekt-Figuren, damit man an jeder Stelle anhalten und ablesen kann.
//   * Massenregler setzen die Laufzeit auf 0 und stoppen (Fallstrick #20,
//     Bedienkonvention der Sims: resetSim bei jedem Reglerzug).

import { store } from './atwood/state.js';
import { precompute, interpolateAt } from './atwood/physics.js';
import { drawRuler, drawStopwatchMarks, updateScene, updateGraphs, updateGraphHover, fmt } from './atwood/render.js';
import { Y_MAX_CM, CM_PER_M } from './atwood/constants.js';
import { createRuntime } from './atwood/runtime.js';
import { attachGraphHover } from './kreisbewegung/lib/hover.js';
import { resetOnPlayAfterAutoStop } from './playback.js';
import { ge } from '../core.js';

const M_MIN = 1, M_MAX = 10, M_STEP = 0.1;
const M1_DEFAULT = 4.8, M2_DEFAULT = 5.2;
const T_STEP = 0.01;

// ── Szene (links) ── 1:1 das main_svg der Sim (Geometrie, Z-Ordnung); nur die
// harten Farben stehen im CSS. Die viewBox reicht 24 px weiter nach links als
// in der Sim (-24 statt 0): die Linealzahlen stehen rechtsbuendig links vom
// Lineal (x = 8 … 30) und waren mit der 1,5-fach skalierten Schrift abgeschnitten. Marker-IDs tragen den at_-Platzhalter und
// werden mit dem ganzen Skelett prefixt (url(#at_arr-fg) eingeschlossen).
const SVG_SCENE = `
<svg id="at_main_svg" viewBox="-24 -20 424 520" preserveAspectRatio="xMidYMid meet" class="aspekt-svg">
  <defs>
    <marker id="at_arr-fg" markerWidth="4.95" markerHeight="3.465" refX="0" refY="1.7325" orient="auto"><polygon points="0 0, 4.95 1.7325, 0 3.465" class="arr-fg-poly"/></marker>
    <marker id="at_arr-ft" markerWidth="4.95" markerHeight="3.465" refX="0" refY="1.7325" orient="auto"><polygon points="0 0, 4.95 1.7325, 0 3.465" class="arr-ft-poly"/></marker>
    <marker id="at_arr-net" markerWidth="4.95" markerHeight="3.465" refX="0" refY="1.7325" orient="auto"><polygon points="0 0, 4.95 1.7325, 0 3.465" class="arr-net-poly"/></marker>
  </defs>
  <rect id="at_ceiling" x="0" y="-20" width="400" height="10"/>
  <circle id="at_pulley" cx="200" cy="50" r="40" stroke-width="2"/>
  <rect id="at_floor" x="0" y="457.5" width="400" height="12.5"/>
  <path id="at_rope" fill="none" stroke-width="1.5" d=""/>
  <g id="at_mass1_group">
    <rect id="at_mass1_rect" rx="3" ry="3"/>
    <text id="at_mass1_label" class="at-mass-label" dominant-baseline="middle"></text>
  </g>
  <g id="at_mass2_group">
    <rect id="at_mass2_rect" rx="3" ry="3"/>
    <text id="at_mass2_label" class="at-mass-label" dominant-baseline="middle"></text>
  </g>
  <line id="at_force_g1_vector" class="force-g" visibility="hidden" marker-end="url(#at_arr-fg)"/>
  <line id="at_force_g2_vector" class="force-g" visibility="hidden" marker-end="url(#at_arr-fg)"/>
  <line id="at_force_t1_vector" class="force-t" visibility="hidden" marker-end="url(#at_arr-ft)"/>
  <line id="at_force_t2_vector" class="force-t" visibility="hidden" marker-end="url(#at_arr-ft)"/>
  <line id="at_force_net1_vector" class="force-net" visibility="hidden" marker-end="url(#at_arr-net)"/>
  <line id="at_force_net2_vector" class="force-net" visibility="hidden" marker-end="url(#at_arr-net)"/>
  <path id="at_aperture_path" fill-rule="evenodd"
    d="M 0 100 H 400 V 107.5 H 0 Z M 156 100 H 164 V 107.5 H 156 Z M 236 100 H 244 V 107.5 H 236 Z"/>
  <g id="at_ruler_group"></g>
  <g id="at_stopwatch_group" transform="translate(340, 55) scale(0.7)">
    <circle id="at_sw-face" cx="0" cy="0" r="60" stroke-width="2.5"/>
    <g id="at_stopwatch_marks"></g>
    <circle id="at_sw-subdial-face" cx="0" cy="25" r="13" stroke-width="1.5"/>
    <g id="at_stopwatch_subdial_marks"></g>
    <line id="at_stopwatch_sub_hand" x1="0" y1="25" x2="0" y2="13" stroke-width="1.5" stroke-linecap="round"/>
    <line id="at_stopwatch_main_hand" x1="0" y1="0" x2="0" y2="-50" stroke-width="3" stroke-linecap="round"/>
    <circle cx="0" cy="0" r="4" class="sw-mark"/>
  </g>
  <polygon id="at_pulley_mount" points="176,-10 224,-10 206,50 194,50"/>
  <circle id="at_pulley_axle" cx="200" cy="50" r="5" stroke-width="1"/>
</svg>`;

// ── Diagramm (rechts) ── das Einzel-Diagramm der Sim; der Motor zeichnet in
// dessen Klassen-Kinder (.graph_grid, .graph_line_1/2, …). Die viewBox MUSS bei
// 0 0 beginnen: der Motor liest Breite und Hoehe aus ihr und rechnet ab 0 (ein
// verschobener Ursprung schnitt unten "t / s" ab). Der Titel steht deshalb
// tiefer als in der Sim (y = 24 statt 10): mit der 1,5-fach skalierten
// Diagrammschrift (--kb-fs) ragte er sonst oben hinaus.
// Die beiden gestapelten SVGs sind DOM-Vertrags-Stubs: updateGraphs() schaltet
// sie und blendet ihren Hover aus, gezeichnet wird in sie hier nie (mode '1').
const graphSvg = (slot, h, vis) => `
<svg id="at_graph_svg_${slot}" viewBox="0 0 480 ${h}" preserveAspectRatio="xMidYMid meet" class="aspekt-graph-svg"${vis ? '' : ' style="display:none"'}>
  <g class="graph_grid"></g>
  <polyline class="graph_line_1" fill="none" stroke-width="2" points=""/>
  <polyline class="graph_line_2" fill="none" stroke-width="2" points=""/>
  <circle class="graph_point_1" r="5" visibility="hidden"/>
  <circle class="graph_point_2" r="5" visibility="hidden"/>
  <text class="graph_title graph-title-text" x="240" y="24" text-anchor="middle"></text>
  <line id="at_graph_hover_line_${slot}" class="graph-hover-line" visibility="hidden"/>
  <circle id="at_graph_hover_point_${slot}_a" class="graph-hover-point" r="5" visibility="hidden"/>
  <circle id="at_graph_hover_point_${slot}_b" class="graph-hover-point" r="5" visibility="hidden"/>
  <g id="at_graph_hover_tooltip_${slot}" visibility="hidden">
    <rect id="at_graph_hover_tooltip_bg_${slot}" class="graph-hover-tooltip-bg"/>
    <text id="at_graph_hover_tooltip_text_${slot}" class="graph-hover-tooltip-text"></text>
  </g>
  <rect id="at_graph_hit_rect_${slot}" class="graph-hit-rect"/>
</svg>`;
const SVG_GRAPH = graphSvg('single', 500, true) + graphSvg('top', 250, false) + graphSvg('bottom', 250, false);

// ── Linkes Bedien-Panel ── Massen-Regler mit den MOTOR-IDs (m1_slider/
// m1_value), Zeit-Regler figur-eigen, Tempo, Legende (Farben wie die Sim).
const PANEL_LEFT = `
<div class="aspekt-panel aspekt-panel-left">
  <div class="panel-section">
    <div class="panel-label">Parameter</div>
    <div class="slider-label">Masse \\(m_1\\) (links)</div>
    <div class="slider-row">
      <input id="at_m1_slider" type="range" min="${M_MIN}" max="${M_MAX}" step="${M_STEP}" value="${M1_DEFAULT}">
      <span class="slider-val" id="at_m1_value"></span>
    </div>
    <div class="slider-label">Masse \\(m_2\\) (rechts)</div>
    <div class="slider-row">
      <input id="at_m2_slider" type="range" min="${M_MIN}" max="${M_MAX}" step="${M_STEP}" value="${M2_DEFAULT}">
      <span class="slider-val" id="at_m2_value"></span>
    </div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Ablauf</div>
    <div class="slider-label">Zeit \\(t\\)</div>
    <div class="slider-row">
      <input id="at_t_slider" type="range" min="0" max="2" step="${T_STEP}" value="0">
      <span class="slider-val" id="at_t_value"></span>
    </div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Tempo</div>
    <div class="speed-pills">
      <label class="speed-pill"><input type="radio" name="at_speed" value="1.0" checked><span>1×</span></label>
      <label class="speed-pill"><input type="radio" name="at_speed" value="0.5"><span>½×</span></label>
      <label class="speed-pill"><input type="radio" name="at_speed" value="0.25"><span>¼×</span></label>
      <label class="speed-pill"><input type="radio" name="at_speed" value="0.125"><span>⅛×</span></label>
    </div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Legende</div>
    <div class="legend-grid">
      <div class="legend-swatch" data-c="at-m1"></div><div class="legend-label">Masse \\(m_1\\), Kurve \\(v_1(t)\\)</div>
      <div class="legend-swatch" data-c="at-m2"></div><div class="legend-label">Masse \\(m_2\\), Kurve \\(v_2(t)\\)</div>
      <div class="legend-swatch" data-c="at-fg"></div><div class="legend-label">Gewichtskraft \\(\\vec F_G\\)</div>
      <div class="legend-swatch" data-c="at-fs"></div><div class="legend-label">Seilkraft \\(\\vec F_S\\)</div>
      <div class="legend-swatch" data-c="at-fr"></div><div class="legend-label">resultierende Kraft \\(\\vec F_{\\text{ges}}\\)</div>
    </div>
  </div>
</div>`;

// Klebende Ablaufleiste (wie Abb. 1.3); at_time_label ist die Zeitanzeige des
// Motors — updateScene() schreibt sie.
const RUNBAR = `
<div class="aspekt-runbar" role="group" aria-label="Ablaufsteuerung">
  <div class="aspekt-btn-row">
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="start" aria-label="Start: Bewegung abspielen" data-tip="Abspielen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 L19 12 L8 19 Z" fill="currentColor"/></svg></button>
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="stop" aria-label="Pause: anhalten" data-tip="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="5.5" width="3.4" height="13" rx="1.5" fill="currentColor"/><rect x="13.1" y="5.5" width="3.4" height="13" rx="1.5" fill="currentColor"/></svg></button>
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="reset" aria-label="Reset: auf Anfang zurücksetzen" data-tip="Auf Anfang zurücksetzen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.74 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z" fill="currentColor"/></svg></button>
  </div>
  <div class="aspekt-ff-time" id="at_time_label"></div>
</div>`;

// ── Rechtes Analyse-Panel ── Wertzellen mit den MOTOR-IDs (live_*), der Motor
// fuellt sie in updateScene(). Nur Live-Werte, keine Formeln (s. Kopf).
// Vorzeichen wie in der Sim: v und a zaehlen nach OBEN positiv (Hoehe ueber
// dem Boden), deshalb hat die steigende Masse v > 0.
const PANEL_RIGHT = `
<div class="aspekt-panel aspekt-panel-right">
  <button type="button" class="panel-header" data-action="toggle_analyse" aria-expanded="true" data-tip="Analyse ein-/ausklappen">
    <svg class="ph-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4 L8 8 L3 12"/><path d="M8 4 L13 8 L8 12"/></svg>
    <span class="ph-label">Analyse</span>
  </button>
  <div class="panel-body">
    <div class="panel-section">
      <div class="panel-label">Live-Analyse</div>
      <div class="analysis-grid">
        <div class="analysis-cell key">Zeit \\(t\\)</div>                     <div class="analysis-cell val" id="at_live_t"></div>
        <div class="analysis-cell key">Geschw. \\(v_1\\)</div>                <div class="analysis-cell val" id="at_live_v1"></div>
        <div class="analysis-cell key">Geschw. \\(v_2\\)</div>                <div class="analysis-cell val" id="at_live_v2"></div>
        <div class="analysis-cell key">Beschl. \\(a_1\\)</div>                <div class="analysis-cell val" id="at_live_a1"></div>
        <div class="analysis-cell key">Beschl. \\(a_2\\)</div>                <div class="analysis-cell val" id="at_live_a2"></div>
        <div class="analysis-cell key">Seilkraft \\(F_S\\)</div>              <div class="analysis-cell val" id="at_live_tens"></div>
        <div class="analysis-cell key">Gewichtskraft \\(F_{G,1}\\)</div>      <div class="analysis-cell val" id="at_live_fg1"></div>
        <div class="analysis-cell key">Gewichtskraft \\(F_{G,2}\\)</div>      <div class="analysis-cell val" id="at_live_fg2"></div>
      </div>
      <div class="at-hinweis">Vorzeichen: nach oben positiv.</div>
    </div>
  </div>
</div>`;

// Versteckte Stubs: Groessen ausserhalb des Aspekts, in die der Motor
// unbedingt schreibt (Runbook-Fallstrick #1).
const HIDDEN_STUB = `
<div style="display:none">
  <span id="at_live_fnet1"></span><span id="at_live_fnet2"></span>
  <span id="at_live_y1"></span><span id="at_live_y2"></span><span id="at_live_ydiff"></span>
</div>`;

// ── Factory ─────────────────────────────────────────────────────────────────
export function buildAtwoodFig(fig) {
    if (fig.dataset.built) return;
    fig.dataset.built = '1';

    const rt = createRuntime();
    const p = rt.prefix;

    const scene = document.createElement('div');
    fig.appendChild(scene);
    // EIN globaler Replace prefixt das ganze Skelett inkl. Marker-Referenzen
    // und des Radio-Namens (Fallstrick #14).
    scene.innerHTML = (
      `<div class="aspekt-body">${PANEL_LEFT}` +
      `<div class="aspekt-main">${RUNBAR}<div class="aspekt-main-content">` +
      `<div class="aspekt-scene">${SVG_SCENE}</div>` +
      `<div class="aspekt-graph">${SVG_GRAPH}</div></div></div>` +
      `${PANEL_RIGHT}</div>${HIDDEN_STUB}`
    ).replace(/at_/g, p);
    rt.bindDom();

    // Lupe in der klebenden Ablaufleiste (wie Abb. 1.3).
    const lupe = document.createElement('button');
    lupe.type = 'button';
    lupe.className = 'aspekt-lupe';
    lupe.dataset.action = 'toggle_aspekt';
    lupe.setAttribute('aria-label', 'Figur vergrößern');
    lupe.dataset.tip = 'Figur vergrößern';
    lupe.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M21 21l-5.2-5.2"/></svg>';
    scene.querySelector('.aspekt-runbar').appendChild(lupe);

    if (fig.dataset.caption) {
        const cap = document.createElement('div');
        cap.className = 'aspekt-caption';
        cap.innerHTML = fig.dataset.caption;
        scene.querySelector('.aspekt-body').appendChild(cap);
    }

    const sl_m1 = ge(p + 'm1_slider'), sl_m2 = ge(p + 'm2_slider'), sl_t = ge(p + 't_slider');
    const speedRadios = scene.querySelectorAll(`input[name="${p}speed"]`);
    let curT = 0, tEnd = 0, speedFactor = 1.0;

    // -- Zeichnen an der Zeit t (Parameter unveraendert). Wie animate() der Sim:
    //    die Hoehen kommen aus den vorab gerechneten Reihen (cm ueber dem Boden),
    //    updateScene() erwartet den Abstand unter der Lochblende in m.
    function draw(t) {
        rt.withStore(() => {
            curT = Math.max(0, Math.min(t, tEnd));
            const y1 = (Y_MAX_CM - interpolateAt(store.y1_data, curT)) / CM_PER_M;
            const y2 = (Y_MAX_CM - interpolateAt(store.y2_data, curT)) / CM_PER_M;
            updateScene(curT, y1, y2);
            updateGraphs(curT);
        });
        sl_t.value = String(curT);
        ge(p + 't_value').textContent = `${fmt(curT)} s`;
        ge(p + 'live_t').textContent = `${fmt(curT)} s`;
    }

    // -- Rebuild (= resetSim der Sim): Massen lesen, vorab durchrechnen, Lineal
    //    und Stoppuhr zeichnen. `paramChange`: ein Massenregler aendert die
    //    Bewegung -> Laufzeit auf 0, Ablauf stoppt (Fallstrick #20).
    function rebuild(paramChange = false) {
        rt.withStore(() => {
            if (paramChange) { stop(); curT = 0; }
            Object.assign(store, {
                showForces: true, showNetForce: true,
                graphCfg: { mode: '1', type1: 'v', type2: 'v', subject: 'both' },
            });
            store.m1 = parseFloat(sl_m1.value);
            store.m2 = parseFloat(sl_m2.value);
            precompute();
            tEnd = store.t_end;
            drawRuler();
            drawStopwatchMarks();
            ge(p + 'm1_value').textContent = `${fmt(store.m1, 1)} kg`;
            ge(p + 'm2_value').textContent = `${fmt(store.m2, 1)} kg`;
        });
        sl_t.max = String(tEnd.toFixed(2));
        draw(curT);
    }

    [sl_m1, sl_m2].forEach(s => s.addEventListener('input', () => rebuild(true)));
    sl_t.addEventListener('input', () => { stop(); draw(parseFloat(sl_t.value)); });

    // ── Ablauf 0 … t_end, Auto-Stopp am Anschlag (Masse am Boden/an der Blende).
    let playing = false, rafId = null, lastTs = 0;
    function frame(ts) {
        if (!playing) return;
        if (!lastTs) lastTs = ts;
        const dt = (ts - lastTs) / 1000;
        lastTs = ts;
        const nt = Math.min(curT + dt * speedFactor, tEnd);
        draw(nt);
        if (nt >= tEnd) stop();
        if (playing) rafId = requestAnimationFrame(frame);
    }
    function start() {
        if (playing) return;
        resetOnPlayAfterAutoStop(curT, tEnd, reset);
        playing = true;
        lastTs = 0;
        rafId = requestAnimationFrame(frame);
    }
    function stop() {
        playing = false;
        if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
        rafId = null;
    }
    function reset() { stop(); draw(0); }

    fig.querySelectorAll('.aspekt-btn[data-act]').forEach(btn => {
        const act = btn.dataset.act;
        btn.addEventListener('click', () => {
            if (act === 'start') start();
            else if (act === 'stop') stop();
            else if (act === 'reset') reset();
        });
    });
    speedRadios.forEach(r => r.addEventListener('change', () => {
        speedFactor = parseFloat(r.value);
        speedRadios.forEach(rr => rr.closest('.speed-pill').classList.toggle('active', rr.checked));
    }));
    speedRadios.forEach(rr => rr.closest('.speed-pill').classList.toggle('active', rr.checked));

    rebuild();
    fig.addEventListener('aspekt-overlay-toggled', () => draw(curT));

    // Diagramm-Hover nur in der Lupe (wie Abb. 1.3); nur Slot 'single'.
    const hit = ge(p + 'graph_hit_rect_single');
    attachGraphHover(hit, {
        onMove: (x) => {
            const inOverlay = fig.classList.contains('aspekt-im-overlay');
            rt.withStore(() => updateGraphHover('single', inOverlay ? x : null));
        },
        onLeave: () => rt.withStore(() => updateGraphHover('single', null)),
    });
}
