// notiz.js — eine Notiz zeigen und bearbeiten (BACKLOG P13-N3, Antwort N2).
//
// NT1/NT2: eine Notiz ist reiner Text; Formeln stehen zwischen $…$ (im
// Textfluss) oder $$…$$ (abgesetzt), \$ ist ein Dollarzeichen. Gesetzt wird
// mit MathJax.tex2svgPromise in einen losen Knoten — kein typesetPromise()
// auf das Dokument und keine Nummer, also bleiben die Gleichungsnummern des
// Skripts unberührt (wie die Formelzeilen im Notizbuch, notizbuch.js). Ohne
// MathJax oder bei einem Satzfehler bleibt der TeX zwischen den Dollars.
// Zeilenumbrüche bleiben (white-space: pre-wrap, notizbuch.css).
//
// TAGS (P13-N7, Entscheidung C): ein Wort mit # davor im Text (nicht in
// Formeln, nicht mitten im Wort wie „C#“) ist ein Tag, z. B. #nachfragen.
// Es erscheint als Marke; das Notizbuch listet alle Tags zum Filtern.
//
// Bearbeiten (Grundform von NB1, P13-N4 ergänzt Löschen mit Rückfrage und
// Ordnen): ein Textfeld an der Stelle der Notiz; gespeichert wird beim
// Verlassen des Felds, Esc und Strg/Cmd+Enter beenden. Leerer Text löscht
// die Notiz. Gespeichert wird über marker_speicher.js::setze_notiz (ein
// Rückgängig-Schritt). Das Modul kennt keine Ansicht: wer es nutzt
// (Notizbuch, später die Karten am Rand, N3b), gibt beim Öffnen an, was nach
// dem Speichern zu zeigen ist.

const tex_cache = new Map();   // "d|i\0tex" → gesetzter Knoten (Vorlage zum Klonen) oder null

// Setzt `tex` in `platz` (ersetzt dessen Inhalt), sobald MathJax bereit ist.
// Auch für die Inline-Formeln der Zitate im Notizbuch.
export function setze_tex(platz, tex, display) {
    const mj = window.MathJax;
    if (!(mj && mj.tex2svgPromise && mj.startup && mj.startup.promise)) return;
    const schluessel = (display ? "d" : "i") + "\0" + tex;
    const fertig = tex_cache.has(schluessel)
        ? Promise.resolve(tex_cache.get(schluessel))
        : mj.startup.promise.then(() => mj.tex2svgPromise(tex, { display: !!display }))
            .then(k => { const gut = k && !k.querySelector('[data-mml-node="merror"]') ? k : null; tex_cache.set(schluessel, gut); return gut; })
            .catch(() => { tex_cache.set(schluessel, null); return null; });
    fertig.then(k => {
        if (!k || !platz.isConnected) return;
        platz.textContent = "";
        platz.appendChild(k.cloneNode(true));
        platz.classList.add("nb_tex_gesetzt");
    });
}

// Zerlegt den Notiztext in Stücke { text } und { tex, display }.
export function zerlege(s) {
    const teile = [];
    let text = "", i = 0;
    while (i < s.length) {
        if (s[i] === "\\" && s[i + 1] === "$") { text += "$"; i += 2; continue; }
        if (s[i] === "$") {
            const display = s[i + 1] === "$";
            const auf = display ? 2 : 1;
            const zu = suche_ende(s, i + auf, display);
            if (zu > i + auf) {
                if (text) teile.push({ text });
                text = "";
                teile.push({ tex: s.slice(i + auf, zu), display });
                i = zu + auf;
                continue;
            }
        }
        text += s[i++];
    }
    if (text) teile.push({ text });
    // Eine abgesetzte Formel steht für sich: Leerraum davor und danach fällt
    // weg (sonst rückt die Folgezeile bei white-space: pre-wrap ein).
    teile.forEach((t, k) => {
        if (t.text === undefined) return;
        if (teile[k - 1] && teile[k - 1].display) t.text = t.text.replace(/^\s+/, "");
        if (teile[k + 1] && teile[k + 1].display) t.text = t.text.replace(/\s+$/, "");
    });
    return teile.filter(t => t.text !== "");
}

function suche_ende(s, ab, display) {
    for (let k = ab; k < s.length; k++) {
        if (s[k] === "\\") { k++; continue; }
        if (s[k] !== "$") continue;
        if (!display) return k;
        if (s[k + 1] === "$") return k;
    }
    return -1;
}

// Tag: # am Anfang oder nach Nicht-Wortzeichen, dann Buchstaben, Ziffern,
// _ oder - (nicht am Ende).
const TAG = /(^|[^\p{L}\p{N}_&\\])#([\p{L}\p{N}_]+(?:-[\p{L}\p{N}_]+)*)/gu;

// Alle Tags eines Notiztexts, klein geschrieben, ohne Doppelte.
export function tags_von(s) {
    const t = new Set();
    zerlege(s || "").forEach(st => {
        if (st.text === undefined) return;
        for (const m of st.text.matchAll(TAG)) t.add(m[2].toLowerCase());
    });
    return Array.from(t);
}

function text_mit_tags(el, s) {
    let a = 0;
    for (const m of s.matchAll(TAG)) {
        const b = m.index + m[1].length;
        if (b > a) el.append(s.slice(a, b));
        const t = document.createElement("span");
        t.className = "nb_tag";
        t.textContent = "#" + m[2];
        el.appendChild(t);
        a = b + 1 + m[2].length;
    }
    if (a < s.length) el.append(s.slice(a));
}

// Der Notiztext als Element (span mit Text, Tags und Formeln).
export function notiz_text_el(s) {
    const el = document.createElement("span");
    el.className = "nb_notiz_text";
    zerlege(s).forEach(t => {
        if (t.text !== undefined) { text_mit_tags(el, t.text); return; }
        const f = document.createElement("span");
        f.className = t.display ? "nb_tex nb_tex_display" : "nb_tex";
        f.textContent = t.display ? "$$" + t.tex + "$$" : "$" + t.tex + "$";
        el.appendChild(f);
        setze_tex(f, t.tex, t.display);
    });
    return el;
}

// ── Bearbeiten ──────────────────────────────────────────────────────────────
// Öffnet ein Textfeld in `platz` (ersetzt dessen Inhalt). `beim_ende(text,
// grund)` erhält den Text beim Verlassen; grund "esc" oder "fertig", wenn
// über die Tastatur beendet wurde (dann gehört der Fokus zurück an die
// Notiz), sonst "blur".
export function bearbeite(platz, text, beim_ende) {
    platz.textContent = "";
    const feld = document.createElement("textarea");
    feld.className = "nb_feld";
    feld.value = text || "";
    feld.rows = 2;
    feld.setAttribute("aria-label", "Notiz");
    feld.placeholder = "Notiz … Formeln zwischen $ und $, z. B. $\\omega = 2\\pi f$; Tags mit #, z. B. #nachfragen";
    const hinweis = document.createElement("span");
    hinweis.className = "nb_feld_hinweis";
    hinweis.textContent = "Gespeichert wird beim Verlassen des Felds · leer = Notiz löschen · Esc beendet";
    platz.append(feld, hinweis);
    const passe_an = () => { feld.style.height = "auto"; feld.style.height = feld.scrollHeight + 2 + "px"; };
    let grund = "blur", fertig = false;
    feld.addEventListener("input", passe_an);
    feld.addEventListener("keydown", e => {
        if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); grund = "esc"; feld.blur(); }
        else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); grund = "fertig"; feld.blur(); }
    });
    feld.addEventListener("blur", () => {
        if (fertig) return;
        fertig = true;
        beim_ende(feld.value, grund);
    });
    requestAnimationFrame(passe_an);
    feld.focus({ preventScroll: true });
    feld.setSelectionRange(feld.value.length, feld.value.length);
    return feld;
}
