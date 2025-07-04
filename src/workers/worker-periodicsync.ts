
/// <reference lib="webworker" />

import { PREFETCHED_CHALLENGE_CACHE, PREFETCHED_CHALLENGE_URL, PERIODIC_SYNC_TAG } from '@/lib/pwa-constants';

declare const self: ServiceWorkerGlobalScope;

// PERIODIC SYNC
self.addEventListener('periodicsync', (event: any) => {
  if (event.tag === PERIODIC_SYNC_TAG) {
    event.waitUntil(fetchAndCacheNewChallenge());
  }
});

async function fetchAndCacheNewChallenge() {
  console.log('[Service Worker] Periodic Sync: Fetching new challenge...');
  try {
    const response = await fetch('/api/new-challenge');
    if (!response.ok) {
      throw new Error(`Server responded with ${response.status}`);
    }
    const data = await response.json();
    if (data.text && data.difficulty) {
      const cache = await caches.open(PREFETCHED_CHALLENGE_CACHE);
      const responseToCache = new Response(JSON.stringify({ text: data.text, difficulty: data.difficulty }), {
        headers: { 'Content-Type': 'application/json' }
      });
      await cache.put(PREFETCHED_CHALLENGE_URL, responseToCache);
      console.log('[Service Worker] Periodic Sync: New challenge cached successfully.');
    } else {
       console.warn('[Service Worker] Periodic Sync: API response was missing text or difficulty.');
    }
  } catch (error) {
    console.error('[Service Worker] Periodic Sync: Failed to fetch and cache new challenge.', error);
  }
}

// PUSH NOTIFICATIONS
// This event listener is triggered when a push message is received.
self.addEventListener('push', (event: PushEvent) => {
  let data;
  try {
    // Try to parse the data as JSON
    data = event.data ? event.data.json() : {};
  } catch (e) {
    // If it's not JSON, just use the text
    data = { body: event.data?.text() };
  }

  const title = data.title || 'TypeDash';
  const options = {
    body: data.body || 'You have a new notification.',
    icon: '/icon-192x192.png',
    badge: '/icon-96x96.png', // A monochrome badge for the notification tray
    tag: data.tag || 'general-notification', // A tag to prevent stacking identical notifications
    data: {
      url: data.url || '/' // URL to open on click, defaults to home page
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// This event listener is triggered when a user clicks on a notification.
self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close(); // Close the notification

  const urlToOpen = new URL(event.notification.data.url || '/', self.location.origin).href;

  // This looks for an existing window and focuses it.
  // If no window is found, it opens a new one.
  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    }).then((clientList) => {
      for (const client of clientList) {
        // If a window with the same URL is already open, focus it.
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      // If no matching window is found, open a new one.
      if (self.clients.openWindow) {
        return self.clients.openWindow(urlToOpen);
      }
    })
  );
});

// CACHE CLEANUP
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName.startsWith('typedash-prefetched-challenge-') && cacheName !== PREFETCHED_CHALLENGE_CACHE) {
            console.log(`[Service Worker] Deleting old cache: ${cacheName}`);
            return caches.delete(cacheName);
          }
          return null;
        })
      );
    })
  );
});
