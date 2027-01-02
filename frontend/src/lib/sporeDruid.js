import {clearVigorTemp} from "./vigorTempHp";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {gameVitals} from "./characterPlay";
import {thrallAttackProfiles} from "./undeadThralls";
import {normalizeRuleName as norm} from "./transformationState";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a);
export const sporesDruid=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="druid"&&c.edition==="2014"&&c.level>=2&&["circolo delle spore","circle of spores"].includes(c.sub))??null;
const empty=()=>({version:1,symbiotic:0,temp:0,zone:null,zombies:[],serial:0,infestationUsed:0,zoneHits:[],last:null});
export function sporesState(a){
 const s=a.circolo_spore_gioco;if(s==null)return empty();
 if(s.version!==1||int(s.symbiotic,0,100)===null||int(s.temp,0,80)===null||int(s.serial,0,999999)===null||int(s.infestationUsed,0,10)===null||!Array.isArray(s.zombies)||s.zombies.length>10||s.zombies.some(r=>int(r.id,1,s.serial)===null||!text(r.target)||int(r.remaining,1,600)===null||int(r.hp,1,1)===null||int(r.actedRound,0,999999)===null)||!Array.isArray(s.zoneHits)||s.zoneHits.length>100||s.zoneHits.some(r=>!text(r.target)||!text(r.owner)||int(r.round,1,999999)===null)||s.zone&&(!text(s.zone.position)||int(s.zone.remaining,1,10)===null))throw Error("Registro Circolo delle Spore non riconosciuto.");
 return s;
}
const patch=s=>({circolo_spore_gioco:s});
export function sporesInfo(a,refs=[]){
 const c=sporesDruid(a,refs);if(!c)return null;const wis=int(a.sag,1,30),level=int(a.livello,1,20),s=sporesState(a),pool=classFeatures(a,refs).find(r=>r.id==="wild-shape");
 return {level:c.level,state:s,feature:pool,uses:pool?featurePool(a,pool).available:0,dc:wis===null||level===null?null:8+2+Math.floor((level-1)/4)+Math.floor((wis-10)/2),infestation:Math.max(1,wis===null?0:Math.floor((wis-10)/2)),die:c.level>=14?10:c.level>=10?8:c.level>=6?6:4,temporary:4*c.level};
}
export function symbioticActive(a,refs=[]){if(!sporesDruid(a,refs)||activeWildForm(a)||activePolymorph(a))return false;const s=sporesState(a);return s.symbiotic>0&&s.temp>0&&Number(a.pf_temporanei??0)===s.temp;}
export function activateSymbiotic(a,{replaceTemporary=false}={},refs=[]){
 const p=sporesInfo(a,refs),hp=gameVitals(a);
 if(!p||!p.feature||p.uses<1||!able(a)||actionBlock(a,"action")||hp.temporary>0&&replaceTemporary!==true)throw Error("Entità Simbiotica: un uso Forma Selvatica, azione e nuovi PF temporanei (non cumulabili).");
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,p.feature,1),pf_temporanei:String(p.temporary),...clearVigorTemp(a),...patch({...p.state,symbiotic:100,temp:p.temporary,zone:null,zoneHits:[]})};
}
export function endSymbiotic(a){if(a.circolo_spore_gioco==null)return {};const s=sporesState(a);return patch({...s,symbiotic:0,temp:0,zone:null,zoneHits:[]});}
export function sporesTempPatch(a,next,{replacement=false}={}){
 if(a.circolo_spore_gioco==null)return {};const s=sporesState(a),n=int(next,0,9999);
 if(!s.symbiotic)return {};
 if(replacement||n===null||n===0||n>s.temp||Number(a.pf_temporanei??0)!==s.temp)return endSymbiotic(a);
 return patch({...s,temp:n});
}
const save=(p,v)=>{const d1=int(v.d1,1,20),d2=int(v.d2,1,20),m=int(v.modifier,-30,30),mode=v.mode??"normal";if(p.dc===null||d1===null||m===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&d2===null)throw Error("Registrare i d20 effettivi del TS Costituzione.");const total=(mode==="advantage"?Math.max(d1,d2):mode==="disadvantage"?Math.min(d1,d2):d1)+m;return {total,success:total>=p.dc};};
const damageRoll=(rolls,count,die)=>{if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,die)===null))throw Error("Registra "+count+"d"+die+" effettivi.");return rolls.reduce((n,r)=>n+Number(r),0);};
export function haloSpore(a,v={},refs=[]){
 const p=sporesInfo(a,refs);
 if(!p||!able(a)||p.state.zone&&symbioticActive(a,refs)||actionBlock(a,"reaction")||!text(v.target)||!dist(v.distance,3)||v.visible!==true||!["move","start"].includes(v.trigger))throw Error("Alone di Spore: reazione, creatura visibile entro 3 m che entra o inizia il turno.");
 const r=save(p,v),count=symbioticActive(a,refs)?2:1,damage=r.success?0:damageRoll(v.rolls,count,p.die);
 return {...consumeTurnAction(a,"reaction"),...patch({...p.state,last:{kind:"halo",target:v.target.trim(),...r,damage}})};
}
export function sporeMeleeDice(a,{weapon,mode,outcome}={},refs=[]){return symbioticActive(a,refs)&&weapon&&mode==="melee"&&["hit","critical"].includes(outcome)?outcome==="critical"?2:1:0;}
export function sporeMeleeDamage(a,input,refs=[]){const count=sporeMeleeDice(a,input,refs);if(input.sporeRolls===undefined&&!count)return null;if(!count)throw Error("Entità Simbiotica non attiva per questo attacco con arma in mischia.");return {count,damage:damageRoll(input.sporeRolls,count,6)};}
export function raiseFungalZombie(a,{target,distance,type,size,died}={},refs=[]){
 const p=sporesInfo(a,refs),s=p?.state;
 if(!p||p.level<6||!able(a)||actionBlock(a,"reaction")||s.infestationUsed>=p.infestation||s.zombies.length>=10||s.serial>=999999||!text(target)||!dist(distance,3)||!["beast","humanoid"].includes(type)||!["small","medium"].includes(size)||died!==true||s.zombies.some(r=>norm(r.target)===norm(target)))throw Error("Infestazione Fungina: bestia o umanoide Piccolo/Medio appena morto entro 3 m, reazione e utilizzo.");
 const id=s.serial+1;
 return {...consumeTurnAction(a,"reaction"),...patch({...s,serial:id,infestationUsed:s.infestationUsed+1,zombies:[...s.zombies,{id,target:target.trim(),hp:1,remaining:600,actedRound:0}],last:null})};
}
// Owner-verified Zombi (PHB p.311, Monster Manual 2014 p.316 identity):
// CA 8, COS 16 (+3), Schianto +3 / 1d6+1, poison immunity,
// Undead Fortitude CD 5 + damage unless radiant or critical.
export const fungalZombieProfile={ac:8,walk:6,constitution:3,attack:3,die:6,modifier:1,damageType:"contundente",reach:1.5};
export function fungalZombieDamage(a,{id,damage,kind="normal",type="",roll,second,mode="normal",modifier=""}={},refs=[]){
 const p=sporesInfo(a,refs),s=p?.state,z=s?.zombies.find(r=>r.id===int(id,1,999999)),n=int(damage,1,9999);
 if(!z||n===null||!["normal","radiant","critical"].includes(kind))throw Error("Registra il danno effettivo allo zombi e se è critico o radioso.");
 if(norm(type)==="veleno")return patch({...s,last:{kind:"zombieDamage",id:z.id,damage:0,survived:true,immune:true}});
 let fortitude=null,survived=false;
 if(kind==="normal"&&norm(type)!=="radioso"){
  const d1=int(roll,1,20),d2=int(second,1,20),bonus=String(modifier??"").trim()===""?0:int(modifier,-20,30);
  if(d1===null||bonus===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&d2===null)throw Error("Tempra dei Non Morti: registra il TS Costituzione effettivo.");
  const total=(mode==="advantage"?Math.max(d1,d2):mode==="disadvantage"?Math.min(d1,d2):d1)+fungalZombieProfile.constitution+bonus,dc=5+n;
  fortitude={total,dc,success:total>=dc};survived=fortitude.success;
 }
 return patch({...s,zombies:s.zombies.filter(r=>r!==z||survived),last:{kind:"zombieDamage",id:z.id,damage:n,survived,...(fortitude?{fortitude}:{})}});
}
export function fungalZombieAttack(a,{id,target,distance,roll,second,mode="normal",ac,rolls,modifier=""}={},refs=[]){
 const p=sporesInfo(a,refs),s=p?.state,z=s?.zombies.find(r=>r.id===int(id,1,999999)),t=turnState(a),d1=int(roll,1,20),d2=int(second,1,20),armor=int(ac,1,99),bonus=String(modifier??"").trim()===""?0:int(modifier,-20,30),profile=thrallAttackProfiles("zombie")[0];
 if(!z||z.actedRound===t.round||!text(target)||!dist(distance,1.5)||d1===null||armor===null||bonus===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&d2===null)throw Error("Schianto dello zombi: un attacco in mischia per turno, bersaglio entro 1,5 m, CA e d20 effettivi.");
 const natural=mode==="advantage"?Math.max(d1,d2):mode==="disadvantage"?Math.min(d1,d2):d1,total=natural+profile.attack+bonus,outcome=natural===1?"miss":natural===20?"critical":total>=armor?"hit":"miss",damage=outcome==="miss"?0:damageRoll(rolls,outcome==="critical"?2:1,6)+1;
 return patch({...s,zombies:s.zombies.map(r=>r===z?{...r,actedRound:t.round}:r),last:{kind:"zombieAttack",id:z.id,target:target.trim(),natural,total,ac:armor,outcome,damage}});
}
export function spreadSpores(a,{position,distance,dismiss=false}={},refs=[]){
 const p=sporesInfo(a,refs),s=p?.state;if(!p||p.level<10||!symbioticActive(a,refs)||!able(a)||actionBlock(a,"bonus")||typeof dismiss!=="boolean"||dismiss&&!s.zone||!dismiss&&(!text(position)||!dist(distance,9)))throw Error("Diffusione di Spore: Entità Simbiotica attiva, azione bonus, centro del cubo di 3 m entro 9 m.");
 return {...consumeTurnAction(a,"bonus"),...patch({...s,zone:dismiss?null:{position:position.trim(),remaining:10},zoneHits:[]})};
}
export function sporeZoneHit(a,v={},refs=[]){
 const p=sporesInfo(a,refs),s=p?.state,t=turnState(a);
 if(!p||!symbioticActive(a,refs)||!s.zone||!text(v.target)||!text(v.owner)||v.inside!==true||!["move","start"].includes(v.trigger)||s.zoneHits.some(r=>r.round===t.round&&norm(r.target)===norm(v.target)&&norm(r.owner)===norm(v.owner)&&(r.damaged!==false||r.trigger==="start"&&v.trigger==="start")))throw Error("Creatura nel cubo di spore: al massimo una volta nel turno effettivo.");
 const r=save(p,v),damage=r.success?0:damageRoll(v.rolls,2,p.die),entry={target:v.target.trim(),owner:v.owner.trim(),round:t.round,damaged:damage>0,trigger:v.trigger};
 return patch({...s,zoneHits:[...s.zoneHits.filter(r=>r.round===t.round),entry],last:{kind:"zone",target:entry.target,...r,damage}});
}
export function fungalBody(a,refs=[]){return Boolean(sporesDruid(a,refs)?.level>=14&&!activePolymorph(a));}
export function fungalCriticalProtected(a,refs=[]){return fungalBody(a,refs)&&!classIncapacitated(a);}
export function elapseSpores(a,rounds,rest=""){
 if(a.circolo_spore_gioco==null)return {};
 const s=sporesState(a),sym=symbioticActive(a)?Math.max(0,s.symbiotic-rounds):0;
 return patch({...s,symbiotic:sym,temp:sym?s.temp:0,zone:sym&&s.zone?.remaining>rounds?{...s.zone,remaining:s.zone.remaining-rounds}:null,zoneHits:[],zombies:s.zombies.filter(z=>z.remaining>rounds).map(z=>({...z,remaining:z.remaining-rounds})),infestationUsed:rest==="lungo"?0:s.infestationUsed});
}

// Some class features grant temporary HP through a direct patch rather than
// changeVitals. At the sheet boundary, invalidate a stale origin if a new
// pool no longer matches the original Symbiotic temporary HP.
export function reconcileSporePatch(a,delta){
 if(!a.circolo_spore_gioco&&!delta.circolo_spore_gioco)return delta;
 const next={...a,...delta},s=sporesState(next);
 if(s.symbiotic&&(Number(next.pf_temporanei??0)!==s.temp||activeWildForm(next)||activePolymorph(next)))return {...delta,...endSymbiotic(next)};
 return delta;
}
