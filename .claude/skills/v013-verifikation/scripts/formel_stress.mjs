#!/usr/bin/env node
/**
 * Belastungstest fuer das SEITENWEISE Setzen der Formeln -- das Gegenstueck zu
 * roher_tex.mjs, das jede Seite brav nacheinander und mit Pause besucht und
 * darum genau die Wettlaeufe NICHT trifft, um die es in P5 ging.
 *
 * WARUM ES DAS GIBT (P5, "Formeln im Fliesstext fehlen sporadisch"): der
 * Fehler hing am Timing -- MathJax kommt asynchron vom CDN, die Kapitel per
 * fetch, und beim Blaettern startet je Seite ein eigener typesetPromise().
 * Alle Laeufe teilen sich den globalen Laufindex window.eq_run_index (die
 * Gleichungsnummern haengen daran). Ein sporadischer Fehler laesst sich mit
 * einem fehlerfreien Einzellauf nicht ausschliessen; dieses Skript wiederholt
 * deshalb den unguenstigsten Ablauf viele Male:
 *   - CDN kuenstlich verzoegert (jede Anfrage an jsdelivr, 0..--cdn ms),
 *   - Start auf einer zufaelligen Seite,
 *   - 40 Seitenwechsel im Abstand von 0..60 ms -- je nach --modus WAEHREND
 *     MathJax noch laedt ("vorher") oder NACHDEM es bereit ist ("nachher",
 *     dann ueberlappen sich die Setz-Laeufe der Seiten).
 *
 * GEPRUEFT wird je Lauf gegen eine Referenz (jede Seite einzeln, langsam):
 *   - die SICHTBARE Seite enthaelt keinen rohen TeX-Quelltext,
 *   - keine als gesetzt markierte Seite (data-typeset="1") enthaelt welchen,
 *   - jede gesetzte Seite traegt exakt dieselben Gleichungsnummern wie in der
 *     Referenz (faengt einen verdorbenen eq_run_index),
 *   - keine Konsolenfehler/-warnungen, keine pageerror.
 * Seiten, die nur DURCHGEBLAETTERT wurden, solange MathJax noch lud, bleiben
 * ungesetzt -- das ist gewollt (sie werden beim naechsten Besuch gesetzt) und
 * wird nur gezaehlt, nicht als Befund gewertet.
 *
 * FALLSTRICK (beim Bau selbst hineingetreten): erst messen, wenn die
 * Ladeblende weg ist. Vorher ist #paper verdeckt; wer frueher misst, findet
 * "rohen TeX auf der sichtbaren Seite", der fuer niemanden sichtbar ist.
 *
 *   cd InteraktivesSkript_WIP && python3 -m http.server 8000 &
 *   node formel_stress.mjs                         # beide Modi, je 10 Laeufe
 *   node formel_stress.mjs --modus=nachher --laeufe=30
 *
 * Optionen:
 *   --url=<url>       Default http://localhost:8000/index.html
 *   --modus=<liste>   vorher,nachher (Default beide)
 *   --laeufe=<n>      Laeufe je Modus, Default 10
 *   --cdn=<ms>        hoechste kuenstliche CDN-Verzoegerung, Default 3000
 *
 * Exit-Code 1 bei jedem Befund, 2 wenn die Messung selbst nicht laufen kann.
 */
import { browserUmgebung } from '../../_lib/browser.mjs';

let chromium, EXEC;
try { ({ chromium, executablePath: EXEC } = browserUmgebung()); }
catch (e) { console.error(e.message); process.exit(2); }

const args = process.argv.slice(2);
const opt = (name, def) => {
    const t = args.find(a => a.startsWith(`--${name}=`));
    return t ? t.slice(t.indexOf('=') + 1) : def;
};
const url = opt('url', 'http://localhost:8000/index.html');
const modi = opt('modus', 'vorher,nachher').split(',').map(s => s.trim()).filter(Boolean);
const laeufe = Number(opt('laeufe', 10));
const cdnMax = Number(opt('cdn', 3000));

// Im Browser ausgewertet: je Seite rohe TeX-Stellen und gelesene Nummern.
const inventur = () => {
    const out = {};
    for (const p of document.querySelectorAll('.chapter-page[data-page-id]')) {
        let roh = 0;
        const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walk.nextNode())) {
            if (n.parentElement?.closest('mjx-container, script, style')) continue;
            if (/\\\(|\\\[|\\begin\{/.test(n.nodeValue || '')) roh++;
        }
        const tags = [];
        for (const c of p.querySelectorAll('mjx-container')) {
            const t = (c.textContent || '').replace(/\s+/g, '');
            for (const m of t.matchAll(/\((\d+\.\d+\.\d+)\)/g)) tags.push(m[1]);
        }
        out[p.dataset.pageId] = { ts: p.dataset.typeset, roh, tags: tags.join(','),
                                  sichtbar: p.style.display !== 'none' };
    }
    return out;
};
// Warten, bis die Zahl der gesetzten Formeln sich nicht mehr aendert.
async function ruhe(page) {
    let vorher = -1;
    for (let i = 0; i < 60; i++) {
        const n = await page.evaluate(() => document.querySelectorAll('mjx-container').length);
        if (n === vorher) return;
        vorher = n;
        await page.waitForTimeout(700);
    }
}
const bereit = page => page.waitForFunction(
    () => !document.body.classList.contains('app-loading') && window.MathJax?.typesetPromise,
    null, { timeout: 40000 });

const browser = await chromium.launch({ executablePath: EXEC });

// ── Referenz ────────────────────────────────────────────────────────────────
let ref, ids;
{
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelectorAll('.chapter-page[data-page-id]').length > 0, null, { timeout: 30000 })
        .catch(() => { console.error('Keine Seiten gefunden -- laeuft der Server?'); process.exit(2); });
    await bereit(page);
    ids = await page.evaluate(() => [...document.querySelectorAll('.chapter-page[data-page-id]')].map(p => p.dataset.pageId));
    for (const id of ids) {
        await page.evaluate(i => { location.hash = '#' + i; }, id);
        await page.waitForTimeout(150);
    }
    await ruhe(page);
    ref = await page.evaluate(inventur);
    await page.close();
    const kaputt = Object.entries(ref).filter(([, x]) => x.roh || x.ts !== '1');
    if (kaputt.length) {
        console.error(`Referenz selbst unvollstaendig (${kaputt.length} Seiten roh/ungesetzt, z. B. ${kaputt[0][0]}) -- erst roher_tex.mjs klaeren.`);
        process.exit(2);
    }
    const nNum = Object.values(ref).reduce((s, x) => s + (x.tags ? x.tags.split(',').length : 0), 0);
    console.log(`Referenz: ${ids.length} Seiten, ${nNum} Gleichungsnummern, 0 roh`);
}

// ── Selbsttest: ein absichtlich verdorbener Zustand muss auffallen ─────────
{
    const falsch = { ...ref, [ids[0]]: { ...ref[ids[0]], sichtbar: true, roh: 1 } };
    if (!befundeAus(falsch, new Set()).length) {
        console.error('Selbsttest fehlgeschlagen -- die Auswertung erkennt nicht einmal eine praeparierte rohe Seite.');
        process.exit(2);
    }
}

function befundeAus(r) {
    const b = [];
    for (const [id, x] of Object.entries(r)) {
        if (x.sichtbar && x.roh) b.push(`${id}: SICHTBAR mit ${x.roh} rohen Stellen (data-typeset=${x.ts})`);
        else if (x.roh && x.ts === '1') b.push(`${id}: als gesetzt markiert, aber ${x.roh} rohe Stellen`);
        if (x.ts === '1' && !x.roh && x.tags !== ref[id].tags)
            b.push(`${id}: Nummern ${x.tags.slice(0, 50)} statt ${ref[id].tags.slice(0, 50)}`);
    }
    return b;
}

// ── Laeufe ──────────────────────────────────────────────────────────────────
const zufall = n => Math.floor(Math.random() * n);
let mitBefund = 0, gesamt = 0;
for (const modus of modi) {
    console.log(`\nModus "${modus}": blaettern ${modus === 'nachher' ? 'NACH' : 'WAEHREND'} dem Laden von MathJax`);
    for (let lauf = 1; lauf <= laeufe; lauf++) {
        gesamt++;
        const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
        const page = await ctx.newPage();
        const cdn = zufall(cdnMax + 1);
        await page.route(/cdn\.jsdelivr\.net/, async r => { await new Promise(f => setTimeout(f, cdn)); r.continue(); });
        const meldungen = [];
        page.on('pageerror', e => meldungen.push('pageerror: ' + e.message));
        page.on('console', m => {
            if (!['error', 'warning'].includes(m.type())) return;
            if ((m.location()?.url || '').endsWith('/favicon.ico')) return;
            meldungen.push(m.type() + ': ' + m.text().slice(0, 160));
        });
        const start = ids[zufall(ids.length)];
        await page.goto(url + '#' + start, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.querySelectorAll('.chapter-page[data-page-id]').length > 0, null, { timeout: 30000 });
        if (modus === 'nachher') await bereit(page);
        const folge = Array.from({ length: 40 }, () => ids[zufall(ids.length)]);
        await page.evaluate(async folge => {
            for (const id of folge) {
                location.hash = '#' + id;
                await new Promise(f => setTimeout(f, Math.random() * 60));
            }
        }, folge);
        await bereit(page);
        await ruhe(page);
        const r = await page.evaluate(inventur);
        const befunde = befundeAus(r);
        const durch = [...new Set([start, ...folge])].filter(id => r[id].ts !== '1').length;
        if (befunde.length || meldungen.length) mitBefund++;
        console.log(`  Lauf ${lauf}: CDN +${cdn} ms, ${new Set(folge).size} Seiten -> ` +
                    `${befunde.length} Befunde, ${meldungen.length} Meldungen` +
                    (durch ? ` (${durch} nur durchgeblaettert, noch ungesetzt -- gewollt)` : ''));
        for (const b of befunde.slice(0, 8)) console.log('     ' + b);
        for (const m of [...new Set(meldungen)].slice(0, 5)) console.log('     ' + m);
        await ctx.close();
    }
}
await browser.close();

console.log(`\n${gesamt} Laeufe, ${mitBefund} mit Befund`);
if (mitBefund) process.exit(1);
console.log('  ✓ keine');
