import {giftEverLiving} from "./warlockInvocationFeatures";
import {kiActionPatch} from "./optionalMonk";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {attackLedger} from "./combatActions";
import {changeVitals} from "./characterPlay";
import {liveCheckScore} from "./wildChecks";
// Owner Tasha, physical pages 59–60. All costs use the character's shared Ki.
export const mercyMonk=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&c.level>=3&&["via della misericordia","way of mercy"].includes(c.sub))??null;
export const mercySkills=(a,refs=[])=>mercyMonk(a,refs)?["intuizione","medicina"]:[];
export const mercyTools=(a,refs=[])=>mercyMonk(a,refs)?["borsa da erborista"]:[];
const able=(a,refs)=>Boolean(mercyMonk(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a));
export const mercyDie=(a,refs=[])=>{const l=mercyMonk(a,refs)?.level??0;return l>=17?10:l>=11?8:l>=5?6:4;};
const integer=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
export const mercyKi=(a,refs=[])=>{const f=classFeatures(a,refs).find(r=>r.id==="ki");return f?{feature:f,pool:featurePool(a,f)}:null;};
const wisdom=(a,dynamic)=>{const s=integer(liveCheckScore(a,"sag",dynamic),1,30);if(s===null)throw Error("Inserisci Saggezza valida.");return Math.floor((s-10)/2);};
const conditions={malattia:["malattia","disease"],accecato:["accecato","accecata","blinded"],assordato:["assordato","assordata","deafened"],paralizzato:["paralizzato","paralizzata","paralyzed"],avvelenato:["avvelenato","avvelenata","poisoned"],stordito:["stordito","stordita","stunned"]};
export const mercyCures=Object.keys(conditions);
function target(input){const self=input.target==="self";if(!self&&(!text(input.name)||String(input.distance??"").trim()===""||!Number.isFinite(Number(input.distance))||Number(input.distance)<0||Number(input.distance)>1.5||input.touched!==true))throw Error("Indica la creatura effettivamente toccata entro portata.");return {self,name:self?"Te stesso":input.name.trim()};}
export function mercyHeal(a,input={},refs=[],dynamic){
 const c=mercyMonk(a,refs),k=mercyKi(a,refs),t=turnState(a),flurry=input.mode==="flurry",reserved=flurry&&t.bonusAttack?.key==="flurry",used=t.mercyFlurryHeals??0;
 if(!able(a,refs)||!["action","flurry"].includes(input.mode)||!k||flurry&&(!reserved||c.level<11&&used>=1)||!flurry&&(actionBlock(a,"action")||k.pool.available<1))throw Error("Mano Guaritrice: azione e 1 Ki, oppure sostituisci un colpo della Raffica già attivata.");
 const dest=target(input),die=dest.self&&giftEverLiving(a,refs)?mercyDie(a,refs):integer(input.roll,1,mercyDie(a,refs)),cure=input.cure||"";
 if(die===null||cure&&(c.level<6||!mercyCures.includes(cure)))throw Error("Registra il dado di Arti Marziali e una sola condizione ammessa.");
 let effects=Array.isArray(a.effetti_attivi)?a.effetti_attivi:[];
 if(dest.self&&cure){const idx=effects.findIndex(r=>r.kind==="condition"&&conditions[cure].includes(norm(r.name)));if(idx<0)throw Error("La condizione scelta non è attualmente presente.");effects=effects.filter((_,i)=>i!==idx);}
 const heal=Math.max(0,die+wisdom(a,dynamic)),vitals=dest.self?changeVitals(a,"heal",heal,{sourceRefs:refs}):{};
 const action=flurry?{turno_gioco:{...t,mercyFlurryHeals:used+1}}:consumeTurnAction(a,"action");
 if(flurry){if(t.bonusAttack.remaining===1)delete action.turno_gioco.bonusAttack;else action.turno_gioco.bonusAttack={...t.bonusAttack,remaining:t.bonusAttack.remaining-1};}
 const patch={...action,...vitals,...(!flurry?adjustClassPool({...a,...vitals},k.feature,1):{}),...(dest.self&&cure?{effetti_attivi:effects}:{}),misericordia_ultimo:{kind:"heal",name:dest.name,heal,cure}};return {...patch,...kiActionPatch(a,patch,flurry?"bonus":"action",refs)};
}
export function mercyHarmAvailable(a,{outside=false,flurry=false}={},refs=[]){
 const c=mercyMonk(a,refs),k=mercyKi(a,refs);
 return Boolean(able(a,refs)&&!attackLedger(a).some(r=>r.mercyHarm&&Boolean(r.reactionOutside)===outside)&&(flurry&&c.level>=11||k?.pool.available>=1));
}
export function mercyHarm(a,after,{weapon,mode,outcome,channel,bonus,rolls,poison,target:targetName,outside=false}={},refs=[],dynamic){
 if(rolls==null)return null;
 const c=mercyMonk(a,refs),k=mercyKi(after,refs),free=channel==="bonus"&&bonus==="flurry"&&c?.level>=11,count=outcome==="critical"?2:1,die=mercyDie(a,refs);
 if(weapon||mode!=="melee"||!["hit","critical"].includes(outcome)||!mercyHarmAvailable(a,{outside,flurry:channel==="bonus"&&bonus==="flurry"},refs)||!Array.isArray(rolls)||rolls.length!==count||rolls.some(x=>integer(x,1,die)===null)||!free&&!k?.pool.available||!text(targetName)||poison===true&&c.level<6)throw Error("Mano del Dolore: colpo senz’armi riuscito contro una creatura, una volta per turno, dado effettivo e Ki.");
 return {patch:free?{}:adjustClassPool(after,k.feature,1),row:{name:targetName.trim(),dice:count,die,total:Math.max(0,rolls.reduce((n,x)=>n+Number(x),0)+wisdom(a,dynamic)),type:"necrotico",poisonedUntil:poison===true?turnState(a).round+1:null}};
}
export function mercyResurrect(a,input={},refs=[],dynamic){
 const c=mercyMonk(a,refs),k=mercyKi(a,refs),f=classFeatures(a,refs).find(r=>r.id==="mercy-resurrection"),hours=integer(input.hours,0,24);
 if(!able(a,refs)||c.level<17||!f||!featurePool(a,f).available||k?.pool.available<5||actionBlock(a,"action")||input.target==="self"||input.dead!==true||hours===null||!Array.isArray(input.rolls)||input.rolls.length!==4||input.rolls.some(v=>integer(v,1,10)===null))throw Error("Misericordia Suprema: creatura morta da non più di 24 ore, azione, 5 Ki, un uso per riposo lungo e 4d10 effettivi.");
 const dest=target(input),heal=Math.max(1,input.rolls.reduce((n,v)=>n+Number(v),0)+wisdom(a,dynamic)),cost=adjustClassPool(a,k.feature,5);
 const patch={...consumeTurnAction(a,"action"),...adjustClassPool({...a,...cost},f,1),misericordia_ultimo:{kind:"resurrection",name:dest.name,heal,cures:mercyCures.filter(c=>c!=="malattia")}};return {...patch,...kiActionPatch(a,patch,"action",refs)};
}
