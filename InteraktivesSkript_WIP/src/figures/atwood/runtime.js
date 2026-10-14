'use strict'

// runtime.js — Per-Instanz-Laufzeitumgebung fuer den Atwood-Motor
// (BACKLOG P12-E2). Kopie von freier_fall/runtime.js, nur Prefix und die
// pro Instanz zu kopierenden Objekte angepasst.
//
// Identisches Muster wie federpendel/runtime.js und grundbegriffe/runtime.js
// (dort die ausfuehrliche Begruendung): der Motor (state.js/render.js) kapselt
// `store` und `DOM` als Modul-Singletons. createRuntime() gibt jeder Figur
// einen isolierten Zustand + eindeutigen ID-Prefix ('at<n>_'); withStore(fn)
// benutzt den Singleton nur als Scratch-Buffer waehrend eines SYNCHRONEN
// Zeichnens und stellt den vorherigen Stand danach wieder her (reentrant ueber
// depth). bindDom() cacht die prefixten Elemente dieser Instanz.
//
// Warum das noetig ist: ohne Prefix liefert getElementById immer das erste
// Vorkommen, und zwei Figuren auf derselben Seite ueberschreiben einander den
// Zustand. "Nur die aktive Seite bauen" reicht nicht — es koennen mehrere
// Figuren auf EINER Seite liegen (absehbar: 1.2 Kraefte, 1.3 Energie).

import { store, DOM, initDOM } from './state.js'

const DEFAULT_STORE = { ...store }
const SAVED_STORE = {}
const SAVED_DOM = {}
let _uid = 0

export function createRuntime() {
    const prefix = 'at' + (_uid++) + '_'

    const storeInstance = {
        ...DEFAULT_STORE,
        // Zeitreihen und verschachtelte Objekte pro Instanz neu — ein flacher
        // Spread wuerde sie sonst zwischen allen Figuren teilen.
        t_data: [], y1_data: [], y2_data: [], v1_data: [], v2_data: [],
        a1_data: [], a2_data: [], ydiff_data: [], yrel1_data: [], yrel2_data: [],
        axisLimits: {},
        graphCfg: { ...DEFAULT_STORE.graphCfg },
        graphScale: { single: null, top: null, bottom: null },
        animFrameId: null,
        idPrefix: prefix,
    }

    let domInstance = null
    let depth = 0

    const swapIn = () => {
        Object.assign(store, storeInstance)
        store.idPrefix = prefix
        if (domInstance) Object.assign(DOM, domInstance)
    }
    const swapOut = () => { Object.assign(storeInstance, store) }

    const withStore = (fn) => {
        if (depth === 0) {
            Object.assign(SAVED_STORE, store)
            Object.assign(SAVED_DOM, DOM)
            swapIn()
        }
        depth++
        try { return fn() }
        finally {
            depth--
            if (depth === 0) {
                swapOut()
                Object.assign(store, SAVED_STORE)
                Object.assign(DOM, SAVED_DOM)
            }
        }
    }

    const bindDom = () => {
        const savedPrefix = store.idPrefix
        store.idPrefix = prefix
        initDOM()
        domInstance = { ...DOM }
        store.idPrefix = savedPrefix
    }

    return { prefix, withStore, bindDom, storeInstance }
}
