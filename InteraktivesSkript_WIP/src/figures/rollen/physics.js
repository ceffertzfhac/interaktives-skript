'use strict'

// physics.js — Rollbewegung auf der schiefen Ebene (BACKLOG P12-E3).
//
// Aus der Stand-alone-Sim (Project_rolling_bodies_simulation/js/physics.js):
// computeK() und rollConditionMuMin() 1:1, precompute() mit Port-Aenderungen:
//  1. Modus „schiefe Ebene, aus der Ruhe" fest (die Sim liest ihn aus
//     DOM.modeInclined; der Ebenen-Modus mit v0 hat in 1.5.13 keinen Platz).
//  2. Laufstrecke = Hanglaenge ab dem Startpunkt bis zum Fuss, statt der
//     festen X_STOP = 5 m der Sim: der Koerper rollt, bis er den Boden
//     beruehrt (Mittelpunkt in Hoehe R, d. h. Auflagepunkt R·tan(α/2) vor dem
//     Fuss).
//  3. Nur die Schwerpunkt-Reihen (s, v, ω, φ); die Randpunkte P1–P4, die
//     Vergleichskoerper und die Boden-Koordinaten der Sim braucht die Figur
//     nicht.
// Die Bewegungsgleichung selbst ist die der Sim: a = g·sin α / (1 + k),
// k = J/(m R²), v = a t, ω = v/R.

import { G, DT, MASS, RAMP_LEN_M, START_S_M } from './constants.js';
import { store } from './state.js';

export function computeK(typeKey, beta) {
  const b = beta || 0;
  switch (typeKey) {
    case 'solid_cylinder': return 0.5;
    case 'solid_sphere':   return 0.4;
    case 'thin_cylinder':  return 1.0;
    case 'thin_sphere':    return 2/3;
    case 'thick_cylinder': return 0.5 * (1 + b * b);
    case 'thick_sphere': {
      if (b >= 0.999) return 2/3;
      if (b <= 0.001) return 0.4;
      return 0.4 * (1 - Math.pow(b, 5)) / (1 - Math.pow(b, 3));
    }
    default: return 0.5;
  }
}

export function rollConditionMuMin(k, alpha) {
  if (alpha < 1e-6) return 0;
  return Math.tan(alpha) / (1 + 1 / k);
}

// Beschleunigung des Schwerpunkts und die Kraefte am Koerper (Betraege).
// F_H = m g sin α (Hangabtriebskraft), F_R = m a_rot-Anteil = F_H · k/(1+k)
// (Haftreibung, wie die Sim in render-vectors.js), F_N = m g cos α.
export function dynamics() {
  const k = store.kFactor, al = store.alpha_rad;
  const a = G * Math.sin(al) / (1 + k);
  const FG = MASS * G;
  const FH = FG * Math.sin(al);
  const FR = FH * k / (1 + k);
  const FN = FG * Math.cos(al);
  return { a, FG, FH, FR, FN, alphaW: a / store.R_m };
}

// Laufstrecke bis zur Bodenberuehrung (Port-Aenderung 2).
export function rollDistance() {
  return RAMP_LEN_M - START_S_M - store.R_m * Math.tan(store.alpha_rad / 2);
}

export function precompute() {
  const { a } = dynamics();
  const d = rollDistance();
  store.simDuration = Math.sqrt(2 * d / a);
  const fd = { t: [], s: [], v: [], omega: [], phi: [] };
  for (let t = 0; t <= store.simDuration + DT / 2; t += DT) {
    const tc = Math.min(t, store.simDuration);
    const x = 0.5 * a * tc * tc;
    const v = a * tc;
    fd.t.push(tc);
    fd.s.push(START_S_M + x);   // Auflagepunkt, Hangkoordinate ab der Kante
    fd.v.push(v);
    fd.omega.push(v / store.R_m);
    fd.phi.push(x / store.R_m);
  }
  store.fullData = fd;
}

// Lineare Interpolation in den vorab gerechneten Reihen (Sim: makeInterp).
export function makeInterp(t) {
  const tArr = store.fullData.t;
  const n = tArr.length;
  if (!n) return () => 0;
  if (t <= tArr[0]) return arr => arr[0];
  if (t >= tArr[n - 1]) return arr => arr[n - 1];
  let lo = 0, hi = n - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tArr[mid] <= t) lo = mid; else hi = mid - 1;
  }
  const t1 = tArr[lo], t2 = tArr[lo + 1];
  const f = t2 > t1 ? (t - t1) / (t2 - t1) : 0;
  return arr => arr[lo] + f * (arr[lo + 1] - arr[lo]);
}
