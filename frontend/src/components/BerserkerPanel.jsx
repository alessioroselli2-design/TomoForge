import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {berserker,berserkerState,mindlessRage,intimidationDC,intimidatingPresence,extendIntimidation,endIntimidation,retaliationAvailable} from "@/lib/berserkerRules";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11",blank={target:"",distance:"",visible:false,hearsOrSees:false,save:""};
const input=(label,value,update,type="text")=><label className="block">{label}<input className={field} type={type} value={value} onChange={e=>update(e.target.value)}/></label>;
const check=(label,value,update)=><label className="block"><input type="checkbox" checked={value} onChange={e=>update(e.target.checked)}/> {label}</label>;
export default function BerserkerPanel({attrs,refs,disabled,onChange,dynamic}){
 const [form,setForm]=React.useState(blank),[distance,setDistance]=React.useState(""),[sight,setSight]=React.useState(false),[out,setOut]=React.useState(false),[far,setFar]=React.useState(false);
 const c=berserker(attrs,refs);if(!c)return null;
 let state,dc;try{state=berserkerState(attrs);dc=intimidationDC(attrs,refs,dynamic);}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const f=(label,key,type)=>input(label,form[key],v=>setForm(o=>({...o,[key]:v})),type),b=(label,key)=>check(label,form[key],v=>setForm(o=>({...o,[key]:v})));
 const rage=attrs.privilegi_classe_gioco?.active?.rage;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="berserker"><h3 className="font-heading text-gold">Cammino del Berserker</h3>
 <p>{rage?.frenzy?"Frenesia attiva: attacco in mischia come azione bonus dal prossimo turno; indebolimento al termine.":"Scegli Frenesia all’ingresso in Ira."} Indebolimento {attrs.indebolimento??attrs.livello_indebolimento??0}/6.</p>
 {c.level>=6&&<p>Ira Incontenibile: {mindlessRage(attrs,refs)?"attiva, immunità ad affascinato e spaventato; eventuale paura precedente sospesa.":"immunità ad affascinato e spaventato durante l’Ira."}</p>}
 {c.level>=10&&<details><summary>Presenza Intimidatoria · CD {dc} Saggezza</summary><p>Azione, creatura visibile entro 9 m che ti vede o sente. Se supera il TS è immune per 24 ore.</p>{f("Creatura","target")}{f("Distanza (m)","distance","number")}{b("La vedo","visible")}{b("Mi vede o sente","hearsOrSees")}{f("Totale TS Saggezza","save","number")}<Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"action"))} onClick={()=>{if(apply(()=>intimidatingPresence(attrs,form,refs,dynamic)))setForm(blank);}}>USA PRESENZA</Button>
 {state.lastFear&&<p>{state.lastFear.target}: {state.lastFear.success?"TS riuscito":"TS fallito"}</p>}{state.immune.map(r=><p key={r.target}>{r.target}: immune · {r.rounds} round</p>)}
 {state.fear&&<><p>{state.fear.target}: spaventato · {state.fear.rounds} round</p>{input("Distanza attuale (m)",distance,setDistance,"number")}{check("In linea di vista",sight,setSight)}<Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"action"))} onClick={()=>{if(apply(()=>extendIntimidation(attrs,{distance,lineOfSight:sight},refs,dynamic))){setDistance("");setSight(false);}}}>PROLUNGA (AZIONE)</Button>{check("Fuori linea di vista",out,setOut)}{check("Oltre 18 m",far,setFar)}<Button type="button" disabled={disabled||!out&&!far} onClick={()=>{if(apply(()=>endIntimidation(attrs,{outOfSight:out,beyond18:far}))){setOut(false);setFar(false);}}}>TERMINA EFFETTO</Button></>}</details>}
 {c.level>=14&&<p>{retaliationAvailable(attrs,refs)?"Ritorsione disponibile: scegli la reazione nel pannello Attacchi.":"Ritorsione: dopo un danno registrato da creatura entro 1,5 m, attacco in mischia come reazione."}</p>}
 </section>;
}
