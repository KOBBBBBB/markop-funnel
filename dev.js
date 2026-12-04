// Lokalni server za testiranje (ne koristi se na Vercelu)
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.css': 'text/css' };

http.createServer(async (req, res) => {
  const u = url.parse(req.url, true);
  if (u.pathname.startsWith('/api/')) {
    const file = path.join(__dirname, 'api', u.pathname.replace('/api/', '') + '.js');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end('{}'); }
    let raw = '';
    for await (const c of req) raw += c;
    try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
    req.query = u.query;
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    try { return await require(file)(req, res); } catch (e) { console.error(e); res.statusCode = 500; return res.end('{}'); }
  }
  let p = u.pathname === '/' ? '/index.html' : u.pathname === '/crm' ? '/crm.html' : u.pathname;
  const f = path.join(__dirname, 'public', p);
  if (!f.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(f)) { res.writeHead(404); return res.end('Not found'); }
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
  res.end(fs.readFileSync(f));
}).listen(PORT, () => console.log('http://localhost:' + PORT));
