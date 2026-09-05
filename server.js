// Static server for the Smoke & Mirrors PREVIEW HARNESS.
// This serves the browser test surface only. The canonical game is the Unreal
// project at the repository root (Lyra.uproject) and is not served here.
// ESM: package.json declares "type": "module", so require() is not defined here.
// This was CommonJS and threw on startup, which meant the CI preview job was
// testing against a server that had already exited.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon'
};

// Only these paths are reachable. The Unreal project is deliberately not served.
const ALLOW = [/^\/index\.html$/, /^\/app\/preview\//, /^\/data\/[\w.-]+\.json$/];

http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/') p = '/index.html';

  if (!ALLOW.some(rx => rx.test(p))) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found. This server exposes the preview harness only.');
  }

  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('Forbidden'); }

  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(buf);
  });
}).listen(PORT, () => console.log(`Smoke & Mirrors preview harness on :${PORT}`));
