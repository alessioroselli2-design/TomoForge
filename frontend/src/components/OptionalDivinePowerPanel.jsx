import React from "react";
import {Button} from "@/components/ui/button";
import {divinePowerInfo,divinePowerToggle,harnessDivinePower} from "@/lib/optionalDivinePower";
import {toast} from "sonner";
export default function OptionalDivinePowerPanel({attrs,refs,disabled,onChange}){
 const [slot,setSlot]=React.useState("");let p;
 try{p=divinePowerInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!p)return null;
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const selected=p.slots.find(r=>String(r.i)===slot);
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="optional-divine-power"><h4 className="font-heading text-gold">Imbrigliare il Potere Divino</h4>
  <label className="block text-sm"><input type="checkbox" checked={p.enabled} disabled={disabled} onChange={e=>apply(()=>divinePowerToggle(attrs,e.target.checked,refs))}/> Regola opzionale di Tasha concordata per la campagna</label>
  {p.enabled&&<><p>Utilizzi {p.pool.available}/{p.pool.total} · Incanalare Divinità {p.channelPool?.available??0}/{p.channelPool?.total??0}</p><p className="text-xs text-muted-foreground">Una preghiera al simbolo sacro come azione bonus. Recupera uno slot consumato fino al livello {p.cap}.{p.classes.length>1&&" Chierico e Paladino condividono il contatore; si usa il limite più alto, senza sommarli."}</p>
  <label className="block">Slot consumato<select aria-label="Slot da recuperare" className="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base" value={selected?slot:""} disabled={disabled} onChange={e=>setSlot(e.target.value)}><option value="">Scegli slot</option>{p.slots.map(r=><option key={r.i} value={r.i}>Livello {r.level} · {r.recovery==="breve"?"Patto":r.origin==="tf:sorcery"?"Creato":"Ordinario"} ({r.used}/{r.total} consumati)</option>)}</select></label>
  <Button type="button" className="w-full" disabled={disabled||Boolean(p.blocked)||!selected} onClick={()=>{if(apply(()=>harnessDivinePower(attrs,slot,refs)))setSlot("");}}>RECUPERA SLOT</Button>{p.blocked&&<p className="text-xs text-amber-200">{p.blocked}</p>}</>}
 </section>;
}
