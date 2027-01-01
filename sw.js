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
// 通知（Web Push）：中身は Apps Script が暗号にして送る { web_push: 8030, notification: { title, body, navigate } }
// iOS 18.4 からは iPhone が直接出す（e.notification がある）ので、ここでは何もしない。前の iOS では、必ずここで出す（出さないと許可が取り消される）
self.addEventListener("push", e => {
  if (e.notification) return;
  let n = {}; try { n = e.data.json().notification || {}; } catch (err) {}
  e.waitUntil(self.registration.showNotification(n.title || "カレンダー", { body: n.body || "", lang: "ja", icon: "icon.png", data: { url: n.navigate || "./" } }));
});
// 押したとき：開いていればその画面で、なければ新しく開いて、その日を出す
self.addEventListener("notificationclick", e => {
  e.notification.close(); const u = new URL((e.notification.data || {}).url || "./", self.registration.scope); if (!u.href.startsWith(self.registration.scope)) return;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); if (!c) return self.clients.openWindow(u.href); c.postMessage({ day: u.searchParams.get("d") }); return c.focus(); }));
});
