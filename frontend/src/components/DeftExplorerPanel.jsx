import React from 'react';
import {Button} from '@/components/ui/button';
import {toast} from 'sonner';
import {deftExplorerInfo,toggleDeftExplorer,learnCanny,rangerTireless} from '@/lib/deftExplorer';
import {actionBlock} from '@/lib/turnActions';
import {gameVitals} from '@/lib/characterPlay';
const field='w-full min-h-11 border border-border bg-input p-2 text-base';
export default function DeftExplorerPanel({attrs,refs,dynamic,disabled,onChange}){
 const [skill,setSkill]=React.useState(''),[language1,setLanguage1]=React.useState(''),[language2,setLanguage2]=React.useState(''),[die,setDie]=React.useState(''),[keep,setKeep]=React.useState('');
 let p;try{p=deftExplorerInfo(attrs,refs,dynamic);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!p)return null;
 const apply=fn=>{if(disabled)return;try{onChange(fn());setDie('');setKeep('');}catch(e){toast.error(e.message);}};
 const temp=gameVitals(attrs).temporary;
 return <section className="space-y-2 border border-border p-2" data-testid="deft-explorer"><h4 className="font-heading text-gold">Esploratore Esperto · Tasha</h4>
  <label className="block"><input type="checkbox" disabled={disabled} checked={p.state.enabled} onChange={e=>apply(()=>toggleDeftExplorer(attrs,e.target.checked,refs))}/> Sostituisce Esploratore Nato (opzione di campagna)</label>
  {p.state.enabled&&<><p className="text-xs">Astuto · bonus di competenza raddoppiato per un’abilità già posseduta e due nuove lingue.</p>{p.state.skill?<p className="text-gold">{p.state.skill} · {p.state.languages.join(' · ')}</p>:<><label className="block">Abilità di Astuto<select className={field} value={skill} onChange={e=>setSkill(e.target.value)}><option value="">Scegli una competenza</option>{p.skills.map(v=><option key={v}>{v}</option>)}</select></label><div className="grid grid-cols-2 gap-2">{[[language1,setLanguage1,language2],[language2,setLanguage2,language1]].map(([v,set,other],i)=><label key={i} className="block">Lingua {i+1}<select className={field} value={v} onChange={e=>set(e.target.value)}><option value="">Scegli lingua</option>{p.languages.filter(l=>l!==other).map(l=><option key={l}>{l}</option>)}</select></label>)}</div><Button type="button" className="w-full" disabled={disabled||!skill||!language1||!language2||language1===language2} onClick={()=>apply(()=>learnCanny(attrs,{skill,language1,language2},refs))}>REGISTRA ASTUTO</Button></>}
  {p.level>=6&&<p className="text-gold">Girovago: +1,5 m alla velocità base; velocità di scalare e di nuotare pari a quella sul terreno.</p>}
  {p.pool&&<details className="space-y-2"><summary className="text-gold">Instancabile · {p.pool.available}/{p.pool.total}</summary><p className="text-xs">1d8 + Saggezza di PF temporanei. Al riposo breve riduci di uno l’indebolimento ordinario.</p><p data-testid="ranger-tireless-wisdom" className="text-gold">{p.pendingWisdom?"Calcolo dell’equipaggiamento…":p.wisdomModifier===null?"Saggezza non disponibile":"Saggezza "+(p.wisdomModifier>=0?"+":"")+p.wisdomModifier}</p><label className="block">Risultato d8<input className={field} type="number" min="1" max="8" value={die} onChange={e=>setDie(e.target.value)}/></label>{temp>0&&<label className="block">PF temporanei<select className={field} value={keep} onChange={e=>setKeep(e.target.value)}><option value="">Scegli</option><option value="keep">Mantieni i {temp} PF</option><option value="replace">Usa il nuovo totale</option></select></label>}<Button type="button" className="w-full" disabled={disabled||p.pendingWisdom||p.wisdomModifier===null||!die||!p.pool.available||Boolean(actionBlock(attrs,'action'))||temp>0&&!keep} onClick={()=>apply(()=>rangerTireless(attrs,{die,keepExisting:keep==='keep'},refs,dynamic))}>INSTANCABILE · AZIONE</Button>{p.state.lastTireless&&<p>Ultimo utilizzo: {p.state.lastTireless.amount} PF temporanei{p.state.lastTireless.kept?' · mantenuti quelli precedenti':''}.</p>}</details>}
  </>}
 </section>;
}
