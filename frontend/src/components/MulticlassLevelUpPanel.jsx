import {BATTLE_MANEUVERS} from "@/lib/battleMaster";
import LevelSpellChoices from "./LevelSpellChoices";
import KnownSpellAdvance from "./KnownSpellAdvance";
import {metamagicDefinitions} from "@/lib/metamagicOptions";
import {exhaustionEffectiveHPMax} from "@/lib/exhaustionRules";
import {WarlockVersatilitySummary} from "./WarlockVersatilityPicker";
import {StyleCantripAdvance} from "./StyleCantripPanel";
import {fightingStyleSelections,fightingStyleLabel} from "@/lib/fightingStyles";
import {subclassOptionLabel} from "@/lib/subclassEligibility";
import {DivineFuryPicker} from "@/components/ZealotPanel";
import {isZealotContext} from "@/lib/zealotRules";
import {normalizeRuleName as zealotNorm} from "@/lib/transformationState";
import MulticlassTrainingPicker from "@/components/MulticlassTrainingPicker";
import LoreSkillPicker from "@/components/LoreSkillPicker";
import {isLoreSubclass} from "@/lib/bardLore";
import AbilityAdvancePicker from "@/components/AbilityAdvancePicker";
import {abilityAdvanceDue} from "@/lib/abilityAdvance";
import {useState} from "react";
import {ArrowUp} from "lucide-react";
import {Button} from "@/components/ui/button";
import useClassPlayCatalog from "@/lib/useClassPlayCatalog";
import {advancementOptions,advancementOption,advancementSubclasses,advancementFeatures,multiclassLevelUpPatch} from "@/lib/multiclassLevelUp";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
export default function MulticlassLevelUpPanel({card,busy,onCancel,onSave,demo=false,demoCatalog}){
 const attrs=card.attributes||{},refs=card.source_refs||[];
 const catalogState=useClassPlayCatalog("2014",!demo,true),catalog=demo?demoCatalog:catalogState.data;
 const options=advancementOptions(attrs,refs),[name,setName]=useState(""),[subclass,setSub]=useState(""),[hpMode,setHP]=useState("fixed"),[roll,setRoll]=useState(""),[review,setReview]=useState(false),[asi,setAsi]=useState({}),[loreSkills,setLoreSkills]=useState([]),[training,setTraining]=useState({}),[divineFuryType,setDivineFuryType]=useState(""),[styleCantrip,setStyleCantrip]=useState({}),[knownReplacement,setKnownReplacement]=useState({}),[newSpellChoices,setNewSpellChoices]=useState({});
 const option=advancementOption(attrs,name,refs),subs=advancementSubclasses(catalog,name,attrs);
 const furyChoice=option?.needsSubclass&&name==="Barbaro"&&isZealotContext({id:"barbarian",edition:"2014",sub:zealotNorm(subclass)});
 const loreChoice=option?.needsSubclass&&name==="Bardo"&&isLoreSubclass(subclass);
 const features=advancementFeatures(catalog,option,subclass);
 let patch=null,basePatch=null,error="";
 try{basePatch=multiclassLevelUpPatch(attrs,{name,subclass,hpMode,roll,asi,loreSkills,training,divineFuryType,styleCantrip,knownReplacement},catalog,refs,{demo});patch=Object.keys(newSpellChoices).length?multiclassLevelUpPatch(attrs,{name,subclass,hpMode,roll,asi,loreSkills,training,divineFuryType,styleCantrip,knownReplacement,newSpellChoices},catalog,refs,{demo}):basePatch;}catch(err){error=err.message;}
 return <section data-testid="multiclass-level-up" className="space-y-3 border border-gold-deep/60 bg-card p-3 no-print">
  <h2 className="font-heading text-xl text-gold flex items-center gap-2"><ArrowUp className="w-5 h-5"/> Avanzamento multiclasse</h2>
  <p className="text-sm text-muted-foreground">Livello totale {attrs.livello} → {Number(attrs.livello)+1}</p>
  {!review?<>
   <label className="block text-sm text-gold">Quale classe vuoi avanzare?<select data-testid="multiclass-level-choice" className={field} disabled={busy} value={name} onChange={event=>{setName(event.target.value);setRoll("");setSub("");setAsi({});setLoreSkills([]);setTraining({});setDivineFuryType("");setStyleCantrip({});setKnownReplacement({});setNewSpellChoices({});}}><option value="">Scegli classe</option>{options.filter(o=>!o.newClass).map(o=><option key={o.name} value={o.name}>{o.name} · {o.level-1} → {o.level}</option>)}{options.some(o=>o.newClass)&&<optgroup label="Aggiungi una nuova classe">{options.filter(o=>o.newClass).map(o=><option key={o.name} value={o.name} disabled={o.errors.length>0}>{o.name} · Livello 1{o.errors.length?" (requisiti mancanti)":""}</option>)}</optgroup>}</select></label>
   {option&&<>
    {option.needsSubclass&&<label className="block text-sm text-gold">Sottoclasse di {name}<select data-testid="multiclass-level-subclass" className={field} value={subclass} onChange={e=>{setSub(e.target.value);setLoreSkills([]);setDivineFuryType("");setKnownReplacement({});setNewSpellChoices({});}} disabled={busy}><option value="">{demo?"Classe base (solo prova)":"Scegli sottoclasse"}</option>{subs.map(r=><option key={r.id||r.name} value={r.name}>{subclassOptionLabel(r)}</option>)}</select></label>}
    {option.newClass&&<MulticlassTrainingPicker attrs={attrs} name={name} catalog={catalog} refs={refs} choice={training} disabled={busy} onChange={setTraining}/>}
    {furyChoice&&<DivineFuryPicker choice={divineFuryType} onChange={setDivineFuryType} disabled={busy}/>}
    {loreChoice&&<LoreSkillPicker attrs={attrs} choice={loreSkills} onChange={setLoreSkills} disabled={busy}/>}
    {!demo&&catalogState.status==="loading"&&<p className="text-xs text-muted-foreground">Carico la progressione verificata…</p>}
    {!demo&&catalogState.status==="error"&&<Button type="button" variant="outline" onClick={catalogState.retry}>RIPROVA BIBLIOTECA</Button>}
    <label className="block text-sm text-gold">Aumento PF<select className={field} data-testid="multiclass-level-hp" value={hpMode} onChange={e=>setHP(e.target.value)} disabled={busy}><option value="fixed">Valore fisso del d{option.die} + Costituzione</option><option value="roll">Tiro del d{option.die} + Costituzione</option></select></label>
    {hpMode==="roll"&&<label className="text-sm text-gold">Risultato del dado<input type="number" inputMode="numeric" min="1" max={option.die} className={field} value={roll} onChange={e=>setRoll(e.target.value)}/></label>}
    {abilityAdvanceDue(name,option.level)&&<AbilityAdvancePicker attrs={attrs} catalog={catalog} className={name} nextLevel={option.level} sourceRefs={refs} choice={asi} onChange={setAsi} disabled={busy}/>}
    <KnownSpellAdvance attrs={attrs} catalog={catalog} className={name} nextLevel={option.level} refs={refs} subclass={subclass} value={knownReplacement} onChange={v=>{setKnownReplacement(v);setNewSpellChoices({});}} disabled={busy}/>
    {basePatch&&<LevelSpellChoices attrs={attrs} after={{...attrs,...basePatch}} catalog={catalog} className={name} nextLevel={option.level} refs={refs} value={newSpellChoices} onChange={setNewSpellChoices} disabled={busy}/>}
    <StyleCantripAdvance attrs={attrs} refs={refs} catalog={catalog} className={name} nextLevel={option.level} value={styleCantrip} onChange={setStyleCantrip} disabled={busy}/>
    {features.length>0&&<div className="border border-border p-2 text-sm"><strong className="text-gold">Nuovi privilegi dal manuale</strong>{features.map((v,i)=><p key={i}>{v}</p>)}</div>}
   </>}
   {name&&error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
   <Button type="button" className="w-full bg-gold text-obsidian" data-testid="review-multi-level" disabled={busy||!patch} onClick={()=>setReview(true)}>RIVEDI AVANZAMENTO</Button>
  </>:patch&&<>
   <div className="space-y-1 text-sm"><p className="font-heading text-lg text-gold">{patch.livelli_classi.map(r=>r.classe+" "+r.livello).join(" / ")}</p><p>PF massimi: {exhaustionEffectiveHPMax(attrs)??attrs.punti_ferita} → {exhaustionEffectiveHPMax({...attrs,...patch})??patch.punti_ferita}</p>{furyChoice&&<p>Furia Divina: {divineFuryType}</p>}{loreChoice&&<p>Nuove competenze: {loreSkills.join(" · ")}</p>}{option?.newClass&&(training.skill||training.instrument)&&<p>Nuove competenze scelte: {[training.skill,training.instrument].filter(Boolean).join(" · ")}</p>}{styleCantrip.from&&styleCantrip.to&&<p>Trucchetto dello stile sostituito.</p>}{knownReplacement.from!==undefined&&knownReplacement.from!==""&&knownReplacement.to&&<p>Incantesimo conosciuto sostituito: {attrs.incantesimi?.[Number(knownReplacement.from)]?.nome} → {patch.incantesimi?.find(r=>r?.card_id===knownReplacement.to||r?.reference_id===knownReplacement.to)?.nome??"nuova scelta verificata"}</p>}{asi.maneuverFrom&&asi.maneuverTo&&<p>Manovra sostituita: {BATTLE_MANEUVERS.find(r=>r.id===asi.maneuverFrom)?.name} → {BATTLE_MANEUVERS.find(r=>r.id===asi.maneuverTo)?.name}</p>}{asi.styleFrom&&asi.styleTo&&<p>Stile sostituito: {fightingStyleLabel(fightingStyleSelections(attrs,refs).find(r=>r.grant===asi.styleFrom)?.style)} → {fightingStyleLabel(asi.styleTo)}</p>}{asi.featStyleTo&&<p>Stile del talento sostituito: {fightingStyleLabel(fightingStyleSelections(attrs,refs).find(r=>r.grant==="feat-fighting-initiate")?.style)} → {fightingStyleLabel(asi.featStyleTo)}</p>}{Object.values(newSpellChoices).flat().length>0&&<p>Nuove scelte di magia: {Object.values(newSpellChoices).flat().map(id=>[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])].find(r=>r.id===id)?.name??id).join(" · ")}</p>}{patch.maestria_abilita&&asi.expertiseFrom&&asi.expertiseTo&&<p>Maestria di Bardo sostituita: {asi.expertiseFrom} → {asi.expertiseTo}</p>}{patch.incantesimi&&String(asi.cantripFrom??"").trim()!==""&&asi.cantripTo&&<p>Trucchetto sostituito: {attrs.incantesimi?.[Number(asi.cantripFrom)]?.nome??attrs.incantesimi?.[Number(asi.cantripFrom)]?.name} → {patch.incantesimi?.[Number(asi.cantripFrom)]?.nome}</p>}{asi.sorcererMetaFrom&&asi.sorcererMetaTo&&<p>Metamagia dello Stregone: {metamagicDefinitions.find(r=>r.id===asi.sorcererMetaFrom)?.name} → {metamagicDefinitions.find(r=>r.id===asi.sorcererMetaTo)?.name}</p>}{asi.metaFrom&&asi.metaTo&&<p>Metamagia del talento: {metamagicDefinitions.find(r=>r.id===asi.metaFrom)?.name} → {metamagicDefinitions.find(r=>r.id===asi.metaTo)?.name}</p>}<WarlockVersatilitySummary before={attrs} patch={patch} choice={asi.warlockVersatility}/><p>Competenza: +{patch.bonus_competenza} · Dadi vita: {patch.dadi_vita}</p>{patch.slot_incantesimi.map((r,i)=><p key={i}>Slot livello {r.livello}{r.recupero==="breve"?" · Patto":""}: {r.totale-r.usati}/{r.totale}</p>)}</div>
   <Button type="button" data-testid="confirm-multi-level" className="w-full bg-gold text-obsidian" disabled={busy} onClick={()=>onSave(patch)}>CONFERMA AVANZAMENTO</Button>
   <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={()=>setReview(false)}>INDIETRO</Button>
  </>}
  <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={onCancel}>ANNULLA</Button>
 </section>;
}
