import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset,turnState} from "./turnActions";
const table={"martello vivente":"crusher","crusher":"crusher","stile penetrante":"piercer","piercer":"piercer","bisturi da battaglia":"slasher","slasher":"slasher"};
const list=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[];
export const damageTalentKey=name=>table[norm(name)]??null;
export const damageTalent=(a,key)=>gameRuleset(a)==="2014"&&list(a).some(t=>damageTalentKey(typeof t==="string"?t:t?.nome??t?.name)===key);
export const damageTalentType=(a,type)=>({contundente:"crusher",perforante:"piercer",tagliente:"slasher"})[norm(type)]&&damageTalent(a,({contundente:"crusher",perforante:"piercer",tagliente:"slasher"})[norm(type)])?({contundente:"crusher",perforante:"piercer",tagliente:"slasher"})[norm(type)]:null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const size=["tiny","small","medium","large","huge","gargantuan"];
const sz=v=>size.indexOf(({minuscola:"tiny",minuscolo:"tiny",piccola:"small",piccolo:"small",media:"medium",medio:"medium",grande:"large",enorme:"huge",mastodontica:"gargantuan",mastodontico:"gargantuan"})[norm(v)]??norm(v));
export const piercerCriticalDie=(a,damageType,critical)=>Boolean(critical&&damageTalentType(a,damageType)==="piercer");
export function crusherAdvantage(a,target){
 return text(target)&&damageTalent(a,"crusher")&&(turnState(a).damageTalentCritical??[]).some(r=>r.key==="crusher"&&norm(r.target)===norm(target));
}
export function damageTalentCritical(a,row,target,refs=[]){
 const key=damageTalentType(a,row.weaponDamageType);
 if(!key||key==="piercer"||row.outcome!=="critical"||row.targetCreature===false)return null;
 if(!text(target))throw Error("Per il critico del talento di danno indica la creatura effettivamente colpita.");
 return {key,target:target.trim(),effect:key==="crusher"?"advantage":"disadvantage",untilRound:turnState(a).round+1};
}
const outside=r=>r.channel==="reaction"&&r.reactionOutside===true?"outside":"own";
export function damageTalentHits(a,key){
 const rows=turnState(a).attacks??[],used=turnState(a).damageTalentUses??[];
 return rows.flatMap((r,index)=>r.outcome!=="miss"&&r.targetCreature!==false&&damageTalentType(a,r.weaponDamageType)===key&&!used.some(x=>x.key===key&&x.turn===outside(r))?[{...r,index}]:[]);
}
function eligible(a,key,index){
 const r=damageTalentHits(a,key).find(x=>x.index===int(index,0,99));
 if(!r)throw Error("Il talento richiede un colpo reale del tipo di danno appropriato e non ancora utilizzato in questo turno.");
 return r;
}
export function applyDamageTalent(a,{key,index,target,targetSize,ownSize,distance,unoccupied}={}){
 if(!["crusher","slasher"].includes(key))throw Error("Talento di danno non disponibile.");
 const row=eligible(a,key,index);
 if(!text(target)||row.damageTalentTarget&&norm(row.damageTalentTarget)!==norm(target))throw Error("Indica la creatura realmente colpita.");
 let result={target:target.trim(),key,untilRound:turnState(a).round+1};
 if(key==="crusher"){
  const own=sz(a.taglia??ownSize),other=sz(targetSize);
  if(own<0||other<0||other>own+1||String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>1.5||unoccupied!==true)throw Error("Martello Vivente: spostamento in spazio libero fino a 1,5 m, creatura al massimo una taglia più grande.");
  result={...result,move:Number(distance)};
 }else result={...result,speedPenalty:3};
 const turn=turnState(a),uses=[...(turn.damageTalentUses??[]),{key,turn:outside(row),index:row.index}];
 return {turno_gioco:{...turn,damageTalentUses:uses,lastDamageTalent:result,attacks:turn.attacks.map((r,i)=>i===row.index?{...r,damageTalentEffect:result}:r)}};
}
export function applyPiercerReroll(a,{index,dieIndex,original,replacement,sides}={}){
 const row=eligible(a,"piercer",index),turn=turnState(a),saved=row.weaponDamageRolls,d=int(dieIndex,0,99),s=int(saved?.die??sides,2,100),old=int(saved?.values?.[d]??original,1,s??0),next=int(replacement,1,s??0);
 if(s===null||old===null||next===null||saved&&(d===null||d>=saved.values.length)||!saved&&original===undefined)throw Error("Stile Penetrante: indica il dado di danno effettivo da ritirare e il nuovo risultato (obbligatorio).");
 const diff=next-old,result={key:"piercer",old,new:next,die:s,difference:diff},uses=[...(turn.damageTalentUses??[]),{key:"piercer",turn:outside(row),index:row.index}];
 const changed={...row,damageTalentEffect:result,...(saved?{weaponDamageRolls:{...saved,values:saved.values.map((v,i)=>i===d?next:v)},resolvedWeaponDamage:Math.max(0,saved.values.reduce((n,v,i)=>n+(i===d?next:v),saved.modifier+(saved.flat??0)))}:{})};
 return {turno_gioco:{...turn,damageTalentUses:uses,lastDamageTalent:result,attacks:turn.attacks.map((r,i)=>i===row.index?changed:r)}};
}
