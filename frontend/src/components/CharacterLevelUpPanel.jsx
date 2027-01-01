import {BATTLE_MANEUVERS} from "@/lib/battleMaster";
import LevelSpellChoices from "./LevelSpellChoices";
import KnownSpellAdvance from "./KnownSpellAdvance";
import {exhaustionEffectiveHPMax} from "@/lib/exhaustionRules";
import {WarlockVersatilitySummary} from "./WarlockVersatilityPicker";
import {StyleCantripAdvance} from "./StyleCantripPanel";
import {styleCantripInfo} from "@/lib/styleCantrips";
import {fightingStyleSelections,fightingStyleLabel} from "@/lib/fightingStyles";
import {subclassOptionLabel} from "@/lib/subclassEligibility";
import {DivineFuryPicker} from "@/components/ZealotPanel";
import {isZealotContext} from "@/lib/zealotRules";
import {normalizeRuleName as zealotNorm} from "@/lib/transformationState";
import LoreSkillPicker from "@/components/LoreSkillPicker";
import {isLoreSubclass} from "@/lib/bardLore";
import AbilityAdvancePicker from "@/components/AbilityAdvancePicker";
import useClassPlayCatalog from "@/lib/useClassPlayCatalog";
import {abilityAdvanceDue} from "@/lib/abilityAdvance";
import {classContext,classSpellcasting} from "@/lib/classFeatures";
import { useEffect, useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { buildLevelUpPatch, hitPointSuggestion, levelUpHitPointGain, manualSlotRows, nextCharacterLevel, standardProficiency, suggestedSlots, singleClassNeedsSubclass, verifiedLevelSubclasses } from "@/lib/characterLevelUp";

const label="block font-body text-sm text-foreground";
const field="mt-1 w-full min-h-11 rounded-none border border-gold-deep/50 bg-obsidian px-3 py-2 text-base text-foreground";
const btn="rounded-none border-gold-deep/60 font-label text-xs tracking-wide";
const display=value=>value===undefined||value===null||value===""?"—":Array.isArray(value)?value.map(r=>typeof r==="object"?r.nome??r.name??"":String(r)).filter(Boolean).join(" · ")||"—":typeof value==="object"?Object.entries(value).map(([k,v])=>k+": "+(v==="bard"?"Bardo":v==="rogue"?"Ladro":String(v))).join(" · ")||"—":String(value);
const names={for:"Forza",des:"Destrezza",cos:"Costituzione",int:"Intelligenza",sag:"Saggezza",car:"Carisma",maestria_abilita:"Maestria",maestria_origini:"Origine delle Maestrie",incantesimi:"Trucchetti e incantesimi",metamagia_conosciuta:"Metamagia dello Stregone",metamagia_talento:"Metamagia del talento",furia_divina_tipo:"Furia Divina: tipo di danno",competenze:"Competenze",livello:"Livello",sottoclasse:"Sottoclasse",caratteristica_incantatore:"Caratteristica da incantatore",modificatore_incantatore:"Modificatore da incantatore",punti_ferita:"PF massimi",pf_attuali:"PF attuali",bonus_competenza:"Bonus competenza",cd_incantesimi:"CD incantesimi",bonus_attacco_incantesimi:"Attacco incantesimi",dadi_vita:"Dadi vita"};

export default function CharacterLevelUpPanel({card,busy,onCancel,onSave}){
 const attrs=card.attributes||{};
 const next=nextCharacterLevel(attrs),ctx=classContext(attrs,card.source_refs),asiDue=abilityAdvanceDue(ctx?.name,next,ctx?.edition);
 const standard=ctx?.edition==="2014",needsSubclass=singleClassNeedsSubclass(attrs,card.source_refs);
 let styleAdvance=false;try{styleAdvance=styleCantripInfo(attrs,null,card.source_refs).some(r=>r.name===ctx?.name&&r.selected.length===2);}catch{}
 const advancementCatalog=useClassPlayCatalog("2014",asiDue||needsSubclass||styleAdvance||standard&&classSpellcasting(attrs,card.source_refs).length>0),subclasses=verifiedLevelSubclasses(advancementCatalog.data,ctx?.name,attrs);
 const [rules,setRules]=useState(null);
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");
 const [stale,setStale]=useState(false);
 const [choices,setChoices]=useState(()=>({
  hpMode:hitPointSuggestion(attrs,null,card.source_refs)?"roll":"manual",hpChosen:false,roll:"",gain:"",
  increaseCurrent:true,
  applyProficiency:!String(attrs.bonus_competenza??"").trim()||Number(attrs.bonus_competenza)===standardProficiency(next-1),
  slotMode:"keep",slotsChosen:false,slotTotals:{},newSlotLevel:"",newSlotTotal:"",newSlotRecovery:"lungo",
 }));
 const [review,setReview]=useState(false);
 const set=(key,value)=>setChoices(c=>({...c,[key]:value}));
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  api.get(`/cards/${card.id}/level-up-preview`,{timeout:30000,signal:controller.signal}).then(({data})=>{
   if(!active)return;
   if(data.version!==card.version){
    setStale(true);setNotice("La scheda è stata modificata altrove: annulla e ricarica la pagina.");return;
   }
   setRules(data);
   const suggestion=hitPointSuggestion(card.attributes||{},data,card.source_refs);
   const slots=suggestedSlots(card.attributes||{},data);
   setChoices(old=>({...old,hpMode:!old.hpChosen&&suggestion?"roll":old.hpMode,slotMode:!old.slotsChosen&&slots?"suggested":old.slotMode}));
  }).catch(()=>{if(active)setNotice(standard?"Anteprima remota non disponibile; verrà usata la progressione 2014 verificata nell’app.":"Progressione dai manuali non disponibile. Puoi inserire i valori manualmente.")})
   .finally(()=>{if(active)setLoading(false)});
  return()=>{active=false;controller.abort()};
 },[card.id,card.version,card.attributes,card.source_refs,standard]);
 const suggestion=hitPointSuggestion(attrs,rules,card.source_refs);
 const automaticSlots=suggestedSlots(attrs,rules);
 const rows=manualSlotRows(attrs);
 let patch=null,basePatch=null,error="";
 try{basePatch=buildLevelUpPatch(attrs,{...choices,newSpellChoices:undefined,catalog:advancementCatalog.data,sourceRefs:card.source_refs},rules||{});patch=Object.keys(choices.newSpellChoices??{}).length?buildLevelUpPatch(attrs,{...choices,catalog:advancementCatalog.data,sourceRefs:card.source_refs},rules||{}):basePatch}catch(e){error=e.message}
 const blocked=busy||stale||loading;
 let gain=null;
 try{gain=levelUpHitPointGain(attrs,{...choices,sourceRefs:card.source_refs},rules||{})}catch{}
 const conMod=suggestion?Math.floor((Number(attrs.cos)-10)/2):null;
 const signedMod=conMod!==null?(conMod>=0?"+":"−")+Math.abs(conMod):"";
 return <section data-testid="character-level-up" className="no-print mt-5 border border-gold-deep/75 bg-card p-4 sm:p-6 space-y-4">
  <header className="flex items-center justify-between gap-3">
   <div><h2 className="font-heading text-2xl text-gold">Avanzamento di livello</h2><p className="text-sm text-muted-foreground">{card.name} · Livello {attrs.livello} → {next}</p></div>
   <ArrowUp className="w-7 h-7 shrink-0 text-gold"/>
  </header>
  {loading&&<p role="status" className="text-sm text-muted-foreground"><Loader2 className="mr-2 inline h-4 w-4 animate-spin"/>Verifica della progressione nei manuali…</p>}
  {notice&&<p role="status" className="text-sm text-amber-200">{notice}</p>}
  {!review?<>
   {needsSubclass&&<div className="border border-border p-3 space-y-2"><label className={label}>Sottoclasse<select className={field} data-testid="level-up-subclass" value={choices.subclass??""} disabled={blocked} onChange={e=>setChoices(c=>({...c,subclass:e.target.value,loreSkills:[],divineFuryType:"",knownReplacement:{},newSpellChoices:{}}))}><option value="">Scegli la sottoclasse</option>{subclasses.map(s=><option key={s.id??s.name} value={s.name}>{subclassOptionLabel(s)}</option>)}</select></label></div>}
   {needsSubclass&&isZealotContext({...ctx,sub:zealotNorm(choices.subclass)})&&<DivineFuryPicker choice={choices.divineFuryType??""} onChange={v=>set("divineFuryType",v)} disabled={blocked}/>}
   {needsSubclass&&ctx?.id==="bard"&&isLoreSubclass(choices.subclass)&&<LoreSkillPicker attrs={attrs} choice={choices.loreSkills??[]} onChange={v=>set("loreSkills",v)} disabled={blocked}/>}
   <div className="border border-border p-3 space-y-3">
    <h3 className="font-heading text-lg text-gold">Punti ferita</h3>
    <p className="text-sm text-muted-foreground">PF massimi attuali: {display(exhaustionEffectiveHPMax(attrs)??attrs.punti_ferita)}</p>
    <label className={label}>Come calcolare i nuovi PF
     <select className={field} data-testid="level-up-hp-mode" value={choices.hpMode} disabled={blocked} onChange={e=>setChoices(c=>({...c,hpMode:e.target.value,hpChosen:true}))}>
      {suggestion&&<><option value="roll">Tiro del dado vita ({suggestion.die})</option><option value="fixed">Valore fisso (+{suggestion.gain} PF)</option></>}
      <option value="manual">Incremento concordato con il Master</option>
     </select>
    </label>
    {choices.hpMode==="roll"&&suggestion&&<label className={label}>Risultato del {suggestion.die} (solo il dado)
     <input className={field} data-testid="level-up-roll" type="number" inputMode="numeric" min="1" max={Number(suggestion.die.slice(1))} step="1" placeholder={`1–${suggestion.die.slice(1)}`} value={choices.roll} disabled={blocked} onChange={e=>set("roll",e.target.value)}/>
    </label>}
    {choices.hpMode==="manual"&&<label className={label}>Aumento totale dei PF (Costituzione già inclusa)
     <input className={field} data-testid="level-up-hp" type="number" inputMode="numeric" min="1" max="9999" step="1" value={choices.gain} disabled={blocked} onChange={e=>set("gain",e.target.value)}/>
    </label>}
    {suggestion&&choices.hpMode!=="manual"&&<p className="text-sm">{choices.hpMode==="roll"?"Tiro del dado":"Valore fisso " + (Number(suggestion.die.slice(1))/2+1)} · Costituzione {signedMod}{gain!==null&&<> · <strong className="text-gold">+{gain} PF</strong></>}</p>}
    {patch&&<p data-testid="level-up-hp-total" className="text-gold font-heading text-lg">PF massimi: {display(exhaustionEffectiveHPMax(attrs)??attrs.punti_ferita)} → {exhaustionEffectiveHPMax({...attrs,...patch})??patch.punti_ferita}</p>}
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={choices.increaseCurrent} disabled={blocked} onChange={e=>set("increaseCurrent",e.target.checked)}/> Aumenta anche i PF attuali della stessa quantità, senza recuperare le ferite già subite (0 PF resta 0).</label>
   </div>
   <div className="border border-border p-3 space-y-2">
    <h3 className="font-heading text-lg text-gold">Competenza</h3>
    {standard?<p className="text-sm">Bonus competenza: <strong className="text-gold">+{standardProficiency(next)}</strong> · aggiornato automaticamente</p>:<><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={choices.applyProficiency} disabled={blocked} onChange={e=>set("applyProficiency",e.target.checked)} className="mt-1"/> Applica il bonus standard +{standardProficiency(next)}. Se CD e attacco magico corrispondono alla formula precedente, si aggiornano insieme.</label>
    {attrs.bonus_competenza && Number(attrs.bonus_competenza)!==standardProficiency(next-1)&&<p className="text-sm text-amber-200">Bonus personalizzato rilevato: viene conservato salvo tua scelta.</p>}</>}
   </div>
   {standard?<details className="border border-border p-3 space-y-2"><summary className="font-heading text-lg text-gold cursor-pointer">Slot incantesimi · automatici</summary>{patch?.slot_incantesimi?.length?<ul className="text-sm space-y-1">{patch.slot_incantesimi.map((r,i)=><li key={i}>Liv. {r.livello}: {r.totale} slot · {r.usati??0} usati{r.origine==="tf:sorcery"?" · temporanei":r.recupero==="breve"?" · Patto":""}</li>)}</ul>:<p className="text-sm text-muted-foreground">{patch?"Nessuno slot previsto dalla classe.":"La progressione sarà calcolata automaticamente."}</p>}</details>:<details className="border border-border p-3 space-y-3">
    <summary className="font-heading text-lg text-gold cursor-pointer">Slot incantesimi {choices.slotMode==="suggested"?"· aggiornamento automatico":"· opzioni"}</summary>
    <label className={label}>Gestione slot
     <select className={field} data-testid="level-up-slot-mode" value={choices.slotMode} disabled={blocked} onChange={e=>setChoices(c=>({...c,slotMode:e.target.value,slotsChosen:true}))}>
      <option value="keep">Mantieni gli slot attuali</option>
      {automaticSlots&&<option value="suggested">Applica progressione verificata</option>}
      {rows&&<option value="manual">Aggiorna manualmente</option>}
     </select>
    </label>
    {automaticSlots&&choices.slotMode==="keep"&&<p className="text-sm text-gold">Progressione verificata disponibile: selezionala per vedere i nuovi slot.</p>}
    {!automaticSlots&&!loading&&<p className="text-sm text-muted-foreground">Non sostituiamo configurazioni personalizzate o progressioni non confermate.</p>}
    {choices.slotMode==="suggested"&&automaticSlots&&<ul className="text-sm space-y-1">{automaticSlots.map((r,i)=><li key={i}>Liv. {r.livello}: {r.totale} slot · {r.usati??0} usati</li>)}</ul>}
    {choices.slotMode==="manual"&&rows&&<>
     {rows.map((r,i)=><label className={label} key={r.key}>Liv. {r.level} · {r.recovery} · {r.used} usati
      <input className={field} type="number" inputMode="numeric" min={r.total} max="99" step="1" disabled={blocked} value={choices.slotTotals[i]??r.total} onChange={e=>setChoices(c=>({...c,slotTotals:{...c.slotTotals,[i]:e.target.value}}))}/>
     </label>)}
     <div className="grid gap-2 sm:grid-cols-3">
      <label className={label}>Nuovo livello slot<select className={field} value={choices.newSlotLevel} disabled={blocked} onChange={e=>set("newSlotLevel",e.target.value)}><option value="">Nessuno</option>{Array.from({length:9},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label>
      <label className={label}>Quantità<input className={field} type="number" inputMode="numeric" min="1" max="99" step="1" disabled={blocked} value={choices.newSlotTotal} onChange={e=>set("newSlotTotal",e.target.value)}/></label>
      <label className={label}>Recupero<select className={field} value={choices.newSlotRecovery} disabled={blocked} onChange={e=>set("newSlotRecovery",e.target.value)}><option value="lungo">Riposo lungo</option><option value="breve">Riposo breve</option><option value="manuale">Manuale</option></select></label>
     </div>
    </>}
   </details>}
   <KnownSpellAdvance attrs={attrs} catalog={advancementCatalog.data} className={ctx?.name} nextLevel={next} refs={card.source_refs} subclass={choices.subclass} value={choices.knownReplacement} onChange={v=>setChoices(c=>({...c,knownReplacement:v,newSpellChoices:{}}))} disabled={blocked}/>
   {basePatch&&<LevelSpellChoices attrs={attrs} after={{...attrs,...basePatch}} catalog={advancementCatalog.data} className={ctx?.name} nextLevel={next} refs={card.source_refs} value={choices.newSpellChoices} onChange={v=>set("newSpellChoices",v)} disabled={blocked}/>}
   <StyleCantripAdvance attrs={attrs} refs={card.source_refs} catalog={advancementCatalog.data} className={ctx?.name} nextLevel={next} value={choices.styleCantrip} onChange={v=>set("styleCantrip",v)} disabled={blocked}/>
   {patch?.campione_primordiale_gioco&&<p data-testid="primal-champion-summary" className="text-sm text-gold">Campione Primordiale · Forza {attrs.for} → {patch.for} · Costituzione {attrs.cos} → {patch.cos} · massimi 24. PF ricalcolati dal nuovo modificatore.</p>}
   {asiDue&&<AbilityAdvancePicker attrs={attrs} catalog={advancementCatalog.data} className={ctx?.name} nextLevel={next} sourceRefs={card.source_refs} choice={choices.asi} onChange={v=>set("asi",v)} disabled={blocked}/>}
   <p className="border-l-2 border-gold-deep pl-3 text-sm text-muted-foreground">Gli incantesimi scelti restano invariati salvo una sostituzione esplicita consentita; i PF temporanei non cambiano; i benefici del livello vengono aggiornati quando sono verificati. Dopo il salvataggio potrai verificare i nuovi privilegi dai manuali.</p>
   {error&&!loading&&<p role="status" className="text-sm text-amber-200">{error}</p>}
   <div className="flex flex-wrap gap-2"><Button type="button" disabled={blocked||!patch} onClick={()=>setReview(true)} className="rounded-none bg-gold text-obsidian hover:bg-gold-deep" data-testid="review-level-up">RIVEDI MODIFICHE</Button><Button type="button" variant="outline" className={btn} disabled={busy} onClick={onCancel}>ANNULLA</Button></div>
  </>:<>
   <h3 className="font-heading text-lg text-gold">Conferma le modifiche</h3>
   {patch&&<ul className="space-y-2 text-sm">
    {Object.entries(patch).filter(([k,v])=>k!=="slot_incantesimi"&&k!=="campione_primordiale_gioco"&&!(k==="privilegi_classe_gioco"&&(choices.asi?.styleFrom&&choices.asi?.styleTo||choices.asi?.maneuverFrom&&choices.asi?.maneuverTo||choices.asi?.featStyleTo))&&JSON.stringify(attrs[k]??null)!==JSON.stringify(v)).map(([k,v])=><li key={k} className="flex flex-wrap justify-between gap-2 border-b border-border py-2"><span>{names[k]||k}</span><strong>{display(attrs[k])} → {display(v)}</strong></li>)}
    {choices.asi?.maneuverFrom&&choices.asi?.maneuverTo&&<li className="border-b border-border py-2"><strong>Manovra sostituita:</strong> {BATTLE_MANEUVERS.find(r=>r.id===choices.asi.maneuverFrom)?.name} → {BATTLE_MANEUVERS.find(r=>r.id===choices.asi.maneuverTo)?.name}</li>}
    {choices.asi?.styleFrom&&choices.asi?.styleTo&&<li className="border-b border-border py-2"><strong>Stile sostituito:</strong> {fightingStyleLabel(fightingStyleSelections(attrs,card.source_refs).find(r=>r.grant===choices.asi.styleFrom)?.style)} → {fightingStyleLabel(choices.asi.styleTo)}</li>}
    {choices.asi?.featStyleTo&&<li className="border-b border-border py-2"><strong>Stile del talento sostituito:</strong> {fightingStyleLabel(fightingStyleSelections(attrs,card.source_refs).find(r=>r.grant==="feat-fighting-initiate")?.style)} → {fightingStyleLabel(choices.asi.featStyleTo)}</li>}
    {choices.asi?.warlockVersatility?.kind&&<li className="border-b border-border py-2"><WarlockVersatilitySummary before={attrs} patch={patch} choice={choices.asi.warlockVersatility}/></li>}
    {patch.slot_incantesimi&&<li className="border-b border-border py-2"><strong>Slot dopo l’avanzamento</strong>{patch.slot_incantesimi.map((r,i)=><p key={i}>Liv. {r.livello}: {r.totale} totali, {r.usati??0} usati · {r.recupero||"lungo"}</p>)}</li>}
   </ul>}
   <p className="text-sm text-muted-foreground">Le modifiche saranno salvate insieme. Potrai annullarle dalla cronologia della scheda.</p>
   <div className="flex flex-wrap gap-2"><Button type="button" data-testid="confirm-level-up" disabled={blocked||!patch} className="rounded-none bg-gold text-obsidian hover:bg-gold-deep" onClick={()=>onSave(patch)}>{busy?"SALVATAGGIO…":"CONFERMA AVANZAMENTO"}</Button><Button type="button" variant="outline" className={btn} disabled={busy} onClick={()=>setReview(false)}>INDIETRO</Button><Button type="button" variant="outline" className={btn} disabled={busy} onClick={onCancel}>ANNULLA</Button></div>
  </>}
 </section>
}
