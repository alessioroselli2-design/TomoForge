import {subclassEligibilityError,subclassOptionLabel} from "@/lib/subclassEligibility";
import {canonicalClassName} from "@/lib/classPlayCatalog";
import React from "react";
import {Button} from "@/components/ui/button";
import {Plus,Trash2} from "lucide-react";
import {normalizeRuleName as norm} from "@/lib/transformationState";
import {CLASS_NAMES,multiclassComposition,subclassUnlock} from "@/lib/classFeatures";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
export default function MulticlassSplit({rows,catalog,attributes,onChange,onRemove,disabled=false,errors=[]}){
 if(!Array.isArray(rows)||rows.length<2)return null;
 const total=rows.reduce((n,r)=>n+Number(r.livello),0),unused=CLASS_NAMES.filter(c=>!rows.some(r=>r.classe===c));
 const update=next=>onChange(multiclassComposition(next));
 const updateRow=(i,key,value)=>{
  const next=rows.map((r,j)=>i===j?{...r,[key]:value}:r);
  if(key==="classe"||Number(next[i].livello)<subclassUnlock(next[i].classe))next[i].sottoclasse="";
  update(next);
 };
 return <div data-testid="multiclass-split" className="space-y-2 border border-gold-deep/50 p-3 bg-card">
  <div className="flex items-center justify-between gap-2"><strong className="font-heading text-gold">Multiclasse · Livello {total}/20</strong><Button type="button" size="sm" variant="outline" disabled={disabled} onClick={onRemove}>CLASSE SINGOLA</Button></div>
  {rows.map((r,i)=>{
   const available=Array.from(new Map((catalog?.subclasses||[]).filter(s=>canonicalClassName(s.parent)===canonicalClassName(r.classe)&&(!attributes||!subclassEligibilityError(attributes,r.classe,s.name))).map(s=>[norm(s.name),s])).values());
   const selected=r.sottoclasse||"";
   return <div className="grid grid-cols-2 gap-2 border-b border-gold-deep/30 pb-2" key={i}>
    <label className="text-sm text-gold">{i===0?"Classe iniziale":"Classe "+(i+1)}<select aria-label={i===0?"Classe iniziale":"Classe "+(i+1)} data-testid={i===0?"multi-primary":"multi-class-"+i} className={field} disabled={disabled} value={r.classe} onChange={event=>updateRow(i,"classe",event.target.value)}>{CLASS_NAMES.filter(c=>c===r.classe||unused.includes(c)).map(c=><option key={c}>{c}</option>)}</select></label>
    <label className="text-sm text-gold">Livello {r.classe}<select data-testid={"multi-level-"+i} className={field} disabled={disabled} value={r.livello} onChange={event=>updateRow(i,"livello",Number(event.target.value))}>{Array.from({length:20-total+Number(r.livello)},(_,n)=><option key={n+1}>{n+1}</option>)}</select></label>
    {Number(r.livello)>=subclassUnlock(r.classe)&&<label className="col-span-2 text-sm text-gold">Sottoclasse {r.classe}<select data-testid={"multi-sub-"+i} className={field} disabled={disabled} value={selected} onChange={event=>updateRow(i,"sottoclasse",event.target.value)}><option value="">Classe base</option>{selected&&!available.some(s=>s.name===selected)&&<option>{selected}</option>}{available.map(s=><option key={s.id||s.name} value={s.name}>{subclassOptionLabel(s)}</option>)}</select></label>}
    {i>0&&<Button type="button" variant="ghost" size="sm" className="col-span-2 justify-end text-muted-foreground" disabled={disabled} onClick={()=>update([r,...rows.filter((_,j)=>j!==i)])}>IMPOSTA COME CLASSE INIZIALE</Button>}
    {i>0&&rows.length>2&&<Button type="button" variant="ghost" size="sm" className="col-span-2 justify-end text-muted-foreground" disabled={disabled} aria-label={"Rimuovi "+r.classe} data-testid={"multi-remove-"+i} onClick={()=>update(rows.filter((_,j)=>j!==i))}><Trash2 className="w-4 h-4 mr-1"/> RIMUOVI</Button>}
   </div>;
  })}
  <Button type="button" variant="outline" data-testid="multi-add-class" className="w-full" disabled={disabled||total>=20||!unused.length} onClick={()=>update([...rows,{classe:unused[0],livello:1,sottoclasse:""}])}><Plus className="w-4 h-4 mr-1"/> AGGIUNGI CLASSE</Button>
  {errors.length>0&&<div role="alert" className="text-xs text-amber-200">Requisiti mancanti: {errors.join("; ")}.</div>}
 </div>;
}
