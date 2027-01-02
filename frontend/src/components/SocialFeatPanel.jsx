import React from 'react';
import {Button} from '@/components/ui/button';
import {toast} from 'sonner';
import {actorKnown,actorState,actorHear,observantKnown,observantLanguages,readLips,keenKnown,alertKnown,alertSurpriseImmune} from '@/lib/socialFeats';
const field='w-full min-h-11 bg-input border p-2';
export default function SocialFeatPanel({attrs,refs,disabled,onChange}){
 const [voice,setVoice]=React.useState({name:'',kind:'person',seconds:''}),[reading,setReading]=React.useState({speaker:'',language:'',visibleMouth:false,speaking:false});
 const actor=actorKnown(attrs,refs),observant=observantKnown(attrs,refs),keen=keenKnown(attrs,refs),alert=alertKnown(attrs,refs);
 if(!actor&&!observant&&!keen&&!alert)return null;
 const apply=(fn,reset)=>{try{onChange(fn());reset();}catch(e){toast.error(e.message);}};
 return <div className="space-y-2" data-testid="social-feats">
 {alert&&<p className="text-gold text-xs">Allerta · +5 iniziativa; {alertSurpriseImmune(attrs,refs)?"non puoi essere sorpreso finché cosciente":"immunità alla sorpresa non attiva"}. Gli attaccanti non visti non ottengono vantaggio soltanto per questo motivo.</p>}
 {keen&&<p className="text-gold text-xs">Mente Acuta · conosci la direzione del nord e le ore all’alba o al tramonto; ricordi con precisione ciò che hai visto o udito nell’ultimo mese. Le informazioni effettive dell’ambientazione appartengono al Master.</p>}
 {actor&&<details className="border border-gold-deep/30 p-2 space-y-2" data-testid="actor-voices"><summary className="text-gold cursor-pointer">Attore · voci e versi ascoltati</summary>
 <label className="block">Nome della persona o creatura<input className={field} value={voice.name} onChange={e=>setVoice(v=>({...v,name:e.target.value}))}/></label>
 <label className="block">Tipo<select className={field} value={voice.kind} onChange={e=>setVoice(v=>({...v,kind:e.target.value}))}><option value="person">Voce di una persona</option><option value="creature">Verso di una creatura</option></select></label>
 <label className="block">Secondi effettivamente ascoltati<input type="number" min="60" className={field} value={voice.seconds} onChange={e=>setVoice(v=>({...v,seconds:e.target.value}))}/></label>
 <Button type="button" disabled={disabled||!voice.name||Number(voice.seconds)<60} onClick={()=>apply(()=>actorHear(attrs,voice,refs),()=>setVoice({name:'',kind:'person',seconds:''}))}>REGISTRA VOCE O VERSO</Button>
 {actorState(attrs).voices.map(r=><p key={r.name}>{r.name} · {r.kind==='person'?'voce':'verso'}</p>)}
 {actorState(attrs).last&&<p role="status">{actorState(attrs).last.listener} · {actorState(attrs).last.detected?'imitazione riconosciuta':actorState(attrs).last.tie?'parità, situazione invariata':'imitazione non riconosciuta'}</p>}
 </details>}
 {observant&&<details className="border border-gold-deep/30 p-2 space-y-2" data-testid="observant-lips"><summary className="text-gold cursor-pointer">Osservatore · lettura delle labbra</summary>
 <label className="block">Creatura che parla<input className={field} value={reading.speaker} onChange={e=>setReading(v=>({...v,speaker:e.target.value}))}/></label>
 <label className="block">Lingua<select className={field} value={reading.language} onChange={e=>setReading(v=>({...v,language:e.target.value}))}><option value="">Scegli una lingua conosciuta</option>{observantLanguages(attrs,refs).map(l=><option key={l}>{l}</option>)}</select></label>
 <label className="block"><input type="checkbox" checked={reading.visibleMouth} onChange={e=>setReading(v=>({...v,visibleMouth:e.target.checked}))}/> Vedo la bocca della creatura</label>
 <label className="block"><input type="checkbox" checked={reading.speaking} onChange={e=>setReading(v=>({...v,speaking:e.target.checked}))}/> La creatura sta parlando</label>
 <Button type="button" disabled={disabled||!reading.speaker||!reading.language||!reading.speaking||!reading.visibleMouth} onClick={()=>apply(()=>readLips(attrs,reading,refs),()=>setReading({speaker:'',language:'',visibleMouth:false,speaking:false}))}>REGISTRA LETTURA DELLE LABBRA</Button>
 {attrs.osservatore_gioco?.last&&<p role="status">Comprendi ciò che dice {attrs.osservatore_gioco.last.speaker} in {attrs.osservatore_gioco.last.language} senza prova; contenuto riferito dal Master.</p>}
 </details>}
 </div>;
}
