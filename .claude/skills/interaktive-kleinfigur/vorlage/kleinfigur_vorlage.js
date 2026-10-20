// klein/<name>.js — Kleinfigur zu Abb. <n> „<Titel>" in Abschnitt <x.y.z>
// (Skill interaktive-kleinfigur).
//
// WAS SIE ZEIGT: <ein Satz: der eine Sachverhalt, den die Figur sichtbar macht>.
// VORLAGE: <statische v0.13-Abbildung (Datei, \label) ODER „neu, kein statisches
//   Aequivalent -> P21-Eintrag + Export, s. Skill Schritt 5">.
// STARTZUSTAND = die statische Abbildung (Werte, Winkel, sichtbare Elemente).
//
// Diese Datei ist die Vorlage aus .claude/skills/interaktive-kleinfigur/vorlage/
// — Beispiel: zwei Kraefte und ihre Summe (Kraefteparallelogramm). Kopieren,
// umbenennen, alles Beispielhafte ersetzen; dann in klein/index.js registrieren.
//
// def-Vertrag (vollstaendig in klein/basis.js):
//   viewBox  [x, y, w, h] der Szene (y nach unten)
//   regler   [{ key, label, min, max, step, wert, einheit, stellen }]  -> z.w[key]
//   schalter [{ key, label, an, farbe }]                              -> z.s[key]
//   zeit     null | { bis, schleife, start, weiter }  -> Ablaufleiste, z.t
//            + auto: laeuft von selbst, solange sichtbar (nicht bei „Bewegung
//              reduzieren", nicht nach Pause); nurAnimation: ohne Zeitregler/
//              Tempo (Dauerbewegung ohne Zeitachse, z. B. Ladungstraeger)
//   szenarien [{ wert, label }], szenario  -> Umschalter oben, z.szenario;
//            Regler/Schalter mit nur: 'wert' | ['a','b'] nur in diesem Szenario
//   legende  [{ farbe, text }]      analyse [{ key, label }] -> z.wert(key, '…')
//   formeln  HTML mit \[…\] (unnummeriert!)   hinweis  Satz unter den Reglern
//   aufbau(z) einmal: Statisches nach z.statisch
//   zeichne(z) bei jeder Aenderung, z.dyn ist geleert
//   z.el(tag, attrs) · z.pfeil(x1,y1,x2,y2, farbe, {breite, gestrichelt})
//   z.text(x, y, tex, {farbe, anker, basis, groesse}) · z.fmt(zahl, stellen)
// Farben NUR als vorhandene Tokens ohne „--": 'kb-r', 'kb-v', 'kb-acc',
// 'kb-rx', 'kb-ry', 'kb-traj', 'kb-point', 'kb-phi', 'kb-text2', 'k11-kurve' …

const S = 3;            // Massstab: Pixel je Newton
const O = { x: 120, y: 300 };   // Angriffspunkt

const rad = g => g * Math.PI / 180;

export default {
    name: 'kraefteparallelogramm',
    viewBox: [0, 0, 600, 380],
    regler: [
        { key: 'f1', label: 'Betrag \\(F_1\\)', min: 10, max: 100, step: 1, wert: 60, einheit: 'N', stellen: 0 },
        { key: 'a1', label: 'Winkel \\(\\alpha_1\\)', min: 0, max: 90, step: 1, wert: 15, einheit: '°', stellen: 0 },
        { key: 'f2', label: 'Betrag \\(F_2\\)', min: 10, max: 100, step: 1, wert: 50, einheit: 'N', stellen: 0 },
        { key: 'a2', label: 'Winkel \\(\\alpha_2\\)', min: 0, max: 180, step: 1, wert: 70, einheit: '°', stellen: 0 },
    ],
    schalter: [
        { key: 'parallelogramm', label: 'Parallelogramm', an: true },
        { key: 'komponenten', label: 'Komponenten von \\(\\vec F_{\\text{ges}}\\)', an: false },
    ],
    zeit: null,
    legende: [
        { farbe: 'kb-rx', text: 'Kraft \\(\\vec F_1\\)' },
        { farbe: 'kb-ry', text: 'Kraft \\(\\vec F_2\\)' },
        { farbe: 'kb-acc', text: 'Summe \\(\\vec F_{\\text{ges}}\\)' },
    ],
    analyse: [
        { key: 'fx', label: '\\(F_{\\text{ges},x}\\)' },
        { key: 'fy', label: '\\(F_{\\text{ges},y}\\)' },
        { key: 'f', label: 'Betrag \\(F_{\\text{ges}}\\)' },
    ],
    formeln: '<div>\\[\\vec F_{\\text{ges}}=\\vec F_1+\\vec F_2\\]</div>',

    aufbau(z) {
        z.el('circle', { cx: O.x, cy: O.y, r: 4, style: { fill: 'var(--kb-text)' } });
    },

    zeichne(z) {
        const { f1, a1, f2, a2 } = z.w;
        const p1 = { x: O.x + S * f1 * Math.cos(rad(a1)), y: O.y - S * f1 * Math.sin(rad(a1)) };
        const p2 = { x: O.x + S * f2 * Math.cos(rad(a2)), y: O.y - S * f2 * Math.sin(rad(a2)) };
        const ps = { x: p1.x + p2.x - O.x, y: p1.y + p2.y - O.y };

        if (z.s.parallelogramm) {
            const hilf = { stroke: 'var(--kb-traj)', strokeWidth: '1.5', strokeDasharray: '6 5' };
            z.el('line', { x1: p1.x, y1: p1.y, x2: ps.x, y2: ps.y, style: hilf });
            z.el('line', { x1: p2.x, y1: p2.y, x2: ps.x, y2: ps.y, style: hilf });
        }
        if (z.s.komponenten) {
            z.pfeil(O.x, O.y, ps.x, O.y, 'kb-acc', { breite: 2.4, gestrichelt: true });
            z.pfeil(ps.x, O.y, ps.x, ps.y, 'kb-acc', { breite: 2.4, gestrichelt: true });
        }
        z.pfeil(O.x, O.y, p1.x, p1.y, 'kb-rx');
        z.pfeil(O.x, O.y, p2.x, p2.y, 'kb-ry');
        z.pfeil(O.x, O.y, ps.x, ps.y, 'kb-acc', { breite: 3.5 });

        z.text(p1.x + 14, p1.y + 14, '\\vec F_1', { farbe: 'kb-rx', anker: 'start' });
        z.text(p2.x - 10, p2.y - 14, '\\vec F_2', { farbe: 'kb-ry', anker: 'end' });
        z.text(ps.x + 12, ps.y - 12, '\\vec F_{\\text{ges}}', { farbe: 'kb-acc', anker: 'start' });

        const fx = (ps.x - O.x) / S, fy = (O.y - ps.y) / S;
        z.wert('fx', `${z.fmt(fx, 1)} N`);
        z.wert('fy', `${z.fmt(fy, 1)} N`);
        z.wert('f', `${z.fmt(Math.hypot(fx, fy), 1)} N`);
    },
};
