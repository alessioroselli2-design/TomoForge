// The owner's reviewed PHB equipment table (physical p.150). A linked,
// verified source identity is required rather than an editable card label.
const names=new Set(["bacchetta in legno di tasso (focus druidico)","bastone di legno (focus druidico)","rametto di vischio (focus druidico)","totem (focus druidico)"]);
const clean=v=>String(v??"").normalize("NFC").trim().toLowerCase();
export function druidicFocusReference(reference){
 if(reference?.reference_type!=="equipment"||reference?.review_status!=="verified"||reference?.is_trusted!==true||typeof reference.id!=="string"||!reference.id||!names.has(clean(reference.name)))return null;
 const source=(reference.source_refs??[]).find(r=>r?.role==="focus_from_original_table_20261026"&&Number(r.page)===150&&/^manuale_del_giocatore__\d+\.pdf$/i.test(r.filename??"")&&r.language==="it");
 return source?{id:reference.id,name:reference.name,edition:"2014"}:null;
}
