import {effectiveAbilityModifier} from "./effectiveAbility";
import {requireFreeConcentration} from "./concentrationGuard";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated,optionalSpellListsEnabled} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {activeEffects,cardSpellLevel} from "./characterLivingCards";
import {equipmentState} from "./characterEquipment";
import {verifiedSpellMechanics,reviewedSpellCandidates,reviewedChoiceCards} from "./verifiedSpellMechanics";
import {spellIdentityName,spellRecordActive,spellRecordMatches,legacyAmbiguousRecord} from "./spellIdentityRules";
import {normalizeRuleName as norm} from "./transformationState";
const names={draconic:["discendenza draconica","draconic bloodline"],storm:["stregoneria della tempesta","storm sorcery"],divine:["anima divina","divine soul"]};
export function sorcererOrigin(a,kind,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="sorcerer"&&c.edition==="2014"&&names[kind]?.includes(c.sub))??null;}
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const pb=a=>2+Math.floor((Number(a.livello)-1)/4);
const cha=a=>{const n=int(a.car,1,30);return n===null?null:Math.floor((n-10)/2);};
const spend=(a,n,refs=[])=>{const f=classFeatures(a,refs).find(r=>r.id==="sorcery");if(!f||featurePool(a,f).available<n)throw Error("Punti Stregoneria della classe insufficienti.");return adjustClassPool(a,f,n);};
export const dragonElements={nero:"acido",rame:"acido",blu:"fulmine",bronzo:"fulmine",ottone:"fuoco",oro:"fuoco",rosso:"fuoco",verde:"veleno",argento:"freddo",bianco:"freddo"};
export const draconicLevel=(a,refs=[])=>sorcererOrigin(a,"draconic",refs)?.level??0;
const presenceId="tf:draconic-presence";
const emptyDragon=()=>({version:1,ancestor:null,resistance:0,wings:false,mode:null,targets:[],immune:[],last:null});
export function dragonState(a){
 const s=a.discendenza_draconica_gioco;if(s==null)return emptyDragon();
 if(s.version!==1||s.ancestor!==null&&!Object.hasOwn(dragonElements,s.ancestor)||int(s.resistance,0,600)===null||typeof s.wings!=="boolean"||s.mode!==null&&!["charm","fear"].includes(s.mode)||!Array.isArray(s.targets)||s.targets.length>100||s.targets.some(r=>!text(r))||!Array.isArray(s.immune)||s.immune.length>100||s.immune.some(r=>!text(r.target)||int(r.remaining,1,14400)===null))throw Error("Registro Discendenza Draconica non riconosciuto.");return s;
}
export function dragonPresenceActive(a,refs=[]){return !!(draconicLevel(a,refs)>=18&&!activePolymorph(a)&&a.effetti_attivi?.some(r=>r.id===presenceId&&r.concentration===true&&r.name==="Presenza Draconica"));}
export function dragonInfo(a,refs=[]){
 const c=sorcererOrigin(a,"draconic",refs);if(!c)return null;const s=dragonState(a),f=classFeatures(a,refs).find(r=>r.id==="sorcery");return {level:c.level,state:s,element:dragonElements[s.ancestor]??null,cha:cha(a),dc:cha(a)===null?null:8+pb(a)+cha(a),points:f?featurePool(a,f).available:0,presence:dragonPresenceActive(a,refs)};
}
export function chooseDragon(a,ancestor,refs=[]){const p=dragonInfo(a,refs);if(!p||p.state.ancestor||!Object.hasOwn(dragonElements,ancestor))throw Error("Scegli una volta l’antenato draconico.");return {discendenza_draconica_gioco:{...p.state,ancestor}};}
export function draconicResistance(a,refs=[]){const c=sorcererOrigin(a,"draconic",refs);return c?.level>=6&&dragonState(a).resistance>0&&!activePolymorph(a)?dragonElements[dragonState(a).ancestor]??null:null;}
export function dragonAffinityPlan(a,card,damageType,options={}){
 const c=sorcererOrigin(a,"draconic",options.sourceRefs);
 if(!c||c.level<6||!dragonElements[dragonState(a).ancestor]||!reviewedSpellCandidates(card,options.catalog).length||damageType!==dragonElements[dragonState(a).ancestor])return null;
 const n=effectiveAbilityModifier(a,"car",options.dynamic);return n===null?null:{bonus:n,element:damageType,decline:options.dragonAffinityDecline===true};
}
export function dragonResistanceCast(a,card,options={}){
 if(options.dragonResistance!==true)return {};
 const p=dragonInfo(a,options.sourceRefs),mechanics=verifiedSpellMechanics(card,options.catalog),types=mechanics?.attributes?.tipi_danno?.map(norm)??[],actual=options.metamagic==="transmuted"?[norm(options.transmuteTo)]:types;
 if(p?.level<6||!p?.element||!reviewedSpellCandidates(card,options.catalog).length||!actual.includes(p.element))throw Error("Affinità Elementale: resistenza solo durante un lancio verificato del tuo elemento.");
 return {...spend(a,1,options.sourceRefs),discendenza_draconica_gioco:{...p.state,resistance:600}};
}
export function dragonWings(a,{enable,adapted=false}={},refs=[]){
 const p=dragonInfo(a,refs),armored=Boolean(equipmentState(a).armor);
 if(!p||p.level<14||!able(a)||typeof enable!=="boolean"||enable===p.state.wings||actionBlock(a,"bonus")||enable&&armored&&adapted!==true)throw Error("Ali di Drago: azione bonus, armatura adatta alle ali se indossata.");
 return {...consumeTurnAction(a,"bonus"),discendenza_draconica_gioco:{...p.state,wings:enable}};
}
export function startDragonPresence(a,mode,refs=[]){
 requireFreeConcentration(a);
 const p=dragonInfo(a,refs);if(!p||p.level<18||!able(a)||!["charm","fear"].includes(mode)||actionBlock(a,"action"))throw Error("Presenza Draconica: azione e 5 punti stregoneria, affascina o spaventa.");
 const rows=[...activeEffects(a),{id:presenceId,kind:"spell",name:"Presenza Draconica",concentration:true,mode:"rounds",remaining_rounds:10,note:mode==="charm"?"Aura di fascino":"Aura di paura",duration_label:"Concentrazione, fino a 1 minuto"}];activeEffects({effetti_attivi:rows});
 return {...consumeTurnAction(a,"action"),...spend(a,5,refs),effetti_attivi:rows,prove_concentrazione:[],discendenza_draconica_gioco:{...p.state,mode,targets:[]}};
}
export function dragonPresenceSave(a,{target,distance,hostile,started,save,modifier,advantage="normal",second,immune=false}={},refs=[]){
 const p=dragonInfo(a,refs),s=p?.state,first=int(save,1,20),sec=int(second,1,20),bonus=int(modifier,-30,30);
 if(!p?.presence||p.dc===null||!text(target)||!dist(distance,18)||hostile!==true||started!==true||typeof immune!=="boolean"||!immune&&(first===null||bonus===null||!["normal","advantage","disadvantage"].includes(advantage)||advantage!=="normal"&&sec===null))throw Error("Presenza: creatura ostile che inizia il turno entro 18 m, TS Saggezza.");
 if(s.immune.some(r=>norm(r.target)===norm(target)))return {discendenza_draconica_gioco:{...s,last:{target,immune:true}}};
 const total=immune?null:(advantage==="advantage"?Math.max(first,sec):advantage==="disadvantage"?Math.min(first,sec):first)+bonus,success=immune||total>=p.dc,targets=s.targets.filter(t=>norm(t)!==norm(target)),exempt=s.immune;
 if(!success)targets.push(target.trim());if(targets.length>100||exempt.length>=100&&success)throw Error("Troppi bersagli registrati.");
 return {discendenza_draconica_gioco:{...s,targets,immune:success&&!immune?[...exempt,{target:target.trim(),remaining:14400}]:exempt,last:{target:target.trim(),total,success,immune}}};
}
export function elapseDragon(a,rounds){if(a.discendenza_draconica_gioco==null)return {};const s=dragonState(a);return {discendenza_draconica_gioco:{...s,resistance:Math.max(0,s.resistance-rounds),immune:s.immune.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))}};}
const emptyStorm=()=>({version:1,shareUsed:false,share:0,guests:[],weather:null,lastCast:null,lastFury:null});
export function stormSorceryState(a){
 const s=a.stregoneria_tempesta_gioco;if(s==null)return emptyStorm();
 if(s.version!==1||typeof s.shareUsed!=="boolean"||int(s.share,0,600)===null||!Array.isArray(s.guests)||s.guests.length>13||s.guests.some(r=>!text(r))||s.weather!==null&&!["rain","wind"].includes(s.weather.kind))throw Error("Registro Stregoneria della Tempesta non riconosciuto.");return s;
}
export function stormSorceryInfo(a,refs=[]){
 const c=sorcererOrigin(a,"storm",refs);return c?{level:c.level,state:stormSorceryState(a),dc:cha(a)===null?null:8+pb(a)+cha(a),shareCount:Math.max(0,3+(cha(a)??0)),heart:Math.floor(c.level/2)}:null;
}
export function stormCastPlan(a,card,time,options={}){
 const p=stormSorceryInfo(a,options.sourceRefs),v=options.stormFlight,h=options.stormHeart;
 if(!v&&!h)return null;const level=cardSpellLevel(card);
 if(!p||!able(a)||!reviewedSpellCandidates(card,options.catalog).length||level===null||level<1)throw Error("Magia Tempestosa richiede un incantesimo verificato di livello almeno 1.");
 let flight=null,heart=null;
 if(v){if(!["before","after"].includes(v.when)||!dist(v.distance,3)||time?.kind==="bonus"||time?.kind==="reaction"&&options.reactionOutside===true||actionBlock(a,"bonus"))throw Error("Magia Tempestosa: azione bonus disponibile, volo fino a 3 m immediatamente prima o dopo il lancio.");flight={when:v.when,distance:Number(v.distance)};}
 if(h){const mechanics=verifiedSpellMechanics(card,options.catalog),types=options.metamagic==="transmuted"?[norm(options.transmuteTo)]:mechanics?.attributes?.tipi_danno?.map(norm)??[];
  if(p.level<6||!types.some(t=>["fulmine","tuono"].includes(t))||!["fulmine","tuono"].includes(h.type)||!Array.isArray(h.targets)||!h.targets.length||h.targets.length>30||new Set(h.targets.map(r=>norm(r.name))).size!==h.targets.length||h.targets.some(r=>!text(r.name)||!dist(r.distance,3)||r.visible!==true))throw Error("Cuore della Tempesta: lancio di fulmine/tuono, creature scelte visibili entro 3 m.");
  heart={type:h.type,damage:p.heart,targets:h.targets.map(r=>r.name.trim())};
 }
 return {flight,heart};
}
export function stormCastPatch(a,plan,refs=[]){if(!plan)return {};const p=stormSorceryInfo(a,refs);return {...(plan.flight?consumeTurnAction(a,"bonus"):{}),stregoneria_tempesta_gioco:{...p.state,lastCast:plan}};}
export function stormGuide(a,{kind,active,direction}={},refs=[]){
 const p=stormSorceryInfo(a,refs),s=p?.state;
 if(!p||p.level<6||!able(a)||!["rain","wind"].includes(kind)||typeof active!=="boolean"||kind==="wind"&&active&&!text(direction)||actionBlock(a,kind==="rain"&&active?"action":"bonus"))throw Error("Guida della Tempesta: azione se piove, azione bonus se soffia il vento; indica la condizione reale.");
 return {...consumeTurnAction(a,kind==="rain"&&active?"action":"bonus"),stregoneria_tempesta_gioco:{...s,weather:active?{kind,...(kind==="wind"?{direction:direction.trim()}:{}),rounds:kind==="wind"?2:null}:null}};
}
export function stormFuryAvailable(a,refs=[]){return Boolean(stormSorceryInfo(a,refs)?.level>=14&&able(a)&&!actionBlock(a,"reaction"));}
export function stormFury(a,{attacker,meleeHit,save,modifier,advantage="normal",second}={},refs=[]){
 const p=stormSorceryInfo(a,refs),d1=int(save,1,20),d2=int(second,1,20),bonus=int(modifier,-30,30);
 if(!stormFuryAvailable(a,refs)||p.dc===null||!text(attacker)||meleeHit!==true||d1===null||bonus===null||!["normal","advantage","disadvantage"].includes(advantage)||advantage!=="normal"&&d2===null)throw Error("Furia della Tempesta: colpo in mischia effettivo, reazione e TS Forza dell'attaccante.");
 const total=(advantage==="advantage"?Math.max(d1,d2):advantage==="disadvantage"?Math.min(d1,d2):d1)+bonus;
 return {...consumeTurnAction(a,"reaction"),stregoneria_tempesta_gioco:{...p.state,lastFury:{attacker:attacker.trim(),damage:p.level,push:total<p.dc?6:0,total}}};
}
export function shareWindSoul(a,guests,refs=[]){
 const p=stormSorceryInfo(a,refs);
 if(!p||p.level<18||!able(a)||p.state.shareUsed||actionBlock(a,"action")||!Array.isArray(guests)||!guests.length||guests.length>p.shareCount||new Set(guests.map(r=>norm(r.name))).size!==guests.length||guests.some(r=>!text(r.name)||!dist(r.distance,9)))throw Error("Anima del Vento: azione, creature distinte entro 9 m, limite 3+Carisma, una volta per riposo.");
 return {...consumeTurnAction(a,"action"),stregoneria_tempesta_gioco:{...p.state,shareUsed:true,share:600,guests:guests.map(r=>r.name.trim())}};
}
export function elapseStormSorcery(a,rounds,rest=""){
 if(a.stregoneria_tempesta_gioco==null)return {};const s=stormSorceryState(a),share=Math.max(0,s.share-rounds);
 return {stregoneria_tempesta_gioco:{...s,shareUsed:rest?false:s.shareUsed,share,guests:share?s.guests:[],weather:s.weather?.kind==="wind"?s.weather.rounds>rounds?{...s.weather,rounds:s.weather.rounds-rounds}:null:s.weather}};
}

const affinitySpells={good:["cura ferite"],evil:["infliggi ferite","infliggere ferite"],law:["benedizione"],chaos:["anatema"],neutral:["protezione dal bene e dal male","protezione dal bene e male"]};
export const divineAffinityTypes=affinitySpells;
const emptyDivine=()=>({version:1,affinity:null,spell:null,spellLevel:0,replacedAt:0,wings:false,lastHealing:null});
export function divineState(a){
 const s=a.anima_divina_gioco;if(s==null)return emptyDivine();
 if(s.version!==1||s.affinity!==null&&!Object.hasOwn(affinitySpells,s.affinity)||s.spell!==null&&!text(s.spell)||int(s.spellLevel,0,9)===null||int(s.replacedAt,0,20)===null||typeof s.wings!=="boolean")throw Error("Registro Anima Divina non riconosciuto.");return s;
}
export function divineInfo(a,refs=[]){
 const c=sorcererOrigin(a,"divine",refs);if(!c)return null;const f=classFeatures(a,refs).find(r=>r.id==="sorcery");return {level:c.level,state:divineState(a),points:f?featurePool(a,f).available:0};
}
export function chooseDivineAffinity(a,type,catalog,refs=[]){
 const p=divineInfo(a,refs),names=affinitySpells[type],card=names&&(catalog?.baseSpells??[]).find(r=>names.includes(norm(r.name))&&cardSpellLevel(r)===1&&reviewedSpellCandidates(r,catalog).length);
 if(!p||p.state.affinity||!names||!card)throw Error("Scegli una affinità e il relativo incantesimo verificato nel catalogo.");
 return {anima_divina_gioco:{...p.state,affinity:type,spell:card.name,spellLevel:1,replacedAt:p.level}};
}
export function divineAffinityKnown(a,card,options={}){
 const p=divineInfo(a,options.sourceRefs);
 return Boolean(p?.state.spell&&norm(p.state.spell)===norm(card?.name)&&cardSpellLevel(card)===p.state.spellLevel&&reviewedSpellCandidates(card,options.catalog).length);
}
const maxSorcererTier=l=>Math.min(9,Math.ceil(l/2));
export function divineReplacementOptions(a,catalog,refs=[]){
 const p=divineInfo(a,refs);if(!p?.state.spell||p.state.replacedAt>=p.level||catalog?.edition!=="2014")return [];
 const learned=[...(Array.isArray(a.incantesimi)?a.incantesimi:[]),...(Array.isArray(a.incantesimi_preparati)?a.incantesimi_preparati:[])];
 return reviewedChoiceCards(catalog).filter(r=>{
  const n=cardSpellLevel(r),same=spellIdentityName(r.name)===spellIdentityName(p.state.spell)&&n===p.state.spellLevel;
  if(same||n<1||n>maxSorcererTier(p.level)||!catalog.baseSpellAccess?.some(row=>row.spellLevel===n&&spellIdentityName(row.name)===spellIdentityName(r.name)&&(row.classes?.includes("cleric")||row.optionalClasses?.includes("cleric")&&optionalSpellListsEnabled(a,"cleric"))))return false;
  return !learned.some(x=>spellRecordActive(x)&&(typeof x==="string"||!x.classe_incantatrice||x.classe_incantatrice==="sorcerer")&&(spellRecordMatches(x,r,catalog)||legacyAmbiguousRecord(x,r,catalog)));
 });
}
// The class-level replacement opportunity is shared with the ordinary
// known spell replacement. The affinity grant still does not fill a slot
// in the known-spells count. Persist the actual Sorcerer level, not total.
export function markDivineOrdinaryReplacement(a,refs=[]){
 const p=divineInfo(a,refs);return p?{anima_divina_gioco:{...p.state,replacedAt:Math.max(p.state.replacedAt,p.level)}}:{};
}
export function replaceDivineAffinity(a,identity,catalog,refs=[]){
 const p=divineInfo(a,refs),options=divineReplacementOptions(a,catalog,refs),byName=options.filter(r=>r.name===identity),card=options.find(r=>r.id===identity)??(byName.length===1?byName[0]:null);
 if(!card)throw Error("Sostituisci l’incantesimo di affinità al nuovo livello con un incantesimo da Chierico idoneo.");
 return {anima_divina_gioco:{...p.state,spell:card.name,spellLevel:cardSpellLevel(card),replacedAt:p.level}};
}
export function divineWings(a,enable,refs=[]){
 const p=divineInfo(a,refs);if(!p||p.level<14||!able(a)||typeof enable!=="boolean"||p.state.wings===enable||actionBlock(a,"bonus"))throw Error("Ali Ultraterrene: azione bonus per manifestare o ritrarre.");
 return {...consumeTurnAction(a,"bonus"),anima_divina_gioco:{...p.state,wings:enable}};
}
// The manifested wings grant a distinct flight speed; an actual loss of
// consciousness/incapacitation discards the manifestation, not the affinity.
export function divineFlightBase(a,refs=[]){
 const c=sorcererOrigin(a,"divine",refs);if(!(c?.level>=14)||!able(a)||a.tiri_salvezza_morte?.status==="dead")return null;
 try{return divineState(a).wings?9:null;}catch{return null;}
}
export function endDivineWings(a){
 try{const state=divineState(a);return state.wings?{anima_divina_gioco:{...state,wings:false}}:{};}catch{return {};}
}
export function divineHealingAvailable(a,refs=[]){const p=divineInfo(a,refs);return Boolean(p?.level>=6&&p.points>0&&able(a)&&!turnState(a).divineHealUsed);}
export function divineHealingReroll(a,{dice,sides,total,original,rerolls,externalTurn="",distance=0}={},refs=[]){
 const p=divineInfo(a,refs),t=turnState(a),keys=Object.keys(rerolls??{}).filter(k=>String(rerolls[k]??"").trim()!==""),external=String(externalTurn).trim();
 const unavailable=!p||p.level<6||p.points<1||!able(a)||(external?(t.divineHealExternal??[]).includes(external):t.divineHealUsed===true);
 if(unavailable||!int(dice,1,40)||![4,6,8,10,12].includes(sides)||!Array.isArray(original)||original.length!==dice||original.some(n=>int(n,1,sides)===null)||original.reduce((n,x)=>n+Number(x),0)!==Number(total)||!keys.length||keys.some(k=>!/^\d+$/.test(k)||String(Number(k))!==k||Number(k)>=dice||int(rerolls[k],1,sides)===null)||external&&!text(external)||!dist(distance,1.5))throw Error("Guarigione Potenziata: incantesimo di cura reale, doti effettive e nuovi risultati, una volta per turno, 1 punto stregoneria.");
 const values=original.map((v,i)=>keys.includes(String(i))?Number(rerolls[i]):Number(v)),sum=values.reduce((n,x)=>n+x,0);
 return {total:sum,patch:{...spend(a,1,refs),turno_gioco:{...t,...(external?{divineHealExternal:[...(t.divineHealExternal??[]),external]}:{divineHealUsed:true})},anima_divina_gioco:{...p.state,lastHealing:{original:Number(total),newTotal:sum,rerolled:keys.length}}}};
}
