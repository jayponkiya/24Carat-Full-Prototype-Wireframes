/**
 * Capture instruction-manual screenshots via headless Chrome.
 * Usage: node tools/capture-instruction-shots.mjs
 * Requires: local static server on :5500
 */
import { spawn } from 'child_process';
import { mkdirSync, writeFileSync, existsSync, copyFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import http from 'http';
import net from 'net';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'docs', 'instruction-shots');
const BASE = 'http://127.0.0.1:5500';
const CHROME = process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9229;

mkdirSync(OUT, { recursive: true });

const SESSION = {
  b2c: {
    id: 'U-CUSTOMER',
    role: 'customer',
    name: 'Ananya Sharma',
    email: 'customer@demo.24carat.in',
    avatar: 'assets/images/avatars/avatar-f-01-160.webp',
    status: 'active',
    refId: 'C-5512',
    at: new Date().toISOString(),
  },
  b2b: {
    id: 'U-AGENT',
    role: 'agent',
    name: 'Rajesh Mehta',
    email: 'agent@skylineholidays.in',
    avatar: 'assets/images/avatars/avatar-m-01-160.webp',
    company: 'Skyline Holidays',
    status: 'active',
    refId: 'P-0388',
    at: new Date().toISOString(),
  },
  crm: {
    id: 'U-ADMIN',
    role: 'admin',
    name: 'Dipesh Patel',
    email: 'admin@demo.24carat.in',
    avatar: 'assets/images/avatars/avatar-m-03-160.webp',
    status: 'active',
    at: new Date().toISOString(),
  },
};

const SHOTS = [
  { file: '01-launcher.png', path: '/', wait: 1200 },
  { file: '02-b2c-home.png', path: '/b2c/', wait: 2500, prep: 'b2c' },
  { file: '03-b2c-packages.png', path: '/b2c/packages.html', wait: 2000, prep: 'b2c' },
  { file: '04-b2c-package-detail.png', path: '/b2c/package.html?id=PKG-1001', wait: 2200, prep: 'b2c' },
  { file: '05-b2c-login.png', path: '/b2c/login.html', wait: 1200 },
  { file: '06-b2c-trips.png', path: '/b2c/account/trips.html', wait: 2000, prep: 'b2c' },
  { file: '07-b2b-dashboard.png', path: '/b2b/agent-dashboard.html', wait: 2000, prep: 'b2b' },
  { file: '08-crm-login.png', path: '/crm/login.html', wait: 1200 },
  { file: '09-crm-dashboard.png', path: '/crm/dashboard.html', wait: 2500, prep: 'crm' },
  { file: '10-crm-leads.png', path: '/crm/leads.html', wait: 2000, prep: 'crm' },
  { file: '11-crm-quote-builder.png', path: '/crm/custom-package-builder.html', wait: 2200, prep: 'crm' },
  { file: '12-crm-bookings.png', path: '/crm/bookings.html', wait: 2000, prep: 'crm' },
  { file: '13-crm-packages.png', path: '/crm/packages.html', wait: 2000, prep: 'crm' },
  { file: '14-crm-partners.png', path: '/crm/partners.html', wait: 2000, prep: 'crm' },
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function waitPort(port, ms = 15000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tryOnce = () => {
      const s = net.connect(port, '127.0.0.1', () => {
        s.end();
        resolve();
      });
      s.on('error', () => {
        if (Date.now() - start > ms) reject(new Error('CDP port timeout'));
        else setTimeout(tryOnce, 200);
      });
    };
    tryOnce();
  });
}

async function cdp(method, params = {}, sessionId) {
  const body = JSON.stringify({ id: Date.now(), method, params });
  // Use HTTP PUT to /json/new is easier with WebSocket — use fetch to list + puppeteer-less WS
  throw new Error('use ws helper');
}

async function main() {
  // Kill leftover chrome on debug port
  const chrome = spawn(
    CHROME,
    [
      `--remote-debugging-port=${PORT}`,
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1440,900',
      '--user-data-dir=' + join(OUT, '.chrome-profile'),
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    await waitPort(PORT);
    await sleep(800);
    const tabs = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    let page = tabs.find((t) => t.type === 'page') || tabs[0];
    if (!page) {
      page = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent('about:blank')}`)).json();
    }
    const wsUrl = page.webSocketDebuggerUrl;
    const { default: WebSocket } = await import('ws').catch(() => ({ default: null }));
    if (!WebSocket) {
      // Fallback: no ws module — use chrome --screenshot per page without auth
      console.log('ws not installed; using per-URL --screenshot fallback');
      chrome.kill();
      await sleep(500);
      for (const shot of SHOTS) {
        const out = join(OUT, shot.file);
        await new Promise((resolve, reject) => {
          const p = spawn(
            CHROME,
            [
              '--headless=new',
              '--disable-gpu',
              '--hide-scrollbars',
              '--window-size=1440,900',
              `--screenshot=${out}`,
              '--virtual-time-budget=5000',
              BASE + shot.path,
            ],
            { stdio: 'ignore' }
          );
          p.on('exit', (code) => (code === 0 || existsSync(out) ? resolve() : reject(new Error('shot failed ' + shot.file))));
        });
        console.log('saved', shot.file);
        await sleep(300);
      }
      return;
    }

    let id = 1;
    const pending = new Map();
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
      ws.once('open', res);
      ws.once('error', rej);
    });
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const mid = id++;
        pending.set(mid, { resolve, reject });
        ws.send(JSON.stringify({ id: mid, method, params }));
      });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    for (const shot of SHOTS) {
      await send('Page.navigate', { url: BASE + shot.path });
      await sleep(shot.wait || 1500);
      if (shot.prep) {
        await send('Runtime.evaluate', {
          expression: `(() => {
            const all = JSON.parse(localStorage.getItem('tcv_session') || '{}');
            all[${JSON.stringify(shot.prep)}] = ${JSON.stringify(SESSION[shot.prep])};
            localStorage.setItem('tcv_session', JSON.stringify(all));
            localStorage.setItem('tcv_preloader_at', String(Date.now()));
            location.reload();
            return 'set';
          })()`,
          awaitPromise: false,
        });
        await sleep((shot.wait || 1500) + 400);
      }
      // dismiss promo / preloader if any
      await send('Runtime.evaluate', {
        expression: `(() => {
          document.querySelectorAll('[data-preloader],.preloader,.promo-lightbox,[data-promo]').forEach(el => el.remove());
          document.querySelectorAll('button').forEach(b => {
            const t = (b.textContent||'').trim().toLowerCase();
            if (t === 'skip' || t === 'maybe later' || t === 'close') b.click();
          });
          return true;
        })()`,
      });
      await sleep(400);
      const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      writeFileSync(join(OUT, shot.file), Buffer.from(data, 'base64'));
      console.log('saved', shot.file);
    }
    ws.close();
  } finally {
    chrome.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
