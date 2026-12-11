/* Estante do Douglas: funciona sem internet.
   A página e os dados vêm da rede quando há conexão (assim a atualização automática continua valendo)
   e, sem conexão, do cache. */
const V = 'estante-v1';
const PRE = ['./', 'index.html', 'livros.json', 'marcacoes.json', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(PRE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const ABRIGO = /\.(?:html|json|png|js)$|\/$/;
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || (r.cache === 'only-if-cached' && r.mode !== 'same-origin')) return;
  const u = new URL(r.url);
  if (u.origin === location.origin && (r.mode === 'navigate' || ABRIGO.test(u.pathname)) && !/sw\.js$/.test(u.pathname)) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(V).then(k => k.put(r, c)); }
      return res;
    }).catch(async () => (await caches.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? await caches.match('index.html') : undefined) || Response.error()));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(V).then(async k => {
      const hit = await k.match(r);
      const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') k.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
