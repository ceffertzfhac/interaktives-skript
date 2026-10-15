'use strict'

// constants.js — Geometrie und Massstaebe des umlenkrollen-Motors
// (BACKLOG P12-E2). Aus der Stand-alone-Sim
// (Input/Simulationen/Project_3massen_umlenkrollen_simulation v1.2.7).
//
// PORT-AENDERUNGEN:
//  1. Slider-Bereiche, Auto-Zoom-Tween und Vektor-Klassen der Sim stehen
//     nicht hier: die Regler gehoeren der Figur (aspekt_umlenkrollen.js), der
//     Zoom springt statt zu tweenen (render.js::fitViewBox), die Klassen sind
//     in render.js lokal.
//  2. VIEW_*: die Standardansicht ist ein Ausschnitt der Sim-Buehne (900×500).
//     Die Sim laesst links und rechts der Rollen je ~200 px leer stehen; in
//     der Lesespalte kostet das die halbe Figurenbreite. Der Ausschnitt reicht
//     (Breite UND Hoehe) so weit, dass die Startkonfiguration samt
//     Beschriftung hineinpasst —
//     was darueber hinausragt, holt fitViewBox() wie in der Sim durch
//     Herauszoomen herein.

// ── Physikalische Konstanten ──────────────────────────────────────────────────
export const G = 9.81          // Erdbeschleunigung (m/s²)

// ── SVG-Geometrie (Bildschirm-Koordinaten, Y-Achse nach unten) ────────────────
export const SVG_W = 900
export const SVG_H = 500
export const SVG_CENTER_X = 450
export const PIXELS_PER_CM = 10
export const FORCE_SCALE_FACTOR = 5   // px pro Newton (Vektorlänge)
export const SIZE_PER_KG = 20         // Kantenlänge des Massen-Rechtecks pro kg
export const CEILING_Y = 40
export const PULLEY_RADIUS = 15
export const TRIANGLE_SIDE_LENGTH = 1.2 * (PULLEY_RADIUS * 2)
export const TRIANGLE_HEIGHT = (TRIANGLE_SIDE_LENGTH * Math.sqrt(3)) / 2
export const PULLEY_Y = CEILING_Y + TRIANGLE_HEIGHT

// Rollenabstand und Seilsegmentlaenge: in der Figur fest auf dem Sim-Standard
// (Nutzerentscheidung 2026-10-15: Regler nur fuer die drei Massen).
export const PULLEY_DIST_CM = 40
export const ROPE_LEN_CM = 50

// PORT 2: Standardansicht (viewBox), y oben bei 0 verankert wie in der Sim.
export const VIEW_X = 110
export const VIEW_W = 680
export const VIEW_H = 390   // Sim: 500 — unter der Startkonfiguration blieb ein Viertel leer

// ── Auto-Zoom (viewBox paßt sich an, sobald Inhalt den Rand erreicht) ─────────
export const AUTOZOOM_MARGIN = 16      // Rand-Puffer in SVG-Einheiten
