#!/usr/bin/env node
// recap-globe [port] [--no-open]   open the app      recap-globe make [folder]   make the video without clicking
import { spawn } from 'node:child_process'; import { serve } from './server.js'; import { make, HELP } from './make.js';
const args = process.argv.slice(2);
if (args[0] === 'make') make(args.slice(1)).then(() => process.exit(0), e => { console.error('error: ' + e.message); process.exit(1); });
else if (/^(--help|-h|help)$/.test(args[0] || '')) console.log(`recap-globe [port]            open the app in your browser\n${HELP}`);
else {
  const port = Number(args.find(a => /^\d+$/.test(a)) || 4321);
  serve(null, port, () => { const u = `http://localhost:${port}`; console.log(`recap-globe is ready: ${u}`); if (!args.includes('--no-open')) spawn(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open', [u], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); },
    e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Try: npm start -- ${port + 1}` : e.message); process.exit(1); });
}
