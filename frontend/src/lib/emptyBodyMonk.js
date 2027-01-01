import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from './classFeatures';
import {activeEffects,cardSpellLevel,spellCastingTime,castingTimeRounds,spellDefaults} from './characterLivingCards';
import {reviewedSpellCandidates} from './verifiedSpellMechanics';
import {consumeTurnAction,actionBlock} from './turnActions';
import {kiActionPatch} from './optionalMonk';
import {activePolymorph} from './shapechanger';
import {activeWildForm} from './wildShapeRules';
import {normalizeRuleName as norm} from './transformationState';
// Owner PHB Italian physical page 92, Corpo Vuoto.
const id='tf:monk-empty-body';
export const monkLevel2014=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==='monk'&&c.edition==='2014')?.level??0;
const eligible=(a,refs=[])=>monkLevel2014(a,refs)>=18&&!activePolymorph(a)&&!activeWildForm(a);
export function validEmptyBodyEffect(r){return Boolean(r?.id===id&&r.kind==='feature'&&r.name==='Corpo Vuoto'&&r.concentration===false&&r.mode==='rounds'&&Number.isInteger(r.remaining_rounds)&&r.remaining_rounds>=1&&r.remaining_rounds<=10&&r.emptyBody===true);}
export function emptyBodyActive(a,refs=[]){return eligible(a,refs)&&activeEffects(a).some(validEmptyBodyEffect);}
export function emptyBodyInfo(a,refs=[]){
 if(!eligible(a,refs))return null;
 const feature=classFeatures(a,refs).find(f=>f.id==='ki');
 if(!feature)return null;
 const pool=featurePool(a,feature);
 return {feature,pool,active:emptyBodyActive(a,refs)};
}
export function enterEmptyBody(a,refs=[]){
 const info=emptyBodyInfo(a,refs);
 if(!info||info.active||info.pool.available<4||classIncapacitated(a)||actionBlock(a,'action'))throw Error('Corpo Vuoto: Monaco di livello 18, azione e 4 punti Ki disponibili.');
 const rows=activeEffects(a);if(rows.length>=50)throw Error('Troppi effetti attivi.');
 const row={id,kind:'feature',name:'Corpo Vuoto',concentration:false,mode:'rounds',remaining_rounds:10,note:'Invisibile e resistente a tutti i danni tranne forza.',duration_label:'1 minuto',emptyBody:true};
 const patch={...consumeTurnAction(a,'action'),...adjustClassPool(a,info.feature,4),effetti_attivi:[...rows,row]};
 return {...patch,...kiActionPatch(a,patch,'action',refs)};
}
export function restEmptyBody(a){
 if(!a.effetti_attivi?.some?.(r=>r?.id===id))return {};
 return {effetti_attivi:activeEffects(a).filter(r=>r.id!==id)};
}
// Only the verified imported Astral Projection (1 h, special duration),
// no material components, no accompanying creatures, no slot.
export function emptyBodyProjectionPlan(a,card,options={}){
 if(!eligible(a,options.sourceRefs)||!card||!['proiezione astrale','astral projection'].includes(norm(card.name))||cardSpellLevel(card)!==9||options.catalog?.edition!=='2014')return null;
 const match=reviewedSpellCandidates(card,options.catalog).find(r=>cardSpellLevel(r)===9&&castingTimeRounds(spellCastingTime(r))===600&&spellDefaults(r).mode==='manual'&&!spellDefaults(r).concentration);
 if(!match)return null;
 const feature=classFeatures(a,options.sourceRefs).find(f=>f.id==='ki');if(!feature)return null;
 const pool=featurePool(a,feature);
 return {feature,cost:8,available:Math.floor(pool.available/8),total:Math.floor(pool.total/8),emptyBodyAstral:true};
}
