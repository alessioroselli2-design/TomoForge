import {draconicLevel} from "./sorcererOrigins";
import {newZealotChoice} from "./zealotMechanics";
import {entryTrainingPatch} from "./multiclassTraining";
import {loreSkillGrant} from "./bardLore";
import {abilityAdvancePatch} from "./abilityAdvance";
import {gameNumber,gameVitals} from "./characterPlay";
import {classContext,gameClassContexts,hasMulticlass,CLASS_NAMES,multiclassComposition,multiclassPrerequisiteErrors,classHitDie,subclassUnlock,normalizeClassResources,classSpellcasting} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {nextCharacterLevel,verifiedProgressionSlots,verifiedLevelSubclasses} from "./characterLevelUp";
export function levelUpRows(attrs,refs=[]){
 const contexts=gameClassContexts(attrs,refs);
 if(!contexts.length||contexts.some(c=>c.edition!=="2014")||!nextCharacterLevel(attrs))return [];
 return hasMulticlass(attrs)?contexts.map((c,index)=>({classe:c.name,livello:c.level,sottoclasse:attrs.livelli_classi[index].sottoclasse||""})): [{classe:contexts[0].name,livello:contexts[0].level,sottoclasse:attrs.sottoclasse||""}];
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
export const advancementSubclasses=verifiedLevelSubclasses;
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
 const gain=Math.max(1,roll+Math.floor((con-10)/2))+Math.max(0,draconicLevel({...attrs,...patch},refs)-draconicLevel(attrs,refs));
 if(hp.max+gain>9999)throw Error("PF massimi non validi.");
 Object.assign(patch,{punti_ferita:String(hp.max+gain),pf_attuali:String(hp.current>0?hp.current+gain:0)});
 patch.slot_incantesimi=verifiedProgressionSlots(attrs,{...attrs,...patch},refs);
 const result=abilityAdvancePatch(attrs,patch,{name:option.name,level:option.level,choice:choices.asi,catalog});
 if(option.newClass)Object.assign(result,entryTrainingPatch(attrs,option.name,choices.training,catalog,refs));
 // The saved summary is only unambiguous when every caster uses the same
 // ability. Preserve explicit house-rule overrides instead of selecting the
 // starting class's DC for spells learned in another class.
 const previous=classSpellcasting(attrs,refs),next=classSpellcasting({...attrs,...result},refs);
 const sameAbility=rows=>rows.length>0&&rows.every(c=>c.ability===rows[0].ability&&c.dc!==null);
 const number=value=>/^[+-]?\d+$/.test(String(value??"").trim())?Number(value):null;
 const empty=value=>value===undefined||value===null||String(value).trim()==="";
 const fmt=value=>(value>=0?"+":"")+value;
 if(sameAbility(next)){
  const cast=next[0],old=sameAbility(previous)?previous[0]:null;
  const abilityNames={for:"Forza",des:"Destrezza",cos:"Costituzione",int:"Intelligenza",sag:"Saggezza",car:"Carisma"};
  const oldAbility=norm(attrs.caratteristica_incantatore);
  if(!oldAbility||old&&[old.ability,norm(abilityNames[old.ability])].includes(oldAbility)){
   result.caratteristica_incantatore=abilityNames[cast.ability];
   result.modificatore_incantatore=fmt(cast.attack-result.bonus_competenza);
  }
  if(empty(attrs.cd_incantesimi)||old&&number(attrs.cd_incantesimi)===old.dc)result.cd_incantesimi=String(cast.dc);
  if(empty(attrs.bonus_attacco_incantesimi)||old&&number(attrs.bonus_attacco_incantesimi)===old.attack)result.bonus_attacco_incantesimi=fmt(cast.attack);
 }
 // ASI and feats may change a resource's ability-based maximum; normalize
 // only after those choices, leaving existing expenditures untouched.
 Object.assign(result,loreSkillGrant(attrs,{...attrs,...result},choices.loreSkills,refs),newZealotChoice(attrs,{...attrs,...result},choices.divineFuryType,refs));
 Object.assign(result,normalizeClassResources({...attrs,...result},refs));
 return result;
}
export function advancementFeatures(catalog,option,subclass){
 if(!option||catalog?.edition!=="2014")return [];
 const cls=(catalog.classes||[]).find(r=>norm(r.name)===norm(option.name));
 const sub=advancementSubclasses(catalog,option.name).find(r=>norm(r.name)===norm(subclass||option.rows.find(r=>r.classe===option.name)?.sottoclasse));
 return [...(cls?.progression||[]),...(sub?.progression||[])].filter(r=>r.level===option.level).map(r=>r.label);
}
