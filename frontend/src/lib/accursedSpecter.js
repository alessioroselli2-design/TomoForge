import {hexblade} from "./hexblade";
import {normalizeRuleName as norm} from "./transformationState";
import {classIncapacitated} from "./classFeatures";
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const physical=["contundente","perforante","tagliente"],resistant=["acido","freddo","fulmine","fuoco","tuono"],immune=["necrotico","veleno"];
export const specterDamageTypes=[...physical,...resistant,...immune,"forza","psichico","radioso"];
export function specterState(a){
 const s=a.spettro_maledetto_gioco;
 if(s==null)return {version:1,used:false,active:null};
 const r=s.active;
 if(s.version!==1||typeof s.used!=="boolean"||r!==null&&(!s.used||!r||!text(r.name)||!Number.isInteger(r.hp)||int(r.hp,1,22)===null||!Number.isInteger(r.temp)||int(r.temp,0,10)===null||!Number.isInteger(r.initiative)||int(r.initiative,3,22)===null||!Number.isInteger(r.attackBonus)||int(r.attackBonus,4,14)===null||!Number.isInteger(r.turn)||int(r.turn,1,999999)===null||r.lastAttack!==null&&(!r.lastAttack||r.lastAttack.turn!==r.turn||!text(r.lastAttack.target))))throw Error("Registro Spettro Maledetto non riconosciuto.");
 return s;
}
export function specterSummon(a,{name,killedHumanoid,initiative}={},refs=[],dynamic){
 const c=hexblade(a,refs),s=specterState(a),die=int(initiative,1,20),cha=Number(dynamic?.status==="ready"?dynamic.scores?.car??a.car:a.car);
 if(!c||c.level<6||s.used||classIncapacitated(a)||!text(name)||killedHumanoid!==true||die===null||!Number.isInteger(cha)||cha<1||cha>30)throw Error("Serve un umanoide effettivamente ucciso dal Warlock e il d20 d’iniziativa dello spettro tirato dal Master.");
 // Owner's verified 2014 Monster Manual p. 280: Spettro. Its own
 // initiative and HP never use the character's turn/HP pools.
 return {spettro_maledetto_gioco:{version:1,used:true,active:{name:name.trim(),hp:22,temp:Math.floor(c.level/2),initiative:die+2,attackBonus:4+Math.max(0,Math.floor((cha-10)/2)),turn:1,lastAttack:null}}};
}
export function specterDamage(a,{amount,type,nonmagicalAttack=false}={}){
 const s=specterState(a),r=s.active,n=int(amount,0,9999),t=norm(type);
 if(!r||n===null||!specterDamageTypes.includes(t)||typeof nonmagicalAttack!=="boolean")throw Error("Registra i danni effettivi allo spettro e il tipo.");
 const damage=immune.includes(t)?0:resistant.includes(t)||nonmagicalAttack&&physical.includes(t)?Math.floor(n/2):n,absorbed=Math.min(damage,r.temp),hp=Math.max(0,r.hp-(damage-absorbed));
 return {spettro_maledetto_gioco:{...s,active:hp?{...r,hp,temp:r.temp-absorbed}:null}};
}
export function specterAttack(a,input={}){
 const s=specterState(a),r=s.active,dist=Number(input.distance),roll=int(input.roll,1,20),second=int(input.second,1,20),ac=int(input.ac,1,99);
 if(!r||r.lastAttack||!text(input.target)||String(input.distance??"").trim()===""||!Number.isFinite(dist)||dist<0||dist>1.5||roll===null||typeof input.sunlight!=="boolean"||!["normal","advantage","disadvantage"].includes(input.externalMode)||ac===null&&String(input.ac??"").trim()!=="")throw Error("Serve il bersaglio entro 1,5 m e i d20 reali dello spettro.");
 const dis=input.sunlight||input.externalMode==="disadvantage",adv=input.externalMode==="advantage",mode=dis&&adv?"normal":dis?"disadvantage":adv?"advantage":"normal";
 if(mode!=="normal"&&second===null)throw Error("Registra il secondo d20 effettivo.");
 const natural=mode==="advantage"?Math.max(roll,second):mode==="disadvantage"?Math.min(roll,second):roll,total=natural+r.attackBonus,outcome=natural===1?"miss":natural===20?"critical":ac!==null?total>=ac?"hit":"miss":input.outcome;
 if(!["hit","miss","critical"].includes(outcome)||outcome==="critical"&&natural!==20)throw Error("Registra il vero esito del colpo.");
 const dice=outcome==="miss"?0:outcome==="critical"?6:3,damage=int(input.damageRoll,dice,dice*6);
 if(dice&&damage===null)throw Error("Registra la somma effettiva dei "+dice+"d6 necrotici.");
 const dealt=dice?int(input.damageDealt,0,damage*2):0;
 if(dice&&(dealt===null||!["success","failure","immune"].includes(input.save)))throw Error("Registra i danni effettivi dopo le difese e l’esito del TS Costituzione CD 10.");
 const attack={turn:r.turn,target:input.target.trim(),natural,total,outcome,damage:damage??0,dealt,save:dice?input.save:null,maxHpReduction:dice&&input.save==="failure"?dealt:0};
 return {spettro_maledetto_gioco:{...s,active:{...r,lastAttack:attack}}};
}
export function nextSpecterTurn(a){const s=specterState(a),r=s.active;if(!r||r.turn>=999999)throw Error("Spettro non disponibile.");return {spettro_maledetto_gioco:{...s,active:{...r,turn:r.turn+1,lastAttack:null}}};}
export function specterRest(a,rest){return rest==="lungo"&&a.spettro_maledetto_gioco?{spettro_maledetto_gioco:{version:1,used:false,active:null}}:{};}
