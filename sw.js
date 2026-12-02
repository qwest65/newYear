/*
 * Работа без интернета (как в «Маленьком караване»): при первом открытии сайта вся карта —
 * страницы, картинки, музыка, шрифт — сохраняется в памяти браузера, дальше открывается и без сети.
 * Список файлов — files.json, его вместе с VERSION пишет tools/make_zip.py; новая VERSION = браузер
 * сам заберёт новую версию при следующем открытии с интернетом.
 */
const VERSION = '2.7-a9656ae1';
const APP_CACHE = `sledopyty-${VERSION}`;

/** Safari просит музыку кусками (Range) и без ответа 206 не играет её из памяти. */
async function partial(response, range) {
  const body = await response.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const size = body.byteLength;
  let start = m && m[1] ? +m[1] : 0;
  let end = m && m[2] ? +m[2] : size - 1;
  if (m && !m[1] && m[2]) { start = size - +m[2]; end = size - 1; }
  end = Math.min(end, size - 1);
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

/** Сколько файлов уже сохранено — список встреч показывает это полоской. */
async function notify(done, total) {
  for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
    c.postMessage({ type: 'offline-progress', done, total, version: VERSION });
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    const all = await (await fetch('files.json', { cache: 'reload' })).json();
    const queue = all.slice();
    let done = 0;
    await notify(0, all.length);
    // В шесть потоков и мимо кэша браузера, чтобы в новую версию не попал старый файл.
    const worker = async () => {
      while (queue.length) {
        await cache.add(new Request(queue.shift(), { cache: 'reload' }));
        await notify(++done, all.length);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('sledopyty-') && key !== APP_CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('.zip') || url.pathname.endsWith('/version.json')) return;   // архив и проверка версии — только из сети
  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit && req.headers.has('range')) return partial(hit, req.headers.get('range'));
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (e) {
      if (req.mode === 'navigate') return (await caches.match(url.pathname.includes('/karta/') ? 'karta/index.html' : 'index.html')) || Response.error();
      throw e;
    }
  })());
});
