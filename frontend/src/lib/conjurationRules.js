import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {actionBlock,consumeTurnAction} from "./turnActions";
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const bounded=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,object:null,used:false,last:null});
const patch=s=>({evocazione_gioco:s});
export function conjurer(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["scuola di evocazione","school of conjuration","conjuration"].includes(c.sub))??null;
}
export function conjurationState(a={}){
 const s=a.evocazione_gioco;if(s==null)return empty();
 if(s.version!==1||typeof s.used!=="boolean"||s.object!==null&&(!validName(s.object?.name)||!bounded(s.object?.cm,90)||s.object.cm<=0||!bounded(s.object?.kg,5)||!Number.isInteger(s.object.remaining)||s.object.remaining<1||s.object.remaining>600)||s.last!==null&&(!["space","swap"].includes(s.last?.kind)||!validName(s.last.target)||!bounded(s.last.distance,9)))throw Error("Registro Scuola di Evocazione non riconosciuto.");
 return s;
}
export function conjurationCastReference(card,catalog){
 const checked=verifiedSpellMechanics(card,catalog);
 const raw=String(checked?.attributes?.livello??"").trim().toLowerCase(),m=raw.match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/);
 return m&&reviewedSpellCandidates(card,catalog).length&&["evocazione","conjuration"].includes(norm(checked?.attributes?.scuola))?{name:card.name,level:Number(m[1])}:null;
}
export function minorConjuration(a,input={},refs=[]){
 const c=conjurer(a,refs),name=String(input.name??"").trim();
 if(!c||classIncapacitated(a)||actionBlock(a,"action"))throw Error("Evocazione Minore richiede un’azione disponibile.");
 if(!validName(name)||!bounded(input.cm,90)||Number(input.cm)<=0||!bounded(input.kg,5)||input.seen!==true||input.nonmagical!==true||!["hand","space"].includes(input.location)||input.location==="space"&&(input.freeSpace!==true||input.visible!==true||!bounded(input.distance,3)))throw Error("Indica un oggetto non magico già visto, di lato massimo 90 cm e peso massimo 5 kg, nella mano o in uno spazio libero visibile entro 3 m.");
 const s=conjurationState(a);
 return {...consumeTurnAction(a,"action"),...patch({...s,object:{name,cm:Number(input.cm),kg:Number(input.kg),remaining:600}})};
}
export function endMinorConjuration(a,reason){
 const s=conjurationState(a);if(!s.object||!["taken-damage","dealt-damage"].includes(reason))throw Error("Registra un oggetto evocato effettivamente coinvolto nel danno.");
 return patch({...s,object:null});
}
export function benignTransposition(a,input={},refs=[]){
 const c=conjurer(a,refs),s=conjurationState(a),target=String(input.target??"").trim();
 if(!c||c.level<6||s.used||classIncapacitated(a)||actionBlock(a,"action"))throw Error("Trasposizione Benevola richiede un’azione libera e un utilizzo disponibile.");
 if(!validName(target)||!bounded(input.distance,9)||!["space","swap"].includes(input.kind)||input.kind==="space"&&(input.visible!==true||input.unoccupied!==true)||input.kind==="swap"&&(input.willing!==true||!["small","medium"].includes(input.size)))throw Error("Scegli una destinazione visibile libera entro 9 m oppure una creatura Piccola o Media consenziente entro 9 m.");
 return {...consumeTurnAction(a,"action"),...patch({...s,used:true,last:{kind:input.kind,target,distance:Number(input.distance)}})};
}
export function rechargeTransposition(a,card,slotLevel,catalog,refs=[]){
 if(!(conjurer(a,refs)?.level>=6)||a.evocazione_gioco==null||!conjurationCastReference(card,catalog)||!Number.isInteger(slotLevel)||slotLevel<1)return {};
 const s=conjurationState(a);return s.used?patch({...s,used:false}):{};
}
export function elapseConjuration(a,rounds,rest=""){
 if(a.evocazione_gioco==null)return {};
 const s=conjurationState(a),object=s.object&&s.object.remaining>rounds?{...s.object,remaining:s.object.remaining-rounds}:null;
 return patch({...s,object,used:rest==="lungo"?false:s.used});
}
export function validConjurationEffect(row){
 const r=row?.conjuration_verified;
 return row?.kind==="spell"&&row.concentration===true&&r?.version===1&&validName(r.name)&&r.name===row.name&&Number.isInteger(r.level)&&r.level>=1&&r.level<=9;
}
export function conjurationEffectProvenance(card,catalog,rules){
 const ref=conjurationCastReference(card,catalog);
 return ref&&rules.concentration?{version:1,...ref}:null;
}
export function focusedConjuration(a,row,refs=[]){return Boolean(conjurer(a,refs)?.level>=10&&validConjurationEffect(row));}
