import {enhancedArcaneFocusBonus} from "./artificerInfusions";
import {spellAttackCoverBonus} from "./spellSniperRules";
import {effectiveAbilityModifier} from "./effectiveAbility";
import {selfSlowed} from "./slowSpellRules";
import {selfShrouded,endSelfShroud} from "./shroudSpellRules";
import {banePenalty} from "./baneSpellRules";
import {attackLuckyDice,validLuckyRay} from "./luckyRules";
import {unseenTargetDisadvantage} from "./rangerBaseRules";
import {hasAdvanceFeat} from "./abilityAdvance";
import {gunnerKnown} from "./tableCombatFeats";
import {hasSpellSniper} from "./spellTrainingFeats";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {monkStunAdvantage} from "./monkStunRules";
import {cosmicOmenAttackPending,recordCosmicOmenAttack} from "./starryForm";
import {scoutAmbushAdvantage,scoutAmbushHit} from "./scoutRogue";
import {endTranquility} from "./openHand";
import {endShadowCloak} from "./shadowMonk";
import {endTrickeryCloak} from "./trickeryCleric";
import {endMistyEscape} from "./archfeyRules";
import {endFadeAway} from "./fadeAwayRules";
import {endGiantCloud} from "./giantFeatRules";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {gameClassContexts,classState,classIncapacitated,spellClassCandidates,classFeatures,featurePool,adjustClassPool,sustainRage} from "./classFeatures";
import {gameSlots,changeSlot,changeVitals,gameVitals} from "./characterPlay";
import {equipmentInventory,equipmentState} from "./characterEquipment";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {elapsedActivityPatch,knownSpell} from "./characterLivingCards";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const names={alchemist:["alchimista","alchemist"],artillerist:["artigliere","artillerist"],smith:["fabbro da battaglia","battle smith"],armorer:["armaiolo","armorer"]};
export function specialty(a,kind,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="artificer"&&c.edition==="2014"&&c.level>=3&&names[kind]?.includes(c.sub))??null;}
const score=a=>{const n=int(a.int,1,30);if(n===null)throw Error("Imposta l’Intelligenza.");return Math.floor((n-10)/2);};
const pb=a=>2+Math.floor((Number(a.livello)-1)/4);
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const nameOf=v=>typeof v==="string"?v:v?.nome??v?.name;
const toolAliases={alchemist:["strumenti da alchimista","scorte da alchimista","alchemist s supplies","alchemist supplies"],wood:["strumenti da intagliatore","strumenti da intagliatore del legno","woodcarver s tools"],smith:["strumenti da fabbro","smith s tools"]};
const key=v=>norm(v).replace(/[’']/g," ");
const items=a=>[...equipmentInventory(a),...Object.values(equipmentState(a))];
const ownsTool=(a,kind)=>items(a).some(v=>toolAliases[kind].includes(key(nameOf(v))));
const flaskNames=["fiala","fiala di vetro","ampolla","ampolla di vetro","flask","vial","boccetta"];
const flaskCount=a=>equipmentInventory(a).reduce((n,r)=>flaskNames.includes(key(nameOf(r)))?n+(typeof r==="object"?int(r.quantita??r.quantity??r.qty??1,0,999)??0:1):n,0);
const toolsByKind={alchemist:"Strumenti da Alchimista",artillerist:"Strumenti da Intagliatore",smith:"Strumenti da Fabbro",armorer:"Strumenti da Fabbro"};
const emptyAlchemist=()=>({version:1,usedFree:0,serial:0,elixirs:[],effects:[],last:null});
export const elixirKinds=["healing","swiftness","resilience","boldness","flight","transformation"];
export const elixirNames={healing:"Guarigione",swiftness:"Rapidità",resilience:"Resilienza",boldness:"Audacia",flight:"Volo",transformation:"Trasformazione"};
const durations={swiftness:600,resilience:100,boldness:10,flight:100,transformation:100};
export function alchemistState(a){
 const s=a.alchimista_gioco;if(s==null)return emptyAlchemist();
 if(s.version!==1||int(s.usedFree,0,3)===null||int(s.serial,0,999999)===null||!Array.isArray(s.elixirs)||s.elixirs.length>100||s.elixirs.some(r=>!r||int(r.id,1,s.serial)===null||!elixirKinds.includes(r.kind))||new Set(s.elixirs.map(r=>r.id)).size!==s.elixirs.length||!Array.isArray(s.effects)||s.effects.length>100||s.effects.some(r=>!r||!durations[r.kind]||!text(r.target)||typeof r.self!=="boolean"||int(r.remaining,1,durations[r.kind])===null))throw Error("Registro Alchimista non riconosciuto.");
 return s;
}
export function elixirInfo(a,refs=[]){const c=specialty(a,"alchemist",refs);if(!c)return null;const s=alchemistState(a);return {level:c.level,free:(c.level>=15?3:c.level>=6?2:1)-s.usedFree,flasks:Math.max(0,flaskCount(a)-s.elixirs.length),hasTools:ownsTool(a,"alchemist"),state:s};}
const slotSpend=(a,index)=>{const slot=gameSlots(a).find(r=>r.index===int(index,0,999)&&r.used<r.total&&Number(r.level)>=1);if(!slot)throw Error("Scegli uno slot effettivamente disponibile.");return changeSlot(a,slot.index,1);};
export function brewElixir(a,{mode,die,kind,slot}={},refs=[]){
 const p=elixirInfo(a,refs);
 if(!p||!able(a)||!p.hasTools||p.flasks<1||p.state.elixirs.length>=100||p.state.serial>=999999)throw Error("Elisir: strumenti da alchimista e una fiala vuota nell’inventario.");
 let patch={},chosen;
 if(mode==="free"){
  const roll=int(die,1,6);if(!classState(a).long||p.free<=0||roll===null)throw Error("Elisir gratuito al termine del riposo lungo: registra il d6 effettivo.");
  chosen=elixirKinds[roll-1];
 }else if(mode==="slot"){
  if(!elixirKinds.includes(kind)||actionBlock(a,"action"))throw Error("Elisir aggiuntivo: azione, slot e tipo scelto.");
  patch={...consumeTurnAction(a,"action"),...slotSpend(a,slot)};chosen=kind;
 }else throw Error("Origine dell’elisir non valida.");
 const s=p.state,id=s.serial+1;
 return {...patch,alchimista_gioco:{...s,serial:id,usedFree:s.usedFree+(mode==="free"?1:0),elixirs:[...s.elixirs,{id,kind:chosen}]}};
}
export function consumeElixir(a,{id,target,self=false,incapacitated=false,externalDrink=false,healingRoll,tempRoll,transformation}={},refs=[]){
 const p=elixirInfo(a,refs),e=p?.state.elixirs.find(r=>r.id===int(id,1,999999));
 // A conscious other creature consumes its own action; the character may
 // administer to an incapacitated creature using their own action.
 if(!p||!e||!text(target)||typeof self!=="boolean"||self&&(!able(a)||externalDrink)||!self&&!externalDrink&&(!incapacitated||!able(a))||!externalDrink&&actionBlock(a,"action"))throw Error("Elisir: consuma un’azione per bere o somministrare a una creatura incapacitata; altrimenti azione del destinatario.");
 const mod=score(a),healing=e.kind==="healing"?(self&&giftEverLiving(a,refs)?8:int(healingRoll,2,8)):0,temp=p.level>=9?int(tempRoll,2,12):0;
 if(healing===null||temp===null||e.kind==="transformation"&&!["aquatic","appearance","weapons"].includes(transformation))throw Error("Registra dadi effettivi o la trasformazione consentita.");
 const amount=e.kind==="healing"?Math.max(0,healing+mod):0,temporary=p.level>=9?Math.max(0,temp+mod):0;
 const patch=externalDrink?{}:consumeTurnAction(a,"action");
 if(self&&amount)Object.assign(patch,changeVitals({...a,...patch},"heal",amount));
 if(self&&temporary>gameVitals(a).temporary)Object.assign(patch,changeVitals({...a,...patch},"temporary",temporary));
 const effect=durations[e.kind]?{kind:e.kind,target:target.trim(),self,remaining:durations[e.kind],...(e.kind==="transformation"?{transformation}:{})}:null;
 const s=p.state,effects=effect?[...s.effects.filter(r=>!(r.kind===effect.kind&&(r.self&&self||key(r.target)===key(effect.target)))),effect]:s.effects;
 if(effects.length>100)throw Error("Troppi effetti registrati.");
 return {...patch,alchimista_gioco:{...s,elixirs:s.elixirs.filter(r=>r!==e),effects,last:{target:target.trim(),kind:e.kind,amount,temporary}}};
}
export function elixirSelf(a,kind,refs=[]){return specialty(a,"alchemist",refs)&&!activePolymorph(a)?alchemistState(a).effects.some(r=>r.kind===kind&&r.self):false;}
export const elixirAC=(a,refs=[])=>elixirSelf(a,"resilience",refs)?1:0;
export const elixirSpeed=(a,refs=[])=>elixirSelf(a,"swiftness",refs)?3:0;
export function elixirBoldness(a,roll,refs=[]){
 if(roll==null||String(roll).trim()==="")return 0;
 const n=int(roll,1,4);if(!elixirSelf(a,"boldness",refs)||n===null)throw Error("Audacia: elisir attivo, registra il d4 effettivo.");return n;
}
export function elapseAlchemist(a,rounds,rest=""){
 if(a.alchimista_gioco==null)return {};
 const s=alchemistState(a);return {alchimista_gioco:rest==="lungo"?{...emptyAlchemist(),serial:s.serial}:{...s,effects:s.effects.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))}};
}
export function specialtyTools(a,refs=[]){
 const kind=Object.keys(names).find(k=>specialty(a,k,refs));return kind?[toolsByKind[kind],...(specialtyTraining(a,refs)?[specialtyTraining(a,refs)]:[])]:[];
}
const artisanTools=["Strumenti da Alchimista","Strumenti da Fabbro","Strumenti da Intagliatore","Strumenti da Falegname","Strumenti da Conciatore","Strumenti da Cartografo","Strumenti da Gioielliere","Strumenti da Pittore","Strumenti da Vasaio","Strumenti da Muratore","Strumenti da Calzolaio","Strumenti da Soffiatore di Vetro","Strumenti da Tessitore","Utensili da Cuoco","Scorte da Calligrafo","Scorte da Mescitore","Strumenti da Inventore"];
const baseTools=a=>(Array.isArray(a.strumenti)?a.strumenti:typeof a.strumenti==="string"?a.strumenti.split(/[,;\n]/):[]).map(nameOf).map(v=>key(v)==="scorte da alchimista"?"strumenti da alchimista":key(v));
export function specialtyTraining(a,refs=[]){const kind=Object.keys(names).find(k=>specialty(a,k,refs));return kind&&a.strumento_specialista_artefice?.kind===kind&&artisanTools.includes(a.strumento_specialista_artefice.name)?a.strumento_specialista_artefice.name:null;}
export function specialtyTrainingOptions(a,refs=[]){const kind=Object.keys(names).find(k=>specialty(a,k,refs));return kind&&!specialtyTraining(a,refs)&&baseTools(a).includes(key(toolsByKind[kind]))?artisanTools.filter(t=>!baseTools(a).includes(key(t))&&t!=="Strumenti da Inventore"):[];}
export function learnSpecialtyTool(a,name,refs=[]){const kind=Object.keys(names).find(k=>specialty(a,k,refs));if(!specialtyTrainingOptions(a,refs).includes(name))throw Error("Scegli una nuova competenza artigiana consentita.");return {strumento_specialista_artefice:{kind,name}};}
export function alchemicalBonus(a,card,level,options={},healing=false){
 const c=specialty(a,"alchemist",options.sourceRefs);if(!c||c.level<5||!ownsTool(a,"alchemist")||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const casters=spellClassCandidates(a,card,level,options).filter(r=>r.maxKnownLevel>=level);
 if(!casters.some(r=>r.id==="artificer"))return null;
 const selected=options.artificerFocusCaster??(healing?options.healClass:undefined)??(casters.length===1?"artificer":"");
 const bonus=effectiveAbilityModifier(a,"int",options.dynamic);return {casters,selected,bonus:bonus??0,valid:selected==="artificer"&&bonus!==null};
}
export function alchemicalFreeSpell(a,card,options={}){
 const c=specialty(a,"alchemist",options.sourceRefs),n=key(card?.name),level=String(card?.attributes?.livello??"").trim();
 const entries={"ristorare inferiore":{level:2,min:9,id:"alchemist-lesser",total:Math.max(1,int(a.int,1,30)===null?1:score(a))},"ristorare superiore":{level:5,min:15,id:"alchemist-greater",total:1},"guarigione":{level:6,min:15,id:"alchemist-heal",total:1}};
 const row=entries[n];return c&&row&&c.level>=row.min&&Number(level.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/)?.[1])===row.level&&reviewedSpellCandidates(card,options.catalog).length?{...row,tools:ownsTool(a,"alchemist")}:null;
}
const cannonKinds=["flame","ballista","protector"];
export const cannonNames={flame:"Lanciafiamme",ballista:"Balista di Forza",protector:"Protettore"};
const emptyCannon=()=>({version:1,usedFree:false,serial:0,cannons:[],firearm:null,last:[]});
export function cannonState(a){
 const s=a.artigliere_gioco;if(s==null)return emptyCannon();
 if(s.version!==1||typeof s.usedFree!=="boolean"||int(s.serial,0,999999)===null||!Array.isArray(s.cannons)||s.cannons.length>2||s.cannons.some(r=>!r||int(r.id,1,s.serial)===null||!cannonKinds.includes(r.kind)||!["tiny","small"].includes(r.size)||typeof r.legs!=="boolean"||int(r.hp,1,100)===null||int(r.max,15,100)===null||r.hp>r.max||int(r.temporary??0,0,50)===null||int(r.remaining,1,600)===null)||new Set(s.cannons.map(r=>r.id)).size!==s.cannons.length||s.firearm!==null&&(!text(s.firearm.id)||!text(s.firearm.name))||!Array.isArray(s.last)||s.last.length>10||s.last.some(x=>x?.kind==="ballista"&&Array.isArray(x.targets)&&x.targets.some(r=>r?.lucky!==undefined&&!validLuckyRay(r))))throw Error("Registro Artigliere non riconosciuto.");
 return s;
}
export function cannonInfo(a,refs=[]){const c=specialty(a,"artillerist",refs);return c?{level:c.level,maxHP:5*c.level,limit:c.level>=15?2:1,dice:c.level>=9?3:2,dc:8+pb(a)+score(a),attack:pb(a)+score(a)+enhancedArcaneFocusBonus(a,refs),hasTools:ownsTool(a,"wood")||ownsTool(a,"smith"),state:cannonState(a)}:null;}
export function createCannon(a,{kind,size,legs,mode,slot,space,distance:dist}={},refs=[]){
 const p=cannonInfo(a,refs);if(!p||!able(a)||!p.hasTools||!cannonKinds.includes(kind)||!["tiny","small"].includes(size)||typeof legs!=="boolean"||space!==true||!distance(dist,1.5)||p.state.cannons.length>=p.limit||p.state.serial>=999999||actionBlock(a,"action"))throw Error("Cannone Mistico: strumenti, spazio libero, azione e limite di cannoni.");
 if(mode==="free"&&p.state.usedFree||!["free","slot"].includes(mode))throw Error("Il cannone gratuito è già stato creato dopo il riposo lungo.");
 const s=p.state,id=s.serial+1;
 return {...consumeTurnAction(a,"action"),...(mode==="slot"?slotSpend(a,slot):{}),artigliere_gioco:{...s,usedFree:s.usedFree||mode==="free",serial:id,cannons:[...s.cannons,{id,kind,size,legs,hp:p.maxHP,max:p.maxHP,temporary:0,remaining:600}]}};
}
function targetList(rows,max=20,allowEmpty=false){if(!Array.isArray(rows)||!allowEmpty&&!rows.length||rows.length>max||rows.some(r=>!r||!text(r.name))||new Set(rows.map(r=>key(r.name))).size!==rows.length)throw Error("Indica bersagli distinti.");return rows;}
const cannonDefenses=["normal","resistant","immune","vulnerable"];
const guardedDamage=(n,defense)=>defense==="immune"?0:defense==="resistant"?Math.floor(n/2):defense==="vulnerable"?n*2:n;
function cannonSaveDamage(r,total,dc,type){
 const cover=r.cover??"none",defense=r.defense??"normal";
 if(!["none","half","three-quarters","full"].includes(cover)||!cannonDefenses.includes(defense))throw Error("Indica la copertura e la difesa effettiva.");
 if(cover==="full")return {name:r.name,damage:0,raw:total,type,cover,defense,blocked:true};
 const die=int(r.save,1,20),bonus=int(r.mod,-30,30);
 if(die===null||bonus===null)throw Error("Registra il TS effettivo e il modificatore.");
 const saveTotal=die+bonus+(cover==="half"?2:cover==="three-quarters"?5:0),success=saveTotal>=dc;
 return {name:r.name,damage:guardedDamage(success?Math.floor(total/2):total,defense),raw:total,type,cover,defense,saveTotal,success};
}
// Force Ballista is a ranged spell attack originating from the cannon, not a spell cast.
export function ballistaFacts(a,r,roll,refs=[],preview=false){
 const p=cannonInfo(a,refs),first=int(r?.natural,1,20),second=int(r?.second,1,20),ac=int(r?.ac,1,99),cover=r?.cover??"none",external=r?.externalMode??"normal",defense=r?.defense??"normal",push=r?.push==null||r.push===""?0:Number(r.push);
 if(!p||!r||!text(r.name)||!distance(r.distance,36)||first===null||ac===null||!["none","half","three-quarters"].includes(cover)||!["normal","advantage","disadvantage"].includes(external)||!cannonDefenses.includes(defense)||!distance(push,1.5)||push>0&&r.creature!==true||r.adjacentThreat!==undefined&&typeof r.adjacentThreat!=="boolean")throw Error("Balista: bersaglio entro 36 m, tiro e CA reali, niente copertura totale; spinta opzionale fino a 1,5 m solo su una creatura.");
 const advantage=external==="advantage"||selfShrouded(a)&&r.seesInvisible!==true||monkStunAdvantage(a,r.name)||scoutAmbushAdvantage(a,r.name,refs),disadvantage=external==="disadvantage"||exhaustionAttackDisadvantage(a,refs)||r.adjacentThreat===true&&!(hasAdvanceFeat(a,"crossbow-expert")||gunnerKnown(a,refs))||unseenTargetDisadvantage(a,{...r,targetCreature:r.creature===true},refs),mode=advantage===disadvantage?"normal":advantage?"advantage":"disadvantage";
 if(mode!=="normal"&&second===null)throw Error("Balista: registra entrambi i d20 effettivi.");
 let natural=mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first,lucky=null;
 if(r.lucky){const f=classFeatures(a,refs).find(x=>x.id==="lucky");if(!f||featurePool(a,f).available<1)throw Error("Punto fortuna non disponibile.");const l=attackLuckyDice({first,second,mode,lucky:r.lucky});natural=l.selected;lucky=l.event;}
 const effectiveAC=ac+spellAttackCoverBonus(a,cover,refs,hasSpellSniper(a,refs)),omen=cosmicOmenAttackPending(a,refs),attackTotal=natural+p.attack+(omen?.modifier??0)+banePenalty(a,"attack",r.baneDie),critical=natural===20,hit=critical||natural!==1&&attackTotal>=effectiveAC,count=hit?p.dice*(critical?2:1):0,raw=hit?int(roll,count,count*8):0;
 if(raw===null&&!preview)throw Error("Registra il totale dei dadi di danno, raddoppiati sul critico.");
 if(!hit&&push>0)throw Error("Non puoi spingere un bersaglio mancato.");
 const damage=raw===null?null:guardedDamage(raw,defense);
 return {name:r.name.trim(),damage,raw,type:"forza",hit,critical,push,mode,natural,attackTotal,effectiveAC,defense,count,...(lucky?{lucky}:{}),...(omen?{omenModifier:omen.modifier}:{})};
}
export function activateCannons(a,events,refs=[]){
 const p=cannonInfo(a,refs);if(!p||!able(a)||actionBlock(a,"bonus")||!Array.isArray(events)||!events.length||events.length>p.limit||new Set(events.map(r=>String(r.id))).size!==events.length)throw Error("Attivazione: azione bonus e cannoni distinti.");
 if(selfSlowed(a)&&events.filter(e=>p.state.cannons.find(r=>r.id===Number(e.id))?.kind==="ballista").length>1)throw Error("Lentezza: un solo attacco per turno.");
 const results=[],attackPatch={};
 for(const e of events){
  const c=p.state.cannons.find(r=>r.id===int(e.id,1,999999)),move=e.move==null||e.move===""?0:Number(e.move);
  if(!c||!distance(e.distance,18)||!distance(move,4.5)||move>0&&!c.legs)throw Error("Cannone entro 18 m; movimento massimo 4,5 m con gambe.");
  if(c.kind==="protector"){
   const die=int(e.roll,1,8);if(die===null)throw Error("Protettore: registra il d8.");
   const targets=targetList(e.targets,20,true).map(r=>{if(!distance(r.distance,3)||r.chosen!==true)throw Error("Protettore: creatura scelta entro 3 m.");return {name:r.name,self:r.self===true,temporary:Math.max(0,die+score(a))};});
   if(targets.filter(r=>r.self).length>1)throw Error("Il personaggio può comparire una sola volta.");
   results.push({id:c.id,kind:c.kind,move,targets,temporary:Math.max(0,die+score(a))});
  }else if(c.kind==="flame"){
   const roll=int(e.roll,p.dice,p.dice*8);if(roll===null)throw Error("Lanciafiamme: totale dei dadi di danno.");
   const targets=targetList(e.targets).map(r=>{if(!distance(r.distance,4.5)||r.inCone!==true)throw Error("Creatura nel cono di 4,5 m.");return cannonSaveDamage(r,roll,p.dc,"fuoco");});
   results.push({id:c.id,kind:c.kind,move,targets});
  }else{
   const r=targetList(e.targets,1)[0],actor={...a,...attackPatch},fact=ballistaFacts(actor,r,e.roll,refs);
   if(fact.lucky)Object.assign(attackPatch,adjustClassPool(actor,classFeatures(actor,refs).find(x=>x.id==="lucky"),1));
   if(fact.omenModifier)Object.assign(attackPatch,recordCosmicOmenAttack(actor,fact.attackTotal,refs));
   Object.assign(attackPatch,endTranquility(actor,refs),endShadowCloak(actor,refs),endTrickeryCloak(actor,refs),endMistyEscape(actor,refs),endFadeAway(actor),endGiantCloud(actor),endSelfShroud(actor),scoutAmbushHit(actor,{target:fact.name,outcome:fact.critical?"critical":fact.hit?"hit":"miss",creature:r.creature===true},refs));
   if(classState(actor).active.rage)Object.assign(attackPatch,sustainRage(actor));
   results.push({id:c.id,kind:c.kind,move,targets:[fact]});
  }
 }
 const patch={...attackPatch,...consumeTurnAction({...a,...attackPatch},"bonus")},temporary=Math.max(0,...results.flatMap(r=>r.targets).filter(r=>r.self).map(r=>r.temporary??0));
 if(temporary>gameVitals(a).temporary)Object.assign(patch,changeVitals(a,"temporary",temporary));
 return {...patch,artigliere_gioco:{...p.state,last:results,cannons:p.state.cannons.map(c=>{const r=results.find(e=>e.id===c.id&&e.kind==="protector");return r?{...c,temporary:Math.max(c.temporary??0,r.temporary)}:c;})}};
}
export function cannonDamage(a,{id,amount,type}={},refs=[]){
 const p=cannonInfo(a,refs),c=p?.state.cannons.find(r=>r.id===int(id,1,999999)),n=int(amount,0,9999);
 if(!c||n===null||!text(type))throw Error("Danno effettivo al cannone.");
 const actual=["veleno","psichico","poison","psychic"].includes(key(type))?0:n,absorbed=Math.min(actual,c.temporary??0),hp=Math.max(0,c.hp-(actual-absorbed));
 return {artigliere_gioco:{...p.state,cannons:p.state.cannons.flatMap(r=>r!==c?[r]:hp?[{...r,hp,temporary:(c.temporary??0)-absorbed}]:[])}};
}
export function repairCannon(a,{id,roll,completed,touch,card,catalog}={},refs=[]){
 const p=cannonInfo(a,refs),c=p?.state.cannons.find(r=>r.id===int(id,1,999999)),n=int(roll,2,12);
 if(!c||!able(a)||completed!==true||touch!==true||n===null||c.remaining<=10||!["riparare","mending"].includes(key(card?.name))||!reviewedSpellCandidates(card,catalog).length||!knownSpell(a,card,{catalog,sourceRefs:refs}))throw Error("Riparare: Mending effettivo di 1 minuto, cannone toccato ancora attivo.");
 const patch=elapsedActivityPatch(a,10,{casting:true}),s=cannonState({...a,...patch});return {...patch,artigliere_gioco:{...s,cannons:s.cannons.map(r=>r.id===c.id?{...r,hp:Math.min(r.max,r.hp+n)}:r)}};
}
export function explodeCannon(a,{id,distance:dist,roll,targets}={},refs=[]){
 const p=cannonInfo(a,refs),c=p?.state.cannons.find(r=>r.id===int(id,1,999999)),n=int(roll,3,24);
 if(!c||p.level<9||!able(a)||actionBlock(a,"action")||!distance(dist,18)||n===null)throw Error("Cannone Esplosivo: azione, entro 18 m e 3d8.");
 const result=targetList(targets,20,true).map(r=>{if(!distance(r.distance,6))throw Error("Bersaglio oltre 6 m dal cannone.");return cannonSaveDamage(r,n,p.dc,"forza");});
 return {...consumeTurnAction(a,"action"),artigliere_gioco:{...p.state,cannons:p.state.cannons.filter(r=>r!==c),last:[{id:c.id,kind:"explosion",targets:result}]}};
}
const firearmKinds=["bacchetta","bastone","verga","wand","staff","rod"];
export function firearmOptions(a,refs=[]){
 if(!(specialty(a,"artillerist",refs)?.level>=5))return [];
 return items(a).map((r,i)=>({id:typeof r==="object"&&(r.card_id||r.reference_id)||"inventory:"+i,name:nameOf(r)})).filter(r=>text(r.name)&&firearmKinds.some(k=>key(r.name)===k||key(r.name).startsWith(k+" ")));
}
export function engraveFirearm(a,id,refs=[]){const p=cannonInfo(a,refs),f=firearmOptions(a,refs).find(r=>r.id===id);if(!p||p.level<5||!ownsTool(a,"wood")||!able(a)||!classState(a).long||!f)throw Error("Arma da Fuoco Arcana: strumenti da intagliatore, bastone/verga/bacchetta posseduta, fine riposo lungo.");return {artigliere_gioco:{...p.state,firearm:f}};}
export function firearmBonus(a,card,level,options={}){
 const c=specialty(a,"artillerist",options.sourceRefs);if(!c||c.level<5)return null;const f=cannonState(a).firearm;if(!f||!firearmOptions(a,options.sourceRefs).some(r=>r.id===f.id&&r.name===f.name)||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const casters=spellClassCandidates(a,card,level,options).filter(r=>r.maxKnownLevel>=level);
 if(!casters.some(r=>r.id==="artificer"))return null;
 return {casters,firearm:f,selected:options.artificerFocusCaster??(casters.length===1?"artificer":""),sides:8};
}
export function cannonCover(a,distances,refs=[]){const p=cannonInfo(a,refs);return p?.level>=15&&Array.isArray(distances)&&distances.some(r=>p.state.cannons.some(c=>c.id===r.id)&&distance(r.distance,3))?2:0;}
export function elapseCannons(a,rounds,rest=""){
 if(a.artigliere_gioco==null)return {};const s=cannonState(a);
 return {artigliere_gioco:{...s,usedFree:rest==="lungo"?false:s.usedFree,cannons:s.cannons.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds})),last:[]}};
}

export function dismissCannon(a,id,refs=[]){const p=cannonInfo(a,refs),c=p?.state.cannons.find(r=>r.id===int(id,1,999999));if(!c||!able(a)||actionBlock(a,"action"))throw Error("Congeda il cannone usando un’azione.");return {...consumeTurnAction(a,"action"),artigliere_gioco:{...p.state,cannons:p.state.cannons.filter(r=>r!==c),last:[]}};}
