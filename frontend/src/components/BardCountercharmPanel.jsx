import React from "react";
import {Button} from "@/components/ui/button";
import {countercharmActive,countercharmAllySave} from "@/lib/bardCountercharm";
const field="w-full bg-input border border-border p-2 text-sm";
export default function BardCountercharmPanel({attrs,refs,disabled,apply}){
 const [f,set]=React.useState({target:"",distance:"",friendly:false,heard:false,against:"charm",first:"",second:"",modifier:"",dc:"",externalMode:"normal"});
 const patch=(key,value)=>set(old=>({...old,[key]:value}));
 if(!countercharmActive(attrs,refs))return null;
 const input=(key,label,type="text")=><label className="block text-sm">{label}<input aria-label={label} className={field} type={type} value={f[key]} onChange={e=>patch(key,e.target.value)}/></label>;
 const box=(key,label)=><label className="block text-sm"><input type="checkbox" checked={f[key]} onChange={e=>patch(key,e.target.checked)}/> {label}</label>;
 let result=null;try{result=countercharmAllySave(attrs,f,refs);}catch{}
 const last=attrs.controfascino_gioco?.last;
 return <details data-testid="bard-countercharm-ally" className="space-y-2 border-t border-gold-deep/30 pt-2"><summary className="cursor-pointer text-gold">TS di una creatura amica</summary>
 {last&&<p className="text-sm text-gold">{last.target} · {last.total} contro CD {last.dc} · {last.success?"Riuscito":"Fallito"}</p>}
 {input("target","Nome della creatura amica")}{input("distance","Distanza effettiva (m)","number")}{box("friendly","Creatura amica")}{box("heard","Sente l’esibizione")}
 <label className="block text-sm">TS contro<select className={field} value={f.against} onChange={e=>patch("against",e.target.value)}><option value="charm">Fascino</option><option value="fear">Paura</option></select></label>
 <label className="block text-sm">Altre circostanze<select className={field} value={f.externalMode} onChange={e=>patch("externalMode",e.target.value)}><option value="normal">Nessuna</option><option value="advantage">Altro vantaggio</option><option value="disadvantage">Svantaggio (annullato)</option></select></label>
 {input("first","Primo d20 effettivo","number")}{f.externalMode!=="disadvantage"&&input("second","Secondo d20 effettivo","number")}{input("modifier","Modificatore al TS della creatura","number")}{input("dc","CD effettiva","number")}
 {result&&<p className="text-sm text-gold">{result.controfascino_gioco.last.total} · {result.controfascino_gioco.last.success?"Riuscito":"Fallito"}</p>}
 <Button type="button" className="w-full" disabled={disabled||!result} onClick={()=>{if(apply(a=>countercharmAllySave(a,f,refs)))set(old=>({...old,first:"",second:"",dc:""}));}}>REGISTRA TS DEL CONTROFASCINO</Button>
 </details>;
}
