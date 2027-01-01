import {creationBard,inspirationDancerCommand,moteResult} from "./creationBard";
import {eloquenceBard,unfailingInspiration} from "./eloquenceBard";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool,spellClassCandidates} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
export const bardContext=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014")??null;
export const valorBard=(a,refs=[])=>{const c=bardContext(a,refs);return c?.level>=3&&["collegio del valore","college of valor"].includes(c.sub)?c:null;};
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
// Tasha, Italian original p. 28. A received die belongs to the recipient,
 // not to the Bard's turn or spell slots. Only independently reviewed direct
 // spell effects are offered; ongoing damage and ambiguous effects stay out.
const magicKinds=["spell-damage","spell-heal"];
const directHealing={"cura ferite":1,"parola guaritrice":1,"preghiera di guarigione":2,"parola guaritrice di massa":3,"cura ferite di massa":5,"guarigione":6,"guarigione di massa":9};
const spellLevel=card=>{const v=String(card?.attributes?.livello??"").trim().toLowerCase();return v==="trucchetto"?0:/^[0-9](?:\s*°)?(?:\s*livello)?$/.test(v)?Number(v[0]):null;};
export const magicInspirationEnabled=(a,refs=[])=>Boolean(bardContext(a,refs)?.level>=2&&a.ispirazione_magica_gioco===true);
export function magicInspirationToggle(a,enabled,refs=[]){
 if(typeof enabled!=="boolean"||!(bardContext(a,refs)?.level>=2))throw Error("Ispirazione Magica richiede almeno 2 livelli da Bardo (Tasha).");
 return {ispirazione_magica_gioco:enabled};
}
export function magicInspirationOptions(catalog,kind){
 if(!magicKinds.includes(kind)||catalog?.edition!=="2014")return [];
 const all=[...(catalog.baseSpells||[]),...(catalog.subclassSpells||[]),...(catalog.spiritSessionSpells||[]),...(catalog.invocationSpells||[])],seen=new Set();
 return all.filter(card=>{
  if(typeof card?.id!=="string"||!reviewedSpellCandidates(card,catalog).length)return false;
  const mechanics=verifiedSpellMechanics(card,catalog)?.attributes??{},name=norm(card.name),level=spellLevel(card),key=name+":"+level;
  if(seen.has(key)||!mechanics.tempo_lancio||!mechanics.durata)return false;
  const eligible=kind==="spell-heal"?Object.hasOwn(directHealing,name)&&directHealing[name]===level:(
   Boolean(mechanics.danno_dadi_verificati)||mechanics.infligge_danno===true&&/^istantane[ao]/.test(norm(mechanics.durata))
  )&&!mechanics.danno_periodico_verificato;
  if(eligible)seen.add(key);return eligible;
 });
}
export const bardDie=l=>l>=15?12:l>=10?10:l>=5?8:6;
export function inspirationState(a){
 const s=a.ispirazione_bardica_gioco;
 if(s==null)return {version:1,grants:[],last:null};
 if(s.version!==1||!Array.isArray(s.grants)||s.grants.length>100||s.grants.some(r=>!text(r.target)||![6,8,10,12].includes(r.die)||!Number.isInteger(r.rounds)||r.rounds<1||r.rounds>100||typeof r.combat!=="boolean"||r.magic!==undefined&&typeof r.magic!=="boolean")||new Set(s.grants.map(r=>norm(r.target))).size!==s.grants.length)throw Error("Registro Ispirazione Bardica non riconosciuto.");
 return s;
}
export function inspirationInfo(a,refs=[]){
 const c=bardContext(a,refs);if(!c)return null;
 const feature=classFeatures(a,refs).find(f=>f.id==="inspiration"),pool=featurePool(a,feature);
 return {c,feature,pool,die:bardDie(c.level),combat:Boolean(valorBard(a,refs)),state:inspirationState(a)};
}
export function grantBardInspiration(a,{target,distance,hears,otherCreature,noExistingDie,commandDancer=false}={},refs=[]){
 const info=inspirationInfo(a,refs);
 if(!info?.pool.available||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"bonus")||!text(target)||!meters(distance,18)||hears!==true||otherCreature!==true||noExistingDie!==true||info.state.grants.length>=100||info.state.grants.some(r=>norm(r.target)===norm(target)))throw Error("Ispirazione Bardica: altra creatura che ti sente entro 18 m, senza un dado di Ispirazione già attivo, azione bonus.");
 return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,info.feature,1),...(commandDancer?inspirationDancerCommand(a,refs):{}),ispirazione_bardica_gioco:{...info.state,grants:[...info.state.grants,{target:target.trim(),die:info.die,rounds:100,combat:info.combat,...(magicInspirationEnabled(a,refs)?{magic:true}:{}),...(unfailingInspiration(a,refs)?{unfailing:true}:{}),...(creationBard(a,refs)?{creation:true}:{})}]}};
}
export function useBardInspiration(a,{target,kind,roll,baseTotal,dc="",beforeOutcome=false,allyReaction=false,weaponDamage=false,naturalRoll="",actualOutcome="",moteSecond="",moteTargets,spellId="",spellTarget="",catalog}={},refs=[]){
 const s=inspirationState(a),grant=s.grants.find(r=>norm(r.target)===norm(target)),rawDie=int(roll,1,grant?.die??0),base=int(baseTotal,-30,9999),difficulty=dc===""?null:int(dc,1,9999);
 if(magicKinds.includes(kind)){
  const spell=magicInspirationOptions(catalog,kind).find(r=>r.id===spellId);
  if(!grant?.magic||!bardContext(a,refs)||rawDie===null||base===null||base<=0||!spell||!text(spellTarget)||dc!==""||actualOutcome||moteSecond)throw Error("Ispirazione Magica: registra un incantesimo verificato appena lanciato dal destinatario e una creatura realmente danneggiata o curata.");
  const last={target:grant.target,kind,die:rawDie,base,total:base+rawDie,round:turnState(a).round,spellId:spell.id,spell:spell.name,spellTarget:spellTarget.trim()};
  return {ispirazione_bardica_gioco:{...s,grants:s.grants.filter(r=>r!==grant),last}};
 }
 if(!grant||!bardContext(a,refs)||rawDie===null||base===null||!["check","save","attack","damage","ac"].includes(kind)||["damage","ac"].includes(kind)&&!grant.combat||kind==="damage"&&(weaponDamage!==true||base<0)||kind==="ac"&&(allyReaction!==true||beforeOutcome!==true||base<1)||["check","save","attack"].includes(kind)&&beforeOutcome!==true||dc!==""&&difficulty===null)throw Error("Registra l’utilizzo reale del dado ricevuto; per il Valore valgono anche danno dell’arma e CA con la reazione del destinatario.");
 const natural=int(naturalRoll,1,20);if(["attack","ac"].includes(kind)&&natural===null)throw Error("Registra anche il d20 naturale del tiro per colpire.");
 const {die,extra}=moteResult(a,grant,kind,rawDie,{secondDie:moteSecond,targets:moteTargets},refs);
 const total=base+die,qualifies=["check","save","attack"].includes(kind),unfailing=Boolean(grant.unfailing||unfailingInspiration(a,refs));
 let success=difficulty===null?(kind==="attack"&&natural===1?false:kind==="attack"&&natural===20?true:null):kind==="ac"?natural===1||natural!==20&&total>difficulty:kind==="attack"?natural===20||natural!==1&&total>=difficulty:kind==="damage"?null:total>=difficulty;
 if(actualOutcome&&(!["success","failure"].includes(actualOutcome)||success!==null&&success!==(actualOutcome==="success")))throw Error("L’esito reale non corrisponde al tiro.");
 if(success===null&&actualOutcome)success=actualOutcome==="success";
 if(qualifies&&unfailing&&success===null)throw Error("Ispirazione Infallibile richiede l’esito reale per sapere se conservare il dado.");
 const retained=qualifies&&unfailing&&success===false,last={target:grant.target,kind,die,base,total,dc:difficulty,round:turnState(a).round,...(natural!==null?{natural}:{}),...(success!==null?{success}:{}),...(retained?{retained:true}:{}),...extra};
 return {ispirazione_bardica_gioco:{...s,grants:retained?s.grants:s.grants.filter(r=>r!==grant),last}};
}
export function elapseBardInspiration(a,rounds){
 if(a.ispirazione_bardica_gioco==null)return {};
 const s=inspirationState(a);
 if(!Number.isInteger(rounds)||rounds<0)throw Error("Durata Ispirazione non riconosciuta.");
 return {ispirazione_bardica_gioco:{...s,grants:s.grants.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),...(rounds>0&&s.last?{last:{...s.last,infectiousUsed:true}}:{})}};
}
export function dismissBardInspiration(a,target){
 const s=inspirationState(a),g=s.grants.find(r=>norm(r.target)===norm(target));if(!g)throw Error("Dado non più attivo.");
 return {ispirazione_bardica_gioco:{...s,grants:s.grants.filter(r=>r!==g)}};
}
export function valorMagicCasters(a,card,level,options={}){
 if(!(valorBard(a,options.sourceRefs)?.level>=14)||!reviewedSpellCandidates(card,options.catalog).length)return [];
 return spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level);
}
export function valorBattleMagic(a,card,level,options={},time){
 if(!(valorBard(a,options.sourceRefs)?.level>=14)||time?.kind!=="action"||options.ritual||options.invocation||options.arcanum||options.specialCast||options.bladesingerCantrip)return null;
 const candidates=valorMagicCasters(a,card,level,options);
 if(!candidates.some(c=>c.id==="bard"))return null;
 const selected=options.valorCaster??(candidates.length===1?"bard":"");
 if(!selected)throw Error("Scegli la classe effettiva usata per lanciare questo incantesimo.");
 if(!candidates.some(c=>c.id===selected))throw Error("Scegli una classe che conosce effettivamente questo incantesimo.");
 return selected==="bard"?{name:card.name}:null;
}
export function valorMagicPending(a,refs=[]){const row=turnState(a).valorMagic;return valorBard(a,refs)?.level>=14&&row&&typeof row.name==="string"&&row.name.trim()&&row.name.length<=200&&!turnState(a).bonus?row:null;}

export function infectiousAvailable(a,refs=[]){
 const c=eloquenceBard(a,refs),s=inspirationState(a),f=classFeatures(a,refs).find(r=>r.id==="infectious-inspiration"),p=f?featurePool(a,f):null;
 return c?.level>=14&&s.last?.success===true&&["check","save","attack"].includes(s.last.kind)&&s.last.round===turnState(a).round&&!s.last.infectiousUsed&&!classIncapacitated(a)&&!activePolymorph(a)&&!actionBlock(a,"reaction")&&p?.available?{feature:f,pool:p,trigger:s.last.target}:null;
}
export function infectiousInspiration(a,{target,distance,hears,otherCreature,noExistingDie,triggerDistance}={},refs=[]){
 const info=infectiousAvailable(a,refs),s=inspirationState(a),c=eloquenceBard(a,refs);
 if(!info||!text(target)||norm(target)===norm(info.trigger)||!meters(distance,18)||!meters(triggerDistance,18)||hears!==true||otherCreature!==true||noExistingDie!==true||s.grants.length>=100||s.grants.some(r=>norm(r.target)===norm(target)))throw Error("Ispirazione Contagiosa: reazione dopo un uso riuscito da creatura entro 18 m; nuovo destinatario diverso che ti sente entro 18 m senza dado attivo.");
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,info.feature,1),ispirazione_bardica_gioco:{...s,last:{...s.last,infectiousUsed:true},grants:[...s.grants,{target:target.trim(),die:bardDie(c.level),rounds:100,combat:false,unfailing:true,...(magicInspirationEnabled(a,refs)?{magic:true}:{})}]}};
}
