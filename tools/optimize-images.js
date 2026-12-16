/**
 * optimize-images.js — crop + resize + WebP. Requires `sharp` (install it in a temp folder:
 *   npm i sharp --prefix <tmp>; NODE_PATH=<tmp>/node_modules node tools/optimize-images.js manifest.json)
 * manifest.json: [{ "src":"in.jpg", "out":"assets/images/destinations/bali-ulun-danu-temple",
 *                   "ratio":"4:3", "widths":[800,400], "quality":72, "position":"attention" }]
 * Writes <out>-<width>.webp for each width. Targets: hero <200KB @1920, card <90KB @800, thumb <30KB.
 */
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
(async () => {
  for (const m of manifest) {
    const [rw, rh] = (m.ratio || '4:3').split(':').map(Number);
    for (const w of m.widths) {
      const h = Math.round((w * rh) / rw);
      const file = path.join(root, `${m.out}-${w}.webp`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      let q = m.quality || 72, info;
      const limit = w >= 1600 ? 200e3 : w >= 600 ? 90e3 : 30e3;
      do {
        info = await sharp(m.src).resize(w, h, { fit: 'cover', position: m.position || 'attention' }).webp({ quality: q, effort: 5 }).toFile(file);
        q -= 6;
      } while (info.size > limit && q > 30);
      console.log(`${path.relative(root, file)}  ${w}x${h}  ${(info.size / 1024).toFixed(0)}KB`);
    }
  }
})();
