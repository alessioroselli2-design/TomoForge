import {rewardCode,isSealedMystery} from "./rewardLinks";

// Local mailbox for the owner's own characters. The signed server tokens
// still validate every actual claim/revelation. This is not a shared campaign.
const key=owner=>"tomeforge:direct-rewards:v1:"+encodeURIComponent(owner);
const eventName="tomeforge:direct-rewards";
const validId=value=>typeof value==="string"&&/^[A-Za-z0-9_-]{1,160}$/.test(value);
const validName=value=>typeof value==="string"&&value.trim().length>0&&value.length<=300;
export const directCharacterCards=cards=>(Array.isArray(cards)?cards:[]).filter(c=>c?.type==="character"&&validId(c.id)&&validName(c.name));
const states=["pending","sealed","ready","received"];
const validCard=c=>c&&validId(c.id)&&validName(c.name);
const validRow=r=>r&&Boolean(r.token)&&rewardCode(r.token)===r.token&&validId(r.characterId)&&validName(r.characterName)&&validName(r.title)&&typeof r.hint==="string"&&r.hint.length<=360&&typeof r.mystery==="boolean"&&Number.isFinite(r.expires)&&states.includes(r.state)&&Array.isArray(r.cards)&&r.cards.length<=5&&r.cards.every(validCard)&&Array.isArray(r.names)&&r.names.length>0&&r.names.length<=5&&r.names.every(validName)&&(!r.mystery||Boolean(r.revealToken)&&rewardCode(r.revealToken)===r.revealToken&&Number.isFinite(r.revealExpires)&&validName(r.sourceName));
export function readDirectRewards(owner,storage=localStorage){
 if(!owner)return [];
 const rows=JSON.parse(storage.getItem(key(owner))||"[]");
 if(!Array.isArray(rows)||!rows.every(validRow)||new Set(rows.map(r=>r.token)).size!==rows.length)throw Error("Registro locale delle ricompense non leggibile. Nessun dato è stato sovrascritto.");
 return rows;
}
function write(owner,rows,storage){
 if(!owner||!rows.every(validRow))throw Error("Ricompensa non valida.");
 storage.setItem(key(owner),JSON.stringify(rows));
 window.dispatchEvent(new Event(eventName));
 return rows;
}
export function addDirectReward(owner,row,storage=localStorage){
 const rows=readDirectRewards(owner,storage);
 if(rows.some(r=>r.token===row.token))return rows;
 return write(owner,[row,...rows],storage);
}
function change(owner,token,transition,storage){
 const rows=readDirectRewards(owner,storage),row=rows.find(r=>r.token===token);
 if(!row)throw Error("Ricompensa non più disponibile in questo browser.");
 const next=transition(row);
 return next===row?rows:write(owner,rows.map(r=>r.token===token?next:r),storage);
}
export function authorizeDirectReveal(owner,token,storage=localStorage){
 return change(owner,token,row=>{
  if(row.state==="ready"||row.state==="received")return row;
  if(!row.mystery||row.state!=="sealed"||Date.now()/1000>=row.revealExpires)throw Error("Il mistero non è ancora ritirato oppure la rivelazione è scaduta.");
  return {...row,state:"ready"};
 },storage);
}
export function completeDirectReward(owner,token,phase,data,storage=localStorage){
 return change(owner,token,row=>{
  if(row.state==="received"||phase==="claim"&&row.state!=="pending")return row;
  if(phase==="reveal"&&row.state!=="ready")throw Error("Rivelazione non autorizzata.");
  const cards=Array.isArray(data?.cards)?data.cards:data?.card?[data.card]:[];
  if(cards.length!==(row.mystery?1:row.names.length)||!cards.every(validCard)||new Set(cards.map(c=>c.id)).size!==cards.length)throw Error("Ricezione non confermata: riprova.");
  if(phase==="reveal"&&(row.cards[0]?.id!==cards[0].id||isSealedMystery(cards[0])))throw Error("Rivelazione non confermata: riprova.");
  const sealed=row.mystery&&isSealedMystery(cards[0]);
  return {...row,state:sealed?"sealed":"received",cards:cards.map(({id,name})=>({id,name}))};
 },storage);
}
export function subscribeDirectRewards(owner,callback){
 const refresh=e=>{if(e.type===eventName||e.key===key(owner)||e.key===null)callback();};
 window.addEventListener(eventName,refresh);
 window.addEventListener("storage",refresh);
 return ()=>{window.removeEventListener(eventName,refresh);window.removeEventListener("storage",refresh);};
}
