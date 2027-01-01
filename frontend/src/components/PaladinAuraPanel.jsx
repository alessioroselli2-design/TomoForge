import React,{useState} from "react";
import {Button} from "@/components/ui/button";
import {paladinAuraInfo,paladinAuraLast,paladinAllySave} from "@/lib/paladinAura";
const field="w-full min-h-11 bg-input border border-gold-deep/40 p-2 text-base";
const empty={target:"",meters:"",friendly:false,against:"other",first:"",second:"",modifier:"",dc:"",mode:"normal",otherAura:"0"};
export default function PaladinAuraPanel({attrs,refs,dynamic,disabled,apply}){
 const p=paladinAuraInfo(attrs,refs,dynamic),[form,setForm]=useState(empty);if(!p)return null;
 const set=(key,value)=>setForm(old=>({...old,[key]:value}));
 let result=null,error="",last=null;try{last=paladinAuraLast(attrs);}catch(e){error=e.message;}
 try{result=paladinAllySave(attrs,form,refs,dynamic).aura_paladino_gioco.last;}catch{}
 return <details data-testid="paladin-aura" className="space-y-2 border border-gold-deep/40 p-3"><summary className="font-heading text-gold cursor-pointer">Aura di Protezione{p.courage?" e Coraggio":""}{p.devotion?" e Devozione":""}</summary>
  <p className="text-sm">Portata {p.range} m · {p.conscious?p.bonus===null?"Carisma non verificato":"+"+p.bonus+" ai tiri salvezza":"Aura inattiva: Paladino non cosciente"}{p.courage&&p.conscious?" · immunità alla paura":""}{p.devotion&&p.conscious?" · immunità al fascino":""}. Nessuna azione o reazione spesa.</p>
  {p.conscious&&<><p className="text-xs text-muted-foreground">Puoi registrare un tiro effettivo di una creatura amica vicina; la sua scheda non viene modificata.</p>
   <label className="block text-sm">Creatura amica<input aria-label="Creatura amica dell’aura" className={field} maxLength={100} value={form.target} onChange={e=>set("target",e.target.value)}/></label>
   <label className="block text-sm">Distanza effettiva (m)<input className={field} type="number" min="0" step="any" value={form.meters} onChange={e=>set("meters",e.target.value)}/></label>
   <label className="block text-sm"><input type="checkbox" checked={form.friendly} onChange={e=>set("friendly",e.target.checked)}/> Creatura effettivamente amica</label>
   <label className="block text-sm">Tipo di tiro salvezza<select className={field} value={form.against} onChange={e=>set("against",e.target.value)}><option value="other">Altro tiro salvezza</option><option value="fear">Contro paura</option><option value="charm">Contro fascino</option></select></label>
   {(form.against==="fear"&&p.courage||form.against==="charm"&&p.devotion)?<p className="text-gold text-sm">La creatura amica entro l’aura è immune alla condizione {form.against==="fear"?"spaventato":"affascinato"}.</p>:<>
    <label className="block text-sm">Modalità del tiro<select className={field} value={form.mode} onChange={e=>set("mode",e.target.value)}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>
    {[["first","Primo d20 effettivo",1,20],...(form.mode!=="normal"?[["second","Secondo d20 effettivo",1,20]]:[]),["modifier","Modificatore TS senza aura",-30,99],["otherAura","Bonus di altra Aura di Protezione (non cumulabile)",0,10],["dc","CD effettiva",1,99]].map(([key,label,min,max])=><label key={key} className="block text-sm">{label}<input className={field} type="number" min={min} max={max} value={form[key]} onChange={e=>set(key,e.target.value)}/></label>)}
   </>}
   {result&&<p data-testid="paladin-aura-preview" className="text-gold text-sm">{result.immune?(result.against==="fear"?"Immunità alla paura":"Immunità al fascino"):`TS ${result.total} contro CD ${result.dc} · ${result.success?"riuscito":"fallito"} · +${result.bonus} aura`}</p>}
   <Button type="button" className="w-full" disabled={disabled||!result||Boolean(error)} onClick={()=>{if(apply(a=>paladinAllySave(a,form,refs,dynamic)))setForm(empty);}}>REGISTRA ESITO DELL’AURA</Button>
  </>}
  {last&&<p data-testid="paladin-aura-last" className="text-sm">Ultimo esito · {last.target}: {last.immune?(last.against==="fear"?"immunità alla paura":"immunità al fascino"):`${last.total} contro CD ${last.dc} · ${last.success?"riuscito":"fallito"}`}</p>}
  {error&&<p role="alert" className="text-amber-200">{error}</p>}
 </details>;
}
