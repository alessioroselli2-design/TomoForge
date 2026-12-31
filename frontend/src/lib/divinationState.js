export const thirdEyeModes=Object.freeze({
 darkvision:{label:"Scurovisione",description:"Vedi al buio entro 18 m.",range:18},
 ethereal:{label:"Vista eterea",description:"Vedi nel Piano Etereo entro 18 m.",range:18},
 language:{label:"Comprensione superiore",description:"Puoi leggere qualsiasi lingua scritta.",range:null},
 invisibility:{label:"Vista nell'invisibile",description:"Puoi vedere creature e oggetti invisibili entro 3 m.",range:3}
});
export function thirdEyeState(a={}){
 const row=a.terzo_occhio_gioco;
 if(row==null)return null;
 if(row.version!==1||!Object.hasOwn(thirdEyeModes,row.mode)||typeof row.active!=="boolean")throw Error("Stato di Terzo Occhio non riconosciuto.");
 return row;
}
export function endThirdEye(a){
 const row=thirdEyeState(a);
 return row?.active?{terzo_occhio_gioco:{...row,active:false}}:{};
}
export function resetThirdEye(a){return a.terzo_occhio_gioco!=null?{terzo_occhio_gioco:null}:{};}
