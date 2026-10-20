// aspekt_stoss.js — interaktive Aspekt-Figur des stoss-Motors: zentraler
// elastischer Stoss zweier Gleiter auf der Luftkissenbahn, Abschnitt 1.7.1
// (BACKLOG P12-E4).
//
// UNNUMMERIERT (Nutzerentscheidung 2026-10-20): Abschnitt 1.7 hat in v0.13
// keine Abbildung. Die Figur traegt kein data-figref, bleibt ohne „Abb. 1.n"
// und laesst die Abbildungszaehlung des Kapitels unveraendert (Muster wie
// aspekt_federpendel.js in 3.1.5). Bewusst nur am Bildschirm — kein
// Druck-Gegenstueck; nachgehalten in backlog/P29-abbildungsluecken.md.
//
// Oben die Szene (Bahn, zwei Gleiter mit Federstummeln, Geschwindigkeitspfeile,
// Schwerpunkt), darunter v1(t) und v2(t), die beim Ablauf mitwachsen.
//
// ASPEKT (Nutzerentscheidung 2026-10-20, P12-E4):
//   * Ort: direkt nach den Loesungsformeln (Gl. eq_stoss_loesung_v1/_v2), vor
//     den Spezialfaellen — die Figur ist der Spielplatz fuer alle Faelle.
//   * Diagramm: nur v(t) (die Sim bietet v/a/p/E zur Auswahl).
//   * Regler: m1, v1, m2, v2; Federkonstante k fest (Sim-Standard 50 N/m).
//     Die Massenregler enden wie in der Sim bei „∞" (Wand).
//   * Knoepfe fuer die Spezialfaelle des Textes: ruhender Partner, Wand,
//     gleiche Massen — dazu „Ausgangswerte".
//   * Analyse: Live-Werte, Energie-/Impulsbalken der Sim, KEINE Formeln
//     (keine Aussage, die das Druckskript nicht hat).
//
// VORLAGE (Kaskade, s. INTERAKTIVE_ASPEKT_FIGUREN.md §0a):
//   1. aspekt_rollen.js — gleiches Interaktionsmuster (Szene ueber einem
//      t-Diagramm, Zeit-Regler und Play/Pause mit Auto-Stopp, Tempo-Pills,
//      Lupe in der Ablaufleiste, Hover nur im Overlay); Massenregler und
//      rebuild() bei Reglerzug aus aspekt_atwood.js.
//   2. Stand-alone-Sim (Input/Simulationen/Project_stoss_simulation): Szene,
//      Physik, Balken, Farben; der Motor (src/figures/stoss/) zeichnet.
//   3. Statische Abbildung: keine (s. o.).
//
// BEWUSSTE ABWEICHUNGEN von der Sim:
//   * Startwerte m1 = 1 kg, v1 = 1 m/s, m2 = 2 kg, v2 = −0,5 m/s (Sim: 0,5/0,8/
//     0,5/−0,4): glatte Ergebnisse \tilde v_1 = −1 m/s, \tilde v_2 = 0,5 m/s,
//     von Hand mit den Formeln des Textes nachrechenbar.
//   * Pfeile beschriftet in der Notation des Kapitels (v, nach dem Stoss \tilde v).
//   * Kein k-Regler, keine Diagrammauswahl (Nutzerentscheidung).
//   * Zusaetzlicher Zeit-Regler (die Sim laeuft nur ab) — wie alle animierten
//     Aspekt-Figuren; Reglerzug setzt t auf 0 und stoppt (Fallstrick #20).

import { store } from './stoss/state.js';
import { precompute } from './stoss/physics.js';
import { fitCamera, drawBackground, setupLabels, drawStopwatchMarks, updateScene, updateGraph, updateGraphHover, fmt } from './stoss/render.js';
import { INFINITE_MASS_THRESHOLD, ARROW_LEN, ARROW_W, SVG_W, SVG_H } from './stoss/constants.js';
import { createRuntime } from './stoss/runtime.js';
import { attachGraphHover } from './kreisbewegung/lib/hover.js';
import { resetOnPlayAfterAutoStop } from './playback.js';
import { ge } from '../core.js';

const M_MIN = 0.5, M_MAX = 5.5, M_STEP = 0.1;   // M_MAX = „∞" (Sim)
const V_MIN = -1.5, V_MAX = 1.5, V_STEP = 0.1;
const START = { m1: 1.0, v1: 1.0, m2: 2.0, v2: -0.5 };
const K_FEST = 50;   // N/m, Sim-Standard
const T_STEP = 0.01;

const marker = (name) =>
  `<marker id="st_arr-${name}" markerUnits="userSpaceOnUse" markerWidth="${ARROW_LEN}" markerHeight="${ARROW_W}" refX="0" refY="${ARROW_W / 2}" orient="auto">` +
  `<polygon points="0 0, ${ARROW_LEN} ${ARROW_W / 2}, 0 ${ARROW_W}" class="arr-${name}-poly"/></marker>`;
const vecLabel = (id, cls) =>
  `<text id="st_${id}" class="st-vec-label ${cls}" text-anchor="middle" dominant-baseline="middle" visibility="hidden"></text>`;

// ── Szene ── 1:1 das main_svg der Sim (Z-Ordnung); Farben im CSS.
const SVG_SCENE = `
<svg id="st_main_svg" viewBox="0 0 ${SVG_W} ${SVG_H}" preserveAspectRatio="xMidYMid meet" class="aspekt-svg">
  <defs>${['v1', 'v2'].map(marker).join('')}</defs>
  <g id="st_track_group"></g>
  <path id="st_spring_path" fill="none" class="st-spring"/>
  <g id="st_glider1_group"><rect id="st_glider1_rect" rx="4" ry="4"/><text id="st_glider1_label" text-anchor="middle" class="st-glider-label"></text></g>
  <g id="st_glider2_group"><rect id="st_glider2_rect" rx="4" ry="4"/><text id="st_glider2_label" text-anchor="middle" class="st-glider-label"></text></g>
  <line id="st_v_vector1" class="st-vec st-vec-1" visibility="hidden" marker-end="url(#st_arr-v1)"/>
  <line id="st_v_vector2" class="st-vec st-vec-2" visibility="hidden" marker-end="url(#st_arr-v2)"/>
  ${vecLabel('v_label1', 'st-lbl-1')}${vecLabel('vt_label1', 'st-lbl-1')}
  ${vecLabel('v_label2', 'st-lbl-2')}${vecLabel('vt_label2', 'st-lbl-2')}
  <g id="st_com_marker" visibility="hidden">
    <circle r="6" class="st-com-circle"/>
    <line x1="-6" y1="0" x2="6" y2="0" class="st-com-cross"/>
    <line x1="0" y1="-6" x2="0" y2="6" class="st-com-cross"/>
    <text x="10" y="0" dominant-baseline="middle" class="st-com-label">S</text>
  </g>
  <g id="st_stopwatch_group" transform="translate(620, 55) scale(0.6)">
    <circle class="st-sw-face" cx="0" cy="0" r="60" stroke-width="2.5"/>
    <g id="st_stopwatch_marks"></g>
    <circle class="st-sw-face" cx="0" cy="25" r="13" stroke-width="1.5"/>
    <g id="st_stopwatch_subdial_marks"></g>
    <line id="st_stopwatch_sub_hand" class="st-sw-sub" x1="0" y1="25" x2="0" y2="13" stroke-width="1.5" stroke-linecap="round"/>
    <line id="st_stopwatch_main_hand" class="st-sw-main" x1="0" y1="0" x2="0" y2="-50" stroke-width="3" stroke-linecap="round"/>
    <circle cx="0" cy="0" r="4" class="sw-mark"/>
  </g>
</svg>`;

// ── Diagramm ── viewBox MUSS bei 0 0 beginnen (der Motor rechnet ab 0).
const SVG_GRAPH = `
<svg id="st_graph_svg" viewBox="0 0 700 250" preserveAspectRatio="xMidYMid meet" class="aspekt-graph-svg">
  <g id="st_graph_grid"></g>
  <polyline id="st_line_v1" class="st-graph-line st-graph-line-1" fill="none" points=""/>
  <polyline id="st_line_v2" class="st-graph-line st-graph-line-2" fill="none" points=""/>
  <circle id="st_dot_v1" class="st-graph-dot st-graph-dot-1" r="4.5" visibility="hidden"/>
  <circle id="st_dot_v2" class="st-graph-dot st-graph-dot-2" r="4.5" visibility="hidden"/>
  <text id="st_graph_title" class="graph-title-text" x="350" y="18" text-anchor="middle"></text>
  <line id="st_graph_hover_line" class="graph-hover-line" visibility="hidden"/>
  <circle id="st_graph_hover_dot_v1" class="graph-hover-point st-hover-1" r="5" visibility="hidden"/>
  <circle id="st_graph_hover_dot_v2" class="graph-hover-point st-hover-2" r="5" visibility="hidden"/>
  <g id="st_graph_hover_tooltip" visibility="hidden">
    <rect id="st_graph_hover_tooltip_bg" class="graph-hover-tooltip-bg"/>
    <text id="st_graph_hover_tooltip_text" class="graph-hover-tooltip-text"></text>
  </g>
  <rect id="st_graph_hit_rect" class="graph-hit-rect"/>
</svg>`;

const slider = (key, label, min, max, step, val) => `
    <div class="slider-label">${label}</div>
    <div class="slider-row">
      <input id="st_${key}_slider" type="range" min="${min}" max="${max}" step="${step}" value="${val}">
      <span class="slider-val" id="st_${key}_value"></span>
    </div>`;
const ctrlRow = (key, label) => `
    <div class="vis-control-row">
      <input type="checkbox" id="st_tog_${key}" checked>
      <span class="vis-control-label">${label}</span>
    </div>`;

// ── Linkes Bedien-Panel ──
const PANEL_LEFT = `
<div class="aspekt-panel aspekt-panel-left">
  <div class="panel-section">
    <div class="panel-label">Gleiter 1 (links)</div>
    ${slider('m1', 'Masse \\(m_1\\)', M_MIN, M_MAX, M_STEP, START.m1)}
    ${slider('v1', 'Geschwindigkeit \\(v_1\\)', V_MIN, V_MAX, V_STEP, START.v1)}
  </div>
  <div class="panel-section">
    <div class="panel-label">Gleiter 2 (rechts)</div>
    ${slider('m2', 'Masse \\(m_2\\)', M_MIN, M_MAX, M_STEP, START.m2)}
    ${slider('v2', 'Geschwindigkeit \\(v_2\\)', V_MIN, V_MAX, V_STEP, START.v2)}
    <div class="st-hinweis">Masse ganz rechts: \\(m \\to \\infty\\) (Wand).</div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Spezialfälle</div>
    <div class="st-presets">
      <button type="button" class="st-preset" data-preset="ruhend">ruhender Partner</button>
      <button type="button" class="st-preset" data-preset="wand">Wand</button>
      <button type="button" class="st-preset" data-preset="gleich">gleiche Massen</button>
      <button type="button" class="st-preset" data-preset="start">Ausgangswerte</button>
    </div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Ablauf</div>
    ${slider('t', 'Zeit \\(t\\)', 0, 1, T_STEP, 0)}
    <div class="st-hinweis" id="st_kein_stoss" hidden>Die Gleiter laufen nicht aufeinander zu — es kommt zu keinem Stoß.</div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Tempo</div>
    <div class="speed-pills">
      <label class="speed-pill"><input type="radio" name="st_speed" value="1.0" checked><span>1×</span></label>
      <label class="speed-pill"><input type="radio" name="st_speed" value="0.5"><span>½×</span></label>
      <label class="speed-pill"><input type="radio" name="st_speed" value="0.25"><span>¼×</span></label>
      <label class="speed-pill"><input type="radio" name="st_speed" value="0.125"><span>⅛×</span></label>
    </div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Darstellung</div>
    ${ctrlRow('vectors', 'Geschwindigkeitspfeile')}
    ${ctrlRow('com', 'Schwerpunkt \\(S\\)')}
  </div>
  <div class="panel-section">
    <div class="panel-label">Legende</div>
    <div class="legend-grid">
      <div class="legend-swatch" data-c="st-m1"></div><div class="legend-label">Gleiter 1, Kurve \\(v_1(t)\\)</div>
      <div class="legend-swatch" data-c="st-m2"></div><div class="legend-label">Gleiter 2, Kurve \\(v_2(t)\\)</div>
      <div class="legend-swatch" data-c="st-es"></div><div class="legend-label">Federenergie während des Stoßes</div>
    </div>
    <div class="st-hinweis">Federkonstante der Puffer \\(k = ${K_FEST}\\,\\mathrm{N/m}\\), reibungsfreie Bahn.</div>
  </div>
</div>`;

const RUNBAR = `
<div class="aspekt-runbar" role="group" aria-label="Ablaufsteuerung">
  <div class="aspekt-btn-row">
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="start" aria-label="Start: Bewegung abspielen" data-tip="Abspielen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 L19 12 L8 19 Z" fill="currentColor"/></svg></button>
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="stop" aria-label="Pause: anhalten" data-tip="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="5.5" width="3.4" height="13" rx="1.5" fill="currentColor"/><rect x="13.1" y="5.5" width="3.4" height="13" rx="1.5" fill="currentColor"/></svg></button>
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="reset" aria-label="Reset: auf Anfang zurücksetzen" data-tip="Auf Anfang zurücksetzen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.74 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z" fill="currentColor"/></svg></button>
  </div>
  <div class="aspekt-ff-time" id="st_time_label"></div>
</div>`;

// ── Rechtes Analyse-Panel ── Wertzellen mit den MOTOR-IDs (live_*, bar_*).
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
        <div class="analysis-cell key">Zeit \\(t\\)</div>                  <div class="analysis-cell val" id="st_live_t"></div>
        <div class="analysis-cell key">Geschw. \\(v_1\\)</div>             <div class="analysis-cell val" id="st_live_v1"></div>
        <div class="analysis-cell key">Geschw. \\(v_2\\)</div>             <div class="analysis-cell val" id="st_live_v2"></div>
      </div>
    </div>
    <div class="panel-section">
      <div class="panel-label">Nach dem Stoß</div>
      <div class="analysis-grid">
        <div class="analysis-cell key">\\(\\tilde v_1\\)</div>             <div class="analysis-cell val" id="st_live_v1_tilde"></div>
        <div class="analysis-cell key">\\(\\tilde v_2\\)</div>             <div class="analysis-cell val" id="st_live_v2_tilde"></div>
      </div>
    </div>
    <div class="panel-section">
      <div class="panel-label">Energie &amp; Impuls</div>
      <div class="st-bar-row">
        <div class="st-bar-label">Energie</div>
        <div class="st-bar-wrapper"><div id="st_bar_e1" class="st-bar-e st-bar-1"></div><div id="st_bar_e2" class="st-bar-e st-bar-2"></div><div id="st_bar_es" class="st-bar-e st-bar-es"></div></div>
      </div>
      <div class="st-bar-row">
        <div class="st-bar-label">Impuls</div>
        <div class="st-bar-wrapper"><div class="st-bar-p-center"></div><div id="st_bar_p1" class="st-bar-p st-bar-1"></div><div id="st_bar_p2" class="st-bar-p st-bar-2"></div></div>
      </div>
      <div class="analysis-grid">
        <div class="analysis-cell key">\\(p_1 + p_2\\)</div>               <div class="analysis-cell val" id="st_live_pges"></div>
        <div class="analysis-cell key">\\(E_\\mathrm{ges}\\)</div>          <div class="analysis-cell val" id="st_live_eges"></div>
      </div>
      <div class="st-hinweis" id="st_momentum_note" style="display:none">Bei einer Wand (unendliche Masse) ist ihr Impulsanteil nicht darstellbar (Impulsübertrag auf die Wand).</div>
    </div>
  </div>
</div>`;

// ── Factory ─────────────────────────────────────────────────────────────────
export function buildStossFig(fig) {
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
      `${PANEL_RIGHT}</div>`
    ).replace(/st_/g, p);
    rt.bindDom();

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

    const sl = {
        m1: ge(p + 'm1_slider'), v1: ge(p + 'v1_slider'),
        m2: ge(p + 'm2_slider'), v2: ge(p + 'v2_slider'),
        t: ge(p + 't_slider'),
    };
    const speedRadios = scene.querySelectorAll(`input[name="${p}speed"]`);
    const tog = { vectors: ge(p + 'tog_vectors'), com: ge(p + 'tog_com') };
    const keinStoss = ge(p + 'kein_stoss');
    let curT = 0, tEnd = 0, speedFactor = 1.0;

    function draw(t) {
        rt.withStore(() => {
            curT = Math.max(0, Math.min(t, tEnd));
            store.simTime = curT;
            store.showVectors = tog.vectors.checked;
            store.showCom = tog.com.checked;
            updateScene(curT);
            updateGraph(curT);
        });
        sl.t.value = String(curT);
        ge(p + 't_value').textContent = `${fmt(curT)} s`;
        ge(p + 'live_t').textContent = `${fmt(curT)} s`;
    }

    // Reglerzug / Spezialfall: neu durchrechnen, t auf 0, anhalten (wie
    // resetSim der Sim; Fallstrick #20).
    function rebuild() {
        stop();
        const m1 = parseFloat(sl.m1.value), m2 = parseFloat(sl.m2.value);
        const m1Inf = m1 >= INFINITE_MASS_THRESHOLD, m2Inf = m2 >= INFINITE_MASS_THRESHOLD;
        // Eine Wand ruht (Sim: v = 0 erzwungen, Regler gesperrt).
        if (m1Inf) sl.v1.value = '0';
        if (m2Inf) sl.v2.value = '0';
        sl.v1.disabled = m1Inf;
        sl.v2.disabled = m2Inf;
        const v1 = parseFloat(sl.v1.value), v2 = parseFloat(sl.v2.value);
        ge(p + 'm1_value').textContent = m1Inf ? '∞' : `${fmt(m1, 1)} kg`;
        ge(p + 'm2_value').textContent = m2Inf ? '∞' : `${fmt(m2, 1)} kg`;
        ge(p + 'v1_value').textContent = `${fmt(v1, 1)} m/s`;
        ge(p + 'v2_value').textContent = `${fmt(v2, 1)} m/s`;
        rt.withStore(() => {
            Object.assign(store, { m1, m2, v1, v2, k: K_FEST, m1Inf, m2Inf });
            precompute();
            fitCamera();
            drawBackground();
            tEnd = store.simDuration;
            keinStoss.hidden = store.approaching;
        });
        sl.t.max = tEnd.toFixed(2);
        draw(0);
    }

    // Spezialfaelle des Textes (1.7.1): setzen die Regler und rechnen neu.
    // Damit es zum Stoss kommt, laeuft Gleiter 1 dabei nach rechts.
    const v1Positiv = () => { if (!(parseFloat(sl.v1.value) > 0)) sl.v1.value = String(START.v1); };
    const PRESETS = {
        ruhend: () => { sl.v2.value = '0'; if (parseFloat(sl.m2.value) >= INFINITE_MASS_THRESHOLD) sl.m2.value = String(START.m2); v1Positiv(); },
        wand:   () => { sl.m2.value = String(M_MAX); sl.v2.value = '0'; if (parseFloat(sl.m1.value) >= INFINITE_MASS_THRESHOLD) sl.m1.value = String(START.m1); v1Positiv(); },
        gleich: () => { if (parseFloat(sl.m1.value) >= INFINITE_MASS_THRESHOLD) sl.m1.value = String(START.m1); sl.m2.value = sl.m1.value; },
        start:  () => { for (const k of ['m1', 'v1', 'm2', 'v2']) sl[k].value = String(START[k]); },
    };
    scene.querySelectorAll('.st-preset').forEach(btn => btn.addEventListener('click', () => {
        PRESETS[btn.dataset.preset]();
        rebuild();
    }));

    rt.withStore(() => { setupLabels(); drawStopwatchMarks(); });
    [sl.m1, sl.v1, sl.m2, sl.v2].forEach(s => s.addEventListener('input', rebuild));
    sl.t.addEventListener('input', () => { stop(); draw(parseFloat(sl.t.value)); });
    Object.values(tog).forEach(c => c.addEventListener('change', () => draw(curT)));

    // ── Ablauf 0 … t_end mit Auto-Stopp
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

    // Diagramm-Hover nur in der Lupe (wie Abb. 1.24/1.71).
    attachGraphHover(ge(p + 'graph_hit_rect'), {
        onMove: (x) => {
            const inOverlay = fig.classList.contains('aspekt-im-overlay');
            rt.withStore(() => updateGraphHover(inOverlay ? x : null));
        },
        onLeave: () => rt.withStore(() => updateGraphHover(null)),
    });
}
