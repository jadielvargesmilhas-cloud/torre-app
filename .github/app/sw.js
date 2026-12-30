/* Minha Viagem VEM: abre sem internet. Só cuida da pasta app/. */
const N = 'vem-app-1', B = ['./', 'manifest.json', 'icone-192.png', '../c/logo-vem.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(N).then(c => c.addAll(B)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('vem-app-') && x !== N).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || /supabase\.co$/.test(new URL(r.url).hostname)) return;
  if (r.mode === 'navigate') return e.respondWith(fetch(r).then(x => { if (x.ok) caches.open(N).then(c => c.put('./', x.clone())).catch(() => {}); return x.clone(); }).catch(() => caches.match('./')));
  if (['image', 'font', 'style', 'manifest'].includes(r.destination)) e.respondWith(caches.match(r).then(x => x || fetch(r).then(y => { const z = y.clone(); if (y.ok || y.type === 'opaque') caches.open(N).then(c => c.put(r, z)).catch(() => {}); return y; })));
});
