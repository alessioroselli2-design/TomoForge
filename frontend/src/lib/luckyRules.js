// D&D Sage Advice Compendium (2014), Lucky feat: a point adds one d20,
// and the player chooses among all dice, including both advantage dice.
// This does not cancel advantage/disadvantage for other features.
// https://www.dndbeyond.com/sources/dnd/sac/sage-advice-compendium
const die=value=>/^\d+$/.test(String(value??"").trim())&&Number(value)>=1&&Number(value)<=20?Number(value):null;
export function luckyDie({first,second,extra,mode="normal",choice="extra"}){
 const a=die(first),b=die(second),c=die(extra);
 if(!["normal","advantage","disadvantage"].includes(mode)||!a||!c||mode!=="normal"&&!b)throw Error("Inserisci tutti i d20 richiesti da Fortunato.");
 const original=mode==="advantage"?Math.max(a,b):mode==="disadvantage"?Math.min(a,b):a;
 const choices={first:a,extra:c,original,...(mode!=="normal"?{second:b}:{})};
 if(!Object.hasOwn(choices,choice))throw Error("Scegli uno dei d20 effettivamente tirati.");
 return choices[choice];
}

// Independent spell rays persist their actual dice and selected natural.
export function validLuckyRay(r){
 const v=r?.lucky;if(v===undefined)return true;
 if(!v||!Number.isInteger(v.first)||!Number.isInteger(v.extra)||!['normal','advantage','disadvantage'].includes(v.mode)||v.mode==='normal'&&v.second!==null||v.mode!=='normal'&&!Number.isInteger(v.second)||typeof v.choice!=='string')return false;
 try{return luckyDie(v)===r.natural;}catch{return false;}
}
