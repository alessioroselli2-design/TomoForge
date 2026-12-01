// Explicit local snapshots: no API responses or auth tokens enter Cache Storage.
export const OFFLINE_OWNER_KEY="tf_offline_owner_v1";
export const OFFLINE_DB="tf-offline-decks-v1";
export const OFFLINE_CACHE="tf-offline-reader-v1";
export const MAX_DECK_BYTES=50*1024*1024;
export const MAX_DECK_CARDS=100;
export function markOfflineOwner(owner,storage=localStorage){
 try{if(owner)storage.setItem(OFFLINE_OWNER_KEY,owner);else storage.removeItem(OFFLINE_OWNER_KEY);}catch{}
}
export function offlineKey(owner,id){return JSON.stringify([owner,id]);}
export function snapshotCards(cards,deck){
 const lookup=new Map(cards.map(c=>[c.id,c]));
 const ids=[...new Set(deck.cardIds)];
 if(!ids.length)throw Error("Il mazzo è vuoto");
 if(ids.length>MAX_DECK_CARDS)throw Error("Scarica mazzi fino a 100 carte per volta");
 if(ids.some(id=>!lookup.has(id)))throw Error("Alcune carte del mazzo non sono disponibili");
 return ids.map(id=>lookup.get(id));
}
export function openOfflineDB(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(OFFLINE_DB,1);
  request.onupgradeneeded=()=>{const store=request.result.createObjectStore("decks",{keyPath:"key"});store.createIndex("owner","owner");};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(Error("Archivio offline occupato"));
 });
}
export async function saveOfflineDeck(snapshot){
 const db=await openOfflineDB();
 try{
  await new Promise((resolve,reject)=>{
   const tx=db.transaction("decks","readwrite");
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error("Salvataggio annullato"));
   tx.objectStore("decks").put(snapshot);
  });
 }finally{db.close();}
}
export function imageBlob(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?.size?resolve(blob):reject(Error("Impossibile salvare la carta")),"image/jpeg",.9));
}
export async function prepareOfflineReader(){
 if(!("serviceWorker" in navigator)||!window.indexedDB||!window.caches)throw Error("La modalità offline non è supportata da questo browser");
 let timer;
 try{
  await Promise.race([(async()=>{
   await navigator.serviceWorker.register("/offline-worker.js",{scope:"/"});
   await navigator.serviceWorker.ready;
   const cache=await caches.open(OFFLINE_CACHE);
   if(!await cache.match("/offline.html"))throw Error("Lettore offline non disponibile");
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Preparazione offline non riuscita. Riprova online.")),20000);})]);
 }finally{clearTimeout(timer);}
}
