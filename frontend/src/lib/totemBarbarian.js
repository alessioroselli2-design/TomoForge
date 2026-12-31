import {activeEffects,addCondition} from "./characterLivingCards";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {attackLedger} from "./combatActions";
import {permanentSkillKeys} from "./proficiencyRules";
import {equipmentState} from "./characterEquipment";

// Owner PHB original SHA 1d0fd1702bf1104484d95bf992daef5c89331e271c65d0a1d69e4332241c9422, physical p.50;
// SCAG original SHA a0fabb873bc91ad528f542400c4764b03d82ffa3f3b497491b240570d3ef2dc2, additional options physical p.124 (printed 122).
export const totemBarbarian=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014"&&c.level>=3&&["cammino del combattente totemico","path of the totem warrior"].includes(c.sub))??null;
export const totemAnimals={bear:"Orso",eagle:"Aquila",wolf:"Lupo",elk:"Alce",tiger:"Tigre"};
export const totemSkillOptions=["Atletica","Acrobazia","Furtività","Sopravvivenza"];
const empty=()=>({version:1,spirit:"",aspect:"",attunement:"",skills:[],airborne:null,last:null});
const patch=s=>({totem_barbaro_gioco:s});
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const smallSizes=["tiny","small","medium","large"];
export function totemBarbarianState(a){
 const s=a.totem_barbaro_gioco;if(s==null)return empty();
 if(s.version!==1||["spirit","aspect","attunement"].some(k=>s[k]!==""&&!Object.hasOwn(totemAnimals,s[k]))||!Array.isArray(s.skills)||s.skills.length!==(s.aspect==="tiger"?2:0)||new Set(s.skills).size!==s.skills.length||s.skills.some(k=>!totemSkillOptions.includes(k))||s.airborne!=null&&(!Number.isFinite(s.airborne)||s.airborne<=0||s.airborne>1000))throw Error("Registro Combattente Totemico non riconosciuto.");
 return s;
}
const threshold={spirit:3,aspect:6,attunement:14};
export function totemChoice(a,stage,refs=[]){const c=totemBarbarian(a,refs);return c&&c.level>=threshold[stage]?totemBarbarianState(a)[stage]:"";}
export function chooseTotem(a,{stage,animal,skills=[]}={},refs=[]){
 const c=totemBarbarian(a,refs),s=totemBarbarianState(a);
 if(!c||!threshold[stage]||c.level<threshold[stage]||s[stage]||!Object.hasOwn(totemAnimals,animal)||!Array.isArray(skills))throw Error("Scelta totemica non disponibile a questo livello o già effettuata.");
 if(stage==="aspect"&&animal==="tiger"){const existing=permanentSkillKeys(a);if(skills.length!==2||new Set(skills).size!==2||skills.some(x=>!totemSkillOptions.includes(x)||existing.includes(norm(x))))throw Error("Aspetto della Tigre: scegli due competenze distinte non ancora possedute.");}
 else if(skills.length)throw Error("Questa scelta non concede competenze.");
 return patch({...s,[stage]:animal,...(stage==="aspect"?{skills:[...skills]}:{})});
}
export const totemSkills=(a,refs=[])=>totemChoice(a,"aspect",refs)==="tiger"?totemBarbarianState(a).skills:[];
export const totemRaging=(a,refs=[])=>Boolean(totemBarbarian(a,refs)&&a.privilegi_classe_gioco?.active?.rage&&!activeWildForm(a)&&!activePolymorph(a));
const heavy=(a,catalog,dynamic)=>Boolean(dynamic?.status==="ready"&&dynamic.rows?.some(r=>r.kind==="armor"&&r.armorCategory==="heavy")||equipmentState(a).armor&&(catalog?.gear||[]).some(r=>r.kind==="armor"&&r.armorCategory==="heavy"&&norm(r.name)===norm(equipmentState(a).armor.name)));
export const totemBearResistance=(a,refs=[])=>totemRaging(a,refs)&&totemChoice(a,"spirit",refs)==="bear";
export const totemEagleDashAvailable=(a,catalog,refs=[],dynamic)=>totemRaging(a,refs)&&totemChoice(a,"spirit",refs)==="eagle"&&!heavy(a,catalog,dynamic)&&!classIncapacitated(a)&&!actionBlock(a,"bonus");
export function totemEagleDash(a,catalog,refs=[],dynamic){if(!totemEagleDashAvailable(a,catalog,refs,dynamic))throw Error("Spirito dell’Aquila: azione bonus in Ira senza armatura pesante.");const p=consumeTurnAction(a,"bonus");return {turno_gioco:{...p.turno_gioco,bonusDash:true}};}
export const totemElkSpeed=(a,catalog,refs=[],dynamic)=>totemRaging(a,refs)&&totemChoice(a,"spirit",refs)==="elk"&&!heavy(a,catalog,dynamic)?4.5:0;
export const totemJumpBonus=(a,kind,refs=[])=>totemRaging(a,refs)&&totemChoice(a,"spirit",refs)==="tiger"?(kind==="long"?3:0.9):0;
export const totemFlight=(a,refs=[])=>totemRaging(a,refs)&&totemChoice(a,"attunement",refs)==="eagle";
export const totemEagleOpportunity=(a,catalog,refs=[],dynamic)=>totemRaging(a,refs)&&totemChoice(a,"spirit",refs)==="eagle"&&!heavy(a,catalog,dynamic);
export const totemCarryMultiplier=(a,refs=[])=>totemChoice(a,"aspect",refs)==="bear"?2:1;
export const totemBearCheck=(a,kind,ability,purpose,refs=[])=>totemChoice(a,"aspect",refs)==="bear"&&kind!=="save"&&kind!=="initiative"&&ability==="for"&&["push","drag","lift","break"].includes(purpose);
export const totemEagleDim=(a,kind,skill,refs=[])=>totemChoice(a,"aspect",refs)==="eagle"&&kind==="skill"&&norm(skill)==="percezione";
const rituals={"percezione delle bestie":{level:2,min:3},"parlare con gli animali":{level:1,min:3},"comunione con la natura":{level:5,min:10}};
export function totemRitualGrant(a,card,options={}){
 const c=totemBarbarian(a,options.sourceRefs),spec=rituals[norm(card?.name)];
 if(!c||!spec||c.level<spec.min||options.catalog?.edition!=="2014")return null;
 const matches=reviewedSpellCandidates(card,options.catalog).filter(r=>Number(r.attributes?.livello)===spec.level);
 if(!matches.length||matches.some(r=>r.attributes?.rituale!==true&&!["si","true","1","yes"].includes(norm(r.attributes?.rituale))))return null;
 return {id:"barbarian-totem",name:spec.min===3?"Cercatore di Spiriti":"Viandante Spirituale",edition:"2014",ability:null,maxKnownLevel:spec.level,maxSpellLevel:spec.level};
}
function recordedHit(a,index){
 const i=int(index,0,99);if(i===null)return null;const hit=attackLedger(a)[i];
 return hit&&hit.mode==="melee"&&hit.meleeWeapon&&hit.targetCreature!==false&&hit.outcome!=="miss"&&!hit.foregone&&!(hit.channel==="reaction"&&hit.reactionOutside===true)?hit:null;
}
export function totemWolfProne(a,{index,target,size}={},refs=[]){
 const h=recordedHit(a,index);
 if(!totemRaging(a,refs)||totemChoice(a,"attunement",refs)!=="wolf"||classIncapacitated(a)||actionBlock(a,"bonus")||!h||!text(target)||norm(h.totemTarget?.name)!==norm(target)||h.totemTarget?.size!==size||!smallSizes.includes(size))throw Error("Sintonia del Lupo: colpo con arma da mischia riuscito nel tuo turno, creatura Grande o inferiore e azione bonus.");
 return {...consumeTurnAction(a,"bonus"),...patch({...totemBarbarianState(a),last:{kind:"wolf",target:target.trim(),index:Number(index),prone:true}})};
}
export function totemElkTrample(a,v={},refs=[]){
 const strength=int(a.for,1,30),level=int(a.livello,1,20),one=int(v.d1,1,20),two=int(v.d2,1,20),modifier=int(v.modifier,-30,30),mode=v.mode??"normal";
 if(!totemRaging(a,refs)||totemChoice(a,"attunement",refs)!=="elk"||classIncapacitated(a)||actionBlock(a,"bonus")||!text(v.target)||!smallSizes.includes(v.size)||v.passedThrough!==true||strength===null||level===null||one===null||modifier===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&two===null)throw Error("Sintonia dell’Alce: azione bonus, passaggio effettivo attraverso creatura Grande o inferiore, TS Forza effettivo.");
 const str=Math.floor((strength-10)/2),dc=10+Math.floor((level-1)/4)+str,total=(mode==="advantage"?Math.max(one,two):mode==="disadvantage"?Math.min(one,two):one)+modifier,success=total>=dc,die=int(v.damage,1,12);
 if(!success&&die===null)throw Error("TS fallito: registra il d12 effettivo.");
 return {...consumeTurnAction(a,"bonus"),...patch({...totemBarbarianState(a),last:{kind:"elk",target:v.target.trim(),dc,total,success,prone:!success,damage:success?0:Math.max(0,die+str)}})};
}
export function totemAllyAttackMode(a,{targetDistance,attackerDistance=targetDistance,melee,ally,targetOther=false,attackerSeesOrHears=false,fearImmune=false,otherBear=false}={},refs=[]){
 if(!totemRaging(a,refs))return "normal";
 const wolf=totemChoice(a,"spirit",refs)==="wolf"&&distance(targetDistance,1.5)&&melee===true&&ally===true;
 const bear=totemChoice(a,"attunement",refs)==="bear"&&distance(attackerDistance,1.5)&&targetOther===true&&attackerSeesOrHears===true&&fearImmune===false&&otherBear===false;
 return wolf===bear?"normal":wolf?"advantage":"disadvantage";
}

export function totemAttackFacts(a,v={},refs=[]){
 if(v.totemTarget==null)return null;
 const x=v.totemTarget,choice=totemChoice(a,"attunement",refs);
 if(!totemRaging(a,refs)||!["wolf","tiger"].includes(choice)||v.mode!=="melee"||v.targetCreature===false||!text(x.name)||!smallSizes.includes(x.size)||v.channel==="reaction"&&v.reactionOutside===true)throw Error("Bersaglio della Sintonia Totemica non valido.");
 const advance=choice==="tiger"&&x.straight!==undefined&&x.straight!==""?Number(x.straight):0;
 if(!distance(advance,1000))throw Error("Registra il movimento rettilineo effettivo.");
 return {name:x.name.trim(),size:x.size,straight:advance};
}
export function totemTigerTrigger(a,refs=[]){
 if(!totemRaging(a,refs)||totemChoice(a,"attunement",refs)!=="tiger"||classIncapacitated(a)||actionBlock(a,"bonus"))return [];
 return attackLedger(a).filter(r=>r.mode==="melee"&&r.meleeWeapon&&r.targetCreature!==false&&r.channel!=="bonus"&&!(r.channel==="reaction"&&r.reactionOutside===true)&&!r.foregone&&r.totemTarget?.straight>=6&&smallSizes.includes(r.totemTarget.size)).map(r=>r.totemTarget.name);
}

// The map and exact height remain encounter facts, but a recorded unsupported
// flight cannot be silently carried to a new turn or through a rest.
export function totemFlightPending(a){return Boolean(totemBarbarian(a))&&a.totem_barbaro_gioco!=null&&totemBarbarianState(a).airborne!=null;}
export function totemFlightPosition(a,{supported,height}={},refs=[]){
 if(!totemFlight(a,refs)&&!totemFlightPending(a)||typeof supported!=="boolean"||!supported&&(!totemFlight(a,refs)||!distance(height,1000)||Number(height)<=0))throw Error("Volo totemico: registra un appoggio effettivo oppure l’altezza sul suolo durante l’Ira.");
 return patch({...totemBarbarianState(a),airborne:supported?null:Number(height)});
}
export function totemFallPlan(a,rolls){
 if(!totemFlightPending(a))throw Error("Nessuna caduta totemica da risolvere.");
 const height=totemBarbarianState(a).airborne,count=Math.min(20,Math.floor(height/3));
 if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(x=>int(x,1,6)===null))throw Error("Registra "+count+"d6 effettivi della caduta.");
 return {height,count,damage:rolls.reduce((n,x)=>n+Number(x),0)};
}
export function finishTotemFall(a,{rolls,damage,damagePatch}){
 const plan=totemFallPlan(a,rolls);
 if(!Number.isInteger(damage)||damage<0||damage>plan.damage*2||!damagePatch||typeof damagePatch!=="object")throw Error("Risolvi il danno effettivo della caduta.");
 const b={...a,...damagePatch},prone=damage>0&&!activeEffects(b).some(r=>r.kind==="condition"&&["prono","prona","prone"].includes(norm(r.name)));
 return {...damagePatch,...(prone?addCondition(b,{id:"tf:totem-fall-"+turnState(a).round,name:"Prono",mode:"manual",rounds:null,note:"Caduta del volo totemico",duration_label:"Finché non ti rialzi"}):{}),...patch({...totemBarbarianState(a),airborne:null,last:{kind:"fall",damage,height:plan.height,prone:damage>0}})};
}
