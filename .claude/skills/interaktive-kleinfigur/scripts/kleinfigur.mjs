#!/usr/bin/env node
/**
 * kleinfigur.mjs — Kleinfiguren im echten Browser pruefen und als statische
 * Abbildung exportieren (Skill interaktive-kleinfigur).
 *
 * Voraussetzung (wie die anderen Skill-Skripte):
 *   npm install --prefix /tmp playwright-core && npx --prefix /tmp playwright install chromium
 *   cd InteraktivesSkript_WIP && python3 -m http.server 8765 &
 *
 * PRUEFEN — eine Datei, die noch NICHT registriert ist (wird in die gerade
 * offene Seite eingehaengt; nichts im Repo wird veraendert):
 *   node kleinfigur.mjs --def=InteraktivesSkript_WIP/src/figures/klein/<name>.js
 * PRUEFEN — eine registrierte Figur an ihrer Stelle im Kapitel:
 *   node kleinfigur.mjs --fig=aspekt-klein-<name>
 *
 * Geprueft wird: Bau ohne Fehler, jeder Regler an min/max/Mitte, jeder Schalter
 * an/aus, bei zeit: Start, Lauf, Auto-Stopp bzw. Schleife, Reset; danach
 * Konsolenfehler, Beschriftungen ohne Formelsatz (Klartext-Rueckfall = MathJax-
 * Fehler), Elemente ausserhalb der viewBox.
 *
 * EXPORT (statische Fassung, Startzustand, Hellmodus, Normalpalette) — erzeugt
 * BILDDATEIEN; nach der Nutzerregel nur mit ausdruecklicher Freigabe:
 *   node kleinfigur.mjs --fig=… --export=<ziel-ohne-endung> [--set=key=wert,…] [--aus=schalter,…]
 *   -> <ziel>.svg  (eigenstaendig, Farben/Striche/Schrift eingebacken)
 *   -> <ziel>.pdf  (Vektor, fuer \includegraphics im Druckskript)
 *   -> <ziel>.png  (300 dpi, fuer die .nur-druck-Abbildung im WIP unter bilder/)
 * Der Export schneidet auf den gezeichneten Inhalt zu; --ganz behaelt die viewBox.
 * --screenshot=<pfad.png> fotografiert die ganze Figur (ebenfalls nur mit Freigabe).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { browserUmgebung } from '../../_lib/browser.mjs';

const args = Object.fromEntries(process.argv.slice(2).map(a => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true];
}));
const BASE = args.base || 'http://localhost:8765/';
if (!args.def && !args.fig) { console.error('--def=<datei> oder --fig=<id> angeben'); process.exit(2); }

const { chromium, executablePath } = browserUmgebung();
const browser = await chromium.launch({ executablePath });
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
const fehler = [];
page.on('pageerror', e => fehler.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') fehler.push('console: ' + m.text()); });

// --def: die Datei unter einer festen URL ausliefern, ohne sie ins WIP zu kopieren.
let defUrl = null;
if (args.def) {
    const abs = path.resolve(args.def);
    defUrl = BASE + '__kleinfigur_test.js';
    await page.route('**/__kleinfigur_test.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(abs, 'utf8') }));
}

await page.goto(BASE, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => { const b = document.getElementById('app_loading'); return !b || b.hidden; }, null, { timeout: 120000 });

let figId = args.fig;
if (defUrl) {
    figId = 'aspekt-klein-test';
    await page.evaluate(async ({ url, id }) => {
        const { baueKleinfigur } = await import('/src/figures/klein/basis.js');
        const def = (await import(url)).default;
        const page = [...document.querySelectorAll('.chapter-page')].find(p => p.offsetParent !== null);
        const fig = document.createElement('div');
        fig.className = 'aspekt-figur nur-bildschirm';
        fig.id = id; fig.dataset.motor = 'klein'; fig.dataset.aspekt = 'klein';
        fig.dataset.caption = 'Testlauf ' + (def.name || '');
        page.prepend(fig);
        baueKleinfigur(fig, def);
        // Die Seite ist schon gesetzt; die eingehaengte Testfigur nachsetzen
        // (an ihrer echten Stelle im Kapitel erledigt das der Seiten-Typeset).
        if (window.MathJax?.typesetPromise) await window.MathJax.typesetPromise([fig]);
    }, { url: defUrl, id: figId });
} else {
    const seite = await page.evaluate(id => document.getElementById(id)?.closest('.chapter-page')?.dataset.pageId, figId);
    if (!seite) { console.error(`Figur ${figId} nicht gefunden`); await browser.close(); process.exit(1); }
    await page.evaluate(s => { location.hash = '#' + s; }, seite);
}
await page.waitForTimeout(1200);

// ── Pruefung ──
const befund = await page.evaluate(async (id) => {
    const f = document.getElementById(id);
    const warte = ms => new Promise(r => setTimeout(r, ms));
    const out = { regler: 0, schalter: 0, zeit: false, ohneTex: 0, ausserhalb: [] };
    const fire = (el, ev) => el.dispatchEvent(new Event(ev));
    // Jedes Szenario (def.szenarien) einzeln durchspielen, darin die
    // sichtbaren Regler und Schalter; ohne Szenarien genau ein Durchgang.
    const szenarien = [...f.querySelectorAll('.kl-szenario')];
    out.szenarien = szenarien.length;
    for (const sz of szenarien.length ? szenarien : [null]) {
        if (sz) sz.click();
        for (const r of f.querySelectorAll('input[type=range][id*="_r_"]')) {
            if (r.closest('[hidden]')) continue;
            out.regler++;
            const alt = r.value;
            for (const v of [r.min, r.max, (Number(r.min) + Number(r.max)) / 2]) { r.value = v; fire(r, 'input'); }
            r.value = alt; fire(r, 'input');
        }
        for (const s of f.querySelectorAll('.vis-control-row input[type=checkbox]')) {
            if (s.closest('[hidden]')) continue;
            out.schalter++;
            s.checked = !s.checked; fire(s, 'change'); s.checked = !s.checked; fire(s, 'change');
        }
    }
    if (szenarien.length) szenarien[0].click();
    const startBtn = f.querySelector('.aspekt-btn[data-act="start"]');
    if (startBtn) {
        out.zeit = true;
        const t = f.querySelector('input[type=range][id$="_t"]');
        const dyn = f.querySelector('.kl-dyn');
        const vorher = dyn.innerHTML;
        startBtn.click(); await warte(700);
        // ohne Zeitregler (zeit.nurAnimation): laeuft, wenn sich die Szene aendert
        out.zeitLaeuft = t ? Number(t.value) > 0 : dyn.innerHTML !== vorher;
        f.querySelector('.aspekt-btn[data-act="stop"]').click();
        f.querySelector('.aspekt-btn[data-act="reset"]').click();
        out.zeitReset = t ? Number(t.value) === 0 : true;
    }
    const svg = f.querySelector('svg.aspekt-svg');
    const sr = svg.getBoundingClientRect();
    out.ohneTex = [...svg.querySelectorAll('.kl-label-g > text')].filter(t => t.textContent.trim() !== '').length;
    for (const e of svg.querySelectorAll('.kl-dyn *, .kl-statisch *')) {
        if (e.closest('svg') !== svg) continue;
        const b = e.getBoundingClientRect();
        if (!b.width && !b.height) continue;
        if (b.left < sr.left - 1 || b.right > sr.right + 1 || b.top < sr.top - 1 || b.bottom > sr.bottom + 1)
            out.ausserhalb.push(e.tagName + (e.getAttribute('class') ? '.' + e.getAttribute('class') : ''));
    }
    out.ausserhalb = [...new Set(out.ausserhalb)];
    return out;
}, figId);
console.log(JSON.stringify({ figur: figId, ...befund, fehler }, null, 1));

// ── Startzustand fuer Screenshot/Export herstellen ──
async function startzustand() {
    await page.evaluate(({ id, set, aus }) => {
        const f = document.getElementById(id);
        for (const [k, v] of Object.entries(set)) {
            const r = f.querySelector(`input[id$="_r_${k}"]`); if (r) { r.value = v; r.dispatchEvent(new Event('input')); }
        }
        for (const k of aus) {
            const s = f.querySelector(`input[id$="_s_${k}"]`); if (s && s.checked) { s.checked = false; s.dispatchEvent(new Event('change')); }
        }
    }, {
        id: figId,
        set: Object.fromEntries(String(args.set || '').split(',').filter(Boolean).map(kv => kv.split('='))),
        aus: String(args.aus || '').split(',').filter(Boolean),
    });
    await page.waitForTimeout(300);
}

if (args.screenshot) {
    await startzustand();
    await page.locator('#' + figId).screenshot({ path: args.screenshot });
    console.log('Screenshot:', args.screenshot);
}

if (args.export) {
    await startzustand();
    const ziel = path.resolve(args.export);
    fs.mkdirSync(path.dirname(ziel), { recursive: true });
    // Eigenstaendiges SVG: berechnete Stile je Element eingebacken (var(), Klassen
    // und Inline-Stile loesen sich so zu festen Werten auf), verborgene Teile raus.
    const svgText = await page.evaluate(({ id, ganz }) => {
        const svg = document.querySelector(`#${id} svg.aspekt-svg`);
        // Zuschnitt auf den gezeichneten Inhalt (+12 Rand): die viewBox der
        // interaktiven Figur hat Platz fuer alle Reglerstellungen, die statische
        // Abbildung braucht nur den Startzustand. --ganz behaelt die viewBox.
        const bb = svg.getBBox(), R = 12;
        const vbNeu = ganz ? null : [bb.x - R, bb.y - R, bb.width + 2 * R, bb.height + 2 * R];
        const klon = svg.cloneNode(true);
        const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap',
            'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-style', 'font-weight', 'text-anchor',
            'dominant-baseline', 'visibility', 'display'];
        const orig = [svg, ...svg.querySelectorAll('*')], kopie = [klon, ...klon.querySelectorAll('*')];
        orig.forEach((o, i) => {
            const k = kopie[i], cs = getComputedStyle(o);
            if (cs.display === 'none' || cs.visibility === 'hidden') { k.setAttribute('data-weg', '1'); return; }
            k.removeAttribute('class'); k.removeAttribute('style');
            for (const p of props) { const v = cs.getPropertyValue(p); if (v && v !== 'normal' && v !== 'auto') k.style.setProperty(p, v); }
        });
        klon.querySelectorAll('[data-weg]').forEach(e => e.remove());
        const b = svg.viewBox.baseVal, vb = vbNeu || [b.x, b.y, b.width, b.height];
        klon.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        klon.setAttribute('viewBox', vb.map(v => v.toFixed(1)).join(' '));
        klon.setAttribute('width', vb[2].toFixed(1)); klon.setAttribute('height', vb[3].toFixed(1));
        klon.removeAttribute('id');
        return '<?xml version="1.0" encoding="UTF-8"?>\n' + klon.outerHTML;
    }, { id: figId, ganz: !!args.ganz });
    fs.writeFileSync(ziel + '.svg', svgText);
    // PDF ueber Chromiums Druck: Seite genau so gross wie die Zeichnung -> Vektor-PDF.
    const vb = svgText.match(/<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/).slice(1).map(Number);
    const p2 = await browser.newPage();
    await p2.setContent(`<!doctype html><html><head><style>@page{size:${vb[0]}px ${vb[1]}px;margin:0}html,body{margin:0}</style></head><body>${svgText.replace(/^<\?xml[^>]*>/, '')}</body></html>`);
    await p2.pdf({ path: ziel + '.pdf', width: `${vb[0]}px`, height: `${vb[1]}px`, printBackground: true, pageRanges: '1' });
    await p2.close();
    // PNG aus dem PDF (300 dpi), wie die uebrigen Abbildungen (Skill v013-abbildungen).
    execFileSync('pdftocairo', ['-png', '-r', '300', '-singlefile', ziel + '.pdf', ziel]);
    console.log('Export:', ['svg', 'pdf', 'png'].map(e => `${ziel}.${e}`).join('  '));
}

await browser.close();
process.exit(fehler.length || befund.ohneTex ? 1 : 0);
