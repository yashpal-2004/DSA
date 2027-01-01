import { useSyncExternalStore } from 'react';
const key = 'algoatlas-do-later-v1';
let entries;
const listeners = new Set();
function snapshot() {
    if (!entries) {
        try { entries = JSON.parse(localStorage.getItem(key) || '{}'); }
        catch { entries = {}; }
    }
    return entries;
}
export const laterKey = (topic, id) => JSON.stringify([String(topic), String(id)]);
function subscribe(fn) {
    listeners.add(fn);
    const sync = e => { if (e.key === key) { entries = undefined; fn(); } };
    window.addEventListener('storage', sync);
    return () => { listeners.delete(fn); window.removeEventListener('storage', sync); };
}
export function toggleLater(topic, id) {
    const next = { ...snapshot() };
    const k = laterKey(topic, id);
    if (next[k]) delete next[k]; else next[k] = true;
    entries = next;
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch { /* Keep the in-memory change when persistent storage is unavailable. */ }
    listeners.forEach(fn => fn());
}
export function useLater() { return useSyncExternalStore(subscribe, snapshot); }
