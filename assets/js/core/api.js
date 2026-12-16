/**
 * api.js — the ONLY data access point. Mirrors the future REST shape: { data, meta }.
 * Backend swap: replace load() with fetch(`/api/v1/${name}`) and keep the contract.
 *   api.get('packages')                     // API: GET /api/v1/packages
 *   api.get('packages', { tag:'FD', page:2, perPage:12, sort:'price', q:'bali' })
 *   api.find('packages', 'bali-bliss-6n')   // API: GET /api/v1/packages/:id
 *   api.create('leads', {...})              // API: POST /api/v1/leads (demo: localStorage)
 */
(function (TCV) {
  'use strict';
  const cache = new Map();
  let bundlePromise = null;

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const latency = () => wait(400 + Math.random() * 400); // simulate network 400–800 ms

  /** file:// blocks fetch → fall back to pre-built bundle (tools/bundle-components.js). */
  function loadBundle() {
    if (!bundlePromise) {
      bundlePromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = TCV.paths.url('assets/js/bundles/data.bundle.js');
        s.onload = () => resolve(window.TCV.__data || {});
        s.onerror = () => reject(new Error('data bundle missing — run: node tools/bundle-components.js'));
        document.head.appendChild(s);
      });
    }
    return bundlePromise;
  }

  async function load(name) {
    if (cache.has(name)) return cache.get(name);
    let json;
    if (!TCV.paths.isFile) {
      try {
        const res = await fetch(TCV.paths.url(`data/${name}.json`));
        if (!res.ok) throw new Error(res.status);
        json = await res.json();
      } catch { json = null; }
    }
    if (json == null) json = (await loadBundle())[name];
    if (json == null) throw new Error(`Unknown resource "${name}"`);
    cache.set(name, json);
    return json;
  }

  /** Records created during the demo live in localStorage under created_<name>. */
  const withLocal = (name, list) => {
    const created = TCV.store.get('created_' + name, []);
    const patches = TCV.store.get('patched_' + name, {});
    const merged = [...created, ...list];
    return merged.map((r) => (r && patches[r.id] ? { ...r, ...patches[r.id] } : r));
  };

  function query(list, p = {}) {
    let rows = list.slice();
    const { q, sort, order = 'asc', page = 1, perPage = 0, ...filters } = p;
    if (q) {
      const needle = String(q).toLowerCase();
      rows = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(needle));
    }
    Object.entries(filters).forEach(([k, v]) => {
      if (v === undefined || v === '' || v === null || v === 'all') return;
      rows = rows.filter((r) => (Array.isArray(r[k]) ? r[k].includes(v) : String(r[k]) === String(v)));
    });
    if (sort) {
      const dir = order === 'desc' ? -1 : 1;
      rows.sort((a, b) => (a[sort] > b[sort] ? dir : a[sort] < b[sort] ? -dir : 0));
    }
    const total = rows.length;
    if (perPage) rows = rows.slice((page - 1) * perPage, page * perPage);
    return { data: rows, meta: { total, page: Number(page), perPage: Number(perPage) || total, pages: perPage ? Math.max(1, Math.ceil(total / perPage)) : 1 } };
  }

  TCV.api = {
    /** GET a collection (array JSON) or document (object JSON). */
    async get(name, params = {}, { delay = true } = {}) {
      const [json] = await Promise.all([load(name), delay ? latency() : null]);
      // Public apps only see published catalogue items (CRM sees drafts too). API: ?status=published
      const pub = (rows) => (name === 'packages' && document.body.dataset.app !== 'crm' ? rows.filter((r) => !r.status || r.status === 'published') : rows);
      if (Array.isArray(json)) return query(pub(withLocal(name, json)), params);
      if (json && Array.isArray(json.items)) {
        const res = query(withLocal(name, json.items), params);
        return { data: res.data, meta: { ...json.meta, ...res.meta } };
      }
      return { data: TCV.store.get(`saved_${name}`) || json, meta: {} };
    },
    /** Replace a whole settings-style object (pricing, settings, content). API: PUT /api/v1/admin/:name */
    async save(name, obj) {
      TCV.store.set(`saved_${name}`, obj);
      return { data: obj };
    },
    async find(name, id, opts) {
      const { data } = await this.get(name, {}, opts);
      const list = Array.isArray(data) ? data : [];
      const row = list.find((r) => String(r.id) === String(id) || r.slug === id);
      if (!row) throw Object.assign(new Error('Not found'), { status: 404 });
      return { data: row, meta: {} };
    },
    /** Demo create — persists to localStorage so other apps see it. */
    async create(name, record) {
      await latency();
      const row = { createdAt: new Date().toISOString(), ...record };
      TCV.store.push('created_' + name, row);
      return { data: row, meta: { created: true } };
    },
    /** Demo update — shallow patch stored per id. */
    async update(name, id, patch) {
      await wait(250);
      TCV.store.update('patched_' + name, (all) => ({ ...(all || {}), [id]: { ...((all || {})[id] || {}), ...patch, updatedAt: new Date().toISOString() } }), {});
      return { data: { id, ...patch }, meta: { updated: true } };
    },
    /** Next sequential demo id, e.g. nextId('L-', 2270) */
    nextId(prefix, start) {
      const seq = TCV.store.update('seq_' + prefix, (n) => (n || start) + 1, start);
      return prefix + seq;
    },
    raw: load,
  };
})(window.TCV);
