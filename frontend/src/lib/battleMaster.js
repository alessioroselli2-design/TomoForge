import {grappleState} from "./grappleMountFeats";
import {giantReach,giantSize} from "./giantBarbarian";
import {walkingStatus} from "./walkingLedger";
import {endOneShadows} from "./warlockInvocationFeatures";
import {endRangerCamouflage} from "./rangerBaseRules";
import {compulsionSelfPending} from "./compulsionRules";
import {heldMonster,heldMonsterNames} from "./holdMonsterRules";
import {hasFightingStyle} from "./fightingStyles";
import {automaticStunnedSave,knownStunnedHitTarget,monkStunAdvantage} from "./monkStunRules";
import {resetThiefReflex} from "./thiefRules";
import {resetAngelBattle} from "./paladinOathRules";
import {martialTalent,martialTalentKey,martialAdeptKnown,updateMartialTalent} from "./martialTalentRules";
import {resolveCheck} from "./checkRules";
import {equipmentState} from "./characterEquipment";
import {knownToolKeys} from "./proficiencyRules";
import {gameClassContexts,classFeatures,classIncapacitated,classState,featurePool,adjustClassPool} from "./classFeatures";
import {attackLedger} from "./combatActions";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {canonicalClassName} from "./classPlayCatalog";
export const BATTLE_MANEUVERS=[
 {id:"disarm",name:"Attacco Disarmante",mode:"hit",save:"for"},
 {id:"distract",name:"Colpo Distraente",aliases:["Attacco Distraente"],mode:"hit"},
 {id:"maneuver",name:"Attacco con Manovra",aliases:["Attacco di Manovra"],mode:"hit"},
 {id:"menace",name:"Attacco Minaccioso",mode:"hit",save:"sag"},
 {id:"push",name:"Attacco con Spinta",mode:"hit",save:"for",size:true},
 {id:"trip",name:"Attacco Sbilanciante",mode:"hit",save:"for",size:true},
 {id:"rally",name:"Incoraggiamento",aliases:["Radunare"],mode:"rally"},
 {id:"precision",name:"Attacco Preciso",mode:"attack"},
 {id:"parry",name:"Parata",mode:"reaction"},
 {id:"riposte",name:"Replica",aliases:["Risposta"],mode:"attack"},
 {id:"feint",name:"Attacco con Finta",aliases:["Finta"],mode:"attack"},
 {id:"lunging",name:"Attacco con Affondo",mode:"attack"},
 {id:"sweep",name:"Attacco con Spazzata",aliases:["Attacco a Spazzata"],mode:"hit"},
 {id:"command",name:"Colpo del Comandante",mode:"command"},
 {id:"evasive",name:"Scarto Elusivo",aliases:["Passo Elusivo"],mode:"movement"},
 {id:"goad",name:"Attacco Adescante",aliases:["Attacco Provocatorio"],mode:"hit",save:"sag"},
 {id:"ambush",name:"Imboscata",mode:"check",supplement:true},
 {id:"commanding-presence",name:"Presenza Imponente",mode:"check",supplement:true},
 {id:"tactical-assessment",name:"Valutazione Tattica",mode:"check",supplement:true},
 {id:"quick-toss",name:"Lancio Rapido",mode:"attack",supplement:true},
 {id:"brace",name:"Preparazione",mode:"attack",supplement:true},
 {id:"switch",name:"Scambio",mode:"movement",supplement:true},
 {id:"grapple-strike",name:"Colpo Afferrante",mode:"grapple",supplement:true}
];
const byId=id=>BATTLE_MANEUVERS.find(r=>r.id===id);
export function availableBattleManeuvers(catalog){
 return BATTLE_MANEUVERS.filter(r=>!r.supplement||catalog?.edition==="2014"&&(catalog.featureInventory??[]).some(f=>f.source?.edition==="2014"&&norm(f.source.title).includes("tasha")&&canonicalClassName(f.parent)==="guerriero"&&norm(f.subclass)==="maestro di battaglia"&&norm(f.name)===norm(r.name)));
}
export function battleMasterContext(a,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=3&&["maestro di battaglia","battle master"].includes(c.sub))??null;}
export function battleMasterInfo(a,catalog,refs=[]){
 const c=battleMasterContext(a,refs),contexts=gameClassContexts(a,refs);
 if(catalog?.edition!=="2014")return null;
 const verified=c&&(catalog.subclasses||[]).find(s=>s.source?.edition==="2014"&&canonicalClassName(s.parent)===canonicalClassName(c.name)&&["maestro di battaglia","battle master"].includes(norm(s.name))&&s.progression?.some(r=>r.level===3&&norm(r.label).includes("superiorit")));
 const features=classFeatures(a,refs),classFeature=verified?features.find(r=>r.id==="superiority"):null,hasAdept=Boolean(martialTalent(a,"martial-adept")&&(catalog.feats||[]).some(r=>r.source?.edition==="2014"&&martialTalentKey(r.name)==="martial-adept")),featFeature=hasAdept?features.find(r=>r.id==="superiority-adept"):null,hasTechnique=hasFightingStyle(a,"superior-technique",refs),techniqueFeature=hasTechnique?features.find(r=>r.id==="superiority-technique"):null;
 if(!classFeature&&!featFeature&&!techniqueFeature)return null;
 const classLimit=classFeature?(c.level>=15?9:c.level>=10?7:c.level>=7?5:3):0,classDie=classFeature?(c.level>=18?12:c.level>=10?10:8):6;
 const choices=availableBattleManeuvers(catalog),state=classState(a),classKnown=classFeature?[...new Set(state.items["battle-maneuvers"]??[])].filter(id=>byId(id)).slice(0,classLimit):[],featKnown=hasAdept?martialAdeptKnown(a).filter(id=>choices.some(r=>r.id===id)&&!classKnown.includes(id)):[];
 const techniqueKnown=hasTechnique?(state.items["battle-technique"]??[]).filter(id=>choices.some(r=>r.id===id)&&!classKnown.includes(id)&&!featKnown.includes(id)).slice(0,1):[];
 const known=[...classKnown,...featKnown,...techniqueKnown],classPool=classFeature?featurePool(a,classFeature):null,featPool=featFeature?featurePool(a,featFeature):null,techniquePool=techniqueFeature?featurePool(a,techniqueFeature):null;
 // Each source preserves its own die size and recovery. Default to class,
 // then feat, then style; the player can choose any valid remaining source.
 const pools=[{source:"class",feature:classFeature,pool:classPool,die:classDie},{source:"feat",feature:featFeature,pool:featPool,die:6},{source:"technique",feature:techniqueFeature,pool:techniquePool,die:6}].filter(p=>p.feature);
 const preferred=state.items["battle-die-source"]?.[0],selected=pools.find(p=>p.source===preferred&&p.pool.available)||pools.find(p=>p.pool.available)||pools[0];
 const {source,feature,pool,die}=selected;
 const replacementLevel=classFeature&&[7,10,15].includes(c.level)?String(c.level):null;
 const mayReplace=Boolean(replacementLevel&&classKnown.length>=classLimit-2&&!(state.items["battle-replacements"]??[]).includes(replacementLevel));
 return {context:c??contexts[0],isBattleMaster:Boolean(classFeature),feature,classFeature,featFeature,limit:classLimit+(hasAdept?2:0)+(hasTechnique?1:0),classLimit,die,known,classKnown,featKnown,techniqueKnown,hasAdept,hasTechnique,choices,pool,classPool,featPool,techniquePool,pools,source,mayReplace,replacementLevel};
}
// Italian Tasha, verified inventory p.43: on a Fighter ASI the optional
// Martial Versatility can replace ONE Fighting Style OR a Battle Master
// maneuver. This is separate from the PHB 7/10/15 class maneuver changes.
const fighterASI=[4,6,8,12,14,16,19];
export function battleMartialVersatilityOptions(a,catalog,className,nextLevel,refs=[]){
 const c=battleMasterContext(a,refs),level=Number(nextLevel),verified=catalog?.edition==="2014"&&(catalog.featureInventory??[]).some(r=>r.source?.edition==="2014"&&norm(r.source.title).includes("tasha")&&canonicalClassName(r.parent)==="guerriero"&&norm(r.name)==="versatilita marziale"&&Number(r.level)===4);
 if(!c||!verified||c.name!==className||c.level+1!==level||!fighterASI.includes(level))return {from:[],to:[]};
 const p=battleMasterInfo(a,catalog,refs),s=classState(a);if(!p?.isBattleMaster||(s.items["battle-asi-replacements"]??[]).some(r=>r.split(":")[0]===String(level)))return {from:[],to:[]};
 const raw=s.items["battle-maneuvers"]??[];if(raw.length!==p.classKnown.length||new Set(raw).size!==raw.length||raw.some(id=>!p.choices.some(r=>r.id===id)))return {from:[],to:[]};
 return {from:p.choices.filter(r=>p.classKnown.includes(r.id)),to:p.choices.filter(r=>!p.known.includes(r.id))};
}
export function battleMartialVersatilityPatch(a,catalog,className,nextLevel,choice={},refs=[]){
 if(!choice.maneuverFrom&&!choice.maneuverTo)return {};
 if(choice.styleFrom||choice.styleTo)throw Error("Versatilità Marziale: scegli una sola sostituzione, stile o manovra.");
 const p=battleMartialVersatilityOptions(a,catalog,className,nextLevel,refs),from=p.from.find(r=>r.id===choice.maneuverFrom),to=p.to.find(r=>r.id===choice.maneuverTo);
 if(!from||!to)throw Error("Versatilità Marziale: scegli una manovra del Maestro di Battaglia conosciuta e una nuova, al livello da Guerriero che concede un aumento di caratteristica.");
 const s=classState(a),known=s.items["battle-maneuvers"].map(id=>id===from.id?to.id:id);
 return {privilegi_classe_gioco:{...s,items:{...s.items,"battle-maneuvers":known,"battle-asi-replacements":[...(s.items["battle-asi-replacements"]??[]),[nextLevel,from.id,to.id].join(":")]}}};
}
export function selectBattleDieSource(a,catalog,source,refs=[]){
 const info=battleMasterInfo(a,catalog,refs),pool=info?.pools?.find(p=>p.source===source)?.pool;
 if(!pool?.available)throw Error("Dado di superiorità scelto non disponibile.");
 const state=classState(a);return {privilegi_classe_gioco:{...state,items:{...state.items,"battle-die-source":[source]}}};
}
export function selectAdeptManeuvers(a,catalog,ids,refs=[]){
 const info=battleMasterInfo(a,catalog,refs);
 if(!info?.hasAdept||info.featKnown.length===2||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||ids.some(id=>!info.choices.some(r=>r.id===id)||info.classKnown.includes(id)||info.techniqueKnown.includes(id)))throw Error("Adepto Marziale: due manovre distinte, non già conosciute.");
 return updateMartialTalent(a,"martial-adept",{manovre:ids});
}
export function selectTechniqueManeuver(a,catalog,id,refs=[]){
 const info=battleMasterInfo(a,catalog,refs);
 if(!info?.hasTechnique||info.techniqueKnown.length||!info.choices.some(r=>r.id===id)||info.known.includes(id))throw Error("Tecnica Superiore: scegli una manovra verificata, non già conosciuta.");
 const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,"battle-technique":[id]}}};
}
export function learnBattleManeuver(a,catalog,id,replacing="",refs=[]){
 const info=battleMasterInfo(a,catalog,refs),s=classState(a);
 if(!info?.isBattleMaster||!info.choices.some(r=>r.id===id)||info.known.includes(id))throw Error("Manovra non disponibile o già appresa.");
 let known;
 if(replacing){
  if(!info.mayReplace||!info.classKnown.includes(replacing))throw Error("Sostituzione di manovra non disponibile a questo livello.");
  known=info.classKnown.map(v=>v===replacing?id:v);
 }else{
  if(info.classKnown.length>=info.classLimit)throw Error("Hai già imparato tutte le manovre disponibili.");
  known=[...info.classKnown,id];
 }
 return {privilegi_classe_gioco:{...s,items:{...s.items,"battle-maneuvers":known,...(replacing?{"battle-replacements":[...(s.items["battle-replacements"]??[]),info.replacementLevel]}:{})}}};
}
const score=(a,key,dynamic)=>{const n=Number(dynamic?.status==="ready"?dynamic.scores?.[key]??a[key]:a[key]);return Number.isInteger(n)&&n>=1&&n<=30?Math.floor((n-10)/2):null;};
export function battleManeuverDC(a,ability,dynamic){
 const mod=score(a,ability,dynamic),level=Number(a.livello);
 if(!["for","des"].includes(ability)||mod===null||!Number.isInteger(level)||level<1||level>20)throw Error("Caratteristica o livello non valido.");
 return 10+Math.floor((level-1)/4)+mod;
}
const integer=(v,min,max)=>["number","string"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
const sumDice=(values,count,die)=>{if(!Array.isArray(values)||values.length!==count||values.some(v=>!integer(v,1,die)))throw Error("Inserisci tutti i risultati dei dadi di superiorità.");return values.reduce((n,v)=>n+Number(v),0);};
const sizes=["tiny","small","medium","large","huge","gargantuan"];
export function battleHitOptions(a,catalog,refs=[]){
 const info=battleMasterInfo(a,catalog,refs);
 if(!info||info.pool.available<1||classIncapacitated(a))return [];
 const known=info.known.map(byId).filter(m=>m.mode==="hit");
 if(!known.length)return [];
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.outcome!=="miss"&&r.targetCreature!==false&&!r.maneuver&&(r.meleeWeapon||r.rangedWeapon||r.weapon==="Colpo senz’armi")).map(r=>({...r,maneuvers:known.filter(m=>m.id!=="sweep"||r.mode==="melee")})).filter(r=>r.maneuvers.length);
}
export function battleStunnedSaveInfo(a,hit,maneuver){
 if(!hit||hit.targetCreature===false||!["for","des"].includes(maneuver?.save))return null;
 const knownTarget=knownStunnedHitTarget(hit),targets=[...new Set([...(turnState(a).monkStuns??[]).map(r=>r.target),...heldMonsterNames(a)])];
 if(!targets.length)return null;
 return {knownTarget,targets:knownTarget?targets.filter(n=>norm(n)===norm(knownTarget)):targets,automatic:knownTarget&&(monkStunAdvantage(a,knownTarget)||heldMonster(a,knownTarget))?knownTarget:null};
}
export function applyBattleHit(a,catalog,{index,id,dice,ability,save,size,item,ally,pushMeters,secondTarget,secondDistance,secondFromFirst,secondOutcome,secondAC,originalTotal,stunnedTarget,stunLegendaryResistance=false}={},refs=[],dynamic){
 const info=battleMasterInfo(a,catalog,refs),hit=battleHitOptions(a,catalog,refs).find(r=>r.index===Number(index)),maneuver=hit?.maneuvers.find(r=>r.id===id);
 if(!info||!maneuver||index===""||index===null||index===undefined)throw Error("Registra prima un colpo idoneo e scegli una manovra conosciuta non ancora utilizzata per quell’attacco.");
 const count=id==="sweep"?1:hit.outcome==="critical"?2:1,rolledDamage=sumDice(dice,count,info.die),damage=id==="sweep"?0:rolledDamage;
 if(maneuver.size&&!sizes.includes(size))throw Error("Indica la taglia del bersaglio.");
 const canAffect=!maneuver.size||sizes.indexOf(size)<=3;
 let dc=null,failed=false,outcome="",stunnedSave=null;
 if(maneuver.save&&canAffect){
  const info=battleStunnedSaveInfo(a,hit,maneuver),target=info?.automatic||stunnedTarget;
  if(stunnedTarget&&(!info?.targets.some(n=>norm(n)===norm(stunnedTarget))||info.knownTarget&&norm(info.knownTarget)!==norm(stunnedTarget)))throw Error("Scegli il bersaglio effettivamente colpito e ancora stordito.");
  stunnedSave=automaticStunnedSave(a,target,maneuver.save,stunLegendaryResistance,refs);
  if(stunnedSave)save=stunnedSave.outcome;
  if(!["success","failure"].includes(save))throw Error("Registra l’esito del tiro salvezza del bersaglio.");
  dc=battleManeuverDC(a,ability,dynamic);failed=save==="failure";
 }
 if(id==="disarm"){
  const object=String(item??"").trim();if(!object||object.length>100)throw Error("Indica l’oggetto impugnato dal bersaglio.");
  if(failed)outcome="Lascia cadere "+object;
 }
 if(id==="menace"&&failed)outcome="Spaventato da te fino alla fine del tuo prossimo turno";
 if(id==="goad"&&failed)outcome="Svantaggio agli attacchi contro altri bersagli fino alla fine del tuo prossimo turno";
 if(id==="trip"&&failed)outcome="Prono";
 if(id==="push"&&failed){const meters=pushMeters===""||pushMeters==null?4.5:Number(pushMeters);if(!Number.isFinite(meters)||meters<0||meters>4.5)throw Error("La spinta può essere al massimo di 4,5 m.");outcome="Spinto di "+meters+" m";}
 if(id==="distract")outcome="Il prossimo attacco di un’altra creatura contro il bersaglio ha vantaggio prima del tuo prossimo turno";
 if(id==="maneuver"&&String(ally??"").trim()){const name=String(ally).trim();if(name.length>100)throw Error("Nome dell’alleato troppo lungo.");outcome=name+" può usare la sua reazione per muoversi fino a metà velocità senza provocare opportunità dal bersaglio";}
 let swept=null;
 if(id==="sweep"){
  const name=String(secondTarget??"").trim(),distanceOk=(v,max)=>v!==undefined&&v!==null&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
  if(!name||name.length>100||!distanceOk(secondDistance,hit.weaponReach??1.5)||!distanceOk(secondFromFirst,1.5))throw Error("Il secondo bersaglio deve essere entro la portata dell’attacco e 1,5 m dal bersaglio originale.");
  let strikes;
  if(secondAC!==undefined&&secondAC!==null&&String(secondAC).trim()!==""){
   const attackTotal=originalTotal!==undefined&&String(originalTotal).trim()!==""?Number(originalTotal):hit.attackTotal;
   if(!integer(secondAC,1,99)||!integer(attackTotal,-20,99))throw Error("Indica la CA e il totale dello stesso tiro per colpire.");
   strikes=hit.naturalRoll===20||attackTotal>=Number(secondAC);
  }else{
   if(!["hit","miss"].includes(secondOutcome))throw Error("Registra l’esito dello stesso tiro sul secondo bersaglio comunicato dal Master.");
   strikes=secondOutcome==="hit";
  }
  swept={target:name,damage:strikes?rolledDamage:0,hit:strikes,type:hit.weaponDamageType??""};
 }
 const row={id,name:maneuver.name,dice:dice.map(Number),damage,die:info.die,...(swept?{secondary:swept,outcome:swept.target+": "+(swept.hit?swept.damage+" danni "+swept.type:"non colpito")}:{}),...(dc!==null?{dc,save,saveAbility:maneuver.save}:{}),...(stunnedSave?{monkStunnedSave:stunnedSave}:{}),...(outcome?{outcome}:{}),...(maneuver.size&&!canAffect?{outcome:"Taglia troppo grande per l’effetto, danni aggiuntivi applicati"}:{})};
 return {...adjustClassPool(a,info.feature,1),turno_gioco:{...turnState(a),attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,maneuver:row}:r)}};
}
export function rallyAvailable(a,catalog,refs=[]){
 const info=battleMasterInfo(a,catalog,refs);
 return Boolean(info&&info.known.includes("rally")&&info.pool.available>0&&!classIncapacitated(a)&&!actionBlock(a,"bonus"));
}
export function battleRally(a,catalog,{die,ally}={},refs=[],dynamic){
 const info=battleMasterInfo(a,catalog,refs),name=String(ally??"").trim(),cha=score(a,"car",dynamic);
 if(!rallyAvailable(a,catalog,refs)||!info||!name||name.length>100||cha===null||!integer(die,1,info.die))throw Error("Incoraggiamento richiede un dado disponibile, un’azione bonus e un alleato che possa vederti o sentirti.");
 const action=consumeTurnAction(a,"bonus");
 return {...adjustClassPool(a,info.feature,1),turno_gioco:{...action.turno_gioco,battleRally:{ally:name,temporaryHP:Math.max(0,Number(die)+cha)}}};
}

export function battleManeuverAvailable(a,catalog,id,refs=[]){
 const info=battleMasterInfo(a,catalog,refs);
 return Boolean(info&&info.choices.some(r=>r.id===id)&&info.known.includes(id)&&info.pool.available>0&&!classIncapacitated(a));
}
export function battleParry(a,catalog,die,refs=[],dynamic){
 const info=battleMasterInfo(a,catalog,refs),dex=score(a,"des",dynamic);
 if(!battleManeuverAvailable(a,catalog,"parry",refs)||actionBlock(a,"reaction")||dex===null||!info||!integer(die,1,info.die))throw Error("Parata richiede una reazione, un dado di superiorità valido e Destrezza.");
 return {reduction:Math.max(0,Number(die)+dex),patch:adjustClassPool(a,info.feature,1)};
}
export function battleFeintAvailable(a,catalog,refs=[]){return battleManeuverAvailable(a,catalog,"feint",refs)&&!actionBlock(a,"bonus");}
export function battleFeint(a,catalog,{target,distance}={},refs=[]){
 const info=battleMasterInfo(a,catalog,refs),name=String(target??"").trim();
 if(!info||!battleFeintAvailable(a,catalog,refs)||!name||name.length>100||name==="__other"||distance===null||distance===undefined||String(distance).trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>1.5)throw Error("Finta richiede un dado, un’azione bonus e una creatura entro 1,5 m.");
 const action=consumeTurnAction(a,"bonus");
 return {...adjustClassPool(a,info.feature,1),turno_gioco:{...action.turno_gioco,battleFeint:{target:name,die:info.die,used:false}}};
}
export function pendingBattleFeint(a,{channel,reactionOutside}={}){
 const row=turnState(a).battleFeint;
 return row&&!row.used&&(channel!=="reaction"||reactionOutside===false)?row:null;
}
export function battleFeintMatches(a,input){const pending=pendingBattleFeint(a,input);return Boolean(pending&&input.battleTarget&&input.battleTarget!=="__other"&&norm(input.battleTarget)===norm(pending.target));}
export function battleAttackEffect(a,catalog,{id,dice,channel,reactionTrigger,reactionOutside,mode,outcome,natural,battleTarget,bonusFeature,targetCreature}={},refs=[]){
 const feint=battleFeintMatches(a,{channel,reactionOutside,battleTarget});
 const forced=channel==="reaction"&&["riposte","brace"].includes(reactionTrigger)?reactionTrigger:channel==="bonus"&&bonusFeature==="quick-toss"?"quick-toss":"";
 if(feint&&(id&&id!=="feint"||forced))throw Error("La Finta è già la manovra di questo attacco.");
 const chosen=feint?"feint":forced||id;
 if(!chosen)return null;
 if(targetCreature===false&&["precision","feint","riposte","brace"].includes(chosen))throw Error("La manovra richiede una creatura, non un oggetto.");
 if(!["precision","riposte","lunging","feint","quick-toss","brace"].includes(chosen)||id&&id!==chosen||chosen==="feint"&&!feint||chosen!=="feint"&&!battleManeuverAvailable(a,catalog,chosen,refs))throw Error("Manovra non disponibile o non conosciuta.");
 const info=battleMasterInfo(a,catalog,refs);
 if(!info||!info.known.includes(chosen))throw Error("Manovra non verificata.");
 if(chosen==="lunging"&&(mode!=="melee"||channel==="reaction"&&reactionOutside!==false))throw Error("Affondo è utilizzabile solo per un attacco in mischia durante il tuo turno.");
 if(chosen==="riposte"&&(channel!=="reaction"||reactionTrigger!=="riposte"||mode!=="melee"))throw Error("Replica richiede un attacco in mischia mancato contro di te e la tua reazione.");
 if(chosen==="quick-toss"&&(channel!=="bonus"||bonusFeature!=="quick-toss"||mode!=="ranged"))throw Error("Lancio Rapido richiede un attacco da lancio come azione bonus.");
 if(chosen==="brace"&&(channel!=="reaction"||reactionTrigger!=="brace"||mode!=="melee"))throw Error("Preparazione richiede la reazione all’ingresso di una creatura nella portata dell’arma da mischia impugnata.");
 if(chosen==="precision"&&!integer(natural,1,20))throw Error("Indica il risultato naturale del d20 per Attacco Preciso.");
 const die=chosen==="feint"?pendingBattleFeint(a,{channel,reactionOutside}).die:info.die;
 const count=chosen==="precision"?1:outcome==="miss"?0:outcome==="critical"?2:1,amount=sumDice(dice??[],count,die);
 return {row:{id:chosen,name:byId(chosen).name,die,dice:(dice??[]).map(Number),damage:chosen==="precision"?0:amount,attackBonus:chosen==="precision"?amount:0,...(chosen==="lunging"?{reachBonus:1.5}:{})},feature:chosen==="feint"?null:info.feature};
}

export function battleCommanderEffect(a,catalog,{ally,outcome,dice}={},refs=[]){
 const info=battleMasterInfo(a,catalog,refs),name=String(ally??"").trim();
 if(!info||!battleManeuverAvailable(a,catalog,"command",refs)||actionBlock(a,"bonus")||!name||name.length>100||!["miss","hit","critical","declined"].includes(outcome))throw Error("Colpo del Comandante richiede una manovra conosciuta, un’azione bonus, un dado e un alleato che possa vederti o sentirti.");
 const count=outcome==="critical"?2:outcome==="hit"?1:0,damage=sumDice(dice??[],count,info.die);
 return {feature:info.feature,row:{id:"command",name:byId("command").name,die:info.die,dice:(dice??[]).map(Number),damage:0,ally:name,allyOutcome:outcome,allyDamage:damage,outcome:name+": "+(outcome==="declined"?"non usa la reazione":outcome==="miss"?"attacco mancato":damage+" danni aggiuntivi")}};
}


// Movement itself consumes neither the action nor the bonus action. The
// temporary AC applies only while that movement actually continues.
export function battleFootworkAvailable(a,catalog,refs=[]){
 return battleManeuverAvailable(a,catalog,"evasive",refs)&&!turnState(a).battleFootwork;
}
export function battleFootworkBonus(a,refs=[]){
 if(!battleMasterContext(a,refs)&&!martialTalent(a,"martial-adept")&&!hasFightingStyle(a,"superior-technique",refs)||classIncapacitated(a))return 0;
 try{return turnState(a).battleFootwork?.bonus??0;}catch{return 0;}
}
export function startBattleFootwork(a,catalog,die,refs=[]){
 const info=battleMasterInfo(a,catalog,refs);
 if(!info||!battleFootworkAvailable(a,catalog,refs)||!integer(die,1,info.die))throw Error("Scarto Elusivo richiede una manovra conosciuta e un dado di superiorità valido all’inizio del movimento.");
 return {...adjustClassPool(a,info.feature,1),turno_gioco:{...turnState(a),battleFootwork:{bonus:Number(die),die:info.die}}};
}
export function endBattleFootwork(a){
 const {battleFootwork,...turn}=turnState(a);
 if(!battleFootwork)throw Error("Nessun movimento con Scarto Elusivo in corso.");
 return {turno_gioco:turn};
}

// Tool choices are gated by the verified owner catalog, not by player
// confirmation of the prerequisite. The character chooses the actual tool.
export function studentToolOptions(a,catalog,refs=[]){
 if(!battleMasterInfo(a,catalog,refs)?.isBattleMaster||classState(a).items["battle-student-tool"]?.length)return [];
 return (catalog.tools??[]).filter(r=>r.kind==="artisan"&&r.source?.edition==="2014"&&!knownToolKeys(a,refs).includes(r.key??norm(r.name)));
}
export function learnStudentTool(a,catalog,id,refs=[]){
 const tool=studentToolOptions(a,catalog,refs).find(r=>r.id===id);
 if(!tool)throw Error("Scegli uno strumento da artigiano verificato non ancora posseduto.");
 const s=classState(a),list=Array.isArray(a.strumenti)?a.strumenti.map(v=>typeof v==="string"?v:v?.nome??v?.name).filter(Boolean):typeof a.strumenti==="string"?a.strumenti.split(/[,;\n]/).map(v=>v.trim()).filter(Boolean):[];
 return {strumenti:[...list,tool.name].join(", "),privilegi_classe_gioco:{...s,items:{...s.items,"battle-student-tool":[tool.name]}}};
}
export function battleCombatActive(a){return classState(a).items["battle-combat"]?.[0]==="active";}
export function beginBattleInitiative(a,catalog,refs=[]){
 const info=battleMasterInfo(a,catalog,refs);
 if(!info?.isBattleMaster||battleCombatActive(a))return {};
 const s=classState(a);
 return {...(info.context.level>=15&&(info.classPool?.available??0)+(info.featPool?.available??0)+(info.techniquePool?.available??0)===0?adjustClassPool(a,info.classFeature,-1):{}),privilegi_classe_gioco:{...s,items:{...s.items,"battle-combat":["active"]}}};
}
export function endBattleCombat(a){
 if(!battleCombatActive(a))return {};
 const s=classState(a),items={...s.items};delete items["battle-combat"];
 const turn={...turnState(a)};delete turn.surprised;
 return {privilegi_classe_gioco:{...s,items},...resetAngelBattle(a),...resetThiefReflex(a),...(turnState(a).surprised?{turno_gioco:turn}:{})};
}

export const BATTLE_ENEMY_TRAITS=[["for","Forza"],["des","Destrezza"],["cos","Costituzione"],["ac","Classe Armatura"],["hp","PF attuali"],["level","Livelli totali"],["fighter","Livelli da guerriero"]];
export function inspectBattleEnemy(a,catalog,{target,seconds,first,second,firstResult,secondResult,outsideCombat}={},refs=[]){
 const info=battleMasterInfo(a,catalog,refs),name=String(target??"").trim(),valid=new Set(BATTLE_ENEMY_TRAITS.map(r=>r[0])),results=["higher","equal","lower"];
 if(!info?.isBattleMaster||info.context.level<7||classIncapacitated(a)||battleCombatActive(a)||outsideCombat!==true||!name||name.length>100||!integer(seconds,60,86400)||!valid.has(first)||!valid.has(second)||first===second||!results.includes(firstResult)||!results.includes(secondResult))throw Error("Conosci il tuo Nemico richiede un minuto di osservazione o interazione fuori combattimento e due caratteristiche distinte riferite dal Master.");
 const s=classState(a);
 return {privilegi_classe_gioco:{...s,items:{...s.items,"battle-enemy":[name,first+":"+firstResult,second+":"+secondResult]}}};
}

export function battleCheckOptions(a,kind,skill,catalog,refs=[]){
 const info=battleMasterInfo(a,catalog,refs),key=norm(skill??"");
 if(!info||!info.pool.available||classIncapacitated(a))return [];
 const permitted=[
  ["ambush",kind==="initiative"||kind==="skill"&&key==="furtivita"],
  ["commanding-presence",kind==="skill"&&["intimidire","intimidazione","intrattenere","intrattenimento","persuasione"].includes(key)],
  ["tactical-assessment",kind==="skill"&&["indagare","investigazione","storia","intuizione"].includes(key)]
 ];
 return permitted.filter(([id,ok])=>ok&&info.known.includes(id)&&info.choices.some(r=>r.id===id)).map(([id])=>({id:"maneuver-"+id,label:byId(id).name,resourceId:info.feature.id,die:info.die,needsFailure:false}));
}

export function battleSwitchBonus(a,refs=[]){
 if(!battleMasterContext(a,refs)&&!martialTalent(a,"martial-adept")&&!hasFightingStyle(a,"superior-technique",refs))return 0;
 return Math.max(0,...(turnState(a).battleSwitch??[]).filter(r=>r.recipient==="self").map(r=>r.bonus));
}
export function battleSwitch(a,catalog,{ally,distance,remaining,status,recipient,die}={},refs=[],dynamic){
 const info=battleMasterInfo(a,catalog,refs),name=String(ally??"").trim(),meters=v=>v!==undefined&&v!==null&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0;
 const ledger=walkingStatus(a,refs,dynamic,catalog),declared=remaining!==undefined&&remaining!==null&&String(remaining).trim()!=="",available=declared?Number(remaining):ledger.remaining;
 if(!info||!battleManeuverAvailable(a,catalog,"switch",refs)||compulsionSelfPending(a)||!name||name.length>100||!meters(distance)||Number(distance)>1.5||!meters(available)||available<1.5||available>1000||ledger.remaining!==null&&available>ledger.remaining||status!=="willing"||!["self","ally"].includes(recipient)||!integer(die,1,info.die))throw Error("Scambio richiede una creatura consenziente, non incapacitata, entro 1,5 m, almeno 1,5 m di movimento residuo e un dado di superiorità valido.");
 const turn=turnState(a),cost=Math.round(((ledger.remaining===null?0:ledger.remaining-available)+1.5)*100)/100,entry={ally:name,recipient,bonus:Number(die),die:info.die,remaining:available-1.5,cost};
 return {...endOneShadows(a),...endRangerCamouflage(a),...adjustClassPool(a,info.feature,1),turno_gioco:{...turn,battleSwitch:[...(turn.battleSwitch??[]),entry].slice(-30)}};
}

const sizeKey=v=>({minuscola:"tiny",piccola:"small",media:"medium",grande:"large",mastodontica:"gargantuan",enorme:"huge"})[norm(v??"")]??norm(v??"");
export function battleGrappleOption(a,catalog,refs=[]){
 if(!battleManeuverAvailable(a,catalog,"grapple-strike",refs)||actionBlock(a,"bonus"))return null;
 const entries=attackLedger(a),row=entries.at(-1);
 return row&&row.mode==="melee"&&row.outcome!=="miss"&&row.targetCreature!==false&&!row.maneuver&&!(row.channel==="reaction"&&row.reactionOutside)?{...row,index:entries.length-1}:null;
}
export function battleGrapple(a,catalog,{index,target,distance,ownSize,targetSize,freeHand,roll,second="",externalMode="normal",die,targetTotal}={},refs=[],dynamic){
 const info=battleMasterInfo(a,catalog,refs),hit=battleGrappleOption(a,catalog,refs),name=String(target??"").trim(),own=sizeKey(giantSize(a,refs)??(a.taglia||ownSize)),other=sizeKey(targetSize),equipment=equipmentState(a),grapples=grappleState(a);
 if(!info||!hit||index===undefined||index===null||String(index).trim()===""||Number(index)!==hit.index||!name||name.length>100||hit.grappleFeatTarget&&norm(hit.grappleFeatTarget)!==norm(name)||grapples.targets.some(r=>norm(r.name)===norm(name))||!sizes.includes(own)||!sizes.includes(other)||sizes.indexOf(other)>sizes.indexOf(own)+1||freeHand!==true||equipment.main&&equipment.off||distance===undefined||distance===null||String(distance).trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>1.5+giantReach(a,refs)||!integer(die,1,info.die)||!integer(targetTotal,-30,99))throw Error("Colpo Afferrante richiede il colpo in mischia appena riuscito nel tuo turno, una mano libera, la stessa creatura appena colpita entro la tua portata, non già afferrata e non oltre una taglia più grande, e una prova contrapposta valida.");
 const check=resolveCheck(a,{kind:"skill",skill:"Atletica",roll,second,externalMode},refs,dynamic,catalog),normal=check.total-(check.parts.find(r=>r.label==="Potenza Indomabile")?.value??0);
 const total=Math.max(check.total,normal+Number(die)),success=total>Number(targetTotal);
 const targets=grapples.targets.slice();if(success)targets.push({name,pinned:false});if(targets.length>10)throw Error("Troppe prese attive.");
 const checked={...a,...check.patch},patch=consumeTurnAction(checked,"bonus"),maneuver={id:"grapple-strike",name:"Colpo Afferrante",die:info.die,dice:[Number(die)],damage:0,grapple:{target:name,total,targetTotal:Number(targetTotal),success},outcome:name+": "+(success?"Afferrato":"Non afferrato")+" ("+total+" contro "+Number(targetTotal)+")"};
 return {...check.patch,...adjustClassPool({...checked,...patch},info.feature,1),prese_gioco:{...grapples,targets,last:{target:name,total,targetTotal:Number(targetTotal),success}},turno_gioco:{...patch.turno_gioco,attacks:attackLedger(a).map((row,i)=>i===hit.index?{...row,maneuver}:row)}};
}
