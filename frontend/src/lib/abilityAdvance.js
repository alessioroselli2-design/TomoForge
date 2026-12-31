import {metamagicDefinitions} from "./metamagicOptions";
import {skillAbilities,permanentSkillKeys,knownToolKeys} from "./proficiencyRules";
import {gameNumber} from "./characterPlay";
import {classContext,gameClassContexts,classSpellcasting} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
export const abilityOptions=[["for","Forza"],["des","Destrezza"],["cos","Costituzione"],["int","Intelligenza"],["sag","Saggezza"],["car","Carisma"]];
const validAbilities=abilityOptions.map(r=>r[0]);
const standard=[4,8,12,16,19];
export function abilityAdvanceDue(name,level,edition="2014"){
 const c=classContext({classe:name,livello:1,regolamento:edition});
 if(!c||edition!=="2014")return false;
 return [...standard,...(c.id==="fighter"?[6,14]:c.id==="rogue"?[10]:[])].includes(Number(level));
}
const talentList=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/).filter(Boolean):[];
const featKey=v=>norm(v).replace(/[’\x27]/g," ");
const talentName=t=>featKey(typeof t==="string"?t:t?.nome||t?.name);
const supportedFeats={"guaritore":"healer","adepto elementale":"elemental-adept","linguista":"linguist","condottiero ispiratore":"inspiring-leader","leader ispiratore":"inspiring-leader","inspiring leader":"inspiring-leader","robusto":"tough","tough":"tough","allerta":"alert","alert":"alert","resiliente":"resilient","osservatore":"observant","atleta":"athlete","mente acuta":"keen","attore":"actor","fortunato":"lucky","combattente a due armi":"dual-wielder","esperto di dungeon":"dungeon-delver","maestro delle armature pesanti":"heavy-armor-master","maestro delle armature medie":"medium-armor-master","mobilita":"mobile","tenace":"durable","incantatore da guerra":"war-caster","corazze leggere":"light-armor","corazze medie":"medium-armor","corazze pesanti":"heavy-armor","maestro d armi possenti":"great-weapon-master","maestro in armi pesanti":"great-weapon-master","tiratore scelto":"sharpshooter","tiratore di prima":"sharpshooter","maestro delle armi su asta":"polearm-master","esperto di balestre":"crossbow-expert","esperto in balestre":"crossbow-expert","sentinella":"sentinel","duellante difensivo":"defensive-duelist","maestro degli scudi":"shield-master","aggressore selvaggio":"savage-attacker","attaccante selvaggio":"savage-attacker","carica":"charger","maestro d armi":"weapon-master","abile":"skilled","sterminatore di maghi":"mage-slayer","adepto di metamagia":"metamagic-adept"};
const featStats={linguist:["int"],resilient:validAbilities,observant:["int","sag"],athlete:["for","des"],keen:["int"],actor:["car"],"heavy-armor-master":["for"],"light-armor":["for","des"],"medium-armor":["for","des"],"heavy-armor":["for"],durable:["cos"],"weapon-master":["for","des"]};
export const elementalAdeptTypes=["acido","freddo","fuoco","fulmine","tuono"];
export function elementalAdeptLearned(a){return [...new Set(talentList(a).filter(t=>supportedFeats[talentName(t)]==="elemental-adept"&&elementalAdeptTypes.includes(t?.elemento)).map(t=>t.elemento))];}
export const elementalAdeptChoices=a=>elementalAdeptTypes.filter(t=>!elementalAdeptLearned(a).includes(t));
const languageList=a=>Array.isArray(a.linguaggi)?a.linguaggi:typeof a.linguaggi==="string"?a.linguaggi.split(/[,;\n]/).filter(Boolean):[];
const languageNames=a=>languageList(a).map(v=>norm(typeof v==="string"?v:v?.nome??v?.name));
export const linguistLanguageOptions=a=>["Comune","Nanico","Elfico","Gigante","Gnomesco","Goblin","Halfling","Orchesco","Abissale","Celestiale","Draconico","Gergo delle Profondità","Infernale","Primordiale","Silvano","Sottocomune"].filter(v=>!languageNames(a).includes(norm(v)));
export function advanceFeatWeapons(feat,catalog){
 if(supportedFeats[featKey(feat?.name)]!=="weapon-master"||catalog?.edition!=="2014")return [];
 const unique=new Map();
 for(const w of catalog.weapons||[])if(w.source?.edition==="2014"&&w.id&&w.name&&/^(semplice|guerra)_(mischia|distanza)$/.test(w.category)&&!unique.has(featKey(w.name)))unique.set(featKey(w.name),w);
 return [...unique.values()];
}
export function advanceFeatSkillChoices(a,feat,catalog,refs=[]){
 if(supportedFeats[featKey(feat?.name)]!=="skilled"||catalog?.edition!=="2014")return [];
 const skills=permanentSkillKeys(a),tools=knownToolKeys(a,refs),seen=new Set();
 return [...Object.keys(skillAbilities).filter(name=>!skills.includes(norm(name))).map(name=>({id:"skill:"+norm(name),name,kind:"skill"})),
  ...(catalog.tools??[]).filter(r=>r.id&&r.name&&r.source?.edition==="2014"&&!tools.includes(r.key??norm(r.name))&&!seen.has(r.key??norm(r.name))&&seen.add(r.key??norm(r.name))).map(r=>({id:"tool:"+r.id,name:r.name,kind:"tool"}))];
}
export const advanceFeatAbilities=feat=>featStats[supportedFeats[featKey(feat?.name)]]||[];
export function resilientAbility(a){const t=talentList(a).find(row=>supportedFeats[talentName(row)]==="resilient"&&validAbilities.includes(row?.caratteristica));return t?.caratteristica??null;}
export const advanceFeatKey=name=>supportedFeats[featKey(name)]??null;
export function hasAdvanceFeat(a,key){return talentList(a).some(t=>supportedFeats[talentName(t)]===key);}
export function armorProficiencies(a){
 const raw=a.competenze_armature??a.competenza_armature;
 const list=Array.isArray(raw)?raw:typeof raw==="string"?raw.split(/[,;\n]/):[];
 const tokens=list.map(v=>norm(typeof v==="string"?v:v?.nome||v?.name));
 const classes=gameClassContexts(a),first=classes[0]?.id;
 const light=first==="barbarian"||classes.some(c=>["bard","cleric","druid","fighter","paladin","ranger","rogue","warlock","artificer"].includes(c.id)||c.id==="wizard"&&c.sub==="canto della lama"&&c.level>=2)||tokens.some(v=>/legger|tutte/.test(v))||hasAdvanceFeat(a,"light-armor")||hasAdvanceFeat(a,"medium-armor")||hasAdvanceFeat(a,"heavy-armor");
 const medium=first==="barbarian"||classes.some(c=>["cleric","druid","fighter","paladin","ranger","artificer"].includes(c.id)||c.id==="warlock"&&c.sub==="lama del sortilegio"||c.id==="bard"&&c.level>=3&&["collegio del valore","collegio delle spade"].includes(c.sub))||tokens.some(v=>/medi|tutte/.test(v))||hasAdvanceFeat(a,"medium-armor")||hasAdvanceFeat(a,"heavy-armor");
 const heavy=["fighter","paladin"].includes(first)||classes.some(c=>c.id==="cleric"&&["dominio della vita","dominio della guerra","dominio della natura","dominio della tempesta","dominio della forgia"].includes(c.sub)||c.id==="artificer"&&c.sub==="armaiolo"&&c.level>=3)||tokens.some(v=>/pesant|tutte/.test(v))||hasAdvanceFeat(a,"heavy-armor");
 return {light,medium,heavy};
}
function featEligible(a,key){
 const armor=armorProficiencies(a);
 if(key==="inspiring-leader"&&!(Number(a.car)>=13))return false;
 if(key==="defensive-duelist"&&!(Number(a.des)>=13))return false;
 if(key==="medium-armor"&&!armor.light||["heavy-armor","medium-armor-master"].includes(key)&&!armor.medium||key==="heavy-armor-master"&&!armor.heavy)return false;
 if(key==="metamagic-adept"&&!classSpellcasting(a).some(c=>c.maxSpellLevel>0))return false;
 if(key==="elemental-adept"&&!(classSpellcasting(a).length||a.trucchetti?.length||a.incantesimi?.length))return false;
 if(key==="linguist"&&linguistLanguageOptions(a).length<3)return false;
 if(key==="war-caster"&&!classSpellcasting(a).length&&!a.trucchetti?.length&&!a.incantesimi?.length)return false;
 return true;
}
export function verifiedAdvanceFeats(a,catalog){
 if(catalog?.edition!=="2014")return [];
 return (catalog.feats||[]).filter(f=>f.source?.edition==="2014"&&supportedFeats[featKey(f.name)]&&(!hasAdvanceFeat(a,supportedFeats[featKey(f.name)])||supportedFeats[featKey(f.name)]==="elemental-adept"&&elementalAdeptChoices(a).length>0)&&featEligible(a,supportedFeats[featKey(f.name)])&&(supportedFeats[featKey(f.name)]!=="weapon-master"||advanceFeatWeapons(f,catalog).length>=4)&&(supportedFeats[featKey(f.name)]!=="skilled"||advanceFeatSkillChoices(a,f,catalog).length>=3));
}
const mod=value=>Math.floor((Number(value)-10)/2);
const numeric=value=>/^[-+]?\d+$/.test(String(value??"").trim())?Number(value):null;
const fmt=n=>n>=0?"+"+n:String(n);
const abilityKey=value=>abilityOptions.find(([k,n])=>[norm(k),norm(n)].includes(norm(value)))?.[0];
export function abilityAdvancePatch(a,base,{name,level,edition="2014",choice,catalog,increaseCurrent=true}){
 const result={...base},newTotal=gameNumber(base.livello,20);
 if(!newTotal)throw Error("Livello complessivo non valido.");
 const addHP=n=>{
  if(!n)return;
  const hp=gameNumber(result.punti_ferita),current=gameNumber(result.pf_attuali);
  if(hp===null||current===null||hp+n>9999)throw Error("PF non validi.");
  result.punti_ferita=String(hp+n);if(current>0&&increaseCurrent)result.pf_attuali=String(Math.min(hp+n,current+n));
 };
 if(hasAdvanceFeat(a,"tough"))addHP(2);
 if(!abilityAdvanceDue(name,level,edition))return result;
 if(!choice?.mode)throw Error("Scegli l’aumento di caratteristica o un talento verificato.");
 if(choice.metaFrom||choice.metaTo){
  const known=Array.isArray(a.metamagia_talento)?a.metamagia_talento:[],other=Array.isArray(a.metamagia_conosciuta)?a.metamagia_conosciuta:[];
  if(!hasAdvanceFeat(a,"metamagic-adept")||!known.includes(choice.metaFrom)||!metamagicDefinitions.some(r=>r.id===choice.metaTo)||[...known,...other].includes(choice.metaTo))throw Error("Sostituzione di Metamagia del talento non valida.");
  result.metamagia_talento=known.map(v=>v===choice.metaFrom?choice.metaTo:v);
 }
 if(choice.mode==="feat"){
  const item=verifiedAdvanceFeats(a,catalog).find(f=>f.id===choice.feat);
  if(!item)throw Error("Talento non disponibile, già conosciuto o non verificato.");
  const key=supportedFeats[featKey(item.name)];
  const eligible=advanceFeatAbilities(item),ability=eligible.length===1?eligible[0]:choice.ability;
  if(eligible.length&&(!eligible.includes(ability)||!gameNumber(a[ability],19)))throw Error("Scegli una caratteristica valida per il talento (massimo 20).");
  result.talenti=[...talentList(a),{nome:item.name,reference_id:item.id,automazione:key,...(eligible.length?{caratteristica:ability}:{})}];
  if(key==="elemental-adept"){
   if(!elementalAdeptChoices(a).includes(choice.element))throw Error("Scegli un tipo di danno elementale non già scelto.");
   result.talenti[result.talenti.length-1].elemento=choice.element;
  }
  if(key==="linguist"){
   const options=linguistLanguageOptions(a),choices=choice.languages;
   if(!Array.isArray(choices)||choices.length!==3||new Set(choices).size!==3||choices.some(v=>!options.includes(v)))throw Error("Scegli tre lingue distinte non già conosciute.");
   result.linguaggi=[...languageList(a),...choices];result.talenti[result.talenti.length-1].lingue=choices;
  }
  if(key==="weapon-master"){
   const choices=choice.weapons,options=advanceFeatWeapons(item,catalog);
   if(!Array.isArray(choices)||choices.length!==4||new Set(choices).size!==4||choices.some(id=>!options.some(w=>w.id===id)))throw Error("Scegli quattro armi semplici o da guerra distinte dal catalogo verificato.");
   const previous=Array.isArray(a.competenze_armi)?a.competenze_armi:typeof a.competenze_armi==="string"?a.competenze_armi.split(/[,;\n]/).filter(Boolean):[];
   const learned=choices.map(id=>options.find(w=>w.id===id).name),existing=new Set(previous.map(v=>featKey(typeof v==="string"?v:v?.nome||v?.name)));
   result.competenze_armi=[...previous,...learned.filter(name=>!existing.has(featKey(name)))];
   result.talenti[result.talenti.length-1].armi=learned;
  }
  if(key==="skilled"){
   const options=advanceFeatSkillChoices(a,item,catalog),ids=choice.proficiencies;
   if(!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3||ids.some(id=>!options.some(r=>r.id===id)))throw Error("Scegli tre nuove competenze distinte in abilità o strumenti verificati.");
   const chosen=ids.map(id=>options.find(r=>r.id===id)),previous=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
   const newSkills=chosen.filter(r=>r.kind==="skill").map(r=>r.name),newTools=chosen.filter(r=>r.kind==="tool").map(r=>r.name);
   if(newSkills.length)result.competenze=[...previous(a.competenze),...newSkills];
   if(newTools.length)result.strumenti=[...previous(a.strumenti).map(v=>typeof v==="string"?v:v?.nome??v?.name).filter(Boolean),...newTools].join(", ");
   result.talenti[result.talenti.length-1].competenze=chosen.map(r=>r.name);
  }
  if(eligible.length)result[ability]=String(Number(a[ability])+1);
  if(key==="observant"){const previous=numeric(a.percezione_passiva);if(previous!==null)result.percezione_passiva=String(previous+5+(ability==="sag"?mod(result.sag)-mod(a.sag):0));}
  if(eligible.length){const conDiff=result.cos===undefined?0:mod(result.cos)-mod(a.cos);addHP(conDiff*newTotal);if(result.des!==undefined&&numeric(a.iniziativa)!==null)result.iniziativa=fmt(numeric(a.iniziativa)+mod(result.des)-mod(a.des));
   const castKey=abilityKey(a.caratteristica_incantatore),oldMod=numeric(a.modificatore_incantatore),oldProf=numeric(a.bonus_competenza)??2+Math.floor((Number(a.livello)-1)/4),newProf=numeric(result.bonus_competenza)??oldProf;
   if(castKey===ability&&oldMod===mod(a[ability])){const m=mod(result[ability]);result.modificatore_incantatore=fmt(m);if(numeric(a.cd_incantesimi)===8+oldProf+oldMod)result.cd_incantesimi=String(8+newProf+m);if(numeric(a.bonus_attacco_incantesimi)===oldProf+oldMod)result.bonus_attacco_incantesimi=fmt(newProf+m);}
  }
  if(key==="tough")addHP(2*newTotal);
  if(["light-armor","medium-armor","heavy-armor"].includes(key)){const list=Array.isArray(a.competenze_armature)?a.competenze_armature:typeof a.competenze_armature==="string"?a.competenze_armature.split(/[,;\n]/):[];const learned=key==="light-armor"?["Armature leggere"]:key==="medium-armor"?["Armature medie","Scudi"]:["Armature pesanti"];result.competenze_armature=[...new Set([...list,...learned])];}
  if(key==="mobile"){const speed=String(a.velocita??"").match(/^(\d+(?:[.,]\d+)?)\s*(m|metri)?$/i);if(speed)result.velocita=String(Number(speed[1].replace(",","."))+3)+(speed[2]?" "+speed[2]:"");}
  if(key==="alert"){const old=numeric(a.iniziativa);if(old!==null)result.iniziativa=fmt(old+5);else if(!String(a.iniziativa??"").trim()&&gameNumber(a.des,30)!==null)result.iniziativa=fmt(mod(a.des)+5);}
  return result;
 }
 if(choice.mode!=="scores"||!validAbilities.includes(choice.first)||!validAbilities.includes(choice.second))throw Error("Scegli i due punti di caratteristica.");
 for(const key of [choice.first,choice.second]){
  const old=gameNumber(result[key]??a[key],30);
  if(old===null||old<1||old>=20)throw Error("La caratteristica scelta deve essere compilata e non può superare 20.");
  result[key]=String(old+1);
 }
 const conDiff=result.cos===undefined?0:mod(result.cos)-mod(a.cos);
 addHP(conDiff*newTotal);
 if(result.des!==undefined&&numeric(a.iniziativa)!==null)result.iniziativa=fmt(numeric(a.iniziativa)+mod(result.des)-mod(a.des));
 const key=abilityKey(a.caratteristica_incantatore);
 if(key&&result[key]!==undefined){
  const oldMod=numeric(a.modificatore_incantatore),oldProf=numeric(a.bonus_competenza)??2+Math.floor((Number(a.livello)-1)/4),newProf=numeric(result.bonus_competenza)??oldProf;
  if(oldMod===mod(a[key])){
   const nextMod=mod(result[key]);
   result.modificatore_incantatore=fmt(nextMod);
   if(numeric(a.cd_incantesimi)===8+oldProf+oldMod)result.cd_incantesimi=String(8+newProf+nextMod);
   if(numeric(a.bonus_attacco_incantesimi)===oldProf+oldMod)result.bonus_attacco_incantesimi=fmt(newProf+nextMod);
  }
 }
 return result;
}
