'use strict'

// constants.js — Konstanten des Rollen-Motors (BACKLOG P12-E3).
// Aus der Stand-alone-Sim (Input/Simulationen/Project_rolling_bodies_simulation
// v2.3.0) uebernommen: G, DT, MASS, Stoppuhr-Geometrie. Alles Uebrige ist
// PORT-ERGAENZUNG fuer die Szene der Abb. 1.71/1.72 (die Sim zeichnet eine 5 m
// lange, flache Rampe mit 15-cm-Koerper — als Kraftskizze waere der Koerper
// darin ~15 px gross; die Abbildungen zeigen ihn gross auf einer kurzen Ebene).

export const G    = 9.81;
export const DT   = 1 / 240;
export const MASS = 1.0;            // kg, wie die Sim („m = 1 kg normiert")

// ── Szene (Abb. 1.71/1.72) ───────────────────────────────────────────────────
export const ALPHA_DEG   = 20;      // Neigung; die Vorlage zeichnet ~21°
export const R_M         = 0.20;    // Aussenradius in m
export const RAMP_LEN_M  = 1.80;    // Laenge der schiefen Ebene (Hang) in m
export const PPM         = 300;     // Pixel pro Meter
export const SVG_W       = 700;
export const SVG_H       = 430;     // Bodenstreifen unter GROUND_Y: dort enden F_G
                                    // und die Zerlegung, wenn der Koerper unten ist
export const FOOT_X      = 170;     // Fuss der Ebene (unten links)
export const GROUND_Y    = 300;     // Bodenlinie
// Start: Auflagepunkt eine Radiuslaenge unter der Kante, damit der Koerper
// ganz auf der Ebene steht.
export const START_S_M   = R_M;

// Kraftmassstab: Pfeillaenge pro Newton. Die Gewichtskraft wird 2,5 R lang
// (Vorlage: ~2 R); laenger, weil die Haftreibungskraft beim Vollzylinder nur
// ein Neuntel davon ist und sonst unter der Pfeilspitze verschwaende.
export const PX_PER_N    = 2.5 * R_M * PPM / (MASS * G);
export const ARROW_LEN   = 10;      // Pfeilspitze (userSpaceOnUse), Schaft wird darum gekuerzt
export const ARROW_W     = 7;

// ── Stoppuhr (kanonisches Design der Sims, Ref: Atwood v2.2.x) ──────────────
export const SW_RADIUS   = 60;
export const SW_HAND_LEN = 50;
export const SW_SUB_R    = 13;
export const SW_SUB_CY   = 25;
