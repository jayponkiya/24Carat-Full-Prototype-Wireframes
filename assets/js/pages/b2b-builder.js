/** B2B custom builder — full 7-step wizard lives in builder.js (shared with B2C).
 *  This file is kept so older bookmarks that load b2b-builder.js still boot the wizard. */
TCV.ready(() => {
  if (document.querySelector('[data-step-panel]')) return; // build-your-trip.html already loads builder.js
  location.replace(TCV.paths.url('b2b/build-your-trip.html'));
});
