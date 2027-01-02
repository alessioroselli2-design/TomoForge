// Reviewed original owner Tasha (2014 rules), physical p.24: an infused
// heart creates one independent homunculus. No invented map or enemy facts.
import {artificerLevel,infusionState} from "./artificerInfusions";
import {classSpellcasting,classIncapacitated} from "./classFeatures";
import {effectiveAbilityModifier} from "./effectiveAbility";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {elapsedActivityPatch,knownSpell} from "./characterLivingCards";
import {normalizeRuleName as norm} from "./transformationState";

const key="servo omuncolo",field="servo_omuncolo_gioco";
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const commands=["dodge","strike","dash","disengage","help","hide","search","ready","object","other"];
const types=["Acido","Contundente","Forza","Freddo","Fuoco","Fulmine","Necrotico","Perforante","Psichico","Radioso","Tagliente","Tuono","Veleno"];
const dead=a=>a.tiri_salvezza_morte?.status==="dead";
const patch=s=>({[field]:s});
function heart(a,refs=[]){return a.infusioni_artefice&&artificerLevel(a,refs)>=2?infusionState(a).active.find(r=>r.key===key)??null:null;}
function read(a){
 const s=a[field];if(s==null)return null;
 if(!s||s.version!==1||!text(s.heart)||typeof s.name!=="string"||s.name.length>100||!["alive","vanished"].includes(s.status)||!Number.isInteger(s.hp)||!Number.isInteger(s.max)||s.max<1||s.max>50||s.hp<0||s.hp>s.max||s.status==="alive"&&(!s.name.trim()||s.hp<1)||s.status==="vanished"&&s.hp!==0||!Number.isInteger(s.actedRound)||s.actedRound<0||typeof s.reactionUsed!=="boolean"||typeof s.incapacitated!=="boolean"||s.command!==null&&(!commands.includes(s.command?.kind)||!Number.isInteger(s.command.round)||s.command.round<1))throw Error("Registro Servo Omuncolo non riconosciuto.");
 return s;
}
export function homunculusInfo(a,refs=[],dynamic){
 const h=heart(a,refs);if(!h)return null;
 const level=artificerLevel(a,refs),intMod=effectiveAbilityModifier(a,"int",dynamic),caster=classSpellcasting(a,refs,dynamic).find(r=>r.id==="artificer"),pb=2+Math.floor((Number(a.livello)-1)/4);
 if(intMod===null||!caster||!Number.isInteger(pb))return null;
 const max=Math.max(1,1+intMod+level),stored=read(a),s=stored?.heart===h.target?stored:null;
 const companion=s?{...s,max,hp:s.status==="vanished"||dead(a)?0:Math.min(max,Math.max(1,s.hp+max-s.max)),...(dead(a)?{status:"vanished",command:null}:{})}:null;
 return {heart:h,level,pb,max,attack:caster.attack,damageBonus:pb,ac:13,dexSave:2+pb,stealth:2+pb,perception:2*pb,passivePerception:10+2*pb,companion,dead:dead(a)};
}
export function registerHomunculus(a,{name}={},refs=[],dynamic){
 const p=homunculusInfo(a,refs,dynamic);
 if(!p||p.dead||p.companion||!text(name))throw Error("Registra il Servo Omuncolo appena creato dall’infusione attiva, con un nome.");
 return patch({version:1,heart:p.heart.target,name:name.trim(),status:"alive",hp:p.max,max:p.max,actedRound:0,reactionUsed:false,incapacitated:false,command:null,last:null});
}
function live(a,refs=[],dynamic){const p=homunculusInfo(a,refs,dynamic);if(!p?.companion||p.companion.status!=="alive"||!p.companion.hp)throw Error("Servo Omuncolo non presente: serve il cuore realmente infuso.");return p;}
export function homunculusCommand(a,kind,refs=[],dynamic){
 const p=live(a,refs,dynamic),c=p.companion,t=turnState(a);
 if(!commands.includes(kind)||classIncapacitated(a)||c.incapacitated||c.actedRound===t.round||c.command?.round===t.round||actionBlock(a,"bonus"))throw Error("Ordine unico: azione bonus del personaggio prima del turno del servitore.");
 return {...consumeTurnAction(a,"bonus"),...patch({...c,command:{kind,round:t.round}})};
}
export function homunculusAction(a,input={},refs=[],dynamic){
 const p=live(a,refs,dynamic),c=p.companion,t=turnState(a),kind=input.kind,mode=input.movementMode??"walk",move=input.move??0,moveCap=(mode==="fly"?9:6)*(kind==="dash"?2:1);
 if(c.actedRound===t.round||c.incapacitated||!commands.includes(kind)||!["walk","fly"].includes(mode)||!dist(move,moveCap)||!classIncapacitated(a)&&kind!=="dodge"&&!(c.command?.round===t.round&&c.command.kind===kind))throw Error("Turno autonomo: Schivata senza ordine; altre azioni solo se ordinate o artefice incapacitato. Rispetta il movimento.");
 let last={kind,round:t.round,move:Number(move),movementMode:mode};
 if(kind==="strike"){
  const n=int(input.natural,1,20),second=int(input.second,1,20),ac=int(input.ac,1,99),cover=input.cover??"none",roll=input.rollMode??"normal";
  if(!text(input.target)||input.visible!==true||!dist(input.distance,9)||n===null||ac===null||!["none","half","three-quarters"].includes(cover)||!["normal","advantage","disadvantage"].includes(roll)||roll!=="normal"&&second===null||p.attack===null)throw Error("Colpo di Forza: bersaglio visibile entro 9 m, CA base, copertura e d20 effettivi.");
  const selected=roll==="advantage"?Math.max(n,second):roll==="disadvantage"?Math.min(n,second):n,total=selected+p.attack,defense=ac+(cover==="half"?2:cover==="three-quarters"?5:0),critical=selected===20,hit=critical||selected!==1&&total>=defense;
  const dice=hit?(critical?2:1):0,rolls=input.damageRolls??[];
  if(!Array.isArray(rolls)||rolls.length!==dice||rolls.some(r=>int(r,1,4)===null))throw Error("Registra i "+dice+"d4 effettivi del Colpo di Forza.");
  const raw=hit?rolls.reduce((sum,r)=>sum+Number(r),0)+p.damageBonus:0,defenseType=input.defense??"normal";
  if(!["normal","resistant","immune","vulnerable"].includes(defenseType))throw Error("Difesa effettiva non riconosciuta.");
  const damage=defenseType==="immune"?0:defenseType==="resistant"?Math.floor(raw/2):defenseType==="vulnerable"?raw*2:raw;
  last={...last,target:input.target.trim(),distance:Number(input.distance),natural:selected,total,ac:defense,hit,critical,damage,raw,defense:defenseType,type:"forza",damageRolls:rolls.map(Number)};
 }else if(["help","hide","search","ready","object","other"].includes(kind)){
  if(!text(input.target))throw Error("Indica il bersaglio o lo scopo effettivo dell’azione del servitore.");last.target=input.target.trim();
 }
 // His own new turn refreshes the independent reaction, including a reaction
 // used during the Artificer's preceding turn.
 return patch({...c,actedRound:t.round,command:null,reactionUsed:false,last});
}
export function homunculusSkipTurn(a,refs=[],dynamic){
 const p=live(a,refs,dynamic),c=p.companion,t=turnState(a);
 if(!c.incapacitated||c.actedRound===t.round)throw Error("Il turno può essere saltato solo se il servitore è incapacitato.");
 return patch({...c,actedRound:t.round,command:null,reactionUsed:false,last:{kind:"skip",round:t.round}});
}
export function homunculusCondition(a,{incapacitated}={},refs=[],dynamic){
 const p=live(a,refs,dynamic);if(typeof incapacitated!=="boolean")throw Error("Indica lo stato reale del servitore.");
 return patch({...p.companion,incapacitated});
}
export function homunculusDamage(a,input={},refs=[],dynamic){
 const p=live(a,refs,dynamic),c=p.companion,n=int(input.amount,0,9999),type=types.find(x=>norm(x)===norm(input.type));
 if(n===null||!type)throw Error("Indica il danno effettivo al servitore.");
 let amount=type==="Veleno"?0:n,last={kind:"damage",type,raw:n,amount};
 if(input.dexHalf===true&&type!=="Veleno"){
  const save=int(input.save,-20,99),dc=int(input.dc,1,40);
  if(save===null||dc===null)throw Error("Elusione: indica il totale effettivo del TS Destrezza e la CD.");
  const success=save>=dc;amount=c.incapacitated?(success?Math.floor(n/2):n):(success?0:Math.floor(n/2));
  last={...last,amount,save,dc,success,evasion:!c.incapacitated};
 }
 const hp=Math.max(0,c.hp-amount);return patch({...c,hp,status:hp?"alive":"vanished",command:hp?c.command:null,last});
}
export function homunculusMending(a,{rolls,touch,completed,card,catalog}={},refs=[],dynamic){
 const p=live(a,refs,dynamic),c=p.companion;
 if(classIncapacitated(a)||touch!==true||completed!==true||!Array.isArray(rolls)||rolls.length!==2||rolls.some(r=>int(r,1,6)===null)||!["riparare","mending"].includes(norm(card?.name))||!reviewedSpellCandidates(card,catalog).length||!knownSpell(a,card,{catalog,sourceRefs:refs,dynamic}))throw Error("Riparare: trucchetto verificato conosciuto, un minuto effettivo, contatto e 2d6.");
 const elapsed=elapsedActivityPatch(a,10,{casting:true}),hp=Math.min(p.max,c.hp+rolls.reduce((sum,r)=>sum+Number(r),0));
 return {...elapsed,...patch({...c,hp,last:{kind:"mending",healed:hp-c.hp}})};
}
export function homunculusDeliveryAvailable(a,card,options={}){
 const p=homunculusInfo(a,options.sourceRefs,options.dynamic),c=p?.companion;
 if(!c||c.status!=="alive"||c.incapacitated||c.reactionUsed||!reviewedSpellCandidates(card,options.catalog).length)return false;
 const spell=verifiedSpellMechanics(card,options.catalog);return ["contatto","touch","tocco"].includes(norm(spell?.attributes?.gittata))&&options.metamagic!=="distant";
}
export function homunculusDelivery(a,card,options={}){
 const d=options.homunculusDelivery;if(!d)return {};
 if(options.pactFamiliarDelivery||options.wildCompanionDelivery||options.trickeryOrigin||options.wildfireOrigin==="spirit"||!homunculusDeliveryAvailable(a,card,options)||!text(d.target)||d.touch!==true||!dist(d.distance,36)||options.healTarget==="self"&&norm(d.target)!=="te stesso"||options.healTarget==="ally"&&norm(d.target)==="te stesso"||options.spellAugment?.target&&norm(options.spellAugment.target)!==norm(d.target))throw Error("Incanalare Magia: servitore entro 36 m, reazione libera, bersaglio effettivamente toccato.");
 const normalized=v=>["te stesso","me stesso","te stessa","me stessa","self","io"].includes(norm(v))?"self":norm(v);
 const twinned=options.metamagic==="twinned";
 if(twinned){
  if(!text(d.secondTarget)||d.secondTouch!==true||normalized(d.target)===normalized(d.secondTarget))throw Error("Incanalare Magia gemellato: registra due creature distinte entrambe realmente toccate dal servitore.");
  const rows=options.twinnedHealing??options.twinnedSaveDamage?.targets;
  if(Array.isArray(rows)&&rows.length===2){const expected=rows.map(r=>r.self===true?"self":normalized(r.name));if(!expected.includes(normalized(d.target))||!expected.includes(normalized(d.secondTarget)))throw Error("I due bersagli toccati devono corrispondere al lancio gemellato.");}
 }else if(d.secondTouch===true||String(d.secondTarget??"").trim())throw Error("Un lancio non gemellato richiede un solo bersaglio del servitore.");
 const c=homunculusInfo(a,options.sourceRefs,options.dynamic).companion;
 return patch({...c,reactionUsed:true,last:{kind:"delivery",spell:card.name,target:d.target.trim(),...(twinned?{secondTarget:d.secondTarget.trim()}:{}),distance:Number(d.distance)}});
}
export function homunculusOwnerDeath(a){
 const h=heart(a);if(!h)return {};const s=read(a);return patch({version:1,heart:h.target,name:s?.name??"",status:"vanished",hp:0,max:s?.max??1,actedRound:0,reactionUsed:false,incapacitated:false,command:null,last:{kind:"owner-death"}});
}
