'use strict'

// state.js — Zustand + DOM-Cache des Atwood-Motors (BACKLOG P12-E2).
//
// Portiert aus der Stand-alone-Sim. EINZIGE strukturelle Port-Aenderung:
// store.idPrefix + q(id) = getElementById(idPrefix + id), damit mehrere
// Figuren auf einer Seite unabhaengig sind (Muster wie freier_fall/,
// federpendel/ — Begruendung in runtime.js).
//
// initDOM() bleibt VOLLSTAENDIG (auch Regler, Topbar und Export der
// Stand-alone-Sim). render.js fasst davon nur die Szenen-, Diagramm-, Hover-
// und live_*-Elemente an; nur DIESE muss das Skelett einer Aspekt-Figur
// liefern (sichtbar oder als versteckter Stub). Der Rest bleibt null, ohne
// dass ihn jemand dereferenziert.

export const store = {
  idPrefix: 'at_',       // runtime.js setzt 'at<n>_' — s. dortiger Kopfkommentar
  m1: 5.2,
  m2: 4.8,
  y1_start_cm: 100,
  y2_start_cm: 100,
  speedFactor: 1.0,
  animFrameId:   null,
  lastFrameTime: 0,
  simulatedTime: 0,
  t_end: 0,
  showForces:  true,
  showNetForce: true,
  graphCfg: { mode: '1', type1: 'y', type2: 'v', subject: 'm1' }, // mode '1'/'2'
  // Precomputed arrays (filled by physics.precompute)
  t_data: [], y1_data: [], y2_data: [],
  v1_data: [], v2_data: [],
  a1_data: [], a2_data: [],
  ydiff_data: [],
  yrel1_data: [], yrel2_data: [],
  axisLimits: {},
  // Hover-Werte: graphScale pro Slot ('single'/'top'/'bottom');
  // hoverSourceSlot = der Slot, ueber dem die Maus steht (null = kein Hover);
  // hoverT = daraus abgeleitete Zeit, im Zwei-Diagramm-Modus geteilt.
  graphScale: { single: null, top: null, bottom: null },
  hoverSourceSlot: null,
  hoverT: null,
};

export const DOM = {};

// Port-Aenderung: IDs pro Figur prefixt (at0_, at1_, …).
const q = id => document.getElementById(store.idPrefix + id)

export function initDOM() {
  DOM.m1Slider  = q('m1_slider');
  DOM.m2Slider  = q('m2_slider');
  DOM.m1Value   = q('m1_value');
  DOM.m2Value   = q('m2_value');
  DOM.heightMode  = q('height_mode_select');
  DOM.y1Slider    = q('y1_slider');
  DOM.y1Value     = q('y1_value');
  DOM.y2Slider    = q('y2_slider');
  DOM.y2Value     = q('y2_value');
  DOM.diffSlider  = q('diff_slider');
  DOM.diffValue   = q('diff_value');
  DOM.y1Group     = q('y1_group');
  DOM.y2Group     = q('y2_group');
  DOM.diffGroup   = q('diff_group');
  // Port-Aenderung: Radio-Gruppe ueber den Prefix im name (sonst fasst der
  // Browser die Radios zweier Figuren zu EINER Gruppe zusammen).
  DOM.speedRadios   = [...document.querySelectorAll(`input[name="${store.idPrefix}speed"]`)];
  DOM.graphModeRadios = [...document.querySelectorAll(`input[name="${store.idPrefix}diagram_mode"]`)];
  DOM.graphSelect1  = q('graph_select_1');
  DOM.graphSelect2  = q('graph_select_2');
  DOM.subjectSelect = q('subject_select');
  DOM.graphSel2Group = q('graph_sel2_group');
  DOM.subjectGroup  = q('subject_group');
  DOM.togForces = q('toggle_forces');
  DOM.togNet    = q('toggle_net_force');
  DOM.playBtn    = q('play_btn');
  DOM.pauseBtn   = q('pause_btn');
  DOM.themeToggle = q('theme_toggle');
  DOM.timeLabel   = q('time_label');
  DOM.analysisToggle = q('analysis_toggle');
  DOM.exportDiagram = q('export_diagram_btn');
  DOM.exportAll     = q('export_all_btn');

  // Szene
  DOM.mass1Group = q('mass1_group');
  DOM.mass1Rect  = q('mass1_rect');
  DOM.mass1Label = q('mass1_label');
  DOM.mass2Group = q('mass2_group');
  DOM.mass2Rect  = q('mass2_rect');
  DOM.mass2Label = q('mass2_label');
  DOM.rope        = q('rope');
  DOM.rulerGroup  = q('ruler_group');
  DOM.swMarks     = q('stopwatch_marks');
  DOM.swHand      = q('stopwatch_main_hand');
  DOM.sdMarks     = q('stopwatch_subdial_marks');
  DOM.subHand     = q('stopwatch_sub_hand');
  DOM.fG1  = q('force_g1_vector');
  DOM.fT1  = q('force_t1_vector');
  DOM.fG2  = q('force_g2_vector');
  DOM.fT2  = q('force_t2_vector');
  DOM.fNet1 = q('force_net1_vector');
  DOM.fNet2 = q('force_net2_vector');

  // Diagramm-SVGs
  DOM.graphSvgSingle = q('graph_svg_single');
  DOM.graphSvgTop    = q('graph_svg_top');
  DOM.graphSvgBottom = q('graph_svg_bottom');

  // Hover-Werte, pro Diagramm-Slot
  DOM.graphHitRect = { single: q('graph_hit_rect_single'), top: q('graph_hit_rect_top'), bottom: q('graph_hit_rect_bottom') };
  DOM.hoverLine = { single: q('graph_hover_line_single'), top: q('graph_hover_line_top'), bottom: q('graph_hover_line_bottom') };
  DOM.hoverPoint = {
    single: [q('graph_hover_point_single_a'), q('graph_hover_point_single_b')],
    top:    [q('graph_hover_point_top_a'),    q('graph_hover_point_top_b')],
    bottom: [q('graph_hover_point_bottom_a'), q('graph_hover_point_bottom_b')],
  };
  DOM.hoverTooltip = { single: q('graph_hover_tooltip_single'), top: q('graph_hover_tooltip_top'), bottom: q('graph_hover_tooltip_bottom') };
  DOM.hoverTooltipBg = { single: q('graph_hover_tooltip_bg_single'), top: q('graph_hover_tooltip_bg_top'), bottom: q('graph_hover_tooltip_bg_bottom') };
  DOM.hoverTooltipText = { single: q('graph_hover_tooltip_text_single'), top: q('graph_hover_tooltip_text_top'), bottom: q('graph_hover_tooltip_text_bottom') };

  // Live-Analyse
  DOM.liveA1    = q('live_a1');
  DOM.liveA2    = q('live_a2');
  DOM.liveTens  = q('live_tens');
  DOM.liveFg1   = q('live_fg1');
  DOM.liveFg2   = q('live_fg2');
  DOM.liveFnet1 = q('live_fnet1');
  DOM.liveFnet2 = q('live_fnet2');
  DOM.liveV1    = q('live_v1');
  DOM.liveV2    = q('live_v2');
  DOM.liveY1    = q('live_y1');
  DOM.liveY2    = q('live_y2');
  DOM.liveYdiff = q('live_ydiff');
}
