import {gameClassContexts,classState} from "./classFeatures";
import {paladinConscious} from "./paladinAura";
import {turnState} from "./turnActions";
// Paladin 2014 Divine Sense: active through the end of the next turn,
// type and position but not identity; consecration/desecration presence.
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
const creatureKinds=["celestial","fiend","undead"],placeKinds=["consecrated","desecrated"],kinds=[...creatureKinds,...placeKinds,"other"];
const distance=v=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=1000?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
export function divineSenseActive(a,refs=[]){return gameClassContexts(a,refs).some(c=>c.id==="paladin"&&c.edition==="2014")&&Boolean(classState(a).active["divine-sense"])&&paladinConscious(a,refs);}
export function divineSenseDetect(a,{meters,kind,totalCover,position}={},refs=[]){
 const d=distance(meters);
 if(!divineSenseActive(a,refs)||d===null||!kinds.includes(kind)||typeof totalCover!=="boolean")throw Error("Percezione del Divino: privilegio attivo, distanza, tipo e copertura effettivi.");
 const creature=creatureKinds.includes(kind),place=placeKinds.includes(kind),within=d<=18,detected=within&&(creature&&!totalCover||place);
 if(detected&&creature&&!text(position))throw Error("Registra la posizione effettiva, non l'identità della creatura.");
 return {percezione_divina_gioco:{version:1,last:{detected,kind:detected?kind:null,position:detected&&creature?position.trim():null,round:turnState(a).round}}};
}
export function divineSenseLast(a){
 const s=a.percezione_divina_gioco;if(s==null)return null;const p=s.last;
 if(s.version!==1||!p||typeof p.detected!=="boolean"||!Number.isInteger(p.round)||p.round<1||p.round>999999||p.detected&&(![...creatureKinds,...placeKinds].includes(p.kind)||creatureKinds.includes(p.kind)&&!text(p.position)||placeKinds.includes(p.kind)&&p.position!==null)||!p.detected&&(p.kind!==null||p.position!==null))throw Error("Registro Percezione del Divino non riconosciuto.");
 return p;
}
export const divineSenseKindNames={celestial:"Celestiale",fiend:"Immondo",undead:"Non morto",consecrated:"Presenza consacrata",desecrated:"Presenza dissacrata",other:"Nessun tipo percepibile"};
