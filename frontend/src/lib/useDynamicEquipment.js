import {useEffect,useState,useCallback} from "react";
import {api} from "./api";
import {activeEquipment,effectsConfig,deriveEquipment} from "./dynamicEquipment";
import {linkedEvolutionReferences} from "./cardEvolutions";
export default function useDynamicEquipment(attributes,characterId){
 const enabled=effectsConfig(attributes).enabled;
 let ids=[];
 try{if(enabled)ids=activeEquipment(attributes).map(e=>e.card_id).sort();}catch{}
 const idsKey=JSON.stringify(ids);
 const [revision,setRevision]=useState(0);
 const refresh=useCallback(()=>setRevision(v=>v+1),[]);
 const key=JSON.stringify([characterId,idsKey,revision,enabled]);
 const [snapshot,setSnapshot]=useState(null);
 useEffect(()=>{
  if(!enabled){setSnapshot(null);return;}
  const controller=new AbortController(),request={signal:controller.signal,timeout:15000};
  Promise.all(JSON.parse(idsKey).map(async id=>{
   try{
    const {data:card}=await api.get("/cards/"+encodeURIComponent(id),request);
    const refs=linkedEvolutionReferences(card);
    let reference;
    if(refs.length===1){const {data}=await api.get("/library/"+encodeURIComponent(refs[0]),request);reference=data;}
    return [id,{card,reference}];
   }catch{return [id,{error:true}];}
  })).then(rows=>{if(!controller.signal.aborted)setSnapshot({key,loaded:Object.fromEntries(rows)});});
  return()=>controller.abort();
 },[key,enabled,idsKey]);
 const ready=!enabled||ids.length===0||snapshot?.key===key;
 return {...deriveEquipment(attributes,ready&&snapshot?.key===key?snapshot.loaded:{},ready?"ready":"loading"),refresh};
}
