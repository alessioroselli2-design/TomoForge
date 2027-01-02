import React from 'react';
import {Button} from '@/components/ui/button';
import {toast} from 'sonner';
import {classFeatures,featurePool} from '@/lib/classFeatures';
import {rangerOptionalInfo,setRangerOption,rangerOption,favoredFoeActive,natureVeil,natureVeilActive} from '@/lib/optionalRanger';
import {actionBlock,turnState} from '@/lib/turnActions';
export default function OptionalRangerPanel({attrs,refs,disabled,onChange}){
 let p,foe,veil,marked,invisible;try{p=rangerOptionalInfo(attrs,refs);if(!p)return null;marked=favoredFoeActive(attrs,refs);invisible=natureVeilActive(attrs,refs);const features=classFeatures(attrs,refs);foe=features.find(f=>f.id==='ranger-favored-foe');veil=features.find(f=>f.id==='ranger-nature-veil');}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{if(disabled)return;try{onChange(fn());}catch(e){toast.error(e.message);}};
 const toggle=(k,label)=><label className="block"><input type="checkbox" disabled={disabled} checked={rangerOption(attrs,k,refs)} onChange={e=>apply(()=>setRangerOption(attrs,k,e.target.checked,refs))}/> {label}</label>;
 const pool=f=>featurePool(attrs,f);
 return <section className="space-y-2 border border-border p-2" data-testid="optional-ranger"><h4 className="font-heading text-gold">Opzioni Ranger · Tasha</h4>
  {toggle('foe','Avversario Prescelto (sostituisce Nemico Prescelto)')}
  {p.level>=2&&<>{toggle('focus','Focus da Incantatore (opzione del tavolo)')}{p.state.focus&&<p className="text-xs">Un focus druidico verificato e impugnato sostituisce automaticamente le componenti ordinarie degli incantesimi lanciati da Ranger.</p>}</>}
  {foe&&<p className="text-xs">{pool(foe).available}/{pool(foe).total} · d{p.die}, concentrazione 1 minuto. Contrassegna nella registrazione di un colpo reale.{marked&&<span className="block text-gold">{marked.rangerFoeTarget} · {marked.remaining_rounds} round.</span>}</p>}
  {foe&&turnState(attrs).lastFavoredFoe?.extra>0&&<p className="text-gold text-xs">{turnState(attrs).lastFavoredFoe.target}: +{turnState(attrs).lastFavoredFoe.extra} danni aggiuntivi nel turno.</p>}
  {p.level>=3&&<>{toggle('primal','Consapevolezza Primitiva (sostituisce Consapevolezza Primordiale)')}{p.state.primal&&<div className="text-xs">Incantesimi aggiuntivi nel grimorio, un lancio senza slot ciascuno al riposo lungo.<ul>{p.primal.map(r=>{const f=classFeatures(attrs,refs).find(x=>x.id===r.id);return <li key={r.id}>{r.name} · {f?pool(f).available:0}/1</li>;})}</ul></div>}</>}
  {p.level>=10&&<>{toggle('veil','Velo della Natura (sostituisce Nascondersi in Piena Vista)')}{veil&&<><p className="text-xs">{pool(veil).available}/{pool(veil).total} · tu e l’equipaggiamento invisibili fino all’inizio del prossimo turno. Gli attacchi non terminano l’effetto.</p>{invisible?<p className="text-gold">Velo attivo: vantaggio contro chi non ti vede; i suoi attacchi hanno svantaggio.</p>:<Button type="button" className="w-full" disabled={disabled||!pool(veil).available||Boolean(actionBlock(attrs,'bonus'))} onClick={()=>apply(()=>natureVeil(attrs,refs))}>VELO DELLA NATURA · AZIONE BONUS</Button>}</>}</>}
 </section>;
}
