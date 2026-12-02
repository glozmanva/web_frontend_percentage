import { createPartialResponse } from 'workbox-range-requests'
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

// Mobile video players request byte ranges even when the file is cached in full.
registerRoute(
  ({ url, request }) => url.pathname.startsWith(new URL('media/', self.registration.scope).pathname)
    && url.pathname.endsWith('.mp4') && request.headers.has('range'),
  async ({ request }) => {
    const cachedVideo = await matchPrecache(request.url)
    return cachedVideo ? createPartialResponse(request, cachedVideo) : fetch(request)
  },
)

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()
registerRoute(new NavigationRoute(() => matchPrecache(new URL('index.html', self.registration.scope).href)))
