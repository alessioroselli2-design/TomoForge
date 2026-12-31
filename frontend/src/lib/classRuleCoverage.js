import {isZealotContext} from "./zealotRules";
import {fightingStyleGrants} from "./fightingStyles";
import {advanceFeatKey} from "./abilityAdvance";
import {gameClassContexts,classFeatures} from "./classFeatures";
import {passiveClassRules} from "./advancedClassRules";
import {channelOptions} from "./domainChannelRules";
import {normalizeRuleName as norm} from "./transformationState";
import {catalogClass,canonicalClassName} from "./classPlayCatalog";
const clean=v=>norm(v).replace(/[’']/g," ");
export function classRuleCoverage(attrs,catalog,refs=[]){
 const contexts=gameClassContexts(attrs,refs),features=classFeatures(attrs,refs),passives=passiveClassRules(attrs,refs),channel=channelOptions(attrs,catalog,refs);
 return contexts.map(c=>{
  const main=catalogClass(catalog,c);
  const sub=(catalog?.subclasses||[]).find(r=>r.source?.edition===c.edition&&canonicalClassName(r.parent)===canonicalClassName(c.name)&&norm(r.name)===c.sub);
  const progression=[...(main?.progression||[]).map(r=>({...r,origin:c.name})),...(sub?.progression||[]).map(r=>({...r,origin:sub.name}))].filter(r=>r.level<=c.level).flatMap(r=>r.label.split(/\s*;\s*/).filter(Boolean).map(label=>({...r,label})));
  const inventory=(catalog?.featureInventory||[]).filter(r=>canonicalClassName(r.parent)===canonicalClassName(c.name)&&(!r.subclass||clean(r.subclass)===clean(c.sub))&&(!r.level||r.level<=c.level)).map(r=>({...r,origin:r.subclass||r.parent,label:r.name,fromInventory:true}));
  const merged=new Map();
  for(const r of [...progression,...inventory]){const k=clean(r.label);const old=merged.get(k);if(!old||r.source)merged.set(k,r);}
  const entries=[...merged.values()].sort((a,b)=>(a.level??99)-(b.level??99)||a.label.localeCompare(b.label,"it")).map(r=>{const label=r.label;
   const n=clean(label);
   const matched=features.find(f=>f.classId===c.id&&[f.label,...(f.aliases||[])].some(a=>clean(a)===n));
   const wizardLinked=c.id==="wizard"&&c.edition==="2014"&&(["magia della guerra","war magic"].includes(c.sub)&&(c.level>=2&&["deviazione arcana","arcane deflection","ingegno tattico","tactical wit"].includes(n)||c.level>=10&&["magia durevole","durable magic"].includes(n)||c.level>=14&&["sudario di deviazione","deflecting shroud"].includes(n))||(c.level>=18&&["maestria negli incantesimi","spell mastery"].includes(n))||(c.level===20&&["incantesimi distintivi","signature spells"].includes(n)));
   const bardLinked=c.id==="bard"&&c.edition==="2014"&&(([ "collegio della sapienza","college of lore"].includes(c.sub)&&(c.level>=3&&["parole taglienti","cutting words"].includes(n)||c.level>=14&&["abilita impareggiabile","peerless skill"].includes(n)))||n==="segreti magici"&&c.level>=10||n==="segreti magici aggiuntivi"&&c.sub==="collegio della sapienza"&&c.level>=6);
   const styleLinked=c.edition==="2014"&&fightingStyleGrants(attrs,refs).some(g=>g.id.startsWith(c.id+"-"))&&["stile di combattimento","stile di combattimento aggiuntivo","stile di combattimento (collegio delle spade)"].includes(n);
   const pactPartial=c.id==="warlock"&&c.edition==="2014"&&["i doni del patto","dono del patto","patto della catena","patto della lama","patto del tomo","patto del talismano","suppliche occulte","libro degli antichi segreti","lama assetata","arma del patto migliorata"].includes(n);
   const reviewedEvent=c.edition==="2014"&&((c.id==="bard"&&c.level>=20&&n==="ispirazione superiore")||(c.id==="monk"&&c.level>=20&&n==="perfezione interiore")||(c.id==="sorcerer"&&c.level>=20&&n==="ripristino stregonesco")||(c.id==="rogue"&&c.level>=15&&n==="mente sfuggente")||(c.id==="fighter"&&c.sub==="campione"&&["critico migliorato","critico superiore","atleta straordinario","sopravvissuto"].some(k=>n===k||n.startsWith(k+":")))||(c.id==="fighter"&&c.sub==="maestro di battaglia"&&["studente di guerra","conosci il tuo nemico","implacabile","superiorita in combattimento migliorata","imboscata","presenza imponente","preparazione","lancio rapido"].some(k=>n===k||n.startsWith(k+":")))||(c.id==="fighter"&&c.sub==="samurai"&&["spirito instancabile","cortigiano elegante","colpo rapido"].some(k=>n===k||n.startsWith(k+":"))));
   const rogueSwash=c.id==="rogue"&&c.edition==="2014"&&["spadaccino","swashbuckler"].includes(c.sub);
   const swashLinked=rogueSwash&&(c.level>=3&&["audacia del fanfarone","rakish audacity"].includes(n)||c.level>=13&&["manovra elegante","elegant maneuver"].includes(n));
   const swashPartial=rogueSwash&&["gioco di gambe","fancy footwork","spavalderia","panache"].includes(n);
   const zealotLinked=isZealotContext(c)&&(c.level>=6&&["concentrazione fanatica","focus fanatico","fanatical focus"].includes(n)||c.level>=3&&["furia divina","divine fury"].includes(n));
   const zealotPartial=isZealotContext(c)&&(c.level>=14&&["ira imperitura","ira oltre la morte","ira al di la della morte","ira oltre morte","rage beyond death"].includes(n)||c.level>=10&&["presenza zelante","zealous presence"].includes(n));
   const assassinTraining=c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["assassino","assassin"].includes(c.sub)&&["competenze bonus (assassino)","bonus proficiencies"].includes(n);
   const linked=assassinTraining||zealotLinked||swashLinked||reviewedEvent||styleLinked||bardLinked||wizardLinked||matched&&!["inspiration","power-surge","zealous-presence","undying-sentinel","mastery-of-death","strength-of-grave","master-duelist"].includes(matched.id)&&!matched.partial&&!["choice","oath-channel","items","martial","check-event","battle-event"].includes(matched.mode)||channel.some(f=>f.classId===c.id&&f.aliases.some(a=>n.endsWith(clean(a)))&&f.mode!=="external")||n.includes("aumento di caratteristica")||n.includes("aumento dei punteggi di caratteristica");
   const spellTable=(catalog?.spellAccess||[]).some(a=>a.id===r.id&&a.source?.edition===c.edition&&a.classLevel<=c.level);
   const battlePartial=c.id==="fighter"&&c.sub==="maestro di battaglia"&&(n.includes("superiorit")&&n.includes("in combattimento")||["scambio","colpo afferrante"].includes(n));
   const rangerPartial=c.id==="ranger"&&c.edition==="2014"&&["nemico prescelto","nemico favorito","favored enemy","esploratore nato","esploratore naturale","natural explorer","andatura sul territorio","land s stride"].some(k=>n===k||n.startsWith(k+":"));
   const moonPartial=c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo della luna"&&["forme del circolo","forma selvatica da combattimento","forma selvatica elementale","colpo primordiale"].some(k=>n===k||n.startsWith(k+":"));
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
   const clericSharedPartial=c.id==="cleric"&&c.edition==="2014"&&["colpo divino","incantesimi potenti","lampo di interdizione","lampo di interdizione migliorato","bagliore protettivo migliorato","trucchetto bonus (dominio della luce)","ira della tempesta","sentinella della soglia della morte","sentinella alla porta della morte","cerchio di mortalita","mitigare elementi","legame incoraggiante","balsamo della pace","legame protettivo","legame espansivo","strumento di pace","benedizioni della conoscenza","accolito della natura","mietitore","mietitore migliorato","tocco della morte","distruzione inevitabile","voce dell autorita","pretesa dell ordine","incarnazione della legge","ira dell ordine","benedizione dell ingannatore","invocare duplicato","duplicato migliorato","manto di ombre","lettura del pensiero","visioni del passato","conoscenze secolari","occhi della notte","benedizione vigile","santuario del crepuscolo","passi nella notte","sudario crepuscolare","anima della forgia","benedizione della forgia","santo della forgia e del fuoco","avatar della battaglia","colpo guidato","benedizione del dio della guerra","sentinella alle porte della morte","occhi della tomba","circolo della mortalita","discepolo della vita","guaritore benedetto","guarigione suprema"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" ("));
   const soulknifePartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="lama spirituale"&&["lame psichiche","potere psionico","lame dell anima","velo psichico","squarciare la mente"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" ("));
   const phantomPartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="fantasma"&&["lamenti dalla tomba","sussurri dei morti","pegni dei defunti","cammino fantasma","compagno della morte"].some(label=>n===label||n.startsWith(label+":"));
   const tricksterPartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="mistificatore arcano"&&["gioco di prestigio della mano magica","mano magica leggiera","imboscata magica","ingannatore versatile","ladro di incantesimi","incantesimi del mistificatore arcano","incantesimi del mago con progressione"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" "));
   const thiefPartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="furfante"&&["lavoro al secondo piano","mani veloci","furtivita suprema","usare oggetti magici","riflessi da furfante"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+" e "));
   const mastermindPartial=c.id==="rogue"&&c.edition==="2014"&&["pianificatore","maestro degli intrighi"].includes(c.sub)&&["maestro di intrighi","maestro di tattiche","manipolatore intuitivo","fuorviare","anima ingannevole"].some(label=>n===label||n.startsWith(label+":"));
   const inquisitivePartial=c.id==="rogue"&&c.edition==="2014"&&c.sub==="indagatore"&&["orecchio per l inganno","occhio per i dettagli","combattimento intuitivo","occhio di lince","occhio infallibile","individuare il punto debole"].some(label=>n===label||n.startsWith(label+":")||n.startsWith(label+","));
   const redemptionPartial=c.id==="paladin"&&c.edition==="2014"&&c.sub==="giuramento di redenzione"&&(oathChannel||oathLabels("aura del guardiano","spirito protettivo","emissario di redenzione","emissario di pace","risposta ai violenti","rimproverare i violenti")||n.startsWith("l aura del guardiano estende"));
   const conquestPartial=c.id==="paladin"&&c.edition==="2014"&&c.sub==="giuramento di conquista"&&(oathChannel||oathLabels("presenza conquistatrice","colpo guidato","aura di conquista","intimorire sprezzante","conquistatore invincibile")||n.startsWith("l aura di conquista estende"));
   const oathPartial=c.id==="paladin"&&c.edition==="2014"&&["giuramento di vendetta","giuramento di dedizione","giuramento degli antichi"].includes(c.sub)&&(oathChannel||oathLabels("voto di inimicizia","giuramento di inimicizia","abiurare nemico","vendicatore implacabile","anima di vendetta","anima vendicativa","angelo vendicatore","arma consacrata","scacciare i sacrileghi","aura di devozione","purezza di spirito","nube sacra","collera della natura","scacciare gli infedeli","aura di interdizione","campione degli antichi"));
   const berserkerPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="cammino del berserker"&&["frenesia","ira incontenibile","presenza intimidatoria","ritorsione"].includes(n);
   const beastPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="cammino della bestia"&&["forma della bestia","anima bestiale","furia contagiosa","richiamo della caccia"].includes(n);
   const stormPartial=c.id==="barbarian"&&c.edition==="2014"&&["cammino dell'araldo della tempesta","cammino dell’araldo della tempesta"].includes(c.sub)&&["aura tempestosa","anima tempestosa","tempesta protettrice","tempesta furibonda"].includes(n);
   const ancestralPartial=c.id==="barbarian"&&c.edition==="2014"&&c.sub==="cammino del guardiano ancestrale"&&["protettori ancestrali","spiriti protettori","consultare gli spiriti","antenati vendicativi"].includes(n);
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
   const hunterPartial=c.id==="ranger"&&c.edition==="2014"&&c.sub==="cacciatore"&&["preda del cacciatore","tattiche difensive","attacco multiplo","difesa superiore"].some(k=>n===k||n.startsWith(k+":"));
   const scoutPartial=c.id==="rogue"&&c.edition==="2014"&&["esploratore (ladro)","esploratore","scout"].includes(c.sub)&&["schermagliatore","survivalista","mobilita superiore","maestro di imboscate","colpo improvviso"].includes(n);
   const slayerPartial=c.id==="ranger"&&c.edition==="2014"&&c.sub==="uccisore di mostri"&&["percezione del cacciatore","preda dell uccisore","difesa soprannaturale","difesa sovrannaturale","nemesi degli incantatori","contrattacco dell uccisore"].includes(n);
   const horizonPartial=c.id==="ranger"&&c.edition==="2014"&&clean(c.sub)==="viandante dell orizzonte"&&["combattente planare","individuazione dei portali","passo etereo","colpo distante","difesa spettrale"].includes(n);
   const gloomPartial=c.id==="ranger"&&c.edition==="2014"&&c.sub==="cacciatore delle tenebre"&&["imboscata terrificante","vista dell ombra","mente di ferro","raffica del cacciatore","schivata dell ombra"].includes(n);
   const celestialPartial=c.id==="warlock"&&c.edition==="2014"&&c.sub==="il celestiale"&&["anima radiosa","resilienza celestiale","vendetta incandescente"].includes(n);
   const ancientPartial=c.id==="warlock"&&c.edition==="2014"&&c.sub==="il grande antico"&&["mente risvegliata","interdizione entropica","scudo del pensiero","creare servitore"].includes(n);
   const fiendPartial=c.id==="warlock"&&c.edition==="2014"&&["l'immondo","l’immondo"].includes(c.sub)&&["benedizione dell oscuro","resilienza immonda","scagliare all inferno"].includes(n);
   const hexPartial=c.id==="warlock"&&c.edition==="2014"&&c.sub==="lama del sortilegio"&&["combattente del sortilegio","maledizione della lama del sortilegio","armatura dei sortilegi","maestro dei sortilegi","spettro maledetto"].includes(n);
   const bladePartial=c.id==="wizard"&&c.edition==="2014"&&c.sub==="canto della lama"&&["melodia della lama","addestramento nella guerra e nel canto","attacco extra","attacco extra (canto della lama)","canzone di difesa","canzone di vittoria"].some(k=>n===k||n.startsWith(k+":"));
   const transmuterPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di trasmutazione","school of transmutation","transmutation"].includes(c.sub)&&["alchimia minore","minor alchemy","pietra del trasmutatore","transmuter s stone","maestro trasmutatore","master transmuter","mutarforma","shapechanger"].includes(n);
   const illusionPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di illusione","school of illusion","illusion"].includes(c.sub)&&["illusione minore migliorata","improved minor illusion","illusioni duttili","malleable illusions","sosia illusorio","illusory self","realta illusoria","illusory reality"].includes(n);
   const conjurationPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di evocazione","school of conjuration","conjuration"].includes(c.sub)&&["evocazione minore","minor conjuration","trasposizione benevola","benign transposition","evocazione focalizzata","focused conjuration","evocazioni perduranti","durable summons"].includes(n);
   const enchantmentPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di ammaliamento","school of enchantment","enchantment"].includes(c.sub)&&["sguardo ipnotico","hypnotic gaze","fascino istintivo","instinctive charm","ammaliamento condiviso","split enchantment","alterare ricordi","alter memories"].includes(n);
   const necromancyPartial=c.id==="wizard"&&c.edition==="2014"&&["scuola di necromanzia","necromancy","school of necromancy"].includes(c.sub)&&["raccolto macabro","grim harvest","assuefatto alla non morte","inured to undeath","comandare non morti","command undead","servitori non morti","undead thralls"].includes(n);
   const bardBasePartial=c.id==="bard"&&c.edition==="2014"&&["incantesimi","incantesimi del bardo aggiuntivi","ispirazione bardica d6","ispirazione d8","ispirazione d10","ispirazione d12","canto di riposo","maestria","fonte di ispirazione","factotum","collegi bardici","collegio bardico","privilegio collegio"].includes(n);
   const deliberatePartial=clericSharedPartial||soulknifePartial||phantomPartial||tricksterPartial||thiefPartial||mastermindPartial||inquisitivePartial||redemptionPartial||conquestPartial||oathPartial||berserkerPartial||beastPartial||stormPartial||ancestralPartial||archfeyPartial||creationPartial||glamourPartial||eloquencePartial||sunPartial||drunkPartial||shadowMonkPartial||kenseiPartial||handPartial||whispersPartial||valorPartial||swordsPartial||hunterPartial||scoutPartial||slayerPartial||horizonPartial||landPartial||dreamsPartial||shepherdPartial||gloomPartial||celestialPartial||ancientPartial||fiendPartial||hexPartial||bladePartial||bardBasePartial;
   const partial=clericSharedPartial||soulknifePartial||phantomPartial||tricksterPartial||thiefPartial||mastermindPartial||inquisitivePartial||redemptionPartial||conquestPartial||oathPartial||berserkerPartial||beastPartial||stormPartial||ancestralPartial||archfeyPartial||creationPartial||glamourPartial||eloquencePartial||sunPartial||drunkPartial||shadowMonkPartial||kenseiPartial||handPartial||whispersPartial||valorPartial||swordsPartial||hunterPartial||scoutPartial||slayerPartial||horizonPartial||landPartial||dreamsPartial||shepherdPartial||gloomPartial||celestialPartial||ancientPartial||fiendPartial||hexPartial||bladePartial||transmuterPartial||illusionPartial||conjurationPartial||enchantmentPartial||necromancyPartial||evocationPartial||divinationPartial||interventionPartial||assassinPartial||abjurationPartial||beastSpellPartial||moonPartial||zealotPartial||swashPartial||rangerPartial||battlePartial||pactPartial||spellTable||Boolean(matched)||n==="metamagia"||channel.some(f=>f.classId===c.id&&f.aliases.some(a=>n.endsWith(clean(a))));
   const displayed=passives.some(f=>f.id===c.id&&clean(f.name)===n);
   return {...r,label,status:r.fromInventory&&!r.source?"source-pending":deliberatePartial?"partial":linked?"linked":partial?"partial":displayed?"displayed":"pending"};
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
const reviewedFeatAutomation=Object.freeze({"savage-attacker":"linked","weapon-master":"linked","skilled":"linked","mage-slayer":"linked","tough":"linked","healer":"partial","linguist":"partial","elemental-adept":"partial"});
export function auditRuleCoverage2014(catalog){
 if(catalog?.edition!=="2014")throw Error("Catalogo 2014 non disponibile.");
 const subjects=[],uncatalogued=[],identity=new Set();
 const classes=(catalog.classes||[]).filter(r=>r.source?.edition==="2014");
 for(const c of classes){
  const variants=[null,...(catalog.subclasses||[]).filter(r=>r.source?.edition==="2014"&&canonicalClassName(r.parent)===canonicalClassName(c.name))];
  for(const sub of variants){
   const attrs={classe:c.name,livello:20,sottoclasse:sub?.name??"",regolamento:"2014",for:16,des:16,cos:16,int:16,sag:16,car:16,punti_ferita:100,pf_attuali:100};
   const row=classRuleCoverage(attrs,catalog)[0];
   if(!row||!row.available||!row.subAvailable){uncatalogued.push({class:c.name,subclass:sub?.name??""});continue;}
   const issues=row.entries.filter(r=>r.status!=="linked").map(r=>({name:r.label,level:r.level??null,origin:r.origin,status:r.status,id:r.id??null}));
   for(const issue of issues)identity.add(clean(issue.origin)+":"+clean(issue.name)+":"+(issue.level??""));
   subjects.push({class:c.name,subclass:sub?.name??"",entries:row.entries.length,issues});
  }
 }
 const feats=(catalog.featInventory||[]).filter(r=>r.source?.edition==="2014").map(r=>({name:r.name,id:r.id,status:reviewedFeatAutomation[advanceFeatKey(r.name)]??(advanceFeatKey(r.name)?"partial":"pending")}));
 const unmatched=(catalog.featureInventory||[]).filter(r=>r.source?.edition==="2014"&&(!classes.some(c=>canonicalClassName(c.name)===canonicalClassName(r.parent))||r.subclass&&!(catalog.subclasses||[]).some(s=>canonicalClassName(s.parent)===canonicalClassName(r.parent)&&clean(s.name)===clean(r.subclass)))).map(r=>({name:r.name,id:r.id,parent:r.parent,subclass:r.subclass}));
 const sourceUnresolved=[...(catalog.featureInventory||[]),...(catalog.featInventory||[])].filter(r=>!r.source).map(r=>({name:r.name,id:r.id,parent:r.parent,subclass:r.subclass}));
 const missing=subjects.filter(s=>s.entries===0).map(s=>({class:s.class,subclass:s.subclass}));
 const complete=classes.length===13&&subjects.length>=13&&uncatalogued.length===0&&missing.length===0&&identity.size===0&&unmatched.length===0&&sourceUnresolved.length===0&&feats.length>0&&feats.every(f=>f.status==="linked");
 return {complete,classes:classes.length,subjects:subjects.length,distinctUnresolvedClassRules:identity.size,uncatalogued,missing,unmatched,sourceUnresolved,profiles:subjects,feats};
}
