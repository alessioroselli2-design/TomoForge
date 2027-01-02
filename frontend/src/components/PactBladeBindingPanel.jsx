import React from "react";
import {Button} from "@/components/ui/button";
import {pactBladeBinding,pactBladeBindingCandidates,bindPactBlade,releasePactBladeLink} from "@/lib/warlockPacts";
const field="w-full min-h-11 bg-input border border-gold-deep/40 p-2 text-base";
const blank={cardId:"",baseId:"",minutes:"",nonArtifact:false,nonSentient:false};
export default function PactBladeBindingPanel({attrs,refs,catalog,dynamic,disabled,apply}){
 const [form,setForm]=React.useState(blank),[releaseMinutes,setReleaseMinutes]=React.useState("");
 const update=(k,v)=>setForm(f=>({...f,[k]:v}));
 let bound,candidates,error="";try{bound=pactBladeBinding(attrs,refs);candidates=pactBladeBindingCandidates(attrs,catalog,dynamic,refs);}catch(e){error=e.message;}
 const choice=candidates?.find(r=>r.card_id===form.cardId),baseId=choice?.forms.length===1?choice.forms[0].id:form.baseId,event=attrs.arma_patto_evento_gioco;
 return <details className="space-y-2 border border-gold-deep/40 p-2" data-testid="pact-blade-binding"><summary className="text-gold cursor-pointer">Vincola un’arma magica</summary>
 {error&&<p role="alert">{error}</p>}{bound&&<p>Arma vincolata: {bound.card.name}. Il congedo la conserva nello spazio extradimensionale; non crea una seconda arma.</p>}
 {event?.kind==="released"&&<p className="text-xs text-muted-foreground">Vincolo sciolto: {event.name}{event.atFeet?" · ricompare ai tuoi piedi":" · conserva la posizione effettiva"}.</p>}
 {dynamic?.status!=="ready"?<p>Attendi la verifica delle carte impugnate.</p>:!candidates?.length?<p>Impugna una carta di arma magica con fonte verificata e forma riconosciuta. Artefatti e armi senzienti non possono essere vincolati.</p>:<>
 <label className="block">Arma magica effettivamente impugnata<select className={field} value={form.cardId} onChange={e=>setForm({...blank,cardId:e.target.value})}><option value="">Scegli carta impugnata</option>{candidates.map(r=><option key={r.card_id} value={r.card_id}>{r.name} · {r.slot==="main"?"mano principale":"mano secondaria"}</option>)}</select></label>
 {choice&&<>{choice.forms.length>1?<label className="block">Forma reale dell’arma da manuale<select className={field} value={form.baseId} onChange={e=>update("baseId",e.target.value)}><option value="">Scegli forma effettiva</option>{choice.forms.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>:<p>Forma verificata: {choice.forms[0].name}.</p>}
 {choice.needsArtifact&&<label className="block"><input type="checkbox" checked={form.nonArtifact} onChange={e=>update("nonArtifact",e.target.checked)}/> La carta non è un artefatto (dato non indicato nella fonte)</label>}
 {choice.needsSentient&&<label className="block"><input type="checkbox" checked={form.nonSentient} onChange={e=>update("nonSentient",e.target.checked)}/> L’arma non è senziente (dato non indicato nella fonte)</label>}
 <label className="block">Minuti effettivi del rituale di vincolo<input type="number" min="60" className={field} value={form.minutes} onChange={e=>update("minutes",e.target.value)}/></label>
 <Button type="button" className="w-full" disabled={disabled||!baseId||Number(form.minutes)<60||choice.needsArtifact&&!form.nonArtifact||choice.needsSentient&&!form.nonSentient} onClick={()=>{if(apply(a=>bindPactBlade(a,catalog,dynamic,{...form,baseId,completed:true},refs)))setForm(blank);}}>RITUALE COMPLETATO · VINCOLA ARMA</Button>
 </>}</>}
 {bound&&<><label className="block">Minuti effettivi del rituale per sciogliere il vincolo<input type="number" min="60" className={field} value={releaseMinutes} onChange={e=>setReleaseMinutes(e.target.value)}/></label><Button type="button" variant="outline" className="w-full" disabled={disabled||Number(releaseMinutes)<60} onClick={()=>{if(apply(a=>releasePactBladeLink(a,{minutes:releaseMinutes,completed:true},refs)))setReleaseMinutes("");}}>RITUALE COMPLETATO · SCIOGLI VINCOLO</Button></>}
 </details>;
}
