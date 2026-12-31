import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool,classSpellcasting,spellClassCandidates} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction,gameRuleset} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const context=(a,names,refs)=>gameClassContexts(a,refs).find(c=>c.id==="ranger"&&c.edition==="2014"&&c.level>=3&&names.includes(c.sub))??null;
export const feyRanger=(a,refs=[])=>context(a,["viandante fatato","fey wanderer"],refs);
export const swarmRanger=(a,refs=[])=>context(a,["custode degli sciami","swarmkeeper"],refs);
const able=a=>!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a);
const blank=()=>({version:1,skill:"",strikes:[],swarmRound:0,flight:0,coverRound:0,twists:[],last:null});
const skills=["inganno","intrattenere","persuasione"];
export function tashaRangerState(a){
 const s=a.ranger_tasha_gioco;if(s==null)return blank();
 if(s.version!==1||!["",...skills].includes(s.skill)||!Array.isArray(s.strikes)||s.strikes.length>100||s.strikes.some(r=>!text(r.target)||!text(r.owner)||int(r.round,1,999999)===null)||int(s.swarmRound,0,999999)===null||int(s.flight,0,10)===null||int(s.coverRound,0,999999)===null||!Array.isArray(s.twists)||s.twists.length>50||s.twists.some(r=>!text(r.target)||!["charm","fear"].includes(r.effect)||int(r.remaining,1,10)===null))throw Error("Registro Ranger di Tasha non riconosciuto.");
 return s;
}
const patch=s=>({ranger_tasha_gioco:s});
const wis=a=>{const x=int(a.sag,1,30);return x===null?null:Math.floor((x-10)/2);};
export const otherworldlyBonus=(a,refs=[])=>feyRanger(a,refs)&&!activePolymorph(a)&&wis(a)!==null?Math.max(1,wis(a)):0;
export const feySkill=(a,refs=[])=>feyRanger(a,refs)?tashaRangerState(a).skill:"";
export function learnFeySkill(a,skill,refs=[]){
 const s=tashaRangerState(a);if(!feyRanger(a,refs)||s.skill||!skills.includes(skill))throw Error("Fascino Ultraterreno: scegli una competenza tra Inganno, Intrattenere e Persuasione.");
 return patch({...s,skill});
}
export const beguilingAdvantage=(a,refs=[])=>Boolean(feyRanger(a,refs)?.level>=7&&!activePolymorph(a));
export function tashaRangerInfo(a,refs=[]){
 const fey=feyRanger(a,refs),swarm=swarmRanger(a,refs);if(!fey&&!swarm)return null;
 const n=int(a.livello,1,20),w=wis(a),pb=n===null?null:2+Math.floor((n-1)/4);
 return {fey,swarm,pb,dc:pb===null||w===null?null:8+pb+w,state:tashaRangerState(a)};
}
function die(values,count,size){if(!Array.isArray(values)||values.length!==count||values.some(v=>int(v,1,size)===null))throw Error("Registra "+count+"d"+size+" effettivi.");return values.reduce((n,x)=>n+Number(x),0);}
function save(info,{d1,d2,modifier,mode="normal"}){
 const one=int(d1,1,20),two=int(d2,1,20),m=int(modifier,-30,30);
 if(info.dc===null||one===null||m===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&two===null)throw Error("Registra i risultati effettivi del tiro salvezza.");
 const total=(mode==="advantage"?Math.max(one,two):mode==="disadvantage"?Math.min(one,two):one)+m;return {total,success:total>=info.dc,dc:info.dc};
}
export function rangerAttackChoices(a,{weapon,outcome,creature=true,external=false,target="",owner=""}={},refs=[]){
 const p=tashaRangerInfo(a,refs),round=turnState(a).round;if(!p||!able(a)||!creature||!["hit","critical"].includes(outcome))return {};
 const turnOwner=external?owner:"self",fey=Boolean(p.fey&&weapon&&text(target)&&text(turnOwner)&&!p.state.strikes.some(r=>r.round===round&&norm(r.target)===norm(target)&&norm(r.owner)===norm(turnOwner)));
 return {fey:fey?{size:p.fey.level>=11?6:4,count:outcome==="critical"?2:1}:null,swarm:p.swarm&&!external&&p.state.swarmRound!==round?{size:p.swarm.level>=11?8:6,mighty:p.swarm.level>=11}:null};
}
export function rangerAttackRider(a,{weapon,outcome,creature=true,external=false,target="",owner="",feyRolls,swarm}={},refs=[]){
 if(feyRolls===undefined&&swarm==null)return null;
 const p=tashaRangerInfo(a,refs),plan=rangerAttackChoices(a,{weapon,outcome,creature,external,target,owner},refs),round=turnState(a).round;
 if(!p||!text(target))throw Error("Indica la creatura effettivamente colpita.");
 const s=p.state;let result={},next={...s};
 if(feyRolls!==undefined){if(!plan.fey)throw Error("Colpi Terribili: soltanto un danno extra per creatura nel turno effettivo, dopo un colpo con arma.");
  result.fey={target:target.trim(),owner:external?owner.trim():"self",dice:plan.fey.count,size:plan.fey.size,total:die(feyRolls,plan.fey.count,plan.fey.size),type:"psichico"};
  next.strikes=[...s.strikes.filter(r=>r.round===round),{target:result.fey.target,owner:result.fey.owner,round}];
 }
 if(swarm){if(!plan.swarm||!["damage","push","self"].includes(swarm.kind))throw Error("Sciame Riunito: solo dopo un colpo, una volta nel proprio turno.");
  const mighty=plan.swarm.mighty;result.swarm={kind:swarm.kind,target:target.trim()};
  if(swarm.kind==="damage"){result.swarm.total=die(swarm.rolls,1,plan.swarm.size);result.swarm.size=plan.swarm.size;}
  if(swarm.kind==="push"){
   const r=save(p,swarm);if(!r.success&&(!dist(swarm.distance,4.5)||Number(swarm.distance)<=0||swarm.prone===true&&!mighty)||r.success&&swarm.prone===true)throw Error("Sciame Riunito: spostamento orizzontale fino a 4,5 m soltanto se il TS Forza fallisce.");
   Object.assign(result.swarm,r,{distance:r.success?0:Number(swarm.distance),prone:!r.success&&mighty&&swarm.prone===true});
  }
  if(swarm.kind==="self"){if(!text(swarm.destination))throw Error("Indica la direzione dello spostamento orizzontale di 1,5 m.");Object.assign(result.swarm,{distance:1.5,destination:swarm.destination.trim(),cover:mighty});if(mighty)next.coverRound=round;}
  next.swarmRound=round;
 }
 return {patch:patch({...next,last:result}),...result};
}
export function swarmCover(a,refs=[]){return swarmRanger(a,refs)?.level>=11&&able(a)&&tashaRangerState(a).coverRound===turnState(a).round?2:0;}
const feature=(a,id,refs)=>classFeatures(a,refs).find(r=>r.id===id);
export function swarmFlight(a,refs=[]){
 const s=tashaRangerState(a);return swarmRanger(a,refs)?.level>=7&&able(a)&&s.flight>0?{speed:3,hover:true,rounds:s.flight}:null;
}
export function startSwarmFlight(a,refs=[]){
 const p=tashaRangerInfo(a,refs),f=feature(a,"swarm-flight",refs);
 if(!p?.swarm||!f||!able(a)||actionBlock(a,"bonus")||!featurePool(a,f).available)throw Error("Marea Avvolgente: azione bonus e utilizzo disponibile.");
 return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,f,1),...patch({...p.state,flight:10})};
}
export function disperseAvailable(a,refs=[]){const f=feature(a,"swarm-disperse",refs);return Boolean(swarmRanger(a,refs)?.level>=15&&f&&able(a)&&!actionBlock(a,"reaction")&&featurePool(a,f).available);}
export function disperseSwarm(a,{distance,visible,unoccupied,destination}={},refs=[]){
 if(!disperseAvailable(a,refs)||!dist(distance,9)||visible!==true||unoccupied!==true||!text(destination))throw Error("Dispersione Brulicante: reazione al danno e destinazione libera visibile entro 9 m.");
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,feature(a,"swarm-disperse",refs),1),...patch({...tashaRangerState(a),last:{disperse:{destination:destination.trim(),distance:Number(distance)}}})};
}
export function beguilingTwist(a,v={},refs=[]){
 const p=tashaRangerInfo(a,refs),s=p?.state;
 if(!p?.fey||p.fey.level<7||!able(a)||actionBlock(a,"reaction")||!text(v.source)||!text(v.target)||norm(v.source)===norm(v.target)||!dist(v.sourceDistance,36)||!dist(v.distance,36)||v.sourceVisible!==true||v.visible!==true||v.sourceSucceeded!==true||!["charm","fear"].includes(v.trigger)||!["charm","fear"].includes(v.effect))throw Error("Scambio Seducente: TS riuscito contro charme o paura; reazione verso un’altra creatura visibile entro 36 m.");
 const r=save(p,v),entry={target:v.target.trim(),effect:v.effect,remaining:10};
 return {...consumeTurnAction(a,"reaction"),...patch({...s,twists:r.success?s.twists:[...s.twists.filter(t=>norm(t.target)!==norm(v.target)),entry],last:{twist:{...entry,...r}}})};
}
export function repeatTwistSave(a,v={},refs=[]){
 const p=tashaRangerInfo(a,refs),s=p?.state,entry=s?.twists.find(t=>norm(t.target)===norm(v.target));if(!entry||v.endTurn!==true||entry.lastSaveRound===turnState(a).round)throw Error("Scambio Seducente: TS effettivo alla fine del turno della creatura.");
 const r=save(p,v);return patch({...s,twists:r.success?s.twists.filter(t=>t!==entry):s.twists.map(t=>t===entry?{...t,lastSaveRound:turnState(a).round}:t),last:{twist:{...entry,...r}}});
}
export function elapseTashaRanger(a,rounds,rest=""){
 if(a.ranger_tasha_gioco==null)return {};
 const s=tashaRangerState(a);return patch({...s,strikes:[],swarmRound:0,coverRound:0,flight:rest||!able(a)?0:Math.max(0,s.flight-rounds),twists:s.twists.filter(t=>t.remaining>rounds).map(t=>({...t,remaining:t.remaining-rounds}))});
}
export function feySpellPlan(a,card,options={}){
 const c=feyRanger(a,options.sourceRefs);if(!c||gameRuleset(a,options.sourceRefs)!=="2014")return null;
 const name=norm(card?.name),level=name==="evoca folletto"||name==="summon fey"?3:name==="passo velato"||name==="misty step"?2:null,id=level===3?"fey-reinforcements":level===2?"misty-wanderer":null,f=id&&feature(a,id,options.sourceRefs);
 if(!f||!reviewedSpellCandidates(card,options.catalog).some(r=>Number(r.attributes?.livello)===level))return null;
 return {feature:f,pool:featurePool(a,f),level};
}

export function endSwarmFlight(a){if(a.ranger_tasha_gioco==null||!tashaRangerState(a).flight)return {};return patch({...tashaRangerState(a),flight:0});}
export function feyCastAdjustment(a,card,options={}){
 const plan=feySpellPlan(a,card,options);
 if(!options.feyNoConcentration&&!options.feyCompanion)return null;
 if(!plan||options.feyNoConcentration&&plan.level!==3||options.feyCompanion&&plan.level!==2)throw Error("Privilegio del Viandante Fatato non disponibile per questo lancio.");
 if(options.feyCompanion){const v=options.feyCompanion;if(!text(v.target)||!dist(v.distance,1.5)||v.visible!==true||v.willing!==true||!dist(v.destinationDistance,1.5)||v.destinationFree!==true||!text(v.destination))throw Error("Viandante Velato: creatura consenziente visibile entro 1,5 m, spazio libero entro 1,5 m dal tuo arrivo.");}
 return {noConcentration:options.feyNoConcentration===true,companion:options.feyCompanion??null};
}
export function feyCastRecord(a,event){
 if(!event)return {};
 return patch({...tashaRangerState(a),last:{feyCast:{noConcentration:event.noConcentration,companion:event.companion?{target:event.companion.target,destination:event.companion.destination}:null}}});
}

// Tasha, owner scan physical p.111 (printed 110), level-3 Evoca Folletto.
// Keep the creature attached to its cast, so concentration loss, effect
// removal, expiry or 0 HP remove the correct spirit, not another summon.
const moods=["angry","joyful","tricksy"];
export function feySummonPlan(a,card,options={}){
 const p=feySpellPlan(a,card,options);if(p?.level!==3)return null;
 const free=options.specialCast===true&&options.freeFeature==="fey-reinforcements";
 const casters=free?classSpellcasting(a,options.sourceRefs).filter(c=>c.id==="ranger"):spellClassCandidates(a,card,3,options).filter(c=>c.maxKnownLevel>=3);
 return {casters:casters.filter(c=>c.attack!==null&&c.dc!==null),free};
}
export function feySummonCast(a,card,slotLevel,options={}){
 const plan=feySummonPlan(a,card,options);if(!plan)return null;
 const v=options.feySummon??{},c=plan.casters.find(x=>x.id===v.caster)??(plan.casters.length===1&&!v.caster?plan.casters[0]:null),level=int(slotLevel,3,9);
 if(!c||!level||!moods.includes(v.mood)||!text(v.position)||!dist(v.distance,27)||v.visible!==true||v.free!==true)throw Error("Evoca Folletto: scegli classe, umore e spazio libero visibile entro 27 m.");
 return {version:1,level,caster:c.id,attack:c.attack,dc:c.dc,mood:v.mood,position:v.position.trim(),hp:30+10*(level-3),round:0,attacks:0,stepped:false,dodge:false,advantage:false,charms:[],darkness:null,last:null};
}
export function validFeySummon(row){
 const s=row?.fey_summon;
 return Boolean(row.kind==="spell"&&["evoca folletto","summon fey"].includes(norm(row.name))&&row.mode==="rounds"&&s?.version===1&&int(s.level,3,9)!==null&&text(s.caster)&&int(s.attack,-5,20)!==null&&int(s.dc,1,35)!==null&&moods.includes(s.mood)&&text(s.position)&&int(s.hp,1,30+10*(s.level-3))!==null&&int(s.round,0,999999)!==null&&int(s.attacks,0,Math.floor(s.level/2))!==null&&[s.stepped,s.dodge,s.advantage].every(x=>typeof x==="boolean")&&Array.isArray(s.charms??[])&&(s.charms??[]).length<=50&&(s.charms??[]).every(t=>text(t.target)&&int(t.expires,1,1000009)!==null)&&(!s.darkness||text(s.darkness.position)&&int(s.darkness.expires,1,1000001)!==null));
}
export function feySpirits(a){
 return (Array.isArray(a.effetti_attivi)?a.effetti_attivi:[]).filter(r=>r.fey_summon).map(r=>{if(!validFeySummon(r))throw Error("Registro Spirito Fatato non riconosciuto.");return {...r,ac:12+r.fey_summon.level,maxHp:30+10*(r.fey_summon.level-3),attackCount:Math.floor(r.fey_summon.level/2)};});
}
function spirit(a,id){
 const r=feySpirits(a).find(x=>x.id===id);if(!r)throw Error("Spirito Fatato non attivo.");
 const s=r.fey_summon,round=turnState(a).round;
 return {row:r,state:s.round===round?s:{...s,round,attacks:0,stepped:false,dodge:false,advantage:false}};
}
function spiritPatch(a,id,s){return {effetti_attivi:a.effetti_attivi.flatMap(r=>r.id!==id?[r]:s.hp>0?[{...r,fey_summon:s}]:[])};}
export function spiritVitals(a,{id,amount,kind}={}){
 const {row,state:s}=spirit(a,id),n=int(amount,1,9999);if(n===null||!["damage","heal"].includes(kind))throw Error("Registra i PF dello Spirito Fatato.");
 return spiritPatch(a,id,{...s,hp:kind==="damage"?Math.max(0,s.hp-n):Math.min(row.maxHp,s.hp+n)});
}
export function spiritDodge(a,{id}={}){
 const {state:s}=spirit(a,id);if(s.dodge||s.attacks)throw Error("Lo spirito ha già usato l’azione.");
 return spiritPatch(a,id,{...s,dodge:true,last:{kind:"dodge"}});
}
export function spiritAttack(a,v={}){
 const {row,state:s}=spirit(a,v.id),one=int(v.d1,1,20),two=int(v.d2,1,20),ac=int(v.ac,1,99),mod=String(v.modifier??"").trim()===""?0:int(v.modifier,-30,30),mode=v.mode??"normal",effective=s.advantage?(mode==="disadvantage"?"normal":"advantage"):mode;
 if(v.commanded!==true||s.dodge||s.attacks>=row.attackCount||!text(v.target)||!dist(v.distance,1.5)||one===null||ac===null||mod===null||!["normal","advantage","disadvantage"].includes(mode)||effective!=="normal"&&two===null)throw Error("Spada Corta: ordine vocale, bersaglio entro 1,5 m, CA e d20 effettivo.");
 const natural=effective==="advantage"?Math.max(one,two):effective==="disadvantage"?Math.min(one,two):one,total=natural+s.attack+mod,outcome=natural===1?"miss":natural===20?"critical":total>=ac?"hit":"miss",count=outcome==="critical"?2:1;
 const piercing=outcome==="miss"?0:die(v.piercing,count,6)+3+s.level,force=outcome==="miss"?0:die(v.force,count,6);
 return spiritPatch(a,v.id,{...s,attacks:s.attacks+1,advantage:false,last:{kind:"attack",target:v.target,mode:effective,natural,total,outcome,piercing,force}});
}
export function spiritStep(a,v={}){
 const {state:s}=spirit(a,v.id);if(v.commanded!==true||s.stepped||!text(v.destination)||!dist(v.distance,9)||v.visible!==true||v.free!==true)throw Error("Passo Fatato: ordine vocale e spazio libero visibile entro 9 m, una volta per turno.");
 let last={kind:"step",destination:v.destination.trim()},advantage=false,charms=(s.charms??[]).filter(t=>t.expires>turnState(a).round),darkness=s.darkness??null;
 if(s.mood==="angry")advantage=true;
 if(s.mood==="joyful"&&v.target){
  if(!text(v.target)||!dist(v.targetDistance,3)||v.targetVisible!==true)throw Error("Gioioso: creatura visibile entro 3 m.");
  const r=save({dc:s.dc},v);last={...last,...r,target:v.target.trim(),effect:r.success?"none":"charm",duration:r.success?0:10};if(!r.success)charms=[...charms.filter(t=>norm(t.target)!==norm(v.target)),{target:v.target.trim(),expires:Math.min(1000009,turnState(a).round+10)}];
 }
 if(s.mood==="tricksy"&&v.darkness){
  if(!text(v.darkness)||!dist(v.darknessDistance,1.5))throw Error("Malandrino: cubo di oscurità entro 1,5 m.");
  last={...last,darkness:v.darkness.trim(),duration:"fine del prossimo turno dello spirito"};darkness={position:v.darkness.trim(),expires:Math.min(1000001,turnState(a).round+1)};
 }
 return spiritPatch(a,v.id,{...s,position:v.destination.trim(),stepped:true,advantage,charms,darkness,last});
}

export function spiritCharmDamage(a,{id,target,damaged}={}){const {state:s}=spirit(a,id);if(damaged!==true||!(s.charms??[]).some(t=>norm(t.target)===norm(target)&&t.expires>turnState(a).round))throw Error("La creatura deve aver effettivamente subito danni.");return spiritPatch(a,id,{...s,charms:s.charms.filter(t=>norm(t.target)!==norm(target))});}
