import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {visualIllusionEvent,dismissVisualMask} from "@/lib/visualIllusionRules";
const field="w-full min-h-11 bg-input border p-2 text-base";
export function VisualIllusionInputs({kind,value={},onChange,disabled}){
 const set=(k,v)=>onChange({...value,[k]:v});
 const input=(key,label,type="text")=><label className="block">{label}<input className={field} type={type} disabled={disabled} value={value[key]??""} onChange={e=>set(key,e.target.value)}/></label>;
 const check=(key,label)=><label className="block"><input type="checkbox" disabled={disabled} checked={value[key]===true} onChange={e=>set(key,e.target.checked)}/> {label}</label>;
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="visual-illusion-inputs"><h4 className="text-gold">{kind==="mask"?"Camuffare Se Stesso":"Immagine Silenziosa"}</h4>
 {input("description",kind==="mask"?"Aspetto illusorio":"Immagine visuale effettiva")}
 {kind==="mask"?<>{input("height","Differenza di altezza (cm, −30/+30)","number")}{check("sameLimbs","Stessa disposizione degli arti")}<p>Solo apparenza, nessuna modifica alle statistiche o alla forma fisica.</p></>:<>{input("place","Posizione dell’immagine")}{input("distance","Distanza iniziale (m)","number")}{input("size","Lato del cubo contenitore (m)","number")}{check("clearPath","Percorso libero verso il punto")}<p>Solo immagine, nessun suono, odore o altro effetto sensoriale.</p></>}
 </section>;
}
const blank={kind:"inspect",name:"",method:"investigation",total:"",observerAction:false,discrepancy:false,place:"",distance:"",naturalMovement:false};
export function VisualIllusionEffect({attrs,row,disabled,onChange}){
 const p=row.visual_illusion,[f,setF]=React.useState(blank);if(!p)return null;
 const set=(k,v)=>setF(s=>({...s,[k]:v})),input=(k,label,type="text")=><label className="block">{label}<input disabled={disabled} className={field} type={type} value={f[k]} onChange={e=>set(k,e.target.value)}/></label>,check=(k,label)=><label className="block"><input disabled={disabled} type="checkbox" checked={f[k]} onChange={e=>set(k,e.target.checked)}/> {label}</label>;
 return <section data-testid="visual-illusion-effect" className="space-y-2 border border-gold-deep/40 p-2 text-sm"><p className="text-gold">{p.description} · CD Indagare {p.dc}{p.kind==="visions"?" · "+p.place+" · "+p.size+" m": " · solo aspetto"}</p>
 {p.kind==="visions"&&<label className="block">Evento effettivo<select className={field} value={f.kind} onChange={e=>setF({...blank,kind:e.target.value})}><option value="inspect">Esame o interazione da parte di una creatura</option><option value="move">Muovi immagine · azione</option></select></label>}
 {f.kind==="move"?<>{input("place","Nuova posizione dell’immagine")}{input("distance","Distanza dall’incantatore (m)","number")}{check("naturalMovement","Movimento coerente con l’immagine")}</>:<>{input("name","Creatura che esamina l’illusione")}<label className="block">Metodo effettivo<select className={field} value={f.method} onChange={e=>set("method",e.target.value)}><option value="investigation">Intelligenza (Indagare)</option><option value="touch">Interazione fisica</option></select></label>{f.method==="touch"?check("discrepancy","Il contatto rivela la discrepanza"): <>{input("total","Totale effettivo di Indagare","number")}{check("observerAction","La creatura ha impiegato la propria azione")}</>}</>}
 <Button type="button" className="w-full" disabled={disabled} onClick={()=>{try{onChange(visualIllusionEvent(attrs,row.id,f));setF({...blank,kind:f.kind});}catch(e){toast.error(e.message);}}}>REGISTRA EVENTO ILLUSIONE</Button>
 {p.kind==="mask"&&<Button type="button" variant="outline" disabled={disabled||Boolean(attrs.turno_gioco?.action)} onClick={()=>{try{onChange(dismissVisualMask(attrs,row.id));}catch(e){toast.error(e.message);}}}>TERMINA CAMUFFAMENTO (AZIONE)</Button>}{p.last&&<p data-testid="visual-illusion-result">{p.last.name}: {p.last.revealed?"riconosce l’illusione":"non riconosce l’illusione"}</p>}{p.revealed.length>0&&<p>Illusione riconosciuta da: {p.revealed.map(r=>r.name).join(", ")}.</p>}
 </section>;
}
