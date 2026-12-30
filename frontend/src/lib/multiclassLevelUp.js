import {canonicalClassName} from "./classPlayCatalog";
import {abilityAdvancePatch} from "./abilityAdvance";
import {gameNumber,gameVitals} from "./characterPlay";
import {classContext,gameClassContexts,hasMulticlass,CLASS_NAMES,multiclassComposition,multiclassPrerequisiteErrors,classHitDie,classSlots,subclassUnlock,normalizeClassResources} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {nextCharacterLevel} from "./characterLevelUp";
export function levelUpRows(attrs,refs=[]){
 const contexts=gameClassContexts(attrs,refs);
 if(!contexts.length||contexts.some(c=>c.edition!=="2014")||!nextCharacterLevel(attrs))return [];
 return hasMulticlass(attrs)?attrs.livelli_classi.map(r=>({...r})): [{classe:contexts[0].name,livello:contexts[0].level,sottoclasse:attrs.sottoclasse||""}];
}
export function advancementOption(attrs,name,refs=[]){
 const rows=levelUpRows(attrs,refs);
 if(!rows.length||!CLASS_NAMES.includes(name))return null;
 const existing=rows.find(r=>r.classe===name);
 const level=existing?Number(existing.livello)+1:1;
 const nextRows=existing?rows.map(r=>r.classe===name?{...r,livello:level}:r):[...rows,{classe:name,livello:1,sottoclasse:""}];
 if(nextRows.length<2)return null; // single-class route remains unchanged
 const patch=multiclassComposition(nextRows);
 return {name,level,newClass:!existing,rows:nextRows,die:classHitDie(name),needsSubclass:level>=subclassUnlock(name)&&!(existing?.sottoclasse),errors:existing?[]:multiclassPrerequisiteErrors({...attrs,...patch},refs)};
}
export function advancementOptions(attrs,refs=[]){
 return CLASS_NAMES.map(name=>advancementOption(attrs,name,refs)).filter(Boolean);
}
export function advancementSubclasses(catalog,name){
 if(catalog?.edition!=="2014")return [];
 return Array.from(new Map((catalog.subclasses||[]).filter(s=>s.source?.edition==="2014"&&canonicalClassName(s.parent)===canonicalClassName(name)).map(s=>[norm(s.name),s])).values());
}
const key=r=>Number(r.livello)+":"+(r.recupero==="breve"?"pact":"ordinary");
function verifiedProgressionSlots(attrs,next,refs){
 const old=classSlots(attrs,refs),target=classSlots(next,refs);
 const raw=attrs.slot_incantesimi??[];
 if(!Array.isArray(raw))throw Error("Slot salvati non riconosciuti.");
 const extras=raw.filter(r=>r?.origine==="tf:sorcery"||r?.recupero==="manuale");
 const base=raw.filter(r=>!extras.includes(r));
 const saved=base.length?base:old;
 if(saved.length!==old.length||new Set(saved.map(key)).size!==saved.length||old.some(r=>!saved.some(s=>key(s)===key(r)&&Number(s.totale)===r.totale)))throw Error("Slot personalizzati diversi dalla progressione verificata: correggili in Modifica dati prima di avanzare.");
 const updated=target.map(r=>{
  // The pact pool keeps its spent uses even when its slot level increases.
  const prior=saved.find(s=>r.recupero==="breve"?s.recupero==="breve":key(s)===key(r));
  const used=prior?gameNumber(prior.usati??0,99):0;
  if(used===null||used>r.totale)throw Error("Slot consumati non riconosciuti.");
  return {...r,usati:used};
 });
 if(saved.some(r=>r.recupero!=="breve"&&!target.some(s=>key(s)===key(r))))throw Error("La nuova composizione cambierebbe slot già salvati: verifica i dati.");
 return [...updated,...extras];
}
export function multiclassLevelUpPatch(attrs,choices,catalog,refs=[],{demo=false}={}){
 const option=advancementOption(attrs,choices.name,refs);
 if(!option)throw Error("Scegli una classe da avanzare.");
 if(option.errors.length)throw Error(option.errors.join("; "));
 if(attrs.trasformazione_attiva||attrs.privilegi_classe_gioco?.active?.wild)throw Error("Termina la trasformazione prima di avanzare.");
 const rows=option.rows.map(r=>({...r}));
 if(option.needsSubclass){
  const found=advancementSubclasses(catalog,option.name).find(r=>r.name===choices.subclass);
  if(!found&&!demo)throw Error("Scegli la sottoclasse verificata per "+option.name+".");
  if(choices.subclass&&!found)throw Error("Sottoclasse non verificata.");
  if(found)rows.find(r=>r.classe===option.name).sottoclasse=found.name;
 }
 const patch=multiclassComposition(rows),hp=gameVitals(attrs),con=gameNumber(attrs.cos,30);
 if(!con||!hp.max||hp.current===null)throw Error("Completa Costituzione e PF nella scheda prima di avanzare.");
 const sides=option.die,roll=choices.hpMode==="roll"?gameNumber(choices.roll,sides):sides/2+1;
 if(!roll)throw Error("Inserisci il risultato del d"+sides+".");
 const gain=Math.max(1,roll+Math.floor((con-10)/2));
 if(hp.max+gain>9999)throw Error("PF massimi non validi.");
 Object.assign(patch,{punti_ferita:String(hp.max+gain),pf_attuali:String(hp.current>0?hp.current+gain:0)});
 patch.slot_incantesimi=verifiedProgressionSlots(attrs,{...attrs,...patch},refs);
 Object.assign(patch,normalizeClassResources({...attrs,...patch},refs));
 return abilityAdvancePatch(attrs,patch,{name:option.name,level:option.level,choice:choices.asi,catalog});
}
export function advancementFeatures(catalog,option,subclass){
 if(!option||catalog?.edition!=="2014")return [];
 const cls=(catalog.classes||[]).find(r=>norm(r.name)===norm(option.name));
 const sub=advancementSubclasses(catalog,option.name).find(r=>norm(r.name)===norm(subclass||option.rows.find(r=>r.classe===option.name)?.sottoclasse));
 return [...(cls?.progression||[]),...(sub?.progression||[])].filter(r=>r.level===option.level).map(r=>r.label);
}
