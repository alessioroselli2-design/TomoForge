import {martialTalent,updateMartialTalent} from "./martialTalentRules";
import {warlockPact,tomeCantrips} from "./warlockPacts";
import {gameClassContexts,classSpellcasting} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {gameNumber} from "./characterPlay";
const defs={
 agonizing:{name:"Deflagrazione Agonizzante",cantrip:"Deflagrazione Occulta"},
 repelling:{name:"Deflagrazione Respingente",cantrip:"Deflagrazione Occulta"},
 spear:{name:"Lancia Occulta",cantrip:"Deflagrazione Occulta"},
 leap:{name:"Balzo Ultraterreno",spell:"Salto",minimum:9,selfOnly:true},
 devil:{name:"Vista del Diavolo",note:"Visione nel buio magico e non magico entro 36 m"},
 armor:{name:"Armatura delle Ombre",spell:"Armatura Magica"},
 vigor:{name:"Vigore Immondo",spell:"Vita Falsata"},
 mask:{name:"Maschera dei Mille Volti",spell:"Camuffare Se Stesso"},
 visions:{name:"Visioni Velate",spell:"Immagine Silenziosa"},
 "ancient-secrets":{name:"Libro degli Antichi Segreti",pact:"tome"},
 "thirsting-blade":{name:"Lama Assetata",pact:"blade",minimum:5},
 "improved-pact-weapon":{name:"Arma del Patto Migliorata",pact:"blade",note:"Arma del patto: +1 al tiro per colpire e ai danni; può essere un arco o una balestra e funge da focus."},
 sight:{name:"Vista dell'Occulto",spell:"Individuazione del Magico"},
};
const level=(a,refs)=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014")?.level??0;
const learnedSpells=a=>Array.isArray(a.incantesimi)?a.incantesimi:typeof a.incantesimi==="string"?a.incantesimi.split(/[,;\n]/):[];
const names=(a,refs)=>[...learnedSpells(a),...(Array.isArray(a.trucchetti)?a.trucchetti:typeof a.trucchetti==="string"?a.trucchetti.split(/[,;\n]/):[]),...tomeCantrips(a,refs)].map(s=>norm(typeof s==="string"?s:s?.nome||s?.name));
export function invocationClassLimit(a,refs=[]){const l=level(a,refs);return l>=18?8:l>=15?7:l>=12?6:l>=9?5:l>=7?4:l>=5?3:l>=2?2:0;}
export function invocationLimit(a,refs=[]){return invocationClassLimit(a,refs)+(gameClassContexts(a,refs).some(c=>c.edition==="2014")&&martialTalent(a,"eldritch-adept")?1:0);}
export function classKnownInvocations(a,refs=[]){
 if(!invocationClassLimit(a,refs))return [];
 const rows=a.suppliche_conosciute??[];
 if(!Array.isArray(rows)||new Set(rows).size!==rows.length||rows.some(k=>!Object.hasOwn(defs,k)))throw Error("Suppliche salvate non riconosciute.");
 return rows.slice(0,invocationClassLimit(a,refs)).filter(k=>level(a,refs)>=(defs[k].minimum??2)&&(!defs[k].pact||warlockPact(a,refs)===defs[k].pact)&&(!defs[k].cantrip||names(a,refs).includes(norm(defs[k].cantrip))));
}
const featPrerequisite=(a,key,refs=[])=>{
 const d=defs[key];if(!d)return false;
 const l=level(a,refs),anyPrerequisite=Boolean(d.minimum||d.pact||d.cantrip);
 if(!anyPrerequisite)return true;
 return Boolean(l&&l>=(d.minimum??1)&&(!d.pact||warlockPact(a,refs)===d.pact)&&(!d.cantrip||names(a,refs).includes(norm(d.cantrip))));
};
export function featInvocationOptions(a,catalog,refs=[]){
 if(catalog?.edition!=="2014"||!classSpellcasting(a,refs).length)return [];
 const base=classKnownInvocations(a,refs);
 return (catalog.invocations||[]).filter(r=>r.source?.edition==="2014"&&Object.hasOwn(defs,r.key)&&featPrerequisite(a,r.key,refs)&&!base.includes(r.key)).map(r=>({...r,...defs[r.key]}));
}
export function knownFeatInvocation(a,refs=[]){
 const row=martialTalent(a,"eldritch-adept");
 return row?.supplica&&featPrerequisite(a,row.supplica,refs)&&!classKnownInvocations(a,refs).includes(row.supplica)?row.supplica:null;
}
export function knownInvocations(a,refs=[]){const base=classKnownInvocations(a,refs),feat=knownFeatInvocation(a,refs);return feat?[...base,feat]:base;}
export function selectFeatInvocation(a,catalog,key,refs=[]){
 const row=martialTalent(a,"eldritch-adept"),level=Number(a.livello);
 if(!row||!featInvocationOptions(a,catalog,refs).some(r=>r.key===key)||knownFeatInvocation(a,refs)===key||row.supplica&&!(level>Number(row.supplica_livello)))throw Error("Adepto Occulto: scegli una supplica consentita; sostituzione quando guadagni un livello.");
 return updateMartialTalent(a,"eldritch-adept",{supplica:key,supplica_livello:level});
}
export function invocationOptions(a,catalog,refs=[]){
 if(catalog?.edition!=="2014")return [];
 return (catalog.invocations||[]).filter(r=>r.source?.edition==="2014"&&Object.hasOwn(defs,r.key)&&level(a,refs)>=(defs[r.key].minimum??2)&&(!defs[r.key].pact||warlockPact(a,refs)===defs[r.key].pact)&&(!defs[r.key].cantrip||names(a,refs).includes(norm(defs[r.key].cantrip)))).map(r=>({...r,...defs[r.key]}));
}
export function learnInvocation(a,catalog,key,refs=[]){
 const known=classKnownInvocations(a,refs);
 if(known.length>=invocationClassLimit(a,refs)||knownInvocations(a,refs).includes(key)||!invocationOptions(a,catalog,refs).some(r=>r.key===key))throw Error("Supplica non disponibile: verifica livello, prerequisiti e scelte.");
 return {suppliche_conosciute:[...known,key]};
}
export function invocationSpell(a,card,refs=[]){
 if(!card||card.type!=="spell")return null;
 const matches=knownInvocations(a,refs).filter(k=>defs[k].spell&&norm(defs[k].spell)===norm(card.name));
 return matches.length===1?defs[matches[0]]:null;
}
export function invocationEffect(a,card,refs=[]){
 const learned=knownInvocations(a,refs),notes=[];
 if(norm(card?.name)==="deflagrazione occulta"){
  const car=gameNumber(a.car,30);
  if(learned.includes("agonizing")&&car!==null)notes.push("Deflagrazione Agonizzante: "+(Math.floor((car-10)/2)>=0?"+":"")+Math.floor((car-10)/2)+" ai danni di ogni raggio che colpisce.");
  if(learned.includes("spear"))notes.push("Lancia Occulta: gittata 90 m.");
  if(learned.includes("repelling"))notes.push("Deflagrazione Respingente: puoi spingere il bersaglio fino a 3 m per colpo.");
 }
 return notes.join(" ");
}
export const invocationLabel=k=>defs[k]?.name||k;
