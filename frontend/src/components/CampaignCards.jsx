import React from "react";
import {Link} from "react-router-dom";
import {BookOpen,Link2,Plus,Search,Unlink,RefreshCw,UserRound} from "lucide-react";
import {api,artworkUrl} from "@/lib/api";
import {CARD_TYPES,typeLabel,typeIcon} from "@/lib/cardTypes";
import {Button} from "@/components/ui/button";
import {CAMPAIGN_LIMITS} from "@/lib/campaigns";
import {campaignField,campaignButton,campaignOutline,campaignPanel} from "./CampaignSections";

function CardThumb({card}){
 const [failed,setFailed]=React.useState(false);
 const Icon=typeIcon(card.type);
 return <div className="w-16 h-16 shrink-0 overflow-hidden border border-gold-deep/35 bg-obsidian flex items-center justify-center">
  {card.artwork_path&&!failed?<img src={artworkUrl(card.artwork_path)} loading="lazy" alt="" className="w-full h-full object-cover" onError={()=>setFailed(true)}/>:<Icon className="w-6 h-6 text-gold/70"/>}
 </div>;
}
const match=(s,q)=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().includes(q);
export default function CampaignCards({campaign,onLink,onUnlink,initialType="all"}){
 const [collection,setCollection]=React.useState(null);
 const [error,setError]=React.useState("");
 const [retry,setRetry]=React.useState(0);
 const [search,setSearch]=React.useState("");
 const [type,setType]=React.useState(initialType);
 const [count,setCount]=React.useState(24);
 React.useEffect(()=>{
  const controller=new AbortController();
  setError("");setCollection(null);
  api.get("/cards",{signal:controller.signal,timeout:15000}).then(({data})=>{
   if(!Array.isArray(data))throw Error("Risposta non valida");
   if(!controller.signal.aborted)setCollection(data.filter(c=>c&&typeof c.id==="string"&&typeof c.name==="string"&&typeof c.type==="string"));
  }).catch(()=>{if(!controller.signal.aborted)setError("Collezione non disponibile. I collegamenti salvati restano intatti.");});
  return()=>controller.abort();
 },[retry]);
 const byId=new Map((collection||[]).map(c=>[c.id,c]));
 const linkedIds=new Set(campaign.cards.map(c=>c.id));
 const term=search.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const available=(collection||[]).filter(c=>!linkedIds.has(c.id)&&(type==="all"||c.type===type)&&match(c.name,term));
 return <section className={campaignPanel+" space-y-5"}>
  <h2 className="flex items-center gap-2 font-heading text-2xl text-gold"><Link2 className="w-5 h-5"/> Carte della campagna</h2>
  <p className="text-sm text-muted-foreground">Collega le carte della tua collezione. Rimuovere un collegamento non elimina la carta originale.</p>
  {campaign.cards.length===0&&<p className="text-sm text-muted-foreground">Nessuna carta collegata.</p>}
  <div className="grid gap-2 sm:grid-cols-2">{campaign.cards.map(ref=>{
   const live=byId.get(ref.id),card=live||ref;
   return <article key={ref.id} className="border border-gold-deep/35 bg-obsidian/60 p-3 flex gap-3">
    <CardThumb key={card.artwork_path||ref.id} card={card}/>
    <div className="flex-1 min-w-0">
     <p className="font-heading text-xl break-words">{card.name}</p>
     <p className="text-xs text-muted-foreground">{typeLabel(card.type)}{collection&&!live?" · Non presente nella collezione caricata":""}</p>
     <div className="flex flex-wrap gap-x-3 gap-y-2 items-center mt-2">
      {live&&<Link className="text-xs font-label text-gold underline" to={"/carta/"+encodeURIComponent(ref.id)}><BookOpen className="inline w-3.5 h-3.5 mr-1"/>CARTA</Link>}
      {live&&live.type==="character"&&<Link className="text-xs font-label text-gold underline" to={"/carta/"+encodeURIComponent(ref.id)+"/scheda"}><UserRound className="inline w-3.5 h-3.5 mr-1"/>SCHEDA</Link>}
      <button type="button" aria-label={"Scollega "+ref.name} className="text-xs text-red-300 inline-flex items-center gap-1 min-h-9" onClick={()=>onUnlink(ref.id)}><Unlink className="w-3.5 h-3.5"/>Scollega</button>
     </div>
    </div>
   </article>;
  })}</div>
  <div className="border-t border-gold-deep/30 pt-4 space-y-3">
   <h3 className="font-heading text-xl text-gold">Aggiungi dalla collezione</h3>
   {error?<div role="alert" className="space-y-2"><p className="text-sm text-red-300">{error}</p><Button className={campaignOutline} variant="outline" onClick={()=>setRetry(r=>r+1)}><RefreshCw/> RIPROVA</Button></div>:collection===null?<p role="status" className="text-sm text-gold">Caricamento delle carte…</p>:<>
    <div className="grid gap-2 sm:grid-cols-2">
     <label className="relative block"><Search className="absolute left-3 top-3 w-5 h-5 text-muted-foreground"/><input aria-label="Cerca carta da collegare" placeholder="Cerca una carta…" className={campaignField+" pl-10"} value={search} onChange={e=>{setSearch(e.target.value);setCount(24);}}/></label>
     <select aria-label="Categoria delle carte" className={campaignField} value={type} onChange={e=>{setType(e.target.value);setCount(24);}}><option value="all">Tutte le categorie</option>{CARD_TYPES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select>
    </div>
    {available.length===0&&<p className="text-sm text-muted-foreground">Nessuna carta disponibile per questa ricerca.</p>}
    <div className="grid gap-2 sm:grid-cols-2">{available.slice(0,count).map(card=><article key={card.id} className="flex items-center gap-3 border border-border/70 bg-obsidian/50 p-2"><CardThumb key={card.artwork_path||card.id} card={card}/><div className="min-w-0 flex-1"><p className="font-heading text-lg break-words">{card.name}</p><p className="text-xs text-muted-foreground">{typeLabel(card.type)}</p></div><Button type="button" aria-label={"Collega "+card.name} title={"Collega "+card.name} className={campaignButton+" px-3"} disabled={campaign.cards.length>=CAMPAIGN_LIMITS.cards} onClick={()=>onLink(card)}><Plus/></Button></article>)}</div>
    {available.length>count&&<Button type="button" variant="outline" className={campaignOutline+" w-full"} onClick={()=>setCount(n=>n+24)}>MOSTRA ALTRE ({available.length-count})</Button>}
   </>}
  </div>
 </section>;
}
