// Read-only presentation. Never infer missing game rules.
const norm=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[:.,;!?]/g," ").replace(/\s+/g," ").trim();
export function narrativeOnly(source,fields=[]){
 const keys=new Set();
 for(const {label,value} of fields){
  const v=norm(value),l=norm(label);
  if(!v||v==="—"||!l)continue;
  keys.add(l+" "+v);
  if(l==="ca")keys.add("classe armatura "+v);
  if(l==="pf")keys.add("punti ferita "+v);
 }
 return String(source??"").trim().split(/(?<=[.!?;])\s+|\n+/).map(p=>p.trim()).filter(p=>p&&!keys.has(norm(p))).join(" ");
}
export function spellNarrative(source,{dice="",duration="",damageType="",save="",outcome="",area="",upcast=""}={}){
 let text=String(source||"").trim();
 const eq=(a,b)=>norm(a)===norm(b);
 text=text.replace(/^(Evoca una lama di fuoco) per (\d+\s+minuti?)\s*:\s*attacco in mischia con incantesimo per (\d+d\d+) danni da fuoco,\s*che aumentano usando slot pi[uù] alti\.?$/i,(all,visual,time,formula)=>{
  if(!norm(duration).includes(norm(time))||!eq(formula,dice)||!eq(damageType,"fuoco")||!upcast)return all;
  return visual+" con cui l'incantatore può colpire in mischia.";
 });
 text=text.replace(/^Linea di fulmine lunga (\d+(?:[.,]\d+)?)\s*m(?:etri)? e larga (\d+(?:[.,]\d+)?)\s*m(?:etri)?\s*:\s*(\d+d\d+) danni da fulmine,\s*tiro salvezza Destrezza per dimezzare;\s*\+(\d+d\d+) per slot superiore\.?$/i,(all,length,width,formula,increment)=>{
  if(!eq(formula,dice)||!eq(damageType,"fulmine")||save!=="Des"||outcome!=="metà"||!area.includes(length)||!area.includes(width)||!upcast.includes(increment))return all;
  return "Un fulmine si sprigiona dall'incantatore e attraversa ciò che incontra lungo una linea.";
 });
 // Remove a dimensional qualifier only when both dimensions are printed.
 text=text.replace(/\s+a forma di (?:un|una)\s+cilindro\s+del raggio di\s+(\d+(?:[.,]\d+)?)\s*(?:metri|m)\s+e\s+alt[oa]\s+(\d+(?:[.,]\d+)?)\s*(?:metri|m)\b/gi,(all,r,h)=>area.includes("r"+r+" h"+h)? "":all);
 if(dice&&damageType&&damageType!=="—"){
  const pieces=text.split(/(?<=[.!?])\s+/);
  const kept=pieces.filter(sentence=>{
   const m=sentence.match(/^(?:Infligge|Causa)\s+(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+danni\s+(?:da|di)\s+([a-zà-ù]+)\.?$/i);
   return !(m&&eq(m[1],dice)&&eq(m[2],damageType));
  });
  text=kept.join(" ");
 }
 return text;
}
