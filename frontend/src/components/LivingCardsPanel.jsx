import {magicalSecretsOptions,magicalSecretsGrants,magicalSecretsRecords,learnMagicalSecret} from "@/lib/magicalSecrets";
import {verifiedSpellMechanics} from "@/lib/verifiedSpellMechanics";
import {wizardBookEntries,wizardBookPlan,addWizardBookSpell,unprepareChoices,unprepareSpell,preparationWindow,wizardCapstonePlan,selectWizardCapstone} from "@/lib/spellbookRules";
import {spellLearningChoices} from "@/lib/spellLearningRules";
import {invocationSpell,invocationEffect} from "@/lib/warlockInvocations";
import {knownMetamagic,metamagicDefinitions,metamagicSpellModifier} from "@/lib/advancedClassRules";
import {arcanumFeature,gameClassContexts,subclassSpellAccess,spellClassCandidates,optionalSpellListsEnabled,setOptionalSpellLists} from "@/lib/classFeatures";
import React from "react";
import { BookOpen, Sparkles, Hourglass, Shield, X, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardFront } from "@/components/TradingCard";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { sessionEffects, cardSpellLevel, availableSpellSlots, knownSpell, prepareSpell, legacySpellClassChoices, additionalSpellClassChoices, assignKnownSpellClass, spellDefaults, spellCastingTime, ritualCastPlan, castingTimeRounds, castingDurationLabel, grantedFreeSpell, spellCastBlock, spellHealingPlan, resolveSpellHealing, starryChalicePlan, resolveStarryChalice, activateSpell, addCondition, endEffect, nextRound } from "@/lib/characterLivingCards";
import {ACTION_LABELS,turnState,gameRuleset} from "@/lib/turnActions";
import {gameSlots,gameSlotSummary,changeSlot} from "@/lib/characterPlay";
import { STARRY_VARIANTS, isStarryEffect } from "@/lib/transformationState";

const conditions=["Accecato","Affascinato","Afferrato","Assordato","Avvelenato","Incapacitato","Incosciente","Invisibile","Paralizzato","Pietrificato","Prono","Spaventato","Stordito","Trattenuto"];
const field="w-full min-h-11 bg-input border border-border px-3 py-2 text-base";
const newId=()=>globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
const blank={mode:"manual",rounds:"1",note:"",slot:"auto",reactionOutside:true};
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
export default function LivingCardsPanel({attributes,sourceRefs,catalog,disabled,onChange,demoCards,embedded=false,active=true}){
 const [open,setOpen]=React.useState(embedded),[view,setView]=React.useState(embedded?"spells":"effects");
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
  if(!active||!open||view!=="spells")return;
  if(demoCards!==undefined){setStatus("ready");return;}
  const controller=new AbortController();
  setStatus("loading");setCards([]);
  api.get("/cards",{params:{type:"spell"},timeout:15000,signal:controller.signal}).then(({data})=>{
   if(!Array.isArray(data))throw Error("Risposta non valida");
   if(!controller.signal.aborted){setCards(data.filter(c=>c?.type==="spell"&&typeof c.id==="string"&&typeof c.name==="string"));setStatus("ready");}
  }).catch(()=>{if(!controller.signal.aborted)setStatus("error");});
  return()=>controller.abort();
 },[active,open,view,attempt,demoCards]);
 const chooseCard=card=>{
  setSelected(card);setShowCard(false);setForm(blank);
 };
 const apply=(fn,success)=>{if(disabled||error)return;try{const patch=fn(attributes);if(Object.keys(patch).length)onChange(patch);if(success)toast.success(success);return true;}catch(e){toast.error(e.message);return false;}};
 const cast=(special=false,arcanum=false,invocation=false,extended={})=>{
  if(apply(a=>activateSpell(a,selected,{...form,...(healPlan&&form.healTarget?{healTarget:form.healTarget,healClass:healPlan.casters.length===1?healPlan.casters[0].id:form.healClass}:{}),slot:slots.some(s=>String(s.index)===form.slot)?form.slot:"auto",id:newId(),sourceRefs,catalog,arcanum,invocation,completedLongCast:Boolean(longRounds),...extended,...(special?{slot:"free",specialCast:true,freeFeature:freeGrant?.feature.id}:{})}),selected.name+": incantesimo lanciato"+(healPreview?" · "+healPreview.amount+" PF guarigione":"")+(chalicePreview?" · Calice: "+chalicePreview.amount+" PF":""))){
   chooseView("effects");
  }
 };
 const add=()=>{if(apply(a=>addCondition(a,{...form,id:newId(),name:condition==="custom"?custom:condition}),"Condizione aggiunta"))chooseView("effects");};
 const granted=(catalog?.subclassSpells||[]).filter(c=>subclassSpellAccess(attributes,c,cardSpellLevel(c),{catalog,sourceRefs}).length>0);
 const secretsGrants=magicalSecretsGrants(attributes,sourceRefs),secretsRecords=magicalSecretsRecords(attributes,{catalog,sourceRefs});
 const base=(catalog?.baseSpells||[]).filter(c=>spellClassCandidates(attributes,c,cardSpellLevel(c),{catalog,sourceRefs,learning:true}).some(k=>k.maxKnownLevel>=cardSpellLevel(c))||magicalSecretsOptions(attributes,c,{catalog,sourceRefs}).length>0);
 const spellKey=c=>c.name.trim().toLocaleLowerCase("it")+":"+cardSpellLevel(c);
 const all=new Map();
 for(const c of [...(demoCards??cards),...granted,...base])if(!all.has(spellKey(c)))all.set(spellKey(c),c);
 const bookKeys=new Set(wizardBookEntries(attributes,{catalog,sourceRefs}).map(r=>r.name.trim().toLocaleLowerCase("it")+":"+r.level));
 const visible=[...all.values()].filter(c=>(!onlyKnown||knownSpell(attributes,c,{catalog,sourceRefs})||bookKeys.has(spellKey(c))||invocationSpell(attributes,c,sourceRefs))&&c.name.toLocaleLowerCase("it").includes(search.trim().toLocaleLowerCase("it")));
 const optionalClasses=new Set((catalog?.baseSpellAccess||[]).flatMap(r=>r.optionalClasses||[]));
 const showOptional=gameClassContexts(attributes,sourceRefs).some(c=>optionalClasses.has(c.id)||c.id==="sorcerer"&&c.sub==="anima divina"&&optionalClasses.has("cleric")||c.id==="fighter"&&c.level>=3&&["cavaliere mistico","cavaliere arcano","eldritch knight"].includes(c.sub)&&optionalClasses.has("wizard")||c.id==="rogue"&&c.level>=3&&["mistificatore arcano","arcane trickster"].includes(c.sub)&&optionalClasses.has("wizard"));
 const stars=gameClassContexts(attributes,sourceRefs).find(c=>c.id==="druid"&&c.sub==="circolo delle stelle"&&c.level>=2);
 const land=gameClassContexts(attributes,sourceRefs).find(c=>c.id==="druid"&&c.sub==="circolo della terra"&&c.level>=3);
 const terrains=Array.from(new Set((catalog?.spellAccess||[]).filter(r=>r.terrain&&r.source?.edition==="2014").map(r=>r.terrain))).sort((a,b)=>a.localeCompare(b,"it"));
 const mechanics=verifiedSpellMechanics(selected,catalog);
 const level=cardSpellLevel(selected),slots=availableSpellSlots(attributes,level),rules=spellDefaults(mechanics),prepared=selected&&knownSpell(attributes,selected,{catalog,sourceRefs});
 const counters=gameSlots(attributes),summary=gameSlotSummary(attributes);
 const slotChoices=Array.from(slots.reduce((map,row)=>{const key=row.level+":"+(row.pact?"pact":"ordinary");const entry=map.get(key);if(entry)entry.available+=row.total-row.used;else map.set(key,{...row,available:row.total-row.used});return map;},new Map()).values());
 const blocked=disabled||Boolean(error);
 const time=spellCastingTime(mechanics);
 const ritualPlan=selected?ritualCastPlan(attributes,selected,{catalog,sourceRefs}):null;
 const ritualClass=ritualPlan?.casters.some(c=>c.id===form.ritualClass)?form.ritualClass:ritualPlan?.casters.length===1?ritualPlan.casters[0].id:"";
 const longRounds=time.kind==="long"&&gameRuleset(attributes,sourceRefs)==="2014"?castingTimeRounds(time):null;
 const healPlan=selected?spellHealingPlan(attributes,selected,slots.find(r=>String(r.index)===form.slot)?.level??slots[0]?.level??level,sourceRefs,catalog):null;
 let healPreview=null;try{if(healPlan&&form.healTarget)healPreview=resolveSpellHealing(attributes,selected,healPlan.level,{...form,healClass:healPlan.casters.length===1?healPlan.casters[0].id:form.healClass,catalog},sourceRefs);}catch{}
 const chalicePlan=selected?starryChalicePlan(attributes,selected,healPlan?.level??level,{sourceRefs,catalog}):null;
 let chalicePreview=null;try{if(chalicePlan&&form.healTarget)chalicePreview=resolveStarryChalice(attributes,selected,healPlan.level,{...form,sourceRefs,catalog});}catch{}
 const arcanum=arcanumFeature(attributes,level,sourceRefs),invocation=invocationSpell(attributes,selected,sourceRefs),invNote=invocationEffect(attributes,selected,sourceRefs);
 let learned=[],metaPreview=null,metaError="";try{learned=knownMetamagic(attributes,sourceRefs);if(selected&&(form.metamagic||form.empowered))metaPreview=metamagicSpellModifier(attributes,mechanics,time,rules,level,{...form,sourceRefs,slotLevel:slots.find(r=>String(r.index)===form.slot)?.level??slots[0]?.level??level});}catch(e){metaError=e.message;}
 let freeGrant=null;try{freeGrant=selected?grantedFreeSpell(attributes,selected,{catalog,sourceRefs}):null;}catch{}
 const legacyFree=!gameClassContexts(attributes,sourceRefs).some(c=>c.edition==="2014");
 const secretChoices=selected?magicalSecretsOptions(attributes,selected,{catalog,sourceRefs}):[];
 const bookPlan=selected?wizardBookPlan(attributes,selected,{catalog,sourceRefs}):null;
 const wizardCapstone=selected?wizardCapstonePlan(attributes,selected,{catalog,sourceRefs}):null;
 const removeChoices=selected&&prepared&&!invocation?unprepareChoices(attributes,selected,{catalog,sourceRefs}):[];
 const canChangePreparation=preparationWindow(attributes);
 const additionalChoices=selected&&prepared&&!invocation?additionalSpellClassChoices(attributes,selected,{catalog,sourceRefs}):[];
 const legacyChoices=selected&&prepared&&!invocation?legacySpellClassChoices(attributes,selected,{catalog,sourceRefs}):[];
 const selectedLegacyClass=legacyChoices.some(c=>c.id===form.legacyClass&&!c.reason)?form.legacyClass:"";
 const learningChoices=selected&&!prepared&&!invocation?spellLearningChoices(attributes,selected,level,{catalog,sourceRefs}):[];
 const canLearn=learningChoices.filter(c=>!c.reason);
 const selectedLearningClass=canLearn.some(c=>c.id===form.learningClass)?form.learningClass:canLearn.length===1?canLearn[0].id:"";
 let preparationBlock="";if(selected&&!prepared&&!invocation){try{prepareSpell(attributes,selected,{catalog,sourceRefs,learningClass:selectedLearningClass});}catch(e){preparationBlock=e.message;}}
 let castingBlock="",specialBlock="",arcBlock="",invBlock="",ritualBlock="",turn=null;
 try{
  turn=turnState(attributes);
  castingBlock=spellCastBlock(attributes,selected,{...form,sourceRefs,catalog,reactionOutside:form.reactionOutside,completedLongCast:Boolean(longRounds)});
  if(ritualPlan)ritualBlock=spellCastBlock(attributes,selected,{...form,sourceRefs,catalog,ritual:true,ritualClass,completedLongCast:true});
  specialBlock=spellCastBlock(attributes,selected,{...form,sourceRefs,catalog,completedLongCast:Boolean(longRounds),reactionOutside:form.reactionOutside,slot:"free",specialCast:true,freeFeature:freeGrant?.feature.id});
  if(invocation)invBlock=spellCastBlock(attributes,selected,{...form,sourceRefs,catalog,completedLongCast:Boolean(longRounds),invocation:true});
  if(arcanum)arcBlock=spellCastBlock(attributes,selected,{...form,sourceRefs,catalog,completedLongCast:Boolean(longRounds),reactionOutside:form.reactionOutside,arcanum:true});
 }catch(e){castingBlock=specialBlock=arcBlock=invBlock=ritualBlock=e.message;}

 return <section className="border border-gold-deep/65 bg-obsidian/50" data-testid="living-cards">
  {!embedded&&<button type="button" aria-expanded={open} onClick={()=>{setOpen(v=>!v);chooseView("effects");}} className="w-full flex items-center gap-3 p-4 text-left">
   <Sparkles className="w-6 h-6 shrink-0 text-gold"/><div className="min-w-0 flex-1"><h3 className="font-heading text-xl text-gold">Carte viventi</h3><p className="text-sm text-muted-foreground">{effects.length?effects.length+" effetti in gioco":"Lancia le carte del tuo grimorio"}</p></div><ChevronDown className={"w-5 h-5 text-gold shrink-0 "+(open?"rotate-180":"")}/>
  </button>}
  {open&&<div className="space-y-4 border-t border-gold-deep/30 p-3 sm:p-4">
   {error&&<p role="alert" className="text-sm text-crimson">{error}</p>}
   <div className="grid grid-cols-2 gap-2"><Button type="button" variant={view==="effects"?"default":"outline"} onClick={()=>chooseView("effects")} className="min-h-11 whitespace-normal">EFFETTI ATTIVI</Button><Button type="button" variant={view==="spells"?"default":"outline"} onClick={()=>chooseView("spells")} className="min-h-11 whitespace-normal"><BookOpen className="w-4 h-4 mr-1"/> GRIMORIO</Button></div>
   {!embedded&&turn&&<p className="text-xs text-muted-foreground">Turno {turn.round} · {Object.entries(ACTION_LABELS).map(([k,label])=>label+": "+(turn[k]&&!(k==="action"&&turn.extraAction)?"usata":"libera")).join(" · ")}</p>}
   {view==="effects"&&<>
    {concentration&&<div className="border border-gold-deep/50 p-3 text-sm text-gold"><Sparkles className="inline w-4 h-4 mr-1"/> Concentrazione: <strong>{concentration.name}</strong></div>}
    {!effects.length&&!error&&<p className="text-sm text-muted-foreground">Nessun effetto attivo.</p>}
    {effects.map(row=><article key={row.id} className="border border-gold-deep/40 p-3 bg-card">
     <div className="flex items-start gap-2">{row.kind==="spell"||isStarryEffect(row)?<Sparkles className="w-5 h-5 text-gold shrink-0"/>:<Shield className="w-5 h-5 text-gold shrink-0"/>}<div className="flex-1 min-w-0"><h4 className="font-heading text-lg text-gold break-words">{row.name}</h4><p className="text-xs text-muted-foreground">{isStarryEffect(row)?"Trasformazione · "+STARRY_VARIANTS[row.variant]:row.kind==="spell"?"Incantesimo":"Condizione"}{row.concentration?" · Concentrazione":""}</p></div><Button type="button" size="sm" variant="outline" aria-label={"Termina "+row.name} disabled={blocked} onClick={()=>apply(a=>endEffect(a,row.id))}><X className="w-4 h-4"/></Button></div>
     <p className="mt-2 text-sm"><Hourglass className="inline w-4 h-4 text-gold mr-1"/>{row.mode==="rounds"?row.remaining_rounds+" round rimanenti":"Termine manuale"}</p>
     {row.duration_label&&<p className="text-xs text-muted-foreground break-words">{row.duration_label}</p>}{row.note&&<p className="mt-1 text-sm break-words">{row.note}</p>}
    </article>)}
    <div className="flex flex-wrap gap-2">{!embedded&&<Button type="button" variant="outline" disabled={blocked||!turn} onClick={()=>apply(nextRound)}>AVANZA DI UN ROUND</Button>}<Button type="button" variant="outline" disabled={blocked} onClick={()=>chooseView("condition")}>+ CONDIZIONE</Button></div>
   </>}
   {view==="spells"&&<div className="space-y-2 border border-gold-deep/40 p-3" data-testid="grimoire-slots">
    <h4 className="font-heading text-gold">Slot disponibili</h4>
    {summary.length?<div className="flex flex-wrap gap-2">{summary.map(r=><div key={r.level} className="min-w-[66px] flex-1 border border-gold-deep/30 p-2 text-center"><span className="block text-xs text-muted-foreground">Liv. {r.level}</span><strong className="text-lg text-gold tabular-nums">{r.available}/{r.total}</strong>{r.pactTotal>0&&<span className="block text-[10px] text-muted-foreground">Patto {r.pactAvailable}/{r.pactTotal}</span>}{r.createdTotal>0&&<span className="block text-[10px] text-muted-foreground">+{r.createdTotal} {r.createdTotal===1?"creato":"creati"} · {r.createdAvailable} liberi</span>}</div>)}</div>:<p className="text-sm text-muted-foreground">Nessuno slot configurato.</p>}
    {counters.length>0&&<details><summary className="cursor-pointer text-xs text-muted-foreground">Correggi slot e recupero</summary><div className="mt-2 space-y-2">{counters.map(r=><div key={r.index} className="flex flex-wrap items-center justify-between gap-2 border border-border p-2"><span className="text-sm">Liv. {r.level}{attributes.slot_incantesimi?.[r.index]?.origine==="tf:sorcery"?" · creato":attributes.slot_incantesimi?.[r.index]?.origine==="tf:pact"?" · Patto":""}</span><select aria-label={"Recupero slot livello "+r.level} className="bg-input border border-border p-2 text-sm" disabled={blocked||Boolean(attributes.slot_incantesimi?.[r.index]?.origine)||Array.isArray(attributes.livelli_classi)} value={r.recovery} onChange={e=>apply(a=>changeSlot(a,r.index,e.target.value))}><option value="lungo">Riposo lungo</option><option value="breve">Riposo breve o lungo</option><option value="manuale">Manuale</option></select><div className="flex items-center gap-2"><Button type="button" size="sm" variant="outline" aria-label={"Usa slot livello "+r.level} disabled={blocked||r.used===r.total} onClick={()=>apply(a=>changeSlot(a,r.index,1))}>−</Button><span>{r.total-r.used}/{r.total}</span><Button type="button" size="sm" variant="outline" aria-label={"Recupera slot livello "+r.level} disabled={blocked||!r.used} onClick={()=>apply(a=>changeSlot(a,r.index,-1))}>+</Button></div></div>)}</div></details>}
   </div>}
   {view==="spells"&&!selected&&<>
    {stars&&catalog?.spellAccess?.some(r=>r.requires==="star-map")&&<details><summary className="cursor-pointer text-sm text-muted-foreground">Carta Celeste{attributes.carta_celeste_smarrita===true?" · smarrita":""}</summary><Button type="button" variant="outline" disabled={blocked} onClick={()=>apply(()=>({carta_celeste_smarrita:attributes.carta_celeste_smarrita!==true}))}>{attributes.carta_celeste_smarrita===true?"REGISTRA CARTA RICREATA (DOPO LA CERIMONIA)":"REGISTRA CARTA SMARRITA"}</Button></details>}
    {land&&terrains.length>0&&<label className="block text-sm text-gold">Terreno del Circolo<select className={field} disabled={blocked} value={attributes.terreno_circolo??""} onChange={e=>{const value=e.target.value;if(terrains.includes(value))apply(()=>({terreno_circolo:value}));}}><option value="" disabled>Scegli il terreno</option>{terrains.map(t=><option key={t} value={t}>{t}</option>)}</select></label>}
    <label className="block text-sm text-gold">Cerca una carta<input aria-label="Cerca incantesimi" className={field} value={search} onChange={e=>{setSearch(e.target.value);setLimit(12);}} placeholder="Nome incantesimo"/></label>
    {catalog?.spellRulesSource&&<details className="text-xs text-muted-foreground"><summary className="cursor-pointer">Fonte delle liste di classe</summary><p>{catalog.spellRulesSource.attribution}</p><a className="underline" href={catalog.spellRulesSource.url} target="_blank" rel="noreferrer">SRD 5.1 in italiano</a></details>}
    {showOptional&&<details className="space-y-2 text-xs text-muted-foreground"><summary className="cursor-pointer">Liste aggiuntive di Tasha · {optionalSpellListsEnabled(attributes)?"attive":"non attive"}</summary><p>Opzione di campagna: attivala se il Master consente queste liste. Le scelte restano nella scheda anche quando sono disattivate.</p><Button type="button" className="w-full" variant="outline" disabled={blocked} onClick={()=>apply(a=>setOptionalSpellLists(a,!optionalSpellListsEnabled(a),sourceRefs))}>{optionalSpellListsEnabled(attributes)?"DISATTIVA LISTE AGGIUNTIVE":"ATTIVA LISTE AGGIUNTIVE"}</Button></details>}
    {secretsGrants.length>0&&<div className="text-sm text-gold">{secretsGrants.map(g=><p key={g.level}>{g.additional?"Segreti Magici Aggiuntivi":"Segreti Magici · livello "+g.level}: {secretsRecords.filter(r=>r.grant===g.level).length}/2</p>)}</div>}
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyKnown} onChange={e=>{setOnlyKnown(e.target.checked);setLimit(12);}}/> Solo incantesimi nella scheda</label>
    {status==="loading"&&<p role="status" className="text-sm">Caricamento grimorio…</p>}
    {status==="error"&&<div role="alert">Non riesco a caricare le carte. <Button type="button" variant="outline" onClick={()=>setAttempt(a=>a+1)}>RIPROVA</Button></div>}
    {status==="ready"&&<>{!visible.length&&<p className="text-sm text-muted-foreground">{onlyKnown?"Nessun incantesimo corrispondente. Disattiva il filtro per vedere gli incantesimi disponibili.":"Nessun incantesimo corrispondente."}</p>}
    <div className="grid gap-2 sm:grid-cols-2">{visible.slice(0,limit).map(card=><button type="button" key={card.id} disabled={blocked} onClick={()=>chooseCard(card)} className="border border-gold-deep/40 bg-card p-3 text-left disabled:opacity-50"><span className="block font-heading text-lg text-gold break-words">{card.name}</span><span className="block text-xs text-muted-foreground">{levelLabel(cardSpellLevel(card))}{typeof card.attributes?.scuola==="string"&&card.attributes.scuola?" · "+card.attributes.scuola:""}</span></button>)}</div>{visible.length>limit&&<Button type="button" variant="outline" onClick={()=>setLimit(n=>n+12)}>MOSTRA ALTRE CARTE</Button>}</>}
   </>}
   {view==="spells"&&selected&&<div className="space-y-3">
    <Button type="button" variant="outline" size="sm" onClick={()=>setSelected(null)}>TORNA AL GRIMORIO</Button>
    <div className="border border-gold-deep/65 p-4 bg-card"><h4 className="font-heading text-xl text-gold break-words">{selected.name}</h4><p className="text-sm text-muted-foreground">{levelLabel(level)}</p>{time.label&&<p className="text-sm mt-2">Lancio: {time.label}</p>}{rules.duration&&<p className="text-sm mt-2">Durata: {rules.duration}</p>}{rules.mode&&<p className="text-sm text-gold">{rules.concentration?"Concentrazione richiesta":"Senza concentrazione"}{rules.mode==="rounds"?" · "+rules.rounds+" round":rules.mode==="manual"?" · Termine manuale":""}</p>}</div>
    {demoCards===undefined&&!selected.referenceOnly&&<Button type="button" variant="outline" aria-expanded={showCard} onClick={()=>setShowCard(v=>!v)}>{showCard?"NASCONDI CARTA":"MOSTRA CARTA ORIGINALE"}</Button>}
    {showCard&&!selected.referenceOnly&&<div className="mx-auto w-full max-w-[300px]"><CardFront card={selected}/></div>}
    {legacyChoices.length>1&&<div className="space-y-2 border border-gold-deep/40 p-2"><label className="block text-sm text-gold">Classe con cui conosci questo incantesimo<select aria-label="Classe già conosciuta" className={field} disabled={blocked} value={selectedLegacyClass} onChange={e=>patchForm({legacyClass:e.target.value})}><option value="">Scegli la classe</option>{legacyChoices.map(c=><option key={c.id} value={c.id} disabled={Boolean(c.reason)}>{c.name} · {c.used}/{c.limit??"?"}</option>)}</select></label><Button type="button" className="w-full" variant="outline" disabled={blocked||!selectedLegacyClass} onClick={()=>apply(a=>assignKnownSpellClass(a,selected,selectedLegacyClass,{catalog,sourceRefs}),"Classe associata")}>ASSOCIA CLASSE</Button></div>}
    {secretChoices.length>0&&<div className="space-y-2 border border-gold-deep/40 p-2"><h4 className="text-sm text-gold">Segreti Magici</h4>{secretChoices.map(g=><Button type="button" key={g.level} variant="outline" className="w-full" disabled={blocked} onClick={()=>apply(a=>learnMagicalSecret(a,selected,g.level,{catalog,sourceRefs}),"Appreso come incantesimo da Bardo")}>{g.additional?"SEGRETI AGGIUNTIVI":"SEGRETI · LIVELLO "+g.level} · {g.used}/2</Button>)}</div>}
    {bookPlan&&<div className="space-y-2 border border-gold-deep/40 p-2"><p className="text-sm text-gold">Libro del mago · {bookPlan.already?"già nel libro":"non ancora appreso"}</p>{!bookPlan.already&&<><p className="text-xs text-muted-foreground">Scelte gratuite: {bookPlan.freeUsed}/{bookPlan.freeTotal}</p><Button type="button" variant="outline" className="w-full" disabled={blocked||!bookPlan.canFree} onClick={()=>apply(a=>addWizardBookSpell(a,selected,{catalog,sourceRefs}),"Aggiunto al libro, non preparato")}>AGGIUNGI SOLO AL LIBRO</Button><details><summary className="text-xs text-muted-foreground cursor-pointer">Copia da un'altra fonte</summary><p className="text-sm">Tempo: {bookPlan.copyHours} ore · costo: {bookPlan.copyGP} mo</p><Button type="button" variant="outline" className="w-full" disabled={blocked} onClick={()=>apply(a=>addWizardBookSpell(a,selected,{catalog,sourceRefs,bookMode:"copiato",copyCompleted:true}),"Copia registrata nel libro")}>REGISTRA COPIA COMPLETATA</Button></details></>}</div>}
    {wizardCapstone&&<div className="space-y-2 border border-gold-deep/40 p-2"><p className="text-sm text-gold">{wizardCapstone.kind==="mastery"?"Maestria negli Incantesimi":"Incantesimi Distintivi"}{wizardCapstone.selected?" · selezionato":""}</p>{!wizardCapstone.selected&&(wizardCapstone.kind==="mastery"||wizardCapstone.canChoose)&&<Button type="button" className="w-full" variant="outline" disabled={blocked} onClick={()=>apply(a=>selectWizardCapstone(a,selected,{catalog,sourceRefs,studyCompleted:wizardCapstone.replace}),"Scelta del mago registrata")}>{wizardCapstone.replace?"REGISTRA 8 ORE DI STUDIO E SOSTITUISCI":wizardCapstone.kind==="mastery"?"SCEGLI PER MAESTRIA":"SCEGLI COME DISTINTIVO"}</Button>}{wizardCapstone.kind==="mastery"&&wizardCapstone.selected&&!wizardCapstone.free&&<p className="text-xs text-muted-foreground">Prepara l’incantesimo per lanciarlo senza slot.</p>}</div>}
    {additionalChoices.length>0&&<details className="space-y-2 border border-gold-deep/40 p-2"><summary className="text-sm text-gold cursor-pointer">Apprendi o prepara con un’altra classe</summary>{additionalChoices.map(c=><Button key={c.id} type="button" variant="outline" className="w-full" disabled={blocked||(c.kind==="prepared"&&!canChangePreparation)} onClick={()=>apply(a=>prepareSpell(a,selected,{catalog,sourceRefs,learningClass:c.id}),"Incantesimo aggiunto per "+c.name)}>{c.kind==="prepared"?"PREPARA":"APPRENDI"} · {c.name.toUpperCase()}</Button>)}</details>}
    {removeChoices.length>0&&<div className="space-y-2">{removeChoices.map(c=><Button key={c.id} type="button" variant="outline" className="w-full" disabled={blocked||!canChangePreparation} onClick={()=>apply(a=>unprepareSpell(a,selected,c.id,{catalog,sourceRefs}),"Incantesimo non più preparato")}>RIMUOVI DALLA PREPARAZIONE{removeChoices.length>1?" · "+c.name.toUpperCase():""}</Button>)}{!canChangePreparation&&<p className="text-xs text-muted-foreground">La preparazione si modifica dopo un riposo lungo.</p>}</div>}
    {subclassSpellAccess(attributes,selected,level,{catalog,sourceRefs}).some(r=>r.mode==="prepared")&&<p className="text-sm text-gold">{level===0?"Trucchetto concesso dalla sottoclasse":"Sempre preparato dalla sottoclasse"}</p>}
    {ritualPlan&&<div className="space-y-2 border border-gold-deep/40 p-3"><p className="text-sm text-gold">Rituale · {castingDurationLabel(ritualPlan.rounds)} · nessuno slot</p>{ritualPlan.casters.length>1&&<label className="block text-sm">Classe per il rituale<select aria-label="Classe del rituale" className={field} value={ritualClass} onChange={e=>patchForm({ritualClass:e.target.value})}><option value="">Scegli classe</option>{ritualPlan.casters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}<p className="text-xs text-muted-foreground">Fuori combattimento: registra il completamento dopo il tempo richiesto, mantenendo la concentrazione durante il rituale.</p>{ritualBlock&&<p className="text-sm text-amber-200">{ritualBlock}</p>}<Button type="button" className="w-full" variant="outline" disabled={blocked||Boolean(ritualBlock)} onClick={()=>cast(false,false,false,{ritual:true,ritualClass,completedLongCast:true})}>REGISTRA RITUALE COMPLETATO</Button></div>}
    {longRounds&&prepared&&<p className="text-xs text-muted-foreground">Lancio prolungato: {castingDurationLabel(longRounds)} fuori combattimento. Lo slot sarà consumato al completamento.</p>}
    {level===null||!rules.mode?<p role="alert" className="text-sm">Livello, durata o concentrazione non riconosciuti. Completa la carta prima di lanciarla.</p>:!prepared&&!invocation?<div className="space-y-2">{learningChoices.length>1&&<label className="block text-sm text-gold">Classe incantatrice<select aria-label="Classe incantatrice" className={field} value={selectedLearningClass} disabled={blocked} onChange={e=>patchForm({learningClass:e.target.value})}><option value="">Scegli la classe</option>{learningChoices.map(c=><option key={c.id} value={c.id} disabled={Boolean(c.reason)}>{c.name} · {c.used}/{c.limit??"?"}</option>)}</select></label>}{learningChoices.length>0&&<div className="text-xs text-muted-foreground">{learningChoices.map(c=><p key={c.id}>{c.name}: {c.used}/{c.limit??"?"} {c.kind==="cantrip"?"trucchetti":c.kind==="prepared"?"preparati":c.kind.startsWith("arcanum:")?"Arcanum":"conosciuti"}{c.ambiguous>0?" · "+c.ambiguous+" da associare":""}</p>)}</div>}{preparationBlock?<p role="alert" className="text-sm text-amber-200">{preparationBlock}</p>:<p className="text-sm text-muted-foreground">{bookPlan?.already?"È nel libro del mago, ma non è preparato.":"Non è ancora nel grimorio personale."}</p>}<Button type="button" className="w-full" disabled={blocked||Boolean(preparationBlock)} onClick={()=>apply(a=>prepareSpell(a,selected,{catalog,sourceRefs,learningClass:selectedLearningClass}),"Incantesimo aggiunto al grimorio")}>{bookPlan?.already&&selectedLearningClass==="wizard"?"PREPARA INCANTESIMO":"AGGIUNGI AL GRIMORIO"}</Button></div>:<>
     {level>0&&slotChoices.length===1&&<p className="text-sm text-gold">Consuma 1 slot di livello {slotChoices[0].level}{slotChoices[0].pact?" del Patto":""}.</p>}
     {level>0&&slotChoices.length>1&&<label className="block text-sm text-gold">Slot da consumare<select aria-label="Slot da consumare" className={field} value={slots.some(s=>String(s.index)===form.slot)?form.slot:"auto"} disabled={blocked} onChange={e=>patchForm({slot:e.target.value})}><option value="auto">Livello {slots[0].level} · automatico</option>{slotChoices.map(s=><option key={s.index} value={String(s.index)}>Livello {s.level}{s.pact?" · Patto":""} · {s.available} disponibili</option>)}</select></label>}
     {time.kind==="reaction"&&<label className="block text-sm text-gold">Momento della reazione<select aria-label="Momento della reazione" className={field} disabled={blocked} value={form.reactionOutside?"outside":"own"} onChange={e=>patchForm({reactionOutside:e.target.value==="outside"})}><option value="outside">Nel turno di un altro personaggio</option><option value="own">Nel mio turno</option></select></label>}
     {healPlan&&<div className="space-y-2 border border-gold-deep/40 p-2"><label className="block text-sm text-gold">Guarigione<select className={field} value={form.healTarget??""} onChange={e=>patchForm({healTarget:e.target.value,healOther:false,chaliceTarget:"",chaliceRoll:"",chaliceDistance:""})}><option value="">Registra il lancio</option><option value="self">Cura me stesso</option><option value="ally">Calcola la cura per un alleato</option></select></label>{form.healTarget&&<>{healPlan.casters.length>1&&<label className="block text-sm text-gold">Classe incantatrice<select className={field} value={form.healClass??""} onChange={e=>patchForm({healClass:e.target.value})}><option value="">Scegli la classe</option>{healPlan.casters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}{healPlan.multi&&form.healTarget==="self"&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.healOther===true} onChange={e=>patchForm({healOther:e.target.checked})}/> Hai curato anche un’altra creatura</label>}{healPlan.fixed!==null?<p className="text-sm text-gold">Cura base: {healPlan.fixed} PF</p>:healPlan.maximized?<p className="text-sm text-gold">Dadi massimizzati: {healPlan.dice*healPlan.sides}</p>:<label className="block text-sm text-gold">Totale {healPlan.dice}d{healPlan.sides}<input className={field} inputMode="numeric" type="number" min={healPlan.dice} max={healPlan.dice*healPlan.sides} value={form.healRoll??""} onChange={e=>patchForm({healRoll:e.target.value})}/></label>}{healPreview&&<p className="text-sm text-gold">Cura totale: {healPreview.amount} PF</p>}{healPlan.bonus>0&&<p className="text-sm text-gold">Discepolo della Vita: +{healPlan.bonus} PF{(form.healTarget==="ally"||form.healOther)&&healPlan.selfBonus>0?" · Guaritore Benedetto: +"+healPlan.selfBonus+" PF a te":""}</p>}</>}</div>}
     {chalicePlan&&form.healTarget&&<div className="space-y-2 border border-gold-deep/40 p-2"><h4 className="font-heading text-gold">Calice · cura aggiuntiva</h4><label className="block text-sm text-gold">Bersaglio<select className={field} value={form.chaliceTarget??""} onChange={e=>patchForm({chaliceTarget:e.target.value})}><option value="">Scegli il bersaglio</option><option value="self">Me stesso</option><option value="ally">Altra creatura</option></select></label>{form.chaliceTarget==="ally"&&<label className="block text-sm text-gold">Distanza in metri<input className={field} type="number" min="0" max="9" step="0.5" inputMode="decimal" value={form.chaliceDistance??""} onChange={e=>patchForm({chaliceDistance:e.target.value})}/></label>}<label className="block text-sm text-gold">Totale {chalicePlan.dice}d8<input className={field} type="number" inputMode="numeric" min={chalicePlan.dice} max={chalicePlan.dice*8} value={form.chaliceRoll??""} onChange={e=>patchForm({chaliceRoll:e.target.value})}/></label>{chalicePreview&&<p className="text-sm text-gold">Cura aggiuntiva: {chalicePreview.amount} PF</p>}</div>}
     {learned.length>0&&<div className="space-y-2 border border-gold-deep/40 p-2"><label className="block text-sm text-gold">Metamagia<select data-testid="spell-metamagic" className={field} disabled={blocked} value={form.metamagic??""} onChange={e=>patchForm({metamagic:e.target.value,empowered:false})}><option value="">Lancio normale</option>{metamagicDefinitions.filter(d=>learned.includes(d.id)).map(d=><option key={d.id} value={d.id}>{d.name} · {d.cost??"livello dello slot (min. 1)"} punti</option>)}</select></label>{learned.includes("empowered")&&form.metamagic&&form.metamagic!=="empowered"&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(form.empowered)} onChange={e=>patchForm({empowered:e.target.checked})}/> Aggiungi Incantesimo Potenziato (1 punto)</label>}{metaPreview?.note&&<p className="text-sm text-gold">{metaPreview.note}</p>}{metaError&&<p className="text-xs text-amber-200">{metaError}</p>}</div>}
     {castingBlock&&<p role="alert" className="text-sm text-amber-200">{castingBlock}</p>}
     {rules.concentration&&concentration&&gameRuleset(attributes,sourceRefs)!=="2014"&&<Button type="button" variant="outline" disabled={blocked} onClick={()=>apply(a=>endEffect(a,concentration.id),"Concentrazione terminata")}>TERMINA CONCENTRAZIONE</Button>}
     {turn&&castingBlock&&!rules.concentration&&time.kind!=="reaction"&&turn[time.kind]&&<p className="text-xs text-muted-foreground">Attendi il tuo turno successivo.</p>}

     {level>0&&!slots.length&&!arcanum&&<p className="text-sm text-amber-200">Nessuno slot disponibile.</p>}
     {level===0&&<p className="text-sm text-gold">Il trucchetto non consuma slot.</p>}

     <details><summary className="cursor-pointer text-sm text-muted-foreground">Nota (facoltativa)</summary><input className={field} maxLength={300} disabled={blocked} value={form.note} onChange={e=>patchForm({note:e.target.value})} placeholder="Bersaglio o promemoria"/></details>
     {rules.concentration&&concentration&&gameRuleset(attributes,sourceRefs)==="2014"&&<p className="text-sm text-gold">Il nuovo lancio termina automaticamente la concentrazione su {concentration.name}.</p>}
     {invNote&&<p className="text-sm text-gold">{invNote}</p>}
     {invocation&&<><Button type="button" className="w-full bg-gold text-obsidian" disabled={blocked||Boolean(invBlock)} onClick={()=>cast(false,false,true)}>LANCIA CON {invocation.name.toUpperCase()} (SENZA SLOT){invocation.selfOnly?" · SOLO SU DI TE":""}</Button>{invBlock&&<p className="text-sm text-amber-200">{invBlock}</p>}</>}
     {arcanum&&<><Button type="button" className="w-full bg-gold text-obsidian" disabled={blocked||Boolean(arcBlock)} onClick={()=>cast(false,true)}>LANCIA ARCANUM MISTICO</Button>{arcBlock&&<p className="text-sm text-amber-200">{arcBlock}</p>}</>}{prepared&&(!arcanum||Array.isArray(attributes.livelli_classi)&&slots.length>0)&&<Button type="button" className="w-full bg-gold text-obsidian" disabled={blocked||Boolean(castingBlock)||level>0&&!slots.length||Boolean(chalicePlan&&!form.healTarget||form.healTarget&&(!healPreview||chalicePlan&&!chalicePreview))} onClick={()=>cast()}>{longRounds?"REGISTRA LANCIO COMPLETATO":"LANCIA INCANTESIMO"}</Button>}
     {freeGrant&&<><Button type="button" className="w-full bg-gold text-obsidian" disabled={blocked||Boolean(specialBlock)} onClick={()=>cast(true)}>LANCIA SENZA SLOT · {freeGrant.total===Infinity?"a volontà":freeGrant.available+"/"+freeGrant.total}</Button>{specialBlock&&<p className="text-sm text-amber-200">{specialBlock}</p>}</>}
     {level>0&&legacyFree&&<details><summary className="cursor-pointer text-xs text-muted-foreground">Lancio speciale (tratto o oggetto)</summary><p className="text-xs text-muted-foreground my-2">Usa solo quando una regola ti consente di lanciare senza slot; gestisci tempi e utilizzi speciali al tavolo.</p><Button type="button" variant="outline" disabled={blocked||Boolean(specialBlock)} onClick={()=>cast(true)}>LANCIA SENZA SLOT</Button></details>}
    </>}
   </div>}
   {!embedded&&view==="spells"&&<Button type="button" variant="outline" className="w-full" disabled={blocked||!turn} onClick={()=>apply(nextRound)}>AVANZA DI UN ROUND</Button>}
   {view==="condition"&&<div className="space-y-3">
    <label className="block text-sm text-gold">Condizione<select aria-label="Condizione" className={field} value={condition} onChange={e=>setCondition(e.target.value)} disabled={blocked}><option value="">Scegli condizione</option>{conditions.map(name=><option key={name}>{name}</option>)}<option value="custom">Effetto personalizzato</option></select></label>
    {condition==="custom"&&<label className="block text-sm text-gold">Nome effetto<input className={field} value={custom} disabled={blocked} maxLength={160} onChange={e=>setCustom(e.target.value)}/></label>}
    <Duration value={form} set={patchForm} disabled={blocked}/>
    <Button type="button" className="w-full bg-gold text-obsidian" disabled={blocked||!condition||(condition==="custom"&&!custom.trim())} onClick={add}>AGGIUNGI EFFETTO</Button>
   </div>}
   {!embedded&&<p className="text-xs text-muted-foreground">Salva la sessione per conservare le modifiche. I round avanzano con il tuo comando.</p>}
  </div>}
 </section>;
}


