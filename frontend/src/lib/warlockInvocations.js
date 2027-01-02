import {effectiveAbilityScore} from "./effectiveAbility";
import {retireFamiliarInvestment} from "./pactFamiliarInvestment";
import {equipmentState} from "./characterEquipment";
import {scribeTarget,validScribeMessage,scribeDeliveryPlan,recordScribeWrite} from "./warlockInvocationFeatures";
import {martialTalent,updateMartialTalent} from "./martialTalentRules";
import {warlockPact,tomeCantrips} from "./warlockPacts";
import {gameClassContexts,classSpellcasting} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {gameNumber,gameSlots,changeSlot,gameVitals,changeVitals} from "./characterPlay";
const defs={
 agonizing:{name:"Deflagrazione Agonizzante",cantrip:"Deflagrazione Occulta"},
 repelling:{name:"Deflagrazione Respingente",cantrip:"Deflagrazione Occulta"},
 spear:{name:"Lancia Occulta",cantrip:"Deflagrazione Occulta"},
 leap:{name:"Balzo Ultraterreno",spell:"Salto",aliases:["Saltare"],tier:1,minimum:9,selfOnly:true},
 devil:{name:"Vista del Diavolo",note:"Visione nel buio magico e non magico entro 36 m"},
 armor:{name:"Armatura delle Ombre",spell:"Armatura Magica",tier:1,selfOnly:true},
 vigor:{name:"Vigore Immondo",spell:"Vita Falsata",tier:1,selfOnly:true},
 mask:{name:"Maschera dei Molti Volti",spell:"Camuffare Se Stesso",tier:1,selfOnly:true},
 visions:{name:"Visioni Velate",spell:"Immagine Silenziosa",tier:1},
 "ancient-secrets":{name:"Libro degli Antichi Segreti",pact:"tome"},
 "thirsting-blade":{name:"Lama Assetata",pact:"blade",minimum:5},
 "improved-pact-weapon":{name:"Arma del Patto Migliorata",pact:"blade",note:"Arma del patto: +1 al tiro per colpire e ai danni; può essere un arco o una balestra e funge da focus."},
 sight:{name:"Vista dell’Occulto",spell:"Individuazione del Magico",tier:1},
 "chains-carceri":{name:"Catene di Carceri",spell:"Blocca Mostri",tier:5,pact:"chain",minimum:15,perTarget:true},
 "mire-mind":{name:"Fardello Mentale",spell:"Lentezza",tier:3,minimum:5,pactSlot:true,once:true},
 "beguiling-influence":{name:"Influenza Seducente",note:"Competenza in Inganno e Persuasione."},
 "thief-fates":{name:"Ladro dei Cinque Fati",spell:"Anatema",tier:1,pactSlot:true,once:true},
 "beast-speech":{name:"Lingue delle Bestie",spell:"Parlare con gli Animali",tier:1},
 "master-myriad":{name:"Maestro di Mille Forme",spell:"Alterare Se Stesso",tier:2,minimum:15,selfOnly:true},
 "rune-eyes":{name:"Occhi del Custode delle Rune",note:"Comprendi ogni scrittura; la presenza e il testo si stabiliscono al tavolo."},
 "dreadful-word":{name:"Parola Temibile",spell:"Confusione",tier:4,minimum:7,pactSlot:true,once:true},
 "ascendant-step":{name:"Passo Ascendente",spell:"Levitazione",tier:2,minimum:9,selfOnly:true},
 "sign-ill-omen":{name:"Presagio di Sventura",spell:"Scagliare Maledizione",tier:3,minimum:5,pactSlot:true,once:true},
 "sculptor-flesh":{name:"Scultore della Carne",spell:"Metamorfosi",tier:4,minimum:7,pactSlot:true,once:true},
 "minions-chaos":{name:"Servitori del Caos",spell:"Evoca Elementale",tier:5,minimum:9,pactSlot:true,once:true},
 lifedrinker:{name:"Succhiavita",minimum:12,pact:"blade",note:"Danno necrotico extra pari al modificatore di Carisma (minimo 1) per colpo con l’arma del patto."},
 "whispers-grave":{name:"Sussurri dalla Tomba",spell:"Parlare con i Morti",tier:3,minimum:9},
 "bewitching-whispers":{name:"Sussurri Stregati",spell:"Compulsione",tier:4,minimum:7,pactSlot:true,once:true},
 "visions-realms":{name:"Visione dei Reami Lontani",spell:"Occhio Arcano",tier:4,minimum:15},
 "witch-sight":{name:"Vista Stregata",minimum:15,note:"Forma autentica di mutaforma e creature camuffate magicamente visibili entro 9 m."},
 "voice-chain":{name:"Voce del Signore delle Catene",pact:"chain",note:"Comunicazione e sensi attraverso il famiglio sullo stesso piano; puoi parlarvi con la tua voce."},
 "aspect-moon":{name:"Aspetto della Luna",pact:"tome",note:"Nessun sonno necessario; otto ore di attività leggera valgono come riposo lungo."},
 "gift-depths":{name:"Dono delle Profondità",spell:"Respirare Sott’Acqua",tier:3,minimum:5,once:true,note:"Respiri sott’acqua; velocità di nuoto uguale a quella sul terreno."},
 "tricksters-escape":{name:"Fuga dell’Ingannatore",spell:"Libertà di Movimento",tier:4,minimum:7,selfOnly:true,once:true},
 "lance-lethargy":{name:"Lancia della Letargia",cantrip:"Deflagrazione Occulta"},
 "grasp-hadar":{name:"Stretta di Hadar",cantrip:"Deflagrazione Occulta"},
 "shroud-shadow":{name:"Sudario delle Ombre",spell:"Invisibilità",tier:2,minimum:15},
 "gift-ever-living":{name:"Dono degli Imperituri",pact:"chain",note:"Dadi per recuperare PF massimizzati mentre il famiglio si trova entro 30 m."},
 "eldritch-smite":{name:"Punizione Occulta",minimum:5,pact:"blade",note:"Una volta per turno, slot del Patto: 1d8 più 1d8 per livello del Patto, danni da forza; puoi rendere prono un bersaglio Enorme o inferiore."},
 "eldritch-mind":{name:"Mente Occulta",note:"Vantaggio ai TS Costituzione per mantenere la concentrazione."},
 "undying-servitude":{name:"Schiavitù Immortale",spell:"Animare Morti",tier:3,minimum:5,once:true},
 "gaze-two-minds":{name:"Sguardo delle Due Menti",note:"Tocca un umanoide consenziente, condividi i sensi fino alla fine del prossimo turno; sei cieco e sordo rispetto ai tuoi sensi."},
 "one-shadows":{name:"Tutt’Uno con le Ombre",minimum:5,note:"Azione nella penombra o oscurità: invisibile finché non ti muovi o agisci."},
 "cloak-flies":{name:"Mantello di Mosche",minimum:5,note:"Azione bonus, aura 1,5 m, danno da veleno agli altri a inizio turno; vantaggio Intimidire, svantaggio alle altre prove di Carisma."},
 "ghost-gaze":{name:"Sguardo Fantasma",minimum:7,note:"Azione, concentrazione fino a un minuto; vista attraverso oggetti e scurovisione entro 9 m."},
 "maddening-hex":{name:"Sortilegio della Pazzia",minimum:5,curse:true,note:"Azione bonus, danno psichico a bersaglio maledetto e creature scelte vicine."},
 "relentless-hex":{name:"Sortilegio Implacabile",minimum:7,curse:true,note:"Azione bonus, teletrasporto fino a 9 m vicino al bersaglio maledetto visibile."},
 "tomb-levistus":{name:"Tomba di Levistus",minimum:5,note:"Reazione quando subisci danni: 10 PF temporanei per livello Warlock; poi immobilità, incapacità e vulnerabilità al fuoco fino alla fine del prossimo turno."},
 "rebuke-talisman":{name:"Castigo del Talismano",pact:"talisman",note:"Reazione quando è colpito chi indossa il talismano: danni psichici pari al bonus competenza e spinta fino a 3 m."},
 "protection-talisman":{name:"Protezione del Talismano",minimum:7,pact:"talisman",note:"D4 dopo un tiro salvezza fallito del portatore; bonus competenza utilizzi per riposo lungo."},
 "bond-talisman":{name:"Legame del Talismano",minimum:12,pact:"talisman",note:"Azione: teletrasporto presso l’altro portatore sullo stesso piano; bonus competenza utilizzi per riposo lungo."},
 "far-scribe":{name:"Scrittura Lontana",minimum:5,pact:"tome",spell:"Inviare",tier:3,namedScribe:true},
 "gift-protectors":{name:"Dono del Protettore",minimum:9,pact:"tome",note:"Nomi fino al bonus competenza; una creatura iscritta che scende a 0 PF senza morire resta a 1 PF, una volta per riposo lungo condivisa."},
 "investment-chain":{name:"Investitura del Signore delle Catene",pact:"chain",note:"Famiglio: volo o nuoto 12 m, attacchi magici, CD del Warlock, comando di attacco bonus e reazione per resistenza."},
};
const spellLevel=c=>{const m=String(c?.attributes?.livello??c?.attributes?.level??"").trim().match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/i);return m?Number(m[1]):null;};
const keyName=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const cursePrereq=(a,refs)=>names(a,refs).includes("sortilegio")||gameClassContexts(a,refs).some(c=>c.id==="warlock"&&c.edition==="2014"&&["lama del sortilegio","hexblade"].includes(c.sub))||(Array.isArray(a.suppliche_conosciute)&&a.suppliche_conosciute.includes("sign-ill-omen"));
const level=(a,refs)=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014")?.level??0;
const learnedSpells=a=>Array.isArray(a.incantesimi)?a.incantesimi:typeof a.incantesimi==="string"?a.incantesimi.split(/[,;\n]/):[];
const names=(a,refs)=>[...learnedSpells(a),...(Array.isArray(a.trucchetti)?a.trucchetti:typeof a.trucchetti==="string"?a.trucchetti.split(/[,;\n]/):[]),...tomeCantrips(a,refs)].map(s=>norm(typeof s==="string"?s:s?.nome||s?.name));
export function invocationClassLimit(a,refs=[]){const l=level(a,refs);return l>=18?8:l>=15?7:l>=12?6:l>=9?5:l>=7?4:l>=5?3:l>=2?2:0;}
export function invocationLimit(a,refs=[]){return invocationClassLimit(a,refs)+(gameClassContexts(a,refs).some(c=>c.edition==="2014")&&martialTalent(a,"eldritch-adept")?1:0);}
export function classKnownInvocations(a,refs=[]){
 if(!invocationClassLimit(a,refs))return [];
 const rows=a.suppliche_conosciute??[];
 if(!Array.isArray(rows)||new Set(rows).size!==rows.length||rows.some(k=>!Object.hasOwn(defs,k)))throw Error("Suppliche salvate non riconosciute.");
 return rows.slice(0,invocationClassLimit(a,refs)).filter(k=>level(a,refs)>=(defs[k].minimum??2)&&(!defs[k].pact||warlockPact(a,refs)===defs[k].pact)&&(!defs[k].cantrip||names(a,refs).includes(norm(defs[k].cantrip)))&&(!defs[k].curse||cursePrereq(a,refs)));
}
const featPrerequisite=(a,key,refs=[])=>{
 const d=defs[key];if(!d)return false;
 const l=level(a,refs),anyPrerequisite=Boolean(d.minimum||d.pact||d.cantrip||d.curse);
 if(!anyPrerequisite)return true;
 return Boolean(l&&l>=(d.minimum??1)&&(!d.pact||warlockPact(a,refs)===d.pact)&&(!d.cantrip||names(a,refs).includes(norm(d.cantrip)))&&(!d.curse||cursePrereq(a,refs)));
};
export function featInvocationOptions(a,catalog,refs=[]){
 if(catalog?.edition!=="2014"||!classSpellcasting(a,refs).length)return [];
 const base=classKnownInvocations(a,refs);
 return (catalog.invocations||[]).filter(r=>r.source?.edition==="2014"&&Object.hasOwn(defs,r.key)&&featPrerequisite(a,r.key,refs)&&!base.includes(r.key)).map(r=>({...r,...defs[r.key]}));
}
export function knownFeatInvocation(a,refs=[]){
 const row=martialTalent(a,"eldritch-adept");
 return row?.supplica&&featPrerequisite(a,row.supplica,refs)&&!classKnownInvocations(a,refs).includes(row.supplica)?row.supplica:null;
}
export function knownInvocations(a,refs=[]){const base=classKnownInvocations(a,refs),feat=knownFeatInvocation(a,refs);return feat?[...base,feat]:base;}
export function selectFeatInvocation(a,catalog,key,refs=[]){
 const row=martialTalent(a,"eldritch-adept"),level=Number(a.livello);
 if(!row||!featInvocationOptions(a,catalog,refs).some(r=>r.key===key)||knownFeatInvocation(a,refs)===key||row.supplica&&!(level>Number(row.supplica_livello)))throw Error("Adepto Occulto: scegli una supplica consentita; sostituzione quando guadagni un livello.");
 return {...updateMartialTalent(a,"eldritch-adept",{supplica:key,supplica_livello:level}),...(row.supplica==="investment-chain"?retireFamiliarInvestment(a):{})};
}
export function invocationOptions(a,catalog,refs=[]){
 if(catalog?.edition!=="2014")return [];
 return (catalog.invocations||[]).filter(r=>r.source?.edition==="2014"&&Object.hasOwn(defs,r.key)&&level(a,refs)>=(defs[r.key].minimum??2)&&(!defs[r.key].pact||warlockPact(a,refs)===defs[r.key].pact)&&(!defs[r.key].cantrip||names(a,refs).includes(norm(defs[r.key].cantrip)))&&(!defs[r.key].curse||cursePrereq(a,refs))).map(r=>({...r,...defs[r.key]}));
}
export function learnInvocation(a,catalog,key,refs=[]){
 const known=classKnownInvocations(a,refs);
 if(known.length>=invocationClassLimit(a,refs)||knownInvocations(a,refs).includes(key)||!invocationOptions(a,catalog,refs).some(r=>r.key===key))throw Error("Supplica non disponibile: verifica livello, prerequisiti e scelte.");
 return {suppliche_conosciute:[...known,key]};
}
export function invocationSpell(a,card,refs=[]){
 if(!card||card.type!=="spell")return null;
 const matches=knownInvocations(a,refs).filter(k=>defs[k].spell&&defs[k].tier===spellLevel(card)&&[defs[k].spell,...(defs[k].aliases??[])].some(n=>keyName(n)===keyName(card.name)));
 return matches.length===1?{...defs[matches[0]],key:matches[0]}:null;
}
export function invocationEffect(a,card,refs=[]){
 const learned=knownInvocations(a,refs),notes=[];
 if(norm(card?.name)==="deflagrazione occulta"){
  const car=gameNumber(a.car,30);
  if(learned.includes("agonizing")&&car!==null)notes.push("Deflagrazione Agonizzante: "+(Math.floor((car-10)/2)>=0?"+":"")+Math.floor((car-10)/2)+" ai danni di ogni raggio che colpisce.");
  if(learned.includes("spear"))notes.push("Lancia Occulta: gittata 90 m.");
  if(learned.includes("repelling"))notes.push("Deflagrazione Respingente: puoi spingere il bersaglio fino a 3 m per colpo.");
  if(learned.includes("lance-lethargy"))notes.push("Lancia della Letargia: una volta nel tuo turno, velocità del bersaglio −3 m fino alla fine del tuo prossimo turno.");
  if(learned.includes("grasp-hadar"))notes.push("Stretta di Hadar: una volta nel tuo turno puoi avvicinare il bersaglio di 3 m.");
 }
 return notes.join(" ");
}
export const invocationLabel=k=>defs[k]?.name||k;

// Persistent, bounded invocation usage. Do not mix it with manual resource
// counters or an ordinary spell slot; a short rest restores only Pact Magic.
export function invocationState(a={}){
 const s=a.suppliche_gioco;if(s==null)return {version:1,used:[],chains:[]};
 if(s.version!==1||!Array.isArray(s.used)||new Set(s.used).size!==s.used.length||s.used.some(k=>!defs[k]?.once)||!Array.isArray(s.chains)||s.chains.length>100||new Set(s.chains.map(keyName)).size!==s.chains.length||s.chains.some(t=>typeof t!=="string"||!t.trim()||t.length>100))throw Error("Registro delle suppliche non valido.");
 return s;
}
export function invocationPactSlot(a,required=1,refs=[]){
 const l=level(a,refs);if(!l)return null;
 const tier=Math.min(5,Math.ceil(l/2)),expected=l===1?1:l<11?2:l<17?3:4;
 const found=gameSlots(a).filter(r=>r.recovery==="breve"&&Number(r.level)===tier&&r.total===expected&&r.used<r.total&&tier>=required&&[undefined,null,"tf:pact"].includes(a.slot_incantesimi[r.index]?.origine));
 return found.length===1?found[0]:null;
}
export function invocationCastPlan(a,card,options={}){
 if(options.invocation!==true)return null;
 const i=invocationSpell(a,card,options.sourceRefs);if(!i)throw Error("Supplica non conosciuta o incantesimo non compatibile.");
 if(options.specialCast||options.arcanum||options.ritual||options.bladesingerCantrip)throw Error("Non combinare la supplica con un'altra fonte di lancio.");
 const state=invocationState(a);
 if(i.once&&state.used.includes(i.key))throw Error("Utilizzo della supplica esaurito fino al riposo lungo.");
 if(i.key==="armor"&&equipmentState(a)?.armor)throw Error("Armatura Magica: occorre non indossare armature.");
 if(i.selfOnly&&options.invocationSelf===false)throw Error("Questa supplica può bersagliare soltanto te stesso.");
 let target=null,message=null,scribeDelivery=null;
 if(i.perTarget){const t=options.invocationTarget??{},name=String(t.name??"").trim();if(!name||name.length>100||!["celestiale","immondo","elementale"].includes(t.kind)||t.inRange!==true||t.visible!==true)throw Error("Catene di Carceri: scegli un celestiale, immondo o elementale visibile e in gittata.");if(state.chains.some(n=>keyName(n)===keyName(name)))throw Error("Questo bersaglio è già stato scelto per Catene di Carceri; serve un riposo lungo.");if(state.chains.length>=100)throw Error("Registro bersagli pieno.");target=name;}
 if(i.namedScribe){const name=String(options.invocationTarget?.name??"").trim();message=options.invocationTarget?.message;if(!scribeTarget(a,name,options.sourceRefs)||!validScribeMessage(message))throw Error("Scrittura Lontana: creatura iscritta e messaggio scritto di massimo 25 parole.");target=name;message=message.trim();scribeDelivery=scribeDeliveryPlan(options.invocationTarget);}
 const slot=i.pactSlot?invocationPactSlot(a,i.tier,options.sourceRefs):null;if(i.pactSlot&&!slot)throw Error("Serve uno slot verificato di Magia del Patto disponibile.");
 let temp=null,tempReplace=false;if(i.key==="vigor"){const d=gameNumber(options.invocationTempRoll,4),choice=options.invocationTempChoice??"auto",current=gameVitals(a).temporary;if(!d||!["auto","keep","replace"].includes(choice))throw Error("Vigore Immondo: registra il d4 reale e la scelta dei PF temporanei.");temp=d+4;tempReplace=current===0||choice==="replace"||choice==="auto"&&temp>=current;}
 return {invocation:i,slot,level:slot?Number(slot.level):i.tier,target,temp,tempReplace,message,scribeDelivery};
}
export function spendInvocation(a,plan,refs=[]){
 if(!plan)return {};
 const s=invocationState(a),i=plan.invocation,patch={};
 if(plan.slot)Object.assign(patch,changeSlot(a,plan.slot.index,1));
 if(i.once||i.perTarget)patch.suppliche_gioco={...s,used:i.once?[...s.used,i.key]:s.used,chains:i.perTarget?[...s.chains,plan.target]:s.chains};
 if(i.namedScribe)Object.assign(patch,recordScribeWrite(a,{target:plan.target,message:plan.message,...plan.scribeDelivery},refs));
 if(plan.temp!==null&&plan.tempReplace)Object.assign(patch,changeVitals(a,"temporary",plan.temp));
 return patch;
}
export function restInvocations(a,rest){return rest==="lungo"&&a.suppliche_gioco!=null?{suppliche_gioco:{version:1,used:[],chains:[]}}:{};}
export function invocationSkills(a,refs=[]){return knownInvocations(a,refs).includes("beguiling-influence")?["Inganno","Persuasione"]:[];}
export function invocationNote(k){return defs[k]?.note??(defs[k]?.spell?`${defs[k].spell} · ${defs[k].pactSlot?"slot del Patto": "senza slot"}${defs[k].once?" · una volta/riposo lungo":""}${defs[k].perTarget?" · una volta per bersaglio/riposo lungo":""}${defs[k].selfOnly?" · su di te":""}`:"");}
export function agonizingBeamBonus(a,card,refs=[],dynamic){const score=effectiveAbilityScore(a,"car",dynamic);return keyName(card?.name)==="deflagrazione occulta"&&spellLevel(card)===0&&knownInvocations(a,refs).includes("agonizing")&&score!==null?Math.floor((score-10)/2):0;}
export function lifedrinkerBonus(a,weapon,refs=[],dynamic){const score=effectiveAbilityScore(a,"car",dynamic);return weapon?.pactWeapon===true&&knownInvocations(a,refs).includes("lifedrinker")&&score!==null?Math.max(1,Math.floor((score-10)/2)):0;}

// Replacement is earned on an actual Warlock class level, not total level.
export function invocationReplacementGrant(before,after,refs=[]){const old=level(before,refs),next=level(after,refs);return old>=2&&next===old+1?{suppliche_sostituzione_livello:next}:{};}
export function invocationReplacementAvailable(a,refs=[]){return level(a,refs)>=3&&Number(a.suppliche_sostituzione_livello)===level(a,refs)&&classKnownInvocations(a,refs).length>0;}
export function replaceInvocation(a,catalog,oldKey,newKey,refs=[]){const rows=classKnownInvocations(a,refs);if(!invocationReplacementAvailable(a,refs)||!rows.includes(oldKey)||knownInvocations(a,refs).includes(newKey)||!invocationOptions(a,catalog,refs).some(r=>r.key===newKey))throw Error("Sostituzione: un'unica supplica quando avanzi effettivamente da Warlock.");return {suppliche_conosciute:rows.map(k=>k===oldKey?newKey:k),suppliche_sostituzione_livello:null,...(oldKey==="investment-chain"?retireFamiliarInvestment(a):{})};}
