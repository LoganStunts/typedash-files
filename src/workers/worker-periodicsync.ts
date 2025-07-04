
/// <reference lib="webworker" />

import { PREFETCHED_CHALLENGE_CACHE, PREFETCHED_CHALLENGE_URL, PERIODIC_SYNC_TAG } from '@/lib/pwa-constants';

declare const self: ServiceWorkerGlobalScope;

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
