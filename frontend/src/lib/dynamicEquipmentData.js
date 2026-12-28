import {api} from "./api";
import {linkedEvolutionReferences} from "./cardEvolutions";

// Only retrieve the exact equipped cards and their verified linked references.
// Used by both the session UI and export presentation.
export async function loadEquipmentCards(ids,{signal,timeout=15000}={}){
 const request={signal,timeout};
 const entries=await Promise.all([...new Set(ids)].map(async id=>{
  try{
   const {data:card}=await api.get("/cards/"+encodeURIComponent(id),request);
   const refs=linkedEvolutionReferences(card);
   let reference;
   if(refs.length===1){const {data}=await api.get("/library/"+encodeURIComponent(refs[0]),request);reference=data;}
   return [id,{card,reference}];
  }catch{return [id,{error:true}];}
 }));
 return Object.fromEntries(entries);
}
