/* Zero-dependency static server with gzip + cache headers (mimics a real host). Usage: node tools/serve.js [port] */
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..'), port = +process.argv[2] || 5180;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.md': 'text/markdown' };
const zip = /\.(html|css|js|json|svg|xml|txt)$/;
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
  const ext = path.extname(f), h = { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': /\.(webp|woff2|png|jpg)$/.test(ext) || /vendor/.test(p) ? 'public, max-age=31536000, immutable' : 'public, max-age=300' };
  let body = fs.readFileSync(f);
  if (zip.test(f) && /gzip/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(body, { level: 6 }); h['Content-Encoding'] = 'gzip'; h.Vary = 'Accept-Encoding'; }
  h['Content-Length'] = body.length; res.writeHead(200, h); res.end(body);
}).listen(port, () => console.log(`http://localhost:${port}`));
