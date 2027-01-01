import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset,turnState} from "./turnActions";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {weaponProficient} from "./combatFeats";
import {isWeaponMelee} from "./classPlayCatalog";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const talents=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[];
const talentName=t=>norm(typeof t==="string"?t:t?.nome??t?.name);
// Bigby 2023 owner Italian p.17–18. Permanent choice, not a menu on every hit.
export const giantStrikeTypes={
 cloud:{label:"Colpo delle nuvole",die:4,type:"tuono",save:"sag",effect:"invisibile"},
 fire:{label:"Colpo del fuoco",die:10,type:"fuoco"},
 frost:{label:"Colpo del gelo",die:6,type:"freddo",save:"cos",effect:"velocita-zero"},
 hill:{label:"Colpo delle colline",die:6,type:"arma",save:"for",effect:"prono"},
 stone:{label:"Colpo delle pietre",die:6,type:"forza",save:"for",effect:"spinta-3m"},
 storm:{label:"Colpo delle tempeste",die:6,type:"fulmine",save:"cos",effect:"svantaggio-attacchi"}
};
export function giantStrikeRow(a,refs=[]){return gameRuleset(a,refs)==="2014"?talents(a).find(t=>["colpo dei giganti","strike of the giants"].includes(talentName(t)))??null:null;}
export function giantStrikeChoice(a,refs=[]){const row=giantStrikeRow(a,refs);return row&&typeof row==="object"&&Object.hasOwn(giantStrikeTypes,row.colpo_giganti)?row.colpo_giganti:null;}
export function giantStrikeEligible(a,catalog,refs=[]){
 return gameRuleset(a,refs)==="2014"&&catalog?.edition==="2014"&&(["gigante trovatello","giant foundling"].includes(norm(a.background))||(catalog.weapons??[]).some(w=>w.source?.edition==="2014"&&w.category?.startsWith("guerra_")&&weaponProficient(a,w,refs)));
}
export function configureGiantStrike(a,choice,catalog,refs=[]){
 const row=giantStrikeRow(a,refs);
 if(!row||giantStrikeChoice(a,refs)||!giantStrikeEligible(a,catalog,refs)||!Object.hasOwn(giantStrikeTypes,choice))throw Error("Colpo dei Giganti: scegli una sola variante del talento già acquisito.");
 return {talenti:talents(a).map(r=>r===row?{...(typeof r==="object"?r:{}),nome:typeof r==="string"?r:r.nome??r.name,automazione:"giant-strike",colpo_giganti:choice}:r)};
}
function state(a){
 const s=a.colpo_giganti_gioco;
 if(s==null)return {version:1,usedSelf:null,usedReaction:null,cloudUntil:null,effects:[]};
 if(s.version!==1||["usedSelf","usedReaction","cloudUntil"].some(k=>s[k]!==null&&int(s[k],1,10000000)===null)||!Array.isArray(s.effects)||s.effects.length>100||s.effects.some(r=>!text(r.target)||!["velocita-zero","svantaggio-attacchi"].includes(r.effect)||int(r.until,1,10000000)===null))throw Error("Registro Colpo dei Giganti non riconosciuto.");
 return s;
}
export function giantStrikeInfo(a,refs=[]){
 const kind=giantStrikeChoice(a,refs);if(!kind)return null;
 const feature=classFeatures(a,refs).find(r=>r.id==="giant-strike");
 if(!feature)return null;
 return {kind,spec:giantStrikeTypes[kind],feature,pool:featurePool(a,feature),state:state(a)};
}
export function giantStrikeAttackAvailable(a,{weapon,mode,outcome,outside=false}={},refs=[]){
 const p=giantStrikeInfo(a,refs),r=turnState(a).round;
 if(!p||!p.pool.available||classIncapacitated(a)||!weapon||!["hit","critical"].includes(outcome)||!(mode==="melee"&&isWeaponMelee(weapon)||mode==="ranged"&&weapon.thrown===true)||p.state[outside?"usedReaction":"usedSelf"]===r)return null;
 return {...p,count:outcome==="critical"?2:1,round:r};
}
export function giantStrikeDC(a,ability){
 const n=int(a[ability],1,30),level=int(a.livello,1,20);
 return ["for","cos"].includes(ability)&&n!==null&&level!==null?8+2+Math.floor((level-1)/4)+Math.floor((n-10)/2):null;
}
// Actual hit already resolved by the combat engine: no fabricated die or creature.
export function giantStrikeUse(a,working,{weapon,mode,outcome,outside=false,creature=true,input,weaponDamageType}={},refs=[]){
 if(!input)return null;
 const p=giantStrikeAttackAvailable(a,{weapon,mode,outcome,outside},refs);
 if(!p||!Array.isArray(input.rolls)||input.rolls.length!==p.count||input.rolls.some(r=>int(r,1,p.spec.die)===null)||!text(input.target))throw Error("Colpo dei Giganti: colpo effettivo con arma idonea, utilizzo disponibile e tutti i dadi.");
 const type=p.spec.type==="arma"?norm(weaponDamageType):p.spec.type;
 if(!type)throw Error("Tipo di danno dell’arma non verificato.");
 const dc=p.spec.save&&creature?giantStrikeDC(a,input.ability):null,save=dc===null?null:int(input.saveTotal,-20,99);
 if(p.spec.save&&creature&&(dc===null||save===null))throw Error("Indica FOR o COS e il tiro salvezza effettivo del bersaglio.");
 const success=save===null?null:save>=dc,failed=success===false,event={kind:p.kind,target:input.target.trim(),rolls:input.rolls.map(Number),damage:input.rolls.reduce((sum,r)=>sum+Number(r),0),type,dc,save,success,...(failed?{effect:p.spec.effect}:{}),round:p.round,outside};
 const previous=state(working),persistent=failed&&["velocita-zero","svantaggio-attacchi"].includes(p.spec.effect),effects=persistent?[...previous.effects.filter(r=>norm(r.target)!==norm(event.target)||r.effect!==event.effect),{target:event.target,effect:event.effect,until:p.round+1}]:previous.effects;
 if(effects.length>100)throw Error("Troppi effetti attivi.");
 return {event,patch:{...adjustClassPool(working,p.feature,1),colpo_giganti_gioco:{...previous,[outside?"usedReaction":"usedSelf"]:p.round,cloudUntil:failed&&p.kind==="cloud"?p.round+1:previous.cloudUntil,effects,last:event}}};
}
export function giantCloudInvisible(a,refs=[]){return giantStrikeChoice(a,refs)==="cloud"&&state(a).cloudUntil>turnState(a).round;}
export function endGiantCloud(a){if(a.colpo_giganti_gioco==null||state(a).cloudUntil===null)return {};return {colpo_giganti_gioco:{...state(a),cloudUntil:null}};}
export function expireGiantStrike(a,rounds=1,rest=false){
 if(a.colpo_giganti_gioco==null)return {};
 const s=state(a),next=turnState(a).round+rounds;
 return {colpo_giganti_gioco:{...s,cloudUntil:rest||s.cloudUntil<=next?null:s.cloudUntil,effects:rest?[]:s.effects.filter(r=>r.until>next),...(rest?{usedSelf:null,usedReaction:null}:{})}};
}
