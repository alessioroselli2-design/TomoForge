import {gameClassContexts,classIncapacitated,spellClassCandidates} from "./classFeatures";
import {ownedWeapons} from "./classPlayCatalog";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {elapsedActivityPatch} from "./characterLivingCards";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {battleCombatActive} from "./battleMaster";
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,bonds:[],marks:[]});
export function eldritchKnight(a,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=3&&["cavaliere mistico","cavaliere arcano","eldritch knight"].includes(c.sub))??null;}
export function eldritchState(a){
 const s=a.cavaliere_mistico_gioco;if(s==null)return empty();
 if(s.version!==1||!Array.isArray(s.bonds)||s.bonds.length>2||s.bonds.some(r=>!text(r.id)||!text(r.name))||new Set(s.bonds.map(r=>r.id)).size!==s.bonds.length||!Array.isArray(s.marks)||s.marks.length>100||s.marks.some(r=>!text(r.target)||int(r.rounds,1,2)===null))throw Error("Registro Cavaliere Mistico non riconosciuto.");
 return s;
}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function eldritchWeapons(a,catalog,refs=[]){const c=eldritchKnight(a,refs);return c?ownedWeapons(a,catalog,c).filter(w=>!w.pactWeapon&&!w.psychicBlade&&!w.beastWeapon&&!w.improvised):[];}
export function bondWeapon(a,{id,replace="",completed,touch}={},catalog,refs=[]){
 const c=eldritchKnight(a,refs),s=eldritchState(a),w=eldritchWeapons(a,catalog,refs).find(r=>r.id===id);
 if(!c||!w||!able(a)||battleCombatActive(a)||completed!==true||touch!==true||s.bonds.some(r=>r.id===id)||s.bonds.length===2&&!s.bonds.some(r=>r.id===replace)||replace&&!s.bonds.some(r=>r.id===replace))throw Error("Legame con l’Arma: arma posseduta, rituale completato di un’ora con l’arma toccata; massimo due legami.");
 const p=elapsedActivityPatch(a,600),current=eldritchState({...a,...p});
 return {...p,cavaliere_mistico_gioco:{...current,bonds:[...s.bonds.filter(r=>r.id!==replace),{id:w.id,name:w.name}]}};
}
export function summonBondWeapon(a,{id,samePlane}={},refs=[]){
 const s=eldritchState(a),row=s.bonds.find(r=>r.id===id);
 if(!eldritchKnight(a,refs)||!able(a)||!row||samePlane!==true||actionBlock(a,"bonus"))throw Error("Arma Vincolata: arma legata nello stesso piano e azione bonus disponibile.");
 const p=consumeTurnAction(a,"bonus");return {...p,turno_gioco:{...p.turno_gioco,lastBondSummon:row}};
}
export function eldritchWarMagic(a,card,level,time,refs=[]){
 const c=eldritchKnight(a,refs);
 return c?.level>=7&&Number.isInteger(level)&&(level===0||c.level>=18)&&time?.kind==="action"&&card?.name?{name:String(card.name).slice(0,200),level}:null;
}
export function eldritchWarMagicPending(a,refs=[]){const c=eldritchKnight(a,refs),t=turnState(a),r=t.eldritchWarMagic;return c?.level>=7&&r&&typeof r.name==="string"&&!t.bonus?r:null;}
export function eldritchStrikeHit(a,{target,outcome,weapon,creature}={},refs=[]){
 const c=eldritchKnight(a,refs);
 if(!(c?.level>=10)||!weapon||creature===false||!["hit","critical"].includes(outcome))return {};
 if(!text(target))throw Error("Colpo Mistico: identifica la creatura effettivamente colpita con l’arma.");
 const s=eldritchState(a),marks=[...s.marks.filter(r=>norm(r.target)!==norm(target)),{target:target.trim(),rounds:2}];
 if(marks.length>100)throw Error("Limite del registro Colpo Mistico raggiunto.");
 return {cavaliere_mistico_gioco:{...s,marks}};
}
export function eldritchSavePlan(a,card,options={}){
 const c=eldritchKnight(a,options.sourceRefs),s=eldritchState(a),mechanics=verifiedSpellMechanics(card,options.catalog),attrs=mechanics?.attributes??{};
 const save=attrs.danno_dadi_verificati?.mode==="save"||attrs.richiede_tiro_salvezza===true||/forza|destrezza|costituzione|intelligenza|saggezza|carisma/.test(norm(attrs.tiro_salvezza));
 if(!(c?.level>=10)||!s.marks.length||!save||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const raw=String(attrs.livello??"").trim().toLowerCase(),level=raw==="trucchetto"?0:Number(raw),casters=spellClassCandidates(a,mechanics,level,options).filter(r=>r.dc!==null&&r.maxKnownLevel>=level);
 return casters.length?{marks:s.marks,casters}:null;
}
export function eldritchSave(a,card,options={}){
 const v=options.eldritchSave;if(!v)return null;
 const p=eldritchSavePlan(a,card,options),caster=p?.casters.find(c=>c.id===v.caster)??(p?.casters.length===1&&!v.caster?p.casters[0]:null),mark=p?.marks.find(r=>norm(r.target)===norm(v.target)),d1=int(v.d1,1,20),d2=int(v.d2,1,20),modifier=int(v.modifier,-30,30);
 if(!caster||!mark||v.inRange!==true||d1===null||typeof v.advantage!=="boolean"||!v.advantage&&d2===null||modifier===null||options.coronaSave||options.magicalAmbush||options.deathReaper||options.splitEnchantment)throw Error("Colpo Mistico: il prossimo TS della creatura colpita contro un tuo incantesimo, entro la gittata, d20 effettivi e classe.");
 const natural=v.advantage?d1:Math.min(d1,d2),total=natural+modifier,outcome=total>=caster.dc?"success":"failure",s=eldritchState(a);
 return {outcome,event:{target:mark.target,caster:caster.id,natural,total,dc:caster.dc,outcome,mode:v.advantage?"normal":"disadvantage"},patch:{cavaliere_mistico_gioco:{...s,marks:s.marks.filter(r=>r!==mark)}}};
}
export function arcaneCharge(a,{destination,distance,visible,unoccupied}={},refs=[]){
 const c=eldritchKnight(a,refs),t=turnState(a);
 if(!(c?.level>=15)||!able(a)||!t.surgeUsed||t.arcaneCharge||!text(destination)||!dist(distance,9)||visible!==true||unoccupied!==true)throw Error("Carica Arcana: Azione Impetuosa utilizzata, spazio visibile e libero entro 9 m prima o dopo l’azione aggiuntiva.");
 return {turno_gioco:{...t,arcaneCharge:{destination:destination.trim(),distance:Number(distance)}}};
}
export function elapseEldritch(a,rounds){
 if(a.cavaliere_mistico_gioco==null)return {};
 const s=eldritchState(a);return {cavaliere_mistico_gioco:{...s,marks:s.marks.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds}))}};
}
