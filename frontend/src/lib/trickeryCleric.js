import {requireFreeConcentration} from "./concentrationGuard";
import {clericDomain} from "./clericDomainRules";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeEffects} from "./characterLivingCards";
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,blessing:null,duplicates:[],cloak:0});
export function trickeryContext(a,refs=[]){const c=clericDomain(a,refs);return c?.domain==="trickery"?c:null;}
export function trickeryState(a){
 const s=a.inganno_gioco;if(s==null)return empty();
 if(s.version!==1||s.blessing!==null&&(!text(s.blessing.target)||!Number.isInteger(s.blessing.rounds)||s.blessing.rounds<1||s.blessing.rounds>600)||!Array.isArray(s.duplicates)||s.duplicates.length>4||s.duplicates.some(t=>!text(t.location)||!dist(t.distance,36))||!Number.isInteger(s.cloak)||s.cloak<0||s.cloak>2)throw Error("Registro Dominio dell’Inganno non riconosciuto.");
 return s;
}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
function channel(a,kind,refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id==="channel");
 if(!able(a)||!f||!featurePool(a,f).available||actionBlock(a,kind))throw Error("Incanalare Divinità o economia del turno non disponibili.");
 return {...consumeTurnAction(a,kind),...adjustClassPool(a,f,1)};
}
export function tricksterBlessing(a,{target,willing,touch,other}={},refs=[]){
 if(!trickeryContext(a,refs)||!able(a)||actionBlock(a,"action")||!text(target)||willing!==true||touch!==true||other!==true)throw Error("Benedizione dell’Ingannatore: tocca un’altra creatura consenziente, azione.");
 const s=trickeryState(a);
 return {...consumeTurnAction(a,"action"),inganno_gioco:{...s,blessing:{target:target.trim(),rounds:600}}};
}
export function duplicateActive(a,refs=[]){return Boolean(trickeryContext(a,refs)?.level>=2&&activeEffects(a).some(r=>r.id==="tf:invoke-duplicity"&&r.concentration)&&trickeryState(a).duplicates.length);}
export function invokeDuplicity(a,{positions}={},refs=[]){
 requireFreeConcentration(a);
 const c=trickeryContext(a,refs),s=trickeryState(a),count=c?.level>=17?4:1;
 if(!(c?.level>=2)||!Array.isArray(positions)||positions.length<1||positions.length>count||new Set(positions.map(t=>norm(t.location))).size!==positions.length||positions.some(t=>!text(t.location)||!dist(t.distance,9)||t.visible!==true||t.unoccupied!==true))throw Error("Invocare Duplicato: fino a "+count+" spazi distinti visibili e liberi entro 9 m.");
 const p=channel(a,"action",refs),rows=activeEffects(a);
 return {...p,effetti_attivi:[...rows,{id:"tf:invoke-duplicity",kind:"spell",name:"Invocare Duplicato",concentration:true,mode:"rounds",remaining_rounds:10,note:positions.length+" duplicati; concentrazione",duration_label:"1 minuto"}],prove_concentrazione:[],inganno_gioco:{...s,duplicates:positions.map(t=>({location:t.location.trim(),distance:Number(t.distance)}))}};
}
export function moveDuplicates(a,{positions}={},refs=[]){
 const s=trickeryState(a);
 if(!duplicateActive(a,refs)||!able(a)||actionBlock(a,"bonus")||!Array.isArray(positions)||positions.length!==s.duplicates.length||new Set(positions.map(t=>norm(t.location))).size!==positions.length||positions.some(t=>!text(t.location)||!dist(t.distance,36)||!dist(t.moved,9)||t.visible!==true))throw Error("Invocare Duplicato: azione bonus, ogni illusione si muove fino a 9 m e resta entro 36 m in uno spazio visibile.");
 return {...consumeTurnAction(a,"bonus"),inganno_gioco:{...s,duplicates:positions.map(t=>({location:t.location.trim(),distance:Number(t.distance)}))}};
}
export function duplicateAdvantage(a,input,refs=[]){
 if(!input)return false;
 const s=trickeryState(a),i=Number(input.index);
 if(!duplicateActive(a,refs)||!Number.isInteger(i)||i<0||i>=s.duplicates.length||String(input.index).trim()===""||!text(input.target)||!dist(input.casterDistance,1.5)||!dist(input.duplicateDistance,1.5)||input.visible!==true)throw Error("Invocare Duplicato: tu e un duplicato a non più di 1,5 m della creatura che vede l’illusione.");
 return true;
}
export function trickerySpellOrigin(a,input,refs=[]){
 if(!input)return null;
 const s=trickeryState(a),i=Number(input.index);
 if(!duplicateActive(a,refs)||String(input.index).trim()===""||!Number.isInteger(i)||i<0||i>=s.duplicates.length||input.ownSenses!==true)throw Error("Lancia dal duplicato attivo, utilizzando i tuoi sensi effettivi.");
 return {index:i,location:s.duplicates[i].location};
}
export function trickeryCloak(a,refs=[]){
 const c=trickeryContext(a,refs),s=trickeryState(a);
 if(!(c?.level>=6))throw Error("Manto di Ombre non disponibile.");
 return {...channel(a,"action",refs),inganno_gioco:{...s,cloak:2}};
}
export function trickeryInvisible(a,refs=[]){return Boolean(trickeryContext(a,refs)?.level>=6&&trickeryState(a).cloak>0);}
export function endTrickeryCloak(a,refs=[]){
 if(!trickeryInvisible(a,refs))return {};
 return {inganno_gioco:{...trickeryState(a),cloak:0}};
}
export function elapseTrickeryCleric(a,rounds){
 if(a.inganno_gioco==null)return {};
 const s=trickeryState(a),blessing=s.blessing&&s.blessing.rounds>rounds?{...s.blessing,rounds:s.blessing.rounds-rounds}:null;
 return {inganno_gioco:{...s,blessing,cloak:Math.max(0,s.cloak-rounds)}};
}
