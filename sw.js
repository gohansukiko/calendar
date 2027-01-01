// カレンダー：画面のファイルをこの端末に持っておく（すぐ開く・電波がなくても開く）。予定・金額・接続コードはここでは扱わない
// 開くときは持っている版をすぐ出し、裏で新しい版を取っておく（新しい版は、次に開いたときから）
const CACHE = "calendar-1", put = async (c, k) => { const r = await fetch(new Request(k, { cache: "no-cache" })); if (r.ok) await c.put(k, r.clone()); return r; };
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => Promise.all([put(c, "./"), put(c, "icon.png")])).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("calendar-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || e.request.mode !== "navigate") return;
  const fresh = caches.open(CACHE).then(c => put(c, "./"));
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match("./")).then(hit => hit || fresh));
});
