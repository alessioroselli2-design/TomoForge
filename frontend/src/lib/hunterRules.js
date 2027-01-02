import {defensiveIncomingMode} from "./dodgeRules";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {combatArmorClass} from "./warMagic";
import {hasAdvanceFeat} from "./abilityAdvance";
import {equippedInfusion} from "./artificerInfusions";
import {equipmentState} from "./characterEquipment";
import {ownedWeapons,isWeaponMelee,isWeaponRanged} from "./classPlayCatalog";
export const hunterContext=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="ranger"&&c.edition==="2014"&&["cacciatore","hunter"].includes(c.sub)&&c.level>=3)??null;
export const hunterTiers=Object.freeze({
 3:[["colossus","Uccisore di Colossi"],["giant","Uccisore di Giganti"],["horde","Spezzaorde"]],
 7:[["escape","Sfuggire all’Orda"],["multi-defense","Difesa contro Attacchi Multipli"],["steel","Volontà d’Acciaio"]],
 11:[["volley","Raffica (Volley)"],["whirlwind","Attacco Turbinante"]],
 15:[["evasion","Elusione"],["tide","Resistere alla Marea"],["dodge","Schivata Prodigiosa"]]
});
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const validIncoming=r=>r&&text(r.target)&&text(r.turnOwner)&&["normal","advantage","disadvantage"].includes(r.mode)&&["hit","miss","critical"].includes(r.outcome)&&int(r.selected,1,20)!==null&&Number.isInteger(r.total)&&Number.isInteger(r.defense);
const able=(a,refs)=>Boolean(hunterContext(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
export function hunterState(a){
 const s=a.cacciatore_gioco;
 if(s==null)return {version:1,choices:{},colossusOwn:null,colossusOutside:null,lastIncoming:null,lastTide:null};
 if(s.version!==1||!s.choices||typeof s.choices!=="object"||Array.isArray(s.choices)||Object.entries(s.choices).some(([level,key])=>!hunterTiers[level]?.some(r=>r[0]===key))||["colossusOwn","colossusOutside"].some(k=>s[k]!==null&&int(s[k],1,999999)===null)||s.lastIncoming!==null&&!validIncoming(s.lastIncoming))throw Error("Registro Cacciatore non riconosciuto.");
 return s;
}
export function hunterChoice(a,key,refs=[]){
 const c=hunterContext(a,refs);
 if(!c)return false;
 return Object.entries(hunterState(a).choices).some(([level,value])=>Number(level)<=c.level&&value===key);
}
export function chooseHunter(a,level,key,refs=[]){
 const c=hunterContext(a,refs),s=hunterState(a);
 if(!c||!hunterTiers[level]||c.level<Number(level)||s.choices[level]||!hunterTiers[level].some(r=>r[0]===key))throw Error("Scegli una sola opzione sbloccata del privilegio Cacciatore.");
 return {cacciatore_gioco:{...s,choices:{...s.choices,[level]:key}}};
}
export function hunterColossusPlan(a,{weapon,outcome,wounded,outside=false}={},refs=[]){
 const s=hunterState(a),round=turnState(a).round,key=outside?"colossusOutside":"colossusOwn";
 if(!hunterChoice(a,"colossus",refs)||!able(a,refs)||!weapon||outcome==="miss"||wounded!==true||s[key]===round)return null;
 return {dice:outcome==="critical"?2:1,round,key};
}
export function hunterColossusDamage(a,input,refs=[]){
 const p=hunterColossusPlan(a,input,refs);if(!p)return null;
 if(!Array.isArray(input.rolls)||input.rolls.length!==p.dice||input.rolls.some(v=>int(v,1,8)===null))throw Error("Registra "+p.dice+"d8 effettivi dell’Uccisore di Colossi.");
 return {patch:{cacciatore_gioco:{...hunterState(a),[p.key]:p.round}},dice:p.dice,total:input.rolls.reduce((n,v)=>n+Number(v),0)};
}
export function hunterIncoming(a,{target,turnOwner,opportunity=false,roll,second="",modifier,externalMode="normal",criticalAt=20,attackerVisible}={},refs=[],dynamic){
 const t=turnState(a),ac=combatArmorClass(a,refs,dynamic),d20=int(roll,1,20),bonus=int(modifier,-20,50);
 if(!hunterContext(a,refs)||!text(target)||!text(turnOwner)||!ac||d20===null||bonus===null||!["normal","advantage","disadvantage"].includes(externalMode)||typeof opportunity!=="boolean"||int(criticalAt,19,20)===null)throw Error("Registra l’attacco reale in arrivo e la CA della scheda.");
 const s=hunterState(a),previous=t.hunterIncoming??[];if(!Array.isArray(previous)||previous.length>100||previous.some(r=>!validIncoming(r)))throw Error("Registro attacchi in arrivo non riconosciuto.");
 const multi=hunterChoice(a,"multi-defense",refs)&&previous.some(r=>norm(r.target)===norm(target)&&norm(r.turnOwner)===norm(turnOwner)),escape=hunterChoice(a,"escape",refs)&&opportunity;
 const {mode,dodge}=defensiveIncomingMode(a,{attackerVisible,externalMode,imposedDisadvantage:escape},refs,dynamic);
 const extra=int(second,1,20);if(mode!=="normal"&&extra===null)throw Error("Registra entrambi i d20 effettivi.");
 const selected=mode==="advantage"?Math.max(d20,extra):mode==="disadvantage"?Math.min(d20,extra):d20,defense=ac+(multi?4:0),total=selected+bonus,outcome=selected===1?"miss":selected>=criticalAt?"critical":total>=defense?"hit":"miss";
 const result={target:target.trim(),turnOwner:turnOwner.trim(),opportunity,mode,defense,total,selected,outcome,multi,escape,...(dodge?{dodge:true}:{})};
 return {turno_gioco:{...t,hunterIncoming:[...previous,result].slice(-100)},cacciatore_gioco:{...s,lastIncoming:result}};
}
export function hunterTide(a,{attacker,target,hostile,meleeMiss,repeatOutcome,targetDistance,attackReach}={},refs=[]){
 if(!hunterChoice(a,"tide",refs)||!able(a,refs)||actionBlock(a,"reaction")||!text(attacker)||!text(target)||norm(attacker)===norm(target)||hostile!==true||meleeMiss!==true||!meters(attackReach,1000)||!meters(targetDistance,Number(attackReach))||!["hit","miss","critical"].includes(repeatOutcome))throw Error("Resistere alla Marea: reazione dopo un mancato colpo in mischia di un ostile, verso un’altra creatura effettiva.");
 return {...consumeTurnAction(a,"reaction"),cacciatore_gioco:{...hunterState(a),lastTide:{attacker:attacker.trim(),target:target.trim(),outcome:repeatOutcome,targetDistance:Number(targetDistance),attackReach:Number(attackReach)}}};
}
export function hunterHordeOptions(a,entries,refs=[]){
 if(!hunterChoice(a,"horde",refs)||!able(a,refs)||entries.some(r=>r.hordeExtra))return [];
 return entries.map((r,index)=>({...r,index})).filter(r=>r.hunterTarget&&!r.foregone&&(r.meleeWeapon||r.rangedWeapon)&&!(r.channel==="reaction"&&r.reactionOutside===true));
}
export function validateHorde(a,entries,{trigger,target,distance,weapon,inRange}={},refs=[]){
 const r=hunterHordeOptions(a,entries,refs).find(r=>r.index===Number(trigger));
 if(!r||!weapon||norm(weapon.name)!==norm(r.weapon)||!text(target)||norm(target)===norm(r.hunterTarget)||!meters(distance,1.5)||inRange!==true)throw Error("Spezzaorde: stesso armamento, altra creatura entro 1,5 m della prima e in portata, una volta per tuo turno.");
 return r;
}
export function hunterGiantTarget(a,{target,size,visible,distance,attacked,weapon}={},refs=[]){
 if(!hunterChoice(a,"giant",refs)||!able(a,refs)||!text(target)||!["large","huge","gargantuan"].includes(size)||visible!==true||!meters(distance,1.5)||attacked!==true||!weapon)throw Error("Uccisore di Giganti: reazione dopo che una creatura almeno Grande, visibile entro 1,5 m, ti attacca.");
}
export function hunterRepeatingShot(a,weapon){
 if(!weapon)return false;
 const entries=Object.values(equipmentState(a)),entry=entries.find(r=>r.type==="weapon"&&norm(r.name)===norm(weapon.name)),infusion=entry?equippedInfusion(a,entry,entries):null;
 return Boolean(infusion?.key==="colpo ripetuto"&&(!infusion.attune||infusion.attuned===true));
}
export function hunterWeaponRange(weapon){
 const m=String(weapon?.properties??"").match(/(?:gittata|range)\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/i);
 if(!m)return null;const normal=Number(m[1].replace(",",".")),max=Number(m[2].replace(",","."));return normal>0&&max>=normal?{normal,max}:null;
}
export function hunterMultiattack(a,context,catalog,{weaponId,targets,pointDistance="",pointVisible=false,ammunition=""}={},refs=[]){
 const mode=hunterChoice(a,"volley",refs)?"volley":hunterChoice(a,"whirlwind",refs)?"whirlwind":"";
 const weapon=ownedWeapons(a,catalog,context).find(w=>w.id===weaponId);
 if(!mode||!able(a,refs)||activeWildForm(a)||hunterMultiPending(a,refs)||actionBlock(a,"action")||!weapon||mode==="volley"&&!isWeaponRanged(weapon)||mode==="whirlwind"&&!isWeaponMelee(weapon)||!Array.isArray(targets)||!targets.length||targets.length>50)throw Error("Attacco Multiplo richiede un’azione, arma appropriata e creature reali.");
 const max=mode==="volley"?3:1.5,range=mode==="volley"?hunterWeaponRange(weapon):null;
 const rows=targets.map(t=>{if(!text(t.name)||!meters(t.distance,max))throw Error("Indica creature distinte nell’area reale del privilegio.");if(mode==="volley"&&(!range||!meters(t.selfDistance,range.max)||(Math.abs(Number(t.selfDistance)-Number(pointDistance))>Number(t.distance)+0.01||Number(t.selfDistance)+Number(pointDistance)+0.01<Number(t.distance))))throw Error("La creatura deve trovarsi entro la gittata, a distanza coerente dal punto scelto.");return {name:t.name.trim(),distance:Number(t.distance),...(mode==="volley"?{selfDistance:Number(t.selfDistance),rangeBand:Number(t.selfDistance)>range.normal?"long":"normal"}:{}),used:false};});
 if(new Set(rows.map(r=>norm(r.name))).size!==rows.length)throw Error("Ogni bersaglio dell’attacco multiplo deve essere distinto.");
 if(mode==="volley"&&(!range||!meters(pointDistance,range.max)||pointVisible!==true))throw Error("Indica un punto visibile entro la gittata dell’arma.");
 const repeating=mode==="volley"&&hunterRepeatingShot(a,weapon);
 if(mode==="volley"&&(int(ammunition,repeating?0:rows.length,9999)===null||/ricarica|loading/i.test(weapon.properties??"")&&rows.length>1&&!repeating&&!hasAdvanceFeat(a,"crossbow-expert")))throw Error("Occorrono proiettili reali sufficienti; Ricarica limita a un colpo per azione senza Esperto di Balestre.");
 const action=consumeTurnAction(a,"action");
 return {turno_gioco:{...action.turno_gioco,hunterMultiattack:{mode,weaponId,weaponName:weapon.name,targets:rows,...(mode==="volley"?{pointDistance:Number(pointDistance),ammunition:Number(ammunition),ammoUsed:0,repeating}:{})}}};
}
export function hunterMultiPending(a,refs=[]){
 const m=turnState(a).hunterMultiattack;
 if(!m)return null;
 if(!["volley","whirlwind"].includes(m.mode)||!text(m.weaponName)||typeof m.weaponId!=="string"||!Array.isArray(m.targets)||!m.targets.length||m.targets.length>50||m.targets.some(r=>!text(r.name)||!meters(r.distance,m.mode==="volley"?3:1.5)||typeof r.used!=="boolean"||m.mode==="volley"&&(!meters(r.selfDistance,1000)||!["normal","long"].includes(r.rangeBand)))||m.mode==="volley"&&(!Number.isInteger(m.ammunition)||!Number.isInteger(m.ammoUsed)||m.ammoUsed<0||typeof m.repeating!=="boolean"||m.ammoUsed>m.targets.length||m.ammoUsed!==m.targets.filter(t=>t.used).length||!m.repeating&&m.ammoUsed>m.ammunition||new Set(m.targets.map(r=>norm(r.name))).size!==m.targets.length))throw Error("Registro Attacco Multiplo non riconosciuto.");
 return hunterChoice(a,m.mode,refs)&&m.targets.some(r=>!r.used)?m:null;
}
export function validateHunterMulti(a,{weaponId,target,mode,rangeBand}={},refs=[]){
 const m=hunterMultiPending(a,refs);if(!m||m.weaponId!==weaponId||!text(target)||!m.targets.some(r=>!r.used&&norm(r.name)===norm(target))||mode!==(m.mode==="volley"?"ranged":"melee")||m.mode==="volley"&&m.targets.find(r=>norm(r.name)===norm(target))?.rangeBand!==rangeBand)throw Error("Registra un attacco contro una delle creature non ancora attaccate dell’azione Attacco Multiplo.");
 return {...m,...(m.mode==="volley"?{ammoUsed:m.ammoUsed+1}:{}),targets:m.targets.map(r=>norm(r.name)===norm(target)?{...r,used:true}:r)};
}
export function restHunter(a){return a.cacciatore_gioco?{cacciatore_gioco:{...hunterState(a),colossusOwn:null,colossusOutside:null}}:{};}
