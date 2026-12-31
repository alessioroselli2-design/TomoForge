import {gameClassContexts} from "./classFeatures";
import {loreBard,loreSkillGrant} from "./bardLore";
import {skillAbilities,permanentSkillKeys,knownToolKeys} from "./proficiencyRules";
import {normalizeRuleName as norm} from "./transformationState";

// 2014 PHB multiclassing proficiency table (not the starting class list).
// Artificer uses its separate 2014-compatible Tasha multiclass rule.
const grants={
 Barbaro:{armor:["Scudi"],weapons:["Armi semplici","Armi da guerra"]},
 Bardo:{armor:["Armature leggere"],skill:"any",instrument:true},
 Chierico:{armor:["Armature leggere","Armature medie","Scudi"]},
 Druido:{armor:["Armature leggere","Armature medie","Scudi"]},
 Guerriero:{armor:["Armature leggere","Armature medie","Scudi"],weapons:["Armi semplici","Armi da guerra"]},
 Monaco:{weapons:["Armi semplici","Spade corte"]},
 Paladino:{armor:["Armature leggere","Armature medie","Scudi"],weapons:["Armi semplici","Armi da guerra"]},
 Ranger:{armor:["Armature leggere","Armature medie","Scudi"],weapons:["Armi semplici","Armi da guerra"],skill:["Addestrare Animali","Atletica","Furtività","Indagare","Intuizione","Natura","Percezione","Sopravvivenza"]},
 Ladro:{armor:["Armature leggere"],skill:["Acrobazia","Atletica","Furtività","Indagare","Inganno","Intimidire","Intrattenere","Intuizione","Percezione","Persuasione","Rapidità di Mano"],tools:["Arnesi da scasso"]},
 Stregone:{},Warlock:{armor:["Armature leggere"],weapons:["Armi semplici"]},Mago:{},
 Artefice:{armor:["Armature leggere","Armature medie","Scudi"],tools:["Arnesi da scasso","Strumenti da inventore"]}
};
// Official 2014 equipment examples. Prefer the verified Italian catalogue
// spelling when present; never offer an artisan or gaming set as music.
const music=["Ciaramella","Cornamusa","Corno","Dulcimer","Flauto","Flauto di Pan","Lira","Liuto","Tamburo","Viola"];
const toolKey=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
const label=v=>typeof v==="string"?v:v?.nome??v?.name??"";
const append=(existing,items)=>{
 const old=list(existing),keys=new Set(old.map(v=>norm(label(v))));
 return [...old,...items.filter(v=>!keys.has(norm(v))&&keys.add(norm(v)))];
};
export function entryTrainingOptions(a,name,catalog,refs=[]){
 const grant=grants[name];if(!grant)return null;
 const known=permanentSkillKeys(a),tools=knownToolKeys(a,refs).map(toolKey);
 const classSkills=(grant.skill==="any"?Object.keys(skillAbilities):grant.skill??[]).filter(s=>!known.includes(norm(s)));
 const skills=grant.skill&&!classSkills.length?Object.keys(skillAbilities).filter(s=>!known.includes(norm(s))):classSkills;
 const catalogMusic=(catalog?.edition==="2014"?catalog.tools??[]:[]).filter(r=>r.source?.edition==="2014"&&music.some(n=>toolKey(n)===toolKey(r.key??r.name)));
 const instruments=grant.instrument?music.map(n=>catalogMusic.find(r=>toolKey(r.key??r.name)===toolKey(n))?.name??n).filter(n=>!tools.includes(toolKey(n))):[];
 return {armor:grant.armor??[],weapons:grant.weapons??[],tools:grant.tools??[],skills,instruments,needsSkill:Boolean(grant.skill&&skills.length),needsInstrument:Boolean(grant.instrument&&instruments.length)};
}
export function entryTrainingPatch(a,name,choices={},catalog,refs=[]){
 const g=entryTrainingOptions(a,name,catalog,refs);if(!g)throw Error("Classe non riconosciuta.");
 if(g.needsSkill&&!g.skills.includes(choices.skill)||!g.needsSkill&&choices.skill)throw Error("Scegli una nuova competenza consentita per "+name+".");
 if(g.needsInstrument&&!g.instruments.some(v=>toolKey(v)===toolKey(choices.instrument))||!g.needsInstrument&&choices.instrument)throw Error("Scegli un nuovo strumento musicale consentito per il Bardo.");
 const patch={};
 const oldArmor=a.competenze_armature??a.competenza_armature,oldWeapons=a.competenze_armi;
 const armorKeys=list(oldArmor).map(v=>norm(label(v))),weaponKeys=list(oldWeapons).map(v=>norm(label(v)));
 const allArmor=armorKeys.some(v=>/tutte/.test(v)),allWeapons=weaponKeys.some(v=>/tutte/.test(v));
 const armor=g.armor.filter(v=>v==="Scudi"?!armorKeys.some(s=>s.includes("scud")):!allArmor&&!armorKeys.some(s=>s.includes(v.includes("leggere")?"legger":"medi")));
 const weapons=g.weapons.filter(v=>!allWeapons&&!(v==="Armi semplici"&&weaponKeys.some(s=>s.includes("armi semplici")))&&!(v==="Armi da guerra"&&weaponKeys.some(s=>s.includes("marzial")))&&!(v==="Spade corte"&&weaponKeys.some(s=>s.includes("armi da guerra")||s.includes("marzial")||s==="spada corta")));
 if(armor.length)patch.competenze_armature=append(oldArmor,armor);
 if(weapons.length)patch.competenze_armi=append(oldWeapons,weapons);
 if(choices.skill)patch.competenze=append(a.competenze,[choices.skill]);
 const trained=[...g.tools,...(choices.instrument?[choices.instrument]:[])],knownTools=new Set(list(a.strumenti).map(v=>toolKey(label(v))));
 if(trained.length){const additions=trained.filter(v=>!knownTools.has(toolKey(v)));if(additions.length)patch.strumenti=append(a.strumenti,additions).map(label).filter(Boolean).join(", ");}
 return patch;
}

// A freshly composed character needs the same entry training as a series
// of one-level advances. Apply in composition order, with no grants from
// the starting class's multiclass table and no duplicated skill choices.
export function creationTrainingPlan(a,draft={},catalog,refs=[]){
 const contexts=gameClassContexts(a,refs),steps=[],errors=[],patch={};let working={...a};
 if(contexts.length<2)return {steps,errors,patch,working,lore:false};
 for(const c of contexts.slice(1)){
  const choice=draft.byClass?.[c.id]??{};
  steps.push({id:c.id,name:c.name,attrs:working,choice});
  try{const p=entryTrainingPatch(working,c.name,choice,catalog,refs);Object.assign(patch,p);working={...working,...p};}
  catch(e){errors.push(e.message);}
 }
 const lore=Boolean(loreBard(working,refs)),loreAttrs=working;
 if(lore){try{const p=loreSkillGrant({},working,draft.loreSkills,refs);Object.assign(patch,p);working={...working,...p};}catch(e){errors.push(e.message);}}
 return {steps,errors,patch,working,lore,loreAttrs};
}
