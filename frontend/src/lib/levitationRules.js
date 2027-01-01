import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {gameRuleset} from "./turnActions";
import {invocationSpell} from "./warlockInvocations";
const names=new Set(["levitazione","levitate"]);
const numeric=(v,min,max)=>typeof v!=="boolean"&&String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max;
const round=n=>Math.round(n*100)/100;
// 2014 Levitate, self-only invocation. Metric convention used throughout
// the application: 500 lb -> 225 kg, 20 ft -> 6 m.
export function levitationStartPlan(a,card,options={}){
 if(options.invocation!==true||invocationSpell(a,card,options.sourceRefs)?.key!=="ascendant-step")return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),p=options.levitationStart;
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,options.catalog).length||!names.has(norm(card.name))||!/^2(?:\s*°)?(?:\s*livello)?$/.test(String(mechanics.attributes?.livello??"").trim()))throw Error("Levitazione: incantesimo o edizione non verificati.");
 if(!p||!numeric(p.weight,0.01,225)||!numeric(p.altitude,0,6)||p.clearPath!==true)throw Error("Passo Ascendente: peso complessivo entro 225 kg e salita iniziale effettiva fino a 6 m, senza impedimento.");
 return {version:1,origin:"ascendant-step",weight:Number(p.weight),altitude:round(Number(p.altitude)),last:null};
}
export function validLevitation(row){
 const p=row?.levitation;
 return row?.kind==="spell"&&names.has(norm(row.name))&&row.concentration===true&&row.mode==="rounds"&&Number.isInteger(row.remaining_rounds)&&row.remaining_rounds>0&&row.remaining_rounds<=200&&p?.version===1&&p.origin==="ascendant-step"&&typeof p.weight==="number"&&numeric(p.weight,0.01,225)&&typeof p.altitude==="number"&&numeric(p.altitude,0,10000)&&(p.last===null||p.last&&["up","down","horizontal"].includes(p.last.kind)&&typeof p.last.meters==="number"&&numeric(p.last.meters,0.01,p.last.kind==="horizontal"?1000:6)&&typeof p.last.cost==="number"&&numeric(p.last.cost,p.last.meters,2000));
}
export function levitationProvenance(a,card,rules,options={}){
 const p=levitationStartPlan(a,card,options);if(!p)return null;
 if(rules.mode!=="rounds"||![100,200].includes(rules.rounds)||!rules.concentration)throw Error("Durata e concentrazione della Levitazione non verificate.");
 return p;
}
export function levitationActive(a){return Array.isArray(a?.effetti_attivi)?a.effetti_attivi.find(validLevitation)??null:null;}
export function levitationLandingPatch(a,delta){
 const before=levitationActive(a);if(!before||before.levitation.altitude<=0||!Object.hasOwn(delta,"effetti_attivi")||levitationActive({...a,...delta}))return {};
 return {levitazione_atterraggio_gioco:{version:1,height:before.levitation.altitude,gentle:true}};
}
export function validLevitationMovement(v){
 return v&&Number.isFinite(v.vertical)&&v.vertical>=0&&v.vertical<=6&&Number.isFinite(v.cost)&&v.cost>=v.vertical&&v.cost<=5000&&Number.isInteger(v.segments)&&v.segments>=1&&v.segments<=100;
}
