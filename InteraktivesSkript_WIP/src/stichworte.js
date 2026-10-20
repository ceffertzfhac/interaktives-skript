// stichworte.js — Stichwortverzeichnis (BACKLOG P12-D3).
//
// Das Druckskript erzeugt seinen Index aus \point{…} und \mar{…}. Das WIP
// traegt dieselben Stellen als unsichtbare Markierungen in den Kapiteln:
//   <strong data-stichwort="Begriff">…</strong>          (\point)
//   <span class="stichwort-anker" data-stichwort="…">    (\mar, nur Randnotiz)
// gesetzt von .claude/skills/v013-kapitel-migration/scripts/stichworte.py.
//
// init_stichwortverzeichnis() sammelt sie nach paginate(), gibt jeder Stelle
// eine id (sw-<n>) und baut daraus das Register in #stichwortverzeichnis
// (ch_Z_stichwortverzeichnis.html): Buchstabengruppen, je Begriff die
// Abschnittsnummern als #-Links. Gesprungen wird ueber den zentralen
// Anker-Handler in main.js (Seite einblenden, dann scrollen) — hier ist kein
// Navigationscode noetig. Die Zielstelle wird kurz hervorgehoben.

import { getPages, titelNummer } from './pages.js';

export function init_stichwortverzeichnis() {
    const ziel = document.getElementById('stichwortverzeichnis');
    if (!ziel) return;
    const seitenNummer = new Map(getPages().map(p => [p.el, titelNummer(p.title) || p.title]));

    const begriffe = new Map();   // Begriff -> [{ id, nummer }]
    document.querySelectorAll('[data-stichwort]').forEach((el, i) => {
        const seite = el.closest('.chapter-page');
        if (!seite) return;
        el.id = el.id || 'sw-' + (i + 1);
        const b = el.dataset.stichwort;
        if (!begriffe.has(b)) begriffe.set(b, []);
        const liste = begriffe.get(b);
        const nummer = seitenNummer.get(seite) || '';
        // derselbe Begriff zweimal im selben Abschnitt: ein Link genuegt
        if (!liste.some(s => s.nummer === nummer)) liste.push({ id: el.id, nummer });
    });

    const sortiert = [...begriffe.keys()].sort((a, b) => a.localeCompare(b, 'de', { sensitivity: 'base' }));
    const gruppen = new Map();
    sortiert.forEach(b => {
        const k = b.charAt(0).toLocaleUpperCase('de').normalize('NFD').charAt(0);
        const key = /[A-Z]/.test(k) ? k : '#';
        if (!gruppen.has(key)) gruppen.set(key, []);
        gruppen.get(key).push(b);
    });

    ziel.innerHTML = '';
    gruppen.forEach((liste, buchstabe) => {
        const g = document.createElement('div');
        g.className = 'sw-gruppe';
        const h = document.createElement('div');
        h.className = 'sw-buchstabe';
        h.textContent = buchstabe;
        g.appendChild(h);
        const ul = document.createElement('ul');
        liste.forEach(b => {
            const li = document.createElement('li');
            li.appendChild(document.createTextNode(b + ' '));
            begriffe.get(b).forEach((s, j) => {
                if (j) li.appendChild(document.createTextNode(', '));
                const a = document.createElement('a');
                a.href = '#' + s.id;
                a.className = 'sw-link';
                a.textContent = s.nummer;
                li.appendChild(a);
            });
            ul.appendChild(li);
        });
        g.appendChild(ul);
        ziel.appendChild(g);
    });

    // Sprungziel kurz hervorheben (der Anker-Handler in main.js scrollt).
    ziel.addEventListener('click', e => {
        const a = e.target.closest('a.sw-link');
        if (!a) return;
        const el = document.getElementById(a.getAttribute('href').slice(1));
        if (!el) return;
        const markiert = el.classList.contains('stichwort-anker') ? (el.parentElement || el) : el;
        markiert.classList.remove('sw-ziel');
        void markiert.offsetWidth;   // Animation neu starten
        markiert.classList.add('sw-ziel');
    });
}
