import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, extname, resolve, sep } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const SAFE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function sendText(res, status, text, extra = {}) {
  res.writeHead(status, {
    ...SAFE_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    ...extra,
  });
  res.end(text);
}

export function createStaticServer(root = ROOT) {
  const rootDir = resolve(root);

  return createServer(async (req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendText(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
        return;
      }

      const url = new URL(req.url || '/', 'http://localhost');
      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        sendText(res, 400, 'Bad Request');
        return;
      }
      if (pathname.includes('\0')) {
        sendText(res, 400, 'Bad Request');
        return;
      }
      if (pathname === '/') pathname = '/index.html';

      const filePath = resolve(rootDir, `.${pathname}`);
      if (filePath !== rootDir && !filePath.startsWith(rootDir + sep)) {
        sendText(res, 403, 'Forbidden');
        return;
      }

      let info;
      try {
        info = await stat(filePath);
      } catch {
        sendText(res, 404, 'Not Found');
        return;
      }
      if (!info.isFile()) {
        sendText(res, 404, 'Not Found');
        return;
      }

      const body = await readFile(filePath);
      res.writeHead(200, {
        ...SAFE_HEADERS,
        'Content-Type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
        'Content-Length': body.length,
        'Cache-Control': 'no-cache',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (err) {
      console.error('Static server error:', err);
      if (!res.headersSent) sendText(res, 500, 'Server Error');
      else res.end();
    }
  });
}

export function startServer({ port = PORT, host = HOST, root = ROOT } = {}) {
  const server = createStaticServer(root);
  server.listen(port, host, () => {
    const address = server.address();
    const actualPort = typeof address === 'object' && address ? address.port : port;
    const shownHost = host === '0.0.0.0' || host === '::' ? 'localhost' : host === '::1' ? '[::1]' : host;
    console.log(`Delivery Kalesh chal raha hai: http://${shownHost}:${actualPort}/`);
    console.log('Band karne ke liye Ctrl+C dabao.');
  });
  server.on('error', (err) => {
    console.error('Server error:', err.message);
    process.exitCode = 1;
  });
  return server;
}

const isDirectRun = process.argv[1]
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectRun) {
  const server = startServer();
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
