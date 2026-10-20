// klein/parallele_leiter.js — Kleinfigur zu Abb. 2.4 „Kraftwirkung zwischen
// zwei parallelen, stromdurchflossenen Leitern" in Abschnitt 2.3.2 (Skill
// interaktive-kleinfigur; BACKLOG P12-E5).
//
// WAS SIE ZEIGT: gleichgerichtete Stroeme ziehen sich an, entgegengerichtete
// stossen sich ab — und zwar SICHTBAR: die Leiter bewegen sich gegen eine
// Rueckstellkraft, bis Gleichgewicht herrscht. Zwei Szenarien (Nutzer-
// entscheidung 2026-10-20, „umschaltbar als Szenarien"):
//   folie  — zwei biegsame Leiter (Bänder), oben und unten eingespannt (der
//            klassische Vorlesungsversuch mit Aluminiumbaendern). Sichtbar heisst
//            das Szenario „Biegsame Leiter" (Nutzervorgabe: nicht „Folie" —
//            missverstaendlich); der interne Schluessel bleibt 'folie'. Sie beulen sich in der Mitte
//            zueinander hin bzw. voneinander weg.
//   feder  — zwei starre Leiter, je mit einer Feder an der Aussenwand.
// Warum keine freie Bewegung: die Kraft waechst mit 1/d, frei liefen die
// Leiter immer schneller aufeinander zu. Mit Rueckstellkraft gibt es ein
// Gleichgewicht — bis zu einem kritischen Strom: darueber gewinnt die mit 1/d
// wachsende Lorentzkraft immer, die Leiter schnappen zusammen („Kontakt").
// Bei Abstossung gibt es das nicht (die Kraft nimmt beim Auseinanderruecken ab).
//
// STROM ANSCHAULICH: positive Ladungstraeger („+", technische Stromrichtung,
// leicht transparent) wandern im Leiter, gleiche Dichte, Geschwindigkeit proportional zu I — wie I = n·q·A·v
// und j = ρ·v aus der Herleitung im Text; dazu ein Strompfeil, der mit I
// kraeftiger wird.
//
// VORLAGE: statische Abbildung bilder/em_kraft_parallele_leiter.png (zwei
//   senkrechte Leiter A/B, Strompfeile blau, Kraefte rot, Abstand d).
// PHYSIK: F/l = μ0·I_A·I_B/(2π·d) wie in der Stand-alone-Sim
//   Project_lorentz_force_simulation (dort: Leiter an der Decke mit Federn,
//   quadratische Gleichgewichtsgleichung — hier Szenario „feder"). Folie:
//   gespannte Saite T·y'' = −q(y), Linienlast q = μ0·I_A·I_B/(2π·Abstand), am
//   Ort jeweils neu, iterativ geloest (Greensche Funktion der Saite).
// MASSSTAB: Abstand und Auslenkung im selben Massstab (der Ruheabstand d_0
//   fuellt immer dieselbe Breite), die Leiterlaenge nicht (l = 1 m).
// FARBEN: Strom 'kb-rx', Lorentzkraft 'kb-alpha', Federkraft 'kb-ry'.

const MU0_2PI = 2e-7;
const XA = 190, XB = 450, G = XB - XA;   // Ruhelage der Leiter (px), Ruheabstand
const Y0 = 82, Y1 = 382, YM = (Y0 + Y1) / 2;
const R = 18;                             // Radius der starren Leiter (px)
const WAND_L = 40, WAND_R = 600;
const N = 31;                             // Stuetzstellen je Folie
const K_F = 5.5;                          // px je mN (Feder-Szenario)
const K_Q = 4.5;                          // px je mN/m (Linienlast der Folie)
const L = 1.0;                            // Leiterlaenge in m

// ── Physik ──────────────────────────────────────────────────────────────────
// Feder: symmetrisch, jede Feder um x ausgelenkt. Anziehung d = d0 − 2x,
// k·x = C/d (C = μ0/2π·I_A·I_B·l) -> 2k·x² − k·d0·x + C = 0 (kleinere Wurzel);
// Abstossung d = d0 + 2x -> 2k·x² + k·d0·x − C = 0.
function feder(ia, ib, d0, k, abst) {
    const C = MU0_2PI * ia * ib * L;
    if (!abst) {
        const D = d0 * d0 - 8 * C / k;
        if (D < 0) return { kontakt: true };
        const x = (d0 - Math.sqrt(D)) / 4;
        return { x, d: d0 - 2 * x, F: k * x };
    }
    const x = (-d0 + Math.sqrt(d0 * d0 + 8 * C / k)) / 4;
    return { x, d: d0 + 2 * x, F: k * x };
}

// Folie: y_i = Auslenkung zum anderen Leiter hin (Abstossung: negativ),
// Abstand g_i = d0 − 2·y_i, Last q_i = ±C/g_i. Greensche Funktion der
// eingespannten Saite G(x,s) = x(L−s)/L (x<s); gedaempfte Fixpunkt-Iteration.
const cache = new Map();
function folie(ia, ib, d0, T, abst) {
    const key = [ia, ib, d0, T, abst].join('|');
    if (cache.has(key)) return cache.get(key);
    const C = MU0_2PI * ia * ib, s = abst ? -1 : 1, dx = L / (N - 1);
    const xs = Array.from({ length: N }, (_, i) => i * dx);
    let y = new Array(N).fill(0), q = y.slice(), kontakt = false;
    for (let it = 0; it < 250; it++) {
        q = y.map(v => s * C / Math.max(d0 - 2 * v, 1e-4));
        const neu = xs.map(x => xs.reduce((sum, sj, j) =>
            sum + (x < sj ? x * (L - sj) : sj * (L - x)) / L * q[j] * dx / T, 0));
        let diff = 0;
        y = y.map((v, i) => { const w = 0.5 * v + 0.5 * neu[i]; diff = Math.max(diff, Math.abs(w - v)); return w; });
        if (Math.min(...y.map(v => d0 - 2 * v)) < 1e-3) { kontakt = true; break; }
        if (diff < 1e-8) break;
    }
    const erg = { y, q, kontakt };
    if (cache.size > 400) cache.clear();
    cache.set(key, erg);
    return erg;
}

// ── Zeichnen ────────────────────────────────────────────────────────────────
const metall = { fill: 'color-mix(in srgb, var(--kb-text) 14%, var(--kb-surface))', stroke: 'var(--kb-text)', strokeWidth: '1.2' };

function wand(z, x, rechts) {
    z.el('rect', { x: rechts ? x : x - 14, y: YM - 70, width: 14, height: 140, style: metall });
    for (let i = 0; i < 7; i++) {
        const yy = YM - 64 + i * 20;
        z.el('line', { x1: rechts ? x + 14 : x - 14, y1: yy + 10, x2: rechts ? x + 4 : x - 4, y2: yy, style: { stroke: 'var(--kb-text2)', strokeWidth: '1' } });
    }
}

function feder_zeichnen(z, x1, x2, y) {
    const n = 12, w = x2 - x1, a = 9;
    let d = `M ${x1} ${y}`;
    for (let i = 1; i < n; i++) d += ` L ${(x1 + w * i / n).toFixed(1)} ${y + (i % 2 ? -a : a)}`;
    d += ` L ${x2} ${y}`;
    z.el('path', { d, style: { fill: 'none', stroke: 'var(--kb-text2)', strokeWidth: '1.6', strokeLinejoin: 'round' } });
}

// Ladungstraeger entlang eines Pfades (Punkte [x,y] in technischer
// Stromrichtung); gleiche Dichte, Tempo ∝ I. elektronen: „−" und gegen die
// technische Stromrichtung (physikalische Stromrichtung) — derselbe Strom.
function ladungen(z, pfad, I, elektronen) {
    if (I <= 0) return;
    if (elektronen) pfad = pfad.slice().reverse();
    const n = 11, v = 0.0035 * I;          // Pfadlaengen je Sekunde
    for (let k = 0; k < n; k++) {
        const u = ((k / n + v * z.t) % 1 + 1) % 1;
        const f = u * (pfad.length - 1), i = Math.min(Math.floor(f), pfad.length - 2), r = f - i;
        const x = pfad[i][0] + r * (pfad[i + 1][0] - pfad[i][0]);
        const y = pfad[i][1] + r * (pfad[i + 1][1] - pfad[i][1]);
        // Ladung leicht transparent, mit Vorzeichen „+" bzw. „−"
        z.el('circle', { cx: x, cy: y, r: 6, style: { fill: 'var(--kb-rx)', fillOpacity: '0.6', stroke: 'var(--kb-rx)', strokeWidth: '1' } });
        const strich = { stroke: 'var(--kb-surface)', strokeWidth: '1.6', strokeLinecap: 'round' };
        z.el('line', { x1: x - 3.2, y1: y, x2: x + 3.2, y2: y, style: strich });
        if (!elektronen) z.el('line', { x1: x, y1: y - 3.2, x2: x, y2: y + 3.2, style: strich });
    }
}

function strompfeil(z, x, I, richtung, name, seite, yc = Y0 + 70) {
    if (I <= 0) return;
    const l = 66, b = 1.4 + I / 16;
    z.pfeil(x, yc + richtung * l / 2, x, yc - richtung * l / 2, 'kb-rx', { breite: b });
    z.text(x + seite * 12, yc, `I_${name} = ${z.fmt(I, 0)}\\,\\mathrm{A}`, { farbe: 'kb-rx', anker: seite < 0 ? 'end' : 'start' });
}

function bemassung(z, xa, xb, tex) {
    const yd = Y1 + 36;
    z.pfeil((xa + xb) / 2 - 26, yd, xa, yd, 'kb-traj', { breite: 1.2, spitze: 8 });
    z.pfeil((xa + xb) / 2 + 26, yd, xb, yd, 'kb-traj', { breite: 1.2, spitze: 8 });
    z.text((xa + xb) / 2, yd, tex, { farbe: 'kb-traj' });
}

// Hinweis unten an der Stelle der Bemassung (oben stehen die Leiternamen)
function kontakt(z, text) {
    z.text((XA + XB) / 2, Y1 + 40, `\\text{${text}}`, { farbe: 'kb-alpha' });
    z.wert('zustand', 'Kontakt'); z.wert('d', '0'); z.wert('x', '—'); z.wert('f', '—');
}

export default {
    name: 'parallele_leiter',
    viewBox: [0, 0, 640, 460],
    szenarien: [
        { wert: 'folie', label: 'Biegsame Leiter' },
        { wert: 'feder', label: 'Leiter an Federn' },
    ],
    szenario: 'folie',
    regler: [
        { key: 'ia', label: 'Strom \\(I_A\\)', min: 0, max: 80, step: 1, wert: 40, einheit: 'A', stellen: 0 },
        { key: 'ib', label: 'Strom \\(I_B\\)', min: 0, max: 80, step: 1, wert: 40, einheit: 'A', stellen: 0 },
        { key: 'd0', label: 'Abstand ohne Strom \\(d_0\\)', min: 2, max: 8, step: 0.5, wert: 4, einheit: 'cm', stellen: 1 },
        { key: 'T', label: 'Spannkraft der Leiter \\(T\\)', min: 0.1, max: 1, step: 0.05, wert: 0.3, einheit: 'N', stellen: 2, nur: 'folie' },
        { key: 'k', label: 'Federkonstante \\(k\\)', min: 1, max: 10, step: 0.5, wert: 4, einheit: 'N/m', stellen: 1, nur: 'feder' },
    ],
    schalter: [
        { key: 'entgegen', label: 'Ströme entgegengerichtet', an: false },
        { key: 'ladung', label: 'Ladungsträger zeigen', an: true },
        { key: 'elektronen', label: 'Elektronen statt positiver Ladungen', an: false },
    ],
    zeit: { bis: 1e6, schleife: true, auto: true, nurAnimation: true },
    hinweis: 'Abstand und Auslenkung im selben Maßstab, die Leiterlänge nicht (\\(l = 1\\,\\mathrm{m}\\)). Die Ladungsträger wandern umso schneller, je größer der Strom (Geschwindigkeit stark übertrieben).',
    legende: [
        { farbe: 'kb-rx', text: 'Strom \\(I\\), Ladungsträger' },
        { farbe: 'kb-alpha', text: 'Lorentzkraft' },
        { farbe: 'kb-ry', text: 'Federkraft (Szenario Federn)' },
    ],
    analyse: [
        { key: 'zustand', label: 'Zustand' },
        { key: 'd', label: 'Abstand (Mitte)' },
        { key: 'x', label: 'Auslenkung je Leiter' },
        { key: 'f', label: 'Lorentzkraft' },
    ],
    formeln: '<div>\\[\\vert\\vec F_{AB}\\vert = \\vert\\vec F_{BA}\\vert = \\frac{\\mu_0}{2\\pi}\\cdot\\frac{I_A\\cdot I_B}{d}\\cdot l\\]</div>' +
        '<div>\\[F_\\text{Feder} = k\\cdot x\\]</div>',

    zeichne(z) {
        const { ia, ib, d0: d0cm, T, k } = z.w;
        const d0 = d0cm / 100, abst = z.s.entgegen, S = G / d0;   // px je m
        const s = abst ? -1 : 1;                                    // +1: zueinander

        z.text((XA + XB) / 2, 24, abst
            ? '\\textbf{Abstoßung}\\ \\text{(Ströme entgegengerichtet)}'
            : '\\textbf{Anziehung}\\ \\text{(Ströme gleichgerichtet)}');

        if (z.szenario === 'feder') {
            const r = feder(ia, ib, d0, k, abst);
            const xpx = r.kontakt ? (G / 2 - R - 1) : s * r.x * S;
            const xa = XA + xpx, xb = XB - xpx;
            wand(z, WAND_L, false); wand(z, WAND_R, true);
            feder_zeichnen(z, WAND_L, xa - R, YM);
            feder_zeichnen(z, xb + R, WAND_R, YM);
            for (const [x, name] of [[xa, 'A'], [xb, 'B']]) {
                z.el('rect', { x: x - R, y: Y0, width: 2 * R, height: Y1 - Y0, style: metall });
                z.el('ellipse', { cx: x, cy: Y1, rx: R, ry: 4.5, style: metall });
                z.el('ellipse', { cx: x, cy: Y0, rx: R, ry: 4.5, style: { ...metall, fill: 'var(--kb-surface)' } });
                // beim Kontakt stehen die Leiter dicht an dicht -> Namen nach aussen
                const dx = r.kontakt ? (name === 'A' ? -28 : 28) : 0;
                z.text(x + dx, Y0 - 18, `\\text{Leiter ${name}}`);
            }
            if (z.s.ladung) {
                ladungen(z, [[xa, Y1 - 6], [xa, Y0 + 6]], ia, z.s.elektronen);
                ladungen(z, abst ? [[xb, Y0 + 6], [xb, Y1 - 6]] : [[xb, Y1 - 6], [xb, Y0 + 6]], ib, z.s.elektronen);
            }
            strompfeil(z, xa - R - 18, ia, 1, 'A', -1);
            strompfeil(z, xb + R + 18, ib, abst ? -1 : 1, 'B', 1);
            if (r.kontakt) { kontakt(z, 'Kontakt: die Federn halten die Leiter nicht mehr'); return; }
            // Kraefte in Leitermitte: Lorentzkraft (rot) und Federkraft (gruen), gleich gross
            const lF = K_F * r.F * 1000, yk = YM + 40;
            if (lF >= 4) {
                // am Leiterrand ansetzen, sonst verdecken sie die Ladungstraeger
                const ra = xa + s * R, rb = xb - s * R, fa = xa - s * R, fb = xb + s * R;
                z.pfeil(ra, yk, ra + s * lF, yk, 'kb-alpha', { breite: 3 });
                z.pfeil(rb, yk, rb - s * lF, yk, 'kb-alpha', { breite: 3 });
                z.pfeil(fa, yk + 22, fa - s * lF, yk + 22, 'kb-ry', { breite: 3 });
                z.pfeil(fb, yk + 22, fb + s * lF, yk + 22, 'kb-ry', { breite: 3 });
                if (lF >= 14) {
                    z.text(xa + s * (R + 4), yk - 14, '\\vec F_{AB}', { farbe: 'kb-alpha', anker: abst ? 'end' : 'start' });
                    z.text(xb - s * (R + 4), yk - 14, '\\vec F_{BA}', { farbe: 'kb-alpha', anker: abst ? 'start' : 'end' });
                    z.text(xa - s * (R + 4), yk + 40, '\\vec F_\\text{Feder}', { farbe: 'kb-ry', anker: abst ? 'start' : 'end' });
                }
            }
            bemassung(z, xa, xb, 'd');
            z.wert('zustand', 'Gleichgewicht');
            z.wert('d', `${z.fmt(r.d * 100, 2)} cm`);
            z.wert('x', `${z.fmt(r.x * 1000, 1)} mm ${abst ? 'nach außen' : 'nach innen'}`);
            z.wert('f', `${z.fmt(r.F * 1000, 1)} mN`);
            return;
        }

        // ── Szenario Folie ──
        const r = folie(ia, ib, d0, T, abst);
        // Bei Kontakt beruehren sich die Folien in der Mitte (Parabel bis dorthin)
        const yv = r.kontakt
            ? r.y.map((_, i) => { const u = i / (N - 1); return (d0 / 2) * 4 * u * (1 - u) * 0.985; })
            : r.y;
        // Pfade von unten nach oben; Folie A beult nach rechts (+), B nach links
        const pfadA = yv.map((v, i) => [XA + v * S, Y1 - (Y1 - Y0) * i / (N - 1)]);
        const pfadB = yv.map((v, i) => [XB - v * S, Y1 - (Y1 - Y0) * i / (N - 1)]);
        for (const x of [XA, XB]) {
            z.el('line', { x1: x, y1: Y0, x2: x, y2: Y1, style: { stroke: 'var(--kb-traj)', strokeWidth: '1', strokeDasharray: '4 4' } });
        }
        for (const [x, name] of [[XA, 'A'], [XB, 'B']]) {
            z.el('rect', { x: x - 16, y: Y0 - 14, width: 32, height: 14, style: metall });
            z.el('rect', { x: x - 16, y: Y1, width: 32, height: 14, style: metall });
            z.text(x, Y0 - 30, `\\text{Leiter ${name}}`);
        }
        for (const pfad of [pfadA, pfadB]) {
            z.el('polyline', { points: pfad.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '),
                style: { fill: 'none', stroke: 'color-mix(in srgb, var(--kb-text) 30%, var(--kb-surface))', strokeWidth: '13' } });
        }
        if (z.s.ladung) {
            ladungen(z, pfadA, ia, z.s.elektronen);
            ladungen(z, abst ? pfadB.slice().reverse() : pfadB, ib, z.s.elektronen);
        }
        // weiter aussen und oben: bei Abstossung beult die Folie nach aussen
        strompfeil(z, XA - 62, ia, 1, 'A', -1, Y0 + 50);
        strompfeil(z, XB + 62, ib, abst ? -1 : 1, 'B', 1, Y0 + 50);
        if (r.kontakt) { kontakt(z, 'Kontakt: die Leiter schlagen in der Mitte zusammen'); return; }
        // Linienlast als Pfeilschar (Lorentzkraft je Laenge) entlang der Folie
        for (const i of [9, 12, 15, 18, 21]) {   // mittlerer Bereich, frei von den Strompfeilen
            const lq = K_Q * Math.abs(r.q[i]) * 1000;
            if (lq < 3) continue;
            z.pfeil(pfadA[i][0], pfadA[i][1], pfadA[i][0] + s * lq, pfadA[i][1], 'kb-alpha', { breite: 2, spitze: 8 });
            z.pfeil(pfadB[i][0], pfadB[i][1], pfadB[i][0] - s * lq, pfadB[i][1], 'kb-alpha', { breite: 2, spitze: 8 });
        }
        const mitte = (N - 1) / 2;
        bemassung(z, XA, XB, 'd_0');
        z.wert('zustand', 'Gleichgewicht');
        z.wert('d', `${z.fmt((d0 - 2 * yv[mitte]) * 100, 2)} cm`);
        z.wert('x', `${z.fmt(Math.abs(yv[mitte]) * 1000, 1)} mm ${abst ? 'nach außen' : 'nach innen'}`);
        z.wert('f', `${z.fmt(Math.abs(r.q[mitte]) * 1000, 1)} mN/m (Mitte)`);
    },
};
