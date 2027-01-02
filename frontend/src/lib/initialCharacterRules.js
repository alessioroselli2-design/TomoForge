import {exhaustionHPMarker,exhaustionClampPatch,rawExhaustionLevel2014} from "./exhaustionRules";
import {movementBaseMarker} from "./classMovementSpeed";
import {classHitDie,classSlots,gameClassContexts,missingCastingSummary} from './classFeatures';
import {draconicLevel} from './sorcererOrigins';
import {hasAdvanceFeat} from './abilityAdvance';
import {hillDwarfHitPointBonus} from './racialHitPoints';

const missing=v=>v==null||typeof v==='string'&&!v.trim();
const validScore=v=>/^\d+$/.test(String(v??'').trim())&&Number(v)>=1&&Number(v)<=30;
// A higher-level character can use fixed per-level HP instead of rolls. The
// primary row alone receives a maximum first die; additional rows never do.
export function fixedCharacterHitPoints(a={},refs=[]){
 const contexts=gameClassContexts(a,refs);if(!contexts.length||contexts.some(c=>c.edition!=="2014")||!validScore(a.cos))return null;
 const level=contexts.reduce((n,c)=>n+c.level,0),mod=Math.floor((Number(a.cos)-10)/2);
 const hp=contexts.reduce((total,c,index)=>{const die=classHitDie(c.name),fixed=Math.max(1,die/2+1+mod);return total+(index===0?Math.max(1,die+mod)+(c.level-1)*fixed:c.level*fixed);},0);
 return hp+draconicLevel(a,refs)+hillDwarfHitPointBonus(a,refs)*level+(hasAdvanceFeat(a,'tough')?2*level:0);
}
// PHB 2014 starting class tables and multiclass progression; Tasha artificer.
// This projection is for a new character, never a migration of a saved sheet.
// Leaving an input blank lets it follow its class/level/ability automatically.
export function initialCharacterRules(a={},refs=[]){
 const contexts=gameClassContexts(a,refs);
 if(!contexts.length||contexts.some(c=>c.edition!=='2014'))return {};
 const level=contexts.reduce((n,c)=>n+c.level,0),patch={};
 const put=(key,value)=>{if(missing(a[key]))patch[key]=value;};
 put('bonus_competenza','+'+(2+Math.floor((level-1)/4)));
 put('dadi_vita',contexts.map(c=>c.level+'d'+classHitDie(c.name)).join(' + '));
 if(missing(a.slot_incantesimi)||Array.isArray(a.slot_incantesimi)&&!a.slot_incantesimi.length){
  const slots=classSlots(a,refs);if(slots.length)patch.slot_incantesimi=slots;
 }
 // Only level one has a known maximum without knowing how later hit dice
 // were rolled. Never make up a higher-level maximum on an imported build.
 if(level===1&&missing(a.punti_ferita)){const hp=fixedCharacterHitPoints(a,refs);if(hp!==null)patch.punti_ferita=String(hp);}
 const maximum=patch.punti_ferita??a.punti_ferita;
 if(/^\d+$/.test(String(maximum??'').trim())&&Number(maximum)>=1&&Number(maximum)<=9999)put('pf_attuali',String(Number(maximum)));
 const hpBase=rawExhaustionLevel2014(a,refs)>=4?exhaustionHPMarker({...a,...patch},refs):{};
 return {...patch,...hpBase,...exhaustionClampPatch({...a,...patch,...hpBase},refs),...movementBaseMarker(a,refs),...missingCastingSummary({...a,...patch},refs)};
}
