import React from "react";
import {portentInfo} from "@/lib/portent";
const field="w-full min-h-11 border border-border bg-input p-2 text-base";
export default function PortentPicker({attrs,refs,value,onChange,disabled,alreadyRolled=false,turnContext=""}){
 let info=null;try{info=portentInfo(attrs,refs);}catch{}
 if(!info||!info.available.length||info.blocked||alreadyRolled&&!value)return null;
 return <div className="space-y-2 border border-gold-deep/40 p-2 text-sm"><label className="block text-gold">Portento · prima del tiro<select className={field} disabled={disabled||alreadyRolled} value={value?.index??""} onChange={e=>onChange(e.target.value===""?null:{index:e.target.value,outside:turnContext==="outside"?true:turnContext==="own"?false:Boolean(value?.outside),turnOwner:turnContext==="own"?"":value?.turnOwner??""})}><option value="">Tira normalmente</option>{info.available.map(d=><option key={d.index} value={d.index}>Dado {d.index+1} · {d.value}</option>)}</select></label>
 {value&&<>{!turnContext&&<label className="block">Turno effettivo<select className={field} value={value.outside?"other":"self"} onChange={e=>onChange({...value,outside:e.target.value==="other",turnOwner:""})}><option value="self">Il mio turno</option><option value="other">Turno di un’altra creatura</option></select></label>}{(value.outside||turnContext==="outside")&&<label className="block">Creatura di turno<input className={field} maxLength={100} value={value.turnOwner??""} onChange={e=>onChange({...value,turnOwner:e.target.value})}/></label>}<p className="text-xs">Il risultato sostituisce il tiro prima di effettuare altri d20, anche con vantaggio o svantaggio. Una volta per turno.</p></>}
 </div>;
}
