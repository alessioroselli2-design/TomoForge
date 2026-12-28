import {useEffect,useState,useCallback} from "react";
import {api} from "./api";
import {activeEquipment,deriveEquipment} from "./dynamicEquipment";
import {linkedEvolutionReferences} from "./cardEvolutions";
export default function useDynamicEquipment(attributes,characterId){
 let ids=[];
 try{if(characterId)ids=activeEquipment(attributes).map(e=>e.card_id).sort();}catch{}
 const [revision,setRevision]=useState(0);
 const refresh=useCallback(()=>setRevision(v=>v+1),[]);
 const scope=JSON.stringify([characterId,revision]);
 const [snapshot,setSnapshot]=useState(null);
 const loaded=snapshot?.scope===scope?snapshot.loaded:{};
 const pendingKey=JSON.stringify(ids.filter(id=>!Object.prototype.hasOwnProperty.call(loaded,id)));
 useEffect(()=>{
  if(!characterId||pendingKey==="[]")return;
  const controller=new AbortController(),request={signal:controller.signal,timeout:15000};
  Promise.all(JSON.parse(pendingKey).map(async id=>{
   try{
    const {data:card}=await api.get("/cards/"+encodeURIComponent(id),request);
    const refs=linkedEvolutionReferences(card);
    let reference;
    if(refs.length===1){const {data}=await api.get("/library/"+encodeURIComponent(refs[0]),request);reference=data;}
    return [id,{card,reference}];
   }catch{return [id,{error:true}];}
  })).then(rows=>{if(!controller.signal.aborted)setSnapshot(old=>({scope,loaded:{...(old?.scope===scope?old.loaded:{}),...Object.fromEntries(rows)}}));});
  return()=>controller.abort();
 },[scope,pendingKey,characterId]);
 // Reuse already verified cards when moving or removing equipment. Never show a
 // stale total for an unresolved card or after an explicit evolution refresh.
 return {...deriveEquipment(attributes,loaded,pendingKey==="[]"?"ready":"loading"),hasActive:ids.length>0,refresh};
}
