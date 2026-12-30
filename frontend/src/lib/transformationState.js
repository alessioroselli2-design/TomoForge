// Shared session representation: transformations use the same timeline as spells.
export const STARRY_ID="tf:starry-form";
export const STARRY_ROUNDS=100;
export const STARRY_VARIANTS=Object.freeze({archer:"Arciere",chalice:"Calice",dragon:"Drago"});
export const normalizeRuleName=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase().replace(/\s+/g," ");
export const isStarryEffect=row=>row?.kind==="transformation"&&row.transformation==="starry";
export const isIncapacitating=name=>["incapacitato","incapacitata","incosciente","privo di sensi","priva di sensi","paralizzato","paralizzata","pietrificato","pietrificata","stordito","stordita","incapacitated","unconscious","paralyzed","petrified","stunned"].includes(normalizeRuleName(name));
export const validTransformation=row=>isStarryEffect(row)&&row.id===STARRY_ID&&row.name==="Forma Siderale"&&Object.hasOwn(STARRY_VARIANTS,row.variant)&&row.mode==="rounds"&&Number.isInteger(row.remaining_rounds)&&row.remaining_rounds>=1&&row.remaining_rounds<=STARRY_ROUNDS&&row.concentration===false&&typeof row.note==="string"&&row.note.length<=300&&typeof row.duration_label==="string"&&row.duration_label.length<=160;
// Store separately from the legacy spell/condition array so older clients can
// still open saved characters while a preview transformation is being tested.
export function readStarryState(attrs={}){
 const row=attrs.trasformazione_attiva;
 if(row===undefined||row===null)return null;
 if(!validTransformation(row))throw Error("Trasformazione salvata non riconosciuta: nessun dato modificato.");
 return row;
}
