const key='schatzinsel-v1'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./index.html','./manifest.webmanifest','./apple.png','./icon.png','./small.png'])))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
const url=new URL(e.request.url)
if(e.request.method!=='GET'||url.origin!==location.origin)return
const file=url.href===self.registration.scope?'./index.html':e.request
e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(file))))}
