// klein/index.js — Register der KLEINFIGUREN (Skill interaktive-kleinfigur).
//
// main.js kennt nur EINE Fabrik fuer alle Kleinfiguren ('klein' in
// ASPEKT_FACTORIES); welche Figur ein Platzhalter meint, sagt sein
// data-klein="<name>". Eine neue Kleinfigur = Datei klein/<name>.js + EINE
// Import- und EINE Registerzeile hier — main.js, index.html und die
// Stylesheets bleiben unberuehrt.
//
// Statisch importiert, nicht per import(): label_aspekt_figuren() (main.js)
// setzt die Abbildungsnummer unmittelbar nach dem Bau in die Bildunterschrift,
// und die Startseite wird gleich danach gesetzt (MathJax) — eine nachgeladene
// Figur kaeme fuer beides zu spaet.

import { baueKleinfigur } from './basis.js';

import paralleleLeiter from './parallele_leiter.js';

const FIGUREN = {
    'parallele_leiter': paralleleLeiter,
};

export function buildKleinFig(fig) {
    const def = FIGUREN[fig.dataset.klein];
    if (!def) {
        console.warn(`Kleinfigur "${fig.dataset.klein}" ist nicht in klein/index.js registriert.`);
        return;
    }
    baueKleinfigur(fig, def);
}
