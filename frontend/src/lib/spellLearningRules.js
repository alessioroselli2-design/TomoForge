import {tashaOriginKnown} from "./tashaSorcery";
import {clericGrantedCantrip} from "./clericDomainRules";
import {arcaneTrickster,isMageHandName} from "./arcaneTricksterRules";
import {magicalSecretsRecords} from "./magicalSecrets";
import {verifiedSpellMechanics} from "./verifiedSpellMechanics";
// Class-specific 2014 preparation/knowledge capacity. The player chooses
// a class only when a spell is available to more than one of their classes.
// Counts exclude verified automatic subclass grants and Mystic Arcanum.
import {classSpellcasting,spellClassCandidates,subclassSpellAccess} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";

const knownLimits={
 bard:[4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22],
 sorcerer:[2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15],
 warlock:[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15],
 ranger:[0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11],
 fighter:[0,0,3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13],
 rogue:[0,0,3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13]
};
const preparedIds=new Set(["cleric","druid","wizard","paladin","artificer"]);
const cantripLimit=c=>{
 const l=c.level;
 if(c.id==="sorcerer")return l>=10?6:l>=4?5:4;
 if(["cleric","wizard"].includes(c.id))return l>=10?5:l>=4?4:3;
 if(c.id==="rogue")return l>=10?4:3;
 if(c.id==="fighter")return l>=10?3:2;
 if(c.id==="artificer")return l>=14?4:l>=10?3:2;
 if(["bard","druid","warlock"].includes(c.id))return (l>=10?4:l>=4?3:2)+(c.id==="druid"&&c.sub==="circolo della terra"&&l>=2?1:0);
 return 0;
};
export function spellSelectionCapacity(a,c,level){
 if(level===0)return {kind:"cantrip",limit:cantripLimit(c)};
 if(c.id==="warlock"&&level>=6)return {kind:"arcanum:"+level,limit:level<=c.maxKnownLevel?1:0};
 if(preparedIds.has(c.id)){
  const score=Number(a[c.ability]);
  if(!Number.isInteger(score)||score<1||score>30)return {kind:"prepared",limit:null};
  return {kind:"prepared",limit:Math.max(1,Math.floor((score-10)/2)+(["paladin","artificer"].includes(c.id)?Math.floor(c.level/2):c.level))};
 }
 return {kind:"known",limit:Math.max(0,(knownLimits[c.id]?.[c.level-1]??0)-(c.id==="bard"?2*[10,14,18].filter(l=>c.level>=l).length:0))};
}
const thirdCaster=c=>["fighter","rogue"].includes(c.id);
const schools={fighter:["abiurazione","invocazione","abjuration","evocation"],rogue:["ammaliamento","illusione","enchantment","illusion"]};
const spellSchool=card=>norm(card?.attributes?.scuola??card?.attributes?.school);
const unrestrictedLimit=c=>1+(c.level>=8?1:0)+(c.level>=14?1:0)+(c.level>=20?1:0);
const spellKey=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const list=value=>Array.isArray(value)?value:typeof value==="string"?value.split(/[\n;,]+/).map(x=>x.trim()).filter(Boolean):[];
const levelOf=value=>{let s=String(value??"").trim().toLowerCase();if(s==="trucchetto")return 0;return /^\d$/.test(s)?Number(s):null;};
const refLevel=c=>levelOf(c?.attributes?.livello??c?.spellLevel);
const active=(k)=>typeof k!=="object"||k.preparato!==false&&k.prepared!==false;
function entries(a,catalog){
 const pool=[...(catalog.baseSpells||[]),...(catalog.subclassSpells||[]),...(catalog.baseSpellAccess||[]),...(catalog.spellAccess||[])];
 const rows=new Map();
 for(const k of [...list(a.incantesimi),...list(a.incantesimi_preparati),...list(a.trucchetti)]){
  if(!k||!active(k))continue;
  const name=typeof k==="string"?k:k.nome??k.name;
  if(!name)continue;
  const explicit=typeof k==="object"?k.classe_incantatrice:null;
  const key=spellKey(name)+":"+(explicit||"");
  const matches=pool.filter(x=>spellKey(x.name)===spellKey(name));
  const levels=[...new Set(matches.map(refLevel).filter(x=>x!==null))];
  const level=levelOf(typeof k==="object"?k.livello_incantesimo:null)??(levels.length===1?levels[0]:null);
  const card=matches.find(x=>refLevel(x)===level&&x.attributes)||{name,attributes:{livello:level}};
  if(!rows.has(key))rows.set(key,{name,level,explicit,card});
 }
 const assignedNames=new Set([...rows.values()].filter(r=>r.explicit).map(r=>spellKey(r.name)));
 return [...rows.values()].filter(r=>r.explicit||!assignedNames.has(spellKey(r.name)));
}
export function spellLearningEnabled(a,options={}){
 return options.catalog?.edition==="2014"&&Array.isArray(options.catalog.baseSpellAccess)&&classSpellcasting(a,options.sourceRefs).some(c=>c.edition==="2014");
}
export function spellLearningChoices(a,card,level,options={}){
 if(!spellLearningEnabled(a,options)||!Number.isInteger(level))return [];
 const rows=entries(a,options.catalog);
 return spellClassCandidates(a,card,level,{...options,learning:true}).filter(c=>c.edition==="2014"&&(c.maxSpellLevel>=level||c.id==="warlock"&&level>=6&&c.maxKnownLevel>=level)).map(c=>{
  const capacity=spellSelectionCapacity(a,c,level);
  const secrets=c.id==="bard"?magicalSecretsRecords(a,options):[];
  const mandatoryHand=c.id==="rogue"&&level===0&&arcaneTrickster(a,options.sourceRefs);
  let used=mandatoryHand?1:0,ambiguous=0,offSchool=0;
  const restricted=thirdCaster(c)&&level>0;
  for(const row of rows){
   if(row.level===null||c.id==="sorcerer"&&(!row.explicit||row.explicit==="sorcerer")&&tashaOriginKnown(a,row.card,options)||c.id==="cleric"&&row.level===0&&clericGrantedCantrip(a,row.card,options)||mandatoryHand&&row.level===0&&isMageHandName(row.name))continue;
   if(c.id==="bard"&&row.explicit==="bard"&&secrets.some(r=>spellKey(r.nome??r.name)===spellKey(row.name)&&r.livello_incantesimo===row.level))continue;
   if(c.id==="wizard"&&c.level===20&&row.level===3&&(!row.explicit||row.explicit==="wizard")&&a.privilegi_classe_gioco?.items?.["wizard-signature"]?.includes(spellKey(row.name)))continue;
   if(subclassSpellAccess(a,row.card,row.level,options).some(r=>r.mode==="prepared"&&spellKey(r.parent)===spellKey(c.name)&&spellKey(r.subclass)===spellKey(c.sub)))continue;
   if(spellSelectionCapacity(a,c,row.level).kind!==capacity.kind)continue;
   const count=()=>{used++;if(restricted&&row.level>0&&spellSchool(row.card)&&!schools[c.id].some(s=>spellSchool(row.card).includes(s)))offSchool++;};
   if(row.explicit){if(row.explicit===c.id)count();continue;}
   const possible=spellClassCandidates(a,row.card,row.level,{...options,learning:true}).filter(k=>k.maxKnownLevel>=row.level);
   if(possible.length===1&&possible[0].id===c.id)count();
   else if(possible.some(k=>k.id===c.id))ambiguous++;
  }
  // Existing unassociated choices are not guessed or charged to every class.
  // Show the uncertainty separately; new additions always carry their class.
  let reason=capacity.limit===null?"Completa il punteggio della caratteristica da incantatore.":used>=capacity.limit?"Limite degli incantesimi della classe raggiunto.":"";
  if(!reason&&!options.resolvingLegacy&&ambiguous&&used+ambiguous>=capacity.limit)reason="Associa gli incantesimi già conosciuti alle rispettive classi prima di aggiungerne altri.";
  if(!reason&&restricted){
   const school=spellSchool(verifiedSpellMechanics(card,options.catalog));
   if(!school)reason="Scuola dell’incantesimo non verificata.";
   else if(!schools[c.id].some(s=>school.includes(s))&&offSchool>=unrestrictedLimit(c))reason="Scelte fuori dalle scuole della sottoclasse esaurite.";
  }
  return {...c,...capacity,used,ambiguous,reason};
 });
}
export function chooseSpellLearningClass(a,card,level,options={}){
 if(!spellLearningEnabled(a,options))return null;
 const choices=spellLearningChoices(a,card,level,options);
 const eligible=choices.filter(c=>!c.reason);
 if(!choices.length)throw Error("Incantesimo o livello non disponibile per le singole classi.");
 const chosen=options.learningClass?choices.find(c=>c.id===options.learningClass):eligible.length===1?eligible[0]:null;
 if(!chosen){
  if(!eligible.length)throw Error(choices[0].reason);
  throw Error("Scegli per quale classe apprendere o preparare l’incantesimo.");
 }
 if(chosen.reason)throw Error(chosen.reason);
 return chosen;
}
