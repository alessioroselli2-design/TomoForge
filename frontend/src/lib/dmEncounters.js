// Account-scoped local encounters. Never modify collection cards or rules.
export const MAX_ENCOUNTERS=20, MAX_COMBATANTS=40;
export const dmKey=owner=>"tf-dm-encounters-v1:"+encodeURIComponent(owner);
export const CONDITIONS=["Accecato","Affascinato","Afferrato","Assordato","Avvelenato","Incapacitato","Incosciente","Intralciato","Invisibile","Paralizzato","Pietrificato","Privo di sensi","Prono","Spaventato","Stordito","Indebolimento"];
const clean=(v,max=80)=>String(v??"").trim().slice(0,max);
export function integer(value,min=0,max=9999){
 const raw=String(value??"").trim();
 if(!/^[+-]?\d+$/.test(raw))return null;
 const n=Number(raw);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;
}
export function leadingStat(value,min=0,max=9999){
 const m=String(value??"").trim().match(/^(\d+)(?:\s|$|\()/);
 return m?integer(m[1],min,max):null;
}
export function createEncounter(id,name){
 const title=clean(name);if(!title)throw Error("Inserisci il nome dell’incontro");
 return {id,name:title,round:0,turnId:null,combatants:[]};
}
export function newCombatant(id,source={},side="mostro",suffix=""){
 const a=source.attributes||{};
 const name=clean((source.name||"")+suffix);
 if(!name)throw Error("Inserisci un nome");
 const max=leadingStat(a.punti_ferita??a.pf,1);
 return {id,name,side,initiative:null,maxHp:max,hp:max,temp:0,ac:leadingStat(a.classe_armatura??a.ca,0,99),conditions:[],notes:"",sourceId:source.reference_id||source.id||null};
}
export function orderCombatants(encounter){
 return [...encounter.combatants].sort((a,b)=>(b.initiative??-Infinity)-(a.initiative??-Infinity)||0);
}
export function addCombatants(encounter,rows){
 if(encounter.combatants.length+rows.length>MAX_COMBATANTS)throw Error("Massimo 40 partecipanti per incontro");
 if(new Set([...encounter.combatants,...rows].map(c=>c.id)).size!==encounter.combatants.length+rows.length)throw Error("Identificativo duplicato");
 return {...encounter,combatants:[...encounter.combatants,...rows]};
}
export function updateCombatant(encounter,id,patch){
 return {...encounter,combatants:encounter.combatants.map(c=>c.id===id?{...c,...patch}:c)};
}
export function setMaxHp(encounter,id,value){
 const max=integer(value,1);if(max===null)throw Error("Inserisci PF massimi validi");
 const row=encounter.combatants.find(c=>c.id===id);
 if(!row)return encounter;
 return updateCombatant(encounter,id,{maxHp:max,hp:row.hp===null?max:Math.min(row.hp,max)});
}
export function changeHp(encounter,id,kind,amount){
 const n=integer(amount);if(n===null)throw Error("Inserisci una quantità intera valida");
 const row=encounter.combatants.find(c=>c.id===id);
 if(!row)return encounter;
 if(kind==="temp")return updateCombatant(encounter,id,{temp:n});
 if(row.maxHp===null||row.hp===null)throw Error("Imposta prima i PF massimi");
 if(kind==="damage"){
  const absorbed=Math.min(n,row.temp);
  return updateCombatant(encounter,id,{hp:Math.max(0,row.hp-n+absorbed),temp:row.temp-absorbed});
 }
 if(kind==="heal")return updateCombatant(encounter,id,{hp:Math.min(row.maxHp,row.hp+n)});
 if(kind==="set")return updateCombatant(encounter,id,{hp:Math.min(row.maxHp,n)});
 throw Error("Operazione non valida");
}
export function toggleCondition(encounter,id,condition){
 if(!CONDITIONS.includes(condition))return encounter;
 const row=encounter.combatants.find(c=>c.id===id);
 if(!row)return encounter;
 return updateCombatant(encounter,id,{conditions:row.conditions.includes(condition)?row.conditions.filter(x=>x!==condition):[...row.conditions,condition]});
}
export function startCombat(encounter){
 if(!encounter.combatants.length||encounter.combatants.some(c=>c.initiative===null))throw Error("Imposta l’iniziativa di tutti i partecipanti");
 return {...encounter,round:1,turnId:orderCombatants(encounter)[0].id};
}
export function advanceTurn(encounter){
 if(!encounter.round)return startCombat(encounter);
 const sorted=orderCombatants(encounter);
 if(!sorted.length)return {...encounter,round:0,turnId:null};
 if(sorted.some(c=>c.initiative===null))throw Error("Imposta l’iniziativa dei nuovi partecipanti");
 const index=sorted.findIndex(c=>c.id===encounter.turnId);
 const next=(index+1)%sorted.length;
 return {...encounter,round:encounter.round+(index>=0&&next===0?1:0),turnId:sorted[next].id};
}
export function removeCombatant(encounter,id){
 const order=orderCombatants(encounter),index=order.findIndex(c=>c.id===id);
 const remaining=encounter.combatants.filter(c=>c.id!==id);
 if(!remaining.length)return {...encounter,combatants:[],round:0,turnId:null};
 if(encounter.turnId!==id)return {...encounter,combatants:remaining};
 return {...encounter,combatants:remaining,turnId:order[(index+1)%order.length].id,round:encounter.round+(index===order.length-1?1:0)};
}
export function readEncounters(owner,storage){
 if(!owner)return [];
 const value=JSON.parse(storage.getItem(dmKey(owner))||"[]");
 if(!Array.isArray(value)||value.some(e=>!e||typeof e.id!=="string"||typeof e.name!=="string"||!Array.isArray(e.combatants)||e.combatants.some(c=>!c||typeof c.id!=="string"||!Array.isArray(c.conditions))))throw Error("Archivio incontri non valido");
 return value;
}
export function writeEncounters(owner,storage,encounters){
 if(!owner)throw Error("Accedi prima di salvare");
 if(encounters.length>MAX_ENCOUNTERS)throw Error("Massimo 20 incontri salvati");
 storage.setItem(dmKey(owner),JSON.stringify(encounters));
 return encounters;
}
