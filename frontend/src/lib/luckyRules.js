// D&D Sage Advice Compendium (2014), Lucky feat: a point adds one d20,
// and the player chooses among all dice, including both advantage dice.
// This does not cancel advantage/disadvantage for other features.
// https://www.dndbeyond.com/sources/dnd/sac/sage-advice-compendium
const die=value=>/^\d+$/.test(String(value??"").trim())&&Number(value)>=1&&Number(value)<=20?Number(value):null;
export function luckyDie({first,second,extra,mode="normal",choice="extra",opposingLuck=false}){
 const a=die(first),b=die(second),c=die(extra);
 if(!["normal","advantage","disadvantage"].includes(mode)||!a||mode!=="normal"&&!b||typeof opposingLuck!=="boolean")throw Error("Inserisci tutti i d20 richiesti da Fortunato.");
 const original=mode==="advantage"?Math.max(a,b):mode==="disadvantage"?Math.min(a,b):a;
 // PHB 2014 Lucky: if another creature spends a point on the same
 // roll, both points cancel, no additional dice; preserve original mode.
 if(opposingLuck){if(String(extra??"").trim()!=="")throw Error("I punti fortuna si annullano: non si tirano dadi aggiuntivi.");return original;}
 if(!c)throw Error("Inserisci il d20 aggiuntivo di Fortunato.");
 const choices={first:a,extra:c,original,...(mode!=="normal"?{second:b}:{})};
 if(!Object.hasOwn(choices,choice))throw Error("Scegli uno dei d20 effettivamente tirati.");
 return choices[choice];
}

// Independent spell rays persist their actual dice and selected natural.
export function validLuckyRay(r){
 const v=r?.lucky;if(v===undefined)return true;
 if(!v||!Number.isInteger(v.first)||v.opposingLuck!==undefined&&v.opposingLuck!==true||v.opposingLuck===true&&(v.extra!==null||v.choice!=="original")||v.opposingLuck!==true&&!Number.isInteger(v.extra)||!['normal','advantage','disadvantage'].includes(v.mode)||v.mode==='normal'&&v.second!==null||v.mode!=='normal'&&!Number.isInteger(v.second)||typeof v.choice!=='string')return false;
 try{return luckyDie(v)===r.natural;}catch{return false;}
}

// Independent non-weapon attack engines use the same actual dice contract.
export function attackLuckyDice({first,second,mode,lucky}){
 if(!lucky||typeof lucky!=="object"||Array.isArray(lucky))throw Error("Registro Fortunato non riconosciuto.");
 const opposingLuck=lucky.opposingLuck===true,extra=opposingLuck?null:die(lucky.extra),choice=opposingLuck?"original":lucky.choice??"extra";
 if(opposingLuck&&String(lucky.extra??"").trim()!=="")throw Error("I punti fortuna si annullano: non si tirano dadi aggiuntivi.");
 const selected=luckyDie({first,second,mode,extra,choice,opposingLuck});return {selected,event:{first:Number(first),second:mode==="normal"?null:Number(second),extra,mode,choice,...(opposingLuck?{opposingLuck:true}:{})}};
}
