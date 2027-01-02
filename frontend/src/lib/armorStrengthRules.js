import {equipmentState} from "./characterEquipment";
import {gameRuleset} from "./turnActions";
import {armorerInfo} from "./artificerArmorSmith";
import {activeWildForm} from "./wildShapeRules";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
// Owner PHB 2014 pp.144–145: only the named heavy armor rows have the
// listed threshold. Corazza di Piastre is MEDIUM (breastplate), not plate.
const requirements={"corazza ad anelli":0,"ring mail":0,"cotta di maglia":13,"chain mail":13,"corazza a strisce":15,"splint":15,"splint armor":15,"armatura completa":15,"armatura di piastre":15,"plate armor":15,"plate":15};
export const standardHeavyStrength=(name,category)=>category==="heavy"&&Object.hasOwn(requirements,norm(name))?requirements[norm(name)]:null;
// Owner PHB 2014 p.28: dwarf movement isn't reduced by heavy armor.
const dwarfNames=new Set(["nano","dwarf","nano delle colline","hill dwarf","nano delle montagne","mountain dwarf","duergar","nano grigio","gray dwarf","grey dwarf"]);
export function armorStrengthReduction(a,refs=[],dynamic){
 if(gameRuleset(a,refs)!=="2014"||dynamic?.status!=="ready"||activeWildForm(a)||activePolymorph(a))return null;
 const armor=equipmentState(a).armor;
 const row=dynamic.rows?.find(r=>r.kind==="armor"&&r.slot==="armor"&&armor?.card_id===r.card_id&&r.armorCategory==="heavy");
 if(!row||![0,13,15].includes(row.strengthRequirement))return null;
 const required=row.strengthRequirement,raw=dynamic.scores?.for??a.for,score=String(raw??"").trim()!==""&&Number.isInteger(Number(raw))&&Number(raw)>=1&&Number(raw)<=30?Number(raw):null;
 if(dwarfNames.has(norm(a.razza??a.race)))return {required,score,reduction:0,exempt:"Nano"};
 if(armorerInfo(a,refs)?.active)return {required,score,reduction:0,exempt:"Armatura Arcana"};
 return {required,score,reduction:required===0?0:score===null?null:score<required?3:0};
}
