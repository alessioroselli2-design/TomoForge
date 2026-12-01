/* Cache only the self-contained reader, never authenticated API/media data. */
const CACHE="tf-offline-reader-v1";
const READER="/offline.html";
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const response=await fetch(READER,{cache:"reload"});
 if(!response.ok||!(await response.clone().text()).includes('id="tf-offline-reader"'))throw Error("Reader unavailable");
 const cache=await caches.open(CACHE);await cache.put(READER,response);await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith("tf-offline-reader-")&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=="GET"||url.origin!==self.location.origin||request.mode!=="navigate")return;
 if(url.pathname!==READER&&url.pathname!=="/"&&url.pathname!=="/collezione")return;
 if(url.search||url.hash)return;
 event.respondWith((async()=>{
  try{return await fetch(request);}
  catch{
   const cached=await caches.match(READER,{cacheName:CACHE});
   return cached||Response.error();
  }
 })());
});
