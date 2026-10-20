'use strict'

// render.js — Zeichnen des Stoss-Motors (BACKLOG P12-E4).
// Portiert aus der Stand-alone-Sim (Project_stoss_simulation/js/render.js):
// Luftkissenbahn, zwei Gleiter mit Federstummeln, Geschwindigkeitspfeile,
// Schwerpunkt, Stoppuhr, Energie-/Impulsbalken, v(t)-Diagramm.
//
// PORT-AENDERUNGEN (im Code mit "PORT n" markiert):
//  1. Keine starren Prellboecke (k fest, s. state.js) — immer die Feder.
//  2. Pfeile: Spitze als userSpaceOnUse-Marker fester Laenge (ARROW_LEN),
//     Schaft um genau diese Laenge gekuerzt (Runbook #2); die Sim kuerzte um
//     12,5 bei einer Spitze von 15 px.
//  3. Beschriftung der Pfeile per setTexLabel (P28) in der Notation des
//     Kapitels: v_1, v_2 vor und waehrend des Stosses, \tilde v_1, \tilde v_2
//     danach (Gl. eq_stoss_loesung_v1/_v2). Die Sim beschriftet die Pfeile
//     nicht.
//  4. Diagramm: nur v(t) (Nutzerentscheidung), Achsen/Hover-Aufbau aus
//     rollen/render.js (P28-Beschriftung, Achsenpfeil mit Instanz-Prefix,
//     Abszissen-Label am Pfeilende) statt der Sim-Fassung mit Unicode.
//  5. Live-Analyse: die Endgeschwindigkeiten heissen \tilde v (Kapitel statt
//     v' der Sim); Stossdauer und F_max entfallen (k ist fest und im Text
//     kein Thema), dafuer p_ges und E_ges als Zahlen neben den Balken.
//  6. Gemeinsame Bausteine aus ../kreisbewegung/lib/ statt ../../shared/js/.

import {
  SVG_W, TRACK_Y, TRACK_H, GLIDER_H, GLIDER_WIDTH_M, SPRING_REST_LENGTH_M,
  DEFAULT_PPM, MIN_PPM, SIDE_MARGIN_PX, PIXELS_PER_VELOCITY_UNIT, ARROW_LEN,
  SW_HAND_LEN, X1_START_M, X2_START_M,
} from './constants.js'
import { store, DOM } from './state.js'
import { interpolateAt } from './physics.js'
import { fmt } from '../kreisbewegung/lib/format.js'
import { shortenEnd } from '../kreisbewegung/lib/vectors.js'
import { setTexLabel } from '../kreisbewegung/lib/tex-label.js'
import { tAxisStep, niceStepLE } from '../kreisbewegung/lib/ticks.js'
export { fmt }

const NS = 'http://www.w3.org/2000/svg'

function el(tag, attrs) {
  const e = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
  return e
}
function textEl(text, x, y, anchor, cls) {
  const t = el('text', { x, y, 'text-anchor': anchor, class: cls })
  t.textContent = text
  return t
}
const f2 = v => (Number.isFinite(v) ? v : 0).toFixed(2)

// ── Koordinatentransformation ───────────────────────────────────────────────
export function physToScreen(x_m) {
  return { x: SVG_W / 2 + (x_m - store.panOffsetM) * store.ppm, y: TRACK_Y }
}

// ── Auto-Zoom: einmalig je Parametersatz, damit beide Gleiter ueber die ganze
//    Laufzeit im Bild bleiben. Mittelpunkt FEST auf dem Start-Mittelpunkt (Sim:
//    sonst „laufen" ruhende Gleiter beim Reglerzug im Fenster). ─────────────
export function fitCamera() {
  const halfW = GLIDER_WIDTH_M / 2
  const center = (X1_START_M + X2_START_M) / 2
  let maxReach = 0
  for (const arr of [store.x1_data, store.x2_data]) {
    for (const x of arr) {
      const reach = Math.abs(x - center) + halfW
      if (reach > maxReach) maxReach = reach
    }
  }
  const rangeM = Math.max(2 * maxReach, 1.0)
  const availablePx = SVG_W - 2 * SIDE_MARGIN_PX
  store.ppm = Math.min(DEFAULT_PPM, Math.max(MIN_PPM, availablePx / rangeM))
  store.panOffsetM = center
}

// ── Statische Szene: Fahrbahn, Meter-Teilung, Standfuesse ───────────────────
export function drawBackground() {
  const g = DOM.trackGroup
  g.innerHTML = ''
  g.appendChild(el('rect', { x: 0, y: TRACK_Y, width: SVG_W, height: TRACK_H, class: 'st-track-bed' }))
  g.appendChild(el('line', { x1: 0, y1: TRACK_Y, x2: SVG_W, y2: TRACK_Y, class: 'st-track-edge' }))
  g.appendChild(el('line', { x1: 0, y1: TRACK_Y + TRACK_H, x2: SVG_W, y2: TRACK_Y + TRACK_H, class: 'st-track-edge' }))

  const vL = store.panOffsetM - (SVG_W / 2) / store.ppm
  const vR = store.panOffsetM + (SVG_W / 2) / store.ppm
  const start = Math.ceil(vL * 2) / 2
  for (let gm = start; gm <= vR; gm += 0.5) {
    const gFix = Math.round(gm * 10) / 10
    const { x } = physToScreen(gFix)
    if (x < -5 || x > SVG_W + 5) continue
    g.appendChild(el('line', { x1: x, y1: TRACK_Y + TRACK_H - 8, x2: x, y2: TRACK_Y + TRACK_H, class: 'st-track-edge' }))
    if (Math.abs(gFix % 1) < 0.01) {
      g.appendChild(textEl(`${fmt(gFix, 0)} m`, x, TRACK_Y + TRACK_H + 14, 'middle', 'st-track-tick-label'))
    }
  }
  g.appendChild(el('rect', { x: 20, y: TRACK_Y + TRACK_H, width: 14, height: 30, class: 'st-track-foot' }))
  g.appendChild(el('rect', { x: SVG_W - 34, y: TRACK_Y + TRACK_H, width: 14, height: 30, class: 'st-track-foot' }))
}

// Einmalig: TeX der Pfeilbeschriftungen (der Anker bleibt, nur x/y wandern).
export function setupLabels() {
  setTexLabel(DOM.vLabel1, 'v_1')
  setTexLabel(DOM.vLabel2, 'v_2')
  setTexLabel(DOM.vtLabel1, '\\tilde v_1')
  setTexLabel(DOM.vtLabel2, '\\tilde v_2')
}

function drawZigzagSpring(x1, x2, y, amplitude) {
  const coils = 6
  const w = x2 - x1
  if (w <= 1) return `M ${f2(x1)} ${y} L ${f2(x2)} ${y}`
  const seg = w / (coils * 2)
  let d = `M ${f2(x1)} ${y}`
  for (let i = 0; i < coils * 2; i++) {
    d += ` L ${f2(x1 + (i + 1) * seg)} ${y + (i % 2 === 0 ? -amplitude : amplitude)}`
  }
  return d + ` L ${f2(x2)} ${y}`
}

// ── Szene je Zeitpunkt ──────────────────────────────────────────────────────
export function updateScene(t) {
  const { m1, m2, m1Inf, m2Inf, showVectors, showCom } = store
  const v1 = interpolateAt(store.v1_data, t)
  const v2 = interpolateAt(store.v2_data, t)
  const x1 = interpolateAt(store.x1_data, t)
  const x2 = interpolateAt(store.x2_data, t)

  const p1 = physToScreen(x1)
  const p2 = physToScreen(x2)
  const halfWpx = (GLIDER_WIDTH_M / 2) * store.ppm
  const gliderTop = TRACK_Y - GLIDER_H

  const placeGlider = (group, rect, label, px, inf, m, cls) => {
    group.setAttribute('transform', `translate(${f2(px - halfWpx)}, ${gliderTop})`)
    rect.setAttribute('width', f2(2 * halfWpx))
    rect.setAttribute('height', String(GLIDER_H))
    rect.setAttribute('class', `st-glider ${cls}${inf ? ' st-glider-inf' : ''}`)
    label.setAttribute('x', f2(halfWpx))
    label.setAttribute('y', String(GLIDER_H / 2 + 4))
    label.textContent = inf ? '∞' : `${fmt(m, 1)} kg`
  }
  placeGlider(DOM.glider1Group, DOM.glider1Rect, DOM.glider1Label, p1.x, m1Inf, m1, 'st-glider-1')
  placeGlider(DOM.glider2Group, DOM.glider2Rect, DOM.glider2Label, p2.x, m2Inf, m2, 'st-glider-2')

  // Federstummel — je EIN Element pro Gleiter mit fester Ruhelaenge, keine
  // durchgehende Feder (die Gleiter sind zwei freie Koerper, die nur beim
  // Kontakt wechselwirken). Ist die Luecke kleiner als die volle Ruhelaenge,
  // stauchen sich beide Stummel symmetrisch. PORT 1: immer Feder.
  const springY = gliderTop + GLIDER_H / 2
  const s1x = p1.x + halfWpx, s2x = p2.x - halfWpx
  const gapPx = Math.max(0, s2x - s1x)
  const halfRestPx = (SPRING_REST_LENGTH_M / 2) * store.ppm
  const armPx = gapPx < 2 * halfRestPx ? gapPx / 2 : halfRestPx
  DOM.springPath.setAttribute('d',
    `${drawZigzagSpring(s1x, s1x + armPx, springY, 7)} ${drawZigzagSpring(s2x - armPx, s2x, springY, 7)}`)

  // Geschwindigkeitspfeile ueber den Gleitern + Beschriftung (PORT 2/3)
  const after = store.approaching && t >= store.tContactEnd
  const vecY = gliderTop - 22
  const drawVec = (line, lblV, lblVt, px, v, mInf) => {
    const len = v * PIXELS_PER_VELOCITY_UNIT
    const end = (showVectors && !mInf && Math.abs(v) >= 0.02)
      ? shortenEnd(px, vecY, px + len, vecY, ARROW_LEN) : null
    const on = !!end
    if (on) {
      line.setAttribute('x1', f2(px)); line.setAttribute('y1', vecY)
      line.setAttribute('x2', f2(end.x2)); line.setAttribute('y2', end.y2)
    }
    line.setAttribute('visibility', on ? 'visible' : 'hidden')
    // Beschriftung mittig ueber dem Pfeil; vor dem Stoss v, danach \tilde v
    const lx = px + len / 2
    for (const [lbl, show] of [[lblV, on && !after], [lblVt, on && after]]) {
      lbl.setAttribute('x', f2(lx)); lbl.setAttribute('y', String(vecY - 15))
      lbl.setAttribute('visibility', show ? 'visible' : 'hidden')
    }
  }
  drawVec(DOM.vVector1, DOM.vLabel1, DOM.vtLabel1, p1.x, v1, m1Inf)
  drawVec(DOM.vVector2, DOM.vLabel2, DOM.vtLabel2, p2.x, v2, m2Inf)

  // Schwerpunkt (nur sinnvoll, wenn beide Massen endlich sind). Auf der
  // Bahnmitte, „S" rechts daneben — die Sim setzt ihn unter die Bahn, wo er
  // mit den Meter-Beschriftungen kollidiert.
  if (showCom && !m1Inf && !m2Inf) {
    const pc = physToScreen((m1 * x1 + m2 * x2) / (m1 + m2))
    DOM.comMarker.setAttribute('transform', `translate(${f2(pc.x)}, ${TRACK_Y + TRACK_H / 2 - 2})`)
    DOM.comMarker.setAttribute('visibility', 'visible')
  } else {
    DOM.comMarker.setAttribute('visibility', 'hidden')
  }

  // Stoppuhr (kanonisch: Hauptzeiger 1 U/60s, Subdial 1 U/s)
  const ma = (t % 60) / 60 * 2 * Math.PI - Math.PI / 2
  DOM.swHand.setAttribute('x2', f2(SW_HAND_LEN * Math.cos(ma)))
  DOM.swHand.setAttribute('y2', f2(SW_HAND_LEN * Math.sin(ma)))
  const sa = (t % 1) * 2 * Math.PI - Math.PI / 2
  DOM.subHand.setAttribute('x2', f2(13 * Math.cos(sa)))
  DOM.subHand.setAttribute('y2', f2(25 + 13 * Math.sin(sa)))

  DOM.timeLabel.innerHTML = `<i>t</i> = ${fmt(t, 2)} s`

  // Live-Analyse (PORT 5)
  DOM.liveV1.textContent = `${fmt(v1, 2)} m/s`
  DOM.liveV2.textContent = `${fmt(v2, 2)} m/s`
  DOM.liveV1t.textContent = after ? `${fmt(store.v1Final, 2)} m/s` : '—'
  DOM.liveV2t.textContent = after ? `${fmt(store.v2Final, 2)} m/s` : '—'

  updateBars(t)
}

// ── Energie-/Impulsbalken (aus der Sim) + Summen ────────────────────────────
function updateBars(t) {
  const { m1Inf, m2Inf } = store
  const ek1 = interpolateAt(store.ek1_data, t)
  const ek2 = interpolateAt(store.ek2_data, t)
  const es = interpolateAt(store.es_data, t)
  const eTot = ek1 + ek2 + es
  const denom = eTot > 1e-6 ? eTot : 1
  DOM.barE1.style.width = `${(ek1 / denom) * 100}%`
  DOM.barE2.style.width = `${(ek2 / denom) * 100}%`
  DOM.barEs.style.width = `${(es / denom) * 100}%`

  const p1 = interpolateAt(store.p1_data, t)
  const p2 = interpolateAt(store.p2_data, t)
  const initP1 = m1Inf ? 0 : store.m1 * Math.abs(store.v1)
  const initP2 = m2Inf ? 0 : store.m2 * Math.abs(store.v2)
  const scale = Math.max(1.0, (initP1 + initP2) * 1.2)
  const setP = (bar, P) => {
    bar.style.width = `${Math.min(50, (Math.abs(P) / scale) * 50)}%`
    bar.style.left = P >= 0 ? '50%' : 'auto'
    bar.style.right = P < 0 ? '50%' : 'auto'
  }
  setP(DOM.barP1, p1)
  setP(DOM.barP2, p2)
  const wand = m1Inf || m2Inf
  DOM.momNote.style.display = wand ? 'block' : 'none'
  DOM.livePges.textContent = wand ? '—' : `${fmt(p1 + p2, 2)} kg·m/s`
  DOM.liveEges.textContent = `${fmt(eTot, 3)} J`
}

export function drawStopwatchMarks() {
  DOM.swMarks.innerHTML = ''
  for (let s = 0; s < 60; s++) {
    const a = (s / 60) * 2 * Math.PI
    const ri = 60 - (s % 5 === 0 ? 8 : 5)
    DOM.swMarks.appendChild(el('line', {
      x1: f2(ri * Math.sin(a)), y1: f2(-ri * Math.cos(a)),
      x2: f2(60 * Math.sin(a)), y2: f2(-60 * Math.cos(a)),
      class: 'sw-mark', 'stroke-width': s % 5 === 0 ? 2 : 1,
    }))
  }
  DOM.sdMarks.innerHTML = ''
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * Math.PI
    DOM.sdMarks.appendChild(el('line', {
      x1: f2(10 * Math.sin(a)), y1: f2(25 - 10 * Math.cos(a)),
      x2: f2(13 * Math.sin(a)), y2: f2(25 - 13 * Math.cos(a)),
      'stroke-width': 1, class: 'sw-mark',
    }))
  }
}

// ── Diagramm v1(t), v2(t) (PORT 4) ──────────────────────────────────────────
const axisMarkerId = () => `${store.idPrefix}arr-axis-g`
function ensureAxisMarker(svgEl) {
  if (svgEl.querySelector('#' + axisMarkerId())) return
  let defs = svgEl.querySelector('defs')
  if (!defs) { defs = document.createElementNS(NS, 'defs'); svgEl.insertBefore(defs, svgEl.firstChild) }
  const marker = el('marker', { id: axisMarkerId(), markerWidth: 6, markerHeight: 4, refX: 0, refY: 2, orient: 'auto' })
  marker.appendChild(el('polygon', { points: '0 0, 6 2, 0 4', class: 'arr-axis-poly' }))
  defs.appendChild(marker)
}

export function updateGraph(time) {
  const svgEl = DOM.graphSvg
  const lim = store.axisLimits.v
  if (!lim || !store.t_data.length) return
  const vb = svgEl.getAttribute('viewBox').split(' ')
  const W = parseFloat(vb[2]), H = parseFloat(vb[3])
  const P = { top: 36, right: 25, bottom: 40, left: 84 }
  const PLOT_W = W - P.left - P.right, PLOT_H = H - P.top - P.bottom
  const t_max = lim.t_max
  const scaleT = tt => P.left + (Math.min(tt, t_max) / t_max) * PLOT_W
  const scaleY = v => P.top + PLOT_H - ((v - lim.min) / (lim.max - lim.min)) * PLOT_H
  const yZero = scaleY(0)

  const g = DOM.gridGroup
  g.innerHTML = ''
  g.appendChild(el('rect', { x: P.left, y: P.top - 10, width: PLOT_W + 10, height: PLOT_H + 10, class: 'graph-bg' }))

  const yStep = niceStepLE(lim.max - lim.min, 4)
  for (let yv = Math.ceil(lim.min / yStep) * yStep; yv <= lim.max + yStep * 0.01; yv = Math.round((yv + yStep) * 1e6) / 1e6) {
    const py = scaleY(yv)
    g.appendChild(el('line', { x1: P.left, y1: f2(py), x2: P.left + PLOT_W, y2: f2(py), class: 'grid-line' }))
    g.appendChild(textEl(fmt(yv, yStep < 1 ? 1 : 0), P.left - 8, f2(py + 3.5), 'end', 'tick-label'))
  }
  const tStep = tAxisStep(t_max)
  for (let tv = 0; tv <= t_max + tStep * 0.01; tv = Math.round((tv + tStep) * 1e6) / 1e6) {
    const px = scaleT(tv)
    g.appendChild(el('line', { x1: f2(px), y1: P.top, x2: f2(px), y2: H - P.bottom, class: 'grid-line' }))
    g.appendChild(textEl(fmt(tv, tStep < 1 ? 1 : 0), f2(px), H - P.bottom + 16, 'middle', 'tick-label'))
  }

  ensureAxisMarker(svgEl)
  const mk = `url(#${axisMarkerId()})`
  g.appendChild(el('line', { x1: P.left, y1: H - P.bottom, x2: P.left, y2: P.top, class: 'axis-line', 'stroke-width': 1.5, 'marker-end': mk }))
  // Abszisse am Nulldurchgang (v ist vorzeichenbehaftet)
  g.appendChild(el('line', { x1: P.left, y1: f2(yZero), x2: P.left + PLOT_W, y2: f2(yZero), class: 'axis-line', 'stroke-width': 1.5, 'marker-end': mk }))
  const yl = el('text', { x: 0, y: 0, class: 'axis-label', 'text-anchor': 'middle',
    transform: `translate(${P.left - 62}, ${P.top + PLOT_H / 2}) rotate(-90)` })
  g.appendChild(yl)
  setTexLabel(yl, 'v\\,/\\,(\\mathrm{m/s})')
  const xl = el('text', { x: P.left + PLOT_W + 9, y: H - 5, class: 'axis-label', 'text-anchor': 'end' })
  g.appendChild(xl)
  setTexLabel(xl, 't\\,/\\,\\mathrm{s}')
  setTexLabel(DOM.graphTitle, '\\text{Geschwindigkeiten }v_1(t),\\ v_2(t)')

  // Kurven wachsen mit der Zeit (wie die Sim)
  const plotIdx = (() => { const i = store.t_data.findIndex(tt => tt > time); return i === -1 ? store.t_data.length : i })()
  const pts = (data) => {
    const out = []
    for (let i = 0; i < plotIdx; i++) out.push(`${f2(scaleT(store.t_data[i]))},${f2(scaleY(data[i]))}`)
    if (plotIdx > 0) out.push(`${f2(scaleT(time))},${f2(scaleY(interpolateAt(data, time)))}`)
    return out.join(' ')
  }
  DOM.lineV1.setAttribute('points', pts(store.v1_data))
  DOM.lineV2.setAttribute('points', pts(store.v2_data))
  for (const [dot, data] of [[DOM.dotV1, store.v1_data], [DOM.dotV2, store.v2_data]]) {
    if (time > 0) {
      dot.setAttribute('cx', f2(scaleT(time)))
      dot.setAttribute('cy', f2(scaleY(interpolateAt(data, time))))
      dot.setAttribute('visibility', 'visible')
    } else {
      dot.setAttribute('visibility', 'hidden')
    }
  }

  DOM.graphHitRect.setAttribute('x', P.left)
  DOM.graphHitRect.setAttribute('y', P.top)
  DOM.graphHitRect.setAttribute('width', PLOT_W)
  DOM.graphHitRect.setAttribute('height', PLOT_H)
  store.graphScale = { P, PLOT_W, PLOT_H, t_max, lim, nowT: Math.min(time, t_max) }
  if (store.hoverT !== null) drawHover(store.hoverT)
}

// ── Hover-Werte (nur in der Lupe, wie Abb. 1.24/1.71) ───────────────────────
function hideHover() {
  for (const e of [DOM.hoverLine, DOM.hoverDotV1, DOM.hoverDotV2, DOM.hoverTooltip]) e.setAttribute('visibility', 'hidden')
}
function drawHover(tReq) {
  const gs = store.graphScale
  if (!gs) { hideHover(); return }
  const { P, PLOT_W, PLOT_H, t_max, lim, nowT } = gs
  const t = Math.max(0, Math.min(tReq, t_max, nowT))
  store.hoverT = t
  const xPix = P.left + (t / t_max) * PLOT_W
  const scaleY = v => P.top + PLOT_H - ((v - lim.min) / (lim.max - lim.min)) * PLOT_H
  const v1 = interpolateAt(store.v1_data, t), v2 = interpolateAt(store.v2_data, t)
  DOM.hoverLine.setAttribute('x1', f2(xPix)); DOM.hoverLine.setAttribute('x2', f2(xPix))
  DOM.hoverLine.setAttribute('y1', P.top); DOM.hoverLine.setAttribute('y2', P.top + PLOT_H)
  DOM.hoverLine.setAttribute('visibility', 'visible')
  for (const [dot, v] of [[DOM.hoverDotV1, v1], [DOM.hoverDotV2, v2]]) {
    dot.setAttribute('cx', f2(xPix)); dot.setAttribute('cy', f2(scaleY(v)))
    dot.setAttribute('visibility', 'visible')
  }

  const txt = DOM.hoverTooltipText
  txt.innerHTML = ''
  const row = (y, sym, sub, rest, cls) => {
    const ts = el('tspan', { x: 8, y })
    if (cls) ts.setAttribute('class', cls)
    const it = el('tspan', { 'font-style': 'italic' })
    it.textContent = sym
    ts.appendChild(it)
    if (sub) { const s = el('tspan', { 'font-size': '75%', dy: 3 }); s.textContent = sub; ts.appendChild(s) }
    const r = el('tspan', sub ? { dy: -3 } : {})
    r.textContent = rest
    ts.appendChild(r)
    txt.appendChild(ts)
  }
  row(16, 't', '', ` = ${fmt(t, 2)} s`)
  row(31, 'v', '1', ` = ${fmt(v1, 2)} m/s`, 'st-tip-1')
  row(46, 'v', '2', ` = ${fmt(v2, 2)} m/s`, 'st-tip-2')
  const bb = txt.getBBox()
  const boxW = bb.width + 16, boxH = bb.height + 12
  DOM.hoverTooltipBg.setAttribute('width', f2(boxW))
  DOM.hoverTooltipBg.setAttribute('height', f2(boxH))
  const tx = Math.max(P.left, Math.min(P.left + PLOT_W - boxW, xPix + 12))
  DOM.hoverTooltip.setAttribute('transform', `translate(${f2(tx)}, ${P.top + 6})`)
  DOM.hoverTooltip.setAttribute('visibility', 'visible')
}
export function updateGraphHover(localX) {
  const gs = store.graphScale
  if (localX === null || !gs) { store.hoverT = null; hideHover(); return }
  const xc = Math.max(gs.P.left, Math.min(gs.P.left + gs.PLOT_W, localX))
  drawHover((xc - gs.P.left) / gs.PLOT_W * gs.t_max)
}
