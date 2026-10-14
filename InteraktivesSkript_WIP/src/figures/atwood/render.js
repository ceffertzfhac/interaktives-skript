'use strict'

// render.js — Zeichnen des Atwood-Motors (BACKLOG P12-E2).
// Portiert aus der Stand-alone-Sim (Project_atwood_simulation v2.4.0),
// physikalisch und geometrisch unveraendert.
//
// PORT-AENDERUNGEN (je mit "PORT" im Code markiert):
//  1. Gemeinsame Bausteine aus ../kreisbewegung/lib/ statt ../../shared/js/
//     (das Geschwister-Verzeichnis ist nicht Teil von Input/).
//  2. Der Achsen-Marker der Diagramme traegt den Instanz-Prefix. Die Quelle
//     legt ihn mit der FESTEN id "arr-axis-g" an — im Skript haette jede
//     Figur denselben Marker, url(#arr-axis-g) zeigte auf den der ersten
//     Figur der Seite, und steht die in einem versteckten Teilbaum, bleiben
//     ALLE Achsen ohne Spitze, still (Runbook-Fallstrick, 3x passiert).
//  3. Beschriftungen per setTexLabel (P28): Massen-Labels, Achsen, Titel und
//     die cm-Einheit des Lineals als echter Formelsatz statt Unicode-Index
//     (m₁ -> m_1). Die Zahlen der Teilung bleiben Text (wie in allen Motoren).
//  4. Abszissen-Beschriftung "t / s" rechtsbuendig unter der Pfeilspitze statt
//     mittig unter der Achse (Haus-Stil P28-6).
//  5. Hover-Tooltip: Symbole mit echtem Index ueber tspansAusTex (P28-4).
//  6. Farben ueber die Tokens --at-m1/--at-m2 statt --c-m1/--c-m2 der Sim
//     (Werte identisch, Darkmode/CVD in darkmode.css / aspekt_paletten.css).
//  7. Linker Diagrammrand 84 statt 58 px, y-Beschriftung 66 statt 40 px vor
//     der Achse: die Aspekt-Figuren zeichnen Diagrammschrift 1,5-fach
//     (--kb-fs, aspekt_kreisbahn.css); mit dem Rand der Sim lag die gedrehte
//     Beschriftung "v_1, v_2 / (m/s)" auf den Teilungszahlen (Screenshot).
import { G, PPM, PPN, CM_PER_M, Y_MAX_CM,
         MASS_BASE, MASS_FACTOR,
         PULLEY_X, PULLEY_Y, PULLEY_R,
         X_LEFT, X_RIGHT,
         Y_APERTURE_BOTTOM,
         SW_RADIUS, SW_HAND_LEN } from './constants.js';
import { store, DOM } from './state.js';
import { svgY, massHalfPx, getAccel, interpolateAt } from './physics.js';
// PORT 1
import { fmt } from '../kreisbewegung/lib/format.js';
import { setTexLabel, tspansAusTex } from '../kreisbewegung/lib/tex-label.js';
import { getNiceTick, tAxisStep } from '../kreisbewegung/lib/ticks.js';
export { fmt };

const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

// fmt() aus lib/format.js (PORT 1) — re-export siehe Import oben

// Adds axis arrowhead marker to a graph SVG's <defs> on first call.
// PORT 2: id mit Instanz-Prefix (s. Kopfkommentar).
const axisMarkerId = () => `${store.idPrefix}arr-axis-g`;
function ensureAxisMarker(svgEl) {
  if (svgEl.querySelector('#' + axisMarkerId())) return;
  let defs = svgEl.querySelector('defs');
  if (!defs) { defs = document.createElementNS(NS, 'defs'); svgEl.insertBefore(defs, svgEl.firstChild); }
  const marker = document.createElementNS(NS, 'marker');
  marker.setAttribute('id', axisMarkerId());
  marker.setAttribute('markerWidth', '6'); marker.setAttribute('markerHeight', '4');
  marker.setAttribute('refX', '0');        marker.setAttribute('refY', '2');
  marker.setAttribute('orient', 'auto');
  const poly = document.createElementNS(NS, 'polygon');
  poly.setAttribute('points', '0 0, 6 2, 0 4');
  poly.setAttribute('class', 'arr-axis-poly');
  marker.appendChild(poly);
  defs.appendChild(marker);
}

// ── Ruler (left edge, shows cm scale) ────────────────────────────────────────
export function drawRuler() {
  const g = DOM.rulerGroup;
  g.innerHTML = '';
  const rx = 8, rw = 22;
  // Background
  g.appendChild(el('rect', {
    x: rx, y: Y_APERTURE_BOTTOM, width: rw, height: (Y_MAX_CM / CM_PER_M) * PPM,
    class: 'ruler-bg', rx: 2,
  }));
  // Tick marks every 10cm, labels every 50cm
  for (let cm = 0; cm <= Y_MAX_CM; cm += 10) {
    const y = Y_APERTURE_BOTTOM + cm;   // 1 cm = 1 px (PPM=100)
    const isMajor = cm % 50 === 0;
    const tickLen = isMajor ? 10 : 5;
    g.appendChild(el('line', {
      x1: rx + rw - tickLen, y1: y, x2: rx + rw, y2: y,
      class: 'ruler-tick',
    }));
    if (isMajor) {
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', String(rx + rw - tickLen - 2));
      t.setAttribute('y', String(y + 3.5));
      t.setAttribute('text-anchor', 'end');
      t.setAttribute('class', 'ruler-text');
      t.textContent = `${Y_MAX_CM - cm}`;
      g.appendChild(t);
    }
  }
  // Unit label
  const lbl = document.createElementNS(NS, 'text');
  lbl.setAttribute('x', String(rx + rw / 2));
  lbl.setAttribute('y', String(Y_APERTURE_BOTTOM + 12));
  lbl.setAttribute('text-anchor', 'middle');
  lbl.setAttribute('class', 'ruler-text');
  g.appendChild(lbl);
  setTexLabel(lbl, '\\mathrm{cm}');   // PORT 3
}

// ── Stopwatch ─────────────────────────────────────────────────────────────────
export function drawStopwatchMarks() {
  DOM.swMarks.innerHTML = '';
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * 2 * Math.PI - Math.PI / 2;
    const isMaj = i % 5 === 0;
    const r_in  = isMaj ? SW_RADIUS - 8 : SW_RADIUS - 3;
    DOM.swMarks.appendChild(el('line', {
      x1: r_in * Math.cos(angle), y1: r_in * Math.sin(angle),
      x2: SW_RADIUS * Math.cos(angle), y2: SW_RADIUS * Math.sin(angle),
      'stroke-width': isMaj ? 2 : 1, class: 'sw-mark',
    }));
  }
  // Subdial: 10 marks for tenths of a second (subdial center at (0, 25), r=13)
  DOM.sdMarks.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * 2 * Math.PI - Math.PI / 2;
    DOM.sdMarks.appendChild(el('line', {
      x1: 10 * Math.cos(angle), y1: 25 + 10 * Math.sin(angle),
      x2: 13 * Math.cos(angle), y2: 25 + 13 * Math.sin(angle),
      'stroke-width': 1, class: 'sw-mark',
    }));
  }
}

// PORT 3: "m_1 = 4,8 kg" als Formelsatz; {,} verhindert den Wortabstand nach
// dem Dezimalkomma. Aendert sich nur mit dem Regler — setTexLabel cacht je
// String, das Neusetzen pro Frame ist also nur ein Neuausrichten.
const massTex = (i, m) => `m_${i}=${fmt(m, 1).replace(',', '{,}')}\\,\\mathrm{kg}`;

// ── Scene update ──────────────────────────────────────────────────────────────
export function updateScene(t, y1_m, y2_m) {
  const { m1, m2, showForces, showNetForce } = store;
  const { a: accel, T: tens } = getAccel(m1, m2);

  const m1_w = MASS_BASE + m1 * MASS_FACTOR;
  const m2_w = MASS_BASE + m2 * MASS_FACTOR;
  const m1_h = m1_w, m2_h = m2_w;
  const m1_hpx = m1_h / 2;
  const m2_hpx = m2_h / 2;

  const y1_svg = svgY(y1_m);
  const y2_svg = svgY(y2_m);

  // Position masses
  DOM.mass1Group.setAttribute('transform',
    `translate(${X_LEFT - m1_w / 2}, ${y1_svg - m1_hpx})`);
  DOM.mass1Rect.setAttribute('width', String(m1_w));
  DOM.mass1Rect.setAttribute('height', String(m1_h));
  DOM.mass1Label.setAttribute('x', String(-6));
  DOM.mass1Label.setAttribute('y', String(m1_hpx));
  DOM.mass1Label.setAttribute('text-anchor', 'end');
  setTexLabel(DOM.mass1Label, massTex(1, m1));   // PORT 3

  DOM.mass2Group.setAttribute('transform',
    `translate(${X_RIGHT - m2_w / 2}, ${y2_svg - m2_hpx})`);
  DOM.mass2Rect.setAttribute('width', String(m2_w));
  DOM.mass2Rect.setAttribute('height', String(m2_h));
  DOM.mass2Label.setAttribute('x', String(m2_w + 6));
  DOM.mass2Label.setAttribute('y', String(m2_hpx));
  DOM.mass2Label.setAttribute('text-anchor', 'start');
  setTexLabel(DOM.mass2Label, massTex(2, m2));   // PORT 3

  // Rope
  DOM.rope.setAttribute('d',
    `M ${X_LEFT} ${y1_svg} V ${PULLEY_Y} A ${PULLEY_R} ${PULLEY_R} 0 0 1 ${X_RIGHT} ${PULLEY_Y} V ${y2_svg}`);

  // Force vectors
  const vis = showForces ? 'visible' : 'hidden';
  const netVis = (showForces && showNetForce) ? 'visible' : 'hidden';
  const Fg1 = m1 * G * PPN, Fg2 = m2 * G * PPN;
  const T_len = tens * PPN;
  const Fnet1_len = Math.abs(m1 * accel) * PPN;
  const Fnet2_len = Math.abs(m2 * accel) * PPN;

  setVec(DOM.fG1,  X_LEFT,  y1_svg + m1_hpx, X_LEFT,  y1_svg + m1_hpx + Fg1, vis);
  setVec(DOM.fT1,  X_LEFT,  y1_svg - m1_hpx, X_LEFT,  y1_svg - m1_hpx - T_len, vis);
  setVec(DOM.fG2,  X_RIGHT, y2_svg + m2_hpx, X_RIGHT, y2_svg + m2_hpx + Fg2, vis);
  setVec(DOM.fT2,  X_RIGHT, y2_svg - m2_hpx, X_RIGHT, y2_svg - m2_hpx - T_len, vis);
  setVec(DOM.fNet1, X_LEFT,  y1_svg, X_LEFT,  y1_svg + m1 * accel * PPN, netVis);
  setVec(DOM.fNet2, X_RIGHT, y2_svg, X_RIGHT, y2_svg - m2 * accel * PPN, netVis);

  // Stopwatch: main hand = 1 rev/60s (seconds), sub hand = 1 rev/s (tenths)
  const ma = (t % 60) / 60 * 2 * Math.PI - Math.PI / 2;
  DOM.swHand.setAttribute('x2', String(SW_HAND_LEN * Math.cos(ma)));
  DOM.swHand.setAttribute('y2', String(SW_HAND_LEN * Math.sin(ma)));
  const sa = (t % 1) * 2 * Math.PI - Math.PI / 2;
  DOM.subHand.setAttribute('x2', String(13 * Math.cos(sa)));
  DOM.subHand.setAttribute('y2', String(25 + 13 * Math.sin(sa)));

  // Time label
  DOM.timeLabel.innerHTML = `<i>t</i> = ${fmt(t)} s`;

  // Live analysis
  const v1 = interpolateAt(store.v1_data, t);
  const v2 = interpolateAt(store.v2_data, t);
  DOM.liveA1.textContent    = `${fmt(-accel, 3)} m/s²`;
  DOM.liveA2.textContent    = `${fmt(accel, 3)} m/s²`;
  DOM.liveTens.textContent  = `${fmt(tens, 2)} N`;
  DOM.liveFg1.textContent   = `${fmt(m1 * G, 2)} N`;
  DOM.liveFg2.textContent   = `${fmt(m2 * G, 2)} N`;
  // F_ges,i = m_i · a_i mit a_i im selben Höhen-Vorzeichen wie live_a1/live_a2 (B14)
  DOM.liveFnet1.textContent = `${fmt(m1 * -accel, 2)} N`;
  DOM.liveFnet2.textContent = `${fmt(m2 * accel, 2)} N`;
  DOM.liveV1.textContent    = `${fmt(v1, 3)} m/s`;
  DOM.liveV2.textContent    = `${fmt(v2, 3)} m/s`;
  DOM.liveY1.textContent    = `${fmt(Y_MAX_CM - y1_m * CM_PER_M, 1)} cm`;
  DOM.liveY2.textContent    = `${fmt(Y_MAX_CM - y2_m * CM_PER_M, 1)} cm`;
  DOM.liveYdiff.textContent = `${fmt((y2_m - y1_m) * CM_PER_M, 1)} cm`;
}

function setVec(lineEl, x1, y1, x2, y2, vis) {
  lineEl.setAttribute('x1', x1); lineEl.setAttribute('y1', y1);
  lineEl.setAttribute('x2', x2); lineEl.setAttribute('y2', y2);
  // Only show if vector has meaningful length
  const len = Math.abs(y2 - y1) + Math.abs(x2 - x1);
  lineEl.setAttribute('visibility', vis === 'visible' && len > 1 ? 'visible' : 'hidden');
}

// ── Graph rendering ───────────────────────────────────────────────────────────
// PORT 3: Symbole, Einheiten und Titel als TeX (setTexLabel). unitTxt ist der
// Klartext fuer den Hover-Tooltip (dort bleibt es Text, s. PORT 5).
const GRAPH_TYPE_INFO = {
  y:     { unit: '\\mathrm{cm}',         unitTxt: 'cm',   label1: 'y_1',  label2: 'y_2',  title1: '\\text{Position }y_1(t)',          title2: '\\text{Position }y_2(t)',          titleBoth: '\\text{Positionen }y_1,\\,y_2' },
  v:     { unit: '(\\mathrm{m/s})',     unitTxt: 'm/s',  label1: 'v_1',  label2: 'v_2',  title1: '\\text{Geschwindigkeit }v_1(t)',   title2: '\\text{Geschwindigkeit }v_2(t)',   titleBoth: '\\text{Geschwindigkeiten }v_1,\\,v_2' },
  a:     { unit: '(\\mathrm{m/s^2})',   unitTxt: 'm/s²', label1: 'a_1',  label2: 'a_2',  title1: '\\text{Beschleunigung }a_1(t)',    title2: '\\text{Beschleunigung }a_2(t)',    titleBoth: '\\text{Beschleunigungen }a_1,\\,a_2' },
  ydiff: { unit: '\\mathrm{cm}',         unitTxt: 'cm',   label1: '\\Delta y',  label2: null, title1: '\\text{Abstand der Massen }\\Delta y(t)', title2: null, titleBoth: null },
  yrel:  { unit: '\\mathrm{cm}',         unitTxt: 'cm',   label1: '\\Delta y_1', label2: '\\Delta y_2', title1: '\\text{Verschiebung }\\Delta y_1(t)', title2: '\\text{Verschiebung }\\Delta y_2(t)', titleBoth: '\\text{Verschiebungen }\\Delta y_1,\\,\\Delta y_2' },
};


export function updateGraphs(time) {
  const { mode, type1, type2, subject } = store.graphCfg;

  DOM.graphSvgSingle.style.display = mode === '1' ? 'block' : 'none';
  DOM.graphSvgTop.style.display    = mode === '2' ? 'block' : 'none';
  DOM.graphSvgBottom.style.display = mode === '2' ? 'block' : 'none';

  if (mode === '1') {
    store.graphScale.top = null; store.graphScale.bottom = null;
    hideGraphHover('top'); hideGraphHover('bottom');
    drawSingleGraph(DOM.graphSvgSingle, time, type1, subject, false, 'single');
  } else {
    store.graphScale.single = null;
    hideGraphHover('single');
    drawSingleGraph(DOM.graphSvgTop,    time, type1, 'm1', true, 'top');
    drawSingleGraph(DOM.graphSvgBottom, time, type2, 'm2', true, 'bottom');
  }

  // Hover-Werte (I13.1): bei offenem Hover jeden Frame mit der frischen
  // Skala neu berechnen (inkl. I14-Sync).
  refreshHover();
}

function drawSingleGraph(svgEl, time, type, subject, isStacked, slot) {
  if (!store.t_data.length) return;
  const vb     = svgEl.getAttribute('viewBox').split(' ');
  const SVG_W  = parseFloat(vb[2]);
  const SVG_H  = parseFloat(vb[3]);
  const P      = { top: 30, right: 25, bottom: 40, left: 84 };   // PORT 7
  const PLOT_W = SVG_W - P.left - P.right;
  const PLOT_H = SVG_H - P.top  - P.bottom;

  const { t_data } = store;
  const t_max = store.t_end;
  const isYdiff = type === 'ydiff';
  const key1 = isYdiff ? 'ydiff' : `${type}${subject === 'm2' ? '2' : '1'}`;
  const key2 = (!isYdiff && subject === 'both') ? `${type}2` : null;

  if (!store.axisLimits[key1]) return;
  const lim1  = store.axisLimits[key1];
  const lim2  = key2 ? store.axisLimits[key2] : null;

  const rawMin = Math.min(lim1.min, lim2 ? lim2.min : Infinity);
  const rawMax = Math.max(lim1.max, lim2 ? lim2.max : -Infinity);
  const range  = Math.max(Math.abs(rawMax - rawMin), 0.001);
  const step   = getNiceTick(range);
  const nMin   = Math.floor(rawMin / step - 0.5) * step;
  const nMax   = Math.ceil(rawMax  / step + 0.5) * step;
  const nRange = nMax - nMin;

  const scaleT = t => t_max > 0 ? P.left + (t / t_max) * PLOT_W : P.left;
  const scaleY = v => SVG_H - P.bottom - ((v - nMin) / nRange) * PLOT_H;

  // Clear grid group
  const gridEl = svgEl.querySelector('.graph_grid');
  gridEl.innerHTML = '';

  // Graph background — 10 px Luft über y-Pfeil und rechts vom x-Pfeil
  gridEl.appendChild(el('rect', {
    x: P.left, y: P.top - 10, width: PLOT_W + 10, height: PLOT_H + 10, class: 'graph-bg',
  }));

  // Grid lines + Y ticks
  let yv = nMin;
  while (yv <= nMax + step * 0.01) {
    const py = scaleY(yv);
    if (py >= P.top - 1 && py <= SVG_H - P.bottom + 1) {
      gridEl.appendChild(el('line', { x1: P.left, y1: py, x2: P.left + PLOT_W, y2: py, class: 'grid-line' }));
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', String(P.left - 5));
      t.setAttribute('y', String(py + 3.5));
      t.setAttribute('text-anchor', 'end');
      t.setAttribute('class', 'tick-label');
      t.textContent = fmt(yv, Math.abs(yv) < 1 && step < 1 ? 2 : 1);
      gridEl.appendChild(t);
    }
    yv = Math.round((yv + step) * 1e6) / 1e6;
  }

  // X-axis ticks — mindestens 3 Zeitmarken außer 0
  const tStep = tAxisStep(t_max);
  let tv = 0;
  while (tv <= t_max + tStep * 0.01) {
    const px = scaleT(Math.min(tv, t_max));
    gridEl.appendChild(el('line', { x1: px, y1: P.top, x2: px, y2: SVG_H - P.bottom, class: 'grid-line' }));
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', String(px));
    t.setAttribute('y', String(SVG_H - P.bottom + 13));
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('class', 'tick-label');
    t.textContent = fmt(tv, 1);
    gridEl.appendChild(t);
    tv = Math.round((tv + tStep) * 1e6) / 1e6;
  }

  // Axis lines — y-Achse von unten nach oben (marker-end zeigt aufwärts)
  ensureAxisMarker(svgEl);
  gridEl.appendChild(el('line', {
    x1: P.left, y1: SVG_H - P.bottom, x2: P.left, y2: P.top,
    class: 'axis-line', 'stroke-width': 1.5, 'marker-end': `url(#${axisMarkerId()})`,
  }));
  gridEl.appendChild(el('line', {
    x1: P.left, y1: SVG_H - P.bottom, x2: P.left + PLOT_W, y2: SVG_H - P.bottom,
    class: 'axis-line', 'stroke-width': 1.5, 'marker-end': `url(#${axisMarkerId()})`,
  }));

  // Axis labels
  const info = GRAPH_TYPE_INFO[type] || GRAPH_TYPE_INFO.ydiff;
  const yLabelText = (() => {
    if (isYdiff) return `\\Delta y\\,/\\,${info.unit}`;
    if (subject === 'both') return `${info.label1},\\,${info.label2}\\,/\\,${info.unit}`;
    return `${subject === 'm2' ? info.label2 : info.label1}\\,/\\,${info.unit}`;
  })();
  const yAxisLabel = el('text', {
    x: 0, y: 0, class: 'axis-label',
    transform: `translate(${P.left - 66}, ${P.top + PLOT_H / 2}) rotate(-90)`,   // PORT 7
    'text-anchor': 'middle',
  });
  setTexLabel(yAxisLabel, yLabelText);   // PORT 3
  gridEl.appendChild(yAxisLabel);

  // PORT 4: rechtsbuendig unter der Pfeilspitze (Linienende + Markerlaenge).
  const xAxisLabel = el('text', {
    x: P.left + PLOT_W + 9, y: SVG_H - 5, class: 'axis-label', 'text-anchor': 'end',
  });
  setTexLabel(xAxisLabel, 't\\,/\\,\\mathrm{s}');
  gridEl.appendChild(xAxisLabel);

  // Data up to current time
  const plotIdx = (() => {
    let i = t_data.findIndex(tv => tv > time);
    return i === -1 ? t_data.length : i;
  })();

  const buildPoints = (data) => {
    const pts = [];
    for (let i = 0; i < plotIdx; i++) pts.push(`${scaleT(t_data[i])},${scaleY(data[i])}`);
    if (plotIdx > 0 && time > 0) {
      const cv = interpolateAt(data, time);
      pts.push(`${scaleT(Math.min(time, t_max))},${scaleY(cv)}`);
    }
    return pts.join(' ');
  };

  const color1 = subject === 'm2' ? 'var(--at-m2)' : 'var(--at-m1)';
  const line1 = svgEl.querySelector('.graph_line_1');
  line1.setAttribute('points', buildPoints(lim1.full_data));
  line1.style.stroke = color1;
  line1.style.display = 'block';

  const line2 = svgEl.querySelector('.graph_line_2');
  if (key2 && lim2) {
    line2.setAttribute('points', buildPoints(lim2.full_data));
    line2.style.stroke = 'var(--at-m2)';
    line2.style.display = 'block';
  } else {
    line2.style.display = 'none';
  }

  // Current position dot
  const pt1 = svgEl.querySelector('.graph_point_1');
  if (plotIdx > 0 && time > 0) {
    const cv = interpolateAt(lim1.full_data, time);
    pt1.setAttribute('cx', String(scaleT(Math.min(time, t_max))));
    pt1.setAttribute('cy', String(scaleY(cv)));
    pt1.style.fill = color1;
    pt1.setAttribute('visibility', 'visible');
  } else {
    pt1.setAttribute('visibility', 'hidden');
  }
  const pt2 = svgEl.querySelector('.graph_point_2');
  if (key2 && lim2 && plotIdx > 0 && time > 0) {
    const cv = interpolateAt(lim2.full_data, time);
    pt2.setAttribute('cx', String(scaleT(Math.min(time, t_max))));
    pt2.setAttribute('cy', String(scaleY(cv)));
    pt2.style.fill = 'var(--at-m2)';
    pt2.setAttribute('visibility', 'visible');
  } else {
    pt2.setAttribute('visibility', 'hidden');
  }

  // Graph title
  const titleEl = svgEl.querySelector('.graph_title');
  const titleText = (() => {
    if (isYdiff) return info.title1;
    if (isStacked) return subject === 'm2' ? info.title2 : info.title1;
    if (subject === 'both') return info.titleBoth;
    return subject === 'm2' ? info.title2 : info.title1;
  })();
  setTexLabel(titleEl, titleText);   // PORT 3

  // Hover-Werte (I13.1): Hit-Rect-Geometrie aus denselben Lokalen wie
  // scaleT/scaleY synchronisieren; graphScale ist die einzige Quelle der
  // Wahrheit für updateGraphHover().
  DOM.graphHitRect[slot].setAttribute('x', P.left);
  DOM.graphHitRect[slot].setAttribute('y', P.top);
  DOM.graphHitRect[slot].setAttribute('width', PLOT_W);
  DOM.graphHitRect[slot].setAttribute('height', PLOT_H);
  const hoverLines = [{ key: key1, color: color1, label: subject === 'm2' ? info.label2 : info.label1 }];
  if (key2 && lim2) hoverLines.push({ key: key2, color: 'var(--at-m2)', label: info.label2 });
  store.graphScale[slot] = { P, PLOT_W, PLOT_H, SVG_H, t_max, nMin, nRange, lines: hoverLines, unit: info.unitTxt, nowT: Math.min(time, t_max) };
}

// ── Hover-Werte (I13.1) + Dual-Sync (I14) ────────────────────────────────────
function hideGraphHover(slot) {
  DOM.hoverLine[slot].setAttribute('visibility', 'hidden');
  DOM.hoverPoint[slot].forEach(p => p.setAttribute('visibility', 'hidden'));
  DOM.hoverTooltip[slot].setAttribute('visibility', 'hidden');
}

function otherSlot(slot) {
  return slot === 'top' ? 'bottom' : slot === 'bottom' ? 'top' : null;
}

function drawHoverAtT(slot, t) {
  const gs = store.graphScale[slot];
  if (!gs) { hideGraphHover(slot); return; }
  if (!store.t_data.length) { hideGraphHover(slot); return; }
  const { P, PLOT_W, PLOT_H, SVG_H, t_max, nMin, nRange, lines, unit } = gs;
  const scaleT = tt => t_max > 0 ? P.left + (Math.min(tt, t_max) / t_max) * PLOT_W : P.left;
  const scaleY = v => SVG_H - P.bottom - ((v - nMin) / nRange) * PLOT_H;
  const xPix = scaleT(t);

  DOM.hoverLine[slot].setAttribute('x1', xPix); DOM.hoverLine[slot].setAttribute('x2', xPix);
  DOM.hoverLine[slot].setAttribute('y1', P.top); DOM.hoverLine[slot].setAttribute('y2', SVG_H - P.bottom);
  DOM.hoverLine[slot].setAttribute('visibility', 'visible');

  const pointEls = DOM.hoverPoint[slot];
  const rows = [{ text: `t = ${fmt(t, 2)} s`, italic: true }];
  lines.forEach((ln, idx) => {
    const pe = pointEls[idx];
    if (!pe) return;
    const arr = store.axisLimits[ln.key]?.full_data;
    const v = arr ? interpolateAt(arr, t) : 0;
    pe.setAttribute('cx', xPix);
    pe.setAttribute('cy', scaleY(v));
    pe.style.fill = ln.color;
    pe.setAttribute('visibility', 'visible');
    // PORT 5: Symbol mit echtem Index (tspansAusTex), Wert als Text.
    rows.push({ tex: lines.length > 1 ? ln.label : null, text: `${fmt(v, 3)} ${unit}`, color: ln.color });
  });
  for (let i = lines.length; i < pointEls.length; i++) pointEls[i].setAttribute('visibility', 'hidden');

  renderHoverTooltip(slot, rows, xPix, P, PLOT_W);
}

function renderHoverTooltip(slot, rows, xPix, P, plotW) {
  const textEl2 = DOM.hoverTooltipText[slot];
  textEl2.innerHTML = '';
  const lineH = 15;
  rows.forEach((row, i) => {
    const tspan = el('tspan', { x: 8, y: 16 + i * lineH });
    if (row.color) tspan.style.fill = row.color;
    if (row.tex) {
      tspansAusTex(tspan, row.tex);
      tspan.appendChild(document.createTextNode(`: ${row.text}`));
    } else if (row.italic) {
      const sym = el('tspan', { 'font-style': 'italic' });
      sym.textContent = 't';
      tspan.appendChild(sym);
      tspan.appendChild(document.createTextNode(row.text.slice(1)));
    } else {
      tspan.textContent = row.text;
    }
    textEl2.appendChild(tspan);
  });

  const bbox = textEl2.getBBox();
  const boxW = bbox.width + 16, boxH = bbox.height + 12;
  DOM.hoverTooltipBg[slot].setAttribute('width', boxW);
  DOM.hoverTooltipBg[slot].setAttribute('height', boxH);
  DOM.hoverTooltipBg[slot].setAttribute('x', 0);
  DOM.hoverTooltipBg[slot].setAttribute('y', 0);

  let tx = xPix + 12;
  tx = Math.max(P.left, Math.min(P.left + plotW - boxW, tx));
  DOM.hoverTooltip[slot].setAttribute('transform', `translate(${tx}, ${P.top + 6})`);
  DOM.hoverTooltip[slot].setAttribute('visibility', 'visible');
}

// Zeichnet den Hover-Cursor im hoverSourceSlot neu (wächst mit der laufenden
// Wiedergabe) und im Zwei-Diagramm-Modus zusätzlich im jeweils anderen Slot
// bei derselben Zeit (I14: beide Slots teilen sich dort stets die Zeitachse).
function refreshHover() {
  const slot = store.hoverSourceSlot;
  if (!slot) return;
  const gs = store.graphScale[slot];
  if (!gs) {
    hideGraphHover(slot);
    const o = otherSlot(slot);
    if (o) hideGraphHover(o);
    return;
  }
  const t = Math.max(0, Math.min(store.hoverT, gs.t_max, gs.nowT));
  store.hoverT = t;
  drawHoverAtT(slot, t);
  if (store.graphCfg.mode === '2') {
    const other = otherSlot(slot);
    if (other) {
      const gsOther = store.graphScale[other];
      if (gsOther) drawHoverAtT(other, Math.max(0, Math.min(t, gsOther.t_max, gsOther.nowT)));
      else hideGraphHover(other);
    }
  }
}

/**
 * Hover-Cursor + Tooltip für die aktuell gehoverte lokale x-Koordinate im
 * angegebenen Diagramm-Slot ('single'/'top'/'bottom'). Liest store.graphScale
 * (von drawSingleGraph() befüllt). Im Zwei-Diagramm-Modus wird zusätzlich der
 * jeweils andere Slot synchronisiert (I14).
 */
export function updateGraphHover(slot, localX) {
  if (localX === null) {
    if (store.hoverSourceSlot === slot) {
      store.hoverSourceSlot = null;
      store.hoverT = null;
      hideGraphHover('single'); hideGraphHover('top'); hideGraphHover('bottom');
    }
    return;
  }
  const gs = store.graphScale[slot];
  if (!gs) { hideGraphHover(slot); return; }
  const xClamped = Math.max(gs.P.left, Math.min(gs.P.left + gs.PLOT_W, localX));
  const rawT = ((xClamped - gs.P.left) / gs.PLOT_W) * gs.t_max;
  store.hoverSourceSlot = slot;
  store.hoverT = Math.max(0, Math.min(rawT, gs.t_max, gs.nowT));
  refreshHover();
}
