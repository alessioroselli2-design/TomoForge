import {gameRuleset} from "./turnActions";
import {wildDefenseTraits} from "./wildShapeRules";
// Verified PHB 2014 p.291. The six-level exhaustion table differs from
// 2024. The verified immune elemental form suppresses the exhaustion
// effects (the saved normal-form level does not disappear).
export function rawExhaustionLevel2014(a,refs=[]){
 if(gameRuleset(a,refs)!=="2014")return 0;
 const raw=a?.indebolimento??a?.livello_indebolimento??0;
 if(!["string","number"].includes(typeof raw)||String(raw).trim()!==""&&!/^\d+$/.test(String(raw).trim()))return null;
 const n=String(raw).trim()===""?0:Number(raw);
 return Number.isInteger(n)&&n>=0&&n<=6?n:null;
}
export function exhaustionLevel2014(a,refs=[]){return wildDefenseTraits(a).conditions.includes("indebolimento")?0:rawExhaustionLevel2014(a,refs);}
export function exhaustionAttackDisadvantage(a,refs=[]){return (exhaustionLevel2014(a,refs)??0)>=3;}
export function exhaustionAttackMode(a,external="normal",refs=[]){
 return !["normal","advantage","disadvantage"].includes(external)||!exhaustionAttackDisadvantage(a,refs)?external:external==="advantage"?"normal":"disadvantage";
}

export const EXHAUSTION_HP_BASE="pf_massimi_base_gioco";
const hpNumber=v=>/^\d+$/.test(String(v??"").trim())&&Number(v)<=9999?Number(v):null;
export const exhaustionHPBaseKnown=a=>a?.[EXHAUSTION_HP_BASE]?.version===1&&a[EXHAUSTION_HP_BASE].origin==="normal-max";
export function exhaustionHPMarker(a,refs=[]){
 return gameRuleset(a,refs)==="2014"&&hpNumber(a?.punti_ferita)>0&&!exhaustionHPBaseKnown(a)?{[EXHAUSTION_HP_BASE]:{version:1,origin:"normal-max"}}:{};
}
// Raw normal max is retained even when a temporary condition reduces it.
// A verified immune elemental form suppresses the effect on that form only.
export function exhaustionEffectiveHPMax(a,raw=a?.punti_ferita,form=false,refs=[]){
 const value=hpNumber(raw);if(value===null)return null;
 const level=form?exhaustionLevel2014(a,refs):rawExhaustionLevel2014(a,refs);
 return exhaustionHPBaseKnown(a)&&level!==null&&level>=4?Math.floor(value/2):value;
}
export function exhaustionClampPatch(a,refs=[]){
 if(!exhaustionHPBaseKnown(a))return {};
 const max=exhaustionEffectiveHPMax(a,a.punti_ferita,false,refs),current=hpNumber(a.pf_attuali);
 if(max===null||current===null||current<=max)return {};
 return {pf_attuali:String(max)};
}
export function exhaustionLevelPatch(a,level,refs=[]){
 if(!Number.isInteger(level)||level<0||level>6)throw Error("Livello di indebolimento non valido.");
 const previous=rawExhaustionLevel2014(a,refs),patch={indebolimento:String(level)};
 // A previously normal maximum is known before crossing level 4. An
 // already exhausted legacy save cannot tell us whether it was halved.
 if(previous!==null&&previous<4&&level>=4)Object.assign(patch,exhaustionHPMarker(a,refs));
 return {...patch,...exhaustionClampPatch({...a,...patch},refs)};
}
