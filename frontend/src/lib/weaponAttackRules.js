import {pactBladeAttackBonus} from "./warlockPacts";
import {racialTalent} from "./racialTalentRules";
import {wildBarbBolsterDie} from "./wildMagicBarbarian";
import {alterSelfNatural} from "./alterSelfRules";
import {unarmedStyleDie} from "./optionalCombatStyles";
import {auraHateBonus} from "./crownOathbreaker";
import {lifedrinkerBonus} from "./warlockInvocations";
import {dragonStrikeType} from "./ascendantDragonMonk";
import {elementalFangsStrike} from "./elementalMonk";
import {astralAttackAvailable} from "./astralMonk";
import {giantThrownRage} from "./giantBarbarian";
import {graveTouchPlan} from "./undeadPatrons";
import {smithMagicWeapon} from "./artificerArmorSmith";
import {sacredWeaponBonus} from "./paladinOathRules";
import {grappleTalent} from "./grappleMountFeats";
import {piercerCriticalDie} from "./damageTalentRules";
import {sharpenBonus} from "./kensei";
import {hexWeaponCharisma,hexCurseBonus} from "./hexblade";
import {songOfVictory} from "./bladesinger";
import {gameClassContexts,classState,halfOrc2014} from "./classFeatures";
import {turnState} from "./turnActions";
import {canUseMartialArts,isWeaponMelee,isWeaponRanged} from "./classPlayCatalog";
import {weaponProficient} from "./combatFeats";
import {fightingStyleAttack} from "./fightingStyles";
import {equipmentState} from "./characterEquipment";
import {normalizeRuleName as norm} from "./transformationState";
const level=(a,id,refs=[])=>gameClassContexts(a,refs).find(c=>c.id===id&&c.edition==="2014")?.level??0;
const mod=(a,key,dynamic)=>{const s=Number(dynamic?.status==="ready"?dynamic.scores?.[key]??a[key]:a[key]);return Number.isInteger(s)&&s>=1&&s<=30?Math.floor((s-10)/2):null;};
const dice=v=>{const m=String(v??"").match(/^([1-9]\d?)d([1-9]\d?)$/);return m?{count:Number(m[1]),sides:Number(m[2])}:null;};
const bounded=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function attackAbilityChoices(a,w,mode,catalog,refs=[],dynamic,astral=false){
 if(w?.battleragerSpikes)return ["for"];
 const martial=level(a,"monk",refs)>0&&canUseMartialArts(a,w,mode,catalog);
 const result=w?.finesse||martial?["for","des"]:[w&&isWeaponRanged(w)&&mode==="ranged"?"des":"for"];
 if(astralAttackAvailable(a,w,mode,astral,refs)){result.push("sag");}
 if(hexWeaponCharisma(a,w,refs))result.push("car");
 if(w?.armorWeapon||smithMagicWeapon(a,w,refs,dynamic))result.push("int");
 return result;
}
export function attackAbility(a,w,mode,catalog,dynamic,requested,refs=[],astral=false){
 const choices=attackAbilityChoices(a,w,mode,catalog,refs,dynamic,astral);
 if(requested&&!choices.includes(requested))throw Error("Caratteristica non consentita per questa arma.");
 return requested||choices.reduce((best,k)=>(mod(a,k,dynamic)??-99)>(mod(a,best,dynamic)??-99)?k:best,choices[0]);
}
function heavyArmor(a,catalog,dynamic){
 if(dynamic?.status==="ready"&&dynamic.rows?.some(r=>r.kind==="armor"&&r.armorCategory==="heavy"))return true;
 const held=equipmentState(a).armor;
 return Boolean(held&&(catalog?.gear||[]).some(r=>r.kind==="armor"&&norm(r.name)===norm(held.name)&&r.armorCategory==="heavy"));
}
export function recklessAdvantage(a,w,input,catalog,dynamic,refs=[]){
 const own=input.channel!=="reaction"||input.reactionOutside===false;
 return level(a,"barbarian",refs)>=2&&own&&input.mode==="melee"&&(!w||isWeaponMelee(w))&&attackAbility(a,w,input.mode,catalog,dynamic,input.ability,refs,input.astralArms)==="for"&&classState(a).marks.reckless===turnState(a).round;
}
export function weaponAttackProfile(a,w,input,catalog,dynamic,refs=[]){
 const {mode,grip="one",outcome="hit",bonusFeature="",attackExtra=0,damageExtra=0,targetCreature=true}=input;
 const ability=attackAbility(a,w,mode,catalog,dynamic,input.ability,refs,input.astralArms),abilityBonus=mod(a,ability,dynamic);
 if(abilityBonus===null)return null;
 const n=Number(a.livello);if(!bounded(n,1,20))return null;
 const prof=!w||weaponProficient(a,w,refs)?2+Math.floor((n-1)/4):0;
 const wildBarbBonus=wildBarbBolsterDie(a,"attack",input.wildBarbDie,refs);
 const dynamicRows=dynamic?.status==="ready"?dynamic.rows?.filter(r=>r.kind==="weapon"&&norm(r.name)===norm(w?.name))??[]:[];
 const equipped=dynamicRows.length===1&&!w?.pactWeapon?dynamicRows[0]:null;
 const natural=!w&&mode==="melee"?alterSelfNatural(a):null;
 const dragonClaws=input.dragonClaws===true;
 if(dragonClaws&&(w||mode!=="melee"||!racialTalent(a,"dragon-hide",refs)||natural||input.astralArms===true))throw Error("Pelle di Drago: scegli gli artigli soltanto come colpo senz’armi, senza un’altra forma di arma naturale.");
 const pactMagic=w?.pactWeapon?pactBladeAttackBonus(a,w,dynamic,refs):null;
 const existingMagic=natural?1:w?.armorMagicBonus??pactMagic?.bonus??equipped?.weaponBonus??0,sharpen=existingMagic>0?0:sharpenBonus(a,w,refs),magic=existingMagic+sharpen;
 const style=fightingStyleAttack(a,w,mode,grip,catalog,bonusFeature,refs);
 const barbarian=level(a,"barbarian",refs),monk=level(a,"monk",refs);
 const rage=barbarian&&classState(a).active.rage&&!heavyArmor(a,catalog,dynamic)&&ability==="for"&&(mode==="melee"&&(!w||isWeaponMelee(w))||giantThrownRage(a,w,{mode,ability},refs))?(barbarian>=16?4:barbarian>=9?3:2):0;
 let base=w?.damageDice??equipped?.dice??(!w?(grappleTalent(a,"tavern-brawler",refs)?"1d4":"1"):null),type=w?.damageType??equipped?.damageType??(!w?"contundente":null);
 const unarmedDie=!w&&mode==="melee"?unarmedStyleDie(a,catalog,dynamic,refs):0;if(unarmedDie)base="1d"+unarmedDie;
 if(natural){base="1d6";type=natural;}
 if(dragonClaws){base="1d4";type="tagliente";}
 const versatile=norm(w?.properties).match(/versatile\s*\(([1-9]\d?d[1-9]\d?)\)/);
 if(versatile&&grip==="two"&&mode==="melee")base=versatile[1];
 if(bonusFeature==="double-blade"&&w?.doubleBlade){base="1d4";type="tagliente";}
 if(bonusFeature==="polearm-master"){base="1d4";type="contundente";}
 if(w?.psychicBlade&&bonusFeature==="psychic-blade")base="1d4";
 if(w?.giantInfused||w?.wildBarbInfused)type=w.damageType;
 if(astralAttackAvailable(a,w,mode,input.astralArms,refs)){type="forza";}
 if(elementalFangsStrike(a,w,input,refs))type="fuoco";
 const draconic=dragonStrikeType(a,w,mode,input.dragonStrikeType,refs);if(draconic)type=draconic;
 if(monk&&canUseMartialArts(a,w,mode,catalog)&&bonusFeature!=="polearm-master"){
  const die=monk>=17?10:monk>=11?8:monk>=5?6:4,old=dice(base);
  if(!old||die>old.sides*old.count)base="1d"+die;
 }
 const weaponDice=dice(base),critical=outcome==="critical";
 const graveTouch=input.graveTouch&&outcome!=="miss"?graveTouchPlan(a,{selected:true,outcome,outside:input.channel==="reaction"&&input.reactionOutside===true,creature:targetCreature,die:weaponDice?.sides,conflicting:Boolean(input.damageTypeOverride)},refs):null;if(graveTouch)type=graveTouch.type;else if(input.damageTypeOverride==="forza")type="forza";
 const meleeWeaponCrit=critical&&mode==="melee"&&Boolean(w&&isWeaponMelee(w)),savage=meleeWeaponCrit&&halfOrc2014(a,refs);
 const count=weaponDice?weaponDice.count*(critical?2:1)+(graveTouch?.extraDice??0)+(meleeWeaponCrit&&barbarian>=9?(barbarian>=17?3:barbarian>=13?2:1):0)+(savage?1:0)+(piercerCriticalDie(a,graveTouch?.type??input.damageTypeOverride??type,critical)?1:0):0;
 const offhand=style.addOffhandAbility?abilityBonus:Math.min(0,abilityBonus);
 const damageModifier=offhand+magic+style.damage+rage+damageExtra+(mode==="melee"&&w&&isWeaponMelee(w)?auraHateBonus(a,refs,dynamic):0)+songOfVictory(a,w,input,refs,dynamic)+hexCurseBonus(a,input.hexTarget,refs);
 // 2014 PHB: Improved Divine Smite is a hit with a melee weapon,
 // distinct from a melee weapon attack (the expendable Divine Smite).
 // A thrown melee weapon qualifies, a ranged weapon/unarmed strike/miss does not.
 const smite=targetCreature!==false&&outcome!=="miss"&&level(a,"paladin",refs)>=11&&isWeaponMelee(w)&&(mode==="melee"||mode==="ranged"&&w?.thrown===true)?(critical?"2d8":"1d8"):null;
 const smiteType=smite&&input.damageTypeOverride==="forza"?"forza":"radioso";
 const lifedrinker=targetCreature!==false&&outcome!=="miss"?lifedrinkerBonus(a,w,refs,dynamic):0;
 const roll=weaponDice?count+"d"+weaponDice.sides:/^\d$/.test(String(base))?String(base):null;
 const formula=roll?roll+(damageModifier>=0?"+":"")+damageModifier+(type?" "+type:"")+(smite?" + "+smite+" "+smiteType:"")+(lifedrinker?" + "+lifedrinker+" necrotico":""):null;
 return {ability,proficiency:prof,...(dragonClaws?{dragonClaws:true}:{}),...(graveTouch?{graveTouch}:{}),attackModifier:abilityBonus+prof+magic+style.attack+attackExtra+wildBarbBonus+sacredWeaponBonus(a,w,refs),damageModifier,damageFormula:formula,damageType:type,diceCount:count,die:weaponDice?.sides??null,flat:weaponDice?0:/^\d$/.test(String(base))?Number(base):null,reroll:style.rerollWeaponDice,styleNotes:[...style.notes,...(wildBarbBonus?["Magia Corroborante: +"+wildBarbBonus]:[]),...(natural?["Alterare Se Stesso: +1, arma naturale magica"]:[]),...(sharpen?["Affilare la Lama: +"+sharpen+" al tiro e ai danni"]:[]),...(savage&&weaponDice?["Attacchi Selvaggi: +1 dado dell’arma"]:[]),...(weaponDice&&piercerCriticalDie(a,graveTouch?.type??input.damageTypeOverride??type,critical)?["Stile Penetrante: +1 dado al critico"]:[])],rageBonus:rage,lifedrinker,forgeBlessed:equipped?.forgeBlessed===true,improvedSmite:smite,...(smite?{improvedSmiteType:smiteType}:{})};
}
export function resolveWeaponDice(profile,rolls,rerolls={}){
 if(!profile||Array.isArray(rerolls)||!rerolls||typeof rerolls!=="object"||!Array.isArray(rolls)||rolls.length!==profile.diceCount||rolls.some(n=>!bounded(n,1,profile.die)))throw Error("Indica tutti i dadi effettivi dell’arma.");
 if(profile.flat===null&&profile.diceCount===0)throw Error("Danno dell’arma non verificato.");
 const values=[...rolls];
 for(const [index,newRoll] of Object.entries(rerolls)){
  const i=Number(index);
  if(!profile.reroll||!bounded(i,0,values.length-1)||![1,2].includes(values[i])||!bounded(newRoll,1,profile.die))throw Error("Puoi ritirare una sola volta soltanto i dadi dell’arma che mostrano 1 o 2.");
  values[i]=newRoll;
 }
 return {values,total:Math.max(0,values.reduce((sum,n)=>sum+n,0)+(profile.flat??0)+profile.damageModifier),...(profile.improvedSmite?{additional:profile.improvedSmite+" "+(profile.improvedSmiteType??"radioso")}:{})};
}

// Automatically record the separate dice source on every eligible hit. The
// numbers are actual table dice, not generated or silently invented.
export function resolveImprovedSmite(profile,rolls,outcome){
 const count=outcome!=="miss"&&profile?.improvedSmite?Number(profile.improvedSmite[0]):0;
 if(!count){if(rolls!==undefined)throw Error("Punizione Divina Migliorata non disponibile per questo colpo.");return null;}
 const type=profile.improvedSmiteType??"radioso";
 if(rolls===undefined)return {dice:count,type};
 if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(n=>!bounded(n,1,8)))throw Error("Registra tutti i d8 effettivi della Punizione Divina Migliorata.");
 return {dice:count,type,rolls:[...rolls],total:rolls.reduce((sum,n)=>sum+n,0)};
}
export function validImprovedSmiteEvent(row){
 const p=row.improvedSmite;
 return Boolean(p&&row.meleeWeapon&&row.targetCreature!==false&&["hit","critical"].includes(row.outcome)&&p.dice===(row.outcome==="critical"?2:1)&&["radioso","forza"].includes(p.type)&&(!Object.hasOwn(p,"rolls")&&!Object.hasOwn(p,"total")||Array.isArray(p.rolls)&&p.rolls.length===p.dice&&p.rolls.every(n=>bounded(n,1,8))&&p.total===p.rolls.reduce((sum,n)=>sum+n,0)));
}

// Reroll the entire weapon-damage dice pool; the ability modifier and
// separate damage sources (e.g. Improved Divine Smite) are not rerolled.
export function resolveSavageWeaponDice(profile,original,originalRerolls,alternate,alternateRerolls,choice){
 if(!["first","second"].includes(choice)||!profile?.diceCount)throw Error("Scegli quale risultato dei dadi dell’arma conservare.");
 const first=resolveWeaponDice(profile,original,originalRerolls),second=resolveWeaponDice(profile,alternate,alternateRerolls);
 return {...(choice==="first"?first:second),savageAttacker:{first:first.values,second:second.values,choice}};
}
