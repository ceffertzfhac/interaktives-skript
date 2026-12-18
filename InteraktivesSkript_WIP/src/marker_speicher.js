// marker_speicher.js — Speicherung der Textmarker (BACKLOG P13-4).
//
// Ein localStorage-Schlüssel mit Versionsnummer (Antwort N7, NP1), im Gerät und
// Browser des Lesers (Antwort 5, S1). Format:
//   { v: 1,
//     lokal:  [{ id, farbe, seite, text, vor, nach, verwaist? }],
//     global: [{ id, farbe, text }],
//     formeln: [{ id, farbe, seite, tex, nr, zeile, etikett?, verweise?, verwaist? }],
//     notizen: [{ id, art: "markierung"|"frei", bezug?, zitat?, text, angelegt, geaendert }],
//     namen: { <farb-id>: "eigener Name" } }
// `formeln` (P13-3), `notizen` (P13-N3) und `namen` (P13-N7, Bedeutung der
// Farben; Zustand und Anzeige in marker.js) kamen ohne Versionssprung dazu:
// ein Stand ohne den Schlüssel liest sich als leere Liste.
//
// NOTIZEN (P13-N3, Antwort N2/NK1) liegen im selben Stand, damit Rückgängig,
// Sicherung und Import sie ohne eigenen Weg mitnehmen (NP1). Eine Notiz an
// einer Markierung trägt deren Id (`bezug`) und eine Momentaufnahme des
// Zitats (`zitat`: art, farbe, text, seite, zeile?, vor?). Verschwindet die
// Markierung, bleibt die Notiz stehen (NK1) — mit dem Zitat als Inhalt. Wird
// eine Markierung übermalt (neue Farbe = neue Id), hängt umhaenge() die
// Notiz an die Nachfolgerin mit demselben Wortlaut an derselben Stelle; so
// folgt der Eintrag der Farbe. Eine Notizänderung ist ein Rückgängig-Schritt,
// stellt aber keine Markierung neu her (neue_notizen).
//
// LOKALE Markierungen werden über ihren Wortlaut wiedergefunden, nicht über
// DOM-Pfade: `text` ist der markierte Text, `vor`/`nach` je bis zu 32 Zeichen
// davor und danach, alles in der „Lesefassung“ einer Seite (lesefassung()):
// nur markierbarer Text, Leerraum zusammengezogen, jede Inline-Formel als ein
// Platzhalterzeichen. So überlebt eine Markierung Änderungen an Markup,
// Einrückung und an anderen Stellen der Seite. Findet sich der Text nach
// einer Skript-Aktualisierung nicht mehr, bleibt der Eintrag als `verwaist`
// gespeichert (Antwort 5, V2) und erscheint wieder, wenn der Text zurückkehrt.
// Die Liste der verwaisten zeigt später der Einstellungs-Abschnitt (P13-9).
//
// Wiederhergestellt wird je Seite beim Signal "seitegesetzt" (core.js), also
// erst, wenn MathJax die Seite gesetzt hat — erst lokale Markierungen in der
// Reihenfolge ihres Entstehens (Übermalen bleibt so erhalten), dann die
// globalen Regeln, die markierten Text auslassen.
//
// Gespeichert wird nach jeder Änderung ("markerchange", gebündelt). Seiten,
// die in dieser Sitzung noch nicht gesetzt wurden, stehen nicht im DOM — ihre
// Einträge werden unverändert aus dem Speicher übernommen.
//
// FORMELZEILEN findet marker_formel.js wieder (Quelltext + wievielte Formel
// mit diesem Quelltext auf der Seite + Zeile); ihre Verweise (F2) werden auf
// jeder gesetzten Seite gefärbt, auch wenn die Formel selbst auf einer noch
// nicht besuchten Seite steht.
//
// RÜCKGÄNGIG (L5, P13-5) lebt ebenfalls hier, weil es denselben Stand
// braucht: nach jeder Änderung wird der Stand davor auf einen Verlauf gelegt
// (höchstens VERLAUF_MAX); Rückgängig nimmt den obersten, entfernt alle
// Markierungen aus dem DOM und stellt jede gesetzte Seite daraus neu her —
// derselbe Weg wie nach dem Neuladen, also kein zweiter Färbe-Code. Knopf in
// der Markierleiste und Strg/Cmd+Z (außer in Eingabefeldern). Der Verlauf
// gilt nur für die Sitzung.
//
// Für den Einstellungs-Abschnitt (P13-9, Bedienung in marker_einstellungen.js):
// Alle löschen, Export/Import als JSON-Datei (S2) und Entfernen einzelner
// verwaister Einträge. Alles läuft als neuer Stand über den Verlauf, ist also
// rückgängig zu machen. Import FÜHRT ZUSAMMEN (gleiche Id: die Datei gewinnt),
// statt zu ersetzen: eine Sicherung einzuspielen soll nie still Markierungen
// kosten, die seitdem dazukamen. Jede Änderung des Stands meldet das Event
// "markerstand" auf document.
//
// Noch nicht hier: Platzwarnung und Erinnerung (NP3/NP4, P13-N5).
//
// DRUCK-TAB (P13-7): dort wird nichts gespeichert und kein Verlauf geführt.
// Ist „Mit Markierungen“ an (marker.js), stellt er die Markierungen nur im
// Druckklon #print_container her, sobald MathJax dort alles gesetzt hat
// (Event "allesgesetzt", core.js::reload_mathjax). Der Klon trägt dieselben
// Seiten-Ids wie das versteckte Original, daher strikt auf den Klon begrenzt.
// MathJax läuft im Druck-Tab mehr als einmal und ersetzt dabei die Formeln:
// bei jedem Signal wird alles entfernt und neu hergestellt.

import { inline_formel, markierbar, wickle, globale_regeln, setze_regeln, wende_regeln_an, entferne_alle } from './marker_wort.js';
import { formel_eintraege, stelle_formeln_her, stelle_verweise_her, entferne_alle_formeln } from './marker_formel.js';
import { druck_mit_markierungen, FARBEN, farbname, eigener_farbname, setze_farbnamen, NAME_MAX } from './marker.js';

const SPEICHER_KEY = "skript_markierungen";
const VERSION = 1;
const KONTEXT = 32;
const FORMEL = "￼";   // Platzhalter einer Inline-Formel in der Lesefassung

let lokal = [];                    // alle lokalen Einträge (auch nicht geladener Seiten)
let formeln = [];                  // alle Formelzeilen (ebenso)
let notizen = [];                  // Notizen (P13-N3), s. Kopf
const fertig = new Set();          // Seiten-Ids, die in dieser Sitzung wiederhergestellt sind
let zeitgeber = null;
const VERLAUF_MAX = 50;
const verlauf = [];                // Stände VOR den letzten Änderungen (Rückgängig)
let letzter = null;                // Stand nach der letzten Änderung

// ── Lesefassung einer Seite ─────────────────────────────────────────────────
// text: die Zeichenkette; karte[i]: woher Zeichen i stammt
// ({ knoten, offset } oder { formel }).
function lesefassung(seite) {
    let text = "";
    const karte = [];
    let leer = true;
    (function sammle(n) {
        if (n.nodeType === 3) {
            if (inline_formel(n) || !markierbar(n)) return;
            const d = n.data;
            for (let i = 0; i < d.length; i++) {
                if (/\s/.test(d[i])) {
                    if (leer) continue;
                    text += " "; leer = true;
                } else { text += d[i]; leer = false; }
                karte.push({ knoten: n, offset: i });
            }
            return;
        }
        if (n.nodeType !== 1) return;
        if (n.tagName === "MJX-CONTAINER") {
            if (n.getAttribute("display") !== "true" && markierbar(n)) {
                text += FORMEL; leer = false;
                karte.push({ formel: n });
            }
            return;
        }
        for (let k = n.firstChild; k; k = k.nextSibling) sammle(k);
    })(seite);
    return { text, karte };
}

function mark_von(eintrag) {
    const n = eintrag.formel || eintrag.knoten;
    return n.parentElement && n.parentElement.closest("mark.marker");
}

// ── DOM → Einträge ──────────────────────────────────────────────────────────
function eintraege_der_seite(seite) {
    const { text, karte } = lesefassung(seite);
    const spannen = new Map();   // mid → { a, b, farbe }
    karte.forEach((e, i) => {
        const m = mark_von(e);
        if (!m || m.dataset.art !== "lokal") return;
        const s = spannen.get(m.dataset.mid);
        if (s) s.b = i + 1;
        else spannen.set(m.dataset.mid, { a: i, b: i + 1, farbe: m.dataset.farbe });
    });
    const liste = [];
    spannen.forEach((s, id) => {
        liste.push({
            id, farbe: s.farbe, seite: seite.dataset.pageId,
            text: text.slice(s.a, s.b).trim(),
            vor: text.slice(Math.max(0, s.a - KONTEXT), s.a),
            nach: text.slice(s.b, s.b + KONTEXT),
        });
    });
    return liste;
}

// Reihenfolge des Entstehens: die Id beginnt mit der Zeit (marker_wort.js::neue_id).
function nach_alter(a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }

// Liest die Einträge der in dieser Sitzung hergestellten Seiten aus dem DOM
// und übernimmt die übrigen unverändert. Mit `ids` nur diese Seiten (P13-8d:
// eine Markierung ändert eine Seite; alle neu zu lesen kostete mit jeder
// besuchten Seite mehr — 114 ms bei CPU ×4 nach zehn Seiten).
function erfasse(ids) {
    const neu_lesen = id => fertig.has(id) && (!ids || ids.has(id));
    const behalte = e => !neu_lesen(e.seite) || e.verwaist;
    const neu = lokal.filter(behalte);
    const neuF = formeln.filter(behalte);
    document.querySelectorAll('#paper .chapter-page[data-typeset="1"]').forEach(seite => {
        if (!neu_lesen(seite.dataset.pageId)) return;
        neu.push(...eintraege_der_seite(seite));
        neuF.push(...formel_eintraege(seite));
    });
    lokal = neu.sort(nach_alter);
    formeln = neuF.sort(nach_alter);
    haenge_um();
}

// NK1: Notizen, deren Markierung fehlt, an eine Nachfolgerin hängen — gleicher
// Wortlaut (bzw. Formelzeile) an derselben Stelle, bei mehreren die mit dem
// gleichen Text davor. Ohne Nachfolgerin bleibt `bezug` stehen: kommt die
// Markierung über Rückgängig zurück, gehört die Notiz wieder zu ihr.
function haenge_um() {
    const global = globale_regeln();
    const ids = new Set([...lokal, ...formeln, ...global].map(e => e.id));
    notizen.forEach(n => {
        if (n.art !== "markierung" || ids.has(n.bezug) || !n.zitat) return;
        const z = n.zitat;
        let neu = null;
        if (z.art === "wort") {
            const k = lokal.filter(e => e.seite === z.seite && e.text === z.text);
            neu = k.find(e => e.vor === z.vor) || k[0];
        } else if (z.art === "formel") {
            neu = formeln.find(e => e.seite === z.seite && e.tex === z.text && e.zeile === z.zeile);
        } else if (z.art === "global") {
            neu = global.find(g => g.text.toLowerCase() === z.text.toLowerCase());
        }
        if (neu && !notizen.some(m => m.bezug === neu.id)) { n.bezug = neu.id; z.farbe = neu.farbe; }
    });
}

function namen_jetzt() {
    const n = {};
    FARBEN.forEach(f => { const e = eigener_farbname(f.id); if (e) n[f.id] = e; });
    return n;
}

function kopie() {
    return JSON.parse(JSON.stringify({ lokal, global: globale_regeln(), formeln, notizen, namen: namen_jetzt() }));
}

function speichere() {
    zeitgeber = null;
    nachziehen_sofort();
    if (zeitgeber) { clearTimeout(zeitgeber); zeitgeber = null; }   // nachziehen plante neu
    const daten = { v: VERSION, lokal, global: globale_regeln(), formeln, notizen, namen: namen_jetzt() };
    try { localStorage.setItem(SPEICHER_KEY, JSON.stringify(daten)); }
    catch (err) { console.warn("[marker] Speichern fehlgeschlagen:", err); }
}

function plane_speichern() {
    if (zeitgeber) clearTimeout(zeitgeber);
    zeitgeber = setTimeout(speichere, 300);
}

// detail.quelle "stand": der ganze Stand wurde ersetzt (Rückgängig, Import,
// Löschen) — wer eine Ansicht daraus gebaut hat, baut sie neu (Notizbuch).
function melde_stand(quelle) { document.dispatchEvent(new CustomEvent("markerstand", { detail: { quelle: quelle || "" } })); }

function merke_vorher() {
    verlauf.push(letzter || kopie());
    if (verlauf.length > VERLAUF_MAX) verlauf.shift();
}

// P13-8d: die Farbe soll sofort stehen. Darum läuft nach einer Änderung im
// selben Takt nur das Billige (Stand davor auf den Verlauf — der liegt schon
// fertig in `letzter`); Einlesen, Kopie, Speichern folgen erst NACH dem
// nächsten Zeichnen und nur für die gemeldeten Seiten (detail.seiten von
// marker_wort.js/marker_formel.js). Wer den Stand braucht (Speichern,
// Rückgängig, Export, Löschen …), zieht vorher nach (nachziehen_sofort).
let offen = null;                  // Seiten-Ids mit ungelesener Änderung, null = keine

function bei_aenderung(e) {
    // Eine noch offene frühere Änderung hat das Signal "markervorher"
    // (marker_wort.js::vorher) schon eingelesen, BEVOR diese ins DOM kam.
    // Fehlte das Signal, verschmelzen beide zu EINEM Rückgängig-Schritt —
    // lieber einen Schritt zu grob als einen falschen „Stand davor“.
    const ids = e && e.detail && e.detail.seiten;
    const neu = ids && ids.length ? ids : ["*"];
    if (offen) { neu.forEach(id => offen.add(id)); return; }
    merke_vorher();
    offen = new Set(neu);
    zeige_verlauf();
    requestAnimationFrame(() => setTimeout(nachziehen_sofort, 0));
}

function nachziehen_sofort() {
    if (!offen) return;
    const ids = offen.has("*") ? null : offen;
    offen = null;
    erfasse(ids);
    letzter = kopie();
    zeige_verlauf();
    plane_speichern();
    melde_stand();
}

// Entfernt alle Markierungen aus dem DOM und stellt jede gesetzte Seite aus
// den Listen neu her — derselbe Weg wie nach dem Neuladen.
function stelle_alles_neu_her() {
    const paper = document.getElementById("paper");
    if (paper) { entferne_alle(paper); entferne_alle_formeln(paper); }
    fertig.clear();
    document.querySelectorAll('#paper .chapter-page[data-typeset="1"]').forEach(stelle_her);
}

function setze_stand(st) {
    lokal = st.lokal;
    formeln = st.formeln;
    notizen = st.notizen || [];
    setze_farbnamen(st.namen || {});
    setze_regeln(st.global);
    stelle_alles_neu_her();
    letzter = kopie();
    zeige_verlauf();
    plane_speichern();
    melde_stand("stand");
}

// Neuer Stand mit Verlaufseintrag (Löschen, Import, Entfernen).
function neuer_stand(st) {
    nachziehen_sofort();
    merke_vorher();
    setze_stand(st);
}

function zeige_verlauf() {
    document.querySelectorAll('[data-action="marker_rueckgaengig"]').forEach(b => { b.disabled = !verlauf.length; });
}

// Letzte Markierung bzw. Löschung zurücknehmen (L5).
export function rueckgaengig() {
    nachziehen_sofort();
    if (!verlauf.length) return;
    setze_stand(verlauf.pop());
}

// ── Einstellungs-Abschnitt (P13-9) ──────────────────────────────────────────
export function anzahl_markierungen() {
    nachziehen_sofort();
    return lokal.length + formeln.length + globale_regeln().length;
}

// Notizen bleiben: an Markierungen mit ihrem Zitat (NK1), freie ohnehin.
export function alle_loeschen() {
    nachziehen_sofort();
    const st = kopie();
    neuer_stand({ lokal: [], global: [], formeln: [], notizen: st.notizen, namen: st.namen });
}

export function entferne_markierung(id) {
    nachziehen_sofort();
    const st = kopie();
    st.lokal = st.lokal.filter(e => e.id !== id);
    st.formeln = st.formeln.filter(e => e.id !== id);
    st.global = st.global.filter(e => e.id !== id);
    neuer_stand(st);
}

// Inhalt der Exportdatei: derselbe Aufbau wie im Speicher, plus Zeitstempel.
export function export_daten() {
    nachziehen_sofort();
    return { v: VERSION, exportiert: new Date().toISOString(), ...kopie() };
}

const FARB_IDS = FARBEN.map(f => f.id);
function gueltig(e) { return e && typeof e.id === "string" && FARB_IDS.includes(e.farbe); }

// Führt eine Exportdatei mit dem aktuellen Stand zusammen. Liefert die Zahl
// der übernommenen Einträge; wirft bei einer unlesbaren Datei.
export function importiere(text) {
    const d = JSON.parse(text);
    if (!d || d.v !== VERSION) throw new Error("unbekannte Version " + (d && d.v));
    const neu = {
        lokal: (Array.isArray(d.lokal) ? d.lokal : []).filter(e => gueltig(e) && typeof e.text === "string" && typeof e.seite === "string"),
        global: (Array.isArray(d.global) ? d.global : []).filter(e => gueltig(e) && typeof e.text === "string"),
        formeln: (Array.isArray(d.formeln) ? d.formeln : []).filter(e => gueltig(e) && typeof e.tex === "string" && typeof e.seite === "string"),
        notizen: (Array.isArray(d.notizen) ? d.notizen : []).filter(notiz_gueltig),
        namen: d.namen && typeof d.namen === "object" ? d.namen : {},
    };
    nachziehen_sofort();
    const st = kopie();
    const mische = (alt, dazu) => {
        const m = new Map(alt.map(e => [e.id, e]));
        dazu.forEach(e => m.set(e.id, e));
        return Array.from(m.values()).sort(nach_alter);
    };
    st.lokal = mische(st.lokal, neu.lokal);
    st.formeln = mische(st.formeln, neu.formeln);
    st.notizen = mische(st.notizen, neu.notizen);
    st.namen = { ...st.namen, ...neu.namen };      // Namen aus der Datei gewinnen
    // global: gleicher Text in anderer Id ersetzt die alte Regel (wie beim Markieren)
    const texte = new Set(neu.global.map(g => g.text.toLowerCase()));
    st.global = mische(st.global.filter(g => !texte.has(g.text.toLowerCase())), neu.global);
    neuer_stand(st);
    return neu.lokal.length + neu.global.length + neu.formeln.length + neu.notizen.length;
}

// ── Notizen (P13-N3) ────────────────────────────────────────────────────────
const NOTIZ_ARTEN = ["markierung", "frei"];
function notiz_gueltig(n) {
    return n && typeof n.id === "string" && typeof n.text === "string" && NOTIZ_ARTEN.includes(n.art)
        && (n.art !== "markierung" || typeof n.bezug === "string");
}

export function alle_notizen() {
    nachziehen_sofort();
    return JSON.parse(JSON.stringify(notizen));
}

let notiz_zaehler = 0;
export function neue_notiz_id() { return "n" + Date.now().toString(36) + (notiz_zaehler++).toString(36); }

// Legt an, ändert oder löscht (leerer Text) eine Notiz — ein Rückgängig-
// Schritt, ohne die Markierungen neu herzustellen. `n` = { id, art, bezug?,
// zitat?, text }. Liefert true, wenn sich etwas geändert hat.
export function setze_notiz(n) {
    nachziehen_sofort();
    const text = (n.text || "").replace(/\s+$/, "");
    const alt = notizen.find(m => m.id === n.id);
    if (alt ? alt.text === text : !text) return false;
    kleine_aenderung(() => {
        const jetzt = new Date().toISOString();
        if (!text) notizen = notizen.filter(m => m.id !== n.id);
        else if (alt) { alt.text = text; alt.geaendert = jetzt; if (n.zitat) alt.zitat = n.zitat; }
        else {
            const neu = { id: n.id, art: n.art, text, angelegt: jetzt, geaendert: jetzt };
            if (n.art === "markierung") { neu.bezug = n.bezug; neu.zitat = n.zitat; }
            notizen.push(neu);
        }
    }, "notiz");
    return true;
}

// Eine Änderung ohne Markierungs-DOM (Notiz, Farbname): ein Rückgängig-
// Schritt, aber kein Neuherstellen der Seiten.
function kleine_aenderung(fn, quelle) {
    merke_vorher();
    fn();
    letzter = kopie();
    zeige_verlauf();
    plane_speichern();
    melde_stand(quelle);
}

// P13-N7: eigener Name einer Farbe; leer = wieder der Farbname.
export function setze_farbname(id, name) {
    nachziehen_sofort();
    const n = String(name || "").trim().slice(0, NAME_MAX);
    if (!FARBEN.some(f => f.id === id) || n === eigener_farbname(id)) return false;
    kleine_aenderung(() => setze_farbnamen({ ...namen_jetzt(), [id]: n }), "namen");
    return true;
}
export { farbname };

function bei_taste(e) {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || (e.key || "").toLowerCase() !== "z") return;
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    if (!verlauf.length) return;
    e.preventDefault();
    rueckgaengig();
}

// ── Einträge → DOM ──────────────────────────────────────────────────────────
// Länge der gemeinsamen Endung bzw. des gemeinsamen Anfangs zweier Texte.
function gleiche_endung(a, b) { let n = 0; while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++; return n; }
function gleicher_anfang(a, b) { let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++; return n; }

// Stelle des Eintrags in der Lesefassung: unter allen Vorkommen des Textes das
// mit dem besten Kontext; -1, wenn der Text nicht (mehr) vorkommt.
function finde(text, e) {
    if (!e.text) return -1;
    let beste = -1, wert = -1;
    for (let i = text.indexOf(e.text); i >= 0; i = text.indexOf(e.text, i + 1)) {
        const w = gleiche_endung(text.slice(Math.max(0, i - KONTEXT), i), e.vor)
                + gleicher_anfang(text.slice(i + e.text.length, i + e.text.length + KONTEXT), e.nach);
        if (w > wert) { wert = w; beste = i; }
    }
    return beste;
}

function stelle_her(seite) {
    const id = seite.dataset.pageId;
    if (!id || fertig.has(id)) return;
    fertig.add(id);
    const eigene = lokal.filter(e => e.seite === id).sort(nach_alter);
    if (eigene.length) {
        // Erst alle Stellen suchen, dann färben: das Färben teilt Textknoten
        // und machte die Karte für die übrigen Einträge ungültig.
        const { text, karte } = lesefassung(seite);
        const bereiche = eigene.map(e => {
            const a = finde(text, e);
            if (a < 0) { e.verwaist = true; return null; }
            delete e.verwaist;
            const r = document.createRange();
            const s = karte[a], z = karte[a + e.text.length - 1];
            if (s.formel) r.setStartBefore(s.formel); else r.setStart(s.knoten, s.offset);
            if (z.formel) r.setEndAfter(z.formel); else r.setEnd(z.knoten, z.offset + 1);
            return { e, r };
        });
        // Färben verschiebt Textknoten in <mark>-Elemente; ein Range-Rand, der
        // IN einem verschobenen Textknoten liegt, fiele dabei auf dessen alten
        // Elternknoten zurück. Rückwärts färben hielte das aus, zerstörte aber
        // die Übermal-Reihenfolge. Daher erst alle Ränder auf Knotengrenzen
        // legen (fixiere), dann in der Reihenfolge des Entstehens färben.
        bereiche.forEach(x => { if (x) x.r = fixiere(x.r); });
        bereiche.forEach(x => { if (x) wickle(x.r, x.e.farbe, x.e.id, "lokal"); });
    }
    wende_regeln_an(seite);
    stelle_formeln_her(seite, formeln.filter(e => e.seite === id));
    stelle_verweise_her(seite, formeln);
    melde_stand();   // verwaist-Marken können sich geändert haben
}

// Teilt die Textknoten an den Rändern eines Bereichs, sodass Start und Ende
// auf Knotengrenzen liegen; spätere Teilungen anderer Bereiche verschieben
// ihn dann nicht mehr.
function fixiere(r) {
    let { startContainer: s, startOffset: so, endContainer: z, endOffset: zo } = r;
    if (z.nodeType === 3 && zo < z.data.length) z.splitText(zo);
    if (s.nodeType === 3 && so > 0) {
        const rest = s.splitText(so);
        if (z === s) { z = rest; zo = zo - so; }
        s = rest; so = 0;
    }
    const neu = document.createRange();
    if (s.nodeType === 3) neu.setStartBefore(s); else neu.setStart(s, so);
    if (z.nodeType === 3) neu.setEndAfter(z); else neu.setEnd(z, zo);
    return neu;
}

function stelle_druck_her() {
    const pc = document.getElementById("print_container");
    if (!pc) return;
    entferne_alle(pc);
    entferne_alle_formeln(pc);
    fertig.clear();
    pc.querySelectorAll(".chapter-page").forEach(stelle_her);
}

// ── Start ───────────────────────────────────────────────────────────────────
function lade() {
    let roh = null;
    try { roh = localStorage.getItem(SPEICHER_KEY); } catch (_) { return; }
    if (!roh) return;
    try {
        const d = JSON.parse(roh);
        if (!d || d.v !== VERSION) throw new Error("Version " + (d && d.v));
        lokal = Array.isArray(d.lokal) ? d.lokal : [];
        setze_regeln(Array.isArray(d.global) ? d.global : []);
        formeln = Array.isArray(d.formeln) ? d.formeln : [];
        notizen = Array.isArray(d.notizen) ? d.notizen.filter(notiz_gueltig) : [];
        setze_farbnamen(d.namen && typeof d.namen === "object" ? d.namen : {});
    } catch (err) {
        // Nichts überschreiben, was sich nicht lesen ließ: zur Seite legen,
        // damit es von Hand (oder von einer späteren Version) zu retten ist.
        console.warn("[marker] Gespeicherte Markierungen unlesbar, zur Seite gelegt:", err);
        try { localStorage.setItem(SPEICHER_KEY + "_unlesbar", roh); } catch (_) {}
        lokal = [];
        formeln = [];
        notizen = [];
    }
}

export function init_marker_speicher() {
    // Der Druck-Tab speichert nie: er ist ein Klon des Skripts, kein
    // Lesevorgang. Er stellt nur her (s. Kopf, P13-7).
    if (new URLSearchParams(location.search).get("print") === "true") {
        if (!druck_mit_markierungen()) return;
        lade();
        document.addEventListener("allesgesetzt", stelle_druck_her);
        return;
    }
    lade();
    document.addEventListener("seitegesetzt", e => stelle_her(e.detail.el));
    document.addEventListener("markerchange", bei_aenderung);
    document.addEventListener("markervorher", nachziehen_sofort);
    document.addEventListener("keydown", bei_taste);
    letzter = kopie();
    // Ungespeicherte Änderung beim Verlassen nicht verlieren.
    window.addEventListener("pagehide", () => { if (zeitgeber || offen) { clearTimeout(zeitgeber); speichere(); } });
}

// Für P13-9 (Liste im Einstellungs-Abschnitt): die verwaisten Einträge.
// Geprüft wird eine Markierung erst, wenn ihre Seite gesetzt wird.
export function verwaiste_markierungen() {
    return [...lokal, ...formeln].filter(e => e.verwaist).map(e => ({ ...e }));
}
