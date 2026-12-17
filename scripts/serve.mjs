import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import api from './lookup.mjs';

const origin = 'http://127.0.0.1:8221';
const dir = new URL('../public/', import.meta.url);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript',
  '.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'};
createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' || req.headers.host !== '127.0.0.1:8221') throw Error();
    const url = new URL(req.url, origin);
    if (url.pathname === '/character') {
      const response = await api.fetch(new Request(url));
      res.writeHead(response.status, {'Content-Type':'application/json','Cache-Control':'no-store'});
      return res.end(await response.text());
    }
    const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (!/^(data\/)?[a-zA-Z0-9._-]+$/.test(path) || !types[extname(path)]) throw Error();
    const data = await readFile(new URL(path, dir));
    res.writeHead(200, {'Content-Type':types[extname(path)], 'Cache-Control':'no-cache'});
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(8221, '127.0.0.1', () => console.log(origin));
