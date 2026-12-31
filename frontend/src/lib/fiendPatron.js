import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {turnState} from "./turnActions";
import {gameVitals,changeVitals} from "./characterPlay";
import {attackLedger} from "./combatActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
const types=["contundente","perforante","tagliente","acido","freddo","fuoco","forza","fulmine","necrotico","veleno","psichico","radioso","tuono"];
export const fiendDamageTypes=types;
export const fiendPatron=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014"&&["l'immondo","l’immondo","fiend"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
function state(a){
 const s=a.patrono_immondo_gioco;
 if(s==null)return {version:1,resistance:null,choiceReady:true,lastBlessing:null,hell:null};
 if(s.version!==1||s.resistance!==null&&!types.includes(s.resistance)||typeof s.choiceReady!=="boolean"||s.lastBlessing!==null&&(!text(s.lastBlessing?.target)||!Number.isInteger(s.lastBlessing?.amount))||s.hell!==null&&(!text(s.hell?.target)||typeof s.hell.fiend!=="boolean"||!Number.isInteger(s.hell.returnRound)||s.hell.returnRound<1||s.hell.returnRound>999999||s.hell.damage!==null&&(!Number.isInteger(s.hell.damage)||s.hell.damage<0||s.hell.damage>100)))throw Error("Registro Patrono Immondo non riconosciuto.");
 return s;
}
export function darkBlessing(a,{target,reducedHostile,replace=true}={},refs=[],dynamic){
 const c=fiendPatron(a,refs),cha=Number(dynamic?.status==="ready"?dynamic.scores?.car??a.car:a.car);
 if(!c||!text(target)||reducedHostile!==true||typeof replace!=="boolean"||!Number.isInteger(cha)||cha<1||cha>30||activePolymorph(a))throw Error("Indica una creatura ostile realmente ridotta a 0 PF dal tuo personaggio.");
 const s=state(a),amount=Math.max(1,c.level+Math.floor((cha-10)/2)),existing=gameVitals(a).temporary;
 return {...(replace?changeVitals(a,"temporary",amount,{sourceRefs:refs}):{}),patrono_immondo_gioco:{...s,lastBlessing:{target:target.trim(),amount,replace,existing}}};
}
export function fiendResilience(a,refs=[]){return fiendPatron(a,refs)?.level>=10&&!activePolymorph(a)?state(a).resistance:null;}
export function chooseFiendResilience(a,type,refs=[]){
 const s=state(a);if(fiendPatron(a,refs)?.level<10||!fiendPatron(a,refs)||!s.choiceReady||!types.includes(type))throw Error("Resilienza Immonda: scegli il tipo al termine di un riposo breve o lungo.");
 return {patrono_immondo_gioco:{...s,resistance:type,choiceReady:false}};
}
export function fiendResists(a,type,origin,refs=[]){
 if(!["other","mundane","magical","silvered"].includes(origin))throw Error("Origine del danno non riconosciuta.");
 return norm(type)===fiendResilience(a,refs)&&!["magical","silvered"].includes(origin);
}
export function fiendPanelState(a,refs=[]){
 const c=fiendPatron(a,refs);if(!c)return null;
 const s=state(a),feature=c.level>=14?classFeatures(a,refs).find(f=>f.id==="hurl-hell"):null;
 const choices=attackLedger(a).map((r,i)=>({r,id:"weapon:"+i,label:r.weapon})).filter(({r})=>r.targetCreature!==false&&r.outcome!=="miss"&&!r.foregone);
 const spell=turnState(a).lastSpellDamage;
 if(spell&&["hit","critical"].includes(spell.outcome))choices.push({id:"spell",label:spell.name});
 return {...s,level:c.level,pool:feature?featurePool(a,feature):null,feature,hitChoices:choices,returnReady:s.hell?.damage===null&&turnState(a).round>=s.hell?.returnRound};
}
export function hurlThroughHell(a,{target,fiend,hit}={},refs=[]){
 const info=fiendPanelState(a,refs),round=turnState(a).round;
 if(!info?.pool?.available||info.hell?.damage===null||classIncapacitated(a)||activePolymorph(a)||!text(target)||typeof fiend!=="boolean"||!info.hitChoices.some(r=>r.id===hit)||round+2>999999)throw Error("Serve un colpo realmente riuscito e un uso di Scagliare all’Inferno disponibile.");
 return {...adjustClassPool(a,info.feature,1),patrono_immondo_gioco:{...state(a),hell:{target:target.trim(),fiend,returnRound:round+2,damage:null}}};
}
export function returnFromHell(a,total,refs=[]){
 const s=state(a),h=s.hell,n=Number(total);
 if(!fiendPatron(a,refs)||!h||h.damage!==null||turnState(a).round<h.returnRound||(!h.fiend&&(String(total??"").trim()===""||!Number.isInteger(n)||n<10||n>100)))throw Error("Alla fine del prossimo turno, registra la somma effettiva dei 10d10 psichici (nessun danno se immondo).");
 return {patrono_immondo_gioco:{...s,hell:{...h,damage:h.fiend?0:n}}};
}
export function restFiend(a,rest){
 if(!fiendPatron(a)||a.patrono_immondo_gioco==null)return {};
 const s=state(a);
 // Any rest outlasts the brief removal; the return remains available for factual recording.
 return {patrono_immondo_gioco:{...s,choiceReady:true,hell:s.hell?.damage===null?{...s.hell,returnRound:turnState(a).round}:s.hell}};
}
