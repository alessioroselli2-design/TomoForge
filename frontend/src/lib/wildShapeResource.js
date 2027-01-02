import {normalizeRuleName} from "./transformationState";
const names=["forma selvatica","wild shape","forma siderale","starry form"];
export function isWildShapeResource(name){
 const parts=normalizeRuleName(name).split(/\s*(?:\/|\+|&|\be\b|\band\b)\s*/);
 return parts.length>0&&parts.every(n=>names.includes(n));
}
const count=value=>/^\d+$/.test(String(value??"").trim())&&Number(value)<=99?Number(value):null;
export function reconcileWildShape(attrs){
 const list=attrs.risorse_gioco??[];
 if(!Array.isArray(list))throw Error("Contatori non riconosciuti: verifica le risorse della scheda.");
 const matches=list.map((r,index)=>({r,index})).filter(({r})=>isWildShapeResource(r?.nome));
 if(!matches.length)return {list,index:-1,merged:false};
 const first=matches[0],total=count(first.r.totale),recovery=first.r.recupero;
 if(!total||matches.some(({r})=>count(r.totale)!==total||count(r.usati??0)===null||count(r.usati??0)>total||r.recupero!==recovery))throw Error("Contatori Forma Selvatica incompatibili: verifica utilizzi e recupero nelle risorse manuali.");
 const used=Math.min(total,matches.reduce((n,{r})=>n+count(r.usati??0),0));
 const merged=matches.length>1;
 const ids=new Set(matches.map(m=>m.index));
 const normalized=merged?list.flatMap((r,i)=>i===first.index?[{...r,nome:"Forma Selvatica / Forma Siderale",usati:used}]:ids.has(i)?[]:[r]):list;
 return {list:normalized,index:first.index,merged,total,used};
}
