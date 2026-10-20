// klein/basis.js — gemeinsame Basis der KLEINFIGUREN (Skill
// interaktive-kleinfigur).
//
// Eine Kleinfigur ist eine kleinere Abbildung des Skripts, als Animation oder
// Simulation umgebaut, die NUR im Skript lebt: kein eigener Motor, in der
// Regel auch keine Stand-alone-Sim. Gibt es eine veroeffentlichte Sim, deren
// Physik die Figur nutzt (Abb. 2.4 <- Lorentz-Sim), setzt main.js den
// Sim-Link ueber den Schluessel 'klein:<name>' in ASPEKT_SIM_URLS. Sie besteht
// aus EINER Datei klein/<name>.js, die eine Beschreibung (def) exportiert —
// Regler, Schalter, optional Zeitablauf, Legende, Analyse, Formeln und eine
// Zeichenfunktion. Alles uebrige (Skelett, Panels, Lupe, Bildunterschrift,
// Ablaufleiste, Pfeile, Formelsatz der Beschriftung) baut diese Basis.
//
// Warum keine Motor-Kopie wie bei den Aspekt-Figuren: ein Motor ist eine
// portierte Stand-alone-Sim (5 Dateien + Runtime + Stylesheet). Fuer eine
// kleine Abbildung waere das das Zehnfache an Code und Token je Figur; hier
// kostet eine Figur eine Datei und eine Registerzeile (klein/index.js).
//
// ZEICHNEN: retained ist nicht noetig — zeichne(z) wird bei jeder Aenderung
// (Regler, Schalter, Zeitschritt) mit geleerter Gruppe z.dyn aufgerufen. Fuer
// eine kleine Szene (einige Dutzend Elemente) ist das schnell genug; Formeln
// kommen aus dem Cache von setTexLabel (ein cloneNode je Label).
//
// FARBEN: ausschliesslich Tokens, die schon Hell-, Dunkel- und CVD-Zweige haben
// (--kb-*, --k11-kurve …), als Name ohne „--" uebergeben: farbe: 'kb-v'. Die
// Basis setzt sie als Inline-Stil var(--…), dadurch greifen Darkmode und
// Paletten ohne Zusatzregel. Eine NEUE Farbe braucht eigene Zweige
// (darkmode.css, aspekt_paletten.css, cvd_check.mjs) — s. Skill.
//
// STRICHSTAERKEN als Inline-Stil, nie als Attribut: styles.css setzt global
// line/polyline/circle { stroke-width: 1px } und schlaegt jedes
// Praesentationsattribut (Abb. 1.25, v1.60.1: haarfeine Pfeile). Pfeilspitzen
// sind gezeichnete Dreiecke, keine <marker> — dann gibt es keine Marker-IDs,
// die einen Instanz-Prefix brauchen, und die Spitze traegt die Farbe der Linie.

import { setTexLabel } from '../kreisbewegung/lib/tex-label.js';
import { fmt } from '../kreisbewegung/lib/format.js';
import { resetOnPlayAfterAutoStop } from '../playback.js';

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

const farbe = f => (f ? `var(--${f})` : 'var(--kb-text)');
const esc = s => String(s).replace(/"/g, '&quot;');

// ── Skelett-Bausteine (Klassen wie die Aspekt-Figuren -> gleiche Optik) ──────
function panelLinks(def, p) {
    const regler = (def.regler || []).map(r => `
    <div class="kl-regler" id="${p}rw_${r.key}">
    <div class="slider-label">${r.label}</div>
    <div class="slider-row">
      <input id="${p}r_${r.key}" type="range" min="${r.min}" max="${r.max}" step="${r.step}" value="${r.wert}">
      <span class="slider-val" id="${p}r_${r.key}_out"></span>
    </div></div>`).join('');
    // Szenarien: Umschalter oben im Panel (Optik der Tempo-Pills)
    const szenarien = (def.szenarien || []).length ? `
  <div class="panel-section">
    <div class="panel-label">Szenario</div>
    <div class="kl-szenarien">
      ${def.szenarien.map(sz => `<button type="button" class="kl-szenario" data-szenario="${sz.wert}">${sz.label}</button>`).join('')}
    </div>
  </div>` : '';
    // zeit.nurAnimation: dauernde Bewegung ohne Bedeutung als Zeitachse
    // (wandernde Ladungstraeger) -> kein Zeitregler, keine Tempo-Pills.
    const zeit = def.zeit && !def.zeit.nurAnimation ? `
  <div class="panel-section">
    <div class="panel-label">Ablauf</div>
    <div class="slider-label">Zeit \\(t\\)</div>
    <div class="slider-row">
      <input id="${p}t" type="range" min="0" max="${def.zeit.bis}" step="0.01" value="${def.zeit.start || 0}">
      <span class="slider-val" id="${p}t_out"></span>
    </div>
    <div class="speed-pills">
      ${[['1.0', '1×'], ['0.5', '½×'], ['0.25', '¼×']].map(([v, l], i) =>
        `<label class="speed-pill"><input type="radio" name="${p}speed" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}
    </div>
  </div>` : '';
    const schalter = (def.schalter || []).length ? `
  <div class="panel-section">
    <div class="panel-label">Darstellung</div>
    ${def.schalter.map(s => `
    <div class="vis-control-row" id="${p}rows_${s.key}">
      <input type="checkbox" id="${p}s_${s.key}"${s.an ? ' checked' : ''}>
      <span class="vis-control-label"${s.farbe ? ` style="color:${farbe(s.farbe)}"` : ''}>${s.label}</span>
    </div>`).join('')}
  </div>` : '';
    const legende = (def.legende || []).length ? `
  <div class="panel-section">
    <div class="panel-label">Legende</div>
    <div class="legend-grid">
      ${def.legende.map(l => `<div class="legend-swatch" style="background:${farbe(l.farbe)}"></div><div class="legend-label">${l.text}</div>`).join('')}
    </div>
  </div>` : '';
    return `
<div class="aspekt-panel aspekt-panel-left">
  ${szenarien}
  ${(def.regler || []).length ? `<div class="panel-section"><div class="panel-label">Parameter</div>${regler}
    ${def.hinweis ? `<div class="kl-hinweis">${def.hinweis}</div>` : ''}</div>` : ''}
  ${zeit}${schalter}${legende}
</div>`;
}

function panelRechts(def, p) {
    if (!(def.analyse || []).length && !def.formeln) return '';
    const werte = (def.analyse || []).length ? `
    <div class="panel-section">
      <div class="panel-label">Analyse</div>
      <div class="analysis-grid">
        ${def.analyse.map(a => `<div class="analysis-cell key">${a.label}</div><div class="analysis-cell val" id="${p}a_${a.key}"></div>`).join('')}
      </div>
    </div>` : '';
    const formeln = def.formeln ? `
    <div class="panel-section">
      <div class="panel-label">Physik</div>
      <div class="formula-box">${def.formeln}</div>
    </div>` : '';
    return `
<div class="aspekt-panel aspekt-panel-right">
  <button type="button" class="panel-header" data-action="toggle_analyse" aria-expanded="true" data-tip="Analyse ein-/ausklappen">
    <svg class="ph-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4 L8 8 L3 12"/><path d="M8 4 L13 8 L8 12"/></svg>
    <span class="ph-label">Analyse</span>
  </button>
  <div class="panel-body">${werte}${formeln}</div>
</div>`;
}

const RUNBAR = p => `
<div class="aspekt-runbar" role="group" aria-label="Ablaufsteuerung">
  <div class="aspekt-btn-row">
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="start" aria-label="Start: abspielen" data-tip="Abspielen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 L19 12 L8 19 Z" fill="currentColor"/></svg></button>
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="stop" aria-label="Pause: anhalten" data-tip="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="5.5" width="3.4" height="13" rx="1.5" fill="currentColor"/><rect x="13.1" y="5.5" width="3.4" height="13" rx="1.5" fill="currentColor"/></svg></button>
    <button type="button" class="aspekt-btn aspekt-btn-icon" data-act="reset" aria-label="Reset: auf Anfang zurücksetzen" data-tip="Auf Anfang zurücksetzen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.74 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z" fill="currentColor"/></svg></button>
  </div>
  <div class="kl-zeit" id="${p}zeit"></div>
</div>`;

// ── Zeichen-Helfer (z.el, z.pfeil, z.text) ───────────────────────────────────
function el(tag, attrs = {}, parent = null) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (v == null) continue;
        if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
        else e.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(e);
    return e;
}

// Linie mit gezeichneter Spitze; die Spitze sitzt genau auf (x2, y2). Ist der
// Pfeil kuerzer als seine Spitze, wird nur die (verkleinerte) Spitze gezeichnet.
function pfeil(parent, x1, y1, x2, y2, f, { breite = 3, gestrichelt = false, spitze } = {}) {
    const g = el('g', { class: 'kl-pfeil' }, parent);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 0.5) return g;
    const L = Math.min(spitze || Math.max(10, 3.2 * breite), len), W = 0.75 * L;
    const ux = dx / len, uy = dy / len;
    const bx = x2 - ux * L, by = y2 - uy * L;
    if (len > L) {
        el('line', {
            x1, y1, x2: bx, y2: by,
            style: { stroke: farbe(f), strokeWidth: String(breite), strokeDasharray: gestrichelt ? `${2.5 * breite} ${2 * breite}` : '', fill: 'none' },
        }, g);
    }
    el('polygon', {
        points: `${x2},${y2} ${bx - uy * W / 2},${by + ux * W / 2} ${bx + uy * W / 2},${by - ux * W / 2}`,
        style: { fill: farbe(f), stroke: 'none' },
    }, g);
    return g;
}

// Beschriftung als echter Formelsatz (setTexLabel, P28). Farbe und Groesse
// stehen auf einer umschliessenden <g>, nicht am <text>: setTexLabel spiegelt
// von seinem Anker nur ATTRIBUTE in die Formelgruppe, keinen Inline-Stil — so
// erbt die Formel beides (und auch nach einem spaeten MathJax-Start).
// Erst einhaengen, dann setzen — so platziert setTexLabel synchron.
function text(parent, x, y, tex, { farbe: f, anker = 'middle', basis = 'middle', groesse } = {}) {
    const g = el('g', {
        class: groesse ? 'kl-label-g' : 'kl-label-g kl-label',
        style: { fill: farbe(f), fontSize: groesse ? `calc(${groesse}px * var(--kb-text-scale) * var(--kb-fs))` : '' },
    }, parent);
    const t = el('text', { x, y, 'text-anchor': anker, 'dominant-baseline': basis }, g);
    setTexLabel(t, tex);
    return g;
}

// ── Factory ──────────────────────────────────────────────────────────────────
export function baueKleinfigur(fig, def) {
    if (fig.dataset.built) return;
    fig.dataset.built = '1';
    const p = `kl${uid++}_`;
    const [vx, vy, vw, vh] = def.viewBox;

    const wrap = document.createElement('div');
    fig.appendChild(wrap);
    wrap.innerHTML =
        `<div class="aspekt-body">${panelLinks(def, p)}` +
        `<div class="aspekt-main">${def.zeit ? RUNBAR(p) : ''}<div class="aspekt-main-content">` +
        `<div class="aspekt-scene"><svg id="${p}main_svg" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMid meet" class="aspekt-svg" role="img" aria-label="${esc(fig.dataset.title || def.name)}">` +
        `<g class="kl-statisch"></g><g class="kl-dyn"></g></svg></div></div></div>` +
        `${panelRechts(def, p)}</div>`;
    const svg = wrap.querySelector(`#${p}main_svg`);   // nicht 'svg': die Knopf-Symbole der Ablaufleiste stehen davor
    const statisch = svg.querySelector('.kl-statisch'), dyn = svg.querySelector('.kl-dyn');

    // Lupe: in die Ablaufleiste, sonst in die Szene (wie Abb. 1.3 bzw. 1.15).
    const lupe = document.createElement('button');
    lupe.type = 'button';
    lupe.className = 'aspekt-lupe';
    lupe.dataset.action = 'toggle_aspekt';
    lupe.setAttribute('aria-label', 'Figur vergrößern');
    lupe.dataset.tip = 'Figur vergrößern';
    lupe.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M21 21l-5.2-5.2"/></svg>';
    (wrap.querySelector('.aspekt-runbar') || wrap.querySelector('.aspekt-scene')).appendChild(lupe);

    if (fig.dataset.caption) {
        const cap = document.createElement('div');
        cap.className = 'aspekt-caption';
        cap.innerHTML = fig.dataset.caption;
        wrap.querySelector('.aspekt-body').appendChild(cap);
    }

    const q = id => document.getElementById(p + id);
    const regler = (def.regler || []).map(r => ({ ...r, input: q('r_' + r.key), out: q('r_' + r.key + '_out') }));
    const schalter = (def.schalter || []).map(s => ({ ...s, input: q('s_' + s.key), row: q('rows_' + s.key) }));
    const zeitRegler = def.zeit ? q('t') : null;
    let t = def.zeit ? (def.zeit.start || 0) : 0;
    let szenario = def.szenario || (def.szenarien && def.szenarien[0].wert) || null;
    const szKnoepfe = wrap.querySelectorAll('.kl-szenario');
    // Regler/Schalter mit nur: 'wert' (oder ['a','b']) zeigen sich nur im
    // passenden Szenario.
    const passt = e => !e.nur || [].concat(e.nur).includes(szenario);
    function szenarioZeigen() {
        szKnoepfe.forEach(b => b.classList.toggle('active', b.dataset.szenario === szenario));
        for (const r of regler) q('rw_' + r.key).hidden = !passt(r);
        for (const s of schalter) s.row.hidden = !passt(s);
    }

    // Der Kontext, den die Figur sieht.
    const z = {
        svg, statisch, dyn, fmt,
        w: {}, s: {}, t: 0, inLupe: false, szenario: null,
        el: (tag, attrs, parent = dyn) => el(tag, attrs, parent),
        pfeil: (x1, y1, x2, y2, f, opt, parent = dyn) => pfeil(parent, x1, y1, x2, y2, f, opt),
        text: (x, y, tex, opt, parent = dyn) => text(parent, x, y, tex, opt),
        wert: (key, s) => { const c = q('a_' + key); if (c) c.textContent = s; },
    };

    function zeichne() {
        for (const r of regler) {
            z.w[r.key] = parseFloat(r.input.value);
            r.out.textContent = `${fmt(z.w[r.key], r.stellen ?? 1)}${r.einheit ? ' ' + r.einheit : ''}`;
        }
        for (const s of schalter) z.s[s.key] = s.input.checked;
        z.t = t;
        z.szenario = szenario;
        z.inLupe = fig.classList.contains('aspekt-im-overlay');
        if (def.zeit && !def.zeit.nurAnimation) {
            zeitRegler.value = String(t);
            q('t_out').textContent = `${fmt(t, 2)} s`;
            q('zeit').innerHTML = `<i>t</i> = ${fmt(t, 2)} s`;
        }
        dyn.replaceChildren();
        def.zeichne(z);
    }

    // ── Ablauf (nur mit def.zeit) ──
    let laeuft = false, raf = null, letzt = 0, tempo = 1;
    // zeit.auto: laeuft von selbst, solange die Figur sichtbar ist (z. B.
    // wandernde Ladungstraeger) — nicht bei „Bewegung reduzieren" und nicht
    // mehr, nachdem jemand Pause gedrueckt hat.
    let angehalten = false;
    function bild(ts) {
        if (!laeuft) return;
        if (!letzt) letzt = ts;
        const dt = (ts - letzt) / 1000;
        letzt = ts;
        t += dt * tempo;
        if (t >= def.zeit.bis) {
            if (def.zeit.schleife) t %= def.zeit.bis;
            else { t = def.zeit.bis; stop(); }
        }
        zeichne();
        if (laeuft) raf = requestAnimationFrame(bild);
    }
    function start() {
        if (laeuft) return;
        if (!def.zeit.schleife) resetOnPlayAfterAutoStop(t, def.zeit.bis, () => { t = 0; });
        laeuft = true; letzt = 0;
        raf = requestAnimationFrame(bild);
    }
    function stop() {
        laeuft = false;
        if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
        raf = null;
    }

    // ── Verdrahtung ──
    // Ein Regler, der die Bewegung selbst aendert, setzt den Ablauf auf 0 und
    // haelt an (Fallstrick #20 der Aspekt-Figuren) — ausser def.zeit.weiter.
    for (const r of regler) r.input.addEventListener('input', () => {
        if (def.zeit && !def.zeit.weiter && !def.zeit.nurAnimation) { stop(); t = 0; }
        zeichne();
    });
    for (const s of schalter) {
        s.input.addEventListener('change', zeichne);
        s.row.addEventListener('click', e => {
            if (e.target !== s.input) { s.input.checked = !s.input.checked; s.input.dispatchEvent(new Event('change')); }
        });
    }
    szKnoepfe.forEach(b => b.addEventListener('click', () => {
        szenario = b.dataset.szenario;
        szenarioZeigen();
        zeichne();
    }));
    szenarioZeigen();
    if (def.zeit) {
        if (zeitRegler) zeitRegler.addEventListener('input', () => { stop(); t = parseFloat(zeitRegler.value); zeichne(); });
        wrap.querySelectorAll('.aspekt-btn[data-act]').forEach(b => b.addEventListener('click', () => {
            if (b.dataset.act === 'start') { angehalten = false; start(); }
            else if (b.dataset.act === 'stop') { angehalten = true; stop(); }
            else { stop(); t = 0; zeichne(); }
        }));
        const radios = wrap.querySelectorAll(`input[name="${p}speed"]`);
        const markiere = () => radios.forEach(r => r.closest('.speed-pill').classList.toggle('active', r.checked));
        radios.forEach(r => r.addEventListener('change', () => { tempo = parseFloat(r.value); markiere(); }));
        markiere();
    }

    if (def.aufbau) def.aufbau({ ...z, el: (tag, a, parent = statisch) => el(tag, a, parent),
        pfeil: (x1, y1, x2, y2, f, o, parent = statisch) => pfeil(parent, x1, y1, x2, y2, f, o),
        text: (x, y, tex, o, parent = statisch) => text(parent, x, y, tex, o) });
    zeichne();
    fig.addEventListener('aspekt-overlay-toggled', zeichne);

    if (def.zeit && def.zeit.auto && typeof IntersectionObserver === 'function') {
        const ruhig = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!ruhig) new IntersectionObserver(eintraege => {
            const sichtbar = eintraege.some(e => e.isIntersecting);
            if (sichtbar && !angehalten) start();
            else if (!sichtbar) stop();
        }, { threshold: 0.15 }).observe(fig);
    }
}
