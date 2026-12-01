import React from "react";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import {CardFront} from "@/components/TradingCard";
import {api} from "@/lib/api";
import {offlineKey, snapshotCards,saveOfflineDeck,prepareOfflineReader,imageBlob,MAX_DECK_BYTES,OFFLINE_OWNER_KEY} from "@/lib/offlineDecks";
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
export async function downloadDeckOffline(owner,deck,onProgress){
 if(!owner||!navigator.onLine)throw Error("Collegati a Internet prima di scaricare il mazzo");
 if(localStorage.getItem(OFFLINE_OWNER_KEY)!==owner||!localStorage.getItem("tf_token"))throw Error("Accedi nuovamente prima di scaricare");
 // Fetch once, only on explicit request. No background prefetch.
 const {data}=await api.get("/cards",{timeout:20000});
 const cards=snapshotCards(data,deck);
 await prepareOfflineReader();
 const {renderCardCanvas,renderCardBackCanvas}=await import("@/lib/cardExport");
 const stage=document.createElement("div");
 Object.assign(stage.style,{position:"fixed",left:"-99999px",top:"0",width:"340px",height:"476px",pointerEvents:"none"});
 stage.setAttribute("aria-hidden","true");document.body.appendChild(stage);
 const root=createRoot(stage);
 const snapshots=[];let bytes=0;
 const assertOwner=()=>{if(localStorage.getItem(OFFLINE_OWNER_KEY)!==owner||!localStorage.getItem("tf_token"))throw Error("Sessione cambiata: scaricamento annullato");};
 try{
  for(const [index,card] of cards.entries()){
   assertOwner();onProgress(index,cards.length);
   flushSync(()=>root.render(<CardFront key={card.id} card={card} exportMode/>));
   await nextFrame();
   const front=await imageBlob(await renderCardCanvas(stage,card));
   const back=await imageBlob(await renderCardBackCanvas(card));
   bytes+=front.size+back.size;
   if(bytes>MAX_DECK_BYTES)throw Error("Mazzo troppo grande: dividi le carte in mazzi più piccoli");
   snapshots.push({id:card.id,name:card.name||"Carta",type:card.type||"",description:card.description||"",story:card.story||"",front,back});
   onProgress(index+1,cards.length);
  }
  assertOwner();
  // One transaction replaces the previous version only after all cards succeed.
  await saveOfflineDeck({key:offlineKey(owner,deck.id),owner,id:deck.id,name:deck.name,savedAt:new Date().toISOString(),bytes,cards:snapshots});
 }finally{root.unmount();stage.remove();}
}
