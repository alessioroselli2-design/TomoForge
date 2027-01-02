import {gameClassContexts,classSpellcasting} from "./classFeatures";
import {artificerLevel,attunementCapacity} from "./artificerInfusions";
import {normalizeRuleName as norm} from "./transformationState";
// Tasha, printed pp.13–14 (physical pp.14–15). Times and prices are
// the actual ordinary campaign values, not invented crafting rules.
export function artificerMagicItemTraining(a,refs=[]){
 const l=artificerLevel(a,refs);return {level:l,capacity:attunementCapacity(a,refs),discount:l>=10,savant:l>=14,master:l>=18};
}
export function artificerCraftingQuote(a,{rarity,hours,gold}={},refs=[]){
 const p=artificerMagicItemTraining(a,refs),r=norm(rarity),numeric=v=>typeof v==="number"||typeof v==="string"&&/^\d+(?:[.,]\d+)?$/.test(v.trim())?Number(String(v).replace(",",".")):NaN;
 const h=numeric(hours),g=numeric(gold);
 if(p.level<10||!["comune","non comune","raro","molto raro","leggendario"].includes(r)||!Number.isFinite(h)||h<=0||h>1e8||!Number.isFinite(g)||g<0||g>1e8)return null;
 const discount=["comune","non comune"].includes(r);return {hours:h*(discount ? .25 : 1),gold:g*(discount ? .5 : 1),discount};
}
const recognizedRaces=new Set(["elfo","nano","halfling","gnomo","umano","mezzelfo","mezzorco","dragonide","tiefling","autognomo","goliath","aasimar","tabaxi","tortle","forgiato","firbolg"]);
const classes={barbaro:"barbarian",bardo:"bard",chierico:"cleric",druido:"druid",guerriero:"fighter",monaco:"monk",paladino:"paladin",esploratore:"ranger",ranger:"ranger",ladro:"rogue",stregone:"sorcerer",warlock:"warlock",mago:"wizard",artefice:"artificer"};
// Only exact, recognised restriction statements qualify. Never infer a
// restriction from a title/description or suppress an unknown alignment,
// oath, faction, creature type, or other story requirement.
export function magicItemRequirement(s){
 let t=norm(s).replace(/[’']/g," ").replace(/\s+/g," ").trim();
 t=t.replace(/^(?:richiede sintonia|sintonia richiesta|richiesta|si)\b\s*[:;,]?\s*/,"").replace(/^\((.*)\)$/,"$1").trim();
 t=t.replace(/^(?:richiede sintonia\s+)?(?:da parte di\s+|da\s+|con\s+|solo\s+)?(?:un(?:a|o)?\s+)?/,"").trim();
 if(!t||/^(?:si|no|nessuna|non richiesta|non necessario|[-—])$/.test(t))return null;
 if(/^(?:incantatore|incantatrice)$/.test(t))return {type:"spell",label:t};
 const names=t.split(/\s*(?:,|\bo\b|\boppure\b)\s*/).map(s=>s.replace(/^(?:un(?:a|o)?\s+)/,"").trim());
 if(names.every(n=>Object.prototype.hasOwnProperty.call(classes,n)))return {type:"class",ids:names.map(n=>classes[n]),label:t};
 const level=t.match(/^(?:personaggio\s+di\s+)?livello\s+(\d{1,2})(?:\s+o\s+superiore)?$/);if(level&&Number(level[1])>=1&&Number(level[1])<=20)return {type:"level",level:Number(level[1]),label:t};
 if(recognizedRaces.has(t))return {type:"race",race:t,label:t};
 const race=t.match(/^razza\s*[: ]\s*([a-z][a-z -]{1,35})$/);if(race)return {type:"race",race:race[1].trim(),label:t};
 const spell=t.match(/^(?:in grado di lanciare|deve poter lanciare)\s+(?:l incantesimo\s+)?([a-z][a-z -]{1,50})$/);if(spell)return {type:"spell",name:spell[1].trim(),label:t};
 return {type:"unknown",label:t};
}
export function magicItemEligibility(a,raw,refs=[]){
 const req=magicItemRequirement(raw);if(!req)return {status:"allowed",requirement:null};
 const contexts=gameClassContexts(a,refs),old=contexts.filter(c=>c.edition==="2014");
 if(req.type!=="unknown"&&artificerMagicItemTraining(a,refs).savant)return {status:"waived",requirement:req,reason:"Sapiente degli Oggetti Magici"};
 // The 2014 thief ignores class, race and level, but not spell requirements.
 if(["class","race","level"].includes(req.type)&&old.some(c=>c.id==="rogue"&&c.sub==="furfante"&&c.level>=13))return {status:"waived",requirement:req,reason:"Usare Oggetti Magici"};
 if(!old.length||req.type==="unknown")return {status:"unknown",requirement:req};
 if(req.type==="class")return {status:old.some(c=>req.ids.includes(c.id))?"allowed":"blocked",requirement:req};
 if(req.type==="level")return {status:Number(a.livello)>=req.level?"allowed":"blocked",requirement:req};
 if(req.type==="race"&&(norm(a.razza)===req.race||recognizedRaces.has(req.race)&&norm(a.razza).startsWith(req.race+" ")))return {status:"allowed",requirement:req};
 if(req.type==="spell"&&!req.name&&classSpellcasting(a,refs).length)return {status:"allowed",requirement:req};
 // Race variants, innate spells, talents and specific spells can require
 // more source data. Preserve rather than guess such eligibility.
 return {status:"unknown",requirement:req};
}
