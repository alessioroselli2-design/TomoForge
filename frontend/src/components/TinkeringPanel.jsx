import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {tinkeringLimit,tinkeringTargets,tinkeringState,tinkeringEffects,applyTinkering,endTinkering} from "@/lib/artificerInfusions";
import {actionBlock} from "@/lib/turnActions";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function TinkeringPanel({attrs,refs,disabled,onChange}){
 const [target,setTarget]=React.useState(""),[effect,setEffect]=React.useState("");
 let rows=[],targets=[],error="",block="";try{rows=tinkeringState(attrs);targets=tinkeringTargets(attrs).filter(t=>!rows.some(r=>r.target===t.target));block=actionBlock(attrs,"action");}catch(e){error=e.message;}
 const limit=tinkeringLimit(attrs,refs);
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="artificer-tinkering"><h4 className="font-heading text-gold">Magia Minore · {rows.length}/{limit}</h4>
 {rows.map(r=><div key={r.target} className="flex items-center justify-between gap-2 text-sm"><span>{r.item} · {tinkeringEffects.find(([id])=>id===r.effect)?.[1]}</span><Button type="button" size="sm" variant="outline" disabled={disabled||Boolean(block)} onClick={()=>{try{onChange(endTinkering(attrs,r.target));}catch(e){toast.error(e.message);}}}>TERMINA</Button></div>)}
 <label className="text-sm block">Oggetto minuscolo<select className={field} value={target} onChange={e=>setTarget(e.target.value)}><option value="">Scegli oggetto nell’inventario</option>{targets.map(r=><option key={r.target} value={r.target}>{r.name}</option>)}</select></label>
 <label className="text-sm block">Effetto<select className={field} value={effect} onChange={e=>setEffect(e.target.value)}><option value="">Scegli effetto</option>{tinkeringEffects.map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>
 {block&&<p className="text-xs text-muted-foreground">{block}</p>}{error&&<p role="alert">{error}</p>}
 <Button type="button" className="w-full" disabled={disabled||!target||!effect||Boolean(error||block)||!limit} onClick={()=>{try{onChange(applyTinkering(attrs,target,effect,refs));setTarget("");setEffect("");}catch(e){toast.error(e.message);}}}>APPLICA MAGIA MINORE</Button>
 {rows.length>=limit&&limit>0&&<p className="text-xs">Al superamento del limite termina l’effetto più vecchio.</p>}</section>;
}
