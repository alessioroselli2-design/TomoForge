const pattern=/^[A-Za-z0-9_-]+\.[0-9a-f]{64}$/;
export function rewardCode(value){
 const raw=String(value??"").trim();
 if(!raw||raw.length>8192)return "";
 let code=raw.replace(/^#/,"");
 if(raw.includes("://")){
  try{const u=new URL(raw);if(!["http:","https:"].includes(u.protocol)||!u.pathname.replace(/\/$/,"").endsWith("/ricompense"))return "";code=u.hash.slice(1);}catch{return "";}
 }
 return code.length<=4096&&pattern.test(code)?code:"";
}
const rewardMode=mode=>["mystery","reveal"].includes(mode)?mode:"receive";
export function rewardLinkMode(value){
 try{const raw=String(value??"").trim();if(!raw.includes("://")||!rewardCode(raw))return "receive";return rewardMode(new URL(raw).searchParams.get("mode"));}catch{return "receive";}
}
export const rewardPath=(token,mode="receive")=>"/ricompense"+(rewardMode(mode)==="receive"?"":"?mode="+mode)+"#"+token;
export const rewardLink=(origin,token,mode="receive")=>origin+rewardPath(token,mode);
export const rewardTypes=["weapon","armor","item"];
export const isSealedMystery=card=>card?.attributes?._tomeforge_mystery?.state==="sealed";
export function rewardCards(cards){return (Array.isArray(cards)?cards:[]).filter(c=>rewardTypes.includes(c?.type)&&!isSealedMystery(c)&&typeof c.id==="string"&&typeof c.name==="string"&&c.name.trim());}
const pendingKey="tomeforge:pending-reward:v1";
export function rememberPendingReward(token,mode="receive"){
 try{const code=rewardCode(token);if(!code)return false;sessionStorage.setItem(pendingKey,JSON.stringify({code,mode:rewardMode(mode),at:Date.now()}));return true;}catch{return false;}
}
export function pendingRewardPath(){
 try{const saved=JSON.parse(sessionStorage.getItem(pendingKey)||"null");if(saved&&Date.now()-saved.at<86400000&&rewardCode(saved.code))return rewardPath(saved.code,rewardMode(saved.mode));sessionStorage.removeItem(pendingKey);}catch{}
 return "/collezione";
}
export function clearPendingReward(token){
 try{const saved=JSON.parse(sessionStorage.getItem(pendingKey)||"null");if(saved?.code===token)sessionStorage.removeItem(pendingKey);}catch{}
}
export function rewardReturnPath(value){
 return /^\/carta\/[A-Za-z0-9_-]+\/scheda$/.test(value||"") || /^\/campagne(?:\?id=[A-Za-z0-9_-]+)?$/.test(value||"") ? value : "/campagne";
}

const mysteryKey=userId=>"tomeforge:mystery-ledger:v1:"+userId;
export function readMysteryLedger(userId){
 try{
  const rows=JSON.parse(localStorage.getItem(mysteryKey(userId))||"[]");
  return Array.isArray(rows)?rows.filter(row=>row&&rewardCode(row.token)===row.token&&rewardCode(row.revealToken)===row.revealToken&&typeof row.title==="string"&&typeof row.sourceName==="string"&&Number.isFinite(row.expires)&&Number.isFinite(row.revealExpires)): [];
 }catch{return [];}
}
export function writeMysteryLedger(userId,rows){
 try{localStorage.setItem(mysteryKey(userId),JSON.stringify(rows));return true;}catch{return false;}
}
