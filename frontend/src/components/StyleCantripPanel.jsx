import React from "react";
import {Button} from "@/components/ui/button";
import {styleCantripInfo,learnStyleCantrips,styleCantripReplacementOptions} from "@/lib/styleCantrips";
const field="w-full bg-input border p-2 min-h-11";
export default function StyleCantripPanel({attrs,refs,catalog,disabled,apply}){
 const [picks,setPicks]=React.useState({});
 let info=[],error="";
 try{info=styleCantripInfo(attrs,catalog,refs);}catch(e){error=e.message;}
 if(!info.length&&!error)return null;
 return <div data-testid="style-cantrips" className="space-y-2 border border-border p-2">{error&&<p role="alert">{error}</p>}{info.map(p=><div key={p.id} className="space-y-1"><h4 className="text-gold">{p.label} · {p.name}</h4>
 {p.selected.length?<p>{p.selected.map(r=>r.name).join(" · ")}{!p.verified&&" · riferimenti da verificare"}</p>:<>{[0,1].map(i=><label key={i} className="block">Trucchetto {i+1} ({p.name})<select className={field} disabled={disabled} value={picks[p.id]?.[i]??""} onChange={e=>setPicks(v=>({...v,[p.id]:{...v[p.id],[i]:e.target.value}}))}><option value="">Scegli dalla lista verificata</option>{p.choices.filter(r=>r.id!==picks[p.id]?.[1-i]).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>)}<Button type="button" className="w-full" disabled={disabled||!picks[p.id]?.[0]||!picks[p.id]?.[1]||picks[p.id][0]===picks[p.id][1]} onClick={()=>apply(a=>learnStyleCantrips(a,catalog,p.id,[picks[p.id][0],picks[p.id][1]],refs))}>APPRENDI DUE TRUCCHETTI</Button></>}
 </div>)}</div>;
}
export function StyleCantripAdvance({attrs,refs,catalog,className,nextLevel,value,onChange,disabled}){
 let p=null;try{p=styleCantripReplacementOptions(attrs,catalog,className,nextLevel,refs);}catch{}
 if(!p)return null;
 return <details data-testid="style-cantrip-advance" className="space-y-2 border border-border p-2"><summary className="text-gold">{p.label} · sostituisci un trucchetto (facoltativo)</summary>
 <label className="block">Trucchetto da sostituire<select className={field} disabled={disabled} value={value?.from??""} onChange={e=>onChange({from:e.target.value,to:""})}><option value="">Mantieni entrambi</option>{p.from.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}</select></label>
 {value?.from&&<label className="block">Nuovo trucchetto<select className={field} disabled={disabled} value={value?.to??""} onChange={e=>onChange({...value,to:e.target.value})}><option value="">Scegli trucchetto</option>{p.to.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
 </details>;
}
