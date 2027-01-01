import {gameClassContexts,spellClassCandidates,classIncapacitated} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {actionBlock,consumeTurnAction} from "./turnActions";
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const bounded=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,bonus:null,selfUsed:false,real:[]});
const patch=s=>({illusione_gioco:s});
const minorNames=["illusione minore","minor illusion"];
const objectSpells=["immagine silenziosa","silent image","immagine maggiore","major image","illusione programmata","programmed illusion","miraggio arcano","mirage arcane","terreno illusorio","hallucinatory terrain","camuffare se stesso","disguise self","sembrare","seeming","immagine proiettata","project image"];
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[\n;,]+/).map(x=>x.trim()).filter(Boolean):[];
const names=a=>[...list(a.incantesimi),...list(a.incantesimi_preparati),...list(a.trucchetti)].filter(k=>k&&(typeof k!=="object"||k.preparato!==false&&k.prepared!==false)).map(k=>norm(typeof k==="string"?k:k.nome??k.name));
export function illusionist(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["scuola di illusione","school of illusion","illusion"].includes(c.sub))??null;
}
export function illusionState(a={}){
 const s=a.illusione_gioco;if(s==null)return empty();
 if(s.version!==1||s.bonus!==null&&!validName(s.bonus)||typeof s.selfUsed!=="boolean"||!Array.isArray(s.real)||s.real.length>20||new Set(s.real.map(r=>r?.effectId)).size!==s.real.length||s.real.some(r=>!r||!validName(r.name)||typeof r.effectId!=="string"||!r.effectId||r.effectId.length>160||!validName(r.spell)||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>10))throw Error("Registro Scuola di Illusione non riconosciuto.");
 return s;
}
function spellLevel(card){const v=String(card?.attributes?.livello??"").trim().toLowerCase();if(v==="trucchetto")return 0;const m=v.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/);return m?Number(m[1]):null;}
function wizardCantrip(a,card,options){
 return spellLevel(card)===0&&reviewedSpellCandidates(card,options.catalog).length>0&&spellClassCandidates(a,verifiedSpellMechanics(card,options.catalog),0,{...options,learning:true}).some(c=>c.id==="wizard");
}
export function illusionBonusPlan(a,card,options={}){
 if(!illusionist(a,options.sourceRefs)||!card||!wizardCantrip(a,card,options))return null;
 const s=illusionState(a),known=names(a),minorKnown=known.some(n=>minorNames.includes(n)),isMinor=minorNames.includes(norm(card.name));
 if(s.bonus)return {granted:norm(s.bonus)===norm(card.name),choose:false,automatic:false};
 if(!minorKnown)return {granted:isMinor,choose:false,automatic:isMinor};
 return {granted:false,choose:!known.includes(norm(card.name))&&!isMinor,automatic:false};
}
export function illusionBonusCantrip(a,card,options={}){return illusionBonusPlan(a,card,options)?.granted===true;}
export function recordAutomaticIllusionBonus(a,card,options={}){
 const plan=illusionBonusPlan(a,card,options);
 return plan?.automatic?patch({...illusionState(a),bonus:card.name}):{};
}
export function chooseIllusionBonus(a,card,options={}){
 if(!illusionBonusPlan(a,card,options)?.choose)throw Error("Scegli un trucchetto da Mago verificato e non ancora conosciuto, come alternativa a Illusione Minore.");
 return patch({...illusionState(a),bonus:card.name});
}
function verifiedIllusion(card,catalog){
 const checked=verifiedSpellMechanics(card,catalog),level=spellLevel(checked);
 return level!==null&&reviewedSpellCandidates(card,catalog).length&&["illusione","illusion"].includes(norm(checked?.attributes?.scuola))?{name:card.name,level}:null;
}
export function illusionSpellProvenance(a,card,catalog,rules,options={}){
 const ref=verifiedIllusion(card,catalog);if(!ref){if(options.minorIllusion)throw Error("Illusione Minore verificata non disponibile.");return null;}
 const c=illusionist(a,options.sourceRefs),minor=Boolean(c&&ref.level===0&&minorNames.includes(norm(card.name)));
 const malleable=rules.mode==="rounds"&&rules.rounds>=10||rules.mode==="manual"&&/permanent|permanente|dissolv|dispel|dissipat/.test(norm(rules.duration));
 const objectCapable=ref.level>=1&&objectSpells.includes(norm(card.name));
 const input=options.minorIllusion;
 let depiction=null;
 if(input){
  if(!minor)throw Error("Suono e immagine simultanei sono disponibili solo per Illusione Minore Migliorata.");
  const image=String(input.image??"").trim(),sound=String(input.sound??"").trim();
  if(image.length>200||sound.length>200||image&&(!bounded(input.cm,150)||Number(input.cm)<=0)||!image&&!sound)throw Error("Indica il suono e/o l’immagine di un oggetto entro un cubo di 1,5 m.");
  depiction={image,sound,cm:image?Number(input.cm):null};
 }
 if(!malleable&&!objectCapable&&!minor)return null;
 return {version:1,...ref,malleable:Boolean(malleable),objectCapable,minor,depiction,lastChanged:null,realUsed:false};
}
export function validIllusionEffect(row){
 const r=row?.illusion_verified;
 return row?.kind==="spell"&&r?.version===1&&validName(r.name)&&r.name===row.name&&Number.isInteger(r.level)&&r.level>=0&&r.level<=9&&typeof r.malleable==="boolean"&&typeof r.objectCapable==="boolean"&&(!r.objectCapable||r.level>=1&&objectSpells.includes(norm(r.name)))&&typeof r.minor==="boolean"&&(!r.minor||r.level===0&&minorNames.includes(norm(r.name)))&&typeof r.realUsed==="boolean"&&(r.lastChanged===null||typeof r.lastChanged==="string"&&r.lastChanged.length<=200)&&(r.depiction===null||r.minor&&typeof r.depiction?.image==="string"&&r.depiction.image.length<=200&&typeof r.depiction.sound==="string"&&r.depiction.sound.length<=200&&(r.depiction.image?bounded(r.depiction.cm,150)&&r.depiction.cm>0:r.depiction.cm===null));
}
export function malleableIllusion(a,id,input={},refs=[]){
 const c=illusionist(a,refs),rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id),description=String(input.description??"").trim();
 if(!c||c.level<6||!validIllusionEffect(row)||!row.illusion_verified.malleable||classIncapacitated(a)||actionBlock(a,"action"))throw Error("Illusioni Duttili richiede un’illusione attiva verificata con durata iniziale di almeno un minuto e un’azione libera.");
 if(!description||description.length>200||input.visible!==true||input.parameters!==true)throw Error("Descrivi la modifica reale dell’illusione visibile, nei normali parametri dell’incantesimo.");
 return {...consumeTurnAction(a,"action"),effetti_attivi:rows.map(r=>r===row?{...r,illusion_verified:{...r.illusion_verified,lastChanged:description},...(r.visual_illusion?{visual_illusion:{...r.visual_illusion,description}}:{})}:r)};
}
export function illusorySelfAvailable(a,refs=[]){
 return Boolean(illusionist(a,refs)?.level>=10&&!illusionState(a).selfUsed&&!classIncapacitated(a)&&!actionBlock(a,"reaction"));
}
export function illusorySelf(a,kind,refs=[]){
 if(!illusorySelfAvailable(a,refs)||typeof kind!=="string"||!kind.includes("hit"))throw Error("Sosia Illusorio richiede un attacco effettivo contro di te e una reazione disponibile.");
 return {...consumeTurnAction(a,"reaction"),...patch({...illusionState(a),selfUsed:true})};
}
export function illusoryReality(a,id,input={},refs=[]){
 const c=illusionist(a,refs),rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id),name=String(input.name??"").trim(),s=illusionState(a);
 if(!c||c.level<14||!validIllusionEffect(row)||!row.illusion_verified.objectCapable||row.illusion_verified.realUsed||classIncapacitated(a)||actionBlock(a,"bonus")||s.real.length>=20)throw Error("Realtà Illusoria richiede un’illusione attiva idonea, non ancora utilizzata, e un’azione bonus disponibile.");
 if(!validName(name)||input.depicted!==true||input.nonmagical!==true||input.inanimate!==true)throw Error("Indica l’oggetto inanimato e non magico realmente rappresentato nell’illusione.");
 return {...consumeTurnAction(a,"bonus"),...patch({...s,real:[...s.real,{name,effectId:id,spell:row.name,remaining:10}]}),effetti_attivi:rows.map(r=>r===row?{...r,illusion_verified:{...r.illusion_verified,realUsed:true}}:r)};
}
export function elapseIllusion(a,rounds,rest=""){
 if(a.illusione_gioco==null)return {};
 const s=illusionState(a);
 return patch({...s,selfUsed:rest?false:s.selfUsed,real:s.real.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))});
}
