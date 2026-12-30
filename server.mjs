import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const port = Number(process.env.PORT || 4173);
const apiTarget = (process.env.API_PROXY_TARGET || 'https://api.rith-dev-404.website')
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}

function proxyApi(req, res) {
  const targetUrl = new URL(apiTarget + req.url.replace(/^\/api/, ''));
  const transport = targetUrl.protocol === 'https:' ? https : http;

  const headers = { ...req.headers, host: targetUrl.host };
  delete headers['origin'];
  delete headers['referer'];

  const proxyReq = transport.request(
    targetUrl,
    {
      method: req.method,
      headers,
    },
    (proxyRes) => {
      const outHeaders = { ...proxyRes.headers };
      // Ensure the browser receives the response cleanly.
      delete outHeaders['transfer-encoding'];
      res.writeHead(proxyRes.statusCode || 502, outHeaders);
      proxyRes.pipe(res);
    },
  );

  proxyReq.on('error', (err) => {
    send(
      res,
      502,
      JSON.stringify({ message: 'API proxy error: ' + err.message }),
      { 'content-type': 'application/json; charset=utf-8' },
    );
  });

  req.pipe(proxyReq);
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const safePath = path.normalize(urlPath).replace(/^([.]{2}[\/\\])+/, '');
  let filePath = path.join(distDir, safePath);

  if (!filePath.startsWith(distDir)) {
    return send(res, 403, 'Forbidden');
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    // SPA fallback
    filePath = path.join(distDir, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    return send(res, 404, 'Not found. Run "npm run build" first.');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const body = fs.readFileSync(filePath);
  send(res, 200, body, { 'content-type': contentType });
}

const server = http.createServer((req, res) => {
  if ((req.url || '').startsWith('/api/') || (req.url || '').startsWith('/images/')) {
    return proxyApi(req, res);
  }
  return serveStatic(req, res);
});

server.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
  console.log(`Proxying /api/* -> ${apiTarget}`);
});
