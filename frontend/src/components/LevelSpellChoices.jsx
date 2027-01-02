import React,{useMemo,useState} from "react";
import {Button} from "@/components/ui/button";
import {levelSpellChoiceOptions,levelSpellChoiceLabel} from "@/lib/levelSpellChoices";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
export default function LevelSpellChoices({attrs,after,catalog,className,nextLevel,refs,value={},onChange,disabled}){
 const [draft,setDraft]=useState({});
 const {groups,error}=useMemo(()=>{
  try{return {groups:levelSpellChoiceOptions(attrs,after,catalog,className,nextLevel,value,refs),error:""};}catch(e){return {groups:[],error:e.message};}
 },[attrs,after,catalog,className,nextLevel,value,refs]);
 if(!groups.length&&!error)return null;
 const update=(key,ids)=>{
  const next={...value};if(ids.length)next[key]=ids;else delete next[key];onChange(next);
 };
 return <details data-testid="level-spell-choices" className="space-y-3 border border-gold-deep/40 p-3"><summary className="font-heading text-gold cursor-pointer">Nuove scelte di magia di {className}</summary>
  <p className="text-sm">Scegli solo quelle concesse dal nuovo livello di questa classe. Puoi completarle anche nel grimorio, senza modificare gli incantesimi delle altre classi.</p>
  {error&&<div role="alert" className="text-amber-200 text-sm">{error}<Button type="button" variant="outline" disabled={disabled} onClick={()=>onChange({})}>AZZERA NUOVE SCELTE</Button></div>}
  {groups.map(g=>{
   const ids=g.chosen.map(c=>c.id),choice=g.options.some(c=>c.id===draft[g.key])?draft[g.key]:"";
   return <div key={g.key} className="space-y-2 border-t border-border pt-2" data-testid={"level-spell-grant-"+g.key}>
    <p className="text-gold text-sm">{g.label} · {ids.length}/{g.max}</p>
    {g.chosen.map(c=><div key={c.id} className="flex gap-2 items-center justify-between text-sm"><span>{levelSpellChoiceLabel(c)}</span><Button type="button" variant="outline" disabled={disabled} aria-label={"Rimuovi "+c.name} onClick={()=>update(g.key,ids.filter(id=>id!==c.id))}>RIMUOVI</Button></div>)}
    {ids.length<g.max&&g.options.length>0&&<><label className="block text-sm">{g.label}<select aria-label={g.label} className={field} disabled={disabled} value={choice} onChange={e=>setDraft(d=>({...d,[g.key]:e.target.value}))}><option value="">Scegli incantesimo</option>{g.options.map(c=><option key={c.id} value={c.id}>{levelSpellChoiceLabel(c)}</option>)}</select></label><Button type="button" variant="outline" className="w-full" disabled={disabled||!choice} onClick={()=>{update(g.key,[...ids,choice]);setDraft(d=>({...d,[g.key]:""}));}}>AGGIUNGI SCELTA</Button></>}
    {ids.length<g.max&&!g.options.length&&<p className="text-xs text-muted-foreground">Nessun’altra opzione verificata disponibile; controlla il grimorio se contiene scelte storiche.</p>}
   </div>;
  })}
 </details>;
}
