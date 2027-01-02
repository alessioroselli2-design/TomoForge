import {verifiedSpellbookReference,verifiedAttunedSpellbooks} from "./verifiedSpellbookItems";
const names=[["Archivio di Astromanzia",119],["Atlante degli Orizzonti Sconfinati",120],["Codice Planare",120],["Compendio Alchemico",121],["Cristallo della Cronistoria",121],["Grimorio Arcano +2",127],["Manoscritto Ingannevole",128],["Sillabario delle Emozioni",131],["Tomo di Spiriti e Carne",135],["Trattato Fulminante",136],["Versi Protettivi",136]];
const make=(name="Archivio di Astromanzia",page=119)=>({id:"ref-item",name,reference_type:"item",review_status:"verified",is_trusted:true,attributes:{rarita:"raro",sintonia:"Sì (da parte di un mago)"},source_refs:[{filename:"Calderone Omnicomprensivo di Tasha.pdf",page}]});
test("all eleven exact owner Tasha spellbook forms, including disk and crystal, qualify by source",()=>{
 for(const [name,page] of names)expect(verifiedSpellbookReference(make(name,page))).toMatchObject({name,source:"Tasha"});
 expect(verifiedSpellbookReference(make("Grimorio Arcano (+1, +2 o +3)",128))).toMatchObject({source:"Tasha"});
 expect(verifiedSpellbookReference(make("Grimorio Arcano +4",128))).toBeNull();
 expect(verifiedSpellbookReference(make("Archivio di Astromanzia",150))).toBeNull();
 expect(verifiedSpellbookReference(make("Tomo del Chiaro Pensiero",119))).toBeNull();
 expect(verifiedSpellbookReference({...make(),is_trusted:false})).toBeNull();
 expect(verifiedSpellbookReference({...make(),source_refs:[]})).toBeNull();
 expect(verifiedSpellbookReference({...make(),reference_type:"spell"})).toBeNull();
});
test("an explicitly verified other book can qualify, mere mention of spellbook or magic book cannot",()=>{
 const r={...make("Libro della prova",54),source_refs:[{filename:"Manuale verificato.pdf",page:54}]};
 expect(verifiedSpellbookReference({...r,description:"Per il mago funziona come un libro degli incantesimi."})).toMatchObject({name:r.name});
 expect(verifiedSpellbookReference({...r,description:"Il mago può scrivere nel proprio libro degli incantesimi."})).toBeNull();
 expect(verifiedSpellbookReference({...r,description:"Un libro magico contiene delle rune."})).toBeNull();
});
test("actual linked attuned item identity, not a misleading user card name, exact source and current eligibility",()=>{
 const a={classe:"Mago",sottoclasse:"Ordine degli Scribi",livello:10,regolamento:"2014",effetti_equipaggiamento:{attuned:[{id:"real",name:"Libro della campagna"},{id:"fake",name:"Archivio di Astromanzia"},{id:"wrong",name:"Codice"}]}};
 const ref=make(),loaded={real:{card:{id:"real",type:"item",name:"Libro della campagna",reference_ids:[ref.id]},reference:ref},fake:{card:{id:"fake",type:"item",name:"Archivio di Astromanzia",reference_ids:["bad"]},reference:ref},wrong:{card:{id:"wrong",type:"item",name:"Codice",reference_ids:[ref.id]},reference:{...ref,attributes:{...ref.attributes,sintonia:"Sì (da parte di un druido)"}}}};
 expect(verifiedAttunedSpellbooks(a,loaded)).toEqual([{id:"real",name:"Libro della campagna",referenceId:ref.id,source:"Tasha"}]);
 expect(verifiedAttunedSpellbooks({...a,effetti_equipaggiamento:{attuned:[]}},loaded)).toEqual([]);
});
