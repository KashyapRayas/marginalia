#!/usr/bin/env node
// Preview server: rebuilds dist/index.html and serves it. Read-only; there is no write API.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT } from './lib/store.mjs';

const PORT = Number(process.env.PORT || 4321);
createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Read-only'); }
  try {
    execFileSync(process.execPath, [join(ROOT, 'build.mjs')], { stdio: 'ignore' });
    const html = await readFile(join(ROOT, 'dist', 'index.html'));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : html);
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' }); res.end(`Build failed: ${e.message}`);
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Marginalia preview at http://127.0.0.1:${PORT}`));
