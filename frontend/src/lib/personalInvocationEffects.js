import {validFreedomEffect} from "./freedomSpellRules";
import {validVisualIllusion} from "./visualIllusionRules";
// Independently verified 2014 self-only invocation spell clocks. Preserve
// other spells and ordinary casts with the same name; these grant no slots.
const names={armor:['armatura magica','mage armor'],leap:['salto','saltare','jump'],vigor:['vita falsata','false life']};
const baseRounds={armor:4800,leap:10,vigor:600};
const norm=v=>String(v??'').trim().normalize('NFC').toLocaleLowerCase('it');
export const isPersonalInvocationEffect=(row,key=row?.invocation_grant)=>Boolean(names[key]?.includes(norm(row?.name))&&row?.kind==='spell'&&row?.invocation_grant===key);
export function personalInvocationClockError(plan,rules,time){
 const key=plan?.invocation?.key;if(!Object.hasOwn(baseRounds,key))return null;
 if(rules?.mode!=='rounds'||rules.rounds!==baseRounds[key]||rules.concentration!==false||time?.kind!=='action')return 'Durata, concentrazione o tempo di lancio non coerenti con la supplica verificata (2014).';
 return null;
}
// Rest time is actual game time (normal short, Genie sanctuary, long).
// A verified extended spell is also decremented using its stored duration.
export function elapsePersonalInvocationEffects(rows,rounds){
 if(!Array.isArray(rows)||!Number.isInteger(rounds)||rounds<1)return null;
 const isClock=r=>r.concentration===false&&r.mode==='rounds'&&Number.isInteger(r.remaining_rounds)&&r.remaining_rounds>0&&(isPersonalInvocationEffect(r)||validFreedomEffect(r)||r.visual_illusion?.kind==="mask"&&validVisualIllusion(r));
 if(!rows.some(isClock))return null;
 return rows.flatMap(r=>!isClock(r)?[r]:r.remaining_rounds>rounds?[{...r,remaining_rounds:r.remaining_rounds-rounds}]:[]);
}
