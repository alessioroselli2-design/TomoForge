import React,{useState} from "react";
import {Button} from "@/components/ui/button";
import {gameClassContexts} from "@/lib/classFeatures";
import {strokeLuckFeature,strokeLuckTableLast,recordStrokeLuckTableAttack} from "@/lib/strokeLuck";
const field="w-full min-h-11 bg-input border border-gold-deep/40 p-2 text-base";
const empty={target:"",attack:"",notRecorded:false,withinRange:false,outcome:"miss"};
export default function StrokeLuckPanel({attrs,refs,disabled,apply}){
 const [f,setForm]=useState(empty);if(!gameClassContexts(attrs,refs).some(c=>c.id==="rogue"&&c.edition==="2014"&&c.level===20))return null;
 const available=Boolean(strokeLuckFeature(attrs,refs)),set=(k,v)=>setForm(old=>({...old,[k]:v}));let p,last,error="";try{last=strokeLuckTableLast(attrs);}catch(e){error=e.message;}
 try{p=recordStrokeLuckTableAttack(attrs,f,refs);}catch{}
 return <details data-testid="stroke-luck-table" className="space-y-2 border border-gold-deep/40 p-3"><summary className="font-heading text-gold cursor-pointer">Colpo di Fortuna · attacco al tavolo</summary>
  <p className="text-xs">Usa il privilegio direttamente in Attacchi, Grimorio o Prove quando il tiro è registrabile lì. Qui puoi registrare un singolo attacco effettivo non gestito da quei pannelli (ad esempio un raggio di un incantesimo multiplo).</p>
  {available&&<><label className="block">Attacco effettivo<input className={field} maxLength={100} value={f.attack} onChange={e=>set("attack",e.target.value)}/></label><label className="block">Bersaglio effettivo<input className={field} maxLength={100} value={f.target} onChange={e=>set("target",e.target.value)}/></label><label className="block"><input type="checkbox" checked={f.notRecorded} onChange={e=>set("notRecorded",e.target.checked)}/> Attacco mancato effettuato al tavolo, non già registrato qui</label><label className="block"><input type="checkbox" checked={f.withinRange} onChange={e=>set("withinRange",e.target.checked)}/> Bersaglio entro portata</label><Button type="button" className="w-full" disabled={disabled||!p||Boolean(error)} onClick={()=>{if(apply(a=>recordStrokeLuckTableAttack(a,f,refs)))setForm(empty);}}>TRASFORMA IN COLPO</Button></>}
  {!available&&<p className="text-sm text-muted-foreground">Utilizzo non disponibile.</p>}{last&&<p data-testid="stroke-luck-table-last" className="text-sm text-gold">{last.attack} contro {last.target}: mancato trasformato in colpo. Danni da risolvere al tavolo.</p>}{error&&<p role="alert" className="text-amber-200">{error}</p>}
 </details>;
}
