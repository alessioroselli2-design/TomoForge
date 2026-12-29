import {gameClassContexts,classFeatures} from "./classFeatures";
import {passiveClassRules} from "./advancedClassRules";
import {channelOptions} from "./domainChannelRules";
import {normalizeRuleName as norm} from "./transformationState";
import {catalogClass} from "./classPlayCatalog";
const clean=v=>norm(v).replace(/[’']/g," ");
export function classRuleCoverage(attrs,catalog,refs=[]){
 const contexts=gameClassContexts(attrs,refs),features=classFeatures(attrs,refs),passives=passiveClassRules(attrs,refs),channel=channelOptions(attrs,catalog,refs);
 return contexts.map(c=>{
  const main=catalogClass(catalog,c);
  const sub=(catalog?.subclasses||[]).find(r=>r.source?.edition===c.edition&&norm(r.parent)===norm(c.name)&&norm(r.name)===c.sub);
  const entries=[...(main?.progression||[]).map(r=>({...r,origin:c.name})),...(sub?.progression||[]).map(r=>({...r,origin:sub.name}))].filter(r=>r.level<=c.level).flatMap(r=>r.label.split(/\s*;\s*/).filter(Boolean).map(label=>{
   const n=clean(label);
   const linked=features.some(f=>f.classId===c.id&&clean(f.label)===n&&f.mode!=="oath-channel"&&(f.mode!=="items"||["infuse","tinker"].includes(f.id)))||channel.some(f=>f.classId===c.id&&f.aliases.some(a=>clean(a)===n))||n==="metamagia"||n.includes("aumento di caratteristica")||n.includes("aumento dei punteggi di caratteristica");
   const displayed=passives.some(f=>f.id===c.id&&clean(f.name)===n);
   return {...r,label,status:linked?"linked":displayed?"displayed":"pending"};
  }));
  return {...c,available:Boolean(main),subAvailable:Boolean(!c.sub||sub),entries};
 });
}
