import React from "react";
import {druidTimelessBody,druidNaturalAge,zealotWarriorOfGods,zealotMaterialWaiverOptions} from "@/lib/worldPassiveRules";
const format=n=>new Intl.NumberFormat("it-IT",{maximumFractionDigits:3}).format(n);
export function DruidNaturalAgePanel({attrs,refs}){
 const [current,setCurrent]=React.useState(""),[elapsed,setElapsed]=React.useState("");
 if(!druidTimelessBody(attrs,refs))return null;
 const result=druidNaturalAge(attrs,{current,elapsed},refs);
 return <section data-testid="druid-natural-age" className="space-y-1 border border-gold-deep/40 p-2 text-sm"><h4 className="font-heading text-gold">Corpo Senza Tempo · età naturale</h4>
 <p>Calcola soltanto gli anni effettivamente trascorsi dopo aver ottenuto il privilegio; non modifica l’età per effetti magici.</p>
 <label className="block">Età biologica all’inizio (anni)<input type="number" min="0" max="10000" step="0.01" value={current} onChange={e=>setCurrent(e.target.value)} className="w-full bg-input border p-2"/></label>
 <label className="block">Anni naturali trascorsi<input type="number" min="0" max="10000" step="0.01" value={elapsed} onChange={e=>setElapsed(e.target.value)} className="w-full bg-input border p-2"/></label>
 {result&&<p data-testid="druid-age-result" className="text-gold">Invecchiamento: {format(result.aged)} anni. Età biologica risultante: {format(result.after)} anni.</p>}
 </section>;
}
export function ZealotMaterialWaiverPanel({attrs,refs,catalog}){
 const [selected,setSelected]=React.useState("");
 if(!zealotWarriorOfGods(attrs,refs))return null;
 const options=zealotMaterialWaiverOptions(attrs,catalog,refs),picked=options.find(r=>r.id===selected);
 return <section data-testid="zealot-material-waiver" className="space-y-1 border border-gold-deep/40 p-2 text-sm"><h4 className="font-heading text-gold">Guerriero degli Dèi · ritorno in vita</h4>
 <p>Per un incantesimo che serve soltanto a riportarti in vita, non a renderti non morto, il lanciatore non deve fornire le componenti materiali.</p>
 {options.length>0&&<label className="block">Incantesimo esterno effettivo<select className="w-full bg-input border p-2" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Scegli incantesimo</option>{options.map(r=><option key={r.id} value={r.id}>{r.name} · {r.level}° livello</option>)}</select></label>}
 {picked&&<p data-testid="zealot-waiver-result" className="text-gold">Componenti materiali richieste: nessuna. Valore minimo ordinario evitato: {format(picked.minimumGold)} mo.</p>}
 <p>Per un altro incantesimo, verifica al tavolo che il suo unico scopo sia riportarti in vita.</p><p>Il privilegio non ripristina automaticamente i PF, non spende slot del lanciatore e non annulla altre condizioni o conseguenze. Registra il ritorno solo dopo che è avvenuto al tavolo.</p>
 </section>;
}
