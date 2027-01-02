import {scribesContext,scribesQuillAvailable,scribesLostSpell} from "./scribesRules";
import {classIncapacitated,classSpellcasting,spellClassCandidates,subclassSpellAccess} from "./classFeatures";
import {permanentSkillKeys} from "./proficiencyRules";
import {spellIdentityLevel,spellRecordMatches} from "./spellIdentityRules";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {knownSpell,elapsedActivityPatch} from "./characterLivingCards";
import {wizardSignatureSpell} from "./spellbookRules";
import {gameSlots} from "./characterPlay";
import {equipmentInventory} from "./characterEquipment";
import {normalizeRuleName as norm} from "./transformationState";
// Owner Tasha printed p.55 (physical p.56): the Scribe 10's quill
// halves the gold and crafting time for an ordinary spell scroll. DMG
// pp.128–129,191 and XGtE physical p.134 are separate campaign systems.
// No material surcharge is silently waived and no unplayed rests are assumed.
const xge=[[1,15],[1,25],[3,250],[5,500],[10,2500],[20,5000],[40,15000],[80,25000],[160,50000],[240,250000]];
const dmgRarity=[["comune",100,3],["non comune",500,3],["raro",5000,6],["molto rara",50000,11],["leggendaria",500000,17]];
const rarityIndex=[0,0,1,1,2,2,3,3,3,4];
const idOk=v=>typeof v==="string"&&/^[a-zA-Z0-9:_-]{1,120}$/.test(v);
const asList=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[\n;,]+/).map(x=>x.trim()).filter(Boolean):[];
const active=r=>typeof r!=="object"||r&&r.preparato!==false&&r.prepared!==false;
const clsOf=r=>typeof r==="object"?r?.classe_incantatrice:null;
function craftKnown(a,card,level,options){
 const contexts=classSpellcasting(a,options.sourceRefs),classes=spellClassCandidates(a,card,level,{...options,learning:false}).filter(c=>contexts.some(k=>k.id===c.id)&&c.maxKnownLevel>=level);
 if(!knownSpell(a,card,options)||!classes.length)return false;
 const records=[...asList(a.incantesimi),...asList(a.incantesimi_preparati),...asList(a.trucchetti)].filter(r=>active(r)&&spellRecordMatches(r,card,options.catalog));
 if(records.some(r=>clsOf(r)&&classes.some(c=>c.id===clsOf(r))))return true;
 if(records.some(r=>!clsOf(r))&&classes.length===1)return true;
 if(wizardSignatureSpell(a,card,options))return true;
 return subclassSpellAccess(a,card,level,options).some(g=>g.mode==="prepared"&&classes.some(c=>norm(c.name)===norm(g.parent)&&norm(c.sub)===norm(g.subclass)));
}
export function scribeCraftQuote(a,card,options={}){
 const c=scribesContext(a,options.sourceRefs);
 if(!c||c.level<10||options.catalog?.edition!=="2014"||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),level=spellIdentityLevel(mechanics?.attributes?.livello),method=options.method??"dmg";
 if(!Number.isInteger(level)||level<0||level>9||!["dmg","xge"].includes(method))return null;
 const [rarity,baseGold,minLevel]=dmgRarity[rarityIndex[level]],ordinaryGold=method==="dmg"?baseGold/2:xge[level][1],ordinaryMinutes=method==="dmg"?ordinaryGold/25*480:xge[level][0]*480;
 const minutes=ordinaryMinutes/2,gold=ordinaryGold/2,workdays=minutes/480,components=mechanics.attributes?.casting_components_verified;
 const materialKnown=components&&typeof components.material==="boolean"&&(components.material===false||typeof components.materialConsumed==="boolean"||components.materialExempt===true);
 const reason=!scribesQuillAvailable(a,options.sourceRefs)?"Crea il tuo Calamo Incantato.":classIncapacitated(a)?"Il personaggio è incapacitato.":scribesLostSpell(a,card,options.sourceRefs)?"Comunione con il Testo: incantesimo temporaneamente perduto.":!craftKnown(a,card,level,options)?"L’incantesimo deve essere effettivamente conosciuto o preparato con origine di classe.":!materialKnown?"Componenti dell’incantesimo da verificare prima della trascrizione.":method==="xge"&&!permanentSkillKeys(a).includes("arcano")?"La procedura Xanathar richiede competenza effettiva in Arcano.":method==="dmg"&&(!Number.isInteger(Number(a.livello))||Number(a.livello)<minLevel||Number(a.livello)>20)?"La rarità richiede almeno il livello personaggio "+minLevel+".":method==="dmg"&&!gameSlots(a).some(s=>Number(s.level)===Math.max(1,level)||level===0&&Number(s.level)>0)?"La procedura DM richiede slot effettivi di livello adatto.":"";
 return {available:!reason,reason,method,level,rarity,ordinaryGold,ordinaryMinutes,gold,minutes,workdays,minLevel,material:components?.material===true,materialConsumed:components?.materialConsumed===true,materialCostSeparate:components?.material===true&&components?.materialExempt!==true,dailySlots:method==="dmg"&&level>0?Math.ceil(workdays):0,complicationWeeks:method==="xge"?Math.floor(minutes/2400):0};
}
const empty=()=>({version:1,totalMinutes:0,totalGold:0,entries:[],last:null});
export function scribeCraftState(a){
 const s=a.scribi_pergamene_gioco;if(s==null)return empty();
 if(s.version!==1||!Number.isSafeInteger(s.totalMinutes)||s.totalMinutes<0||!Number.isFinite(s.totalGold)||s.totalGold<0||!Array.isArray(s.entries)||s.entries.length>200||new Set(s.entries.map(r=>r?.id)).size!==s.entries.length||s.entries.some(r=>!r||!idOk(r.id)||typeof r.name!=="string"||!r.name.trim()||r.name.length>200||!Number.isInteger(r.level)||r.level<0||r.level>9||!["dmg","xge"].includes(r.method)||!Number.isSafeInteger(r.minutes)||r.minutes<=0||!Number.isFinite(r.mo)||r.mo<0))throw Error("Registro delle pergamene fabbricate non riconosciuto.");
 return s;
}
export function completeScribeCraft(a,card,options={}){
 const p=scribeCraftQuote(a,card,options),state=scribeCraftState(a),id=options.id,minutes=Number(options.minutes),gold=Number(options.cost),alreadyTracked=options.alreadyTracked??false;
 if(!p?.available)throw Error(p?.reason??"Scrivano Arcano non disponibile per questa pergamena.");
 if(!idOk(id)||state.entries.length>=200||state.entries.some(r=>r.id===id)||equipmentInventory(a).some(r=>typeof r==="object"&&r?.crafted_scroll_id===id))throw Error("Identità della pergamena già usata o registro pieno.");
 if(options.completed!==true||typeof alreadyTracked!=="boolean"||!Number.isSafeInteger(minutes)||minutes<p.minutes||minutes>1e8||String(options.cost??"").trim()===""||!Number.isFinite(gold)||gold<p.gold||gold>1e7||p.material&&options.materialSupplied!==true)throw Error("Completa il tempo, il costo e le componenti effettivi della pergamena.");
 const formula=typeof options.formula==="string"?options.formula.trim():"";
 if(p.method==="dmg"&&(!formula||formula.length>100||options.formulaAvailable!==true))throw Error("Serve la formula effettivamente disponibile per la pergamena.");
 let slotPatch={},spent=0;
 const actualDailySlots=p.dailySlots?Math.ceil(minutes/480):0;
 if(actualDailySlots){
  if(alreadyTracked){
   if(!Number.isInteger(Number(options.slotsSpent))||Number(options.slotsSpent)!==actualDailySlots)throw Error("Registra gli slot del livello della pergamena realmente spesi nei "+actualDailySlots+" giorni di lavoro.");
   spent=actualDailySlots;
  }else{
   if(actualDailySlots!==1||minutes>480)throw Error("Per più giorni, registra il lavoro e gli slot già risolti con i riposi effettivi della campagna.");
   const i=options.slotIndex===""||options.slotIndex==null?null:Number(options.slotIndex),row=gameSlots(a).find(s=>s.index===i&&Number(s.level)===p.level&&s.used<s.total);
   if(!row)throw Error("Scegli lo slot effettivo disponibile del livello "+p.level+".");
   slotPatch={slot_incantesimi:a.slot_incantesimi.map((r,j)=>j===i?{...r,usati:row.used+1}:r)};spent=1;
  }
 }
 if(!alreadyTracked&&minutes>480)throw Error("Il lavoro su più giornate va registrato dopo il tempo e i riposi effettivamente trascorsi.");
 if(a.equipaggiamento!=null&&!Array.isArray(a.equipaggiamento)&&typeof a.equipaggiamento!=="string")throw Error("Inventario non riconosciuto.");
 const time=alreadyTracked?{}:elapsedActivityPatch(a,minutes*10,{dynamic:options.dynamic}),entry={id,name:card.name,spellId:card.id,level:p.level,method:p.method,minutes,mo:gold,slotsSpent:spent,material:p.material,materialConsumed:p.materialConsumed,complicationWeeks:p.method==="xge"?Math.floor(minutes/2400):0,...(p.method==="dmg"?{formula}:{}),...(p.level===0&&p.method==="xge"?{cantripCasterLevel:1}:{})};
 return {...time,...slotPatch,equipaggiamento:[...equipmentInventory(a),{nome:"Pergamena di "+card.name,crafted_scroll_id:id,scroll_spell_id:card.id,scroll_spell_level:p.level,scroll_rarity:p.rarity,scroll_craft_method:p.method}],scribi_pergamene_gioco:{...state,totalMinutes:state.totalMinutes+minutes,totalGold:state.totalGold+gold,entries:[...state.entries,entry],last:entry}};
}
