import {enhancedArcaneFocusBonus} from "./artificerInfusions";
import {spellAttackCoverBonus} from "./spellSniperRules";
import {featureSaveResult} from "./featureSaveResult";
import {effectiveAbilityScore} from "./effectiveAbility";
import {banePenalty} from "./baneSpellRules";
import {selfShrouded} from "./shroudSpellRules";
import {heldMonster,heldMonsterCritical} from "./holdMonsterRules";
import {cosmicOmenAttackPending} from "./starryForm";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {monkStunAdvantage} from "./monkStunRules";
import {kiActionPatch} from "./optionalMonk";
import {steadyAimPending} from "./steadyAim";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {scoutAmbushAdvantage} from "./scoutRogue";
import {hasAdvanceFeat} from "./abilityAdvance";
import {gunnerKnown} from "./tableCombatFeats";
import {unseenTargetDisadvantage} from "./rangerBaseRules";
import {hasSpellSniper} from "./spellTrainingFeats";
import {attackLuckyDice} from "./luckyRules";
import {attackLedger} from "./combatActions";
export const sunSoul=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&["via dell'anima solare","via dell’anima solare","way of the sun soul"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const able=(a,refs)=>Boolean(sunSoul(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
const ki=(a,refs=[])=>{const f=classFeatures(a,refs).find(r=>r.id==="ki");return f?{feature:f,pool:featurePool(a,f)}:null;};
const diceValid=(rolls,count,die)=>Array.isArray(rolls)&&rolls.length===count&&rolls.every(v=>int(v,1,die)!==null);
export const sunDie=(a,refs=[])=>{const c=sunSoul(a,refs);return !c?0:c.level>=17?10:c.level>=11?8:c.level>=5?6:4;};
export function sunDC(a,refs=[],dynamic){const wis=effectiveAbilityScore(a,"sag",dynamic),level=int(a.livello,1,20);return sunSoul(a,refs)&&wis!==null&&level!==null?8+2+Math.floor((level-1)/4)+Math.floor((wis-10)/2):null;}
export function sunState(a){const s=a.anima_solare_gioco;if(s==null)return {version:1,shield:false,lastBurst:null,lastShield:null};if(s.version!==1||typeof s.shield!=="boolean")throw Error("Registro Anima Solare non riconosciuto.");return s;}
export function sunBoltFacts(a,{target,distance,roll,second="",externalMode="normal",adjacentThreat=false,cover="none",ac="",outcome="",damageRolls=[],lucky=null,unseenTarget=false,seesInvisible=false,baneDie="",darknessOnly=false,darknessNonmagical=false,borrowedSight=false}={},refs=[],dynamic,preview=false){
 const dex=effectiveAbilityScore(a,"des",dynamic),level=int(a.livello,1,20),first=int(roll,1,20),extra=int(second,1,20),die=sunDie(a,refs);
 if(!able(a,refs)||!text(target)||!meters(distance,9)||dex===null||level===null||first===null||!["normal","advantage","disadvantage"].includes(externalMode)||typeof adjacentThreat!=="boolean"||!["none","half","three-quarters"].includes(cover))throw Error("Dardo del Sole Radioso: creatura effettiva entro 9 m, tiro per colpire reale, non oltre copertura totale.");
 const advantage=monkStunAdvantage(a,target)||Boolean(target&&heldMonster(a,target))||steadyAimPending(a,false,refs)||externalMode==="advantage"||scoutAmbushAdvantage(a,target,refs)||selfShrouded(a)&&!seesInvisible,disadvantage=exhaustionAttackDisadvantage(a,refs)||externalMode==="disadvantage"||adjacentThreat&&!(hasAdvanceFeat(a,"crossbow-expert")||gunnerKnown(a,refs))||unseenTargetDisadvantage(a,{unseenTarget,darknessOnly,darknessNonmagical,borrowedSight,darknessDistance:distance,cover},refs),mode=advantage===disadvantage?"normal":advantage?"advantage":"disadvantage";
 if(mode!=="normal"&&extra===null)throw Error("Registra entrambi i d20 effettivi.");
 let selected=mode==="advantage"?Math.max(first,extra):mode==="disadvantage"?Math.min(first,extra):first,luckyEvent=null;if(lucky){const f=classFeatures(a,refs).find(r=>r.id==="lucky");if(!f||featurePool(a,f).available<1)throw Error("Punto fortuna non disponibile.");const l=attackLuckyDice({first,second:extra,mode,lucky});selected=l.selected;luckyEvent=l.event;}const modifier=Math.floor((dex-10)/2),attackBonus=modifier+2+Math.floor((level-1)/4)+enhancedArcaneFocusBonus(a,refs)+banePenalty(a,"attack",baneDie),baseAC=ac===""?null:int(ac,1,99),defense=baseAC===null?null:baseAC+spellAttackCoverBonus(a,cover,refs,hasSpellSniper(a,refs)),omen=cosmicOmenAttackPending(a,refs),total=selected+attackBonus+(omen?.modifier??0);
 if(ac!==""&&baseAC===null)throw Error("CA non valida.");
 if(omen&&defense===null)throw Error("Presagio Cosmico: indica la CA reale della creatura per applicare il modificatore.");
 const result=heldMonsterCritical(a,target,distance,selected===1?"miss":selected===20?"critical":defense!==null?(total>=defense?"hit":"miss"):outcome);
 if(!["miss","hit","critical"].includes(result)||selected<20&&result==="critical"&&!(heldMonster(a,target)&&Number(distance)<=1.5))throw Error("Indica la CA o l’esito reale del tiro.");
 const count=result==="miss"?0:result==="critical"?2:1,damage=count&&diceValid(damageRolls,count,die)?Math.max(0,damageRolls.reduce((n,v)=>n+Number(v),0)+modifier):count?null:0;
 if(damage===null&&!preview)throw Error("Registra "+count+"d"+die+" effettivi del Dardo.");
 return {target:target.trim(),distance:Number(distance),mode,selected,total,attackBonus,...(luckyEvent?{lucky:luckyEvent}:{}),...(omen?{omenModifier:omen.modifier,omenAC:defense}:{}),outcome:result,dice:count,die,damage,type:"radioso"};
}
export function sunBonusAvailable(a,refs=[]){
 return Boolean(able(a,refs)&&turnState(a).attackAction&&!actionBlock(a,"bonus")&&ki(a,refs)?.pool.available&&attackLedger(a).some(r=>r.sunBolt&&r.channel==="action"));
}
export function startSunBolts(a,refs=[]){
 const info=ki(a,refs);
 if(!sunBonusAvailable(a,refs)||!info)throw Error("Serve l’azione Attaccare con almeno un Dardo radioso, 1 Ki e azione bonus.");
 const p=consumeTurnAction(a,"bonus");return {...p,...adjustClassPool(a,info.feature,1),turno_gioco:{...p.turno_gioco,bonusAttack:{key:"sun-bolts",remaining:2}}};
}
export function sunArcPlan(a,card,options={}){
 const c=sunSoul(a,options.sourceRefs);
 if(!c||c.level<6||norm(card?.name)!=="mani brucianti"||!reviewedSpellCandidates(card,options.catalog).some(r=>Number(r.attributes?.livello)===1))return null;
 const info=ki(a,options.sourceRefs),maxExtra=Math.floor(c.level/2)-2,extra=options.sunArcExtraKi==null||options.sunArcExtraKi===""?0:int(options.sunArcExtraKi,0,maxExtra);
 if(!info)return null;
 const cost=extra===null?2:2+extra;
 return {feature:info.feature,pool:info.pool,total:Math.floor(info.pool.total/cost),available:extra!==null?Math.floor(info.pool.available/cost):0,cost,slotLevel:cost-1,maxExtra,valid:extra!==null,attackAction:turnState(a).attackAction===true};
}
export function sunBurst(a,{point,distance,extraKi=0,rolls,targets}={},refs=[],dynamic){
 const c=sunSoul(a,refs),info=ki(a,refs),extra=int(extraKi,0,3),dc=sunDC(a,refs,dynamic);
 if(!able(a,refs)||c.level<11||!info||extra===null||info.pool.available<extra||actionBlock(a,"action")||!text(point)||!meters(distance,45)||dc===null||!Array.isArray(targets)||!targets.length||targets.length>100||!diceValid(rolls,2+2*extra,6))throw Error("Esplosione Solare Incandescente: azione, punto entro 45 m, 0–3 Ki e dadi effettivi.");
 const amount=rolls.reduce((n,v)=>n+Number(v),0);
 const rows=targets.map(r=>{const outcome=r.totalCover?{save:"success"}:featureSaveResult(dc,r.saveTotal,r.save);if(!text(r.name)||!meters(r.distance,6)||typeof r.totalCover!=="boolean"||!outcome)throw Error("Registra ogni creatura entro 6 m, copertura e TS Costituzione effettivo, senza esiti contraddittori.");return {name:r.name.trim(),distance:Number(r.distance),totalCover:r.totalCover,...outcome,damage:r.totalCover||outcome.save==="success"?0:amount};});
 if(new Set(rows.map(r=>norm(r.name))).size!==rows.length)throw Error("Ogni creatura deve essere distinta.");
 const patch={...consumeTurnAction(a,"action"),...(extra?adjustClassPool(a,info.feature,extra):{}),anima_solare_gioco:{...sunState(a),lastBurst:{point:point.trim(),distance:Number(distance),dc,dice:2+2*extra,amount,targets:rows}}};return {...patch,...kiActionPatch(a,patch,"action",refs)};
}
export function toggleSunShield(a,refs=[]){
 if(!able(a,refs)||sunSoul(a,refs).level<17||actionBlock(a,"bonus"))throw Error("Scudo Solare richiede livello 17 e azione bonus.");
 return {...consumeTurnAction(a,"bonus"),anima_solare_gioco:{...sunState(a),shield:!sunState(a).shield}};
}
export function sunShieldReaction(a,{target,meleeHit}={},refs=[],dynamic){
 const s=sunState(a),wis=effectiveAbilityScore(a,"sag",dynamic);
 if(!able(a,refs)||sunSoul(a,refs).level<17||!s.shield||actionBlock(a,"reaction")||!text(target)||meleeHit!==true||wis===null)throw Error("Scudo Solare: reazione a un colpo reale in mischia mentre emetti luce.");
 return {...consumeTurnAction(a,"reaction"),anima_solare_gioco:{...s,lastShield:{target:target.trim(),damage:5+Math.floor((wis-10)/2),type:"radioso"}}};
}
