import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {surveyBarriers,surveySchools,surveyAction} from "@/lib/surveySpellRules";
const field="w-full min-h-11 bg-input border p-2 text-base";
const targetBlank={name:"",distance:"",visible:false,magical:false,barrier:"none",thickness:"",school:""};
const blank={kind:"sense",distance:"",barrier:"none",thickness:"",magicPresent:false,place:"",samePlane:false,solid:false,opening:"",subject:"",lineOfSight:false,darkness:false,observation:""};
export function ArcaneEyeInputs({value={},onChange,disabled,range=9}){
 const set=(k,v)=>onChange({...value,[k]:v});
 return <section data-testid="arcane-eye-inputs" className="space-y-2 border border-gold-deep/40 p-2 text-sm"><h4 className="text-gold">Occhio Arcano</h4>
 <label className="block">Posizione iniziale effettiva<input className={field} maxLength="100" disabled={disabled} value={value.place??""} onChange={e=>set("place",e.target.value)}/></label>
 <label className="block">Distanza iniziale (m)<input className={field} type="number" step="any" min="0" max={range} value={value.distance??""} onChange={e=>set("distance",e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={value.clearPath===true} onChange={e=>set("clearPath",e.target.checked)}/> Percorso libero verso il punto</label>
 </section>;
}
export function SurveyEffectPanel({attrs,row,disabled,onChange}){
 const p=row.arcane_survey,[f,setF]=React.useState({...blank,kind:p?.kind==="eye"?"move":"sense"}),[targets,setTargets]=React.useState([targetBlank]);
 if(!p)return null;
 const set=(k,v)=>setF(s=>({...s,[k]:v})),input=(k,label,type="text")=><label className="block">{label}<input className={field} type={type} value={f[k]??""} onChange={e=>set(k,e.target.value)}/></label>,check=(k,label)=><label className="block"><input type="checkbox" checked={f[k]===true} onChange={e=>set(k,e.target.checked)}/> {label}</label>;
 const barrier=(value,onChange)=><><label className="block">Materiale della barriera<select className={field} value={value.barrier??"none"} onChange={e=>onChange({...value,barrier:e.target.value,thickness:""})}>{surveyBarriers.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></label>{!["none","lead"].includes(value.barrier)&&<label className="block">Spessore della barriera (cm)<input className={field} type="number" min="0" step="any" value={value.thickness??""} onChange={e=>onChange({...value,thickness:e.target.value})}/></label>}</>;
 const edit=(i,r)=>setTargets(s=>s.map((t,j)=>i===j?r:t));
 const last=p.last;
 return <section className="border border-gold-deep/40 p-2 space-y-2 text-sm" data-testid="survey-effect-panel">
 {p.kind==="eye"?<p className="text-gold">Occhio invisibile · {p.place} · visuale e scurovisione 9 m. Non sostituisce la tua vista per lanciare incantesimi.</p>:<p className="text-gold">Percezione della magia entro 9 m.</p>}
 <label className="block">Evento effettivo<select className={field} value={f.kind} onChange={e=>setF({...blank,kind:e.target.value})}>{p.kind==="eye"?<><option value="move">Muovi occhio · azione</option><option value="observe">Osservazione dell’occhio</option></>:<><option value="sense">Percepisci presenza di magia</option><option value="aura">Osserva aure e scuole · azione</option></>}</select></label>
 {f.kind==="sense"&&<>{input("distance","Distanza della presenza (m)","number")}{barrier(f,setF)}{check("magicPresent","Il Master comunica una presenza magica effettiva")}</>}
 {f.kind==="aura"&&<>{targets.map((r,i)=><div className="border p-2" key={i}><label className="block">Creatura o oggetto visibile<input className={field} value={r.name} onChange={e=>edit(i,{...r,name:e.target.value})}/></label><label className="block">Distanza dall’incantatore (m)<input className={field} type="number" step="any" value={r.distance} onChange={e=>edit(i,{...r,distance:e.target.value})}/></label><label className="block"><input type="checkbox" checked={r.visible} onChange={e=>edit(i,{...r,visible:e.target.checked})}/> Visibile</label><label className="block"><input type="checkbox" checked={r.magical} onChange={e=>edit(i,{...r,magical:e.target.checked})}/> Magia effettiva comunicata dal Master</label>{barrier(r,v=>edit(i,v))}<label className="block">Scuola comunicata dal Master<select className={field} value={r.school} onChange={e=>edit(i,{...r,school:e.target.value})}><option value="">Scegli</option>{surveySchools.map(n=><option key={n}>{n}</option>)}</select></label>{targets.length>1&&<Button type="button" variant="outline" onClick={()=>setTargets(s=>s.filter((_,j)=>i!==j))}>RIMUOVI</Button>}</div>)}<Button type="button" variant="outline" disabled={targets.length>=50} onClick={()=>setTargets(s=>[...s,targetBlank])}>AGGIUNGI AURA</Button></>}
 {f.kind==="move"&&<>{input("place","Nuova posizione dell’occhio")}{input("distance","Movimento dell’occhio (m)","number")}{check("samePlane","Resta sullo stesso piano")}{check("solid","Barriera solida sul percorso")}{f.solid&&input("opening","Diametro dell’apertura (cm)","number")}</>}
 {f.kind==="observe"&&<>{input("subject","Soggetto osservato")}{input("distance","Distanza dall’occhio (m)","number")}{check("lineOfSight","Linea di vista effettiva dell’occhio")}{check("darkness","Nell’oscurità")}<label className="block">Osservazione comunicata dal Master<textarea className={field} maxLength="300" value={f.observation} onChange={e=>set("observation",e.target.value)}/></label></>}
 <Button type="button" className="w-full" disabled={disabled} onClick={()=>{try{onChange(surveyAction(attrs,row.id,{...f,targets}));setF({...blank,kind:f.kind});setTargets([targetBlank]);}catch(e){toast.error(e.message);}}}>REGISTRA PERCEZIONE</Button>
 {last&&<p data-testid="survey-result" className="text-gold">{last.kind==="sense"?(last.detected?"Magia percepita":"Nessuna magia percepibile")+(last.blocked?" · barriera bloccante":""):last.kind==="aura"?last.auras.map(t=>t.name+" · "+t.school).join(" / "):last.kind==="move"?"Occhio spostato di "+last.distance+" m a "+last.place:last.subject+": "+last.observation}</p>}
 </section>;
}
