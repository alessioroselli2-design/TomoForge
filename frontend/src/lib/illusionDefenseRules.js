import {activeWildForm} from "./wildShapeRules";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {gameRuleset,actionBlock,consumeTurnAction} from "./turnActions";
import {effectiveAbilityModifier} from "./effectiveAbility";
import {combatArmorClass} from "./warMagic";
import {normalizeRuleName as norm} from "./transformationState";
import {classIncapacitated} from "./classFeatures";

// Owner PHB 2014 pp.243, 277. Mirror redirects an actual targeting attack
// before it hits the caster; Blur changes the attack roll, not the damage.
const profiles={mirror:{kind:"mirror",duplicates:3,thresholds:[11,8,6],acBase:10},blur:{kind:"blur",disadvantage:true}};
const keys={"immagine speculare":"mirror","mirror image":"mirror","sfocatura":"blur","blur":"blur"};
const key=c=>keys[norm(c?.name)];
const integer=(v,min,max)=>typeof v==="number"&&Number.isInteger(v)&&v>=min&&v<=max;
const number=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&integer(Number(v),min,max);
export function illusionDefenseProfile(card,catalog){
 const k=key(card),p=profiles[k];if(!p||catalog?.edition!=="2014"||!reviewedSpellCandidates(card,catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,catalog),v=mechanics?.attributes?.illusion_defense_verified;
 return Number(mechanics?.attributes?.livello)===2&&v&&Object.entries(p).every(([k,val])=>JSON.stringify(v[k])===JSON.stringify(val))?p:null;
}
export function illusionDefenseCastProvenance(a,card,rules,options={}){
 const p=illusionDefenseProfile(card,options.catalog);if(!p||gameRuleset(a,options.sourceRefs)!=="2014")return null;
 if(rules.mode!=="rounds"||![10,20].includes(rules.rounds)||rules.concentration!==(p.kind==="blur"))throw Error("Illusione difensiva: concentrazione o durata non verificate.");
 return p.kind==="mirror"?{version:1,kind:"mirror",duplicates:3}:{version:1,kind:"blur"};
}
export function validIllusionDefenseEffect(row){
 const p=row?.illusion_defense;
 return Boolean(p?.version===1&&profiles[p.kind]&&row.kind==="spell"&&key(row)===p.kind&&typeof row.source_card_id==="string"&&row.source_card_id&&row.concentration===(p.kind==="blur")&&row.mode==="rounds"&&integer(row.remaining_rounds,1,20)&&(p.kind==="mirror"?integer(p.duplicates,1,3):p.duplicates===undefined));
}
export function illusionDefenseState(a){
 const rows=Array.isArray(a?.effetti_attivi)?a.effetti_attivi.filter(validIllusionDefenseEffect):[];
 return {mirror:rows.find(r=>r.illusion_defense.kind==="mirror")??null,blur:rows.find(r=>r.illusion_defense.kind==="blur")??null};
}
export function dismissMirror(a,id){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);
 if(!validIllusionDefenseEffect(row)||row.illusion_defense.kind!=="mirror"||classIncapacitated(a)||actionBlock(a,"action"))throw Error("Immagine Speculare: serve un’azione disponibile per congedare i duplicati.");
 return {...consumeTurnAction(a,"action"),effetti_attivi:rows.filter(r=>r!==row)};
}
// Attacker sensory facts are independent of whether the owner can see them.
// Opponent's actual selected d20 and total are supplied, not generated.
export function resolveIllusionDefense(a,{kind,input,attackTotal,incomingAttackMode,otherAdvantage=false,dynamic,refs=[]}={}){
 const {mirror,blur}=illusionDefenseState(a),attack=String(kind).includes("hit");
 if(!attack||!mirror&&!blur){if(input)throw Error("Illusione difensiva: nessun attacco pertinente.");return null;}
 if(!input||!["normal","nonvisual","sees-through"].includes(input.sight)||!number(input.natural,1,20)||!number(attackTotal,-20,100))throw Error("Illusione difensiva: indica i sensi dell’attaccante, il d20 selezionato e il totale effettivo.");
 const natural=Number(input.natural),total=Number(attackTotal);
 if(mirror&&input.sight==="normal"){
  const count=mirror.illusion_defense.duplicates,threshold=profiles.mirror.thresholds[count-1];
  if(!number(input.redirect,1,20))throw Error("Immagine Speculare: indica il d20 effettivo per deviare l’attacco.");
  if(Number(input.redirect)>=threshold){
   const form=activeWildForm(a),dex=form?Math.floor((form.form.scores.des-10)/2):effectiveAbilityModifier(a,"des",dynamic);if(dex===null||!Number.isInteger(dex))throw Error("Immagine Speculare: serve la Destrezza effettiva.");
   const ac=10+dex,hit=natural===20||natural!==1&&total>=ac,newCount=count-(hit?1:0);
   return {prevented:true,patch:hit?{effetti_attivi:a.effetti_attivi.flatMap(r=>r!==mirror?[r]:newCount?[{...r,illusion_defense:{...r.illusion_defense,duplicates:newCount}}]:[])}:{},message:"Immagine Speculare: "+(hit?"duplicato distrutto":"duplicato mancato")+" · "+newCount+" rimasti (CA "+ac+")",redirected:true};
  }
 }else if(String(input.redirect??"").trim()!=="")throw Error("Immagine Speculare: nessun tiro di deviazione per questi sensi.");
 if(blur&&input.sight==="normal"){
  // A genuine source of advantage cancels disadvantage; the resulting
  // roll is normal, including when a class privilege forbids advantage rolls.
  const required=otherAdvantage?"normal":"disadvantage";
  if(incomingAttackMode!==required)throw Error("Sfocatura: registra il tiro avversario con "+(required==="normal"?"vantaggio e svantaggio annullati":"svantaggio")+".");
 }
 const ac=combatArmorClass(a,refs,dynamic);if(ac===null)throw Error("Illusione difensiva: attendi la CA effettiva del personaggio.");
 if(natural===1||natural!==20&&total<ac)return {prevented:true,patch:{},message:"Attacco mancato contro CA "+ac,redirected:false};
 return {prevented:false,patch:{},natural,blur:blur&&input.sight==="normal"};
}
