import {gameVitals} from "./characterPlay";
import {clearVigorIfHigher} from "./vigorTempHp";
import {paladinConscious} from "./paladinAura";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {planarResistance} from "./planarFeats";
import {giantSuccessorResistance} from "./giantSuccessorRules";
import {dragonbornResistance} from "./dragonbornBreath";
import {emptyBodyActive} from "./emptyBodyMonk";
import {crownChampionActive,oathbreakerResistance} from "./crownOathbreaker";
import {legacyBladesinger,scagBladesingerRace} from "./subclassEligibility";
import {lunarResistances} from "./lunarSorcery";
import {dragonResistance} from "./ascendantDragonMonk";
import {totemBearResistance} from "./totemBarbarian";
import {drakeResistance} from "./rangerCompanions";
import {fungalBody} from "./sporeDruid";
import {wildSurgeActive} from "./wildSorcery";
import {psychicDefense} from "./tashaSorcery";
import {umbralActive} from "./shadowSorcery";
import {draconicResistance} from "./sorcererOrigins";
import {undeadPatron,dreadActive,projectionActive} from "./undeadPatrons";
import {genieResistance} from "./geniePatron";
import {psiWarrior} from "./psiWarrior";
import {runeHillResistance,runeCarried} from "./runeKnight";
import {racialTalent} from "./racialTalentRules";
import {stormSoul} from "./stormBarbarian";
import {stoneResistance} from "./transmuterRules";
import {isZealotContext} from "./zealotRules";
// Explicit 2014 rules, checked against the imported player manuals. Class
// level (not total level), roll values, and action/resource costs are distinct.
import {normalizeRuleName as norm,readStarryState} from "./transformationState";
const ability=(a,k)=>/^\d+$/.test(String(a[k]??""))&&Number(a[k])>=1&&Number(a[k])<=30?Math.floor((Number(a[k])-10)/2):null;
const minimumMod=(a,k)=>ability(a,k)===null?null:Math.max(1,ability(a,k));
const named=(c,...names)=>names.some(s=>norm(s)===c.sub);
const row=(id,label,level,total,recovery,details,extra={})=>({id,label,level,total,recovery,details,mode:"extension",...extra});
const atWill=(id,label,level,details,extra)=>({id,label,level,details,mode:"extension",...extra});
const stillnessNames=new Set(["affascinato","affascinata","charmed","spaventato","spaventata","frightened"]);
export const stillnessConditions=a=>(Array.isArray(a.effetti_attivi)?a.effetti_attivi:[]).filter(r=>r.kind==="condition"&&stillnessNames.has(norm(r.name)));
export function extendedClassFeatures(a,c){
 if(c.edition!=="2014")return [];
 const l=c.level,ch=minimumMod(a,"car"),wi=minimumMod(a,"sag"),out=[];
 if(c.id==="artificer"&&named(c,"Alchimista","Alchemist"))out.push(row("alchemist-lesser","Reagenti Ristorativi · Ristorare Inferiore",9,minimumMod(a,"int"),"lungo","Ristorare Inferiore senza slot utilizzando strumenti da alchimista.",{mode:"spell-event"}),row("alchemist-greater","Padronanza Chimica · Ristorare Superiore",15,1,"lungo","Ristorare Superiore senza slot né componenti materiali, con gli strumenti.",{mode:"spell-event"}),row("alchemist-heal","Padronanza Chimica · Guarigione",15,1,"lungo","Guarigione senza slot, con gli strumenti.",{mode:"spell-event"}));
 if(c.id==="barbarian"&&named(c,"Cammino della Bestia","Path of the Beast"))out.push(row("infectious-fury","Furia Contagiosa",10,2+Math.floor((Number(a.livello)-1)/4),"lungo","Colpo di arma naturale in Ira: TS Saggezza, reazione di attacco o 2d12 psichici.",{mode:"attack-event"}),row("call-hunt","Richiamo della Caccia",14,2+Math.floor((Number(a.livello)-1)/4),"lungo","Quando entri in Ira, creature consenzienti entro 9 m; PF temporanei e d6 extra.",{mode:"attack-event"}));
 if(c.id==="barbarian"&&named(c,"Cammino del Guardiano Ancestrale","Path of the Ancestral Guardian"))out.push(row("consult-spirits","Consultare gli Spiriti",10,1,"breve","Presagio o Chiaroveggenza senza slot né componenti materiali.",{mode:"spell-event"}));
 if(isZealotContext(c))out.push(atWill("fanatical-focus","Concentrazione Fanatica",6,"Una volta per ira, ripeti un tiro salvezza fallito e usa il nuovo risultato.",{mode:"check-event",aliases:["Fanatical Focus","Focus Fanatico"]}),row("zealous-presence","Presenza Zelante",10,1,"lungo","Fino a dieci altre creature che ti sentono entro 18 m hanno vantaggio agli attacchi e ai tiri salvezza fino all’inizio del tuo prossimo turno.",{mode:"attack-event",action:"bonus",aliases:["Zealous Presence"]}));
 if(c.id==="rogue"&&named(c,"Lama Spirituale","Soulknife"))out.push(row("psionic-energy","Dadi di Energia Psionica",3,2*(2+Math.floor((Number(a.livello)-1)/4)),"lungo","Riserva condivisa dei poteri psionici.",{mode:"attack-event"}),row("psi-recovery","Recupero Psionico",3,1,"breve","Azione bonus: recuperi un dado psionico speso.",{mode:"attack-event"}),row("psychic-whispers-free","Sussurri Psichici",3,1,"lungo","Primo utilizzo senza spesa; ulteriori utilizzi un dado psionico.",{mode:"attack-event"}),row("psychic-veil-free","Velo Psichico",13,1,"lungo","Prima attivazione senza spesa; ulteriori utilizzi un dado psionico.",{mode:"attack-event"}),row("rend-mind-free","Squarciare la Mente",17,1,"lungo","Primo utilizzo senza spesa; ulteriori utilizzi tre dadi psionici.",{mode:"attack-event"}));
 if(c.id==="rogue"&&named(c,"Fantasma","Phantom"))out.push(row("wails-grave","Lamenti dalla Tomba",3,2+Math.floor((Number(a.livello)-1)/4),"lungo","Dopo Attacco Furtivo nel tuo turno, danni necrotici a una seconda creatura visibile entro 9 m.",{mode:"attack-event"}),row("ghost-walk","Cammino Fantasma",13,1,"lungo","Azione bonus: forma spettrale per 10 minuti; volo, attraversamento e svantaggio agli attacchi contro di te.",{mode:"attack-event"}));
 if(c.id==="rogue"&&named(c,"Mistificatore Arcano","Arcane Trickster"))out.push(row("spell-thief","Ladro di Incantesimi",17,1,"lungo","Reazione a incantesimo che ti bersaglia: TS dell’incantatore, neghi l’effetto e acquisisci temporaneamente la conoscenza compatibile.",{mode:"attack-event"}));
 if(c.id==="rogue"&&named(c,"Indagatore","Inquisitive"))out.push(row("unerring-eye","Occhio Infallibile",13,wi,"lungo","Azione: percepisci la presenza di inganni magici entro 9 m, senza rivelarne la vera natura.",{mode:"attack-event"}));
 if(c.id==="paladin"&&named(c,"Giuramento di Conquista","Oath of Conquest"))out.push(row("invincible-conqueror","Conquistatore Invincibile",20,1,"lungo","Azione: per un minuto resistenza a tutti i danni, attacco extra e critico 19–20.",{mode:"attack-event"}));
 if(c.id==="paladin"&&named(c,"Giuramento di Vendetta","Oath of Vengeance"))out.push(row("avenging-angel","Angelo Vendicatore",20,1,"lungo","Azione: volo 18 m, aura di paura 9 m per un’ora.",{mode:"attack-event"}));
 if(c.id==="paladin"&&named(c,"Giuramento di Dedizione","Giuramento di Devozione","Oath of Devotion"))out.push(row("holy-nimbus","Nube Sacra",20,1,"lungo","Azione: luce intensa 9 m, 10 danni radiosi ai nemici all’inizio del turno.",{mode:"attack-event"}));
 if(c.id==="paladin"&&named(c,"Giuramento degli Antichi","Oath of the Ancients"))out.push(row("elder-champion","Campione degli Antichi",20,1,"lungo","Azione: per un minuto rigeneri 10 PF a inizio turno, lanci da paladino come bonus e nemici vicini hanno svantaggio ai TS.",{mode:"attack-event"}));
 if(c.id==="paladin"&&named(c,"Giuramento degli Antichi","Oath of the Ancients"))out.push(row("undying-sentinel","Sentinella Imperitura",15,1,"lungo","Una volta per riposo lungo, quando scendi a 0 PF e non muori sul colpo puoi restare a 1 PF. Non subisci gli effetti penalizzanti della vecchiaia né l’invecchiamento magico.",{mode:"damage-event",aliases:["Undying Sentinel"]}));
 if(c.id==="monk"&&named(c,"Via della Lunga Morte","Way of the Long Death"))out.push(atWill("mastery-of-death","Padronanza della Morte",11,"Quando scendi a 0 PF puoi spendere 1 Ki per restare invece a 1 PF; nessuna azione.",{mode:"damage-event",aliases:["Mastery of Death"]}));
 if(c.id==="sorcerer"&&named(c,"Magia delle Ombre","Shadow Magic"))out.push(row("strength-of-grave","Forza della Tomba",1,1,"lungo","TS Carisma CD 5 + danno subito quando scendi a 0 PF, esclusi critici e danni radiosi; un successo ti lascia a 1 PF e consuma l’uso.",{mode:"damage-event",aliases:["Strength of the Grave"]}));
 if(c.id==="bard"&&named(c,"Collegio dei Sussurri","College of Whispers"))out.push(row("words-terror","Parole di Terrore",3,1,"breve","Dopo un minuto di conversazione privata, TS Saggezza o paura fino a un’ora.",{mode:"attack-event"}),row("mantle-whispers","Manto di Sussurri",6,1,"breve","Cattura con reazione l’ombra di un umanoide morto entro 9 m; assumine l’aspetto con un’azione.",{mode:"attack-event"}),row("shadow-lore","Conoscenze dell’Ombra",14,1,"lungo","Azione: creatura che ti sente entro 9 m e lingua condivisa, TS Saggezza o affascinato per 8 ore.",{mode:"attack-event"}));
 if(c.id==="bard"&&named(c,"Collegio dell'Eloquenza","Collegio dell’Eloquenza","College of Eloquence"))out.push(row("universal-speech","Linguaggio Universale",6,1,"lungo","Azione: fino a Carisma creature entro 18 m ti comprendono per un’ora; altro uso spendendo uno slot.",{mode:"attack-event"}),row("infectious-inspiration","Ispirazione Contagiosa",14,ch,"lungo","Reazione dopo un uso riuscito dell’Ispirazione: assegna un nuovo dado a un’altra creatura.",{mode:"attack-event"}));
 if(c.id==="bard"&&named(c,"Collegio della Creazione","College of Creation"))out.push(row("performance-creation","Compimento della Creazione",3,1,"lungo","Azione: oggetto non magico; nuovo utilizzo con slot almeno di 2°.",{mode:"attack-event"}),row("animating-performance","Creazione Animata",6,1,"lungo","Azione: anima un oggetto per un’ora; altro uso con slot almeno di 3°.",{mode:"attack-event"}));
 if(c.id==="bard"&&named(c,"Collegio dell'Incanto","Collegio dell’Incanto","College of Glamour"))out.push(row("enthralling-performance","Esibizione Estasiante",3,1,"breve","Dopo almeno un minuto di spettacolo, TS Saggezza per umanoidi scelti entro 18 m; charme fino a un’ora.",{mode:"attack-event"}),row("mantle-majesty","Manto di Maestà",6,1,"lungo","Azione bonus: Comando senza slot, concentrazione fino a un minuto.",{mode:"attack-event"}),row("unbreakable-majesty","Maestà Inviolabile",14,1,"breve","Azione bonus: per un minuto chi tenta di attaccarti deve superare un TS Carisma.",{mode:"attack-event"}));
 if(c.id==="bard")out.push(atWill("countercharm","Controfascino",6,"Fino alla fine del tuo prossimo turno, vantaggio ai TS contro l'essere affascinato o spaventato per chi ti sente.",{action:"action",input:"none",activeId:"countercharm",activeRounds:2}));
 if(c.id==="monk")out.push(atWill("stillness-mind","Mente Lucida",7,"Termina un effetto che ti rende affascinato o spaventato.",{action:"action",input:"end-condition",aliases:["stillness of mind"]}));
 if(c.id==="ranger"&&named(c,"Uccisore di Mostri","Monster Slayer"))out.push(row("hunter-sense","Percezione del Cacciatore",3,wi,"lungo","Azione: scopri le difese ai danni della creatura visibile entro 18 m.",{mode:"attack-event",aliases:["Hunter’s Sense"]}),row("magic-nemesis","Nemesi degli Incantatori",11,1,"breve","Reazione: TS Saggezza contro lancio o teletrasporto effettivo entro 18 m.",{mode:"attack-event",aliases:["Magic-User’s Nemesis"]}));
 if(c.id==="ranger"&&named(c,"Viandante dell'Orizzonte","Viandante dell’Orizzonte","Horizon Walker"))out.push(row("detect-portal","Individuazione dei Portali",3,1,"breve","Azione: direzione e distanza del portale più vicino entro 1,5 km.",{mode:"attack-event",aliases:["Detect Portal"]}),row("ethereal-step","Passo Etereo",7,1,"breve","Azione bonus: Forma Eterea senza slot fino alla fine del turno.",{mode:"spell-event",aliases:["Ethereal Step"]}));
 if(c.id==="ranger"&&named(c,"Guardiano dei Draghi","Drakewarden"))out.push(row("drake-summon","Compagno Drago",3,1,"lungo","Azione: evoca il drago entro 9 m; dopo l’uso gratuito, slot di 1° o superiore.",{mode:"attack-event"}),row("drake-breath","Soffio del Drago",11,1,"lungo","Azione: cono di 9 m, TS Destrezza, "+(l>=15?10:8)+"d6; ulteriori utilizzi con slot almeno di 3°.",{mode:"attack-event"}),row("drake-reflex","Resistenza Riflessiva",15,2+Math.floor((Number(a.livello)-1)/4),"lungo","Reazione: drago entro 9 m, resistenza per un singolo danno subito.",{mode:"damage-event"}));
 if(c.id==="ranger"&&named(c,"Custode degli Sciami","Swarmkeeper"))out.push(row("swarm-flight","Marea Avvolgente",7,2+Math.floor((Number(a.livello)-1)/4),"lungo","Azione bonus: volo 3 m e fluttuare per un minuto.",{mode:"attack-event"}),row("swarm-disperse","Dispersione Brulicante",15,2+Math.floor((Number(a.livello)-1)/4),"lungo","Reazione al danno: resistenza e teletrasporto entro 9 m.",{mode:"damage-event"}));
 if(c.id==="ranger"&&named(c,"Viandante Fatato","Fey Wanderer"))out.push(row("fey-reinforcements","Rinforzi Fatati",11,1,"lungo","Evoca Folletto senza slot una volta, senza componenti materiali.",{mode:"spell-event"}),row("misty-wanderer","Viandante Velato",15,wi,"lungo","Passo Velato senza slot.",{mode:"spell-event"}));
 if(c.id==="ranger")out.push(atWill("vanish","Svanire",14,"Nascondersi come azione bonus.",{action:"bonus",input:"none",eventOnly:true}));
 if(c.id==="druid"&&named(c,"Circolo del Pastore","Circle of the Shepherd"))out.push(row("faithful-summons","Evocazioni Fedeli",14,1,"lungo","Se scendi a 0 PF o diventi incapacitato contro la tua volontà, quattro bestie GS ≤2 protettrici per un’ora senza concentrazione.",{mode:"damage-event",aliases:["Faithful Summons"]}));
 if(c.id==="druid"&&named(c,"Circolo del Pastore","Circle of the Shepherd"))out.push(row("spirit-totem","Totem Spirituale",2,1,"breve","Spirito Orso, Falco o Unicorno; aura 9 m, un minuto, azione bonus.",{mode:"attack-event",action:"bonus",aliases:["Spirit Totem"]}));
 // Recupero Naturale is already defined by the base Druid progression; one shared pool and one control.
 if(c.id==="druid"&&named(c,"Circolo dei Sogni","Circle of Dreams"))out.push(row("hidden-paths","Sentieri Nascosti",10,wi,"lungo","Teletrasporto: te stesso entro 18 m con azione bonus oppure creatura toccata consenziente entro 9 m con un’azione.",{mode:"attack-event",aliases:["Hidden Paths"]}),row("dream-walker","Viandante dei Sogni",14,1,"lungo","Dopo riposo breve, Sogno, Scrutare o Cerchio di Teletrasporto senza slot né materiali.",{mode:"spell-event",aliases:["Walker in Dreams"]}));
 if(c.id==="druid"&&named(c,"Circolo dei Sogni","Circle of Dreams"))out.push(row("dreams-balm","Balsamo della Corte dell’Estate",2,l,"lungo","Cura a distanza con una riserva di d6 (al massimo metà del livello da druido, arrotondato per difetto, per utilizzo); 1 PF temporaneo per dado impiegato.",{action:"bonus",input:"healing-dice",diceLimit:Math.floor(l/2),tempPerDie:true}));
 if(c.id==="fighter"&&named(c,"Samurai"))out.push(row("fighting-spirit","Spirito Combattivo",3,3,"lungo","Vantaggio agli attacchi con arma per questo turno e "+(l>=15?15:l>=10?10:5)+" PF temporanei.",{action:"bonus",input:"none",temporary:l>=15?15:l>=10?10:5}));
 if(c.id==="sorcerer"&&named(c,"Stregoneria Lunare","Lunar Sorcery")){
  for(const [key,label] of [["full","Luna Piena"],["new","Luna Nuova"],["crescent","Luna Crescente"]]){
   out.push(row("lunar-free-"+key,label+" · incantesimo gratuito",1,1,"lungo","Un incantesimo di 1° della fase attiva senza slot.",{mode:"spell-event"}));
   out.push(row("lunar-phenomenon-"+key,"Fenomeno Lunare · "+label,18,1,"lungo","Uso gratuito della fase; ulteriori usi 5 punti stregoneria.",{mode:"attack-event"}));
  }
  out.push(row("lunar-boon","Doni Lunari",6,2+Math.floor((Number(a.livello)-1)/4),"lungo","Riduci di un punto una Metamagia della scuola della fase.",{mode:"spell-event"}));
 }
 if(c.id==="paladin"&&named(c,"Giuramento delle Sentinelle","Oath of the Watchers","Giuramento di Gloria","Oath of Glory")){
  if(named(c,"Giuramento di Gloria","Oath of Glory"))out.push(row("glorious-defense","Difesa Gloriosa",15,minimumMod(a,"car"),"lungo","Reazione: bonus CA a te o un alleato contro un colpo; possibile contrattacco.",{mode:"attack-event"}));
  out.push(row("tasha-oath-capstone",named(c,"Giuramento di Gloria","Oath of Glory")?"Leggenda Vivente":"Baluardo dei Mortali",20,1,"lungo","Trasformazione per 1 minuto; ulteriore uso con slot 5° livello.",{mode:"attack-event"}));
 }
 if(c.id==="monk"&&named(c,"Via del Drago Ascendente","Way of the Ascendant Dragon")){
  const pb=2+Math.floor((Number(a.livello)-1)/4);
  out.push(row("dragon-presence","Presenza Draconica",3,1,"lungo","Ritira una prova fallita di Persuasione o Intimidire; si consuma solo se la ripetizione riesce.",{mode:"check-event"}),row("dragon-breath","Soffio del Drago",3,pb,"lungo","Sostituisce un attacco; dopo gli usi gratuiti costa 2 Ki.",{mode:"attack-event"}),row("dragon-wings","Ali Spiegate",6,pb,"lungo","Quando usi Passo del Vento, volo fino a fine turno.",{mode:"attack-event"}),row("dragon-aura","Aspetto del Dragone",11,1,"lungo","Aura di 3 m per un minuto; ulteriori usi 3 Ki.",{mode:"attack-event"}));
 }
 if(c.id==="monk"&&named(c,"Via della Misericordia","Way of Mercy"))out.push(row("mercy-resurrection","Mano della Misericordia Suprema",17,1,"lungo","Rianima una creatura toccata morta da non più di 24 ore, 5 Ki.",{mode:"attack-event"}));
 if(c.id==="monk"&&named(c,"Via della Mano Aperta","Way of the Open Hand"))out.push(row("wholeness","Integrità del Corpo",6,1,"lungo","Recupera "+3*l+" PF.",{action:"action",input:"none",healing:3*l}));
 if(c.id==="sorcerer"&&named(c,"Anima Divina","Divine Soul")){
  out.push(row("favored-gods","Prescelto dagli Dèi",1,1,"breve","Dopo un attacco mancato o un tiro salvezza fallito, aggiungi 2d4.",{mode:"check-event"}));
  out.push(row("unearthly-recovery","Recupero Ultraterreno",18,1,"lungo","Se hai meno della metà dei PF massimi, recuperi metà dei PF massimi.",{action:"bonus",input:"none",belowHalf:true}));
 }
 if(c.id==="wizard"&&(named(c,"Canto della Lama","Bladesinging")||legacyBladesinger(c.sub)&&scagBladesingerRace(a)))out.push(row("bladesong",legacyBladesinger(c.sub)?"Canto della Lama":"Melodia della Lama",2,legacyBladesinger(c.sub)?2:2+Math.floor((Number(a.livello)-1)/4),legacyBladesinger(c.sub)?"breve":"lungo","Un minuto: CA e concentrazione + Int (minimo +1), velocità +3 m e vantaggio ad Acrobazia.",{mode:"attack-event",action:"bonus",aliases:["Bladesong"]}));
 if(c.id==="wizard"&&named(c,"Magia della Guerra","War Magic"))out.push(row("power-surge","Impulso di Potere",6,minimumMod(a,"int"),"manuale","Una riserva iniziale di 1; aumenta con Controincantesimo o Dissolvi Magie riusciti, aggiunge "+Math.floor(l/2)+" danni da forza a un bersaglio di un incantesimo da mago per turno.",{mode:"spell-event",initialAvailable:1,preserveRemaining:true,aliases:["Power Surge"]}));
 if(c.id==="warlock"&&named(c,"Lama del Sortilegio","Hexblade"))out.push(row("hexblade-curse","Maledizione della Lama del Sortilegio",1,1,"breve","Un minuto contro una creatura visibile entro 9 m: bonus competenza ai danni, critico 19–20, recupero PF alla morte.",{mode:"attack-event",action:"bonus",aliases:["Hexblade's Curse"]}));
 if(c.id==="warlock"&&named(c,"L’Insondabile","L'Insondabile","The Fathomless"))out.push(row("grasping-tentacles","Presa dei Tentacoli",10,1,"lungo","Tentacoli neri di Evard conosciuto; lancio gratuito una volta per riposo lungo; PF temporanei e concentrazione protetta dai danni.",{mode:"spell-event"}));
 if(c.id==="warlock"&&named(c,"Il Celestiale","Celestial"))out.push(row("searing-vengeance","Vendetta Incandescente",14,1,"lungo","Sostituisce un tiro salvezza contro morte all’inizio del turno: metà PF massimi, rialzarsi, 2d8 + Carisma radiosi e accecamento delle creature scelte entro 9 m.",{mode:"damage-event",aliases:["Searing Vengeance"]}));
 if(c.id==="warlock"&&named(c,"Il Celestiale","Celestial"))out.push(row("healing-light","Luce Guaritrice",1,1+l,"lungo","Dadi d6 di cura, massimo "+(ch??"—")+" per utilizzo.",{action:"bonus",input:"healing-dice",diceLimit:ch}));
 if(c.id==="warlock"&&named(c,"Il Grande Antico","Great Old One"))out.push(row("entropic-ward","Interdizione Entropica",6,1,"breve","Reazione: svantaggio all’attacco contro di te; se manca, vantaggio al tuo prossimo attacco contro la stessa creatura.",{mode:"attack-event",aliases:["Entropic Ward"]}));
 if(c.id==="warlock"&&named(c,"L’Immondo","L'Immondo","Fiend"))out.push(row("hurl-hell","Scagliare all’Inferno",14,1,"lungo","Dopo un colpo riuscito, la creatura scompare fino alla fine del prossimo turno del warlock; 10d10 psichici al ritorno se non è immondo.",{mode:"attack-event",aliases:["Hurl Through Hell"]}));
 if(c.id==="warlock"&&named(c,"L’Immondo","L'Immondo","Fiend"))out.push(row("dark-luck","Fortuna dell’Oscuro",6,1,"breve","Aggiungi 1d10 a una prova o tiro salvezza prima della risoluzione.",{mode:"check-event"}));
 if(c.id==="warlock"&&named(c,"Il Signore Fatato","Archfey"))out.push(row("fey-presence","Presenza Fatata",1,1,"breve","Azione: creature in un cubo di 3 m effettuano TS Saggezza.",{mode:"attack-event"}),row("misty-escape","Fuga Nebbiosa",6,1,"breve","Reazione dopo danno, teletrasporto entro 18 m e invisibilità.",{mode:"attack-event"}),row("dark-delirium","Delirio Oscuro",14,1,"breve","Azione: TS Saggezza di bersaglio entro 18 m; illusione con concentrazione fino a un minuto.",{mode:"attack-event"}));
 if(c.id==="rogue"&&named(c,"Spadaccino","Swashbuckler"))out.push(atWill("elegant-maneuver","Manovra Elegante",13,"Vantaggio alla prossima prova di Acrobazia o Atletica durante questo turno.",{action:"bonus",mode:"once"}),row("master-duelist","Maestro Duellante",17,1,"breve","Dopo un attacco mancato, ripeti il tiro con vantaggio, senza effettuare un nuovo attacco.",{mode:"attack-event",aliases:["Master Duelist"]}));
 if(c.id==="rogue")out.push(row("stroke-luck","Colpo di Fortuna",20,1,"breve","Trasforma in successo un attacco mancato o in un 20 naturale una prova di caratteristica fallita.",{mode:"check-event"}));
 if(c.id==="paladin")out.push(row("cleansing-touch","Tocco Purificatore",14,ch,"lungo","Termina un incantesimo che agisce su di te o su una creatura consenziente toccata.",{action:"action",input:"end-spell"}));
 if(c.id==="cleric"&&named(c,"Dominio della Guerra","War Domain"))out.push(row("war-priest","Sacerdote di Guerra",1,wi,"lungo","Dopo l’azione Attacco, puoi effettuare un attacco aggiuntivo con arma come azione bonus.",{mode:"attack-event"}));
 return out;
}
export function extensionBlock(a,c,f,t,s){
 if(["infectious-fury","call-hunt"].includes(f.id))return "Disponibile nel pannello Cammino della Bestia.";
 if(["avenging-angel","holy-nimbus","elder-champion","invincible-conqueror"].includes(f.id))return "Disponibile nel pannello Giuramento del Paladino.";
 if(f.id==="second-chance")return "Disponibile nel pannello Talenti razziali.";
 if(f.id==="consult-spirits")return "Disponibile nel grimorio tramite Presagio o Chiaroveggenza.";
 if(["fey-presence","misty-escape","dark-delirium"].includes(f.id))return "Disponibile nel pannello Signore Fatato.";
 if(["performance-creation","animating-performance"].includes(f.id))return "Disponibile nel pannello Collegio della Creazione.";
 if(["enthralling-performance","mantle-majesty","unbreakable-majesty"].includes(f.id))return "Disponibile nel pannello Collegio dell’Incanto.";
 if(["universal-speech","infectious-inspiration"].includes(f.id))return "Disponibile nel pannello Collegio dell’Eloquenza.";
 if(["words-terror","mantle-whispers","shadow-lore"].includes(f.id))return "Disponibile nel pannello Collegio dei Sussurri.";
 if(f.id==="inspiration"&&c.edition==="2014")return "Disponibile nel pannello Ispirazione Bardica.";
 if(["hunter-sense","magic-nemesis"].includes(f.id))return "Disponibile nel pannello Uccisore di Mostri.";
 if(["dragon-breath","dragon-wings","dragon-aura"].includes(f.id))return "Disponibile nel pannello Via del Drago Ascendente.";
 if(f.id.startsWith("lunar-phenomenon-"))return "Disponibile nel pannello Stregoneria Lunare.";
 if(["glorious-defense","tasha-oath-capstone"].includes(f.id))return "Disponibile nel pannello Giuramenti di Tasha.";
 if(f.id==="mercy-resurrection")return "Disponibile nel pannello Via della Misericordia.";
 if(["drake-summon","drake-breath"].includes(f.id))return "Disponibile nel pannello Guardiano dei Draghi.";
 if(f.id==="swarm-flight")return "Disponibile nel pannello Custode degli Sciami.";
 if(f.id==="detect-portal")return "Disponibile nel pannello Viandante dell’Orizzonte.";
 if(f.id==="hidden-paths")return "Disponibile nel pannello Circolo dei Sogni.";
 if(f.id==="spirit-totem")return "Disponibile nel pannello Circolo del Pastore.";
 if(f.id==="entropic-ward")return "Disponibile nel pannello Grande Antico.";
 if(f.id==="hurl-hell")return "Disponibile nel pannello Patrono Immondo.";
 if(f.id==="hexblade-curse")return "Disponibile nel pannello Lama del Sortilegio.";
 if(f.id==="bladesong")return "Disponibile nel pannello Canto della Lama.";
 if(f.id==="unerring-eye")return "Disponibile nel pannello Indagatore.";
 if(f.id==="spell-thief")return "Disponibile nel pannello Mistificatore Arcano.";
 if(["wails-grave","ghost-walk"].includes(f.id))return "Disponibile nel pannello Fantasma.";
 if(["psionic-energy","psi-recovery","psychic-whispers-free","psychic-veil-free","rend-mind-free"].includes(f.id))return "Disponibile nei pannelli Lama Spirituale, Attacchi e Prove.";
 if(f.mode==="attack-event")return f.id==="zealous-presence"?"Disponibile nel pannello Presenza Zelante.":"Disponibile direttamente nel registro degli attacchi.";
 if(f.mode!=="extension")return "";
 if(f.activeId&&s.active[f.activeId])return "Effetto già attivo.";
 if(f.input==="end-condition"&&!stillnessConditions(a).length)return "Nessuna condizione di charme o paura attiva.";
 if(f.belowHalf){const hp=gameVitals(a);if(hp.assumed||!Number.isInteger(hp.max)||hp.max<1||!Number.isInteger(hp.current)||hp.current>=hp.max/2)return "Serve meno della metà dei PF massimi effettivi.";}
 if(f.input==="end-spell"&&!a.effetti_attivi?.some?.(r=>r.kind==="spell"))return "Nessun incantesimo attivo sulla scheda.";
 return "";
}
export function extensionEffect(a,c,f,input,s,t,{heal,integer,refs=[]}){
 const patch={};let cost=1,state;
 if(f.activeId){state={...s,active:{...s.active,[f.activeId]:{name:f.label,rounds:f.activeRounds}}};}
 else if(f.eventOnly){}
 else if(f.input==="end-condition"){const effect=stillnessConditions(a).find(r=>r.id===input.effect);if(!effect)throw Error("Scegli una condizione idonea da terminare.");patch.effetti_attivi=a.effetti_attivi.filter(r=>r.id!==effect.id);}
 else if(f.temporary){
  patch.pf_temporanei=String(Math.max(integer(a.pf_temporanei,0,9999)??0,f.temporary));Object.assign(patch,clearVigorIfHigher(a,f.temporary));
  state={...s,active:{...s.active,"fighting-spirit":{name:f.label,rounds:1}}};
 }else if(f.healing||f.belowHalf)Object.assign(patch,heal(a,f.healing||Math.floor(gameVitals(a).max/2)));
 else if(f.input==="healing-dice"){
  cost=integer(input.dice,1,f.diceLimit??0);
  const amount=cost&&(input.target!=="ally"&&giftEverLiving(a,refs)?6*cost:integer(input.amount,cost,6*cost));
  if(!cost||!amount)throw Error("Indica numero di d6 e somma dei risultati (da "+(cost||1)+" a "+6*(cost||1)+").");
  if(input.target==="ally"){const label=String(input.allyName??"").trim(),meters=Number(input.allyDistance),max=f.id==="dreams-balm"?36:18;if(!label||label.length>100||String(input.allyDistance??"").trim()===""||!Number.isFinite(meters)||meters<0||meters>max||input.allyVisible!==true)throw Error("Indica una creatura visibile entro "+max+" m.");patch.ultimo_soccorso_classe={feature:f.label,target:label,amount,temporary:f.tempPerDie?cost:0};}
  else{
   const hp=integer(a.punti_ferita,1,9999),current=integer(a.pf_attuali,0,9999)??hp;
   if(current<hp)Object.assign(patch,heal(a,amount));
   if(f.tempPerDie){patch.pf_temporanei=String(Math.max(integer(a.pf_temporanei,0,9999)??0,cost));Object.assign(patch,clearVigorIfHigher(a,cost));}
  }
 }else if(f.input==="end-spell"){
  const list=a.effetti_attivi;
  if(!Array.isArray(list)||!list.some(r=>r.id===input.effect&&r.kind==="spell"))throw Error("Scegli l’incantesimo attivo da terminare.");
  patch.effetti_attivi=list.filter(r=>r.id!==input.effect);
 }else throw Error("Effetto non riconosciuto.");
 return {patch,state,cost};
}

const physical=["contundente","perforante","tagliente"];
export function classDefenseTraits(contexts,attrs,{heavyArmor=false,nonmagicalAttack=false,nonmagicalWeaponAttack=false}={}){
 const resistance=new Set(),immunity=new Set(),conditions=new Set();
 try{planarResistance(attrs).forEach(t=>resistance.add(t));}catch{/* invalid saved planar state */}
 try{giantSuccessorResistance(attrs).forEach(t=>resistance.add(t));}catch{/* invalid saved talent state */}
 try{const breath=dragonbornResistance(attrs);if(breath)resistance.add(breath);}catch{/* invalid saved ancestry */}
 try{lunarResistances(attrs).forEach(x=>resistance.add(x));}catch{/* invalid saved phase */}
 try{const draconicAura=dragonResistance(attrs);if(draconicAura)resistance.add(draconicAura);}catch{/* invalid saved aura */}
 if(totemBearResistance(attrs))["contundente","perforante","tagliente","acido","freddo","fuoco","fulmine","forza","necrotico","veleno","radioso","tuono"].forEach(x=>resistance.add(x));
 if(fungalBody(attrs))["accecato","accecata","blinded","assordato","assordata","deafened","spaventato","spaventata","frightened","avvelenato","avvelenata","poisoned"].forEach(x=>conditions.add(x));
 if(wildSurgeActive(attrs,"resist"))["contundente","perforante","tagliente","acido","freddo","fuoco","fulmine","forza","necrotico","veleno","psichico","radioso","tuono"].forEach(x=>resistance.add(x));
 if(umbralActive(attrs))["contundente","perforante","tagliente","acido","freddo","fuoco","fulmine","necrotico","veleno","psichico","tuono"].forEach(x=>resistance.add(x));
 const genie=genieResistance(attrs);if(genie)resistance.add(genie);const dragon=draconicResistance(attrs);if(dragon)resistance.add(dragon);const drake=drakeResistance(attrs);if(drake)resistance.add(drake);
 const undead=undeadPatron(attrs);if(undead){if(dreadActive(attrs))["spaventato","spaventata","frightened"].forEach(x=>conditions.add(x));if(undead.level>=10)(dreadActive(attrs)?immunity:resistance).add("necrotico");if(projectionActive(attrs))physical.forEach(x=>resistance.add(x));}
 if(psiWarrior(attrs)?.level>=10||psychicDefense(attrs))resistance.add("psichico");
 if(runeCarried(attrs,"hill"))resistance.add("veleno");if(runeHillResistance(attrs))physical.forEach(x=>resistance.add(x));
 if(racialTalent(attrs,"infernal-constitution"))["freddo","veleno"].forEach(x=>resistance.add(x));
 try{const soul=stormSoul(attrs);if(soul?.resistance)resistance.add(soul.resistance);}catch{/* invalid saved choice */}
 try{const type=stoneResistance(attrs);if(type)resistance.add(type);}catch{/* invalid saved stone not applied */}
 const has=(id,level,...subs)=>contexts.some(c=>c.edition==="2014"&&c.id===id&&c.level>=level&&(!subs.length||named(c,...subs)));
 if(has("druid",14,"Circolo delle Stelle","Circle of Stars","Circle of the Stars")){try{if(readStarryState(attrs))physical.forEach(x=>resistance.add(x));}catch{/* invalid transformation is not a resistance */}}
 if(has("druid",10,"Circolo della Terra","Circle of the Land")){immunity.add("veleno");["avvelenato","avvelenata","malattia","disease"].forEach(x=>conditions.add(x));}
 if(has("paladin",3))["malattia","disease"].forEach(x=>conditions.add(x));
 if(has("monk",10)){immunity.add("veleno");["avvelenato","avvelenata","poisoned","malattia","disease"].forEach(x=>conditions.add(x));}
 if(emptyBodyActive(attrs))["contundente","perforante","tagliente","acido","freddo","fuoco","fulmine","necrotico","veleno","psichico","radioso","tuono"].forEach(x=>resistance.add(x));
 if(has("paladin",10)&&paladinConscious(attrs))["spaventato","spaventata","frightened"].forEach(x=>conditions.add(x));
 if(has("paladin",7,"Giuramento di Dedizione","Giuramento di Devozione","Oath of Devotion")&&paladinConscious(attrs))["affascinato","affascinata","charmed"].forEach(x=>conditions.add(x));
 if(has("artificer",15,"Alchimista","Alchemist")){["acido","veleno"].forEach(x=>resistance.add(x));["avvelenato","avvelenata","poisoned"].forEach(x=>conditions.add(x));}
 if(has("warlock",6,"L’Insondabile","L'Insondabile","The Fathomless"))resistance.add("freddo");
 if(has("warlock",6,"Il Celestiale","Celestial"))resistance.add("radioso");
 if(has("warlock",10,"Il Signore Fatato","Archfey"))["affascinato","affascinata","charmed"].forEach(x=>conditions.add(x));
 if(has("warlock",10,"Il Grande Antico","Great Old One"))resistance.add("psichico");
 if(has("wizard",10,"Scuola di Necromanzia","School of Necromancy"))resistance.add("necrotico");
 if(has("sorcerer",6,"Stregoneria della Tempesta","Storm Sorcery"))["fulmine","tuono"].forEach(x=>resistance.add(x));
 if(has("sorcerer",18,"Stregoneria della Tempesta","Storm Sorcery"))["fulmine","tuono"].forEach(x=>immunity.add(x));
 if(has("cleric",6,"Dominio della Forgia","Forge Domain"))resistance.add("fuoco");
 if(has("cleric",17,"Dominio della Forgia","Forge Domain")){immunity.add("fuoco");if(heavyArmor&&nonmagicalAttack)physical.forEach(x=>resistance.add(x));}
 if(has("cleric",17,"Dominio della Guerra","War Domain")&&nonmagicalAttack)physical.forEach(x=>resistance.add(x));
 if(nonmagicalWeaponAttack&&(crownChampionActive(attrs)||oathbreakerResistance(attrs)))physical.forEach(x=>resistance.add(x));
 if(has("barbarian",6,"Cammino del Berserker","Path of the Berserker")&&attrs.privilegi_classe_gioco?.active?.rage){conditions.add("affascinato");conditions.add("spaventato");}
 return {resistance:[...resistance],immunity:[...immunity],conditions:[...conditions]};
}
