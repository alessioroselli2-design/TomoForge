import {requireFreeConcentration} from "./concentrationGuard";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {elapsedActivityPatch,activeEffects} from "./characterLivingCards";
import {gameVitals,changeVitals} from "./characterPlay";
import {actionBlock,consumeTurnAction} from "./turnActions";
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const bounded=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,stone:null,destroyed:false,last:null});
const patch=s=>({trasmutatore_gioco:s});
export const stoneBenefits={darkvision:"Scurovisione 18 m",speed:"Velocità +3 m se non ingombrato",constitution:"Competenza TS Costituzione",acido:"Resistenza acido",freddo:"Resistenza freddo",fulmine:"Resistenza fulmine",fuoco:"Resistenza fuoco",tuono:"Resistenza tuono"};
const materials=["legno","pietra","ferro","rame","argento"];
export function transmuter(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["scuola di trasmutazione","school of transmutation","transmutation"].includes(c.sub))??null;
}
export function transmuterState(a={}){
 const s=a.trasmutatore_gioco;if(s==null)return empty();
 if(s.version!==1||typeof s.destroyed!=="boolean"||s.stone!==null&&(!["self","other","unheld"].includes(s.stone?.holder)||s.stone.holder==="other"&&!validName(s.stone.name)||s.stone.holder!=="other"&&s.stone.name!==null||!Object.hasOwn(stoneBenefits,s.stone.benefit)||typeof s.stone.unencumbered!=="boolean"||s.destroyed)||s.last!=null&&(!["panacea","youth","life","major"].includes(s.last.effect)||!validName(s.last.target)||typeof s.last.summary!=="string"||!s.last.summary||s.last.summary.length>500))throw Error("Registro Scuola di Trasmutazione non riconosciuto.");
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
 requireFreeConcentration(a);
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

const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function masterTransmuterAvailable(a,refs=[]){
 return Boolean(transmuter(a,refs)?.level>=14&&transmuterState(a).stone?.holder==="self"&&!classIncapacitated(a)&&!actionBlock(a,"action"));
}
function panaceaCondition(row){
 const n=norm(row.name);
 return row.kind==="condition"&&(["avvelenato","avvelenata","poisoned","malattia","disease","maledizione","curse","veleno","poison"].includes(n)||/^(?:malattia|maledizione|veleno|disease|curse|poison)\s*[:–-]/.test(n));
}
export function masterTransmuter(a,input={},refs=[]){
 const c=transmuter(a,refs),s=transmuterState(a);
 if(!c||c.level<14||s.stone?.holder!=="self"||classIncapacitated(a)||!["panacea","youth","life","major"].includes(input.effect)||input.effect!=="major"&&actionBlock(a,"action"))throw Error("Maestro Trasmutatore richiede la pietra in tuo possesso e l’uso effettivo del privilegio.");
 const self=input.target==="self",target=self?"Te stesso":String(input.name??"").trim();
 if(input.effect!=="major"&&(!validName(target)||input.touched!==true))throw Error("Indica la creatura effettivamente toccata con la pietra.");
 let p={},summary="",subject=target;
 if(input.effect==="panacea"){
  if(self){
   const hp=gameVitals(a);if(!hp.max||hp.current===null||hp.current<1)throw Error("La Panacea non rianima una creatura morta.");
   const rows=activeEffects(a),removed=rows.filter(panaceaCondition);
   p={...changeVitals(a,"heal",hp.max-hp.current,{sourceRefs:refs}),effetti_attivi:rows.filter(r=>!panaceaCondition(r))};
   summary="PF ripristinati: "+(hp.max-hp.current)+". Condizioni registrate rimosse: "+(removed.map(r=>r.name).join(", ").slice(0,320)||"nessuna")+". Malattie, maledizioni e veleni ulteriori: risolvi al tavolo.";
  }else summary="Ripristina tutti i PF e rimuove maledizioni, malattie e veleni della creatura toccata. Nessun aggiornamento automatico a una scheda esterna.";
 }else if(input.effect==="youth"){
  const age=int(input.age,1,10000),rolls=input.rolls;
  if(age===null||input.willing!==true||!Array.isArray(rolls)||rolls.length!==3||rolls.some(v=>int(v,1,10)===null))throw Error("Registra l’età apparente effettiva, il consenso della creatura e i tre d10 tirati.");
  const reduced=rolls.reduce((n,v)=>n+Number(v),0),after=age<13?age:Math.max(13,age-reduced);
  summary="Età apparente: "+age+" → "+after+" anni (3d10 = "+reduced+"). La vita non è prolungata.";
 }else if(input.effect==="life"){
  const days=int(input.days,0,9999);
  if(self||days===null||!["success","failure"].includes(input.outcome)||input.diamond!==true)throw Error("Registra la creatura morta toccata, i giorni effettivi, il diamante da 500 mo realmente consumato e l’esito di Rianimare Morti.");
  if(input.outcome==="success"&&(days>10||input.undead!==false||input.soul!==true||input.vitalParts!==true))throw Error("Rianimare Morti richiede una creatura morta da non più di 10 giorni, che non fosse non morta, anima libera e consenziente, parti vitali presenti.");
  summary=input.outcome==="success"?"Rianimare Morti riuscito: 1 PF; veleni e malattie non magiche curati. Penalità −4 ad attacchi, TS e prove, ridotta di 1 a ogni riposo lungo; scheda esterna non modificata.":"Rianimare Morti tentato senza slot: esito effettivo fallito.";
 }else{
  const original=String(input.original??"").trim(),next=String(input.next??"").trim();
  if(!validName(original)||!validName(next)||norm(original)===norm(next)||input.nonmagical!==true||input.completed!==true||!bounded(input.oldCm,150)||Number(input.oldCm)<=0||!bounded(input.newCm,Number(input.oldCm))||Number(input.newCm)<=0||!bounded(input.oldKg,999999)||!bounded(input.newKg,Number(input.oldKg)))throw Error("Registra un oggetto non magico entro un cubo di 1,5 m, il nuovo oggetto non magico di dimensioni/massa non superiori e i 10 minuti effettivi.");
  subject=original;summary=original+" → "+next+"; dimensioni e massa non superiori alla fonte.";p=elapsedActivityPatch(a,100);
 }
 const last={effect:input.effect,target:subject,summary};
 return {...(input.effect==="major"?{}:consumeTurnAction(a,"action")),...p,...patch({...s,stone:null,destroyed:true,last})};
}
export function transmuterPolymorphReference(card,catalog){
 return ["metamorfosi","polymorph"].includes(norm(card?.name))&&verifiedTransmutation(card,catalog)&&/^4(?:\s*°)?(?:\s*livello)?$/.test(String(verifiedSpellMechanics(card,catalog)?.attributes?.livello??"").trim().toLowerCase());
}
