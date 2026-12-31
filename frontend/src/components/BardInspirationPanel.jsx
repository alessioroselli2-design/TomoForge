import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {bardContext,inspirationInfo,grantBardInspiration,useBardInspiration as applyBardInspiration,dismissBardInspiration,valorBard,valorMagicPending} from "@/lib/bardInspiration";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const grantBlank={target:"",distance:"",hears:false,otherCreature:false,noExistingDie:false};
const useBlank={target:"",kind:"",roll:"",baseTotal:"",dc:"",naturalRoll:"",beforeOutcome:false,allyReaction:false,weaponDamage:false};
export default function BardInspirationPanel({attrs,refs,disabled,onChange}){
 const [grant,setGrant]=React.useState(grantBlank),[form,setForm]=React.useState(useBlank);
 const c=bardContext(attrs,refs);if(!c)return null;
 let info,pending;try{info=inspirationInfo(attrs,refs);pending=valorMagicPending(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const setG=(k,v)=>setGrant(old=>({...old,[k]:v})),set=(k,v)=>setForm(old=>({...old,[k]:v}));
 const recipient=info.state.grants.find(r=>r.target===form.target),kind=form.kind;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="bard-inspiration">
 <h3 className="font-heading text-gold">Ispirazione Bardica · {info.pool.available}/{info.pool.total}</h3>
 {valorBard(attrs,refs)&&<p>Collegio del Valore: competenza nelle armature medie, scudi e armi da guerra. L’Ispirazione ricevuta può potenziare il danno dell’arma o la CA del destinatario con una sua reazione.</p>}
 {valorBard(attrs,refs)?.level>=14&&<p className="text-gold">{pending?"Magia da Battaglia: dopo "+pending.name+" puoi attaccare come azione bonus dal registro attacchi.":"Magia da Battaglia: si abilita dopo un incantesimo del bardo lanciato con un’azione."}</p>}
 <details><summary>Concedi d{info.die} a un’altra creatura per 10 minuti</summary><label className="block">Destinatario<input className={field} maxLength="100" value={grant.target} onChange={e=>setG("target",e.target.value)}/></label>
 <label className="block">Distanza (m)<input type="number" className={field} min="0" max="18" value={grant.distance} onChange={e=>setG("distance",e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={grant.hears} onChange={e=>setG("hears",e.target.checked)}/> Può sentirmi</label><label className="block"><input type="checkbox" checked={grant.otherCreature} onChange={e=>setG("otherCreature",e.target.checked)}/> Creatura diversa da me</label><label className="block"><input type="checkbox" checked={grant.noExistingDie} onChange={e=>setG("noExistingDie",e.target.checked)}/> Non possiede già un dado di Ispirazione</label>
 <Button type="button" className="w-full" disabled={disabled||Boolean(actionBlock(attrs,"bonus"))||!info.pool.available||!grant.target.trim()||grant.distance===""||Number(grant.distance)<0||Number(grant.distance)>18||!grant.hears||!grant.otherCreature||!grant.noExistingDie} onClick={()=>{if(apply(()=>grantBardInspiration(attrs,grant,refs)))setGrant(grantBlank);}}>CONCEDI ISPIRAZIONE</Button></details>
 {info.state.grants.map(r=><div key={r.target} className="flex items-center justify-between border p-2"><span>{r.target} · d{r.die} · {r.rounds} round{r.combat?" · Combattimento":""}</span><Button type="button" variant="outline" disabled={disabled} onClick={()=>apply(()=>dismissBardInspiration(attrs,r.target))}>GIÀ USATO</Button></div>)}
 {info.state.grants.length>0&&<details><summary>Registra il dado utilizzato dal destinatario</summary><label className="block">Destinatario<select className={field} value={form.target} onChange={e=>setForm({...useBlank,target:e.target.value})}><option value="">Scegli</option>{info.state.grants.map(r=><option key={r.target}>{r.target}</option>)}</select></label>
 {recipient&&<><label className="block">Tipo di utilizzo<select className={field} value={form.kind} onChange={e=>setForm(old=>({...old,kind:e.target.value,roll:"",baseTotal:"",dc:"",naturalRoll:"",beforeOutcome:false,allyReaction:false,weaponDamage:false}))}><option value="">Scegli</option><option value="check">Prova di caratteristica</option><option value="save">Tiro salvezza</option><option value="attack">Tiro per colpire</option>{recipient.combat&&<><option value="damage">Danno dell’arma</option><option value="ac">CA contro un attacco</option></>}</select></label>
 {kind&&<><label className="block">Dado effettivo d{recipient.die}<input type="number" min="1" max={recipient.die} className={field} value={form.roll} onChange={e=>set("roll",e.target.value)}/></label><label className="block">{kind==="ac"?"CA iniziale":kind==="damage"?"Danno dell’arma già tirato":"Totale prima dell’Ispirazione"}<input type="number" className={field} value={form.baseTotal} onChange={e=>set("baseTotal",e.target.value)}/></label>
 {kind!=="damage"&&<label className="block">{kind==="ac"?"Totale attaccante":kind==="attack"?"CA del bersaglio":"CD"} (se nota)<input type="number" className={field} value={form.dc} onChange={e=>set("dc",e.target.value)}/></label>}
 {["attack","ac"].includes(kind)&&<label className="block">d20 naturale del tiro per colpire<input className={field} type="number" min="1" max="20" value={form.naturalRoll} onChange={e=>set("naturalRoll",e.target.value)}/></label>}
 {kind!=="damage"&&<label className="block"><input type="checkbox" checked={form.beforeOutcome} onChange={e=>set("beforeOutcome",e.target.checked)}/> Dado usato prima di conoscere l’esito</label>}{kind==="ac"&&<label className="block"><input type="checkbox" checked={form.allyReaction} onChange={e=>set("allyReaction",e.target.checked)}/> Il destinatario usa la sua reazione</label>}{kind==="damage"&&<label className="block"><input type="checkbox" checked={form.weaponDamage} onChange={e=>set("weaponDamage",e.target.checked)}/> Danno effettivo da arma</label>}
 <Button type="button" className="w-full" disabled={disabled||!kind||form.roll===""||form.baseTotal===""||kind!=="damage"&&!form.beforeOutcome||kind==="damage"&&!form.weaponDamage||kind==="ac"&&!form.allyReaction||["attack","ac"].includes(kind)&&form.naturalRoll===""} onClick={()=>{if(apply(()=>applyBardInspiration(attrs,form,refs)))setForm(useBlank);}}>REGISTRA UTILIZZO</Button></>}</>}</details>}
 {info.state.last&&<p className="text-gold">{info.state.last.target}: {info.state.last.base} + {info.state.last.die} = {info.state.last.total}{info.state.last.success!==undefined?" · "+(info.state.last.kind==="ac"?(info.state.last.success?"Attacco mancato":"Attacco colpito"):(info.state.last.success?"Riuscito":"Fallito")):""}.</p>}
 </section>;
}
