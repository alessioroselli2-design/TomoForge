import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {drunkenMonk,drunkenTechnique,drunkenLuckAvailable,redirectAttack,drunkenFrenzyPlan} from "@/lib/drunkenMonk";
import {applyClassFeature} from "@/lib/classFeatures";
import {turnState,actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const blank={attacker:"",target:"",distance:"",meleeMiss:false,visible:false};
export default function DrunkenMonkPanel({attrs,refs,catalog,disabled,onChange}){
 const [form,setForm]=React.useState(blank),[count,setCount]=React.useState("5");
 const c=drunkenMonk(attrs,refs);if(!c)return null;
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const set=(key,value)=>setForm(old=>({...old,[key]:value}));
 let canFrenzy=false;try{drunkenFrenzyPlan(attrs,count,refs);canFrenzy=true;}catch{}
 const last=attrs.maestro_ubriaco_gioco?.lastRedirect;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="drunken-monk">
 <h3 className="font-heading text-gold">Via del Maestro Ubriaco</h3>
 <p>Competenza in Intrattenere e Scorte da Mescitore.</p>
 <p>Tecnica dell’Ubriaco: con Raffica di Colpi, Disimpegno e +3 m fino alla fine del turno. {drunkenTechnique(attrs,refs)?"Attivi.":""}</p>
 {c.level>=6&&<><p>Andatura Ondeggiante: rialzarsi costa solo 1,5 m.</p><details><summary>Devia attacco mancato · 1 Ki e reazione</summary><label className="block">Attaccante<input className={field} maxLength="100" value={form.attacker} onChange={e=>set("attacker",e.target.value)}/></label><label className="block">Altra creatura visibile<input className={field} maxLength="100" value={form.target} onChange={e=>set("target",e.target.value)}/></label><label className="block">Distanza della seconda creatura da te (m)<input type="number" min="0" max="1.5" step="0.5" className={field} value={form.distance} onChange={e=>set("distance",e.target.value)}/></label><label className="block"><input type="checkbox" checked={form.meleeMiss} onChange={e=>set("meleeMiss",e.target.checked)}/> Mi ha appena mancato in mischia</label><label className="block"><input type="checkbox" checked={form.visible} onChange={e=>set("visible",e.target.checked)}/> Vedo la seconda creatura</label><Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"reaction"))||!form.attacker.trim()||!form.target.trim()||form.distance===""||Number(form.distance)<0||Number(form.distance)>1.5||!form.meleeMiss||!form.visible} onClick={()=>{if(apply(()=>redirectAttack(attrs,form,refs)))setForm(blank);}}>DEVIA ATTACCO</Button>{last&&<p className="text-gold">{last.attacker} colpisce automaticamente {last.target} con lo stesso attacco.</p>}</details></>}
 {c.level>=11&&<p>Fortuna dell’Ubriacone: 2 Ki annullano lo svantaggio prima di un tiro effettivo. {drunkenLuckAvailable(attrs,refs)?"Disponibile nelle prove, nei TS e negli attacchi.":"Ki non sufficienti o personaggio incapacitato."}</p>}
 {c.level>=17&&<details><summary>Frenesia Intossicata · Raffica di Colpi</summary><p>Una sola azione bonus e 1 Ki. Tutti i colpi della Raffica devono avere bersagli distinti.</p><label className="block">Numero di colpi della Raffica<select className={field} value={count} onChange={e=>setCount(e.target.value)}><option value="3">3</option><option value="4">4</option><option value="5">5</option></select></label><Button type="button" disabled={disabled||!canFrenzy} onClick={()=>apply(()=>applyClassFeature(attrs,"ki",{choice:"Raffica di Colpi",drunkenFrenzy:Number(count),catalog},refs))}>ATTIVA FRENESIA</Button>{turnState(attrs).bonusAttack?.drunkenFrenzy&&<p className="text-gold">{turnState(attrs).bonusAttack.remaining} colpi rimanenti: registra ciascun bersaglio nel pannello Attacchi.</p>}</details>}
 </section>;
}
