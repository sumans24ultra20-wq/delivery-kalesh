import test from 'node:test';
import assert from 'node:assert/strict';
import { createStaticServer } from '../server.mjs';

test('static server serves the game, fonts and guards bad requests', async (t) => {
  const server = createStaticServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const home = await fetch(`${base}/`);
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /^text\/html/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  const html = await home.text();
  assert.match(html, /Delivery Kalesh/);
  assert.match(html, /src="js\/main\.js"/);
  assert.match(html, /id="attract-canvas"/);

  for (const path of ['/js/main.js', '/js/sim.js', '/css/base.css']) {
    const res = await fetch(`${base}${path}`);
    assert.equal(res.status, 200, path);
    const type = res.headers.get('content-type');
    if (path.endsWith('.js')) assert.match(type, /^text\/javascript/);
    else assert.match(type, /^text\/css/);
    assert.ok((await res.text()).length > 100);
  }

  const font = await fetch(`${base}/assets/fonts/bangers-400.woff2`);
  assert.equal(font.status, 200);
  assert.equal(font.headers.get('content-type'), 'font/woff2');
  const fontBytes = await font.arrayBuffer();
  assert.ok(fontBytes.byteLength > 1000);

  const head = await fetch(`${base}/`, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');

  const missing = await fetch(`${base}/nahi-hai.txt`);
  assert.equal(missing.status, 404);

  const post = await fetch(`${base}/`, { method: 'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');

  const traversal = await fetch(`${base}/..%2f..%2fetc%2fpasswd`);
  assert.ok([403, 404].includes(traversal.status), `traversal blocked, got ${traversal.status}`);
  assert.doesNotMatch(await traversal.text(), /root:/);
});
