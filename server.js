// server.js — run with: node server.js
// Then open http://localhost:3000 in your browser

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3000;
const API_HOST = 'streamed.pk';
const IMG_HOST = 'streamed.st';

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // CORS headers for all responses
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Proxy /api/* → streamed.pk
  if (pathname.startsWith('/api/')) {
    const options = {
      hostname: API_HOST,
      path: req.url,
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Accept': 'application/json',
        'Referer': 'https://streamed.st/'
      }
    };

    const proxyReq = https.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, {
        'Content-Type': proxyRes.headers['content-type'] || 'application/json',
        'Access-Control-Allow-Origin': '*'
      });
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (e) => {
      res.writeHead(502);
      res.end(JSON.stringify({ error: 'Proxy error: ' + e.message }));
    });

    proxyReq.end();
    return;
  }

  // Proxy /img/* → streamed.st (for team badges/images)
  if (pathname.startsWith('/img/')) {
    const imgPath = pathname.replace('/img', '');
    const options = {
      hostname: IMG_HOST,
      path: imgPath,
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Referer': 'https://streamed.st/'
      }
    };

    const proxyReq = https.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, {
        'Content-Type': proxyRes.headers['content-type'] || 'image/png',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600'
      });
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (e) => {
      res.writeHead(502);
      res.end('Image proxy error');
    });

    proxyReq.end();
    return;
  }

  // Serve index.html for everything else
  const filePath = path.join(__dirname, 'index.html');
  if (fs.existsSync(filePath)) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404);
    res.end('index.html not found — place it in the same folder as server.js');
  }
});

server.listen(PORT, () => {
  console.log(`\n✅ KickStream running at http://localhost:${PORT}\n`);
});
