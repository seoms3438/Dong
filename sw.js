/* 동네도미 서비스 워커 — 앱 껍데기만 저장해서 설치/빠른 실행을 도와요.
   지도·날씨·시설 같은 실시간 데이터는 저장하지 않고 항상 인터넷에서 가져와요.
   사이트를 고쳐서 다시 올렸을 때 바로 반영되도록 '인터넷 먼저, 안 되면 저장본' 방식이에요. */
const CACHE = 'dongnedomi-shell-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== location.origin) return;          // 외부 API·지도 타일은 건드리지 않아요
  e.respondWith(
    fetch(req).then(res => {
      if(res && res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
