import {giftEverLiving} from "@/lib/warlockInvocationFeatures";
import React from 'react';
import {Button} from '@/components/ui/button';
import {toast} from 'sonner';
import {monkOptionalInfo,monkOption,setMonkOption,quickenedHealing,kiFueledAvailable} from '@/lib/optionalMonk';
import {actionBlock} from '@/lib/turnActions';
export default function OptionalMonkPanel({attrs,refs,disabled,onChange}){
 const [die,setDie]=React.useState('');let p;try{p=monkOptionalInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!p||p.level<2)return null;const apply=fn=>{if(disabled)return;try{onChange(fn());setDie('');}catch(e){toast.error(e.message);}};
 const toggle=(k,label)=><label className="block"><input type="checkbox" disabled={disabled} checked={monkOption(attrs,k,refs)} onChange={e=>apply(()=>setMonkOption(attrs,k,e.target.checked,refs))}/> {label}</label>;
 return <section className="space-y-2 border border-border p-2" data-testid="optional-monk"><h4 className="font-heading text-gold">Opzioni Monaco · Tasha</h4>
  {toggle('dedicated','Arma Personalizzata')}{p.state.dedicated&&<p className="text-xs">Scegli un’arma competente al termine di un riposo breve o lungo.{p.state.weapon&&<span className="block text-gold">Arma attuale: {p.state.weapon.name}</span>}</p>}
  {p.level>=3&&<>{toggle('fueled','Attacco Infuso di Ki')}{p.state.fueled&&<p className="text-xs">{kiFueledAvailable(attrs,refs)?'Hai speso Ki nell’azione: attacco bonus disponibile.':'Quando spendi Ki come parte della tua azione, puoi fare un attacco bonus con arma da monaco o colpo senz’armi.'}</p>}</>}
  {p.level>=4&&<>{toggle('healing','Guarigione Accelerata')}{p.state.healing&&<><p className="text-xs">2 Ki · d{p.die} + bonus di competenza, azione. Ki: {p.pool?.available??0}/{p.pool?.total??0}</p>{giftEverLiving(attrs,refs)?<p className="text-gold">Dono degli Imperituri: dado di cura massimizzato.</p>:<label className="block">Risultato dado Arti Marziali<input className="w-full min-h-11 bg-input border p-2" type="number" min="1" max={p.die} value={die} onChange={e=>setDie(e.target.value)}/></label>}<Button type="button" className="w-full" disabled={disabled||(!die&&!giftEverLiving(attrs,refs))||p.pool.available<2||Boolean(actionBlock(attrs,'action'))} onClick={()=>apply(()=>quickenedHealing(attrs,die,refs))}>GUARIGIONE ACCELERATA · AZIONE</Button>{p.state.lastHealing&&<p className="text-gold">Ultima cura: {p.state.lastHealing.amount} PF.</p>}</>}</>}
  {p.level>=5&&<>{toggle('aim','Mira Focalizzata')}{p.state.aim&&<p className="text-xs">Dopo un mancato colpo, spendi 1–3 Ki per +2 al tiro per ciascun punto, nel pannello Attacchi.</p>}</>}
 </section>;
}
