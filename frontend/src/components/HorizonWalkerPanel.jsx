import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {horizonWalker,planarMark,markPlanar,portalInfo,detectPortal} from "@/lib/horizonWalker";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const blank={target:"",distance:"",visible:false,found:"",direction:"",portalDistance:""};
export default function HorizonWalkerPanel({attrs,refs,disabled,onChange}){
 const [form,setForm]=React.useState(blank);
 const c=horizonWalker(attrs,refs);if(!c)return null;
 let mark,portal;try{mark=planarMark(attrs,refs);portal=portalInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 const set=(k,v)=>setForm(old=>({...old,[k]:v}));
 const apply=fn=>{try{onChange(fn());setForm(blank);}catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="horizon-walker">
 <h3 className="font-heading text-gold">Viandante dell’Orizzonte</h3>
 <details><summary>Combattente Planare · azione bonus</summary>
 <label className="block">Creatura visibile<input className={field} maxLength="100" value={form.target} onChange={e=>set("target",e.target.value)}/></label>
 <label className="block">Distanza (m)<input className={field} type="number" min="0" max="9" value={form.distance} onChange={e=>set("distance",e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={form.visible} onChange={e=>set("visible",e.target.checked)}/> La creatura è visibile</label>
 <Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"bonus"))||!form.target.trim()||!form.visible||form.distance===""||Number(form.distance)<0||Number(form.distance)>9} onClick={()=>apply(()=>markPlanar(attrs,form,refs))}>DESIGNA CREATURA</Button></details>
 {mark&&<p className="text-gold">{mark.target}: prossimo colpo con arma, tutti i danni di forza e +{c.level>=11?2:1}d8.</p>}
 <details><summary>Individuazione dei Portali · {portal.pool.available}/{portal.pool.total}</summary>
 <label className="block">Risultato comunicato dal Master<select className={field} value={form.found} onChange={e=>set("found",e.target.value)}><option value="">Scegli</option><option value="yes">Portale entro 1,5 km</option><option value="no">Nessun portale</option></select></label>
 {form.found==="yes"&&<><label className="block">Direzione<input className={field} maxLength="100" value={form.direction} onChange={e=>set("direction",e.target.value)}/></label><label className="block">Distanza del portale (m)<input type="number" className={field} min="0" max="1500" value={form.portalDistance} onChange={e=>set("portalDistance",e.target.value)}/></label></>}
 <Button type="button" disabled={disabled||!portal.pool.available||Boolean(actionBlock(attrs,"action"))||!form.found||form.found==="yes"&&(!form.direction.trim()||form.portalDistance===""||Number(form.portalDistance)<0||Number(form.portalDistance)>1500)} onClick={()=>apply(()=>detectPortal(attrs,{found:form.found==="yes",direction:form.direction,distance:form.portalDistance},refs))}>INDIVIDUA PORTALE</Button>
 {portal.portal&&<p>{portal.portal.found?portal.portal.direction+" · "+portal.portal.distance+" m":"Nessun portale rilevato."}</p>}</details>
 {c.level>=7&&<p>Passo Etereo: apri Forma Eterea nel grimorio per il lancio speciale come azione bonus, senza slot.</p>}
 {c.level>=11&&<p>Colpo Distante: registra il teletrasporto prima di un attacco e l’attacco aggiuntivo contro una terza creatura nella stessa azione.</p>}
 {c.level>=15&&<p>Difesa Spettrale: usa la reazione dalla risoluzione dei danni dell’attacco.</p>}
 </section>;
}
