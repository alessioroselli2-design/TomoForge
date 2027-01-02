import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {resolveCheck} from "./checkRules";
export const inquisitive=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["indagatore","inquisitive"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=v=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=300;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function inquisitiveState(a){
 const s=a.indagatore_gioco;if(s==null)return {version:1,mark:null};
 if(s.version!==1||s.mark!==null&&(!text(s.mark.target)||int(s.mark.rounds,1,10)===null))throw Error("Registro Indagatore non riconosciuto.");return s;
}
export function earForDeceit(a,{kind,skill,lieDetection}={},refs=[]){
 if(lieDetection!==true)return false;
 if(!inquisitive(a,refs)||kind!=="skill"||norm(skill)!=="intuizione")throw Error("Orecchio per l’Inganno richiede una prova reale di Intuizione per stabilire se una creatura mente.");return true;
}
export function eyeForDetail(a,{kind,skill,detailPurpose}={},refs=[]){
 if(!detailPurpose)return {};
 if(!inquisitive(a,refs)||!able(a)||kind!=="skill"||!(norm(skill)==="percezione"&&detailPurpose==="hidden"||norm(skill)==="indagare"&&detailPurpose==="clue")||actionBlock(a,"bonus"))throw Error("Occhio per i Dettagli: azione bonus per Percezione di creature/oggetti nascosti o Indagare indizi.");
 return consumeTurnAction(a,"bonus");
}
export function steadyEye(a,{kind,skill,inquisitiveMovement}={},refs=[]){
 if(inquisitiveMovement==null)return false;const {speed,moved}=inquisitiveMovement;
 if(!(inquisitive(a,refs)?.level>=9)||kind!=="skill"||!["percezione","indagare"].includes(norm(skill))||!meters(speed)||!meters(moved))throw Error("Occhio di Lince: inserisci la velocità e il movimento effettivo nel turno per Percezione o Indagare.");return Number(moved)<=Number(speed)/2;
}
export function insightfulFighting(a,{target,visible,incapacitated,opposingDeception,roll,second="",externalMode="normal"}={},refs=[],dynamic){
 const dc=int(opposingDeception,-30,99),s=inquisitiveState(a);
 if(!inquisitive(a,refs)||!able(a)||!text(target)||visible!==true||incapacitated!==false||dc===null||actionBlock(a,"bonus"))throw Error("Combattimento Intuitivo: azione bonus, creatura visibile non incapacitata, prova contrapposta Intuizione contro Inganno.");
 const check=resolveCheck(a,{kind:"skill",skill:"Intuizione",roll,second,externalMode},refs,dynamic),success=check.total>dc;
 return {...check.patch,...consumeTurnAction({...a,...check.patch},"bonus"),indagatore_gioco:{...s,mark:success?{target:target.trim(),rounds:10}:s.mark,lastContest:{target:target.trim(),total:check.total,opposing:dc,success}}};
}
export function insightfulMark(a,refs=[]){return inquisitive(a,refs)?inquisitiveState(a).mark:null;}
export function insightfulAttack(a,target,refs=[]){return Boolean(target&&insightfulMark(a,refs)&&norm(insightfulMark(a,refs).target)===norm(target));}
export function inquisitiveSneakBonus(a,r,refs=[]){return inquisitive(a,refs)?.level>=17&&r?.insightfulAttack===true?3:0;}
export function unerringEye(a,{presence}={},refs=[]){
 const c=inquisitive(a,refs),f=classFeatures(a,refs).find(r=>r.id==="unerring-eye"),conditions=(a.effetti_attivi??[]).filter(r=>r.kind==="condition").map(r=>norm(r.name));
 if(!(c?.level>=13)||!able(a)||!f||!featurePool(a,f).available||actionBlock(a,"action")||conditions.some(x=>["accecato","accecata","blinded","assordato","assordata","deafened"].includes(x))||typeof presence!=="boolean")throw Error("Occhio Infallibile: azione, non accecato né assordato, utilizzo disponibile e riscontro del DM entro 9 m.");
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,f,1),indagatore_gioco:{...inquisitiveState(a),lastEye:{presence,round:turnState(a).round}}};
}
export function elapseInquisitive(a,rounds){if(a.indagatore_gioco==null)return {};const s=inquisitiveState(a);return {indagatore_gioco:{...s,mark:s.mark&&s.mark.rounds>rounds?{...s.mark,rounds:s.mark.rounds-rounds}:null}};}
