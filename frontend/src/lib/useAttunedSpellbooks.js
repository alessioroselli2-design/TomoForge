import {useEffect,useState} from "react";
import {effectsConfig} from "./dynamicEquipment";
import {loadEquipmentCards} from "./dynamicEquipmentData";
import {verifiedAttunedSpellbooks} from "./verifiedSpellbookItems";
// Lazy: only reads the exact attuned cards when the player chooses a
// magical spellbook replacement. No unrelated inventory or DB write.
export default function useAttunedSpellbooks(attrs,enabled){
 const ids=enabled?effectsConfig(attrs).attuned.map(r=>r.id).sort():[];
 const key=JSON.stringify(ids),[data,setData]=useState(null);
 useEffect(()=>{
  if(!enabled||key==="[]"){setData(null);return;}
  const controller=new AbortController();
  loadEquipmentCards(JSON.parse(key),{signal:controller.signal}).then(rows=>{if(!controller.signal.aborted)setData({key,rows});});
  return()=>controller.abort();
 },[enabled,key]);
 const loaded=enabled&&data?.key===key?data.rows:{};
 return {loaded,status:enabled&&key!=="[]"&&data?.key!==key?"loading":"ready",choices:enabled?verifiedAttunedSpellbooks(attrs,loaded):[]};
}
