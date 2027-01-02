import {effectiveAbilityScore} from "./effectiveAbility";
import {arcanaGrantedCantrip} from "./arcanaCleric";
import {gameClassContexts,classIncapacitated,spellClassCandidates} from "./classFeatures";
import {attackLedger} from "./combatActions";
import {turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {activePolymorph} from "./shapechanger";
const key=v=>norm(v).replace(/[’']/g," ").replace(/\s+/g," ").trim();
const domains={
 "dominio della vita":"life","life domain":"life","dominio della guerra":"war","war domain":"war","dominio della tempesta":"tempest","tempest domain":"tempest",
 "dominio dell inganno":"trickery","trickery domain":"trickery","dominio della natura":"nature","nature domain":"nature","dominio della forgia":"forge","forge domain":"forge",
 "dominio della morte":"death","death domain":"death","dominio dell ordine":"order","order domain":"order","dominio del crepuscolo":"twilight","twilight domain":"twilight",
 "dominio dell arcano":"arcana","arcana domain":"arcana","dominio della conoscenza":"knowledge","knowledge domain":"knowledge","dominio della luce":"light","light domain":"light","dominio della tomba":"grave","grave domain":"grave","dominio della pace":"peace","peace domain":"peace"
};
export function clericDomain(a,refs=[]){const c=gameClassContexts(a,refs).find(x=>x.id==="cleric"&&x.edition==="2014"&&domains[key(x.sub)]);return c?{...c,domain:domains[key(c.sub)]}:null;}
const strikeTypes={life:["radioso"],war:[],tempest:["tuono"],trickery:["veleno"],nature:["freddo","fuoco","fulmine"],forge:["fuoco"],death:["necrotico"],order:["psichico"],twilight:["radioso"]};
const types=["contundente","perforante","tagliente","acido","freddo","fuoco","forza","fulmine","necrotico","veleno","psichico","radioso","tuono"];
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function clericStrikeAvailable(a,refs=[]){const c=clericDomain(a,refs);return Boolean(a.colpi_benedetti_gioco!==true&&c?.level>=8&&Object.hasOwn(strikeTypes,c.domain));}
export function clericStrikeCandidates(a,refs=[]){
 const c=clericDomain(a,refs);
 if(a.colpi_benedetti_gioco===true||!(c?.level>=8)||!Object.hasOwn(strikeTypes,c.domain)||classIncapacitated(a)||activePolymorph(a))return [];
 const entries=attackLedger(a);if(entries.some(r=>r.clericDivineStrike))return [];
 return entries.map((r,index)=>({...r,index})).filter(r=>r.targetCreature!==false&&!r.foregone&&!r.sunBolt&&!r.bladesongCantrip&&r.outcome!=="miss"&&!(r.channel==="reaction"&&r.reactionOutside===true)&&Boolean(r.weapon)&&norm(r.weapon)!=="colpo senz’armi"&&norm(r.weapon)!=="colpo senz armi"&&(!r.weaponDamageType||types.includes(norm(r.weaponDamageType)))).map(r=>({...r,types:c.domain==="war"?(types.includes(norm(r.weaponDamageType))?[norm(r.weaponDamageType)]:[]):strikeTypes[c.domain],dice:(c.level>=14?2:1)*(r.outcome==="critical"?2:1)})).filter(r=>r.types.length);
}
export function clericDivineStrike(a,{index,type,rolls,orderTarget=""}={},refs=[]){
 const hit=clericStrikeCandidates(a,refs).find(r=>r.index===int(index,0,99));
 if(!hit||!hit.types.includes(type)||!Array.isArray(rolls)||rolls.length!==hit.dice||rolls.some(v=>int(v,1,8)===null))throw Error("Colpo Divino: un colpo con arma nel tuo turno, tipo di danno consentito e tutti i dadi effettivi.");
 const c=clericDomain(a,refs);if(orderTarget&&(!(c?.domain==="order"&&c.level>=17)||typeof orderTarget!=="string"||!orderTarget.trim()||orderTarget.length>100))throw Error("Ira dell’Ordine non disponibile o bersaglio non valido.");
 const damage=rolls.reduce((sum,v)=>sum+Number(v),0),strike={type,damage,dice:hit.dice,...(orderTarget?{orderTarget:orderTarget.trim()}:{})};
 return {turno_gioco:{...turnState(a),attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,clericDivineStrike:strike}:r)}};
}
export function clericPotentCantrip(a,card,level,options={}){
 const c=clericDomain(a,options.sourceRefs);
 if(a.colpi_benedetti_gioco===true||!(c?.level>=8)||!["knowledge","light","grave","peace","arcana"].includes(c.domain)||level!==0||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const candidates=spellClassCandidates(a,card,0,options).filter(r=>r.maxKnownLevel>=0);
 if(!candidates.some(r=>r.id==="cleric"))return null;
 const selected=options.clericPotentCaster??(candidates.length===1?"cleric":"");
 const caster=candidates.find(r=>r.id===selected),wis=effectiveAbilityScore(a,"sag",options.dynamic);
 return {candidates,selected,valid:Boolean(caster)&&wis!==null,bonus:selected==="cleric"&&wis!==null?Math.floor((wis-10)/2):0};
}
export function clericDomainTraining(a,refs=[]){
 const c=clericDomain(a,refs);if(!c)return {armor:[],weapons:[]};
 return {armor:["life","war","tempest","nature","forge","order","twilight"].includes(c.domain)?["Armature pesanti"]:[],weapons:["war","tempest","death","twilight"].includes(c.domain)?["Armi da guerra"]:[]};
}
const lightNames=["luce","light"],graveNames=["salvare i morenti","salvare il morente","spare the dying"];
export function clericGrantedCantrip(a,card,options={}){
 if(arcanaGrantedCantrip(a,card,options))return true;
 const c=clericDomain(a,options.sourceRefs);
 if(!c||!["light","grave","nature","death"].includes(c.domain)||c.level<1)return false;
 const raw=String(card?.attributes?.livello??"").trim().toLowerCase();
 if(!(raw==="0"||raw==="trucchetto")||!reviewedSpellCandidates(card,options.catalog).length)return false;
 if(c.domain==="light"||c.domain==="grave")return (c.domain==="light"?lightNames:graveNames).includes(key(card?.name));
 const selected=clericTrainingState(a,c.domain).cantrip;
 return Boolean(selected&&key(selected)===key(card?.name)&&clericBonusCantripOptions(a,options.catalog,options.sourceRefs).some(r=>key(r.name)===key(card.name)));
}
export function graveSpareDying(a,card,options={}){
 return Boolean(clericDomain(a,options.sourceRefs)?.domain==="grave"&&clericGrantedCantrip(a,card,options));
}
export function graveSpareEvent(a,card,options={}){
 if(!graveSpareDying(a,card,options))return null;
 const v=options.graveSpare;
 if(!v||typeof v.target!=="string"||!v.target.trim()||v.target.trim().length>100||String(v.distance??"").trim()===""||!Number.isFinite(Number(v.distance))||Number(v.distance)<0||Number(v.distance)>9||v.zero!==true||v.living!==true||!["action","bonus"].includes(v.action))throw Error("Salvare i Morenti: creatura vivente a 0 PF entro 9 m, azione o azione bonus.");
 return {target:v.target.trim(),distance:Number(v.distance),action:v.action,stabilized:true};
}
const skillChoices={knowledge:["Arcano","Storia","Natura","Religione"],nature:["Addestrare Animali","Natura","Sopravvivenza"],order:["Intimidire","Persuasione"],peace:["Intuizione","Intrattenere","Persuasione"]};
const languageChoices=["Comune","Nanico","Elfico","Gigante","Gnomesco","Goblin","Halfling","Orchesco","Abissale","Celestiale","Draconico","Gergo delle Profondità","Infernale","Primordiale","Silvano","Sottocomune"];
export function clericTrainingState(a,domain){
 const s=a.competenze_dominio_gioco?.[domain];
 if(s==null)return {skills:[],languages:[],cantrip:null};
 if(!Array.isArray(s.skills)||s.skills.length>(domain==="knowledge"?2:1)||s.skills.some(v=>!skillChoices[domain]?.includes(v))||new Set(s.skills).size!==s.skills.length||!Array.isArray(s.languages)||s.languages.length>2||s.languages.some(v=>!languageChoices.includes(v))||new Set(s.languages).size!==s.languages.length||s.cantrip!==null&&(typeof s.cantrip!=="string"||!s.cantrip.trim()||s.cantrip.length>100))throw Error("Competenze del dominio salvate non riconosciute.");
 return s;
}
export function clericSkillTraining(a,refs=[]){
 const c=clericDomain(a,refs);if(!c)return {skills:[],expertise:[],languages:[]};
 if(c.domain==="arcana")return {skills:["Arcano"],expertise:[],languages:[]};
 const s=clericTrainingState(a,c.domain);
 return {skills:s.skills,expertise:c.domain==="knowledge"?s.skills:[],languages:c.domain==="knowledge"?s.languages:[]};
}
export function clericBonusCantripOptions(a,catalog,refs=[]){
 const c=clericDomain(a,refs);
 if(!c||!["nature","death"].includes(c.domain)||catalog?.edition!=="2014")return [];
 const cantrip=r=>["0","trucchetto"].includes(String(r.attributes?.livello??"").trim().toLowerCase());
 return [...new Map((catalog.baseSpells||[]).filter(r=>cantrip(r)&&reviewedSpellCandidates(r,catalog).length&&(c.domain==="nature"?(catalog.baseSpellAccess||[]).some(x=>x.spellLevel===0&&key(x.name)===key(r.name)&&x.classes?.includes("druid")):["necromanzia","necromancy"].includes(norm(verifiedSpellMechanics(r,catalog)?.attributes?.scuola)))).map(r=>[key(r.name),r])).values()];
}
export function clericTrainingOptions(a,catalog,refs=[]){
 const c=clericDomain(a,refs);if(!c)return null;
 const s=clericTrainingState(a,c.domain),existing=[a.competenze,a.abilita,a.competenze_abilita].flatMap(v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/):[]).map(v=>norm(typeof v==="string"?v:v?.nome??v?.name));
 const languages=Array.isArray(a.linguaggi)?a.linguaggi:typeof a.linguaggi==="string"?a.linguaggi.split(/[,;\n]/):[];
 return {domain:c.domain,state:s,skills:(skillChoices[c.domain]||[]).filter(v=>!existing.includes(norm(v))),skillCount:c.domain==="knowledge"?2:skillChoices[c.domain]?1:0,languages:c.domain==="knowledge"?languageChoices.filter(v=>!languages.map(norm).includes(norm(v))):[],languageCount:c.domain==="knowledge"?2:0,cantrips:clericBonusCantripOptions(a,catalog,refs),cantripRequired:["nature","death"].includes(c.domain)};
}
export function chooseClericTraining(a,{skills=[],languages=[],cantrip=""}={},catalog,refs=[]){
 const p=clericTrainingOptions(a,catalog,refs);if(!p)throw Error("Dominio non riconosciuto.");
 const old=p.state;
 if(old.skills.length||old.languages.length||old.cantrip)throw Error("Le scelte permanenti del dominio sono già registrate.");
 if(!Array.isArray(skills)||skills.length!==p.skillCount||new Set(skills).size!==skills.length||skills.some(x=>!p.skills.includes(x))||!Array.isArray(languages)||languages.length!==p.languageCount||new Set(languages).size!==languages.length||languages.some(x=>!p.languages.includes(x))||p.cantripRequired&&!p.cantrips.some(r=>r.name===cantrip)||!p.cantripRequired&&cantrip)throw Error("Completa le scelte consentite dal dominio, senza duplicare competenze già possedute.");
 return {competenze_dominio_gioco:{...a.competenze_dominio_gioco,[p.domain]:{skills,languages,cantrip:cantrip||null}}};
}
