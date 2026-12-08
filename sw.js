// Atomic shell cache: HTML and JS must always come from the same release.
const CACHE_NAME = 'biyuan-v163';
const ASSETS = ['./', './index.html', './style.css?v=200', './phonetic-search.js?v=200', './app.js?v=200', './import.js?v=200',
  './api.js?v=200', './config.js?v=200', './theme.js?v=200',
  './carousel.js?v=200', './liquid-glass-nav.js?v=200', './navigation.js?v=200', './motion.css?v=200', './liquid-nav.css?v=200', './liquid-controls.css?v=200', './liquid-motion.js?v=200', './nav-adapt.css?v=200', './nav-adapt.js?v=200', './folder.css?v=200', './dissolve.js?v=200',
  './quick-menu.css?v=200', './quick-menu.js?v=200', './boot-screen.css?v=200', './boot-fish.js?v=200', './boot-screen.js?v=200', './tablet.css?v=200', './tablet.js?v=200', './tablet-transform.css?v=200', './tablet-transform.js?v=200', './color-mode.css?v=200', './color-mode.js?v=200', './phone-leave.css?v=200', './phone-leave.js?v=200', './role-claim.js?v=200', './yellow-card.css?v=200', './yellow-card.js?v=200', './leave-all.css?v=200', './leave-all.js?v=200',
  './vendor/firebase/firebase-app-compat.js?v=200', './vendor/firebase/firebase-auth-compat.js?v=200', './vendor/firebase/firebase-firestore-compat.js?v=200', './firebase-backend.js?v=200', './release-notice.js?v=200', './rollcall-tray.css?v=200', './rollcall-tray.js?v=200', './manifest.json?v=200', './icon-192.png?v=200',
  './vendor/sweep/engine.js', './vendor/sweep/dom-snapshot.js', './vendor/sweep/glass-gather.js', './vendor/sweep/glass-sweep.js', './vendor/sweep/glass-wave-model.js', './vendor/sweep/glass-wave-renderer.js', './Lp/ICON/COPY.svg', './Lp/ICON/HOME.svg', './Lp/ICON/NEW.svg', './Lp/ICON/RESET.svg', './Lp/ICON/SETTIN.svg'];
self.addEventListener('install', event => {
  // cache:'reload' 繞過瀏覽器 HTTP 快取，避免裝新版 SW 時把舊的 index.html 誤存進去
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(k => k.startsWith('biyuan-') && k !== CACHE_NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    // 不能放進 waitUntil：換頁請求要等 SW 啟動完，SW 又在等換頁，會互相卡死
    .then(() => { reloadOldPages().catch(() => {}); }));
});
// 切到 Firebase 之前的舊畫面只會寫 Notion，別台看不到，所以換版時要自動重新載入。
// 新畫面會回 pong，不會被重新載入；舊畫面沒送出的點名存在本機，載入後會自動重送。
async function reloadOldPages() {
  const pages = await self.clients.matchAll({ type: 'window' });
  await Promise.all(pages.map(async page => {
    const isNew = await new Promise(resolve => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => resolve(true);
      page.postMessage('biyuan-ping', [channel.port2]);
      setTimeout(() => resolve(false), 1500);
    });
    if (!isNew) await page.navigate(page.url).catch(() => {});
  }));
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  // 殼層本體 (./、./index.html) 用 network-first：同一版下改版也能立刻拿到新內容，抓不到才退回快取
  const isShell = event.request.mode === 'navigate' || /\/index\.html$/.test(url.pathname);
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (isShell) {
      try {
        const response = await fetch(event.request);
        if (response.ok) event.waitUntil(cache.put('./index.html', response.clone()).catch(() => {}));
        return response;
      } catch (error) {
        return (await cache.match('./index.html')) || Response.error();
      }
    }
    const cached = await cache.match(event.request);
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      if (response.ok && /\.(svg|png|woff2?|mp3)$/.test(url.pathname)) {
        event.waitUntil(cache.put(event.request, response.clone()).catch(() => {}));
      }
      return response;
    } catch (error) {
      if (event.request.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
