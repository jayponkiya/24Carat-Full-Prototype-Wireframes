/**
 * app.js — boot sequence (load LAST). Order: guard → includes → session/perms → UI → motion → ready.
 * Page scripts register with TCV.ready(fn) and run after boot.
 */
(function (TCV) {
  'use strict';
  async function boot() {
    if (TCV.auth && !TCV.auth.check()) return; // redirected
    await TCV.include.run();
    TCV.auth?.paintSession();
    TCV.auth?.applyPerms();
    TCV.ui.init();
    TCV.motion?.init();
    document.documentElement.classList.add('is-booted');
    TCV._markReady();
    document.dispatchEvent(new CustomEvent('tcv:ready'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.TCV);
