import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {commandUndeadInfo,commandUndead,repeatCommandSave,endCommandUndead,commandSaveMode} from "@/lib/commandUndead";
const field="w-full min-h-11 bg-input border border-border p-2 text-base";
const blank={name:"",undead:false,visible:false,distance:"",intelligence:"",roll:"",second:"",modifier:"",outcome:"",externalMode:"normal",elapsedHours:""};
function SaveFields({value,onChange,intelligence,dc}){
 const mode=commandSaveMode(intelligence,value.externalMode);
 return <div className="space-y-2"><p className="text-gold">TS Carisma CD {dc} · {mode==="advantage"?"vantaggio":mode==="disadvantage"?"svantaggio":"normale"}</p>
 <label className="block">Circostanze esterne<select className={field} value={value.externalMode} onChange={e=>onChange({externalMode:e.target.value,second:""})}><option value="normal">Nessun altro vantaggio/svantaggio</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>
 <label className="block">Primo d20 effettivo (se noto)<input className={field} type="number" min="1" max="20" value={value.roll} onChange={e=>onChange({roll:e.target.value})}/></label>
 {mode!=="normal"&&value.roll&&<label className="block">Secondo d20<input className={field} type="number" min="1" max="20" value={value.second} onChange={e=>onChange({second:e.target.value})}/></label>}
 {value.roll&&<label className="block">Modificatore totale reale del TS<input className={field} type="number" min="-20" max="30" value={value.modifier} onChange={e=>onChange({modifier:e.target.value})}/></label>}
 <label className="block">Esito del Master se necessario<select className={field} value={value.outcome} onChange={e=>onChange({outcome:e.target.value})}><option value="">Calcola dai dati reali</option><option value="success">Riuscito</option><option value="failure">Fallito</option></select></label></div>;
}
export default function CommandUndeadPanel({attrs,refs,disabled,onChange,dynamic}){
 const [form,setForm]=React.useState(blank),[again,setAgain]=React.useState(blank);
 let info=null,error="",first=null,repeat=null;
 try{info=commandUndeadInfo(attrs,refs,dynamic);}catch(e){error=e.message;}
 if(!info&&!error)return null;
 if(form.name&&info&&!info.block&&(form.roll||form.outcome))try{first=commandUndead(attrs,form,refs,dynamic);}catch(e){error=e.message;}
 if(info?.state.active?.intelligence>=12&&again.elapsedHours&&(again.roll||again.outcome))try{repeat=repeatCommandSave(attrs,again,refs);}catch(e){error=e.message;}
 const update=p=>setForm(f=>({...f,...p})),updateAgain=p=>setAgain(f=>({...f,...p}));
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm"><h4 className="font-heading text-gold">Comandare Non Morti</h4>
 {info&&<>{info.state.active&&<div className="border border-border p-2 space-y-2"><strong className="text-gold">Sotto comando: {info.state.active.name}</strong><p>Intelligenza {info.state.active.intelligence} · {info.state.active.hours} TS orari registrati. Il controllo termina quando usi nuovamente il privilegio.</p>
 {info.state.active.intelligence>=12&&<details className="space-y-2"><summary className="cursor-pointer">TS alla fine di un’ora di gioco</summary><label className="block">Ora effettivamente trascorsa<select className={field} value={again.elapsedHours} onChange={e=>updateAgain({elapsedHours:e.target.value})}><option value="">Non ancora</option><option value="1">Un’ora trascorsa</option></select></label><SaveFields value={again} onChange={updateAgain} intelligence={info.state.active.intelligence} dc={info.state.active.dc}/>{repeat&&<p className="text-gold">{repeat.success?"Si libera dal comando":"Il controllo continua"}</p>}<Button type="button" disabled={disabled||!repeat} onClick={()=>{if(apply(()=>repeatCommandSave(attrs,again,refs).patch))setAgain(blank);}}>REGISTRA TS ORARIO</Button></details>}
 <Button type="button" variant="outline" disabled={disabled} onClick={()=>apply(()=>endCommandUndead(attrs,refs))}>REGISTRA FINE CONTROLLO</Button></div>}
 {info.state.immune.length>0&&<p className="text-xs">Non morti che hanno già resistito: {info.state.immune.join(" · ")}</p>}
 {info.block?<p className="text-xs">{info.block}</p>:<details className="space-y-2"><summary className="cursor-pointer">Tenta un nuovo comando · azione</summary>
 <label className="block">Nome del bersaglio<input className={field} maxLength={100} value={form.name} onChange={e=>update({name:e.target.value,visible:false,undead:false})}/></label>
 <label className="block"><input type="checkbox" checked={form.undead} onChange={e=>update({undead:e.target.checked})}/> È effettivamente un non morto</label>
 <label className="block"><input type="checkbox" checked={form.visible} onChange={e=>update({visible:e.target.checked})}/> È effettivamente visibile</label>
 <label className="block">Distanza in metri<input className={field} type="number" min="0" max="18" step="0.5" value={form.distance} onChange={e=>update({distance:e.target.value})}/></label>
 <label className="block">Intelligenza effettiva della creatura<input className={field} type="number" min="1" max="30" value={form.intelligence} onChange={e=>update({intelligence:e.target.value,second:"",outcome:""})}/></label>
 <SaveFields value={form} onChange={update} intelligence={form.intelligence} dc={info.dc}/>
 {first&&<p className="text-gold">{first.success?"Il bersaglio resiste":"Il bersaglio obbedisce"}</p>}
 <Button type="button" className="w-full" disabled={disabled||!first} onClick={()=>{if(apply(()=>commandUndead(attrs,form,refs,dynamic).patch)){setForm(blank);setAgain(blank);}}}>REGISTRA COMANDO</Button></details>}</>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}</section>;
}
