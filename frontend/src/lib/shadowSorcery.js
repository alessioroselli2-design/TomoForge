import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated,spellClassCandidates} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {verifiedSpellMechanics,reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {cardSpellLevel} from "./characterLivingCards";
import {normalizeRuleName as norm} from "./transformationState";
import {changeVitals} from "./characterPlay";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export const shadowSorcery=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="sorcerer"&&c.edition==="2014"&&["magia delle ombre","shadow magic"].includes(c.sub))??null;
const empty=()=>({version:1,serial:0,hounds:[],umbral:0,last:null});
export function shadowState(a){
 const s=a.magia_ombre_gioco;if(s==null)return empty();
 if(s.version!==1||int(s.serial,0,999999)===null||int(s.umbral,0,10)===null||!Array.isArray(s.hounds)||s.hounds.length>20||s.hounds.some(r=>int(r.id,1,s.serial)===null||!text(r.target)||!text(r.position)||int(r.remaining,1,50)===null||int(r.hp,1,37)===null||int(r.temporary,0,10)===null||int(r.actedRound,0,999999)===null)||new Set(s.hounds.map(r=>r.id)).size!==s.hounds.length)throw Error("Registro Magia delle Ombre non riconosciuto.");return s;
}
export function shadowInfo(a,refs=[]){const c=shadowSorcery(a,refs);if(!c)return null;const f=classFeatures(a,refs).find(r=>r.id==="sorcery");return {level:c.level,state:shadowState(a),points:f?featurePool(a,f).available:0,resource:f};}
const spend=(a,p,n)=>{if(!p?.resource||p.points<n)throw Error("Punti Stregoneria insufficienti.");return adjustClassPool(a,p.resource,n);};
export function shadowDarknessKnown(a,card,options={}){
 return Boolean(shadowSorcery(a,options.sourceRefs)?.level>=3&&["oscurita","darkness"].includes(norm(card?.name))&&cardSpellLevel(card)===2&&reviewedSpellCandidates(card,options.catalog).length);
}
export function shadowDarknessGrant(a,card,options={}){
 if(!shadowDarknessKnown(a,card,options))return null;const p=shadowInfo(a,options.sourceRefs);
 return p?.resource?{feature:p.resource,available:Math.floor(p.points/2),total:Math.floor(p.resource.total/2),cost:2,shadowDarkness:true}:null;
}
export function shadowDarknessActive(a,refs=[]){return Boolean(shadowSorcery(a,refs)?.level>=3&&a.effetti_attivi?.some(r=>r.shadowDarkness===true&&r.concentration));}
export function summonHound(a,{target,targetDistance,visible,position,spawnDistance,unoccupied,initiative}={},refs=[]){
 const p=shadowInfo(a,refs),s=p?.state;
 if(!p||p.level<6||!able(a)||actionBlock(a,"bonus")||!text(target)||!dist(targetDistance,36)||visible!==true||!text(position)||!dist(spawnDistance,9)||unoccupied!==true||int(initiative,1,20)===null||s.hounds.length>=20||s.serial>=999999)throw Error("Segugio del Malaugurio: azione bonus, bersaglio visibile entro 36 m e spazio libero entro 9 m dal bersaglio.");
 const id=s.serial+1;
 return {...consumeTurnAction(a,"bonus"),...spend(a,p,3),magia_ombre_gioco:{...s,serial:id,hounds:[...s.hounds,{id,target:target.trim(),position:position.trim(),remaining:50,hp:37,temporary:Math.floor(p.level/2),actedRound:0,initiative:Number(initiative)+2}],last:null}};
}
export function houndAction(a,{id,target,position,move=0,direct,attack=false,distance,natural,second,externalMode="normal",pack=false,ac,roll,save,saveModifier,inside=false}={},refs=[]){
 const p=shadowInfo(a,refs),s=p?.state,h=s?.hounds.find(r=>r.id===int(id,1,999999)),t=turnState(a),m=Number(move);
 if(!h||h.actedRound===t.round||!dist(move,15)||m>0&&(!text(position)||direct!==true)||typeof attack!=="boolean"||typeof inside!=="boolean")throw Error("Segugio: un turno registrato, movimento diretto verso il bersaglio fino a 15 m.");
 let last={id:h.id,target:h.target,move:m},next={...h,position:m>0?position.trim():h.position,actedRound:t.round};
 if(attack){
  const first=int(natural,1,20),sec=int(second,1,20),ca=int(ac,1,60),adv=pack||externalMode==="advantage",dis=externalMode==="disadvantage",mode=adv===dis?"normal":adv?"advantage":"disadvantage";
  if(norm(target)!==norm(h.target)||!dist(distance,1.5)||first===null||ca===null||!["normal","advantage","disadvantage"].includes(externalMode)||mode!=="normal"&&sec===null)throw Error("Il segugio attacca solo il suo bersaglio entro 1,5 m.");
  const d20=mode==="advantage"?Math.max(first,sec):mode==="disadvantage"?Math.min(first,sec):first,total=d20+5,hit=d20===20||d20!==1&&total>=ca,dice=d20===20?4:2,damage=hit?int(roll,dice,dice*6):0,ts=hit?int(save,1,20):0,mod=hit?int(saveModifier,-30,30):0;
  if(damage===null||ts===null||mod===null)throw Error("Morso: dadi e TS Forza CD 13 effettivi.");
  last={...last,natural:d20,total,hit,damage:hit?damage+3:0,prone:hit&&ts+mod<13};
 }
 if(inside){const absorbed=Math.min(5,next.temporary);next={...next,temporary:next.temporary-absorbed,hp:Math.max(0,next.hp-(5-absorbed))};last.wallDamage=5;}
 return {magia_ombre_gioco:{...s,hounds:s.hounds.flatMap(r=>r!==h?[r]:next.hp?[next]:[]),last}};
}
export function damageHound(a,{id,damage,targetDead=false}={},refs=[]){
 const p=shadowInfo(a,refs),h=p?.state.hounds.find(r=>r.id===int(id,1,999999)),n=int(damage,0,9999);
 if(!h||typeof targetDead!=="boolean"||!targetDead&&n===null)throw Error("Registra danni effettivi al segugio o morte effettiva del bersaglio.");
 const absorbed=Math.min(h.temporary,n??0),hp=targetDead?0:Math.max(0,h.hp-((n??0)-absorbed));
 return {magia_ombre_gioco:{...p.state,hounds:p.state.hounds.flatMap(r=>r!==h?[r]:hp?[{...r,hp,temporary:h.temporary-absorbed}]:[])}};
}
export function shadowHoundSave(a,card,options={}){
 const v=options.houndSave;if(!v)return null;const p=shadowInfo(a,options.sourceRefs),h=p?.state.hounds.find(r=>r.id===int(v.id,1,999999)),mech=verifiedSpellMechanics(card,options.catalog),level=cardSpellLevel(card),casterList=spellClassCandidates(a,card,level,options).filter(c=>c.dc!==null&&c.maxKnownLevel>=level),caster=casterList.find(c=>c.id===v.caster)??(casterList.length===1&&!v.caster?casterList[0]:null),d1=int(v.d1,1,20),d2=int(v.d2,1,20),bonus=int(v.modifier,-30,30);
 if(!h||norm(h.target)!==norm(v.target)||!dist(v.distance,1.5)||!caster||!reviewedSpellCandidates(card,options.catalog).length||mech?.attributes?.danno_dadi_verificati?.mode!=="save"||d1===null||bonus===null||typeof v.advantage!=="boolean"||!v.advantage&&d2===null||options.eldritchSave||options.coronaSave||options.magicalAmbush||options.splitEnchantment||options.deathReaper)throw Error("Segugio: bersaglio effettivo entro 1,5 m dal segugio, incantesimo verificato con TS, classe e d20 effettivi.");
 const natural=v.advantage?d1:Math.min(d1,d2),total=natural+bonus;
 return {target:h.target,natural,total,dc:caster.dc,outcome:total>=caster.dc?"success":"failure"};
}
export function shadowWalk(a,{destination,distance,originDim,targetDim,visible,unoccupied}={},refs=[]){
 const p=shadowInfo(a,refs);if(!p||p.level<14||!able(a)||actionBlock(a,"bonus")||!text(destination)||!dist(distance,18)||originDim!==true||targetDim!==true||visible!==true||unoccupied!==true)throw Error("Passo d’Ombra: azione bonus, da luce fioca/buio a spazio libero visibile in luce fioca/buio entro 18 m.");
 return {...consumeTurnAction(a,"bonus"),magia_ombre_gioco:{...p.state,last:{kind:"walk",destination:destination.trim(),distance:Number(distance)}}};
}
export function umbralActive(a,refs=[]){return Boolean(shadowSorcery(a,refs)?.level>=18&&shadowState(a).umbral>0&&able(a));}
export function umbralForm(a,enable,refs=[]){
 const p=shadowInfo(a,refs);if(!p||p.level<18||!able(a)||typeof enable!=="boolean"||enable===umbralActive(a,refs)||actionBlock(a,"bonus"))throw Error("Forma Umbratile: azione bonus, 6 punti per attivarla.");
 return {...consumeTurnAction(a,"bonus"),...(enable?spend(a,p,6):{}),magia_ombre_gioco:{...p.state,umbral:enable?10:0}};
}
export function umbralWall(a,dice,refs=[]){
 const n=int(dice,1,10),t=turnState(a);if(!umbralActive(a,refs)||n===null||t.umbralWall)throw Error("Forma Umbratile: se termini in un oggetto, registra un d10 forza.");
 return {...changeVitals(a,"damage",n,{sourceRefs:refs}),turno_gioco:{...t,umbralWall:true}};
}
export function endUmbralOnIncapacity(a){return a.magia_ombre_gioco?.umbral>0?{magia_ombre_gioco:{...shadowState(a),umbral:0}}:{};}
export function elapseShadowSorcery(a,rounds){if(a.magia_ombre_gioco==null)return {};const s=shadowState(a);return {magia_ombre_gioco:{...s,umbral:!able(a)?0:Math.max(0,s.umbral-rounds),hounds:s.hounds.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))}};}
