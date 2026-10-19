'use strict'

// runtime.js — Per-Instanz-Laufzeitumgebung fuer den Rollen-Motor
// (BACKLOG P12-E3). Kopie von atwood/runtime.js, nur Prefix und die pro
// Instanz zu kopierenden Objekte angepasst.
//
// Identisches Muster wie atwood/ und federpendel/ (dort die ausfuehrliche
// Begruendung): der Motor kapselt `store` und `DOM` als Modul-Singletons.
// createRuntime() gibt jeder Figur einen isolierten Zustand + eindeutigen
// ID-Prefix ('rl<n>_'); withStore(fn) benutzt den Singleton nur als Scratch-
// Buffer waehrend eines SYNCHRONEN Zeichnens und stellt den vorherigen Stand
// danach wieder her (reentrant ueber depth). Noetig, weil Abb. 1.71 und 1.72
// auf DERSELBEN Seite stehen.

import { store, DOM, initDOM } from './state.js'

const DEFAULT_STORE = { ...store }
const SAVED_STORE = {}
const SAVED_DOM = {}
let _uid = 0

export function createRuntime() {
    const prefix = 'rl' + (_uid++) + '_'

    const storeInstance = {
        ...DEFAULT_STORE,
        // Zeitreihen pro Instanz neu — ein flacher Spread wuerde sie teilen.
        fullData: { t: [], s: [], v: [], omega: [], phi: [] },
        graphScale: null,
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
