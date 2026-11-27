/* OJAS Web Push Notifications Service Worker */

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {
    title: "OJAS Ayurvedic Haircare",
    message: "New botanical ritual offer available!",
    landingUrl: "/shop",
    bannerImage: "",
    ctaText: "Explore Now",
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (e) {
      data.message = event.data.text();
    }
  }

  const options = {
    body: data.message,
    icon: "/favicon.ico",
    badge: "/favicon.ico",
    image: data.bannerImage || undefined,
    data: {
      url: data.landingUrl || "/shop",
    },
    actions: data.ctaText ? [{ action: "open_url", title: data.ctaText }] : [],
    vibrate: [100, 50, 100],
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || "/shop";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (let client of windowClients) {
        if (client.url === urlToOpen && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
