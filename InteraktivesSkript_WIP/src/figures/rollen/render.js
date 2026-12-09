'use strict'

// render.js — Zeichnen des Rollen-Motors (BACKLOG P12-E3).
// Portiert aus der Stand-alone-Sim (Project_rolling_bodies_simulation v2.3.0:
// render-core/render-scene/render-vectors/render-graph). Die Physik ist die der
// Sim; die Szene folgt im Bildaufbau den statischen Abb. 1.71/1.72.
//
// PORT-AENDERUNGEN (im Code mit "PORT n" markiert):
//  1. GESPIEGELT: in der Sim faellt die Ebene nach rechts ab, in den
//     Abbildungen steigt sie nach rechts an und der Koerper rollt nach links
//     unten (Text 1.5.13: „in negative x-Richtung und in negative
//     y-Richtung"). physToScreen() spiegelt die x-Komponente; damit dreht der
//     Koerper gegen den Uhrzeigersinn, wie der Drehsinn-Pfeil der Vorlage.
//  2. Kraefte wie in den Abbildungen: F_G, Hangabtriebskraft F_H, Haftreibung
//     F_R, gestrichelte Zerlegung von F_G, Hebelarm r, Drehmoment M (⊙, zeigt
//     aus der Zeichenebene) und Drehsinn. F_H, r, M und Drehsinn hat die Sim
//     nicht; die Normalkraft der Sim zeichnen die Abbildungen nicht.
//     Angriffspunkte je Drehachse (store.drehachse): 'auflage' (Abb. 1.71:
//     F_H, M und Drehsinn am Auflagepunkt, r vom Auflagepunkt zum Schwerpunkt)
//     oder 'schwerpunkt' (Abb. 1.72: F_H, M und Drehsinn am Schwerpunkt, r zum
//     Auflagepunkt). Alle Kraefte maszstaeblich (PX_PER_N), die Sim skaliert
//     ebenso linear (linearFPx).
//  3. Feste Szene statt setupViewport()/Kamera der Sim (s. constants.js): die
//     Ebene ist ein gefuelltes Dreieck wie in der Vorlage, ohne m-Teilung und
//     Hindernis; Koordinatensystem x, y, z (⊙) links, hoeher als in der Vorlage (P12-E10).
//  4. Statt innerHTML-Neubau je Frame stehen alle Pfeile und Beschriftungen im
//     Skelett und werden nur verschoben — Beschriftungen per setTexLabel (P28)
//     brauchen einen festen Anker.
//  5. Diagramm: v(t) des Schwerpunkts, Achsen, Raster, Hover aus dem bereits
//     portierten atwood/render.js (P28-Beschriftung, Achsenpfeil mit
//     Instanz-Prefix, Abszissen-Label am Pfeilende) statt der Sim-Fassung mit
//     Unicode-Beschriftung.
//  6. Gemeinsame Bausteine aus ../kreisbewegung/lib/ statt ../../shared/js/.

import { MASS, PPM, SVG_W, SVG_H, FOOT_X, GROUND_Y, RAMP_LEN_M, PX_PER_N, ARROW_LEN,
         SW_RADIUS, SW_HAND_LEN, SW_SUB_R, SW_SUB_CY } from './constants.js';
import { store, DOM } from './state.js';
import { dynamics, makeInterp } from './physics.js';
import { fmt } from '../kreisbewegung/lib/format.js';
import { setTexLabel } from '../kreisbewegung/lib/tex-label.js';
import { shortenEnd } from '../kreisbewegung/lib/vectors.js';
import { getNiceTick, tAxisStep } from '../kreisbewegung/lib/ticks.js';
export { fmt };

const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}
const q = id => document.getElementById(store.idPrefix + id);
const f2 = v => (Number.isFinite(v) ? v : 0).toFixed(2);

// ── Geometrie ────────────────────────────────────────────────────────────────
// Hangkoordinate s ab der oberen Kante abwaerts, n senkrecht zur Ebene nach
// oben (Sim: xLoc/yLoc). PORT 1: x gespiegelt.
function topCorner() {
  const ca = Math.cos(store.alpha_rad), sa = Math.sin(store.alpha_rad);
  return { x: FOOT_X + RAMP_LEN_M * ca * PPM, y: GROUND_Y - RAMP_LEN_M * sa * PPM };
}
export function physToScreen(s, n) {
  const ca = Math.cos(store.alpha_rad), sa = Math.sin(store.alpha_rad);
  const top = topCorner();
  return {
    x: top.x - s * PPM * ca - n * PPM * sa,
    y: top.y + s * PPM * sa - n * PPM * ca,
  };
}
// Einheitsrichtungen im Bildschirm (y nach unten)
function dirs() {
  const ca = Math.cos(store.alpha_rad), sa = Math.sin(store.alpha_rad);
  return {
    down:  { x: -ca, y: sa },    // hangabwaerts
    up:    { x: ca,  y: -sa },   // hangaufwaerts
    into:  { x: sa,  y: ca },    // senkrecht in die Ebene
    out:   { x: -sa, y: -ca },   // senkrecht aus der Ebene
  };
}

// Pfeil: Schaft um die Spitzenlaenge kuerzen, damit die Spitze (Marker
// userSpaceOnUse, refX 0) genau auf dem Zielpunkt sitzt (Runbook #2).
function setArrow(line, x1, y1, dx, dy, on) {
  const end = on ? shortenEnd(x1, y1, x1 + dx, y1 + dy, ARROW_LEN) : null;
  if (!end) { line.setAttribute('visibility', 'hidden'); return; }
  line.setAttribute('x1', f2(x1)); line.setAttribute('y1', f2(y1));
  line.setAttribute('x2', f2(end.x2)); line.setAttribute('y2', f2(end.y2));
  line.setAttribute('visibility', 'visible');
}
function setLabel(lbl, x, y, anchor, on) {
  lbl.setAttribute('x', f2(x)); lbl.setAttribute('y', f2(y));
  lbl.setAttribute('text-anchor', anchor);
  lbl.setAttribute('visibility', on ? 'visible' : 'hidden');
}

// ── Statischer Teil: Ebene, Boden, α, Koordinatensystem, Beschriftungs-TeX ──
export function setupScene() {
  const top = topCorner();
  const g = DOM.rampG;
  g.innerHTML = '';
  // Boden unter der Ebene (Vorlage: die Pfeile enden in der grauen Unterlage)
  g.appendChild(el('rect', { x: 0, y: GROUND_Y, width: SVG_W, height: SVG_H - GROUND_Y, class: 'rl-floor' }));
  g.appendChild(el('polygon', {
    points: `${f2(FOOT_X)},${GROUND_Y} ${f2(top.x)},${f2(top.y)} ${f2(top.x)},${GROUND_Y}`,
    class: 'rl-ramp',
  }));
  g.appendChild(el('line', { x1: 0, y1: GROUND_Y, x2: f2(top.x), y2: GROUND_Y, class: 'rl-ground' }));
  // Winkel α am Fuss (Vorlage: Bogen im Dreieck, α darin). Radien so gross,
  // dass das F_R-Label nicht auf α liegt, wenn der Koerper unten ankommt.
  const rA = 100, al = store.alpha_rad;
  g.appendChild(el('path', {
    d: `M ${FOOT_X + rA} ${GROUND_Y} A ${rA} ${rA} 0 0 0 ${f2(FOOT_X + rA * Math.cos(al))} ${f2(GROUND_Y - rA * Math.sin(al))}`,
    class: 'rl-angle-arc',
  }));
  const ta = el('text', {
    x: f2(FOOT_X + 122 * Math.cos(al / 2)), y: f2(GROUND_Y - 122 * Math.sin(al / 2)),
    class: 'rl-scene-label', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
  });
  g.appendChild(ta);
  setTexLabel(ta, '\\alpha');

  // Koordinatensystem wie in der Vorlage: x nach rechts, y nach oben, z (⊙)
  // aus der Zeichenebene heraus. Hoeher als in der Vorlage (oy 180 statt 268):
  // am Ende liegt der Koerper unten in der Ecke, und Umriss bzw. das
  // F_H-Label von Abb. 1.72 laegen sonst auf der x-Beschriftung (P12-E10).
  const c = DOM.coordG;
  c.innerHTML = '';
  const ox = 32, oy = 180, L = 52;
  const mk = `url(#${store.idPrefix}arr-ax)`;
  c.appendChild(el('line', { x1: ox, y1: oy, x2: ox + L - ARROW_LEN, y2: oy, class: 'rl-axis', 'marker-end': mk }));
  c.appendChild(el('line', { x1: ox, y1: oy, x2: ox, y2: oy - L + ARROW_LEN, class: 'rl-axis', 'marker-end': mk }));
  c.appendChild(el('circle', { cx: ox, cy: oy, r: 5, class: 'rl-axis-ring' }));
  c.appendChild(el('circle', { cx: ox, cy: oy, r: 1.6, class: 'rl-axis-dot' }));
  const lab = (x, y, tex, anchor) => {
    const t = el('text', { x, y, class: 'rl-scene-label', 'text-anchor': anchor, 'dominant-baseline': 'middle' });
    c.appendChild(t);
    setTexLabel(t, tex);
  };
  lab(ox + L + 8, oy, 'x', 'start');
  lab(ox, oy - L - 10, 'y', 'middle');
  lab(ox - 9, oy + 13, 'z', 'end');

  // Vektor-Beschriftungen: fester TeX-Text, je Frame nur verschoben.
  setTexLabel(q('lbl_fg'), '\\vec F_G');
  setTexLabel(q('lbl_fh'), '\\vec F_H');
  setTexLabel(q('lbl_fr'), '\\vec F_R');
  setTexLabel(q('lbl_r'),  '\\vec r');
  setTexLabel(q('lbl_m'),  '\\vec M');
  setTexLabel(q('lbl_a'),  '\\vec a');

  // Koerper: Radius + Speichen (Sim: updateCylinderStyle, Vollzylinder)
  const Rpx = store.R_m * PPM;
  DOM.body.setAttribute('r', f2(Rpx));
  [[0, -Rpx], [Rpx, 0], [0, Rpx], [-Rpx, 0]].forEach(([x, y], i) => {
    const sp = q('sp' + (i + 1));
    sp.setAttribute('x2', f2(x)); sp.setAttribute('y2', f2(y));
  });
}

// ── Stoppuhr (Sim: drawStopwatchMarks/updateStopwatch, 1:1) ─────────────────
export function drawStopwatchMarks() {
  const { swMarks, swSubMarks } = DOM;
  swMarks.innerHTML = '';
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * 2 * Math.PI - Math.PI / 2;
    const isMaj = i % 5 === 0;
    const rIn = isMaj ? SW_RADIUS - 8 : SW_RADIUS - 3;
    swMarks.appendChild(el('line', {
      x1: rIn * Math.cos(angle), y1: rIn * Math.sin(angle),
      x2: SW_RADIUS * Math.cos(angle), y2: SW_RADIUS * Math.sin(angle),
      'stroke-width': isMaj ? 2 : 1, class: 'sw-mark',
    }));
  }
  swSubMarks.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * 2 * Math.PI - Math.PI / 2;
    const rIn = SW_SUB_R - 3;
    swSubMarks.appendChild(el('line', {
      x1: rIn * Math.cos(angle), y1: SW_SUB_CY + rIn * Math.sin(angle),
      x2: SW_SUB_R * Math.cos(angle), y2: SW_SUB_CY + SW_SUB_R * Math.sin(angle),
      'stroke-width': 1, class: 'sw-mark',
    }));
  }
}
function updateStopwatch(t) {
  const ma = (t % 60) / 60 * 2 * Math.PI - Math.PI / 2;
  DOM.swMainHand.setAttribute('x2', String(SW_HAND_LEN * Math.cos(ma)));
  DOM.swMainHand.setAttribute('y2', String(SW_HAND_LEN * Math.sin(ma)));
  const sa = (t % 1) * 2 * Math.PI - Math.PI / 2;
  DOM.swSubHand.setAttribute('x2', String(SW_SUB_R * Math.cos(sa)));
  DOM.swSubHand.setAttribute('y2', String(SW_SUB_CY + SW_SUB_R * Math.sin(sa)));
}

// ── Szene je Zeitpunkt ──────────────────────────────────────────────────────
export function updateScene(t) {
  const interp = makeInterp(t);
  const s = interp(store.fullData.s);
  const phi = interp(store.fullData.phi);
  const v = interp(store.fullData.v);
  const w = interp(store.fullData.omega);
  const Rpx = store.R_m * PPM;
  const sp = physToScreen(s, store.R_m);
  const cp = physToScreen(s, 0);
  const d = dirs();
  const { a, FG, FH, FR, FN } = dynamics();
  const auflage = store.drehachse === 'auflage';
  const pv = auflage ? cp : sp;   // Drehachse

  // Koerper; PORT 1: Rollen nach links = gegen den Uhrzeigersinn = negativer
  // SVG-Drehwinkel.
  DOM.bodyG.setAttribute('transform', `translate(${f2(sp.x)},${f2(sp.y)})`);
  DOM.spokesG.setAttribute('transform', `rotate(${(-phi * 180 / Math.PI).toFixed(3)})`);

  const K = PX_PER_N;
  const onF = store.showForces, onZ = store.showZerlegung, onM = store.showMoment, onA = store.showAccel;

  // Gewichtskraft am Schwerpunkt, senkrecht nach unten
  setArrow(q('vec_fg'), sp.x, sp.y, 0, FG * K, onF);
  setLabel(q('lbl_fg'), sp.x + 9, sp.y + FG * K - 12, 'start', onF);

  // Zerlegung von F_G (gestrichelt): parallel am Schwerpunkt, senkrecht am
  // Auflagepunkt in die Ebene — wie die gestrichelten Linien der Vorlage.
  setArrow(q('z_par'), sp.x, sp.y, d.down.x * FH * K, d.down.y * FH * K, onZ);
  setArrow(q('z_perp'), cp.x, cp.y, d.into.x * FN * K, d.into.y * FN * K, onZ);

  // Hangabtriebskraft hangabwaerts, Angriffspunkt je Drehachse
  const fhAt = auflage ? cp : sp;
  setArrow(q('vec_fh'), fhAt.x, fhAt.y, d.down.x * FH * K, d.down.y * FH * K, onF);
  const fhTip = { x: fhAt.x + d.down.x * FH * K, y: fhAt.y + d.down.y * FH * K };
  // 1.71: Beschriftung ueber der Spitze; 1.72 liegt dort \vec a -> darunter.
  const fhSide = auflage ? d.out : d.into;
  setLabel(q('lbl_fh'), fhTip.x + fhSide.x * 15 + d.down.x * 4, fhTip.y + fhSide.y * 15 + d.down.y * 4, 'end', onF);

  // Haftreibung am Auflagepunkt hangaufwaerts
  setArrow(q('vec_fr'), cp.x, cp.y, d.up.x * FR * K, d.up.y * FR * K, onF);
  const frTip = { x: cp.x + d.up.x * FR * K, y: cp.y + d.up.y * FR * K };
  // Beschriftung hangaufwaerts hinter Koerper und Drehsinn-Bogen: direkt ueber
  // der kurzen Spitze laege sie auf dem Kreisumriss (Sichtung 2026-10-20).
  const frAt = Math.max(FR * K + 6, 0.75 * store.R_m * PPM);
  setLabel(q('lbl_fr'), cp.x + d.up.x * frAt + d.out.x * 12, cp.y + d.up.y * frAt + d.out.y * 12, 'start', onF);

  // Hebelarm r: von der Drehachse zum Angriffspunkt der drehenden Kraft
  const rFrom = auflage ? cp : sp, rTo = auflage ? sp : cp;
  setArrow(q('vec_r'), rFrom.x, rFrom.y, rTo.x - rFrom.x, rTo.y - rFrom.y, onM);
  // bei 72 % statt der Mitte: ausserhalb des Drehsinn-Bogens (Radius 0,55 R)
  const rLbl = { x: rFrom.x + (rTo.x - rFrom.x) * 0.72, y: rFrom.y + (rTo.y - rFrom.y) * 0.72 };
  setLabel(q('lbl_r'), rLbl.x + d.up.x * 9, rLbl.y + d.up.y * 9, 'start', onM);

  // Drehmoment ⊙ an der Drehachse + Drehsinn-Bogen (gegen den Uhrzeigersinn)
  const ring = q('m_ring'), dot = q('m_dot');
  [ring, dot].forEach(e => {
    e.setAttribute('cx', f2(pv.x)); e.setAttribute('cy', f2(pv.y));
    e.setAttribute('visibility', onM ? 'visible' : 'hidden');
  });
  const rr = 0.55 * Rpx;
  // \vec M ausserhalb des Drehsinn-Bogens: 1.71 rechts unten in der Ebene
  // (rechts der F_⊥-Linie), 1.72 rechts oben innerhalb des Koerpers.
  const mAng = (auflage ? -40 : 55) * Math.PI / 180, mRad = rr + 14;
  setLabel(q('lbl_m'), pv.x + mRad * Math.cos(mAng), pv.y - mRad * Math.sin(mAng),
           auflage ? 'start' : 'middle', onM);
  const a0 = -100 * Math.PI / 180;
  const a1 = 150 * Math.PI / 180 - ARROW_LEN / rr;   // Ende um die Spitze gekuerzt
  const P = ang => ({ x: pv.x + rr * Math.cos(ang), y: pv.y - rr * Math.sin(ang) });
  const p0 = P(a0), p1 = P(a1);
  const arc = q('drehsinn');
  arc.setAttribute('d', `M ${f2(p0.x)} ${f2(p0.y)} A ${f2(rr)} ${f2(rr)} 0 1 0 ${f2(p1.x)} ${f2(p1.y)}`);
  arc.setAttribute('visibility', onM ? 'visible' : 'hidden');

  // Beschleunigung des Schwerpunkts (Vorlage 1.72: grau, parallel ueber F_H);
  // Laenge = m·a im Kraftmassstab, also so lang wie F_H − F_R.
  const aOff = 7;
  const aAt = { x: sp.x + d.out.x * aOff, y: sp.y + d.out.y * aOff };
  setArrow(q('vec_a'), aAt.x, aAt.y, d.down.x * MASS * a * K, d.down.y * MASS * a * K, onA);
  const aTip = { x: aAt.x + d.down.x * MASS * a * K, y: aAt.y + d.down.y * MASS * a * K };
  setLabel(q('lbl_a'), aTip.x + d.out.x * 14, aTip.y + d.out.y * 14, 'end', onA);

  updateStopwatch(t);
  DOM.timeLabel.innerHTML = `<i>t</i> = ${fmt(t)} s`;

  // Live-Analyse (Betraege, m = 1 kg wie in der Sim)
  const M = auflage ? store.R_m * FH : store.R_m * FR;
  DOM.liveV.textContent  = `${fmt(v, 3)} m/s`;
  DOM.liveW.textContent  = `${fmt(w, 2)} rad/s`;
  DOM.liveA.textContent  = `${fmt(a, 3)} m/s²`;
  DOM.liveFg.textContent = `${fmt(FG, 2)} N`;
  DOM.liveFh.textContent = `${fmt(FH, 2)} N`;
  DOM.liveFr.textContent = `${fmt(FR, 2)} N`;
  DOM.liveM.textContent  = `${fmt(M, 3)} N·m`;
}

// ── Diagramm v(t) (PORT 5: aus atwood/render.js drawSingleGraph) ────────────
const axisMarkerId = () => `${store.idPrefix}arr-axis-g`;
function ensureAxisMarker(svgEl) {
  if (svgEl.querySelector('#' + axisMarkerId())) return;
  let defs = svgEl.querySelector('defs');
  if (!defs) { defs = document.createElementNS(NS, 'defs'); svgEl.insertBefore(defs, svgEl.firstChild); }
  const marker = el('marker', { id: axisMarkerId(), markerWidth: 6, markerHeight: 4, refX: 0, refY: 2, orient: 'auto' });
  marker.appendChild(el('polygon', { points: '0 0, 6 2, 0 4', class: 'arr-axis-poly' }));
  defs.appendChild(marker);
}

export function updateGraph(time) {
  const svgEl = DOM.graphSvg;
  const { t, v } = store.fullData;
  if (!t.length) return;
  const vb = svgEl.getAttribute('viewBox').split(' ');
  const W = parseFloat(vb[2]), H = parseFloat(vb[3]);
  const P = { top: 36, right: 25, bottom: 40, left: 84 };
  const PLOT_W = W - P.left - P.right, PLOT_H = H - P.top - P.bottom;
  const t_max = store.simDuration;

  const rawMin = 0, rawMax = v[v.length - 1];
  const step = getNiceTick(Math.max(rawMax - rawMin, 0.001));
  const nMin = 0;
  const nMax = Math.ceil(rawMax / step + 0.3) * step;
  const nRange = nMax - nMin;
  const scaleT = tv => P.left + (tv / t_max) * PLOT_W;
  const scaleY = vv => H - P.bottom - ((vv - nMin) / nRange) * PLOT_H;

  const g = DOM.graphGrid;
  g.innerHTML = '';
  g.appendChild(el('rect', { x: P.left, y: P.top - 10, width: PLOT_W + 10, height: PLOT_H + 10, class: 'graph-bg' }));
  for (let yv = nMin; yv <= nMax + step * 0.01; yv = Math.round((yv + step) * 1e6) / 1e6) {
    const py = scaleY(yv);
    g.appendChild(el('line', { x1: P.left, y1: py, x2: P.left + PLOT_W, y2: py, class: 'grid-line' }));
    const tx = el('text', { x: P.left - 8, y: py + 3.5, 'text-anchor': 'end', class: 'tick-label' });
    tx.textContent = fmt(yv, step < 1 ? (step < 0.1 ? 2 : 1) : 0);
    g.appendChild(tx);
  }
  const tStep = tAxisStep(t_max);
  for (let tv = 0; tv <= t_max + tStep * 0.01; tv = Math.round((tv + tStep) * 1e6) / 1e6) {
    const px = scaleT(Math.min(tv, t_max));
    g.appendChild(el('line', { x1: px, y1: P.top, x2: px, y2: H - P.bottom, class: 'grid-line' }));
    // +16 wie die uebrigen Motoren, und die Null rechts der y-Achse: sonst
    // stossen die beiden Nullen am Ursprung zusammen (Sichtung 2026-10-20).
    const tx = el('text', { x: px, y: H - P.bottom + 16, 'text-anchor': tv === 0 ? 'start' : 'middle', class: 'tick-label' });
    tx.textContent = fmt(tv, tStep < 1 ? 1 : 0);
    g.appendChild(tx);
  }
  ensureAxisMarker(svgEl);
  const mk = `url(#${axisMarkerId()})`;
  g.appendChild(el('line', { x1: P.left, y1: H - P.bottom, x2: P.left, y2: P.top, class: 'axis-line', 'stroke-width': 1.5, 'marker-end': mk }));
  g.appendChild(el('line', { x1: P.left, y1: H - P.bottom, x2: P.left + PLOT_W, y2: H - P.bottom, class: 'axis-line', 'stroke-width': 1.5, 'marker-end': mk }));
  const yl = el('text', { x: 0, y: 0, class: 'axis-label', 'text-anchor': 'middle',
    transform: `translate(${P.left - 62}, ${P.top + PLOT_H / 2}) rotate(-90)` });
  g.appendChild(yl);
  setTexLabel(yl, 'v\\,/\\,(\\mathrm{m/s})');
  const xl = el('text', { x: P.left + PLOT_W + 9, y: H - 5, class: 'axis-label', 'text-anchor': 'end' });
  g.appendChild(xl);
  setTexLabel(xl, 't\\,/\\,\\mathrm{s}');
  setTexLabel(DOM.graphTitle, '\\text{Geschwindigkeit des Schwerpunkts }v(t)');

  // Kurve waechst mit der Zeit (wie die Sim und Abb. 1.24)
  const pts = [];
  for (let i = 0; i < t.length && t[i] <= time + 1e-9; i++) pts.push(`${f2(scaleT(t[i]))},${f2(scaleY(v[i]))}`);
  const vNow = makeInterp(time)(v);
  if (time > 0) pts.push(`${f2(scaleT(time))},${f2(scaleY(vNow))}`);
  DOM.graphLine.setAttribute('points', pts.join(' '));
  if (time > 0) {
    DOM.graphPoint.setAttribute('cx', f2(scaleT(time)));
    DOM.graphPoint.setAttribute('cy', f2(scaleY(vNow)));
    DOM.graphPoint.setAttribute('visibility', 'visible');
  } else {
    DOM.graphPoint.setAttribute('visibility', 'hidden');
  }

  DOM.graphHitRect.setAttribute('x', P.left);
  DOM.graphHitRect.setAttribute('y', P.top);
  DOM.graphHitRect.setAttribute('width', PLOT_W);
  DOM.graphHitRect.setAttribute('height', PLOT_H);
  store.graphScale = { P, PLOT_W, PLOT_H, H, t_max, nMin, nRange, nowT: Math.min(time, t_max) };
  if (store.hoverT !== null) drawHover(store.hoverT);
}

// ── Hover-Werte (aus atwood/render.js, ein Slot, eine Kurve) ────────────────
function hideHover() {
  DOM.hoverLine.setAttribute('visibility', 'hidden');
  DOM.hoverPoint.setAttribute('visibility', 'hidden');
  DOM.hoverTooltip.setAttribute('visibility', 'hidden');
}
function drawHover(tReq) {
  const gs = store.graphScale;
  if (!gs) { hideHover(); return; }
  const { P, PLOT_W, PLOT_H, H, t_max, nMin, nRange, nowT } = gs;
  const t = Math.max(0, Math.min(tReq, t_max, nowT));
  store.hoverT = t;
  const xPix = P.left + (t / t_max) * PLOT_W;
  const v = makeInterp(t)(store.fullData.v);
  const yPix = H - P.bottom - ((v - nMin) / nRange) * PLOT_H;
  DOM.hoverLine.setAttribute('x1', xPix); DOM.hoverLine.setAttribute('x2', xPix);
  DOM.hoverLine.setAttribute('y1', P.top); DOM.hoverLine.setAttribute('y2', H - P.bottom);
  DOM.hoverLine.setAttribute('visibility', 'visible');
  DOM.hoverPoint.setAttribute('cx', xPix); DOM.hoverPoint.setAttribute('cy', yPix);
  DOM.hoverPoint.setAttribute('visibility', 'visible');

  const txt = DOM.hoverTooltipText;
  txt.innerHTML = '';
  const row = (y, sym, rest) => {
    const ts = el('tspan', { x: 8, y });
    const it = el('tspan', { 'font-style': 'italic' });
    it.textContent = sym;
    ts.appendChild(it);
    ts.appendChild(document.createTextNode(rest));
    txt.appendChild(ts);
  };
  row(16, 't', ` = ${fmt(t, 2)} s`);
  row(31, 'v', ` = ${fmt(v, 3)} m/s`);
  const bb = txt.getBBox();
  const boxW = bb.width + 16, boxH = bb.height + 12;
  DOM.hoverTooltipBg.setAttribute('width', boxW);
  DOM.hoverTooltipBg.setAttribute('height', boxH);
  let tx = xPix + 12;
  tx = Math.max(P.left, Math.min(P.left + PLOT_W - boxW, tx));
  DOM.hoverTooltip.setAttribute('transform', `translate(${tx}, ${P.top + 6})`);
  DOM.hoverTooltip.setAttribute('visibility', 'visible');
}
export function updateGraphHover(localX) {
  const gs = store.graphScale;
  if (localX === null || !gs) { store.hoverT = null; hideHover(); return; }
  const xc = Math.max(gs.P.left, Math.min(gs.P.left + gs.PLOT_W, localX));
  drawHover((xc - gs.P.left) / gs.PLOT_W * gs.t_max);
}

