import {effectiveAbilityScore} from "./effectiveAbility";
import {clearVigorTemp} from "./vigorTempHp";
import {kiActionPatch} from "./optionalMonk";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
// SCAG, Italian owner edition pp.134–135. Mastery of Death already lives
// in survivalDamageOptions and resolveSurvivalChoice: do not duplicate Ki.
const int=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
export const longDeathMonk=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&c.level>=3&&["via della lunga morte","way of the long death"].includes(c.sub))??null;
export function longDeathState(a){
 const s=a.lunga_morte_gioco;if(s==null)return {version:1,drops:[],fear:[]};
 if(s.version!==1||!Array.isArray(s.drops)||s.drops.length>100||s.drops.some(r=>!text(r.target)||!text(r.id)||!Number.isInteger(r.round)||r.round<1)||!Array.isArray(s.fear)||s.fear.length>50||s.fear.some(r=>!text(r.target)||!Number.isInteger(r.until)||r.until<1))throw Error("Registro Via della Lunga Morte non riconosciuto.");
 const t=s.lastTouch;if(t?.defense!==undefined){const expected=t.defense==="immune"?0:t.defense==="resistant"?Math.floor(t.afterSave/2):t.defense==="vulnerable"?t.afterSave*2:t.afterSave;if(!["normal","resistant","immune","vulnerable"].includes(t.defense)||int(t.ki,1,10)===null||t.dice!==2*t.ki||int(t.raw,t.dice,t.dice*10)===null||typeof t.success!=="boolean"||t.afterSave!==(t.success?Math.floor(t.raw/2):t.raw)||t.damage!==expected)throw Error("Registro Tocco della Lunga Morte non riconosciuto.");}
 return s;
}
export function longDeathInfo(a,refs=[],dynamic){
 const c=longDeathMonk(a,refs),wis=effectiveAbilityScore(a,"sag",dynamic),level=int(a.livello,1,20);if(!c||wis===null||level===null)return null;
 const mod=Math.floor((wis-10)/2),feature=classFeatures(a,refs).find(r=>r.id==="ki");
 return {level:c.level,mod,pb:2+Math.floor((level-1)/4),dc:8+2+Math.floor((level-1)/4)+mod,temporary:Math.max(1,c.level+mod),feature,available:feature?featurePool(a,feature).available:0,state:longDeathState(a)};
}
const patch=s=>({lunga_morte_gioco:s});
export function longDeathDrop(a,{target,distance,dropped,selfDamage,eventId,choice}={},refs=[],dynamic){
 const p=longDeathInfo(a,refs,dynamic),round=turnState(a).round,current=int(a.pf_temporanei??0,0,9999);
 if(!p||classIncapacitated(a)||!text(target)||dist(distance,1.5)===null||dropped!==true||selfDamage!==true||!text(eventId)||current===null||p.state.drops.some(r=>r.id===eventId)||current>0&&!["keep","replace"].includes(choice))throw Error("Tocco della Morte: creatura entro 1,5 m ridotta a 0 PF dal Monaco, evento effettivo non duplicato; scegli i PF temporanei se già presenti.");
 const drops=[...p.state.drops.filter(r=>r.round===round),{target:target.trim(),id:eventId,round}].slice(-100);
 return {...(current>0&&choice==="keep"?{}:{pf_temporanei:String(p.temporary),...clearVigorTemp(a)}),...patch({...p.state,drops,lastDrop:{target:target.trim(),amount:p.temporary,kept:current>0&&choice==="keep"}})};
}
export function hourOfReaping(a,{creatures,allIncluded}={},refs=[],dynamic){
 const p=longDeathInfo(a,refs,dynamic),round=turnState(a).round;
 if(!p||p.level<6||classIncapacitated(a)||round>=999998||allIncluded!==true||!Array.isArray(creatures)||creatures.length>50||creatures.some(r=>!text(r.target)||dist(r.distance,9)===null||r.canSee!==true||r.immune!==true&&int(r.saveTotal,-20,99)===null)||new Set(creatures.map(r=>norm(r.target))).size!==creatures.length)throw Error("Ora del Mietitore: tutte le creature entro 9 m in grado di vedere il Monaco, anche alleate; TS Saggezza.");
 const results=creatures.map(r=>({target:r.target.trim(),success:r.immune===true||Number(r.saveTotal)>=p.dc,immune:r.immune===true,save:r.immune?null:Number(r.saveTotal),dc:p.dc}));
 const targets=new Set(results.filter(r=>!r.success).map(r=>norm(r.target))),fear=[...p.state.fear.filter(r=>!targets.has(norm(r.target))),...results.filter(r=>!r.success).map(r=>({target:r.target,until:round+1}))];
 return {...consumeTurnAction(a,"action"),...patch({...p.state,fear,lastHour:results})};
}
export function touchOfLongDeath(a,{target,distance,touched,ki,saveTotal,rolls,defense="normal"}={},refs=[],dynamic){
 const p=longDeathInfo(a,refs,dynamic),n=int(ki,1,10),save=int(saveTotal,-20,99);
 if(!p||p.level<17||classIncapacitated(a)||!p.feature||!n||n>p.available||!text(target)||dist(distance,1.5)===null||touched!==true||save===null||!Array.isArray(rolls)||rolls.length!==2*n||rolls.some(r=>int(r,1,10)===null)||!["normal","resistant","immune","vulnerable"].includes(defense))throw Error("Tocco della Lunga Morte: contatto entro 1,5 m, azione, 1–10 Ki disponibili, TS Costituzione, 2d10 per Ki.");
 const raw=rolls.map(Number).reduce((x,y)=>x+y,0),success=save>=p.dc,afterSave=success?Math.floor(raw/2):raw,damage=defense==="immune"?0:defense==="resistant"?Math.floor(afterSave/2):defense==="vulnerable"?afterSave*2:afterSave,event={target:target.trim(),ki:n,dc:p.dc,save,success,dice:n*2,raw,afterSave,defense,damage,type:"necrotico"};
 const result={...consumeTurnAction(a,"action"),...adjustClassPool(a,p.feature,n),...patch({...p.state,lastTouch:event})};return {...result,...kiActionPatch(a,result,"action",refs)};
}
export function elapseLongDeath(a,rounds=1){
 if(a.lunga_morte_gioco==null)return {};const s=longDeathState(a),next=turnState(a).round+rounds;
 return patch({...s,drops:[],fear:s.fear.filter(r=>r.until>=next)});
}
export function restLongDeath(a){if(a.lunga_morte_gioco==null)return {};return patch({...longDeathState(a),drops:[],fear:[]});}
