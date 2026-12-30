#!/usr/bin/env node
// Tiny static server. No dependencies. Usage: recap-globe [port] [--no-open]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawn } from 'node:child_process';
const args = process.argv.slice(2), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web'), port = Number(args.find(a => /^\d+$/.test(a)) || 4321);
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.csv': 'text/csv' };
http.createServer((q, s) => {
  let f; try { f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { s.writeHead(400).end(); return; }
  if (f === root || f.endsWith(path.sep)) f = path.join(f, 'index.html'); if (!f.startsWith(root + path.sep)) return s.writeHead(403).end();
  fs.readFile(f, (e, d) => e ? s.writeHead(404).end('Not found') : s.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(d));
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Try: npm start -- ${port + 1}` : e.message); process.exit(1); }).listen(port, '127.0.0.1', () => {
  const u = `http://localhost:${port}`; console.log(`recap-globe is ready: ${u}`); if (!args.includes('--no-open')) spawn(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open', [u], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
});
