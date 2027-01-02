import React from "react";
import DynamicEquipmentPanel from "@/components/DynamicEquipmentPanel";
import { Shield, Sword, Swords, Hand, Gem, Package, ChevronDown, Plus, Search, X } from "lucide-react";
import { CardFront } from "@/components/TradingCard";
import { Button } from "@/components/ui/button";
import { api, artworkUrl } from "@/lib/api";
import { toast } from "sonner";
import { equipmentSlots, equipmentState, isEquipmentCard, inEquipmentInventory, canFitEquipment, assignedEquipmentSlot, equipCard, unequipCard } from "@/lib/characterEquipment";

const icons={armor:Shield,main:Sword,off:Hand,worn:Gem,ready1:Package,ready2:Package};
const types={weapon:"Arma",armor:"Armatura o scudo",item:"Oggetto"};
const field="w-full min-h-11 bg-input border border-border px-3 py-2 text-base";
const labelOf=id=>equipmentSlots.find(s=>s.id===id)?.label;
const basicValue=v=>["string","number"].includes(typeof v)?String(v):"";
function ArtworkThumb({card,Icon,large=false}){
 const [failed,setFailed]=React.useState(false);
 const path=card?.artwork_path;
 React.useEffect(()=>setFailed(false),[path]);
 const url=path&&!failed?artworkUrl(path):null;
 return <div className={"relative overflow-hidden bg-obsidian/80 flex items-center justify-center "+(large?"aspect-[5/3]":"aspect-[4/3]")}>
  {url?<img src={url} alt="" loading="lazy" decoding="async" className="w-full h-full absolute inset-0 object-contain" onError={()=>setFailed(true)}/>:<Icon aria-hidden="true" className={large?"h-12 w-12 text-gold-deep/70":"h-8 w-8 text-gold-deep/70"}/>}
 </div>;
}
function QuickStats({card}){
 const a=card?.attributes||{};
 const rows=card?.type==="weapon"?[["Danno",a.danno],["Tipo",a.tipo_danno],["Proprietà",a.proprieta]]:
  card?.type==="armor"?[["CA della carta",a.classe_armatura],["Categoria",a.categoria]]:
  [["Rarità",a.rarita],["Categoria",a.categoria],["Sintonia richiesta",a.sintonia]];
 const values=rows.filter(([,v])=>basicValue(v));
 if(!values.length)return null;
 return <dl className="text-sm space-y-1 mt-2">{values.map(([k,v])=><div key={k} className="flex flex-wrap gap-x-2"><dt className="text-muted-foreground">{k}:</dt><dd className="break-words">{basicValue(v)}</dd></div>)}</dl>;
}
export default function EquipmentPlayPanel({attributes,disabled,onChange,dynamic,sourceRefs=[]}){
 const [open,setOpen]=React.useState(false),[status,setStatus]=React.useState("idle"),[cards,setCards]=React.useState([]),[attempt,setAttempt]=React.useState(0);
 const [slot,setSlot]=React.useState(null),[candidate,setCandidate]=React.useState(null),[choosing,setChoosing]=React.useState(false);
 const [showCard,setShowCard]=React.useState(false),[search,setSearch]=React.useState(""),[onlyOwned,setOnlyOwned]=React.useState(true),[limit,setLimit]=React.useState(12);
 const [addToInventory,setAddToInventory]=React.useState(false),[move,setMove]=React.useState(false);
 let equipment={},error="";
 try{equipment=equipmentState(attributes)}catch(e){error=e.message;}
 const blocked=disabled||Boolean(error);
 React.useEffect(()=>{
  if(!open)return;
  const controller=new AbortController();
  setStatus("loading");setCards([]);
  // One read of the existing collection on demand. No additional backend or polling.
  api.get("/cards",{timeout:15000,signal:controller.signal}).then(({data})=>{
   if(!Array.isArray(data))throw Error("Risposta non valida");
   if(!controller.signal.aborted){setCards(data.filter(isEquipmentCard));setStatus("ready");}
  }).catch(()=>{if(!controller.signal.aborted)setStatus("error");});
  return()=>controller.abort();
 },[open,attempt]);
 const current=slot?equipment[slot]:null;
 const cardFor=id=>cards.find(c=>c.id===id);
 const currentCard=current?cardFor(current.card_id):null;
 const chooseSlot=id=>{
  setSlot(id);setCandidate(null);setChoosing(!equipment[id]);setShowCard(false);setSearch("");setLimit(12);setAddToInventory(false);setMove(false);
 };
 const clearSelection=()=>{setSlot(null);setCandidate(null);setChoosing(false);setShowCard(false);};
 const chooseCard=card=>{setCandidate(card);setShowCard(false);setAddToInventory(false);setMove(false);};
 const owned=candidate&&inEquipmentInventory(attributes,candidate);
 const previous=candidate&&!error?assignedEquipmentSlot(attributes,candidate.id):null;
 const fit=cards.filter(c=>canFitEquipment(slot,c)&&c.id!==current?.card_id&&(!onlyOwned||inEquipmentInventory(attributes,c))&&c.name.toLocaleLowerCase("it").includes(search.trim().toLocaleLowerCase("it")));
 const apply=(fn,message)=>{if(blocked)return false;try{const patch=fn(attributes);if(Object.keys(patch).length)onChange(patch);toast.success(message);return true;}catch(e){toast.error(e.message);return false;}};
 const equip=()=>{if(candidate&&apply(a=>equipCard(a,slot,candidate,{addToInventory,move}),candidate.name+" equipaggiato")){setCandidate(null);setChoosing(false);setShowCard(false);}};
 return <section className="border border-gold-deep/65 bg-obsidian/50" data-testid="equipment-play">
  <button type="button" aria-expanded={open} className="w-full flex items-center gap-3 p-4 text-left" onClick={()=>{setOpen(v=>!v);clearSelection();}}>
   <Swords className="w-6 h-6 shrink-0 text-gold"/><div className="min-w-0 flex-1"><h3 className="font-heading text-xl text-gold">Armeria del personaggio</h3><p className="text-sm text-muted-foreground">{Object.keys(equipment).length?Object.keys(equipment).length+(Object.keys(equipment).length===1?" carta equipaggiata":" carte equipaggiate"):"Equipaggiamento visuale"}</p></div>{dynamic&&<div className="text-right shrink-0"><span className="block text-xs text-muted-foreground">CA</span><strong className="text-2xl font-heading text-gold tabular-nums" aria-live="polite" data-testid="equipment-ca">{dynamic.ac??"—"}</strong></div>}<ChevronDown className={"w-5 h-5 text-gold shrink-0 "+(open?"rotate-180":"")}/>
  </button>
  {open&&<div className="border-t border-gold-deep/30 p-3 sm:p-4 space-y-4">
   {error&&<p role="alert" className="text-sm text-crimson">{error}</p>}

   <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
    {equipmentSlots.map(s=>{
     const entry=equipment[s.id],card=entry&&cardFor(entry.card_id),Icon=icons[s.id],active=slot===s.id;
     const effect=dynamic?.rows.find(r=>r.slot===s.id);
     const summary=effect?[
      effect.kind==="armor"&&effect.ac!=null?"CA "+effect.ac:"",
      effect.kind==="shield"&&effect.shield!=null?"CA +"+effect.shield:"",
      effect.kind==="weapon"&&effect.attack!=null?"Attacco "+(effect.attack>=0?"+":"")+effect.attack:"",
      effect.forMin!=null?"FOR ≥ "+effect.forMin:"",
      effect.cosMin!=null?"COS ≥ "+effect.cosMin:"",
      ...["des","int","sag","car"].map(key=>effect[key+"Min"]!=null?key.toUpperCase()+" ≥ "+effect[key+"Min"]:""),
      effect.extraAc!=null?"CA +"+effect.extraAc:"",
      effect.resistances?.length?"Resistenze":"",
      effect.requiresAttunement&&!effect.attuned?"Sintonia da confermare":""
     ].filter(Boolean).join(" · "):"";
     return <button key={s.id} type="button" disabled={blocked} aria-pressed={active} aria-label={s.label+(entry?": "+entry.name:": spazio libero")} onClick={()=>chooseSlot(s.id)} className={"text-left border bg-card min-w-0 disabled:opacity-60 "+(active?"border-gold ring-1 ring-gold/60":"border-gold-deep/40")}>
      <div className="relative"><ArtworkThumb card={card} Icon={Icon}/>{!entry&&<Plus className="absolute w-4 h-4 right-2 bottom-2 text-gold"/>}</div>
      <div className="px-2 py-2 border-t border-gold-deep/30"><span className="block text-xs text-gold font-label">{s.label}</span><strong className="block text-sm mt-1 break-words leading-snug">{entry?entry.name:"Spazio libero"}</strong>{summary&&<p className="mt-1 text-xs text-gold break-words">{summary}</p>}{entry&&status==="ready"&&!card&&<p className="text-xs text-muted-foreground mt-1">Carta non disponibile nella collezione</p>}</div>
     </button>;
    })}
   </div>
   {status==="loading"&&<p role="status" className="text-sm text-muted-foreground">Caricamento delle carte…</p>}
   {status==="error"&&<div role="alert" className="text-sm space-y-2"><p>Non riesco a caricare la collezione. L’equipaggiamento salvato resta disponibile.</p><Button type="button" variant="outline" onClick={()=>setAttempt(a=>a+1)}>RIPROVA</Button></div>}
   {slot&&<div className="border border-gold-deep/50 p-3 space-y-3">
    <div className="flex items-center justify-between gap-2"><h4 className="font-heading text-lg text-gold">{labelOf(slot)}</h4><Button type="button" variant="outline" size="sm" aria-label="Chiudi spazio equipaggiamento" onClick={clearSelection}><X className="w-4 h-4"/></Button></div>
    {!choosing&&current&&<>
     <div className="flex items-start gap-3">
      <div className="w-24 shrink-0"><ArtworkThumb card={currentCard} Icon={icons[slot]} large/></div>
      <div className="flex-1 min-w-0"><h5 className="font-heading text-xl text-gold break-words">{current.name}</h5><p className="text-sm text-muted-foreground">{types[current.type]}</p><QuickStats card={currentCard}/></div>
     </div>
     {currentCard&&<><Button type="button" variant="outline" aria-expanded={showCard} onClick={()=>setShowCard(v=>!v)}>{showCard?"NASCONDI CARTA":"MOSTRA CARTA ORIGINALE"}</Button>{showCard&&<div className="mx-auto max-w-[300px]"><CardFront card={currentCard}/></div>}</>}
     <div className="flex flex-wrap gap-2"><Button type="button" disabled={blocked||status!=="ready"} onClick={()=>{setChoosing(true);setShowCard(false);}}>CAMBIA CARTA</Button><Button type="button" variant="outline" disabled={blocked} onClick={()=>{if(apply(a=>unequipCard(a,slot),"Carta riposta nell’inventario"))clearSelection();}}>RIPONI</Button></div>
    </>}
    {choosing&&!candidate&&<>
     <label className="flex items-center gap-2 border border-border px-3 min-h-11"><Search className="w-4 h-4 text-gold shrink-0"/><input aria-label="Cerca equipaggiamento" value={search} onChange={e=>{setSearch(e.target.value);setLimit(12);}} className="w-full min-w-0 bg-transparent outline-none text-base" placeholder="Cerca una carta…"/></label>
     <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyOwned} onChange={e=>{setOnlyOwned(e.target.checked);setLimit(12);}}/> Solo carte nell’equipaggiamento della scheda</label>
     {status==="ready"&&<>{fit.length===0&&<p className="text-sm text-muted-foreground">{onlyOwned?"Nessuna carta corrispondente. Disattiva il filtro per scegliere nella collezione.":"Nessuna carta adatta trovata nella collezione."}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{fit.slice(0,limit).map(card=><button type="button" key={card.id} disabled={blocked} onClick={()=>chooseCard(card)} className="border border-gold-deep/40 bg-card p-2 text-left min-w-0 disabled:opacity-50"><ArtworkThumb card={card} Icon={card.type==="weapon"?Sword:card.type==="armor"?Shield:Package}/><strong className="block mt-2 text-gold text-sm break-words">{card.name}</strong><span className="text-xs text-muted-foreground">{types[card.type]}</span></button>)}</div>
      {fit.length>limit&&<Button type="button" variant="outline" onClick={()=>setLimit(n=>n+12)}>MOSTRA ALTRE CARTE</Button>}</>}
     {current&&<Button type="button" variant="outline" onClick={()=>setChoosing(false)}>ANNULLA</Button>}
    </>}
    {choosing&&candidate&&<>
     <Button type="button" variant="outline" size="sm" onClick={()=>{setCandidate(null);setShowCard(false);}}>TORNA ALLE CARTE</Button>
     <div className="border border-gold-deep/40 bg-card p-3"><ArtworkThumb card={candidate} Icon={icons[slot]} large/><h5 className="mt-2 font-heading text-xl text-gold break-words">{candidate.name}</h5><QuickStats card={candidate}/></div>
     <Button type="button" variant="outline" aria-expanded={showCard} onClick={()=>setShowCard(v=>!v)}>{showCard?"NASCONDI CARTA":"MOSTRA CARTA ORIGINALE"}</Button>
     {showCard&&<div className="mx-auto max-w-[300px]"><CardFront card={candidate}/></div>}
     {!owned&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={addToInventory} onChange={e=>setAddToInventory(e.target.checked)} disabled={blocked}/> Aggiungi anche all’equipaggiamento del personaggio.</label>}
     {previous&&previous!==slot&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={move} onChange={e=>setMove(e.target.checked)} disabled={blocked}/> Sposta la carta da {labelOf(previous)}.</label>}
     {current&&<p className="text-sm text-muted-foreground">{current.name} resterà nell’inventario, ma non sarà più equipaggiato qui.</p>}
     <Button type="button" className="w-full bg-gold text-obsidian" disabled={blocked||(!owned&&!addToInventory)||(previous&&previous!==slot&&!move)} onClick={equip}>{current?"SOSTITUISCI CARTA":"EQUIPAGGIA CARTA"}</Button>
    </>}
   </div>}

   <DynamicEquipmentPanel dynamic={dynamic} disabled={blocked} onChange={onChange} attributes={attributes} sourceRefs={sourceRefs}/>
   <p className="text-xs text-muted-foreground">Gli spazi rapidi organizzano le carte senza limitare l’inventario. Salva la sessione per conservare l’equipaggiamento visuale.</p>
  </div>}
 </section>;
}

