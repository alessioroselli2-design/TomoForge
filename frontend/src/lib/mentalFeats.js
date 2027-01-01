import {effectiveAbilityScore} from "./effectiveAbility";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {classFeatures,featurePool,classIncapacitated} from "./classFeatures";
const keys={"contaminazione fatata":"fey-touched","fey touched":"fey-touched","contaminazione ombrosa":"shadow-touched","shadow touched":"shadow-touched","telecinesi":"telekinetic","telekinetic":"telekinetic","telepatia":"telepathic","telepathic":"telepathic"};
export const mentalFeatKey=name=>keys[norm(name)]??null;
const labels={"fey-touched":"Contaminazione Fatata","shadow-touched":"Contaminazione Ombrosa",telekinetic:"Telecinesi",telepathic:"Telepatia"};
const abilities=["int","sag","car"],levelOf=r=>{const m=String(r?.attributes?.livello??"").match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/i);return /^trucchetto$/i.test(String(r?.attributes?.livello))?0:m?Number(m[1]):null;};
const school=r=>norm(r?.attributes?.scuola??r?.attributes?.school);
const spellId=r=>r?.reference_ids?.[0]??r?.reference_id??r?.id;
const spellKey=name=>norm(name).replace(/[’']/g," ");
const fixed={"fey-touched":{name:"Passo Velato",aliases:["passo velato","misty step"],level:2},"shadow-touched":{name:"Invisibilità",aliases:["invisibilita","invisibility"],level:2},telepathic:{name:"Individuazione dei Pensieri",aliases:["individuazione dei pensieri","individuare pensieri","detect thoughts"],level:2},telekinetic:{name:"Mano Magica",aliases:["mano magica","mage hand"],level:0}};
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const catalogRows=catalog=>[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])];
const allowedSchool=(key,r)=>key==="fey-touched"?["ammaliamento","divinazione","enchantment","divination"].includes(school(r)):key==="shadow-touched"?["illusione","necromanzia","illusion","necromancy"].includes(school(r)):false;
export function mentalFeatOptions(name,catalog){
 const k=mentalFeatKey(name),seen=new Set();if(catalog?.edition!=="2014")return [];
 return catalogRows(catalog).filter(r=>r.name&&spellId(r)&&levelOf(r)===1&&allowedSchool(k,r)&&reviewedSpellCandidates(r,catalog).length&&!seen.has(spellKey(r.name))&&seen.add(spellKey(r.name))).map(r=>({id:spellId(r),name:r.name,school:r.attributes?.scuola??r.attributes?.school}));
}
export function mentalFeatFixed(name,catalog){
 const k=mentalFeatKey(name),f=fixed[k];return f?catalogRows(catalog).find(r=>f.aliases.includes(spellKey(r.name))&&levelOf(r)===f.level&&reviewedSpellCandidates(r,catalog).length)??null:null;
}
export function mentalFeatRows(a){
 const talents=Array.isArray(a.talenti)?a.talenti:[];
 return talents.flatMap(t=>{const k=mentalFeatKey(typeof t==="string"?t:t?.nome??t?.name);return k&&abilities.includes(t?.caratteristica)?[{...t,key:k,label:labels[k]}]:[];});
}
export function mentalFeatScores(a,key,dynamic){const row=mentalFeatRows(a).find(r=>r.key===key),score=effectiveAbilityScore(a,row?.caratteristica,dynamic),level=int(a.livello,1,20);if(!row||score===null||level===null)return null;const mod=Math.floor((score-10)/2),pb=2+Math.floor((level-1)/4);return {row,ability:row.caratteristica,dc:8+pb+mod,attack:pb+mod};}
export function mentalFeatResources(a,refs=[]){
 if(gameRuleset(a,refs)!=="2014")return [];
 return mentalFeatRows(a).flatMap(r=>r.key==="telekinetic"?[]:[{id:"feat-"+r.key+"-fixed",label:r.label+" · "+fixed[r.key].name,level:1,total:1,recovery:"lungo",mode:"spell-event"},...(r.incantesimo_talento&&["fey-touched","shadow-touched"].includes(r.key)?[{id:"feat-"+r.key+"-choice",label:r.label+" · "+r.incantesimo_talento.name,level:1,total:1,recovery:"lungo",mode:"spell-event"}]:[])]);
}
export function mentalFeatSpellPlan(a,card,options={}){
 const catalog=options.catalog;if(gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,catalog).length)return null;
 for(const row of mentalFeatRows(a)){
  const f=fixed[row.key],level=levelOf(card),isFixed=f.aliases.includes(spellKey(card.name))&&f.level===level;
  const chosen=row.incantesimo_talento,choice=!isFixed&&level===1&&chosen&&spellKey(chosen.name)===spellKey(card.name)&&reviewedSpellCandidates(card,catalog).some(r=>allowedSchool(row.key,r));
  if(!isFixed&&!choice)continue;
  const scores=mentalFeatScores(a,row.key,options.dynamic);if(!scores)return null;
  if(row.key==="telekinetic")return {...scores,cantrip:true};
  const feature=classFeatures(a,options.sourceRefs).find(r=>r.id==="feat-"+row.key+(isFixed?"-fixed":"-choice"));if(!feature)return null;
  return {...scores,feature,...featurePool(a,feature),cantrip:false};
 }
 return null;
}
export function telekineticPush(a,{target,distance,visible,willing,save,direction}={},refs=[]){
 const p=mentalFeatScores(a,"telekinetic"),n=int(save,-30,99);
 if(gameRuleset(a,refs)!=="2014"||!p||classIncapacitated(a)||actionBlock(a,"bonus")||!text(target)||!meters(distance,9)||visible!==true||typeof willing!=="boolean"||!willing&&n===null||!["toward","away"].includes(direction))throw Error("Telecinesi: azione bonus, creatura visibile entro 9 m, TS Forza reale (può fallire volontariamente).");
 const moved=willing||n<p.dc;
 return {...consumeTurnAction(a,"bonus"),telecinesi_gioco:{target:target.trim(),dc:p.dc,save:willing?null:n,moved,direction,distance:moved?1.5:0,round:turnState(a).round}};
}
export function telepathicSpeech(a,{target,distance,visible,sharedLanguage,language}={},refs=[]){
 if(gameRuleset(a,refs)!=="2014"||!mentalFeatScores(a,"telepathic")||classIncapacitated(a)||!text(target)||!meters(distance,18)||visible!==true||sharedLanguage!==true||!text(language))throw Error("Telepatia: creatura visibile entro 18 m che conosce la lingua usata; non può rispondere grazie a questo talento.");
 return {telepatia_gioco:{target:target.trim(),language:language.trim(),distance:Number(distance),round:turnState(a).round}};
}
export function mentalFeatUnconfigured(a){
 const list=Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/).filter(Boolean):[];
 return list.flatMap((t,index)=>{const name=typeof t==="string"?t:t?.nome??t?.name,key=mentalFeatKey(name);return key&&(!abilities.includes(t?.caratteristica)||["fey-touched","shadow-touched"].includes(key)&&!t?.incantesimo_talento)?[{index,name,key}]:[];});
}
export function configureMentalFeat(a,{index,ability,spell}={},catalog,refs=[]){
 const row=mentalFeatUnconfigured(a).find(r=>r.index===int(index,0,999)),list=Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/).filter(Boolean):[];
 if(gameRuleset(a,refs)!=="2014"||!row||!abilities.includes(ability)||!mentalFeatFixed(row.name,catalog))throw Error("Scegli la caratteristica precedentemente scelta per il talento già posseduto, senza incrementare di nuovo il punteggio.");
 const old=list[row.index],chosen=["fey-touched","shadow-touched"].includes(row.key)?mentalFeatOptions(row.name,catalog).find(r=>r.id===spell):null;
 if(["fey-touched","shadow-touched"].includes(row.key)&&!chosen)throw Error("Indica l’incantesimo di 1° livello già scelto per il talento.");
 const next={...(typeof old==="object"?old:{}),nome:row.name,automazione:row.key,caratteristica:ability,...(chosen?{incantesimo_talento:{reference_id:chosen.id,name:chosen.name,school:chosen.school}}:{})};
 return {talenti:list.map((t,i)=>i===row.index?next:t)};
}
