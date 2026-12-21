const key='kanes-world-1'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./manifest.webmanifest'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const cache=await caches.open(key),file=e.request.mode==='navigate'?'./':e.request
 try{let r=await fetch(e.request);if(r.ok)await cache.put(file,r.clone()).catch(()=>{});return r}
 catch{return (await cache.match(file))||Response.error()}
 })())
}
