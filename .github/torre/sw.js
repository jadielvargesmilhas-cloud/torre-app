/* Torre de Controle no aparelho (30/12/2026): abre a cópia guardada quando a versão é a mesma e baixa de novo só quando muda.
   Sem internet, abre a última. Só cuida da Torre: as páginas dos clientes (v/, proposta/, a/, p/, c/, t/, app/, link/) seguem direto. */
const N = 'torre-1', RAIZ = new URL('./', self.location).pathname, P = 'pagina-guardada';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^torre-\d+$/.test(x) && x !== N).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const espera = ms => new Promise(r => setTimeout(() => r(''), ms));
async function pagina(req){
  const c = await caches.open(N), g = await c.match(P), gv = g ? g.headers.get('x-versao') : '';
  const v = g ? await Promise.race([fetch(RAIZ + 'versao.txt?sw=' + Date.now(), {cache:'no-store'}).then(r => r.ok ? r.text() : '').catch(() => ''), espera(3000)]) : '';
  if (g && (!v.trim() || v.trim() === gv)) return g;
  try {
    const r = await fetch(RAIZ, {cache:'no-cache'}); if (!r.ok) throw new Error(r.status);
    let t = await r.text(); const m = t.slice(0, 4000).match(/name="?torre-versao"? content="?([^">\s]+)/), h = {'Content-Type':'text/html; charset=utf-8', 'x-versao':m ? m[1] : ''};
    if (m && /<\/html>\s*$/i.test(t)){
      /* as partes vão junto, para a Torre abrir inteira sem internet; a da abertura vai dentro da página, porque ela é pedida de um jeito que não passa por aqui */
      const nomes = [...new Set(t.match(/\b[a-z]+-[0-9a-f]{10}\.json\b/g) || [])], pre = {}; let tudo = true;
      for (const n of nomes) try { const q = await primeiroGuardado(new Request(RAIZ + 'partes/' + n)); if (!q.ok) throw 0; if (/^gestao-/.test(n)) pre[n] = await q.clone().text(); } catch(e){ tudo = false; }
      if (Object.keys(pre).length) t = t.replace(/<head[^>]*>/i, x => x + '<script>window.__partesPre=' + JSON.stringify(pre).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '') + '</' + 'script>');
      if (tudo){ await c.put(P, new Response(t, {headers:h})); for (const k of await c.keys()){ const n = k.url.split('/partes/')[1]; if (n && !nomes.includes(n)) await c.delete(k); } }
    }
    return new Response(t, {headers:h});
  } catch(e){ if (g) return g; return fetch(req); }
}
const primeiroGuardado = async req => { const c = await caches.open(N), g = await c.match(req); if (g) return g; const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()).catch(() => {}); return r; };
const primeiroRede = async req => { const c = await caches.open(N); try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()).catch(() => {}); return r; } catch(e){ const g = await c.match(req); if (g) return g; throw e; } };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(primeiroGuardado(r));
  if (u.origin !== self.location.origin || !u.pathname.startsWith(RAIZ)) return; const p = u.pathname.slice(RAIZ.length);
  if (r.mode === 'navigate' && (p === '' || p === 'index.html') && !/[?&](pv|pr|av|p)=/.test(u.search)) return e.respondWith(pagina(r));
  if (/^partes\/[\w-]+\.json$/.test(p)) return e.respondWith(primeiroGuardado(r));
  if (p === 'guia-rotas.json') return e.respondWith(primeiroRede(r));
});
