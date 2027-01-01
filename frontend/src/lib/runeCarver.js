import {effectiveAbilityScore} from "./effectiveAbility";
import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset} from "./turnActions";
import {classSpellcasting,classState,classFeatures,featurePool} from "./classFeatures";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {equipmentInventory,equipmentState} from "./characterEquipment";
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const names=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[];
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const nameOf=v=>typeof v==="string"?v:v?.nome??v?.name;
const abilities=["int","sag","car"];
// Bigby Italian owner p.18–19, exact spell names only.
export const runeCarverRunes={
 friend:{name:"Amico",spell:"Parlare con gli Animali"},hill:{name:"Collina",spell:"Bacche Benefiche"},dragon:{name:"Drago",spell:"Globo Cromatico"},fire:{name:"Fuoco",spell:"Mani Brucianti"},frost:{name:"Gelo",spell:"Armatura di Agathys"},mountain:{name:"Montagna",spell:"Intralciare"},death:{name:"Morte",spell:"Infliggi Ferite"},fog:{name:"Nebbia",spell:"Nube di Nebbia"},enemy:{name:"Nemico",spell:"Camuffare Se Stesso"},stone:{name:"Pietra",spell:"Santuario"},king:{name:"Re",spell:"Comando"},storm:{name:"Tempesta",spell:"Onda Tonante"},journey:{name:"Viaggio",spell:"Passo Veloce"}
};
const understand="Comprensione dei Linguaggi";
const levelOf=c=>Number(String(c?.attributes?.livello??"").match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/i)?.[1]);
const quota=level=>{const n=int(level,1,20);return n===null?0:Math.floor((2+Math.floor((n-1)/4))/2);};
export function runeCarverRow(a,refs=[]){return gameRuleset(a,refs)==="2014"?names(a).find(t=>["forgiarune","rune carver","rune shaper"].includes(key(nameOf(t))))??null:null;}
function actualSpell(catalog,name){
 if(catalog?.edition!=="2014")return null;
 return [...(catalog.runeCarverSpells??[]),...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])].find(c=>key(c.name)===key(name)&&levelOf(c)===1&&c.source?.edition==="2014"&&reviewedSpellCandidates(c,catalog).length)??null;
}
export function runeCarverRuneOptions(catalog){
 return Object.entries(runeCarverRunes).filter(([,r])=>actualSpell(catalog,r.spell)).map(([id,r])=>({id,...r}));
}
export function runeCarverEligible(a,catalog,targetTotal=a.livello,refs=[]){
 return gameRuleset(a,refs)==="2014"&&catalog?.edition==="2014"&&(classSpellcasting(a,refs).some(c=>c.id!=="warlock")||["intagliatore di rune","rune carver"].includes(key(a.background)))&&Boolean(actualSpell(catalog,understand))&&quota(targetTotal)>0&&runeCarverRuneOptions(catalog).length>=quota(targetTotal);
}
export function runeCarverSelection(a,catalog,choice,targetTotal=a.livello,refs=[]){
 const options=runeCarverRuneOptions(catalog),runes=choice.runeChoices;
 if(!runeCarverEligible(a,catalog,targetTotal,refs)||!abilities.includes(choice.runeAbility)||!Array.isArray(runes)||runes.length!==quota(targetTotal)||new Set(runes).size!==runes.length||runes.some(k=>!options.some(r=>r.id===k)))throw Error("Forgiarune: scegli la caratteristica e il numero di rune distinte e verificate consentito dal bonus competenza.");
 return {caratteristica_rune:choice.runeAbility,rune_conosciute:runes,rune_livello: Number(targetTotal)};
}
export function runeCarverInfo(a,refs=[],dynamic){
 const row=runeCarverRow(a,refs);if(!row)return null;
 const n=int(a.livello,1,20),ability=row?.caratteristica_rune,score=effectiveAbilityScore(a,ability,dynamic);
 const known=Array.isArray(row?.rune_conosciute)?row.rune_conosciute:[],cap=quota(n);
 if(new Set(known).size!==known.length||known.some(k=>!Object.hasOwn(runeCarverRunes,k))||known.length>cap)throw Error("Rune conosciute non riconosciute.");
 return {row,level:n,ability:abilities.includes(ability)?ability:null,known,quota:cap,dc:n!==null&&score!==null&&abilities.includes(ability)?8+2+Math.floor((n-1)/4)+Math.floor((score-10)/2):null,attack:n!==null&&score!==null&&abilities.includes(ability)?2+Math.floor((n-1)/4)+Math.floor((score-10)/2):null,configured:abilities.includes(ability)&&known.length===cap};
}
const replaceRow=(a,p,values)=>({talenti:names(a).map(t=>t===p.row?{...(typeof t==="object"?t:{}),nome:nameOf(t),automazione:"rune-carver",...values}:t)});
export function configureRuneCarver(a,catalog,choice,refs=[]){
 const p=runeCarverInfo(a,refs);if(!p||p.configured)throw Error("Forgiarune già configurato.");
 const values=runeCarverSelection(a,catalog,choice,p.level,refs);
 if(p.ability&&values.caratteristica_rune!==p.ability||p.known.some(k=>!values.rune_conosciute.includes(k)))throw Error("Mantieni caratteristica e rune già conosciute; aggiungi soltanto le nuove.");
 return replaceRow(a,p,{...values,rune_livello:p.ability&&int(p.row.rune_livello,1,20)!==null?p.row.rune_livello:values.rune_livello});
}
export function changeRuneCarverRune(a,{from,to}={},catalog,refs=[]){
 const p=runeCarverInfo(a,refs),last=int(p?.row?.rune_livello,1,20);
 if(!p?.configured||last===null||p.level<=last||!p.known.includes(from)||p.known.includes(to)||!runeCarverRuneOptions(catalog).some(r=>r.id===to))throw Error("Al nuovo livello puoi sostituire una sola runa conosciuta con un’altra verificata.");
 return replaceRow(a,p,{rune_conosciute:p.known.map(k=>k===from?to:k),rune_livello:p.level});
}
function state(a){
 const s=a.forgiarune_gioco;
 if(s==null)return {version:1,engraved:false,items:[]};
 if(s.version!==1||typeof s.engraved!=="boolean"||!Array.isArray(s.items)||s.items.length>3||s.items.some(r=>!Object.hasOwn(runeCarverRunes,r.rune)||typeof r.id!=="string"||!r.id||typeof r.name!=="string"||!r.name)||new Set(s.items.map(r=>r.rune)).size!==s.items.length||new Set(s.items.map(r=>r.id)).size!==s.items.length)throw Error("Oggetti runici salvati non riconosciuti.");
 return s;
}
export function runeCarverState(a){return state(a);}
function inventoryId(entry,index){return typeof entry==="object"&&(entry.card_id??entry.reference_id)?String(entry.card_id??entry.reference_id):"inventory:"+index+":"+key(nameOf(entry));}
export function runeCarverObjects(a,catalog){
 const records=[...(catalog?.weapons??[]),...(catalog?.gear??[])];
 return equipmentInventory(a).flatMap((entry,index)=>{
  const name=nameOf(entry);if(!name||typeof name!=="string"||entry?.magico===true||entry?.magical===true)return [];
  const verified=entry?.magico===false||entry?.magical===false||(!entry?.card_id&&records.some(r=>r.source?.edition==="2014"&&key(r.name)===key(name)));
  return [{id:inventoryId(entry,index),name,verified}];
 });
}
export function engraveRuneCarver(a,choices,catalog,refs=[]){
 const p=runeCarverInfo(a,refs),s=state(a),objects=runeCarverObjects(a,catalog);
 if(!p?.configured||!classState(a).long||s.engraved||!Array.isArray(choices)||choices.length>p.known.length||new Set(choices.map(r=>r.rune)).size!==choices.length||new Set(choices.map(r=>r.id)).size!==choices.length||choices.some(r=>!p.known.includes(r.rune)||!runeCarverRuneOptions(catalog).some(x=>x.id===r.rune)||!objects.some(x=>x.id===r.id&&(x.verified||r.nonmagical===true))))throw Error("Alla fine del riposo lungo incidi le rune scelte su oggetti distinti realmente non magici.");
 return {forgiarune_gioco:{version:1,engraved:true,items:choices.map(r=>({rune:r.rune,id:r.id,name:objects.find(x=>x.id===r.id).name}))}};
}
function carried(a,r){
 const inventory=equipmentInventory(a),equipped=Object.values(equipmentState(a));
 return inventory.some((entry,i)=>inventoryId(entry,i)===r.id&&key(nameOf(entry))===key(r.name))||equipped.some(e=>e.card_id===r.id&&key(e.name)===key(r.name))||r.id.startsWith("inventory:")&&inventory.filter(entry=>key(nameOf(entry))===key(r.name)).length===1;
}
export function runeCarverResources(a,refs=[]){
 const p=runeCarverInfo(a,refs);if(!p?.ability)return [];
 return [{id:"rune-carver-understand",label:"Forgiarune · Comprensione dei Linguaggi",level:1,total:1,recovery:"lungo",mode:"spell-event"},...[...new Set([...p.known,...state(a).items.map(r=>r.rune)])].map(k=>({id:"rune-carver-"+k,label:"Forgiarune · Runa "+runeCarverRunes[k].name,level:1,total:1,recovery:"lungo",mode:"spell-event"}))];
}
export function runeCarverSpellPlan(a,card,options={}){
 const p=runeCarverInfo(a,options.sourceRefs,options.dynamic);if(!p||p.dc===null||levelOf(card)!==1||!actualSpell(options.catalog,card.name)||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const s=state(a),r=s.items.find(r=>key(runeCarverRunes[r.rune].spell)===key(card.name)&&carried(a,r));
 const k=key(card.name)===key(understand)?"understand":r?.rune;
 if(!k)return null;
 const f=classFeatures(a,options.sourceRefs).find(f=>f.id==="rune-carver-"+k);if(!f)return null;
 return {row:{key:"rune-carver-"+k,label:f.label},feature:f,...featurePool(a,f),ability:p.ability,dc:p.dc,attack:p.attack,cantrip:false,rune:k,object:r?.name,materialFree:k!=="understand"};
}
export function runeCarverRest(a,rest){
 return rest==="lungo"&&a.forgiarune_gioco!=null?{forgiarune_gioco:{version:1,engraved:false,items:[]}}:{};
}
