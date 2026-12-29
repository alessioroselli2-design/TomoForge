import {useState} from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {classState} from "@/lib/classFeatures";
import {infusionLimits,infusionState,infusionOptions,infusionTargets,compatibleTarget,learnInfusion,applyInfusion,infusionBonus,resistanceTypes} from "@/lib/artificerInfusions";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
export default function ArtificerInfusions({attrs,catalog,refs,disabled,onChange}){
 const limits=infusionLimits(attrs,refs),[learn,setLearn]=useState(""),[replace,setReplace]=useState(""),[selected,setSelected]=useState(""),[target,setTarget]=useState(""),[resistance,setResistance]=useState(""),[notice,setNotice]=useState("");
 if(!limits.known)return null;
 let state,targets=[],long=false,error="";
 try{state=infusionState(attrs);targets=infusionTargets(attrs,catalog);long=classState(attrs).long;}catch(e){error=e.message;}
 const options=infusionOptions(attrs,catalog,refs),known=options.filter(r=>state?.known.includes(r.optionKey)),selectedRule=known.find(r=>r.optionKey===selected);
 const available=targets.filter(t=>compatibleTarget(selectedRule,t)&&!state?.active.some(r=>r.target===t.id));
 const run=(fn,reset)=>{try{onChange(fn());reset();setNotice("");}catch(e){toast.error(e.message);}};
 return <div data-testid="artificer-infusions" className="space-y-2 border border-gold-deep/45 p-3 bg-obsidian/50">
  <h4 className="font-heading text-lg text-gold">Infondere oggetti</h4>
  {error?<p role="alert" className="text-sm text-amber-200">{error}</p>:<>
   <div className="flex justify-between gap-2 text-sm"><span>Conosciute <strong data-testid="infusion-known-count" className="text-gold">{state.known.length}/{limits.known}</strong></span><span>Attive <strong data-testid="infusion-active-count" className="text-gold">{state.active.length}/{limits.active}</strong></span></div>
   {!options.length&&<p className="text-xs text-muted-foreground">Infusioni verificate non disponibili nella biblioteca.</p>}
   {state.active.map(r=><div key={r.key} className="border border-border p-2 text-sm"><strong className="text-gold">{r.item}</strong> · {r.name}{infusionBonus(r,attrs,refs)>0&&<p>Bonus del privilegio +{infusionBonus(r,attrs,refs)}</p>}{r.resistance&&<p>Resistenza: {r.resistance}</p>}{r.attune&&<p className="text-muted-foreground">Richiede sintonia</p>}</div>)}
   <details><summary className="text-sm text-gold">Infusioni conosciute</summary><ul className="text-sm my-2">{state.known.map(k=><li key={k}>{known.find(r=>r.optionKey===k)?.name||k}</li>)}</ul>
    <label className="block text-xs text-gold">Impara infusione<select data-testid="infusion-learn" className={field} value={learn} onChange={e=>setLearn(e.target.value)}><option value="">Scegli infusione</option>{options.filter(r=>!state.known.includes(r.optionKey)).map(r=><option key={r.optionKey} value={r.optionKey}>{r.name} · liv. {r.level}</option>)}</select></label>
    {state.known.length>=limits.known&&<label className="block text-xs text-gold">Sostituisci una conosciuta<select className={field} value={replace} onChange={e=>setReplace(e.target.value)}><option value="">Scegli da sostituire</option>{known.map(r=><option key={r.optionKey} value={r.optionKey}>{r.name}</option>)}</select></label>}
    <Button type="button" className="w-full mt-2" data-testid="infusion-learn-button" disabled={disabled||!learn||state.known.length>=limits.known&&(!replace||state.replacedAt>=limits.level)} onClick={()=>run(()=>learnInfusion(attrs,catalog,learn,replace,refs),()=>{setLearn("");setReplace("");})}>IMPARA INFUSIONE</Button>
   </details>
   {known.length>0&&<>
    <label className="block text-xs text-gold">Infusione<select data-testid="infusion-select" className={field} value={selected} onChange={e=>{setSelected(e.target.value);setTarget("");setResistance("");}}><option value="">Scegli tra le conosciute</option>{known.map(r=><option key={r.optionKey} value={r.optionKey}>{r.name}</option>)}</select></label>
    {selectedRule&&<><label className="block text-xs text-gold">Oggetto compatibile nell’inventario<select data-testid="infusion-target" className={field} value={target} onChange={e=>setTarget(e.target.value)}><option value="">Scegli oggetto</option>{available.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>{!available.length&&<p className="text-xs text-muted-foreground">Nessun oggetto non magico compatibile riconosciuto nell’inventario.</p>}{selectedRule.key==="armatura resistente"&&<label className="text-xs text-gold">Tipo di danno<select className={field} value={resistance} onChange={e=>setResistance(e.target.value)}><option value="">Scegli resistenza</option>{resistanceTypes.map(v=><option key={v}>{v}</option>)}</select></label>}</>}
    <Button type="button" data-testid="infusion-apply" className="w-full bg-gold text-obsidian" disabled={disabled||!long||!target||!selected||selectedRule?.key==="armatura resistente"&&!resistance} onClick={()=>run(()=>applyInfusion(attrs,catalog,selected,target,resistance,refs),()=>{setTarget("");setSelected("");setResistance("");})}>INFONDI OGGETTO</Button>
    {!long&&<p className="text-xs text-muted-foreground">Disponibile al termine di un riposo lungo.</p>}
    {state.active.length>=limits.active&&<p className="text-xs text-muted-foreground">Se superi il limite, termina automaticamente l’infusione attiva più vecchia.</p>}
   </>}
   {notice&&<p role="status">{notice}</p>}
  </>}
 </div>;
}
