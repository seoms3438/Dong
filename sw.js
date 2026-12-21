/* 동네도미 서비스 워커 — 앱 껍데기를 저장해서 빠르게 실행해요.
   · 인터넷이 되면 항상 최신 파일을 받아요. 3초 안에 안 오면 저장본으로 바로 열어서 로고 화면에서 멈추지 않아요.
   · 지도·날씨·시설 같은 실시간 데이터는 저장하지 않아요.
   · 화면이 먹통이 되면 페이지가 보내는 신호를 받아 새로고침시켜요. */
const CACHE = 'dongnedomi-shell-v3';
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

function networkFirst(req){
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if(!done){ done = true; resolve(v); } };
    const fromCache = () => caches.match(req, {ignoreSearch: true}).then(h => h || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
    const timer = setTimeout(() => { fromCache().then(h => { if(h) finish(h); }); }, 3000);
    fetch(req).then(res => {
      clearTimeout(timer);
      if(res && res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      finish(res);
    }).catch(() => {
      clearTimeout(timer);
      fromCache().then(h => finish(h || Response.error()));
    });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  if(new URL(req.url).origin !== location.origin) return;     // 외부 API·지도 타일은 건드리지 않아요
  e.respondWith(networkFirst(req));
});

self.addEventListener('message', e => {
  if(e.data && e.data.type === 'stuck'){
    e.waitUntil(
      self.clients.matchAll({type: 'window', includeUncontrolled: true})
        .then(list => Promise.all(list.map(c => c.navigate(c.url).catch(() => {}))))
    );
  }
});
