import {wizardPhysicalBookState} from "./spellbookRules";
import {tashaOriginKnown} from "./tashaSorcery";
import {lunarKnown} from "./lunarSorcery";
import {gameClassContexts,subclassSpellAccess,optionalSpellListsEnabled} from './classFeatures';
import {clericGrantedCantrip} from './clericDomainRules';
import {spellTrainingOptions} from './spellTrainingFeats';
import {normalizeRuleName as norm} from './transformationState';
const key=v=>norm(v).replace(/[^a-z0-9]+/g,' ').trim();
const name=r=>typeof r==='string'?r:r?.nome??r?.name;
const id=r=>r?.reference_ids?.[0]??r?.reference_id??r?.id;
const ASI=[4,8,12,16,19];
// Owner Italian Tasha pp.31 (Cleric), 36 (Druid), 28 (Bard). Optional campaign benefit
// selects one cantrip learned through that class, independent of the ASI or feat.
export function versatileCantripOptions(a,catalog,className,nextLevel,refs=[]){
 const c=gameClassContexts(a,refs).find(r=>r.name===className&&r.edition==='2014'&&['cleric','druid','bard','sorcerer'].includes(r.id)&&r.level+1===Number(nextLevel));
 if(!c||!ASI.includes(Number(nextLevel)))return {from:[],to:[]};
 return classCantripOptions(a,catalog,c,refs);
}
function classCantripOptions(a,catalog,c,refs=[]){
 if(!c||catalog?.edition!=='2014'||!Array.isArray(a.incantesimi))return {from:[],to:[]};
 const available=spellTrainingOptions(catalog,c.id,0,false,false,optionalSpellListsEnabled(a,c.id)),raw=[...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])];
 const automatic=spell=>{const card=raw.find(r=>id(r)===spell.id);return card&&(subclassSpellAccess(a,card,0,{catalog,sourceRefs:refs}).some(r=>r.mode==='prepared'&&key(r.parent)===key(c.name))||c.id==='cleric'&&clericGrantedCantrip(a,card,{catalog,sourceRefs:refs})||c.id==='sorcerer'&&(tashaOriginKnown(a,card,{catalog,sourceRefs:refs})||lunarKnown(a,card,{catalog,sourceRefs:refs})));};
 const oldNames=a.incantesimi.filter(r=>typeof r==='string'||r&&!r.classe_incantatrice||r?.classe_incantatrice===c.id).map(r=>key(name(r)));
 const otherLegacy=[...(Array.isArray(a.trucchetti)?a.trucchetti:[]),...(Array.isArray(a.incantesimi_preparati)?a.incantesimi_preparati:[])].filter(r=>typeof r==='string'||r&&!r.classe_incantatrice||r?.classe_incantatrice===c.id).map(r=>key(name(r)));
 const from=a.incantesimi.flatMap((r,index)=>{if(!r||typeof r!=='object'||r.classe_incantatrice!==c.id||Object.hasOwn(r,'livello_segreti')||String(r.livello_incantesimo??'').trim()!=='0'||r.preparato===false||r.prepared===false||oldNames.filter(n=>n===key(name(r))).length!==1||otherLegacy.includes(key(name(r))))return [];const spell=available.find(s=>key(s.name)===key(name(r)));return spell&&!automatic(spell)?[{index:String(index),name:spell.name}]:[];});
 const to=available.filter(s=>!oldNames.includes(key(s.name))&&!otherLegacy.includes(key(s.name))&&!automatic(s)).map(s=>({id:s.id,name:s.name}));
 return {classId:c.id,from,to};
}
export function versatileCantripPatch(a,catalog,className,nextLevel,choice={},refs=[]){
 if(String(choice.cantripFrom??'').trim()===''&&String(choice.cantripTo??'').trim()==='')return {};
 const p=versatileCantripOptions(a,catalog,className,nextLevel,refs);
 return classCantripPatch(a,catalog,p,choice);
}
function classCantripPatch(a,catalog,p,choice){
 const from=p.from.find(r=>r.index===String(choice.cantripFrom)),to=p.to.find(r=>r.id===choice.cantripTo);
 if(!from||!to)throw Error('Scegli un trucchetto appreso tramite questa classe e un altro della sua lista verificata.');
 const card=[...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])].find(r=>id(r)===to.id),ref=card?.reference_ids?.[0]??card?.reference_id;
 if(!card)throw Error('Riferimento del nuovo trucchetto non disponibile.');
 return {incantesimi:a.incantesimi.map((r,i)=>i===Number(from.index)?{nome:to.name,classe_incantatrice:p.classId,livello_incantesimo:0,...(ref?{reference_id:ref}:{card_id:card.id})}:r)};
}

// Tasha Italian p52: after a long rest, consulting the wizard's spellbook
// permits exactly one class-learned wizard cantrip replacement.
export const wizardFormulaEligible=(a,refs=[])=>gameClassContexts(a,refs).some(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=3);
export function wizardFormulaToggle(a,enabled,refs=[]){
 if(typeof enabled!=="boolean"||!wizardFormulaEligible(a,refs))throw Error("Formule dei Trucchetti richiede almeno 3 livelli da Mago.");
 return {formule_trucchetti_gioco:enabled};
}
export function wizardFormulaOptions(a,catalog,refs=[]){
 const c=gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=3);
 if(a.formule_trucchetti_gioco!==true||!c)return {from:[],to:[]};
 return classCantripOptions(a,catalog,c,refs);
}
export function wizardFormulaRestPatch(a,rest,catalog,choice={},refs=[]){
 if(String(choice?.cantripFrom??"").trim()===""&&String(choice?.cantripTo??"").trim()==="")return {};
 if(rest!=="lungo"||choice.consulted!==true||!wizardPhysicalBookState(a).present||!wizardFormulaEligible(a,refs)||a.formule_trucchetti_gioco!==true)throw Error("Formule dei Trucchetti: completa il riposo lungo e consulta il tuo libro degli incantesimi.");
 return classCantripPatch(a,catalog,wizardFormulaOptions(a,catalog,refs),choice);
}
