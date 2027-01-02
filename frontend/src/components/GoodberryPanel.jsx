import React,{useState} from 'react';
import {Button} from '@/components/ui/button';
import {toast} from 'sonner';
import {goodberryState,eatGoodberry,transferGoodberries} from '@/lib/goodberryRules';
import {elapsedActivityPatch} from '@/lib/characterLivingCards';
import {actionBlock} from '@/lib/turnActions';
const field='w-full min-h-11 bg-input border p-2';
export default function GoodberryPanel({attrs,refs,disabled,onChange}){
 const [batch,setBatch]=useState(''),[target,setTarget]=useState(''),[count,setCount]=useState('1'),[ate,setAte]=useState(false),[given,setGiven]=useState(false),[minutes,setMinutes]=useState('');
 let s;try{s=goodberryState(attrs);}catch(e){return <p role="alert">{e.message}</p>;}if(!s.batches.length&&!s.last)return null;
 const chosen=s.batches.find(b=>String(b.id)===batch)??s.batches[0],apply=fn=>{try{onChange(fn());setAte(false);setGiven(false);setTarget('');setCount('1');setMinutes('');}catch(e){toast.error(e.message);}};
 return <details data-testid="goodberry-inventory" className="space-y-2 border border-gold-deep/40 p-2"><summary className="text-gold cursor-pointer">Bacche Benefiche · {s.batches.reduce((n,r)=>n+r.quantity,0)} rimaste</summary>{chosen&&<>
 <label className="block">Lancio<select className={field} value={String(chosen.id)} onChange={e=>setBatch(e.target.value)}>{s.batches.map(r=><option key={r.id} value={r.id}>{r.quantity} bacche · {r.per} PF ciascuna · {Math.ceil(r.remaining/10)} min di gioco</option>)}</select></label>
 <Button type="button" className="w-full" disabled={disabled||Boolean(actionBlock(attrs,'action'))} onClick={()=>apply(()=>eatGoodberry(attrs,{batchId:chosen.id,self:true,ate:true},refs))}>MANGIA UNA BACCA · AZIONE</Button>
 <p className="text-xs">Per un’altra creatura, registra il consumo già effettuato con la sua azione, senza modificare la sua scheda; oppure registra una consegna di bacche ancora da consumare.</p><label className="block">Creatura effettiva<input className={field} value={target} onChange={e=>setTarget(e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={ate} onChange={e=>setAte(e.target.checked)}/> Ha realmente mangiato una bacca con la sua azione.</label><Button type="button" disabled={disabled||!target.trim()||!ate} onClick={()=>apply(()=>eatGoodberry(attrs,{batchId:chosen.id,self:false,target,ate},refs))}>REGISTRA CONSUMO</Button>
 <label className="block">Bacche consegnate<input type="number" min="1" max={chosen.quantity} className={field} value={count} onChange={e=>setCount(e.target.value)}/></label><label className="block"><input type="checkbox" checked={given} onChange={e=>setGiven(e.target.checked)}/> Consegna avvenuta, senza presumere che siano state consumate.</label><Button type="button" disabled={disabled||!target.trim()||!given||!Number.isInteger(Number(count))||Number(count)<1||Number(count)>chosen.quantity} onClick={()=>apply(()=>transferGoodberries(attrs,{batchId:chosen.id,target,quantity:count,transferred:given}))}>REGISTRA CONSEGNA</Button>
 <label className="block">Minuti di gioco trascorsi non già registrati<input type="number" min="1" max="1440" className={field} value={minutes} onChange={e=>setMinutes(e.target.value)}/></label><p className="text-xs">Il tempo è condiviso con gli altri effetti a durata; non recupera risorse da riposo.</p><Button type="button" disabled={disabled||!Number.isInteger(Number(minutes))||Number(minutes)<1||Number(minutes)>1440} onClick={()=>apply(()=>elapsedActivityPatch(attrs,Number(minutes)*10))}>REGISTRA TEMPO</Button>
 </>}{s.last&&<p data-testid="goodberry-last" className="text-sm text-gold">{s.last.target}: {s.last.kind==='eat'?(s.last.self?(s.last.restored??s.last.amount)+' PF recuperati':'fino a '+s.last.amount+' PF')+' e nutrimento per un giorno':s.last.quantity+' bacche consegnate · '+s.last.per+' PF ciascuna · '+Math.ceil(s.last.remaining/10)+' min di gioco, nessuna cura registrata'}.</p>}</details>;
}
