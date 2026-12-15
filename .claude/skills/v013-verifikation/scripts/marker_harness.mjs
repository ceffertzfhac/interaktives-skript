#!/usr/bin/env node
/**
 * Textmarker-Regression (BACKLOG P13-8): Markierungen dürfen am Skript nichts
 * verändern außer ihrer Farbe — keine Seitenzahl, keine Gleichungs-, Abbildungs-
 * oder Kastennummer, keinen Verweistext, keine Formel (kein roher TeX).
 *
 * WARUM ES DAS GIBT: der Marker greift in gesetzte Seiten ein (<mark> um Text
 * und Inline-Formeln, <rect> in Formel-SVGs, Attribute an Formelverweisen),
 * und numbering.js liest Nummern aus genau diesem DOM. Ein Fehler hier
 * verschöbe Nummern still.
 *
 * ABLAUF (echter Browser, frischer Speicher):
 *  1. alle Seiten setzen, Stand S0 lesen;
 *  2. auf jeder k-ten Seite das erste Wort eines Absatzes und die erste Zeile
 *     der ersten abgesetzten Formel markieren (Farben reihum), dazu ein Wort
 *     global und eine Formelzeile mit Verweisen (F2); Stand S1 lesen;
 *  3. neu laden (Herstellen aus dem Speicher), alle Seiten setzen, Stand S2;
 *  4. S1 und S2 müssen S0 gleichen; S2 muss so viele Markierungen tragen wie S1.
 *
 *   cd InteraktivesSkript_WIP && python3 -m http.server 8000 &
 *   node .claude/skills/v013-verifikation/scripts/marker_harness.mjs [--jede=5] [--url=…]
 *
 * Exit: 0 = gleich, 1 = Abweichung (Befund), 2 = Messung kaputt.
 * Auf dem Mac ggf. CHROMIUM_PATH auf das installierte Chrome setzen.
 */
import { playwrightLaden, chromiumPfad } from '../../_lib/browser.mjs';

const arg = (n, d) => { const a = process.argv.find(x => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
const URL_ = arg('url', 'http://localhost:8000/');
const JEDE = parseInt(arg('jede', '5'), 10);

let browser;
try {
    const { chromium } = playwrightLaden();
    browser = await chromium.launch({ executablePath: chromiumPfad() });
} catch (e) { console.error(e.message); process.exit(2); }

const p = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const fehler = [];
p.on('pageerror', e => fehler.push(e.message));
p.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });

async function bereit() {
    await p.waitForFunction(() => document.querySelector('#paper .chapter-page[data-typeset="1"]'), null, { timeout: 90000 });
    await p.evaluate(async () => {
        const core = await import('/src/core.js');
        for (const s of document.querySelectorAll('#paper .chapter-page')) await core.typeset_seite(s);
    });
    await p.waitForTimeout(500);
}

// Alles, was der Marker NICHT ändern darf.
const stand = () => p.evaluate(async () => {
    const { getPages } = await import('/src/pages.js');
    const t = sel => Array.from(document.querySelectorAll(sel)).map(e => e.textContent.trim());
    let roh = 0;
    document.querySelectorAll('#paper .chapter-page').forEach(s => {
        const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
            if (n.parentElement.closest('mjx-container, script, style, .aspekt-figur')) continue;
            if (/\\\(|\\\[|\\begin\{/.test(n.data)) roh++;
        }
    });
    return {
        seiten: getPages().map(x => x.id).join(' '),
        gleichungen: t('#paper g[data-labels] > [data-mml-node="mtd"]').join(' '),
        verweise: t('#paper a[data-ref-eq], #paper a[data-ref-fig], #paper a[data-ref-box], #paper a[data-ref-sec]').join('|'),
        abbildungen: t('#paper .fig-label').join(' '),
        kaesten: t('#paper .hb-type').join(' '),
        formeln: document.querySelectorAll('#paper mjx-container').length,
        roherTex: roh,
    };
});

const markierungen = () => p.evaluate(() => ({
    marks: new Set(Array.from(document.querySelectorAll('#paper mark.marker')).map(m => m.dataset.mid)).size,
    zeilen: document.querySelectorAll('#paper rect.marker_zeile').length,
    verweise: document.querySelectorAll('#paper a.marker[data-art="verweis"]').length,
    inFormel: document.querySelectorAll('#paper mjx-container[display="true"] mark').length,
}));

try {
    await p.goto(URL_);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await bereit();
    const s0 = await stand();

    // 2. markieren
    const n = await p.evaluate(async (jede) => {
        const { getPages, showPage } = await import('/src/pages.js');
        const core = await import('/src/core.js');
        const marker = await import('/src/marker.js');
        const wort = await import('/src/marker_wort.js');
        const farben = marker.FARBEN.map(f => f.id);
        let k = 0, gezaehlt = 0;
        const erstesWort = seite => {
            for (const pEl of seite.querySelectorAll('p')) {
                const w = document.createTreeWalker(pEl, NodeFilter.SHOW_TEXT);
                let t;
                while ((t = w.nextNode())) {
                    if (!wort.markierbar(t)) continue;
                    const m = /[\p{L}]{4,}/u.exec(t.data);
                    if (m) { const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); return r; }
                }
            }
            return null;
        };
        const tippeZeile = mj => {
            mj.scrollIntoView({ block: 'center', behavior: 'instant' });
            const r = mj.querySelector('g[data-mml-node="math"]').getBoundingClientRect();
            const o = { bubbles: true, clientX: r.left + 5, clientY: r.top + 3, pointerType: 'mouse' };
            mj.dispatchEvent(new PointerEvent('pointerdown', o));
            mj.dispatchEvent(new PointerEvent('pointerup', o));
        };
        const seiten = getPages();
        for (let i = 0; i < seiten.length; i += jede) {
            showPage(seiten[i].id);
            await core.typeset_seite(seiten[i].el);
            const f = farben[k++ % farben.length];
            marker.set_marker_farbe(f);
            const r = erstesWort(seiten[i].el);
            if (r) { wort.markiere_bereich(r, f); gezaehlt++; }
            const mj = Array.from(seiten[i].el.querySelectorAll('mjx-container[display="true"]')).find(m => !m.closest('.aspekt-figur'));
            if (mj) { tippeZeile(mj); gezaehlt++; }
        }
        // global: ein Wort skriptweit, eine Formelzeile mit Verweisen (F2)
        marker.set_marker_reichweite('global', false);
        marker.set_marker_farbe('blau');
        const ziel = getPages().find(x => x.el.textContent.includes('Geschwindigkeit'));
        if (ziel) {
            showPage(ziel.id); await core.typeset_seite(ziel.el);
            const w = document.createTreeWalker(ziel.el, NodeFilter.SHOW_TEXT); let t;
            while ((t = w.nextNode())) {
                const j = t.data.indexOf('Geschwindigkeit');
                if (j >= 0 && wort.markierbar(t) && !t.parentElement.closest('mark')) { const r = document.createRange(); r.setStart(t, j); r.setEnd(t, j + 15); wort.markiere_bereich(r, 'blau'); gezaehlt++; break; }
            }
        }
        const etikett = Object.keys(window.eq_labels || {}).find(l => document.querySelector('a[data-ref-eq="' + CSS.escape(l) + '"]'));
        if (etikett) {
            const info = window.eq_labels[etikett];
            const seite = getPages().find(x => x.id === info.seite);
            showPage(seite.id); await core.typeset_seite(seite.el);
            const mj = document.getElementById(info.id).closest('mjx-container');
            const row = mj.querySelectorAll('[data-mml-node="mlabeledtr"]');
            const idx = Array.from(mj.querySelectorAll('g[data-labels] > [data-mml-node="mtd"]')).findIndex(g => g.id === info.id);
            mj.scrollIntoView({ block: 'center', behavior: 'instant' });
            const b = row[idx].getBoundingClientRect();
            const o = { bubbles: true, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, pointerType: 'mouse' };
            mj.dispatchEvent(new PointerEvent('pointerdown', o));
            mj.dispatchEvent(new PointerEvent('pointerup', o));
            gezaehlt++;
        }
        marker.set_marker_reichweite('lokal', false);
        marker.beende_markiermodus();
        return gezaehlt;
    }, JEDE);
    await p.waitForTimeout(800);
    const m1 = await markierungen();
    const s1 = await stand();

    // 3. neu laden
    await p.reload();
    await bereit();
    await p.waitForTimeout(500);
    const m2 = await markierungen();
    const s2 = await stand();

    const befunde = [];
    for (const [name, s] of [['mit Markierungen', s1], ['nach Neuladen', s2]])
        for (const k of Object.keys(s0))
            if (s[k] !== s0[k]) befunde.push(`${name}: ${k} weicht ab` + (typeof s0[k] === 'number' ? ` (${s0[k]} → ${s[k]})` : ''));
    if (s0.roherTex) befunde.push(`roher TeX schon ohne Markierungen: ${s0.roherTex}`);
    if (m1.inFormel || m2.inFormel) befunde.push('<mark> in abgesetzter Formel');
    if (m2.marks !== m1.marks || m2.zeilen !== m1.zeilen || m2.verweise !== m1.verweise)
        befunde.push(`Herstellen unvollständig: vorher ${JSON.stringify(m1)}, nachher ${JSON.stringify(m2)}`);
    if (!m1.marks || !m1.zeilen || !m1.verweise) befunde.push('zu wenig markiert, Messung ungültig: ' + JSON.stringify(m1));

    console.log(`Gesetzt: ${n} Markiervorgänge; Wort-Markierungen ${m1.marks}, Formelzeilen ${m1.zeilen}, gefärbte Verweise ${m1.verweise}`);
    console.log(`Geprüft: ${s0.seiten.split(' ').length} Seiten, ${s0.gleichungen.split(' ').length} Gleichungsnummern, ${s0.verweise.split('|').length} Verweise, ${s0.formeln} Formeln`);
    if (fehler.length) befunde.push('Konsolenfehler: ' + fehler.slice(0, 3).join(' | '));
    if (befunde.length) { console.log('BEFUND:\n  ' + befunde.join('\n  ')); process.exitCode = 1; }
    else console.log('OK: Seiten, Nummern, Verweise und Formeln unverändert, mit Markierungen und nach dem Neuladen.');
} catch (e) {
    console.error('Messung kaputt:', e.message);
    process.exitCode = 2;
} finally {
    await browser.close();
}
