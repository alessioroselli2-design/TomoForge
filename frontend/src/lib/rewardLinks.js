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
export const rewardLink=(origin,token)=>origin+"/ricompense#"+token;
export const rewardTypes=["weapon","armor","item"];
export function rewardCards(cards){return (Array.isArray(cards)?cards:[]).filter(c=>rewardTypes.includes(c?.type)&&typeof c.id==="string"&&typeof c.name==="string"&&c.name.trim());}
const pendingKey="tomeforge:pending-reward:v1";
export function rememberPendingReward(token){
 try{const code=rewardCode(token);if(!code)return false;sessionStorage.setItem(pendingKey,JSON.stringify({code,at:Date.now()}));return true;}catch{return false;}
}
export function pendingRewardPath(){
 try{const saved=JSON.parse(sessionStorage.getItem(pendingKey)||"null");if(saved&&Date.now()-saved.at<86400000&&rewardCode(saved.code))return "/ricompense#"+saved.code;sessionStorage.removeItem(pendingKey);}catch{}
 return "/collezione";
}
export function clearPendingReward(token){
 try{if(pendingRewardPath()==="/ricompense#"+token)sessionStorage.removeItem(pendingKey);}catch{}
}
export function rewardReturnPath(value){
 return /^\/carta\/[A-Za-z0-9_-]+\/scheda$/.test(value||"") || /^\/campagne(?:\?id=[A-Za-z0-9_-]+)?$/.test(value||"") ? value : "/campagne";
}
