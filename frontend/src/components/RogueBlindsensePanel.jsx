import React,{useState} from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {rogueBlindsenseAvailable,rogueBlindsenseHearing,rogueBlindsenseLocate,rogueBlindsenseLast} from "@/lib/rogueBlindsense";
const field="w-full min-h-11 bg-input border border-gold-deep/40 p-2 text-base";
const empty={target:"",meters:"",hidden:false,invisible:false,canHear:true};
export default function RogueBlindsensePanel({attrs,refs,disabled,onChange}){
 const [f,setForm]=useState(empty);if(!rogueBlindsenseAvailable(attrs,refs))return null;
 const set=(key,v)=>setForm(old=>({...old,[key]:v}));let p,last,error="";
 try{last=rogueBlindsenseLast(attrs);}catch(e){error=e.message;}
 try{p=rogueBlindsenseLocate(attrs,f,refs).percezione_cieca_gioco.last;}catch{}
 return <details data-testid="rogue-blindsense" className="space-y-2 border border-gold-deep/40 p-3"><summary className="text-gold font-heading cursor-pointer">Percezione Cieca</summary>
  <p className="text-sm">Posizione di creature invisibili o nascoste entro 3 m, se puoi udire. Non le vedi e lo svantaggio per bersaglio non visibile rimane.</p>
  {!rogueBlindsenseHearing(attrs)&&<p className="text-amber-200 text-sm">Al momento non puoi udire.</p>}
  <label className="block text-sm">Creatura effettiva<input className={field} maxLength={100} value={f.target} onChange={e=>set("target",e.target.value)}/></label>
  <label className="block text-sm">Distanza effettiva (m)<input className={field} type="number" min="0" step="any" value={f.meters} onChange={e=>set("meters",e.target.value)}/></label>
  {[["hidden","Creatura nascosta"],["invisible","Creatura invisibile"],["canHear","Nessun impedimento esterno all’udito"]].map(([key,label])=><label key={key} className="block text-sm"><input type="checkbox" checked={f[key]} onChange={e=>set(key,e.target.checked)}/> {label}</label>)}
  {p&&<p data-testid="rogue-blindsense-preview" className="text-gold text-sm">{p.located?"Conosci la posizione della creatura, non la vedi.":"Percezione Cieca non rivela la posizione."}</p>}
  <Button type="button" className="w-full" disabled={disabled||!p||Boolean(error)} onClick={()=>{try{onChange(rogueBlindsenseLocate(attrs,f,refs));setForm(empty);}catch(e){toast.error(e.message);}}}>REGISTRA PERCEZIONE</Button>
  {last&&<p data-testid="rogue-blindsense-last" className="text-sm">Ultimo esito · {last.target}: {last.located?"posizione conosciuta":"non localizzata"} (round {last.round}).</p>}
  {error&&<p role="alert" className="text-amber-200">{error}</p>}
 </details>;
}
