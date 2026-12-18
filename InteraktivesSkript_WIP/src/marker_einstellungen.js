// marker_einstellungen.js — Einstellungs-Abschnitt „Markieren“ (BACKLOG P13-9).
//
// Bedienung im Zahnrad-Popover #settings; die Daten bleiben in
// marker_speicher.js. Hier:
//   - Exportieren/Importieren als JSON-Datei (Antwort 5, S2),
//   - „Alle Markierungen löschen …“ mit Rückfrage IM Popover (Antwort 4, L4;
//     kein Browser-Dialog — der blockierte die Seite),
//   - Liste der verwaisten Markierungen (Antwort 5, V2) mit Wortlaut, Seite
//     und „Entfernen“,
//   - „Bedeutung der Farben“ (P13-N7): je Farbe ein Textfeld für einen
//     eigenen Namen, gespeichert beim Verlassen des Felds bzw. mit Enter
//     (marker_speicher.js::setze_farbname, ein Rückgängig-Schritt).
// Reichweite und Farbleiste bei Auswahl stehen in marker.js.
// Alles über data-action="marker_einstellung" + data-arg (main.js).

import { ge } from './core.js';
import { getPages } from './pages.js';
import { anzahl_markierungen, alle_loeschen, export_daten, importiere,
         verwaiste_markierungen, entferne_markierung, setze_farbname } from './marker_speicher.js';
import { FARBEN, eigener_farbname, NAME_MAX } from './marker.js';

// ── Bedeutung der Farben (P13-N7) ───────────────────────────────────────────
function baue_namen() {
    const box = ge("marker_namen");
    if (!box || box.childElementCount) return;
    FARBEN.forEach(f => {
        const z = document.createElement("label");
        z.className = "marker_name_zeile";
        const s = document.createElement("span");
        s.className = "marker_farbe marker_name_farbe";
        s.dataset.arg = f.id;
        s.setAttribute("aria-hidden", "true");
        s.textContent = f.kurz;
        const i = document.createElement("input");
        i.type = "text";
        i.className = "marker_name_feld";
        i.dataset.farbe = f.id;
        i.maxLength = NAME_MAX;
        i.placeholder = f.name;
        i.autocomplete = "off";
        i.setAttribute("aria-label", "Bedeutung von " + f.name);
        i.addEventListener("change", () => setze_farbname(f.id, i.value));
        i.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); i.blur(); } });
        z.append(s, i);
        box.appendChild(z);
    });
    zeige_namen();
}

function zeige_namen() {
    document.querySelectorAll("#marker_namen .marker_name_feld").forEach(i => {
        if (document.activeElement !== i) i.value = eigener_farbname(i.dataset.farbe);
    });
}

function melde(text) {
    const m = ge("marker_meldung");
    if (m) m.textContent = text;
}

function zahl(n) { return n === 1 ? "eine Markierung" : n + " Markierungen"; }

function exportiere() {
    const daten = export_daten();
    const n = daten.lokal.length + daten.global.length + daten.formeln.length;
    const blob = new Blob([JSON.stringify(daten, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "markierungen-interaktives-skript-" + daten.exportiert.slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    melde(zahl(n) + " als Datei gesichert.");
}

function bei_datei(e) {
    const datei = e.target.files && e.target.files[0];
    e.target.value = "";            // dieselbe Datei erneut wählbar
    if (!datei) return;
    datei.text().then(text => {
        try {
            const n = importiere(text);
            melde(zahl(n) + " aus „" + datei.name + "“ übernommen (mit vorhandenen zusammengeführt).");
        } catch (err) {
            melde("Die Datei „" + datei.name + "“ ließ sich nicht lesen — nichts geändert.");
            console.warn("[marker] Import fehlgeschlagen:", err);
        }
    });
}

function frage(zeigen) {
    const f = ge("marker_loeschen_frage");
    if (!f) return;
    if (zeigen) {
        const n = anzahl_markierungen();
        if (!n) { melde("Es gibt keine Markierungen."); return; }
        ge("marker_loeschen_text").textContent =
            "Wirklich " + (n === 1 ? "die eine Markierung" : "alle " + n + " Markierungen") +
            " löschen? Bis zum Neuladen lässt sich das rückgängig machen.";
        melde("");
    }
    f.hidden = !zeigen;
    ge("marker_loeschen_knopf").hidden = zeigen;
    if (zeigen) f.querySelector("button").focus();
}

function seitentitel(id) {
    const p = getPages().find(x => x.id === id);
    return p ? p.title : id;
}

function zeige_verwaiste() {
    const box = ge("marker_verwaist");
    const liste = ge("marker_verwaist_liste");
    if (!box || !liste) return;
    const eintraege = verwaiste_markierungen();
    box.hidden = !eintraege.length;
    liste.textContent = "";
    eintraege.forEach(e => {
        const li = document.createElement("li");
        const text = document.createElement("span");
        text.className = "marker_verwaist_text";
        if (e.tex !== undefined) {
            const t = e.tex.length > 60 ? e.tex.slice(0, 57) + " …" : e.tex;
            text.textContent = "Formel: " + t;
        } else text.textContent = "„" + e.text + "“";
        text.dataset.farbe = e.farbe;
        const wo = document.createElement("span");
        wo.className = "marker_verwaist_seite";
        wo.textContent = seitentitel(e.seite);
        const weg = document.createElement("button");
        weg.type = "button";
        weg.className = "marker_wahl";
        weg.dataset.action = "marker_einstellung";
        weg.dataset.arg = "entfernen";
        weg.dataset.id = e.id;
        weg.textContent = "Entfernen";
        li.append(text, wo, weg);
        liste.appendChild(li);
    });
}

// data-action="marker_einstellung" (main.js)
export function marker_einstellung(el) {
    switch (el.dataset.arg) {
        case "export": exportiere(); break;
        case "import": { const i = ge("marker_import_datei"); if (i) i.click(); break; }
        case "loeschen": frage(true); break;
        case "loeschen_nein": frage(false); ge("marker_loeschen_knopf").focus(); break;
        case "loeschen_ja": {
            const n = anzahl_markierungen();
            alle_loeschen();
            frage(false);
            melde(zahl(n) + " gelöscht. Rückgängig in der Markierleiste oder mit Strg/Cmd+Z.");
            ge("marker_loeschen_knopf").focus();
            break;
        }
        case "entfernen": entferne_markierung(el.dataset.id); break;
    }
}

export function init_marker_einstellungen() {
    const i = ge("marker_import_datei");
    if (i) i.addEventListener("change", bei_datei);
    document.addEventListener("markerstand", zeige_verwaiste);
    document.addEventListener("markerstand", zeige_namen);
    zeige_verwaiste();
    baue_namen();
}
