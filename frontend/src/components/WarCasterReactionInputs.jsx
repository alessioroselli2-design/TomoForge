import React from "react";
const field="w-full bg-input border p-2 min-h-11";
const defaultValue=plan=>({target:"",reach:String(plan?.reaches?.[0]??1.5),distance:"",hostile:false,visible:false,leavesReach:false,ownMovement:false,noTeleport:false,disengaged:false,targetSeesYou:true,targetIncapacitated:false});
export default function WarCasterReactionInputs({plan,value,onChange,disabled}){
 if(!plan&&!value)return null;
 const patch=(key,v)=>onChange({...value,[key]:v});
 const check=(key,label)=><label className="block"><input type="checkbox" checked={value[key]===true} disabled={disabled} onChange={e=>patch(key,e.target.checked)}/> {label}</label>;
 return <div data-testid="war-caster-reaction" className="space-y-1 border border-gold-deep/40 p-2">
  <label className="block"><input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={e=>onChange(e.target.checked?defaultValue(plan):null)}/> Incantatore da Guerra · sostituisci l’attacco di opportunità con un incantesimo</label>
  {value&&<>{!plan?<p role="alert">Il tempo, il bersaglio o lo slot effettivo non sono verificati per questo lancio.</p>:<>
   <label className="block">Creatura che provoca la reazione<input className={field} maxLength="100" value={value.target} onChange={e=>patch("target",e.target.value)}/></label>
   <label className="block">Portata effettiva (m)<select className={field} value={value.reach} onChange={e=>patch("reach",e.target.value)}>{plan.reaches.map(r=><option key={r} value={r}>{r}</option>)}</select></label>
   <label className="block">Distanza prima dell’uscita (m)<input className={field} type="number" step="0.5" min="0" value={value.distance} onChange={e=>patch("distance",e.target.value)}/></label>
   {check("hostile","È una creatura ostile")}{check("visible","Vedo la creatura")}{check("leavesReach","La creatura sta uscendo dalla mia portata")}{check("ownMovement","Usa il proprio movimento, azione o reazione")}{check("noTeleport","Non si teletrasporta")}{check("disengaged","Ha usato Disimpegno")}
   {plan.ranged&&Number(value.distance)<=1.5&&<>{check("targetSeesYou","La creatura vede il personaggio")}{check("targetIncapacitated","La creatura è incapacitata")}</>}
   <p className="text-sm">Consuma una reazione, non un’azione; il lancio può bersagliare soltanto quella creatura.</p>
  </>}</>}
 </div>;
}
