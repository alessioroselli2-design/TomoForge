import React from "react";
import {Button} from "@/components/ui/button";
import {abjurationWard,projectedWardAvailable,projectArcaneWard,spellResistance} from "@/lib/abjuration";
import {toast} from "sonner";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function ArcaneWardPanel({attrs,refs,disabled,onChange}){
 const [target,setTarget]=React.useState(""),[distance,setDistance]=React.useState(""),[amount,setAmount]=React.useState(""),[visible,setVisible]=React.useState(false),[result,setResult]=React.useState(null);
 let ward=null,error="",available=false,preview=null;
 try{ward=abjurationWard(attrs,refs);available=projectedWardAvailable(attrs,refs);if(available&&target&&distance&&amount&&visible)preview=projectArcaneWard(attrs,{target,distance,amount,visible},refs);}catch(e){error=e.message;}
 if(!ward&&!error)return null;
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="arcane-ward-panel">
 <h4 className="font-heading text-gold">Interdizione Arcana</h4>
 {ward&&<><p data-testid="arcane-ward-hp" className="text-gold">{ward.created?ward.hp+" / "+ward.max+" PF dell’interdizione":"Non creata · massimo "+ward.max+" PF"}</p><p className="text-xs text-muted-foreground">Separata dai tuoi PF: assorbe i danni prima delle tue difese. Il lancio verificato di Abiurazione la crea o ripristina automaticamente; il riposo lungo la termina.</p>
 {ward.level>=6&&<details className="space-y-2"><summary className="cursor-pointer">Interdizione Proiettata · reazione</summary>
 {!available?<p className="text-xs text-muted-foreground">Occorrono PF nell’interdizione e una reazione disponibile.</p>:<div className="space-y-2 pt-2">
 <label className="block">Altra creatura<input className={field} value={target} maxLength={100} onChange={e=>setTarget(e.target.value)}/></label>
 <label className="block">Distanza in metri<input type="number" min="0" max="9" step="0.5" className={field} value={distance} onChange={e=>setDistance(e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)}/> Creatura visibile che sta subendo danni</label>
 <label className="block">Danni subiti prima delle difese personali della creatura<input type="number" min="1" max="9999" className={field} value={amount} onChange={e=>setAmount(e.target.value)}/></label>
 {preview&&<p className="text-gold">{preview.absorbed} assorbiti · {preview.damage} danni residui da risolvere al tavolo.</p>}
 <Button type="button" className="w-full" disabled={disabled||!preview} onClick={()=>{try{const r=projectArcaneWard(attrs,{target,distance,amount,visible},refs);onChange(r.patch);setResult(r);setTarget("");setDistance("");setVisible(false);setAmount("");}catch(e){toast.error(e.message);}}}>PROIETTA INTERDIZIONE</Button>
 </div>}
 </details>}
 {spellResistance(attrs,refs)&&<p className="text-xs text-muted-foreground">Resistenza agli Incantesimi: vantaggio ai TS contro incantesimi e resistenza ai loro danni; indica l’origine reale dell’effetto.</p>}</>}
 {result&&<p role="status">{result.target}: {result.absorbed} assorbiti · {result.damage} residui. La sua scheda non viene modificata.</p>}
 {error&&<p role="alert">{error}</p>}
 </section>;
}
