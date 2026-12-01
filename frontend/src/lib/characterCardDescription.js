const text=value=>typeof value==="string"?value.trim():"";
const placeholder=value=>/^(?:I dettagli appariranno dopo la selezione di un record|Dati regolamentari (?:dalla biblioteca privata|dal Grimorio privato)|Le origini di .+ si perdono tra le pagine ingiallite di antichi tomi)/i.test(value);
const usable=value=>{const s=text(value);return placeholder(s)?"":s;};
const key=value=>text(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export function characterCardDescription(card={}){
 const attrs=card.attributes||{};
 // The narrative background has its own existing story field, distinct from
 // the rules background (e.g. Eremita). Never erase either stored value.
 const background=usable(card.story);
 if(background)return {label:"Background",text:background};
 const personal=usable(card.description);
 if(personal)return {label:"Descrizione",text:personal};
 const saved=attrs.descrizione_sottoclasse;
 const subclass=key(attrs.sottoclasse||attrs.subclass);
 if(subclass&&saved&&key(saved.nome)===subclass&&usable(saved.testo))return {label:"Descrizione",text:usable(saved.testo)};
 const snapshot=(card.reference_snapshots||[]).find(s=>s.reference_type==="subclass"&&key(s.name)===subclass);
 if(subclass&&usable(snapshot?.description))return {label:"Descrizione",text:usable(snapshot.description)};
 const names=(Array.isArray(attrs.abilita_sottoclasse)?attrs.abilita_sottoclasse:[]).map(entry=>typeof entry==="object"&&entry?usable(entry.nome||entry.name):"").filter(Boolean);
 if(names.length)return {label:"Descrizione",text:"Privilegi di sottoclasse: "+[...new Set(names)].join(", ")+ "."};
 return {label:"Descrizione",text:""};
}
