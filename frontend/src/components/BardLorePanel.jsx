import React from "react";
import {Button} from "@/components/ui/button";
import {cuttingWords,cuttingWordsInfo} from "@/lib/bardLore";
import {toast} from "sonner";
const field="w-full min-h-11 border border-gold-deep/40 rounded-none bg-input p-2 text-base";
const blank={kind:"attack",target:"",distance:"",visible:false,hears:"",charm:"",roll:"",total:"",natural:"",dc:"",criticalThreshold:"20"};
const outcomes={miss:"mancato",critical:"critico",success:"riuscito",failure:"fallito"};
const describe=r=>r.name+": "+(r.kind==="damage"?"danni":"totale")+" "+r.total+(r.outcome?" · "+outcomes[r.outcome]:"");
export default function BardLorePanel({attrs,refs,disabled,onChange}){
 const [form,setForm]=React.useState(blank),[result,setResult]=React.useState("");
 const set=(k,v)=>setForm(old=>({...old,[k]:v}));
 const info=cuttingWordsInfo(attrs,refs);
 if(!info)return null;
 let preview=null,error="";
 try{if(form.roll)preview=cuttingWords(attrs,form,refs);}catch(e){error=e.message;}
 return <details className="space-y-2 border border-gold-deep/40 p-2 text-sm"><summary className="font-heading text-gold">Parole Taglienti · {info.available} utilizzi di Ispirazione Bardica · d{info.die}</summary>
 <p className="text-xs">Reazione prima che il Master determini l'esito o applichi i danni. Sottrae un dado dal tiro di una creatura visibile entro 18 m.</p>
 {info.block&&<p className="text-amber-200">{info.block}</p>}
 {info.available>0&&!info.block&&<>
 <label className="block">Tiro della creatura<select className={field} value={form.kind} onChange={e=>setForm(old=>({...old,kind:e.target.value,natural:"",dc:"",total:"",roll:""}))}><option value="attack">Tiro per colpire</option><option value="check">Prova di caratteristica</option><option value="damage">Tiro di danno</option></select></label>
 <label className="block">Creatura<input className={field} maxLength={100} value={form.target} onChange={e=>set("target",e.target.value)}/></label>
 <label className="block">Distanza (metri)<input type="number" min="0" max="18" step="0.5" className={field} value={form.distance} onChange={e=>set("distance",e.target.value)}/></label>
 <label className="flex items-center gap-2"><input type="checkbox" checked={form.visible} onChange={e=>set("visible",e.target.checked)}/> La creatura è visibile</label>
 <label className="block">La creatura può sentirti?<select className={field} value={form.hears} onChange={e=>set("hears",e.target.value)}><option value="">Scegli</option><option value="yes">Sì</option><option value="no">No</option></select></label>
 <label className="block">Immunità all'essere affascinata<select className={field} value={form.charm} onChange={e=>set("charm",e.target.value)}><option value="">Scegli</option><option value="no">Non immune</option><option value="yes">Immune</option><option value="unknown">Non nota: decide il Master</option></select></label>
 <label className="block">{form.kind==="damage"?"Danni tirati prima delle riduzioni":"Totale già tirato dalla creatura"}<input type="number" min={form.kind==="damage"?0:-30} max="9999" className={field} value={form.total} onChange={e=>set("total",e.target.value)}/></label>
 {form.kind==="attack"&&<><label className="block">d20 naturale del tiro (se noto)<input type="number" min="1" max="20" className={field} value={form.natural} onChange={e=>set("natural",e.target.value)}/></label>{form.natural&&<label className="block">Soglia di critico dell'attaccante (se diversa)<select className={field} value={form.criticalThreshold} onChange={e=>set("criticalThreshold",e.target.value)}><option value="20">20 (normale)</option><option value="19">19–20</option><option value="18">18–20</option></select></label>}</>}
 {form.kind!=="damage"&&<label className="block">{form.kind==="attack"?"CA":"CD"} effettiva (se nota)<input type="number" min="1" max="99" className={field} value={form.dc} onChange={e=>set("dc",e.target.value)}/></label>}
 <label className="block">Risultato del d{info.die}<input type="number" min="1" max={info.die} className={field} value={form.roll} onChange={e=>set("roll",e.target.value)}/></label>
 {preview&&<p className="text-gold">{describe(preview)}{preview.uncertain?" · se non immune":""}. Il Master applica il risultato.</p>}
 {error&&<p className="text-amber-200">{error}</p>}
 <Button type="button" className="w-full" disabled={disabled||!preview} onClick={()=>{try{onChange(preview.patch);setResult(describe(preview)+(preview.uncertain?" · se non immune":""));setForm(blank);}catch(e){toast.error(e.message);}}}>REGISTRA PAROLE TAGLIENTI</Button>
 </>}
 {result&&<p role="status">{result}</p>}
 </details>;
}
