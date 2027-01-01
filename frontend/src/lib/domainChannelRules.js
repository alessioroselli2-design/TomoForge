import {championChallenge,turnTheTide,controlUndead,dreadfulAspect} from "./crownOathbreaker";
import {arcaneAbjuration} from "./arcanaCleric";
import {artisanBlessing} from "./clericForge";
import {charmAnimalsPlants,radianceOfDawn,preserveLife} from "./clericNatureLight";
import {pathToGrave} from "./graveCleric";
import {invokeDuplicity,trickeryCloak} from "./trickeryCleric";
import {vowEnmity,abjureEnemy,sacredWeapon,turnOath,natureWrath} from "./paladinOathRules";
import {canonicalClassName} from "./classPlayCatalog";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {skillAbilities} from "./checkRules";
import {gameNumber} from "./characterPlay";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
// Only mechanics with a specific implemented trigger and verified subclass
// progression become buttons. External target rolls and positioning remain
// table facts, not guessed combat outcomes.
const registry=[
 {key:"knowledge",classId:"cleric",sub:["dominio della conoscenza"],aliases:["conoscenze secolari"],label:"Conoscenze Secolari",action:"action",mode:"knowledge",level:2},
 {key:"trickery-cloak",classId:"cleric",sub:["dominio dell'inganno"],aliases:["manto di ombre"],label:"Manto di Ombre",action:"action",mode:"trickery-event",level:6},
 {key:"trickery-double",classId:"cleric",sub:["dominio dell'inganno"],aliases:["invocare duplicato"],label:"Invocare Duplicato",action:"action",mode:"trickery-event",level:2},
 {key:"forge-artisan",classId:"cleric",sub:["dominio della forgia"],aliases:["benedizione dell'artigiano","benedizione dell artigiano"],label:"Benedizione dell’Artigiano",mode:"forge-event",level:2},
 {key:"arcana-abjure",classId:"cleric",sub:["dominio dell arcano","arcana domain"],aliases:["abiurazione arcana"],label:"Abiurazione Arcana",action:"action",mode:"arcana-event",level:2},
 {key:"nature",classId:"cleric",sub:["dominio della natura"],aliases:["charme su animali e vegetali"],label:"Charme su Animali e Vegetali",action:"action",mode:"nature-event",level:2},
 {key:"grave",classId:"cleric",sub:["dominio della tomba"],aliases:["verso la tomba"],label:"Verso la Tomba",action:"action",mode:"grave-event",level:2},
 {key:"crown-challenge",classId:"paladin",sub:["giuramento della corona","oath of the crown"],aliases:["sfida del campione"],label:"Sfida del Campione",action:"action",mode:"crown-event",level:3},
 {key:"crown-tide",classId:"paladin",sub:["giuramento della corona","oath of the crown"],aliases:["sovvertire l andamento","sovvertire l'andamento"],label:"Sovvertire l’Andamento",action:"bonus",mode:"crown-event",level:3},
 {key:"apostate-control",classId:"paladin",sub:["paladino apostata","oathbreaker"],aliases:["controllare non morti"],label:"Controllare Non Morti",action:"action",mode:"apostate-event",level:3},
 {key:"apostate-aspect",classId:"paladin",sub:["paladino apostata","oathbreaker"],aliases:["aspetto terrificante","aspetto temibile"],label:"Aspetto Terrificante",action:"action",mode:"apostate-event",level:3},
 {key:"ancients-wrath",classId:"paladin",sub:["giuramento degli antichi"],aliases:["collera della natura"],label:"Collera della Natura",action:"action",mode:"oath-event",level:3},
 {key:"ancients-turn",classId:"paladin",sub:["giuramento degli antichi"],aliases:["scacciare gli infedeli"],label:"Scacciare gli Infedeli",action:"action",mode:"oath-event",level:3},
 {key:"devotion-weapon",classId:"paladin",sub:["giuramento di dedizione","giuramento di devozione"],aliases:["arma consacrata"],label:"Arma Consacrata",action:"action",mode:"oath-event",level:3},
 {key:"life",classId:"cleric",sub:["dominio della vita","vita","life domain"],aliases:["preservare vita","preservare la vita"],label:"Preservare Vita",action:"action",mode:"life"},
 {key:"light",classId:"cleric",sub:["dominio della luce","luce","light domain"],aliases:["fulgore dell alba","splendore dell alba","splendore dell'alba","radiosita dell'alba","radiosita dell alba"],label:"Splendore dell’Alba",action:"action",mode:"light"},
 {key:"tempest",classId:"cleric",sub:["dominio della tempesta","tempesta","tempest domain"],aliases:["collera distruttiva","ira distruttiva"],label:"Collera Distruttiva",mode:"max-damage"},
 {key:"war",classId:"cleric",sub:["dominio della guerra","guerra","war domain"],aliases:["colpo guidato","attacco guidato"],label:"Colpo Guidato",mode:"attack"},
 {key:"war-ally",classId:"cleric",sub:["dominio della guerra","guerra","war domain"],aliases:["benedizione del dio della guerra","benedizione del dio guerriero"],label:"Benedizione del Dio della Guerra",action:"reaction",mode:"attack"},
 {key:"devotion-turn",classId:"paladin",sub:["giuramento di dedizione","giuramento di devozione","devozione","oath of devotion"],aliases:["scacciare i sacrileghi","scacciare l'empieta","scacciare l empieta"],label:"Scacciare i Sacrileghi",action:"action",mode:"oath-event"},
 {key:"vengeance-vow",classId:"paladin",sub:["giuramento di vendetta","vendetta","oath of vengeance"],aliases:["giuramento di inimicizia","voto di inimicizia"],label:"Voto di Inimicizia",action:"bonus",mode:"oath-event"},
 {key:"vengeance-abjure",classId:"paladin",sub:["giuramento di vendetta","vendetta","oath of vengeance"],aliases:["abiurare nemico","abiurare il nemico"],label:"Abiurare Nemico",action:"action",mode:"oath-event"},
];
const words=s=>norm(s).replace(/[’']/g," ");
export function channelOptions(a,catalog,refs=[]){
 if(catalog?.edition!=="2014")return [];
 return gameClassContexts(a,refs).flatMap(c=>{
  const sub=(catalog.subclasses||[]).find(r=>r.source?.edition==="2014"&&canonicalClassName(r.parent)===canonicalClassName(c.name)&&words(r.name)===words(c.sub));
  if(!sub)return [];
  return registry.filter(r=>r.classId===c.id&&r.sub.some(s=>words(s)===words(c.sub))&&c.level>=(r.level??1)&&(sub.progression?.some(p=>p.level<=c.level&&r.aliases.some(s=>words(p.label).includes(words(s))))||(catalog.featureInventory||[]).some(p=>p.source?.edition==="2014"&&p.level<=c.level&&words(p.subclass)===words(c.sub)&&r.aliases.some(alias=>words(p.name).includes(words(alias)))))).map(r=>({...r,level:c.level}));
 });
}
export function channelBlock(a,r,refs=[]){
 if(classIncapacitated(a))return "Personaggio incapacitato.";
 const f=classFeatures(a,refs).find(x=>x.id==="channel");
 if(!f)return "Incanalare Divinità non disponibile.";
 if(featurePool(a,f).available<1)return "Utilizzi di Incanalare Divinità esauriti.";
 return r.action?actionBlock(a,r.action):"";
}
export function applyDomainChannel(a,catalog,key,input={},refs=[]){
 const r=channelOptions(a,catalog,refs).find(r=>r.key===key);
 if(!r)throw Error("Privilegio del dominio o giuramento non verificato per questo livello.");
 const block=channelBlock(a,r,refs);if(block)throw Error(block);
 if(r.mode==="crown-event")return {patch:key==="crown-challenge"?championChallenge(a,input,refs):turnTheTide(a,input,refs),message:r.label+" attivato."};
 if(r.mode==="apostate-event")return {patch:key==="apostate-control"?controlUndead(a,input,refs):dreadfulAspect(a,input,refs),message:r.label+" attivato."};
 if(r.mode==="arcana-event")return {patch:arcaneAbjuration(a,input,refs),message:r.label+" attivato."};
 if(r.mode==="forge-event")return {patch:artisanBlessing(a,input,refs),message:r.label+" completato."};
 if(r.mode==="nature-event")return {patch:charmAnimalsPlants(a,input,refs),message:r.label+" attivato."};
 if(r.mode==="life")return {patch:preserveLife(a,input,refs),message:r.label+" attivato."};
 if(r.mode==="light")return {patch:radianceOfDawn(a,input,refs),message:r.label+" attivato."};
 if(r.mode==="grave-event")return {patch:pathToGrave(a,input,refs),message:r.label+" attivato."};
 if(r.mode==="trickery-event")return {patch:key==="trickery-double"?invokeDuplicity(a,input,refs):trickeryCloak(a,refs),message:r.label+" attivato."};
 if(r.mode==="oath-event"){
  const patch=key==="vengeance-vow"?vowEnmity(a,input,refs):key==="vengeance-abjure"?abjureEnemy(a,input,refs):key==="devotion-weapon"?sacredWeapon(a,input,catalog,refs):key==="devotion-turn"?turnOath(a,"devotion",input,refs):key==="ancients-turn"?turnOath(a,"ancients",input,refs):key==="ancients-wrath"?natureWrath(a,input,refs):null;
  if(!patch)throw Error("Opzione del giuramento non riconosciuta.");
  return {patch,message:r.label+" attivato."};
 }
 const f=classFeatures(a,refs).find(x=>x.id==="channel");
 let patch=r.action?consumeTurnAction(a,r.action):{},message="";
 if(r.mode==="max-damage"){
  const count=gameNumber(input.dice,40),sides=gameNumber(input.sides,20);
  if(!count||![4,6,8,10,12,20].includes(sides)||!["Fulmine","Tuono"].includes(input.type)||typeof input.source!=="string"||!input.source.trim()||input.source.length>100||input.pending!==true)throw Error("Indica il danno da fulmine o tuono e i dadi effettivi.");
  patch.turno_gioco={...turnState(a),lastDestructiveWrath:{source:input.source.trim(),type:input.type.toLowerCase(),dice:count,sides,damage:count*sides}};message=input.source.trim()+": dadi massimizzati: "+count*sides+" danni "+input.type.toLowerCase()+" (modificatori separati).";
 }else if(r.mode==="attack"){
  const integer=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
  const natural=integer(input.natural,1,20),before=integer(input.total,-30,99),target=String(input.target??"").trim(),distance=Number(input.distance);
  if(natural===null||before===null||!target||target.length>100||input.pending!==true||key==="war-ally"&&(String(input.distance??"").trim()===""||!Number.isFinite(distance)||distance<0||distance>9))throw Error("Registra il tiro per colpire effettivo dopo il d20 e prima dell’esito; per un’altra creatura entro 9 m.");
  const total=before+10;
  patch.turno_gioco={...((patch.turno_gioco)||turnState(a)),lastWarGuidance:{target,natural,before,total,ally:key==="war-ally"}};
  message=target+": tiro "+before+" + 10 = "+total+(natural===1?" · 1 naturale, mancato":natural===20?" · 20 naturale, critico":"")+".";
 }
 else if(r.mode==="sacred-weapon"){const cha=gameNumber(a.car,30);if(!cha)throw Error("Carisma non valido.");const effects=a.effetti_attivi??[];if(effects.some(e=>e.id==="tf:sacred-weapon"))throw Error("Arma Consacrata già attiva.");patch.effetti_attivi=[...effects,{id:"tf:sacred-weapon",kind:"spell",name:r.label,concentration:false,mode:"rounds",remaining_rounds:10,note:"Bonus ai tiri per colpire: "+Math.max(1,Math.floor((cha-10)/2)),duration_label:"1 minuto"}];message="Arma Consacrata attiva.";}else if(r.mode==="knowledge"){
  const skill=String(input.skill??"").trim(),tool=(catalog.tools||[]).find(t=>t.id===input.tool&&t.source?.edition==="2014");
  const training=input.kind==="tool"?tool?.name:Object.hasOwn(skillAbilities,skill)?skill:null;if(!training)throw Error("Scegli una competenza in abilità o strumento verificati.");
  const effects=a.effetti_attivi??[];if(effects.some(e=>["tf:knowledge-skill","tf:knowledge-tool"].includes(e.id)))throw Error("Conoscenze Secolari già attivo.");
  patch.effetti_attivi=[...effects,{id:input.kind==="tool"?"tf:knowledge-tool":"tf:knowledge-skill",kind:"spell",name:r.label,concentration:false,mode:"rounds",remaining_rounds:100,note:training,duration_label:"10 minuti"}];message="Competenza temporanea: "+training+".";
 }else message=r.label+" attivato; registra il bersaglio e la risoluzione al tavolo.";
 Object.assign(patch,adjustClassPool(a,f,1));
 return {patch,message};
}
