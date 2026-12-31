import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {elapsedActivityPatch} from "./characterLivingCards";
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const bounded=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,stone:null,destroyed:false});
const patch=s=>({trasmutatore_gioco:s});
export const stoneBenefits={darkvision:"Scurovisione 18 m",speed:"Velocità +3 m se non ingombrato",constitution:"Competenza TS Costituzione",acido:"Resistenza acido",freddo:"Resistenza freddo",fulmine:"Resistenza fulmine",fuoco:"Resistenza fuoco",tuono:"Resistenza tuono"};
const materials=["legno","pietra","ferro","rame","argento"];
export function transmuter(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["scuola di trasmutazione","school of transmutation","transmutation"].includes(c.sub))??null;
}
export function transmuterState(a={}){
 const s=a.trasmutatore_gioco;if(s==null)return empty();
 if(s.version!==1||typeof s.destroyed!=="boolean"||s.stone!==null&&(!["self","other","unheld"].includes(s.stone?.holder)||s.stone.holder==="other"&&!validName(s.stone.name)||s.stone.holder!=="other"&&s.stone.name!==null||!Object.hasOwn(stoneBenefits,s.stone.benefit)||typeof s.stone.unencumbered!=="boolean"||s.destroyed))throw Error("Registro Scuola di Trasmutazione non riconosciuto.");
 return s;
}
export function selfStoneBenefit(a,refs=[]){
 if(!(transmuter(a,refs)?.level>=6))return null;
 const s=transmuterState(a).stone;return s?.holder==="self"?s.benefit:null;
}
export function stoneResistance(a,refs=[]){const b=selfStoneBenefit(a,refs);return ["acido","freddo","fulmine","fuoco","tuono"].includes(b)?b:null;}
export function stoneConSave(a,refs=[]){return selfStoneBenefit(a,refs)==="constitution";}
export function stoneSpeedBonus(a,refs=[]){return selfStoneBenefit(a,refs)==="speed"&&transmuterState(a).stone.unencumbered?3:0;}
function holder(input,benefit){
 const who=input.holder,name=String(input.name??"").trim();
 if(!["self","other","unheld"].includes(who)||who==="other"&&!validName(name)||!Object.hasOwn(stoneBenefits,benefit)||benefit==="speed"&&who==="self"&&typeof input.unencumbered!=="boolean")throw Error("Indica il portatore effettivo e il beneficio della pietra.");
 return {holder:who,name:who==="other"?name:null,benefit,unencumbered:who==="self"&&input.unencumbered===true};
}
export function createTransmuterStone(a,input={},refs=[]){
 const c=transmuter(a,refs),s=transmuterState(a);
 if(!c||c.level<6||s.destroyed||classIncapacitated(a)||input.completed!==true)throw Error("La Pietra richiede 8 ore effettivamente completate, e un riposo lungo se la precedente è stata consumata.");
 const stone=holder(input,input.benefit);
 return {...elapsedActivityPatch(a,4800),...patch({...s,stone,destroyed:false})};
}
export function passTransmuterStone(a,input={},refs=[]){
 const s=transmuterState(a);
 if(!(transmuter(a,refs)?.level>=6)||!s.stone)throw Error("Nessuna Pietra del Trasmutatore esistente.");
 return patch({...s,stone:holder(input,s.stone.benefit)});
}
export function verifiedTransmutation(card,catalog){
 const checked=verifiedSpellMechanics(card,catalog),v=String(checked?.attributes?.livello??"").trim().toLowerCase(),m=v.match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/);
 return Boolean(m&&reviewedSpellCandidates(card,catalog).length&&["trasmutazione","transmutation"].includes(norm(checked.attributes?.scuola)));
}
export function stoneCastAvailable(a,card,slotLevel,options={}){
 return Boolean(transmuter(a,options.sourceRefs)?.level>=6&&transmuterState(a).stone?.holder==="self"&&Number.isInteger(slotLevel)&&slotLevel>=1&&verifiedTransmutation(card,options.catalog));
}
export function stoneCastPatch(a,card,slotLevel,options={}){
 const input=options.stoneBenefit;
 if(!input)return {};
 if(!stoneCastAvailable(a,card,slotLevel,options)||!Object.hasOwn(stoneBenefits,input.benefit))throw Error("Puoi cambiare il beneficio della Pietra posseduta soltanto con un lancio effettivo di Trasmutazione di livello 1+ verificato.");
 const s=transmuterState(a);
 return patch({...s,stone:holder({holder:"self",unencumbered:input.benefit==="speed"?input.unencumbered:s.stone.unencumbered},input.benefit)});
}
export function restTransmuter(a,rest){
 if(a.trasmutatore_gioco==null||rest!=="lungo")return {};
 const s=transmuterState(a);return s.destroyed?patch({...s,destroyed:false}):{};
}
export function validAlchemyEffect(row){
 const p=row?.alchemy_verified;
 return row?.kind==="feature"&&row.concentration===true&&row.name==="Alchimia Minore"&&p?.version===1&&validName(p.name)&&materials.includes(p.from)&&materials.includes(p.to)&&p.from!==p.to&&Array.isArray(p.segments)&&p.segments.length>0&&p.segments.length<=6&&p.segments.every(s=>Number.isFinite(s.volume)&&s.volume>0&&s.volume<=1&&Number.isInteger(s.remaining)&&s.remaining>=1&&s.remaining<=600)&&row.remaining_rounds===Math.max(...p.segments.map(s=>s.remaining));
}
export function minorAlchemy(a,input={},refs=[]){
 const c=transmuter(a,refs),name=String(input.name??"").trim(),volume=Number(input.volume),id=String(input.id??"");
 if(!c||classIncapacitated(a)||!validName(name)||!id||id.length>160||!materials.includes(input.from)||!materials.includes(input.to)||input.from===input.to||!bounded(input.volume,9999)||volume<=0||input.wholly!==true||input.nonmagical!==true||input.completed!==true)throw Error("Registra un oggetto non magico, interamente di uno dei materiali ammessi (pietra non preziosa), il nuovo materiale e il tempo realmente completato.");
 const steps=Math.ceil(volume),elapsed=steps*100;
 const advanced=elapsedActivityPatch(a,elapsed,{casting:true}),first=Math.max(0,steps-6),segments=Array.from({length:steps-first},(_,j)=>{const i=first+j;return {volume:Math.min(1,volume-i),remaining:600-(steps-1-i)*100};});
 const row={id,kind:"feature",name:"Alchimia Minore",concentration:true,mode:"rounds",remaining_rounds:600,note:name+" · "+input.from+" → "+input.to,duration_label:"1 ora per porzione (concentrazione)",alchemy_verified:{version:1,name,from:input.from,to:input.to,segments}};
 if(!validAlchemyEffect(row)||advanced.effetti_attivi.length>=50||advanced.effetti_attivi.some(r=>r.id===id))throw Error("Effetto Alchimia Minore non valido.");
 return {...advanced,effetti_attivi:[...advanced.effetti_attivi,row]};
}
export function elapseAlchemyClock(row,rounds){
 if(!row.alchemy_verified)return row;
 const p=row.alchemy_verified;
 const segments=p.segments.flatMap(s=>s.remaining>rounds?[{...s,remaining:s.remaining-rounds}]:[]);
 if(!segments.length)throw Error("Durata Alchimia Minore non valida.");
 const result={...row,alchemy_verified:{...p,segments}};
 if(!validAlchemyEffect(result))throw Error("Registro Alchimia Minore non riconosciuto.");
 return result;
}
export function restAlchemyEffects(rows){
 if(!Array.isArray(rows)||!rows.some(r=>r.alchemy_verified))return null;
 if(rows.some(r=>r.alchemy_verified&&!validAlchemyEffect(r)))throw Error("Registro Alchimia Minore non riconosciuto.");
 return rows.filter(r=>!r.alchemy_verified);
}
