const key='schatzinsel-touch-v2'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./index.html','./manifest.webmanifest','./apple.png','./icon.png','./small.png'].map(path=>new Request(path,{cache:'reload'})))))
self.onactivate=e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete('schatzinsel-v1')]))
self.onfetch=e=>{
const url=new URL(e.request.url)
if(e.request.method!=='GET'||url.origin!==location.origin)return
const file=url.href===self.registration.scope?'./index.html':e.request
e.respondWith((async()=>{
 const cache=await caches.open(key)
 try{
  const res=await fetch(e.request)
  if(res.ok&&e.request.mode==='navigate'&&url.pathname===new URL(self.registration.scope).pathname){
   await cache.put('./index.html',res.clone()).catch(()=>{})
  }
  return res
 }catch{
  return (await cache.match(file))||Response.error()
 }
})())}
