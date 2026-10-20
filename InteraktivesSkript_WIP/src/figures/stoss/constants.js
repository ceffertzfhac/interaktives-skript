'use strict'

// constants.js — Konstanten des Stoss-Motors (BACKLOG P12-E4).
// Aus der Stand-alone-Sim (Input/Simulationen/Project_stoss_simulation)
// uebernommen: Physik, Gleiter-/Federgeometrie, Kamera, Stoppuhr.
// PORT-ERGAENZUNG: SVG_H kleiner (die Sim laesst unter der Bahn ~70 px leer),
// Pfeilspitzen fest in Bildeinheiten (ARROW_LEN/ARROW_W, Runbook #2) statt
// markerUnits="strokeWidth".

export const TIME_STEP = 1 / 200 // s — fein genug, um kurze Stoßzeiten (~0,1–0,7 s) glatt aufzulösen

// Feste Gleiterlaenge — reale Luftkissenbahn-Gleiter aendern ihre Laenge nicht
// durch Zusatzgewichte, die Masse steht als Zahlenwert am Gleiter.
export const GLIDER_WIDTH_M = 0.6
export const SPRING_REST_LENGTH_M = 0.4
export const CONTACT_DIST_M = GLIDER_WIDTH_M + SPRING_REST_LENGTH_M // Abstand x2−x1 bei Kontaktbeginn

export const X1_START_M = -0.8
export const X2_START_M = 0.8

export const INFINITE_MASS_THRESHOLD = 5.1 // kg — Regler-Maximum (5,5) gilt als „Wand" (unendliche Masse)

export const MAX_SIM_DURATION = 12 // s — Sicherheitsobergrenze für sehr lange Vor-/Nachlaufzeiten

// ── Szene-Geometrie ───────────────────────────────────────────────────────
export const SVG_W = 700
export const SVG_H = 262
export const TRACK_Y = 190 // SVG-y der Fahrbahnoberkante
export const TRACK_H = 26
export const GLIDER_H = 46
export const DEFAULT_PPM = 90 // px pro m — Basiswert, Auto-Zoom skaliert bei Bedarf herunter
export const MIN_PPM = 25
export const SIDE_MARGIN_PX = 60 // Rand links/rechts, den die Gleiter nie unterschreiten

export const PIXELS_PER_VELOCITY_UNIT = 40 // px pro (m/s)
export const ARROW_LEN = 12
export const ARROW_W = 8

// Stoppuhr (kanonisch: Hauptzeiger 1 U/60s, Subdial 1 U/s)
export const SW_RADIUS = 60
export const SW_HAND_LEN = 50
