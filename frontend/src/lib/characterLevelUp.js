import {abilityAdvancePatch} from "./abilityAdvance";
import {classContext} from "./classFeatures";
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
 const saved = attrs.slot_incantesimi ?? [];
 if(!Array.isArray(saved) || !Array.isArray(old) || saved.length !== old.length ||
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
 return updated;
}

export function hitPointSuggestion(attrs, rules) {
 if(multiclass(attrs))return null;
 const raw = String(attrs.dadi_vita ?? "").trim();
 const pool = raw.match(/^(\d+)\s*(d(?:4|6|8|10|12|20))$/i);
 const die = normalizeClassHitDie(raw) ||
  (pool && Number(pool[1])===gameNumber(attrs.livello,20) ? normalizeClassHitDie(pool[2]) : "") ||
  (!raw ? normalizeClassHitDie(rules?.hit_die) : "");
 const constitution = gameNumber(attrs.cos,30);
 if(!die || !constitution)return null;
 return {die, gain:Math.max(1,Number(die.slice(1))/2+1+Math.floor((constitution-10)/2))};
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
 const suggestion=hitPointSuggestion(attrs,rules);
 if(!suggestion)throw Error("Dado vita o Costituzione non verificabili: usa l’incremento manuale.");
 if(mode==="fixed")return suggestion.gain;
 if(mode!=="roll")throw Error("Scegli come calcolare l’aumento dei PF.");
 const sides=Number(suggestion.die.slice(1));
 const roll=gameNumber(choices.roll,sides);
 if(!roll)throw Error(`Inserisci il risultato del ${suggestion.die}, da 1 a ${sides}.`);
 const constitution=gameNumber(attrs.cos,30);
 return Math.max(1,roll+Math.floor((constitution-10)/2));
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
 const hp=gameVitals(attrs);
 const gain=levelUpHitPointGain(attrs,choices,rules);
 if(hp.max===null || hp.max<1)throw Error("Compila prima i PF massimi nella scheda.");
 if(gain===null || gain<1 || hp.max+gain>9999)throw Error("Inserisci un aumento dei PF valido (almeno 1).");
 const patch={livello:String(next),punti_ferita:String(hp.max+gain)};
 const rawCurrent=attrs.pf_attuali;
 if((rawCurrent!==undefined && rawCurrent!==null && rawCurrent!=="") && (gameNumber(rawCurrent)===null || gameNumber(rawCurrent)>hp.max))throw Error("Correggi prima i PF attuali nella scheda.");
 patch.pf_attuali=String(choices.increaseCurrent && hp.current>0 ? hp.current+gain : hp.current);
 const priorProf = signed(attrs.bonus_competenza);
 const oldStandard=standardProficiency(next-1), newStandard=standardProficiency(next);
 if(choices.applyProficiency){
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
 if(choices.slotMode==="suggested"){
  const slots=suggestedSlots(attrs,rules);
  if(!slots)throw Error("Progressione degli slot non verificabile.");
  patch.slot_incantesimi=slots;
 }
 if(choices.slotMode==="manual"){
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
 const ctx=classContext(attrs);
 return ctx?.edition==="2014"?abilityAdvancePatch(attrs,patch,{name:ctx.name,level:next,edition:ctx.edition,choice:choices.asi,catalog:choices.catalog,increaseCurrent:choices.increaseCurrent}):patch;
}
