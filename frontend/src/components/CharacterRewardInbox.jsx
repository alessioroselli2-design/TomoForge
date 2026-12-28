import React from "react";
import {Gift,LockKeyhole,Sparkles} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {Button} from "@/components/ui/button";
import {api} from "@/lib/api";
import {readDirectRewards,subscribeDirectRewards,completeDirectReward} from "@/lib/directRewards";

export default function CharacterRewardInbox({characterId,onOpenCard,disabled=false}){
 const owner=useAuth()?.user?.user_id;
 const [rows,setRows]=React.useState([]),[error,setError]=React.useState(""),[busy,setBusy]=React.useState(""),[lastReceived,setLastReceived]=React.useState("");
 const lock=React.useRef(false);
 React.useEffect(()=>{
  setRows([]);setError("");setLastReceived("");
  if(!owner||!characterId)return;
  const refresh=()=>{try{setRows(readDirectRewards(owner).filter(r=>r.characterId===characterId));}catch(e){setError(e.message);}};
  refresh();return subscribeDirectRewards(owner,refresh);
 },[owner,characterId]);
 const receive=async row=>{
  if(lock.current||disabled)return;
  lock.current=true;setBusy(row.token);setError("");
  try{
   const fresh=readDirectRewards(owner).find(r=>r.token===row.token&&r.characterId===characterId);
   if(!fresh||!["pending","ready"].includes(fresh.state))return;
   const reveal=fresh.state==="ready";
   const {data}=await api.post(reveal?"/rewards/mystery/reveal":fresh.mystery?"/rewards/mystery/claim":"/rewards/claim",{token:reveal?fresh.revealToken:fresh.token},{timeout:20000});
   completeDirectReward(owner,fresh.token,reveal?"reveal":"claim",data);
   setLastReceived(fresh.token);
  }catch(e){setError(typeof e?.response?.data?.detail==="string"?e.response.data.detail:"Ricezione non confermata. Puoi riprovare senza duplicare le carte.");}
  finally{lock.current=false;setBusy("");}
 };
 if(!rows.length&&!error)return null;
 const active=rows.filter(r=>r.state!=="received"||r.token===lastReceived),received=rows.filter(r=>r.state==="received"&&r.token!==lastReceived);
 const renderRow=row=>{
  const pending=row.state==="pending",ready=row.state==="ready",sealed=row.state==="sealed";
  const expired=(pending&&Date.now()/1000>=row.expires)||(ready&&Date.now()/1000>=row.revealExpires);
  return <article key={row.token} className="border border-gold-deep/40 p-3 space-y-2 bg-obsidian/35">
   <h4 className="text-gold font-heading break-words flex items-center gap-2">{(pending&&row.mystery||sealed)&&<LockKeyhole className="w-4 h-4 shrink-0"/>}{row.state==="received"&&row.mystery?row.cards[0]?.name:row.title}</h4>
   {pending&&!row.mystery&&row.names.length>1&&<p className="text-sm break-words">{row.names.join(" · ")}</p>}
   {row.mystery&&row.state!=="received"&&row.hint&&<p className="text-sm break-words">{row.hint}</p>}
   {row.state==="received"&&<p className="text-sm text-gold">Ritirata · Carta nella collezione</p>}
   {sealed&&<p className="text-sm text-muted-foreground">Mistero sigillato. Attendi il Master.</p>}
   {expired?<p className="text-sm text-muted-foreground">Consegna scaduta. Chiedi al Master una nuova ricompensa.</p>:(pending||ready)&&<Button type="button" className="w-full min-h-11 bg-gold text-obsidian whitespace-normal" disabled={disabled||Boolean(busy)} onClick={()=>receive(row)}>{ready?<Sparkles className="w-4 h-4"/>:<Gift className="w-4 h-4"/>}{busy===row.token?"ATTENDI…":ready?"RIVELA LA CARTA":"RITIRA RICOMPENSA"}</Button>}
   {row.cards.map(c=><button type="button" key={c.id} className="block min-h-10 text-gold underline text-sm break-words text-left" onClick={()=>onOpenCard(c.id)} disabled={disabled}>Apri carta: {c.name}</button>)}
  </article>;
 };
 return <section data-testid="direct-reward-inbox" className="border border-gold-deep/60 bg-obsidian/50 p-3 space-y-3">
  <h3 className="font-heading text-xl text-gold flex items-center gap-2"><Gift className="w-5 h-5"/> Ricompense {active.length>0&&<span className="text-sm">({active.length})</span>}</h3>
  {active.map(renderRow)}
  {received.length>0&&<details><summary className="cursor-pointer text-gold text-sm min-h-10">Ricompense ritirate ({received.length})</summary><div className="space-y-2">{received.map(renderRow)}</div></details>}
  {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
 </section>;
}
