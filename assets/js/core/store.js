/**
 * store.js — localStorage wrapper (key prefix "tcv_").
 * Keys used: session, wishlist, cart, builder_draft, wallet, filters_*, created_* (records
 * appended by demo forms), role_perms, content_overrides, promo_seen (sessionStorage).
 */
(function (TCV) {
  'use strict';
  const PREFIX = 'tcv_';
  const listeners = new Map();

  const read = (k, fallback = null) => {
    try { const v = localStorage.getItem(PREFIX + k); return v === null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  };
  const emit = (k, v) => (listeners.get(k) || []).forEach((fn) => fn(v));

  TCV.store = {
    get: read,
    set(k, v) { localStorage.setItem(PREFIX + k, JSON.stringify(v)); emit(k, v); return v; },
    remove(k) { localStorage.removeItem(PREFIX + k); emit(k, null); },
    update(k, fn, fallback = null) { return this.set(k, fn(read(k, fallback))); },
    /** Append a record to a list (newest first). */
    push(k, item) { return this.update(k, (list) => [item, ...(list || [])], []); },
    toggleIn(k, id) {
      let on = false;
      this.update(k, (list) => { list = list || []; on = !list.includes(id); return on ? [...list, id] : list.filter((x) => x !== id); }, []);
      return on;
    },
    on(k, fn) { if (!listeners.has(k)) listeners.set(k, []); listeners.get(k).push(fn); },
    /** Wipe every tcv_ key (keeps nothing) — used by "Reset demo data". */
    reset() {
      Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
      Object.keys(sessionStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => sessionStorage.removeItem(k));
    },
    session: {
      get: (k) => { try { return JSON.parse(sessionStorage.getItem(PREFIX + k)); } catch { return null; } },
      set: (k, v) => sessionStorage.setItem(PREFIX + k, JSON.stringify(v)),
      remove: (k) => sessionStorage.removeItem(PREFIX + k),
    },
  };
  // Keep tabs in sync (e.g. CRM open beside B2C during a demo)
  window.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith(PREFIX)) emit(e.key.slice(PREFIX.length), read(e.key.slice(PREFIX.length)));
  });
})(window.TCV);
