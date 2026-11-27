/* Схема сварных соединений — офлайн-оболочка */
const VERSION='weld-shell-v21';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(VERSION);
    await Promise.all(SHELL.map(async u=>{try{await c.add(new Request(u,{cache:'reload'}))}catch(_){}}));
    self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==VERSION).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message',e=>{
  const d=e.data||{};
  if(d.type==='SKIP_WAITING')self.skipWaiting();
  if(d.type==='CLEAR')e.waitUntil(caches.delete(VERSION));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(req.mode==='navigate'){
    e.respondWith((async()=>{
      try{const net=await fetch(req);const c=await caches.open(VERSION);c.put('./index.html',net.clone());return net}
      catch(_){const c=await caches.open(VERSION);return (await c.match('./index.html'))||(await c.match('./'))||new Response('<h1>Офлайн: оболочка не закэширована</h1>',{headers:{'Content-Type':'text/html;charset=utf-8'}})}
    })());
    return;
  }
  const same=url.origin===self.location.origin;
  e.respondWith((async()=>{
    const c=await caches.open(VERSION);
    const hit=await c.match(req);
    if(hit){if(same)fetch(req).then(r=>{if(r&&r.ok)c.put(req,r.clone())}).catch(()=>{});return hit}
    try{const net=await fetch(req);if(net&&(net.ok||net.type==='opaque'))c.put(req,net.clone());return net}
    catch(_){return new Response('',{status:504,statusText:'offline'})}
  })());
});
