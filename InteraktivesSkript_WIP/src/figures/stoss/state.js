'use strict'

// state.js — Zustand + DOM-Cache des Stoss-Motors (BACKLOG P12-E4).
//
// Portiert aus der Stand-alone-Sim (Project_stoss_simulation). Port-
// Aenderungen:
//  1. store.idPrefix + q(id) = getElementById(idPrefix + id), damit mehrere
//     Figuren auf einer Seite unabhaengig sind (Muster wie atwood/ —
//     Begruendung in runtime.js).
//  2. Die Federkonstante k ist fest (Nutzerentscheidung 2026-10-20): kein
//     k-Regler, kein kInf, keine starren Prellboecke.
//  3. initDOM() cacht nur, was render.js anfasst (Szene, Diagramm, Hover,
//     Balken, live_*); Topbar, Export, Diagrammauswahl und die Regler der Sim
//     sind nicht portiert — die Figur liest ihre Regler selbst.
//  4. Nur das v(t)-Diagramm (Nutzerentscheidung): graphType entfaellt, die
//     Achsen-Limits der Sim fuer a/p/E ebenso.

export const store = {
  idPrefix: 'st_',       // runtime.js setzt 'st<n>_'
  // Parameter (die Figur setzt sie aus ihren Reglern)
  m1: 1.0,
  m2: 2.0,
  v1: 1.0,
  v2: -0.5,
  k: 50,
  m1Inf: false,
  m2Inf: false,

  showVectors: true,
  showCom: true,

  simTime: 0,
  simDuration: 0,

  // Stoß-Kennwerte (aus physics.precompute)
  approaching: false,
  tContactStart: Infinity,
  tContactEnd: Infinity,
  collisionDt: 0,
  fMax: 0,
  v1Final: 0,
  v2Final: 0,

  // Precompute-Arrays (gefüllt von physics.precompute)
  t_data: [], x1_data: [], x2_data: [],
  v1_data: [], v2_data: [], a1_data: [], a2_data: [],
  p1_data: [], p2_data: [],
  ek1_data: [], ek2_data: [], es_data: [], etot_data: [],
  axisLimits: {},

  // Auto-Zoom (einmalig je Parametersatz aus den Precompute-Arrays)
  ppm: 90,
  panOffsetM: 0,

  // Hover-Werte: von updateGraph() befuellte Skala, von updateGraphHover() gelesen
  graphScale: null,
  hoverT: null,
}

export const DOM = {}

const q = id => document.getElementById(store.idPrefix + id)

export function initDOM() {
  DOM.mainSvg      = q('main_svg')
  DOM.trackGroup   = q('track_group')
  DOM.springPath   = q('spring_path')
  DOM.glider1Group = q('glider1_group')
  DOM.glider1Rect  = q('glider1_rect')
  DOM.glider1Label = q('glider1_label')
  DOM.glider2Group = q('glider2_group')
  DOM.glider2Rect  = q('glider2_rect')
  DOM.glider2Label = q('glider2_label')
  DOM.vVector1 = q('v_vector1')
  DOM.vVector2 = q('v_vector2')
  DOM.vLabel1  = q('v_label1')
  DOM.vLabel2  = q('v_label2')
  DOM.vtLabel1 = q('vt_label1')
  DOM.vtLabel2 = q('vt_label2')
  DOM.comMarker = q('com_marker')
  DOM.swHand    = q('stopwatch_main_hand')
  DOM.subHand   = q('stopwatch_sub_hand')
  DOM.swMarks   = q('stopwatch_marks')
  DOM.sdMarks   = q('stopwatch_subdial_marks')
  DOM.timeLabel = q('time_label')

  DOM.graphSvg   = q('graph_svg')
  DOM.gridGroup  = q('graph_grid')
  DOM.graphTitle = q('graph_title')
  DOM.lineV1 = q('line_v1')
  DOM.lineV2 = q('line_v2')
  DOM.dotV1  = q('dot_v1')
  DOM.dotV2  = q('dot_v2')
  DOM.graphHitRect = q('graph_hit_rect')
  DOM.hoverLine  = q('graph_hover_line')
  DOM.hoverDotV1 = q('graph_hover_dot_v1')
  DOM.hoverDotV2 = q('graph_hover_dot_v2')
  DOM.hoverTooltip     = q('graph_hover_tooltip')
  DOM.hoverTooltipBg   = q('graph_hover_tooltip_bg')
  DOM.hoverTooltipText = q('graph_hover_tooltip_text')

  DOM.barE1 = q('bar_e1')
  DOM.barE2 = q('bar_e2')
  DOM.barEs = q('bar_es')
  DOM.barP1 = q('bar_p1')
  DOM.barP2 = q('bar_p2')
  DOM.momNote = q('momentum_note')

  DOM.liveV1  = q('live_v1')
  DOM.liveV2  = q('live_v2')
  DOM.liveV1t = q('live_v1_tilde')
  DOM.liveV2t = q('live_v2_tilde')
  DOM.livePges = q('live_pges')
  DOM.liveEges = q('live_eges')
}
