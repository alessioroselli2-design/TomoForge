import {grappleTalent} from "./grappleMountFeats";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated,classSpellcasting} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {reserveCompanionAttack} from "./combatActions";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {normalizeRuleName as norm} from "./transformationState";
import {availableSpellSlots} from "./characterLivingCards";
import {skillAbilities} from "./proficiencyRules";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const ctx=(a,subs,refs)=>gameClassContexts(a,refs).find(c=>c.id==="ranger"&&c.edition==="2014"&&c.level>=3&&subs.includes(c.sub))??null;
export const beastMaster=(a,refs=[])=>ctx(a,["signore delle bestie","beast master"],refs);
export const drakewarden=(a,refs=[])=>ctx(a,["guardiano dei draghi","drakewarden"],refs);
export const rangerCompanionContext=(a,refs=[])=>beastMaster(a,refs)||drakewarden(a,refs);
const elements=["acido","freddo","fulmine","fuoco","veleno"];
const allDamage=["contundente","perforante","tagliente","acido","freddo","fulmine","fuoco","forza","necrotico","veleno","psichico","radioso","tuono"];
const modes=["classic","land","sea","sky","drake"],cmdKinds=["attack","multiattack","help","dash","disengage","dodge","hide","other"];
const stats=["for","des","cos","int","sag","car"];
const sizes=["tiny","small","medium","large"];
const empty=()=>({version:1,choice:"",language:"",sequence:0,companion:null,longRestReady:false,shortRestReady:false,last:null});
const activeActor=a=>!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a);
const statePatch=s=>({ranger_compagno_gioco:s});
const pb=a=>{const n=int(a.livello,1,20);return n===null?null:2+Math.floor((n-1)/4);};
const wis=a=>{const n=int(a.sag,1,30);return n===null?null:Math.floor((n-10)/2);};
const m=s=>Math.floor((s-10)/2);
const currentRound=a=>turnState(a).round;
export function rangerCompanionState(a){
 const s=a.ranger_compagno_gioco;if(s==null)return empty();
 if(s.version!==1||!["",...modes].includes(s.choice)||typeof s.language!=="string"||s.language.length>100||typeof s.longRestReady!=="boolean"||typeof s.shortRestReady!=="boolean"||int(s.sequence,0,999999)===null)throw Error("Registro Compagno del Ranger non riconosciuto.");
 const r=s.companion;
 if(r&&(!modes.includes(r.mode)||r.mode!==s.choice||int(r.instance,1,s.sequence)===null||!text(r.name)||!text(r.position)||r.mode==="classic"&&(!text(r.id)||int(r.hitDiceTotal,1,100)===null)||r.mode==="drake"&&!elements.includes(r.element)||int(r.hp,0,9999)===null||int(r.maxAt,1,9999)===null||r.hp>r.maxAt||int(r.diceUsed,0,100)===null||int(r.deadRounds,0,601)===null||int(r.revive,0,10)===null||r.revive&&r.hp>0||int(r.moveRound??0,0,999999)===null||!dist(r.moved??0,1200)||int(r.commandRound,0,999999)===null||int(r.reactionRound,0,999999)===null||int(r.attacks,0,20)===null||!["",...cmdKinds].includes(r.command)||typeof r.mounted!=="boolean"||r.grapple!==null&&(!text(r.grapple.target)||int(r.grapple.dc,1,35)===null)||!Array.isArray(r.grapples??[])||(r.grapples??[]).length>2||(r.grapples??[]).some(g=>!text(g.target)||int(g.dc,1,35)===null)||r.bonusReady&&(!text(r.bonusReady.target)||!text(r.bonusReady.id)||int(r.bonusReady.round,1,999999)===null)||r.attached&&(!text(r.attached.target)||int(r.attached.total,0,100)===null||int(r.attached.lastRound,0,999999)===null)))throw Error("Compagno del Ranger salvato non riconosciuto.");
 return s;
}
export function eligibleBeastCompanions(catalog){
 if(catalog?.edition!=="2014")return [];
 return (catalog.beastCompanions??[]).filter(r=>r?.source?.edition==="2014"&&text(r.id)&&text(r.name)&&["tiny","small","medium"].includes(r.size)&&Number.isFinite(r.cr)&&r.cr>=0&&r.cr<=.25&&int(r.hp,1,9999)!==null&&int(r.ac,1,99)!==null&&int(r.hitDice,1,100)!==null&&[4,6,8,10,12,20].includes(r.die)&&stats.every(k=>int(r.scores?.[k],1,30)!==null)&&typeof r.speed==="string"&&Array.isArray(r.attackProfiles?.attacks));
}
const natural=(id,name,sides,fixed,damageType,attackBonus)=>({id,name,mode:"melee",range:1.5,longRange:null,count:1,sides,fixed,damageType,attackBonus,weapon:true});
export function companionProfile(a,catalog,refs=[]){
 const c=rangerCompanionContext(a,refs),s=rangerCompanionState(a),r=s.companion,p=pb(a),w=wis(a);
 if(!c||!r||p===null||c===null||r.mode==="drake"&&!drakewarden(a,refs)||r.mode!=="drake"&&!beastMaster(a,refs))return null;
 const l=c.level,attack=w===null?null:p+w,dc=w===null?null:8+p+w;
 let profile;
 if(r.mode==="classic"){
  const b=eligibleBeastCompanions(catalog).find(x=>x.id===r.id);if(!b)return null;
  profile={size:b.size,maxHP:Math.max(b.hp,4*l),ac:b.ac+p,hitDice:b.hitDice,die:b.die,scores:b.scores,speed:b.speed,flight:b.flight,swim:b.swim,source:b.source,
   attackProfiles:b.attackProfiles.attacks.map(x=>({...x,attackBonus:x.attackBonus+p,fixed:x.fixed+p})),multiattack:b.attackProfiles.multiattack??null,
   skills:b.skills,saves:b.saves,combatTraits:b.combatTraits??{},flyby:b.combatTraits?.flyby===true,amphibious:b.combatTraits?.amphibious===true,magical:l>=7};
 }else if(r.mode==="drake"){
  profile={size:l>=15?"large":l>=7?"medium":"small",maxHP:5+5*l,ac:14+p,hitDice:l,die:10,
   scores:{for:16,des:12,cos:15,int:8,sag:14,car:8},speed:"12 m"+(l>=7&&(!r.mounted||l>=15)?", volare 12 m":""),flight:l>=7&&(!r.mounted||l>=15),swim:false,
   source:{title:"Il Tesoro dei Draghi di Fizban",page:16,edition:"2014"},attackProfiles:[natural("bite","Morso",6,p,"perforante",3+p)],extraDice:l>=15?2:l>=7?1:0,element:r.element,immunity:[r.element],multiattack:null,saves:{des:1+p,sag:2+p}};
 }else{
  const sky=r.mode==="sky",sea=r.mode==="sea";
  profile={size:sky?"small":"medium",maxHP:sky?4+4*l:5+5*l,ac:13+p,hitDice:l,die:sky?6:8,
   scores:sky?{for:6,des:16,cos:13,int:8,sag:14,car:11}:{for:14,des:14,cos:15,int:8,sag:14,car:11},
   speed:sky?"3 m, volare 18 m":sea?"1,5 m, nuotare 18 m":"12 m, scalare 12 m",flight:sky,swim:sea,flyby:sky,amphibious:sea,
   source:{title:"Calderone Omnicomprensivo di Tasha",page:sky?69:70,edition:"2014"},attackProfiles:[natural(r.mode,sky?"Sbrandellare":sea?"Colpo Afferrante":"Dilaniare",sky?4:sea?6:8,(sky?3:2)+p,sea?"contundente":"tagliente",attack)],
   dc,charge:r.mode==="land",grappling:sea,multiattack:null,magical:l>=7};
 }
 // Preserve damage across level changes rather than silently heal; full HP
 // grows together with maximum HP. A dead creature remains dead.
 const hp=r.hp===0?0:Math.max(1,Math.min(profile.maxHP,profile.maxHP-(r.maxAt-r.hp)));
 return {...profile,level:l,pb:p,dc,mode:r.mode,state:s,companion:{...r,hp,maxAt:profile.maxHP,diceUsed:Math.min(r.diceUsed,profile.hitDice)},alive:hp>0&&!r.revive,attackLimit:r.mode==="drake"?1:l>=11?2:1,round:currentRound(a)};
}
const newCompanion=(mode,name,position,maxHP,extra={})=>({mode,name:name.trim(),position:position.trim(),hp:maxHP,maxAt:maxHP,diceUsed:0,deadRounds:0,revive:0,commandRound:0,reactionRound:0,moveRound:0,moved:0,command:"",attacks:0,mounted:false,grapple:null,grapples:[],bonusReady:null,attached:null,relentlessUsed:false,...extra});
export function selectBeastMode(a,mode,refs=[]){
 const s=rangerCompanionState(a);
 if(!beastMaster(a,refs)||!["classic","land","sea","sky"].includes(mode)||s.choice||s.companion)throw Error("Scegli Compagno del Ranger o il Compagno Primordiale opzionale una sola volta.");
 return statePatch({...s,choice:mode});
}
export function bindClassicBeast(a,{id,name,position,nonHostile,bondedHours}={},catalog,refs=[]){
 const c=beastMaster(a,refs),s=rangerCompanionState(a),b=eligibleBeastCompanions(catalog).find(r=>r.id===id);
 if(!c||!b||!activeActor(a)||s.choice!=="classic"||s.companion?.hp>0||nonHostile!==true||s.companion&&!dist(bondedHours,10000)||s.companion&&Number(bondedHours)<8||!text(name)||!text(position))throw Error("Compagno del Ranger: bestia non ostile verificata Media o inferiore, GS ≤ 1/4; dopo la morte servono 8 ore di legame.");
 const hp=Math.max(b.hp,4*c.level);
 return statePatch({...s,sequence:s.sequence+1,companion:newCompanion("classic",name,position,hp,{id:b.id,hitDiceTotal:b.hitDice,instance:s.sequence+1}),last:{kind:"bound",name:b.name}});
}
export function summonPrimalBeast(a,{mode,name,position,distance,free}={},refs=[]){
 const c=beastMaster(a,refs),s=rangerCompanionState(a);
 if(!c||!activeActor(a)||!["land","sea","sky"].includes(s.choice)||!["land","sea","sky"].includes(mode)||s.companion&&!s.longRestReady||!s.companion&&!s.longRestReady&&(s.sequence>0||mode!==s.choice)||!text(name)||!text(position)||!dist(distance,1.5)||free!==true)throw Error("Compagno Primordiale: evocazione iniziale o al termine del riposo lungo, spazio libero entro 1,5 m.");
 const hp=mode==="sky"?4+4*c.level:5+5*c.level;
 return statePatch({...s,choice:mode,longRestReady:false,sequence:s.sequence+1,companion:newCompanion(mode,name,position,hp,{instance:s.sequence+1}),last:{kind:"primalSummon",mode}});
}
const feature=(a,id,refs)=>classFeatures(a,refs).find(r=>r.id===id);
export function companionPool(a,id,refs=[]){const f=feature(a,id,refs);return f?featurePool(a,f):null;}
function spendPrivilege(a,id,slot,minimum,refs){
 const f=feature(a,id,refs);if(!f)throw Error("Privilegio non disponibile.");
 const pool=featurePool(a,f);
 if(slot==null||slot===""||slot==="free"){if(!pool.available)throw Error("Utilizzo gratuito esaurito: scegli uno slot valido.");return adjustClassPool(a,f,1);}
 const index=int(slot,0,100),row=availableSpellSlots(a,minimum).find(x=>x.index===index);
 if(!row)throw Error("Slot incantesimo di livello sufficiente non disponibile.");
 return {slot_incantesimi:a.slot_incantesimi.map((s,i)=>i===index?{...s,usati:row.used+1}:s)};
}
export function summonDrake(a,{name,position,distance,free,element,slot}={},refs=[]){
 const c=drakewarden(a,refs),s=rangerCompanionState(a);
 if(!c||!activeActor(a)||actionBlock(a,"action")||s.choice&&s.choice!=="drake"||!text(name)||!text(position)||!dist(distance,9)||free!==true||!elements.includes(element))throw Error("Compagno Drago: azione, spazio libero entro 9 m ed Essenza Draconica.");
 const hp=5+5*c.level,spent=spendPrivilege(a,"drake-summon",slot,1,refs);
 return {...consumeTurnAction(a,"action"),...spent,...statePatch({...s,choice:"drake",sequence:s.sequence+1,companion:newCompanion("drake",name,position,hp,{element,instance:s.sequence+1}),last:{kind:"drakeSummon",element}})};
}
export function chooseDrakeLanguage(a,language,refs=[]){
 const s=rangerCompanionState(a);if(!drakewarden(a,refs)||s.language||!text(language))throw Error("Dono Draconico: scegli una lingua.");
 return statePatch({...s,language:language.trim()});
}
export const drakeLanguage=(a,refs=[])=>drakewarden(a,refs)?rangerCompanionState(a).language:"";
export const drakeResistance=(a,refs=[])=>{
 const c=drakewarden(a,refs),r=rangerCompanionState(a).companion;
 return c?.level>=7&&r?.mode==="drake"&&r.hp>0&&a.tiri_salvezza_morte?.status!=="dead"?r.element:null;
};
function actual(a,catalog,refs){const p=companionProfile(a,catalog,refs);if(!p?.alive)throw Error("Compagno non presente, morto o in attesa di resurrezione.");return p;}
const companionTurn=(p)=>p.companion.commandRound===p.round?p.companion:{...p.companion,commandRound:p.round,command:"",attacks:0};
export function commandCompanion(a,{command,method,ownerAbsent=false}={},catalog,refs=[]){
 const p=actual(a,catalog,refs),r=companionTurn(p),c=rangerCompanionContext(a,refs),independent=classIncapacitated(a);
 if(!cmdKinds.includes(command)||r.command||command==="multiattack"&&(p.mode!=="classic"||p.level<11||!p.multiattack)||!["action","bonus","attack","independent","default"].includes(method))throw Error("Compagno: un’azione nel proprio turno, comando e metodo validi.");
 let spent={};const attack=["attack","multiattack"].includes(command);
 // PHB 2014 errata v2.0.2 (2020), p.93: updated Dodge and magical attacks.
 // https://media.wizards.com/2018/dnd/downloads/PH-Errata.pdf
 if(method==="default"){if(command!=="dodge")throw Error("Senza comando il compagno può solo Schivare.");}
 else if(method==="independent"){if(!independent&&!(p.mode==="classic"&&ownerAbsent===true))throw Error("Il compagno agisce autonomamente soltanto se sei incapacitato o, per la bestia classica, assente.");}
 else{
  if(!activeActor(a))throw Error("Il ranger non può impartire il comando.");
  if(method==="attack"){
   if(!attack||p.mode==="drake")throw Error("Soltanto il compagno bestia può ricevere un attacco ceduto.");
   spent=reserveCompanionAttack(a,c,catalog,p.mode==="classic");
  }else if(method==="bonus"){
   if(p.mode==="classic"&&(p.level<7||attack||!["help","dash","disengage"].includes(command)))throw Error("Addestramento Straordinario: azione bonus dal 7° livello solo per Aiuto, Scatto o Disimpegno; Schivata è predefinita.");
   spent=consumeTurnAction(a,"bonus");
  }else{
   if(p.mode!=="classic"||!["help","dash","disengage","attack","multiattack"].includes(command))throw Error("Questo compagno richiede un’azione bonus, non l’azione.");
   spent=consumeTurnAction(a,"action");
  }
 }
 return {...spent,...statePatch({...p.state,companion:{...r,command},last:{kind:"command",command,method}})};
}
function die(values,count,size){
 if(!Array.isArray(values)||values.length!==count||values.some(v=>int(v,1,size)===null))throw Error("Registra "+count+"d"+size+" effettivi.");
 return values.reduce((n,x)=>n+Number(x),0);
}
function d20(v,modifier){
 const mode=v.mode||"normal",one=int(v.d1,1,20),two=int(v.d2,1,20),bonus=String(v.modifier??"").trim()===""?0:int(v.modifier,-30,30);
 if(!["normal","advantage","disadvantage"].includes(mode)||one===null||mode!=="normal"&&two===null||bonus===null||modifier===null)throw Error("Registra il d20 effettivo e gli eventuali modificatori.");
 const natural=mode==="advantage"?Math.max(one,two):mode==="disadvantage"?Math.min(one,two):one;
 return {natural,total:natural+modifier+bonus,mode};
}
function save(v,dc){
 if(dc==null||!v||String(v.modifier??"").trim()==="")throw Error("Inserisci il modificatore del tiro salvezza effettivo.");
 const x=d20(v,0);return {...x,dc,success:x.total>=dc};
}
export function companionAttack(a,v={},catalog,refs=[]){
 const p=actual(a,catalog,refs),r=companionTurn(p),reaction=v.reaction===true,bonusAttack=v.bonusAttack===true,limit=r.command==="multiattack"?p.multiattack?.length??0:p.attackLimit;
 if(r.attached||reaction&&bonusAttack||bonusAttack&&(!r.bonusReady||r.bonusReady.round!==p.round||norm(r.bonusReady.target)!==norm(v.target)||r.bonusReady.id!==v.attackId)||(!bonusAttack&&(reaction?r.reactionRound===p.round||v.leftReach!==true:!["attack","multiattack"].includes(r.command)||r.attacks>=limit)))throw Error(reaction?"Attacco di opportunità: reazione del compagno disponibile e bersaglio che lascia la portata.":"Prima impartisci un comando Attacco, con attacchi ancora disponibili.");
 const profile=p.attackProfiles.find(x=>x.id===v.attackId),ac=int(v.ac,1,99);
 if(!profile||profile.attackBonus==null||!text(v.target)||ac===null||!dist(v.distance,profile.longRange??profile.range)||reaction&&profile.mode!=="melee"||r.command==="multiattack"&&!reaction&&!bonusAttack&&p.multiattack?.[r.attacks]!==profile.id||p.grappling&&p.dc===null)throw Error("Scegli un attacco verificato, bersaglio raggiungibile, CA e azione coerente.");
 const advantage=Boolean(p.combatTraits?.packTactics&&v.allyWithin===true&&v.allyAble===true||p.combatTraits?.bloodFrenzy&&v.targetWounded===true&&v.creature!==false&&profile.mode==="melee"),long=profile.mode==="ranged"&&Number(v.distance)>profile.range,external=v.mode||"normal",hasAdv=advantage||external==="advantage",hasDis=long||external==="disadvantage",mode=hasAdv&&hasDis?"normal":hasAdv?"advantage":hasDis?"disadvantage":"normal";
 const roll=d20({...v,mode},profile.attackBonus),outcome=roll.natural===1?"miss":roll.natural===20?"critical":roll.total>=ac?"hit":"miss",crit=outcome==="critical"?2:1;
 let damage=0,extra=0,extraType=null,prone=false,chargedDistance=0,grapples=r.grapples??(r.grapple?[r.grapple]:[]),rider=null,bonusReady=r.bonusReady,attached=r.attached;
 const grip=p.grappling?{dc:p.dc,limit:1,restrained:false}:profile.grapple;
 if(grip&&grapples.length>=grip.limit&&!grapples.some(g=>norm(g.target)===norm(v.target)))throw Error("La bestia tiene già il numero massimo di creature con questo attacco.");
 if(outcome!=="miss"){
  damage=Math.max(0,die(v.rolls??[],profile.count*crit,profile.sides)+profile.fixed);
  if(profile.extraDamage){const e=profile.extraDamage;extra=die(v.extraRolls,e.count*crit,e.sides)+e.fixed;extraType=e.type;}
  if(p.mode==="drake"&&p.extraDice){extra=die(v.extraRolls,p.extraDice*crit,6);extraType=p.element;}
  const charge=p.charge?{distance:6,attackId:profile.id,dc:p.dc,sides:6,fixed:0,type:"tagliente"}:p.combatTraits?.charge;
  const walk=Number(String(p.speed).match(/^(\d+(?:[,.]\d+)?)/)?.[1]?.replace(",",".")??0);
  const pounce=p.combatTraits?.pounce;
  if(v.charge===true){
   if(!charge||charge.attackId!==profile.id||reaction||bonusAttack||!dist(v.straightDistance,walk)||Number(v.straightDistance)<charge.distance||r.moveRound===p.round&&r.moved<Number(v.straightDistance))throw Error("Carica: movimento in linea retta sufficiente prima del colpo dello stesso turno.");
   chargedDistance=Number(v.straightDistance);extra=die(v.extraRolls,crit,charge.sides)+charge.fixed;extraType=charge.type;
   if(v.creature!==false){rider=save(v.save,charge.dc);prone=!rider.success;}
  }
  if(v.pounce===true){
   if(!pounce||pounce.attackId!==profile.id||reaction||bonusAttack||!dist(v.straightDistance,walk)||Number(v.straightDistance)<pounce.distance||r.moveRound===p.round&&r.moved<Number(v.straightDistance)||v.creature===false)throw Error("Balzo: Artigli dopo 6 m in linea retta contro una creatura.");
   chargedDistance=Number(v.straightDistance);rider=save(v.save,pounce.dc);prone=!rider.success;
   if(prone&&!r.bonusReady)bonusReady={target:v.target.trim(),id:pounce.bonusId,round:p.round};
  }
  if(grip&&v.creature!==false&&!grapples.some(g=>norm(g.target)===norm(v.target)))grapples=[...grapples,{target:v.target.trim(),dc:grip.dc,restrained:grip.restrained===true}];
  if(profile.bloodDrain&&v.creature!==false)attached={target:v.target.trim(),total:0,lastRound:p.round};
  if(profile.rider&&v.creature!==false){
   const f=profile.rider,r=save(v.save,f.dc);
   if(f.kind==="prone")prone=!r.success;
   if(f.kind==="poison"){if(r.success&&f.success==="none")extra=0;else{const n=Math.max(0,die(v.riderRolls,f.count,f.sides)+f.fixed+(p.mode==="classic"?p.pb:0));extra=r.success?Math.floor(n/2):n;}extraType="veleno";}
   rider=r;
  }
 }
 const damageType=p.grappling&&v.damageType==="perforante"?"perforante":profile.damageType;
 const last={kind:"attack",target:v.target.trim(),attack:profile.name,...roll,ac,outcome,damage,damageType,extra,extraType,prone,grapple:grapples[0]??null,grapples,rider,attached,magical:p.magical===true,manualRider:profile.manualRider===true};
 const next={...r,...(chargedDistance&&r.moveRound!==p.round?{moveRound:p.round,moved:chargedDistance}:{}),grapple:grapples[0]??null,grapples,attached,bonusReady:bonusAttack?null:bonusReady,...(reaction?{reactionRound:p.round}:bonusAttack?{}:{attacks:r.attacks+1})};
 return statePatch({...p.state,companion:next,last});
}
export function moveCompanion(a,{position,distance,mode="walk"}={},catalog,refs=[]){
 const p=actual(a,catalog,refs),r=companionTurn(p),word={walk:"",fly:"volare",swim:"nuotare",climb:"scalare",burrow:"scavare"}[mode];
 if(word===undefined||r.attached)throw Error("Tipo di movimento non riconosciuto o compagno avvinghiato.");
 const pattern=word?new RegExp(word+"\\s+(\\d+(?:[,.]\\d+)?)"): /^(\d+(?:[,.]\d+)?)/;
 const raw=String(p.speed).match(pattern)?.[1],speed=Number(raw?.replace(",","." )??0),max=speed*(r.command==="dash"?2:1),moved=r.moveRound===p.round?r.moved??0:0;
 if(!text(position)||!dist(distance,max)||moved+Number(distance)>max||mode==="fly"&&!p.flight||!speed)throw Error("Movimento del compagno oltre la velocità disponibile nel turno.");
 return statePatch({...p.state,companion:{...r,position:position.trim(),moveRound:p.round,moved:moved+Number(distance)},last:{kind:"move",distance:Number(distance),mode}});
}
export function releaseCompanionGrapple(a,{target,escaped,d20:roll,modifier,ability}={},catalog,refs=[]){
 const p=actual(a,catalog,refs),r=p.companion,grapples=r.grapples??(r.grapple?[r.grapple]:[]),g=grapples.find(x=>norm(x.target)===norm(target));
 if(!g)throw Error("Nessuna presa su questa creatura.");
 let result=null;if(escaped===true){if(!["for","des"].includes(ability)||String(modifier??"").trim()==="")throw Error("Prova di Atletica o Acrobazia per sfuggire.");result=d20({d1:roll,modifier},0);if(result.total<g.dc)return statePatch({...p.state,last:{kind:"escape",target,success:false,total:result.total,dc:g.dc}});}
 const next=grapples.filter(x=>x!==g);
 return statePatch({...p.state,companion:{...r,grapples:next,grapple:next[0]??null},last:{kind:"release",target,success:true,...(result?{total:result.total,dc:g.dc}:{})}});
}
function listedBonus(raw,keys){
 const wanted=new Set(keys.map(norm)),entries=typeof raw==="string"?raw.split(/[,;\n]/).flatMap(x=>{const a=x.trim().match(/^(.+?)\s+([+-]\s*\d+)$/);return a?[[a[1],a[2]]]:[]}):Array.isArray(raw)?raw.flatMap(x=>typeof x==="string"?x.split(/[,;\n]/).flatMap(v=>{const a=v.trim().match(/^(.+?)\s+([+-]\s*\d+)$/);return a?[[a[1],a[2]]]:[]}):[]):raw&&typeof raw==="object"?Object.entries(raw):[];
 const matches=entries.filter(([key])=>wanted.has(norm(key))).map(([,v])=>Number(String(v).replace(/\s/g,"")));
 return matches.length&&matches.every(n=>Number.isInteger(n)&&n===matches[0]&&n>=-10&&n<=35)?matches[0]:null;
}
const longNames={for:"forza",des:"destrezza",cos:"costituzione",int:"intelligenza",sag:"saggezza",car:"carisma"};
export function companionCheck(a,v={},catalog,refs=[]){
 const p=actual(a,catalog,refs),key=v.kind==="skill"?skillAbilities[v.skill]:v.ability;
 if(!["skill","ability","save"].includes(v.kind)||!stats.includes(key))throw Error("Scegli una prova o TS valido del compagno.");
 const base=m(p.scores[key]);let modifier=base;
 if(p.mode==="classic"){
  const listed=v.kind==="save"?listedBonus(p.saves,[key,longNames[key]]):v.kind==="skill"?listedBonus(p.skills,[v.skill]):null;
  if(listed!==null)modifier=listed+p.pb;
 }else if(p.mode==="drake"){
  if(v.kind==="save"&&p.saves[key]!==undefined)modifier=p.saves[key];
 }else modifier+=p.pb;
 const conditional=Boolean(v.kind==="skill"&&v.skill==="Percezione"&&p.combatTraits?.acuteSenses?.includes(v.sense)||v.kind==="save"&&["for","des"].includes(key)&&v.againstProne===true&&p.combatTraits?.steadyFeet);
 const mode=conditional?(v.mode==="disadvantage"?"normal":"advantage"):v.mode;
 const result=d20({...v,mode},modifier);return statePatch({...p.state,last:{kind:"check",ability:key,skill:v.skill??null,checkKind:v.kind,modifier,...result}});
}
export function drakeReflexAvailable(a,refs=[]){
 const c=drakewarden(a,refs),f=feature(a,"drake-reflex",refs),r=rangerCompanionState(a).companion;
 return Boolean(c?.level>=15&&r?.mode==="drake"&&r.hp>0&&activeActor(a)&&f&&!actionBlock(a,"reaction")&&featurePool(a,f).available);
}
export function drakeReflex(a,{distance}={},refs=[]){
 if(!drakeReflexAvailable(a,refs)||!dist(distance,9))throw Error("Resistenza Riflessiva: drago vivo entro 9 m, reazione e utilizzo disponibile.");
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,feature(a,"drake-reflex",refs),1)};
}
export function companionVitals(a,{amount,kind,type,reflex=false,distance,dexSave=""}={},catalog,refs=[]){
 const p=actual(a,catalog,refs),r=p.companion,n=int(amount,1,9999);
 if(n===null||!["heal","damage"].includes(kind)||kind==="damage"&&((p.mode==="drake"&&!type)||type&&!allDamage.includes(norm(type)))||reflex&&(kind!=="damage"||p.mode!=="drake"))throw Error("Registra PF, danno o guarigione effettiva del compagno.");
 let applied=n,turn={};
 if(kind==="damage"){
  if(dexSave){if(!["success","failure"].includes(dexSave)||p.mode!=="drake"||!r.mounted||!grappleTalent(a,"mounted-combatant",refs))throw Error("Combattente in Sella: registra il TS Destrezza con danno dimezzato della tua cavalcatura.");applied=dexSave==="success"?0:Math.floor(n/2);}
  if(p.immunity?.includes(norm(type))){if(reflex)throw Error("Il drago è già immune a quel danno.");applied=0;}
  else if(reflex){if(!applied)throw Error("Non c’è danno effettivo da ridurre.");turn=drakeReflex(a,{distance},refs);applied=Math.floor(applied/2);}
 }
 let hp=kind==="damage"?Math.max(0,r.hp-applied):Math.min(p.maxHP,r.hp+applied),relentlessUsed=r.relentlessUsed===true;
 if(kind==="damage"&&hp===0&&p.combatTraits?.relentless&&!relentlessUsed&&applied<=p.combatTraits.relentless.threshold){hp=p.combatTraits.relentless.hp;relentlessUsed=true;}
 return {...turn,...statePatch({...p.state,companion:{...r,hp,relentlessUsed,...(!hp?{mounted:false,grapple:null,grapples:[],attached:null,deadRounds:0}: {})},last:{kind,amount:n,applied,hp,type:type??"",reflex,...(relentlessUsed&&!r.relentlessUsed?{relentless:true}:{})}})};
}
export function recoverCompanionDice(a,{rolls}={},catalog,refs=[]){
 const p=actual(a,catalog,refs),r=p.companion,count=rolls?.length??0;
 if(!p.state.shortRestReady||!count||count>p.hitDice-r.diceUsed)throw Error("Dadi Vita del compagno: registra un riposo breve prima di spenderli, una volta per riposo.");
 const amount=Math.max(0,die(rolls,count,p.die)+count*m(p.scores.cos)),hp=Math.min(p.maxHP,r.hp+amount);
 return statePatch({...p.state,shortRestReady:false,companion:{...r,hp,diceUsed:r.diceUsed+count},last:{kind:"hitDice",amount:hp-r.hp,count}});
}
export function revivePrimalBeast(a,{slot,touched}={},refs=[]){
 const c=beastMaster(a,refs),s=rangerCompanionState(a),r=s.companion,index=int(slot,0,100),row=availableSpellSlots(a,1).find(x=>x.index===index);
 if(!c||!r||!["land","sea","sky"].includes(r.mode)||r.hp!==0||r.revive||r.deadRounds>600||touched!==true||!row||!activeActor(a)||actionBlock(a,"action"))throw Error("Compagno Primordiale: entro un’ora dalla morte, azione a contatto e slot almeno di 1°.");
 return {...consumeTurnAction(a,"action"),slot_incantesimi:a.slot_incantesimi.map((v,i)=>i===index?{...v,usati:row.used+1}:v),...statePatch({...s,companion:{...r,revive:10},last:{kind:"revive",rounds:10}})};
}
export function infuseDrakeStrike(a,v={},refs=[]){
 const p=actual(a,null,refs),r=p.companion;
 if(p.mode!=="drake"||r.reactionRound===p.round||!text(v.attacker)||!text(v.target)||!dist(v.distance,9)||v.visible!==true||v.otherCreature!==true||v.weaponHit!==true)throw Error("Colpi Infusi: un’altra creatura visibile entro 9 m dal drago colpisce con un’arma, reazione del drago.");
 const total=die(v.rolls,v.critical===true?2:1,6);
 return statePatch({...p.state,companion:{...r,reactionRound:p.round},last:{kind:"infuse",attacker:v.attacker.trim(),target:v.target.trim(),damage:total,type:p.element,critical:v.critical===true}});
}
export function drakeBreath(a,{origin,type,targets,rolls,slot}={},refs=[]){
 const c=drakewarden(a,refs),p=companionProfile(a,null,refs),s=rangerCompanionState(a);
 if(!c||c.level<11||!activeActor(a)||actionBlock(a,"action")||!["self","drake"].includes(origin)||origin==="drake"&&!p?.alive||!elements.includes(type)||!Array.isArray(targets)||!targets.length||targets.length>30||new Set(targets.map(t=>norm(t.target))).size!==targets.length)throw Error("Soffio del Drago: azione, origine valida e creature effettive nel cono di 9 m.");
 const dc=wis(a)===null?null:8+pb(a)+wis(a),total=die(rolls,c.level>=15?10:8,6);
 const results=targets.map(t=>{if(!text(t.target)||!dist(t.distance,9)||t.inCone!==true)throw Error("Registra solo creature effettive nel cono di 9 m.");const r=save(t,dc);return {target:t.target.trim(),damage:r.success?Math.floor(total/2):total,...r};});
 const spent=spendPrivilege(a,"drake-breath",slot,3,refs);
 return {...consumeTurnAction(a,"action"),...spent,...statePatch({...s,last:{kind:"breath",origin,type,total,results}})};
}
export function rideDrake(a,{mounted,size}={},refs=[]){
 const p=actual(a,null,refs);
 if(p.mode!=="drake"||p.level<7||!activeActor(a)||typeof mounted!=="boolean"||mounted&&(!["tiny","small","medium"].includes(size)||!sizes.includes(p.size)))throw Error("Montatura Draconica: dal 7° livello, ranger di taglia Media o inferiore.");
 return {...statePatch({...p.state,companion:{...p.companion,mounted},last:{kind:"mount",mounted}}),...(a.cavalcatura_talento_gioco?{cavalcatura_talento_gioco:{...a.cavalcatura_talento_gioco,mount:null}}:{})};
}
export function elapseRangerCompanion(a,rounds,rest=""){
 if(a.ranger_compagno_gioco==null)return {};
 const s=rangerCompanionState(a),r=s.companion;
 if(!r)return statePatch({...s,longRestReady:rest==="lungo",shortRestReady:rest==="breve"});
 const c=rangerCompanionContext(a),alive=r.hp>0,primal=["land","sea","sky"].includes(r.mode),drake=r.mode==="drake";
 if(!c)return {};
 const ownerDead=a.tiri_salvezza_morte?.status==="dead";
 if(ownerDead&&(primal||drake))return statePatch({...s,companion:null});
 const maxHP=primal?r.mode==="sky"?4+4*c.level:5+5*c.level:drake?5+5*c.level:r.maxAt;
 let next={...r,maxAt:maxHP,hp:alive?Math.max(1,Math.min(maxHP,maxHP-(r.maxAt-r.hp))):0};
 if(!alive&&primal){next.deadRounds=Math.min(601,r.deadRounds+rounds);if(r.revive){next.revive=Math.max(0,r.revive-rounds);if(!next.revive){next.hp=maxHP;next.deadRounds=0;next.diceUsed=0;}}}
 // Long rest heals a living companion and restores half of its spent dice.
 if(rest==="lungo"&&next.hp>0){next.hp=maxHP;next.diceUsed=Math.max(0,r.diceUsed-Math.max(1,Math.floor((primal||drake?c.level:r.hitDiceTotal??1)/2)));} 
 if(rest||rounds>0)next={...next,commandRound:0,reactionRound:0,moveRound:0,moved:0,command:"",attacks:0,bonusReady:null,...(rest?{relentlessUsed:false}:{})};
 return statePatch({...s,companion:next,longRestReady:rest==="lungo",shortRestReady:rest==="breve"});
}
export function reconcileRangerCompanionPatch(a,delta){
 if(!a.ranger_compagno_gioco&&!delta.ranger_compagno_gioco)return delta;
 const next={...a,...delta},s=rangerCompanionState(next),r=s.companion;
 if(r&&next.tiri_salvezza_morte?.status==="dead"&&r.mode!=="classic")return {...delta,...statePatch({...s,companion:null})};
 if((s.shortRestReady||s.longRestReady)&&delta.turno_gioco&&["action","bonus","reaction"].some(k=>delta.turno_gioco[k]))return {...delta,...statePatch({...s,shortRestReady:false,longRestReady:false})};
 return delta;
}

// Share Spells: only a verified spell actually cast on the ranger, with
// the living beast within 9 m. A personal area's untargeted creatures do not
// become another copy of that spell. The beast is the additional recipient.
export function shareCompanionSpell(a,card,options={}){
 if(!options.shareCompanion)return null;
 const v=options.shareCompanion,p=companionProfile(a,options.catalog,options.sourceRefs);
 if(!beastMaster(a,options.sourceRefs)||p?.level<15||!p?.alive||!dist(v.distance,9))throw Error("Condividere Incantesimi richiede un incantesimo realmente su te stesso e la bestia viva entro 9 m.");
 const reviewed=reviewedSpellCandidates(card,options.catalog);if(!reviewed.length)throw Error("Incantesimo non verificato.");
 const range=norm(reviewed[0].attributes.gittata??"");
 const self=range==="personale"||range==="self"||range==="se stesso",actualHeal=options.healTarget==="self";
 if(!self&&!actualHeal)throw Error("Condividere Incantesimi: il lancio deve bersagliare realmente il ranger.");
 return {name:p.companion.name,instance:p.companion.instance,distance:Number(v.distance),heal:actualHeal};
}
export function shareCompanionHealing(a,event,amount,catalog,refs=[]){
 if(!event?.heal||!Number.isInteger(amount)||amount<=0)return {};
 return companionVitals(a,{amount,kind:"heal"},catalog,refs);
}

export function recordSharedCompanionSpell(a,card,event){if(!event)return {};const s=rangerCompanionState(a);return statePatch({...s,last:{kind:"sharedSpell",name:card.name,recipient:event.name,instance:event.instance}});}
export function validSharedCompanionSpell(row){const s=row?.companion_shared;return Boolean(row.kind==="spell"&&text(s?.name)&&int(s.instance,1,999999)!==null&&dist(s.distance,9));}

export function needsBeastCompanionCatalog(a,refs=[]){try{return Boolean(beastMaster(a,refs)&&rangerCompanionState(a).choice==="classic");}catch{return false;}}

export function companionBloodDrain(a,{rolls,detach=false,targetDied=false,removed=false}={},catalog,refs=[]){
 const p=actual(a,catalog,refs),r=p.companion,e=r.attached;if(!e||!p.attackProfiles.some(x=>x.bloodDrain))throw Error("Il compagno non è avvinghiato a un bersaglio.");
 if(detach){if(!targetDied&&!removed&&e.total<10)throw Error("Staccati dopo 10 PF risucchiati, morte del bersaglio, o rimozione effettiva da una creatura.");return statePatch({...p.state,companion:{...r,attached:null},last:{kind:"detach",target:e.target}});}
 if(e.lastRound===p.round)throw Error("Risucchio di Sangue: una volta all’inizio del turno del compagno.");
 const damage=die(rolls,1,4)+3,total=e.total+damage;return statePatch({...p.state,companion:{...r,attached:total>=10?null:{...e,total,lastRound:p.round}},last:{kind:"bloodDrain",target:e.target,damage,total,detached:total>=10}});
}

export function activeDrakeMount(a,refs=[]){const c=drakewarden(a,refs),r=rangerCompanionState(a).companion;return c?.level>=7&&r?.mode==="drake"&&r.hp>0&&r.mounted?{name:r.name,size:c.level>=15?"large":"medium"}:null;}
