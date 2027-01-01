import {elapsedActivityPatch} from "./characterLivingCards";
import {equipmentState,inEquipmentInventory} from "./characterEquipment";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {gameClassContexts,classState,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {knownInvocations} from "./warlockInvocations";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const list=value=>Array.isArray(value)?value:typeof value==="string"?value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
const levelOf=card=>{const s=String(card?.attributes?.livello??card?.spellLevel??"").trim().toLowerCase();return s==="trucchetto"?0:/^\d$/.test(s)?Number(s):null;};
const nameOf=r=>typeof r==="string"?r:r?.nome??r?.name;
export const pactDefinitions=[{id:"chain",name:"Patto della Catena"},{id:"blade",name:"Patto della Lama"},{id:"tome",name:"Patto del Tomo"},{id:"talisman",name:"Patto del Talismano"}];
export function warlockPactLevel(a,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014")?.level??0;}
export function warlockPact(a,refs=[]){
 if(warlockPactLevel(a,refs)<3)return null;
 const saved=classState(a).items["warlock-pact"]??[];
 if(saved.length>1||saved.some(k=>!pactDefinitions.some(d=>d.id===k)))throw Error("Dono del Patto salvato non riconosciuto.");
 return saved[0]??null;
}
export function pactOptions(a,catalog,refs=[]){
 if(warlockPactLevel(a,refs)<3||catalog?.edition!=="2014")return [];
 return pactDefinitions.filter(d=>d.id!=="talisman"||(catalog.featureInventory||[]).some(r=>key(r.name)==="patto del talismano"&&r.source?.edition==="2014"));
}
export function chooseWarlockPact(a,catalog,id,refs=[]){
 if(warlockPact(a,refs)||!pactOptions(a,catalog,refs).some(d=>d.id===id))throw Error("Dono del Patto non disponibile o già scelto.");
 const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,"warlock-pact":[id]}}};
}
// PHB pp.115–116: Find Familiar is learned without counting toward
// ordinary known spells and can be cast normally or as a ritual.
export function isChainFamiliar(a,card,options={}){
 return warlockPact(a,options.sourceRefs)==="chain"&&levelOf(card)===1&&["trova famiglio","find familiar"].includes(key(card?.name))&&(!options.catalog||Boolean(ritualReference(card,options.catalog)));
}
const tomeStateKey="warlock-tome-presence",talismanStateKey="warlock-talisman-wearer";
export function tomeBookPresence(a,refs=[]){
 if(warlockPact(a,refs)!=="tome")return null;const rows=classState(a).items[tomeStateKey]??[];
 if(rows.length>1||rows.some(k=>!["carried","away","lost","destroyed"].includes(k)))throw Error("Presenza del Libro delle Ombre non riconosciuta.");return rows[0]??"carried";
}
export const tomeBookCarried=(a,refs=[])=>tomeBookPresence(a,refs)==="carried";
const objectPatch=(a,k,val)=>{const s=classState(a),items={...s.items,[k]:[val]};if(k===talismanStateKey&&(val!=="other"||s.items[k]?.[0]!=="other"))delete items["warlock-talisman-holder"];return {privilegi_classe_gioco:{...s,items}};};
export function setTomeBookPresence(a,presence,refs=[]){const old=tomeBookPresence(a,refs);if(!old||["lost","destroyed"].includes(old)||!["carried","away","lost"].includes(presence))throw Error("Libro delle Ombre: registra il ritrovamento o il rituale di sostituzione.");return objectPatch(a,tomeStateKey,presence);}
// Lost originals may be found until replaced. A destroyed original cannot return.
export function recoverPactObject(a,refs=[]){const pact=warlockPact(a,refs),k=pact==="tome"?tomeStateKey:talismanStateKey,old=pact==="tome"?tomeBookPresence(a,refs):pact==="talisman"?talismanWearer(a,refs):null;if(old!=="lost")throw Error("Solo un oggetto effettivamente smarrito può essere ritrovato.");return objectPatch(a,k,pact==="tome"?"carried":"away");}
function clearDestroyedTomePages(a){const s=a.suppliche_azioni_gioco;return s?{suppliche_azioni_gioco:{...s,scribe:[],protector:[],scribeMessages:[]}}:{};}
export function replacePactObject(a,{minutes,completed,alreadyTracked=false}={},refs=[]){const pact=warlockPact(a,refs),k=pact==="tome"?tomeStateKey:talismanStateKey,old=pact==="tome"?tomeBookPresence(a,refs):pact==="talisman"?talismanWearer(a,refs):null,m=Number(minutes);if(!["lost","destroyed"].includes(old)||completed!==true||String(minutes??"").trim()===""||!Number.isInteger(m)||m<60||m>99999||typeof alreadyTracked!=="boolean"||classIncapacitated(a))throw Error("Serve il rituale effettivamente completato di almeno un’ora per sostituire l’oggetto perduto.");const time=alreadyTracked?{}:elapsedActivityPatch(a,m*10),actor={...a,...time};return {...time,...objectPatch(actor,k,pact==="tome"?"carried":"away"),...(pact==="tome"?clearDestroyedTomePages(actor):{})};}
export function endPactObjectsOnDeath(a,refs=[]){const p=warlockPact(a,refs);if(p==="tome")return {...objectPatch(a,tomeStateKey,"destroyed"),...clearDestroyedTomePages(a)};if(p==="talisman")return objectPatch(a,talismanStateKey,"destroyed");if(p==="blade"){if(pactBladeBinding(a,refs))return releasePactBladeLink(a,{reason:"death"},refs);const s=classState(a);return {...bladePositionPatch(null),privilegi_classe_gioco:{...s,items:{...s.items,"warlock-pact-blade":[]}}};}return {};}
function verifiedCantrip(card,catalog){
 return levelOf(card)===0&&catalog?.edition==="2014"&&(catalog.baseSpellAccess||[]).some(r=>key(r.name)===key(card?.name)&&r.spellLevel===0&&r.classes?.length);
}
export function tomeCantrips(a,refs=[]){
 if(warlockPact(a,refs)!=="tome")return [];
 return [...new Set(classState(a).items["warlock-tome-cantrips"]??[])].slice(0,3);
}
export function isTomeCantrip(a,card,options={}){
 return tomeBookCarried(a,options.sourceRefs)&&levelOf(card)===0&&tomeCantrips(a,options.sourceRefs).includes(key(card?.name))&&(options.catalog?verifiedCantrip(card,options.catalog):true);
}
export function tomeCantripAvailable(a,card,options={}){
 return tomeBookCarried(a,options.sourceRefs)&&verifiedCantrip(card,options.catalog)&&tomeCantrips(a,options.sourceRefs).length<3&&!tomeCantrips(a,options.sourceRefs).includes(key(card.name))&&!list(a.incantesimi).concat(list(a.trucchetti)).some(r=>key(nameOf(r))===key(card.name)&&(typeof r==="string"||!r.classe_incantatrice||r.classe_incantatrice==="warlock"));
}
export function learnTomeCantrip(a,card,options={}){
 if(!tomeCantripAvailable(a,card,options))throw Error("Trucchetto del Tomo non disponibile o scelte esaurite.");
 const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,"warlock-tome-cantrips":[...tomeCantrips(a,options.sourceRefs),key(card.name)]}}};
}
const ritualReference=(card,catalog)=>{
 const level=levelOf(card);
 if(!level||catalog?.edition!=="2014")return null;
 const rows=[...(catalog.baseSpells||[]),...(catalog.subclassSpells||[])].filter(r=>key(r.name)===key(card.name)&&levelOf(r)===level);
 const yes=r=>r.attributes?.rituale===true||["si","true","yes"].includes(key(r.attributes?.rituale));
 const no=r=>r.attributes?.rituale===false||["no","false"].includes(key(r.attributes?.rituale));
 return rows.some(no)?null:rows.find(yes)??null;
};
function ritualRecords(a){
 return list(a.incantesimi).filter(r=>r&&typeof r==="object"&&r.classe_incantatrice==="warlock"&&r.preparato===false&&["ritual-free","ritual-copy"].includes(r.origine_pattoo)&&Number.isInteger(r.livello_incantesimo)&&r.livello_incantesimo>0);
}
export function tomeRitualPlan(a,card,options={}){
 if(!tomeBookCarried(a,options.sourceRefs)||!knownInvocations(a,options.sourceRefs).includes("ancient-secrets"))return null;
 const ref=ritualReference(card,options.catalog),level=levelOf(card),cap=Math.ceil(warlockPactLevel(a,options.sourceRefs)/2);
 if(!ref||level>cap)return null;
 const rows=ritualRecords(a),already=rows.some(r=>key(nameOf(r))===key(card.name)&&r.livello_incantesimo===level);
 const freeUsed=rows.filter(r=>r.origine_pattoo==="ritual-free"&&r.livello_incantesimo===1).length;
 const copiedGold=rows.filter(r=>r.origine_pattoo==="ritual-copy").reduce((n,r)=>Number.isFinite(Number(r.copia_rituale?.mo))?n+Math.max(0,Number(r.copia_rituale.mo)):n,0);
 return {already,canFree:level===1&&freeUsed<2,freeUsed,level,hours:2*level,gp:50*level,copiedGold};
}
export function learnTomeRitual(a,card,options={}){
 const plan=tomeRitualPlan(a,card,options),mode=options.ritualOrigin??"ritual-free",alreadyTracked=options.alreadyTracked??false;
 const enough=(v,min)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=min;
 if(!plan||plan.already||!["ritual-free","ritual-copy"].includes(mode)||mode==="ritual-free"&&!plan.canFree||mode==="ritual-copy"&&(options.copyCompleted!==true||options.sourceFound!==true||!enough(options.hours,plan.hours)||!enough(options.cost,plan.gp)||!Number.isSafeInteger(Number(options.hours)*600)||typeof alreadyTracked!=="boolean"||classIncapacitated(a)))throw Error("Libro degli Antichi Segreti: rituale verificato, per la copia il testo effettivamente trovato, tempo e costo degli inchiostri completati.");
 const time=mode==="ritual-copy"&&!alreadyTracked?elapsedActivityPatch(a,Number(options.hours)*600):{};
 return {...time,incantesimi:[...list(a.incantesimi),{nome:card.name,classe_incantatrice:"warlock",livello_incantesimo:plan.level,preparato:false,prepared:false,origine_pattoo:mode,...(mode==="ritual-copy"?{copia_rituale:{ore:Number(options.hours),mo:Number(options.cost)}}:{}),...(card.referenceOnly&&card.reference_ids?.[0]?{reference_id:card.reference_ids[0]}:{card_id:card.id})}]};
}
// PHB pp.118–119: knowing a Warlock ritual normally also grants ritual
// casting through Ancient Secrets; a spell known only by another class does not.
export function knownWarlockRitual(a,card,options={}){
 if(!tomeBookCarried(a,options.sourceRefs)||!knownInvocations(a,options.sourceRefs).includes("ancient-secrets")||!ritualReference(card,options.catalog))return false;
 const contexts=gameClassContexts(a,options.sourceRefs),single=contexts.length===1&&contexts[0].id==="warlock",level=levelOf(card);
 return list(a.incantesimi).some(r=>key(nameOf(r))===key(card.name)&&(typeof r==="string"?single:r&&r.preparato!==false&&r.prepared!==false&&(Number(r.livello_incantesimo)===level||r.livello_incantesimo==null)&&(r.classe_incantatrice==="warlock"||!r.classe_incantatrice&&single)));
}
export function pactRitualAvailable(a,card,options={}){
 if(!card||!ritualReference(card,options.catalog))return false;
 return isChainFamiliar(a,card,options)||Boolean(tomeRitualPlan(a,card,options)?.already)||knownWarlockRitual(a,card,options);
}

export function talismanWearer(a,refs=[]){
 if(warlockPact(a,refs)!=="talisman")return null;
 const stored=classState(a).items["warlock-talisman-wearer"]??[];
 if(stored.length>1||stored.some(k=>!["self","other","away","lost","destroyed"].includes(k)))throw Error("Portatore del talismano non riconosciuto.");
 return stored[0]??"self";
}
export function setTalismanWearer(a,wearer,refs=[]){
 if(!talismanWearer(a,refs)||["lost","destroyed"].includes(talismanWearer(a,refs))||!["self","other","away","lost"].includes(wearer))throw Error("Talismano non disponibile.");
 return objectPatch(a,talismanStateKey,wearer);
}
// A single physical talisman can only benefit the creature actually wearing
// it. An old save with “other” but no name needs identification before use.
export function talismanHolder(a,refs=[]){if(talismanWearer(a,refs)!=="other")return null;const rows=classState(a).items["warlock-talisman-holder"]??[];if(rows.length>1||rows.some(v=>!validText(v,100)))throw Error("Portatore del talismano non riconosciuto.");return rows[0]??null;}
export function setTalismanHolder(a,{name}={},refs=[]){if(talismanWearer(a,refs)!=="other"||!validText(name,100))throw Error("Registra il nome della creatura che indossa realmente il talismano.");const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,"warlock-talisman-holder":[name.trim()]}}};}
export function talismanHolderMatches(a,name,refs=[]){const holder=talismanHolder(a,refs);return Boolean(holder&&typeof name==="string"&&norm(holder)===norm(name));}
export function resolveExternalTalisman(a,{holder,total,dc,die}={},refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id==="talisman"),n=Number(total),target=Number(dc),d=Number(die);
 if(!talismanHolderMatches(a,holder,refs)||!f||featurePool(a,f).available<1)throw Error("Talismano non disponibile per un altro portatore.");
 if(total==null||dc==null||die==null||total===""||dc===""||die===""||!Number.isInteger(n)||!Number.isInteger(target)||target<1||target>99||n>=target||!Number.isInteger(d)||d<1||d>4)throw Error("Registra una prova fallita e il d4 reale.");
 return {patch:adjustClassPool(a,f,1),total:n+d,success:n+d>=target};
}

// PHB p.115: a physical magic weapon can be bound by an actual one-hour
// ritual with it in hand, except artifacts and sentient weapons. The same
// card returns from the extradimensional space; no new inventory item.
function validText(v,max){return typeof v==="string"&&v.trim().length>0&&v.length<=max;}
export function pactBladeBinding(a,refs=[]){
 if(warlockPact(a,refs)!=="blade")return null;const b=a.arma_patto_legata_gioco;if(b==null)return null;
 if(b.version!==1||!validText(b.baseId,160)||!validText(b.sourceId,160)||!validText(b.card?.card_id,160)||!validText(b.card?.name,300)||!["weapon","item"].includes(b.card?.type))throw Error("Vincolo dell’arma del Patto non riconosciuto.");return b;
}
const bindingPatch=b=>({arma_patto_legata_gioco:b});
const baseWeapons2014=catalog=>catalog?.edition==="2014"?(catalog.weapons??[]).filter(w=>w.source?.edition==="2014"&&typeof w.id==="string"):[];
export function pactBladeBindingCandidates(a,catalog,dynamic,refs=[]){
 if(warlockPact(a,refs)!=="blade"||dynamic?.status!=="ready")return [];const held=equipmentState(a),b=pactBladeBinding(a,refs);
 const weapons=baseWeapons2014(catalog);
 return (dynamic.rows??[]).filter(r=>r.kind==="weapon"&&["main","off"].includes(r.slot)&&held[r.slot]?.card_id===r.card_id&&r.pactReference?.magic===true&&r.pactReference.artifact!==true&&r.pactReference.sentient!==true&&r.card_id!==b?.card.card_id).map(r=>{
  const named=weapons.find(w=>key(w.name)===key(r.name)),specified=r.pactReference.actualBaseName;
  const forms=weapons.filter(w=>r.pactReference.anyWeapon?(!named||key(w.name)===key(named.name))&&(!specified||key(w.name)===key(specified)):key(w.name)===key(r.pactReference.baseName));
  return {...r,forms,needsArtifact:r.pactReference.artifact!==false,needsSentient:r.pactReference.sentient!==false};
 }).filter(r=>r.forms.length);
}
const ritualDone=(minutes,completed)=>completed===true&&String(minutes??"").trim()!==""&&Number.isInteger(Number(minutes))&&Number(minutes)>=60;
const releaseEvent=(b,r,reason)=>b?{arma_patto_evento_gioco:{kind:"released",name:b.card.name,atFeet:r?.presence==="gone",reason}}:{};
export function bindPactBlade(a,catalog,dynamic,{cardId,baseId,minutes,completed,nonArtifact,nonSentient}={},refs=[]){
 const r=pactBladeBindingCandidates(a,catalog,dynamic,refs).find(x=>x.card_id===cardId),w=r?.forms.find(x=>x.id===baseId);
 if(!r||!w||!ritualDone(minutes,completed)||r.needsArtifact&&nonArtifact!==true||r.needsSentient&&nonSentient!==true||classIncapacitated(a))throw Error("Impugna un’arma magica verificata, né artefatto né senziente, e completa il rituale di un’ora.");
 const prior=pactBladeBinding(a,refs),position=pactBladePosition(a,refs),s=classState(a),card={...equipmentState(a)[r.slot]};
 const inventory=a.equipaggiamento,exists=inEquipmentInventory(a,{id:card.card_id,name:card.name,reference_ids:[r.pactReference.id]});
 let inv={};if(!exists){if(Array.isArray(inventory)||inventory==null)inv.equipaggiamento=[...(inventory??[]),{card_id:card.card_id,nome:card.name,reference_id:r.pactReference.id}];else if(typeof inventory==="string")inv.equipaggiamento=[inventory.trim(),card.name].filter(Boolean).join("\n");else throw Error("Inventario non riconosciuto: registra prima l’arma posseduta.");}
 return {...inv,...bindingPatch({version:1,baseId:w.id,sourceId:r.pactReference.id,card}),...bladePositionPatch({version:1,id:w.id,presence:"held",distance:0,remaining:null}),privilegi_classe_gioco:{...s,items:{...s.items,"warlock-pact-blade":[w.id,r.slot]}},...releaseEvent(prior,position,"rebound")};
}
export function releasePactBladeLink(a,{minutes,completed,reason="ritual"}={},refs=[]){
 const b=pactBladeBinding(a,refs);if(!b)throw Error("Non c’è un’arma magica vincolata.");
 if(reason==="ritual"&&(!ritualDone(minutes,completed)||classIncapacitated(a))||!["ritual","death","pact-change"].includes(reason))throw Error("Completa il rituale di un’ora per spezzare il vincolo.");
 const r=pactBladePosition(a,refs),s=classState(a);
 return {...bindingPatch(null),...bladePositionPatch(null),...releaseEvent(b,r,reason),privilegi_classe_gioco:{...s,items:{...s.items,"warlock-pact-blade":[]}}};
}
export function pactBladeOptions(a,catalog,refs=[]){
 if(warlockPact(a,refs)!=="blade"||catalog?.edition!=="2014")return [];
 const bound=pactBladeBinding(a,refs);if(bound)return baseWeapons2014(catalog).filter(w=>w.id===bound.baseId);
 const improved=knownInvocations(a,refs).includes("improved-pact-weapon");
 return baseWeapons2014(catalog).filter(w=>w.category?.endsWith("_mischia")||improved&&["arco corto","arco lungo","balestra leggera","balestra pesante"].includes(key(w.name)));
}
const removeBoundFromHands=(a,b)=>{if(!b)return {};const held=equipmentState(a),next=Object.fromEntries(Object.entries(held).filter(([,v])=>v.card_id!==b.card.card_id));return {equipaggiamento_attivo:next};};
const putBoundInHand=(a,b,hand)=>({...removeBoundFromHands(a,b).equipaggiamento_attivo,[hand]:{...b.card}});
// PHB p.115: the weapon disappears after one full minute continuously
// more than 1.5 m away; it is not usable while lying outside the hand.
export function pactBladePosition(a,refs=[]){
 if(warlockPact(a,refs)!=="blade")return null;const stored=classState(a).items["warlock-pact-blade"]??[];if(!stored.length)return null;
 if(stored.length!==2||!["main","off"].includes(stored[1]))throw Error("Arma del patto salvata non riconosciuta.");
 const r=a.arma_patto_gioco;if(r==null)return {version:1,id:stored[0],presence:"held",distance:0,remaining:null};
 if(r.version!==1||r.id!==stored[0]||!["held","near","far","gone"].includes(r.presence)||r.presence==="held"&&(r.distance!==0||r.remaining!==null)||r.presence==="near"&&(!Number.isFinite(r.distance)||r.distance<0||r.distance>1.5||r.remaining!==null)||r.presence==="far"&&(!Number.isFinite(r.distance)||r.distance<=1.5||r.distance>10000||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>10)||r.presence==="gone"&&(r.distance!==null||r.remaining!==null))throw Error("Posizione dell’arma del Patto non riconosciuta.");return r;
}
const bladePositionPatch=r=>({arma_patto_gioco:r});
export function registerPactBladePosition(a,{kind,distance,hand}={},refs=[]){
 const r=pactBladePosition(a,refs),stored=classState(a).items["warlock-pact-blade"]??[],b=pactBladeBinding(a,refs);
 if(!r||r.presence==="gone"||!["drop","distance","recover"].includes(kind))throw Error("Arma del Patto non presente; evocala nuovamente.");
 if(kind==="recover"){
  if(r.presence!=="near"||!["main","off"].includes(hand)||equipmentState(a)[hand]||classIncapacitated(a))throw Error("Recupera effettivamente l’arma entro 1,5 m con una mano libera.");
  const s=classState(a);return {...bladePositionPatch({...r,presence:"held",distance:0,remaining:null}),...(b?{equipaggiamento_attivo:putBoundInHand(a,b,hand)}:{}),privilegi_classe_gioco:{...s,items:{...s.items,"warlock-pact-blade":[stored[0],hand]}}};
 }
 if(kind==="drop"&&r.presence!=="held"||kind==="distance"&&r.presence==="held"||String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>10000)throw Error("Registra la distanza effettiva dell’arma non impugnata.");
 const d=Number(distance),far=d>1.5;return {...bladePositionPatch({...r,presence:far?"far":"near",distance:d,remaining:far?(r.presence==="far"?r.remaining:10):null}),...(b&&kind==="drop"?removeBoundFromHands(a,b):{})};
}
export function elapsePactBlade(a,rounds,refs=[]){const r=pactBladePosition(a,refs);if(!r||r.presence!=="far")return {};if(!Number.isInteger(rounds)||rounds<0)throw Error("Tempo non valido.");return bladePositionPatch(r.remaining>rounds?{...r,remaining:r.remaining-rounds}:{...r,presence:"gone",distance:null,remaining:null});}
export function pactBlade(a,catalog,refs=[]){
 if(warlockPact(a,refs)!=="blade")return null;
 const stored=classState(a).items["warlock-pact-blade"]??[];
 if(!stored.length||pactBladePosition(a,refs)?.presence!=="held")return null;
 if(stored.length!==2||!["main","off"].includes(stored[1]))throw Error("Arma del patto salvata non riconosciuta.");
 const w=pactBladeOptions(a,catalog,refs).find(w=>w.id===stored[0]),b=pactBladeBinding(a,refs),held=equipmentState(a)[stored[1]];
 if(!w||(!b&&held)||(b&&held?.card_id!==b.card.card_id))return null;
 return {...w,id:"tf:pact:"+w.id,baseId:w.id,pactWeapon:true,pactSlot:stored[1],...(b?{name:b.card.name,pactBaseName:w.name,pactBoundCardId:b.card.card_id,pactBoundSourceId:b.sourceId}:{pactMagicBonus:knownInvocations(a,refs).includes("improved-pact-weapon")?1:0})};
}
export function conjurePactBlade(a,catalog,id,slot,refs=[]){
 const b=pactBladeBinding(a,refs),held=equipmentState(a)[slot];
 if(classIncapacitated(a)||!["main","off"].includes(slot)||held&&held.card_id!==b?.card.card_id||!pactBladeOptions(a,catalog,refs).some(w=>w.id===id)||actionBlock(a,"action"))throw Error("Serve un’azione libera, una mano vuota e una forma verificata dell’arma del patto.");
 const s=classState(a);
 return {...consumeTurnAction(a,"action"),...bladePositionPatch({version:1,id,presence:"held",distance:0,remaining:null}),...(b?{equipaggiamento_attivo:putBoundInHand(a,b,slot)}:{}),privilegi_classe_gioco:{...s,items:{...s.items,"warlock-pact-blade":[id,slot]}}};
}
export function dismissPactBlade(a,refs=[]){
 if(warlockPact(a,refs)!=="blade")throw Error("Patto della Lama non disponibile.");
 const b=pactBladeBinding(a,refs),r=pactBladePosition(a,refs);if(b&&r)return {...bladePositionPatch({...r,presence:"gone",distance:null,remaining:null}),...removeBoundFromHands(a,b)};
 const s=classState(a);return {...bladePositionPatch(null),privilegi_classe_gioco:{...s,items:{...s.items,"warlock-pact-blade":[]}}};
}
export function pactBladeIsHeld(a,w,refs=[]){
 if(!w?.pactWeapon||warlockPact(a,refs)!=="blade")return false;
 const saved=classState(a).items["warlock-pact-blade"]??[];
 const b=pactBladeBinding(a,refs),held=equipmentState(a)[w.pactSlot];return pactBladePosition(a,refs)?.presence==="held"&&saved[0]===w.baseId&&saved[1]===w.pactSlot&&(b?held?.card_id===b.card.card_id&&w.pactBoundCardId===b.card.card_id:!held);
}
// Read the live authoritative equipment row on every attack. An existing
// magic bonus is not increased by Improved Pact Weapon (XGtE p.57).
export function pactBladeAttackBonus(a,w,dynamic,refs=[]){
 if(!w?.pactWeapon)return {bonus:0,improved:false};
 if(!w.pactBoundCardId)return {bonus:w.pactMagicBonus??0,improved:Boolean(w.pactMagicBonus)};
 if(!pactBladeIsHeld(a,w,refs)||dynamic?.status!=="ready")throw Error("Attendi la verifica dell’arma magica del Patto effettivamente impugnata.");
 const row=dynamic.rows?.find(r=>r.card_id===w.pactBoundCardId&&r.slot===w.pactSlot&&r.pactReference?.id===w.pactBoundSourceId&&r.pactReference.magic===true);
 if(!row||row.pactReference.artifact===true||row.pactReference.sentient===true||(!row.pactReference.anyWeapon&&key(row.pactReference.baseName)!==key(w.pactBaseName))||(row.pactReference.actualBaseName&&key(row.pactReference.actualBaseName)!==key(w.pactBaseName))||!Number.isInteger(row.weaponBonus)||row.weaponBonus<0)throw Error("La carta dell’arma magica non è più verificabile.");
 const improved=!row.weaponBonus&&!row.pactReference.intrinsicBonus&&knownInvocations(a,refs).includes("improved-pact-weapon");
 return {bonus:row.weaponBonus+(improved?1:0),improved,bound:true};
}
export function pactBladeCanUseGrip(a,w,grip){
 if(!w?.pactWeapon)return true;
 return !((w.twoHanded||grip==="two")&&equipmentState(a)[w.pactSlot==="main"?"off":"main"]);
}
export function hasThirstingBlade(a,catalog,refs=[]){
 return Boolean(pactBlade(a,catalog,refs)&&knownInvocations(a,refs).includes("thirsting-blade"));
}
