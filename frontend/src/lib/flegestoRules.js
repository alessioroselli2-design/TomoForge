import {racialTalent} from "./racialTalentRules";
import {turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
// Owner Xanathar 2014 p.75: reroll fire spell damage dice that show a
// one, keep each replacement; optional flames last through the next turn.
const empty=()=>({version:1,until:null,last:null});
export function flegestoState(a){
 const s=a.fiamme_flegesto_gioco;if(s==null)return empty();
 if(s.version!==1||s.until!==null&&(!Number.isInteger(s.until)||s.until<1||s.until>1000000)||s.last!==null&&(!s.last||typeof s.last.target!=="string"||!s.last.target.trim()||s.last.target.length>100||!Number.isFinite(s.last.distance)||s.last.distance<0||s.last.distance>1.5||!Number.isInteger(s.last.damage)||s.last.damage<1||s.last.damage>4||s.last.type!=="fuoco"))throw Error("Registro Fiamme di Flegesto non riconosciuto.");
 return s;
}
export function flegestoTalent(a,refs=[]){return racialTalent(a,"flames-phlegethos",refs)&&!activePolymorph(a);}
export function flegestoActive(a,refs=[]){return Boolean(flegestoTalent(a,refs)&&flegestoState(a).until!==null&&turnState(a).round<=flegestoState(a).until);}
export function flegestoCastEligible(a,mechanics,actualType,options={}){
 if(!flegestoTalent(a,options.sourceRefs)||!mechanics)return false;
 const types=Array.isArray(mechanics.attributes?.tipi_danno)?[...new Set(mechanics.attributes.tipi_danno.map(norm))]:[];
 if(actualType!=null)return norm(actualType)==="fuoco";
 return !options.scribesDamage&&options.metamagic!=="transmuted"&&types.length===1&&types[0]==="fuoco"&&Boolean(mechanics.attributes?.infligge_danno===true||mechanics.attributes?.danno_dadi_verificati||mechanics.attributes?.danno_periodico_verificato);
}
export function flegestoCastPatch(a,mechanics,actualType,options={}){
 if(options.flegestoAura!==true)return {};
 if(!flegestoCastEligible(a,mechanics,actualType,options))throw Error("Fiamme di Flegesto: occorre lanciare un incantesimo da fuoco verificato.");
 return {fiamme_flegesto_gioco:{...flegestoState(a),until:turnState(a).round+1}};
}
export function endFlegesto(a){return a.fiamme_flegesto_gioco!=null?{fiamme_flegesto_gioco:{...flegestoState(a),until:null}}:{};}
export function flegestoRetaliation(a,{hit,kind,input}={},refs=[]){
 if(!flegestoActive(a,refs)||hit!==true||!["melee-hit","melee-hit-unseen"].includes(kind)){if(input&&hit===true)throw Error("Fiamme di Flegesto: servono fiamme attive e un colpo in mischia effettivo.");return null;}
 if(!input||typeof input.creature!=="boolean")throw Error("Indica se il colpo proviene da una creatura per Fiamme di Flegesto.");
 if(!input.creature)return null;
 const distance=Number(input.distance),roll=Number(input.roll);
 if(String(input.distance??"").trim()===""||!Number.isFinite(distance)||distance<0)throw Error("Indica la distanza effettiva dell’aggressore per Fiamme di Flegesto.");
 if(distance>1.5){if(String(input.roll??"").trim())throw Error("Fiamme di Flegesto: l’aggressore deve trovarsi entro 1,5 m.");return null;}
 if(typeof input.target!=="string"||!input.target.trim()||input.target.length>100||String(input.roll??"").trim()===""||!Number.isInteger(roll)||roll<1||roll>4)throw Error("Fiamme di Flegesto: creatura entro 1,5 m, registra il d4 da fuoco.");
 const event={target:input.target.trim(),distance,damage:roll,type:"fuoco"};
 return {event,patch:{fiamme_flegesto_gioco:{...flegestoState(a),last:event}}};
}
