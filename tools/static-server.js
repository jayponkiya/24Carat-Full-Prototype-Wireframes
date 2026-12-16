/**
 * Lightweight static file server (avoids `serve` EMFILE crashes on Windows).
 *   node tools/static-server.js [port]
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const port = Number(process.argv[2]) || 5500;
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.map': 'application/json',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

http.createServer((req, res) => {
  try {
    let urlPath = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
    if (urlPath.endsWith('/')) urlPath += 'index.html';
    const candidates = [urlPath];
    // Pretty URLs: /b2b/login → /b2b/login.html
    if (!path.extname(urlPath)) candidates.push(`${urlPath}.html`, path.join(urlPath, 'index.html'));
    const tryFile = (i) => {
      if (i >= candidates.length) { res.writeHead(404); res.end('Not found'); return; }
      const file = path.normalize(path.join(root, candidates[i]));
      if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); res.end('Forbidden'); return; }
      fs.stat(file, (err, st) => {
        if (err || !st.isFile()) return tryFile(i + 1);
        res.writeHead(200, {
          'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        });
        const stream = fs.createReadStream(file);
        stream.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
        stream.pipe(res);
      });
    };
    tryFile(0);
  } catch {
    res.writeHead(400); res.end('Bad request');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Static server ready at http://localhost:${port}`);
});
