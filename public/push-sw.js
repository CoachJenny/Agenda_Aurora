// Ajouté au service worker de l'appli : affiche les rappels et ouvre l'appli quand on touche une notification.
self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(d.title || 'Auror-Agenda', {
    body: d.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/favicon.png',
    tag: d.tag || 'auror-agenda',
    data: { url: self.registration.scope }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    return open ? open.focus() : self.clients.openWindow(self.registration.scope);
  }));
});
