import {gameClassContexts} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
export const landDruid=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="druid"&&c.edition==="2014"&&["circolo della terra","circle of the land"].includes(c.sub)&&c.level>=2)??null;
// PHB 2014: identical rule for Land Druid 6 and Ranger 8.
export const landStride=(a,refs=[])=>Boolean(!activePolymorph(a)&&(landDruid(a,refs)?.level>=6||gameClassContexts(a,refs).some(c=>c.id==="ranger"&&c.edition==="2014"&&c.level>=8)));
export const natureWard=(a,refs=[])=>Boolean(landDruid(a,refs)?.level>=10&&!activePolymorph(a));
export function natureWardCondition(a,condition,sourceType,refs=[]){
 const name=norm(condition);
 if(!natureWard(a,refs))return false;
 if(["avvelenato","avvelenata","poisoned","malattia","disease"].includes(name))return true;
 return ["elemental","fey"].includes(sourceType)&&["affascinato","affascinata","charmed","spaventato","spaventata","frightened"].includes(name);
}
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
export function landState(a){
 const s=a.terra_druido_gioco;
 if(s==null)return {version:1,immune:[],last:null};
 if(s.version!==1||!Array.isArray(s.immune)||s.immune.length>100||s.immune.some(r=>!text(r.name)||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>14400)||new Set(s.immune.map(r=>norm(r.name))).size!==s.immune.length)throw Error("Registro Rifugio della Natura non riconosciuto.");
 return s;
}
export function sanctuaryDC(a,refs=[],dynamic){
 const c=landDruid(a,refs),wis=Number(dynamic?.status==="ready"?dynamic.scores?.sag??a.sag:a.sag),level=Number(a.livello);
 return c?.level>=14&&!activePolymorph(a)&&Number.isInteger(wis)&&wis>=1&&wis<=30&&Number.isInteger(level)&&level>=1&&level<=20?8+2+Math.floor((level-1)/4)+Math.floor((wis-10)/2):null;
}
export function natureSanctuary(a,{name,kind,total,choice}={},refs=[],dynamic){
 const dc=sanctuaryDC(a,refs,dynamic),s=landState(a),n=Number(total);
 if(dc===null||!text(name)||!["beast","plant"].includes(kind))throw Error("Rifugio della Natura riguarda una bestia o pianta che tenta effettivamente di attaccarti.");
 const prior=s.immune.find(r=>norm(r.name)===norm(name));
 if(prior)return {terra_druido_gioco:{...s,last:{name:name.trim(),dc,outcome:"immune",remaining:prior.remaining}}};
 if(String(total??"").trim()===""||!Number.isInteger(n)||n<-20||n>60)throw Error("Registra il totale effettivo del TS Saggezza della creatura.");
 const success=n>=dc;if(!success&&!["other","miss"].includes(choice))throw Error("Sul fallimento la creatura sceglie un altro bersaglio o l’attacco manca.");
 if(success&&s.immune.length>=100)throw Error("Troppi bersagli registrati.");
 return {terra_druido_gioco:{...s,immune:success?[...s.immune,{name:name.trim(),remaining:14400}]:s.immune,last:{name:name.trim(),dc,total:n,outcome:success?"success":choice}}};
}
export function elapseLand(a,rounds){
 if(a.terra_druido_gioco==null)return {};
 const s=landState(a);return {terra_druido_gioco:{...s,immune:s.immune.flatMap(r=>r.remaining>rounds?[{...r,remaining:r.remaining-rounds}]:[])}};
}
