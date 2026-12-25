// Phone alerts only. It keeps no copies of pages, so nobody ever sees an old one.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let n = {}; try { n = e.data.json(); } catch { /* still show something: a phone expects it */ }
  e.waitUntil(self.registration.showNotification(n.title || "A.S. Athletics", { body: n.body || "Something changed. Open the site to see it.", tag: n.tag || "as", icon: "/icons/192.png", badge: "/icons/badge.png", data: { url: n.url || "/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const to = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin); if (to.origin !== self.location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((all) => { const open = all.find((c) => new URL(c.url).pathname === to.pathname) ; return open ? open.focus().then((c) => c.navigate(to.href)) : self.clients.openWindow(to.href); }));
});
