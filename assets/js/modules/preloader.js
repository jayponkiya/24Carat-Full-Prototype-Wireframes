/* Home-page preloader: runs on the first home-page open, then again only after 5 minutes (decided by the inline script in <head>). Timeline is CSS-driven; this only
   counts the percentage, lifts the curtain and removes the node. motion.js waits for the same
   duration before starting the hero animation (TCV.PRELOAD_MS). */
(function () {
  'use strict';
  const el = document.querySelector('.preloader');
  if (!el) return;
  const root = document.documentElement;
  if (!root.classList.contains('is-preloading')) { el.remove(); return; } // already shown within the last 5 minutes
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SHOW_MS = reduced ? 500 : 2600;
  const pct = el.querySelector('[data-pl-pct]');
  const skip = el.querySelector('[data-pl-skip]');
  let done = false;

  function leave() {
    if (done) return;
    done = true;
    el.classList.add('is-leaving');
    root.classList.remove('is-preloading');
    setTimeout(() => el.remove(), 1000);
  }

  const start = performance.now();
  (function tick(now) {
    if (done) return;
    const t = Math.min(1, (now - start) / (SHOW_MS - 300));
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    if (pct) pct.textContent = Math.round(eased * 100) + '%';
    if (t < 1) requestAnimationFrame(tick);
  })(start);

  setTimeout(leave, SHOW_MS);
  if (skip) skip.addEventListener('click', leave);
})();
