const text=value=>typeof value==="string"?value.trim():"";
const placeholder=value=>/^(?:I dettagli appariranno dopo la selezione di un record|Dati regolamentari (?:dalla biblioteca privata|dal Grimorio privato)|Le origini di .+ si perdono tra le pagine ingiallite di antichi tomi|Privilegi di sottoclasse:)/i.test(value);
const usable=value=>{const s=text(value);return placeholder(s)?"":s;};
const key=value=>text(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const finish=value=>/[.!?]$/.test(value)?value:value+".";
const joinNames=names=>names.length<2?names[0]||"":names.slice(0,-1).join(", ")+" e "+names.at(-1);
export function characterCardDescription(card={}){
 const attrs=card.attributes||{};
 // Existing personal story takes priority; never modify the saved source.
 const background=usable(card.story);
 if(background)return {label:"Background",text:background};
 const personal=usable(card.description);
 if(personal)return {label:"Descrizione",text:personal};
 const saved=attrs.descrizione_sottoclasse;
 const subclassName=text(attrs.sottoclasse||attrs.subclass);
 const subclass=key(subclassName);
 const features=(Array.isArray(attrs.abilita_sottoclasse)?attrs.abilita_sottoclasse:[]).filter(Boolean);
 const names=[...new Set(features.map(entry=>typeof entry==="object"?usable(entry.nome||entry.name):usable(entry)).filter(Boolean))];
 // Narrative phrasing is deterministic, and individual powers are mentioned
 // only when the corresponding feature is already present in the sheet.
 const has=name=>names.some(value=>key(value)===key(name));
 if(subclass==="circolo delle stelle"&&names.some(name=>["carta celeste","forma siderale","profezia cosmica","costellazioni scintillanti","manto di stelle"].includes(key(name)))){
  const sentences=["Trae il proprio potere dalle costellazioni celesti e dai misteri del firmamento."];
  if(has("Carta Celeste"))sentences.push("Con la Carta Celeste interpreta i segni del cielo.");
  if(has("Forma Siderale"))sentences.push("La Forma Siderale ne trasforma il corpo in una figura luminosa.");
  if(has("Profezia Cosmica"))sentences.push("Grazie alla Profezia Cosmica può influenzare il destino.");
  return {label:"Descrizione",text:sentences.join(" ")};
 }
 if(subclass&&saved&&key(saved.nome)===subclass&&usable(saved.testo))return {label:"Descrizione",text:usable(saved.testo)};
 const snapshot=(card.reference_snapshots||[]).find(s=>s.reference_type==="subclass"&&key(s.name)===subclass);
 if(subclass&&usable(snapshot?.description))return {label:"Descrizione",text:usable(snapshot.description)};
 // Other subclasses: use only information actually saved, without inventing
 // mechanics, character history or higher-level powers.
 if(subclassName&&names.length){
  const opening="Il suo cammino segue gli insegnamenti di "+subclassName+".";
  const details=features.filter(entry=>typeof entry==="object").map(entry=>usable(entry.descrizione||entry.description)).filter(Boolean);
  const first=details[0]?.match(/^.{1,190}?[.!?](?=\s|$)/)?.[0];
  return {label:"Descrizione",text:opening+" "+(first?first:"I suoi privilegi comprendono "+joinNames(names)+".")};
 }
 if(names.length)return {label:"Descrizione",text:finish("Le sue capacità comprendono "+joinNames(names))};
 return {label:"Descrizione",text:""};
}
