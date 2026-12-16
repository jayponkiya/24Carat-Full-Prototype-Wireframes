/**
 * paths.js — single global namespace + depth-independent URL helper.
 * Core files are classic deferred scripts (not ES modules) so the prototype
 * also runs from file:// where browsers block module scripts. Each file adds
 * one member to window.TCV; nothing else is global.
 */
(function () {
  'use strict';
  const TCV = (window.TCV = window.TCV || {});
  const self = document.currentScript;
  // Root = this script's URL minus "assets/js/core/paths.js"
  const root = self ? self.src.replace(/assets\/js\/core\/paths\.js(\?.*)?$/, '') : './';

  TCV.paths = {
    root,
    // ?fallback forces the file:// code path (bundles instead of fetch) for QA over http
    isFile: location.protocol === 'file:' || new URLSearchParams(location.search).has('fallback'),
    /** Absolute URL for a project-relative path, e.g. url('b2c/packages.html') */
    url: (p = '') => root + String(p).replace(/^\/+/, ''),
    /** Project-relative path of the current page, e.g. "b2c/index.html" (adds .html for pretty URLs) */
    current: () => {
      let p = decodeURI(location.href.split(/[?#]/)[0]).replace(decodeURI(root), '');
      if (p && !/\.[a-z0-9]+$/i.test(p) && !p.endsWith('/')) p += '.html';
      if (p.endsWith('/')) p += 'index.html';
      return p;
    },
    query: (key) => new URLSearchParams(location.search).get(key),
  };

  /** Queue callbacks until the app has booted (includes injected, UI ready). */
  const queue = [];
  let booted = false;
  TCV.ready = (fn) => (booted ? fn(TCV) : queue.push(fn));
  TCV._markReady = () => { booted = true; queue.splice(0).forEach((fn) => fn(TCV)); };
})();
