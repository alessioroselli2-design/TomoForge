import {giftEverLiving} from "./warlockInvocationFeatures";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {changeVitals,gameVitals} from "./characterPlay";
import {verifiedHealingDice,spellCastingTime,castingTimeRounds} from "./characterLivingCards";
import {verifiedSpellMechanics,reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {resolveDamageEvent} from "./advancedClassRules";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const modes=["normal","advantage","disadvantage"];
const dead=a=>a.tiri_salvezza_morte?.status==="dead";
const able=a=>!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a);
export const wildfireDruid=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="druid"&&c.edition==="2014"&&c.level>=2&&["circolo della fiamma","circle of wildfire"].includes(c.sub))??null;
export const wildfireSpiritProfile=Object.freeze({ac:13,walk:9,fly:9,hover:true,fireImmune:true,seedRange:18,teleportRange:4.5,conditions:["affascinato","afferrato","prono","spaventato","trattenuto"]});
const initial=()=>({version:1,spirit:null,flames:[],serial:0,flameUsed:0,recoveryUsed:false,last:null});
export function wildfireState(a){
 const s=a.circolo_fiamma_gioco;if(s==null)return initial();
 if(s.version!==1||int(s.serial,0,999999)===null||int(s.flameUsed,0,6)===null||typeof s.recoveryUsed!=="boolean"||
 s.spirit&&(!text(s.spirit.position)||int(s.spirit.max,15,105)===null||int(s.spirit.hp,1,s.spirit.max)===null||int(s.spirit.remaining,1,600)===null||int(s.spirit.actedRound,0,999999)===null||s.spirit.movedRound!==undefined&&int(s.spirit.movedRound,0,999999)===null)||
 !Array.isArray(s.flames)||s.flames.length>60||s.flames.some(f=>int(f.id,1,s.serial)===null||!text(f.position)||!text(f.creature)||int(f.remaining,1,10)===null)||new Set(s.flames.map(f=>f.id)).size!==s.flames.length)throw Error("Registro Circolo della Fiamma non riconosciuto.");
 return s;
}
const patch=s=>({circolo_fiamma_gioco:s});
export function wildfireInfo(a,refs=[]){
 const c=wildfireDruid(a,refs);if(!c)return null;const wis=int(a.sag,1,30),level=int(a.livello,1,20),s=wildfireState(a),pool=classFeatures(a,refs).find(r=>r.id==="wild-shape"),prof=level!==null?2+Math.floor((level-1)/4):null,mod=wis!==null?Math.floor((wis-10)/2):null;
 return {level:c.level,state:s,feature:pool,uses:pool?featurePool(a,pool).available:0,pb:prof,wis:mod,dc:mod!==null&&prof!==null?8+prof+mod:null,attack:mod!==null&&prof!==null?prof+mod:null,spiritHP:5+5*c.level};
}
export function wildfireSpiritActive(a,refs=[]){return Boolean(wildfireDruid(a,refs)&&!dead(a)&&wildfireState(a).spirit);}
export function reconcileWildfirePatch(a,delta){const next={...a,...delta};return next.circolo_fiamma_gioco&&dead(next)&&wildfireState(next).spirit?{...delta,...patch({...wildfireState(next),spirit:null})}:delta;}
const dice=(rolls,count,die)=>{if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,die)===null))throw Error("Registra "+count+"d"+die+" effettivi.");return rolls.reduce((n,r)=>n+Number(r),0);};
const roll20=({d1,d2,mode="normal",modifier=""}={})=>{const x=int(d1,1,20),y=int(d2,1,20),m=String(modifier??"").trim()===""?0:int(modifier,-30,30);if(x===null||m===null||!modes.includes(mode)||mode!=="normal"&&y===null)throw Error("Registra i d20 effettivi e il modificatore.");return {natural:mode==="advantage"?Math.max(x,y):mode==="disadvantage"?Math.min(x,y):x,modifier:m};};
const targetList=(targets,max,limit=60)=>Array.isArray(targets)&&targets.length<=limit&&new Set(targets.map(r=>norm(r.target))).size===targets.length&&targets.every(r=>text(r.target)&&dist(r.distance,max));
const dexResults=(p,targets,damage)=>{if(p.dc===null)throw Error("Completa la Saggezza del druido.");return targets.map(v=>{if(int(v.modifier,-30,30)===null)throw Error("Indica il modificatore effettivo del TS Destrezza.");const r=roll20(v),total=r.natural+r.modifier,success=total>=p.dc;return {target:v.target.trim(),total,success,damage:success?0:damage};});};
export function summonWildfire(a,{position,distance,visible,unoccupied,targets=[],rolls=[]}={},refs=[]){
 const p=wildfireInfo(a,refs),s=p?.state;
 if(!p||!p.feature||p.uses<1||!able(a)||actionBlock(a,"action")||!text(position)||!dist(distance,9)||visible!==true||unoccupied!==true||!targetList(targets,3)||targets.some(t=>t.self===true))throw Error("Evocare Spirito della Fiamma: azione, un uso Forma Selvatica, spazio libero visibile entro 9 m e creature effettive entro 3 m (tranne il druido).");
 const raw=targets.length?dice(rolls,2,6):0,results=dexResults(p,targets,raw);
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,p.feature,1),...patch({...s,spirit:{position:position.trim(),hp:p.spiritHP,max:p.spiritHP,remaining:600,actedRound:0,movedRound:0},last:{kind:"summon",position:position.trim(),results,damage:raw}})};
}
export function wildfireSpiritTurn(a,{action="dodge",move=0,position="",target,distance,visible,ac,d1,d2,mode="normal",modifier="",rolls=[],destination,teleportDistance,unoccupied,allies=[],targets=[]}={},refs=[]){
 const p=wildfireInfo(a,refs),s=p?.state,z=s?.spirit,t=turnState(a),incap=classIncapacitated(a);
 const choices=["dodge","seed","teleport","dash","disengage","help","hide","search","use-object"];
 if(!p||!wildfireSpiritActive(a,refs)||z.actedRound===t.round||!choices.includes(action)||!dist(move,action==="dash"?18:9)||Number(move)>0&&!text(position)||!incap&&action!=="dodge"&&(activePolymorph(a)||actionBlock(a,"bonus")))throw Error("Spirito della Fiamma: un turno subito dopo il druido; Schivata senza comando, altre azioni con un’azione bonus (se il druido non è incapacitato).");
 let at=Number(move)>0?position.trim():z.position,last={kind:"spiritTurn",action,move:Number(move),position:at};
 if(action==="seed"){
  const armor=int(ac,1,99);if(!text(target)||!dist(distance,18)||visible!==true||armor===null||p.attack===null)throw Error("Seme di Fiamma: bersaglio visibile al druido, entro 18 m dallo spirito e CA effettiva.");
  const r=roll20({d1,d2,mode,modifier}),total=r.natural+p.attack+r.modifier,outcome=r.natural===1?"miss":r.natural===20?"critical":total>=armor?"hit":"miss";
  const damage=outcome==="miss"?0:dice(rolls,outcome==="critical"?2:1,6)+p.pb;
  last={...last,target:target.trim(),natural:r.natural,total,ac:armor,outcome,damage};
 }else if(action==="teleport"){
  if(!text(destination)||!dist(teleportDistance,4.5)||visible!==true||unoccupied!==true||!targetList(allies,1.5)||allies.some(r=>r.willing!==true||!text(r.destination)||r.free!==true||r.visible!==true||!dist(r.teleportDistance,4.5))||new Set([norm(destination),...allies.map(r=>norm(r.destination))]).size!==allies.length+1||!targetList(targets,1.5)||targets.some(r=>allies.some(x=>norm(x.target)===norm(r.target))))throw Error("Teletrasporto Esplosivo: spazio libero visibile entro 4,5 m, alleati consenzienti entro 1,5 m, e creature effettive rimaste entro 1,5 m dal punto lasciato.");
  const raw=targets.length?dice(rolls,1,6)+p.pb:0,results=dexResults(p,targets,raw);
  at=destination.trim();last={...last,position:at,teleportDistance:Number(teleportDistance),allies:allies.map(r=>({target:r.target.trim(),destination:r.destination.trim()})),results,damage:raw};
 }else if(["help","hide","search","use-object"].includes(action)){
  if(action==="help"&&!text(target))throw Error("Indica la creatura effettivamente aiutata.");
  last={...last,...(text(target)?{target:target.trim()}:{}),external:true};
 }
 return {...(!incap&&action!=="dodge"?consumeTurnAction(a,"bonus"):{}),...patch({...s,spirit:{...z,position:at,actedRound:t.round,movedRound:t.round},last})};
}
export function wildfireSpiritVitals(a,{kind,amount,type=""}={},refs=[]){
 const p=wildfireInfo(a,refs),s=p?.state,z=s?.spirit,n=int(amount,1,9999);
 if(!wildfireSpiritActive(a,refs)||!z||n===null||!["damage","heal"].includes(kind))throw Error("Spirito non attivo o quantità non valida.");
 const immune=kind==="damage"&&norm(type)==="fuoco",hp=kind==="heal"?Math.min(z.max,z.hp+n):Math.max(0,z.hp-(immune?0:n));
 return patch({...s,spirit:hp?{...z,hp}:null,last:{kind:"spiritVitals",operation:kind,amount:immune?0:n,hp,immune}});
}
// Damage and healing use one verified extra d8, not another spell, slot, or
// turn action. Selecting the spirit origin changes geometry, not the caster's
// DC or the spell's actual range.
export function wildfireBondPlan(a,card,slotLevel,options={}){
 const p=wildfireDruid(a,options.sourceRefs);
 if(!p||p.level<6||!wildfireSpiritActive(a,options.sourceRefs)||activePolymorph(a)||!card||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),castTime=spellCastingTime(mechanics),elapsed=(castTime.kind==="long"?(castingTimeRounds(castTime)??Infinity):0)+(options.ritual?100:0);
 if(elapsed>=wildfireState(a).spirit.remaining)return null;
 const x=mechanics?.attributes??{},types=Array.isArray(x.tipi_danno)?x.tipi_danno.map(norm):[],transmuted=options.metamagic==="transmuted"?norm(options.transmuteTo):"";
 const fire=transmuted?transmuted==="fuoco":types.includes("fuoco");
 const healing=Boolean(verifiedHealingDice(card,slotLevel,options.catalog)),range=norm(x.gittata??x.range),originAllowed=Boolean(range&&!/^incantatore|^self|^personale/.test(range));
 return {fire,healing,originAllowed,position:wildfireState(a).spirit.position};
}
export function wildfireBondEvent(a,card,slotLevel,options={}){
 const plan=wildfireBondPlan(a,card,slotLevel,options),origin=options.wildfireOrigin??"self",hasRoll=String(options.wildfireBondDie??"").trim()!=="",kind=options.wildfireBondKind??"";
 if(!plan){if(origin==="spirit"||hasRoll||kind)throw Error("Legame Migliorato non disponibile per questo lancio.");return null;}
 if(!["self","spirit"].includes(origin)||origin==="spirit"&&!plan.originAllowed)throw Error("Lo spirito può essere origine solo per un incantesimo a gittata diversa da Incantatore.");
 if(!plan.fire&&!plan.healing){if(hasRoll||kind)throw Error("Il d8 di Legame Migliorato si applica al fuoco o a un tiro di guarigione verificato.");return origin==="spirit"?{kind:null,die:0,origin,position:plan.position}:null;}
 const chosen=kind||(!plan.fire?"heal":!plan.healing?"damage":""),die=chosen==="heal"&&options.healTarget==="self"&&giftEverLiving(a,options.sourceRefs)?8:int(options.wildfireBondDie,1,8);
 if(die===null||!["heal","damage"].includes(chosen)||chosen==="damage"&&!plan.fire||chosen==="heal"&&!plan.healing)throw Error("Legame Migliorato: indica il d8 effettivo e il singolo tiro di danno da fuoco o guarigione.");
 return {kind:chosen,die,origin,position:plan.position};
}
export function wildfireBondBonus(a,card,slotLevel,options,kind){const event=wildfireBondEvent(a,card,slotLevel,options);return event?.kind===kind?event.die:0;}
export function wildfireBondPatch(a,event,card){if(!event)return {};const s=wildfireState(a);return patch({...s,last:{kind:"bond",spell:card.name,bonus:event.die,rollKind:event.kind,origin:event.origin,position:event.position}});}
export function createCauterizingFlame(a,{creature,position,size,died,distance,from="self"}={},refs=[]){
 const p=wildfireInfo(a,refs),s=p?.state;
 if(!p||p.level<10||dead(a)||!text(creature)||!text(position)||!["small","medium","large","huge","gargantuan"].includes(size)||died!==true||!dist(distance,9)||!["self","spirit"].includes(from)||from==="spirit"&&!wildfireSpiritActive(a,refs)||s.flames.length>=60||s.serial>=999999||s.flames.some(f=>norm(f.creature)===norm(creature)&&norm(f.position)===norm(position)))throw Error("Fiamme Cauterizzanti: creatura Piccola o più grande effettivamente morta entro 9 m da te o dallo spirito.");
 const id=s.serial+1;return patch({...s,serial:id,flames:[...s.flames,{id,creature:creature.trim(),position:position.trim(),remaining:10}],last:{kind:"flameCreated",id,position:position.trim()}});
}
export function cauterizingFlame(a,{id,target,self=false,visible,entered,kind,rolls}={},refs=[]){
 const p=wildfireInfo(a,refs),s=p?.state,f=s?.flames.find(r=>r.id===int(id,1,999999));
 if(!p||p.level<10||!f||classIncapacitated(a)||activePolymorph(a)||p.pb===null||p.wis===null||s.flameUsed>=p.pb||actionBlock(a,"reaction")||!self&&!text(target)||visible!==true||entered!==true||!["heal","damage"].includes(kind)||typeof self!=="boolean")throw Error("Fiamme Cauterizzanti: creatura visibile che entra nella fiamma, reazione e un utilizzo.");
 const amount=Math.max(0,(self&&kind==="heal"&&giftEverLiving(a,refs)?20:dice(rolls,2,10))+p.wis),reaction=consumeTurnAction(a,"reaction");
 let result={};if(self&&amount){if(kind==="heal")result=changeVitals({...a,...reaction},"heal",amount,{sourceRefs:refs});else result=resolveDamageEvent({...a,...reaction},{amount,kind:"other",type:"Fuoco",spellDamage:false},refs).patch;}
 const current=wildfireState({...a,...result});
 return reconcileWildfirePatch(a,{...reaction,...result,...patch({...current,flames:current.flames.filter(r=>r.id!==f.id),flameUsed:s.flameUsed+1,last:{kind:"flame",target:self?"Me stesso":target.trim(),operation:kind,amount}})});
}
export function wildfireRecoveryAvailable(a,refs=[]){return Boolean(wildfireDruid(a,refs)?.level>=14&&wildfireSpiritActive(a,refs)&&!activePolymorph(a)&&!wildfireState(a).recoveryUsed);}
export function wildfireRecovery(a,{distance}={},refs=[]){
 if(!wildfireRecoveryAvailable(a,refs)||!dist(distance,36))throw Error("Recupero Ardente: spirito entro 36 m, un uso per riposo lungo.");
 const s=wildfireState(a),hp=gameVitals(a);if(!hp.max||hp.max<1)throw Error("Completa i PF massimi.");
 return {patch:patch({...s,spirit:null,recoveryUsed:true,last:{kind:"recovery",healed:Math.max(1,Math.floor(hp.max/2))}}),restoreHp:Math.max(1,Math.floor(hp.max/2))};
}
export function elapseWildfire(a,rounds,rest=""){
 if(a.circolo_fiamma_gioco==null)return {};
 const s=wildfireState(a);
 return patch({...s,spirit:s.spirit&&!dead(a)&&s.spirit.remaining>rounds?{...s.spirit,remaining:s.spirit.remaining-rounds}:null,flames:s.flames.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds})),...(rest==="lungo"?{flameUsed:0,recoveryUsed:false}:{})});
}
