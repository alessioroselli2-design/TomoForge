import {effectiveAbilityScore} from "./effectiveAbility";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {changeVitals,gameVitals} from "./characterPlay";
import {battleCombatActive} from "./battleMaster";

export const redemption=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="paladin"&&c.edition==="2014"&&c.level>=3&&["giuramento di redenzione","oath of redemption"].includes(c.sub))??null;
export const redemptionCapstone=(a,refs=[])=>redemption(a,refs)?.level===20&&!activePolymorph(a);
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function redemptionState(a){
 const s=a.redenzione_gioco;
 if(s==null)return {version:1,peace:0,excluded:[],spiritRound:null};
 if(s.version!==1||int(s.peace,0,100)===null||!Array.isArray(s.excluded)||s.excluded.length>500||s.excluded.some(v=>!text(v))||new Set(s.excluded.map(norm)).size!==s.excluded.length||s.spiritRound!==null&&int(s.spiritRound,0,999999)===null)throw Error("Registro Giuramento di Redenzione non riconosciuto.");
 return s;
}
export function redemptionChannel(a,refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id==="channel");
 return f?{feature:f,pool:featurePool(a,f)}:null;
}
function spend(a,kind,refs){
 const p=redemptionChannel(a,refs);
 if(!redemption(a,refs)||!able(a)||!p?.pool.available||actionBlock(a,kind))throw Error("Incanalare Divinità o economia del turno non disponibili.");
 return {...consumeTurnAction(a,kind),...adjustClassPool(a,p.feature,1)};
}
export function emissaryOfPeace(a,refs=[]){
 const s=redemptionState(a);
 if(s.peace>0)throw Error("Emissario di Pace è già attivo.");
 return {...spend(a,"bonus",refs),redenzione_gioco:{...s,peace:100}};
}
export function redemptionPersuasion(a,kind,skill,refs=[]){
 return redemption(a,refs)&&!activePolymorph(a)&&kind==="skill"&&norm(skill)==="persuasione"&&redemptionState(a).peace>0?5:0;
}
export function redemptionBetrayal(a,{targets,kind}={},refs=[]){
 if(!redemptionCapstone(a,refs)||!["attack","spell","damage"].includes(kind)||!Array.isArray(targets)||targets.length>100||targets.some(t=>!text(t)))throw Error("Emissario di Redenzione: registra le creature effettive interessate.");
 const s=redemptionState(a),excluded=[...new Map([...s.excluded,...targets.map(t=>t.trim())].map(t=>[norm(t),t])).values()];
 if(excluded.length>500)throw Error("Limite del registro creature raggiunto.");
 return targets.length?{redenzione_gioco:{...s,excluded,lastBetrayal:{kind,targets:targets.map(t=>t.trim())}}}:{};
}
export function redemptionSpellTargets(a,input={},refs=[]){
 if(!redemptionCapstone(a,refs))return {};
 if(!Array.isArray(input.redemptionTargets)||input.redemptionTargets.length>100||input.redemptionTargets.some(t=>!text(t)))throw Error("Indica tutte le altre creature su cui lanci l’incantesimo (oppure nessuna).");
 const targets=input.redemptionTargets;
 if((input.healTarget==="ally"||input.healOther===true||input.wardTarget==="ally")&&!targets.length)throw Error("Registra la creatura effettiva del lancio.");
 return redemptionBetrayal(a,{targets,kind:"spell"},refs);
}
export function redemptionDamageSource(a,{source,creature,kind}={},refs=[]){
 if(!redemptionCapstone(a,refs))return false;
 if(typeof creature!=="boolean"||creature&&!text(source)||!creature&&String(source??"").trim()||!creature&&String(kind??"").includes("hit"))throw Error("Indica se il danno proviene da un’altra creatura e quale.");
 return creature&&!redemptionState(a).excluded.some(t=>norm(t)===norm(source));
}
export function redemptionReflect(a,{source,protectedSource,kind,damage},refs=[]){
 if(!redemptionCapstone(a,refs)||!protectedSource||!String(kind).includes("hit")||!damage)return null;
 return {target:source.trim(),damage:Math.floor(damage/2),type:"radioso"};
}
export function rebukeViolent(a,{attacker,victim,distance,hit,other,damage,save}={},refs=[],dynamic){
 const d=int(damage,1,9999),ts=int(save,-30,99),cha=effectiveAbilityScore(a,"car",dynamic),level=int(a.livello,1,20);
 if(!redemption(a,refs)||!text(attacker)||!text(victim)||norm(attacker)===norm(victim)||!meters(distance,9)||hit!==true||other!==true||d===null||ts===null||cha===null||level===null)throw Error("Risposta ai Violenti: danno effettivo di un attacco contro un’altra creatura, aggressore entro 9 m, TS Saggezza reale.");
 const dc=8+2+Math.floor((level-1)/4)+Math.floor((cha-10)/2),amount=ts>=dc?Math.floor(d/2):d;
 const patch=spend(a,"reaction",refs),betrayal=amount&&redemptionCapstone(a,refs)?redemptionBetrayal(a,{targets:[attacker],kind:"damage"},refs):{};
 return {...patch,...betrayal,redenzione_gioco:{...redemptionState({...a,...betrayal}),lastRebuke:{target:attacker.trim(),victim:victim.trim(),damage:amount,dc,save:ts,success:ts>=dc,type:"radioso"}}};
}
export function guardianAura(a,refs=[]){
 const c=redemption(a,refs);
 return c?.level>=7&&able(a)?{distance:c.level>=18?9:3}:null;
}
export function guardianTransfer(a,{target,distance,damage,other,received}={},refs=[]){
 const aura=guardianAura(a,refs),amount=int(damage,1,9999);
 if(!aura||!text(target)||!meters(distance,aura.distance)||amount===null||other!==true||received!==true||actionBlock(a,"reaction"))throw Error("Aura del Guardiano: altra creatura nell’aura, danno effettivo e reazione disponibile.");
 const patch=consumeTurnAction(a,"reaction");
 // This amount is transferred in its entirety, bypassing damage reductions and Arcane Ward.
 return {...patch,...changeVitals({...a,...patch},"damage",amount,{sourceRefs:refs,skipArcaneWard:true}),redenzione_gioco:{...redemptionState(a),lastGuardian:{target:target.trim(),damage:amount}}};
}
export function protectiveSpiritReady(a,refs=[]){
 const c=redemption(a,refs);if(!(c?.level>=15)||!able(a)||!battleCombatActive(a))return false;
 const s=redemptionState(a),hp=gameVitals(a);return hp.max>0&&hp.current>0&&hp.current<hp.max/2&&s.spiritRound!==turnState(a).round;
}
export function protectiveSpirit(a,{die,endTurn}={},refs=[]){
 const c=redemption(a,refs),s=redemptionState(a),roll=giftEverLiving(a,refs)?6:int(die,1,6),round=turnState(a).round;
 if(!protectiveSpiritReady(a,refs)||endTurn!==true||roll===null)throw Error("Spirito Protettivo: una volta alla fine del tuo turno in combattimento, non incapacitato e sotto metà dei PF massimi.");
 const amount=roll+Math.floor(c.level/2);
 return {...changeVitals(a,"heal",amount,{sourceRefs:refs}),redenzione_gioco:{...s,spiritRound:round,lastSpirit:{round,die:roll,amount}}};
}
export function elapseRedemption(a,rounds,rest=""){
 if(a.redenzione_gioco==null)return {};
 const s=redemptionState(a);
 return {redenzione_gioco:{...s,peace:Math.max(0,s.peace-rounds),...(rest?{spiritRound:null}:{}),...(rest==="lungo"?{excluded:[],lastBetrayal:null,lastReflection:null}:{})}};
}
