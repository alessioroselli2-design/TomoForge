import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {normalizeRuleName as norm} from "./transformationState";
import {skillAbilities} from "./proficiencyRules";
const physical=new Set(["for","des","cos"]);
const names={for:"forza",des:"destrezza",cos:"costituzione",int:"intelligenza",sag:"saggezza",car:"carisma"};
const modifier=s=>Math.floor((Number(s)-10)/2);
// In 2014 the physical scores come from the assumed form. The character
// retains mental scores. Ordinary equipment modifiers are not silently
// carried into a different body without verified equipment compatibility.
export function liveCheckScore(a,key,dynamic){
 const poly=activePolymorph(a);if(poly)return poly.form.scores[key];
 const wild=activeWildForm(a);
 if(wild)return physical.has(key)?wild.form.scores[key]:a[key];
 return dynamic?.status==="ready"?dynamic.scores?.[key]??a[key]:a[key];
}
function listedBonus(raw,keys){
 const wanted=new Set(keys.map(norm)),entries=typeof raw==="string"?raw.split(/[,;\n]/).flatMap(text=>{
  const m=text.trim().match(/^(.+?)\s+([+-]\s*\d+)$/);return m?[[m[1],m[2]]]:[];
 }):Array.isArray(raw)?raw.flatMap(r=>typeof r==="string"?r.split(/[,;\n]/).flatMap(text=>{const m=text.trim().match(/^(.+?)\s+([+-]\s*\d+)$/);return m?[[m[1],m[2]]]:[]}):[]):raw&&typeof raw==="object"?Object.entries(raw):[];
 const matching=entries.filter(([key])=>wanted.has(norm(key)));
 if(!matching.length)return null;
 const numbers=matching.map(([,v])=>typeof v==="number"?v:/^[+-]?\s*\d+$/.test(String(v??"").trim())?Number(String(v).replace(/\s/g,"")):NaN);
 if(numbers.some(v=>!Number.isInteger(v)||v<-5||v>25)||new Set(numbers).size!==1)return null;
 return numbers[0];
}
// A stat block explicitly listing a skill/save carries that proficiency.
// When shared, the higher listed total is the 2014 rule. For a proficiency
// gained from the form alone, separate the listed modifier from the form's
// original ability modifier so retained mental scores are respected.
export function wildCheckProficiency(a,kind,key,skill){
 const wild=activeWildForm(a);
 if(!wild||!["save","skill"].includes(kind)||!Object.hasOwn(names,key))return null;
 if(kind==="skill"&&skillAbilities[skill]!==key)return null;
 const total=listedBonus(kind==="save"?wild.form.saves:wild.form.skills,kind==="save"?[key,names[key]]:[skill]);
 if(total===null)return null;
 const contribution=total-modifier(wild.form.scores[key]);
 return contribution>=0&&contribution<=15?{total,contribution}:null;
}
export function mergedWildCheckBonus(a,kind,key,skill,{own=false,ownBonus=0,abilityModifier=0}={}){
 const form=wildCheckProficiency(a,kind,key,skill);
 if(!form)return {proficient:own,bonus:ownBonus,form:false};
 if(own&&abilityModifier+ownBonus>=form.total)return {proficient:true,bonus:ownBonus,form:false};
 return {proficient:true,bonus:own?form.total-abilityModifier:form.contribution,form:true};
}
