/* Image audit: budgets (hero <200KB, 800w <90KB, thumbs <30KB), unreferenced files, credit coverage, byte-identical duplicates. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const imgs = []; (function w(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? w(p) : /\.(webp|jpe?g|png|svg)$/i.test(f.name) && imgs.push(p); } })(path.join(root, 'assets/images'));
const text = []; (function w(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.git', 'images', 'fonts', 'vendor', '.claude'].includes(f.name)) continue; const p = path.join(d, f.name); if (f.isDirectory()) w(p); else if (/\.(html|js|json|css|md|xml)$/.test(f.name)) text.push(fs.readFileSync(p, 'utf8')); } })(root);
const blob = text.join('\n');
const credits = JSON.parse(fs.readFileSync(path.join(root, 'docs/image-credits.json'), 'utf8'));
const credited = new Set((Array.isArray(credits) ? credits : credits.images || Object.values(credits).flat()).map((c) => String(c.file || c.path || '').replace(/-(\*|\d+|\{[\d,]+\})\.webp$/, '').split('/').pop()));
const out = [], hashes = {}; let total = 0;
for (const p of imgs) {
  const rel = path.relative(root, p).replace(/\\/g, '/'), kb = fs.statSync(p).size / 1024, name = path.basename(p); total += kb;
  const w = +(name.match(/-(\d{3,4})\.\w+$/) || [])[1] || 0;
  const budget = w >= 1600 ? 200 : w >= 500 ? 90 : 30;
  if (/\.webp$/.test(name) && kb > budget && w) out.push(`over budget: ${rel} ${kb.toFixed(0)}KB > ${budget}KB`);
  const base = name.replace(/-\d{3,4}\.\w+$/, '');
  const credBase = base.replace(/-tile$/, '');
  if (!blob.includes(base)) out.push(`unreferenced: ${rel}`);
  if (/\.webp$/.test(name) && /(^|\/)(destinations|hotels|packages|banners|vehicles|misc)\//.test(rel) && !credited.has(credBase) && !credited.has(base)) out.push(`no credit entry: ${base}`);
  const h = crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex'); (hashes[h] = hashes[h] || []).push(rel);
}
Object.values(hashes).filter((a) => a.length > 1).forEach((a) => out.push('duplicate bytes: ' + a.join(' = ')));
console.log(`${imgs.length} images, ${(total / 1024).toFixed(1)} MB`);
console.log(out.length ? [...new Set(out)].join('\n') + `\n\n${new Set(out).size} issue(s)` : 'Images: all clear');
