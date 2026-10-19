// aspekt_rollen.js — interaktive Aspekt-Figuren des rollen-Motors:
// Abb. 1.71 „Zur Ursache der Rollbewegung" (Drehachse = Auflagepunkt) und
// Abb. 1.72 „Alternative Betrachtung" (Drehachse = Schwerpunkt) in Abschnitt
// 1.5.13 (BACKLOG P12-E3).
//
// EINE Fabrik fuer beide Abbildungen (figures/CLAUDE.md: „Eine Fabrik darf
// mehrere Abbildungen tragen"): sie unterscheiden sich nur darin, wo die
// Drehachse liegt — und damit, wo F_H, M und der Drehsinn angreifen und wohin
// r zeigt. Der Unterschied steht als data-drehachse="auflage|schwerpunkt" am
// Platzhalter; jede Abbildung hat ihre eigene Motor-Instanz.
//
// Oben die Szene (schiefe Ebene, rollender Vollzylinder, Kraefte), darunter
// das Diagramm v(t) des Schwerpunkts, das beim Abrollen mitwaechst.
//
// ASPEKT (Nutzerentscheidung 2026-10-19, P12-E3):
//   * Kraefte wie in der Vorlage: F_G, F_H, F_R, gestrichelte Zerlegung von
//     F_G, Hebelarm r, Drehmoment M (⊙) mit Drehsinn; in 1.72 dazu a (grau,
//     wie die Vorlage). Vier Schalter blenden die Gruppen ein und aus.
//   * Abrollen per Wiedergabe oder Zeit-Regler, Diagramm v(t).
//   * KEINE Regler fuer Neigung und Koerperform (Nutzer: nicht gewaehlt):
//     Vollzylinder, m = 1 kg, R = 20 cm, α = 20° fest.
//   * Analyse: nur Live-Werte, keine Formeln (keine Aussage, die das
//     Druckskript nicht hat -> kein „didaktischer Zusatz").
//
// VORLAGE (Kaskade, s. INTERAKTIVE_ASPEKT_FIGUREN.md §0a):
//   1. aspekt_atwood.js — gleiches Interaktionsmuster (Kraefte-Szene + ein
//      t-Diagramm, Zeit-Regler und Play/Pause mit Auto-Stopp, Tempo-Pills,
//      Lupe in der Ablaufleiste, Hover nur im Overlay). Factory, Panel-/
//      Runbar-Markup und Ablaufsteuerung von dort; Schalter aus
//      aspekt_umlenkrollen.js (.vis-control-row).
//   2. Stand-alone-Sim (Project_rolling_bodies_simulation v2.3.0): Physik,
//      Stoppuhr, Speichen am Koerper, Kraftmassstab linear; der Motor
//      (src/figures/rollen/) zeichnet, hier steht kein Zeichencode.
//   3. Statische Abb. 1.71/1.72: Bildaufbau (Ebene steigt nach rechts an,
//      Koerper rollt nach links), Angriffspunkte, Farben (s. aspekt_rollen.css).
//
// BEWUSSTE ABWEICHUNGEN von der Vorlage:
//   * Maszstaeblich: die Haftreibungskraft ist beim Vollzylinder
//     F_R = F_H·k/(1+k) = F_H/3. Die Vorlage zeichnet F_R etwa so lang wie F_H.
//   * Keine grauen Beschriftungspfeile („Schwerpunkt = …", „Auflagepunkt =
//     Drehachse") — sie zeigen auf feste Bildstellen und wuerden beim Rollen
//     ins Leere zeigen; die Drehachse markiert das ⊙ von M, die Legende nennt sie.
//   * Zusaetzlicher Zeit-Regler und Stoppuhr — wie alle animierten Figuren.

import { store } from './rollen/state.js';
import { precompute, computeK } from './rollen/physics.js';
import { setupScene, drawStopwatchMarks, updateScene, updateGraph, updateGraphHover, fmt } from './rollen/render.js';
import { ALPHA_DEG, R_M, ARROW_LEN, ARROW_W } from './rollen/constants.js';
import { createRuntime } from './rollen/runtime.js';
import { attachGraphHover } from './kreisbewegung/lib/hover.js';
import { resetOnPlayAfterAutoStop } from './playback.js';
import { ge } from '../core.js';

const T_STEP = 0.01;

// Pfeilspitzen in festen Bildeinheiten (userSpaceOnUse, Laenge = ARROW_LEN),
// damit die Spitze unabhaengig von der Strichstaerke auf dem Ziel sitzt.
const marker = (name) =>
  `<marker id="rl_arr-${name}" markerUnits="userSpaceOnUse" markerWidth="${ARROW_LEN}" markerHeight="${ARROW_W}" refX="0" refY="${ARROW_W / 2}" orient="auto">` +
  `<polygon points="0 0, ${ARROW_LEN} ${ARROW_W / 2}, 0 ${ARROW_W}" class="arr-${name}-poly"/></marker>`;

const vecLine = (id, cls, mk) =>
  `<line id="rl_${id}" class="${cls}" visibility="hidden" marker-end="url(#rl_arr-${mk})"/>`;
const vecLabel = (id, cls) =>
  `<text id="rl_${id}" class="rl-vec-label ${cls}" dominant-baseline="middle" visibility="hidden"></text>`;

// ── Szene ── Reihenfolge = Zeichenreihenfolge: Ebene, Koordinatensystem,
// Stoppuhr, Koerper, gestrichelte Zerlegung, Kraefte, r, Drehsinn, M,
// Beschriftungen obenauf.
const SVG_SCENE = `
<svg id="rl_main_svg" viewBox="0 0 700 430" preserveAspectRatio="xMidYMid meet" class="aspekt-svg">
  <defs>${['fg', 'fh', 'fr', 'r', 'm', 'a', 'dreh', 'ax'].map(marker).join('')}</defs>
  <g id="rl_ramp_g"></g>
  <g id="rl_coord_g"></g>
  <g id="rl_stopwatch_group" transform="translate(58, 56) scale(0.55)">
    <circle class="rl-sw-face" cx="0" cy="0" r="60" stroke-width="2.5"/>
    <g id="rl_stopwatch_marks"></g>
    <circle class="rl-sw-face" cx="0" cy="25" r="13" stroke-width="1.5"/>
    <g id="rl_stopwatch_subdial_marks"></g>
    <line id="rl_stopwatch_sub_hand" class="rl-sw-sub" x1="0" y1="25" x2="0" y2="13" stroke-width="1.5" stroke-linecap="round"/>
    <line id="rl_stopwatch_main_hand" class="rl-sw-main" x1="0" y1="0" x2="0" y2="-50" stroke-width="3" stroke-linecap="round"/>
    <circle cx="0" cy="0" r="4" class="sw-mark"/>
  </g>
  <g id="rl_body_g">
    <circle id="rl_body" class="rl-body" cx="0" cy="0" r="60"/>
    <g id="rl_spokes_g" class="rl-spokes">
      <line id="rl_sp1" x1="0" y1="0" x2="0" y2="-60"/>
      <line id="rl_sp2" x1="0" y1="0" x2="60" y2="0"/>
      <line id="rl_sp3" x1="0" y1="0" x2="0" y2="60"/>
      <line id="rl_sp4" x1="0" y1="0" x2="-60" y2="0"/>
    </g>
    <circle class="rl-sp-dot" cx="0" cy="0" r="3.5"/>
  </g>
  <g id="rl_forces_g">
    ${vecLine('z_par', 'rl-vec rl-fg rl-dashed', 'fg')}
    ${vecLine('z_perp', 'rl-vec rl-fg rl-dashed', 'fg')}
    ${vecLine('vec_fg', 'rl-vec rl-fg', 'fg')}
    ${vecLine('vec_fh', 'rl-vec rl-fh', 'fh')}
    ${vecLine('vec_fr', 'rl-vec rl-fr', 'fr')}
    ${vecLine('vec_a', 'rl-vec rl-a', 'a')}
    ${vecLine('vec_r', 'rl-vec rl-r', 'r')}
    <path id="rl_drehsinn" class="rl-dreh" fill="none" visibility="hidden" marker-end="url(#rl_arr-dreh)"/>
    <circle id="rl_m_ring" class="rl-m-ring" r="7" visibility="hidden"/>
    <circle id="rl_m_dot" class="rl-m-dot" r="2.4" visibility="hidden"/>
    ${vecLabel('lbl_fg', 'rl-lbl-fg')}
    ${vecLabel('lbl_fh', 'rl-lbl-fh')}
    ${vecLabel('lbl_fr', 'rl-lbl-fr')}
    ${vecLabel('lbl_a', 'rl-lbl-a')}
    ${vecLabel('lbl_r', 'rl-lbl-r')}
    ${vecLabel('lbl_m', 'rl-lbl-m')}
  </g>
</svg>`;

// ── Diagramm ── viewBox MUSS bei 0 0 beginnen (der Motor rechnet ab 0).
const SVG_GRAPH = `
<svg id="rl_graph_svg" viewBox="0 0 700 250" preserveAspectRatio="xMidYMid meet" class="aspekt-graph-svg">
  <g id="rl_graph_grid"></g>
  <polyline id="rl_graph_line" class="rl-graph-line" fill="none" points=""/>
  <circle id="rl_graph_point" class="rl-graph-point" r="5" visibility="hidden"/>
  <text id="rl_graph_title" class="graph-title-text" x="350" y="18" text-anchor="middle"></text>
  <line id="rl_graph_hover_line" class="graph-hover-line" visibility="hidden"/>
  <circle id="rl_graph_hover_point" class="graph-hover-point rl-hover-point" r="5" visibility="hidden"/>
  <g id="rl_graph_hover_tooltip" visibility="hidden">
    <rect id="rl_graph_hover_tooltip_bg" class="graph-hover-tooltip-bg"/>
    <text id="rl_graph_hover_tooltip_text" class="graph-hover-tooltip-text"></text>
  </g>
  <rect id="rl_graph_hit_rect" class="graph-hit-rect"/>
</svg>`;

const ctrlRow = (key, cls, label, on) => `
    <div class="vis-control-row">
      <input type="checkbox" id="rl_tog_${key}"${on ? ' checked' : ''}>
      <span class="vis-control-label ${cls}">${label}</span>
    </div>`;

// ── Linkes Bedien-Panel ──
const panelLeft = (auflage) => `
<div class="aspekt-panel aspekt-panel-left">
  <div class="panel-section">
    <div class="panel-label">Ablauf</div>
    <div class="slider-label">Zeit \\(t\\)</div>
    <div class="slider-row">
      <input id="rl_t_slider" type="range" min="0" max="1" step="${T_STEP}" value="0">
      <span class="slider-val" id="rl_t_value"></span>
    </div>
    <div class="rl-hinweis">Vollzylinder, \\(m = 1\\,\\mathrm{kg}\\), \\(r = ${fmt(R_M * 100, 0)}\\,\\mathrm{cm}\\), \\(\\alpha = ${ALPHA_DEG}^\\circ\\); rollt ohne zu rutschen.</div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Tempo</div>
    <div class="speed-pills">
      <label class="speed-pill"><input type="radio" name="rl_speed" value="1.0" checked><span>1×</span></label>
      <label class="speed-pill"><input type="radio" name="rl_speed" value="0.5"><span>½×</span></label>
      <label class="speed-pill"><input type="radio" name="rl_speed" value="0.25"><span>¼×</span></label>
      <label class="speed-pill"><input type="radio" name="rl_speed" value="0.125"><span>⅛×</span></label>
    </div>
  </div>
  <div class="panel-section">
    <div class="panel-label">Darstellung</div>
    ${ctrlRow('forces', 'rl-lbl-fh', 'Kräfte \\(\\vec F_G\\), \\(\\vec F_H\\), \\(\\vec F_R\\)', true)}
    ${ctrlRow('zerlegung', 'rl-lbl-fg', 'Zerlegung von \\(\\vec F_G\\)', true)}
    ${ctrlRow('moment', 'rl-lbl-m', 'Drehmoment \\(\\vec M\\), Hebelarm \\(\\vec r\\)', true)}
    ${ctrlRow('accel', 'rl-lbl-a', 'Beschleunigung \\(\\vec a\\)', !auflage)}
  </div>
  <div class="panel-section">
    <div class="panel-label">Legende</div>
    <div class="legend-grid">
      <div class="legend-swatch" data-c="rl-body"></div><div class="legend-label">Körper, Kurve \\(v(t)\\)</div>
      <div class="legend-swatch" data-c="rl-fg"></div><div class="legend-label">Gewichtskraft \\(\\vec F_G\\)</div>
      <div class="legend-swatch" data-c="rl-fh"></div><div class="legend-label">Hangabtriebskraft \\(\\vec F_H\\)</div>
      <div class="legend-swatch" data-c="rl-fr"></div><div class="legend-label">Haftreibungskraft \\(\\vec F_R\\)</div>
      <div class="legend-swatch" data-c="rl-r"></div><div class="legend-label">Hebelarm \\(\\vec r\\)</div>
      <div class="legend-swatch" data-c="rl-m"></div><div class="legend-label">Drehmoment \\(\\vec M\\) an der Drehachse (${auflage ? 'Auflagepunkt' : 'Schwerpunkt'})</div>
      <div class="legend-swatch" data-c="rl-a"></div><div class="legend-label">Beschleunigung \\(\\vec a\\)</div>
    </div>
  </div>
</div>`;

const RUNBAR = `
<div class="aspekt-runbar" role="group" aria-label="Ablaufsteuerung">
  <div class="aspekt-btn-row">
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="start" aria-label="Start: Bewegung abspielen" data-tip="Abspielen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 L19 12 L8 19 Z" fill="currentColor"/></svg></button>
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="stop" aria-label="Pause: anhalten" data-tip="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="5.5" width="3.4" height="13" rx="1.5" fill="currentColor"/><rect x="13.1" y="5.5" width="3.4" height="13" rx="1.5" fill="currentColor"/></svg></button>
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="reset" aria-label="Reset: auf Anfang zurücksetzen" data-tip="Auf Anfang zurücksetzen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.74 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z" fill="currentColor"/></svg></button>
  </div>
  <div class="aspekt-ff-time" id="rl_time_label"></div>
</div>`;

// ── Rechtes Analyse-Panel ── Wertzellen mit den MOTOR-IDs (live_*).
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
        <div class="analysis-cell key">Zeit \\(t\\)</div>                       <div class="analysis-cell val" id="rl_live_t"></div>
        <div class="analysis-cell key">Geschw. \\(v\\)</div>                    <div class="analysis-cell val" id="rl_live_v"></div>
        <div class="analysis-cell key">Winkelgeschw. \\(\\omega\\)</div>        <div class="analysis-cell val" id="rl_live_w"></div>
        <div class="analysis-cell key">Beschl. \\(a\\)</div>                    <div class="analysis-cell val" id="rl_live_a"></div>
        <div class="analysis-cell key">Gewichtskraft \\(F_G\\)</div>            <div class="analysis-cell val" id="rl_live_fg"></div>
        <div class="analysis-cell key">Hangabtrieb \\(F_H\\)</div>              <div class="analysis-cell val" id="rl_live_fh"></div>
        <div class="analysis-cell key">Haftreibung \\(F_R\\)</div>              <div class="analysis-cell val" id="rl_live_fr"></div>
        <div class="analysis-cell key">Drehmoment \\(M\\)</div>                 <div class="analysis-cell val" id="rl_live_m"></div>
      </div>
      <div class="rl-hinweis">Beträge; \\(M\\) um die Drehachse.</div>
    </div>
  </div>
</div>`;

// ── Factory ─────────────────────────────────────────────────────────────────
export function buildRollenFig(fig) {
    if (fig.dataset.built) return;
    fig.dataset.built = '1';

    const auflage = fig.dataset.drehachse !== 'schwerpunkt';
    const rt = createRuntime();
    const p = rt.prefix;

    const scene = document.createElement('div');
    fig.appendChild(scene);
    // EIN globaler Replace prefixt das ganze Skelett inkl. Marker-Referenzen
    // und des Radio-Namens (Fallstrick #14).
    scene.innerHTML = (
      `<div class="aspekt-body">${panelLeft(auflage)}` +
      `<div class="aspekt-main">${RUNBAR}<div class="aspekt-main-content">` +
      `<div class="aspekt-scene">${SVG_SCENE}</div>` +
      `<div class="aspekt-graph">${SVG_GRAPH}</div></div></div>` +
      `${PANEL_RIGHT}</div>`
    ).replace(/rl_/g, p);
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

    const sl_t = ge(p + 't_slider');
    const speedRadios = scene.querySelectorAll(`input[name="${p}speed"]`);
    const tog = {
        forces: ge(p + 'tog_forces'), zerlegung: ge(p + 'tog_zerlegung'),
        moment: ge(p + 'tog_moment'), accel: ge(p + 'tog_accel'),
    };
    let curT = 0, tEnd = 0, speedFactor = 1.0;

    function draw(t) {
        rt.withStore(() => {
            curT = Math.max(0, Math.min(t, tEnd));
            store.simTime = curT;
            Object.assign(store, {
                showForces: tog.forces.checked, showZerlegung: tog.zerlegung.checked,
                showMoment: tog.moment.checked, showAccel: tog.accel.checked,
            });
            updateScene(curT);
            updateGraph(curT);
        });
        sl_t.value = String(curT);
        ge(p + 't_value').textContent = `${fmt(curT)} s`;
        ge(p + 'live_t').textContent = `${fmt(curT)} s`;
    }

    // Einmaliger Aufbau: Parameter sind fest (keine Regler), also genuegt ein
    // Durchrechnen.
    rt.withStore(() => {
        Object.assign(store, {
            drehachse: auflage ? 'auflage' : 'schwerpunkt',
            bodyType: 'solid_cylinder',
            kFactor: computeK('solid_cylinder'),
            alpha_rad: ALPHA_DEG * Math.PI / 180,
            R_m: R_M,
        });
        precompute();
        tEnd = store.simDuration;
        setupScene();
        drawStopwatchMarks();
    });
    sl_t.max = tEnd.toFixed(2);

    sl_t.addEventListener('input', () => { stop(); draw(parseFloat(sl_t.value)); });
    Object.values(tog).forEach(c => c.addEventListener('change', () => draw(curT)));

    // ── Ablauf 0 … t_end, Auto-Stopp, wenn der Koerper den Boden erreicht.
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

    draw(0);
    fig.addEventListener('aspekt-overlay-toggled', () => draw(curT));

    // Diagramm-Hover nur in der Lupe (wie Abb. 1.24).
    attachGraphHover(ge(p + 'graph_hit_rect'), {
        onMove: (x) => {
            const inOverlay = fig.classList.contains('aspekt-im-overlay');
            rt.withStore(() => updateGraphHover(inOverlay ? x : null));
        },
        onLeave: () => rt.withStore(() => updateGraphHover(null)),
    });
}
