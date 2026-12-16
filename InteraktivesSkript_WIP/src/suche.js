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
            index.push({ el, text, falt: f, karte: k, seite, ...lesefassung(el.textContent) });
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

// ── Satz um eine Markierung (Notizbuch, P13-N2, NE2) ───────────────────────
// Der Index kennt jeden Textblock jeder Seite, auch nie besuchter — darum
// sucht das Notizbuch den Satz hier statt im DOM. Gewählt wird unter allen
// Vorkommen von `text` auf der Seite das mit dem besten Kontext (`vor`/`nach`
// aus dem Speicher des Textmarkers), dann bis zu den Satzgrenzen erweitert.
// Satzende: . ! ? vor Leerzeichen und Großbuchstabe, nicht nach einer
// Abkürzung („z. B. Die“, „Abb. 1.4“ zählen nicht).
const ABKUERZUNG = /(?:^|[\s(])(?:z|B|d|h|bzw|vgl|Abb|Gl|Tab|ca|u|a|s|i|e|o|usw|evtl|ggf|bspw|Nr|S|Kap|Abschn|Bsp|etc)$/;
const SATZ_MAX = 220;
function satzanfang(t, pos) {
    for (let i = pos - 1; i > 0; i--) {
        if (/[.!?]/.test(t[i - 1]) && t[i] === ' ' && /[A-ZÄÖÜ„]/.test(t[i + 1] || '') &&
            !ABKUERZUNG.test(t.slice(Math.max(0, i - 9), i - 1))) return i + 1;
    }
    return 0;
}
function satzende(t, pos) {
    for (let i = pos; i < t.length; i++) {
        if (/[.!?]/.test(t[i]) && (i + 1 === t.length || (t[i + 1] === ' ' && /[A-ZÄÖÜ„]/.test(t[i + 2] || ''))) &&
            !ABKUERZUNG.test(t.slice(Math.max(0, i - 8), i))) return i + 1;
    }
    return t.length;
}
function endung(a, b) { let n = 0; while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++; return n; }
function anfang(a, b) { let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++; return n; }

// Lesefassung eines Blocks wie beim Textmarker (marker_speicher.js): Leerraum
// zusammengezogen, jede Inline-Formel ein Platzhalterzeichen; `tex` hält
// deren Quelltext in Reihenfolge. Der Index entsteht vor dem ersten
// MathJax-Lauf, die Formeln stehen also noch als \(…\) im Text.
const FORMEL = '\ufffc';
function lesefassung(roh) {
    const tex = [];
    const lese = roh.replace(/\\\((.*?)\\\)/gs, (_, t) => { tex.push(t.trim()); return FORMEL; })
        .replace(/\s+/g, ' ').trim();
    return { lese, tex };
}
const zahl_formeln = s => s.split(FORMEL).length - 1;

// Liefert { vor, kern, nach, vorTex, kernTex, nachTex } — Satzteile vor und
// nach `text`, `text` selbst, je mit dem TeX ihrer Inline-Formeln (Platzhalter
// in Reihenfolge) — oder null, wenn der Text auf der Seite nicht im Index
// steht. `text`, `vor`, `nach` in der Lesefassung des Textmarkers.
export function satz_um(seiten_id, text, vor, nach) {
    if (!text) return null;
    let beste = null, wert = -1;
    index.forEach(b => {
        if (b.seite.id !== seiten_id) return;
        for (let i = b.lese.indexOf(text); i >= 0; i = b.lese.indexOf(text, i + 1)) {
            const w = endung(b.lese.slice(Math.max(0, i - 40), i), vor || '') +
                      anfang(b.lese.slice(i + text.length), nach || '');
            if (w > wert) { wert = w; beste = { b, i }; }
        }
    });
    if (!beste) return null;
    const { b, i } = beste;
    const t = b.lese, z = i + text.length;
    let a = satzanfang(t, i), e = satzende(t, z);
    // Sehr lange Sätze an Wortgrenzen kürzen, die Markierung bleibt in der Mitte.
    const halb = SATZ_MAX / 2;
    let vorne = '', hinten = '';
    if (i - a > halb) { a = i - halb; const l = t.indexOf(' ', a); a = l >= 0 && l < i ? l + 1 : a; vorne = '… '; }
    if (e - z > halb) { e = z + halb; const r = t.lastIndexOf(' ', e); e = r > z ? r : e; hinten = ' …'; }
    const n0 = zahl_formeln(t.slice(0, a)), n1 = n0 + zahl_formeln(t.slice(a, i)), n2 = n1 + zahl_formeln(text);
    return {
        vor: vorne + t.slice(a, i), kern: text, nach: t.slice(z, e) + hinten,
        vorTex: b.tex.slice(n0, n1), kernTex: b.tex.slice(n1, n2), nachTex: b.tex.slice(n2, n2 + zahl_formeln(t.slice(z, e))),
    };
}

export function markierung_loeschen() {
    if (window.CSS && CSS.highlights) CSS.highlights.delete('suchtreffer');
}
