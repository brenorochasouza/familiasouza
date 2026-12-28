// Service worker do App Família Souza
const VERSAO = 'familia-v1.11.0';
const EXT = 'familia-ext';
const SHELL = [
  './', './index.html', './config.js', './manifest.json', './logo.webp', './familia.jpg',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon-64.png', './alimentacao/'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSAO && k !== EXT).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    // Jogos: sempre a versão nova, para a TV e os celulares nunca ficarem em versões diferentes
    if (url.pathname.includes('/jogos/') && req.mode !== 'navigate') {
      e.respondWith(
        fetch(req, { cache: 'no-cache' }).then((res) => {
          if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then((c) => c.put(req, cp)); }
          return res;
        }).catch(() => caches.match(req, { ignoreSearch: true }))
      );
      return;
    }
    const ehPagina = req.mode === 'navigate' || url.pathname.endsWith('/') ||
      url.pathname.endsWith('.html') || url.pathname.endsWith('config.js');
    if (ehPagina) {
      // rede primeiro (pega atualizações), cache se estiver offline
      e.respondWith(
        fetch(req).then((res) => {
          if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then((c) => c.put(req, cp)); }
          return res;
        }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
      );
      return;
    }
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req).then((res) => {
        if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then((c) => c.put(req, cp)); }
        return res;
      }))
    );
    return;
  }

  // Fontes e biblioteca de PDF: cache com atualização em segundo plano
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) || url.hostname === 'cdnjs.cloudflare.com') {
    e.respondWith(
      caches.open(EXT).then((c) => c.match(req).then((cache) => {
        const rede = fetch(req).then((res) => {
          if (res.ok || res.type === 'opaque') c.put(req, res.clone());
          return res;
        }).catch(() => cache);
        return cache || rede;
      }))
    );
  }
});
