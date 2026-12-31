import React from "react";
import {Button} from "@/components/ui/button";
import {chooseDivineFury,divineFuryType,hasDivineFury,zealousPresenceInfo,activateZealousPresence,zealousPresenceTargets} from "@/lib/zealotMechanics";
const field="w-full min-h-11 bg-input border border-gold-deep/40 p-2 text-base";
export function DivineFuryPicker({choice,onChange,disabled=false}){
 return <label className="block text-sm text-gold">Tipo permanente di Furia Divina<select data-testid="divine-fury-choice" className={field} value={choice??""} disabled={disabled} onChange={e=>onChange(e.target.value)}><option value="">Scegli il tipo</option><option value="radioso">Radioso</option><option value="necrotico">Necrotico</option></select></label>;
}
export function DivineFuryChoicePanel({attrs,refs,disabled,onChange}){
 const [choice,setChoice]=React.useState(""),[error,setError]=React.useState("");
 if(!hasDivineFury(attrs,refs))return null;
 const saved=divineFuryType(attrs);
 return <div data-testid="divine-fury-choice-panel" className="space-y-2 border border-gold-deep/40 p-3"><h4 className="font-heading text-gold">Furia Divina</h4>{saved?<p className="text-sm">Tipo scelto: {saved}. I danni si aggiungono al primo colpo contro una creatura nel tuo turno mentre sei in ira.</p>:<><p className="text-xs">Registra la scelta permanente effettuata quando sei diventato Zelota.</p><DivineFuryPicker choice={choice} onChange={v=>{setChoice(v);setError("");}} disabled={disabled}/><Button type="button" className="w-full" disabled={disabled||!choice} onClick={()=>{try{onChange(chooseDivineFury(attrs,choice,refs));setError("");}catch(e){setError(e.message);}}}>REGISTRA SCELTA</Button></>}{error&&<p className="text-xs text-amber-200">{error}</p>}</div>;
}
const newTarget=()=>({name:"",distance:"",hears:true});
export function ZealousPresencePanel({attrs,refs,disabled,onChange}){
 const [open,setOpen]=React.useState(false),[targets,setTargets]=React.useState([newTarget()]);let error="";
 const info=zealousPresenceInfo(attrs,refs);if(!info)return null;
 let stored=[];try{stored=zealousPresenceTargets(attrs);}catch{}
 const set=(i,k,v)=>{setTargets(old=>old.map((r,j)=>i===j?{...r,[k]:v}:r));};
 let preview=null;try{if(open)preview=activateZealousPresence(attrs,targets,refs);}catch(e){if(targets.some(t=>t.name||t.distance!==""))error||=e.message;}
 // The resource is on this character; other sheets are not silently edited.
 return <section data-testid="zealous-presence-panel" className="space-y-2 border border-gold-deep/40 p-3"><h4 className="font-heading text-gold">Presenza Zelante · {info.available}/1</h4><p className="text-xs">Azione bonus · riposo lungo. Fino a 10 altre creature che ti sentono entro 18 m hanno vantaggio agli attacchi e ai tiri salvezza fino all’inizio del tuo prossimo turno.</p>
 {stored.length>0&&<p className="text-sm text-gold" role="status">Attiva su: {stored.map(r=>r.name).join(" · ")}. Comunica loro il vantaggio al tavolo.</p>}
 {!open?<Button type="button" disabled={disabled||!info.available||Boolean(info.block)} className="w-full" onClick={()=>{setTargets([newTarget()]);setOpen(true);}}>USA PRESENZA ZELANTE</Button>:<><p className="text-xs">Inserisci solo altre creature che possono realmente sentirti.</p>{targets.map((r,i)=><div key={i} className="grid grid-cols-[2fr_1fr_auto] items-end gap-1"><label className="text-xs">Creatura {i+1}<input className={field} maxLength={100} value={r.name} onChange={e=>set(i,"name",e.target.value)}/></label><label className="text-xs">Distanza (m)<input className={field} type="number" min="0" max="18" step="0.5" value={r.distance} onChange={e=>set(i,"distance",e.target.value)}/></label><Button type="button" variant="outline" disabled={disabled||targets.length===1} onClick={()=>setTargets(old=>old.filter((_,j)=>j!==i))}>−</Button></div>)}<Button type="button" variant="outline" disabled={disabled||targets.length>=10} onClick={()=>setTargets(old=>[...old,newTarget()])}>+ Creatura</Button><Button type="button" className="w-full" disabled={disabled||!preview} onClick={()=>{if(preview){onChange(preview);setOpen(false);}}}>REGISTRA PRESENZA ZELANTE</Button><Button type="button" variant="outline" className="w-full" onClick={()=>{setOpen(false);}}>ANNULLA</Button></>}
 {info.block&&<p className="text-xs text-amber-200">{info.block}</p>}{error&&<p className="text-xs text-amber-200">{error}</p>}</section>;
}
