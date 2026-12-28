import React from "react";
import {Sparkles} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {Button} from "@/components/ui/button";
import {api} from "@/lib/api";
import {readEvolutionProposals,subscribeEvolutions,evolutionPatch,evolutionHistory,markEvolutionApplied,evolutionModeLabel,manualSourceLabel,dynamicEvolutionLabel} from "@/lib/cardEvolutions";
export default function CharacterEvolutionInbox({characterId,onOpenCard,onApplied,disabled=false}){
 const owner=useAuth()?.user?.user_id;
 const [rows,setRows]=React.useState([]),[error,setError]=React.useState(""),[busy,setBusy]=React.useState(""),[last,setLast]=React.useState(null);
 const lock=React.useRef(false);
 React.useEffect(()=>{
  setRows([]);setError("");setLast(null);
  if(!owner||!characterId)return;
  const refresh=()=>{try{setRows(readEvolutionProposals(owner).filter(r=>r.characterId===characterId&&r.state==="pending"));}catch(e){setError(e.message);}};
  refresh();return subscribeEvolutions(owner,refresh);
 },[owner,characterId]);
 const accept=async row=>{
  if(lock.current||disabled)return;
  lock.current=true;setBusy(row.id);setError("");
  try{
   const fresh=readEvolutionProposals(owner).find(r=>r.id===row.id&&r.characterId===characterId&&r.state==="pending");
   if(!fresh)return;
   const path="/cards/"+encodeURIComponent(fresh.cardId);
   const {data:card}=await api.get(path,{timeout:20000});
   let progression;
   if(fresh.mode==="official"&&!evolutionHistory(card,true).some(e=>e.id===fresh.id)){
    const {data}=await api.get("/library/"+encodeURIComponent(fresh.manual.referenceId)+"/evolutions",{timeout:15000});
    progression=data?.progression;
   }
   const patch=evolutionPatch(card,fresh,progression);
   if(patch){
    const {data:saved}=await api.put(path,patch,{timeout:20000});
    if(saved?.id!==fresh.cardId||!evolutionHistory(saved,true).some(e=>e.id===fresh.id))throw Error("Salvataggio non confermato.");
   }
   markEvolutionApplied(owner,fresh.id);
   setLast(fresh);
   onApplied?.();
  }catch(e){setError(typeof e?.response?.data?.detail==="string"?e.response.data.detail:e.message||"Evoluzione non confermata: riprova.");}
  finally{lock.current=false;setBusy("");}
 };
 if(!rows.length&&!last&&!error)return null;
 return <section data-testid="evolution-inbox" className="border border-gold-deep/60 bg-obsidian/50 p-3 space-y-3">
  <h3 className="font-heading text-xl text-gold flex items-center gap-2"><Sparkles className="w-5 h-5"/> Evoluzioni {rows.length>0&&<span className="text-sm">({rows.length})</span>}</h3>
  {rows.map(row=><article key={row.id} className="border border-gold-deep/40 p-3 space-y-2 bg-obsidian/35">
   <h4 className="font-heading text-gold break-words">{row.cardName} · {row.stage}</h4>
   <p className="text-xs text-muted-foreground">{evolutionModeLabel(row)}{row.mode==="official"?" · "+manualSourceLabel(row.manual):""}</p>
   <p className="text-sm break-words">{row.power}</p>{row.dynamicEffect&&<p className="text-sm text-gold">{dynamicEvolutionLabel(row.dynamicEffect)}</p>}
   {row.event&&<p className="text-sm text-muted-foreground break-words">{row.event}</p>}
   <Button type="button" className="w-full min-h-11 bg-gold text-obsidian whitespace-normal" disabled={disabled||Boolean(busy)} onClick={()=>accept(row)}><Sparkles className="w-4 h-4"/>{busy===row.id?"ATTENDI…":"EVOLVI CARTA"}</Button>
  </article>)}
  {last&&<article className="border border-gold-deep/40 p-3 space-y-2"><p role="status" className="text-gold text-sm">Evoluzione applicata: {last.cardName}</p><Button type="button" variant="outline" className="w-full" disabled={disabled} onClick={()=>onOpenCard(last.cardId)}>APRI CARTA EVOLUTA</Button></article>}
  {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
 </section>;
}
