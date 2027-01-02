import {gameClassContexts} from "./classFeatures";
import {isZealotContext} from "./zealotRules";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {spellIdentityLevel} from "./spellIdentityRules";

// PHB 2014 p.67, Timeless Body (Druid 18). The world calendar is not
// tracked by the app: calculate only a real elapsed natural time interval.
export function druidTimelessBody(a,refs=[]){
 return gameClassContexts(a,refs).some(c=>c.id==="druid"&&c.edition==="2014"&&c.level>=18);
}
const years=v=>{
 if(!["string","number"].includes(typeof v)||!/^\d+(?:[.,]\d{1,2})?$/.test(String(v).trim()))return null;
 const n=Number(String(v).replace(",","."));return Number.isFinite(n)&&n>=0&&n<=10000?n:null;
};
export function druidNaturalAge(a,{elapsed,current}={},refs=[]){
 if(!druidTimelessBody(a,refs))return null;
 const time=years(elapsed),age=years(current);
 if(time===null||age===null||age+time/10>10000)return null;
 return {elapsed:time,before:age,aged:Number((time/10).toFixed(3)),after:Number((age+time/10).toFixed(3))};
}
// XGtE p.12: the external caster's material requirement, not their slot,
// success, other target conditions, or death/revival itself.
export function zealotWarriorOfGods(a,refs=[]){
 return gameClassContexts(a,refs).some(c=>isZealotContext(c)&&c.level>=3);
}
const resurrectionSources={
 "rinascita":{level:3,page:271,id:"ref_4022de29bed750cfbf7fb59b499a8197",minimumGold:300},
 "rianimare morti":{level:5,page:270,id:"ref_2d8869ad8012501cbe9dd73744105585",minimumGold:500},
 "resurrezione":{level:7,page:270,id:"ref_0391ff6c996555f29a97b9db951acee4",minimumGold:1000},
 "resurrezione pura":{level:9,page:270,id:"ref_90a80a79388b5a83a85ccf5743d12aa7",minimumGold:25000}
};
export function zealotMaterialWaiverOptions(a,catalog,refs=[]){
 if(!zealotWarriorOfGods(a,refs)||catalog?.edition!=="2014")return [];
 return (catalog.baseSpells??[]).flatMap(card=>{
  const p=resurrectionSources[norm(card.name)];
  if(!p||spellIdentityLevel(card?.attributes?.livello)!==p.level||card.source?.edition!=="2014"||Number(card.source?.page)!==p.page||!card.reference_ids?.includes(p.id)||!reviewedSpellCandidates(card,catalog).length)return [];
  const mechanics=verifiedSpellMechanics(card,catalog),v=mechanics?.attributes?.casting_components_verified;
  if(v?.material!==true||v?.materialExempt!==false)return [];
  return [{id:card.id,name:card.name,level:p.level,minimumGold:p.minimumGold,materialRequired:false}];
 });
}
