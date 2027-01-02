import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {clericDomain} from "@/lib/clericDomainRules";
import {blessedStrikesEnabled,blessedStrikesChoose,blessedStrikeCandidates,applyBlessedStrike} from "@/lib/blessedStrikes";
import {turnState} from "@/lib/turnActions";
const field="w-full min-h-11 border bg-input p-2";
export default function BlessedStrikesPanel({attrs,refs,disabled,onChange}){
 const [key,setKey]=React.useState(""),[target,setTarget]=React.useState(""),[damage,setDamage]=React.useState(""),[roll,setRoll]=React.useState("");
 if(!(clericDomain(attrs,refs)?.level>=8))return null;
 let candidates,last;try{candidates=blessedStrikeCandidates(attrs,refs);last=turnState(attrs).lastBlessedStrike;}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{if(disabled)return;try{onChange(fn());setKey("");setTarget("");setDamage("");setRoll("");}catch(e){toast.error(e.message);}};
 const hit=candidates.find(r=>r.key===key);
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="blessed-strikes"><h4 className="font-heading text-gold">Colpi Benedetti · Tasha</h4>
 {!blessedStrikesEnabled(attrs)?<><p>Opzione concordata per la campagna: sostituisce Colpo Divino o Incantesimi Potenti. Non si aggiunge al privilegio originario.</p><Button type="button" disabled={disabled} onClick={()=>apply(()=>blessedStrikesChoose(attrs,refs))}>SCEGLI COLPI BENEDETTI</Button></>:<><p>1d8 radioso dopo che una creatura subisce danni da un tuo trucchetto o attacco con arma. Una volta fino all'inizio del prossimo turno.</p>
 {clericDomain(attrs,refs)?.domain==="order"&&<p className="text-xs text-muted-foreground">Ira dell’Ordine richiede Colpo Divino: con questa sostituzione non si attiva.</p>}
 {last?<p role="status">{last.target}: {last.damage} danni radiosi registrati. Attendi il prossimo turno.</p>:candidates.length?<><label className="block">Danno registrato<select className={field} value={key} onChange={e=>{setKey(e.target.value);setTarget("");setDamage("");setRoll("");}}><option value="">Scegli evento</option>{candidates.map(r=><option key={r.key} value={r.key}>{r.label}</option>)}</select></label>
 {hit&&<><label className="block">Creatura danneggiata<input className={field} value={hit.target??target} readOnly={Boolean(hit.target)} maxLength="100" onChange={e=>setTarget(e.target.value)}/></label>
 <label className="block">Danni effettivamente subiti dalla creatura<input className={field} type="number" min="1" max="9999" value={damage} onChange={e=>setDamage(e.target.value)}/></label><label className="block">Dado radioso (d8)<input className={field} type="number" min="1" max="8" value={roll} onChange={e=>setRoll(e.target.value)}/></label>
 <Button type="button" disabled={disabled||!(hit.target||target.trim())||!damage||!roll} onClick={()=>apply(()=>applyBlessedStrike(attrs,{key,target:hit.target??target,damage,roll},refs))}>REGISTRA COLPO BENEDETTO</Button></>}</>:<p className="text-xs text-muted-foreground">Registra prima un attacco riuscito o i danni di un trucchetto nel grimorio.</p>}</>}
 </section>;
}
