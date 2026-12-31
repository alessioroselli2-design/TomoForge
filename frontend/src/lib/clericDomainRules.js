import {gameClassContexts,classIncapacitated,spellClassCandidates} from "./classFeatures";
import {attackLedger} from "./combatActions";
import {turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {activePolymorph} from "./shapechanger";
const key=v=>norm(v).replace(/[’']/g," ").replace(/\s+/g," ").trim();
const domains={
 "dominio della vita":"life","life domain":"life","dominio della guerra":"war","war domain":"war","dominio della tempesta":"tempest","tempest domain":"tempest",
 "dominio dell inganno":"trickery","trickery domain":"trickery","dominio della natura":"nature","nature domain":"nature","dominio della forgia":"forge","forge domain":"forge",
 "dominio della morte":"death","death domain":"death","dominio dell ordine":"order","order domain":"order","dominio del crepuscolo":"twilight","twilight domain":"twilight",
 "dominio della conoscenza":"knowledge","knowledge domain":"knowledge","dominio della luce":"light","light domain":"light","dominio della tomba":"grave","grave domain":"grave","dominio della pace":"peace","peace domain":"peace"
};
export function clericDomain(a,refs=[]){const c=gameClassContexts(a,refs).find(x=>x.id==="cleric"&&x.edition==="2014"&&domains[key(x.sub)]);return c?{...c,domain:domains[key(c.sub)]}:null;}
const strikeTypes={life:["radioso"],war:[],tempest:["tuono"],trickery:["veleno"],nature:["freddo","fuoco","fulmine"],forge:["fuoco"],death:["necrotico"],order:["psichico"],twilight:["radioso"]};
const types=["contundente","perforante","tagliente","acido","freddo","fuoco","forza","fulmine","necrotico","veleno","psichico","radioso","tuono"];
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function clericStrikeAvailable(a,refs=[]){const c=clericDomain(a,refs);return Boolean(c?.level>=8&&Object.hasOwn(strikeTypes,c.domain));}
export function clericStrikeCandidates(a,refs=[]){
 const c=clericDomain(a,refs);
 if(!(c?.level>=8)||!Object.hasOwn(strikeTypes,c.domain)||classIncapacitated(a)||activePolymorph(a))return [];
 const entries=attackLedger(a);if(entries.some(r=>r.clericDivineStrike))return [];
 return entries.map((r,index)=>({...r,index})).filter(r=>r.targetCreature!==false&&!r.foregone&&!r.sunBolt&&!r.bladesongCantrip&&r.outcome!=="miss"&&!(r.channel==="reaction"&&r.reactionOutside===true)&&Boolean(r.weapon)&&norm(r.weapon)!=="colpo senz’armi"&&norm(r.weapon)!=="colpo senz armi"&&(!r.weaponDamageType||types.includes(norm(r.weaponDamageType)))).map(r=>({...r,types:c.domain==="war"?(types.includes(norm(r.weaponDamageType))?[norm(r.weaponDamageType)]:[]):strikeTypes[c.domain],dice:(c.level>=14?2:1)*(r.outcome==="critical"?2:1)})).filter(r=>r.types.length);
}
export function clericDivineStrike(a,{index,type,rolls}={},refs=[]){
 const hit=clericStrikeCandidates(a,refs).find(r=>r.index===int(index,0,99));
 if(!hit||!hit.types.includes(type)||!Array.isArray(rolls)||rolls.length!==hit.dice||rolls.some(v=>int(v,1,8)===null))throw Error("Colpo Divino: un colpo con arma nel tuo turno, tipo di danno consentito e tutti i dadi effettivi.");
 const damage=rolls.reduce((sum,v)=>sum+Number(v),0),strike={type,damage,dice:hit.dice};
 return {turno_gioco:{...turnState(a),attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,clericDivineStrike:strike}:r)}};
}
export function clericPotentCantrip(a,card,level,options={}){
 const c=clericDomain(a,options.sourceRefs);
 if(!(c?.level>=8)||!["knowledge","light","grave","peace"].includes(c.domain)||level!==0||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const candidates=spellClassCandidates(a,card,0,options).filter(r=>r.maxKnownLevel>=0);
 if(!candidates.some(r=>r.id==="cleric"))return null;
 const selected=options.clericPotentCaster??(candidates.length===1?"cleric":"");
 const caster=candidates.find(r=>r.id===selected),wis=int(a.sag,1,30);
 return {candidates,selected,valid:Boolean(caster)&&wis!==null,bonus:selected==="cleric"&&wis!==null?Math.floor((wis-10)/2):0};
}
export function clericDomainTraining(a,refs=[]){
 const c=clericDomain(a,refs);if(!c)return {armor:[],weapons:[]};
 return {armor:["life","war","tempest","nature","forge","order","twilight"].includes(c.domain)?["Armature pesanti"]:[],weapons:["war","tempest","death","twilight"].includes(c.domain)?["Armi da guerra"]:[]};
}
const lightNames=["luce","light"],graveNames=["salvare i morenti","salvare il morente","spare the dying"];
export function clericGrantedCantrip(a,card,options={}){
 const c=clericDomain(a,options.sourceRefs);
 if(!c||!["light","grave"].includes(c.domain)||c.level<1)return false;
 const raw=String(card?.attributes?.livello??"").trim().toLowerCase();
 return (raw==="0"||raw==="trucchetto")&&(c.domain==="light"?lightNames:graveNames).includes(key(card?.name))&&reviewedSpellCandidates(card,options.catalog).length>0;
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
