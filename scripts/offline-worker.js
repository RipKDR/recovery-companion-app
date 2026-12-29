// Vite supplies a versioned allowlist of build files, never member data or API responses.
const prefix = 'recovery-shell-'
const cacheName = prefix + self.shell.version
const files = new Set(self.shell.files)

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll([...files].map((path) => new Request(path, { cache: 'reload', credentials: 'same-origin' }))),
  ))
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'CLAIM_CLIENTS') {
    event.waitUntil(self.clients.claim())
    return
  }
  if (event.data?.type !== 'SKIP_WAITING_IF_ALONE') return
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    if (windows.length <= 1) await self.skipWaiting()
  })())
})

// Let open tabs finish with their original build before collecting its chunks.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  // /leave has its own page, which says nothing about this app. The cached one would.
  const page = request.mode === 'navigate' && !url.pathname.includes('.') && !/^\/leave\/?$/i.test(url.pathname)
  if (!page && (url.search || !files.has(url.pathname))) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    return (await cache.match(page ? '/index.html' : url.pathname)) || fetch(request)
  })())
})
