import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {hexblade,hexWeaponOptions,chooseHexWeapon,curseInfo,startHexCurse,hexCurseDeath} from "@/lib/hexblade";
const field="w-full bg-input border p-2 min-h-11";
export default function HexbladePanel({attrs,refs,dynamic,catalog,disabled,onChange}){
 const [weapon,setWeapon]=React.useState(""),[name,setName]=React.useState(""),[distance,setDistance]=React.useState(""),[visible,setVisible]=React.useState(false),[transfer,setTransfer]=React.useState(false);
 const c=hexblade(attrs,refs);if(!c)return null;
 let info;try{info=curseInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 const options=hexWeaponOptions(attrs,catalog,refs),selected=attrs.arma_sortilegio_gioco;
 const apply=fn=>{try{onChange(fn());setName("");setDistance("");setVisible(false);setTransfer(false);}catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="hexblade-panel">
  <h3 className="font-heading text-gold">Lama del Sortilegio</h3><p>Competenza in armature medie, scudi e armi da guerra.</p>
  {selected?<p>Combattente del Sortilegio: {selected.name} · puoi usare Carisma fino al prossimo riposo lungo.</p>:<><label className="block">Arma toccata al termine del riposo lungo<select className={field} value={weapon} onChange={e=>setWeapon(e.target.value)}><option value="">Scegli dall’inventario</option>{options.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label><Button type="button" disabled={disabled||!weapon} onClick={()=>apply(()=>chooseHexWeapon(attrs,weapon,catalog,refs))}>REGISTRA ARMA</Button></>}
  <p className="text-gold">Maledizione · {info.pool.available}/{info.pool.total} per riposo breve o lungo</p>
  {info.active?<><p>Bersaglio: {info.active.target} · {info.active.rounds} round. Bonus competenza ai danni e critico 19–20 contro questa creatura.</p>
   {c.level>=14&&<label className="block"><input type="checkbox" checked={transfer} onChange={e=>setTransfer(e.target.checked)}/> Alla morte trasferisci a un’altra creatura (senza cura dalla prima)</label>}
   {transfer&&<><label className="block">Nuova creatura<input className={field} maxLength="100" value={name} onChange={e=>setName(e.target.value)}/></label><label className="block">Distanza (m)<input className={field} type="number" min="0" max="9" value={distance} onChange={e=>setDistance(e.target.value)}/></label><label><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)}/> Visibile</label></>}
   <Button type="button" disabled={disabled||transfer&&(!name.trim()||!visible||distance==="")} onClick={()=>apply(()=>hexCurseDeath(attrs,{target:info.active.target,...(transfer?{transferName:name,distance,visible}:{})},refs,dynamic))}>REGISTRA MORTE DEL BERSAGLIO</Button>
  </>:<><label className="block">Creatura bersaglio<input className={field} maxLength="100" value={name} onChange={e=>setName(e.target.value)}/></label><label className="block">Distanza (m)<input className={field} type="number" min="0" max="9" value={distance} onChange={e=>setDistance(e.target.value)}/></label><label><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)}/> Creatura visibile</label>{info.block&&<p className="text-xs">{info.block}</p>}<Button type="button" disabled={disabled||Boolean(info.block)||!name.trim()||!visible||distance===""} onClick={()=>apply(()=>startHexCurse(attrs,{name,distance,visible},refs))}>MALEDICI</Button></>}
 </section>;
}
