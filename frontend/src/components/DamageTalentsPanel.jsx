import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {damageTalent,damageTalentHits,applyDamageTalent,applyPiercerReroll} from "@/lib/damageTalentRules";
import {turnState} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11",labels={crusher:"Martello Vivente",piercer:"Stile Penetrante",slasher:"Bisturi da Battaglia"},sizes=[["tiny","Minuscola"],["small","Piccola"],["medium","Media"],["large","Grande"],["huge","Enorme"],["gargantuan","Mastodontica"]];
const blank={index:"",target:"",ownSize:"",targetSize:"",distance:"1.5",unoccupied:false,dieIndex:"",original:"",replacement:"",sides:""};
export default function DamageTalentsPanel({attrs,disabled,onChange}){
 const [forms,setForms]=React.useState({});
 const keys=Object.keys(labels).filter(k=>damageTalent(attrs,k));if(!keys.length)return null;
 const set=(key,values)=>setForms(o=>({...o,[key]:{...blank,...o[key],...values}}));
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const t=turnState(attrs);
 const inp=(key,k,l,type="text")=><label className="block">{l}<input className={field} type={type} value={forms[key]?.[k]??blank[k]} onChange={e=>set(key,{[k]:e.target.value})}/></label>;
 const sel=(key,k,l,opts)=><label className="block">{l}<select className={field} value={forms[key]?.[k]??blank[k]} onChange={e=>set(key,{[k]:e.target.value})}><option value="">Scegli</option>{opts.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>;
 return <section data-testid="damage-talents" className="space-y-2 border border-gold-deep/35 p-2 text-sm"><h3 className="font-heading text-gold">Talenti di danno</h3>
 {keys.map(key=>{const hits=damageTalentHits(attrs,key),f={...blank,...forms[key]},r=hits.find(x=>String(x.index)===f.index);return <details key={key}><summary>{labels[key]}</summary><p>{key==="crusher"?"Una volta per turno sposta fino a 1,5 m una creatura colpita da danni contundenti. Critico: vantaggio agli attacchi contro la creatura fino al prossimo turno.":key==="slasher"?"Una volta per turno riduce la velocità di 3 m a una creatura colpita da danni taglienti. Critico: svantaggio ai suoi attacchi fino al prossimo turno.":"Una volta per turno ritira un dado di danno perforante, mantenendo il nuovo risultato; dado ulteriore al critico automatico."}</p>
 {!hits.length?<p>Nessun colpo idoneo non ancora utilizzato in questo turno.</p>:<>{sel(key,"index","Colpo registrato",hits.map(x=>[String(x.index),x.weapon+" · #"+(x.index+1)]))}
 {r&&key!=="piercer"&&<>{r.damageTalentTarget?<p>Creatura: {r.damageTalentTarget}</p>:inp(key,"target","Creatura realmente colpita")}{key==="crusher"&&<>{!attrs.taglia&&sel(key,"ownSize","La tua taglia",sizes)}{sel(key,"targetSize","Taglia bersaglio",sizes)}{inp(key,"distance","Spostamento (m)","number")}<label className="block"><input type="checkbox" checked={f.unoccupied} onChange={e=>set(key,{unoccupied:e.target.checked})}/> Spazio libero</label></>}
 <Button type="button" disabled={disabled} onClick={()=>{if(apply(()=>applyDamageTalent(attrs,{...f,key,target:r.damageTalentTarget??f.target})))set(key,blank);}}>APPLICA {labels[key].toUpperCase()}</Button></>}
 {r&&key==="piercer"&&<>{r.weaponDamageRolls?sel(key,"dieIndex","Dado effettivo da ritirare",r.weaponDamageRolls.values.map((n,i)=>[String(i),"d"+r.weaponDamageRolls.die+" n. "+(i+1)+" = "+n])):<>{inp(key,"sides","Facce del dado effettivo","number")}{inp(key,"original","Risultato originale","number")}</>}{inp(key,"replacement","Nuovo risultato effettivo","number")}<Button type="button" disabled={disabled} onClick={()=>{if(apply(()=>applyPiercerReroll(attrs,f)))set(key,blank);}}>REGISTRA RITIRO</Button></>}
 </>}{t.lastDamageTalent?.key===key&&<p className="text-gold">{key==="crusher"?t.lastDamageTalent.target+": spostata "+t.lastDamageTalent.move+" m":key==="slasher"?t.lastDamageTalent.target+": velocità −3 m":("Dado "+t.lastDamageTalent.old+" → "+t.lastDamageTalent.new+"; variazione danni "+t.lastDamageTalent.difference)}</p>}
 {(t.damageTalentCritical??[]).filter(r=>r.key===key).map(r=><p className="text-gold" key={r.target}>{r.target}: {key==="crusher"?"vantaggio agli attacchi contro di lei":"svantaggio ai suoi attacchi"} fino al tuo prossimo turno.</p>)}</details>})}
 </section>;
}
