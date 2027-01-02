import {aberrantEligible,aberrantSelection,cartomancerEligible} from "./remainingMagicFeats";
import {strixhavenEligible,strixhavenKnown,strixhavenSelection} from "./strixhavenFeats";
import {highSorceryDefinitions,highSorceryEligible,highSorceryKnown,highSorcerySelection} from "./highSorceryFeats";
import {planarDefinitions,planarEligible,planarKnown,planarScionSelection} from "./planarFeats";
import {gameRuleset} from "./turnActions";
import {validCampaignSetting,campaignFeatSetting} from "./campaignFeatSetting";
import {solamniaDefinitions,solamniaKnown,solamniaEligible} from "./solamniaFeats";
import {runeCarverEligible,runeCarverSelection} from "./runeCarver";
import {giantSuccessorEligible,giantSuccessors} from "./giantSuccessorRules";
import {giantStrikeTypes,giantStrikeEligible} from "./giantFeatRules";
import {sorcererVersatilityPatch} from "./sorcererVersatility";
import {racialSpellFeatAvailable} from "./racialMagicFeats";
import {exhaustionEffectiveHPMax} from "./exhaustionRules";
import {warlockVersatilityPatch} from "./warlockVersatility";
import {martialVersatilityPatch,fightingInitiateReplacementPatch} from "./fightingStyles";
import {preserveExpertiseOrigins} from "./expertiseOrigins";
import {bardExpertisePatch} from "./bardVersatility";
import {versatileCantripPatch} from "./versatileCantripRules";
import {hillDwarfHitPointBonus} from "./racialHitPoints";
import {legacyBladesinger,scagBladesingerRace} from "./subclassEligibility";
import {clericDomainTraining} from "./clericDomainRules";
import {spellTrainingKey,spellTrainingClassOptions,spellTrainingSelection} from "./spellTrainingFeats";
import {racialFeatEligible} from "./racialTalentRules";
import {fighterStyleOptions,fightingStyleSelections} from "./fightingStyles";
import {featInvocationOptions} from "./warlockInvocations";
import {availableBattleManeuvers,battleMasterInfo,battleMartialVersatilityPatch} from "./battleMaster";
import {weaponProficient} from "./combatFeats";
import {scoutSkills} from "./scoutRogue";
import {skillExpertise} from "./skillChefFeats";
import {mentalFeatKey,mentalFeatOptions,mentalFeatFixed} from "./mentalFeats";
import {metamagicDefinitions} from "./metamagicOptions";
import {skillAbilities,permanentSkillKeys,knownToolKeys} from "./proficiencyRules";
import {gameNumber} from "./characterPlay";
import {classContext,gameClassContexts,classSpellcasting} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
export const abilityOptions=[["for","Forza"],["des","Destrezza"],["cos","Costituzione"],["int","Intelligenza"],["sag","Saggezza"],["car","Carisma"]];
const validAbilities=abilityOptions.map(r=>r[0]);
const standard=[4,8,12,16,19];
export function abilityAdvanceDue(name,level,edition="2014"){
 const c=classContext({classe:name,livello:1,regolamento:edition});
 if(!c||edition!=="2014")return false;
 return [...standard,...(c.id==="fighter"?[6,14]:c.id==="rogue"?[10]:[])].includes(Number(level));
}
const talentList=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/).filter(Boolean):[];
const featKey=v=>norm(v).replace(/[’\x27]/g," ");
const talentName=t=>featKey(typeof t==="string"?t:t?.nome||t?.name);
const supportedFeats={"maestria dei veleni":"poisoner","poisoner":"poisoner","pistolero":"gunner","gunner":"gunner","marchio del drago aberrante":"aberrant-mark","aberrant dragonmark":"aberrant-mark","cartomante":"cartomancer","cartomancer":"cartomancer","iniziato di strixhaven":"strixhaven-initiate","strixhaven initiate":"strixhaven-initiate","mascotte di strixhaven":"strixhaven-mascot","strixhaven mascot":"strixhaven-mascot","talento: lama fantasma":"revenant-blade","talento lama fantasma":"revenant-blade","lama fantasma":"revenant-blade","revenant blade":"revenant-blade","iniziato dell alta stregoneria":"high-sorcery-initiate","initiate of high sorcery":"high-sorcery-initiate","adepto delle vesti nere":"high-sorcery-black","adept of the black robes":"high-sorcery-black","adepto delle vesti rosse":"high-sorcery-red","adept of the red robes":"high-sorcery-red","adepto delle vesti bianche":"high-sorcery-white","adept of the white robes":"high-sorcery-white","prescelto divino":"divinely-favored","divinely favored":"divinely-favored","discendente dei piani esterni":"planar-scion","scion of the outer planes":"planar-scion","discendente malefico":"planar-evil","baleful scion":"planar-evil","erede della rettitudine":"planar-good","righteous heritor":"planar-good","agente dell ordine":"planar-lawful","agent of order":"planar-lawful","compagno del caos":"planar-chaotic","cohort of chaos":"planar-chaotic","emissario delle terre esterne":"planar-outlands","outlands envoy":"planar-outlands","viandante planare":"planar-wanderer","planar wanderer":"planar-wanderer","scudiero di solamnia":"solamnia-squire","squire of solamnia":"solamnia-squire","cavaliere della corona":"solamnia-crown","knight of the crown":"solamnia-crown","cavaliere della rosa":"solamnia-rose","knight of the rose":"solamnia-rose","cavaliere della spada":"solamnia-sword","knight of the sword":"solamnia-sword","forgiarune":"rune-carver","rune carver":"rune-carver","rune shaper":"rune-carver","ardore dei giganti del fuoco":"giant-fire","ember of the fire giant":"giant-fire","entusiasmo dei giganti delle pietre":"giant-stone","keenness of the stone giant":"giant-stone","furia dei giganti del gelo":"giant-frost","fury of the frost giant":"giant-frost","scaltrezza dei giganti delle nuvole":"giant-cloud","guile of the cloud giant":"giant-cloud","spirito dei giganti delle tempeste":"giant-storm","soul of the storm giant":"giant-storm","vigore dei giganti delle colline":"giant-hill","vigor of the hill giant":"giant-hill","colpo dei giganti":"giant-strike","strike of the giants":"giant-strike","paura draconica":"dragon-fear","dragon fear":"dragon-fear","appostato":"skulker","skulker":"skulker","rudimenti da artefice":"artificer-initiate","artificer initiate":"artificer-initiate","fiamme di flegesto":"flames-phlegethos","flames of phlegethos":"flames-phlegethos","fortuna generosa":"bountiful-luck","bountiful luck":"bountiful-luck","scomparire":"fade-away","fade away":"fade-away","furia orchesca":"orcish-fury","orcish fury":"orcish-fury","pelle di drago":"dragon-hide","dragon hide":"dragon-hide","teletrasporto fatato":"fey-teleportation","fey teleportation":"fey-teleportation","magia degli elfi dei boschi":"wood-elf-magic","wood elf magic":"wood-elf-magic","alta magia drow":"drow-high-magic","drow high magic":"drow-high-magic","magia degli svirfneblin":"svirfneblin-magic","magia svirfneblin":"svirfneblin-magic","svirfneblin magic":"svirfneblin-magic","lottatore da taverna":"tavern-brawler","tavern brawler":"tavern-brawler","lottatore":"grappler","grappler":"grappler","combattente in sella":"mounted-combatant","mounted combatant":"mounted-combatant","iniziato alla magia":"magic-initiate","magic initiate":"magic-initiate","cecchino magico":"spell-sniper","tiratore di incantesimi":"spell-sniper","spell sniper":"spell-sniper","incantatore rituale":"ritual-caster","ritual caster":"ritual-caster","costituzione infernale":"infernal-constitution","infernal constitution":"infernal-constitution","tempra nanica":"dwarven-fortitude","dwarven fortitude":"dwarven-fortitude","precisione elfica":"elven-accuracy","elven accuracy":"elven-accuracy","seconda possibilita":"second-chance","second chance":"second-chance","agilita tarchiata":"squat-nimbleness","squat nimbleness":"squat-nimbleness","prodigio":"prodigy","prodigy":"prodigy","martello vivente":"crusher","crusher":"crusher","stile penetrante":"piercer","piercer":"piercer","bisturi da battaglia":"slasher","slasher":"slasher","adepto marziale":"martial-adept","martial adept":"martial-adept","rudimenti da guerriero":"fighting-initiate","fighting initiate":"fighting-initiate","adepto occulto":"eldritch-adept","eldritch adept":"eldritch-adept","abilita impeccabile":"skill-expert","skill expert":"skill-expert","cuoco":"chef","chef":"chef","contaminazione fatata":"fey-touched","fey touched":"fey-touched","contaminazione ombrosa":"shadow-touched","shadow touched":"shadow-touched","telecinesi":"telekinetic","telekinetic":"telekinetic","telepatia":"telepathic","telepathic":"telepathic","guaritore":"healer","adepto elementale":"elemental-adept","linguista":"linguist","condottiero ispiratore":"inspiring-leader","leader ispiratore":"inspiring-leader","inspiring leader":"inspiring-leader","robusto":"tough","tough":"tough","allerta":"alert","alert":"alert","resiliente":"resilient","osservatore":"observant","atleta":"athlete","mente acuta":"keen","attore":"actor","fortunato":"lucky","combattente a due armi":"dual-wielder","esperto di dungeon":"dungeon-delver","maestro delle armature pesanti":"heavy-armor-master","maestro delle armature medie":"medium-armor-master","mobilita":"mobile","tenace":"durable","incantatore da guerra":"war-caster","corazze leggere":"light-armor","corazze medie":"medium-armor","corazze pesanti":"heavy-armor","maestro d armi possenti":"great-weapon-master","maestro in armi pesanti":"great-weapon-master","tiratore scelto":"sharpshooter","tiratore di prima":"sharpshooter","maestro delle armi su asta":"polearm-master","esperto di balestre":"crossbow-expert","esperto in balestre":"crossbow-expert","sentinella":"sentinel","duellante difensivo":"defensive-duelist","maestro degli scudi":"shield-master","aggressore selvaggio":"savage-attacker","attaccante selvaggio":"savage-attacker","carica":"charger","maestro d armi":"weapon-master","abile":"skilled","sterminatore di maghi":"mage-slayer","adepto di metamagia":"metamagic-adept"};
const featStats={gunner:["des"],"aberrant-mark":["cos"],"revenant-blade":["for","des"],"planar-evil":["for","des","cos","int","sag","car"],"planar-good":["for","des","cos","int","sag","car"],"planar-lawful":["for","des","cos","int","sag","car"],"planar-chaotic":["for","des","cos","int","sag","car"],"planar-outlands":["for","des","cos","int","sag","car"],"solamnia-crown":["for","des","cos"],"solamnia-rose":["cos","sag","car"],"solamnia-sword":["int","sag","car"],"giant-fire":["for","cos","sag"],"giant-stone":["for","cos","sag"],"giant-frost":["for","cos","sag"],"giant-cloud":["for","cos","car"],"giant-storm":["for","sag","car"],"giant-hill":["for","cos","sag"],"dragon-fear":["for","cos","car"],"flames-phlegethos":["int","car"],"fade-away":["des","int"],"orcish-fury":["for","cos"],"dragon-hide":["for","cos","car"],"fey-teleportation":["int","car"],"tavern-brawler":["for","cos"],"infernal-constitution":["cos"],"dwarven-fortitude":["cos"],"elven-accuracy":["des","int","sag","car"],"second-chance":["des","cos","car"],"squat-nimbleness":["for","des"],crusher:["for","cos"],piercer:["for","des"],slasher:["for","des"],"skill-expert":validAbilities,chef:["cos","sag"],"fey-touched":["int","sag","car"],"shadow-touched":["int","sag","car"],telekinetic:["int","sag","car"],telepathic:["int","sag","car"],linguist:["int"],resilient:validAbilities,observant:["int","sag"],athlete:["for","des"],keen:["int"],actor:["car"],"heavy-armor-master":["for"],"light-armor":["for","des"],"medium-armor":["for","des"],"heavy-armor":["for"],durable:["cos"],"weapon-master":["for","des"]};
export const elementalAdeptTypes=["acido","freddo","fuoco","fulmine","tuono"];
export function elementalAdeptLearned(a){return [...new Set(talentList(a).filter(t=>supportedFeats[talentName(t)]==="elemental-adept"&&elementalAdeptTypes.includes(t?.elemento)).map(t=>t.elemento))];}
export const elementalAdeptChoices=a=>elementalAdeptTypes.filter(t=>!elementalAdeptLearned(a).includes(t));
const languageList=a=>Array.isArray(a.linguaggi)?a.linguaggi:typeof a.linguaggi==="string"?a.linguaggi.split(/[,;\n]/).filter(Boolean):[];
const languageNames=a=>languageList(a).map(v=>norm(typeof v==="string"?v:v?.nome??v?.name));
export const linguistLanguageOptions=a=>["Comune","Nanico","Elfico","Gigante","Gnomesco","Goblin","Halfling","Orchesco","Abissale","Celestiale","Draconico","Gergo delle Profondità","Infernale","Primordiale","Silvano","Sottocomune"].filter(v=>!languageNames(a).includes(norm(v)));
export function advanceFeatWeapons(feat,catalog){
 if(supportedFeats[featKey(feat?.name)]!=="weapon-master"||catalog?.edition!=="2014")return [];
 const unique=new Map();
 for(const w of catalog.weapons||[])if(w.source?.edition==="2014"&&w.id&&w.name&&/^(semplice|guerra)_(mischia|distanza)$/.test(w.category)&&!unique.has(featKey(w.name)))unique.set(featKey(w.name),w);
 return [...unique.values()];
}
export function advanceFeatSkillChoices(a,feat,catalog,refs=[]){
 if(supportedFeats[featKey(feat?.name)]!=="skilled"||catalog?.edition!=="2014")return [];
 const skills=permanentSkillKeys(a),tools=knownToolKeys(a,refs),seen=new Set();
 return [...Object.keys(skillAbilities).filter(name=>!skills.includes(norm(name))).map(name=>({id:"skill:"+norm(name),name,kind:"skill"})),
  ...(catalog.tools??[]).filter(r=>r.id&&r.name&&r.source?.edition==="2014"&&!tools.includes(r.key??norm(r.name))&&!seen.has(r.key??norm(r.name))&&seen.add(r.key??norm(r.name))).map(r=>({id:"tool:"+r.id,name:r.name,kind:"tool"}))];
}
export function prodigyToolOptions(a,catalog){
 const known=knownToolKeys(a);
 return (catalog?.tools??[]).filter(r=>r.source?.edition==="2014"&&r.id&&r.name&&!known.includes(r.key??norm(r.name)));
}
export function skillExpertChoices(a,selected=""){
 const prof=permanentSkillKeys(a),raw=Array.isArray(a.maestria_abilita)?a.maestria_abilita:typeof a.maestria_abilita==="string"?a.maestria_abilita.split(/[,;\n]/):[],known=new Set([...raw,...skillExpertise(a),...scoutSkills(a)].map(norm));
 const skills=Object.keys(skillAbilities),newSkill=skills.filter(v=>!prof.includes(norm(v)));
 return {newSkill,expert:skills.filter(v=>(prof.includes(norm(v))||v===selected)&&!known.has(norm(v)))};
}
export const advanceFeatAbilities=feat=>featStats[supportedFeats[featKey(feat?.name)]]||[];
export function resilientAbility(a){const t=talentList(a).find(row=>supportedFeats[talentName(row)]==="resilient"&&validAbilities.includes(row?.caratteristica));return t?.caratteristica??null;}
export const advanceFeatKey=name=>supportedFeats[featKey(name)]??null;
export function hasAdvanceFeat(a,key){return talentList(a).some(t=>supportedFeats[talentName(t)]===key);}
export function armorProficiencies(a,refs=[]){
 const raw=a.competenze_armature??a.competenza_armature;
 const list=Array.isArray(raw)?raw:typeof raw==="string"?raw.split(/[,;\n]/):[];
 const tokens=list.map(v=>norm(typeof v==="string"?v:v?.nome||v?.name));
 const classes=gameClassContexts(a,refs),first=classes[0]?.id;
 // PHB 2014 p.28: Mountain Dwarf light and medium armor training.
 const race=norm(a.razza??a.race),sub=norm(a.sottorazza??a.subrace);
 const mountainDwarf=gameRuleset(a,refs)==="2014"&&(["nano delle montagne","mountain dwarf"].includes(race)||["nano","dwarf"].includes(race)&&["nano delle montagne","delle montagne","mountain dwarf"].includes(sub));
 const light=mountainDwarf||first==="barbarian"||classes.some(c=>["bard","cleric","druid","fighter","paladin","ranger","rogue","warlock","artificer"].includes(c.id)||c.id==="wizard"&&(["canto della lama","bladesinging"].includes(c.sub)||legacyBladesinger(c.sub)&&scagBladesingerRace(a))&&c.level>=2)||tokens.some(v=>/legger|tutte/.test(v))||hasAdvanceFeat(a,"light-armor")||hasAdvanceFeat(a,"medium-armor")||hasAdvanceFeat(a,"heavy-armor");
 const medium=mountainDwarf||first==="barbarian"||classes.some(c=>["cleric","druid","fighter","paladin","ranger","artificer"].includes(c.id)||c.id==="warlock"&&c.sub==="lama del sortilegio"||c.id==="bard"&&c.level>=3&&["collegio del valore","collegio delle spade"].includes(c.sub))||tokens.some(v=>/medi|tutte/.test(v))||hasAdvanceFeat(a,"medium-armor")||hasAdvanceFeat(a,"heavy-armor");
 const heavy=["fighter","paladin"].includes(first)||clericDomainTraining(a,refs).armor.includes("Armature pesanti")||classes.some(c=>c.id==="cleric"&&["dominio della vita","dominio della guerra","dominio della natura","dominio della tempesta","dominio della forgia"].includes(c.sub)||c.id==="artificer"&&c.sub==="armaiolo"&&c.level>=3)||tokens.some(v=>/pesant|tutte/.test(v))||hasAdvanceFeat(a,"heavy-armor");
 return {light,medium,heavy};
}
function featEligible(a,key){
 if(!racialFeatEligible(a,key))return false;
 if(key==="grappler"&&!(Number(a.for)>=13))return false;
 if(key==="ritual-caster"&&!(Number(a.int)>=13||Number(a.sag)>=13))return false;
 const armor=armorProficiencies(a);
 if(key==="inspiring-leader"&&!(Number(a.car)>=13))return false;
 if(["defensive-duelist","skulker"].includes(key)&&!(Number(a.des)>=13))return false;
 if(key==="medium-armor"&&!armor.light||["heavy-armor","medium-armor-master"].includes(key)&&!armor.medium||key==="heavy-armor-master"&&!armor.heavy)return false;
 if(key==="metamagic-adept"&&!classSpellcasting(a).some(c=>c.maxSpellLevel>0))return false;
 if(key==="elemental-adept"&&!(classSpellcasting(a).length||a.trucchetti?.length||a.incantesimi?.length))return false;
 if(key==="linguist"&&linguistLanguageOptions(a).length<3)return false;
 if(["skill-expert","prodigy"].includes(key)&&!skillExpertChoices(a).newSkill.length)return false;
 if(["war-caster","spell-sniper"].includes(key)&&!classSpellcasting(a).length&&!a.trucchetti?.length&&!a.incantesimi?.length&&!talentList(a).some(t=>t?.trucchetti_talento?.length||t?.incantesimo_talento||t?.rituali_talento?.length))return false;
 return true;
}
export function featCombatChoices(a,catalog,key){
 if(catalog?.edition!=="2014")return [];
 if(key==="fighting-initiate"){
  const known=fightingStyleSelections(a).map(r=>r.style);
  if(!(catalog.weapons||[]).some(w=>w.source?.edition==="2014"&&w.category?.startsWith("guerra_")&&weaponProficient(a,w)))return [];
  return fighterStyleOptions().filter(r=>!known.includes(r.id));
 }
 if(key==="eldritch-adept")return featInvocationOptions(a,catalog).map(r=>({id:r.key,name:r.name}));
 if(key==="martial-adept"){
  const known=battleMasterInfo(a,catalog)?.known??[];
  return availableBattleManeuvers(catalog).filter(r=>!known.includes(r.id));
 }
 return [];
}
export function verifiedAdvanceFeats(a,catalog,targetTotal=a.livello){
 if(catalog?.edition!=="2014")return [];
 return (catalog.feats||[]).filter(f=>f.source?.edition==="2014"&&supportedFeats[featKey(f.name)]&&(!hasAdvanceFeat(a,supportedFeats[featKey(f.name)])||supportedFeats[featKey(f.name)]==="elemental-adept"&&elementalAdeptChoices(a).length>0)&&featEligible(a,supportedFeats[featKey(f.name)])&&(supportedFeats[featKey(f.name)]!=="giant-strike"||giantStrikeEligible(a,catalog))&&(!Object.hasOwn(solamniaDefinitions,supportedFeats[featKey(f.name)])||solamniaEligible(a,supportedFeats[featKey(f.name)],targetTotal)&&!solamniaKnown(a,supportedFeats[featKey(f.name)]))&&(supportedFeats[featKey(f.name)]!=="aberrant-mark"||aberrantEligible(a,[],catalog))&&(supportedFeats[featKey(f.name)]!=="cartomancer"||cartomancerEligible(a,targetTotal))&&(!["strixhaven-initiate","strixhaven-mascot"].includes(supportedFeats[featKey(f.name)])||strixhavenEligible(a,supportedFeats[featKey(f.name)],targetTotal,[],catalog)&&!strixhavenKnown(a,supportedFeats[featKey(f.name)]))&&(!Object.hasOwn(highSorceryDefinitions,supportedFeats[featKey(f.name)])||highSorceryEligible(a,supportedFeats[featKey(f.name)],targetTotal,[],catalog)&&!highSorceryKnown(a,supportedFeats[featKey(f.name)]))&&(!Object.hasOwn(planarDefinitions,supportedFeats[featKey(f.name)])||planarEligible(a,supportedFeats[featKey(f.name)],targetTotal,[],catalog)&&!planarKnown(a,supportedFeats[featKey(f.name)]))&&(supportedFeats[featKey(f.name)]!=="rune-carver"||runeCarverEligible(a,catalog,targetTotal))&&(!Object.hasOwn(giantSuccessors,supportedFeats[featKey(f.name)])||giantSuccessorEligible(a,supportedFeats[featKey(f.name)],targetTotal))&&(!["wood-elf-magic","drow-high-magic","fey-teleportation"].includes(supportedFeats[featKey(f.name)])||racialSpellFeatAvailable(supportedFeats[featKey(f.name)],catalog))&&(!spellTrainingKey(f.name)||spellTrainingClassOptions(catalog,spellTrainingKey(f.name)).length>0)&&(supportedFeats[featKey(f.name)]!=="prodigy"||prodigyToolOptions(a,catalog).length>0&&linguistLanguageOptions(a).length>0)&&(!["fighting-initiate","eldritch-adept","martial-adept"].includes(supportedFeats[featKey(f.name)])||featCombatChoices(a,catalog,supportedFeats[featKey(f.name)]).length>=(supportedFeats[featKey(f.name)]==="martial-adept"?2:1))&&(!mentalFeatKey(f.name)||Boolean(mentalFeatFixed(f.name,catalog))&&(!["fey-touched","shadow-touched"].includes(mentalFeatKey(f.name))||mentalFeatOptions(f.name,catalog).length>0))&&(supportedFeats[featKey(f.name)]!=="weapon-master"||advanceFeatWeapons(f,catalog).length>=4)&&(supportedFeats[featKey(f.name)]!=="skilled"||advanceFeatSkillChoices(a,f,catalog).length>=3));
}
const mod=value=>Math.floor((Number(value)-10)/2);
const numeric=value=>/^[-+]?\d+$/.test(String(value??"").trim())?Number(value):null;
const fmt=n=>n>=0?"+"+n:String(n);
const abilityKey=value=>abilityOptions.find(([k,n])=>[norm(k),norm(n)].includes(norm(value)))?.[0];
export function abilityAdvancePatch(a,base,{name,level,edition="2014",choice,catalog,increaseCurrent=true,sourceRefs=[]}){
 const result={...base},newTotal=gameNumber(base.livello,20);
 if(!newTotal)throw Error("Livello complessivo non valido.");
 const addHP=n=>{
  if(!n)return;
  const hp=gameNumber(result.punti_ferita),current=gameNumber(result.pf_attuali);
  if(hp===null||current===null||hp+n>9999||hp+n<1)throw Error("PF non validi.");
  const effectiveBefore=exhaustionEffectiveHPMax({...a,...result},hp),effectiveAfter=exhaustionEffectiveHPMax({...a,...result},hp+n);
  result.punti_ferita=String(hp+n);if(current>0&&increaseCurrent)result.pf_attuali=String(Math.min(effectiveAfter,current+effectiveAfter-effectiveBefore));
 };
 if(hasAdvanceFeat(a,"tough"))addHP(2);
 if(edition==="2014")addHP(hillDwarfHitPointBonus(a));
 if(edition==="2014")Object.assign(result,preserveExpertiseOrigins(a,sourceRefs));
 if(choice?.expertiseFrom||choice?.expertiseTo){if(edition!=="2014")throw Error("Versatilità Bardica non disponibile.");Object.assign(result,bardExpertisePatch(a,name,level,choice,sourceRefs));if(choice.mode==="feat"&&choice.skillExpertMaestria&&norm(choice.skillExpertMaestria)===norm(choice.expertiseTo))throw Error("La nuova Maestria non può essere assegnata anche dal talento.");}
 if(choice?.sorcererMetaFrom||choice?.sorcererMetaTo){if(edition!=="2014")throw Error("Stregoneria Versatile non disponibile in questo regolamento.");Object.assign(result,sorcererVersatilityPatch(a,name,level,choice,sourceRefs));}
 if(choice?.cantripFrom!==undefined||choice?.cantripTo!==undefined){if(edition!=="2014"&&(choice.cantripFrom!==""||choice.cantripTo!==""))throw Error("Trucchetti Versatili non disponibili in questo regolamento.");Object.assign(result,versatileCantripPatch(a,catalog,name,level,choice,sourceRefs));}
 if(choice?.maneuverFrom||choice?.maneuverTo){if(edition!=="2014")throw Error("Versatilità Marziale non disponibile.");Object.assign(result,battleMartialVersatilityPatch(a,catalog,name,level,choice,sourceRefs));}
 if(choice?.styleFrom||choice?.styleTo){if(edition!=="2014")throw Error("Versatilità Marziale non disponibile.");Object.assign(result,martialVersatilityPatch(a,name,level,choice,sourceRefs));}
 if(choice?.warlockVersatility){if(edition!=="2014"&&choice.warlockVersatility.kind)throw Error("Versatilità Occulta non disponibile in questo regolamento.");Object.assign(result,warlockVersatilityPatch(a,catalog,name,level,choice.warlockVersatility,sourceRefs));}
 // PHB 2014 p.49: only a real class-level 19 → 20 advance receives
 // the capstone. Existing level-20 sheets may already contain the scores.
 if(edition==="2014"&&Number(level)===20&&newTotal===20&&classContext({classe:name,livello:1,regolamento:edition})?.id==="barbarian"&&gameClassContexts(a,sourceRefs).some(c=>c.id==="barbarian"&&c.level===19)){
  const strength=gameNumber(a.for,24),constitution=gameNumber(a.cos,24);
  if(!strength||!constitution)throw Error("Campione Primordiale: completa i punteggi originali di Forza e Costituzione.");
  result.for=String(Math.min(24,strength+4));result.cos=String(Math.min(24,constitution+4));
  addHP((mod(result.cos)-mod(a.cos))*newTotal);
  result.campione_primordiale_gioco={version:1,fromLevel:19,for:strength,cos:constitution};
 }
 if(choice?.featStyleTo){
  if(!abilityAdvanceDue(name,level,edition)||!gameClassContexts(a,sourceRefs).some(c=>c.name===name&&c.edition==="2014"&&c.level+1===Number(level))||choice.styleFrom==="feat-fighting-initiate")throw Error("Rudimenti da Guerriero: una sola sostituzione del talento a un aumento di caratteristica effettivo.");
  const current={...a,...(result.privilegi_classe_gioco?{privilegi_classe_gioco:result.privilegi_classe_gioco}:{}),...(result.talenti?{talenti:result.talenti}:{}),...(result.trucchetti_stile_gioco?{trucchetti_stile_gioco:result.trucchetti_stile_gioco}:{})};
  Object.assign(result,fightingInitiateReplacementPatch(current,choice.featStyleTo,sourceRefs));
 }
 if(!abilityAdvanceDue(name,level,edition))return result;
 if(!choice?.mode)throw Error("Scegli l’aumento di caratteristica o un talento verificato.");
 if(choice.campaignSetting){if(!validCampaignSetting(choice.campaignSetting))throw Error("Ambientazione non valida.");result.ambientazione_regole=choice.campaignSetting;}
 if(choice.metaFrom||choice.metaTo){
  const known=Array.isArray(a.metamagia_talento)?a.metamagia_talento:[],other=Array.isArray(result.metamagia_conosciuta)?result.metamagia_conosciuta:Array.isArray(a.metamagia_conosciuta)?a.metamagia_conosciuta:[];
  if(!hasAdvanceFeat(a,"metamagic-adept")||!known.includes(choice.metaFrom)||!metamagicDefinitions.some(r=>r.id===choice.metaTo)||[...known,...other].includes(choice.metaTo))throw Error("Sostituzione di Metamagia del talento non valida.");
  result.metamagia_talento=known.map(v=>v===choice.metaFrom?choice.metaTo:v);
 }
 if(choice.mode==="feat")return applyVerifiedFeat(a,result,choice,catalog,newTotal,sourceRefs,addHP);
 if(choice.mode!=="scores"||!validAbilities.includes(choice.first)||!validAbilities.includes(choice.second))throw Error("Scegli i due punti di caratteristica.");
 for(const key of [choice.first,choice.second]){
  const old=gameNumber(result[key]??a[key],30);
  if(old===null||old<1||old>=20)throw Error("La caratteristica scelta deve essere compilata e non può superare 20.");
  result[key]=String(old+1);
 }
 const conDiff=result.cos===undefined?0:mod(result.cos)-mod(a.cos);
 addHP(conDiff*newTotal);
 if(result.des!==undefined&&numeric(a.iniziativa)!==null)result.iniziativa=fmt(numeric(a.iniziativa)+mod(result.des)-mod(a.des));
 const key=abilityKey(a.caratteristica_incantatore);
 if(key&&result[key]!==undefined){
  const oldMod=numeric(a.modificatore_incantatore),oldProf=numeric(a.bonus_competenza)??2+Math.floor((Number(a.livello)-1)/4),newProf=numeric(result.bonus_competenza)??oldProf;
  if(oldMod===mod(a[key])){
   const nextMod=mod(result[key]);
   result.modificatore_incantatore=fmt(nextMod);
   if(numeric(a.cd_incantesimi)===8+oldProf+oldMod)result.cd_incantesimi=String(8+newProf+nextMod);
   if(numeric(a.bonus_attacco_incantesimi)===oldProf+oldMod)result.bonus_attacco_incantesimi=fmt(newProf+nextMod);
  }
 }
 return result;
}

function applyVerifiedFeat(a,result,choice,catalog,newTotal,sourceRefs,addHP){
  const item=verifiedAdvanceFeats({...a,...(result.ambientazione_regole?{ambientazione_regole:result.ambientazione_regole}:{})},catalog,newTotal).find(f=>f.id===choice.feat);
  if(!item)throw Error("Talento non disponibile, già conosciuto o non verificato.");
  const key=supportedFeats[featKey(item.name)];
  const eligible=advanceFeatAbilities(item),ability=eligible.length===1?eligible[0]:choice.ability;
  if(eligible.length&&(!eligible.includes(ability)||!gameNumber(a[ability],19)))throw Error("Scegli una caratteristica valida per il talento (massimo 20).");
  result.talenti=[...talentList({...a,...result}),{nome:item.name,reference_id:item.id,automazione:key,...(eligible.length?{caratteristica:ability}:{})}];
  if(key==="poisoner"&&!knownToolKeys(a).some(v=>v.includes("avvelenatore"))){const list=Array.isArray(a.strumenti)?a.strumenti:typeof a.strumenti==="string"?a.strumenti.split(/[,;\n]/).filter(Boolean):[];result.strumenti=[...list.map(v=>typeof v==="string"?v:v?.nome??v?.name).filter(Boolean),"Sostanze da Avvelenatore"].join(", ");}
  if(key==="gunner"){const list=Array.isArray(a.competenze_armi)?a.competenze_armi:typeof a.competenze_armi==="string"?a.competenze_armi.split(/[,;\n]/).filter(Boolean):[];if(!list.some(v=>featKey(typeof v==="string"?v:v?.nome??v?.name)==="armi da fuoco"))result.competenze_armi=[...list,"Armi da fuoco"];}
  if(key==="aberrant-mark")Object.assign(result.talenti[result.talenti.length-1],aberrantSelection(a,catalog,choice,sourceRefs));
  if(key==="strixhaven-initiate")Object.assign(result.talenti[result.talenti.length-1],strixhavenSelection(a,catalog,choice,sourceRefs));
  if(Object.hasOwn(highSorceryDefinitions,key))Object.assign(result.talenti[result.talenti.length-1],highSorcerySelection({...a,...(result.ambientazione_regole?{ambientazione_regole:result.ambientazione_regole}:{})},key,catalog,choice,newTotal,sourceRefs));
  if(key==="planar-scion")Object.assign(result.talenti[result.talenti.length-1],planarScionSelection({...a,...(result.ambientazione_regole?{ambientazione_regole:result.ambientazione_regole}:{})},catalog,choice,sourceRefs));
  if(key==="rune-carver")Object.assign(result.talenti[result.talenti.length-1],runeCarverSelection(a,catalog,choice,newTotal));
  if(key==="giant-strike"){if(!Object.hasOwn(giantStrikeTypes,choice.giantStrike))throw Error("Scegli una sola variante di Colpo dei Giganti.");result.talenti[result.talenti.length-1].colpo_giganti=choice.giantStrike;}
  if(["magic-initiate","ritual-caster","spell-sniper","wood-elf-magic","artificer-initiate"].includes(key))Object.assign(result.talenti[result.talenti.length-1],spellTrainingSelection(key,catalog,choice));
  if(["fighting-initiate","eldritch-adept","martial-adept"].includes(key)){
   const choices=featCombatChoices(choice.warlockVersatility?.kind||choice.maneuverFrom||choice.styleFrom?{...a,...result}:a,catalog,key),picked=choice.combatChoices;
   if(!Array.isArray(picked)||picked.length!==(key==="martial-adept"?2:1)||new Set(picked).size!==picked.length||picked.some(id=>!choices.some(r=>r.id===id)))throw Error("Scegli le opzioni consentite e distinte del talento.");
   const talent=result.talenti[result.talenti.length-1];
   if(key==="fighting-initiate"){if(choice.styleTo===picked[0])throw Error("Non puoi scegliere due volte lo stesso stile di combattimento.");talent.stile=picked[0];}
   if(key==="eldritch-adept"){talent.supplica=picked[0];talent.supplica_livello=newTotal;}
   if(key==="martial-adept")talent.manovre=picked;
  }
  if(key==="skill-expert"){
   const choices=skillExpertChoices(a,choice.skillExpertNew);
   if(!choices.newSkill.includes(choice.skillExpertNew)||!choices.expert.includes(choice.skillExpertMaestria))throw Error("Abilità Impeccabile: scegli una nuova competenza e una maestria in abilità competente, non già raddoppiata.");
   const previous=Array.isArray(a.competenze)?a.competenze:typeof a.competenze==="string"?a.competenze.split(/[,;\n]/).filter(Boolean):[];
   result.competenze=[...previous,choice.skillExpertNew];result.talenti[result.talenti.length-1].competenza=choice.skillExpertNew;result.talenti[result.talenti.length-1].maestria=choice.skillExpertMaestria;
  }
  if(key==="fey-teleportation"){if(!languageNames(a).includes("silvano"))result.linguaggi=[...languageList(a),"Silvano"];result.talenti[result.talenti.length-1].lingua="Silvano";}
  if(key==="squat-nimbleness"){
   const choices=["Atletica","Acrobazia"].filter(v=>!permanentSkillKeys(a).includes(norm(v)));
   if(choices.length&&!choices.includes(choice.racialSkill))throw Error("Scegli Atletica o Acrobazia tra le competenze non possedute.");
   if(choices.length){const prior=Array.isArray(a.competenze)?a.competenze:typeof a.competenze==="string"?a.competenze.split(/[,;\n]/).filter(Boolean):[];result.competenze=[...prior,choice.racialSkill];result.talenti[result.talenti.length-1].competenza=choice.racialSkill;}
   const speed=String(a.velocita??"").match(/^(\d+(?:[.,]\d+)?)\s*(m|metri)?$/i);if(speed)result.velocita=String(Number(speed[1].replace(",","."))+1.5)+(speed[2]?" "+speed[2]:"");
  }
  if(key==="prodigy"){
   const choices=skillExpertChoices(a,choice.skillExpertNew),tools=prodigyToolOptions(a,catalog),language=linguistLanguageOptions(a);
   if(!choices.newSkill.includes(choice.skillExpertNew)||!choices.expert.includes(choice.skillExpertMaestria)||!tools.some(r=>r.id===choice.prodigyTool)||!language.includes(choice.prodigyLanguage))throw Error("Prodigio: nuova competenza, maestria, strumento e lingua verificati.");
   const previous=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).filter(Boolean):[];
   const tool=tools.find(r=>r.id===choice.prodigyTool).name,talent=result.talenti[result.talenti.length-1];result.competenze=[...previous(a.competenze),choice.skillExpertNew];result.strumenti=[...previous(a.strumenti),tool].map(v=>typeof v==="string"?v:v?.nome??v?.name).filter(Boolean).join(", ");result.linguaggi=[...languageList(a),choice.prodigyLanguage];Object.assign(talent,{competenza:choice.skillExpertNew,maestria:choice.skillExpertMaestria,strumento:tool,lingua:choice.prodigyLanguage});
  }
  if(key==="chef"){
   const list=Array.isArray(a.strumenti)?a.strumenti:typeof a.strumenti==="string"?a.strumenti.split(/[,;\n]/).filter(Boolean):[];
   if(!knownToolKeys(a).some(v=>v.includes("cuoco")))result.strumenti=[...list,"Utensili da Cuoco"].join(", ");
  }
  if(["fey-touched","shadow-touched"].includes(key)){
   const spell=mentalFeatOptions(item.name,catalog).find(r=>r.id===choice.featSpell);
   if(!spell)throw Error("Scegli un incantesimo di 1° livello appartenente a una scuola consentita dal talento.");
   result.talenti[result.talenti.length-1].incantesimo_talento={reference_id:spell.id,name:spell.name,school:spell.school};
  }
  if(key==="elemental-adept"){
   if(!elementalAdeptChoices(a).includes(choice.element))throw Error("Scegli un tipo di danno elementale non già scelto.");
   result.talenti[result.talenti.length-1].elemento=choice.element;
  }
  if(key==="linguist"){
   const options=linguistLanguageOptions(a),choices=choice.languages;
   if(!Array.isArray(choices)||choices.length!==3||new Set(choices).size!==3||choices.some(v=>!options.includes(v)))throw Error("Scegli tre lingue distinte non già conosciute.");
   result.linguaggi=[...languageList(a),...choices];result.talenti[result.talenti.length-1].lingue=choices;
  }
  if(key==="weapon-master"){
   const choices=choice.weapons,options=advanceFeatWeapons(item,catalog);
   if(!Array.isArray(choices)||choices.length!==4||new Set(choices).size!==4||choices.some(id=>!options.some(w=>w.id===id)))throw Error("Scegli quattro armi semplici o da guerra distinte dal catalogo verificato.");
   const previous=Array.isArray(a.competenze_armi)?a.competenze_armi:typeof a.competenze_armi==="string"?a.competenze_armi.split(/[,;\n]/).filter(Boolean):[];
   const learned=choices.map(id=>options.find(w=>w.id===id).name),existing=new Set(previous.map(v=>featKey(typeof v==="string"?v:v?.nome||v?.name)));
   result.competenze_armi=[...previous,...learned.filter(name=>!existing.has(featKey(name)))];
   result.talenti[result.talenti.length-1].armi=learned;
  }
  if(key==="skilled"){
   const options=advanceFeatSkillChoices(a,item,catalog),ids=choice.proficiencies;
   if(!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3||ids.some(id=>!options.some(r=>r.id===id)))throw Error("Scegli tre nuove competenze distinte in abilità o strumenti verificati.");
   const chosen=ids.map(id=>options.find(r=>r.id===id)),previous=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
   const newSkills=chosen.filter(r=>r.kind==="skill").map(r=>r.name),newTools=chosen.filter(r=>r.kind==="tool").map(r=>r.name);
   if(newSkills.length)result.competenze=[...previous(a.competenze),...newSkills];
   if(newTools.length)result.strumenti=[...previous(a.strumenti).map(v=>typeof v==="string"?v:v?.nome??v?.name).filter(Boolean),...newTools].join(", ");
   result.talenti[result.talenti.length-1].competenze=chosen.map(r=>r.name);
  }
  if(eligible.length)result[ability]=String(Number(a[ability])+1);
  if(key==="observant"){const previous=numeric(a.percezione_passiva);if(previous!==null)result.percezione_passiva=String(previous+5+(ability==="sag"?mod(result.sag)-mod(a.sag):0));}
  if(eligible.length){const conDiff=result.cos===undefined?0:mod(result.cos)-mod(a.cos);addHP(conDiff*newTotal);if(result.des!==undefined&&numeric(a.iniziativa)!==null)result.iniziativa=fmt(numeric(a.iniziativa)+mod(result.des)-mod(a.des));
   const castKey=abilityKey(a.caratteristica_incantatore),oldMod=numeric(a.modificatore_incantatore),oldProf=numeric(a.bonus_competenza)??2+Math.floor((Number(a.livello)-1)/4),newProf=numeric(result.bonus_competenza)??oldProf;
   if(castKey===ability&&oldMod===mod(a[ability])){const m=mod(result[ability]);result.modificatore_incantatore=fmt(m);if(numeric(a.cd_incantesimi)===8+oldProf+oldMod)result.cd_incantesimi=String(8+newProf+m);if(numeric(a.bonus_attacco_incantesimi)===oldProf+oldMod)result.bonus_attacco_incantesimi=fmt(newProf+m);}
  }
  if(key==="tough")addHP(2*newTotal);
  if(["light-armor","medium-armor","heavy-armor"].includes(key)){const list=Array.isArray(a.competenze_armature)?a.competenze_armature:typeof a.competenze_armature==="string"?a.competenze_armature.split(/[,;\n]/):[];const learned=key==="light-armor"?["Armature leggere"]:key==="medium-armor"?["Armature medie","Scudi"]:["Armature pesanti"];result.competenze_armature=[...new Set([...list,...learned])];}
  if(key==="mobile"){const speed=String(a.velocita??"").match(/^(\d+(?:[.,]\d+)?)\s*(m|metri)?$/i);if(speed)result.velocita=String(Number(speed[1].replace(",","."))+3)+(speed[2]?" "+speed[2]:"");}
  if(key==="alert"){const old=numeric(a.iniziativa);if(old!==null)result.iniziativa=fmt(old+5);else if(!String(a.iniziativa??"").trim()&&gameNumber(a.des,30)!==null)result.iniziativa=fmt(mod(a.des)+5);}
  return result;
}

// Planescape p.7 and Dragonlance p.31: source campaign bonuses at total
// levels, not class ASIs. Existing records can acknowledge prior acquisition
// without applying ability changes or additional HP twice. No source guessing.
const noBonusBackgrounds=new Set(['accolito','acolyte','ciarlatano','charlatan','criminale','criminal','intrattenitore','entertainer','eroe popolare','folk hero','artigiano di gilda','guild artisan','eremita','hermit','nobile','noble','forestiero','outlander','sapiente','saggio','sage','marinaio','sailor','soldato','soldier','monello','urchin']);
const campaignFirst=['skilled','tough'];
const dragonFourth=[...campaignFirst,'alert','solamnia-crown','solamnia-rose','solamnia-sword','high-sorcery-black','high-sorcery-red','high-sorcery-white','divinely-favored'];
function campaignBonusMarkers(a){const rows=a.talenti_bonus_campagna??[];if(!Array.isArray(rows)||rows.length>2||rows.some(r=>![1,4].includes(r.level)||!['dragonlance','planescape'].includes(r.setting)||typeof r.key!=='string'||typeof r.reference_id!=='string')||new Set(rows.map(r=>r.level)).size!==rows.length)throw Error('Registro dei talenti bonus di campagna non valido.');return rows;}
export function campaignBonusMilestones(a,refs=[]){
 const setting=campaignFeatSetting(a),total=Number(a.livello);if(gameRuleset(a,refs)!=='2014'||!['dragonlance','planescape'].includes(setting)||!Number.isInteger(total)||total<1||total>20)return [];
 const rows=campaignBonusMarkers(a),background=featKey(typeof a.background==='object'?a.background?.nome??a.background?.name:a.background);
 return [...(noBonusBackgrounds.has(background)&&!rows.some(r=>r.level===1)?[{level:1,setting,keys:campaignFirst}]:[]),...(setting==='dragonlance'&&total>=4&&!rows.some(r=>r.level===4)?[{level:4,setting,keys:dragonFourth}]:[])];
}
export function campaignBonusOptions(a,catalog,level,refs=[]){
 const milestone=campaignBonusMilestones(a,refs).find(r=>r.level===Number(level));if(!milestone||catalog?.edition!=='2014')return [];
 const available=new Set(verifiedAdvanceFeats(a,catalog,Number(a.livello)).map(r=>r.id)),marked=campaignBonusMarkers(a);
 return (catalog.feats??[]).filter(r=>r.source?.edition==='2014'&&milestone.keys.includes(advanceFeatKey(r.name))&&!marked.some(m=>m.key===advanceFeatKey(r.name))&&(available.has(r.id)||hasAdvanceFeat(a,advanceFeatKey(r.name)))).map(r=>({...r,existing:hasAdvanceFeat(a,advanceFeatKey(r.name))}));
}
export function campaignBonusFeatPatch(a,catalog,level,choice,refs=[]){
 const milestone=campaignBonusMilestones(a,refs).find(r=>r.level===Number(level)),item=campaignBonusOptions(a,catalog,level,refs).find(r=>r.id===choice?.feat);
 if(!milestone||!item)throw Error('Talento bonus non disponibile per questa ambientazione, livello o scheda.');
 const key=advanceFeatKey(item.name),rows=campaignBonusMarkers(a),marker={level:milestone.level,setting:milestone.setting,key,reference_id:item.id};
 if(item.existing){if(choice.existing!==true)throw Error('Questo talento è già presente: registra la scelta originale senza applicarlo di nuovo.');return {talenti_bonus_campagna:[...rows,marker]};}
 if(choice.existing===true)throw Error('Il talento non risulta già acquisito.');
 const total=Number(a.livello),result={livello:a.livello,punti_ferita:a.punti_ferita,pf_attuali:a.pf_attuali??a.punti_ferita,...(a.bonus_competenza===undefined?{}:{bonus_competenza:a.bonus_competenza})};
 const addHP=n=>{if(!n)return;const hp=gameNumber(result.punti_ferita),current=gameNumber(result.pf_attuali);if(hp===null||current===null||hp+n>9999||hp+n<1)throw Error('PF non validi.');const before=exhaustionEffectiveHPMax({...a,...result},hp),after=exhaustionEffectiveHPMax({...a,...result},hp+n);result.punti_ferita=String(hp+n);if(current>0)result.pf_attuali=String(Math.min(after,current+after-before));};
 const patch=applyVerifiedFeat(a,result,{...choice,mode:'feat'},catalog,total,refs,addHP);
 return {...patch,talenti_bonus_campagna:[...rows,marker]};
}
