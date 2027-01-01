import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {solamniaDefinitions,solamniaInfo,configureSolamniaAbility,squireMount,crownRally,roseRally} from "@/lib/solamniaFeats";
import {gameVitals} from "@/lib/characterPlay";
import {mountState} from "@/lib/grappleMountFeats";
const field="w-full bg-input border p-2 min-h-11";
function Talent({attrs,refs,id,disabled,onChange}){
 const [data,setData]=React.useState({});
 const p=solamniaInfo(attrs,id,refs);if(!p)return null;
 const edit=(k,v)=>setData(o=>({...o,[k]:v}));
 const inp=(label,k,type="text")=><label className="block">{label}<input className={field} type={type} value={data[k]??""} onChange={e=>edit(k,e.target.value)}/></label>;
 const check=(label,k)=><label className="block"><input type="checkbox" checked={data[k]===true} onChange={e=>edit(k,e.target.checked)}/> {label}</label>;
 const apply=fn=>{try{onChange(fn());setData({});}catch(e){toast.error(e.message);}};
 const button=(label,fn)=> <Button type="button" disabled={disabled} onClick={()=>apply(fn)}>{label}</Button>;
 const self=data.self===true,ownMount=id==="solamnia-squire"?mountState(attrs).mount:null,count=data.outcome==="critical"?2:data.outcome==="hit"?1:0;
 const last=p.state.last;
 return <details className="border border-gold-deep/30 p-2 space-y-2" data-testid={id}><summary className="text-gold cursor-pointer">{p.name} · {p.pool.available}/{p.pool.total}</summary>
 {p.stats&&!p.ability&&<><label className="block">Caratteristica già aumentata<select className={field} value={data.ability??""} onChange={e=>edit("ability",e.target.value)}><option value="">Scegli</option>{p.stats.map(s=><option key={s}>{s}</option>)}</select></label>{button("CONFERMA CARATTERISTICA",()=>configureSolamniaAbility(attrs,id,data.ability,refs))}</>}
 {id==="solamnia-squire"&&<><p>Colpo Preciso: selezionalo prima dell'attacco con arma.</p>{ownMount?<p>In sella: {ownMount.name}</p>:<>{inp("Cavalcatura effettiva","name")}<label className="block">Taglia<select className={field} value={data.size??""} onChange={e=>edit("size",e.target.value)}><option value="">Scegli</option>{[["tiny","Minuscola"],["small","Piccola"],["medium","Media"],["large","Grande"],["huge","Enorme"],["gargantuan","Mastodontica"]].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label></>}{inp("Movimento effettivo rimasto (m)","remaining","number")}{button(ownMount?"SCENDI (1,5 m)":"MONTA (1,5 m)",()=>squireMount(attrs,{...data,mounted:!ownMount},refs))}</>}
 {id==="solamnia-crown"&&<>{inp("Alleato","target")}{inp("Distanza (m)","distance","number")}{check("Vede il cavaliere","sees")}{check("Sente il cavaliere","hears")}{check("Spende la reazione per attaccare con l’arma","reacts")}<label className="block">Esito effettivo<select className={field} value={data.outcome??""} onChange={e=>edit("outcome",e.target.value)}><option value="">Scegli</option><option value="miss">Mancato</option><option value="hit">Colpito</option><option value="critical">Critico</option></select></label>{Array.from({length:count},(_,i)=><React.Fragment key={i}>{inp(`Danno aggiuntivo d8 ${i+1}`,`die${i}`,"number")}</React.Fragment>)}{button("RADUNO DI COMANDO",()=>crownRally(attrs,{...data,sees:data.sees===true,hears:data.hears===true,reacts:data.reacts===true,rolls:Array.from({length:count},(_,i)=>data[`die${i}`])},refs))}</>}
 {id==="solamnia-rose"&&p.ability&&<>{check("Me stesso","self")}{!self&&<>{inp("Creatura","target")}{inp("Distanza (m)","distance","number")}{check("Creatura visibile","visible")}{check("Mi vede","sees")}{check("Mi sente","hears")}</>}{inp("d8 effettivo","roll","number")}{self&&gameVitals(attrs).temporary>0&&<label className="block">PF temporanei<select className={field} value={data.tempChoice??"auto"} onChange={e=>edit("tempChoice",e.target.value)}><option value="auto">Conserva il maggiore</option><option value="keep">Conserva quelli attuali</option><option value="replace">Sostituisci con Raduno</option></select></label>}{button("RADUNO RINFORZANTE",()=>roseRally(attrs,{...data,self,sees:data.sees===true,hears:data.hears===true,keepExisting:data.tempChoice==="keep"?true:data.tempChoice==="replace"?false:undefined},refs))}</>}
 {id==="solamnia-sword"&&p.ability&&<p>Colpo Demoralizzante · CD {p.dc}, scegli dopo un colpo riuscito.</p>}
 {last&&((id==="solamnia-squire"&&["mount","precise"].includes(last.kind))||last.kind===id.replace("solamnia-",""))&&<p role="status">{last.kind==="mount"?`Movimento rimanente ${last.remaining} m`:last.kind==="precise"?`${last.damage} danni aggiuntivi; ${last.spent?"uso speso":"uso conservato"}`:last.kind==="sword"?`${last.target}: ${last.success?"svantaggio al prossimo attacco entro la fine del suo prossimo turno":"spaventato sino alla fine del tuo prossimo turno"}`:last.kind==="crown"?`${last.target} · ${last.damage} danni aggiuntivi`:`${last.target} · ${last.temporary} PF temporanei`}</p>}
 </details>;
}
export default function SolamniaPanel(props){return <>{Object.keys(solamniaDefinitions).map(id=><Talent key={id} {...props} id={id}/>)}</>;}
