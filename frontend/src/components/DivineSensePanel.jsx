import React,{useState} from "react";
import {Button} from "@/components/ui/button";
import {divineSenseActive,divineSenseDetect,divineSenseLast,divineSenseKindNames} from "@/lib/divineSenseRules";
const field="w-full bg-input border border-gold-deep/40 p-2 text-base";
const empty={kind:"other",meters:"",totalCover:false,position:""};
export default function DivineSensePanel({attrs,refs,disabled,apply}){
 const [f,setForm]=useState(empty);if(!divineSenseActive(attrs,refs))return null;
 const set=(key,v)=>setForm(old=>({...old,[key]:v}));let p,last,error="";try{last=divineSenseLast(attrs);}catch(e){error=e.message;}
 try{p=divineSenseDetect(attrs,f,refs).percezione_divina_gioco.last;}catch{}
 const describe=r=>r.detected?`${divineSenseKindNames[r.kind]}${r.position?" · "+r.position:""}`:"Nessuna presenza rilevata in queste condizioni.";
 return <details data-testid="divine-sense-detection" className="space-y-2 border-t border-gold-deep/30 pt-2"><summary className="text-gold cursor-pointer">Percezioni reali entro 18 m</summary><p className="text-xs">Registra le condizioni confermate dal Master. Il privilegio rivela tipo e posizione delle creature, non l’identità; per luoghi o oggetti consacrati/dissacrati, solo la presenza.</p>
  <label className="block text-sm">Tipo effettivo<select className={field} value={f.kind} onChange={e=>set("kind",e.target.value)}>{Object.entries(divineSenseKindNames).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
  <label className="block text-sm">Distanza effettiva (m)<input className={field} type="number" min="0" step="any" value={f.meters} onChange={e=>set("meters",e.target.value)}/></label>
  {['celestial','fiend','undead'].includes(f.kind)&&<><label className="block"><input type="checkbox" checked={f.totalCover} onChange={e=>set("totalCover",e.target.checked)}/> Creatura dietro copertura totale</label>{!f.totalCover&&f.meters!==""&&Number(f.meters)<=18&&<label className="block text-sm">Posizione della creatura<input className={field} maxLength={100} value={f.position} onChange={e=>set("position",e.target.value)}/></label>}</>}
  {p&&<p data-testid="divine-sense-preview" className="text-gold text-sm">{describe(p)}</p>}
  <Button type="button" className="w-full" disabled={disabled||!p||Boolean(error)} onClick={()=>{if(apply(a=>divineSenseDetect(a,f,refs)))setForm(empty);}}>REGISTRA PERCEZIONE DIVINA</Button>
  {last&&<p data-testid="divine-sense-last" className="text-sm">Ultimo esito · {describe(last)}</p>}{error&&<p role="alert" className="text-amber-200">{error}</p>}
 </details>;
}
