import {kiActionPatch} from "./optionalMonk";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {equipmentState} from "./characterEquipment";
import {ownedWeapons,isWeaponMelee,isWeaponRanged} from "./classPlayCatalog";
import {attackLedger} from "./combatActions";
export const kensei=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&["via del kensei","way of the kensei"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=160;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const able=(a,refs)=>Boolean(kensei(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
export function kenseiState(a){
 const s=a.kensei_gioco;
 if(s==null)return {version:1,weapons:[],tool:null,sharpen:null,deftOwn:null,deftOutside:null};
 if(s.version!==1||!Array.isArray(s.weapons)||s.weapons.length>5||s.weapons.some(w=>!text(w.id)||!text(w.name)||!["melee","ranged"].includes(w.mode))||new Set(s.weapons.map(w=>norm(w.name))).size!==s.weapons.length||s.tool!==null&&!["scorte da calligrafo","strumenti da pittore"].includes(s.tool)||s.sharpen!==null&&(!text(s.sharpen.name)||!text(s.sharpen.cardId)||![1,2,3].includes(s.sharpen.bonus)||int(s.sharpen.rounds,1,10)===null))throw Error("Registro Kensei non riconosciuto.");
 return s;
}
export function kenseiWeaponLimit(a,refs=[]){const c=kensei(a,refs);return !c?0:c.level>=17?5:c.level>=11?4:c.level>=6?3:2;}
export function kenseiWeaponChoices(a,catalog,refs=[]){
 const c=kensei(a,refs),s=kenseiState(a),limit=kenseiWeaponLimit(a,refs);
 if(!c||s.weapons.length>=limit||catalog?.edition!=="2014")return [];
 const initial=s.weapons.length<2,missing=initial?s.weapons.length===0?null:s.weapons[0].mode==="melee"?"ranged":"melee":null;
 return (catalog.weapons??[]).filter(w=>w.source?.edition==="2014"&&text(w.id)&&text(w.name)&&(!w.heavy&&!/speciale|special\b/i.test(w.properties??"")||norm(w.name)==="arco lungo")&&(isWeaponMelee(w)||isWeaponRanged(w))&&(!missing||missing===(isWeaponMelee(w)?"melee":"ranged"))&&!s.weapons.some(r=>norm(r.name)===norm(w.name)));
}
export function chooseKenseiWeapon(a,id,catalog,refs=[]){
 const w=kenseiWeaponChoices(a,catalog,refs).find(r=>r.id===id);if(!w)throw Error("Scegli un’arma Kensei verificata, senza proprietà Pesante o Speciale salvo arco lungo; al livello 3 una da mischia e una a distanza.");
 const s=kenseiState(a);return {kensei_gioco:{...s,weapons:[...s.weapons,{id:w.id,name:w.name,mode:isWeaponMelee(w)?"melee":"ranged"}]}};
}
export function kenseiWeapon(a,w,refs=[]){return Boolean(w&&kensei(a,refs)&&kenseiState(a).weapons.slice(0,kenseiWeaponLimit(a,refs)).some(r=>norm(r.name)===norm(w.name)));}
export function chooseKenseiTool(a,key,refs=[]){
 const s=kenseiState(a);if(!kensei(a,refs)||s.tool||!["scorte da calligrafo","strumenti da pittore"].includes(key))throw Error("Scegli una competenza tra scorte da calligrafo e strumenti da pittore.");
 return {kensei_gioco:{...s,tool:key}};
}
export function kenseiTool(a,refs=[]){return kensei(a,refs)?kenseiState(a).tool:null;}
function held(a,catalog,refs=[]){
 const c=kensei(a,refs);if(!c)return [];
 const entries=equipmentState(a);
 return ["main","off"].flatMap(slot=>{const e=entries[slot],w=e?.type==="weapon"?ownedWeapons(a,catalog,c).find(x=>norm(x.name)===norm(e.name)):null;return kenseiWeapon(a,w,refs)?[{entry:e,weapon:w}]:[]});
}
export function agileParryOnAttack(a,catalog,refs=[]){
 if(!able(a,refs))return null;
 const h=held(a,catalog,refs).find(r=>isWeaponMelee(r.weapon));return h?{name:h.entry.name,cardId:h.entry.card_id}:null;
}
export function agileParryBonus(a,refs=[]){
 if(!able(a,refs))return 0;
 const r=turnState(a).kenseiParry;if(!r)return 0;
 const slots=equipmentState(a);return ["main","off"].some(k=>slots[k]?.type==="weapon"&&slots[k]?.card_id===r.cardId)?2:0;
}
export function startKenseiShot(a,refs=[]){
 if(!able(a,refs)||actionBlock(a,"bonus"))throw Error("Tiro del Kensei richiede azione bonus disponibile.");
 const p=consumeTurnAction(a,"bonus");return {turno_gioco:{...p.turno_gioco,kenseiShot:true}};
}
export function kenseiShotPlan(a,w,mode,outcome,refs=[]){return able(a,refs)&&turnState(a).kenseiShot===true&&kenseiWeapon(a,w,refs)&&isWeaponRanged(w)&&mode==="ranged"&&outcome!=="miss"?(outcome==="critical"?2:1):0;}
export function kenseiShotDamage(a,w,mode,outcome,rolls,refs=[]){
 const count=kenseiShotPlan(a,w,mode,outcome,refs);if(!count)return null;
 if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,4)===null))throw Error("Tiro del Kensei: registra "+count+"d4 effettivi.");
 return {dice:count,total:rolls.reduce((n,v)=>n+Number(v),0)};
}
const kiInfo=(a,refs=[])=>{const f=classFeatures(a,refs).find(r=>r.id==="ki");return f?{feature:f,pool:featurePool(a,f)}:null;};
export const kenseiMartialDie=(a,refs=[])=>{const c=kensei(a,refs);return !c?0:c.level>=17?10:c.level>=11?8:c.level>=5?6:4;};
export function deftCandidates(a,refs=[]){
 if(!able(a,refs)||kensei(a,refs).level<6||!kiInfo(a,refs)?.pool.available)return [];
 const s=kenseiState(a),round=turnState(a).round;
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.kenseiWeapon&&r.outcome!=="miss"&&!r.kenseiDeft&&!(r.channel==="reaction"&&r.reactionOutside)&&s.deftOwn!==round);
}
export function deftStrike(a,{index,rolls}={},refs=[]){
 const hit=deftCandidates(a,refs).find(r=>r.index===Number(index)),die=kenseiMartialDie(a,refs),count=hit?.outcome==="critical"?2:1,ki=kiInfo(a,refs);
 if(!hit||!ki||!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,die)===null))throw Error("Tutt’Uno con la Lama: colpo reale con arma Kensei, 1 Ki e "+count+"d"+die+".");
 const row={dice:count,die,total:rolls.reduce((n,v)=>n+Number(v),0)},s=kenseiState(a),key=hit.channel==="reaction"&&hit.reactionOutside?"deftOutside":"deftOwn";
 const patch={...adjustClassPool(a,ki.feature,1),kensei_gioco:{...s,[key]:turnState(a).round},turno_gioco:{...turnState(a),attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,kenseiDeft:row}:r)}};return {...patch,...kiActionPatch(a,patch,attackLedger(a)[hit.index].channel??"action",refs)};
}
export function kenseiHeldWeapons(a,catalog,refs=[]){return held(a,catalog,refs);}
export function sharpenKensei(a,{cardId,amount,noExistingBonus}={},catalog,refs=[],dynamic){
 const h=held(a,catalog,refs).find(r=>r.entry.card_id===cardId),ki=kiInfo(a,refs),n=int(amount,1,3);
 const known=dynamic?.status==="ready"?dynamic.rows?.find(r=>r.kind==="weapon"&&norm(r.name)===norm(h?.weapon.name))?.weaponBonus??0:0;
 if(!able(a,refs)||kensei(a,refs).level<11||!h||!ki||n===null||ki.pool.available<n||actionBlock(a,"bonus")||noExistingBonus!==true||known>0||h.weapon.pactMagicBonus>0)throw Error("Affilare la Lama: arma Kensei impugnata senza bonus magico già presente, azione bonus e 1–3 Ki.");
 const s=kenseiState(a);return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,ki.feature,n),kensei_gioco:{...s,sharpen:{name:h.weapon.name,cardId:h.entry.card_id,rounds:10,bonus:n}}};
}
export function sharpenBonus(a,w,refs=[]){
 const s=kensei(a,refs)&&kenseiState(a).sharpen;if(!s||!w||norm(s.name)!==norm(w.name)||activePolymorph(a))return 0;
 const slots=equipmentState(a);return ["main","off"].some(k=>slots[k]?.card_id===s.cardId)?s.bonus:0;
}
export function elapseKensei(a,rounds,rest=false){
 if(a.kensei_gioco==null)return {};
 const s=kenseiState(a);return {kensei_gioco:{...s,sharpen:s.sharpen&&s.sharpen.rounds>rounds?{...s.sharpen,rounds:s.sharpen.rounds-rounds}:null,...(rest?{deftOwn:null,deftOutside:null}:{})}};
}
export function kenseiRerollAvailable(a,w,channel,external,catalog,mode,refs=[]){
 return Boolean(able(a,refs)&&kensei(a,refs).level>=17&&w&&(channel!=="reaction"||external===false)&&!turnState(a).kenseiReroll&&(kenseiWeapon(a,w,refs)||norm(w.name)==="spada corta"||w.category==="semplice_mischia"&&!w.heavy&&!w.twoHanded)&&(mode==="melee"||isWeaponRanged(w)||w.thrown));
}
export function kenseiReroll(a,w,{first,second="",replace="first",reroll,mode="normal",ac="",finalOutcome="",modifier,channel,reactionOutside,attackMode,critical=20}={},catalog,refs=[]){
 if(!kenseiRerollAvailable(a,w,channel,reactionOutside,catalog,attackMode,refs)||!["normal","advantage","disadvantage"].includes(mode)||!Number.isInteger(modifier)||modifier<-30||modifier>80)throw Error("Precisione Infallibile richiede un attacco mancato con arma da monaco nel tuo turno.");
 const d1=int(first,1,20),d2=mode==="normal"?null:int(second,1,20),newDie=int(reroll,1,20);
 if(d1===null||mode!=="normal"&&d2===null||newDie===null||!["first","second"].includes(replace)||mode==="normal"&&replace!=="first")throw Error("Registra i d20 effettivi e quale dado ripeti.");
 const choose=(x,y)=>mode==="advantage"?Math.max(x,y):mode==="disadvantage"?Math.min(x,y):x,original=choose(d1,d2),target=ac===""?null:int(ac,1,99);
 if(ac!==""&&target===null||original>=critical||target!==null&&original!==1&&original+modifier>=target)throw Error("Il tiro iniziale deve essere effettivamente mancato.");
 const natural=choose(replace==="first"?newDie:d1,replace==="second"?newDie:d2),outcome=natural===1?"miss":natural>=critical?"critical":target!==null?(natural+modifier>=target?"hit":"miss"):finalOutcome;
 if(!["hit","miss","critical"].includes(outcome)||natural<critical&&outcome==="critical")throw Error("Indica la CA o l’esito reale del nuovo colpo.");
 return {natural,outcome,original,reroll:newDie,mode,replace};
}
