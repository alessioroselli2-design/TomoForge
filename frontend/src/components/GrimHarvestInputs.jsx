import React from "react";
const field="w-full min-h-11 bg-input border border-border p-2 text-base";
export default function GrimHarvestInputs({plan,value,onChange,disabled,outside=false,lockedTarget=""}){
 if(!plan)return null;
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm"><strong className="text-gold">Raccolto Macabro</strong><label className="block"><input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={e=>onChange(e.target.checked?{target:lockedTarget,type:"",turnOwner:""}:null)}/> Una creatura è stata effettivamente uccisa da questo incantesimo</label>
 {value&&<><label className="block">Creatura uccisa<input className={field} maxLength={100} disabled={disabled||Boolean(lockedTarget)} value={lockedTarget||value.target} onChange={e=>onChange({...value,target:e.target.value})}/></label>
 <label className="block">Tipo reale della creatura<select className={field} value={value.type} onChange={e=>onChange({...value,type:e.target.value})}><option value="">Scegli</option><option value="other">Diversa da costrutto o non morto</option><option value="construct">Costrutto</option><option value="undead">Non morto</option></select></label>
 {outside&&!lockedTarget&&<label className="block">Creatura di turno<input className={field} value={value.turnOwner??""} maxLength={100} onChange={e=>onChange({...value,turnOwner:e.target.value})}/></label>}
 <p className="text-xs">{value.type==="construct"||value.type==="undead"?"Questo tipo non concede recupero.":"Fino a "+plan.amount+" PF recuperati, una sola volta nel turno, senza superare i PF massimi."} L’esito deve essere stato confermato al tavolo.</p></>}
 </section>;
}
