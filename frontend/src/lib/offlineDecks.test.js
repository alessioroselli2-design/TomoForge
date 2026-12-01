import {snapshotCards,offlineKey,markOfflineOwner,OFFLINE_OWNER_KEY} from "./offlineDecks";
test("snapshot contains every member in deck order without duplicates",()=>{
 const cards=[{id:"a"},{id:"b"}];
 expect(snapshotCards(cards,{cardIds:["b","a","b"]})).toEqual([cards[1],cards[0]]);
 expect(()=>snapshotCards(cards,{cardIds:["a","missing"]})).toThrow("non sono disponibili");
 expect(()=>snapshotCards(cards,{cardIds:[]})).toThrow("vuoto");
});
test("local copies are isolated by account and signout removes reader access marker",()=>{
 const store=new Map(),storage={setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 expect(offlineKey("a","deck")).not.toBe(offlineKey("b","deck"));
 markOfflineOwner("a",storage);expect(store.get(OFFLINE_OWNER_KEY)).toBe("a");
 markOfflineOwner(null,storage);expect(store.has(OFFLINE_OWNER_KEY)).toBe(false);
});
