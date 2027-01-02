import {giftEverLiving} from "@/lib/warlockInvocationFeatures";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {undeadInfo,undyingInfo,formOfDread,undeadHitChoices,dreadFear,startProjection,endProjection,projectionWall,projectionHealingSources,projectionHeal,amongDead,indestructibleLife} from "@/lib/undeadPatrons";
import {turnState} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const input=(label,obj,set,k,type="text")=><label className="block">{label}<input className={field} type={type} value={obj[k]??""} onChange={e=>set(s=>({...s,[k]:e.target.value}))}/></label>;
const check=(label,obj,set,k)=><label className="block"><input type="checkbox" checked={obj[k]===true} onChange={e=>set(s=>({...s,[k]:e.target.checked}))}/> {label}</label>;
const select=(label,obj,set,k,items)=><label className="block">{label}<select className={field} value={obj[k]??""} onChange={e=>set(s=>({...s,[k]:e.target.value}))}><option value="">Scegli</option>{items.map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>;
const button=(txt,disabled,click)=><Button type="button" disabled={disabled} onClick={click}>{txt}</Button>;
function Undead({attrs,refs,disabled,apply}){
 const [form,setForm]=React.useState({roll:"",replace:false}),[fear,setFear]=React.useState({hit:"",target:"",save:"",modifier:"",advantage:"normal",second:"",immune:false}),[returnForm,setReturn]=React.useState({destination:""}),[wall,setWall]=React.useState({roll:""}),[healing,setHealing]=React.useState({hit:"",actualDamage:""});
 let p;try{p=undeadInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}if(!p)return null;
 const s=p.state,hits=undeadHitChoices(attrs,refs),selected=hits.find(x=>x.id===fear.hit),healSources=projectionHealingSources(attrs,refs);
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="undead-patron"><h3 className="font-heading text-gold">Patrono · Il Non Morto</h3>
 <details><summary>Forma Terrificante · {p.available} utilizzi</summary>{p.active&&<p>Attiva · {s.dread} round · immunità a spaventato.</p>}{input("d10 PF temporanei",form,setForm,"roll","number")}{check("Sostituisci i PF temporanei anche se sono più alti",form,setForm,"replace")}{button("ASSUMI FORMA (AZIONE BONUS)",disabled||!p.available,()=>apply(()=>formOfDread(attrs,form,refs)))}
 {p.active&&<div className="border p-2"><p>Una volta nel tuo turno quando colpisci una creatura: TS Saggezza CD {p.dc}, spaventata fino alla fine del tuo prossimo turno se fallisce.</p>{select("Attacco effettivo riuscito",fear,setFear,"hit",hits.map(r=>[r.id,r.label+(r.target?" · "+r.target:"")]))}{selected?.target?<p>Bersaglio: {selected.target}</p>:input("Creatura colpita",fear,setFear,"target")}{check("Creatura immune a spaventato",fear,setFear,"immune")}{!fear.immune&&<>{input("d20 TS",fear,setFear,"save","number")}{input("Modificatore TS",fear,setFear,"modifier","number")}{select("Modalità",fear,setFear,"advantage",[["normal","Normale"],["advantage","Vantaggio"],["disadvantage","Svantaggio"]])}{fear.advantage!=="normal"&&input("Secondo d20",fear,setFear,"second","number")}</>}
 {button("APPLICA PAURA",disabled||!selected||turnState(attrs).dreadFearUsed,()=>apply(()=>dreadFear(attrs,{...fear,target:selected.target??fear.target},refs)))}{s.last?.kind==="fear"&&<p>{s.last.target}: {s.last.frightened?"spaventato":s.last.immune?"immune":"TS riuscito"}.</p>}</div>}
 {s.fears.map(r=><p key={r.target}>{r.target} · spaventato · {r.remaining} round</p>)}</details>
 {p.level>=6&&<p>Contaminazione Tombale: non serve nutrirti o respirare. Nei calcoli di un attacco riuscito del tuo turno, puoi convertire il danno in necrotico; in Forma Terrificante un dado extra.</p>}
 {p.level>=10&&<p>Guscio Necrotico: {p.active?"immunità":"resistenza"} ai necrotici; {s.huskWait?"attendi "+s.huskWait+" riposi lunghi":"reazione disponibile quando scendi a 0 PF, nel pannello danni"}.{s.last?.kind==="husk"?" Ultima esplosione: "+s.last.damage+" necrotici a "+s.last.targets.join(", ")+".":""}</p>}
 {p.level>=14&&<details><summary>Proiezione dello Spirito</summary><p>{p.projection?"Attiva · resistenze fisiche, volo e attraversamento degli oggetti; corpo e spirito condividono PF.":s.projectionUsed?"Utilizzo speso.":"Un’ora, concentrazione, un uso per riposo lungo."}</p>{button("PROIETTA SPIRITO (AZIONE)",disabled||s.projectionUsed,()=>apply(()=>startProjection(attrs,refs)))}
 {s.projectionPending&&<>{select("Ricongiungimento",returnForm,setReturn,"destination",[["body","Lo spirito torna al corpo"],["spirit","Il corpo si teletrasporta allo spirito"]])}{button("RICONGIUNGI",disabled||!returnForm.destination,()=>apply(()=>endProjection(attrs,returnForm,refs)))}</>}
 {p.projection&&<>{input("d10 forza se termini dentro un oggetto",wall,setWall,"roll","number")}{button("REGISTRA DANNO DALL’OGGETTO",disabled||!wall.roll||turnState(attrs).projectionWall,()=>apply(()=>projectionWall(attrs,wall.roll,refs)))}{p.active&&<>{select("Danno necrotico inflitto nel tuo turno",healing,setHealing,"hit",healSources.map(r=>[r.id,r.label]))}{input("Danno effettivo dopo difese",healing,setHealing,"actualDamage","number")}{button("RECUPERA METÀ PF",disabled||!healing.hit||!healSources.length,()=>apply(()=>projectionHeal(attrs,healing,refs)))}</>}</>}</details>}
 </section>;
}
function Undying({attrs,refs,disabled,apply}){
 const [ward,setWard]=React.useState({target:"",undead:true,targeted:true,save:"",modifier:"",advantage:"normal",second:""}),[life,setLife]=React.useState({roll:"",rejoin:false});
 let p;try{p=undyingInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}if(!p)return null;
 const s=p.state;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="undying-patron"><h3 className="font-heading text-gold">Patrono · L’Imperituro</h3>
 <p>In Mezzo ai Morti: vantaggio ai TS contro malattie; Salvare i Morenti conosciuto. Un non morto che tenta di colpirti direttamente deve superare TS SAG CD {p.dc} o cambiare bersaglio. Puoi registrarlo nel pannello danni.</p>
 <details><summary>Protezione contro i Non Morti</summary>{input("Creatura non morta che ti bersaglia direttamente",ward,setWard,"target")}{input("d20 TS",ward,setWard,"save","number")}{input("Modificatore TS",ward,setWard,"modifier","number")}{select("Modalità",ward,setWard,"advantage",[["normal","Normale"],["advantage","Vantaggio"],["disadvantage","Svantaggio"]])}{ward.advantage!=="normal"&&input("Secondo d20",ward,setWard,"second","number")}{button("REGISTRA TS DEL NON MORTO",disabled,()=>apply(()=>amongDead(attrs,ward,refs)))}{s.last?.kind==="ward"&&<p>{s.last.target}: {s.last.immune?"immune al privilegio":s.last.success?"TS riuscito, immune per 24 ore":"TS fallito: deve cambiare bersaglio o rinunciare"}.</p>}{s.immune.map(r=><p key={r.target}>{r.target} · immunità residua {Math.ceil(r.remaining/600)} ore</p>)}</details>
 {p.level>=6&&<p>Sfidare la Morte: {s.defyUsed?"utilizzo esaurito":"disponibile"}; recuperi d8+COS dopo un TS contro morte riuscito oppure stabilizzando una creatura con Salvare i Morenti. Azionabile dai rispettivi registri.</p>}
 {p.level>=10&&<p>Natura Imperitura: non richiedi cibo, acqua, respirazione o sonno; l’invecchiamento rallenta. I riposi lunghi restano necessari per i privilegi.</p>}
 {p.level>=14&&<details><summary>Vita Indistruttibile · {s.lifeUsed?"utilizzo esaurito":"disponibile"}</summary>{giftEverLiving(attrs,refs)?<p className="text-gold">Dono degli Imperituri: d8 di cura massimizzato.</p>:input("d8 di cura",life,setLife,"roll","number")}{check("Riattacchi una parte del corpo recisa che tieni in posizione",life,setLife,"rejoin")}{button("RECUPERA PF (AZIONE BONUS)",disabled||s.lifeUsed,()=>apply(()=>indestructibleLife(attrs,life,refs)))}</details>}
 </section>;
}
export default function UndeadPatronsPanel({attrs,refs,disabled,onChange}){
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 return <><Undead attrs={attrs} refs={refs} disabled={disabled} apply={apply}/><Undying attrs={attrs} refs={refs} disabled={disabled} apply={apply}/></>;
}
