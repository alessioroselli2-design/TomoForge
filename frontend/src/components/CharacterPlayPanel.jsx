import ClassFeaturesPanel from "@/components/ClassFeaturesPanel";
import useClassPlayCatalog from "@/lib/useClassPlayCatalog";
import {managedClassResource,classFeatures,matchesFeature,classContext} from "@/lib/classFeatures";
import React from "react";
import {useNavigate,useLocation} from "react-router-dom";
import { Heart, Shield, Moon, Sun, Plus, Minus, Save, Swords, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gameVitals,gameNumber,gameResources,changeVitals,changeResource,addGameResource,removeGameResource,restGame } from "@/lib/characterPlay";
import { toast } from "sonner";
import {starryEligibility,sharedWildShape,adjustWildShape} from "@/lib/starryForm";
import {isWildShapeResource} from "@/lib/wildShapeResource";
import TurnActionsPanel from "@/components/TurnActionsPanel";
import LivingCardsPanel from "@/components/LivingCardsPanel";
import StarryFormPanel from "@/components/StarryFormPanel";
import EquipmentPlayPanel from "@/components/EquipmentPlayPanel";
import CharacterRewardInbox from "@/components/CharacterRewardInbox";
import CharacterEvolutionInbox from "@/components/CharacterEvolutionInbox";

const field="w-full rounded-none bg-input border-border";
const recoveries=[["manuale","Manuale"],["breve","Riposo breve o lungo"],["lungo","Riposo lungo"]];
function Counter({label,used,total,onChange,disabled}){
 return <div className="flex items-center gap-2">
  <button type="button" aria-label={"Usa "+label} disabled={disabled||used>=total} onClick={()=>onChange(1)} className="h-10 w-10 shrink-0 border border-gold-deep/60 text-gold disabled:opacity-30"><Minus className="mx-auto w-4 h-4"/></button>
  <span className="min-w-[48px] text-center text-lg text-gold tabular-nums" aria-label={label+" disponibili"}>{total-used}/{total}</span>
  <button type="button" aria-label={"Recupera "+label} disabled={disabled||used===0} onClick={()=>onChange(-1)} className="h-10 w-10 shrink-0 border border-gold-deep/60 text-gold disabled:opacity-30"><Plus className="mx-auto w-4 h-4"/></button>
 </div>;
}
export default function CharacterPlayPanel({attributes,dirty,busy,onChange,onSave,onDiscard,onReload,conflict,characterId,dynamic,sourceRefs,demo=false,demoCatalog=null,demoSpells=[]}){
 const navigate=useNavigate(),location=useLocation();
 const [amount,setAmount]=React.useState("1");
 const [name,setName]=React.useState("");
 const [total,setTotal]=React.useState("1");
 const [recovery,setRecovery]=React.useState("manuale");
 const [confirmRest,setConfirmRest]=React.useState(null);
 const [confirmRemove,setConfirmRemove]=React.useState(null);
 const hp=gameVitals(attributes);
 const cls=classContext(attributes,sourceRefs);
 const catalogState=useClassPlayCatalog(cls?.edition??"2014",!demo&&["rogue","paladin","monk"].includes(cls?.id)&&cls?.edition==="2014");
 const catalog=demo?demoCatalog:catalogState.data;
 let managedShape=false;
 if(starryEligibility(attributes,sourceRefs).ok){try{sharedWildShape(attributes);managedShape=true;}catch{}}
 const resources=gameResources(attributes).filter(r=>(!managedShape||!isWildShapeResource(r.name))&&!managedClassResource(attributes,r,sourceRefs));
 const validAmount=gameNumber(amount)!==null;
 const apply=fn=>{try{onChange(fn(attributes));}catch(e){toast.error(e.message);}};
 const add=()=>{try{if(classFeatures(attributes,sourceRefs).some(f=>Object.hasOwn(f,"total")&&matchesFeature(f,{nome:name})))throw Error("Questa risorsa è già gestita dal pannello dei privilegi.");if(managedShape&&isWildShapeResource(name))throw Error("La Forma Selvatica e Siderale condividono già il contatore nella trasformazione.");const patch=addGameResource(attributes,{id:globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2),name,total,recovery});onChange(patch);setName("");setTotal("1");setRecovery("manuale");}catch(e){toast.error(e.message);}};
 const controlsDisabled=busy||conflict;
 return <section data-testid="character-play" className="no-print mt-6 space-y-4 border border-gold-deep/65 bg-card/85 p-4 sm:p-6">
  <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-label tracking-widest text-[10px] text-gold">MODALITÀ GIOCO</p><h2 className="font-heading text-2xl text-gold">Il tuo personaggio in sessione</h2></div><Swords className="w-7 h-7 text-gold" aria-hidden="true"/></div>
  <p className="text-sm text-muted-foreground">{demo?"Prova le stesse funzioni di gioco della scheda reale. Nessuna modifica viene salvata.":"Usa i contatori durante il gioco e salva insieme tutte le modifiche. I valori massimi, la classe e le fonti della scheda non vengono cambiati."}</p>
  {!demo&&<><CharacterEvolutionInbox key={"evolution:"+characterId} characterId={characterId} disabled={busy} onApplied={dynamic?.refresh} onOpenCard={id=>{if(dirty&&!window.confirm("Ci sono modifiche non salvate. Uscire dalla scheda?"))return;navigate("/carta/"+encodeURIComponent(id));}}/>
  <CharacterRewardInbox key={characterId} characterId={characterId} disabled={busy} onOpenCard={id=>{if(dirty&&!window.confirm("Ci sono modifiche non salvate. Uscire dalla scheda?"))return;navigate("/carta/"+encodeURIComponent(id));}}/>
  <Button type="button" data-testid="receive-reward-character" variant="outline" className="w-full border-gold-deep/60 text-gold" disabled={busy} onClick={()=>{if(dirty&&!window.confirm("Ci sono modifiche non salvate. Uscire dalla scheda?"))return;navigate("/ricompense?from="+encodeURIComponent(location.pathname));}}><Gift className="w-4 h-4 mr-2"/> RICEVI TRAMITE LINK</Button></>}
  <div className="grid gap-3 sm:grid-cols-2">
   <div className="border border-border bg-obsidian/50 p-4">
    <h3 className="flex items-center gap-2 text-gold font-heading"><Heart className="w-5 h-5"/> {hp.form?"PF · "+hp.form:"Punti ferita"}</h3>
    <p className="text-4xl font-heading mt-3 tabular-nums" data-testid="play-hp">{hp.current??"—"} <span className="text-lg text-muted-foreground">/ {hp.max??"—"}</span></p>
    {hp.max>0&&<div role="progressbar" aria-label="Punti ferita" aria-valuenow={hp.current} aria-valuemax={hp.max} aria-valuemin={0} className="h-2 bg-secondary mt-2"><div className="h-full bg-red-700" style={{width:100*hp.current/hp.max+"%"}}/></div>}
    {hp.form&&<p className="text-xs text-gold mt-2">PF della forma normale conservati: {hp.base.current}/{hp.base.max}.</p>}
    {hp.assumed&&<p className="text-xs text-muted-foreground mt-2">PF attuali non impostati: la partenza è a vita piena.</p>}
    {(!hp.max)&&<p className="text-xs text-muted-foreground mt-2">Imposta i PF massimi con Modifica dati.</p>}
   </div>
   <div className="border border-border bg-obsidian/50 p-4">
    <h3 className="flex items-center gap-2 text-gold font-heading"><Shield className="w-5 h-5"/> PF temporanei</h3>
    <p data-testid="play-temp-hp" className="text-4xl font-heading mt-3 tabular-nums">{hp.temporary}</p><p className="text-xs text-muted-foreground mt-2">I danni consumano prima questi punti.</p>
   </div>
  </div>
  <div className="space-y-2"><label className="text-sm text-gold" htmlFor="play-amount">Quantità</label><Input id="play-amount" data-testid="play-amount" type="number" inputMode="numeric" min="0" max="9999" step="1" value={amount} onChange={e=>setAmount(e.target.value)} className={field+" max-w-[130px]"}/>
   <div className="flex flex-wrap gap-2">
    <Button type="button" data-testid="play-damage" disabled={controlsDisabled||!validAmount||!hp.max} onClick={()=>apply(a=>changeVitals(a,"damage",amount))} className="bg-red-900 text-white">SUBISCI DANNI</Button>
    <Button type="button" data-testid="play-heal" disabled={controlsDisabled||!validAmount||!hp.max} onClick={()=>apply(a=>changeVitals(a,"heal",amount))} className="bg-gold text-obsidian">CURA</Button>
    <Button type="button" variant="outline" disabled={controlsDisabled||!validAmount||!hp.max} onClick={()=>apply(a=>changeVitals(a,"current",amount))}>IMPOSTA PF ATTUALI</Button>
    <Button type="button" variant="outline" data-testid="play-set-temp" disabled={controlsDisabled||!validAmount} onClick={()=>apply(a=>changeVitals(a,"temporary",amount))}>IMPOSTA PF TEMPORANEI</Button>
   </div><p className="text-xs text-muted-foreground">I PF temporanei vengono sostituiti, non sommati.</p>
  </div>
  {catalogState.status==="error"&&<Button type="button" variant="outline" onClick={catalogState.retry}>RIPROVA CARICAMENTO REGOLE</Button>}
  <TurnActionsPanel catalog={catalog} attributes={attributes} sourceRefs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
  <ClassFeaturesPanel catalog={catalog} attributes={attributes} sourceRefs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
  <StarryFormPanel attributes={attributes} sourceRefs={sourceRefs} disabled={controlsDisabled} onChange={onChange} dynamic={dynamic}/>
  <LivingCardsPanel demoCards={demo?demoSpells:undefined} attributes={attributes} sourceRefs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
  {!demo&&<EquipmentPlayPanel attributes={attributes} disabled={controlsDisabled} onChange={onChange} dynamic={dynamic}/>}
  <details className="border-t border-border pt-4">
   <summary className="cursor-pointer font-heading text-gold">Risorse manuali{resources.length?" ("+resources.length+")":""}</summary>
   <div className="mt-3 space-y-3">
   <p className="text-sm text-muted-foreground">Solo risorse non ancora gestite automaticamente.</p>
   {resources.map(row=><div key={row.index+":"+row.id} className="border border-border p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="min-w-0"><strong className="text-gold break-words">{row.name}</strong><p className="text-xs text-muted-foreground">{recoveries.find(([v])=>v===row.recovery)?.[1]}</p></div><Counter label={row.name} used={row.used} total={row.total} disabled={controlsDisabled} onChange={delta=>apply(a=>changeResource(a,row.index,delta))}/></div>
    {confirmRemove===row.index?<div className="mt-2 flex flex-wrap gap-2"><span className="text-sm">Rimuovere il contatore?</span><Button type="button" size="sm" disabled={controlsDisabled} onClick={()=>{apply(a=>removeGameResource(a,row.index));setConfirmRemove(null);}}>CONFERMA</Button><Button type="button" size="sm" variant="outline" onClick={()=>setConfirmRemove(null)}>ANNULLA</Button></div>:<button type="button" disabled={controlsDisabled} onClick={()=>setConfirmRemove(row.index)} className="mt-2 text-xs text-muted-foreground underline">Rimuovi contatore</button>}
   </div>)}
   <div className="border border-gold-deep/30 p-3 space-y-2">
    <label className="block text-xs text-gold" htmlFor="resource-name">Nome risorsa</label><Input id="resource-name" value={name} onChange={e=>setName(e.target.value)} maxLength={80} placeholder="Es. Ira" className={field}/>
    <div className="grid grid-cols-2 gap-2"><div><label className="text-xs text-gold" htmlFor="resource-total">Utilizzi massimi</label><Input id="resource-total" type="number" min="1" max="99" inputMode="numeric" value={total} onChange={e=>setTotal(e.target.value)} className={field}/></div><div><label className="text-xs text-gold" htmlFor="resource-recovery">Recupero</label><select id="resource-recovery" value={recovery} onChange={e=>setRecovery(e.target.value)} className="w-full bg-input border border-border h-10 text-sm">{recoveries.map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></div></div>
    <Button type="button" variant="outline" data-testid="play-add-resource" disabled={controlsDisabled||!name.trim()||!gameNumber(total,99)} onClick={add}><Plus className="w-4 h-4 mr-1"/> AGGIUNGI CONTATORE</Button>
   </div>
   </div>
  </details>
  <section className="border-t border-border pt-4 space-y-3">
   <h3 className="font-heading text-xl text-gold">Riposi</h3>
   <div className="flex flex-wrap gap-2"><Button type="button" data-testid="play-short-rest" variant="outline" disabled={controlsDisabled} onClick={()=>setConfirmRest("breve")}><Sun className="w-4 h-4 mr-2"/> RIPOSO BREVE</Button><Button type="button" data-testid="play-long-rest" variant="outline" disabled={controlsDisabled} onClick={()=>setConfirmRest("lungo")}><Moon className="w-4 h-4 mr-2"/> RIPOSO LUNGO</Button></div>
   {confirmRest&&<div className="border border-gold-deep/40 p-3 space-y-2"><p className="text-sm">{confirmRest==="lungo"?"Ripristina PF massimi, azzera PF temporanei e recupera le risorse e gli slot configurati per i riposi.":"Recupera soltanto slot e risorse configurati per il riposo breve. Inserisci manualmente le cure dei dadi vita."}</p>{attributes.trasformazione_attiva?.transformation==="starry"&&<p className="text-sm text-gold">Il riposo termina la Forma Siderale.</p>}<div className="flex gap-2"><Button type="button" disabled={controlsDisabled} onClick={()=>{apply(a=>{const pool=managedShape?sharedWildShape(a):null;const unified=pool?.merged?adjustWildShape(a):{};return {...unified,...restGame({...a,...unified},confirmRest,sourceRefs)};});setConfirmRest(null);}} className="bg-gold text-obsidian">CONFERMA RIPOSO</Button><Button type="button" variant="outline" onClick={()=>setConfirmRest(null)}>ANNULLA</Button></div></div>}
   <p className="text-xs text-muted-foreground">Le risorse speciali, i dadi vita e i recuperi parziali vanno gestiti secondo le regole del personaggio. Non vengono calcolati automaticamente.</p>
  </section>
  {!demo&&<div className="border-t border-gold-deep/40 pt-4 space-y-2">
   {conflict?<p role="alert" className="text-sm text-crimson">La versione salvata è cambiata. Ricarica la scheda prima di continuare: le modifiche locali non saranno sovrascritte automaticamente.</p>:<p role="status" className="text-sm text-gold">{busy?"Salvataggio…":dirty?"Modifiche della sessione da salvare":"Nessuna modifica in sospeso"}</p>}
   <div className="flex flex-wrap gap-2"><Button type="button" data-testid="play-save" disabled={controlsDisabled||!dirty} onClick={onSave} className="bg-gold text-obsidian"><Save className="w-4 h-4 mr-2"/> SALVA SESSIONE</Button>{dirty&&<Button type="button" variant="outline" disabled={busy} onClick={onDiscard}>ANNULLA MODIFICHE</Button>}{conflict&&<Button type="button" variant="outline" disabled={busy} onClick={onReload}>RICARICA SCHEDA</Button>}</div>
  </div>}
 </section>;
}





