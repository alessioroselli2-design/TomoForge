import {effectiveAbilityScore} from "./effectiveAbility";
import {heldMonster} from "./holdMonsterRules";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {automaticStunnedSave,monkStunAdvantage} from "./monkStunRules";
import {ownedWeapons} from "./classPlayCatalog";
import {attackLedger,reserveArcaneArrow} from "./combatActions";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {weaponAttackProfile,resolveWeaponDice} from "./weaponAttackRules";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
export const arcaneShots={
 banishing:{label:"Freccia Esiliante",save:"Carisma",type:"forza"},beguiling:{label:"Freccia Ammaliante",save:"Saggezza",type:"psichico"},bursting:{label:"Freccia Esplosiva",type:"forza"},enfeebling:{label:"Freccia Indebolente",save:"Costituzione",type:"necrotico"},grasping:{label:"Freccia Avvinghiante",type:"veleno"},piercing:{label:"Freccia Perforante",save:"Destrezza",type:"perforante",replace:true},seeking:{label:"Freccia Cercante",save:"Destrezza",type:"forza",replace:true},shadow:{label:"Freccia d’Ombra",save:"Saggezza",type:"psichico"}
};
const empty=()=>({version:1,used:0,learned:[],skill:null,cantrip:null,effects:[]});
export function arcaneArcher(a,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=3&&["arciere arcano","arcane archer"].includes(c.sub))??null;}
export function arcaneArcherState(a){
 const s=a.arciere_arcano_gioco;if(s==null)return empty();
 if(s.version!==1||int(s.used,0,2)===null||!Array.isArray(s.learned)||s.learned.length>6||s.learned.some(k=>!Object.hasOwn(arcaneShots,k))||new Set(s.learned).size!==s.learned.length||![null,"Arcano","Natura"].includes(s.skill)||![null,"Druidcraft","Prestidigitazione"].includes(s.cantrip)||!Array.isArray(s.effects)||s.effects.length>100||s.effects.some(r=>!text(r.target)||!Object.hasOwn(arcaneShots,r.key)||int(r.rounds,1,10)===null))throw Error("Registro Arciere Arcano non riconosciuto.");
 return s;
}
export function archerInfo(a,refs=[],dynamic){const c=arcaneArcher(a,refs),wis=effectiveAbilityScore(a,"int",dynamic),level=int(a.livello,1,20);if(!c||wis===null||level===null)return null;const s=arcaneArcherState(a);return {level:c.level,dc:10+Math.floor((level-1)/4)+Math.floor((wis-10)/2),known:2+[7,10,15,18].filter(n=>c.level>=n).length,available:2-s.used,learned:s.learned};}
export function learnArcaneShot(a,key,refs=[]){
 const p=archerInfo(a,refs),s=arcaneArcherState(a);if(!p||!Object.hasOwn(arcaneShots,key)||s.learned.includes(key)||s.learned.length>=p.known)throw Error("Tiro Arcano non disponibile o limite di tiri conosciuti raggiunto.");
 return {arciere_arcano_gioco:{...s,learned:[...s.learned,key]}};
}
export function archerTraining(a,{skill,cantrip}={},refs=[]){
 const s=arcaneArcherState(a);if(!arcaneArcher(a,refs)||s.skill||s.cantrip||!["Arcano","Natura"].includes(skill)||!["Druidcraft","Prestidigitazione"].includes(cantrip))throw Error("Scegli una competenza e un trucchetto dell’Arciere Arcano.");
 return {arciere_arcano_gioco:{...s,skill,cantrip}};
}
export function archerSkill(a,refs=[]){return arcaneArcher(a,refs)?arcaneArcherState(a).skill:null;}
export function archerCantrip(a,{effect}={},refs=[]){
 const s=arcaneArcherState(a);if(!arcaneArcher(a,refs)||!s.cantrip||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"action",{spell:true,cantrip:true})||!text(effect))throw Error("Registra l’effetto effettivo del trucchetto conosciuto.");
 const p=consumeTurnAction(a,"action",{spell:true,cantrip:true});
 return {...p,arciere_arcano_gioco:{...s,lastCantrip:{name:s.cantrip,effect:effect.trim()}}};
}
export const archerBow=w=>["arco corto","arco lungo","shortbow","longbow"].includes(norm(typeof w==="string"?w:w?.name));
export function magicArrow(a,w,refs=[]){return Boolean(arcaneArcher(a,refs)?.level>=7&&archerBow(w));}
export function archerShotDice(p,key,critical=false){
 const n=key==="banishing"?(p.level>=18?2:0):["piercing","seeking"].includes(key)?(p.level>=18?2:1):p.level>=18?4:2;
 return n*(critical&&key!=="bursting"&&!arcaneShots[key].replace?2:1);
}
export function archerHitCandidates(a,refs=[],dynamic){
 if(!archerInfo(a,refs,dynamic)?.available||turnState(a).arcaneShotUsed)return [];
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.channel==="action"&&r.mode==="ranged"&&archerBow(r.weapon)&&r.targetCreature!==false&&["hit","critical"].includes(r.outcome)&&!r.foregone);
}
const dice=(rolls,count)=>{if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,6)===null))throw Error("Registra tutti i d6 effettivi del Tiro Arcano.");return rolls.reduce((n,r)=>n+Number(r),0);};
function shotReady(a,key,refs,dynamic){
 const p=archerInfo(a,refs,dynamic);if(!p?.available||!p.learned.includes(key)||classIncapacitated(a)||activePolymorph(a)||turnState(a).arcaneShotUsed)throw Error("Tiro Arcano: opzione conosciuta, un tiro per turno e utilizzi disponibili.");return p;
}
export function applyArcherHit(a,{index,key,target,rolls,save,immune,ally,nearby=[]}={},refs=[],dynamic){
 const p=shotReady(a,key,refs,dynamic),s=arcaneArcherState(a),r=archerHitCandidates(a,refs,dynamic).find(t=>t.index===int(index,0,99)),rule=arcaneShots[key];
 if(!r||rule.replace||!text(target)||(r.curvingShot?.target||r.archerTarget)&&norm(r.curvingShot?.target||r.archerTarget)!==norm(target)||rule.save&&int(save,-30,99)===null||rule.save&&typeof immune!=="boolean"||key==="beguiling"&&!text(ally))throw Error("Tiro Arcano: colpo reale con arco durante Attacco, creatura e TS previsti.");
 const total=dice(rolls,archerShotDice(p,key,r.outcome==="critical")),success=rule.save?Number(save)>=p.dc||immune:null;
 const results=key==="bursting"?[target,...nearby.map(t=>t.name)]:[target];
 if(!Array.isArray(nearby)||nearby.length>100||key==="bursting"&&(nearby.some(t=>!text(t.name)||!dist(t.distance,3))||new Set(results.map(norm)).size!==results.length))throw Error("Freccia Esplosiva: tutte le creature distinte entro 3 m dal bersaglio.");
 const applyEffect=key==="grasping"||rule.save&&!success&&key!=="bursting";
 const effect=applyEffect?{key,target:target.trim(),rounds:key==="grasping"?10:key==="banishing"?2:1,...(key==="beguiling"?{ally:ally.trim()}:{}),...(key==="grasping"?{movementKeys:[],dice:p.level>=18?4:2}:{})}:null;
 const event={key,target:target.trim(),type:rule.type,damage:total,dc:rule.save?p.dc:null,success,targets:results.map(t=>({target:t.trim(),damage:total})),effect:effect?.key??null};
 return {arciere_arcano_gioco:{...s,used:s.used+1,effects:effect?[...s.effects.filter(x=>x.key!==key||norm(x.target)!==norm(target)),effect]:s.effects,lastShot:event},turno_gioco:{...turnState(a),arcaneShotUsed:true,attacks:attackLedger(a).map((t,i)=>i===r.index?{...t,arcaneShot:event}:t)}};
}
export function archerySaveArrow(a,{key,weaponId,targets,weaponRolls,rolls}={},catalog,dynamic,refs=[]){
 const p=shotReady(a,key,refs,dynamic),s=arcaneArcherState(a),c=arcaneArcher(a,refs),w=ownedWeapons(a,catalog,c).find(x=>x.id===weaponId&&archerBow(x));
 if(!w||!arcaneShots[key].replace||!Array.isArray(targets)||!targets.length||targets.length>100||key==="seeking"&&targets.length!==1||new Set(targets.map(t=>norm(t.name))).size!==targets.length||targets.some(t=>!text(t.name)||!(monkStunAdvantage(a,t.name)||Boolean(t.name&&heldMonster(a,t.name)))&&int(t.save,-30,99)===null||key==="piercing"&&t.inLine!==true||key==="seeking"&&(t.seenLastMinute!==true||t.path!==true||t.inRange!==true)))throw Error("Freccia speciale: arco posseduto, creature effettive nella linea o bersaglio visto nell’ultimo minuto entro gittata con percorso libero.");
 const base=resolveWeaponDice(weaponAttackProfile(a,w,{mode:"ranged",outcome:"hit"},catalog,dynamic,refs),weaponRolls).total,extra=dice(rolls,archerShotDice(p,key)),total=base+extra,results=targets.map(t=>{const stunned=automaticStunnedSave(a,t.name,"Destrezza",t.legendaryResistance??false,refs);if(!stunned&&int(t.save,-30,99)===null)throw Error("Registra il tiro salvezza effettivo della creatura non stordita.");const success=stunned?stunned.outcome==="success":Number(t.save)>=p.dc;return {target:t.name.trim(),save:stunned?null:Number(t.save),success,damage:success?Math.floor(total/2):total,...(stunned?{monkStunnedSave:stunned}:{}),...(key==="seeking"?{locationRevealed:!success}:{})};});
 const event={key,weapon:w.name,dc:p.dc,base,extra,results};
 const patch=reserveArcaneArrow(a,c,catalog,w,event);
 return {...patch,arciere_arcano_gioco:{...s,used:s.used+1,lastShot:event}};
}
export function curvingShot(a,{index,target,originalTarget,distance,natural,second,externalMode="normal",ac}={},refs=[]){
 const c=arcaneArcher(a,refs),r=attackLedger(a)[Number(index)],first=int(natural,1,20),other=int(second,1,20),armor=int(ac,1,99);
 const stunned=monkStunAdvantage(a,target),exhausted=exhaustionAttackDisadvantage(a,refs),adv=stunned||Boolean(target&&heldMonster(a,target))||externalMode==="advantage",dis=exhausted||externalMode==="disadvantage",mode=adv&&dis?"normal":adv?"advantage":dis?"disadvantage":"normal";
 if(!["normal","advantage","disadvantage"].includes(externalMode)||first===null||mode!=="normal"&&other===null)throw Error("Tiro Curvo: registra i d20 effettivi per la creatura nuova.");
 const d=mode==="advantage"?Math.max(first,other):mode==="disadvantage"?Math.min(first,other):first;
 if(!(c?.level>=7)||!r||!archerBow(r.weapon)||r.mode!=="ranged"||r.outcome!=="miss"||r.foregone||r.curvingShot||r.magicalAttack!==true||!able(a)||actionBlock(a,"bonus")||!text(target)||!text(originalTarget)||norm(target)===norm(originalTarget)||r.archerTarget&&norm(r.archerTarget)!==norm(originalTarget)||!dist(distance,18)||d===null||armor===null||!Number.isInteger(r.attackTotalModifier))throw Error("Tiro Curvo: freccia magica mancata, altra creatura entro 18 m dal bersaglio originale, azione bonus e nuovo d20 reale.");
 const total=d+r.attackTotalModifier,outcome=d===1?"miss":d===20?"critical":total>=armor?"hit":"miss",p=consumeTurnAction(a,"bonus"),event={target:target.trim(),originalTarget:originalTarget.trim(),natural:d,total,outcome,roll:mode,...(stunned?{monkStunnedTarget:target.trim()}:{}),...(exhausted?{exhaustionDisadvantage:true}:{})};
 return {...p,turno_gioco:{...p.turno_gioco,attacks:attackLedger(a).map((x,i)=>i===Number(index)?{...x,outcome,naturalRoll:d,attackTotal:total,curvingShot:event}:x)}};
}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function graspingMove(a,{target,turnOwner,moved,teleport,rolls}={},refs=[]){
 const s=arcaneArcherState(a),r=s.effects.find(x=>x.key==="grasping"&&norm(x.target)===norm(target)),key=turnState(a).round+":"+norm(turnOwner);
 if(!arcaneArcher(a,refs)||!r||!text(turnOwner)||moved!==true||teleport!==false||r.movementKeys.includes(key)||r.movementKeys.length>=100)throw Error("Freccia Avvinghiante: primo movimento effettivo di almeno 30 cm senza teletrasporto nel turno.");
 const total=dice(rolls,r.dice);return {arciere_arcano_gioco:{...s,effects:s.effects.map(x=>x===r?{...x,movementKeys:[...r.movementKeys,key]}:x),lastMovement:{target:r.target,damage:total,type:"tagliente"}}};
}
export function endArcherEffect(a,{target,key,athletics="",endedByAttack=false}={},refs=[],dynamic){
 const s=arcaneArcherState(a),r=s.effects.find(x=>x.key===key&&norm(x.target)===norm(target)),p=archerInfo(a,refs,dynamic);
 if(!r||!p||key==="grasping"&&(int(athletics,-30,99)===null||Number(athletics)<p.dc)||key==="beguiling"&&endedByAttack!==true||!["grasping","beguiling"].includes(key))throw Error("Termina Avvinghiante con prova Atletica riuscita, Ammaliante quando l’alleato attacca o danneggia.");
 return {arciere_arcano_gioco:{...s,effects:s.effects.filter(x=>x!==r)}};
}
export function elapseArcher(a,rounds,rest=""){
 if(a.arciere_arcano_gioco==null)return {};
 const s=arcaneArcherState(a);return {arciere_arcano_gioco:{...s,used:rest?0:s.used,effects:s.effects.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds}))}};
}
export function archerInitiative(a,refs=[]){const p=archerInfo(a,refs);return p?.level>=15&&p.available===0?{arciere_arcano_gioco:{...arcaneArcherState(a),used:1}}:{};}
