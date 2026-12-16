/**
 * bundle-css.js — flattens core.css + themes/<app>.css (and every @import inside) into one
 * render-blocking file per app: assets/css/bundle-b2c.css, bundle-b2b.css, bundle-crm.css.
 * Page-specific CSS (assets/css/pages/*.css) stays separate. Re-run after editing any CSS file:
 *   node tools/bundle-css.js
 */
const fs = require('fs'), path = require('path');
const css = path.join(__dirname, '..', 'assets', 'css');
const seen = new Set();
function flat(file) {
  const dir = path.dirname(file);
  let s = fs.readFileSync(file, 'utf8');
  s = s.replace(/@import\s+url\(["']?([^"')]+)["']?\)\s*;?/g, (_, p) => {
    const f = path.resolve(dir, p);
    if (seen.has(f)) return '';
    seen.add(f);
    return flat(f);
  });
  // re-point url() to be relative to assets/css/
  return s.replace(/url\(\s*(["']?)(?!data:|https?:|\/|#)([^"')]+)\1\s*\)/g, (_, q, u) => `url(${q}${path.relative(css, path.resolve(dir, u)).replace(/\\/g, '/')}${q})`);
}
const min = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n+/g, '\n').replace(/[ \t]+\n/g, '\n');
for (const app of ['b2c', 'b2b', 'crm']) {
  seen.clear();
  const core = path.join(css, 'core.css'); seen.add(core);
  const theme = path.join(css, 'themes', `${app}.css`); seen.add(theme);
  const out = min(flat(core) + '\n' + flat(theme));
  fs.writeFileSync(path.join(css, `bundle-${app}.css`), out);
  console.log(`bundle-${app}.css  ${(out.length / 1024).toFixed(0)} KB`);
}
