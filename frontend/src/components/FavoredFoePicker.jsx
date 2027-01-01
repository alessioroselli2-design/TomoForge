import {concentrationStartBlock} from '@/lib/concentrationGuard';
import React from 'react';
import {favoredFoeActive,rangerOptionalInfo,rangerOption} from '@/lib/optionalRanger';
import {classFeatures,featurePool} from '@/lib/classFeatures';
import {turnState} from '@/lib/turnActions';
const field='w-full min-h-11 border border-border bg-input p-2 text-base';
export default function FavoredFoePicker({attrs,refs,outcome,external,value,onChange,disabled,targetName}){
 if(!rangerOption(attrs,'foe',refs)||!['hit','critical'].includes(outcome))return null;
 const p=rangerOptionalInfo(attrs,refs),active=favoredFoeActive(attrs,refs),f=classFeatures(attrs,refs).find(r=>r.id==='ranger-favored-foe'),available=f?featurePool(attrs,f).available:0;
 const concentrationBlock=concentrationStartBlock(attrs),v=value??{},selected=v.mark===true||Boolean(active),target=targetName??v.target??'',matched=v.mark===true||target.trim().toLowerCase()===active?.rangerFoeTarget?.trim().toLowerCase(),first=!external&&!turnState(attrs).favoredFoeSpent&&matched&&Number(v.dealt)>0,count=outcome==='critical'?2:1;
 const set=change=>onChange({...v,...(targetName!==undefined?{target:targetName}:{}),...change});
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="favored-foe-hit"><h4 className="text-gold">Avversario Prescelto · d{p.die}</h4>
  <label className="block"><input type="checkbox" disabled={disabled||(!available||Boolean(concentrationBlock))&&!v.mark} checked={v.mark===true} onChange={e=>set({mark:e.target.checked,rolls:[]})}/> Contrassegna questa creatura ({available} utilizzi; richiede concentrazione libera)</label>{concentrationBlock&&!v.mark&&<p className="text-xs text-muted-foreground">Prima termina la concentrazione attiva per contrassegnare una nuova creatura.</p>}
  {active&&<p className="text-xs">Bersaglio contrassegnato: {active.rangerFoeTarget}</p>}
  {selected&&<>{targetName===undefined?<label className="block">Creatura colpita<input className={field} disabled={disabled} value={target} onChange={e=>set({target:e.target.value,dealt:'',rolls:[]})}/></label>:<p>Creatura colpita: {targetName}</p>}
  {matched&&<label className="block">Danni effettivi del colpo (prima del bonus)<input className={field} type="number" min="0" max="9999" value={v.dealt??''} onChange={e=>set({dealt:e.target.value,rolls:[]})}/></label>}
  {first&&<><label className="block"><input type="checkbox" disabled={disabled} checked={Boolean(v.rolls?.length)} onChange={e=>set({rolls:e.target.checked?Array(count).fill(''):[]})}/> Applica il danno aggiuntivo al primo colpo dannoso del tuo turno</label>{v.rolls?.length>0&&Array.from({length:count},(_,i)=><label key={i} className="block">d{p.die} · danno aggiuntivo {i+1}<input className={field} type="number" min="1" max={p.die} value={v.rolls[i]??''} onChange={e=>set({rolls:Array.from({length:count},(_,j)=>j===i?e.target.value:v.rolls[j]??'')})}/></label>)}</>}
  {external&&<p className="text-xs">Fuori dal tuo turno puoi contrassegnare, ma non infliggere il danno aggiuntivo.</p>}
  </>}
 </section>;
}
