import {applyLevelSpellChoices} from "./levelSpellChoices";
import {replaceKnownSpellAtLevel} from "./knownSpellAdvance";
import {exhaustionEffectiveHPMax} from "./exhaustionRules";
import {replaceStyleCantripAtLevel} from "./styleCantrips";
import {runeReplacementGrant} from "./runeKnight";
import {invocationReplacementGrant} from "./warlockInvocations";
import {draconicLevel} from "./sorcererOrigins";
import {newZealotChoice} from "./zealotMechanics";
import {loreSkillGrant} from "./bardLore";
import {abilityAdvancePatch} from "./abilityAdvance";
import {subclassEligibilityError} from "./subclassEligibility";
import {classContext,classSlots,classSpellcasting,subclassUnlock,normalizeClassResources,classHitDie} from "./classFeatures";
import {canonicalClassName} from "./classPlayCatalog";
import {normalizeRuleName as norm} from "./transformationState";
import { gameNumber, gameVitals } from "./characterPlay.js";
import { normalizeClassHitDie } from "./classHitDice.js";

export const nextCharacterLevel = attrs => {
 const level = gameNumber(attrs?.livello, 20);
 return level >= 1 && level < 20 ? level + 1 : null;
};
export const standardProficiency = level => 2 + Math.floor((level - 1) / 4);
const signed = value => /^[+-]?\d+$/.test(String(value ?? "").trim()) ? Number(value) : null;
const multiclass = attrs => ["multiclasse","multiclass","classi_multiple","livelli_classi"].some(key => attrs[key]);
const slotKey = row => {
 const level = gameNumber(row?.livello, 9);
 const recovery = row?.recupero === undefined || row?.recupero === "" ? "lungo" : row?.recupero;
 return level && ["lungo","breve","manuale"].includes(recovery) ? level+":"+recovery : null;
};
const validSlot = row => {
 const total = gameNumber(row?.totale,99), used = gameNumber(row?.usati ?? 0,99);
 return slotKey(row) && total !== null && used !== null && used <= total;
};

// Only offer automatic progression when the saved setup exactly matches the
// existing rules at the current level. Preserve all consumption and metadata.
export function suggestedSlots(attrs, rules) {
 if(multiclass(attrs) || !rules || !Array.isArray(rules.next?.slot_incantesimi)) return null;
 const old = rules.current?.slot_incantesimi ?? [];
 const next = rules.next.slot_incantesimi;
 const raw = attrs.slot_incantesimi ?? [];
 if(!Array.isArray(raw)||!raw.every(validSlot))return null;
 const extra=raw.filter(r=>r.origine==="tf:sorcery");
 const saved=raw.filter(r=>r.origine!=="tf:sorcery");
 if(extra.some(r=>r.recupero!=="lungo"||Number(r.livello)>5)||!Array.isArray(old) || saved.length !== old.length ||
    !saved.every(validSlot) || !old.every(validSlot) || !next.every(validSlot)) return null;
 const map = new Map(saved.map(row=>[slotKey(row),row]));
 if(map.size !== saved.length || !old.every(row=>map.get(slotKey(row)) && gameNumber(map.get(slotKey(row)).totale,99) === row.totale)) return null;
 const pact = old.length === 1 && next.length === 1 && old[0].recupero === "breve" && next[0].recupero === "breve";
 if(!pact && old.some(row=>!next.some(newRow=>slotKey(newRow)===slotKey(row)))) return null;
 const updated = next.map(row=>{
  const prior = pact ? saved[0] : map.get(slotKey(row));
  if(!prior) return {...row};
  return {...prior,livello:row.livello,totale:row.totale};
 });
 if(!updated.every(validSlot)) return null;
 return [...updated,...extra];
}

// Both single- and multiclass characters use one verified progression path.
// Sorcery-created slots and explicit manual pools are not class table rows.
export function verifiedProgressionSlots(attrs,next,refs=[]){
 const old=classSlots(attrs,refs),target=classSlots(next,refs),raw=attrs.slot_incantesimi??[];
 if(!Array.isArray(raw)||!raw.every(validSlot))throw Error("Slot salvati non riconosciuti.");
 const extra=raw.filter(r=>r.origine==="tf:sorcery"||r.recupero==="manuale");
 if(extra.some(r=>r.origine==="tf:sorcery"&&(r.recupero!=="lungo"||Number(r.livello)>5)))throw Error("Slot temporanei non riconosciuti.");
 const base=raw.filter(r=>!extra.includes(r)),saved=base.length?base:old;
 const key=r=>Number(r.livello)+":"+(r.recupero==="breve"?"pact":"ordinary");
 if(saved.length!==old.length||new Set(saved.map(key)).size!==saved.length||old.some(r=>!saved.some(v=>key(v)===key(r)&&Number(v.totale)===r.totale)))throw Error("Slot personalizzati diversi dalla progressione verificata: correggili in Modifica dati prima di avanzare.");
 const updated=target.map(r=>{
  const prior=saved.find(s=>r.recupero==="breve"?s.recupero==="breve":key(s)===key(r));
  const used=prior?gameNumber(prior.usati??0,99):0;
  if(used===null||used>r.totale)throw Error("Slot consumati non riconosciuti.");
  return {...prior,...r,usati:used};
 });
 if(saved.some(r=>r.recupero!=="breve"&&!target.some(s=>key(s)===key(r))))throw Error("La nuova composizione cambierebbe slot già salvati: verifica i dati.");
 return [...updated,...extra];
}
export function singleClassNeedsSubclass(attrs,refs=[]){
 const ctx=classContext(attrs,refs),next=nextCharacterLevel(attrs);
 return Boolean(ctx?.edition==="2014"&&next&&next>=subclassUnlock(ctx.name)&&!ctx.sub);
}
export function verifiedLevelSubclasses(catalog,name,attrs){
 if(catalog?.edition!=="2014")return [];
 return [...new Map((catalog.subclasses||[]).filter(s=>s.source?.edition==="2014"&&canonicalClassName(s.parent)===canonicalClassName(name)&&(!attrs||!subclassEligibilityError(attrs,name,s.name))).map(s=>[norm(s.name),s])).values()];
}

export function hitPointSuggestion(attrs, rules, refs=[]) {
 if(multiclass(attrs))return null;
 const raw = String(attrs.dadi_vita ?? "").trim();
 const pool = raw.match(/^(\d+)\s*(d(?:4|6|8|10|12|20))$/i);
 const ctx=classContext(attrs,refs);
 const die = ctx?.edition==="2014"?"d"+classHitDie(ctx.name):normalizeClassHitDie(raw) ||
  (pool && Number(pool[1])===gameNumber(attrs.livello,20) ? normalizeClassHitDie(pool[2]) : "") ||
  (!raw ? normalizeClassHitDie(rules?.hit_die) : "");
 const constitution = gameNumber(attrs.cos,30);
 if(!die || !constitution)return null;
 return {die, gain:Math.max(1,Number(die.slice(1))/2+1+Math.floor((constitution-10)/2))+(draconicLevel(attrs,refs)>0?1:0)};
}

// The player chooses how to increase maximum HP: physical roll, fixed class
// value, or a separately agreed total (e.g. a multiclass or house rule).
// A roll is the die face only; Constitution is always added exactly once.
export function levelUpHitPointGain(attrs, choices, rules={}) {
 const mode=choices.hpMode;
 if(mode==="manual"){
  const gain=gameNumber(choices.gain);
  if(gain===null||gain<1)throw Error("Inserisci l’aumento totale dei PF concordato con il Master.");
  return gain;
 }
 const suggestion=hitPointSuggestion(attrs,rules,choices.sourceRefs);
 if(!suggestion)throw Error("Dado vita o Costituzione non verificabili: usa l’incremento manuale.");
 const next={...attrs,livello:String(Number(attrs.livello)+1),...(choices.subclass?{sottoclasse:choices.subclass}:{})},extra=Math.max(0,draconicLevel(next,choices.sourceRefs)-draconicLevel(attrs,choices.sourceRefs));
 if(mode==="fixed")return suggestion.gain-(draconicLevel(attrs,choices.sourceRefs)>0?1:0)+extra;
 if(mode!=="roll")throw Error("Scegli come calcolare l’aumento dei PF.");
 const sides=Number(suggestion.die.slice(1));
 const roll=gameNumber(choices.roll,sides);
 if(!roll)throw Error(`Inserisci il risultato del ${suggestion.die}, da 1 a ${sides}.`);
 const constitution=gameNumber(attrs.cos,30);
 return Math.max(1,roll+Math.floor((constitution-10)/2))+extra;
}

export function manualSlotRows(attrs) {
 const saved = attrs.slot_incantesimi ?? [];
 if(!Array.isArray(saved) || !saved.every(validSlot)) return null;
 const keys = saved.map(slotKey);
 if(new Set(keys).size !== keys.length)return null;
 return saved.map((row,index)=>({key:String(index),level:row.livello,recovery:slotKey(row).split(":")[1],total:gameNumber(row.totale,99),used:gameNumber(row.usati??0,99),existing:true}));
}

export function buildLevelUpPatch(attrs, choices, rules={}) {
 const next = nextCharacterLevel(attrs);
 if(next===null)throw Error("Inserisci un livello valido da 1 a 19.");
 const refs=choices.sourceRefs??[],ctx=classContext(attrs,refs),standard=ctx?.edition==="2014";
 if(standard&&subclassEligibilityError(attrs,ctx.name,ctx.sub))throw Error(subclassEligibilityError(attrs,ctx.name,ctx.sub));
 if(standard&&(attrs.trasformazione_attiva||attrs.privilegi_classe_gioco?.active?.wild))throw Error("Termina la trasformazione prima di avanzare.");
 const hp=gameVitals(attrs);
 const gain=levelUpHitPointGain(attrs,choices,rules);
 if(hp.max===null || hp.max<1)throw Error("Compila prima i PF massimi nella scheda.");
 const rawMax=gameNumber(attrs.punti_ferita);
 if(gain===null || gain<1 || rawMax===null||rawMax+gain>9999)throw Error("Inserisci un aumento dei PF valido (almeno 1).");
 const effectiveMax=exhaustionEffectiveHPMax(attrs,rawMax+gain),effectiveGain=effectiveMax-hp.max;
 const patch={livello:String(next),punti_ferita:String(rawMax+gain)};
 if(singleClassNeedsSubclass(attrs,refs)){
  const sub=verifiedLevelSubclasses(choices.catalog,ctx.name,attrs).find(r=>r.name===choices.subclass);
  if(!sub)throw Error("Scegli una sottoclasse verificata per "+ctx.name+".");
  patch.sottoclasse=sub.name;
 }
 const rawCurrent=attrs.pf_attuali;
 if((rawCurrent!==undefined && rawCurrent!==null && rawCurrent!=="") && (gameNumber(rawCurrent)===null || gameNumber(rawCurrent)>hp.max))throw Error("Correggi prima i PF attuali nella scheda.");
 patch.pf_attuali=String(Math.min(effectiveMax,choices.increaseCurrent && hp.current>0 ? hp.current+effectiveGain : hp.current));
 const priorProf = signed(attrs.bonus_competenza);
 const oldStandard=standardProficiency(next-1), newStandard=standardProficiency(next);
 if(standard||choices.applyProficiency){
  patch.bonus_competenza="+"+newStandard;
  // Only refresh a casting number when its old value matches the old formula.
  const mod=signed(attrs.modificatore_incantatore);
  if(mod!==null && Math.abs(mod)<=20 && (priorProf===null || priorProf===oldStandard)){
   if(signed(attrs.cd_incantesimi)===8+oldStandard+mod)patch.cd_incantesimi=String(8+newStandard+mod);
   if(signed(attrs.bonus_attacco_incantesimi)===oldStandard+mod){
    const attack=newStandard+mod;
    patch.bonus_attacco_incantesimi=attack>=0?"+"+attack:String(attack);
   }
  }
 }
 const pool=String(attrs.dadi_vita??"").trim().match(/^(\d+)\s*(d(?:4|6|8|10|12|20))$/i);
 if(!multiclass(attrs) && pool && Number(pool[1])===next-1)patch.dadi_vita=next+pool[2].toLowerCase();
 if(standard){
  patch.slot_incantesimi=verifiedProgressionSlots({...attrs,...(patch.sottoclasse?{sottoclasse:patch.sottoclasse}:{})},{...attrs,...patch},refs);
 }else if(choices.slotMode==="suggested"){
  const slots=suggestedSlots(attrs,rules);
  if(!slots)throw Error("Progressione degli slot non verificabile.");
  patch.slot_incantesimi=slots;
 }
 if(!standard&&choices.slotMode==="manual"){
  const rows=manualSlotRows(attrs);
  if(!rows)throw Error("Gli slot personalizzati vanno aggiornati da Modifica dati.");
  const totals=choices.slotTotals??{};
  const previous=attrs.slot_incantesimi??[];
  const output=previous.map((row,index)=>{
   const total=gameNumber(totals[index]??row.totale,99);
   if(total===null || total<rows[index].total || total<rows[index].used)throw Error("Non ridurre gli slot esistenti o già consumati.");
   return total===rows[index].total?row:{...row,totale:total};
  });
  const newLevel=gameNumber(choices.newSlotLevel,9);
  const newTotal=gameNumber(choices.newSlotTotal,99);
  if(choices.newSlotLevel || choices.newSlotTotal){
   if(!newLevel || !newTotal || !["lungo","breve","manuale"].includes(choices.newSlotRecovery))throw Error("Compila livello, quantità e recupero dei nuovi slot.");
   const row={livello:newLevel,totale:newTotal,usati:0,recupero:choices.newSlotRecovery};
   if(output.some(existing=>slotKey(existing)===slotKey(row)))throw Error("Aumenta la riga di slot esistente invece di duplicarla.");
   output.push(row);
  }
  if(JSON.stringify(output)!==JSON.stringify(previous))patch.slot_incantesimi=output;
 }
 if(!standard)return patch;
 const result=abilityAdvancePatch(attrs,patch,{name:ctx.name,level:next,edition:ctx.edition,choice:choices.asi,catalog:choices.catalog,increaseCurrent:choices.increaseCurrent,sourceRefs:refs});
 Object.assign(result,replaceStyleCantripAtLevel(attrs,{...attrs,...result},choices.catalog,ctx.name,next,choices.styleCantrip,refs));
 Object.assign(result,replaceKnownSpellAtLevel(attrs,{...attrs,...result},choices.catalog,ctx.name,next,choices.knownReplacement,refs));
 Object.assign(result,applyLevelSpellChoices(attrs,{...attrs,...result},choices.catalog,ctx.name,next,choices.newSpellChoices,refs));
 const cast=classSpellcasting({...attrs,...result},refs)[0],previous=classSpellcasting(attrs,refs)[0];
 const abilities={for:"Forza",des:"Destrezza",cos:"Costituzione",int:"Intelligenza",sag:"Saggezza",car:"Carisma"};
 if(cast&&cast.dc!==null){
  result.caratteristica_incantatore=abilities[cast.ability];
  result.modificatore_incantatore=(cast.dc-8-newStandard>=0?"+":"")+(cast.dc-8-newStandard);
  if(!previous||signed(attrs.cd_incantesimi)===null||signed(attrs.cd_incantesimi)===previous.dc)result.cd_incantesimi=String(cast.dc);
  if(!previous||signed(attrs.bonus_attacco_incantesimi)===null||signed(attrs.bonus_attacco_incantesimi)===previous.attack)result.bonus_attacco_incantesimi=(cast.attack>=0?"+":"")+cast.attack;
 }
 Object.assign(result,loreSkillGrant(attrs,{...attrs,...result},choices.loreSkills,refs),newZealotChoice(attrs,{...attrs,...result},choices.divineFuryType,refs));
 Object.assign(result,invocationReplacementGrant(attrs,{...attrs,...result},refs),runeReplacementGrant(attrs,{...attrs,...result},refs),normalizeClassResources({...attrs,...result},refs));
 return result;
}
