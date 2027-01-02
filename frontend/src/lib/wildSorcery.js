import {illusionDefenseCastProvenance} from "./illusionDefenseRules";
import {monkTimelessBody} from "./monkPassiveRules";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated,classIncapacityPatch} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {spellClassCandidates} from "./classFeatures";
import {cardSpellLevel,activeEffects,spellDefaults} from "./characterLivingCards";
import {gameSlots,gameVitals,changeVitals} from "./characterPlay";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck} from "./checkRules";
import {wildSurgeSpec,forcedSurgeSpells} from "./wildSurgeTable";
import {normalizeRuleName as norm} from "./transformationState";
import {polymorphOptions} from "./wildShapeRules";
import {activateWildSurgePolymorph} from "./shapechanger";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
export const wildSorcerer=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="sorcerer"&&c.edition==="2014"&&["magia selvaggia","wild magic"].includes(c.sub))??null;
const empty=()=>({version:1,tidesUsed:false,pending:null,lastSurge:null,lastBend:null,lastBombardment:null,bombardmentTurns:[],effects:[],awaiting:null,repeatDue:false,lastEffect:null,heightDelta:0,age:null});
export function wildSorceryState(a){const raw=a.magia_selvaggia_stregone_gioco;if(raw==null)return empty();const s={...empty(),...raw};if(s.version!==1||typeof s.tidesUsed!=="boolean"||s.pending&&(!text(s.pending.spell)||int(s.pending.round,1,999999)===null||typeof s.pending.outside!=="boolean")||!Array.isArray(s.bombardmentTurns)||s.bombardmentTurns.length>50||s.bombardmentTurns.some(r=>int(r.round,1,999999)===null||!text(r.owner))||!Array.isArray(s.effects)||s.effects.length>50||s.effects.some(r=>!text(r.key)||!wildSurgeSpec(r.result)||r.remaining!==null&&int(r.remaining,1,500000)===null)||typeof s.repeatDue!=="boolean"||s.awaiting&&(!wildSurgeSpec(s.awaiting.result)||int(s.awaiting.round,1,999999)===null))throw Error("Registro Magia Selvaggia non riconosciuto.");return s;}
export function wildSorceryInfo(a,refs=[]){const c=wildSorcerer(a,refs);if(!c)return null;const pool=classFeatures(a,refs).find(r=>r.id==="sorcery");return {level:c.level,state:wildSorceryState(a),pool,points:pool?featurePool(a,pool).available:0};}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const statePatch=s=>({magia_selvaggia_stregone_gioco:s});
export function tidesAvailable(a,refs=[]){const p=wildSorceryInfo(a,refs);return Boolean(p&&able(a)&&!p.state.tidesUsed);}
export function spendTides(a,refs=[]){if(!tidesAvailable(a,refs))throw Error("Onde di Caos non disponibile.");return statePatch({...wildSorceryState(a),tidesUsed:true});}
// Only an actual, verified levelled sorcerer cast creates the opportunity.
// The DM decides whether the surge check is required, not the application.
export function wildCastOpportunity(a,card,slotLevel,options={}){
 const p=wildSorceryInfo(a,options.sourceRefs),level=cardSpellLevel(card);
 if(!p||level<1||slotLevel<1||!reviewedSpellCandidates(card,options.catalog).length)return {};
 const choices=spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level);
 const selected=options.wildCaster||options.castClass||options.spellClass;
 if(!choices.some(c=>c.id==="sorcerer")||selected&&selected!=="sorcerer"||choices.length!==1&&!selected)return {};
 const t=turnState(a),outside=options.reactionOutside===true;
 if(p.state.pending?.round===t.round&&p.state.pending.outside===outside||p.state.lastSurge?.round===t.round&&p.state.lastSurge.outside===outside)return {};
 return statePatch({...p.state,pending:{spell:card.name,round:t.round,outside}});
}
export function resolveWildSurge(a,{kind,check,first,second,chosen}={},refs=[]){
 const p=wildSorceryInfo(a,refs),s=p?.state,pending=s?.pending;
 if(!p||!pending||s.awaiting||!["none","check","tides"].includes(kind)||kind==="tides"&&!s.tidesUsed)throw Error("Registra la decisione del DM relativa all’ultimo lancio verificato.");
 const die=kind==="check"?int(check,1,20):null;
 if(kind==="check"&&die===null)throw Error("Indica il d20 effettivo.");
 const triggers=kind==="tides"||die===1,selection=triggers?selectSurgeDice(p,first,second,chosen):null;
 const next={...s,tidesUsed:kind==="tides"?false:s.tidesUsed,pending:null,lastSurge:{...pending,kind,check:die,first:selection?.first??null,second:selection?.second??null,result:selection?.result??null}};
 return selection?beginSurgeEffect(a,next,selection.result,refs):statePatch(next);
}
export function bendLuck(a,{target,distance,visible,kind,die,direction,total,beforeOutcome}={},refs=[]){
 const p=wildSorceryInfo(a,refs),d=int(die,1,4),original=int(total,-30,100);
 // distance is expressed in metres; decimals are permitted by separate validation.
 const metres=String(distance??"").trim()!==""?Number(distance):NaN;
 if(!p||p.level<6||p.points<2||!able(a)||actionBlock(a,"reaction")||!text(target)||!Number.isFinite(metres)||metres<0||metres>18||visible!==true||beforeOutcome!==true||!["attack","check","save"].includes(kind)||!["bonus","penalty"].includes(direction)||d===null||original===null)throw Error("Piegare la Fortuna: altra creatura visibile entro 18 m, tiro reale prima dell’esito, reazione e 2 punti stregoneria.");
 const adjusted=original+(direction==="bonus"?d:-d);
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,p.pool,2),...statePatch({...p.state,lastBend:{target:target.trim(),kind,die:d,direction,original,adjusted}})};
}
export function wildBombardment(a,{rolls,sides,extra,turnOwner}={},refs=[]){
 const p=wildSorceryInfo(a,refs),t=turnState(a),faces=int(sides,2,100),d=int(extra,1,faces??0),owner=typeof turnOwner==="string"?turnOwner.trim():"self";
 if(!p||p.level<18||!Array.isArray(rolls)||!faces||!rolls.length||!rolls.every(v=>int(v,1,faces)!==null)||!rolls.some(v=>Number(v)===faces)||d===null||!text(owner)||(p.state.lastBombardment?.round===t.round&&p.state.lastBombardment?.owner===owner||p.state.bombardmentTurns.some(r=>r.round===t.round&&norm(r.owner)===norm(owner))))throw Error("Bombardamento Magico: un dado di danno al massimo, un dado extra, una volta per turno.");
 return {extra:d,patch:statePatch({...p.state,lastBombardment:{round:t.round,owner,extra:d},bombardmentTurns:[...p.state.bombardmentTurns.filter(r=>r.round===t.round),{round:t.round,owner}]})};
}
export function wildSorceryRest(a,rest,rounds=rest==="lungo"?4800:600){if(a.magia_selvaggia_stregone_gioco==null)return {};const s=wildSorceryState(a);return statePatch({...s,tidesUsed:rest==="lungo"?false:s.tidesUsed,pending:null,lastBombardment:null,bombardmentTurns:[],repeatDue:false,effects:elapsedEffects(s,rounds)});}

const selectSurgeDice=(p,first,second,chosen)=>{
 const d1=int(first,1,100),extra=String(second??"").trim()!=="",d2=extra?int(second,1,100):null,result=extra?int(chosen,1,100):d1;
 if(d1===null||extra&&(p.level<14||d2===null||result===null||![d1,d2].includes(result)))throw Error("Indica il d100 effettivo; dal 14° puoi scegliere tra due tiri reali.");
 return {first:d1,second:d2,result};
};
const addWildEffect=(s,spec,result,extra={})=>({...s,effects:[...s.effects.filter(e=>e.key!==spec.key),{key:spec.key,result,remaining:spec.rounds,...extra}]});
export function wildSurgeActive(a,key,refs=[]){return Boolean(wildSorcerer(a,refs)&&wildSorceryState(a).effects.some(r=>r.key===key)&&!activePolymorph(a));}
export function wildSurgeEffects(a,refs=[]){return wildSorcerer(a,refs)?wildSorceryState(a).effects:[];}
const elapsedEffects=(s,rounds)=>s.effects.filter(e=>e.remaining===null||e.remaining>rounds).map(e=>({...e,remaining:e.remaining===null?null:e.remaining-rounds}));
const beginSurgeEffect=(a,s,result,refs)=>{
 const spec=wildSurgeSpec(result);if(!spec)throw Error("Impulso non riconosciuto.");
 const next={...s,awaiting:{result,round:turnState(a).round}};
 if(spec.input)return statePatch(next);
 return resolveWildEffect({...a,...statePatch(next)},{}, {},refs);
};
export function resolveRepeatedSurge(a,{first,second,chosen}={},refs=[]){
 const p=wildSorceryInfo(a,refs),s=p?.state;
 if(!p||!s.repeatDue||s.awaiting)throw Error("Nessun impulso ripetuto in attesa.");
 const selected=selectSurgeDice(p,first,second,chosen),next={...s,repeatDue:false,lastSurge:{spell:"Impulso ripetuto",round:turnState(a).round,outside:false,kind:"repeat",check:null,...selected}};
 if(selected.result<=2)return statePatch({...next,lastEffect:{key:"repeat",ignored:true,label:"Risultato 1–2 ignorato durante l’impulso ripetuto"}});
 return beginSurgeEffect(a,next,selected.result,refs);
}
const sumDice=(rolls,count,sides)=>{if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,sides)===null))throw Error("Registra "+count+"d"+sides+" effettivi.");return rolls.reduce((n,v)=>n+Number(v),0);};
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const safeTargets=(v,max,limit)=>Array.isArray(v)&&v.length<=limit&&new Set(v.map(r=>norm(r.target))).size===v.length&&v.every(r=>text(r.target)&&distance(r.distance,max));
const findSpell=(catalog,entry)=>[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])].find(c=>norm(c.name)===norm(entry.name)&&cardSpellLevel(c)===entry.base&&reviewedSpellCandidates(c,catalog).length);
const recovery=a=>{const rows=gameSlots(a).filter(r=>r.used>0).sort((x,y)=>x.level-y.level||x.index-y.index),r=rows[0];return r?{slot_incantesimi:a.slot_incantesimi.map((v,i)=>i===r.index?{...v,usati:r.used-1}:v)}:{};};
function forcedCast(a,spec,input,options,refs){
 const def=forcedSurgeSpells[spec.key],card=findSpell(options.catalog,def),result={spell:def.name,level:def.level,forced:true,concentration:false};
 // A surge's spell is not a second paid cast, uses no Metamagic, and does
 // not end a different spell's concentration. Actual target facts remain
 // those of the table, not something inferred from the character sheet.
 if(spec.key==="fireball"){
  const amount=sumDice(input.rolls,8,6);if(!["success","failure"].includes(input.selfSave))throw Error("Palla di Fuoco: TS Destrezza effettivo del personaggio.");
  const damage=resolveDamageEvent(a,{amount,kind:input.selfSave==="success"?"dex-success":"dex-failure",type:"Fuoco",spellDamage:true},refs,options.dynamic,options.catalog);
  return {patch:damage.patch,event:{...result,rawDamage:amount,selfDamage:damage.damage,otherTargets:"Risolvi le altre creature nell’area reale."}};
 }
 if(spec.key==="missile"){
  // Seven darts at spell level five. The player supplies their actual
  // allocation and individual d4 results; no attack-roll or save invented.
  if(!Array.isArray(input.targets)||!input.targets.length||input.targets.length>7||new Set(input.targets.map(r=>norm(r.target))).size!==input.targets.length||input.targets.some(r=>!text(r.target)||!Array.isArray(r.rolls)||!r.rolls.length)||input.targets.reduce((n,r)=>n+r.rolls.length,0)!==7)throw Error("Dardo Incantato: sette dardi distribuiti ai bersagli effettivi.");
  const targets=input.targets.map(r=>({target:r.target.trim(),damage:sumDice(r.rolls,r.rolls.length,4)+r.rolls.length}));
  return {patch:{},event:{...result,targets}};
 }
 if(spec.key==="sheep"){
  const sorc=gameClassContexts(a,refs).find(c=>c.id==="sorcerer"),bonus=int(a.car,1,30),total=int(a.livello,1,20);
  if(!sorc||bonus===null||total===null)throw Error("Completa il Carisma del personaggio.");
  const dc=8+2+Math.floor((total-1)/4)+Math.floor((bonus-10)/2),save=resolveCheck(a,{kind:"save",ability:"sag",roll:input.roll,second:input.second,externalMode:input.mode??"normal"},refs,options.dynamic,options.catalog);
  if(save.total>=dc)return {patch:save.patch,event:{...result,save:save.total,success:true}};
  let forms=[];try{forms=polymorphOptions(options.beastCatalog);}catch{}const form=forms.find(r=>["pecora","sheep"].includes(norm(r.name)));
  if(!card||!form)return {patch:save.patch,event:{...result,save:save.total,success:false,unresolved:"Forma Pecora: stat block verificato non disponibile, risoluzione al tavolo."}};
  return {patch:{...save.patch,...activateWildSurgePolymorph({...a,...save.patch},card,form,refs)},event:{...result,save:save.total,success:false,form:form.name}};
 }
 if(spec.key==="fly"&&(!text(input.target)||!distance(input.distance,18)))throw Error("Volare: creatura casuale effettiva entro 18 m.");
 if(!card)return {patch:{},event:{...result,unresolved:"Carta sorgente non disponibile: risolvi l’incantesimo forzato al tavolo."}};
 const rules=spellDefaults(card);
 if(!rules.mode)return {patch:{},event:{...result,unresolved:"Durata dell’incantesimo forzato non verificata."}};
 const target=spec.key==="fly"?input.target.trim():"Me stesso";
 const rows=activeEffects(a),id="tf:wild-surge:"+spec.key+":"+turnState(a).round;
 if(rules.mode==="instant"||spec.key==="fly"&&input.self!==true)return {patch:{},event:{...result,target,duration:rules.duration}};
 if(rows.length>=50||rows.some(r=>r.id===id))throw Error("Registro effetti pieno o impulso già registrato.");
 const effect={id,kind:"spell",name:card.name,source_card_id:card.id,concentration:false,mode:rules.mode,remaining_rounds:rules.mode==="rounds"?rules.rounds:null,note:"Impulso di Magia Selvaggia · senza slot né concentrazione",duration_label:rules.duration};
 const illusionDefense=spec.key==="mirror"?illusionDefenseCastProvenance(a,card,{...rules,concentration:false},options):null;if(illusionDefense)effect.illusion_defense=illusionDefense;
 activeEffects({effetti_attivi:[effect]});
 return {patch:{effetti_attivi:[...(illusionDefense?.kind==="mirror"?rows.filter(r=>r.kind!=="spell"||!["immagine speculare","mirror image"].includes(norm(r.name))):rows),effect]},event:{...result,target,duration:rules.duration}};
}
export function resolveWildEffect(a,input={},options={},refs=options.sourceRefs??[]){
 const p=wildSorceryInfo(a,refs),s=p?.state,spec=wildSurgeSpec(s?.awaiting?.result);
 if(!p||!spec)throw Error("Nessun effetto di impulso in attesa.");
 const r=s.awaiting.result,base={...s,awaiting:null},event={key:spec.key,result:r,label:spec.label},extra={};let next=base;
 const add=(detail={})=>{next=addWildEffect(next,spec,r,detail);};
 if(forcedSurgeSpells[spec.key]){const forced=forcedCast(a,spec,input,options,refs);Object.assign(extra,forced.patch);Object.assign(event,forced.event);}
 else if(spec.key==="slot"){Object.assign(extra,recovery(a));event.recovered=Boolean(extra.slot_incantesimi);}
 else if(spec.key==="points"){if(p.pool)Object.assign(extra,adjustClassPool(a,p.pool,-featurePool(a,p.pool).used));}
 else if(spec.key==="extraAction"){extra.turno_gioco={...turnState(a),wildExtraAction:true};}
 else if(spec.key==="height"){const d=int(input.die,1,10);if(d===null)throw Error("Indica il d10 effettivo.");event.delta=(d%2?-1:1)*d*2.5;next.heightDelta+=event.delta;}
 else if(spec.key==="age"){const d=int(input.die,1,10),current=int(input.age,1,10000);if(d===null||current===null)throw Error("Indica il d10 effettivo e l’età attuale.");if(next.age!==null&&next.age!==current)throw Error("Usa l’età già registrata.");const immune=d%2===0&&monkTimelessBody(a,refs);next.age=immune?current:Math.max(1,current+(d%2?-d:d));event.age=next.age;if(immune)event.agingPrevented=true;}
 else if(spec.key==="heal"){const amount=giftEverLiving(a,refs)?20:sumDice(input.rolls,2,10);Object.assign(extra,changeVitals(a,"heal",amount,{sourceRefs:refs}));event.heal=amount;}
 else if(spec.key==="alcohol"){const days=sumDice(input.rolls,5,6);add({remaining:days*14400});event.days=days;}
 else if(spec.key==="teleport"){if(!text(input.destination)||!distance(input.distance,18)||input.visible!==true||input.unoccupied!==true)throw Error("Spazio libero visibile entro 18 m.");Object.assign(event,{destination:input.destination.trim(),distance:Number(input.distance)});}
 else if(spec.key==="summon"||spec.key==="modron"||spec.key==="unicorn"||spec.key==="flumphs"){
  const count=spec.key==="flumphs"?int(input.die,1,6):1,max=spec.key==="flumphs"?18:1.5;
  if(count===null||!Array.isArray(input.positions)||input.positions.length!==count||new Set(input.positions.map(r=>norm(r.position))).size!==count||input.positions.some(r=>!text(r.position)||!distance(r.distance,max)||r.unoccupied!==true))throw Error("Registra gli spazi liberi effettivi delle creature controllate dal DM.");
  add({count,positions:input.positions.map(r=>r.position.trim())});event.count=count;
 }
 else if(spec.key==="lightning"){
  if(!safeTargets(input.targets,9,3))throw Error("Fino a tre creature distinte entro 9 m.");
  const amount=sumDice(input.rolls,4,10);event.targets=input.targets.map(v=>({target:v.target.trim(),damage:amount,type:"fulmine"}));
 }
 else if(spec.key==="fear"){
  if(!text(input.target))throw Error("Registra la creatura effettivamente più vicina.");
  add({target:input.target.trim()});const rows=activeEffects(a),id="tf:wild-fear:"+turnState(a).round;
  if(rows.length>=50||rows.some(e=>e.id===id))throw Error("Registro effetti pieno.");
  extra.effetti_attivi=[...rows,{id,kind:"condition",name:"Spaventato",concentration:false,mode:"rounds",remaining_rounds:2,note:"Impulso: "+input.target.trim(),duration_label:"Fino alla fine del prossimo turno"}];event.target=input.target.trim();
 }
 else if(spec.key==="invisibleAll"||spec.key==="piercing"){
  if(!safeTargets(input.targets,9,100))throw Error("Registra le creature effettive entro 9 m.");
  add({targets:input.targets.map(r=>r.target.trim())});event.targets=input.targets.map(r=>r.target.trim());
 }
 else if(spec.key==="poison"){
  const hours=int(input.die,1,4);if(hours===null||!text(input.target)||!distance(input.distance,18)||typeof input.self!=="boolean")throw Error("Creatura casuale effettiva, entro 18 m, d4 ore.");
  add({remaining:hours*600,target:input.target.trim(),self:input.self});event.target=input.target.trim();event.hours=hours;
 }
 else if(spec.key==="necroticHeal"){
  const amount=int(input.die,1,10);if(amount===null||!safeTargets(input.targets,9,100)||input.targets.some(v=>int(v.actualDamage,0,2*amount)===null||typeof v.self!=="boolean")||input.targets.filter(r=>r.self).length>1)throw Error("d10 e danni necrotici effettivi, dopo eventuali difese, per ogni creatura entro 9 m.");
  const self=input.targets.find(v=>v.self),total=input.targets.reduce((n,v)=>n+Number(v.actualDamage),0);
  if(self&&Number(self.actualDamage)>0)Object.assign(extra,changeVitals(a,"damage",Number(self.actualDamage),{sourceRefs:refs}));
  if(total)Object.assign(extra,changeVitals({...a,...extra},"heal",total,{sourceRefs:refs}));event.heal=total;event.targets=input.targets.map(r=>({target:r.target,damage:Number(r.actualDamage)}));
 }
 else if(spec.key==="plant"){add();Object.assign(extra,classIncapacityPatch({...a,...statePatch(next)}),{effetti_attivi:activeEffects(a).filter(r=>!r.concentration),prove_concentrazione:[]});}
 else if(spec.rounds!==null||["feathers","blue"].includes(spec.key))add();
 next={...next,lastEffect:event};
 return {...extra,...statePatch(next)};
}
export function wildSurgeTick(a,rounds=1,refs=[]){
 if(a.magia_selvaggia_stregone_gioco==null||!wildSorcerer(a,refs))return {};
 const s=wildSorceryState(a),regen=s.effects.find(e=>e.key==="regen"),repeat=s.effects.find(e=>e.key==="repeat"),effects=elapsedEffects(s,rounds);
 const count=regen?Math.min(rounds,regen.remaining):0;
 const hp=gameVitals(a),heal=count>0&&a.tiri_salvezza_morte?.status!=="dead"&&hp.current<hp.max?changeVitals(a,"heal",5*count,{sourceRefs:refs}):{};
 return {...heal,...statePatch({...s,effects,repeatDue:Boolean(repeat&&repeat.remaining>=rounds&&rounds===1),pending:null})};
}
export function endWildSurgeEffect(a,key,refs=[]){
 const s=wildSorceryState(a);if(!wildSorcerer(a,refs)||!s.effects.some(r=>r.key===key)||!["feathers","blue"].includes(key))throw Error("Effetto non terminabile così.");
 return statePatch({...s,effects:s.effects.filter(r=>r.key!==key)});
}
export function wildSurgeTeleport(a,{destination,distance:meters,visible,unoccupied}={},refs=[]){
 if(!wildSurgeActive(a,"blink",refs)||!able(a)||actionBlock(a,"bonus")||!text(destination)||!distance(meters,6)||visible!==true||unoccupied!==true)throw Error("Teletrasporto dell’impulso: azione bonus e spazio libero visibile entro 6 m.");
 return {...consumeTurnAction(a,"bonus"),...statePatch({...wildSorceryState(a),lastEffect:{key:"blink",destination:destination.trim(),distance:Number(meters),label:"Teletrasporto bonus"}})};
}
export function endWildInvisibility(a){if(a.magia_selvaggia_stregone_gioco==null)return {};const s=wildSorceryState(a);return s.effects.some(r=>["invisible","invisibleAll"].includes(r.key))?statePatch({...s,effects:s.effects.flatMap(r=>r.key==="invisible"?[]:r.key==="invisibleAll"?[{...r,selfEnded:true}]:[r])}):{};}
export function wildInvisible(a,refs=[]){return wildSurgeActive(a,"invisible",refs)||wildSurgeActive(a,"invisibleAll",refs)&&!wildSorceryState(a).effects.find(r=>r.key==="invisibleAll").selfEnded;}
export function wildPlant(a){return a.magia_selvaggia_stregone_gioco!=null&&Boolean(wildSorcerer(a))&&wildSorceryState(a).effects.some(r=>r.key==="plant")&&String(a.pf_attuali)!=="0";}
export function wildPoisoned(a,refs=[]){return wildSurgeActive(a,"poison",refs)&&wildSorceryState(a).effects.find(r=>r.key==="poison")?.self===true;}
export function wildCasterChoices(a,card,options={}){if(!wildSorcerer(a,options.sourceRefs)||!card||!reviewedSpellCandidates(card,options.catalog).length)return [];const level=cardSpellLevel(card);const choices=spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level);return choices.some(c=>c.id==="sorcerer")?choices:[];}
export function wildSpellSurgePlan(a,card,time,options={}){
 const p=wildSorceryInfo(a,options.sourceRefs),level=cardSpellLevel(card);
 if(!p||!reviewedSpellCandidates(card,options.catalog).length||level===null)return null;
 const mechanics=options.mechanics??card,choices=spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level),selected=options.wildCaster||options.castClass||options.spellClass;
 const sorcerer=choices.some(c=>c.id==="sorcerer")&&(selected==="sorcerer"||choices.length===1&&!selected);
 const damage=Boolean(mechanics.attributes?.danno_dadi_verificati||mechanics.attributes?.infligge_danno===true),save=Boolean(mechanics.attributes?.danno_dadi_verificati?.mode==="save"||mechanics.attributes?.richiede_tiro_salvezza===true);
 return {quick:sorcerer&&time?.kind==="action"&&wildSurgeActive(a,"quick",options.sourceRefs),maximize:damage&&wildSurgeActive(a,"maximize",options.sourceRefs),save:save&&wildSurgeActive(a,"saveDisadvantage",options.sourceRefs),needsCaster:choices.length>1&&!selected&&wildSurgeActive(a,"quick",options.sourceRefs)&&time?.kind==="action"};
}
export function wildSpellSurgeConsume(a,plan,card){if(!plan)return {};const keys=[...(plan.maximize?["maximize"]:[]),...(plan.save?["saveDisadvantage"]:[])];if(!keys.length)return {};const s=wildSorceryState(a);return statePatch({...s,effects:s.effects.filter(r=>!keys.includes(r.key)),lastEffect:{key:"spell",label:card.name+(plan.maximize?" · danni massimi":"")+(plan.save?" · TS con svantaggio":"")}});}

export function wildSurgeSave(a,card,options={}){
 const v=options.wildSurgeSave;if(!v)return null;
 const mechanics=options.mechanics??card,level=cardSpellLevel(card),plan=wildSpellSurgePlan(a,card,null,{...options,mechanics});
 const choices=spellClassCandidates(a,card,level,options).filter(c=>c.dc!==null&&c.maxKnownLevel>=level),caster=choices.find(c=>c.id===v.caster)??(choices.length===1&&!v.caster?choices[0]:null),d1=int(v.d1,1,20),d2=int(v.d2,1,20),mod=int(v.modifier,-30,30);
 if(!plan?.save||!caster||!text(v.target)||d1===null||mod===null||typeof v.advantage!=="boolean"||!v.advantage&&d2===null||options.houndSave||options.eldritchSave||options.coronaSave||options.magicalAmbush||options.splitEnchantment||options.deathReaper)throw Error("Impulso: registra il bersaglio, CD della classe e d20 effettivi del TS con svantaggio.");
 const natural=v.advantage?d1:Math.min(d1,d2),total=natural+mod;
 return {target:v.target.trim(),natural,total,dc:caster.dc,outcome:total>=caster.dc?"success":"failure"};
}
export function breakWildPlant(a){const s=wildSorceryState(a);return statePatch({...s,effects:s.effects.filter(r=>r.key!=="plant")});}
