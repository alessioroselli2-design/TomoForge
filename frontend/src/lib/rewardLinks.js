const pattern=/^[A-Za-z0-9_-]+\.[0-9a-f]{64}$/;
export function rewardCode(value){
 const raw=String(value??"").trim();
 if(!raw||raw.length>4096)return "";
 let code=raw.replace(/^#/,"");
 if(raw.includes("://")){
  try{const u=new URL(raw);if(!["http:","https:"].includes(u.protocol)||!u.pathname.replace(/\/$/,"").endsWith("/ricompense"))return "";code=u.hash.slice(1);}catch{return "";}
 }
 return code.length<=2048&&pattern.test(code)?code:"";
}
export const rewardLink=(origin,token)=>origin+"/ricompense#"+token;
export const rewardTypes=["weapon","armor","item"];
export function rewardCards(cards){return (Array.isArray(cards)?cards:[]).filter(c=>rewardTypes.includes(c?.type)&&typeof c.id==="string"&&typeof c.name==="string"&&c.name.trim());}
