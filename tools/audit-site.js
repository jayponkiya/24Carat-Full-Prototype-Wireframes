/* Static audit of every HTML page: SEO, a11y basics, links, images, leftovers. Usage: node tools/audit-site.js [--images] */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const walk = (d, out = []) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', 'docs', 'tools', 'layouts', 'components', 'assets', 'data', '.git', '.claude'].includes(f.name)) continue; const p = path.join(d, f.name); f.isDirectory() ? walk(p, out) : f.name.endsWith('.html') && out.push(p); } return out; };
const pages = walk(root);
const issues = [];
const bad = (p, m) => issues.push(`${path.relative(root, p).replace(/\\/g, '/')}: ${m}`);
const exists = (from, ref) => { const clean = ref.split('#')[0].split('?')[0]; if (!clean) return true; return fs.existsSync(path.resolve(path.dirname(from), clean)); };
for (const p of pages) {
  const h = fs.readFileSync(p, 'utf8'), rel = path.relative(root, p).replace(/\\/g, '/'), app = rel.split('/')[0];
  const isApp = ['b2c', 'b2b', 'crm'].includes(app);
  if (!/<title>[^<]{10,}/.test(h)) bad(p, 'missing/short <title>');
  const h1 = (h.match(/<h1[\s>]/g) || []).length;
  if (h1 > 1) bad(p, `${h1} <h1>`);
  if (!/<html[^>]*lang=/.test(h)) bad(p, 'no html lang');
  if (!/name="viewport"/.test(h)) bad(p, 'no viewport');
  if (isApp && app !== 'b2c' && !/name="robots" content="noindex/.test(h)) bad(p, 'B2B/CRM page without noindex');
  if (app === 'b2c' && !/(404|500)\.html$/.test(rel)) {
    if (!/noindex/.test(h) && !/name="description" content="[^"]{50,}/.test(h)) bad(p, 'meta description missing/short');
    if (!/rel="canonical"/.test(h) && !/noindex/.test(h)) bad(p, 'no canonical');
    if (!/property="og:title"/.test(h) && !/noindex/.test(h)) bad(p, 'no Open Graph');
  }
  for (const m of h.matchAll(/<img\b[^>]*>/g)) { const t = m[0]; if (!/\balt=/.test(t)) bad(p, 'img without alt: ' + t.slice(0, 70)); if (!/\bwidth=/.test(t) && !/\bdata-/.test(t)) bad(p, 'img without width/height: ' + t.slice(0, 70)); }
  for (const m of h.matchAll(/<(?:input|select|textarea)\b[^>]*>/g)) { const t = m[0]; if (/type="(hidden|submit|button|checkbox|radio)"/.test(t)) continue; if (!/\b(id|aria-label|aria-labelledby)=/.test(t)) bad(p, 'form control without id/label: ' + t.slice(0, 60)); }
  for (const m of h.matchAll(/(?:href|src)="([^"#:][^"]*)"/g)) { const r = m[1]; if (/^(mailto|tel|javascript|data|http)/.test(r) || r.includes('{{')) continue; if (!exists(p, r)) bad(p, 'broken ref ' + r); }
  if (/href="#"(?![^>]*data-(preview|href))/.test(h)) bad(p, 'href="#" dead link');
  if (/lorem ipsum|placeholder\.com|picsum|TBD\b|TODO(?!: replace with Google)(?<!list-todo)/i.test(h)) bad(p, 'placeholder/TBD text');
  if (/letvarsolution\.com/.test(h) === false && !/(booking-result|voucher|invoice)\.html$/.test(rel) && isApp && !/include|data-include|app-footer|footer/.test(h)) bad(p, 'no footer include / Letvar credit');
}
// components carry the credit
for (const c of ['footer', 'app-footer']) if (!/letvarsolution\.com/.test(fs.readFileSync(path.join(root, `components/${c}.html`), 'utf8'))) issues.push(`components/${c}.html: Letvar credit missing`);
// JS leftovers
const js = (d, out = []) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/vendor/.test(f.name)) js(p, out); } else if (f.name.endsWith('.js') && !/bundle|vendor/.test(f.name)) out.push(p); } return out; };
for (const f of js(path.join(root, 'assets/js'))) { const s = fs.readFileSync(f, 'utf8'); const n = (s.match(/\bconsole\.(log|debug)\(/g) || []).length; if (n) issues.push(`${path.relative(root, f).replace(/\\/g, '/')}: ${n} console.log`); if (/debugger;/.test(s)) issues.push(`${path.relative(root, f)}: debugger`); }
// CSS: !important, hard-coded colours outside tokens
const css = (d, out = []) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? css(p, out) : f.name.endsWith('.css') && out.push(p); } return out; };
let imp = 0; for (const f of css(path.join(root, 'assets/css'))) { const s = fs.readFileSync(f, 'utf8'); const n = (s.match(/!important/g) || []).length; if (n) { imp += n; if (!/tokens|reset|utilities/.test(f)) issues.push(`${path.relative(root, f).replace(/\\/g, '/')}: ${n} !important`); } }
console.log(`${pages.length} pages audited`);
console.log(issues.length ? issues.join('\n') + `\n\n${issues.length} issue(s)` : 'Audit: all clear');
