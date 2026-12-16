/**
 * motion.js — all GSAP/Lenis motion lives here. Purposeful, transform/opacity only.
 *   [data-reveal]            fade/slide-up on scroll (batched). data-reveal="left|right|scale"
 *   [data-split]             staggered word reveal (hero headings)
 *   [data-count="1240"]      count-up (data-prefix, data-suffix, data-format="inr")
 *   [data-parallax="0.15"]   slow vertical parallax
 *   [data-kenburns]          slow zoom on hero images
 *   [data-magnetic]          magnetic hover (pointer: fine only)
 *   .btn                     click ripple
 * Respects prefers-reduced-motion. Lenis smooth scroll on B2C only.
 */
(function (TCV) {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const hasGsap = () => !!window.gsap;
  const motion = { reduced, lenis: null };

  if (!reduced) document.documentElement.classList.add('motion-ready');

  function smoothScroll() {
    if (reduced || !window.Lenis || !document.body.classList.contains('theme-b2c')) return;
    const lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    motion.lenis = lenis;
    if (hasGsap() && window.ScrollTrigger) {
      lenis.on('scroll', window.ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  function splitWords(el) {
    if (el.dataset.splitDone) return;
    el.dataset.splitDone = '1';
    el.setAttribute('aria-label', el.textContent.trim());
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
          const outer = document.createElement('span');
          outer.className = 'split-w';
          outer.setAttribute('aria-hidden', 'true');
          outer.innerHTML = `<span class="split-i">${w}</span>`;
          frag.appendChild(outer);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
  }

  function reveals(scope = document) {
    const els = [...scope.querySelectorAll('[data-reveal]:not([data-revealed])')];
    if (!els.length) return;
    els.forEach((el) => el.setAttribute('data-revealed', ''));
    if (reduced || !hasGsap() || !window.ScrollTrigger) { els.forEach((el) => (el.style.opacity = 1)); return; }
    const from = (el) => ({ left: { x: -40 }, right: { x: 40 }, scale: { scale: 0.94 } }[el.dataset.reveal] || { y: 36 });
    els.forEach((el) => gsap.set(el, { opacity: 0, ...from(el) }));
    ScrollTrigger.batch(els, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
    });
  }

  function splits(scope = document) {
    scope.querySelectorAll('[data-split]').forEach((el) => {
      splitWords(el);
      if (reduced || !hasGsap()) return;
      const hold = document.documentElement.classList.contains('is-preloading') ? (reduced ? 0.5 : 2.4) : 0; // wait for the home preloader curtain
      gsap.from(el.querySelectorAll('.split-i'), { yPercent: 110, opacity: 0, duration: 1, ease: 'power4.out', stagger: 0.06, delay: hold + +(el.dataset.delay || 0.1) });
    });
  }

  function counters(scope = document) {
    scope.querySelectorAll('[data-count]').forEach((el) => {
      const end = +el.dataset.count;
      const fmt = (n) => (el.dataset.prefix || '') + (el.dataset.format === 'inr' ? TCV.fmt.num(n) : el.dataset.decimals ? n.toFixed(+el.dataset.decimals) : Math.round(n).toLocaleString('en-IN')) + (el.dataset.suffix || '');
      if (reduced || !hasGsap() || !window.ScrollTrigger) { el.textContent = fmt(end); return; }
      const o = { v: 0 };
      el.textContent = fmt(0);
      gsap.to(o, { v: end, duration: 1.8, ease: 'power2.out', onUpdate: () => (el.textContent = fmt(o.v)), scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });
  }

  function parallax(scope = document) {
    if (reduced || !hasGsap() || !window.ScrollTrigger) return;
    scope.querySelectorAll('[data-parallax]').forEach((el) => {
      const amt = +el.dataset.parallax || 0.15;
      gsap.fromTo(el, { yPercent: -amt * 50 }, { yPercent: amt * 50, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    scope.querySelectorAll('[data-kenburns]').forEach((el) => gsap.fromTo(el, { scale: 1.12 }, { scale: 1, duration: 9, ease: 'power1.out' }));
  }

  function magnetic(scope = document) {
    if (reduced || !fine || !hasGsap()) return;
    scope.querySelectorAll('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.25); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  function ripple() {
    document.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('.btn');
      if (!btn || reduced) return;
      const r = btn.getBoundingClientRect(), size = Math.max(r.width, r.height);
      const s = document.createElement('span');
      s.className = 'btn__ripple';
      s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      btn.appendChild(s);
      setTimeout(() => s.remove(), 650);
    });
  }

  /** Re-scan after dynamic rendering (JSON → DOM). */
  motion.refresh = (scope = document) => {
    reveals(scope); counters(scope); magnetic(scope);
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  };

  motion.init = () => {
    if (hasGsap() && window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
    smoothScroll();
    splits(); reveals(); counters(); parallax(); magnetic(); ripple();
    window.addEventListener('pagehide', () => {
      window.ScrollTrigger?.getAll().forEach((t) => t.kill());
      motion.lenis?.destroy();
    });
  };

  TCV.motion = motion;
})(window.TCV);
