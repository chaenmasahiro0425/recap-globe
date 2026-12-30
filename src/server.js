import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web');
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.csv': 'text/csv' };
// Static files from web/, only for this computer. `extra` may answer a request first.
export function serve(extra, port, ready, failed) {
  const server = http.createServer((q, s) => {
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host || '')) return s.writeHead(403).end();
    let url, f; try { url = new URL(q.url, 'http://x'); f = path.join(root, decodeURIComponent(url.pathname)); } catch { return s.writeHead(400).end(); }
    if (extra?.(q, s, url)) return;
    if (f === root || f.endsWith(path.sep)) f = path.join(f, 'index.html'); if (!f.startsWith(root + path.sep)) return s.writeHead(403).end();
    fs.readFile(f, (e, d) => e ? s.writeHead(404).end('Not found') : s.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(d));
  });
  server.on('error', failed).listen(port, '127.0.0.1', () => ready(server.address().port)); return server;
}
