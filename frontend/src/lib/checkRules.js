import {gameClassContexts,classFeatures,featurePool,applyClassFeature,classIncapacitated} from "./classFeatures";
import {gameNumber} from "./characterPlay";
import {normalizeRuleName as norm} from "./transformationState";
import {classLevel} from "./advancedClassRules";
import {hasAdvanceFeat,resilientAbility} from "./abilityAdvance";
import {actionBlock} from "./turnActions";
// D20 is the actual result read at the table. The calculation never rolls
// for the player, decides a hidden DC, or takes a saving throw for another PC.
export const skillAbilities={
 "Acrobazia":"des","Addestrare Animali":"sag","Arcano":"int","Atletica":"for","Furtività":"des","Indagare":"int","Inganno":"car","Intimidire":"car","Intrattenere":"car","Intuizione":"sag","Medicina":"sag","Natura":"int","Percezione":"sag","Persuasione":"car","Rapidità di Mano":"des","Religione":"int","Sopravvivenza":"sag","Storia":"int"
};
const classSaves={barbarian:["for","cos"],bard:["des","car"],cleric:["sag","car"],druid:["int","sag"],fighter:["for","cos"],monk:["for","des"],paladin:["sag","car"],ranger:["for","des"],rogue:["des","int"],sorcerer:["cos","car"],warlock:["sag","car"],wizard:["int","sag"],artificer:["cos","int"]};
const aliases={for:"forza",des:"destrezza",cos:"costituzione",int:"intelligenza",sag:"saggezza",car:"carisma"};
const readList=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/):[];
const names=v=>readList(v).map(r=>norm(typeof r==="string"?r:r?.nome||r?.name)).filter(Boolean);
const mod=s=>Math.floor((s-10)/2);
const has=(list,key)=>list.includes(norm(key));
const checkProfs=a=>[...names(a.competenze),...names(a.abilita),...names(a.competenze_abilita)];
export function expertiseLimit(a,refs=[]){
 const rogue=classLevel(a,"rogue",refs),bard=classLevel(a,"bard",refs);
 return (rogue>=6?4:rogue>=1?2:0)+(bard>=10?4:bard>=3?2:0);
}
export function expertiseOptions(a){
 const prof=checkProfs(a);
 return Object.keys(skillAbilities).filter(s=>has(prof,s));
}
export function learnedExpertise(a,refs=[]){
 const values=names(a.maestria_abilita);
 return [...new Set(values)].filter(s=>expertiseOptions(a).some(k=>norm(k)===s)).slice(0,expertiseLimit(a,refs));
}
export function learnExpertise(a,skill,refs=[]){
 const current=learnedExpertise(a,refs);
 if(current.length>=expertiseLimit(a,refs)||!expertiseOptions(a).some(s=>norm(s)===norm(skill))||current.includes(norm(skill)))throw Error("La Maestria richiede una competenza già posseduta e una scelta disponibile.");
 return {maestria_abilita:[...current,norm(skill)]};
}
export function flashAvailable(a,refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id==="flash");
 try{return Boolean(f&&!classIncapacitated(a)&&!actionBlock(a,"reaction")&&featurePool(a,f).available>0);}catch{return false;}
}
export function luckyAvailable(a,refs=[]){const f=classFeatures(a,refs).find(r=>r.id==="lucky");try{return Boolean(f&&!classIncapacitated(a)&&featurePool(a,f).available>0);}catch{return false;}}
export function resolveCheck(a,{kind,ability,skill,roll,flash=false,luckyRoll="",keepOriginal=false},refs=[],dynamic){
 const contexts=gameClassContexts(a,refs);
 if(!contexts.length||contexts.some(c=>c.edition!=="2014"))throw Error("Regole della scheda non riconosciute.");
 if(!["skill","save","ability","initiative"].includes(kind))throw Error("Tipo di tiro non valido.");
 const key=kind==="skill"?skillAbilities[skill]:kind==="initiative"?"des":ability;
 if(!Object.hasOwn(aliases,key))throw Error("Scegli una caratteristica.");
 const d20=gameNumber(roll,20),s=gameNumber(dynamic?.status==="ready"?dynamic.scores?.[key]??a[key]:a[key],30);
 if(!d20||!s)throw Error("Inserisci il d20 e verifica la caratteristica in scheda.");
 const level=gameNumber(a.livello,20);if(!level)throw Error("Livello non valido.");
 const prof=2+Math.floor((level-1)/4),parts=[{label:aliases[key],value:mod(s)}];
 let proficient=false,expert=false;
 if(kind==="save"){
  const list=names(a.tiri_salvezza);
  proficient=classLevel(a,"monk",refs)>=14||classSaves[contexts[0].id]?.includes(key)||resilientAbility(a)===key||list.includes(key)||list.includes(aliases[key]);
 }else if(kind==="skill"){
  proficient=has(checkProfs(a),skill);
  expert=proficient&&learnedExpertise(a,refs).includes(norm(skill));
 }
 if(proficient)parts.push({label:expert?"Maestria":"Competenza",value:prof*(expert?2:1)});
 if(!proficient&&kind!=="save"){
  const bard=classLevel(a,"bard",refs)>=2,champion=contexts.find(c=>c.id==="fighter"&&c.level>=7&&["campione","champion"].includes(c.sub))&&["for","des","cos"].includes(key);
  if(bard||champion)parts.push({label:champion?"Atleta Straordinario":"Factotum",value:champion?Math.ceil(prof/2):Math.floor(prof/2)});
 }
 if(kind==="save"&&classLevel(a,"paladin",refs)>=6&&!a.effetti_attivi?.some?.(r=>r.kind==="condition"&&["incosciente","unconscious"].includes(norm(r.name)))&&String(a.pf_attuali)!=="0"){
  const car=gameNumber(dynamic?.status==="ready"?dynamic.scores?.car??a.car:a.car,30);
  if(car)parts.push({label:"Aura di Protezione",value:Math.max(1,mod(car))});
 }
 if(kind==="initiative"&&hasAdvanceFeat(a,"alert"))parts.push({label:"Allerta",value:5});
 let patch={},selected=d20;
 if(luckyRoll!==""){const extra=gameNumber(luckyRoll,20);if(!extra||!luckyAvailable(a,refs))throw Error("Punto fortuna o tiro aggiuntivo non disponibile.");selected=keepOriginal?d20:extra;patch=applyClassFeature(a,"lucky",{},refs);}
 const reliable=kind!=="save"&&proficient&&classLevel(a,"rogue",refs)>=11,die=reliable?Math.max(10,selected):selected;
 if(flash){
  if(!flashAvailable(a,refs))throw Error("Lampo di Genio non disponibile.");
  const intelligence=gameNumber(a.int,30);if(!intelligence)throw Error("Intelligenza non valida.");
  parts.push({label:"Lampo di Genio",value:mod(intelligence)});
  patch={...patch,...applyClassFeature({...a,...patch},"flash",{},refs)};
 }
 return {die,rolled:d20,total:die+parts.reduce((n,r)=>n+r.value,0),parts,patch};
}
