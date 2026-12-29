const key='little-orbit-2'
const files=['./','./index.html','./sky.js','./worlds.js','./crew.js','./pluto.js','./game.js?v=station2','./manifest.webmanifest']
self.oninstall=e=>e.waitUntil(caches.open(key).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete('little-orbit-1')]))
self.onfetch=e=>{
 if(!e.request.url.startsWith(self.registration.scope)||e.request.method!=='GET')return
 e.respondWith((async()=>{
 const cache=await caches.open(key)
 const file=e.request.mode==='navigate'?'./':e.request
 try{const r=await fetch(e.request)
 if(r.ok)await cache.put(file,r.clone()).catch(()=>{})
 return r
 }catch{return (await cache.match(file,{ignoreSearch:true}))||Response.error()}
 })())
}
