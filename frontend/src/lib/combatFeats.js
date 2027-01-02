import {banePenalty} from "./baneSpellRules";
import {selfShrouded,endSelfShroud} from "./shroudSpellRules";
import {heldWeaponTarget} from "./holdMonsterRules";
import {underwaterAttackFacts} from "./underwaterCombat";
import {gunnerKnown,poisonerKnown} from "./tableCombatFeats";
import {planarFlareEffects} from "./planarFeats";
import {preciseStrikeAvailable} from "./solamniaFeats";
import {giantCloudInvisible} from "./giantFeatRules";
import {skulkerAvailable} from "./skulkerRules";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {monkStunAdvantage} from "./monkStunRules";
import {unseenTargetDisadvantage} from "./rangerBaseRules";
import {echoInfo} from "./echoKnight";
import {gloryCounter} from "./tashaPaladinOaths";
import {tidesAvailable,wildPoisoned,wildInvisible} from "./wildSorcery";
import {specialty} from "./artificerSpecialties";
import {cavalier,holdLine} from "./cavalier";
import {clericDomainTraining} from "./clericDomainRules";
import {soulVengeanceAvailable} from "./paladinOathRules";
import {grappleTalent} from "./grappleMountFeats";
import {retaliationAvailable} from "./berserkerRules";
import {opportunistAvailable} from "./shadowMonk";
import {kenseiWeapon} from "./kensei";
import {hunterChoice} from "./hunterRules";
import {monsterSlayer,slayerPrey} from "./monsterSlayer";
import {combatArmorClass} from "./warMagic";
import {battleManeuverAvailable} from "./battleMaster";
import {equippedInfusion} from "./artificerInfusions";
import {pactBlade,pactBladeIsHeld} from "./warlockPacts";
// Factual 2014 combat-feat choices, using the reviewed weapon catalogue.
// A selection is made before rolling; outcome and target circumstances are
// recorded afterwards. No rule eligibility is asserted by the player.
import {hasAdvanceFeat} from "./abilityAdvance";
import {gameClassContexts} from "./classFeatures";
import {equipmentState} from "./characterEquipment";
import {ownedWeapons,isWeaponMelee,isWeaponRanged} from "./classPlayCatalog";
import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {orcFuryReactionAvailable} from "./orcishFury";
import {fadeAwayInvisible} from "./fadeAwayRules";
import {classIncapacitated} from "./classFeatures";
const has=(a,id)=>gameRuleset(a)==="2014"&&hasAdvanceFeat(a,id);
const name=w=>norm(w?.name).replace(/[’']/g," ");
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/):[];
const polearmBonus=new Set(["alabarda","falcione","bastone ferrato","lancia"]);
const polearmReach=new Set([...polearmBonus,"picca"]);
const handCrossbow=w=>["balestra a mano","balestra leggera a mano","balestra da mano"].includes(name(w));
export function weaponProficient(a,w,refs=[]){
 if(!w)return false;
 if(w.armorWeapon&&specialty(a,"armorer",refs))return true;
 if(w.improvised)return grappleTalent(a,"tavern-brawler",refs);
 if(w.pactWeapon)return pactBladeIsHeld(a,w,refs);
 if(kenseiWeapon(a,w,refs))return true;
 const n=name(w),category=w.category||"",simple=category.startsWith("semplice_"),martial=category.startsWith("guerra_");
 const tokens=list(a.competenze_armi).map(v=>norm(typeof v==="string"?v:v?.nome??v?.name).replace(/[’']/g," "));
 if(w.firearm)return gunnerKnown(a,refs)||tokens.some(t=>t===n||["armi da fuoco","tutte le armi","tutte"].includes(t));
 if(tokens.some(t=>t===n||t==="tutte le armi"||t==="tutte"||simple&&/armi semplici/.test(t)||martial&&/\b(?:da guerra|marziali)\b/.test(t)))return true;
 const contexts=gameClassContexts(a,refs),first=contexts[0]?.id;
 if(martial&&specialty(a,"smith",refs))return true;
 if(martial&&clericDomainTraining(a,refs).weapons.includes("Armi da guerra"))return true;
 // A later class grants its multiclass proficiencies, not its starting list.
 // PHB 2014 multiclass table and the Artificer multiclass rule in Tasha.
 if(contexts.some(c=>["barbarian","fighter","paladin","ranger"].includes(c.id)||c.id==="bard"&&c.edition==="2014"&&c.level>=3&&c.sub==="collegio del valore"||c.id==="warlock"&&c.sub==="lama del sortilegio"||c.id==="cleric"&&["dominio della guerra","dominio della tempesta"].includes(c.sub)))return true;
 if(simple&&(contexts.some(c=>["monk","warlock"].includes(c.id))||first==="artificer"))return true;
 if(first==="cleric"&&simple)return true;
 if(["bard","rogue"].includes(first)&&(simple||["balestra a mano","spada lunga","stocco","spada corta"].includes(n)))return true;
 if(contexts.some(c=>c.id==="bard"&&c.edition==="2014"&&c.level>=3&&c.sub==="collegio delle spade")&&n==="scimitarra")return true;
 if(first==="monk"&&n==="spada corta")return true;
 if(contexts.some(c=>c.id==="monk")&&n==="spada corta")return true;
 if(["wizard","sorcerer"].includes(first)&&["pugnale","dardo","fionda","bastone ferrato","balestra leggera"].includes(n))return true;
 if(first==="druid"&&["randello","pugnale","giavellotto","mazza","bastone ferrato","scimitarra","falcetto","fionda","lancia","dardo"].includes(n))return true;
 return false;
}
function heldWeapons(a,context,catalog){
 try{
  const equipped=equipmentState(a);
  const blade=pactBlade(a,catalog);
  return [...Object.entries(equipped).filter(([slot,r])=>["main","off"].includes(slot)&&r.type==="weapon").flatMap(([slot,r])=>{
   const w=ownedWeapons(a,catalog,context).find(x=>name(x)===norm(r.name).replace(/[’']/g," "));
   return w?[{slot,w}]:[];
  }),...(blade?[{slot:blade.pactSlot,w:blade}]:[])];
 }catch{return [];}
}
// Loading applies to all verified weapons with the property, not merely
// firearms. Crossbow Expert and Gunner affect their own weapons only;
// Repeating Shot must be the actual uniquely bound, attuned item in hand.
export function weaponLoadingApplies(a,w,refs=[]){
 if(!w)return false;
 // Preserve the existing firearm restriction for other editions.
 if(w.source?.edition!=="2014"||gameRuleset(a,refs)!=="2014")return Boolean(w.firearm&&w.loading&&!gunnerKnown(a,refs));
 if(!(w.loading===true||/\b(?:ricarica|loading)\b/i.test(w.properties??"")))return false;
 const n=name(w);if(w.firearm&&gunnerKnown(a,refs)||has(a,"crossbow-expert")&&(/\bbalestra\b/.test(n)||/\bcrossbow\b/.test(n))&&weaponProficient(a,w,refs))return false;
 try{const held=Object.entries(equipmentState(a)).filter(([s,r])=>["main","off"].includes(s)&&r.type==="weapon").map(([slot,r])=>({...r,slot})),matches=held.filter(r=>norm(r.name)===norm(w.name));if(matches.length===1){const infusion=equippedInfusion(a,matches[0],held);if(infusion?.key==="colpo ripetuto"&&(!infusion.attune||infusion.attuned===true))return false;}}catch{}
 return true;
}
export function usesCombatFeats(a){return ["poisoner","gunner","great-weapon-master","sharpshooter","polearm-master","crossbow-expert","sentinel","savage-attacker","charger","mage-slayer","orcish-fury","fade-away","dragon-hide"].some(k=>has(a,k));}
export function powerAttackOptions(a,w,mode){
 if(!weaponProficient(a,w))return [];
 return [...(has(a,"great-weapon-master")&&mode==="melee"&&isWeaponMelee(w)&&w.heavy?["great-weapon-master"]:[]),...(has(a,"sharpshooter")&&mode==="ranged"&&isWeaponRanged(w)?["sharpshooter"]:[])];
}
export function combatFeatReactionOptions(a,context,catalog){
 const held=heldWeapons(a,context,catalog).map(r=>r.w);
 const opts=[{key:"leave",label:"Un nemico visibile esce dalla portata"}];
 if(echoInfo(a)?.state.echoes.length&&!echoInfo(a).state.avatar)opts.push({key:"echo-leave",label:"Eco · creatura visibile si allontana di almeno 1,5 m"});
 if(orcFuryReactionAvailable(a))opts.push({key:"orc-fury-reaction",label:"Furia Orchesca · reazione dopo Resistenza Implacabile",weaponRequired:true});
 if(gloryCounter(a))opts.push({key:"glory-counter",label:"Difesa Gloriosa · contrattacco già pagato",weaponRequired:true});
 if(cavalier(a)?.level>=10)opts.push({key:"cavalier-move",label:"Mantenere la Posizione · creatura si muove di almeno 1,5 m entro portata",weaponRequired:true});
 if(soulVengeanceAvailable(a))opts.push({key:"soul-vengeance",label:"Anima di Vendetta · bersaglio del voto effettua un attacco",weaponRequired:true});
 if(retaliationAvailable(a))opts.push({key:"retaliation",label:"Ritorsione · creatura entro 1,5 m ti ha danneggiato"});
 if(opportunistAvailable(a))opts.push({key:"shadow-opportunist",label:"Opportunista · creatura entro 1,5 m colpita da un altro"});
 if(hunterChoice(a,"giant"))opts.push({key:"giant-slayer",label:"Uccisore di Giganti · una creatura almeno Grande ti attacca",weaponRequired:true});
 if(monsterSlayer(a)?.level>=15&&slayerPrey(a))opts.push({key:"slayer-counter",label:"Contrattacco dell’Uccisore · la preda impone un tiro salvezza",weaponRequired:true});
 if(battleManeuverAvailable(a,catalog,"brace")){const ids=held.filter(isWeaponMelee).map(w=>w.id);if(ids.length)opts.push({key:"brace",label:"Preparazione · una creatura entra nella portata dell’arma impugnata",weaponIds:ids,weaponRequired:true});}
 if(battleManeuverAvailable(a,catalog,"riposte"))opts.push({key:"riposte",label:"Replica · una creatura ti manca con un attacco in mischia"});
 if(has(a,"polearm-master")){
  const ids=held.filter(w=>polearmReach.has(name(w))).map(w=>w.id);
  if(ids.length)opts.push({key:"enter",label:"Un nemico entra nella portata dell’arma su asta",weaponIds:ids});
 }
 if(has(a,"mage-slayer"))opts.push({key:"mage-slayer",label:"Sterminatore di Maghi · creatura entro 1,5 m lancia un incantesimo"});
 if(has(a,"sentinel"))opts.push({key:"disengage",label:"Un nemico visibile esce dalla portata dopo Disimpegno"},{key:"ally-attacked",label:"Creatura entro 1,5 m attacca un altro bersaglio senza Sentinella",weaponRequired:true});
 return opts;
}
export function combatFeatBonusOptions(a,context,catalog,entries,turn){
 if(turn.bonus)return [];
 const weapons=ownedWeapons(a,catalog,context),held=heldWeapons(a,context,catalog).map(r=>r.w),opts=[];
 if(has(a,"great-weapon-master")&&entries.some(r=>r.mode==="melee"&&r.meleeWeapon&&!(r.channel==="reaction"&&r.reactionOutside)&&(r.outcome==="critical"||r.targetDropped===true&&r.targetCreature!==false))){
  const ids=weapons.filter(isWeaponMelee).map(w=>w.id);
  if(ids.length)opts.push({key:"great-weapon-master",label:"Maestro d’Armi Possenti",weaponIds:ids,mode:"melee"});
 }
 if(chargerAvailable(a))opts.push({key:"charger",label:"Carica",mode:"melee"});
 const actionEntries=entries.filter(r=>!r.channel||r.channel==="action");
 if(!turn.attackAction||!actionEntries.length)return opts;
 const doubleBlade=weapons.filter(w=>w.doubleBlade&&w.twoHanded&&actionEntries.some(r=>norm(r.weapon)===norm(w.name)&&r.mode==="melee"));if(doubleBlade.length)opts.push({key:"double-blade",label:"Scimitarra a due lame · attacco bonus",weaponIds:doubleBlade.map(w=>w.id),mode:"melee"});
 if(has(a,"polearm-master")){
  // At least one Attack action used only a single eligible polearm.
  const groups=new Map();
  for(const r of actionEntries){const k=r.attackActionIndex??1;groups.set(k,[...(groups.get(k)||[]),r]);}
  const eligible=held.flatMap(w=>{const group=[...groups.entries()].reverse().find(([,g])=>polearmBonus.has(name(w))&&g.every(r=>norm(r.weapon)===norm(w.name)&&r.mode==="melee"));return group?[{id:w.id,group:group[0]}]:[];});
  if(eligible.length)opts.push({key:"polearm-master",label:"Maestro delle Armi su Asta",weaponIds:eligible.map(w=>w.id),groups:Object.fromEntries(eligible.map(w=>[w.id,w.group])),mode:"melee"});
 }
 if(has(a,"crossbow-expert")&&actionEntries.some(r=>r.oneHanded===true)){
  // Ammunition still needs a free hand; the feat removes Loading, not Ammunition.
  let hands={};try{hands=equipmentState(a);}catch{}
  const blade=pactBlade(a,catalog),occupied={...hands,...(blade?{[blade.pactSlot]:{name:blade.name}}:{})};
  const ids=held.filter(w=>{if(!handCrossbow(w))return false;if(!occupied.main||!occupied.off)return true;const entry=Object.values(hands).find(r=>r.type==="weapon"&&norm(r.name)===norm(w.name));const infusion=entry?equippedInfusion(a,entry,Object.values(hands)):null;return infusion?.key==="colpo ripetuto"&&(!infusion.attune||infusion.attuned===true);}).map(w=>w.id);
  if(ids.length)opts.push({key:"crossbow-expert",label:"Esperto di Balestre",weaponIds:ids,mode:"ranged"});
 }
 return opts;
}
export function combatFeatAttackFacts(a,w,input,outcome,externalRoll,extraAdvantage=false){
 const mode=input.mode,power=input.powerAttack??"",range=input.rangeBand??"normal",cover=input.cover??"none";
 if(power&&!powerAttackOptions(a,w,mode).includes(power))throw Error("Attacco potente non consentito con questa arma o competenza.");
 if(!["normal","long"].includes(range)||!["none","half","three-quarters","full"].includes(cover)||range==="long"&&mode!=="ranged")throw Error("Distanza o copertura non valida.");
 if(cover==="full"||input.unseenTarget===true&&input.blindCover===true)throw Error("Il bersaglio ha copertura totale.");
 if(input.adjacentThreat!==undefined&&typeof input.adjacentThreat!=="boolean")throw Error("Circostanza del tiro non valida.");
 const versatile=norm(w?.properties).includes("versatile");
 if(input.grip!==undefined&&!["one","two"].includes(input.grip))throw Error("Impugnatura non valida.");
 if(w?.twoHanded&&input.grip==="one")throw Error("L’arma richiede due mani.");
 const oneHanded=Boolean(w&&!w.twoHanded&&(!versatile||input.grip==="one"));
 const sharpshooter=has(a,"sharpshooter")&&mode==="ranged"&&Boolean(w),crossbow=has(a,"crossbow-expert");
 if(input.tides===true&&!tidesAvailable(a))throw Error("Onde di Caos non disponibile.");
 const stun=Boolean(input.monkStunnedTarget&&input.targetCreature!==false&&monkStunAdvantage(a,input.monkStunnedTarget));
 if(input.monkStunnedTarget&&!stun)throw Error("Scegli una creatura effettivamente stordita.");
 const exhausted=exhaustionAttackDisadvantage(a,input.sourceRefs);
 const held=heldWeaponTarget(a,input);
 const aquatic=underwaterAttackFacts(a,w,input,input.sourceRefs);if(aquatic.autoMiss&&outcome!=="miss"&&outcome!=="")throw Error("In acqua, oltre la gittata normale, il tiro manca automaticamente.");
 const advantage=Boolean(held)||stun||planarFlareEffects(a).attackAdvantage||Boolean(input.solamniaPrecise&&preciseStrikeAvailable(a,{weapon:w,creature:input.targetCreature!==false,outside:input.channel==="reaction"&&input.reactionOutside===true}))||Boolean(input.skulkerHidden&&skulkerAvailable(a)&&w&&isWeaponRanged(w)&&input.mode==="ranged")||externalRoll==="advantage"||extraAdvantage||input.tides===true||(selfShrouded(a)||wildInvisible(a)||fadeAwayInvisible(a)||giantCloudInvisible(a))&&input.shadowSeen!==true,disadvantage=input.armorTrainingDisadvantage===true||aquatic.disadvantage||exhausted||externalRoll==="disadvantage"||unseenTargetDisadvantage(a,input)||wildPoisoned(a)||range==="long"&&!sharpshooter||mode==="ranged"&&input.adjacentThreat===true&&!crossbow&&!gunnerKnown(a);
 const notes=[];
 if(input.armorTrainingDisadvantage===true)notes.push("Armatura o scudo senza competenza");
 if(aquatic.freedom)notes.push("Libertà di Movimento: nessuna penalità subacquea");
 if(aquatic.autoMiss)notes.push("Attacco subacqueo oltre gittata normale: mancato automatico");
 else if(aquatic.disadvantage)notes.push("Combattimento subacqueo: svantaggio");
 if(gunnerKnown(a)&&mode==="ranged"&&input.adjacentThreat)notes.push("Pistolero: nessuno svantaggio dalla vicinanza");
 if(gunnerKnown(a)&&w?.firearm&&w.loading)notes.push("Pistolero: proprietà Ricarica ignorata");
 if(poisonerKnown(a)&&norm(w?.damageType)==="veleno")notes.push("Maestria dei Veleni: resistenza ignorata, non immunità.");
 if(stun)notes.push("Bersaglio stordito");if(held)notes.push("Bersaglio paralizzato");
 if(planarFlareEffects(a).attackAdvantage)notes.push("Furia del Bagliore Caotico");
 if(exhausted)notes.push("Indebolimento: svantaggio al tiro per colpire");
 if(power)notes.push("−5 al tiro per colpire"+(outcome!=="miss"?" · +10 danni":""));
 if(sharpshooter&&range==="long")notes.push("Tiratore Scelto: nessuno svantaggio da gittata lunga");
 if(sharpshooter&&cover!=="none")notes.push("Tiratore Scelto: copertura ignorata");
 if(crossbow&&mode==="ranged"&&input.adjacentThreat)notes.push("Esperto di Balestre: nessuno svantaggio dalla vicinanza");
 if(crossbow&&w&&name(w).startsWith("balestra")&&weaponProficient(a,w))notes.push("Ricarica ignorata");
 const targetDropped=input.targetDropped===true;
 if(targetDropped&&outcome==="miss")throw Error("Un attacco mancato non può ridurre il bersaglio a 0 PF.");
 if(targetDropped&&input.targetCreature===false)throw Error("Il bersaglio ridotto a 0 PF deve essere una creatura, non un oggetto.");
 const baseRoll=advantage&&disadvantage?"normal":advantage?"advantage":disadvantage?"disadvantage":"normal";
 if(input.clockBalance===true&&baseRoll==="normal")throw Error("Ripristino dell’Equilibrio richiede vantaggio o svantaggio.");
 const facts={oneHanded,...(held?{heldMonsterTarget:held.target,heldMonsterDistance:held.distance}:{}),...(exhausted?{exhaustionDisadvantage:true}:{}),...(stun?{monkStunnedTarget:input.monkStunnedTarget}:{}),roll:input.clockBalance===true?"normal":baseRoll,...(input.clockBalance===true?{balanceOriginal:baseRoll}:{}),...(targetDropped?{targetDropped:true}:{}),...(power?{powerAttack:power,attackModifier:-5,damageBonus:outcome==="miss"?0:10}:{}),...(cover!=="none"&&!sharpshooter?{coverBonus:cover==="half"?2:5}:{}),...(notes.length?{featNotes:notes}: {})};
 const bane=banePenalty(a,"attack",input.baneDie,{preview:true});if(bane){facts.attackModifier=(facts.attackModifier??0)+bane;facts.featNotes=[...(facts.featNotes??[]),"Anatema: "+bane];}
 return facts;
}
export function sentinelStops(a,trigger,outcome){return holdLine(a,trigger,outcome)||has(a,"sentinel")&&["leave","enter","disengage","echo-leave"].includes(trigger)&&outcome!=="miss";}

export function shieldMasterBonus(a,dynamic){
 if(!has(a,"shield-master")||classIncapacitated(a)||dynamic?.status!=="ready")return null;
 const shield=dynamic.rows?.find(r=>r.kind==="shield"&&["main","off"].includes(r.slot)&&Number.isInteger(r.shield)&&r.shield>0);
 return shield?shield.shield+(Number.isInteger(shield.extraAc)?shield.extraAc:0):null;
}
export function shieldMasterShoveAvailable(a,dynamic){
 return shieldMasterBonus(a,dynamic)!==null&&turnState(a).attackAction===true&&!actionBlock(a,"bonus");
}
export function shieldMasterShove(a,dynamic,{distance,sizeDifference,outcome}={}){
 if(!shieldMasterShoveAvailable(a,dynamic))throw Error("La spinta richiede lo scudo impugnato, l’azione Attacco e un’azione bonus disponibile.");
 if(distance===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>1.5||![-4,-3,-2,-1,0,1].includes(Number(sizeDifference))||sizeDifference===undefined||sizeDifference===null||sizeDifference===""||!["push","prone","failure"].includes(outcome))throw Error("La creatura deve trovarsi entro 1,5 m e non superare di più di una taglia il personaggio.");
 const patch=consumeTurnAction(a,"bonus");
 return {...patch,...endSelfShroud(a),turno_gioco:{...patch.turno_gioco,shieldShove:outcome}};
}
export function defensiveDuelistAC(a,catalog,refs=[],dynamic){
 if(!has(a,"defensive-duelist")||!(Number(dynamic?.status==="ready"?dynamic.scores?.des??a.des:a.des)>=13)||classIncapacitated(a))return null;
 const context=gameClassContexts(a,refs).find(c=>c.edition==="2014");
 if(!context||!heldWeapons(a,context,catalog).some(({w})=>w.finesse&&weaponProficient(a,w,refs)))return null;
 const level=Number(a.livello),ac=combatArmorClass(a,refs,dynamic);
 if(!Number.isInteger(level)||level<1||level>20||!Number.isInteger(ac)||ac<1)return null;
 return {ac,bonus:2+Math.floor((level-1)/4)};
}

// The reaction pool has at most one use before the next personal turn.
// Keep that outside-turn use distinct from use during the actor's own turn.
export function savageAttackerAvailable(a,w,mode,outcome,channel,external,entries=[]){
 if(!has(a,"savage-attacker")||!w||!isWeaponMelee(w)||mode!=="melee"||outcome==="miss"||classIncapacitated(a))return false;
 const outside=channel==="reaction"&&external===true;
 return !entries.some(r=>r.savageAttacker&&Boolean(r.channel==="reaction"&&r.reactionOutside)===outside);
}

export function chargerAvailable(a){return has(a,"charger")&&!classIncapacitated(a)&&turnState(a).dashAction===true&&!actionBlock(a,"bonus");}
export function chargerDistance(value){
 if(value===undefined||value===null||String(value).trim()===""||!Number.isFinite(Number(value))||Number(value)<0||Number(value)>1000)throw Error("Indica i metri percorsi in linea retta immediatamente prima dell’azione bonus.");
 return Number(value);
}
export function chargerDamage(value,outcome){return chargerDistance(value)>=3&&outcome!=="miss"?5:0;}
export function chargerShove(a,{straightDistance,distance,sizeDifference,outcome,pushMeters}={}){
 if(!chargerAvailable(a))throw Error("Carica richiede l’azione Scatto e un’azione bonus disponibile.");
 const straight=chargerDistance(straightDistance),maxPush=straight>=3?3:1.5;
 if(distance==null||String(distance).trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>1.5||sizeDifference==null||String(sizeDifference).trim()===""||![-4,-3,-2,-1,0,1].includes(Number(sizeDifference))||!["push","prone","failure"].includes(outcome))throw Error("Bersaglio della spinta non valido.");
 const pushed=outcome==="push"?(pushMeters==null||pushMeters===""?maxPush:Number(pushMeters)):0;
 if(!Number.isFinite(pushed)||pushed<0||pushed>maxPush||outcome==="push"&&straight<3&&pushed!==1.5)throw Error("Distanza della spinta non consentita.");
 const patch=consumeTurnAction(a,"bonus");
 return {turno_gioco:{...patch.turno_gioco,chargerShove:{outcome,pushed,straightDistance:straight}}};
}


export function mageSlayerWithin(a,distance){
 if(!has(a,"mage-slayer")||distance===null||distance===undefined||String(distance).trim()==="")return false;
 const n=Number(distance);return Number.isFinite(n)&&n>=0&&n<=1.5;
}
// The DM's target and final damage are facts; the app derives the target's
// concentration check DC and disadvantage without rolling it for the target.
export function mageSlayerConcentration(a,damage){
 if(!has(a,"mage-slayer"))return null;
 const n=Number(damage);
 if(damage===null||damage===undefined||String(damage).trim()===""||!Number.isInteger(n)||n<1||n>9999)return null;
 return {dc:Math.max(10,Math.floor(n/2)),mode:"disadvantage"};
}
