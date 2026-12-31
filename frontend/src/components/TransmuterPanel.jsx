import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {transmuter,transmuterState,stoneBenefits,minorAlchemy,createTransmuterStone,passTransmuterStone} from "@/lib/transmuterRules";
const field="w-full min-h-11 bg-input border border-border p-2 text-sm";
const materials=["legno","pietra","ferro","rame","argento"];
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
const blank={name:"",from:"",to:"",volume:"",wholly:false,nonmagical:false};
const stoneBlank={holder:"self",name:"",benefit:"",unencumbered:false};
export function StoneCastInputs({value,onChange,disabled}){
 const benefit=value?.benefit??"";
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="stone-cast-inputs"><h4 className="font-heading text-gold">Pietra del Trasmutatore</h4>
 <label>Beneficio dopo questo lancio verificato<select className={field} disabled={disabled} value={benefit} onChange={e=>onChange(e.target.value?{benefit:e.target.value,unencumbered:false}:null)}><option value="">Mantieni il beneficio attuale</option>{Object.entries(stoneBenefits).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>{benefit==="speed"&&<label className="flex items-center gap-2"><input type="checkbox" checked={value.unencumbered} onChange={e=>onChange({...value,unencumbered:e.target.checked})}/> Attualmente non ingombrato</label>}<p className="text-xs">Il cambio avviene soltanto con il lancio effettivo, se possiedi la pietra.</p></section>;
}
function HolderInputs({value,onChange,benefit=true,disabled}){
 return <><label>Portatore effettivo<select className={field} disabled={disabled} value={value.holder} onChange={e=>onChange({holder:e.target.value,name:"",unencumbered:false})}><option value="self">Il mio personaggio</option><option value="other">Altra creatura</option><option value="unheld">Riposta o non portata</option></select></label>
 {value.holder==="other"&&<label>Nome della creatura<input className={field} maxLength={100} value={value.name} onChange={e=>onChange({name:e.target.value})}/></label>}
 {benefit&&<label>Beneficio<select className={field} disabled={disabled} value={value.benefit} onChange={e=>onChange({benefit:e.target.value,unencumbered:false})}><option value="">Scegli</option>{Object.entries(stoneBenefits).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>}
 {value.benefit==="speed"&&value.holder==="self"&&<label className="flex items-center gap-2"><input type="checkbox" checked={value.unencumbered} onChange={e=>onChange({unencumbered:e.target.checked})}/> Attualmente non ingombrato</label>}</>;
}
export default function TransmuterPanel({attrs,refs,disabled,onChange}){
 const c=transmuter(attrs,refs),[alchemy,setAlchemy]=React.useState(blank),[creation,setCreation]=React.useState(stoneBlank),[transfer,setTransfer]=React.useState(null);
 if(!c)return null;
 let state=null,error="";try{state=transmuterState(attrs);}catch(e){error=e.message;}
 if(error)return <p role="alert">{error}</p>;
 const change=p=>setAlchemy(v=>({...v,...p})),create=p=>setCreation(v=>({...v,...p}));
 const run=(fn,reset=()=>{})=>{try{onChange(fn());reset();}catch(e){toast.error(e.message);}};
 const active=attrs.effetti_attivi?.find?.(r=>r.alchemy_verified),volume=Number(alchemy.volume);
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="transmuter-panel"><h4 className="font-heading text-gold">Scuola di Trasmutazione</h4>
 <details className="space-y-2"><summary className="text-gold cursor-pointer">Alchimia Minore</summary>{active&&<p className="text-gold">{active.alchemy_verified.name}: {active.alchemy_verified.from} → {active.alchemy_verified.to}. {active.alchemy_verified.segments.reduce((n,r)=>n+r.volume,0)} cubi ancora trasformati.</p>}
 <label>Oggetto effettivo<input className={field} maxLength={100} value={alchemy.name} onChange={e=>change({name:e.target.value})}/></label>
 <div className="grid grid-cols-2 gap-2"><label>Materiale originale<select className={field} value={alchemy.from} onChange={e=>change({from:e.target.value})}><option value="">Scegli</option>{materials.map(m=><option key={m}>{m}</option>)}</select></label><label>Nuovo materiale<select className={field} value={alchemy.to} onChange={e=>change({to:e.target.value})}><option value="">Scegli</option>{materials.map(m=><option key={m}>{m}</option>)}</select></label></div>
 <label>Volume effettivo (in cubi da 30 cm di lato)<input className={field} type="number" step="0.1" min="0.1" max="9999" value={alchemy.volume} onChange={e=>change({volume:e.target.value})}/></label>
 <label className="flex items-center gap-2"><input type="checkbox" checked={alchemy.wholly} onChange={e=>change({wholly:e.target.checked})}/> Interamente composto dal materiale scelto (pietra non preziosa)</label><label className="flex items-center gap-2"><input type="checkbox" checked={alchemy.nonmagical} onChange={e=>change({nonmagical:e.target.checked})}/> Oggetto non magico</label>{volume>0&&<p>Tempo necessario: {Math.ceil(volume)*10} minuti. La trasformazione di ogni porzione dura un'ora o fino alla perdita di concentrazione.</p>}
 <Button type="button" className="w-full" disabled={disabled||!alchemy.name.trim()||!alchemy.from||!alchemy.to||alchemy.from===alchemy.to||!volume||volume>9999||!alchemy.wholly||!alchemy.nonmagical} onClick={()=>run(()=>minorAlchemy(attrs,{...alchemy,id:id(),completed:true},refs),()=>setAlchemy(blank))}>REGISTRA TRASFORMAZIONE COMPLETATA</Button>
 </details>
 {c.level>=6&&<details className="space-y-2" open={state.stone?true:undefined}><summary className="text-gold cursor-pointer">Pietra del Trasmutatore</summary>
 {state.stone&&<div className="space-y-2 border border-border p-2"><strong>{stoneBenefits[state.stone.benefit]}</strong><p>Portatore: {state.stone.holder==="self"?"tu":state.stone.holder==="other"?state.stone.name:"non portata"}. {state.stone.benefit==="speed"&&state.stone.holder==="self"?(state.stone.unencumbered?"Bonus attivo.":"Bonus inattivo: ingombro."):""}</p><Button type="button" variant="outline" disabled={disabled} onClick={()=>setTransfer({...state.stone,name:state.stone.name??""})}>REGISTRA CAMBIO PORTATORE / INGOMBRO</Button>{transfer&&<><HolderInputs value={transfer} onChange={p=>setTransfer(v=>({...v,...p}))} benefit={false} disabled={disabled}/><Button type="button" className="w-full" disabled={disabled||transfer.holder==="other"&&!transfer.name.trim()} onClick={()=>run(()=>passTransmuterStone(attrs,transfer,refs),()=>setTransfer(null))}>AGGIORNA PORTATORE</Button></>}</div>}
 {state.destroyed?<p>La pietra è stata consumata; serve un riposo lungo prima di crearne un'altra.</p>:<><p>Creare una pietra richiede 8 ore effettive e annulla quella precedente.</p><HolderInputs value={creation} onChange={create} disabled={disabled}/><Button type="button" className="w-full" disabled={disabled||!creation.benefit||creation.holder==="other"&&!creation.name.trim()} onClick={()=>run(()=>createTransmuterStone(attrs,{...creation,completed:true},refs),()=>setCreation(stoneBlank))}>REGISTRA CREAZIONE COMPLETATA · 8 ORE</Button></>}
 </details>}</section>;
}
