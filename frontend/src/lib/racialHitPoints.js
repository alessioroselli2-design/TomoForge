import {normalizeRuleName as norm} from './transformationState';
import {gameRuleset} from './turnActions';
// Owner Italian PHB p.28, Hill Dwarf, Dwarven Toughness: +1 HP each level.
export function hillDwarfHitPointBonus(a={},refs=[]){
 if(gameRuleset(a,refs)!=='2014')return 0;
 return ['nano delle colline','hill dwarf'].includes(norm(a.razza))||['nano','dwarf'].includes(norm(a.razza))&&['nano delle colline','delle colline','hill dwarf'].includes(norm(a.sottorazza))?1:0;
}
