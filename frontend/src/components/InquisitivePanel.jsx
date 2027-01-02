import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {inquisitive,inquisitiveState,insightfulFighting,unerringEye} from "@/lib/inquisitiveRules";
import {classFeatures,featurePool} from "@/lib/classFeatures";
import {actionBlock} from "@/lib/turnActions";
import {checkRollMode} from "@/lib/checkRules";
const field="w-full bg-input border p-2 min-h-11";
const textInput=(label,value,update,type="text")=><label className="block">{label}<input className={field} type={type} value={value} onChange={e=>update(e.target.value)}/></label>,check=(label,value,update)=><label className="block"><input type="checkbox" checked={value} onChange={e=>update(e.target.checked)}/> {label}</label>;
export default function InquisitivePanel({attrs,refs,dynamic,disabled,onChange}){
 const [form,setForm]=React.useState({target:"",visible:false,incapacitated:false,opposingDeception:"",roll:"",second:"",externalMode:"normal"}),[presence,setPresence]=React.useState("");
 const c=inquisitive(attrs,refs);if(!c)return null;
 let state,pool,mode;try{state=inquisitiveState(attrs);const feature=classFeatures(attrs,refs).find(r=>r.id==="unerring-eye");pool=feature?featurePool(attrs,feature):null;mode=checkRollMode(attrs,{kind:"skill",skill:"Intuizione",externalMode:form.externalMode},refs,dynamic).mode;}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const f=(label,key,type)=>textInput(label,form[key],v=>setForm(o=>({...o,[key]:v})),type),b=(label,key)=>check(label,form[key],v=>setForm(o=>({...o,[key]:v})));
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="inquisitive-panel"><h3 className="font-heading text-gold">Indagatore</h3>
 <p>Orecchio per l’Inganno e Occhio per i Dettagli si applicano nel pannello Prove e tiri salvezza{c.level>=9?", insieme a Occhio di Lince":""}.</p>
 <details><summary>Combattimento Intuitivo</summary><p>Azione bonus: Intuizione contrapposta all’Inganno di una creatura visibile. Se superi il suo risultato, puoi usare Attacco Furtivo contro di lei per un minuto (senza svantaggio).</p>
 {f("Creatura","target")}{b("Creatura visibile","visible")}{b("Creatura incapacitata","incapacitated")}{f("Totale Inganno della creatura","opposingDeception","number")}<label className="block">Circostanze<select className={field} value={form.externalMode} onChange={e=>setForm(o=>({...o,externalMode:e.target.value,second:""}))}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>{f("Risultato naturale d20 Intuizione","roll","number")}{mode!=="normal"&&f("Secondo d20","second","number")}<Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"bonus"))} onClick={()=>apply(()=>insightfulFighting(attrs,form,refs,dynamic))}>REGISTRA PROVA CONTRAPPOSTA</Button>{state.lastContest&&<p>{state.lastContest.total} contro {state.lastContest.opposing}: {state.lastContest.success?"riuscito":"non riuscito"}.</p>}{state.mark&&<p>Bersaglio studiato: {state.mark.target} · {state.mark.rounds} round{c.level>=17?" · +3d6 all’Attacco Furtivo":""}.</p>}</details>
 {pool&&<details><summary>Occhio Infallibile · {pool.available}/{pool.total}</summary><p>Azione: percepisci illusioni, mutaforma in forme non originali o magia ingannevole entro 9 m. Non rivela la vera natura dell’inganno; non funziona se sei accecato o assordato.</p><label className="block">Riscontro del Master<select className={field} value={presence} onChange={e=>setPresence(e.target.value)}><option value="">Scegli riscontro</option><option value="yes">Presenza percepita</option><option value="no">Nessuna presenza percepita</option></select></label><Button type="button" disabled={disabled||!presence||!pool.available||Boolean(actionBlock(attrs,"action"))} onClick={()=>apply(()=>unerringEye(attrs,{presence:presence==="yes"},refs))}>USA OCCHIO INFALLIBILE</Button>{state.lastEye&&<p>{state.lastEye.presence?"Presenza di un inganno percepita.":"Nessun inganno percepito."}</p>}</details>}
 </section>;
}
