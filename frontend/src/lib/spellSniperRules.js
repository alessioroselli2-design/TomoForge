import {hasSpellSniper} from './spellTrainingFeats';
import {normalizeRuleName as norm} from './transformationState';
import {knownInvocations} from './warlockInvocations';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
// PHB (Italian owner edition) p.166: a spell attack doubles a numerical
// range; only ranged spell attacks ignore half and three-quarters cover.
// A touch/self range is not silently converted into a numerical distance.
const numericRange=v=>{const m=norm(v).match(/^(\d+(?:[.,]\d+)?)\s*(m|metri|ft|piedi)(?:\s|$)/);if(!m)return null;const n=Number(m[1].replace(',','.'));return n>0?{amount:n,unit:m[2],meters:n*(['ft','piedi'].includes(m[2])?0.3:1)}:null;};
export function spellSniperInfo(a,card,options={}){
 if(!hasSpellSniper(a,options.sourceRefs))return null;
 const verified=verifiedSpellMechanics(card,options.catalog),attack=verified?.attributes?.attacco_incantesimo;
 if(options.catalog?.edition!=='2014'||!reviewedSpellCandidates(card,options.catalog).length||!['melee','ranged'].includes(attack)||!verified.attributes?.tempo_lancio||!verified.attributes?.durata)return null;
 const spear=norm(card?.name)==='deflagrazione occulta'&&knownInvocations(a,options.sourceRefs).includes('spear');
 const range=numericRange(spear?'90 m':verified.attributes.gittata),distant=options.metamagic==='distant';
 return {attack,ignoreCover:attack==='ranged',range,meters:range?range.meters*2*(distant?2:1):null};
}
export function spellSniperRangeCard(a,card,options={}){
 const p=spellSniperInfo(a,card,{...options,metamagic:''});
 return p?.range?{...card,attributes:{...card.attributes,gittata:`${p.range.amount*2} ${p.range.unit}`}}:card;
}
const coverValues=['none','half','three-quarters','full'];
export function sniperTargetAC(plan,row,ac){
 if(!plan)return ac;
 if(plan.meters!==null){const distance=Number(row?.distance);if(String(row?.distance??'').trim()===''||!Number.isFinite(distance)||distance<0||distance>plan.meters)throw Error(`Cecchino Magico: distanza effettiva entro ${plan.meters} m.`);}
 if(plan.ignoreCover){const cover=row?.cover??'none';if(!coverValues.includes(cover)||cover==='full')throw Error('Cecchino Magico non può ignorare la copertura totale.');}
 return ac;
}
