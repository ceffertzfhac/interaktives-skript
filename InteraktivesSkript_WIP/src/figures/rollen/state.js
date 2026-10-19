'use strict'

// state.js — Zustand + DOM-Cache des Rollen-Motors (BACKLOG P12-E3).
//
// Portiert aus der Stand-alone-Sim (Project_rolling_bodies_simulation). Port-
// Aenderungen:
//  1. store.idPrefix + q(id) = getElementById(idPrefix + id), damit mehrere
//     Figuren auf einer Seite unabhaengig sind (Muster wie atwood/ — Begruendung
//     in runtime.js).
//  2. Die Sim liest Modus, Koerperform und Schalter aus ihren DOM-Elementen
//     (modeInclined.checked, togFg.checked, innerRSlider.value …). Hier stehen
//     sie im store: die Figur hat diese Bedienelemente nicht, der Motor darf sie
//     also nicht voraussetzen.
//  3. initDOM() cacht nur, was render.js anfasst (Szene, Diagramm, Hover,
//     live_*); Topbar, Export, Akkordeon, Vergleichsliste und Energiebalken der
//     Sim sind nicht portiert.

export const store = {
  idPrefix: 'rl_',        // runtime.js setzt 'rl<n>_'
  bodyType: 'solid_cylinder',
  kFactor: 0.5,
  alpha_rad: 0,
  R_m: 0.2,
  simTime: 0,
  simDuration: 0,
  // Drehachse der Darstellung: 'auflage' (Abb. 1.71) oder 'schwerpunkt' (1.72)
  drehachse: 'auflage',
  // Schalter (Sim: tog_fg/tog_fn/tog_fr …, hier figurengerecht gebuendelt)
  showForces: true,       // F_G, F_H, F_R
  showZerlegung: true,    // gestrichelte Zerlegung von F_G
  showMoment: true,       // r, M, Drehsinn
  showAccel: false,       // a am Schwerpunkt
  fullData: { t: [], s: [], v: [], omega: [], phi: [] },
  // Hover-Werte: von drawGraph() befuellte Skala, von updateGraphHover() gelesen
  graphScale: null,
  hoverT: null,
};

export const DOM = {};

const q = id => document.getElementById(store.idPrefix + id)

export function initDOM() {
  DOM.mainSvg   = q('main_svg');
  DOM.rampG     = q('ramp_g');
  DOM.coordG    = q('coord_g');
  DOM.bodyG     = q('body_g');
  DOM.body      = q('body');
  DOM.spokesG   = q('spokes_g');
  DOM.forcesG   = q('forces_g');
  DOM.timeLabel = q('time_label');
  DOM.swMarks   = q('stopwatch_marks');
  DOM.swSubMarks = q('stopwatch_subdial_marks');
  DOM.swMainHand = q('stopwatch_main_hand');
  DOM.swSubHand  = q('stopwatch_sub_hand');

  DOM.graphSvg   = q('graph_svg');
  DOM.graphGrid  = q('graph_grid');
  DOM.graphLine  = q('graph_line');
  DOM.graphPoint = q('graph_point');
  DOM.graphTitle = q('graph_title');
  DOM.graphHitRect   = q('graph_hit_rect');
  DOM.hoverLine      = q('graph_hover_line');
  DOM.hoverPoint     = q('graph_hover_point');
  DOM.hoverTooltip   = q('graph_hover_tooltip');
  DOM.hoverTooltipBg = q('graph_hover_tooltip_bg');
  DOM.hoverTooltipText = q('graph_hover_tooltip_text');

  DOM.liveV  = q('live_v');
  DOM.liveW  = q('live_w');
  DOM.liveA  = q('live_a');
  DOM.liveFg = q('live_fg');
  DOM.liveFh = q('live_fh');
  DOM.liveFr = q('live_fr');
  DOM.liveM  = q('live_m');
}
