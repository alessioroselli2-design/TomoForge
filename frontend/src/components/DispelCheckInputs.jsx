import React from "react";
import {Button} from "@/components/ui/button";
const field="w-full min-h-11 bg-input border border-border px-3 py-2 text-base";
const empty=()=>({name:"",level:"",roll:"",second:"",externalMode:"normal",bonus:""});
export default function DispelCheckInputs({plan,value,onChange,preview,error,disabled}){
 if(!plan)return null;
 const counter=plan.kind==="counter";
 const update=patch=>onChange({...value,...patch});
 const updateRow=(i,patch)=>update({spells:value.spells.map((r,j)=>i===j?{...r,...patch}:r)});
 return <details className="space-y-2 border border-gold-deep/40 p-2 text-sm" open={Boolean(value)||undefined}>
 <summary className="cursor-pointer text-gold">Risolvi {counter?"Controincantesimo":"Dissolvi Magie"}{plan.improved?" · Abiurazione Migliorata":""}</summary>
 <p className="text-xs">Indica i fatti comunicati dal Master. Gli incantesimi di livello pari o inferiore allo slot utilizzato terminano senza prova. Per gli altri la scheda calcola la CD e il risultato{plan.improved?" con il bonus di competenza":""}.</p>
 <label className="block"><input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={e=>onChange(e.target.checked?{target:"",targetType:counter?"creature":"",visibleCasting:false,caster:plan.casters.length===1?plan.casters[0].id:"",spells:[empty()]}:null)}/> Registra gli incantesimi effettivi di cui conosci il livello</label>
 {value&&<div className="space-y-2">
 {plan.casters.length>1&&<label className="block">Classe del lancio<select className={field} disabled={disabled} value={value.caster} onChange={e=>update({caster:e.target.value})}><option value="">Scegli classe</option>{plan.casters.map(c=><option key={c.id} value={c.id}>{c.name} ({c.ability.toUpperCase()})</option>)}</select></label>}
 {!counter&&<label className="block">Tipo di bersaglio<select className={field} value={value.targetType} onChange={e=>update({targetType:e.target.value})}><option value="">Scegli</option><option value="creature">Creatura</option><option value="object">Oggetto</option><option value="effect">Effetto magico</option></select></label>}
 <label className="block">Bersaglio effettivo<input className={field} maxLength={100} disabled={disabled} value={value.target} onChange={e=>update({target:e.target.value})}/></label>
 {counter&&<label className="block"><input type="checkbox" checked={value.visibleCasting} onChange={e=>update({visibleCasting:e.target.checked})}/> Vedi la creatura che sta lanciando l’incantesimo entro la gittata della reazione</label>}
 <p className="text-xs text-gold">Livello effettivo del lancio: {plan.slotLevel}</p>
 {value.spells.map((r,i)=>{
  const level=r.level===""?null:Number(r.level),check=Number.isInteger(level)&&level>plan.slotLevel;
  const result=preview?.entries[i];
  return <div key={i} className="space-y-2 border border-border p-2">
   <label className="block">Incantesimo {i+1}<input className={field} maxLength={100} disabled={disabled} value={r.name} onChange={e=>updateRow(i,{name:e.target.value})}/></label>
   <label className="block">Livello effettivo dell’incantesimo {i+1}<input className={field} type="number" min="0" max="9" value={r.level} onChange={e=>updateRow(i,{level:e.target.value,roll:"",second:""})}/></label>
   {check&&<><p className="text-gold">Prova di caratteristica · CD {10+level}</p>
   <label className="block">d20 effettivo {i+1}<input className={field} type="number" min="1" max="20" value={r.roll} onChange={e=>updateRow(i,{roll:e.target.value})}/></label>
   <label className="block">Circostanze esterne<select className={field} value={r.externalMode} onChange={e=>updateRow(i,{externalMode:e.target.value,second:""})}><option value="normal">Nessun vantaggio/svantaggio esterno</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>
   <label className="block">Secondo d20 se richiesto dalla prova<input className={field} type="number" min="1" max="20" value={r.second} onChange={e=>updateRow(i,{second:e.target.value})}/></label>
   <label className="block">Bonus o malus esterno effettivo<input className={field} type="number" min="-20" max="30" value={r.bonus} onChange={e=>updateRow(i,{bonus:e.target.value})}/></label></>}
   {result&&<p className="text-gold">{result.automatic?"Termina automaticamente":result.total+" / CD "+result.dc+(result.success?" · Termina":" · Non termina")}{result.parts?.map(p=>" · "+p.label+" "+(p.value>=0?"+":"")+p.value).join("")}</p>}
   {!counter&&<Button type="button" variant="outline" size="sm" onClick={()=>update({spells:value.spells.filter((_,j)=>j!==i)})}>RIMUOVI INCANTESIMO</Button>}
  </div>;
 })}
 {!counter&&value.spells.length<12&&<Button type="button" variant="outline" className="w-full" disabled={disabled} onClick={()=>update({spells:[...value.spells,empty()]})}>AGGIUNGI INCANTESIMO SULLO STESSO BERSAGLIO</Button>}
 {!counter&&value.spells.length===0&&<p className="text-xs">Nessun incantesimo effettivo da terminare.</p>}
 {preview&&<p className="text-gold" data-testid="dispel-check-result">Incantesimi terminati: {preview.ended}/{preview.entries.length}</p>}
 {error&&<p className="text-amber-200 text-xs">{error}</p>}
 </div>}
 {!value&&<p className="text-xs text-muted-foreground">Se il livello non è noto, risolvi l’esito al tavolo senza inventare dati.</p>}
 </details>;
}
