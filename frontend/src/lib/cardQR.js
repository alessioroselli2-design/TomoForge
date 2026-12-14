const normalized=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export const qrText=value=>Array.isArray(value)?value.map(qrText).filter(Boolean).join(" "):value&&typeof value==="object"?Object.values(value).map(qrText).filter(Boolean).join(" "):typeof value==="string"||typeof value==="number"?String(value):"";
const extraKeys=["azioni","azioni_bonus","reazioni","azioni_leggendarie","azioni_mitiche","azioni_tana","raggi_oculari","attacchi","attacchi_speciali","tratti","tratti_razza","tratti_razziali","traits","capacita","capacità","capacita_speciali","abilità_speciali","abilita_speciali","caratteristiche_speciali","resistenze","immunita","immunità","vulnerabilita","sensi","linguaggi","abilità","abilita","effetto","effetti","descrizione_completa","testo_completo","benefici","proprieta","proprietà","privilegi","abilita_sottoclasse","competenze","attunement","sintonia"];
const absent=(value,printed)=>{const text=normalized(qrText(value));return text&&text!=="no"&&text!=="nessuno"&&!printed.includes(text);};
export function needsDetailsQR(card,root){
 if(!card?.id||!root)return false;
 const printed=normalized(root.innerText||root.textContent);
 const story=String(card.story||"").trim();
 if(story&&!/^(Dati regolamentari (dalla biblioteca privata|dal Grimorio privato)|Le origini di .+ si perdono tra le pagine ingiallite di antichi tomi)/i.test(story)&&absent(story,printed))return true;
 for(const node of root.querySelectorAll("[data-qr-full]")){
  const full=normalized(node.getAttribute("data-qr-full"));
  const actual=normalized(node.innerText||node.textContent);
  if(full&&full!==actual&&!printed.includes(full))return true;
  if(node.clientWidth&&node.clientHeight&&(node.scrollHeight>node.clientHeight+2||node.scrollWidth>node.clientWidth+2))return true;
 }
 return extraKeys.some(key=>absent(card.attributes?.[key],printed));
}
