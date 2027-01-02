import React from "react";
import {foeSlayerInfo} from "@/lib/rangerFoeSlayer";
const field="w-full bg-input border p-2 min-h-11";
export default function FoeSlayerPicker({attrs,refs,dynamic,value,onChange,disabled,outside,creature=true,outcome,preview,error,spell=false}){
 const info=foeSlayerInfo(attrs,refs,dynamic);
 if(!info||outside||!creature)return null;
 if(!info.canUse&&!value)return <p className="text-xs text-muted-foreground">Sterminatore di Nemici · {info.used?"Già utilizzato in questo turno.":"Non disponibile: scegli i nemici prescelti o contrassegna una creatura."}</p>;
 const change=(k,v)=>onChange({...value,[k]:v});
 const select=(v)=>onChange(v?{mode:v,target:"",type:"",race:"",ac:"",external:""}:null);
 return <details data-testid="foe-slayer" className="space-y-2 border border-gold-deep/30 p-2">
  <summary className="text-gold">Sterminatore di Nemici · {info.bonus>=0?"+":""}{info.bonus??"—"} Saggezza</summary>
  <p className="text-xs">Una volta durante il tuo turno, contro un nemico prescelto, prima di applicare gli effetti del tiro.</p>
  <label className="block">Applica il modificatore<select className={field} disabled={disabled||!info.canUse} value={value?.mode??""} onChange={e=>select(e.target.value)}><option value="">Non usare</option><option value="attack">Al tiro per colpire</option><option value="damage" disabled={outcome==="miss"&&!spell}>Ai danni</option></select></label>
  {value&&<>
    {!spell&&<label className="block">Creatura attaccata<input type="text" maxLength="100" className={field} value={value.target??""} onChange={e=>change("target",e.target.value)}/></label>}
    {info.markedTarget?<p>Nemico contrassegnato: {info.markedTarget}</p>:<label className="block">Tipo o razza della creatura<select className={field} value={JSON.stringify([value.type??"",value.race??""])} onChange={e=>{const [type,race]=JSON.parse(e.target.value);onChange({...value,type,race});}}><option value={JSON.stringify(["",""])}>Seleziona il nemico effettivo</option>{info.choices.map(r=><option key={JSON.stringify([r.type,r.race])} value={JSON.stringify([r.type,r.race])}>{r.label}</option>)}</select></label>}
    {value.mode==="attack"&&!spell&&<><label className="block">CA effettiva del bersaglio<input className={field} type="number" min="1" max="99" value={value.ac??""} onChange={e=>change("ac",e.target.value)}/></label><label className="block">Altri modificatori del tiro (facoltativo)<input className={field} type="number" min="-30" max="30" value={value.external??""} onChange={e=>change("external",e.target.value)}/></label></>}
    {preview&&<p className="text-gold">{preview.mode==="attack"?`Totale ${preview.before} → ${preview.after} · ${({hit:"colpito",miss:"mancato",critical:"critico"})[preview.outcome]}`:`Bonus ai danni: ${preview.bonus>=0?"+":""}${preview.bonus} (non raddoppia con un critico).`}</p>}
    {error&&<p role="alert" className="text-amber-200">{error}</p>}
  </>}
 </details>;
}
