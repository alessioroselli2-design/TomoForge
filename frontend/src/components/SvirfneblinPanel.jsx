import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {svirfFeat,svirfBlindState,svirfBlindRepeat,svirfResources} from "@/lib/svirfneblinMagic";
import {classFeatures,featurePool} from "@/lib/classFeatures";
export default function SvirfneblinPanel({attrs,refs,disabled,onChange}){
 const [id,setId]=React.useState(""),[save,setSave]=React.useState(""),[endTurn,setEndTurn]=React.useState(false);
 if(!svirfFeat(attrs,refs))return null;
 let s,pools;try{s=svirfBlindState(attrs);pools=svirfResources.flatMap(r=>{const f=classFeatures(attrs,refs).find(x=>x.id===r.id);return f?[{label:r.label,...featurePool(attrs,f)}]:[];});}catch(e){return <p role="alert">{e.message}</p>;}
 const active=s.blinds.filter(r=>attrs.effetti_attivi?.some(e=>e.id===r.id)),current=active.find(r=>r.id===id)??active[0],field="w-full border bg-input p-2";
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="svirfneblin-panel"><h4 className="font-heading text-gold">Magia degli Svirfneblin</h4>
 <p>Anti-Individuazione a volontà su te stesso, senza componente materiale. Incantesimi innati su Intelligenza, dal grimorio.</p>
 {pools.map(r=><p key={r.label}>{r.label.replace("Magia Svirfneblin · ","")} · {r.available}/{r.total} · riposo lungo</p>)}
 {active.length>0&&<div><label className="block">Creatura con Cecità/Sordità<select className={field} value={current?.id} onChange={e=>setId(e.target.value)}>{active.map(r=><option key={r.id} value={r.id}>{r.target} · {r.condition==="blind"?"accecato":"assordato"}</option>)}</select></label><p>TS Costituzione CD {current?.dc}</p><label className="block">Totale nuovo TS<input type="number" className={field} value={save} onChange={e=>setSave(e.target.value)}/></label><label className="block"><input type="checkbox" checked={endTurn} onChange={e=>setEndTurn(e.target.checked)}/> È il termine del turno della creatura</label><Button type="button" disabled={disabled||save===""||!endTurn} onClick={()=>{try{onChange(svirfBlindRepeat(attrs,{id:current.id,saveTotal:save,endTurn}));setSave("");setEndTurn(false);}catch(e){toast.error(e.message);}}}>REGISTRA NUOVO TS</Button></div>}{s.lastRepeat&&<p>{s.lastRepeat.target} · {s.lastRepeat.success?"TS riuscito, effetto terminato":"TS fallito"}</p>}</section>;
}
