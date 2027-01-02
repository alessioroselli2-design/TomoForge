import {chooseDivineAffinity,divineAffinityKnown,divineReplacementOptions,markDivineOrdinaryReplacement} from "./sorcererOrigins";
import {automaticClassSpell} from "./spellLearningRules";
import {favoredGodsAvailable} from "./favoredGods";
import {zealotWarriorOfGods,zealotMaterialWaiverOptions} from "./worldPassiveRules";
import {rageBeyondDeathFromContexts} from "./zealotRules";
import {longDeathInfo} from "./longDeathMonk";
import {swashbuckler,avoidMeleeRetaliation} from "./swashbuckler";
import {masterDuelistAvailable} from "./masterDuelist";
import {samuraiDeathEligible,samuraiDeathAvailable,samuraiTrainingOptions} from "./samuraiDeath";
import {jumpPlan} from "./movementRules";
import {clericStrikeAvailable} from "./clericDomainRules";
import {markInfusionDeathTransition,elapseInfusionDeath,roundsPerDay} from "./infusionDeathFade";
import {artificerMagicItemTraining,artificerCraftingQuote} from "./magicItemTraining";
import {heldArtificerTool} from "./artificerTools";
import {rightToolOptions,storedSpellInfo,storingSpellOptions,soulArtificeSave,soulArtificeOptions} from "./artificerBase";
import {tinkeringDetail} from "./artificerInfusions";
import {resolveCheck} from "./checkRules";
import {druidComponentPlan} from "./beastSpellRules";
import {druidNaturalAge} from "./worldPassiveRules";
import {blessedStrikesChoose,blessedStrikesEnabled} from "./blessedStrikes";
import {spellTrainingClassOptions} from "./spellTrainingFeats";
import {rangerOption,rangerOptionalInfo,setRangerOption,rangerPrimalGrant,primalSpells} from "./optionalRanger";
import {deftExplorerInfo,deftRoving,toggleDeftExplorer} from "./deftExplorer";
import {druidicFocusCasters} from "./druidicFocusRules";
import {rangerExploration,chooseRangerEnemy,chooseRangerTerrain,rangerFavoredEnemy,rangerTravelBenefits} from "./rangerExploration";
import {monkTimelessBody} from "./monkPassiveRules";
import {emptyBodyInfo,emptyBodyProjectionPlan} from "./emptyBodyMonk";
import {monkOptionalInfo,monkOption,setMonkOption} from "./optionalMonk";
import {starryEligibility,starryDiceCount,cosmicOmenAvailable,cosmicOmenPool} from "./starryForm";
import {pactOptions} from "./warlockPacts";
import {invocationClassLimit} from "./warlockInvocations";
import {chooseGenie} from "./geniePatron";
import {knownSpell} from "./characterLivingCards";
import {spellIdentityName,spellIdentityLevel} from "./spellIdentityRules";
import {paladinAuraInfo,paladinAllySave} from "./paladinAura";
import {bardDie} from "./bardInspiration";
import {infusionLimits,infusionOptions,infusionTargets,learnInfusion,applyInfusion,tinkeringLimit,infusionBonus,infusionCharges,infusionActions} from "./artificerInfusions";
import {destroyUndeadCR} from "./turnUndead";
import {weaponAttackProfile} from "./weaponAttackRules";
import {ordinaryAttackCapacity,stunningStrikeDC} from "./combatActions";
import {isZealotContext} from "./zealotRules";
import {availableBattleManeuvers,battleMasterInfo,studentToolOptions} from "./battleMaster";
import {fightingStyleGrants} from "./fightingStyles";
import {advanceFeatKey,advanceFeatAbilities,abilityAdvanceDue,verifiedAdvanceFeats,armorProficiencies} from "./abilityAdvance";
import {gameClassContexts,classFeatures,classSpellcasting,classSlots,arcanumFeature,subclassUnlock,subclassSpellAccess,spellClassCandidates} from "./classFeatures";
import {passiveClassRules,metamagicLimit,metamagicProgressionInfo,learnMetamagic,metamagicDefinitions,elusiveActive,damageReactionOptions} from "./advancedClassRules";
import {channelOptions} from "./domainChannelRules";
import {normalizeRuleName as norm} from "./transformationState";
import {catalogClass,canonicalClassName} from "./classPlayCatalog";
const clean=v=>norm(v).replace(/[’']/g," ");
const canonicalSub=(parent,name)=>canonicalClassName(parent)==="ladro"&&clean(name)==="maestro degli intrighi"?"pianificatore":clean(name);
const BASE_COMPOSITES=Object.freeze({
 wizard:{"incantesimi e recupero arcano":["Incantesimi","Recupero Arcano"]},
 warlock:{"patrono ultraterreno e magia del patto":["Patrono Ultraterreno","Magia del Patto"]},
 fighter:{"stile di combattimento e recuperare energie":["Stile di Combattimento","Recuperare Energie"],"azione impetuosa (2 usi) e indomito (3)":["Azione Impetuosa (2 usi)","Indomito (3)"]},
 sorcerer:{"incantesimi e origine stregonesca":["Incantesimi","Origine Stregonesca"],"fonte di magia e punti stregoneria":["Fonte di Magia","Punti Stregoneria"]},
 druid:{"druidico e incantesimi":["Druidico","Incantesimi"],"forma selvatica e circolo druidico":["Forma Selvatica","Circolo Druidico"],"corpo senza tempo e incantesimi bestiali":["Corpo Senza Tempo","Incantesimi Bestiali"]},
 monk:{"difesa senza armatura e arti marziali":["Difesa Senza Armatura","Arti Marziali"],"ki e movimento senza armatura":["Ki","Movimento Senza Armatura"],"tradizione monastica e deviare proiettili":["Tradizione Monastica","Deviare Proiettili"],"attacco extra e colpo stordente":["Attacco Extra","Colpo Stordente"],"colpi potenziati dal ki e tradizione":["Colpi Potenziati dal Ki","Privilegio Tradizione"],"elusione e mente lucida":["Elusione","Mente Lucida"]},
 paladin:{"percezione del divino e imposizione delle mani":["Percezione del Divino","Imposizione delle Mani"],"stile di combattimento, incantesimi e punizione divina":["Stile di Combattimento","Incantesimi","Punizione Divina"],"salute divina e giuramento sacro":["Salute Divina","Giuramento Sacro"]},
 rogue:{"maestria, attacco furtivo, gergo ladresco":["Maestria","Attacco Furtivo","Gergo Ladresco"]}
});
// Repeatable base tiers must not hide a later wrong-level row under the first label.
const repeatableBaseNames=new Set(["arcanum mistico","incremento caratteristiche extra","maestria","expertise","metamagia aggiuntiva","miglioria forma selvatica","aura di protezione","aura of protection","aura di coraggio","aura of courage","punizione divina migliorata","improved divine smite","miglioramento aura (9 m)","percezione cieca","blindsense","percezione del divino","divine sense","azione scaltra","cunning action","intervento divino","divine intervention","intervento divino migliorato","divine intervention improvement","colpo di fortuna","stroke of luck","nascondersi in piena vista","hide in plain sight","svanire","vanish","mira ferma","steady aim","guida magica","magical guidance","inafferrabile","elusive"]);
const structuralNames=new Set(["privilegio collegio","privilegio tradizione","privilegio patrono","privilegio archetipo","privilegio origine","privilegio circolo","privilegio dominio","privilegio giuramento","privilegio finale giuramento","privilegio cammino","privilegio specializzazione"]);
function progressionLabels(c,r){
 return r.label.split(/\s*;\s*/).filter(Boolean).flatMap(label=>r.progressionOrigin==="base"&&c.edition==="2014"?(BASE_COMPOSITES[c.id]?.[clean(label)]??[label]):[label]);
}
// Extra Attack is an actual attack-action capacity verified at each class tier,
// not a count increased by total multiclass level or another class's grant.
function extraAttackVerified(c,r,main,catalog){
 if(c.edition!=="2014"||canonicalClassName(r.origin)!==canonicalClassName(c.name)||!["fighter","barbarian","paladin","ranger","monk"].includes(c.id))return false;
 const n=clean(r.label),explicit=n.match(/^attacco extra \(([234]) attacchi\)$/);
 if(n!=="attacco extra"&&!explicit)return false;
 const level=Number(r.level??main?.progression?.find(p=>clean(p.label).includes(n))?.level);
 if(![5,11,20].includes(level)||c.id!=="fighter"&&level!==5)return false;
 const expected=c.id==="fighter"?level>=20?4:level>=11?3:2:2;
 if(explicit&&Number(explicit[1])!==expected)return false;
 if(!main?.progression?.some(p=>p.level===level&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(label=>clean(label)===n)))return false;
 const attrs={classe:c.name,sottoclasse:"",livello:level,regolamento:"2014"};
 return ordinaryAttackCapacity(attrs,{...c,level,sub:""},catalog)===expected;
}
// These exact 2014 base rules already have working event engines and
// positive/negative level tests in advancedClassRules/checkRules. Recognize
// the source's labels (not a similar subclass name or a guessed level).
// PHB Rogue 18: incoming rolls lose advantage unless incapacitated; actual sheet and rogueElusive tests. Tasha p.70: optional Sorcerer 5 reroll after failure, shared sorcery points, actual sheet and checkRules tests.
// PHB p.54: Factotum, two distinct pairs of Bard skill expertise and Song of Rest; real sheet tests verify self and other recipients.
// Paladin 2014 p.85: Protection/Courage use the conscious caster, exact range and actual ally save; Improved Smite records every eligible hit, including distinct damage dice.
const reviewedBaseRules={
 bard:{2:["factotum","jack of all trades","canto di riposo","song of rest"],3:["maestria","expertise"],10:["maestria","expertise"]},
 monk:{1:["difesa senza armatura","difesa senza armatura (monaco)","unarmored defense","arti marziali","martial arts"],2:["movimento senza armatura","unarmored movement"],4:["caduta lenta","lentezza di caduta","slow fall"],6:["colpi potenziati dal ki","colpi ki potenziati","ki empowered strikes"],7:["elusione","evasione","evasion"],9:["movimento senza armatura migliorato"],10:["purezza del corpo","purity of body"],13:["lingua del sole e della luna","tongue of the sun and moon"],14:["anima adamantina","diamond soul"]},
 cleric:{2:["scacciare non morti","turn undead"],5:["distruggere non morti","destroy undead"],10:["intervento divino","divine intervention"],20:["intervento divino migliorato","divine intervention improvement"]},
 paladin:{1:["percezione del divino","divine sense"],3:["salute divina","divine health"],6:["aura di protezione","aura of protection"],10:["aura di coraggio","aura of courage"],11:["punizione divina migliorata","improved divine smite"],18:["miglioramento aura (9 m)"]},
 ranger:{8:["andatura sul territorio","andatura sul territorio (esploratore)","land s stride","lands stride"],10:["nascondersi in piena vista","hide in plain sight"],14:["svanire","vanish"],18:["sensi ferini","feral senses"],20:["sterminatore di nemici","foe slayer"]},
 wizard:{18:["padronanza degli incantesimi","maestria negli incantesimi","spell mastery"]},
 sorcerer:{2:["fonte di magia","incantesimi flessibili","font of magic","flexible casting"],4:["stregoneria versatile","sorcerous versatility"],5:["guida magica","magical guidance"]},
 rogue:{1:["gergo ladresco","thieves cant","maestria","expertise"],2:["azione scaltra","cunning action"],3:["mira ferma","steady aim"],6:["maestria","expertise"],5:["schivata prodigiosa","uncanny dodge"],7:["elusione","evasione","evasion"],11:["talento affidabile","reliable talent"],14:["percezione cieca","blindsense"],18:["inafferrabile","elusive"],20:["colpo di fortuna","stroke of luck"]},
 druid:{1:["druidico","druidic"],4:["miglioria forma selvatica"],8:["miglioria forma selvatica"]},
 barbarian:{1:["difesa senza armatura","difesa senza armatura (barbaro)","unarmored defense"],2:["percezione del pericolo","danger sense"],5:["movimento veloce","fast movement"],7:["istinto ferino","feral instinct","balzo istintivo","instinctive pounce"],11:["ira implacabile","relentless rage"],15:["ira persistente","persistent rage"],18:["potenza indomabile","forza indomabile","indomitable might"],20:["campione primordiale","primal champion"]}
};
function reviewedBaseRule(c,r,main){
 const n=clean(r.label),level=Number(r.level);
 // Tasha p.54/physical 55, exact owner row: one active replacement
 // quill, bonus action/free hand, freely chosen ink, 2 min per spell tier,
 // erase own writing within 1.5 m, disappearance on death.
 if(c.id==="wizard"&&c.edition==="2014"&&clean(c.sub)==="ordine degli scribi"&&clean(r.origin)==="ordine degli scribi"&&level===2&&c.level>=2&&n==="calamo incantato"&&r.fromInventory&&r.id==="ref_642035fe11b07bd1de5f1614a180454d"&&r.source?.edition==="2014"&&r.source?.title==="Calderone Omnicomprensivo di Tasha"&&Number(r.source.page)===54&&Number(r.source.physicalPage)===55)return true;
 // Tasha p.55/physical 56: personal one-use scroll after long rest,
 // level 1/2 with 1-action casting, higher level and expiration; ordinary
 // scroll crafting half-time/half-cost, actual recipe/materials and inventory.
 if(c.id==="wizard"&&c.edition==="2014"&&clean(c.sub)==="ordine degli scribi"&&clean(r.origin)==="ordine degli scribi"&&level===10&&c.level>=10&&n==="scrivano arcano"&&r.fromInventory&&r.id==="ref_8c74c6df72bfd004db50714afb253e74"&&r.source?.edition==="2014"&&r.source?.title==="Calderone Omnicomprensivo di Tasha"&&Number(r.source.page)===55&&Number(r.source.physicalPage)===56)return true;
 // Tasha p.55/physical 56: actual possession grants Arcana advantage;
 // manifested mind damage reaction, selected exact spell levels temporarily
 // absent, genuine insufficient-book zero PF, 1d6 long-rest recovery.
 if(c.id==="wizard"&&c.edition==="2014"&&clean(c.sub)==="ordine degli scribi"&&clean(r.origin)==="ordine degli scribi"&&level===14&&c.level>=14&&n==="comunione con il testo"&&r.fromInventory&&r.id==="ref_9d1876cdefdeca3179519c38ee6a4809"&&r.source?.edition==="2014"&&r.source?.title==="Calderone Omnicomprensivo di Tasha"&&Number(r.source.page)===55&&Number(r.source.physicalPage)===56)return true;
 // Exact owner PHB 2014 p.83 row: six initial spells and two per Wizard
 // level; ordinary and scroll copies, source/time/materials, backup,
 // actual loss and recovery with prepared spells retained, ritual gating.
 if(c.id==="wizard"&&c.edition==="2014"&&canonicalClassName(r.origin)==="mago"&&level===1&&c.level>=1&&n==="libro degli incantesimi"&&r.fromInventory&&r.id==="ref_445135a6957c5779a2a3d880e7f4ae0d"&&r.source?.edition==="2014"&&r.source?.title==="Manuale del Giocatore"&&Number(r.source.page)===83)return true;
 return c.edition==="2014"&&canonicalClassName(r.origin)===canonicalClassName(c.name)&&c.level>=level&&reviewedBaseRules[c.id]?.[level]?.includes(n)&&Boolean(r.fromInventory?r.source?.edition==="2014":main?.source?.edition==="2014"&&main.progression?.some(p=>p.level===level&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(label=>clean(label)===n)));
}
// Exact tier labels describe an already implemented numeric capacity, not
// an additional privilege. Validate the source, level, explicit count and
// actual engine output; other mechanics of the parent feature stay distinct.
function reviewedNumericTier(c,r,main){
 const level=Number(r.level),n=clean(r.label);
 if(c.edition!=="2014"||canonicalClassName(r.origin)!==canonicalClassName(c.name)||!Number.isInteger(level)||c.level<level)return false;
 const verified=r.fromInventory?r.source?.edition==="2014":main?.source?.edition==="2014"&&main.progression?.some(p=>p.level===level&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(k=>clean(k)===n));
 if(!verified)return false;
 const a={classe:c.name,livello:level,regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16},list=()=>classFeatures(a);
 const pool=(id,total,recovery)=>list().some(f=>f.id===id&&f.total===total&&f.recovery===recovery);
 // PHB p.54: each exact inspiration tier and Font recover from Bard level,
 // not from the sum of character levels.
 if(c.id==="bard"&&n==="fonte di ispirazione")return level===5&&pool("inspiration",3,"breve");
 if(c.id==="bard"){
  const die=n.match(/^ispirazione(?: bardica)? d(6|8|10|12)$/);
  if(die){const d=Number(die[1]),at=({6:1,8:5,10:10,12:15})[d];return level===at&&bardDie(level)===d&&pool("inspiration",3,level>=5?"breve":"lungo");}
 }
 const ind=n.match(/^indomito \(([123])\)$/),channel=n.match(/^incanalare divinita \(([23]) usi\)$/),brutal=n.match(/^critico brutale ([123]) dad[oi]$/),destroy=n.match(/^distruggere non morti gs (1\/2|[1-4])$/);
 if(n==="incremento caratteristiche extra"&&((c.id==="fighter"&&[6,14].includes(level))||(c.id==="rogue"&&level===10)))return abilityAdvanceDue(c.name,level,c.edition);
 if(c.id==="fighter"&&n==="indomito")return level===9&&pool("indomitable",1,"lungo");
 if(c.id==="cleric"&&destroy){const cr=destroy[1]==="1/2"?0.5:Number(destroy[1]),at=cr===.5?5:({1:8,2:11,3:14,4:17}[cr]);return level===at&&destroyUndeadCR(level)===cr;}
 if(c.id==="fighter"&&ind){const count=Number(ind[1]);return level===[9,13,17][count-1]&&pool("indomitable",count,"lungo");}
 if(c.id==="fighter"&&n==="azione impetuosa (2 usi)")return level===17&&pool("surge",2,"breve");
 if(c.id==="cleric"&&channel){const count=Number(channel[1]);return level===(count===2?6:18)&&pool("channel",count,"breve");}
 if(c.id==="barbarian"&&(brutal||n==="critico brutale")){const count=brutal?Number(brutal[1]):1;if(level!==[9,13,17][count-1])return false;
  const axe={id:"audit-axe",name:"Ascia Bipenne",source:{edition:"2014",title:"Fixture"},category:"guerra_mischia",properties:"Pesante, Due Mani",damageDice:"1d12",damageType:"tagliente"},catalog={edition:"2014",weapons:[axe]};
  try{return weaponAttackProfile(a,axe,{mode:"melee",outcome:"critical"},catalog).diceCount===2+count&&weaponAttackProfile(a,axe,{mode:"melee",outcome:"hit"},catalog).diceCount===1;}catch{return false;}
 }
 return false;
}
// These exact headings point to the class's subclass selection, rather than
// being independent abilities. Require the real source and an available
// edition-compatible variant plus the correct class-specific unlock level.
const selectionTitles={barbarian:["cammino primordiale","cammini primordiali","cammini primordiali (tasha)","cammini primordiali (xanathar)"],bard:["collegio bardico","collegi bardici","collegi bardici (tasha)","collegi bardici (xanathar)"],cleric:["dominio divino","domini divini","domini divini (tasha)","domini divini (xanathar)"],druid:["circolo druidico","circoli druidici","circoli druidici (xanathar)","circoli druidici (tasha)"],fighter:["archetipo marziale","archetipi marziali","archetipi marziali (xanathar)","archetipi marziali (tasha)"],monk:["tradizione monastica","tradizioni monastiche","tradizioni monastiche (tasha)","tradizioni monastiche (xanathar)"],paladin:["giuramento sacro","giuramenti sacri","giuramenti sacri (xanathar)","giuramenti sacri (tasha)"],ranger:["archetipo esploratore","archetipo ranger","archetipi ranger (xanathar)","archetipi ranger (tasha)"],rogue:["archetipo ladresco","archetipi ladreschi","archetipi ladreschi (xanathar)","archetipi ladreschi (tasha)"],sorcerer:["origine stregonesca","origini stregonesche","origini stregonesche (xanathar)","origini stregonesche (tasha)"],warlock:["patrono ultraterreno","patroni ultraterreni (xanathar)","patrono ultraterreno (tasha)"],wizard:["tradizione arcana","tradizioni arcane","tradizione arcana (xanathar)","tradizioni arcane (tasha)"],artificer:["specializzazione da artefice","specializzazione artefice"]};
function verifiedClassSelectionHeading(c,r,main,catalog){
 if(c.edition!=="2014"||canonicalClassName(r.origin)!==canonicalClassName(c.name)||Number(r.level)!==subclassUnlock(c.name)||!selectionTitles[c.id]?.includes(clean(r.label)))return false;
 const source=r.fromInventory?r.source:main?.source;
 return source?.edition==="2014"&&(catalog?.subclasses??[]).some(s=>s.source?.edition==="2014"&&canonicalClassName(s.parent)===canonicalClassName(c.name));
}
// Read-only source-listed choices: linking a complete optional class list
// verifies membership/eligibility, not each spell's game-world mechanics.
const reviewedOptionalLists={
 bard:[1,28,15],cleric:[1,31,8],druid:[1,36,16],wizard:[1,53,23],paladin:[2,61,5],ranger:[2,65,14],sorcerer:[1,70,21],warlock:[1,75,20]
};
function reviewedOptionalSpellList(c,r,catalog){
 const expected=reviewedOptionalLists[c.id];
 if(c.edition!=="2014"||!expected||!r.fromInventory||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||r.source?.edition!=="2014"||Number(r.level)!==expected[0])return false;
 const table=(catalog?.classSpellListCoverage||[]).find(x=>x.kind==="optional"&&x.classId===c.id&&x.id===r.id&&clean(x.name)===clean(r.label)&&Number(x.unlock)===expected[0]);
 return Boolean(table?.source?.edition==="2014"&&table.source.title==="Calderone Omnicomprensivo di Tasha"&&table.source.physicalPage===expected[1]&&table.complete===true&&table.expected===expected[2]&&table.available===expected[2]&&Array.isArray(table.missing)&&!table.missing.length&&(catalog.baseSpellAccess||[]).filter(row=>row.optionalClasses?.includes(c.id)).length>=expected[2]);
}
// Exact optional advancement rows from the owner's Tasha inventory. These
// choices have actual class-level, provenance, uniqueness and save tests;
// do not mark a same-name rule from another source or a missing catalogue.
function reviewedOptionalAdvance(c,r,catalog){
 if(c.edition!=="2014"||!r.fromInventory||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||r.source?.edition!=="2014"||r.source.title!=="Calderone Omnicomprensivo di Tasha")return false;
 const expected={fighter:["versatilita marziale",4,43],ranger:["versatilita marziale (ranger)",4,66],warlock:["versatilita occulta",4,75],wizard:["formule dei trucchetti",3,53],cleric:["trucchetti versatili",4,31]}[c.id];
 const level=Number(r.level);if(!expected||clean(r.label)!==expected[0]||level!==expected[1]||Number(r.source.page)!==expected[2]||c.level<level)return false;
 if(c.id==="fighter")return abilityAdvanceDue(c.name,4,c.edition)&&Boolean((catalog.subclasses??[]).some(s=>s.source?.edition==="2014"&&canonicalClassName(s.parent)==="guerriero"&&clean(s.name)==="maestro di battaglia"&&s.progression?.some(p=>p.level===3&&clean(p.label).includes("superiorit"))));
 if(c.id==="ranger")return abilityAdvanceDue(c.name,4,c.edition);
 const cards=[...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])],count=l=>new Set((catalog.baseSpellAccess??[]).filter(x=>x.spellLevel===l&&x.classes?.includes(c.id)&&cards.some(card=>card.type==="spell"&&card.source?.edition==="2014"&&spellIdentityName(card.name)===spellIdentityName(x.name)&&spellIdentityLevel(card.attributes?.livello)===l&&typeof card.attributes?.tempo_lancio==="string"&&card.attributes.tempo_lancio.trim()&&typeof card.attributes?.durata==="string"&&card.attributes.durata.trim())).map(x=>spellIdentityName(x.name))).size;
 if(count(0)<2)return false;
 if(c.id==="warlock")return abilityAdvanceDue(c.name,4,c.edition)&&[6,7,8,9].every(l=>count(l)>=2)&&(catalog.invocations??[]).some(x=>x.source?.edition==="2014")&&(catalog.featureInventory??[]).some(x=>x.source?.edition==="2014"&&clean(x.name)==="patto del talismano");
 return c.id==="wizard"||abilityAdvanceDue(c.name,4,c.edition);
}
// 2014 Sorcerer class progression from the owner's p.107 table, p.109
// Metamagic entry, and optional Tasha p.71 two additional possibilities.
// Separate class and feat choices and pools; no total-level inflation.
// Exact Cleric/Druid base tables and owner Tasha alternative. Personal
// resources and spell origin/components are checked without a guessed
// world event; aging is a calculation of the actual elapsed world time.
// Tasha p.10 class table, printed p.11 Magical Tinkering, p.13 Right
// Tool/expertise, p.14 Spell-Storing Item. Exact optional infusion records
// have real equipment or independent-event regression coverage. Replica
// table contents and world crafting/attunement privileges remain partial.
function reviewedArtificerOperations(c,r,main,catalog){
 if(c.id!=="artificer"||c.edition!=="2014"||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||main?.source?.edition!=="2014"||main.source.title!=="Calderone Omnicomprensivo di Tasha"||Number(main.source.page)!==10)return false;
 const n=clean(r.label),level=Number(r.level),a={classe:c.name,sottoclasse:"",livello:level,regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16,punti_ferita:"40",pf_attuali:"40"};
 if(c.level<level)return false;
 const tasha=page=>r.fromInventory&&r.source?.edition==="2014"&&r.source.title===main.source.title&&Number(r.source.page)===page;
 const eberron=page=>r.fromInventory&&r.source?.edition==="2014"&&r.source.title==="Eberron: Rinascita dopo l’Ultima Guerra"&&Number(r.source.page)===page;
 const exact=()=>main.progression?.some(p=>p.level===level&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(l=>clean(l)===n));
 if(n==="inventore magico"&&level===1&&exact()){
  if(!r.fromInventory||r.source?.edition!=="2014"||r.source.title!=="Eberron: Rinascita dopo l’Ultima Guerra"||Number(r.source.page)!==55)return false;
  const x={...a,equipaggiamento_attivo:{main:{card_id:"tool",type:"item",name:"Arnesi da Scasso"}}};
  return heldArtificerTool(x)?.card_id==="tool"&&tinkeringLimit(a,[],{status:"ready",scores:{int:22}})===6&&tinkeringDetail("message",{message:"Prova",seconds:6})?.seconds===6;
 }
 if(level===3&&(n==="lo strumento piu adatto"&&exact()&&tasha(13)||n==="mestiere appropriato"&&eberron(58)&&main.progression?.some(p=>p.level===3&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(l=>clean(l)==="lo strumento piu adatto"))))return rightToolOptions(a,catalog).length>0;
 if(level===2&&((n==="infondere oggetto"&&eberron(58))||(["infondere negli oggetti","infondere un oggetto"].includes(n)&&tasha(13)))&&main.progression?.some(p=>p.level===2&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(l=>clean(l)==="infondere oggetto"))){
  // The actual source rule now covers the class-level limit, exact object
  // identity, oldest ending, the harmless contents notice, and death fade.
  const known=["replica:borsa conservante","arma migliorata","difesa potenziata"],x={...a,equipaggiamento:["Borsa","Pugnale","Scudo"],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{},short:false,long:true},infusioni_artefice:{version:1,known,active:[],replacedAt:0}};
  if(infusionLimits(x).active!==2||!catalog.replicaTableCoverage?.some(t=>t.level===2&&t.expected===8&&t.available===8&&t.complete===true&&t.source?.title===main.source.title))return false;
  try{const targets=infusionTargets(x,catalog),ids=["Borsa","Pugnale","Scudo"].map(name=>targets.find(r=>r.name===name)?.id);if(ids.some(id=>!id))return false;let y=x;for(let i=0;i<known.length;i++)y={...y,...applyInfusion(y,catalog,known[i],ids[i])};const state=y.infusioni_artefice;if(state.active.length!==2||state.lastEnded?.[0]?.key!==known[0]||state.lastEnded[0].reason!=="limit")return false;
   const death=markInfusionDeathTransition(y,{tiri_salvezza_morte:{status:"dead"}}),dying={...y,...death};return death.infusioni_artefice.active.every(v=>v.deathFade?.remaining===3*roundsPerDay)&&elapseInfusionDeath(dying,3*roundsPerDay).infusioni_artefice.active.length===0;
  }catch{return false;}
 }
 if(n==="infusioni conosciute"&&level===2&&eberron(58)&&main.progression?.some(p=>p.level===2&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(l=>clean(l)==="infondere oggetto"))){
  const tiers=[[1,0],[2,4],[5,4],[6,6],[9,6],[10,8],[13,8],[14,10],[17,10],[18,12],[20,12]];if(!tiers.every(([l,count])=>infusionLimits({...a,livello:l}).known===count))return false;
  const available=infusionOptions(a,catalog);if(available.length<5)return false;
  try{let x=a;for(const choice of available.slice(0,4))x={...x,...learnInfusion(x,catalog,choice.optionKey)};const next=learnInfusion(x,catalog,available[4].optionKey,available[0].optionKey);return next.infusioni_artefice.known.length===4&&next.infusioni_artefice.replacedAt===2&&!next.infusioni_artefice.known.includes(available[0].optionKey);}catch{return false;}
 }
 if(n==="maestria negli strumenti"&&level===6&&exact()&&tasha(13)){
  const tool=(catalog.tools??[]).find(x=>x.source?.edition==="2014"&&x.kind==="artisan");
  if(!tool)return false;
  try{return resolveCheck({...a,strumenti:[tool.name]},{kind:"tool",tool:tool.id,ability:"int",roll:10},[],undefined,catalog).parts.some(x=>x.label==="Maestria"&&x.value===6);}catch{return false;}
 }
 if(n==="adepto degli oggetti magici"&&level===10&&exact()&&(tasha(13)||eberron(58))){
  const p=artificerMagicItemTraining(a),prior=artificerMagicItemTraining({...a,livello:9});const common=artificerCraftingQuote(a,{rarity:"comune",hours:40,gold:100}),uncommon=artificerCraftingQuote(a,{rarity:"non comune",hours:40,gold:100}),rare=artificerCraftingQuote(a,{rarity:"raro",hours:40,gold:100});
  return p.capacity===4&&p.discount&&prior.capacity===3&&!prior.discount&&common?.hours===10&&common?.gold===50&&uncommon?.hours===10&&uncommon?.gold===50&&rare?.hours===40&&rare?.gold===100;
 }
 if(n==="maestro degli oggetti magici"&&level===18&&exact()&&tasha(14))return artificerMagicItemTraining(a).capacity===6&&artificerMagicItemTraining({...a,livello:17}).capacity===5;
 if(n==="anima dell artificio"&&level===20&&exact()){
  if(!r.fromInventory||r.source?.edition!=="2014"||r.source.title!=="Eberron: Rinascita dopo l’Ultima Guerra"||Number(r.source.page)!==59)return false;
  const x={...a,effetti_equipaggiamento:{attuned:[{id:"ring",name:"Anello"}]},infusioni_artefice:{version:1,known:["arma splendente"],active:[{key:"arma splendente",target:"weapon",item:"Arma",name:"Arma Splendente",attune:true,attuned:true}],replacedAt:0}};
  try{return soulArtificeSave(x)===2&&soulArtificeSave({...x,livello:19})===0&&soulArtificeOptions(x).some(v=>v.id==="soul-artifice:arma splendente")&&!soulArtificeOptions({...x,livello:19}).length;}catch{return false;}
 }
 // Savant's full item-use restrictions remain partial: only exact trusted
 // recognised attunement requirements can currently be waived automatically.
 if(n==="oggetto che custodisce l incantesimo"&&level===11&&exact()&&tasha(14)){
  try{const p=storedSpellInfo(a,catalog,[],{status:"ready",scores:{int:22}});return p?.dc===18&&p.attack===10&&storingSpellOptions(a,catalog).length>0;}catch{return false;}
 }
 // Owner Eberron physical pp.63–64, exact verified infusion rows and
 // actual enhancement/attunement/retaliation mechanics. Distinct from Tasha.
 const original={"difesa potenziata":[2,63,"defense",false],"focus arcano potenziato":[2,63,"focus",true],"scudo repellente":[6,64,"shield",true]}[n];
 if(original&&level===original[0]&&eberron(original[1])){
  const option=infusionOptions(a,catalog).find(v=>clean(v.name)===n&&Number(v.level)===level&&v.source?.edition==="2014"&&v.source.title===r.source.title&&Number(v.source.page)===original[1]&&v.target===original[2]&&v.attune===original[3]);
  if(!option||infusionOptions({...a,livello:level-1},catalog).some(v=>v.optionKey===option.optionKey))return false;
  if(n==="scudo repellente")return infusionBonus(option,a)===1&&infusionCharges(option)?.max===4&&infusionActions(option).some(x=>x.id==="repel"&&x.action==="reaction"&&x.charge);
  return infusionBonus(option,a)===1&&infusionBonus(option,{...a,livello:10})===2;
 }
 // Exact original individual infusion source rows; no endorsement of a
 // different Eberron variant or absent replica table count/content.
 const spec={"arma migliorata":[2,21],"armatura della forza magica":[2,22],"colpo ripetuto":[2,22],"mente acuta":[2,23],"ritorno dell arma":[2,24],"servo omuncolo":[2,24],"anello ricarica incantesimi":[6,21],"arma splendente":[6,21],"armatura resistente":[6,22],"stivali del sentiero tortuoso":[6,24],"elmo della consapevolezza":[10,23],"armatura a propulsione arcana":[14,22]}[n];
 if(!spec||level!==spec[0]||!tasha(spec[1]))return false;
 const option=infusionOptions(a,catalog).find(v=>clean(v.name)===n&&Number(v.level)===level&&v.source?.edition==="2014"&&v.source.title===main.source.title&&Number(v.source.page)===spec[1]);
 return Boolean(option&&!infusionOptions({...a,livello:level-1},catalog).some(v=>v.optionKey===option.optionKey));
}
function reviewedClericDruidCore(c,r,main,catalog){
 if(!["cleric","druid"].includes(c.id)||c.edition!=="2014"||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||main?.source?.edition!=="2014"||main.source.title!=="Manuale del Giocatore"||Number(main.source.page)!==(c.id==="cleric"?56:64))return false;
 const n=clean(r.label),level=Number(r.level),a={classe:c.name,livello:level,regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16,punti_ferita:"40",pf_attuali:"40"};
 if(c.level<level)return false;
 if(c.id==="cleric"&&n==="colpi benedetti"){
  if(!r.fromInventory||level!==8||r.source?.edition!=="2014"||r.source.title!=="Calderone Omnicomprensivo di Tasha"||Number(r.source.page)!==31)return false;
  try{return blessedStrikesEnabled({...a,...blessedStrikesChoose({...a,sottoclasse:"Dominio della Vita"})});}catch{return false;}
 }
 const exact=main.progression?.some(p=>p.level===level&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(l=>clean(l)===n));
 if(!exact)return false;
 if(c.id==="cleric"&&n==="incanalare divinita"&&level===2){
  const pool=l=>classFeatures({...a,livello:l}).find(f=>f.id==="channel");
  return pool(2)?.total===1&&pool(6)?.total===2&&pool(18)?.total===3&&pool(2).recovery==="breve"&&!pool(1);
 }
 if(c.id!=="druid")return false;
 if(n==="corpo senza tempo"&&level===18)return druidNaturalAge(a,{current:30,elapsed:100})?.after===40&&druidNaturalAge({...a,livello:17},{current:30,elapsed:100})===null;
 if(n!=="incantesimi bestiali"&&n!=="arcidruido"||level!==(n==="arcidruido"?20:18))return false;
 if(n==="arcidruido"&&(!r.fromInventory||r.source?.edition!=="2014"||r.source.title!==main.source.title||Number(r.source.page)!==67))return false;
 const cards=catalog.baseSpells??[],simple=cards.find(card=>card.type==="spell"&&card.source?.edition==="2014"&&spellIdentityName(card.name)==="cura ferite"&&card.attributes?.casting_components_verified?.material===false&&card.attributes.casting_components_verified.somatic===true);
 const material=cards.find(card=>card.type==="spell"&&card.source?.edition==="2014"&&spellIdentityName(card.name)==="bagliore lunare"&&card.attributes?.casting_components_verified?.material===true&&card.attributes.casting_components_verified.materialExempt===true);
 if(!simple||!material)return false;
 const high={...a,livello:20,incantesimi:[simple,material].map(card=>({nome:card.name,classe_incantatrice:"druid",livello_incantesimo:spellIdentityLevel(card.attributes.livello)}))};
 const basePlan=druidComponentPlan(high,simple,{catalog}),matPlan=druidComponentPlan(high,material,{catalog});
 return basePlan?.method==="archdruid"&&basePlan.somaticWaived&&matPlan?.materialWaived&&druidComponentPlan({...high,livello:18},simple,{catalog})===null&&(n!=="arcidruido"||classFeatures(high).find(f=>f.id==="wild-shape")?.total===Infinity);
}
function reviewedSorcererMetamagic(c,r,main,catalog){
 if(c.id!=="sorcerer"||c.edition!=="2014"||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||main?.source?.edition!=="2014"||main.source.title!=="Manuale del Giocatore"||Number(main.source.page)!==107)return false;
 const n=clean(r.label),level=Number(r.level),a={classe:c.name,livello:level,regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16};
 if(c.level<level)return false;
 const phb=(catalog.featureInventory??[]).some(v=>canonicalClassName(v.parent)===canonicalClassName(c.name)&&!v.subclass&&clean(v.name)==="metamagia"&&Number(v.level)===3&&v.source?.edition==="2014"&&v.source.title===main.source.title&&Number(v.source.page)===109);
 if(!phb)return false;
 if(n==="opzioni della metamagia"){
  if(!r.fromInventory||level!==3||r.source?.edition!=="2014"||r.source.title!=="Calderone Omnicomprensivo di Tasha"||Number(r.source.page)!==71)return false;
  try{const x={...a,...learnMetamagic(a,"seeking",[],"class")},y={...x,...learnMetamagic(x,"transmuted",[],"class")};return metamagicProgressionInfo(y).classKnown.join("|")==="seeking|transmuted"&&metamagicDefinitions.some(d=>d.id==="seeking"&&d.cost===2)&&metamagicDefinitions.some(d=>d.id==="transmuted"&&d.cost===1);}catch{return false;}
 }
 const expected=n==="metamagia"&&level===3?2:n==="metamagia aggiuntiva"&&level===10?3:n==="metamagia aggiuntiva"&&level===17?4:null;
 if(!expected||!main.progression?.some(p=>p.level===level&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(l=>clean(l)===n)))return false;
 if(r.fromInventory&&(r.source?.edition!=="2014"||r.source.title!==main.source.title||Number(r.source.page)!==109))return false;
 try{return metamagicProgressionInfo(a).classLimit===expected&&metamagicProgressionInfo({...a,livello:level-1}).classLimit<expected&&["quickened","extended","subtle","distant","careful","heightened","empowered","twinned"].every(id=>metamagicDefinitions.some(d=>d.id===id));}catch{return false;}
}
// Ranger optional rules, Tasha printed pp.65–66 in the owner's
// inventory. Their personal clocks, choice/resource behavior and actual
// compiled sheet flows are covered. Primal Awareness also requires every
// independently verified spell identity in the actual catalog.
function reviewedRangerOptions(c,r,catalog){
 if(c.id!=="ranger"||c.edition!=="2014"||!r.fromInventory||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||r.source?.edition!=="2014"||r.source.title!=="Calderone Omnicomprensivo di Tasha")return false;
 const spec={"avversario prescelto":[1,65,"foe"],"esploratore esperto":[1,65,"deft"],"focus da incantatore (ranger)":[2,66,"focus"],"consapevolezza primitiva":[3,66,"primal"],"velo della natura":[10,66,"veil"]}[clean(r.label)];
 if(!spec||Number(r.level)!==spec[0]||Number(r.source.page)!==spec[1]||c.level<spec[0])return false;
 const [level,,key]=spec,base={classe:c.name,sottoclasse:"",livello:level,regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16,punti_ferita:"40",pf_attuali:"40"};
 try{
  if(key==="deft"){
   const high={...base,livello:10},a={...high,...toggleDeftExplorer(high,true)};return deftExplorerInfo(a)?.pool?.total===4&&deftRoving({...a,livello:6})&&!deftRoving({...a,livello:5});
  }
  const a={...base,...setRangerOption(base,key,true)};
  if(!rangerOption(a,key)||rangerOption({...a,livello:level-1},key))return false;
  if(key==="foe")return classFeatures(a).some(f=>f.id==="ranger-favored-foe"&&f.total===2&&f.recovery==="lungo")&&rangerOptionalInfo({...a,livello:14})?.die===8;
  if(key==="veil")return classFeatures(a).some(f=>f.id==="ranger-nature-veil"&&f.total===4&&f.recovery==="lungo");
  if(key==="focus")return druidicFocusCasters(a).includes("ranger")&&!druidicFocusCasters(base).includes("ranger");
  const high={...a,livello:20},spells=catalog.baseSpells??[];
  return primalSpells.every(spec=>{const card=spells.find(card=>card.type==="spell"&&card.source?.edition==="2014"&&spellIdentityName(card.name)===spellIdentityName(spec.name)&&spellIdentityLevel(card.attributes?.livello)===spec.level);return card&&rangerPrimalGrant(high,card,{catalog})?.total===1&&(!spec.at||!rangerPrimalGrant({...high,livello:spec.at-1},card,{catalog}));});
 }catch{return false;}
}
// PHB p.102 progression, p.104 favored enemy and terrain: exact source
// and actual class-level choices. Travel evaluation never invents a DM's
// creature identities or terrain; those facts are supplied at the table.
function reviewedRangerExploration(c,r,main,catalog){
 if(c.id!=="ranger"||c.edition!=="2014"||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||main?.source?.edition!=="2014"||main.source.title!=="Manuale del Giocatore"||Number(main.source.page)!==102)return false;
 const n=clean(r.label),enemy=n==="nemico prescelto",terrain=n==="esploratore nato";
 if(!enemy&&!terrain||![1,6,enemy?14:10].includes(Number(r.level))||c.level<Number(r.level))return false;
 if(!main.progression?.some(p=>p.level===Number(r.level)&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(l=>clean(l)===n)))return false;
 if(enemy&&!(catalog.featureInventory??[]).some(v=>canonicalClassName(v.parent)===canonicalClassName(c.name)&&!v.subclass&&["nemico prescelto","nemico prediletto"].includes(clean(v.canonicalName??v.name))&&Number(v.level)===1&&v.source?.edition==="2014"&&v.source.title===main.source.title&&Number(v.source.page)===104))return false;
 if(r.fromInventory&&(r.source?.edition!=="2014"||r.source.title!==main.source.title||Number(r.source.page)!==104))return false;
 const a={classe:c.name,sottoclasse:"",livello:1,regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16,punti_ferita:"40",pf_attuali:"40"};
 try{
  if(enemy){const x={...a,...chooseRangerEnemy(a,{type:"undead",language:"Infernale"})};return rangerExploration(x).enemyLimit===1&&rangerExploration({...x,livello:14}).enemyLimit===3&&rangerFavoredEnemy(x,{kind:"skill",key:"sag",skill:"Sopravvivenza",rangerPurpose:"track",rangerEnemyType:"undead"})&&!rangerFavoredEnemy(x,{kind:"skill",key:"sag",skill:"Sopravvivenza",rangerPurpose:"track",rangerEnemyType:"dragon"});}
  const x={...a,...chooseRangerTerrain(a,"forest")};return rangerExploration({...x,livello:10}).terrainLimit===3&&rangerTravelBenefits(x,{terrain:"forest",minutes:60,activity:"forage",normalFood:2}).food===4&&!rangerTravelBenefits(x,{terrain:"forest",minutes:59}).eligible;
 }catch{return false;}
}
// Player's Handbook p.89 table and pp.91–92 exact owner inventory.
 // The three techniques, class-level Ki pool and meditation-aware recovery,
 // real missile reduction/return, actual hit-linked stun, and both Empty
 // Body modes have dedicated unit and compiled character-sheet coverage.
function reviewedMonkCore(c,r,main,catalog){
 if(c.id!=="monk"||c.edition!=="2014"||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||main?.source?.edition!=="2014"||main.source.title!=="Manuale del Giocatore"||Number(main.source.page)!==89)return false;
 const n=clean(r.label),spec={"ki":[2,89],"deviare proiettili":[3,91],"colpo stordente":[5,92],"corpo vuoto":[18,92],"corpo senza tempo":[15,92]}[n];
 if(!spec||Number(r.level)!==spec[0]||c.level<spec[0]||!main.progression?.some(p=>p.level===spec[0]&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(label=>clean(label)===n)))return false;
 if(n!=="ki"&&!(catalog.featureInventory??[]).some(v=>canonicalClassName(v.parent)===canonicalClassName(c.name)&&!v.subclass&&clean(v.name)===n&&Number(v.level)===spec[0]&&v.source?.edition==="2014"&&v.source.title===main.source.title&&Number(v.source.page)===spec[1]))return false;
 if(r.fromInventory&&(r.source?.edition!=="2014"||r.source.title!==main.source.title||Number(r.source.page)!==spec[1]))return false;
 const a={classe:c.name,sottoclasse:"",livello:spec[0],regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16,punti_ferita:"40",pf_attuali:"40",velocita:"9 m"};
 if(n==="ki"){const f=classFeatures(a).find(f=>f.id==="ki");return f?.total===2&&f.recovery==="breve"&&f.action==="bonus"&&f.choices?.join("|")==="Raffica di Colpi|Difesa Paziente|Passo del Vento";}
 if(n==="deviare proiettili")return damageReactionOptions(a,"ranged-weapon-hit").some(f=>f.key==="deflect")&&!damageReactionOptions({...a,livello:2},"ranged-weapon-hit").some(f=>f.key==="deflect")&&!damageReactionOptions(a,"melee-hit").some(f=>f.key==="deflect");
 if(n==="colpo stordente")return stunningStrikeDC(a)===14&&stunningStrikeDC({...a,livello:4})==null;
 // Nutrition and magical aging are real tested effects; natural maximum
 // lifespan is a world fact, not a fictional automatic death counter.
 if(n==="corpo senza tempo")return monkTimelessBody(a)&&!monkTimelessBody({...a,livello:14});
 const projection=(catalog.baseSpells??[]).find(card=>card.type==="spell"&&spellIdentityName(card.name)==="proiezione astrale"&&card.source?.edition==="2014"&&card.source.title===main.source.title&&Number(card.source.page)===264);
 return Boolean(emptyBodyInfo(a)?.pool?.total===18&&projection&&emptyBodyProjectionPlan(a,projection,{catalog})?.cost===8);
}
// Tasha p.56: four optional Monk rules have class-level selection, shared
// Ki accounting and dedicated saved-sheet tests (optionalMonk). This is
// independent of the base Ki recovery/meditation rule.
function reviewedMonkOptions(c,r){
 if(c.id!=="monk"||c.edition!=="2014"||!r.fromInventory||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||r.source?.edition!=="2014"||r.source.title!=="Calderone Omnicomprensivo di Tasha"||Number(r.source.page)!==56)return false;
 const spec={"arma personalizzata":[2,"dedicated"],"attacco infuso di ki":[3,"fueled"],"guarigione accelerata":[4,"healing"],"mira focalizzata":[5,"aim"]}[clean(r.label)];
 if(!spec||Number(r.level)!==spec[0]||c.level<spec[0])return false;
 const [level,key]=spec,a={classe:c.name,livello:level,regolamento:"2014",for:16,des:16,cos:16,sag:16};
 try{const opted={...a,...setMonkOption(a,key,true)};return monkOption(opted,key)&&monkOptionalInfo(opted)?.pool?.total===level&&!monkOption({...opted,livello:level-1},key);}catch{return false;}
}
// The Warlock's class-level spell and choice engines have exact multiclass,
// real-sheet and resource lifecycle tests. Require the actual 2014 source
// and catalog entries, not a title or a 2024 rule with a similar name.
function reviewedWarlockCore(c,r,main,catalog){
 if(c.id!=="warlock"||c.edition!=="2014"||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name))return false;
 const n=clean(r.label),level=Number(r.level);
 // Exact owner Xanathar pp.60–61 supplemental invocation list. All
 // fourteen source options must be present and individually linked.
 if(n==="suppliche occulte (xanathar)"){
  if(!r.fromInventory||r.id!=="ref_56d1101644ff5772a5421b44b7467bde"||level!==2||c.level<2||r.source?.edition!=="2014"||r.source.title!=="Guida Onnicomprensiva di Xanathar"||Number(r.source.page)!==60)return false;
  const expected=["aspect-moon","cloak-flies","eldritch-smite","ghost-gaze","gift-depths","gift-ever-living","grasp-hadar","improved-pact-weapon","lance-lethargy","maddening-hex","relentless-hex","shroud-shadow","tomb-levistus","tricksters-escape"];
  const opts=(catalog.invocations??[]).filter(x=>x.source?.edition==="2014"&&x.source.title===r.source.title&&[60,61].includes(Number(x.source.page)));
  const a={classe:"Warlock",livello:2,regolamento:"2014"};
  return invocationClassLimit(a)===2&&invocationClassLimit({...a,livello:1})===0&&expected.every(k=>opts.some(x=>x.key===k)&&reviewedInvocationStatus(k)==="linked");
 }
 if(!Number.isInteger(level)||c.level<level||!(/^(?:magia del patto|pact magic|dono del patto|i doni del patto|pact boon|patto della catena|patto della lama|patto del tomo|patto del talismano|suppliche occulte|eldritch invocations|arcanum mistico.*|maestro dell occulto|maestro occulto|eldritch master)$/.test(n)))return false;
 const source=r.fromInventory?r.source:main?.source;
 if(source?.edition!=="2014"||!r.fromInventory&&!main?.progression?.some(p=>p.level===level&&progressionLabels(c,{...p,progressionOrigin:"base"}).some(label=>clean(label)===n)))return false;
 const a={classe:c.name,livello:level,regolamento:"2014",car:16},cards=[...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])];
 const access=tier=>(catalog.baseSpellAccess??[]).some(x=>Number(x.spellLevel)===tier&&x.classes?.includes("warlock")&&cards.some(card=>card.type==="spell"&&card.source?.edition==="2014"&&spellIdentityName(card.name)===spellIdentityName(x.name)&&spellIdentityLevel(card.attributes?.livello)===tier));
 const ctx=classSpellcasting(a).find(row=>row.id==="warlock");
 if(n==="magia del patto"||n==="pact magic")return level===1&&ctx?.ability==="car"&&ctx.maxSpellLevel===1&&classSlots(a).some(x=>x.livello===1&&x.totale===1&&x.recupero==="breve")&&access(0)&&access(1);
 const pacts=pactOptions(a,catalog).map(x=>x.id);
 if(["dono del patto","i doni del patto","pact boon"].includes(n))return level===3&&["chain","blade","tome"].every(x=>pacts.includes(x));
 const pact={"patto della catena":"chain","patto della lama":"blade","patto del tomo":"tome","patto del talismano":"talisman"}[n];
 if(pact)return level===3&&pacts.includes(pact);
 if(["suppliche occulte","eldritch invocations"].includes(n)){
  const keys=new Set((catalog.invocations??[]).filter(x=>x.source?.edition==="2014").map(x=>x.key));
  return level===2&&invocationClassLimit(a)===2&&invocationClassLimit({...a,livello:18})===8&&keys.size===invocationLinked.size&&[...keys].every(k=>invocationLinked.has(k));
 }
 const arc=n.match(/^arcanum mistico(?: [—–-]?\s*(?:livello )?([6-9])(?:° livello)?)?$/);
 if(arc){const tier=(level+1)/2,f=arcanumFeature(a,tier);return [11,13,15,17].includes(level)&&(!arc[1]||Number(arc[1])===tier)&&ctx?.maxKnownLevel===tier&&f?.total===1&&f.recovery==="lungo"&&access(tier);}
 if(["maestro dell occulto","maestro occulto","eldritch master"].includes(n))return level===20&&classFeatures(a).some(f=>f.id==="eldritch-master"&&f.total===1&&f.recovery==="lungo")&&classSlots(a).some(x=>x.livello===5&&x.totale===4&&x.recupero==="breve");
 return false;
}
// Exact Tasha p.43 Fighter optional combat styles. Separate grants,
 // genuine held equipment, real attacks/reaction and independent superiority
 // dice are covered in optionalCombatStyles, battleMaster and the sheet.
function reviewedFighterStyles(c,r,catalog){
 if(c.id!=="fighter"||c.edition!=="2014"||!r.fromInventory||r.subclass||canonicalClassName(r.origin)!==canonicalClassName(c.name)||Number(r.level)!==1||r.source?.edition!=="2014"||r.source.title!=="Calderone Omnicomprensivo di Tasha"||Number(r.source.page)!==43)return false;
 const n=clean(r.label),ids={"combattere alla cieca":"blind-fighting","combattere con armi da lancio":"thrown-weapon","combattere disarmato":"unarmed-fighting","intercettazione":"interception","tecnica superiore":"superior-technique"};
 const grant=fightingStyleGrants({classe:c.name,livello:1,regolamento:"2014"}).find(g=>g.id==="fighter-1");
 const techniques=(catalog.subclasses??[]).some(s=>s.source?.edition==="2014"&&canonicalClassName(s.parent)==="guerriero"&&clean(s.name)==="maestro di battaglia"&&s.progression?.some(p=>p.level===3&&clean(p.label).includes("superiorit")));
 return n==="opzioni dello stile di combattimento"?Object.values(ids).every(id=>grant?.choices.includes(id))&&techniques:Boolean(ids[n]&&grant?.choices.includes(ids[n])&&(ids[n]!=="superior-technique"||techniques));
}
// Owner Italian PHB pp.73–74: exact class-level superiority pool and die
// progression, plus the single verified artisan-tool choice.
function reviewedBattleCore(c,r,sub,catalog){
 if(c.id!=="fighter"||c.edition!=="2014"||clean(c.sub)!=="maestro di battaglia"||clean(r.origin)!=="maestro di battaglia"||!r.fromInventory||r.source?.edition!=="2014"||r.source.title!=="Manuale del Giocatore"||sub?.source?.edition!=="2014"||sub.source.title!==r.source.title)return false;
 const n=clean(r.label),level=Number(r.level),progression=sub.progression?.find(p=>p.level===level);
 if(!progression||c.level<level)return false;
 const a={classe:c.name,sottoclasse:sub.name,livello:level,regolamento:"2014",for:16,des:16},info=battleMasterInfo(a,catalog);
 if(!info?.isBattleMaster)return false;
 if(n==="studioso di guerra")return level===3&&Number(r.source.page)===73&&/stud(?:ioso|ente) di guerra/.test(clean(progression.label))&&studentToolOptions(a,catalog).length>0;
 if(n==="superiorita in combattimento")return level===3&&Number(r.source.page)===73&&clean(progression.label).includes(n)&&info.die===8&&info.classLimit===3&&info.pool.total===4&&info.choices.length===23;
 const updated=n==="superiorita in combattimento migliorata (d10)"?10:n==="superiorita in combattimento migliorata (d12)"?18:null;
 return Boolean(updated&&level===updated&&Number(r.source.page)===74&&clean(progression.label).includes("superiorita in combattimento migliorata")&&clean(progression.label).includes(level===10?"d10":"d12")&&info.die===(level===10?10:12)&&info.pool.total===(level===10?5:6));
}
// Tasha p.43: the seven actual supplemental choices are source-gated.
// Valutazione Tattica and Scambio have individual saved-sheet events;
// unrelated rows or an unverified subset are not promoted.
function reviewedBattleManeuver(c,r,catalog){
 if(c.id!=="fighter"||c.edition!=="2014"||clean(c.sub)!=="maestro di battaglia"||clean(r.origin)!=="maestro di battaglia"||!r.fromInventory||Number(r.level)!==3||c.level<3||r.source?.edition!=="2014"||r.source.title!=="Calderone Omnicomprensivo di Tasha"||Number(r.source.page)!==43)return false;
 const n=clean(r.label),id={"valutazione tattica":"tactical-assessment","scambio":"switch",...(r.id==="ref_7ba271f5cfac5556b68680da460974b1"?{"colpo afferrante":"grapple-strike"}:{})}[n],choices=availableBattleManeuvers(catalog);
 return Boolean(id&&choices.length===23&&choices.some(m=>m.id===id));
}
// PHB p.63: exact Life Domain bonus armor training. It is automatic at
// Cleric level one even as the secondary class; ordinary Cleric does not
// have heavy armor. Actual armorTrainingRules and browser scenarios verify it.
// PHB p.72: the semicolon fragment belongs to the same verified
// Remarkable Athlete source row, not an independent subclass privilege.
// XGtE p36: actual melee attack ledger (including a miss or verified
// melee spell), and the one missed-attack reroll with short/long recovery.
// External Panache resolution remains partial until other combatants' events
// are integrated; do not promote that rule merely from a local UI preview.
// Owner SCAG pp.134–135 / physical 136–137: all three real Long Death
// events now use actual class level, live equipment Wisdom, and real target
// facts. External creature HP/status are recorded rather than edited.
// XGtE p12: verified external revival costs and the actual conscious-zero
// state. Presenza Zelante remains partial for external recipients' attacks.
// XGtE p54: actual missed attack/save resource, and the real effective
// HP threshold of the level-18 recovery and the shared Divine Magic spell
// choices. Keep healing and wings partial until fully modeled.
function reviewedDivineSoulEvents(c,r,sub){
 if(c.id!=="sorcerer"||c.edition!=="2014"||clean(c.sub)!=="anima divina"||clean(r.origin)!=="anima divina"||!r.fromInventory||r.source?.edition!=="2014"||r.source.title!=="Guida Onnicomprensiva di Xanathar"||Number(r.source.page)!==54||sub?.source?.edition!=="2014"||sub.source.title!==r.source.title||Number(sub.source.page)!==54)return false;
 const spec={"ref_0880b86db388364b90f95f81b46b8ae8":[1,"magia divina"],"ref_afd64105c816502c4d74b0185b59d07d":[1,"prescelto dagli dei"],"ref_32529e96df18565db6aa7f9ec6bbe91b":[18,"recupero ultraterreno"]}[r.id];
 if(!spec||Number(r.level)!==spec[0]||c.level<spec[0]||clean(r.label)!==spec[1]||!sub.progression?.some(p=>p.level===spec[0]&&clean(p.label).includes(spec[1]+":")))return false;
 const a={classe:"Stregone",sottoclasse:"Anima Divina",livello:spec[0],regolamento:"2014",car:16,punti_ferita:100,pf_attuali:20};
 if(spec[1]==="magia divina"){
  const spell=(id,name,livello)=>({id,name,type:"spell",attributes:{livello,tempo_lancio:"1 azione",durata:"Istantanea"}}),cure=spell("review-cure","Cura Ferite",1),guide=spell("review-guide","Guida",0),bless=spell("review-bless","Benedizione",1),shield=spell("review-shield","Scudo",1),higher=spell("review-higher","Arma Spirituale",2),baseSpells=[cure,guide,bless,shield,higher],catalog={edition:"2014",baseSpells,baseSpellAccess:baseSpells.map(x=>({name:x.name,spellLevel:x.attributes.livello,classes:[x===shield?"sorcerer":"cleric"]}))},options={catalog};
  const initial={...a,...chooseDivineAffinity(a,"good",catalog)},ctx=classSpellcasting(initial).find(x=>x.id==="sorcerer"),next={...initial,livello:2},choices=divineReplacementOptions(next,catalog);
  return divineAffinityKnown(initial,cure,options)&&automaticClassSpell(initial,ctx,cure,1,options)&&spellClassCandidates(initial,guide,0,{catalog,learning:true}).some(x=>x.id==="sorcerer")&&spellClassCandidates(initial,shield,1,{catalog,learning:true}).some(x=>x.id==="sorcerer")&&choices.length===1&&choices[0].id===bless.id&&divineReplacementOptions({...next,...markDivineOrdinaryReplacement(next)},catalog).length===0;
 }
 if(spec[0]===1){const f=classFeatures(a).find(x=>x.id==="favored-gods");return favoredGodsAvailable(a)&&f?.total===1&&f.recovery==="breve";}
 const f=classFeatures(a).find(x=>x.id==="unearthly-recovery");return f?.total===1&&f.recovery==="lungo"&&f.belowHalf===true&&!classFeatures({...a,livello:17}).some(x=>x.id===f.id);
}
function reviewedZealotEvents(c,r,sub,catalog){
 if(c.id!=="barbarian"||c.edition!=="2014"||!isZealotContext(c)||clean(r.origin)!=="cammino dello zelota"||!r.fromInventory||r.source?.edition!=="2014"||r.source.title!=="Guida Onnicomprensiva di Xanathar"||Number(r.source.page)!==12||sub?.source?.edition!=="2014"||sub.source.title!==r.source.title||Number(sub.source.page)!==12)return false;
 const spec={"ref_6e376e31beb80a0940ab4c58345d302a":[3,"guerriero degli dei"],"ref_542600e303ffbab93323345c08cb4ad4":[14,"ira imperitura"]}[r.id];
 if(!spec||Number(r.level)!==spec[0]||c.level<spec[0]||clean(r.label)!==spec[1]||!sub.progression?.some(p=>p.level===spec[0]&&clean(p.label).includes(spec[1]+":")))return false;
 const a={classe:"Barbaro",sottoclasse:"Cammino dello Zelota",livello:spec[0],regolamento:"2014",punti_ferita:80,pf_attuali:0};
 if(spec[0]===3){const options=zealotMaterialWaiverOptions(a,catalog);return zealotWarriorOfGods(a)&&options.length===4&&[300,500,1000,25000].every(g=>options.some(x=>x.minimumGold===g&&x.materialRequired===false));}
 const active={...a,privilegi_classe_gioco:{active:{rage:{rounds:1,edition:"2014"}}}};return rageBeyondDeathFromContexts(active,gameClassContexts(active))&&!rageBeyondDeathFromContexts({...active,livello:13},gameClassContexts({...active,livello:13}));
}
function reviewedLongDeathEvents(c,r,sub){
 if(c.id!=="monk"||c.edition!=="2014"||clean(c.sub)!=="via della lunga morte"||clean(r.origin)!=="via della lunga morte"||!r.fromInventory||r.source?.edition!=="2014"||r.source.title!=="Guida degli Avventurieri alla Costa della Spada"||sub?.id!=="ref_954d19c5221d4159881f6fd7e889a751"||sub.source?.edition!=="2014"||sub.source.title!==r.source.title||Number(sub.source.page)!==134)return false;
 const spec={"ref_8d926dce8736d5a83cc39449662d5185":[3,134,"tocco della morte"],"ref_93eef50e4929732038367bf8c56c9329":[6,134,"ora del mietitore"],"ref_4701da1e7385094da60aecaeef799f80":[17,135,"tocco della lunga morte"]}[r.id];
 if(!spec||Number(r.level)!==spec[0]||c.level<spec[0]||Number(r.source.page)!==spec[1]||clean(r.label)!==spec[2]||!sub.progression?.some(p=>p.level===spec[0]&&clean(p.label).startsWith(spec[2]+":")))return false;
 const a={classe:"Monaco",sottoclasse:"Via della Lunga Morte",livello:spec[0],regolamento:"2014",sag:16,punti_ferita:80,pf_attuali:50},dynamic={enabled:true,hasActive:true,status:"ready",scores:{sag:22}},info=longDeathInfo(a,[],dynamic);return info?.level===spec[0]&&info.temporary===spec[0]+6&&info.dc===14+2+Math.floor((spec[0]-1)/4);
}
function reviewedSwashbucklerEvents(c,r,sub){
 if(c.id!=="rogue"||c.edition!=="2014"||clean(c.sub)!=="spadaccino"||clean(r.origin)!=="spadaccino"||!r.fromInventory||r.source?.edition!=="2014"||r.source.title!=="Guida Onnicomprensiva di Xanathar"||Number(r.source.page)!==36||sub?.source?.edition!=="2014"||sub.source.title!==r.source.title||Number(sub.source.page)!==36)return false;
 const spec={"ref_46418a691b11e5769a0071a3c616bf37":[3,"gioco di gambe"],"ref_f9b7ad6927143fb212409720b82ee3d2":[17,"maestro duellante"]}[r.id];
 if(!spec||Number(r.level)!==spec[0]||c.level<spec[0]||clean(r.label)!==spec[1]||!sub.progression?.some(p=>p.level===spec[0]&&clean(p.label).startsWith(spec[1]+":")))return false;
 const a={classe:"Ladro",sottoclasse:"Spadaccino",livello:spec[0],regolamento:"2014",punti_ferita:80,pf_attuali:50};
 if(spec[0]===3)return Boolean(swashbuckler(a)&&avoidMeleeRetaliation(a)&&!avoidMeleeRetaliation({...a,livello:2,sottoclasse:""}));
 return masterDuelistAvailable(a)&&!masterDuelistAvailable({...a,livello:16});
}
function reviewedSamuraiTraining(c,r,sub,catalog){
 const label="competenza bonus e spirito combattivo: vantaggio agli attacchi con arma e punti ferita temporanei";
 if(c.id!=="fighter"||c.edition!=="2014"||clean(c.sub)!=="samurai"||clean(r.origin)!=="samurai"||c.level<3||Number(r.level)!==3||r.fromInventory||clean(r.label)!==label||sub?.id!=="ref_767d15c4031a5694b8f6f694a639829f"||sub.source?.edition!=="2014"||sub.source.title!=="Guida Onnicomprensiva di Xanathar"||Number(sub.source.page)!==32||!sub.progression?.some(p=>p.level===3&&clean(p.label)===label))return false;
 const row=(catalog?.featureInventory??[]).find(v=>v.id==="ref_bd2b620394d55642bca44fb570f4684f"&&canonicalClassName(v.parent)==="guerriero"&&clean(v.subclass)==="samurai"&&clean(v.name)==="spirito combattivo"&&Number(v.level)===3&&v.source?.edition==="2014"&&v.source.title===sub.source.title&&Number(v.source.page)===32);if(!row)return false;
 const a={classe:"Guerriero",sottoclasse:"Samurai",livello:3,regolamento:"2014",competenze:["Storia"],linguaggi:["Comune"]},choices=samuraiTrainingOptions(a),spirit=l=>classFeatures({...a,livello:l}).find(f=>f.id==="fighting-spirit");
 return !choices.skills.includes("Storia")&&choices.skills.includes("Persuasione")&&choices.knownLanguages.includes("comune")&&spirit(3)?.total===3&&spirit(3)?.temporary===5&&spirit(10)?.temporary===10&&spirit(15)?.temporary===15;
}
function reviewedSamuraiDeath(c,r,sub){
 if(c.id!=="fighter"||c.edition!=="2014"||clean(c.sub)!=="samurai"||clean(r.origin)!=="samurai"||c.level<18||Number(r.level)!==18||!r.fromInventory||r.id!=="ref_84f6486619db09ee0eaa8fa37ef76f29"||clean(r.label)!=="forza di fronte alla morte"||r.source?.edition!=="2014"||r.source.title!=="Guida Onnicomprensiva di Xanathar"||Number(r.source.page)!==32||sub?.source?.edition!=="2014"||sub.source.title!==r.source.title||Number(sub.source.page)!==32||!sub.progression?.some(p=>p.level===18&&clean(p.label).startsWith("forza di fronte alla morte:")))return false;
 const a={classe:"Guerriero",sottoclasse:"Samurai",livello:18,regolamento:"2014",punti_ferita:80,pf_attuali:5};
 return samuraiDeathEligible(a)&&samuraiDeathAvailable(a)&&!samuraiDeathEligible({...a,livello:17})&&!samuraiDeathAvailable({...a,forza_morte_gioco:{version:1,used:true,active:false}});
}
function reviewedChampionJump(c,r,sub,catalog){
 if(c.id!=="fighter"||c.edition!=="2014"||clean(c.sub)!=="campione"||clean(r.origin)!=="campione"||c.level<7||Number(r.level)!==7||r.fromInventory||clean(r.label)!=="miglioramento dei salti"||sub?.source?.edition!=="2014"||sub.source.title!=="Manuale del Giocatore"||Number(sub.source.page)!==72)return false;
 const row=(catalog?.featureInventory??[]).find(v=>v.id==="ref_404df238be6d5f2a6a47e746fd4c75d8"&&canonicalClassName(v.parent)==="guerriero"&&clean(v.subclass)==="campione"&&clean(v.name)==="atleta straordinario"&&Number(v.level)===7&&v.source?.edition==="2014"&&v.source.title===sub.source.title&&Number(v.source.page)===72);
 const sentence=sub.progression?.some(p=>p.level===7&&clean(p.label).startsWith("atleta straordinario:")&&clean(p.label).includes("miglioramento dei salti"));
 if(!row||!sentence)return false;
 const attrs={classe:"Guerriero",sottoclasse:"Campione",livello:7,regolamento:"2014",for:16};
 return jumpPlan(attrs,{kind:"long",runUp:3,remaining:9}).maximum===5.7&&jumpPlan({...attrs,livello:6},{kind:"long",runUp:3,remaining:9}).maximum===4.8&&jumpPlan(attrs,{kind:"high",runUp:3,remaining:9}).maximum===1.8;
}
function reviewedLifeArmor(c,r,sub){
 if(c.id!=="cleric"||c.edition!=="2014"||clean(c.sub)!=="dominio della vita"||clean(r.origin)!=="dominio della vita"||Number(r.level)!==1||c.level<1||!r.fromInventory||r.source?.edition!=="2014"||r.source.title!=="Manuale del Giocatore"||Number(r.source.page)!==63||sub?.source?.edition!=="2014")return false;
 const n=clean(r.label),id=r.id;
 if(!(id==="ref_abf95d32488c4fee2fb51c573ef40dae"&&n==="competenza bonus"||id==="ref_5ee9027843c0298d9d18cf106d541461"&&n==="competenze bonus (vita)"))return false;
 const rows=[{classe:"Mago",livello:5,sottoclasse:""},{classe:"Chierico",livello:1,sottoclasse:"Dominio della Vita"}],a={classe:"Mago",livello:6,regolamento:"2014",livelli_classi:rows};
 return armorProficiencies(a).heavy&&!armorProficiencies({...a,livelli_classi:[rows[0],{...rows[1],sottoclasse:""}]}).heavy;
}
// PHB p.63: Life Domain Divine Strike is class level 8/14, the
// actual weapon hit on the caster's turn, once per turn, radiant dice.
// The independent combat tests include multiclass, critical and off-turn gates.
function reviewedLifeStrike(c,r,sub){
 if(c.id!=="cleric"||c.edition!=="2014"||clean(c.sub)!=="dominio della vita"||clean(r.origin)!=="dominio della vita"||Number(r.level)!==8||c.level<8||!r.fromInventory||r.source?.edition!=="2014"||r.source.title!=="Manuale del Giocatore"||Number(r.source.page)!==63||sub?.source?.edition!=="2014")return false;
 const n=clean(r.label),id=r.id;
 if(!(id==="ref_7656b3e1ed6da030ef94d8adea4439a3"&&n==="colpo divino"||id==="ref_611b0a2df39dd26993135851ae7717c9"&&n==="colpo divino (vita)"))return false;
 const make=l=>({classe:"Guerriero",livello:l+2,regolamento:"2014",livelli_classi:[{classe:"Guerriero",livello:2},{classe:"Chierico",livello:l,sottoclasse:"Dominio della Vita"}]});
 return clericStrikeAvailable(make(8))&&!clericStrikeAvailable(make(7))&&!clericStrikeAvailable({...make(8),colpi_benedetti_gioco:true});
}
// Wildemount pp.183–184: exact Echo Knight resources and decisions have
// actual attack/turn/save-reopen tests, including the independent Echo
// saving throw with inherited sheet modifier and no owner resource spend.
function reviewedEchoFeature(c,r,sub){
 if(c.id!=="fighter"||c.edition!=="2014"||clean(c.sub)!=="cavaliere dell eco"||clean(r.origin)!=="cavaliere dell eco"||!r.fromInventory)return false;
 const n=clean(r.label),expected={"manifestare eco":[3,183],"incarnazione scatenata":[3,183],"avatar dell eco":[7,183],"martire d ombra":[10,183],"recuperare potenziale":[15,184],"legione di uno":[18,184]}[n];
 return Boolean(expected&&Number(r.level)===expected[0]&&c.level>=expected[0]&&r.source?.edition==="2014"&&r.source.title==="Explorer's Guide to Wildemount"&&Number(r.source.page)===expected[1]&&sub?.source?.edition==="2014"&&sub.source.title===r.source.title&&sub.progression?.some(p=>p.level===expected[0]&&clean(p.label).includes(n)));
}
// Owner Tasha physical 41 / printed 40: the three constellations and
// cosmic omen now have actual saved-sheet events. Require their own reviewed
// source row, tier and progression; never upgrade a same-name rule elsewhere.
function reviewedStarsBase(c,r,sub,catalog){
 if(c.id!=="druid"||c.edition!=="2014"||clean(c.sub)!=="circolo delle stelle"||clean(r.origin)!=="circolo delle stelle"||sub?.source?.edition!=="2014"||sub.source.title!=="Calderone Omnicomprensivo di Tasha")return false;
 const n=clean(r.label),level=Number(r.level),title=level===2?"forma siderale":level===6?"profezia cosmica":null;
 if(!title||c.level<level||r.fromInventory&&(r.source?.edition!=="2014"||r.source.title!==sub.source.title||Number(r.source.page)!==40))return false;
 const row=(catalog.featureInventory??[]).some(v=>canonicalClassName(v.parent)==="druido"&&clean(v.subclass)==="circolo delle stelle"&&Number(v.level)===level&&clean(v.name)===title&&v.source?.edition==="2014"&&v.source.title===sub.source.title&&Number(v.source.page)===40);
 const progression=sub.progression?.find(p=>p.level===level);
 if(!row||!progression)return false;
 const a={classe:c.name,sottoclasse:sub.name,livello:level,regolamento:"2014",sag:16};
 if(level===2)return ["forma siderale","arciere 1d8+saggezza radioso","calice cura 1d8+saggezza extra","drago minimo 10 nei tiri pertinenti"].includes(n)&&clean(progression.label).includes(n)&&starryEligibility(a).ok&&starryDiceCount(a)===1;
 return ["profezia cosmica","presagio cosmico","presagio cosmico: reazione per aggiungere o sottrarre 1d6 a un tiro, usi pari alla competenza per riposo lungo"].includes(n)&&(/(?:presagio cosmico|profezia cosmica)/.test(clean(progression.label)))&&cosmicOmenAvailable(a,[],catalog)&&cosmicOmenPool(a)?.feature?.total===3;
}
// Tasha p.41: 2d8, actual start-of-turn switch and the temporary
// Dragon fly/hover mode have dedicated tests and a compiled multiclass sheet.
function reviewedStarsConstellations(c,r,sub){
 if(c.id!=="druid"||c.edition!=="2014"||clean(c.sub)!=="circolo delle stelle"||clean(r.origin)!=="circolo delle stelle"||Number(r.level)!==10||c.level<10||sub?.source?.edition!=="2014"||sub.source.title!=="Calderone Omnicomprensivo di Tasha")return false;
 const n=clean(r.label),source=r.fromInventory?r.source:sub.source;
 if(source?.edition!=="2014"||source.title!==sub.source.title||r.fromInventory&&Number(source.page)!==41)return false;
 return ["costellazioni scintillanti","drago volo 6 m, fluttuazione","puo cambiare costellazione durante l effetto"].includes(n)&&Boolean(sub.progression?.some(p=>p.level===10&&clean(p.label).includes(n)));
}
function verifiedSpellcastingPartial(c,r,main,catalog){
 if(c.edition!=="2014"||canonicalClassName(r.origin)!==canonicalClassName(c.name))return false;
 const n=clean(r.label),level=Number(r.level),source=r.fromInventory?r.source:main?.source;if(source?.edition!=="2014")return false;
 const a={classe:c.name,sottoclasse:c.sub,livello:level,regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16};
 const caster=classSpellcasting(a).some(x=>x.id===c.id);
 if(['incantesimi','magia del patto'].includes(n))return caster;
 // Exact base-feature names imported from the user's sources. The rule
 // engines already cover selection and in-sheet use, but external spellbook
 // facts, optional lists and some world-facing effects remain partial.
 if(c.id==="artificer"){
  if(level===1&&["inventore magico","magical tinkering"].includes(n))return tinkeringLimit(a)>0;
  if(level===2&&["infondere negli oggetti","infondere oggetto","infondere un oggetto","infusioni conosciute","infuse item"].includes(n)){const lim=infusionLimits(a);return lim.known===4&&lim.active===2;}
  const infusion=(catalog?.infusions??[]).find(i=>i.source?.edition==="2014"&&i.level===level&&(i.id===r.id||clean(i.name)===n));
  if(infusion)return infusion.target==="replica"||infusionOptions(a,catalog).some(i=>i.id===infusion.id&&i.optionKey===infusion.key);
 }
 if(c.id==="rogue"&&level===18&&["inafferrabile","elusive"].includes(n))return elusiveActive(a);
 if(c.id==="wizard"&&level===1&&n==="libro degli incantesimi")return caster;
 if(c.id==="sorcerer"&&((level===3&&n==="opzioni della metamagia")||([10,17].includes(level)&&n==="metamagia aggiuntiva")))return metamagicLimit(a)===(level===3?2:level===10?3:4);
 if(c.id==="paladin"&&level===18&&n==="miglioramento aura (9 m)")return passiveClassRules(a).some(r=>r.name==="Aura di Protezione"&&r.value.includes("9 m"))&&passiveClassRules(a).some(r=>r.name==="Aura di Coraggio"&&r.value.includes("9 m"));
 if(c.id==="warlock"&&level===2&&n==="suppliche occulte (xanathar)")return (catalog?.invocations??[]).some(i=>i.source?.edition==="2014");
 const extra={wizard:"incantesimi del mago aggiuntivi",warlock:"incantesimi del warlock aggiuntivi",sorcerer:"incantesimi dello stregone aggiuntivi",ranger:"incantesimi del ranger aggiuntivi"};
 if(caster&&extra[c.id]===n)return (catalog?.baseSpellAccess??[]).some(g=>g.optionalClasses?.includes(c.id));
 return false;
}
// Distinct source headings may describe one already-projected table. Do
// not assume that a same-name heading proves the table exists: verify its
// actual subclass, edition, exact tiers and cardinality first.
function reviewedSubclassTable(c,r,sub,catalog){
 if(c.edition!=="2014"||!sub||sub.source?.edition!=="2014"||clean(r.origin)!==clean(sub.name)||r.fromInventory&&r.source?.edition!=="2014")return false;
 const n=clean(r.label),level=Number(r.level);if(!["warlock","cleric","paladin","artificer","druid"].includes(c.id)||!/(?:incantesimi|lista ampliata)/.test(n))return false;
 const rows=(catalog.spellAccess||[]).filter(a=>a.source?.edition==="2014"&&canonicalClassName(a.parent)===canonicalClassName(c.name)&&clean(a.subclass)===clean(sub.name));
 const table=(mode,tiers)=>tiers.every(([classLevel,spellLevel,count])=>new Set(rows.filter(a=>a.mode===mode&&a.classLevel===classLevel&&a.spellLevel===spellLevel).map(a=>clean(a.name)+":"+(a.patronKind||""))).size===count);
 if(c.id==="warlock"&&level===1&&["lista ampliata degli incantesimi","lista ampliata degli incantesimi del genio","lista ampliata degli incantesimi (imperituro)","incantesimi aggiuntivi","incantesimi aggiuntivi del non morto","incantesimi aggiuntivi dell insondabile","incantesimi ampliati del patrono"].includes(n)){
  const isGenie=clean(sub.name)==="il genio";return table("expanded",[1,2,3,4,5].map(k=>[k*2-1,k,isGenie?5:2]))&&(!isGenie||table("expanded",[[17,9,1]]));
 }
 if(c.id==="cleric"&&level===1&&["incantesimi del dominio sempre preparati ai livelli previsti","incantesimi del dominio della tempesta"].includes(n))return table("prepared",[1,2,3,4,5].map(k=>[k*2-1,k,2]));
 if(c.id==="paladin"&&level===3&&["incantesimi del giuramento sostitutivi","incantesimi di giuramento","incantesimi del giuramento di devozione"].includes(n))return table("prepared",[3,5,9,13,17].map((k,i)=>[k,i+1,2]));
 if(c.id==="artificer"&&level===3&&clean(sub.name)==="armaiolo"&&n==="incantesimi dell armaiolo")return table("prepared",[3,5,9,13,17].map((k,i)=>[k,i+1,2]));
 if(c.id==="druid"&&clean(sub.name)==="circolo della terra"&&[3,5,7,9].includes(level)&&n===`incantesimi del circolo (${level}° livello)`){
  const terrain=rows.filter(a=>a.mode==="prepared"&&a.classLevel===level&&a.spellLevel===(level+1)/2&&a.terrain),names=new Set(terrain.map(a=>clean(a.terrain)));return names.size===8&&[...names].every(t=>new Set(terrain.filter(a=>clean(a.terrain)===t).map(a=>clean(a.name))).size===2);
 }
 return false;
}
// A table heading covers known/prepared/expanded spell eligibility, not
// every effect of each spell. Link only an exact heading with the actual
// source table, complete card identities, real class-level gates, and the
// correct prepare-versus-learn distinction. Composite privileges remain separate.
function reviewedSpellTableGrant(c,r,sub,catalog){
 if(c.edition!=="2014"||!sub||sub.source?.edition!=="2014"||clean(r.origin)!==clean(sub.name)||r.fromInventory&&r.source?.edition!=="2014")return false;
 const n=clean(r.label),s=clean(sub.name),level=Number(r.level),source=r.fromInventory?r.source:sub.source;
 if(!source?.title)return false;
 let mode="prepared",tiers=[],terrain=false;
 const full=[1,2,3,4,5].map(k=>[k*2-1,k,2]),half=[3,5,9,13,17].map((k,i)=>[k,i+1,2]);
 if(c.id==="cleric"&&level===1&&s.startsWith("dominio ")&&["incantesimi del "+s,"incantesimi del dominio sempre preparati ai livelli previsti"].includes(n))tiers=full;
 else if(c.id==="paladin"&&level===3&&(["incantesimi del "+s,"incantesimi di giuramento","incantesimi di giuramento sempre preparati"].includes(n)||s==="paladino apostata"&&["incantesimi del giuramento sostitutivi","incantesimi da apostata"].includes(n)||s==="giuramento di dedizione"&&n==="incantesimi del giuramento di devozione"))tiers=half;
 else if(c.id==="artificer"&&level===3&&({"armaiolo":["incantesimi dell armaiolo"],"fabbro da battaglia":["incantesimi del fabbro da battaglia"],"alchimista":["incantesimi dell alchimista"],"artigliere":["incantesimi dell artigliere"]}[s]??[]).includes(n))tiers=half;
 else if(c.id==="druid"&&s==="circolo della fiamma"&&level===2&&["incantesimi del circolo della fiamma","incantesimi del circolo della fiamma sempre preparati in base al livello"].includes(n))tiers=[[2,1,2],...full.slice(1)];
 else if(c.id==="druid"&&s==="circolo delle spore"&&[2,3].includes(level)&&["incantesimi del circolo delle spore","incantesimi del circolo sempre preparati"].includes(n))tiers=[[2,0,1],...full.slice(1)];
 else if(c.id==="druid"&&s==="circolo della terra"&&[3,5,7,9].includes(level)&&n===`incantesimi del circolo (${level}° livello)`){tiers=[[level,(level+1)/2,16]];terrain=true;}
 else if(c.id==="ranger"&&level===3&&(["viandante fatato","custode degli sciami","viandante dell orizzonte","cacciatore delle tenebre"].includes(s)&&n==="magia del "+s||s==="uccisore di mostri"&&n==="magia dell uccisore di mostri"))tiers=[...(s==="custode degli sciami"?[[3,0,1]]:[]),...half.map(([cl,sl])=>[cl,sl,1])];
 else if(c.id==="sorcerer"&&s==="mente aberrante"&&level===1&&n==="incantesimi psionici aggiuntivi in base al livello")tiers=[[1,0,1],...full];
 else if(c.id==="warlock"&&level===1){
  const specific={"il genio":["lista ampliata degli incantesimi del genio"],"l imperituro":["lista ampliata degli incantesimi (imperituro)"],"il non morto":["incantesimi aggiuntivi del non morto"],"l insondabile":["incantesimi aggiuntivi dell insondabile"],"lama del sortilegio":["lista ampliata degli incantesimi della lama del sortilegio"],"il celestiale":["lista ampliata degli incantesimi del celestiale"],"l immondo":["lista ampliata degli incantesimi dell immondo"]};
  const labels=["lista ampliata degli incantesimi","incantesimi aggiuntivi","incantesimi ampliati del patrono",...(specific[s]??[])];
  if(!labels.includes(n))return false;mode="expanded";tiers=s==="il genio"?[...full.map(([cl,sl])=>[cl,sl,5]),[17,9,1]]:full;
 }else return false;
 if(!tiers.length)return false;
 const rows=(catalog?.spellAccess??[]).filter(a=>a.source?.edition==="2014"&&a.source?.title&&canonicalClassName(a.parent)===canonicalClassName(c.name)&&clean(a.subclass)===s&&a.mode===mode);
 const cards=[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])];
 for(const [cl,sl,expected] of tiers){
  const group=rows.filter(a=>a.classLevel===cl&&a.spellLevel===sl);
  if(group.length!==expected||new Set(group.map(a=>spellIdentityName(a.name)+":"+(a.terrain??a.patronKind??""))).size!==expected)return false;
  if(terrain){const names=new Set(group.map(a=>clean(a.terrain)));if(names.size!==8||names.has("")||[...names].some(t=>group.filter(a=>clean(a.terrain)===t).length!==2))return false;}
  if(s==="il genio"&&sl<=5){if(new Set(group.map(a=>a.patronKind??"")).size!==5||["dao","djinni","efreeti","marid"].some(k=>!group.some(a=>a.patronKind===k)))return false;}
  for(const a of group){
   const card=cards.find(x=>spellIdentityName(x.name)===spellIdentityName(a.name)&&spellIdentityLevel(x.attributes?.livello)===sl&&x.type==="spell"&&x.source?.edition==="2014"&&typeof x.attributes?.tempo_lancio==="string"&&x.attributes.tempo_lancio.trim()&&typeof x.attributes?.durata==="string"&&x.attributes.durata.trim());
   if(!card)return false;
   let attrs={classe:c.name,sottoclasse:sub.name,livello:cl,regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16,incantesimi:[],...(a.terrain?{terreno_circolo:a.terrain}:{})};
   if(a.patronKind)try{attrs={...attrs,...chooseGenie(attrs,{type:a.patronKind,shape:"lamp"})};}catch{return false;}
   const options={catalog};
   if(!subclassSpellAccess(attrs,card,sl,options).some(x=>x.mode===mode&&spellIdentityName(x.name)===spellIdentityName(a.name)))return false;
   if(knownSpell(attrs,card,options)!==(mode==="prepared"))return false;
   if(mode==="expanded"&&!spellClassCandidates(attrs,card,sl,{catalog,learning:true}).some(x=>x.id===c.id))return false;
   if(cl>1&&subclassSpellAccess({...attrs,livello:cl-1},card,sl,options).some(x=>x.classLevel===cl&&x.mode===mode))return false;
  }
 }
 return true;
}
function reviewedDevotionAura(c,r,sub){
 if(c.edition!=="2014"||c.id!=="paladin"||!sub||sub.source?.edition!=="2014"||clean(r.origin)!==clean(sub.name)||r.fromInventory&&r.source?.edition!=="2014"||!["giuramento di dedizione","giuramento di devozione","oath of devotion"].includes(clean(sub.name)))return false;
 const n=clean(r.label),level=Number(r.level);
 if(!(level===7&&["aura di devozione","aura di dedizione","aura of devotion"].includes(n)||level===18&&["aura di devozione: ampliamento","aura di dedizione: ampliamento"].includes(n)))return false;
 const a={classe:c.name,sottoclasse:sub.name,livello:level,regolamento:"2014",car:16,pf_attuali:50};
 try{return paladinAuraInfo(a)?.devotion===true&&paladinAllySave(a,{target:"Fixture",meters:level===18?9:3,friendly:true,against:"charm"}).aura_paladino_gioco.last.immune===true;}catch{return false;}
}
function reviewedSubclassAttack(c,r,sub,catalog){
 if(c.edition!=="2014"||c.id!=="bard"||!sub||sub.source?.edition!=="2014"||clean(r.origin)!==clean(sub.name)||r.fromInventory&&r.source?.edition!=="2014"||Number(r.level)!==6||!["collegio delle spade","collegio del valore"].includes(clean(sub.name)))return false;
 const labels=["attacco extra","attacco extra ("+clean(sub.name)+")","attacco extra: due attacchi con l azione attaccare"];
 if(!labels.includes(clean(r.label))||!sub.progression?.some(p=>p.level===6&&clean(p.label).includes("attacco extra")))return false;
 const a={classe:c.name,sottoclasse:sub.name,livello:6,regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16};return ordinaryAttackCapacity(a,{...c,level:6,sub:clean(sub.name)},catalog)===2;
}
const reviewedWizardSchools={"scuola di abiurazione":"abiuratore","scuola di ammaliamento":"ammaliatore","scuola di divinazione":"divinatore","scuola di evocazione":"evocatore","scuola di illusione":"illusionista","scuola di invocazione":"invocatore","scuola di necromanzia":"necromante","scuola di trasmutazione":"trasmutatore"};
// Exact composite descriptions, manually reviewed against the named tests.
// They do not claim fully linked automation; each still represents real rules/table facts.
const reviewedCompositeAliases=[
 [
  "Bardo",
  "Collegio Delle Spade",
  3,
  "Competenze Bonus: armature medie e scimitarre",
  "swordsBard.test.js"
 ],
 [
  "Bardo",
  "Collegio della Creazione",
  6,
  "Esibizione Animata: anima un oggetto come Oggetto Danzante che agisce a supporto del bardo",
  "creationBard.test.js"
 ],
 [
  "Bardo",
  "Collegio della Sapienza",
  3,
  "Competenze Bonus (Sapienza)",
  "bardLore.test.js; CardEditor.test.jsx; real E2E Lore six skills"
 ],
 [
  "Bardo",
  "Collegio della Sapienza",
  3,
  "Competenze Bonus: tre competenze nelle abilità a scelta",
  "bardLore.test.js; CardEditor.test.jsx; real E2E Lore six skills"
 ],
 [
  "Bardo",
  "Collegio della Sapienza",
  3,
  "Parole Taglienti sottraggono un dado di Ispirazione Bardica a tiri di attacco, abilità o danni di un avversario",
  "bardLore.test.js; CardEditor.test.jsx; real E2E Lore six skills"
 ],
 [
  "Mago",
  "Scuola di Divinazione",
  2,
  "Divinatore Sapiente e Portento",
  "portent.test.js; reviewed savant copying"
 ],
 [
  "Mago",
  "Scuola di Invocazione",
  2,
  "Invocatore Sapiente e Plasmare Incantesimi",
  "evocationRules.test.js; reviewed savant copying"
 ],
 [
  "Mago",
  "Scuola di Ammaliamento",
  2,
  "Ammaliatore Sapiente e Sguardo Ipnotico",
  "enchantmentRules.test.js; reviewed savant copying"
 ],
 [
  "Mago",
  "Scuola di Evocazione",
  2,
  "Evocatore Sapiente e Evocazione Minore",
  "conjurationRules.test.js; reviewed savant copying"
 ],
 [
  "Mago",
  "Scuola di Necromanzia",
  2,
  "Necromante Sapiente e Raccolto Macabro",
  "necromancyRules.test.js; reviewed savant copying"
 ],
 [
  "Mago",
  "Scuola di Illusione",
  2,
  "Illusione Minore Migliorata e Illusionista Sapiente",
  "illusionistRules.test.js; reviewed savant copying"
 ],
 [
  "Mago",
  "Scuola di Trasmutazione",
  2,
  "Alchimia Minore e Trasmutatore Sapiente",
  "transmuterRules.test.js; reviewed savant copying"
 ],
 [
  "Mago",
  "Scuola di Abiurazione",
  2,
  "Abiuratore Sapiente e Interdizione Arcana",
  "abjuration.test.js; reviewed savant copying"
 ],
 [
  "Mago",
  "Canto della Lama",
  2,
  "Arte della Guerra e del Canto",
  "bladesinger.test.js; real E2E managed equipment"
 ],
 [
  "Warlock",
  "Lama del Sortilegio",
  1,
  "Incantesimi aggiuntivi, Maledizione della Lama del Sortilegio, Guerriero del Sortilegio: uso del Carisma con arma idonea",
  "hexblade.test.js; verified patron spell tables"
 ],
 [
  "Warlock",
  "Lama del Sortilegio",
  10,
  "Armatura del Sortilegio: l'obiettivo della maledizione può mancare automaticamente l'attacco dopo tiro appropriato",
  "hexblade.test.js; verified patron spell tables"
 ],
 [
  "Warlock",
  "Il Grande Antico",
  1,
  "Mente Risvegliata: comunica telepaticamente con creature visibili entro 9 m che comprendano almeno una lingua",
  "greatOldOne.test.js"
 ],
 [
  "Warlock",
  "Il Grande Antico",
  6,
  "Interdizione Entropica: reazione per imporre svantaggio a un attacco contro di sé",
  "greatOldOne.test.js"
 ],
 [
  "Warlock",
  "Il Grande Antico",
  6,
  "se l'attacco manca, vantaggio al prossimo attacco contro la creatura entro il turno successivo, una volta per riposo breve o lungo",
  "greatOldOne.test.js"
 ],
 [
  "Warlock",
  "Il Grande Antico",
  10,
  "Scudo dei Pensieri: immunità alla lettura mentale involontaria, resistenza ai danni psichici e riflesso dei danni psichici ricevuti",
  "greatOldOne.test.js"
 ],
 [
  "Warlock",
  "Il Celestiale",
  14,
  "Vendetta Ardente: quando dovrebbe effettuare un tiro salvezza contro la morte può rialzarsi e ferire creature circostanti",
  "celestialPatron.test.js"
 ],
 [
  "Warlock",
  "Il Signore Fatato",
  1,
  "Patrono fatato: lista ampliata di incantesimi e Presenza Fatata per affascinare o spaventare creature in un'area",
  "archfeyRules.test.js; verified patron spell tables"
 ],
 [
  "Warlock",
  "Il Signore Fatato",
  6,
  "Fuga Nebbiosa: può teletrasportarsi e diventare invisibile dopo avere subito danni, una volta per riposo appropriato",
  "archfeyRules.test.js; verified patron spell tables"
 ],
 [
  "Warlock",
  "Il Signore Fatato",
  6,
  "Fuga Velata",
  "archfeyRules.test.js; verified patron spell tables"
 ],
 [
  "Warlock",
  "Il Signore Fatato",
  10,
  "può riflettere il tentativo di affascinamento",
  "archfeyRules.test.js; verified patron spell tables"
 ],
 [
  "Warlock",
  "L'Immondo",
  1,
  "Benedizione dell'Oscuro e Lista Ampliata degli Incantesimi dell'Immondo",
  "fiendPatron.test.js; verified patron spell tables"
 ],
 [
  "Guerriero",
  "Cavaliere Runico",
  3,
  "competenza negli strumenti da fabbro, Rune del Gigante e Potenza del Gigante.",
  "runeKnight.test.js"
 ],
 [
  "Guerriero",
  "Cavaliere Runico",
  7,
  "Scudo Runico.",
  "runeKnight.test.js"
 ],
 [
  "Guerriero",
  "Cavaliere Runico",
  10,
  "Statura Gigantesca.",
  "runeKnight.test.js"
 ],
 [
  "Guerriero",
  "Cavaliere Runico",
  15,
  "Maestro delle Rune.",
  "runeKnight.test.js"
 ],
 [
  "Guerriero",
  "Cavaliere Runico",
  18,
  "Colosso Runico. Le rune concedono effetti magici attivi e passivi e crescono secondo la tabella del manuale.",
  "runeKnight.test.js"
 ],
 [
  "Druido",
  "Circolo della Terra",
  2,
  "Trucchetto Bonus da druido, Recupero Naturale per recuperare slot durante un riposo breve",
  "landDruid.test.js; landNaturalRecovery.test.js"
 ],
 [
  "Druido",
  "Circolo della Terra",
  6,
  "Passo della Terra: attraversa terreni difficili non magici senza costi addizionali e protegge da alcuni impedimenti vegetali",
  "landDruid.test.js; landNaturalRecovery.test.js"
 ],
 [
  "Druido",
  "Circolo della Terra",
  10,
  "Protezione della Natura: immunità a veleno e malattia e protezione da certe condizioni causate da elementali o folletti",
  "landDruid.test.js; landNaturalRecovery.test.js"
 ],
 [
  "Druido",
  "Circolo della Terra",
  14,
  "Santuario della Natura: bestie e piante devono superare un tiro salvezza per attaccarlo",
  "landDruid.test.js; landNaturalRecovery.test.js"
 ],
 [
  "Chierico",
  "Dominio dell'Ordine",
  1,
  "Competenze Bonus (Dominio dell'Ordine)",
  "orderCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio dell'Ordine",
  1,
  "Competenze Bonus: armature pesanti e competenza in Intimidire o Persuasione",
  "orderCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio dell'Ordine",
  2,
  "Incanalare Divinità, Pretesa dell'Ordine: può affascinare creature vicine e ordinare loro di lasciar cadere ciò che tengono",
  "orderCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio dell'Ordine",
  2,
  "Incanalare Divinità: Pretesa dell'Ordine",
  "orderCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio della Pace",
  1,
  "Legame Incoraggiante fra creature consenzienti entro 9 m, che per 10 minuti possono aggiungere 1d4 a prove di caratteristica, attacchi o salvezza entro i limiti del legame.",
  "peaceCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio della Pace",
  1,
  "Strumento di Pace, competenza in Intuizione, Intrattenere o Persuasione",
  "peaceCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio della Pace",
  2,
  "Incanalare Divinità: Balsamo della Pace",
  "peaceCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio della Pace",
  2,
  "Incanalare Divinità: Balsamo della Pace, movimento per guarire creature che attraversa.",
  "peaceCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio della Morte",
  1,
  "Competenza Bonus (Dominio della Morte)",
  "deathCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio della Morte",
  1,
  "Competenze Bonus: armi marziali",
  "deathCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio della Morte",
  2,
  "Incanalare Divinità: Tocco della Morte",
  "deathCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio della Morte",
  2,
  "Incanalare Divinità: Tocco della Morte, danno necrotico aggiuntivo a un attacco in mischia",
  "deathCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio del Crepuscolo",
  1,
  "Competenze Bonus (Crepuscolo)",
  "twilightCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio del Crepuscolo",
  1,
  "competenze in armature pesanti e armi da guerra, Occhi della Notte per ottenere visione al buio entro 90 m e condividerla con alleati, Benedizione Vigile per concedere vantaggio a un'iniziativa.",
  "twilightCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio del Crepuscolo",
  2,
  "Incanalare Divinità: Santuario del Crepuscolo",
  "twilightCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio del Crepuscolo",
  2,
  "Incanalare Divinità: Santuario del Crepuscolo, aura sferica di 9 m che offre a ogni alleato punti ferita temporanei pari a 1d6 + livello del chierico o termina affascinato/spaventato.",
  "twilightCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Chierico",
  "Dominio del Crepuscolo",
  17,
  "Sudario Del Crepuscolo",
  "twilightCleric.test.js; clericDomainRules.test.js"
 ],
 [
  "Monaco",
  "Via della Mano Aperta",
  17,
  "successivamente può concluderle, portando a 0 PF se TS Costituzione fallito",
  "openHand.test.js"
 ],
 [
  "Monaco",
  "Via dell'Ombra",
  3,
  "Arti dell'Ombra, spendendo punti ki può generare effetti magici d'ombra e apprende il trucchetto illusione minore.",
  "shadowMonk.test.js"
 ],
 [
  "Monaco",
  "Via dell'Ombra",
  6,
  "Passo dell'Ombra, teletrasporto come azione bonus fra zone di luce fioca od oscurità entro 18 m, con vantaggio al prossimo attacco in mischia nel turno.",
  "shadowMonk.test.js"
 ],
 [
  "Monaco",
  "Via dell'Ombra",
  11,
  "Mantello d'Ombra, invisibilità in luce fioca o oscurità finché non attacca, lancia un incantesimo o entra in luce intensa.",
  "shadowMonk.test.js"
 ],
 [
  "Monaco",
  "Via dell'Ombra",
  11,
  "Manto di Ombre",
  "shadowMonk.test.js"
 ],
 [
  "Monaco",
  "Via dell'Ombra",
  17,
  "Opportunista, reazione con attacco in mischia contro un avversario a 1,5 m colpito da un'altra creatura.",
  "shadowMonk.test.js"
 ],
 [
  "Barbaro",
  "Cammino del Guardiano Ancestrale",
  6,
  "3d6 dal livello 10 e 4d6 dal livello 14",
  "ancestralBarbarian.test.js"
 ],
 [
  "Barbaro",
  "Cammino della Bestia",
  3,
  "all'inizio di ogni Ira può scegliere la forma.",
  "beastBarbarian.test.js"
 ],
 [
  "Barbaro",
  "Cammino della Bestia",
  6,
  "scegliere una capacità di adattamento come nuoto e respirazione acquatica, scalata oppure salto potenziato, dopo un riposo breve o lungo.",
  "beastBarbarian.test.js"
 ],
 [
  "Barbaro",
  "Cammino della Bestia",
  10,
  "usi limitati da modificatore di Costituzione.",
  "beastBarbarian.test.js"
 ],
 [
  "Barbaro",
  "Cammino della Bestia",
  14,
  "Chiamata alla Caccia",
  "beastBarbarian.test.js"
 ],
 [
  "Barbaro",
  "Via del Gigante",
  6,
  "aggiunge 1d6 danni del tipo scelto, la fa diventare da lancio con gittata 6/18 m e l'arma lanciata torna in mano dopo il colpo o il mancato colpo. Può cambiare tipo come azione bonus.",
  "giantBarbarian.test.js"
 ],
 [
  "Barbaro",
  "Via del Gigante",
  10,
  "un bersaglio non consenziente supera un TS Forza con CD 8 + competenza + modificatore di Forza.",
  "giantBarbarian.test.js"
 ],
 [
  "Barbaro",
  "Via del Gigante",
  14,
  "Forza Motrice funziona anche su creature Grandi",
  "giantBarbarian.test.js"
 ],
 [
  "Barbaro",
  "Via del Gigante",
  14,
  "i danni extra della Mannaia Elementale salgono a 2d6.",
  "giantBarbarian.test.js"
 ],
 [
  "Ladro",
  "Esploratore (Ladro)",
  13,
  "Maestro delle Imboscate: vantaggio nei tiri di iniziativa e facilita attacchi degli alleati contro il primo bersaglio colpito",
  "scoutRogue.test.js"
 ],
 [
  "Barbaro",
  "Cammino del Berserker",
  10,
  "Presenza Intimidatoria: può spaventare una creatura con TS Saggezza, CD basata su Carisma",
  "berserkerRules.test.js Intimidating Presence"
 ],
 [
  "Barbaro",
  "Cammino della Furia Combattente",
  3,
  "attacco supplementare o danni da lotta entro i limiti del privilegio",
  "scagFighterBarbarian.test.js spikes and actual grapple injury"
 ],
 [
  "Bardo",
  "Collegio del Valore",
  3,
  "Competenze Bonus (Valore) e Ispirazione in Combattimento",
  "bardInspiration.test.js; verified armor and weapon training"
 ],
 [
  "Chierico",
  "Dominio Dell'Inganno",
  1,
  "Benedizione dell'Ingannatore e Incantesimi del Dominio dell'Inganno",
  "trickeryCleric.test.js; verified domain table"
 ],
 [
  "Chierico",
  "Dominio Della Conoscenza",
  6,
  "Incanalare Divinità: Lettura del Pensiero",
  "knowledgeCleric.test.js Read Thoughts"
 ],
 [
  "Chierico",
  "Dominio Della Forgia",
  1,
  "competenze aggiuntive",
  "forgeTools.test.js; exact owner Xanathar heavy armor and smith tools"
 ],
 [
  "Chierico",
  "Dominio Della Guerra",
  1,
  "Incantesimi del Dominio della Guerra e Sacerdote di Guerra e Sacerdote Guerriero",
  "classExtensions.test.js War Priest; verified domain spell table"
 ],
 [
  "Chierico",
  "Dominio Della Luce",
  1,
  "Incantesimi del Dominio della Luce e Lampo di Interdizione e Trucchetto Bonus (Dominio Della Luce)",
  "clericReactions.test.js Warding Flare and clericDomainRules.test.js granted cantrip; domain table"
 ],
 [
  "Chierico",
  "Dominio Della Luce",
  1,
  "Trucchetto Bonus e Lampo di Interdizione",
  "clericReactions.test.js Warding Flare and clericDomainRules.test.js granted cantrip; domain table"
 ],
 [
  "Chierico",
  "Dominio Della Natura",
  1,
  "Accolito della Natura e Incantesimi del Dominio della Natura",
  "clericDomainRules.test.js; reviewed domain training and spell table"
 ],
 [
  "Chierico",
  "Dominio Della Natura",
  1,
  "Competenza Bonus",
  "clericDomainRules.test.js; reviewed domain training and spell table"
 ],
 [
  "Chierico",
  "Dominio Della Tempesta",
  1,
  "Competenze Bonus (Tempesta)",
  "clericReactions.test.js Wrath of Storm and clericDomainRules.test.js; verified domain spell table"
 ],
 [
  "Chierico",
  "Dominio Della Tempesta",
  1,
  "Competenze Bonus (Tempesta) e Incantesimi del Dominio della Tempesta e Ira della Tempesta",
  "clericReactions.test.js Wrath of Storm and clericDomainRules.test.js; verified domain spell table"
 ],
 [
  "Chierico",
  "Dominio della Vita",
  1,
  "Competenza Bonus",
  "clericDomainRules.test.js; classExtensions.test.js Life healing; verified domain table"
 ],
 [
  "Chierico",
  "Dominio della Vita",
  1,
  "Competenze Bonus (Vita)",
  "clericDomainRules.test.js; classExtensions.test.js Life healing; verified domain table"
 ],
 [
  "Chierico",
  "Dominio della Vita",
  1,
  "Competenze Bonus (Vita) e Discepolo della Vita e Incantesimi del Dominio della Vita",
  "clericDomainRules.test.js; classExtensions.test.js Life healing; verified domain table"
 ],
 [
  "Druido",
  "Circolo delle Spore",
  6,
  "Infestazione Funginea: quando un umanoide vicino muore, le spore possono rianimarlo come zombi temporaneo",
  "sporeDruid.test.js fungal infestation and body"
 ],
 [
  "Druido",
  "Circolo delle Spore",
  14,
  "Corpo Fungineo: immunità a certe condizioni e protezione da colpi critici",
  "sporeDruid.test.js fungal infestation and body"
 ],
 [
  "Esploratore",
  "Cacciatore",
  11,
  "Multiattacco",
  "hunterRules.test.js whirlwind and volley actual multiattack"
 ],
 [
  "Esploratore",
  "Cacciatore delle Tenebre",
  3,
  "Vista Umbratile",
  "gloomStalker.test.js dark sight and shadow dodge"
 ],
 [
  "Esploratore",
  "Cacciatore delle Tenebre",
  15,
  "Schivata d'Ombra: reazione per imporre svantaggio ad attacco quando avversario non ha vantaggio",
  "gloomStalker.test.js dark sight and shadow dodge"
 ],
 [
  "Esploratore",
  "Custode degli Sciami",
  3,
  "Magia del Custode degli Sciami e uno Sciame Riunito che può infliggere danni, spostare il bersaglio o muovere l'esploratore",
  "tashaRanger.test.js gathered swarm; verified subclass spell table"
 ],
 [
  "Esploratore",
  "Guardiano dei Draghi",
  11,
  "Soffio del Drago: il compagno o il ranger sviluppano un soffio elementale ad area",
  "rangerCompanions.test.js actual drake breath and slots"
 ],
 [
  "Esploratore",
  "Uccisore di Mostri",
  3,
  "Magia dell'Uccisore di Mostri, Percezione del Cacciatore per scoprire resistenze e vulnerabilità, Preda dell'Uccisore per infliggere danni extra",
  "monsterSlayer.test.js; verified subclass spell table"
 ],
 [
  "Esploratore",
  "Uccisore di Mostri",
  7,
  "Difesa Sovrannaturale: aggiunge d6 a certi TS e prove per sottrarsi alla preda",
  "monsterSlayer.test.js; verified subclass spell table"
 ],
 [
  "Esploratore",
  "Viandante Fatato",
  3,
  "Magia del Viandante Fatato, Fascino Ultraterreno e Doni della Selva Fatata",
  "tashaRanger.test.js Fey skill and effects; verified subclass spell table"
 ],
 [
  "Esploratore",
  "Viandante dell'Orizzonte",
  3,
  "Magia del Viandante dell'Orizzonte, Individuazione dei Portali e Combattente Planare (danni da forza aggiuntivi)",
  "horizonWalker.test.js detect portal and planar warrior; verified spell table"
 ],
 [
  "Guerriero",
  "Campione",
  7,
  "miglioramento dei salti",
  "movementRules.test.js Remarkable Athlete running long jump"
 ],
 [
  "Guerriero",
  "Cavaliere Errante",
  3,
  "Competenza Bonus, Nato in Sella e Marchio Incrollabile",
  "cavalier.test.js; cavalier training and mounted checks"
 ],
 [
  "Guerriero",
  "Cavaliere Errante",
  7,
  "Manovra Protettrice",
  "cavalier.test.js; cavalier training and mounted checks"
 ],
 [
  "Guerriero",
  "Cavaliere Mistico",
  3,
  "Incantesimi del Cavaliere Mistico",
  "eldritchKnight.test.js; characterLevelUp.test.js; individual spell progression"
 ],
 [
  "Guerriero",
  "Cavaliere Mistico",
  3,
  "Incantesimi del mago con progressione della sottoclasse",
  "eldritchKnight.test.js; characterLevelUp.test.js; individual spell progression"
 ],
 [
  "Guerriero",
  "Cavaliere Mistico",
  7,
  "Magia Da Guerra",
  "eldritchKnight.test.js; characterLevelUp.test.js; individual spell progression"
 ],
 [
  "Guerriero",
  "Cavaliere Mistico",
  18,
  "Magia Da Guerra Migliorata",
  "eldritchKnight.test.js; characterLevelUp.test.js; individual spell progression"
 ],
 [
  "Guerriero",
  "Maestro di Battaglia",
  3,
  "Studioso di Guerra",
  "battleMaster.test.js Student of War artisan tool"
 ],
 [
  "Ladro",
  "Assassino",
  3,
  "Assassinare e Competenze Bonus (Assassino)",
  "assassinRules.test.js Assassinate and two tool grants"
 ],
 [
  "Monaco",
  "Via Del Maestro Ubriaco",
  3,
  "Competenze Bonus",
  "drunkenMonk.test.js training and Drunkard Luck"
 ],
 [
  "Monaco",
  "Via Del Maestro Ubriaco",
  11,
  "Fortuna dell'Ubriaco: spende ki per annullare lo svantaggio a un tiro",
  "drunkenMonk.test.js training and Drunkard Luck"
 ],
 [
  "Monaco",
  "Via del Drago Ascendente",
  11,
  "Aspetto del Drago: crea un'aura di energia draconica protettiva o terrificante",
  "ascendantDragonMonk.test.js actual aura resistance and fear"
 ],
 [
  "Stregone",
  "Discendenza Draconica",
  6,
  "resistenza elementale a costo di punti stregoneria",
  "sorcererOrigins.test.js Elemental Affinity"
 ],
 [
  "Stregone",
  "Stregoneria Lunare",
  18,
  "infliggere necrotico e diventare invisibile",
  "lunarSorcery.test.js lunar phenomena"
 ],
 [
  "Stregone",
  "Stregoneria Lunare",
  18,
  "teletrasportare sé e un alleato e proteggerli). Recupero con riposo lungo oppure costo in punti stregoneria",
  "lunarSorcery.test.js lunar phenomena"
 ],
 [
  "Warlock",
  "Il Celestiale",
  1,
  "Lista Ampliata degli Incantesimi, trucchetti luce e fiamma sacra, Luce Guaritrice con riserva di d6",
  "celestialCantrips.test.js; classExtensions healing-dice and patron table tests"
 ]
];
// Verified structural headings in the base progression are not new rules.
// Nature's actual Divine Strike is in the reviewed inventory; the PHB base
// heading is a duplicate. Arcane Archer p.29 grants another known shot at 10.
// SCAG owner edition p.128 (physical 130) explicitly says two allies at 17;
// the generic fighter table placeholder at 18 has no additional named rule.
function reviewedResidualStructural(c,r,sub,inventory){
 if(c.edition!=="2014"||r.fromInventory||r.progressionOrigin!=="base"||!sub||sub.source?.edition!=="2014")return false;
 const n=clean(r.label),k=clean(sub.name),l=Number(r.level);
 if(c.id==="cleric"&&k==="dominio della natura"&&n==="privilegio dominio"&&l===8)return inventory.some(v=>v.source?.edition==="2014"&&v.level===8&&clean(v.origin)===k&&["colpo divino","colpo divino (natura)"].includes(clean(v.label)));
 if(c.id==="fighter"&&n==="privilegio archetipo"){
  if(k==="arciere arcano"&&l===10&&clean(sub.source.title).includes("xanathar"))return true;
  if(k==="cavaliere dei draghi purpurei"&&l===18&&clean(sub.source.title).includes("costa della spada"))return true;
 }
 return false;
}
// Tasha physical p40 (printed p39): the Star Map is a real held item,
// with loss/recreation/time progression and map-dependent grants. The two
// exact source entries are linked only if both spell-access rows exist,
// and the proficiency-based free resource derives from the actual level.
function reviewedStarMap(c,r,sub,catalog){
 if(c.edition!=="2014"||c.id!=="druid"||!sub||sub.source?.edition!=="2014"||clean(sub.name)!=="circolo delle stelle"||clean(r.origin)!==clean(sub.name)||Number(r.level)!==2||c.level<2||r.fromInventory&&r.source?.edition!=="2014")return false;
 const n=clean(r.label),source=r.fromInventory?r.source:sub.source;
 if(!["carta celeste","dardo tracciante sempre preparato e gratuito per un numero di lanci pari al bonus di competenza per riposo lungo"].includes(n)||clean(source?.title)!=="calderone omnicomprensivo di tasha")return false;
 const rows=(catalog?.spellAccess??[]).filter(x=>x.source?.edition==="2014"&&canonicalClassName(x.parent)===canonicalClassName(c.name)&&clean(x.subclass)===clean(sub.name)&&x.classLevel===2&&x.mode==="prepared"&&x.requires==="star-map");
 const guide=rows.some(x=>clean(x.name)==="guida"&&x.spellLevel===0),bolt=rows.some(x=>clean(x.name)==="dardo tracciante"&&x.spellLevel===1&&x.freeFeature==="star-bolt");
 const a={classe:c.name,sottoclasse:sub.name,livello:2,regolamento:"2014",sag:16};
 return guide&&bolt&&classFeatures(a).some(f=>f.id==="star-bolt"&&f.total===2&&f.recovery==="lungo");
}
function reviewedSubclassMechanics(c,r,sub){
 if(c.edition!=="2014"||!sub||sub.source?.edition!=="2014"||clean(r.origin)!==clean(sub.name)||r.fromInventory&&r.source?.edition!=="2014")return false;
 const n=clean(r.label),level=Number(r.level),s=clean(sub.name);
 // These two numerical fragments continue the exact same source sentence;
 // the actual radius and damage progression already have deterministic tests.
 if(!r.fromInventory&&c.id==="paladin"&&s==="paladino apostata"&&level===7&&n==="9 m al livello 18"&&sub.progression?.some(p=>p.level===7&&clean(p.label).includes("aura di odio")&&clean(p.label).includes(n)))return true;
 if(!r.fromInventory&&c.id==="cleric"&&s==="dominio dell ordine"&&level===8&&n==="2d8 dal livello 14"&&sub.progression?.some(p=>p.level===8&&clean(p.label).includes("colpo divino")&&clean(p.label).includes(n)))return true;

 if(reviewedCompositeAliases.some(([cls,subclass,tier,label])=>canonicalClassName(cls)===canonicalClassName(c.name)&&clean(subclass)===s&&level===tier&&clean(label)===n))return true;
 if(c.id==="wizard"&&level===2&&reviewedWizardSchools[s]&&n===reviewedWizardSchools[s]+" sapiente")return true;
 if(c.id==="wizard"&&s==="scuola di trasmutazione"&&level===10&&n==="mutaforma")return true;
 if(c.id==="druid"&&s==="circolo della luna"&&level===14&&["mille forme","mille forme: alterare se stesso a volonta"].includes(n))return true;
 if(c.id==="druid"&&s==="circolo delle stelle")return level===2&&["calice cura 1d8+saggezza extra","dardo tracciante sempre preparato e gratuito per un numero di lanci pari al bonus di competenza per riposo lungo","drago minimo 10 nei tiri pertinenti"].includes(n)||level===10&&["drago volo 6 m, fluttuazione","puo cambiare costellazione durante l effetto"].includes(n);
 return false;
}
export function classRuleCoverage(attrs,catalog,refs=[]){
 const contexts=gameClassContexts(attrs,refs),features=classFeatures(attrs,refs),passives=passiveClassRules(attrs,refs),channel=channelOptions(attrs,catalog,refs);
 return contexts.map(c=>{
  const main=catalogClass(catalog,c);
  const sub=(catalog?.subclasses||[]).find(r=>r.source?.edition===c.edition&&canonicalClassName(r.parent)===canonicalClassName(c.name)&&canonicalSub(c.name,r.name)===canonicalSub(c.name,c.sub));
  const progression=[...(main?.progression||[]).map(r=>({...r,origin:c.name,progressionOrigin:"base"})),...(sub?.progression||[]).map(r=>({...r,origin:sub.name,progressionOrigin:"sub"}))].filter(r=>r.level<=c.level).flatMap(r=>progressionLabels(c,r).map(label=>({...r,label})));
  const inventory=(catalog?.featureInventory||[]).filter(r=>canonicalClassName(r.parent)===canonicalClassName(c.name)&&(!r.subclass||canonicalSub(r.parent,r.canonicalSubclass??r.subclass)===canonicalSub(c.name,c.sub))&&(!r.level||r.level<=c.level)).map(r=>({...r,origin:r.canonicalSubclass??(r.subclass||r.parent),label:r.canonicalName??r.name,fromInventory:true}));
  // Tables sometimes duplicate the same verified privilege as a title: summary.
  // Match only the exact heading, class/subclass and effective class level;
  // the source row must independently be verified for the same edition.
  // Keep the original progression labels as provenance, not extra rule tasks.
  const normalizedProgression=progression.map(r=>{
   if(c.edition!=="2014"||!Number.isInteger(r.level)||!r.label.includes(":")||(r.progressionOrigin==="base"?main?.source?.edition:sub?.source?.edition)!=="2014")return r;
   const title=r.label.split(":",1)[0].trim(),same=inventory.filter(v=>v.source?.edition==="2014"&&v.level===r.level&&clean(v.label)===clean(title)&&(r.progressionOrigin==="base"?!v.subclass:!!v.subclass&&canonicalSub(c.name,v.origin)===canonicalSub(c.name,r.origin)));
   const peers=[...progression,...inventory].filter(v=>clean(v.label)===clean(title));
   const unambiguous=peers.every(v=>v.level===r.level&&canonicalSub(c.name,v.origin)===canonicalSub(c.name,r.origin));
   return same.length===1&&unambiguous?{...r,label:same[0].label,progressionAlias:r.label}:r;
  });
  const merged=new Map();
  const canonicalLabel=label=>c.id==="ranger"&&c.edition==="2014"&&clean(label)==="stermintatore di nemici"?"Sterminatore di Nemici":c.id==="fighter"&&c.edition==="2014"&&c.sub==="guerriero psionico"&&clean(label)==="guardia mentale"?"Scudo Mentale":c.id==="fighter"&&c.edition==="2014"&&c.sub==="cavaliere runico"&&clean(label)==="statura gigantesca"?"Statura Torreggiante":label;
  for(const row of [...normalizedProgression,...inventory]){const r={...row,label:canonicalLabel(row.label)};const n=clean(r.label),baseTier=r.progressionOrigin==="base"||r.fromInventory&&!r.subclass&&canonicalClassName(r.origin)===canonicalClassName(c.name);const k=n+(baseTier&&(structuralNames.has(n)||repeatableBaseNames.has(n))&&Number.isInteger(r.level)?":"+r.level:"");const old=merged.get(k),progressionAliases=[...new Set([...(old?.progressionAliases??[]),...(r.progressionAlias?[r.progressionAlias]:[])])];if(!old||r.source&&(!r.canonicalName||!old.source||old.canonicalName))merged.set(k,{...r,level:r.level??old?.level,...(progressionAliases.length?{progressionAliases}:{})});else if(progressionAliases.length)merged.set(k,{...old,progressionAliases});}
  const entries=[...merged.values()].sort((a,b)=>(a.level??99)-(b.level??99)||a.label.localeCompare(b.label,"it")).map(r=>{const label=r.label;
   const n=clean(label),structural=!r.fromInventory&&r.progressionOrigin==="base"&&c.edition==="2014"&&structuralNames.has(n)&&(!c.sub||sub?.progression?.some(p=>p.level===r.level)||reviewedResidualStructural(c,r,sub,inventory));
   const matched=features.find(f=>f.classId===c.id&&[f.label,...(f.aliases||[])].some(a=>clean(a)===n));
   const wizardLinked=c.id==="wizard"&&c.edition==="2014"&&(["magia della guerra","war magic"].includes(c.sub)&&(c.level>=2&&["deviazione arcana","arcane deflection","ingegno tattico","tactical wit"].includes(n)||c.level>=10&&["magia durevole","durable magic"].includes(n)||c.level>=14&&["sudario di deviazione","deflecting shroud"].includes(n))||(c.level>=18&&["maestria negli incantesimi","spell mastery"].includes(n))||(c.level===20&&["incantesimi distintivi","signature spells"].includes(n)));
   const bardLinked=c.id==="bard"&&c.edition==="2014"&&(([ "collegio della sapienza","college of lore"].includes(c.sub)&&(c.level>=3&&["parole taglienti","cutting words"].includes(n)||c.level>=14&&["abilita impareggiabile","peerless skill"].includes(n)))||n==="segreti magici"&&c.level>=10||n==="segreti magici aggiuntivi"&&c.sub==="collegio della sapienza"&&c.level>=6);
   const styleLinked=c.edition==="2014"&&fightingStyleGrants(attrs,refs).some(g=>g.id.startsWith(c.id+"-"))&&["stile di combattimento","stile di combattimento aggiuntivo","stile di combattimento (collegio delle spade)"].includes(n);
   const invocationRule=c.id==="warlock"&&c.edition==="2014"&&!r.subclass&&(catalog?.invocations||[]).find(i=>i.source?.edition==="2014"&&(i.id===r.id||clean(i.name)===n));
   const invocationStatus=invocationRule?reviewedInvocationStatus(invocationRule.key):null;
   const pactPartial=c.id==="warlock"&&c.edition==="2014"&&["versatilita occulta","i doni del patto","dono del patto","patto della catena","patto della lama","patto del tomo","patto del talismano","suppliche occulte","libro degli antichi segreti","lama assetata","arma del patto migliorata"].includes(n);
   const reviewedEvent=c.edition==="2014"&&((c.id==="bard"&&c.level>=20&&n==="ispirazione superiore")||(c.id==="monk"&&c.level>=20&&n==="perfezione interiore")||(c.id==="sorcerer"&&c.level>=20&&n==="ripristino stregonesco")||(c.id==="rogue"&&c.level>=15&&n==="mente sfuggente")||(c.id==="fighter"&&c.sub==="campione"&&["critico migliorato","critico superiore","atleta straordinario","sopravvissuto"].some(k=>n===k||n.startsWith(k+":")))||(c.id==="fighter"&&c.sub==="maestro di battaglia"&&["studente di guerra","conosci il tuo nemico","implacabile","superiorita in combattimento migliorata","imboscata","presenza imponente","preparazione","lancio rapido"].some(k=>n===k||n.startsWith(k+":")))||(c.id==="fighter"&&c.sub==="samurai"&&["spirito instancabile","cortigiano elegante","colpo rapido"].some(k=>n===k||n.startsWith(k+":"))));
   const rogueSwash=c.id==="rogue"&&c.edition==="2014"&&["spadaccino","swashbuckler"].includes(c.sub);
   const swashLinked=rogueSwash&&(c.level>=3&&["audacia del fanfarone","rakish audacity"].includes(n)||c.level>=13&&["manovra elegante","elegant maneuver"].includes(n));
   const swashPartial=rogueSwash&&["gioco di gambe","fancy footwork","spavalderia","panache"].includes(n);
   const zealotLinked=isZealotContext(c)&&(c.level>=6&&["concentrazione fanatica","focus fanatico","fanatical focus"].includes(n)||c.level>=3&&["furia divina","divine fury"].includes(n));
   const zealotPartial=isZealotContext(c)&&(c.level>=14&&["ira imperitura","ira oltre la morte","ira al di la della morte","ira oltre morte","rage beyond death"].includes(n)||c.level>=10&&["presenza zelante","zealous presence"].includes(n));
   const assassinTraining=c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["assassino","assassin"].includes(c.sub)&&["competenze bonus (assassino)","bonus proficiencies"].includes(n);
   const runeTraining=c.id==="fighter"&&c.edition==="2014"&&c.sub==="cavaliere runico"&&c.level>=3&&n==="competenze bonus (cavaliere runico)";
   const primalTraining=c.id==="barbarian"&&c.edition==="2014"&&n==="conoscenza primordiale"&&c.level>=3;
   const linked=primalTraining||runeTraining||assassinTraining||zealotLinked||swashLinked||reviewedEvent||styleLinked||bardLinked||wizardLinked||matched&&!["inspiration","power-surge","zealous-presence","undying-sentinel","mastery-of-death","strength-of-grave","master-duelist"].includes(matched.id)&&!matched.partial&&!["choice","oath-channel","items","martial","check-event","battle-event"].includes(matched.mode)||channel.some(f=>f.classId===c.id&&f.aliases.some(a=>n.endsWith(clean(a)))&&f.mode!=="external")||n.includes("aumento di caratteristica")||n.includes("aumento dei punteggi di caratteristica");
   const spellTable=typeof r.id==="string"&&(catalog?.spellAccess||[]).some(a=>a.id===r.id&&a.source?.edition===c.edition&&a.classLevel<=c.level);
   const battlePartial=c.id==="fighter"&&c.sub==="maestro di battaglia"&&(n.includes("superiorit")&&n.includes("in combattimento")||["scambio","colpo afferrante"].includes(n));
   const rangerPartial=c.id==="ranger"&&c.edition==="2014"&&["nemico prescelto","nemico favorito","favored enemy","esploratore nato","esploratore naturale","natural explorer","andatura sul territorio","land s stride","nascondersi in piena vista","hide in plain sight","svanire","vanish","sensi ferini","feral senses","avversario prescelto","consapevolezza primitiva","velo della natura","versatilita marziale (ranger)"].some(k=>n===k||n.startsWith(k+":"));
   const moonPartial=c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo della luna"&&["forme del circolo","forma selvatica da combattimento","forma selvatica elementale","colpo primordiale","mille forme"].some(k=>n===k||n.startsWith(k+":"));
   const beastSpellPartial=c.id==="druid"&&c.edition==="2014"&&[ "incantesimi bestiali","arcidruido"].includes(n);
   const abjurationPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di abiurazione","school of abjuration"].includes(c.sub)&&["interdizione arcana","interdizione proiettata","resistenza agli incantesimi","abiurazione migliorata","abiuratore sapiente"].includes(n);
   const assassinPartial=c.id==="rogue"&&c.edition==="2014"&&["assassino","assassin"].includes(c.sub)&&["assassinare","assassinate","colpo mortale","death strike","maestro infiltrato","impostore","infiltration expertise","impostor"].includes(n);
   const interventionPartial=c.id==="cleric"&&c.edition==="2014"&&c.level>=10&&["intervento divino","intervento divino migliorato","divine intervention","divine intervention improvement"].includes(n);
   const divinationPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di divinazione","divination","school of divination"].includes(c.sub)&&["divinazione esperta","expert divination","terzo occhio","the third eye","portento","portento superiore","portent","greater portent"].includes(n);
   const evocationPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di invocazione","evocation","school of evocation"].includes(c.sub)&&["plasmare incantesimi","scolpire incantesimi","sculpt spells","trucchetto potente","potent cantrip","invocazione potente","empowered evocation","saturazione magica","overchannel"].includes(n);
   const landPartial=c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo della terra"&&["trucchetto bonus","andatura sul territorio","interdizione della natura","rifugio della natura"].includes(n);
   const dreamsPartial=c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo dei sogni"&&["focolare della luce lunare e dell ombra","sentieri nascosti","viandante dei sogni"].includes(n);
   const shepherdPartial=c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo del pastore"&&["totem spirituale","lingua dei boschi","evocatore possente","spirito guardiano","evocazioni fedeli"].includes(n);
   const oathLabels=(...labels)=>labels.some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" ("));
   const oathChannel=c.id==="paladin"&&c.edition==="2014"&&["giuramento di redenzione","giuramento di conquista","giuramento di vendetta","giuramento di dedizione","giuramento degli antichi"].includes(c.sub)&&clean(r.origin)===clean(c.sub)&&(n.startsWith("incanalare divinita")||n==="incantesimi di giuramento");
   const artificerSpecialtyPartial=c.id==="artificer"&&c.edition==="2014"&&["alchimista","artigliere","fabbro da battaglia","armaiolo"].includes(c.sub)&&clean(r.origin)===clean(c.sub)&&["competenza negli strumenti","competenza negli strumenti da alchimista","competenza negli strumenti da intagliatore","competenza negli strumenti da fabbro","strumenti del mestiere","elisir sperimentale","elisir sperimentali","sapiente alchemico","reagenti ristorativi","padronanza delle sostanze chimiche","cannone mistico","cannone occulto","arma da fuoco arcana","cannone esplosivo","posizione fortificata","pronto alla battaglia","difensore d acciaio","folgore arcana","scossa arcana","difensore migliorato","armatura arcana","modello di armatura","modifiche all armatura","armatura perfezionata","attacco extra"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" ")||n.startsWith(label+" ("));
   const samuraiDeathPartial=c.id==="fighter"&&c.edition==="2014"&&c.sub==="samurai"&&["forza di fronte alla morte","competenza bonus","competenze bonus"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" "));
   const cavalierPartial=c.id==="fighter"&&c.edition==="2014"&&c.sub==="cavaliere errante"&&["competenza bonus","nato in sella","marchio incrollabile","manovra protettiva","mantenere la posizione","carica feroce","difensore vigile"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" "));
   const psiWarriorPartial=c.id==="fighter"&&c.edition==="2014"&&c.sub==="guerriero psionico"&&["potere psionico","campo protettivo","colpo psionico","movimento telecinetico","adepto telecinetico","salto a propulsione psionica","balzo psionico","spinta telecinetica","guardia mentale","scudo mentale","baluardo della forza","maestro della telecinesi"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" "));
   const runePartial=c.id==="fighter"&&c.edition==="2014"&&c.sub==="cavaliere runico"&&["rune del gigante","intagliatore di rune","potenza del gigante","scudo runico","statura gigantesca","statura torreggiante","maestro delle rune","colosso runico"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" "));
   const archerPartial=c.id==="fighter"&&c.edition==="2014"&&c.sub==="arciere arcano"&&["conoscenze dell arciere arcano","tiro arcano","freccia magica","tiro curvo","tiro sempre pronto","tiro arcano migliorato"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" "));
   const eldritchPartial=c.id==="fighter"&&c.edition==="2014"&&["cavaliere mistico","cavaliere arcano"].includes(c.sub)&&["arma vincolata","legame con l arma","magia di guerra","colpo mistico","carica arcana","magia di guerra migliorata"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" "));
   const clericSharedPartial=c.id==="cleric"&&c.edition==="2014"&&["colpo divino","incantesimi potenti","lampo di interdizione","lampo di interdizione migliorato","bagliore protettivo migliorato","trucchetto bonus (dominio della luce)","ira della tempesta","colpo del tuono e del fulmine","nato dalla tempesta","sentinella della soglia della morte","sentinella alla porta della morte","cerchio di mortalita","verso la tomba","custode delle anime","mitigare elementi","maestro della natura","corona di luce","preservare vita","splendore dell alba","fulgore dell alba","charme su animali e vegetali","legame incoraggiante","balsamo della pace","legame protettivo","legame espansivo","strumento di pace","benedizioni della conoscenza","accolito della natura","mietitore","mietitore migliorato","tocco della morte","distruzione inevitabile","voce dell autorita","pretesa dell ordine","incarnazione della legge","ira dell ordine","benedizione dell ingannatore","invocare duplicato","duplicato migliorato","manto di ombre","lettura del pensiero","visioni del passato","conoscenze secolari","occhi della notte","benedizione vigile","santuario del crepuscolo","passi nella notte","sudario crepuscolare","anima della forgia","benedizione della forgia","benedizione dell artigiano","santo della forgia e del fuoco","avatar della battaglia","colpo guidato","benedizione del dio della guerra","sentinella alle porte della morte","occhi della tomba","circolo della mortalita","discepolo della vita","guaritore benedetto","guarigione suprema"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" ("));
   const soulknifePartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="lama spirituale"&&["lame psichiche","potere psionico","lame dell anima","velo psichico","squarciare la mente"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" ("));
   const phantomPartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="fantasma"&&["lamenti dalla tomba","sussurri dei morti","pegni dei defunti","cammino fantasma","compagno della morte"].some(label=>n===label||n.startsWith(label+":"));
   const tricksterPartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="mistificatore arcano"&&["gioco di prestigio della mano magica","mano magica leggiera","imboscata magica","ingannatore versatile","ladro di incantesimi","incantesimi del mistificatore arcano","incantesimi del mago con progressione"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" "));
   const thiefPartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="furfante"&&["lavoro al secondo piano","mani veloci","furtivita suprema","usare oggetti magici","riflessi da furfante"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" e "));
   const mastermindPartial=c.id==="rogue"&&c.edition==="2014"&&["pianificatore","maestro degli intrighi"].includes(c.sub)&&["maestro di intrighi","maestro dell intrigo","maestro di tattiche","maestro delle tattiche","manipolatore intuitivo","manipolatore perspicace","fuorviare","depistaggio","anima ingannevole","anima dell inganno"].some(label=>n===label||n.startsWith(label+":"));
   const inquisitivePartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="indagatore"&&["orecchio per l inganno","occhio per i dettagli","combattimento intuitivo","occhio di lince","occhio infallibile","individuare il punto debole"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+","));
   const redemptionPartial=c.id==="paladin"&&c.edition==="2014"&&c.sub==="giuramento di redenzione"&&(oathChannel||oathLabels("aura del guardiano","spirito protettivo","emissario di redenzione","emissario di pace","risposta ai violenti","rimproverare i violenti")||n.startsWith("l aura del guardiano estende"));
   const conquestPartial=c.id==="paladin"&&c.edition==="2014"&&c.sub==="giuramento di conquista"&&(oathChannel||oathLabels("presenza conquistatrice","colpo guidato","aura di conquista","intimorire sprezzante","conquistatore invincibile")||n.startsWith("l aura di conquista estende"));
   const oathPartial=c.id==="paladin"&&c.edition==="2014"&&["giuramento di vendetta","giuramento di dedizione","giuramento degli antichi"].includes(c.sub)&&(oathChannel||oathLabels("voto di inimicizia","giuramento di inimicizia","abiurare nemico","vendicatore implacabile","anima di vendetta","anima vendicativa","angelo vendicatore","arma consacrata","scacciare i sacrileghi","aura di devozione","purezza di spirito","nube sacra","collera della natura","scacciare gli infedeli","aura di interdizione","campione degli antichi"));
   const berserkerPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="cammino del berserker"&&["frenesia","ira incontenibile","presenza intimidatoria","ritorsione"].includes(n);
   const wildBarbPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="cammino della magia selvaggia"&&["consapevolezza magica","impeto selvaggio","magia corroborante","reazione instabile","impeto controllato"].includes(n);
   const beastPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="cammino della bestia"&&["forma della bestia","anima bestiale","furia contagiosa","richiamo della caccia"].includes(n);
   const stormPartial=c.id==="barbarian"&&c.edition==="2014"&&["cammino dell'araldo della tempesta","cammino dell’araldo della tempesta"].includes(c.sub)&&["aura tempestosa","anima tempestosa","tempesta protettrice","tempesta furibonda"].includes(n);
   const ancestralPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="cammino del guardiano ancestrale"&&["protettori ancestrali","spiriti protettori","consultare gli spiriti","antenati vendicativi"].includes(n);
   const starsDruidPartial=c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo delle stelle"&&["carta celeste","forma siderale","profezia cosmica","presagio cosmico","costellazioni scintillanti"].some(k=>n===k||n.startsWith(k+":"));
   const starsResistance=c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo delle stelle"&&c.level>=14&&n==="manto di stelle";
   const sporeDruidPartial=c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo delle spore"&&["incantesimi del circolo delle spore","incantesimi del circolo","alone di spore","entita simbiotica","infestazione fungina","diffusione di spore","corpo fungino"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const wildfireDruidPartial=c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo della fiamma"&&["incantesimi del circolo della fiamma","incantesimi del circolo","evocare spirito della fiamma","spirito della fiamma","legame migliorato","fiamme cauterizzanti","recupero ardente"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const wildSorcererPartial=c.id==="sorcerer"&&c.edition==="2014"&&c.sub==="magia selvaggia"&&["impulso di magia selvaggia","onde di caos","piegare la fortuna","caos controllato","bombardamento magico"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const tashaSorcererPartial=c.id==="sorcerer"&&c.edition==="2014"&&["mente aberrante","anima meccanica"].includes(c.sub)&&["incantesimi psionici","conversazione telepatica","stregoneria psionica","difese psichiche","rivelazione della carne","implosione distorcente","magia meccanica","ripristino dell equilibrio","bastione della legge","trance dell ordine","cavalleria meccanica"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const shadowSorcererPartial=c.id==="sorcerer"&&c.edition==="2014"&&c.sub==="magia delle ombre"&&["occhi dell oscurita","occhi dell oscuro","oscurita di occhi dell oscuro","oscurita potenziata tramite punti stregoneria","segugio del malaugurio","segugio dei presagi nefasti","passo d ombra","camminare nelle ombre","forma umbratile","forma d ombra"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const divineSoulPartial=c.id==="sorcerer"&&c.edition==="2014"&&c.sub==="anima divina"&&["magia divina","guarigione potenziata","ali ultraterrene","recupero ultraterreno","prescelto dagli dei"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const sorcererOriginPartial=c.id==="sorcerer"&&c.edition==="2014"&&["discendenza draconica","stregoneria della tempesta"].includes(c.sub)&&["antenato draconico","resilienza draconica","affinita elementale","ali di drago","presenza draconica","portavoce del vento","magia tempestosa","cuore della tempesta","guida della tempesta","furia della tempesta","anima del vento"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const undeadPatronPartial=c.id==="warlock"&&c.edition==="2014"&&[ "il non morto","l’imperituro","l'imperituro"].includes(c.sub)&&["forma terrificante","contaminazione tombale","guscio necrotico","proiezione dello spirito","in mezzo ai morti","sfidare la morte","natura imperitura","vita indistruttibile"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const fathomlessPartial=c.id==="warlock"&&c.edition==="2014"&&["l’insondabile","l'insondabile"].includes(c.sub)&&["tentacoli delle profondita","dono del mare","anima oceanica","spirale guardiana","presa dei tentacoli","immersione insondabile"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const geniePartial=c.id==="warlock"&&c.edition==="2014"&&c.sub==="il genio"&&["recipiente del genio","patrono genio","dono elementale","santuario nel recipiente","santuario del recipiente","desiderio limitato","ira del genio","riposo in bottiglia"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" "));
   const archfeyPartial=c.id==="warlock"&&c.edition==="2014"&&c.sub==="il signore fatato"&&["presenza fatata","fuga nebbiosa","difese seducenti","delirio oscuro"].includes(n);
   const creationPartial=c.id==="bard"&&c.edition==="2014"&&c.sub==="collegio della creazione"&&["granello di potenziale","compimento della creazione","creazione animata","esibizione animata","crescendo creativo"].includes(n);
   const glamourPartial=c.id==="bard"&&c.edition==="2014"&&["collegio dell'incanto","collegio dell’incanto"].includes(c.sub)&&["manto di ispirazione","esibizione estasiante","manto di maesta","maesta inviolabile"].includes(n);
   const eloquencePartial=c.id==="bard"&&c.edition==="2014"&&["collegio dell'eloquenza","collegio dell’eloquenza"].includes(c.sub)&&["arte oratoria","parole inquietanti","ispirazione infallibile","linguaggio universale","ispirazione contagiosa"].includes(n);
   const sunPartial=c.id==="monk"&&c.edition==="2014"&&["via dell'anima solare","via dell’anima solare"].includes(c.sub)&&["dardo del sole radioso","colpo dell onda incandescente","esplosione solare incandescente","scudo solare"].includes(n);
   const drunkPartial=c.id==="monk"&&c.edition==="2014"&&c.sub==="via del maestro ubriaco"&&["competenze bonus (maestro ubriaco)","tecnica dell ubriaco","andatura ondeggiante","fortuna dell ubriacone","frenesia intossicata"].includes(n);
   const shadowMonkPartial=c.id==="monk"&&c.edition==="2014"&&["via dell'ombra","via dell’ombra"].includes(c.sub)&&["arti dell ombra","passo dell ombra","mantello d ombra","opportunista"].includes(n);
   const kenseiPartial=c.id==="monk"&&c.edition==="2014"&&c.sub==="via del kensei"&&["cammino del kensei","armi del kensei","parata agile","tiro del kensei","via del pennello","tutt uno con la lama","affilare la lama","precisione infallibile"].some(k=>n===k||n.startsWith(k+":"));
   const handPartial=c.id==="monk"&&c.edition==="2014"&&c.sub==="via della mano aperta"&&["tecnica della mano aperta","tranquillita","palmo tremante"].includes(n);
   const whispersPartial=c.id==="bard"&&c.edition==="2014"&&c.sub==="collegio dei sussurri"&&["lame psichiche","parole di terrore","manto di sussurri","conoscenze dell ombra"].includes(n);
   const valorPartial=c.id==="bard"&&c.edition==="2014"&&(n==="ispirazione bardica"||c.sub==="collegio del valore"&&["ispirazione in combattimento","magia da battaglia","competenze bonus (valore)"].includes(n));
   const swordsPartial=c.id==="bard"&&c.edition==="2014"&&c.sub==="collegio delle spade"&&["virtuosismo della lama","virtuosismo del maestro","competenze bonus (collegio delle spade)"].includes(n);
   const astralMonkPartial=c.id==="monk"&&c.edition==="2014"&&c.sub==="via del se astrale"&&["braccia del se astrale","volto del se astrale","corpo del se astrale","se astrale risvegliato"].some(x=>n===x||n.startsWith(x+":"));
   const elementalMonkPartial=c.id==="monk"&&c.edition==="2014"&&c.sub==="via dei quattro elementi"&&["discepolo degli elementi","sintonia elementale","disciplina elementale aggiuntiva","apprende un ulteriore disciplina elementale","apprende un ulteriore disciplina"].some(x=>n===x||n.startsWith(x+" ")||n.startsWith(x+":"));
   const totemBarbarianPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="cammino del combattente totemico"&&["cercatore di spiriti","spirito totemico","cercatore di spiriti e spirito totemico","aspetto della bestia","viandante spirituale","sintonia totemica"].includes(n);
   const giantBarbarianPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="via del gigante"&&["potere del gigante","caos del gigante","mannaia elementale","forza motrice","colosso demiurgico"].some(x=>n===x||n.startsWith(x+":"));
   const rangerCompanionPartial=c.id==="ranger"&&c.edition==="2014"&&((c.sub==="signore delle bestie"&&["compagno del ranger","compagno primordiale","addestramento straordinario","addestramento eccezionale","furia bestiale","condividere incantesimi"].includes(n))||(c.sub==="guardiano dei draghi"&&["dono draconico","compagno drago","legame di zanna e scaglia","soffio del drago (guardiano)","soffio del drago guardiano","legame perfezionato"].includes(n)));
   const tashaRangerPartial=c.id==="ranger"&&c.edition==="2014"&&((c.sub==="viandante fatato"&&["colpi terribili","magia del viandante fatato","fascino ultraterreno","schiusa seducente","scambio seducente","rinforzi fatati","viandante velato"].includes(n))||(c.sub==="custode degli sciami"&&["sciame riunito","magia del custode degli sciami","marea avvolgente","sciame possente","dispersione brulicante"].includes(n)));
   const hunterPartial=c.id==="ranger"&&c.edition==="2014"&&c.sub==="cacciatore"&&["preda del cacciatore","tattiche difensive","attacco multiplo","difesa superiore"].some(k=>n===k||n.startsWith(k+":"));
   const scoutPartial=c.id==="rogue"&&c.edition==="2014"&&["esploratore (ladro)","esploratore","scout"].includes(c.sub)&&["schermagliatore","survivalista","mobilita superiore","maestro di imboscate","colpo improvviso"].includes(n);
   const slayerPartial=c.id==="ranger"&&c.edition==="2014"&&c.sub==="uccisore di mostri"&&["percezione del cacciatore","preda dell uccisore","difesa soprannaturale","difesa sovrannaturale","nemesi degli incantatori","contrattacco dell uccisore"].includes(n);
   const horizonPartial=c.id==="ranger"&&c.edition==="2014"&&clean(c.sub)==="viandante dell orizzonte"&&["combattente planare","individuazione dei portali","passo etereo","colpo distante","difesa spettrale"].includes(n);
   const gloomPartial=c.id==="ranger"&&c.edition==="2014"&&c.sub==="cacciatore delle tenebre"&&["imboscata terrificante","vista dell ombra","mente di ferro","raffica del cacciatore","schivata dell ombra"].includes(n);
   const celestialPartial=c.id==="warlock"&&c.edition==="2014"&&c.sub==="il celestiale"&&["anima radiosa","resilienza celestiale","vendetta incandescente"].includes(n);
   const ancientPartial=c.id==="warlock"&&c.edition==="2014"&&c.sub==="il grande antico"&&["mente risvegliata","interdizione entropica","scudo del pensiero","creare servitore"].includes(n);
   const fiendPartial=c.id==="warlock"&&c.edition==="2014"&&["l'immondo","l’immondo"].includes(c.sub)&&["benedizione dell oscuro","resilienza immonda","scagliare all inferno"].includes(n);
   const hexPartial=c.id==="warlock"&&c.edition==="2014"&&c.sub==="lama del sortilegio"&&["combattente del sortilegio","maledizione della lama del sortilegio","armatura dei sortilegi","maestro dei sortilegi","spettro maledetto"].includes(n);
   const bladePartial=c.id==="wizard"&&c.edition==="2014"&&["canto della lama","cantore della lama"].includes(c.sub)&&["melodia della lama","canto della lama","addestramento nella guerra e nel canto","attacco extra","attacco extra (canto della lama)","attacco extra (cantore della lama)","canzone di difesa","canzone di vittoria","canto della difesa","canto della vittoria"].some(k=>n===k||n.startsWith(k+":"));
   const transmuterPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di trasmutazione","school of transmutation","transmutation"].includes(c.sub)&&["alchimia minore","minor alchemy","pietra del trasmutatore","transmuter s stone","maestro trasmutatore","master transmuter","mutarforma","shapechanger"].includes(n);
   const illusionPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di illusione","school of illusion","illusion"].includes(c.sub)&&["illusione minore migliorata","improved minor illusion","illusioni duttili","malleable illusions","sosia illusorio","illusory self","realta illusoria","illusory reality"].includes(n);
   const conjurationPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di evocazione","school of conjuration","conjuration"].includes(c.sub)&&["evocazione minore","minor conjuration","trasposizione benevola","benign transposition","evocazione focalizzata","focused conjuration","evocazioni perduranti","durable summons"].includes(n);
   const enchantmentPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di ammaliamento","school of enchantment","enchantment"].includes(c.sub)&&["sguardo ipnotico","hypnotic gaze","fascino istintivo","instinctive charm","ammaliamento condiviso","split enchantment","alterare ricordi","alter memories"].includes(n);
   const necromancyPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di necromanzia","necromancy","school of necromancy"].includes(c.sub)&&["raccolto macabro","grim harvest","assuefatto alla non morte","inured to undeath","comandare non morti","command undead","servitori non morti","undead thralls"].includes(n);
   const bardBasePartial=c.id==="bard"&&c.edition==="2014"&&["incantesimi","incantesimi del bardo aggiuntivi","ispirazione bardica d6","ispirazione d8","ispirazione d10","ispirazione d12","canto di riposo","maestria","fonte di ispirazione","factotum","collegi bardici","collegio bardico","privilegio collegio"].includes(n);
   const artificerBasePartial=c.id==="artificer"&&c.edition==="2014"&&["lo strumento piu adatto","mestiere appropriato","oggetto che custodisce l incantesimo","anima dell artificio","maestria negli strumenti","adepto degli oggetti magici","sapiente degli oggetti magici","maestro degli oggetti magici"].some(label=>n===label||n.startsWith(label+":"));
   const recoveredSubclassPartial=c.edition==="2014"&&(
    c.id==="bard"&&c.sub==="collegio degli spiriti"&&["sussurri guida","focus spirituale","racconti dall aldila","sessione spiritica","seduta spiritica","connessione mistica"].some(k=>n===k||n.startsWith(k+":"))||
    c.id==="monk"&&c.sub==="via della misericordia"&&["strumenti di misericordia","mano guaritrice","mano del dolore","tocco del medico","raffica di guarigione e dolore","mano della misericordia suprema"].some(k=>n===k||n.startsWith(k+":"))||
    c.id==="monk"&&c.sub==="via del drago ascendente"&&["discepolo draconico","soffio del drago (monaco)","soffio del drago","ali spiegate","aspetto del dragone","aspetto ascendente"].some(k=>n===k||n.startsWith(k+":"))||
    c.id==="paladin"&&["giuramento delle sentinelle","giuramento di gloria"].includes(c.sub)&&["incanalare divinita","volonta della sentinella","volonta delle sentinelle","abiurare creature extraplanari","abiurare entita extraplanari","aura della sentinella","aura delle sentinelle","punizione solerte","baluardo dei mortali","atleta impareggiabile","punizione ispiratrice","aura di alacrita","difesa gloriosa","leggenda vivente"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" (")||n.startsWith(k+", "))||
    c.id==="sorcerer"&&c.sub==="stregoneria lunare"&&["incarnazione lunare","fuoco lunare","doni lunari","crescente e calante","potenziamento lunare","fenomeno lunare"].some(k=>n===k||n.startsWith(k+":"))
   );
   const versatileCantrips=c.edition==="2014"&&["cleric","druid"].includes(c.id)&&n==="trucchetti versatili";
   const pouncePartial=c.id==="barbarian"&&c.edition==="2014"&&n==="balzo istintivo";
   const blessedPartial=c.id==="cleric"&&c.edition==="2014"&&n==="colpi benedetti";
   const bardVersatilityPartial=c.id==="bard"&&c.edition==="2014"&&n==="versatilita bardica";
   const steadyPartial=c.id==="rogue"&&c.edition==="2014"&&n==="mira ferma";
   const magicInspirationPartial=c.id==="bard"&&c.edition==="2014"&&n==="ispirazione magica";
   const wizardFormulaPartial=c.id==="wizard"&&c.edition==="2014"&&n==="formule dei trucchetti";
   const scribesPartial=c.id==="wizard"&&c.edition==="2014"&&c.sub==="ordine degli scribi"&&["calamo incantato","libro degli incantesimi risvegliato","mente manifesta","scrivano arcano","comunione con il testo"].some(k=>n===k||n.startsWith(k+":"));
   const echoPartial=c.id==="fighter"&&c.edition==="2014"&&["cavaliere dell eco","echo knight"].includes(clean(c.sub))&&["manifestare eco","incarnazione scatenata","avatar dell eco","martire d ombra","recuperare potenziale","legione di uno"].some(k=>n===k||n.startsWith(k+":"));
   const chronurgyPartial=c.id==="wizard"&&c.edition==="2014"&&c.sub==="magia della cronurgia"&&["deviazione cronale","stasi momentanea","sospensione arcana","futuro convergente"].some(k=>n===k||n.startsWith(k+":"));
   const gravityPartial=c.id==="wizard"&&c.edition==="2014"&&c.sub==="magia della graviturgia"&&["regolare densita","pozzo gravitazionale","attrazione violenta","orizzonte degli eventi"].some(k=>n===k||n.startsWith(k+":"));
   const temporalLinked=c.id==="wizard"&&c.edition==="2014"&&c.sub==="magia della cronurgia"&&(n==="consapevolezza temporale"||n.startsWith("consapevolezza temporale:"));
   const purplePartial=c.id==="fighter"&&c.edition==="2014"&&c.sub==="cavaliere dei draghi purpurei"&&["grido di incoraggiamento","inviato reale","ispirazione impetuosa","baluardo"].some(k=>n===k||n.startsWith(k+":")||n.startsWith(k+" ("));
   const battleragerPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="cammino della furia combattente"&&["armatura della furia combattente","trasporto irruento","carica della furia combattente","castigo chiodato","attacco supplementare o danni da lotta"].some(k=>n===k||n.startsWith(k+":"));
   const longDeathPartial=c.id==="monk"&&c.edition==="2014"&&c.sub==="via della lunga morte"&&["tocco della morte","ora del mietitore","tocco della lunga morte"].some(k=>n===k||n.startsWith(k+":"));
   const longDeathMastery=c.id==="monk"&&c.edition==="2014"&&c.sub==="via della lunga morte"&&(n==="padronanza della morte"||n.startsWith("padronanza della morte:"));
   const arcanaPartial=c.id==="cleric"&&c.edition==="2014"&&["dominio dell arcano","arcana domain"].includes(clean(c.sub))&&["iniziato arcano","incanalare divinita abiurazione arcana","incanalare divinita, abiurazione arcana","spezzaincantesimi","incantesimi potenti (arcano)","maestria nell arcano"].some(k=>n===k||n.startsWith(k+":"));
   const crownPartial=c.id==="paladin"&&c.edition==="2014"&&c.sub==="giuramento della corona"&&["incanalare divinita, sfida del campione","incanalare divinita sfida del campione","incanalare divinita, spirito incrollabile","incanalare divinita sovvertire l andamento","incanalare divinita: sfida del campione","incanalare divinita: sovvertire l andamento","affiliazione divina","alleanza divina","spirito incrollabile","spirito inflessibile","campione esaltato","campione esemplare"].some(k=>n===k||n.startsWith(k+":"));
   const apostatePartial=c.id==="paladin"&&c.edition==="2014"&&c.sub==="paladino apostata"&&["aspetto terrificante","controllare non morti","incanalare divinita aspetto terrificante","incanalare divinita controllare non morti","incanalare divinita: aspetto terrificante","incanalare divinita: controllare non morti","aura di odio","resistenza soprannaturale","signore del terrore"].some(k=>n===k||n.startsWith(k+":"));
   const magicalGuidancePartial=c.id==="sorcerer"&&c.edition==="2014"&&c.level>=5&&n==="guida magica";
   const deftPartial=c.id==="ranger"&&c.edition==="2014"&&["esploratore esperto","astuto","girovago","instancabile"].includes(n);
   const rangerOptionalPartial=c.id==="ranger"&&c.edition==="2014"&&["avversario prescelto","consapevolezza primitiva","velo della natura","versatilita marziale (ranger)"].includes(n)||c.id==="fighter"&&c.edition==="2014"&&n==="versatilita marziale";
   const monkOptionalPartial=c.id==="monk"&&c.edition==="2014"&&["arma personalizzata","attacco infuso di ki","guarigione accelerata","mira focalizzata","corpo vuoto","empty body","colpi potenziati dal ki","colpi ki potenziati","purezza del corpo","deviare proiettili","deflect missiles","movimento senza armatura","movimento senza armatura migliorato","unarmored movement","difesa senza armatura","difesa senza armatura (monaco)","colpo stordente"].includes(n);
   const styleOptionalPartial=c.edition==="2014"&&["fighter","paladin","ranger"].includes(c.id)&&["combattere alla cieca","combattere con armi da lancio","combattere disarmato","intercettazione","tecnica superiore","guerriero druidico","guerriero benedetto","opzioni dello stile di combattimento","versatilita marziale","versatilita marziale (ranger)","versatilita marziale (paladino)"].includes(n);
   const deliberatePartial=(c.edition==="2014"&&c.id==="paladin"&&["percezione del divino","divine sense"].includes(n)&&matched?.id==="divine-sense")||c.edition==="2014"&&(c.id==="warlock"&&(["versatilita occulta","magia del patto","pact magic","maestro dell occulto","maestro occulto","eldritch master"].includes(n)||/^arcanum mistico(?: [—–-]?\s*(?:livello )?[6-9](?:° livello)?)?$/.test(n))||c.id==="barbarian"&&["difesa senza armatura","difesa senza armatura (barbaro)","movimento veloce","fast movement"].includes(n))||styleOptionalPartial||(c.id==="ranger"&&c.edition==="2014"&&["nascondersi in piena vista","hide in plain sight","svanire","vanish","sensi ferini","feral senses","sterminatore di nemici","foe slayer"].includes(n))||monkOptionalPartial||rangerOptionalPartial||deftPartial||magicalGuidancePartial||crownPartial||apostatePartial||arcanaPartial||longDeathPartial||purplePartial||battleragerPartial||chronurgyPartial||gravityPartial||echoPartial||scribesPartial||wizardFormulaPartial||magicInspirationPartial||steadyPartial||bardVersatilityPartial||blessedPartial||pouncePartial||versatileCantrips||starsDruidPartial||recoveredSubclassPartial||astralMonkPartial||elementalMonkPartial||totemBarbarianPartial||giantBarbarianPartial||rangerCompanionPartial||tashaRangerPartial||sporeDruidPartial||wildfireDruidPartial||wildSorcererPartial||tashaSorcererPartial||shadowSorcererPartial||divineSoulPartial||sorcererOriginPartial||undeadPatronPartial||fathomlessPartial||geniePartial||artificerBasePartial||artificerSpecialtyPartial||samuraiDeathPartial||cavalierPartial||psiWarriorPartial||runePartial||archerPartial||eldritchPartial||clericSharedPartial||soulknifePartial||phantomPartial||tricksterPartial||thiefPartial||mastermindPartial||inquisitivePartial||redemptionPartial||conquestPartial||oathPartial||berserkerPartial||wildBarbPartial||beastPartial||stormPartial||ancestralPartial||archfeyPartial||creationPartial||glamourPartial||eloquencePartial||sunPartial||drunkPartial||shadowMonkPartial||kenseiPartial||handPartial||whispersPartial||valorPartial||swordsPartial||hunterPartial||scoutPartial||slayerPartial||horizonPartial||landPartial||dreamsPartial||shepherdPartial||gloomPartial||celestialPartial||ancientPartial||fiendPartial||hexPartial||bladePartial||bardBasePartial;
   const worldPassivePartial=c.edition==="2014"&&((c.id==="druid"&&Number(r.level)===18&&["corpo senza tempo","timeless body"].includes(n))||(c.id==="barbarian"&&isZealotContext(c)&&Number(r.level)===3&&["guerriero degli dei","warrior of the gods"].includes(n)));
   const newPassivePartial=c.edition==="2014"&&((c.id==="monk"&&Number(r.level)===15&&["corpo senza tempo","timeless body"].includes(n))||(c.id==="ranger"&&Number(r.level)===2&&["focus da incantatore (ranger)","focus da incantatore","spellcasting focus"].includes(n)));
   const partial=worldPassivePartial||newPassivePartial||versatileCantrips||starsDruidPartial||recoveredSubclassPartial||astralMonkPartial||elementalMonkPartial||totemBarbarianPartial||giantBarbarianPartial||rangerCompanionPartial||tashaRangerPartial||sporeDruidPartial||wildfireDruidPartial||wildSorcererPartial||tashaSorcererPartial||shadowSorcererPartial||divineSoulPartial||sorcererOriginPartial||undeadPatronPartial||fathomlessPartial||geniePartial||artificerBasePartial||artificerSpecialtyPartial||samuraiDeathPartial||cavalierPartial||psiWarriorPartial||runePartial||archerPartial||eldritchPartial||clericSharedPartial||soulknifePartial||phantomPartial||tricksterPartial||thiefPartial||mastermindPartial||inquisitivePartial||redemptionPartial||conquestPartial||oathPartial||berserkerPartial||wildBarbPartial||beastPartial||stormPartial||ancestralPartial||archfeyPartial||creationPartial||glamourPartial||eloquencePartial||sunPartial||drunkPartial||shadowMonkPartial||kenseiPartial||handPartial||whispersPartial||valorPartial||swordsPartial||hunterPartial||scoutPartial||slayerPartial||horizonPartial||landPartial||dreamsPartial||shepherdPartial||gloomPartial||celestialPartial||ancientPartial||fiendPartial||hexPartial||bladePartial||transmuterPartial||illusionPartial||conjurationPartial||enchantmentPartial||necromancyPartial||evocationPartial||divinationPartial||interventionPartial||assassinPartial||abjurationPartial||beastSpellPartial||moonPartial||zealotPartial||swashPartial||rangerPartial||battlePartial||pactPartial||spellTable||Boolean(matched)||n==="metamagia"||channel.some(f=>f.classId===c.id&&f.aliases.some(a=>n.endsWith(clean(a))));
   const displayed=passives.some(f=>f.id===c.id&&clean(f.name)===n);
   return {...r,label,status:r.fromInventory&&!r.source?"source-pending":(structural||verifiedClassSelectionHeading(c,r,main,catalog))?"heading":(extraAttackVerified(c,r,main,catalog)||reviewedSubclassAttack(c,r,sub,catalog)||reviewedDevotionAura(c,r,sub)||reviewedBaseRule(c,r,main)||reviewedNumericTier(c,r,main)||reviewedOptionalSpellList(c,r,catalog)||reviewedOptionalAdvance(c,r,catalog)||reviewedArtificerOperations(c,r,main,catalog)||reviewedClericDruidCore(c,r,main,catalog)||reviewedSorcererMetamagic(c,r,main,catalog)||reviewedRangerOptions(c,r,catalog)||reviewedRangerExploration(c,r,main,catalog)||reviewedMonkOptions(c,r)||reviewedMonkCore(c,r,main,catalog)||reviewedWarlockCore(c,r,main,catalog)||reviewedFighterStyles(c,r,catalog)||reviewedBattleCore(c,r,sub,catalog)||reviewedBattleManeuver(c,r,catalog)||reviewedDivineSoulEvents(c,r,sub)||reviewedZealotEvents(c,r,sub,catalog)||reviewedLongDeathEvents(c,r,sub)||reviewedSwashbucklerEvents(c,r,sub)||reviewedSamuraiTraining(c,r,sub,catalog)||reviewedSamuraiDeath(c,r,sub)||reviewedChampionJump(c,r,sub,catalog)||reviewedLifeArmor(c,r,sub)||reviewedLifeStrike(c,r,sub)||reviewedEchoFeature(c,r,sub)||reviewedStarsBase(c,r,sub,catalog)||reviewedStarsConstellations(c,r,sub)||reviewedStarMap(c,r,sub,catalog)||reviewedSpellTableGrant(c,r,sub,catalog))?"linked":invocationStatus??(deliberatePartial?"partial":longDeathMastery||temporalLinked||linked?"linked":(partial||reviewedSubclassTable(c,r,sub,catalog)||reviewedSubclassMechanics(c,r,sub)||verifiedSpellcastingPartial(c,r,main,catalog))?"partial":(starsResistance||c.edition==="2014"&&["cleric","paladin"].includes(c.id)&&n==="imbrigliare il potere divino")?"linked":displayed?"displayed":"pending")};
  });
  return {...c,available:Boolean(main),subAvailable:Boolean(!c.sub||sub),entries};
 });
}

/**
 * Developer-facing inventory. A test/build passing is not equivalent to
 * a complete rule corpus. Enumerate every imported class and subclass at
 * the maximum class level and preserve every non-linked source row.
 * This intentionally treats feats exposed in the chooser as partial
 * until each effect has an independently reviewed coverage declaration.
 */
// Add reviewed feat statuses only with rule-by-rule evidence and tests.
// Selecting and consuming a verified invocation is not the same as automating
// every external scene effect. Keep these honest, separately from raw class rows.
// Tasha p.75: named actual Talisman wearer, save/reaction/travel actions and shared pools; Far Scribe includes PHB p.246 cross-plane result. Real character E2E and warlockInvocationFeatures tests.
// PHB 2014: Armor of Shadows uses no slot, self-only; actual 8-hour clock,
// dynamic CA, shield, voluntary action dismissal, recast and body-armor lifecycle verified.
// Otherworldly Leap: level-9 Warlock gate, one-minute self effect, both jump modes,
// actual Monk Step of the Wind and remaining movement verified without slot use.
// Fiendish Vigor: actual d4 + 4, one-hour personal effect, source-separated
// temporary HP on damage, replacement, recast and actual rests verified.
// Ghostly Gaze: verified sight range/cover, explicit concentration gate,
// no usage or action loss on refusal, actual activation and short-rest recovery.
// Levistus: actual reaction absorbs initial damage, then incapacitation, fire vulnerability,
// zero effective movement, concentration loss, temporary HP expiry and short rest verified.
// Tasha physical p.76: Protector page capacity, consent and action; one shared
// long-rest use, external event and actual self 0→1 PF (not instant death).
// Xanathar physical p.60: underwater breathing and swim equal to walk,
// verified Water Breathing targets/duration, free cast and long-rest recharge.
// PHB physical p.119: real darkness range and personal sight, including
// incoming attack consistency, dim light and other visibility constraints;
// actual Gaze contact/maintenance/borrowed senses/expiry and One with Shadows
// action in darkness or dim light, real movement/reaction ends invisibility.
// Mantello di Mosche: action pool and incapacity, actual Charisma mode, poison defenses and per-creature turn ledger.
// Dono degli Imperituri: actual familiar range; verified self-healing sources, owned potions and received healing dice.
// Investitura: actual familiar movement, independent attack/reaction, magic defenses, save DC and special action clocks.
// Libro degli Antichi Segreti: class-level cap, two free rituals, actual copy time and recorded cost, ritual casts and book lifecycle.
// Schiavitù Immortale: actual free Animate Dead, independent undead attacks/defenses, control renewal and long-rest-only recharge.
// Lingue delle Bestie and Sussurri dalla Tomba: at-will casts, actual external dialogue, duration, five questions and ten-day corpse gate.
// PHB p.119: real Confusion and Compulsion, actual pact slot, independent target saves, forced movement and own action accounting verified in browser.
// PHB p.119: Minions of Chaos verifies the actual Pact slot and minute, summon space, independent initiative/turn, free verbal commands and hostile lifecycle.
// PHB p.119 / Xanathar p.60: real at-will Invisibility and pact-slot Bane with individual targets, attack/save effects and actual browser checks.
// PHB p.119: Presagio di Sventura slot-dependent clock, actual Wisdom saves, four standard curse modes and independent target removal verified.
// PHB p.119: Lentezza six selected creatures, per-target saves, actual delayed spell reservation/completion; Metamorfosi verified beast CR, own/external stats and overflow. Actual focused browser and unit regressions.
const invocationLinked=new Set(["mire-mind","sculptor-flesh","sign-ill-omen","shroud-shadow","thief-fates","minions-chaos","dreadful-word","bewitching-whispers","ascendant-step","chains-carceri","tricksters-escape","mask","visions","sight","visions-realms","master-myriad","beast-speech","whispers-grave","undying-servitude","ancient-secrets","investment-chain","gift-ever-living","cloak-flies","devil","gaze-two-minds","one-shadows","gift-protectors","gift-depths","armor","leap","vigor","ghost-gaze","tomb-levistus","eldritch-mind","beguiling-influence","agonizing","spear","lifedrinker","rune-eyes","witch-sight","voice-chain","aspect-moon","thirsting-blade","repelling","lance-lethargy","grasp-hadar","relentless-hex","maddening-hex","eldritch-smite","protection-talisman","bond-talisman","rebuke-talisman","far-scribe","improved-pact-weapon"]);
const invocationDisplayed=new Set([]);
const reviewedInvocationStatus=key=>invocationLinked.has(key)?"linked":invocationDisplayed.has(key)?"displayed":"partial";
// PHB 2014 pp.165–170, Tasha and Xanathar: source-gated feat progression, dedicated rule tests, and actual character-sheet/attack flows verify these personal effects; world facts remain actual input.
const reviewedFeatAutomation=Object.freeze({"alert":"linked","actor":"linked","observant":"linked","athlete":"linked","resilient":"linked","durable":"linked","savage-attacker":"linked","weapon-master":"linked","skilled":"linked","mage-slayer":"linked","medium-armor-master":"linked","heavy-armor-master":"linked","defensive-duelist":"linked","shield-master":"linked","great-weapon-master":"linked","sharpshooter":"linked","tough":"linked","healer":"linked","linguist":"linked","poisoner":"linked","gunner":"linked","fey-teleportation":"linked","dragon-fear":"linked","lucky":"linked","eldritch-adept":"linked","fighting-initiate":"linked","elemental-adept":"partial"});
// Three in-app feats have actual selection/recharge or reaction and
// multiclass casting regression coverage; verify the exact original row.
// Owner PHB p.167: exact armor training feats, their ability choice
// and prerequisite. Real advancement and equipped armor tests verify
// the stored training is used by actual spell/attack rules, not just text.
function reviewedArmorTrainingFeat(r,catalog){
 const expected={
  "ref_8151fb72abfe5282835a9aacba40009e":["light-armor",["for","des"],[]],
  "ref_563281602bc25673bf27eef87b1bd8a1":["medium-armor",["for","des"],["Armature leggere"]],
  "ref_8bd6ab33c1435c8f9f57cacddd880c37":["heavy-armor",["for"],["Armature medie"]],
 }[r.id];
 if(!expected||advanceFeatKey(r.name)!==expected[0]||r.source?.edition!=="2014"||r.source.title!=="Manuale del Giocatore"||Number(r.source.page)!==167)return false;
 const a={classe:"Mago",livello:3,regolamento:"2014",for:14,des:14,cos:14,int:16,sag:12,car:10},only={...catalog,feats:[r]},[key,abilities,training]=expected;
 const choices=advanceFeatAbilities(r),eligible=attrs=>verifiedAdvanceFeats(attrs,only,4).some(f=>f.id===r.id);
 return choices.length===abilities.length&&abilities.every(k=>choices.includes(k))&&eligible({...a,competenze_armature:training})&&(key==="light-armor"||!eligible(a));
}
function reviewedCastingFeat(r,catalog){
 const key=advanceFeatKey(r.name),spec={"war-caster":["Manuale del Giocatore",168],"magic-initiate":["Manuale del Giocatore",168],"metamagic-adept":["Calderone Omnicomprensivo di Tasha",80]}[key];
 if(!spec||r.source?.edition!=="2014"||r.source.title!==spec[0]||Number(r.source.page)!==spec[1])return false;
 const one={...catalog,feats:[r]},base={livello:4,regolamento:"2014",for:16,des:16,cos:14,int:16,sag:16,car:16};
 if(key==="magic-initiate"){const choices=spellTrainingClassOptions(catalog,key);return ["bard","cleric","druid","sorcerer","warlock","wizard"].every(id=>choices.some(c=>c.id===id))&&verifiedAdvanceFeats({...base,classe:"Guerriero"},one).some(f=>f.id===r.id);}
 return verifiedAdvanceFeats({...base,classe:"Mago"},one).some(f=>f.id===r.id)&&!verifiedAdvanceFeats({...base,classe:"Guerriero"},one).some(f=>f.id===r.id);
}
export function auditRuleCoverage2014(catalog){
 if(catalog?.edition!=="2014")throw Error("Catalogo 2014 non disponibile.");
 const subjects=[],uncatalogued=[],identity=new Set(),headings=new Set(),aliased=new Set();
 const classes=(catalog.classes||[]).filter(r=>r.source?.edition==="2014");
 for(const c of classes){
  const variants=[null,...(catalog.subclasses||[]).filter(r=>r.source?.edition==="2014"&&canonicalClassName(r.parent)===canonicalClassName(c.name))];
  for(const sub of variants){
   const attrs={classe:c.name,livello:20,sottoclasse:sub?.name??"",regolamento:"2014",razza:"Elfo",for:16,des:16,cos:16,int:16,sag:16,car:16,punti_ferita:100,pf_attuali:100};
   const row=classRuleCoverage(attrs,catalog)[0];
   if(!row||!row.available||!row.subAvailable){uncatalogued.push({class:c.name,subclass:sub?.name??""});continue;}
   for(const r of row.entries)for(const alias of r.progressionAliases??[])aliased.add(clean(r.origin)+":"+clean(alias)+":"+r.level);
   const structuralHeadings=row.entries.filter(r=>r.status==="heading").map(r=>({name:r.label,level:r.level,origin:r.origin}));
   for(const h of structuralHeadings)headings.add(clean(h.origin)+":"+clean(h.name)+":"+h.level);
   const issues=row.entries.filter(r=>!["linked","heading"].includes(r.status)).map(r=>({name:r.label,level:r.level??null,origin:r.origin,status:r.status,id:r.id??null}));
   for(const issue of issues)identity.add(clean(issue.origin)+":"+clean(issue.name)+":"+(issue.level??""));
   subjects.push({class:c.name,subclass:sub?.name??"",entries:row.entries.length,structuralHeadings,issues});
  }
 }
 const invocations=(catalog.invocations||[]).filter(r=>r.source?.edition==="2014").map(r=>({name:r.name,id:r.id,key:r.key,status:reviewedInvocationStatus(r.key)}));
 // Explicit verified supernatural gift, not a selectable 2014 feat. Keep it visible as a separate source item.
 const nonFeat=r=>r.id==="ref_egtw_hollow_one_supernatural_gift"&&clean(r.name)==="hollow one (dono soprannaturale)"&&r.source?.edition==="2014";
 const nonFeatInventory=(catalog.featInventory||[]).filter(nonFeat).map(r=>({name:r.name,id:r.id,source:r.source,kind:"supernatural-gift"}));
 const feats=(catalog.featInventory||[]).filter(r=>r.source?.edition==="2014"&&!nonFeat(r)).map(r=>({name:r.name,id:r.id,status:(reviewedArmorTrainingFeat(r,catalog)||reviewedCastingFeat(r,catalog)?"linked":advanceFeatKey(r.name)==="dwarven-fortitude"&&r.source?.title==="Guida Onnicomprensiva di Xanathar"&&Number(r.source.page)===76?"linked":reviewedFeatAutomation[advanceFeatKey(r.name)]??(advanceFeatKey(r.name)?"partial":"pending"))}));
 const nonPlayer=r=>["seguace","guerriero (seguace)","esperto (seguace)","incantatore (seguace)"].includes(clean(r.parent));
 const nonPlayerInventory=(catalog.featureInventory||[]).filter(nonPlayer).map(r=>({name:r.name,id:r.id,parent:r.parent,subclass:r.subclass,source:r.source}));
 const unmatched=(catalog.featureInventory||[]).filter(r=>!nonPlayer(r)&&r.source?.edition==="2014"&&(!classes.some(c=>canonicalClassName(c.name)===canonicalClassName(r.parent))||r.subclass&&!(catalog.subclasses||[]).some(s=>canonicalClassName(s.parent)===canonicalClassName(r.parent)&&canonicalSub(s.parent,s.name)===canonicalSub(r.parent,r.canonicalSubclass??r.subclass)))).map(r=>({name:r.name,id:r.id,parent:r.parent,subclass:r.subclass}));
 const sourceUnresolved=[...(catalog.featureInventory||[]),...(catalog.featInventory||[])].filter(r=>!r.source&&!nonPlayer(r)).map(r=>({name:r.name,id:r.id,parent:r.parent,subclass:r.subclass}));
 const missing=subjects.filter(s=>s.entries===0).map(s=>({class:s.class,subclass:s.subclass}));
 const complete=classes.length===13&&subjects.length>=13&&uncatalogued.length===0&&missing.length===0&&identity.size===0&&unmatched.length===0&&sourceUnresolved.length===0&&feats.length>0&&feats.every(f=>f.status==="linked")&&invocations.every(r=>r.status==="linked");
 return {complete,classes:classes.length,subjects:subjects.length,distinctUnresolvedClassRules:identity.size,distinctStructuralHeadings:headings.size,verifiedProgressionAliases:aliased.size,uncatalogued,missing,unmatched,sourceUnresolved,nonPlayerInventory,nonFeatInventory,profiles:subjects,feats,invocations};
}
