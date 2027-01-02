import {artificerCastingFocus} from "./artificerBase";
import {gameRuleset,turnState,actionBlock} from './turnActions';
import {knownSpell,availableSpellSlots} from './characterLivingCards';
import {classIncapacitated,spellClassCandidates} from './classFeatures';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {normalizeRuleName as norm} from './transformationState';
import {wildCasterChoices} from './wildSorcery';

// Xanathar 2017, Italian source pp.148–151. The resistance ends at the
// start of the next own turn; the stored rider expires at its end.
export const absorbTypes=['acido','freddo','fulmine','fuoco','tuono'];
const int=(v,min,max)=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max;
const named=c=>['assorbire elementi','absorb elements'].includes(norm(c?.name));
const triggerToken=Symbol('actual damage event');
export function verifiedAbsorbElements(card,catalog){
 if(!named(card)||catalog?.edition!=="2014")return null;
 const c=verifiedSpellMechanics(card,catalog),v=c?.attributes,p=v?.absorb_elements_verified;
 return named(card)&&reviewedSpellCandidates(card,catalog).length>0&&Number(v?.livello)===1&&JSON.stringify(p?.types)===JSON.stringify(absorbTypes)&&p?.sides===6&&p?.up===1&&p?.resistance==='next-turn'&&p?.rider==='first-melee-hit-next-turn'&&/^1 reazione\b/.test(norm(v.tempo_lancio))&&norm(v.durata)==='1 round'?c:null;
}
const focusValid=f=>Boolean(f&&['tool','infused','arcane-armor'].includes(f.kind)&&typeof f.id==='string'&&f.id.trim()&&f.id.length<=160&&typeof f.name==='string'&&f.name.trim()&&f.name.length<=300&&f.held===(f.kind!=='arcane-armor'));
export function validAbsorbElementsEvent(e){return Boolean(e?.version===1&&absorbTypes.includes(e.type)&&int(e.round,1,999998)&&int(e.slotLevel,1,9)&&int(e.triggerDamage,1,9999)&&["druid","ranger","sorcerer","wizard","artificer","fighter","rogue","bard","cleric","warlock","paladin","monk","barbarian"].includes(e.caster)&&(e.caster==="artificer"?focusValid(e.focus):e.focus===undefined));}
export function validAbsorbElementsEffect(row){return Boolean(row?.kind==='spell'&&named(row)&&row.source_card_id&&row.concentration===false&&row.mode==='rounds'&&[1,2].includes(row.remaining_rounds)&&validAbsorbElementsEvent(row.absorb_elements));}
function activeAbsorb(a,phase){
 const rows=(Array.isArray(a?.effetti_attivi)?a.effetti_attivi:[]).filter(validAbsorbElementsEffect);if(!rows.length)return null;
 const round=turnState(a).round;
 return rows.find(r=>r.absorb_elements.round+(phase==='rider'?1:0)===round&&r.remaining_rounds===(phase==='rider'?1:2))??null;
}
export const absorbResistance=a=>activeAbsorb(a,'resistance')?.absorb_elements.type??'';
export const absorbRider=a=>activeAbsorb(a,'rider');
export function absorbElementsAvailability(a,catalog,sourceRefs=[],dynamic){
 if(gameRuleset(a,sourceRefs)!=='2014'||classIncapacitated(a)||actionBlock(a,'reaction')||absorbResistance(a))return null;
 const card=(catalog?.baseSpells??[]).find(r=>verifiedAbsorbElements(r,catalog)&&knownSpell(a,r,{catalog,sourceRefs,dynamic}));
 if(!card)return null;
 const slots=availableSpellSlots(a,1),casters=spellClassCandidates(a,card,1,{catalog,sourceRefs,dynamic}).filter(c=>!c.feat&&c.maxKnownLevel>=1);
 return slots.length&&casters.length?{card,slots,casters}:null;
}
export function absorbElementsReactionOptions(a,{type,damage,slot,caster,outside,subtle=false},catalog,sourceRefs=[],dynamic){
 const plan=absorbElementsAvailability(a,catalog,sourceRefs,dynamic),chosen=plan?.slots.find(s=>s.index===Number(slot??plan.slots[0]?.index));
 const id=caster|| (plan?.casters.length===1?plan.casters[0].id:'');
 if(!plan||!chosen||!plan.casters.some(c=>c.id===id)||!absorbTypes.includes(norm(type))||!int(damage,1,9999)||typeof outside!=='boolean'||typeof subtle!=='boolean')throw Error('Assorbire Elementi: servono danno elementale effettivo, classe e slot disponibili.');
 const focus=id==="artificer"?artificerCastingFocus(a,sourceRefs):null;if(id==="artificer"&&!focus)throw Error("Assorbire Elementi da Artefice: impugna uno strumento competente o un oggetto infuso, oppure indossa l’Armatura Arcana.");
 const wild=wildCasterChoices(a,plan.card,{catalog,sourceRefs,dynamic});
 return {card:plan.card,options:{catalog,sourceRefs,dynamic,id:`tf:absorb-elements:${turnState(a).round}`,slot:chosen.index,reactionOutside:outside,...(subtle?{metamagic:"subtle"}:{}),...(wild.some(c=>c.id===id)?{wildCaster:id}:{}),absorbElements:{token:triggerToken,type:norm(type),damage,slotLevel:chosen.level,caster:id,...(focus?{focus}:{})}}};
}
export function absorbElementsCastPlan(a,card,options={}){
 const input=options.absorbElements,verified=gameRuleset(a,options.sourceRefs)==='2014'&&verifiedAbsorbElements(card,options.catalog);
 if(!verified){if(input)throw Error('Assorbire Elementi: serve la fonte verificata 2014.');return null;}
 if(input?.token!==triggerToken)throw Error('Assorbire Elementi: usa Registra danni e scegli la reazione sul danno elementale effettivo.');
 const slot=availableSpellSlots(a,1).find(r=>r.index===Number(options.slot));
 const result={version:1,type:input.type,round:turnState(a).round,slotLevel:slot?.level,triggerDamage:input.damage,caster:input.caster,...(input.focus?{focus:input.focus}:{})};
 if(result.caster==="artificer"&&JSON.stringify(artificerCastingFocus(a,options.sourceRefs))!==JSON.stringify(result.focus))throw Error("Assorbire Elementi: focus da Artefice non disponibile.");
 if(!validAbsorbElementsEvent(result)||slot.level!==input.slotLevel||options.ritual||options.specialCast||options.arcanum||options.invocation||options.warCaster||options.metamagic&&options.metamagic!=="subtle"||options.cartomancerAce||absorbResistance(a))throw Error('Assorbire Elementi: reazione o durata non valida.');
 return result;
}
export function absorbRiderPlan(a,{mode,outcome,outside=false}={}){
 const e=absorbRider(a);if(!e||mode!=='melee'||outside||!['hit','critical'].includes(outcome))return null;
 return {row:e,type:e.absorb_elements.type,slotLevel:e.absorb_elements.slotLevel,count:e.absorb_elements.slotLevel*(outcome==='critical'?2:1)};
}
export function resolveAbsorbRider(a,event,rolls,working=a){
 const p=absorbRiderPlan(a,event);
 if(!p){if(Array.isArray(rolls)&&rolls.length)throw Error('Assorbire Elementi: nessun primo colpo in mischia disponibile.');return null;}
 if(!Array.isArray(rolls)||rolls.length!==p.count||rolls.some(v=>!int(v,1,6)))throw Error(`Assorbire Elementi: registra i ${p.count}d6 del primo colpo in mischia.`);
 return {event:{type:p.type,slotLevel:p.slotLevel,rolls:[...rolls],total:rolls.reduce((x,y)=>x+y,0)},patch:{effetti_attivi:(working.effetti_attivi??a.effetti_attivi).filter(r=>r.id!==p.row.id)}};
}
export function validAbsorbRiderEvent(v,outcome){return Boolean(v&&absorbTypes.includes(v.type)&&int(v.slotLevel,1,9)&&['hit','critical'].includes(outcome)&&Array.isArray(v.rolls)&&v.rolls.length===v.slotLevel*(outcome==='critical'?2:1)&&v.rolls.every(r=>int(r,1,6))&&v.total===v.rolls.reduce((x,y)=>x+y,0));}

export function absorbSpellRiderMode(card,mechanics,catalog){return mechanics?.attributes?.attacco_incantesimo==='melee'&&reviewedSpellCandidates(card,catalog).length>0?'melee':null;}
export function resolveAbsorbSpellRider(a,card,mechanics,outcome,outside,options={},working=a){
 const mode=absorbSpellRiderMode(card,mechanics,options.catalog);
 if(mode==='melee'&&absorbRider(a)&&!outside&&!['miss','hit','critical'].includes(outcome))throw Error('Assorbire Elementi: registra l’esito effettivo dell’attacco in mischia con incantesimo.');
 if(mode==='melee'&&absorbRider(a)&&!outside&&options.metamagic==='twinned')throw Error('Assorbire Elementi: registra il primo colpo di questo incantesimo separatamente; più attacchi duplicati non ancora risolti automaticamente.');
 return resolveAbsorbRider(a,{mode,outcome,outside},options.absorbRolls,working);
}

export function absorbSequencePlan(a,events){
 for(const [index,event] of events.entries()){
  if(!event)continue;
  const plan=absorbRiderPlan(a,event);if(plan)return {...plan,index};
 }
 return null;
}
export function resolveAbsorbSequence(a,events,rolls,working=a){
 const p=absorbSequencePlan(a,events);
 if(rolls.some((r,i)=>i!==p?.index&&Array.isArray(r)&&r.length))throw Error('Assorbire Elementi: applica il danno solo al primo colpo in mischia.');
 if(!p)return null;
 return {index:p.index,...resolveAbsorbRider(a,events[p.index],rolls[p.index],working)};
}
