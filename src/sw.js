// Keeps the game on the device, so it opens without internet. The build fills in both constants.
const CACHE = 'game-of-life-__VERSION__'
const FILES = ['__FILES__']

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith('game-of-life-') && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const { origin, pathname } = new URL(request.url)
  const page = origin + pathname === self.registration.scope
  // Some servers answer "Vary: Origin", which would hide saved scripts. These files are the same for everyone.
  const options = { ignoreSearch: true, ignoreVary: true }
  event.respondWith(
    caches.open(CACHE)
      .then((cache) => cache.match(page ? './index.html' : request, options))
      .then((saved) => saved ?? fetch(request)),
  )
})
