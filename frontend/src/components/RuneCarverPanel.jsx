import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {runeCarverInfo,runeCarverState,runeCarverRuneOptions,runeCarverRunes,runeCarverObjects,configureRuneCarver,changeRuneCarverRune,engraveRuneCarver} from "@/lib/runeCarver";
import {classState} from "@/lib/classFeatures";
const field="w-full bg-input border p-2 min-h-11";
const choices=(catalog,level,known=[])=>{
 const total=Math.floor((2+Math.floor((Number(level)-1)/4))/2);
 return {total,known,options:runeCarverRuneOptions(catalog)};
};
export function RuneCarverPicker({catalog,level,choice={},onChange,disabled,known=[]}){
 const {total,options}=choices(catalog,level,known);
 const current=choice.runeChoices??known;
 return <div data-testid="rune-carver-picker" className="space-y-2"><label className="block text-sm">Caratteristica da incantatore<select className={field} disabled={disabled||Boolean(choice.lockAbility)} value={choice.runeAbility??""} onChange={e=>onChange({runeAbility:e.target.value})}><option value="">Scegli</option>{["int","sag","car"].map(k=><option key={k} value={k}>{k.toUpperCase()}</option>)}</select></label>
 {Array.from({length:Math.max(0,total)},(_,i)=><label className="block text-sm" key={i}>Runa {i+1}<select data-testid={"rune-carver-choice-"+i} className={field} disabled={disabled||Boolean(known[i])} value={current[i]??""} onChange={e=>{const values=Array.from({length:total},(_,j)=>current[j]??"");values[i]=e.target.value;onChange({runeChoices:values});}}><option value="">Scegli</option>{options.map(r=><option key={r.id} value={r.id} disabled={current.some((v,j)=>j!==i&&v===r.id)}>{r.name} · {r.spell}</option>)}</select></label>)}</div>;
}
export default function RuneCarverPanel({attrs,refs,catalog,disabled,onChange}){
 const [draft,setDraft]=React.useState({}),[swap,setSwap]=React.useState({from:"",to:""}),[engrave,setEngrave]=React.useState({});
 let p,s,objects;try{p=runeCarverInfo(attrs,refs);if(!p)return null;s=runeCarverState(attrs);objects=runeCarverObjects(attrs,catalog);}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const edit=(k,v)=>setEngrave(o=>({...o,[k]:{...o[k],...v}}));
 const options=runeCarverRuneOptions(catalog);
 return <section data-testid="rune-carver-panel" className="space-y-2 border border-gold-deep/40 p-2 text-sm"><h3 className="text-gold">Forgiarune</h3>
 {!p.configured?<><RuneCarverPicker catalog={catalog} level={p.level} known={p.known} choice={{runeAbility:p.ability??draft.runeAbility,lockAbility:Boolean(p.ability),runeChoices:draft.runeChoices??p.known}} onChange={v=>setDraft(o=>({...o,...v}))} disabled={disabled}/><Button type="button" disabled={disabled} onClick={()=>apply(()=>configureRuneCarver(attrs,catalog,{runeAbility:p.ability??draft.runeAbility,runeChoices:draft.runeChoices??p.known},refs))}>CONFERMA RUNE</Button></>:<>
 <p>{p.ability.toUpperCase()} · CD {p.dc} · Rune note: {p.known.map(k=>runeCarverRunes[k].name).join(", ")}.</p><p>Comprensione dei Linguaggi: un lancio gratuito per riposo lungo, oppure slot.</p>
 {p.level>Number(p.row.rune_livello??p.level)&&<details><summary>Nuovo livello · sostituisci una runa</summary><label className="block">Runa da sostituire<select className={field} value={swap.from} onChange={e=>setSwap(o=>({...o,from:e.target.value}))}><option value="">Scegli</option>{p.known.map(k=><option value={k} key={k}>{runeCarverRunes[k].name}</option>)}</select></label><label className="block">Nuova runa<select className={field} value={swap.to} onChange={e=>setSwap(o=>({...o,to:e.target.value}))}><option value="">Scegli</option>{options.filter(r=>!p.known.includes(r.id)).map(r=><option key={r.id} value={r.id}>{r.name} · {r.spell}</option>)}</select></label><Button type="button" disabled={disabled||!swap.from||!swap.to} onClick={()=>{if(apply(()=>changeRuneCarverRune(attrs,swap,catalog,refs)))setSwap({from:"",to:""});}}>SOSTITUISCI RUNA</Button></details>}
 {!s.engraved&&classState(attrs).long&&<details data-testid="rune-carver-engrave"><summary>Incidi rune alla fine del riposo lungo</summary>{p.known.map(k=>{const v=engrave[k]??{},object=objects.find(r=>r.id===v.id);return <div className="border p-2" key={k}><label className="block">{runeCarverRunes[k].name} · {runeCarverRunes[k].spell}<select data-testid={"rune-carver-object-"+k} className={field} value={v.id??""} onChange={e=>edit(k,{id:e.target.value,nonmagical:false})}><option value="">Non incisa</option>{objects.map(r=><option key={r.id} value={r.id} disabled={Object.entries(engrave).some(([other,x])=>other!==k&&x.id===r.id)}>{r.name}</option>)}</select></label>{object&&!object.verified&&<label className="block"><input type="checkbox" checked={v.nonmagical===true} onChange={e=>edit(k,{nonmagical:e.target.checked})}/> Oggetto effettivamente non magico</label>}</div>;})}
 <Button type="button" disabled={disabled} onClick={()=>{if(apply(()=>engraveRuneCarver(attrs,Object.entries(engrave).filter(([k,v])=>v.id&&p.known.includes(k)).map(([rune,v])=>({rune,...v})),catalog,refs)))setEngrave({});}}>INCIDI RUNE</Button></details>}
 {s.items.length>0&&<ul>{s.items.map(r=><li key={r.rune}>{runeCarverRunes[r.rune].name} · {r.name} · {runeCarverRunes[r.rune].spell}</li>)}</ul>}
 {!classState(attrs).long&&!s.engraved&&<p>Al termine del prossimo riposo lungo puoi incidere le rune su oggetti distinti.</p>}
 </>}
 </section>;
}
