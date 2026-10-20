// klein/parallele_leiter.js — Kleinfigur zu Abb. „Kraftwirkung zwischen zwei
// parallelen, stromdurchflossenen Leitern" in Abschnitt 2.3.2 (Skill
// interaktive-kleinfigur; BACKLOG P12-E5).
//
// WAS SIE ZEIGT: gleichgerichtete Stroeme ziehen sich an, entgegengerichtete
// stossen sich ab — und wie die Kraft mit I_A, I_B und d waechst bzw. faellt.
// VORLAGE: statische v0.13-Abbildung bilder/em_kraft_parallele_leiter.png
//   (\label{fig:em_kraft_parallele_leiter}): zwei senkrechte Leiter A/B,
//   Strompfeile (blau), Kraefte F_AB/F_BA (rot), Vektor r_AB (grau), Abstand d,
//   Fall 1 Anziehung / Fall 2 Abstossung. Hier EIN Bild mit Schalter statt
//   zweier Faelle uebereinander.
// PHYSIK aus der Stand-alone-Sim Project_lorentz_force_simulation
//   (F = mu0·I²·l/(2π·d)), hier mit getrennten Stroemen I_A, I_B wie die
//   Endformel des Abschnitts (eq_lorentzkraft_endformel). Deren Szene (Leiter
//   an der Decke, Federn) passt nicht zur Abbildung, deshalb keine Motor-Kopie
//   (Nutzerentscheidung 2026-10-20); der Sim-Link fuehrt trotzdem zu ihr
//   (main.js, Schluessel 'klein:parallele_leiter').
// STARTZUSTAND = Fall 1 der Abbildung (gleichgerichtet, Anziehung, r_AB sichtbar).
//
// MASSSTAB: Kraftpfeile massstaeblich (K px je mN, Leiterlaenge l = 1 m),
// Strompfeile proportional zu I. Der Abstand ist NICHT massstaeblich: er geht
// von 5 bis 20 cm, gezeichnet bleibt er fest — sonst muessten die Kraftpfeile
// bei kleinem d so kurz werden, dass man sie nicht mehr sieht.
// FARBEN: Strom 'kb-rx' (Blau wie die Vorlage), Kraft 'kb-alpha' (Rot wie die
// Vorlage), r_AB 'kb-rlat' (Grau) — vorhandene Tokens mit Hell/Dunkel/CVD.

const MU0_2PI = 2e-7;            // mu0/(2π) in N/A²
const XA = 170, XB = 430;        // Leiter A, B
const Y0 = 78, Y1 = 372;         // Leiterenden
const YP = 250;                  // Hoehe der Punkte A, B (Angriffspunkte)
const R = 14;                    // Leiterradius (gezeichnet)
const K = 11.5;                  // px je mN: 10 mN (Maximum) = 115 px < halber Abstand
const KI = 2.6;                  // px je A fuer die Strompfeile

const kraft_mN = (ia, ib, d_cm) => MU0_2PI * ia * ib / (d_cm / 100) * 1000;

export default {
    name: 'parallele_leiter',
    viewBox: [0, 0, 600, 430],
    regler: [
        { key: 'ia', label: 'Strom \\(I_A\\)', min: 0, max: 50, step: 1, wert: 40, einheit: 'A', stellen: 0 },
        { key: 'ib', label: 'Strom \\(I_B\\)', min: 0, max: 50, step: 1, wert: 40, einheit: 'A', stellen: 0 },
        { key: 'd', label: 'Abstand \\(d\\)', min: 5, max: 20, step: 0.5, wert: 8, einheit: 'cm', stellen: 1 },
    ],
    schalter: [
        { key: 'entgegen', label: 'Ströme entgegengerichtet', an: false },
        { key: 'rab', label: 'Vektor \\(\\vec r_{AB}\\)', an: true },
    ],
    zeit: null,
    hinweis: 'Kraftpfeile maßstäblich für \\(l = 1\\,\\mathrm{m}\\) Leiterlänge; der Abstand ist nicht maßstäblich gezeichnet.',
    legende: [
        { farbe: 'kb-rx', text: 'Strom \\(I\\)' },
        { farbe: 'kb-alpha', text: 'Kraft \\(\\vec F\\)' },
        { farbe: 'kb-rlat', text: 'Vektor \\(\\vec r_{AB}\\)' },
    ],
    analyse: [
        { key: 'f', label: 'Kraft je Meter \\(F/l\\)' },
        { key: 'art', label: 'Wirkung' },
    ],
    formeln: '<div>\\[\\vert\\vec F_{AB}\\vert = \\vert\\vec F_{BA}\\vert = \\frac{\\mu_0}{2\\pi}\\cdot\\frac{I_A\\cdot I_B}{d}\\cdot l\\]</div>',

    aufbau(z) {
        const rohr = {
            fill: 'color-mix(in srgb, var(--kb-text) 12%, var(--kb-surface))',
            stroke: 'var(--kb-text)', strokeWidth: '1.2',
        };
        for (const [x, name] of [[XA, 'A'], [XB, 'B']]) {
            z.el('rect', { x: x - R, y: Y0, width: 2 * R, height: Y1 - Y0, style: rohr });
            z.el('ellipse', { cx: x, cy: Y1, rx: R, ry: 5, style: rohr });
            z.el('ellipse', { cx: x, cy: Y0, rx: R, ry: 5, style: { ...rohr, fill: 'var(--kb-surface)' } });
            z.text(x, Y0 - 22, `\\text{Leiter ${name}}`);
            z.el('circle', { cx: x, cy: YP, r: 5, style: { fill: 'var(--kb-text)' } });
        }
        z.text(XA - 22, YP + 22, 'A', { anker: 'end' });
        z.text(XB + 22, YP + 22, 'B', { anker: 'start' });
        // Abstand d (Bemassung wie die Vorlage, grau)
        const yd = Y1 + 30, grau = 'kb-traj';
        z.pfeil(XA + (XB - XA) / 2 - 18, yd, XA, yd, grau, { breite: 1.2, spitze: 8 });
        z.pfeil(XB - (XB - XA) / 2 + 18, yd, XB, yd, grau, { breite: 1.2, spitze: 8 });
        z.text((XA + XB) / 2, yd, 'd', { farbe: grau });
    },

    zeichne(z) {
        const { ia, ib, d } = z.w;
        const entgegen = z.s.entgegen;
        const F = kraft_mN(ia, ib, d);

        z.text((XA + XB) / 2, 22, entgegen
            ? '\\textbf{Abstoßung}\\ \\text{(Ströme entgegengerichtet)}'
            : '\\textbf{Anziehung}\\ \\text{(Ströme gleichgerichtet)}');

        // Stroeme: A immer nach oben, B nach oben (gleich) oder unten (entgegen)
        const yMitte = (Y0 + YP) / 2 + 4;
        if (ia > 0) {
            const l = KI * ia;
            z.pfeil(XA, yMitte + l / 2, XA, yMitte - l / 2, 'kb-rx', { breite: 4 });
            z.text(XA - R - 10, yMitte, 'I_A', { farbe: 'kb-rx', anker: 'end' });
        }
        if (ib > 0) {
            const l = KI * ib, s = entgegen ? -1 : 1;
            z.pfeil(XB, yMitte + s * l / 2, XB, yMitte - s * l / 2, 'kb-rx', { breite: 4 });
            z.text(XB + R + 10, yMitte, 'I_B', { farbe: 'kb-rx', anker: 'start' });
        }

        // Abstandsvektor r_AB: von B nach A (Spitze bei A, wie die Vorlage)
        if (z.s.rab) {
            z.pfeil(XB, YP, XA + 6, YP, 'kb-rlat', { breite: 1.8 });
            z.text((XA + XB) / 2, YP + 26, '\\vec r_{AB}', { farbe: 'kb-rlat' });
        }

        // Kraefte, massstaeblich; Anziehung zeigt zum anderen Leiter
        if (F > 0) {
            const l = K * F, s = entgegen ? -1 : 1;
            z.pfeil(XA, YP, XA + s * l, YP, 'kb-alpha', { breite: 3 });
            z.pfeil(XB, YP, XB - s * l, YP, 'kb-alpha', { breite: 3 });
            // Beschriftung ueber dem Pfeil, aber neben dem Leiter beginnend —
            // mittig ueber einem kurzen Pfeil ragte sie in den Leiter. Unter
            // 12 px ist kein Pfeil mehr zu sehen, dann auch kein Label.
            const ly = YP - 22;
            if (l < 12) { z.wert('f', `${z.fmt(F, 2)} mN/m`); z.wert('art', entgegen ? 'Abstoßung' : 'Anziehung'); return; }
            z.text(XA + s * (R + 4), ly, '\\vec F_{AB}', { farbe: 'kb-alpha', anker: entgegen ? 'end' : 'start' });
            z.text(XB - s * (R + 4), ly, '\\vec F_{BA}', { farbe: 'kb-alpha', anker: entgegen ? 'start' : 'end' });
        }

        z.wert('f', `${z.fmt(F, 2)} mN/m`);
        z.wert('art', F > 0 ? (entgegen ? 'Abstoßung' : 'Anziehung') : '—');
    },
};
