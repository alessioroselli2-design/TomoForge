import React from "react";
import {Button} from "@/components/ui/button";
import {wizardBookTransferOptions,wizardBookTransferPlan,markWizardBookLost,registerWizardBlankBook,restoreWizardBackup,transferWizardBook} from "@/lib/spellbookRules";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
const blank={mode:"backup",name:"",entryIds:[],minutes:"",cost:"",alreadyTracked:false,destinationAvailable:false};
export default function WizardPhysicalBookPanel({attrs,catalog,refs,dynamic,disabled,apply}){
 const [form,setForm]=React.useState(blank),[confirmLoss,setConfirmLoss]=React.useState(false),[backup,setBackup]=React.useState(""),[lossReason,setLossReason]=React.useState("lost");
 let data;try{data=wizardBookTransferOptions(attrs,{catalog,sourceRefs:refs});}catch(e){return <p role="alert">{e.message}</p>;}
 const {state,actual,memory}=data,source={catalog,sourceRefs:refs,dynamic},selectedBackup=state.backups.find(b=>b.name.trim().toLowerCase()===form.name.trim().toLowerCase());
 const pool=(form.mode==="memory"?memory:actual.filter(r=>!selectedBackup?.entries.includes(r.entryId)));
 const tiers=pool.filter(r=>form.entryIds.includes(r.entryId)).reduce((n,r)=>n+r.level,0);
 const options={...source,...form,completed:true};let plan=null;try{plan=wizardBookTransferPlan(attrs,options);}catch{}
 const update=(k,v)=>setForm(s=>({...s,[k]:v,...(["mode","name"].includes(k)?{entryIds:[],minutes:"",cost:"",destinationAvailable:false}:{})}));
 const toggle=id=>setForm(s=>({...s,entryIds:s.entryIds.includes(id)?s.entryIds.filter(k=>k!==id):[...s.entryIds,id]}));
 return <details className="space-y-2 border border-gold-deep/40 p-2" data-testid="wizard-physical-book"><summary className="text-sm text-gold cursor-pointer">Libro degli Incantesimi · {state.present?actual.length+" disponibili":"libro perso"}</summary>
 <p className="text-xs">Gli incantesimi già preparati restano nella memoria anche in caso di perdita. Il rituale e lo studio usano il libro effettivamente disponibile.</p>
 {state.last&&<p data-testid="wizard-book-last" className="text-xs text-gold">{state.last}</p>}
 {state.present?<><p>Copie di riserva: {state.backups.length}{state.backups.length>0&&" · "+state.backups.map(b=>b.name+" ("+b.entries.length+")").join(", ")}</p>
 <Button type="button" className="w-full" variant="outline" disabled={disabled} onClick={()=>setConfirmLoss(v=>!v)}>LIBRO PERSO</Button>
 {confirmLoss&&<div className="space-y-1"><p>Conferma solo un evento effettivo del gioco. La lista preparata e le copie di riserva non vengono cancellate.</p><label className="block">Evento del libro<select aria-label="Evento del libro" className={field} value={lossReason} onChange={e=>setLossReason(e.target.value)}><option value="lost">Perso o separato dal Mago</option><option value="destroyed">Distrutto</option></select></label><Button type="button" className="w-full" disabled={disabled} onClick={()=>{if(apply(a=>markWizardBookLost(a,{...source,confirmLoss:true,reason:lossReason}),"Perdita del libro registrata")){setConfirmLoss(false);setForm(blank);}}}>CONFERMA PERDITA DEL LIBRO</Button></div>}
 {(actual.length>0||memory.length>0)&&<div className="space-y-2"><label className="block">Trascrizione<select aria-label="Tipo di trascrizione" className={field} value={form.mode} onChange={e=>update("mode",e.target.value)}><option value="backup">Copia di riserva</option><option value="memory" disabled={!memory.length}>Da memoria nel nuovo libro</option></select></label>
 {form.mode==="backup"&&<label className="block">Nome della copia effettiva<input className={field} maxLength="100" value={form.name} onChange={e=>update("name",e.target.value)} list="wizard-book-backups"/><datalist id="wizard-book-backups">{state.backups.map(b=><option key={b.name} value={b.name}/>)}</datalist></label>}
 {pool.map(r=><label key={r.entryId} className="block text-sm"><input type="checkbox" checked={form.entryIds.includes(r.entryId)} onChange={()=>toggle(r.entryId)}/> {r.name} · liv. {r.level}</label>)}
 {!pool.length&&<p className="text-xs">Nessun incantesimo disponibile per questa trascrizione.</p>}
 <p>Tempo minimo: {tiers*60} minuti · materiali: {tiers*10} mo</p>
 <label className="block">Minuti effettivi<input type="number" min={tiers*60} className={field} value={form.minutes} onChange={e=>update("minutes",e.target.value)}/></label>
 <label className="block">Mo effettive<input type="number" min={tiers*10} step="any" className={field} value={form.cost} onChange={e=>update("cost",e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={form.destinationAvailable} onChange={e=>update("destinationAvailable",e.target.checked)}/> Ho il libro di destinazione disponibile e ho completato la trascrizione</label>
 <label className="block"><input type="checkbox" checked={form.alreadyTracked} onChange={e=>update("alreadyTracked",e.target.checked)}/> Tempo già registrato</label>
 <Button type="button" variant="outline" className="w-full" disabled={disabled||!plan} onClick={()=>{if(apply(a=>transferWizardBook(a,options),"Trascrizione nel libro registrata"))setForm({...blank,mode:form.mode,name:form.name});}}>REGISTRA TRASCRIZIONE</Button></div>}</>:<>
 <Button type="button" className="w-full" variant="outline" disabled={disabled} onClick={()=>apply(a=>registerWizardBlankBook(a,{...source,actualBlank:true}),"Nuovo libro vuoto registrato")}>REGISTRA UN NUOVO LIBRO VUOTO DISPONIBILE</Button>
 {state.backups.length>0&&<><label className="block">Copia recuperata fisicamente<select aria-label="Copia recuperata" className={field} value={backup} onChange={e=>setBackup(e.target.value)}><option value="">Scegli una copia</option>{state.backups.map(b=><option key={b.name} value={b.name}>{b.name} · {b.entries.length} incantesimi</option>)}</select></label><Button type="button" className="w-full" variant="outline" disabled={disabled||!backup} onClick={()=>{if(apply(a=>restoreWizardBackup(a,{...source,backup,actualBook:true}),"Copia recuperata come libro principale"))setBackup("");}}>RECUPERA COPIA DI RISERVA</Button></>}
 </>}
 </details>;
}
