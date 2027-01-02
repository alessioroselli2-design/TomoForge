import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {clericTrainingOptions,chooseClericTraining} from "@/lib/clericDomainRules";
const field="w-full bg-input border p-2 min-h-11";
export default function ClericTrainingPanel({attrs,refs,catalog,disabled,onChange}){
 const [skills,setSkills]=React.useState([]),[languages,setLanguages]=React.useState([]),[cantrip,setCantrip]=React.useState("");
 let p;try{p=clericTrainingOptions(attrs,catalog,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!p||!p.skillCount&&!p.languageCount&&!p.cantripRequired)return null;
 const saved=p.state.skills.length||p.state.languages.length||p.state.cantrip;
 const select=(label,list,values,set,count)=><div className="space-y-1">{Array.from({length:count},(_,i)=><label className="block" key={i}>{label} {i+1}<select className={field} value={values[i]??""} onChange={e=>set(old=>Array.from({length:count},(_,j)=>j===i?e.target.value:old[j]??""))}><option value="">Scegli</option>{list.filter(v=>!values.includes(v)||values[i]===v).map(v=><option key={v}>{v}</option>)}</select></label>)}</div>;
 return <details><summary>Competenze e trucchetti del dominio</summary>{saved?<p>{[...p.state.skills,...p.state.languages,p.state.cantrip].filter(Boolean).join(" · ")}{p.domain==="knowledge"?" · competenza raddoppiata nelle due abilità":""}.</p>:<>{select("Abilità",p.skills,skills,setSkills,p.skillCount)}{select("Lingua",p.languages,languages,setLanguages,p.languageCount)}{p.cantripRequired&&<label className="block">Trucchetto bonus<select className={field} value={cantrip} onChange={e=>setCantrip(e.target.value)}><option value="">Scegli</option>{p.cantrips.map(r=><option key={r.id}>{r.name}</option>)}</select></label>}<Button type="button" disabled={disabled||skills.filter(Boolean).length!==p.skillCount||languages.filter(Boolean).length!==p.languageCount||p.cantripRequired&&!cantrip} onClick={()=>{try{onChange(chooseClericTraining(attrs,{skills,languages,cantrip},catalog,refs));}catch(e){toast.error(e.message);}}}>REGISTRA SCELTE DEL DOMINIO</Button></>}</details>;
}
