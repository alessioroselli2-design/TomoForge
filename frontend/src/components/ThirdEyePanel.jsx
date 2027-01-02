import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {thirdEyeInfo,openThirdEye,thirdEyePerception} from "@/lib/divinationRules";
import {thirdEyeModes} from "@/lib/divinationState";
const field="w-full min-h-11 border border-border bg-input p-2 text-base";
export default function ThirdEyePanel({attrs,refs,disabled,onChange}){
 const [mode,setMode]=React.useState(""),[distance,setDistance]=React.useState("");
 let info=null,error="";try{info=thirdEyeInfo(attrs,refs);}catch(e){error=e.message;}
 if(!info&&!error)return null;
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="third-eye-panel">
 <h4 className="font-heading text-gold">Terzo Occhio</h4>
 {info&&<>{info.active&&<div className="space-y-2"><p className="text-gold">{info.active.label} · {info.active.description}</p><p className="text-xs">Attiva fino al riposo breve/lungo o all’incapacitazione.</p>
 {info.active.range!==null&&<><label className="block">Distanza effettiva da verificare (metri)<input type="number" step="0.5" min="0" className={field} value={distance} onChange={e=>setDistance(e.target.value)}/></label>
 {distance.trim()!==""&&Number(distance)>=0&&<p className="text-xs">{thirdEyePerception(attrs,{mode:info.state.mode,distance},refs)?"Entro la portata della facoltà attiva.":"Oltre la portata della facoltà."} Il Master determina gli ostacoli e le condizioni reali.</p>}</>}</div>}
 {info.block?<p className="text-xs">{info.block}</p>:<><label className="block">Facoltà percettiva<select className={field} value={mode} onChange={e=>{setMode(e.target.value);setDistance("");}}><option value="">Scegli</option>{Object.entries(thirdEyeModes).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select></label>{mode&&<p className="text-xs">{thirdEyeModes[mode].description}</p>}
 <Button type="button" className="w-full" disabled={disabled||!mode} onClick={()=>{try{onChange(openThirdEye(attrs,mode,refs));setMode("");}catch(e){toast.error(e.message);}}}>APRI TERZO OCCHIO · AZIONE</Button></>}
 </>}{error&&<p role="alert">{error}</p>}</section>;
}
