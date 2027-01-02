import {gameClassContexts} from './classFeatures';
import {expertiseOriginPlan} from './expertiseOrigins';
import {expertiseOptions,learnedExpertise} from './checkRules';
import {permanentSkillKeys} from './proficiencyRules';
import {normalizeRuleName as norm} from './transformationState';

// Italian Tasha p.28. The Bard may replace ONE Bard-origin expertise
// skill or one learned Bard cantrip at a Bard ASI level, never both.
export function bardExpertiseOptions(a,className,nextLevel,refs=[]){
 const c=gameClassContexts(a,refs).find(r=>r.id==="bard"&&r.edition==="2014"&&r.name===className&&r.level+1===Number(nextLevel));
 if(!c||![4,8,12,16,19].includes(Number(nextLevel)))return {from:[],to:[]};
 let p;try{p=expertiseOriginPlan(a,undefined,refs);}catch{return {from:[],to:[]};}
 const learned=learnedExpertise(a,refs),permanent=permanentSkillKeys(a,refs),allowed=expertiseOptions(a,refs);
 return {from:learned.filter(k=>p.certain[k]==="bard"&&k!=="arnesi da scasso"&&permanent.includes(k)),to:allowed.filter(s=>permanent.includes(norm(s))&&!p.keys.includes(norm(s)))};
}
export function bardExpertisePatch(a,className,nextLevel,choice={},refs=[]){
 if(!choice.expertiseFrom&&!choice.expertiseTo)return {};
 if(choice.cantripFrom!==undefined&&choice.cantripFrom!==""||choice.cantripTo)throw Error("Versatilità Bardica consente una sola sostituzione: Maestria oppure trucchetto.");
 const p=bardExpertiseOptions(a,className,nextLevel,refs),from=norm(choice.expertiseFrom),to=norm(choice.expertiseTo);
 if(!p.from.includes(from)||!p.to.some(s=>norm(s)===to))throw Error("Versatilità Bardica: scegli una Maestria di origine Bardo e una competenza diversa senza Maestria.");
 const origins=expertiseOriginPlan(a,undefined,refs),saved={...origins.certain};delete saved[from];saved[to]="bard";
 return {maestria_abilita:origins.keys.map(k=>k===from?to:k),maestria_origini:saved};
}
