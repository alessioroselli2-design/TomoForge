import React from "react";
import { BookOpen, Sparkles, Hourglass, Shield, X, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardFront } from "@/components/TradingCard";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { sessionEffects, spellLevel, availableSpellSlots, knownSpell, spellDefaults, activateSpell, addCondition, endEffect, nextRound } from "@/lib/characterLivingCards";
import { STARRY_VARIANTS, isStarryEffect } from "@/lib/transformationState";

const conditions=["Accecato","Affascinato","Afferrato","Assordato","Avvelenato","Incapacitato","Incosciente","Invisibile","Paralizzato","Pietrificato","Prono","Spaventato","Stordito","Trattenuto"];
const field="w-full min-h-11 bg-input border border-border px-3 py-2 text-base";
const newId=()=>globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
const blank={mode:"manual",rounds:"1",concentration:false,note:"",slot:"",confirmKnown:false,confirmFree:false,replaceConcentration:false};
const levelLabel=l=>l===0?"Trucchetto":l===null?"Livello da verificare":"Livello "+l;
function Duration({value,set,instant=false,disabled}){
 return <div className="space-y-2">
  <label className="block text-sm text-gold">Durata in gioco<select aria-label="Durata in gioco" className={field} disabled={disabled} value={value.mode} onChange={e=>set({mode:e.target.value})}>
   {instant&&!value.concentration&&<option value="instant">Istantanea (nessun effetto attivo)</option>}
   <option value="manual">Fino a termine manuale</option><option value="rounds">Conto alla rovescia in round</option>
  </select></label>
  {value.mode==="rounds"&&<label className="block text-sm text-gold">Round rimanenti<input aria-label="Round rimanenti" className={field} type="number" min="1" max="999" inputMode="numeric" disabled={disabled} value={value.rounds} onChange={e=>set({rounds:e.target.value})}/></label>}
  <label className="block text-sm text-gold">Nota (facoltativa)<input className={field} maxLength={300} disabled={disabled} value={value.note} onChange={e=>set({note:e.target.value})} placeholder="Bersaglio o promemoria"/></label>
 </div>;
}
export default function LivingCardsPanel({attributes,disabled,onChange}){
 const [open,setOpen]=React.useState(false),[view,setView]=React.useState("effects");
 const [status,setStatus]=React.useState("idle"),[cards,setCards]=React.useState([]),[attempt,setAttempt]=React.useState(0);
 const [search,setSearch]=React.useState(""),[onlyKnown,setOnlyKnown]=React.useState(true),[limit,setLimit]=React.useState(12);
 const [selected,setSelected]=React.useState(null),[form,setForm]=React.useState(blank),[showCard,setShowCard]=React.useState(false);
 const [condition,setCondition]=React.useState(""),[custom,setCustom]=React.useState("");
 const patchForm=patch=>setForm(f=>({...f,...patch}));
 const chooseView=v=>{setView(v);setSelected(null);setShowCard(false);setForm(blank);setCondition("");setCustom("");};
 let effects=[],error="";
 try{effects=sessionEffects(attributes)}catch(e){error=e.message;}
 const concentration=effects.find(r=>r.concentration);
 React.useEffect(()=>{
  if(!open||view!=="spells")return;
  const controller=new AbortController();
  setStatus("loading");setCards([]);
  api.get("/cards",{params:{type:"spell"},timeout:15000,signal:controller.signal}).then(({data})=>{
   if(!Array.isArray(data))throw Error("Risposta non valida");
   if(!controller.signal.aborted){setCards(data.filter(c=>c?.type==="spell"&&typeof c.id==="string"&&typeof c.name==="string"));setStatus("ready");}
  }).catch(()=>{if(!controller.signal.aborted)setStatus("error");});
  return()=>controller.abort();
 },[open,view,attempt]);
 const chooseCard=card=>{
  const d=spellDefaults(card),level=spellLevel(card.attributes?.livello);
  setSelected(card);setShowCard(false);setForm({...blank,...d,slot:level>0?String(availableSpellSlots(attributes,level)[0]?.index??""):""});
 };
 const apply=(fn,success)=>{if(disabled||error)return;try{const patch=fn(attributes);if(Object.keys(patch).length)onChange(patch);if(success)toast.success(success);return true;}catch(e){toast.error(e.message);return false;}};
 const cast=()=>{
  if(apply(a=>activateSpell(a,selected,{...form,id:newId()}),selected.name+": incantesimo lanciato")){
   chooseView("effects");
  }
 };
 const add=()=>{if(apply(a=>addCondition(a,{...form,id:newId(),name:condition==="custom"?custom:condition}),"Condizione aggiunta"))chooseView("effects");};
 const visible=cards.filter(c=>(!onlyKnown||knownSpell(attributes,c))&&c.name.toLocaleLowerCase("it").includes(search.trim().toLocaleLowerCase("it")));
 const level=spellLevel(selected?.attributes?.livello),slots=availableSpellSlots(attributes,level);
 const blocked=disabled||Boolean(error);
 return <section className="border border-gold-deep/65 bg-obsidian/50" data-testid="living-cards">
  <button type="button" aria-expanded={open} onClick={()=>{setOpen(v=>!v);chooseView("effects");}} className="w-full flex items-center gap-3 p-4 text-left">
   <Sparkles className="w-6 h-6 shrink-0 text-gold"/><div className="min-w-0 flex-1"><h3 className="font-heading text-xl text-gold">Carte viventi</h3><p className="text-sm text-muted-foreground">{effects.length?effects.length+" effetti in gioco":"Lancia le carte del tuo grimorio"}</p></div><ChevronDown className={"w-5 h-5 text-gold shrink-0 "+(open?"rotate-180":"")}/>
  </button>
  {open&&<div className="space-y-4 border-t border-gold-deep/30 p-3 sm:p-4">
   {error&&<p role="alert" className="text-sm text-crimson">{error}</p>}
   <div className="grid grid-cols-2 gap-2"><Button type="button" variant={view==="effects"?"default":"outline"} onClick={()=>chooseView("effects")} className="min-h-11 whitespace-normal">EFFETTI ATTIVI</Button><Button type="button" variant={view==="spells"?"default":"outline"} onClick={()=>chooseView("spells")} className="min-h-11 whitespace-normal"><BookOpen className="w-4 h-4 mr-1"/> GRIMORIO</Button></div>
   {view==="effects"&&<>
    {concentration&&<div className="border border-gold-deep/50 p-3 text-sm text-gold"><Sparkles className="inline w-4 h-4 mr-1"/> Concentrazione: <strong>{concentration.name}</strong></div>}
    {!effects.length&&!error&&<p className="text-sm text-muted-foreground">Nessun effetto attivo.</p>}
    {effects.map(row=><article key={row.id} className="border border-gold-deep/40 p-3 bg-card">
     <div className="flex items-start gap-2">{row.kind==="spell"||isStarryEffect(row)?<Sparkles className="w-5 h-5 text-gold shrink-0"/>:<Shield className="w-5 h-5 text-gold shrink-0"/>}<div className="flex-1 min-w-0"><h4 className="font-heading text-lg text-gold break-words">{row.name}</h4><p className="text-xs text-muted-foreground">{isStarryEffect(row)?"Trasformazione · "+STARRY_VARIANTS[row.variant]:row.kind==="spell"?"Incantesimo":"Condizione"}{row.concentration?" · Concentrazione":""}</p></div><Button type="button" size="sm" variant="outline" aria-label={"Termina "+row.name} disabled={blocked} onClick={()=>apply(a=>endEffect(a,row.id))}><X className="w-4 h-4"/></Button></div>
     <p className="mt-2 text-sm"><Hourglass className="inline w-4 h-4 text-gold mr-1"/>{row.mode==="rounds"?row.remaining_rounds+" round rimanenti":"Termine manuale"}</p>
     {row.duration_label&&<p className="text-xs text-muted-foreground break-words">{row.duration_label}</p>}{row.note&&<p className="mt-1 text-sm break-words">{row.note}</p>}
    </article>)}
    <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={blocked||!effects.some(r=>r.mode==="rounds")} onClick={()=>apply(nextRound)}>AVANZA DI UN ROUND</Button><Button type="button" variant="outline" disabled={blocked} onClick={()=>chooseView("condition")}>+ CONDIZIONE</Button></div>
   </>}
   {view==="spells"&&!selected&&<>
    <label className="block text-sm text-gold">Cerca una carta<input aria-label="Cerca incantesimi" className={field} value={search} onChange={e=>{setSearch(e.target.value);setLimit(12);}} placeholder="Nome incantesimo"/></label>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyKnown} onChange={e=>{setOnlyKnown(e.target.checked);setLimit(12);}}/> Solo incantesimi nella scheda</label>
    {status==="loading"&&<p role="status" className="text-sm">Caricamento grimorio…</p>}
    {status==="error"&&<div role="alert">Non riesco a caricare le carte. <Button type="button" variant="outline" onClick={()=>setAttempt(a=>a+1)}>RIPROVA</Button></div>}
    {status==="ready"&&<>{!visible.length&&<p className="text-sm text-muted-foreground">{onlyKnown?"Nessuna carta corrispondente. Disattiva il filtro per vedere tutta la collezione.":"Nessuna carta incantesimo trovata nella collezione."}</p>}
    <div className="grid gap-2 sm:grid-cols-2">{visible.slice(0,limit).map(card=><button type="button" key={card.id} disabled={blocked} onClick={()=>chooseCard(card)} className="border border-gold-deep/40 bg-card p-3 text-left disabled:opacity-50"><span className="block font-heading text-lg text-gold break-words">{card.name}</span><span className="block text-xs text-muted-foreground">{levelLabel(spellLevel(card.attributes?.livello))}{typeof card.attributes?.scuola==="string"&&card.attributes.scuola?" · "+card.attributes.scuola:""}</span></button>)}</div>{visible.length>limit&&<Button type="button" variant="outline" onClick={()=>setLimit(n=>n+12)}>MOSTRA ALTRE CARTE</Button>}</>}
   </>}
   {view==="spells"&&selected&&<div className="space-y-3">
    <Button type="button" variant="outline" size="sm" onClick={()=>setSelected(null)}>TORNA AL GRIMORIO</Button>
    <div className="border border-gold-deep/65 p-4 bg-card"><h4 className="font-heading text-xl text-gold break-words">{selected.name}</h4><p className="text-sm text-muted-foreground">{levelLabel(level)}</p>{spellDefaults(selected).duration&&<p className="text-sm mt-2">Durata della carta: {spellDefaults(selected).duration}</p>}</div>
    <Button type="button" variant="outline" aria-expanded={showCard} onClick={()=>setShowCard(v=>!v)}>{showCard?"NASCONDI CARTA":"MOSTRA CARTA ORIGINALE"}</Button>
    {showCard&&<div className="mx-auto w-full max-w-[300px]"><CardFront card={selected}/></div>}
    {level===null?<p role="alert" className="text-sm">Il livello non è riconosciuto. Completa la carta prima di lanciarla.</p>:<>
     {!knownSpell(attributes,selected)&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.confirmKnown} disabled={blocked} onChange={e=>patchForm({confirmKnown:e.target.checked})}/> Confermo che il personaggio può lanciarlo secondo le sue regole.</label>}
     {level>0&&<><label className="block text-sm text-gold">Slot da consumare<select aria-label="Slot da consumare" className={field} value={form.slot} disabled={blocked} onChange={e=>patchForm({slot:e.target.value,confirmFree:false})}><option value="">Scegli uno slot</option>{slots.map(s=><option key={s.index} value={String(s.index)}>Livello {s.level} · {s.total-s.used} disponibili</option>)}<option value="free">Senza consumare slot (regole speciali)</option></select></label>
     {!slots.length&&<p className="text-xs text-muted-foreground">Nessuno slot utilizzabile. Controlla i contatori o le regole speciali.</p>}
     {form.slot==="free"&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.confirmFree} disabled={blocked} onChange={e=>patchForm({confirmFree:e.target.checked})}/> Confermo che questo lancio non consuma slot.</label>}</>}
     {level===0&&<p className="text-sm text-gold">Il trucchetto non consuma slot.</p>}
     <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.concentration} disabled={blocked} onChange={e=>patchForm({concentration:e.target.checked,mode:e.target.checked&&form.mode==="instant"?"manual":form.mode,replaceConcentration:false})}/> Richiede concentrazione</label>
     {form.concentration&&concentration&&<label className="flex items-start gap-2 text-sm text-gold"><input type="checkbox" checked={form.replaceConcentration} disabled={blocked} onChange={e=>patchForm({replaceConcentration:e.target.checked})}/> Termina la concentrazione precedente: {concentration.name}</label>}
     <Duration value={form} set={patchForm} instant disabled={blocked}/>
     <Button type="button" className="w-full bg-gold text-obsidian" disabled={blocked} onClick={cast}>LANCIA INCANTESIMO</Button>
    </>}
   </div>}
   {view==="condition"&&<div className="space-y-3">
    <label className="block text-sm text-gold">Condizione<select aria-label="Condizione" className={field} value={condition} onChange={e=>setCondition(e.target.value)} disabled={blocked}><option value="">Scegli condizione</option>{conditions.map(name=><option key={name}>{name}</option>)}<option value="custom">Effetto personalizzato</option></select></label>
    {condition==="custom"&&<label className="block text-sm text-gold">Nome effetto<input className={field} value={custom} disabled={blocked} maxLength={160} onChange={e=>setCustom(e.target.value)}/></label>}
    <Duration value={form} set={patchForm} disabled={blocked}/>
    <Button type="button" className="w-full bg-gold text-obsidian" disabled={blocked||!condition||(condition==="custom"&&!custom.trim())} onClick={add}>AGGIUNGI EFFETTO</Button>
   </div>}
   <p className="text-xs text-muted-foreground">Gestisci bersagli, durata e conseguenze secondo le regole del tavolo. Salva la sessione per conservare le modifiche; i riposi terminano la Forma Siderale ma non gli altri effetti.</p>
  </div>}
 </section>;
}

