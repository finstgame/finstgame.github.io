/* 前の版の控えを消して、自分も外れる。移転したあとに古いゲームを出し続けないため */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for(const k of await caches.keys()) if(k.startsWith("finst-")) await caches.delete(k);
  await self.registration.unregister();
})()));
