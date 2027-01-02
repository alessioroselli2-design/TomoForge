import {giftEverLiving} from "./warlockInvocationFeatures";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated,spellClassCandidates,subclassSpellAccess} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {inspirationDie} from "./bardLore";
import {normalizeRuleName as norm} from "./transformationState";
import {cardSpellLevel,elapsedActivityPatch,activeEffects,addCondition} from "./characterLivingCards";
import {gameVitals,changeVitals} from "./characterPlay";
import {resolveDamageEvent} from "./advancedClassRules";
import {liveCheckScore} from "./wildChecks";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
// Owner Ravenloft Italian original, physical pages 28–29.
export const spiritBard=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014"&&c.level>=3&&["collegio degli spiriti","college of spirits"].includes(c.sub))??null;
export const spiritFocusKinds=["candela","sfera di cristallo","teschio","tavola degli spiriti","mazzo di tarocchi"];
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a);
const empty=()=>({version:1,focus:"",held:false,tale:null,active:null,session:null,sessionUsed:false,last:null});
export function spiritState(a){const s=a.collegio_spiriti_gioco;if(s==null)return empty();if(s.version!==1||s.focus!==""&&!spiritFocusKinds.includes(s.focus)||typeof s.held!=="boolean"||typeof s.sessionUsed!=="boolean"||s.tale!=null&&(!Number.isInteger(s.tale.number)||s.tale.number<1||s.tale.number>12||![6,8,10,12].includes(s.tale.die))||s.session!=null&&(!text(s.session.name)||int(s.session.level,0,6)===null))throw Error("Registro Collegio degli Spiriti non riconosciuto.");
 if(s.active!=null&&(![1,5,6,7,8,12].includes(s.active.number)||!text(s.active.name)||typeof s.active.self!=="boolean"||![6,8,10,12].includes(s.active.die)||s.active.until!==null&&int(s.active.until,1,999999)===null||s.active.number===6&&s.active.until!==null||s.active.number!==6&&s.active.until===null||s.active.effectId!=null&&!text(s.active.effectId)||s.active.events!=null&&(!Array.isArray(s.active.events)||s.active.events.length>100)))throw Error("Effetto del Racconto degli Spiriti non riconosciuto.");
 return {...empty(),...s};}
const patch=s=>({collegio_spiriti_gioco:s});
export function chooseSpiritFocus(a,{focus,held}={},refs=[]){if(!spiritBard(a,refs)||!spiritFocusKinds.includes(focus)||typeof held!=="boolean")throw Error("Registra un focus spirituale realmente posseduto e impugnato.");return patch({...spiritState(a),focus,held});}
export function spiritPool(a,refs=[]){const f=classFeatures(a,refs).find(r=>r.id==="inspiration");return f?{feature:f,pool:featurePool(a,f)}:null;}
export function spiritTaleRoll(a,{rolls,choice=0,choiceNumber=""}={},refs=[]){
 const c=spiritBard(a,refs),s=spiritState(a),p=spiritPool(a,refs),die=c?inspirationDie(c.level):null,count=Array.isArray(rolls)?rolls.length:0,chosen=int(choice,0,count-1);
 if(!c||!able(a)||!s.focus||!s.held||!p?.pool.available||actionBlock(a,"bonus")||!Array.isArray(rolls)||count<1||count>(c.level>=14?2:1)||rolls.some(v=>int(v,1,die)===null)||chosen===null)throw Error("Racconti dall’Aldilà: focus impugnato, azione bonus, un uso Ispirazione e dadi effettivi.");
 const doubles=count===2&&Number(rolls[0])===Number(rolls[1]),selected=String(choiceNumber??"").trim()!==""?int(choiceNumber,1,12):null;
 if(String(choiceNumber??"").trim()!==""&&(!doubles||selected===null))throw Error("Connessione Mistica: scelta libera di qualsiasi racconto solo se entrambi i dadi coincidono.");
 const number=selected??Number(rolls[chosen]),ended=endSpiritEffect(a);
 return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,p.feature,1),...ended,...patch({...s,active:null,tale:{number,die},last:{kind:"roll",rolls:rolls.map(Number),number}})};
}
export function spiritSessionChoices(a,catalog,participants,refs=[]){
 const c=spiritBard(a,refs),n=int(participants,1,6),pb=2+Math.floor((Number(a.livello)-1)/4);
 if(!c||c.level<6||n===null||n>pb||catalog?.edition!=="2014")return [];
 const max=Math.min(n,Math.min(9,Math.ceil(c.level/2))),seen=new Set();
 return [...(catalog.baseSpells??[]),...(catalog.subclassSpells??[]),...(catalog.spiritSessionSpells??[])].filter(card=>{const key=norm(card.name),level=cardSpellLevel(card),school=norm(verifiedSpellMechanics(card,catalog)?.attributes?.scuola);if(seen.has(key)||level===null||level<0||level>max||!["divinazione","necromanzia","divination","necromancy"].includes(school)||!reviewedSpellCandidates(card,catalog).length)return false;seen.add(key);return true;});
}
export function spiritSession(a,{participants,spell,completed,willing,selfIncluded,duringCompletedRest=false}={},catalog,refs=[]){
 const c=spiritBard(a,refs),s=spiritState(a),n=int(participants,1,6),card=spiritSessionChoices(a,catalog,n,refs).find(x=>norm(x.name)===norm(spell));
 if(!c||c.level<6||!able(a)||s.sessionUsed||!s.focus||!s.held||completed!==true||willing!==true||selfIncluded!==true||!card)throw Error("Sessione Spiritica: rituale di un’ora con focus, partecipanti consenzienti incluso te stesso, incantesimo verificato di divinazione o necromanzia.");
 const elapsed=duringCompletedRest===true?{}:elapsedActivityPatch(a,600);return {...elapsed,...patch({...s,active:s.active?.until!=null&&s.active.until<=turnState(a).round+(duringCompletedRest?0:600)?null:s.active,sessionUsed:true,session:{name:card.name,level:cardSpellLevel(card)},last:{kind:"session",name:card.name,participants:n}})};
}
export function spiritSessionKnown(a,card,options={}){const c=spiritBard(a,options.sourceRefs);if(!c||c.level<6)return false;const session=spiritState(a).session;return Boolean(session&&norm(session.name)===norm(card?.name)&&session.level===cardSpellLevel(card)&&reviewedSpellCandidates(card,options.catalog).length);}
export function restSpirits(a,rest){if(a.collegio_spiriti_gioco==null)return {};const s=spiritState(a);return patch({...s,tale:null,active:s.active?.number===6&&rest==="breve"&&gameVitals(a).temporary>0?s.active:null,...(rest==="lungo"?{session:null,sessionUsed:false}:{})});}

export const spiritTaleNames=[
 "", "Animale intelligente","Famoso duellante","Cari amici","Fuggitivo","Vendicatore","Viaggiatore","Ingannatore","Fantasma","Bruto","Drago","Angelo","Dominatore mentale"
];
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const modCha=(a,dynamic)=>{const n=int(liveCheckScore(a,"car",dynamic),1,30);return n===null?null:Math.floor((n-10)/2);};
export function spiritDC(a,refs=[],dynamic){const m=modCha(a,dynamic),n=int(a.livello,1,20);return spiritBard(a,refs)&&m!==null&&n!==null?8+2+Math.floor((n-1)/4)+m:null;}
function actualDie(rolls,count,die){if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(x=>int(x,1,die)===null))throw Error("Registra "+count+"d"+die+" effettivi.");return rolls.reduce((n,x)=>n+Number(x),0);}
function targetFact(t,max=9){if(!t||typeof t.self!=="boolean"||(!t.self&&(!text(t.name)||!meters(t.distance,max)||t.visible!==true)))throw Error("Indica la creatura effettiva visibile entro "+max+" m.");return {name:t.self?"Te stesso":t.name.trim(),self:t.self,distance:t.self?0:Number(t.distance)};}
function d20(t){const one=int(t.d1,1,20),two=int(t.d2,1,20),mode=t.mode??"normal";if(one===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&two===null)throw Error("Registra il tiro d20 effettivo e la modalità.");return mode==="advantage"?Math.max(one,two):mode==="disadvantage"?Math.min(one,two):one;}
function save(t,dc){const modifier=int(t.modifier,-30,30);if(modifier===null||dc===null)throw Error("Indica il modificatore del tiro salvezza.");const total=d20(t)+modifier;return {total,dc,success:total>=dc};}
const selfCondition={accecato:["accecato","accecata","blinded"],assordato:["assordato","assordata","deafened"],paralizzato:["paralizzato","paralizzata","paralyzed"],pietrificato:["pietrificato","pietrificata","petrified"],avvelenato:["avvelenato","avvelenata","poisoned"]};
export const spiritAngelCures=Object.keys(selfCondition);
const conditionLabels={incapacitato:"Incapacitato",stordito:"Stordito",prono:"Prono"};
function addSpiritCondition(a,name,id,rounds){
 if(activeEffects(a).some(r=>r.kind==="condition"&&[name,conditionLabels[name]?.toLowerCase()].includes(norm(r.name))))return {};
 try{return addCondition(a,{id,name:conditionLabels[name]??name,mode:rounds?"rounds":"manual",rounds:rounds??null,note:"Racconto degli Spiriti",duration_label:rounds?"Fino a fine prossimo turno":"Finché non viene rimosso"});}catch(e){if(String(e.message).includes("immune"))return {};throw e;}
}
function applySelfDamage(a,amount,type,refs,dynamic,kind="other"){
 if(!amount)return {damage:0,patch:{}};
 const r=resolveDamageEvent(a,{amount,kind,type:type[0].toUpperCase()+type.slice(1)},refs,dynamic);
 return {damage:r.damage,patch:r.patch};
}
function endSpiritEffect(a){
 const s=spiritState(a),id=s.active?.effectId;
 if(!id)return {};
 const effects=activeEffects(a);
 return effects.some(r=>r.id===id)?{effetti_attivi:effects.filter(r=>r.id!==id),prove_concentrazione:(a.prove_concentrazione??[]).filter(r=>r.effect!==id)}:{};
}
export function spiritActive(a,refs=[]){const c=spiritBard(a,refs);if(!c)return null;const p=spiritState(a).active;if(!p)return null;if(p.until!=null&&p.until<=turnState(a).round)return null;if(p.number===6&&p.self&&gameVitals(a).temporary<=0)return null;return p;}
export const spiritTravelerActive=(a,refs=[])=>Boolean(spiritActive(a,refs)?.number===6&&spiritActive(a,refs).self);
export const spiritTravelerAC=(a,refs=[])=>spiritTravelerActive(a,refs)?1:0;
export const spiritTravelerSpeed=(a,refs=[])=>spiritTravelerActive(a,refs)?3:0;
export function clearSpiritTraveler(a){if(a.collegio_spiriti_gioco==null)return {};const s=spiritState(a);return s.active?.number===6&&s.active.self?patch({...s,active:null}):{};}
export function reconcileSpiritTempPatch(a,p){if(!p||!Object.hasOwn(p,"pf_temporanei")||Object.hasOwn(p,"collegio_spiriti_gioco")||!spiritTravelerActive(a))return p;if(Number(p.pf_temporanei)>gameVitals(a).temporary||Number(p.pf_temporanei)===0)return {...p,...clearSpiritTraveler(a)};return p;}
export function spiritCheckAvailable(a,kind,ability,refs=[]){const p=spiritActive(a,refs);return Boolean(p?.number===1&&p.self&&["ability","skill","tool"].includes(kind)&&["int","sag","car"].includes(ability));}
export function spiritCheckBonus(a,kind,ability,roll,refs=[]){if(roll==null||String(roll).trim()==="")return 0;const p=spiritActive(a,refs),n=int(roll,1,p?.die??0);if(!spiritCheckAvailable(a,kind,ability,refs)||n===null)throw Error("Animale intelligente: prova INT, SAG o CAR e dado effettivo del racconto.");return n;}
export function spiritGhostActive(a,refs=[]){const p=spiritActive(a,refs);return Boolean(p?.number===8&&p.self&&!classIncapacitated(a));}
export function spiritGhostHit(a,{name,roll,outcome,self=true}={},refs=[]){
 const p=spiritActive(a,refs),n=int(roll,1,p?.die??0);
 if(p?.number!==8||p.self!==self||!["hit","critical"].includes(outcome)||!text(name)||n===null)throw Error("Fantasma: un colpo riuscito durante l’invisibilità, creatura colpita e dado effettivo.");
 const s=spiritState(a),row={kind:"ghost-hit",name:name.trim(),damage:n,type:"necrotico",frightened:"Fino alla fine del prossimo turno della creatura"};
 return {event:row,patch:patch({...s,active:null,last:row})};
}
export function spiritRetaliation(a,{attacker,hit,melee,roll,eventId}={},refs=[]){
 const p=spiritActive(a,refs),n=int(roll,1,p?.die??0),s=spiritState(a),id=String(eventId??"").trim();
 if(p?.number!==5||hit!==true||melee!==true||!text(attacker)||n===null||!text(id)||p.events?.includes(id)||p.events?.length>=100)throw Error("Vendicatore: un attacco in mischia realmente riuscito, dado effettivo ed evento distinto.");
 return patch({...s,active:{...p,events:[...(p.events??[]),id]},last:{kind:"retaliation",name:attacker.trim(),damage:n,type:"forza"}});
}
export function spiritTaleConfer(a,input={},refs=[],dynamic){
 const c=spiritBard(a,refs),s=spiritState(a),tale=s.tale,r=turnState(a).round,cha=modCha(a,dynamic),dc=spiritDC(a,refs,dynamic);
 if(!c||!able(a)||!tale||actionBlock(a,"action")||cha===null||dc===null||r>999899)throw Error("Conferimento del racconto: serve un racconto memorizzato e un’azione disponibile.");
 const t=targetFact(input.target),num=tale.number,die=tale.die;
 let event={kind:"confer",number:num,name:t.name},p=consumeTurnAction(a,"action"),active=null;
 const begin=(until,extra={})=>({number:num,die,name:t.name,self:t.self,until,...extra});
 const rolls=input.rolls??[];
 const damage=(amount,type,kind="other")=>{event={...event,damage:amount,type};if(t.self){const result=applySelfDamage({...a,...p},amount,type,refs,dynamic,kind);event.damage=result.damage;p={...p,...result.patch};}};
 const temp=(amount,target)=>{if(target.self&&input.acceptTemp!==false){p={...p,...changeVitals({...a,...p},"temporary",amount,{sourceRefs:refs})};return true;}return false;};
 if(num===1)active=begin(r+100);
 else if(num===2){
  const natural=d20(input.attack??{}),ac=int(input.attack?.ac,1,99);if(ac===null)throw Error("Indica la CA del bersaglio.");
  const attackMod=dc-8,hit=natural===20||natural!==1&&natural+attackMod>=ac,critical=natural===20;
  event={...event,attack:{natural,total:natural+attackMod,ac,outcome:hit?critical?"critical":"hit":"miss"}};
  if(hit)damage(Math.max(0,actualDie(rolls,critical?4:2,die)+cha),"forza","melee-hit");
  else if(rolls.length)throw Error("Un attacco mancato non infligge danni.");
 }else if(num===3){
  const second=targetFact(input.second,1.5);if(norm(second.name)===norm(t.name)||second.self&&t.self||second.self&&(!meters(input.second.distance,1.5)||input.second.visible!==true))throw Error("Scegli una seconda creatura distinta visibile al bersaglio entro 1,5 m.");
  const amount=Math.max(0,actualDie(rolls,1,die)+cha);temp(amount,t);temp(amount,second);event={...event,temp:amount,second:second.name};
 }else if(num===4){
  const tele=input.teleport??{},allies=input.allies??[];
  if(typeof tele.use!=="boolean"||!Array.isArray(allies)||allies.length>Math.max(0,cha)||new Set(allies.map(x=>norm(x.name))).size!==allies.length||!tele.use&&allies.length)throw Error("Fuggitivo: scegli se il bersaglio usa la reazione; alleati fino al modificatore Carisma.");
  if(tele.use){
   if(!meters(tele.distance,9)||tele.visible!==true||tele.unoccupied!==true||tele.reaction!==true)throw Error("Teletrasporto: reazione disponibile, spazio libero visibile entro 9 m.");
   if(t.self)p={...p,...consumeTurnAction({...a,...p},"reaction")};
  }
  const moved=allies.map(x=>{const target=targetFact(x,9);if(norm(target.name)===norm(t.name)||target.self&&(!meters(x.distance,9)||x.visible!==true)||x.use!==true||x.reaction!==true||!meters(x.teleportDistance,9)||x.destinationVisible!==true||x.destinationFree!==true)throw Error("Alleato: scelto entro 9 m, reazione e destinazione libera visibile entro 9 m.");if(target.self)p={...p,...consumeTurnAction({...a,...p},"reaction")};return {name:target.name,distance:Number(x.teleportDistance)};});
  event={...event,teleport:tele.use?Number(tele.distance):null,allies:moved};
 }else if(num===5)active=begin(r+10,{events:[]});
 else if(num===6){
  const amount=actualDie(rolls,1,die)+c.level,accepted=t.self?temp(amount,t):input.acceptTemp!==false;
  event={...event,temp:amount,accepted};if(accepted)active=begin(null);
 }else if(num===7||num===12){
  const result=save(input.save??{},dc),name=num===7?"incapacitato":"stordito",effectId="tf:spirits-"+r+"-"+num;
  event={...event,save:result,ability:num===7?"sag":"int",condition:result.success?"":name};
  if(!result.success){
   damage(actualDie(rolls,num===7?2:3,die),"psichico");active=begin(r+2,{effectId:t.self?effectId:null});
   if(t.self)p={...p,...addSpiritCondition({...a,...p},name,effectId,2)};
  }else if(rolls.length)throw Error("Con un TS riuscito non si infliggono danni.");
 }else if(num===8)active=begin(r+2);
 else if(num===9||num===10){
  const rows=input.targets??[];if(!Array.isArray(rows)||num===9&&rows.length<1||rows.length>40||new Set(rows.map(x=>x.self?"self":norm(x.name))).size!==rows.length)throw Error("Registra creature distinte nell’area.");
  const raw=rows.length?actualDie(rolls,num===9?3:4,die):0;
  if(!rows.length&&rolls.length)throw Error("Nessuna creatura nell’area.");
  const results=rows.map(x=>{if(typeof x.self!=="boolean"||!x.self&&!text(x.name)||!meters(x.distance,9)||num===9&&x.visible!==true||num===10&&x.inArea!==true)throw Error("Creatura effettiva entro 9 m dal bersaglio del racconto, visibile o nel cono.");const v=save(x,dc);let amount=v.success?Math.floor(raw/2):raw;if(x.self){const result=applySelfDamage({...a,...p},amount,num===9?"tuono":"fuoco",refs,dynamic);p={...p,...result.patch};amount=result.damage;if(num===9&&!v.success)p={...p,...addSpiritCondition({...a,...p},"prono","tf:spirits-prono-"+r,null)};}return {name:x.self?"Te stesso":x.name.trim(),...v,damage:amount,condition:num===9&&!v.success?"prono":""};});
  event={...event,targets:results,type:num===9?"tuono":"fuoco",ability:num===9?"for":"des"};
 }else if(num===11){
  const amount=Math.max(0,(t.self&&giftEverLiving(a,refs)?2*die:actualDie(rolls,2,die))+cha),cure=input.cure??"";
  if(cure&&!spiritAngelCures.includes(cure))throw Error("Rimuovi una sola condizione ammessa.");
  if(t.self){p={...p,...changeVitals({...a,...p},"heal",amount,{sourceRefs:refs})};if(cure){const effects=activeEffects({...a,...p}),row=effects.find(x=>x.kind==="condition"&&selfCondition[cure].includes(norm(x.name)));if(!row)throw Error("La condizione scelta non è attiva.");p.effetti_attivi=effects.filter(x=>x.id!==row.id);}}
  event={...event,heal:amount,cure};
 }
 return {...p,...patch({...s,tale:null,active,last:event})};
}

export function spiritFocusAvailable(a,card,options={}){
 const c=spiritBard(a,options.sourceRefs),s=spiritState(a);
 if(!c||c.level<6||!s.focus||!s.held||!able(a)||!reviewedSpellCandidates(card,options.catalog).length)return false;
 const mechanics=verifiedSpellMechanics(card,options.catalog),components=mechanics?.attributes?.casting_components_verified;
 if(components?.material===false)return false; // a verified spell without M doesn't use an arcane focus under the 2014 rules
 return spellClassCandidates(a,card,cardSpellLevel(card),options).some(x=>x.id==="bard"&&x.maxKnownLevel>=cardSpellLevel(card));
}
export function spiritFocusBonus(a,card,input={},kind){
 const entry=input.spiritFocus;if(!entry)return 0;
 const n=kind==="heal"&&input.healTarget==="self"&&giftEverLiving(a,input.sourceRefs)?6:int(entry.roll,1,6);
 if(!spiritFocusAvailable(a,card,input)||entry.caster!=="bard"||entry.throughFocus!==true||entry.kind!==kind||n===null||[input.healClass,input.seekingClass,input.spellAugment?.caster,input.portentSpell?.caster,input.favoredSpell?.caster,input.luckySpell?.caster].some(x=>x&&x!=="bard"))throw Error("Focus Spirituale: incantesimo da Bardo effettivamente lanciato con focus impugnato, un d6 effettivo a una sola cura o danno.");
 return n;
}

export function spiritGuidanceCard(a,card,options={}){
 const c=spiritBard(a,options.sourceRefs);
 if(!c||!card||cardSpellLevel(card)!==0||norm(card.name)!=="guida"||options.spiritGuidanceCaster==="other"||!reviewedSpellCandidates(card,options.catalog).length||!subclassSpellAccess(a,card,0,options).some(r=>norm(r.subclass)==="collegio degli spiriti"&&norm(r.parent)==="bardo"))return card;
 return {...card,attributes:{...card.attributes,gittata:"18 m"}};
}
