import React from "react";
import {Button} from "@/components/ui/button";
import {normalizeRuleName as norm} from "@/lib/transformationState";
import {rogueFighterComposition} from "@/lib/classFeatures";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
const castingSub=["cavaliere mistico","eldritch knight","mistificatore arcano","arcane trickster"];
export default function MulticlassSplit({rows,catalog,onChange,onRemove,disabled=false}){
 if(!Array.isArray(rows)||rows.length!==2)return null;
 const update=(next)=>onChange(rogueFighterComposition(next[0].classe,Number(next[0].livello),Number(next[1].livello),next[0].sottoclasse,next[1].sottoclasse));
 const updateRow=(i,key,value)=>{
  const next=rows.map((r,j)=>i===j?{...r,[key]:value}:r);
  if(key==="livello"&&Number(value)<3)next[i].sottoclasse="";
  update(next);
 };
 return <div data-testid="multiclass-split" className="space-y-2 border border-gold-deep/50 p-3 bg-card">
  <div className="flex items-center justify-between gap-2"><strong className="font-heading text-gold">Multiclasse · Livello {Number(rows[0].livello)+Number(rows[1].livello)}</strong><Button type="button" size="sm" variant="outline" disabled={disabled} onClick={onRemove}>CLASSE SINGOLA</Button></div>
  <p className="text-xs text-muted-foreground">Ladro / Guerriero · Regole 2014 · Privilegi base verificati</p>
  {rows.map((r,i)=>{
   const available=(catalog?.subclasses||[]).filter(s=>norm(s.parent)===norm(r.classe)&&!castingSub.includes(norm(s.name))&&s.progression?.some(p=>p.level<=Number(r.livello)));
   const selected=r.sottoclasse||"";
   return <div className="grid grid-cols-2 gap-2" key={i}>
    <label className="text-sm text-gold">{i===0?"Classe iniziale":"Seconda classe"}{i===0?<select data-testid="multi-primary" className={field} disabled={disabled} value={r.classe} onChange={()=>update([rows[1],rows[0]])}><option>Ladro</option><option>Guerriero</option></select>:<span className="block p-2 border border-gold-deep/40">{r.classe}</span>}</label>
    <label className="text-sm text-gold">Livello {r.classe}<select data-testid={"multi-level-"+i} className={field} disabled={disabled} value={r.livello} onChange={event=>updateRow(i,"livello",Number(event.target.value))}>{Array.from({length:20-Number(rows[1-i].livello)},(_,n)=><option key={n+1}>{n+1}</option>)}</select></label>
    {Number(r.livello)>=3&&<label className="col-span-2 text-sm text-gold">Sottoclasse {r.classe}<select data-testid={"multi-sub-"+i} className={field} disabled={disabled} value={selected} onChange={event=>updateRow(i,"sottoclasse",event.target.value)}><option value="">Classe base</option>{selected&&!available.some(s=>s.name===selected)&&<option>{selected}</option>}{available.map(s=><option key={s.id}>{s.name}</option>)}</select></label>}
   </div>;
  })}
 </div>;
}
