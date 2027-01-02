import {effectiveAbilityScore} from "./effectiveAbility";
import {clearVigorIfHigher} from "./vigorTempHp";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
const modes=["desert","sea","tundra"];
export const stormBarbarian=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014"&&["cammino dell'araldo della tempesta","cammino dell’araldo della tempesta","path of the storm herald"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const raging=a=>Boolean(a.privilegi_classe_gioco?.active?.rage&&!activePolymorph(a));
export function stormState(a){
 const s=a.tempesta_barbaro_gioco;if(s==null)return {version:1,choice:null,choiceLevel:null,initial:null,lastAura:null,lastReaction:null};
 if(s.version!==1||s.choice!==null&&(!modes.includes(s.choice)||int(s.choiceLevel,3,20)===null)||s.initial!==null&&int(s.initial,1,999999)===null)throw Error("Registro Araldo della Tempesta non riconosciuto.");
 return s;
}
export function stormChoice(a,refs=[]){const c=stormBarbarian(a,refs),s=stormState(a);return c&&s.choiceLevel<=c.level?s.choice:null;}
export function stormChoiceAvailable(a,refs=[]){const c=stormBarbarian(a,refs),s=stormState(a);return Boolean(c&&!raging(a)&&(!s.choice||c.level>s.choiceLevel));}
export function chooseStorm(a,choice,refs=[]){
 const c=stormBarbarian(a,refs),s=stormState(a);
 if(!stormChoiceAvailable(a,refs)||!modes.includes(choice)||!c)throw Error("Scegli l’ambiente al 3° livello o quando guadagni un livello da barbaro, fuori dall’Ira.");
 return {tempesta_barbaro_gioco:{...s,choice,choiceLevel:c.level,initial:null}};
}
export function stormRageBlock(a,refs=[]){return stormBarbarian(a,refs)&&!stormChoice(a,refs)?"Scegli prima l’ambiente nel pannello Araldo della Tempesta.":"";}
export function stormRageStart(a,refs=[]){
 if(!stormBarbarian(a,refs))return {};
 if(!stormChoice(a,refs))throw Error(stormRageBlock(a,refs));
 return {tempesta_barbaro_gioco:{...stormState(a),initial:turnState(a).round,lastAura:null,lastReaction:null}};
}
export function stormDC(a,refs=[],dynamic){const con=effectiveAbilityScore(a,"cos",dynamic),level=int(a.livello,1,20);return stormBarbarian(a,refs)&&con!==null&&level!==null?8+2+Math.floor((level-1)/4)+Math.floor((con-10)/2):null;}
export function stormAuraPlan(a,refs=[],dynamic){
 const c=stormBarbarian(a,refs),choice=stormChoice(a,refs);if(!c||!choice)return null;
 const n=c.level>=20?6:c.level>=15?5:c.level>=10?4:c.level>=5?3:2;
 return {choice,amount:n,dice:c.level>=20?4:c.level>=15?3:c.level>=10?2:1,dc:stormDC(a,refs,dynamic),initial:stormState(a).initial===turnState(a).round};
}
export function stormAura(a,{targets,completeArea,dice=[],freezeTarget="",freezeDistance="",freezeSave=""}={},refs=[],dynamic){
 const c=stormBarbarian(a,refs),p=stormAuraPlan(a,refs,dynamic),s=stormState(a),round=turnState(a).round;
 if(!p||!raging(a)||classIncapacitated(a)||(!p.initial&&actionBlock(a,"bonus"))||p.dc===null||!Array.isArray(targets)||targets.length>50||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.some(r=>!text(r.name)||!meters(r.distance,3)||r.other!==true&&p.choice!=="tundra")||p.choice==="desert"&&completeArea!==true||p.choice==="sea"&&targets.length>1||p.choice==="sea"&&targets.some(r=>r.visible!==true||int(r.save,-30,99)===null))throw Error("Aura Tempestosa: Ira attiva, creature effettive entro 3 m, azione bonus dopo l’iniziale; Deserto tutte le altre creature, Mare una visibile con TS Destrezza, Tundra creature scelte.");
 if(p.choice==="sea"&&targets.length&&(!Array.isArray(dice)||dice.length!==p.dice||dice.some(n=>int(n,1,6)===null)))throw Error("Registra "+p.dice+"d6 reali di fulmine.");
 if(p.choice!=="sea"&&dice.length)throw Error("Dadi non previsti per questo ambiente.");
 const sum=dice.reduce((x,v)=>x+Number(v),0),results=targets.map(r=>({target:r.name.trim(),...(p.choice==="desert"?{damage:p.amount,type:"fuoco"}:p.choice==="sea"?{damage:Number(r.save)>=p.dc?Math.floor(sum/2):sum,type:"fulmine",save:Number(r.save),dc:p.dc}:{temporary:p.amount})}));
 let freeze=null;
 if(freezeTarget||freezeSave!==""){
  const n=int(freezeSave,-30,99);
  if(c.level<14||p.choice!=="tundra"||!text(freezeTarget)||!meters(freezeDistance,3)||n===null)throw Error("Tempesta Furibonda Tundra: creatura effettiva nell’aura, TS Forza.");
  freeze={target:freezeTarget.trim(),save:n,dc:p.dc,speedZero:n<p.dc,untilRound:round+1};
 }
 const self=targets.find(r=>r.other===false);
 return {...(p.initial?{}:consumeTurnAction(a,"bonus")),...(p.choice==="tundra"&&self?{pf_temporanei:String(Math.max(p.amount,Number(a.pf_temporanei)||0)),...clearVigorIfHigher(a,p.amount)}:{}),tempesta_barbaro_gioco:{...s,initial:null,lastAura:{round,choice:p.choice,results,freeze}}};
}
export function stormSoul(a,refs=[]){const c=stormBarbarian(a,refs),choice=stormChoice(a,refs);if(c?.level<6||!choice)return null;return {choice,resistance:{desert:"fuoco",sea:"fulmine",tundra:"freddo"}[choice],swim:choice==="sea"?9:null,underwater:choice==="sea",extreme:choice==="desert"?"caldo":choice==="tundra"?"freddo":null};}
export function stormSoulAction(a,{target,distance,eligible}={},refs=[]){
 const s=stormState(a),soul=stormSoul(a,refs);if(!soul||!["desert","tundra"].includes(soul.choice)||classIncapacitated(a)||actionBlock(a,"action")||!text(target)||!meters(distance,1.5)||eligible!==true)throw Error("Anima Tempestosa: azione, oggetto infiammabile non indossato/trasportato o cubo d’acqua di 1,5 m libero, toccato.");
 return {...consumeTurnAction(a,"action"),tempesta_barbaro_gioco:{...s,lastSoul:{target:target.trim(),effect:soul.choice==="desert"?"ignition":"freeze",rounds:soul.choice==="tundra"?10:null}}};
}
export function shieldingStorm(a,{target,distance,chosen,damage,type}={},refs=[]){
 const c=stormBarbarian(a,refs),soul=stormSoul(a,refs),n=int(damage,0,9999);
 if(c?.level<10||!soul||!raging(a)||!text(target)||!meters(distance,3)||chosen!==true||n===null||norm(type)!==soul.resistance)throw Error("Tempesta Protettrice: creatura scelta nell’aura, danno dello stesso tipo di resistenza.");
 return {target:target.trim(),damage:Math.floor(n/2),resisted:n-Math.floor(n/2)};
}
export function ragingStorm(a,{target,distance,save,hitByTarget,hitTarget}={},refs=[],dynamic){
 const c=stormBarbarian(a,refs),p=stormAuraPlan(a,refs,dynamic),s=stormState(a),n=int(save,-30,99);
 if(c?.level<14||!p||p.dc===null||!raging(a)||classIncapacitated(a)||actionBlock(a,"reaction")||!text(target)||!meters(distance,3)||n===null||p.choice==="desert"&&hitByTarget!==true||p.choice==="sea"&&hitTarget!==true||!["desert","sea"].includes(p.choice))throw Error("Tempesta Furibonda: reazione durante Ira al colpo effettivo nella tua aura; TS Destrezza (Deserto) o Forza (Mare).");
 return {...consumeTurnAction(a,"reaction"),tempesta_barbaro_gioco:{...s,lastReaction:{target:target.trim(),save:n,dc:p.dc,...(p.choice==="desert"?{damage:n<p.dc?Math.floor(c.level/2):0,type:"fuoco"}:{prone:n<p.dc})}}};
}
export function elapseStorm(a,rounds){
 if(a.tempesta_barbaro_gioco==null)return {};const s=stormState(a);return {tempesta_barbaro_gioco:{...s,initial:rounds>0?null:s.initial,lastSoul:s.lastSoul?.rounds!=null?(s.lastSoul.rounds>rounds?{...s.lastSoul,rounds:s.lastSoul.rounds-rounds}:null):s.lastSoul??null}};
}
