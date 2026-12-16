/**
 * roadmap.js — keeps the prototype free of dead ends while it is built phase by phase.
 * Links to pages delivered in a later phase show a friendly toast instead of a 404.
 * Remove entries as each phase lands (Phase 12: this file becomes empty / deleted).
 */
(function (TCV) {
  'use strict';
  // page path (relative to project root, without query) → phase that delivers it
  const PENDING = {
    // B2C live from Phase 4; CRM core (dashboard, leads, customers, tasks) live from Phase 5
    
  };
  const PREFIX = [];
  const NAMES = {};

  function phaseFor(href) {
    let rel;
    try { rel = decodeURI(new URL(href, location.href).href.split(/[?#]/)[0]).replace(decodeURI(TCV.paths.root), ''); } catch { return 0; }
    if (PENDING[rel]) return PENDING[rel];
    const p = PREFIX.find(([pre]) => rel.startsWith(pre));
    return p ? p[1] : 0;
  }
  const notify = (phase) => TCV.ui.toast(`This screen arrives in Phase ${phase} (${NAMES[phase] || 'upcoming'}). Everything on this page is fully clickable.`, { title: 'Coming in the next phase', type: 'info' });

  /** Navigate in code (search buttons, CTAs) with the same guard. */
  TCV.go = (path) => {
    const url = TCV.paths.url(path);
    const ph = phaseFor(url);
    if (ph) { notify(ph); return false; }
    location.href = url;
    return true;
  };
  TCV.roadmap = { phaseFor };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || /^(mailto|tel|https?:\/\/(?!localhost|127\.))/.test(a.getAttribute('href'))) return;
    const ph = phaseFor(a.href);
    if (!ph) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    notify(ph);
  }, true);
})(window.TCV);
