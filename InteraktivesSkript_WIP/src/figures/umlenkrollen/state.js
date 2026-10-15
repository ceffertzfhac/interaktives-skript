'use strict'

// state.js — Zustand + DOM-Cache des umlenkrollen-Motors (BACKLOG P12-E2).
//
// Portiert aus der Stand-alone-Sim. PORT-AENDERUNGEN:
//  1. store.idPrefix + q(id) = getElementById(idPrefix + id), damit mehrere
//     Figuren auf einer Seite unabhaengig sind (Muster wie atwood/ —
//     Begruendung in runtime.js).
//  2. initDOM() fasst nur, was render.js anfasst: Szene, Kraftgruppe,
//     Winkelgruppe und die Analyse-Zellen. Regler, Schalter, Topbar und
//     Raster der Sim gehoeren dort zu ui.js (nicht portiert); die Figur liest
//     ihre Regler selbst. Ohne ui.js gibt es auch keinen Raster-Schalter —
//     showGrid/grid_group entfallen.
//  3. viewBox als Zustand (vb) statt Modul-Variable in ui.js, damit jede
//     Figur ihren eigenen Zoom behaelt.

export const store = {
  idPrefix: 'ur_',       // runtime.js setzt 'ur<n>_' — s. dortiger Kopfkommentar
  // Parameter (Eingaben)
  m1: 1.9,               // kg (links)
  m3: 1.2,               // kg (rechts)
  m2: 2.0,               // kg (Mitte)
  pulleyDistCm: 40,      // Rollenabstand (cm)
  ropeLenCm: 50,         // Seilsegmentlänge (cm)
  zoomFactor: 1.0,       // aktueller Auto-Zoom-Faktor (<1 = herausgezoomt)

  // Visualisierungs-Schalter
  showGravity: false,
  showTension: false,
  showComponents: false,

  // Ergebnis des letzten computeEquilibrium-Runs (oder null / Fehlstatus)
  equilibrium: null,     // { ... } | { status: 'no-equilibrium' | 'collision' } | null

  vb: null,              // PORT 3: aktuelle viewBox {x, y, w, h}
}

// ── DOM-Cache ────────────────────────────────────────────────────────────────
export const DOM = {}

// PORT 1: IDs pro Figur prefixt (ur0_, ur1_, …).
const q = id => document.getElementById(store.idPrefix + id)

export function initDOM() {
  // SVG-Elemente
  DOM.mainSvg = q('main_svg')
  DOM.ceiling = q('ceiling')
  DOM.pulleyMountLeft = q('pulley_mount_left')
  DOM.pulleyMountRight = q('pulley_mount_right')
  DOM.pulleyLeft = q('pulley_left')
  DOM.pulleyRight = q('pulley_right')
  DOM.pulleyLeftCenter = q('pulley_left_center')
  DOM.pulleyRightCenter = q('pulley_right_center')
  DOM.rope = q('rope')
  DOM.massLeftGroup = q('mass_left_group')
  DOM.massMiddleGroup = q('mass_middle_group')
  DOM.massRightGroup = q('mass_right_group')
  DOM.massLeftRect = q('mass_left')
  DOM.massMiddleRect = q('mass_middle')
  DOM.massRightRect = q('mass_right')
  DOM.massLeftLabel = q('mass_left_label')
  DOM.massMiddleLabel = q('mass_middle_label')
  DOM.massRightLabel = q('mass_right_label')
  DOM.forceVectorsGroup = q('force_vectors_group')
  DOM.angleGroup = q('angle_group')

  // Analyse-Panel (gravity*: nicht in der Sim, s. render.js PORT 9)
  DOM.gravity1Value = q('gravity1_value')
  DOM.gravity2Value = q('gravity2_value')
  DOM.gravity3Value = q('gravity3_value')
  DOM.leftForce = q('left_force')
  DOM.leftAngle = q('left_angle')
  DOM.rightForce = q('right_force')
  DOM.rightAngle = q('right_angle')
  DOM.verticalForcesValue = q('vertical_forces_value')
  DOM.horizontalForcesValue = q('horizontal_forces_value')
  DOM.equilibriumWarning = q('equilibrium_warning')
}
