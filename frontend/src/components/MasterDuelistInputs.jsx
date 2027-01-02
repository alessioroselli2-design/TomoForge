import React from "react";
const field="w-full min-h-11 bg-input border border-border px-2";
export default function MasterDuelistInputs({value,set,forcedDisadvantage=false,preview,error,includeOriginal=false,children}){
 const disadvantage=forcedDisadvantage||value.disadvantage===true;
 return <div className="space-y-2 border border-gold-deep/40 p-2 text-sm"><strong className="text-gold">Maestro Duellante · ripeti il tiro mancato</strong>{children}
 {includeOriginal&&<label className="block">d20 del tiro realmente mancato<input className={field} type="number" min="1" max="20" value={value.original??""} onChange={e=>set({original:e.target.value})}/></label>}
 <label className="block"><input type="checkbox" checked={disadvantage} disabled={forcedDisadvantage} onChange={e=>set({disadvantage:e.target.checked,second:""})}/> Svantaggio ancora presente (annulla il vantaggio)</label>
 <label className="block">Primo nuovo d20<input className={field} type="number" min="1" max="20" value={value.first??""} onChange={e=>set({first:e.target.value})}/></label>
 {!disadvantage&&<label className="block">Secondo nuovo d20<input className={field} type="number" min="1" max="20" value={value.second??""} onChange={e=>set({second:e.target.value})}/></label>}
 <label className="block">CA effettiva del bersaglio (se nota)<input className={field} type="number" min="1" max="99" value={value.ac??""} onChange={e=>set({ac:e.target.value,outcome:""})}/></label>
 {!value.ac&&<label className="block">Esito del nuovo tiro al tavolo<select className={field} value={value.outcome??""} onChange={e=>set({outcome:e.target.value})}><option value="">Scegli (se non è 1 o un critico naturale)</option><option value="hit">Colpito</option><option value="miss">Mancato</option><option value="critical">Critico</option></select></label>}
 {preview&&<p data-testid="master-duelist-result" className="text-gold">d20 {preview.natural} · totale {preview.total} · {({hit:"Colpito",miss:"Mancato",critical:"Critico"})[preview.outcome]}</p>}{error&&<p className="text-amber-200 text-xs">{error}</p>}
 </div>;
}
