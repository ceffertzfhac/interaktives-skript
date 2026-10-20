// suche.js — Volltextsuche (Nutzerwunsch 2026-10-20: „im PDF würde ich
// einfach Strg+F drücken"). Das Skript zeigt immer nur EINE Seite, die
// Browsersuche findet also nichts auf den anderen 145 — deshalb eine eigene.
//
// Bedienung: das Suchfeld des Inhaltsverzeichnisses sucht jetzt auch im Text
// (ui.js::toc_filter ruft zeige_volltext), die Lupe in der Kopfleiste und
// Strg+K bzw. „/" oeffnen es direkt (ui.js::suche_oeffnen — dort, weil ui.js
// das Inhaltsverzeichnis besitzt; dieses Modul importiert ui.js nicht). Ein Treffer springt ueber den zentralen
// Anker-Handler in main.js (Seite einblenden, scrollen) und markiert das
// Suchwort an der Fundstelle.
//
// INDEX: einmal beim Start (init_suche, nach init_aspekt_figuren und VOR dem
// ersten MathJax-Lauf), je Seite die Textbloecke (Absaetze, Listen,
// Ueberschriften, Bildunterschriften, Kastentitel, Tabellen, Fussnoten).
// Inline-Formeln stehen dann noch als TeX-Quelle da und werden zu lesbarem
// Text vereinfacht („\(m_1\)" -> „m_1"); abgesetzte Formeln stehen nicht in
// Absaetzen und bleiben aussen vor. Nicht indiziert: Druck-Doppel (.nur-druck)
// und die Bedienpanels der interaktiven Figuren — deren Unterschrift schon.
//
// VERGLEICH: Gross-/Kleinschreibung, Akzente und Apostrophe egal
// („atwoodsche fallmaschine" findet „Atwood'sche Fallmaschine", „ubergang"
// findet „Übergang"). Die Faltung merkt sich zu jedem Zeichen seine Position
// im Original, damit Ausschnitt und Markierung genau sitzen. Erst die ganze
// Eingabe als Phrase, sonst alle Woerter im selben Block.

import { getPages, titelNummer } from './pages.js';

const BLOECKE = 'p, li, h2, h3, h4, figcaption, td, th, .aspekt-caption, .highlight_box_title, .fussnote-item';
const MAX_TREFFER = 80;
const MIN_LAENGE = 2;

let index = [];       // [{ el, text, falt, seite }]
let ziel_nr = 0;

const APOSTROPH = /['’ʼ`´]/;
// Faltung mit Positionskarte: f = gefalteter Text, k[i] = Index im Original
function faltung(s) {
    let f = '';
    const k = [];
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (APOSTROPH.test(c)) continue;
        f += c.normalize('NFD').charAt(0).toLowerCase();
        k.push(i);
    }
    return { f, k };
}
const falte = s => faltung(s).f;

// TeX der Inline-Formeln zu lesbarem Text (nur fuer Index und Ausschnitt)
function tex_lesbar(s) {
    return s.replace(/\\\((.*?)\\\)/gs, (_, t) => t
        .replace(/\\(?:mathrm|text|mathbf|vec|operatorname)\{([^{}]*)\}/g, '$1')
        .replace(/\\(?:vec|cdot|,|;|!|quad)\b/g, ' ')
        .replace(/\\([a-zA-Z]+)/g, '$1')
        .replace(/[{}]/g, '')
        .replace(/\s+/g, ' ').trim());
}

export function init_suche() {
    index = [];
    getPages().forEach(seite => {
        const bloecke = Array.from(seite.el.querySelectorAll(BLOECKE)).filter(el =>
            !el.closest('.nur-druck') &&
            !(el.closest('.aspekt-figur') && !el.closest('.aspekt-caption')));
        const menge = new Set(bloecke);
        bloecke.forEach(el => {
            // Verschachtelte Bloecke (p in li) nur einmal: den innersten nehmen
            if (bloecke.some(k => k !== el && el.contains(k) && menge.has(k))) return;
            const text = tex_lesbar(el.textContent).replace(/\s+/g, ' ').trim();
            if (text.length < MIN_LAENGE) return;
            const { f, k } = faltung(text);
            index.push({ el, text, falt: f, karte: k, seite });
        });
    });

}

function finde(anfrage) {
    const q = falte(anfrage.trim().replace(/\s+/g, ' '));
    if (q.length < MIN_LAENGE) return [];
    const woerter = q.split(' ').filter(Boolean);
    const treffer = [];
    for (const b of index) {
        let pos = b.falt.indexOf(q), len = q.length;
        if (pos < 0 && woerter.length > 1) {
            if (!woerter.every(w => b.falt.includes(w))) continue;
            pos = b.falt.indexOf(woerter[0]); len = woerter[0].length;
        }
        if (pos < 0) continue;
        // zurueck auf Positionen im Originaltext
        const a = b.karte[pos], e = b.karte[pos + len - 1] + 1;
        treffer.push({ b, pos: a, len: e - a });
    }
    return treffer;
}

function ausschnitt(text, pos, len) {
    let a = Math.max(0, pos - 60), e = Math.min(text.length, pos + len + 80);
    // an Wortgrenzen schneiden, nicht mitten im Wort („… chine. Wir …")
    if (a > 0) { const l = text.lastIndexOf(' ', a); a = l >= 0 && pos - l < 90 ? l + 1 : a; }
    if (e < text.length) { const r = text.indexOf(' ', e); e = r >= 0 && r - e < 20 ? r : e; }
    const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    return (a > 0 ? '… ' : '') + esc(text.slice(a, pos)) + '<mark>' + esc(text.slice(pos, pos + len)) +
        '</mark>' + esc(text.slice(pos + len, e)) + (e < text.length ? ' …' : '');
}

// Rendert die Textreffer unter die Kapitel-Treffer des Inhaltsverzeichnisses.
// Rueckgabe: Anzahl Treffer (fuer den Leerzustand in toc_filter).
export function zeige_volltext(container, anfrage, schliessen) {
    let box = container.querySelector('.toc_volltext');
    if (box) box.remove();
    const treffer = finde(anfrage);
    if (!treffer.length) return 0;

    box = document.createElement('div');
    box.className = 'toc_volltext';
    const kopf = document.createElement('div');
    kopf.className = 'toc_volltext_kopf';
    kopf.textContent = `Im Text: ${treffer.length} Treffer` +
        (treffer.length > MAX_TREFFER ? ` (die ersten ${MAX_TREFFER})` : '');
    box.appendChild(kopf);

    treffer.slice(0, MAX_TREFFER).forEach(t => {
        if (!t.b.el.id) t.b.el.id = 'such-' + (++ziel_nr);
        const a = document.createElement('a');
        a.className = 'toc_volltext_treffer';
        a.href = '#' + t.b.el.id;
        const nr = titelNummer(t.b.seite.title);
        const titel = nr ? t.b.seite.title.trim().slice(nr.length).trim() : t.b.seite.title;
        a.innerHTML = `<span class="tv_ort"><span class="tv_nr">${nr || ''}</span> ${titel}</span>` +
            `<span class="tv_text">${ausschnitt(t.b.text, t.pos, t.len)}</span>`;
        a.addEventListener('click', () => {
            if (schliessen) schliessen();
            // nach dem Sprung (main.js-Handler laeuft im selben Klick) markieren
            requestAnimationFrame(() => markiere(t.b.el, anfrage));
        });
        box.appendChild(a);
    });
    container.appendChild(box);
    return treffer.length;
}

// Suchwort an der Fundstelle markieren: CSS Custom Highlight API, wo
// vorhanden (kein DOM-Eingriff, MathJax bleibt unberuehrt); sonst blinkt der
// ganze Block kurz auf.
function markiere(el, anfrage) {
    el.classList.remove('such-ziel'); void el.offsetWidth; el.classList.add('such-ziel');
    if (!(window.CSS && CSS.highlights && window.Highlight)) return;
    const q = falte(anfrage.trim().split(/\s+/)[0] || '');
    const woerter = falte(anfrage.trim().replace(/\s+/g, ' '));
    const bereiche = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (n.parentElement && n.parentElement.closest('mjx-container')) continue;
        const { f, k } = faltung(n.nodeValue);
        for (const such of [woerter, q]) {
            const i = such ? f.indexOf(such) : -1;
            if (i >= 0) {
                const r = new Range();
                r.setStart(n, k[i]); r.setEnd(n, k[i + such.length - 1] + 1);
                bereiche.push(r);
                break;
            }
        }
    }
    CSS.highlights.set('suchtreffer', new Highlight(...bereiche));
}

export function markierung_loeschen() {
    if (window.CSS && CSS.highlights) CSS.highlights.delete('suchtreffer');
}
