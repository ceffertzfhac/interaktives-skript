'use strict'

// render.js — Zeichnen des umlenkrollen-Motors (BACKLOG P12-E2).
// Portiert aus der Stand-alone-Sim (Project_3massen_umlenkrollen_simulation
// v1.2.7), physikalisch und geometrisch unveraendert: drawBackground()
// einmalig, updateScene() bei jeder Parameteraenderung, keine Zeit.
//
// PORT-AENDERUNGEN (je mit "PORT" im Code markiert):
//  1. Gemeinsame Bausteine aus ../kreisbewegung/lib/ statt ../../shared/js/
//     (das Geschwister-Verzeichnis ist nicht Teil von Input/).
//  2. Marker-IDs tragen den Instanz-Prefix. Die Quelle referenziert feste IDs
//     (url(#arrowhead-gravity)) — im Skript zeigte jede Figur auf die Marker
//     der ersten der Seite, und steht die in einem versteckten Teilbaum,
//     bleiben ALLE Pfeile ohne Spitze, still (Runbook-Fallstrick, 3x passiert).
//  3. Beschriftungen per setTexLabel (P28) statt tspan-Nachbau: Kraefte
//     \vec F_{G,1} …, Massen m_1 …, Winkel \alpha_1/\alpha_3, Achsen x/y.
//     Jede Kraftbeschriftung steckt in einer eigenen <g class="ur-label">:
//     setTexLabel haengt die Formel als Geschwister hinter den Anker, und die
//     Kollisionsaufloesung verschiebt die GANZE Einheit (Anker + Formel) per
//     transform auf der <g> — ohne dass die Formel dem Anker nachlaufen muss.
//  4. Die zweite Label-Zeile mit den Komponentenwerten (Sim-Schalter
//     „Vektorkomponenten anzeigen") entfaellt: die Figur hat den Schalter
//     nicht (Nutzerentscheidung 2026-10-15), die Werte stehen im
//     Analyse-Panel.
//  5. Strichstaerke der Vektoren und Abstaende der Beschriftung x1,5 — die
//     Aspekt-Figuren zeichnen Kernsim und Schrift 1,5-fach (--kb-lw/--kb-fs,
//     aspekt_kreisbahn.css); mit den Sim-Abstaenden standen die grossen
//     Formeln auf den Pfeilen. Die Strichstaerke steht als INLINE-Stil, s.
//     createForceVector().
//  6. Kein Hintergrundraster (Sim-Schalter, in der Figur nicht vorhanden).
//  7. Auto-Zoom aus der ui.js der Sim als fitViewBox(): springt statt zu
//     tweenen (die Figur zeichnet bei jedem Reglerschritt neu, ein Tween liefe
//     dem Regler hinterher), misst nur die bewegliche Szene (#content_group)
//     statt das ganze SVG (die Decke laeuft immer ueber die volle Breite und
//     wuerde sonst jeden Ausschnitt sprengen) und geht von der
//     Standardansicht VIEW_* aus statt von der 900er-Buehne.
//  8. getBBox() abgesichert: ohne Layout (jsdom-Smoke-Test, Druck-Klon)
//     entfallen Kollisionsaufloesung und Zoom, statt die Figur abzubrechen.
//  9. Analyse-Panel zusaetzlich mit den drei Gewichtskraeften F_G,1..3
//     (Nutzerwunsch 2026-10-15). Sie stehen auch ohne Gleichgewicht da —
//     gewogen wird immer; gerade dann zeigen sie, warum es keins gibt.

import {
  G, SVG_CENTER_X, PIXELS_PER_CM, FORCE_SCALE_FACTOR, SIZE_PER_KG,
  CEILING_Y, PULLEY_Y, PULLEY_RADIUS, TRIANGLE_SIDE_LENGTH,
  VIEW_X, VIEW_W, VIEW_H, AUTOZOOM_MARGIN,
} from './constants.js'
import { store, DOM } from './state.js'
// PORT 1
import { fmt } from '../kreisbewegung/lib/format.js'
import { shortenEnd } from '../kreisbewegung/lib/vectors.js'
import { setTexLabel } from '../kreisbewegung/lib/tex-label.js'
export { fmt }

const SVGNS = 'http://www.w3.org/2000/svg'
const VEC_STROKE = 2.1 * 1.5   // PORT 5 (Sim: 2,1; Marker skaliert via markerUnits=strokeWidth)
const LBL_GAP = 12             // PORT 5 (Sim: 8) Abstand Beschriftung ↔ Masse
const LBL_OFF = 40             // PORT 5 (Sim: 30) Abstand Beschriftung ↔ Seilkraft an m₂

const VEC_CLASS = {
  gravity: 'vec-gravity',
  tension: 'vec-tension',
  horizontal: 'vec-comp-h',
  vertical: 'vec-comp-v',
}
// PORT 2: Marker-ID je Vektortyp, mit Instanz-Prefix (Skelett in aspekt_umlenkrollen.js).
const MARKER_ID = {
  gravity: 'arrowhead-gravity',
  tension: 'arrowhead-tension',
  horizontal: 'arrowhead-comp-h',
  vertical: 'arrowhead-comp-v',
}
const markerUrl = type => `url(#${store.idPrefix}${MARKER_ID[type]})`

// PORT 8
function bbox(el) {
  if (!el || typeof el.getBBox !== 'function') return null
  try { return el.getBBox() } catch { return null }
}

// ── Statischer Hintergrund (einmalig) ─────────────────────────────────────────
export function drawBackground() {
  DOM.ceiling.setAttribute('y', CEILING_Y - 20)
  DOM.ceiling.setAttribute('height', 20)
  // PORT 3: Achsen des Koordinatensystems (Anker im Skelett)
  const ax = DOM.mainSvg.querySelector('.coordinate-label-x')
  const ay = DOM.mainSvg.querySelector('.coordinate-label-y')
  if (ax) setTexLabel(ax, 'x')
  if (ay) setTexLabel(ay, 'y')
}

// ── Rollen + Halterungen positionieren (parameter-abhängig) ───────────────────
function positionPulleys(pulleyLeftX, pulleyRightX) {
  const lv1 = `${pulleyLeftX - TRIANGLE_SIDE_LENGTH / 2},${CEILING_Y}`
  const lv2 = `${pulleyLeftX + TRIANGLE_SIDE_LENGTH / 2},${CEILING_Y}`
  const lv3 = `${pulleyLeftX},${PULLEY_Y}`
  DOM.pulleyMountLeft.setAttribute('points', `${lv1} ${lv2} ${lv3}`)
  const rv1 = `${pulleyRightX - TRIANGLE_SIDE_LENGTH / 2},${CEILING_Y}`
  const rv2 = `${pulleyRightX + TRIANGLE_SIDE_LENGTH / 2},${CEILING_Y}`
  const rv3 = `${pulleyRightX},${PULLEY_Y}`
  DOM.pulleyMountRight.setAttribute('points', `${rv1} ${rv2} ${rv3}`)
  for (const [el, cx] of [[DOM.pulleyLeft, pulleyLeftX], [DOM.pulleyRight, pulleyRightX]]) {
    el.setAttribute('cx', cx); el.setAttribute('cy', PULLEY_Y)
  }
  for (const [el, cx] of [[DOM.pulleyLeftCenter, pulleyLeftX], [DOM.pulleyRightCenter, pulleyRightX]]) {
    el.setAttribute('cx', cx); el.setAttribute('cy', PULLEY_Y)
  }
}

// ── Kraft-Vektor (Linie + Marker, Schaft gekürzt) ─────────────────────────────
function createForceVector(x1, y1, x2, y2, type, dashed = false) {
  // Gestrichelte Komponenten dünner (Sim: −0,8 bei 2,1 → Faktor 0,62). Da der
  // Marker via markerUnits=strokeWidth skaliert, muß shortenEnd um die
  // *tatsächliche* Marker-Länge (5·sw) kürzen — sonst endet die dünnere
  // gestrichelte Spitze zu kurz.
  const sw = dashed ? VEC_STROKE * (1.3 / 2.1) : VEC_STROKE
  const end = shortenEnd(x1, y1, x2, y2, 5 * sw)
  const line = document.createElementNS(SVGNS, 'line')
  line.setAttribute('x1', x1); line.setAttribute('y1', y1)
  // Vektor kürzer als Pfeilspitze → verborgene Linie; sonst Schaft gekürzt,
  // sodaß die refX=0-Spitze auf (x2,y2) landet.
  if (!end) { line.setAttribute('x2', x2); line.setAttribute('y2', y2); line.setAttribute('display', 'none') }
  else { line.setAttribute('x2', end.x2); line.setAttribute('y2', end.y2) }
  line.setAttribute('class', `vec ${VEC_CLASS[type]}`)
  // Inline-Stil statt Attribut: styles.css setzt global line { stroke-width:
  // 1px } und schlaegt damit jedes Praesentationsattribut — die Pfeile waren
  // haarfein, und weil der Marker in Strich-Einheiten skaliert, war die
  // Spitze 5 px lang, der Schaft aber um 5·sw gekuerzt (Luecke vor der Spitze).
  line.style.strokeWidth = String(sw)
  line.setAttribute('marker-end', markerUrl(type))   // PORT 2
  if (dashed) line.setAttribute('stroke-dasharray', '8 6')
  return line
}

// ── Kraft-Beschriftung als EINE Einheit (PORT 3/4) ────────────────────────────
// Gibt die <g>-Einheit zurück (für die Kollisionsauflösung).
function addForceLabel(x, y, sub, type, anchor = 'start') {
  const unit = document.createElementNS(SVGNS, 'g')
  unit.setAttribute('class', 'ur-label')
  const text = document.createElementNS(SVGNS, 'text')
  text.setAttribute('x', x); text.setAttribute('y', y)
  text.setAttribute('class', `force-label lbl-${type}`)
  text.setAttribute('text-anchor', anchor)
  text.setAttribute('dominant-baseline', 'middle')
  unit.appendChild(text)
  DOM.forceVectorsGroup.appendChild(unit)
  // erst einhängen, dann setzen: so platziert setTexLabel synchron, und die
  // Kollisionsauflösung misst gleich die fertige Formel.
  setTexLabel(text, `\\vec F_{${sub}}`)
  return unit
}

// ── Winkel α zur Horizontalen an m₂ eintragen ─────────────────────────────────
// Gestrichelte Horizontale als Bezugslinie durch den Seil-Angriffspunkt, Bögen
// zwischen Horizontale und jeweiliger Seilstrecke (linkes Seil = angle1 im
// math.-Konventionsraum 90..180°, rechtes = angle3 0..90°), dazu die Bezeichnung
// α₁/α₃. NUR die Bezeichnung — kein Wert (PO-Vorgabe der Sim). Bogenradius
// außerhalb der m₂-Masse, sodaß die Masse (z-Order oben) die Horizontale mittig
// überdeckt und nur die äußeren Bezugs-Stücke sichtbar bleiben.
function drawAngleAtM2(m2Attach, m2Size, angle1, angle3) {
  DOM.angleGroup.innerHTML = ''
  const cx = m2Attach.x, cy = m2Attach.y
  const r = Math.max(28, m2Size / 2 + 10)              // Bogenradius, außerhalb der m₂-Masse
  const armLen = r + 12
  // math-Winkel (y↑) → Bildschirm (y↓): y = cy − r·sin(θ)
  const toScreen = (theta, rad) => ({ x: cx + rad * Math.cos(theta), y: cy - rad * Math.sin(theta) })

  const h = document.createElementNS(SVGNS, 'line')
  h.setAttribute('x1', cx - armLen); h.setAttribute('y1', cy)
  h.setAttribute('x2', cx + armLen); h.setAttribute('y2', cy)
  h.setAttribute('class', 'angle-ref')
  DOM.angleGroup.appendChild(h)

  // Bogen als Polyline (statt SVG-Arc-Sweep-Flag-Raterei): sample im math-Winkelraum.
  const arcPath = (fromTheta, toTheta, steps = 14) => {
    let d = ''
    for (let i = 0; i <= steps; i++) {
      const t = fromTheta + (toTheta - fromTheta) * (i / steps)
      const p = toScreen(t, r)
      d += (i === 0 ? 'M' : 'L') + ` ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
    }
    return d
  }
  const aL = document.createElementNS(SVGNS, 'path')
  aL.setAttribute('d', arcPath(angle1, Math.PI)); aL.setAttribute('class', 'angle-arc')
  DOM.angleGroup.appendChild(aL)
  const aR = document.createElementNS(SVGNS, 'path')
  aR.setAttribute('d', arcPath(0, angle3)); aR.setAttribute('class', 'angle-arc')
  DOM.angleGroup.appendChild(aR)

  // α-Label je Sektor auf der Winkelhalbierenden (gerade außerhalb des Bogens).
  // PORT 3/5: Formelsatz, Abstand zum Bogen 14 statt 6 (größere Schrift).
  const labelAt = (thetaMid, sub) => {
    const p = toScreen(thetaMid, r + 14)
    const t = document.createElementNS(SVGNS, 'text')
    t.setAttribute('x', p.x.toFixed(1)); t.setAttribute('y', p.y.toFixed(1))
    t.setAttribute('class', 'angle-label')
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('dominant-baseline', 'middle')
    DOM.angleGroup.appendChild(t)
    setTexLabel(t, `\\alpha_${sub}`)
  }
  labelAt((angle1 + Math.PI) / 2, '1')   // α₁: Sektor linkes Seil (angle1) ↔ linke Horizontale (π)
  labelAt(angle3 / 2, '3')               // α₃: Sektor rechtes Seil (angle3) ↔ rechte Horizontale (0)
}

// ── Kollisionsauflösung der Label-Einheiten ───────────────────────────────────
// Deterministische Platzierung (an den Vektoren) hält für die meisten
// Konfigurationen, aber bei bestimmten Massen überlappen zwei Einheiten (z. B.
// F_G,2 und F_S,3). Diese Nachbearbeitung schiebt überlappende Label-Boxen
// entlang der Achse geringster Durchdringung (MTV) auseinander — die Massen sind
// feste Hindernisse, damit kein Label auf eine Masse rutscht.
// labels: [Einheit-<g>], obstacles: [{x,y,w,h}].
function resolveLabelCollisions(labels, obstacles) {
  const PAD = 4
  const items = []
  for (const el of labels) {
    const b = bbox(el)                      // PORT 8
    if (!b) return
    items.push({ el, x: b.x, y: b.y, w: b.width, h: b.height, dx: 0, dy: 0, fixed: false })
  }
  obstacles.forEach(o => items.push({ el: null, x: o.x, y: o.y, w: o.w, h: o.h, dx: 0, dy: 0, fixed: true }))

  for (let iter = 0; iter < 20; iter++) {
    let moved = false
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j]
        if (a.fixed && b.fixed) continue
        const ax1 = a.x + a.dx, ay1 = a.y + a.dy, ax2 = ax1 + a.w, ay2 = ay1 + a.h
        const bx1 = b.x + b.dx, by1 = b.y + b.dy, bx2 = bx1 + b.w, by2 = by1 + b.h
        const ox = Math.min(ax2, bx2) - Math.max(ax1, bx1) + PAD // x-Überlappung (+Puffer)
        const oy = Math.min(ay2, by2) - Math.max(ay1, by1) + PAD // y-Überlappung (+Puffer)
        if (ox <= 0 || oy <= 0) continue // keine Überlappung
        // entlang der Achse geringster Durchdringung trennen
        if (ox < oy) {
          const dir = (ax1 + ax2) <= (bx1 + bx2) ? -1 : 1
          if (a.fixed) b.dx -= dir * ox
          else if (b.fixed) a.dx += dir * ox
          else { a.dx += dir * ox / 2; b.dx -= dir * ox / 2 }
        } else {
          const dir = (ay1 + ay2) <= (by1 + by2) ? -1 : 1
          if (a.fixed) b.dy -= dir * oy
          else if (b.fixed) a.dy += dir * oy
          else { a.dy += dir * oy / 2; b.dy -= dir * oy / 2 }
        }
        moved = true
      }
    }
    if (!moved) break
  }
  items.forEach(it => {
    if (it.el && (it.dx || it.dy)) it.el.setAttribute('transform', `translate(${it.dx.toFixed(1)} ${it.dy.toFixed(1)})`)
  })
}

// ── Massen-Gruppe plazieren + beschriften ─────────────────────────────────────
function placeMass(group, rect, label, attach, size, labelTex) {
  rect.setAttribute('width', size); rect.setAttribute('height', size)
  label.setAttribute('x', size / 2); label.setAttribute('y', size / 2)
  group.setAttribute('transform', `translate(${attach.x - size / 2}, ${attach.y})`)
  group.removeAttribute('display')
  setTexLabel(label, labelTex)   // PORT 3
}

// Statt der Sim-Verschiebung nach (−1000, −1000): ausblenden, sonst liefe
// der Zoom (PORT 7) dorthin mit.
function hideMasses() {
  for (const g of [DOM.massLeftGroup, DOM.massMiddleGroup, DOM.massRightGroup]) {
    g.setAttribute('display', 'none')
  }
}

// ── Szene aktualisieren ───────────────────────────────────────────────────────
export function updateScene() {
  const pulleyDist = store.pulleyDistCm * PIXELS_PER_CM
  const pulleyLeftX = SVG_CENTER_X - pulleyDist / 2
  const pulleyRightX = SVG_CENTER_X + pulleyDist / 2
  positionPulleys(pulleyLeftX, pulleyRightX)

  DOM.forceVectorsGroup.innerHTML = ''
  DOM.angleGroup.innerHTML = ''
  const eq = store.equilibrium

  if (!eq || eq.status !== 'ok') {
    DOM.rope.setAttribute('d', '')
    hideMasses()
    return
  }

  const { m2_pos, tp_L, tp_R, m1_attach, m3_attach, T1, T3, Fg2, T1_vec, T3_vec, angle1, angle3 } = eq
  const m1Size = store.m1 * SIZE_PER_KG
  const m2Size = store.m2 * SIZE_PER_KG
  const m3Size = store.m3 * SIZE_PER_KG

  // Seilpfad: m₁ → Rolle links (Bogen) → m₂ → Rolle rechts (Bogen) → m₃
  const d = `M ${m1_attach.x} ${m1_attach.y} ` +
            `L ${eq.exitLeft.x} ${eq.exitLeft.y} ` +
            `A ${PULLEY_RADIUS} ${PULLEY_RADIUS} 0 0 1 ${tp_L.x} ${tp_L.y} ` +
            `L ${m2_pos.x} ${m2_pos.y} ` +
            `L ${tp_R.x} ${tp_R.y} ` +
            `A ${PULLEY_RADIUS} ${PULLEY_RADIUS} 0 0 1 ${eq.exitRight.x} ${eq.exitRight.y} ` +
            `L ${m3_attach.x} ${m3_attach.y}`
  DOM.rope.setAttribute('d', d)

  placeMass(DOM.massLeftGroup, DOM.massLeftRect, DOM.massLeftLabel, m1_attach, m1Size, 'm_1')
  placeMass(DOM.massRightGroup, DOM.massRightRect, DOM.massRightLabel, m3_attach, m3Size, 'm_3')
  placeMass(DOM.massMiddleGroup, DOM.massMiddleRect, DOM.massMiddleLabel, m2_pos, m2Size, 'm_2')

  const m1Center = { x: m1_attach.x, y: m1_attach.y + m1Size / 2 }
  const m3Center = { x: m3_attach.x, y: m3_attach.y + m3Size / 2 }
  const m2Center = { x: m2_pos.x, y: m2_pos.y + m2Size / 2 }
  const m2Attach = { x: m2_pos.x, y: m2_pos.y }
  const labels = []  // Kraft-Label-Einheiten für die Kollisionsauflösung
  const F = FORCE_SCALE_FACTOR
  const add = el => DOM.forceVectorsGroup.appendChild(el)

  // Gewichtskräfte (vertikal nach unten) — Labels AUSSERHALB (m1 links, m3 rechts),
  // m2 rechts des Schwere-Pfeils (weg von den Seilkräften oben).
  if (store.showGravity) {
    add(createForceVector(m1Center.x, m1Center.y, m1Center.x, m1Center.y + T1 * F, 'gravity'))
    add(createForceVector(m2Center.x, m2Center.y, m2Center.x, m2Center.y + Fg2 * F, 'gravity'))
    add(createForceVector(m3Center.x, m3Center.y, m3Center.x, m3Center.y + T3 * F, 'gravity'))
    labels.push(addForceLabel(m1Center.x - m1Size / 2 - LBL_GAP, m1Center.y + (T1 * F) / 2, 'G,1', 'gravity', 'end'))
    labels.push(addForceLabel(m2Center.x + m2Size / 2 + LBL_GAP, m2Center.y + (Fg2 * F) / 2, 'G,2', 'gravity', 'start'))
    labels.push(addForceLabel(m3Center.x + m3Size / 2 + LBL_GAP, m3Center.y + (T3 * F) / 2, 'G,3', 'gravity', 'start'))
  }

  // Seilkräfte (gesamt) — m1/m3 Labels auf der INNEREN Seite (entgegengesetzt zur
  // Schwerkraft), m2-Seilkräfte auf der ÄUSSEREN Seite der jeweiligen Seilstrecke.
  if (store.showTension) {
    add(createForceVector(m1Center.x, m1Center.y, m1Center.x, m1Center.y - T1 * F, 'tension'))
    add(createForceVector(m3Center.x, m3Center.y, m3Center.x, m3Center.y - T3 * F, 'tension'))
    const t1End = { x: m2Attach.x + T1_vec.x * F, y: m2Attach.y + T1_vec.y * F }
    const t3End = { x: m2Attach.x + T3_vec.x * F, y: m2Attach.y + T3_vec.y * F }
    add(createForceVector(m2Attach.x, m2Attach.y, t1End.x, t1End.y, 'tension'))
    add(createForceVector(m2Attach.x, m2Attach.y, t3End.x, t3End.y, 'tension'))
    labels.push(addForceLabel(m1Center.x + m1Size / 2 + LBL_GAP, m1Center.y - (T1 * F) / 2, 'S,1', 'tension', 'start'))
    labels.push(addForceLabel(m3Center.x - m3Size / 2 - LBL_GAP, m3Center.y - (T3 * F) / 2, 'S,3', 'tension', 'end'))
    // Äußere Normale: F_S,li links der linken Seilstrecke, F_S,re rechts der rechten.
    // Label an der Vektorspitze + äußere Normale, Text wächst von m₂ weg (li: end, re: start).
    const nLx = T1_vec.y / T1,  nLy = -T1_vec.x / T1   // äußere Normale links
    const nRx = -T3_vec.y / T3, nRy = T3_vec.x / T3    // äußere Normale rechts
    labels.push(addForceLabel(t1End.x + nLx * LBL_OFF, t1End.y + nLy * LBL_OFF, 'S,\\mathrm{li}', 'tension', 'end'))
    labels.push(addForceLabel(t3End.x + nRx * LBL_OFF, t3End.y + nRy * LBL_OFF, 'S,\\mathrm{re}', 'tension', 'start'))
  }

  // Komponentenzerlegung der Seilkräfte auf m₂ (gestrichelt, x dann y)
  if (store.showComponents) {
    const sx = m2Attach.x, sy = m2Attach.y
    const t1ex = sx + T1_vec.x * F, t1ey = sy + T1_vec.y * F
    const t3ex = sx + T3_vec.x * F, t3ey = sy + T3_vec.y * F
    add(createForceVector(sx, sy, t1ex, sy, 'horizontal', true))
    add(createForceVector(t1ex, sy, t1ex, t1ey, 'vertical', true))
    add(createForceVector(sx, sy, t3ex, sy, 'horizontal', true))
    add(createForceVector(t3ex, sy, t3ex, t3ey, 'vertical', true))
  }

  // Winkel α (zur Horizontalen) an m₂ eintragen.
  drawAngleAtM2(m2Attach, m2Size, angle1, angle3)

  // Restüberlappungen der Label-Einheiten auflösen (Massen als feste Hindernisse)
  const massObstacles = [
    { x: m1_attach.x - m1Size / 2, y: m1_attach.y, w: m1Size, h: m1Size },
    { x: m2_pos.x - m2Size / 2,    y: m2_pos.y,    w: m2Size, h: m2Size },
    { x: m3_attach.x - m3Size / 2, y: m3_attach.y, w: m3Size, h: m3Size },
  ]
  resolveLabelCollisions(labels, massObstacles)

  // Massen über die Vektoren legen (z-Order: zuletzt angehängt = oben)
  const parent = DOM.massLeftGroup.parentNode
  parent.appendChild(DOM.massLeftGroup)
  parent.appendChild(DOM.massRightGroup)
  parent.appendChild(DOM.massMiddleGroup)
}

// ── Auto-Zoom (PORT 7) ────────────────────────────────────────────────────────
// Die viewBox umfaßt immer mindestens die Standardansicht und zoomt nur so
// weit heraus, wie nötig, sobald gezeichneter Inhalt (Massen, Vektoren INKL.
// Pfeilspitzen, Labels) den Rand erreicht. Oben bei 0 verankert wie in der
// Sim, ausser es ragt etwas über die Decke hinaus (s. u.).
export function fitViewBox() {
  const M = AUTOZOOM_MARGIN
  let v = { x: VIEW_X, y: 0, w: VIEW_W, h: VIEW_H }
  const bb = bbox(DOM.mainSvg.querySelector('[id$="content_group"]'))
  if (bb && (bb.width || bb.height)) {
    const minX = Math.min(VIEW_X, bb.x - M)
    const maxX = Math.max(VIEW_X + VIEW_W, bb.x + bb.width + M)
    const maxY = Math.max(VIEW_H, bb.y + bb.height + M)
    // Abweichung von der Sim (oben fest bei 0): haengt eine schwere Aussen-
    // masse dicht unter der Rolle, ragt ihre Seilkraft (bis 147 px) durch die
    // Decke — dann auch nach oben erweitern, sonst fehlen Pfeil und Label.
    const minY = Math.min(0, bb.y - M)
    // horizontal symmetrisch erweitern, damit die Rollen mittig bleiben
    const half = Math.max(SVG_CENTER_X - minX, maxX - SVG_CENTER_X)
    v = { x: SVG_CENTER_X - half, y: minY, w: 2 * half, h: maxY - minY }
  }
  store.vb = v
  store.zoomFactor = 1 / Math.max(v.w / VIEW_W, v.h / VIEW_H)
  DOM.mainSvg.setAttribute('viewBox', `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`)
  // Decke über die volle sichtbare Breite
  DOM.ceiling.setAttribute('x', v.x.toFixed(1))
  DOM.ceiling.setAttribute('width', v.w.toFixed(1))
}

// ── Analyse-Panel (HTML, statisches MathJax — nur textContent aktualisieren) ─
// Winkel zur Horizontalen: α₁ = 90° − γ₁ = 180° − angle1°, α₃ = 90° − γ₃ = angle3°
// (angle1/angle3 sind die Seil-Richtungen im math.-Konventionsraum ab der +x-Achse,
// siehe physics.js). γ (zur Senkrechten) bleibt die kosinussatz-native Größe.
export function updateAnalysis() {
  // PORT 9
  DOM.gravity1Value.textContent = `${fmt(store.m1 * G, 2)} N`
  DOM.gravity2Value.textContent = `${fmt(store.m2 * G, 2)} N`
  DOM.gravity3Value.textContent = `${fmt(store.m3 * G, 2)} N`
  const eq = store.equilibrium
  if (!eq || eq.status !== 'ok') {
    DOM.leftForce.textContent = '—'
    DOM.leftAngle.textContent = '—'
    DOM.rightForce.textContent = '—'
    DOM.rightAngle.textContent = '—'
    DOM.verticalForcesValue.textContent = '—'
    DOM.horizontalForcesValue.textContent = '—'
    DOM.equilibriumWarning.style.visibility = 'visible'
    DOM.equilibriumWarning.textContent =
      eq && eq.status === 'collision'
        ? 'Kollision: Seillänge zu kurz!'
        : 'Kein statisches Gleichgewicht möglich!'
    return
  }
  const { T1, T3, Fg2, T1_vec, T3_vec, angle1, angle3 } = eq
  // γ = Seil-Neigungswinkel zur Senkrechten; α = Winkel zur Horizontalen = 90° − γ.
  const gamma1Deg = ((angle1 - Math.PI / 2) * 180) / Math.PI
  const gamma3Deg = ((Math.PI / 2 - angle3) * 180) / Math.PI
  const alpha1Deg = 90 - gamma1Deg
  const alpha3Deg = 90 - gamma3Deg
  DOM.leftForce.textContent = `${fmt(T1, 2)} N`
  DOM.leftAngle.textContent = `${fmt(alpha1Deg, 1)}°`
  DOM.rightForce.textContent = `${fmt(T3, 2)} N`
  DOM.rightAngle.textContent = `${fmt(alpha3Deg, 1)}°`
  DOM.verticalForcesValue.textContent = `↑ ${fmt(-T1_vec.y - T3_vec.y, 2)} N vs ↓ ${fmt(Fg2, 2)} N`
  DOM.horizontalForcesValue.textContent = `← ${fmt(-T1_vec.x, 2)} N vs → ${fmt(T3_vec.x, 2)} N`
  DOM.equilibriumWarning.style.visibility = 'hidden'
}
