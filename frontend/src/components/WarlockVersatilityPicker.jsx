import React from "react";
import {warlockVersatilityOptions,warlockVersatilityReview} from "@/lib/warlockVersatility";
import {invocationLabel} from "@/lib/warlockInvocations";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function WarlockVersatilityPicker({attrs,catalog,className,nextLevel,refs=[],choice={},onChange,disabled}){
 let options,review,error="";
 try{options=warlockVersatilityOptions(attrs,catalog,className,nextLevel,refs);if(!options)return null;if(choice.kind)try{review=warlockVersatilityReview(attrs,catalog,className,nextLevel,choice,refs);}catch(e){if(choice.pact||choice.from&&choice.to)error=e.message;}}catch(e){return <p role="alert">{e.message}</p>;}
 const groups=options.groups.filter(g=>g.from.length&&g.to.length),cantrip=groups.some(g=>g.level===0),arcana=groups.filter(g=>g.level>=6);
 if(!cantrip&&!arcana.length&&!options.pacts.length)return null;
 const g=groups.find(g=>g.level===(choice.kind==="cantrip"?0:Number(choice.level)));
 const set=x=>onChange({...choice,...x});
 const selectKind=kind=>onChange({kind,from:"",to:"",pact:"",level:"",replacements:{}});
 const selectReplacement=(k,val)=>set({replacements:{...choice.replacements,[k]:val}});
 const replaceRows=review?[...review.invalid.map(k=>({key:k,name:invocationLabel(k),options:review.replacementOptions})),...(review.featInvalid?[{key:"feat:"+review.featInvalid,name:invocationLabel(review.featInvalid)+" (Adepto Occulto)",options:review.featOptions}]:[])]:[];
 return <details className="space-y-2" data-testid="warlock-versatility"><summary className="cursor-pointer text-sm text-gold">Versatilità Occulta (opzione Tasha, se concordata)</summary>
  <p className="text-xs">Un solo cambio oltre all’aumento di caratteristica o talento. Se perdi prerequisiti, sostituisci anche le suppliche coinvolte.</p>
  <label className="block text-sm">Opzione<select aria-label="Opzione Versatilità Occulta" className={field} disabled={disabled} value={choice.kind??""} onChange={e=>selectKind(e.target.value)}><option value="">Nessuna sostituzione</option>{cantrip&&<option value="cantrip">Trucchetto di Magia del Patto</option>}{options.pacts.length>0&&<option value="pact">Dono del Patto</option>}{arcana.length>0&&<option value="arcanum">Arcanum Mistico</option>}</select></label>
  {choice.kind==="pact"&&<label className="block text-sm">Nuovo Dono del Patto<select aria-label="Nuovo Dono del Patto" className={field} disabled={disabled} value={choice.pact??""} onChange={e=>set({pact:e.target.value,replacements:{}})}><option value="">Scegli</option>{options.pacts.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
  {choice.kind==="arcanum"&&<label className="block text-sm">Livello Arcanum Mistico<select aria-label="Livello Arcanum Mistico" className={field} disabled={disabled} value={choice.level??""} onChange={e=>set({level:e.target.value,from:"",to:"",replacements:{}})}><option value="">Scegli</option>{arcana.map(r=><option key={r.level} value={r.level}>{r.level}° livello</option>)}</select></label>}
  {g&&["cantrip","arcanum"].includes(choice.kind)&&<><label className="block text-sm">Incantesimo da sostituire<select aria-label="Incantesimo del Warlock da sostituire" className={field} disabled={disabled} value={choice.from??""} onChange={e=>set({from:e.target.value,to:"",replacements:{}})}><option value="">Scegli</option>{g.from.map(r=><option key={r.index} value={r.index}>{r.name}</option>)}</select></label>{choice.from&&<label className="block text-sm">Nuovo incantesimo<select aria-label="Nuovo incantesimo del Warlock" className={field} disabled={disabled} value={choice.to??""} onChange={e=>set({to:e.target.value,replacements:{}})}><option value="">Scegli</option>{g.to.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}</>}
  {choice.kind==="pact"&&choice.pact&&<p className="text-xs text-amber-200">Il dono precedente e i benefici che dipendono da esso vengono sostituiti.</p>}
  {error&&<p role="alert" className="text-xs text-amber-200">{error}</p>}
  {replaceRows.map(r=><label key={r.key} className="block text-sm">{r.name} · sostituzione obbligatoria<select aria-label={"Sostituisci "+r.name} className={field} disabled={disabled} value={choice.replacements?.[r.key]??""} onChange={e=>selectReplacement(r.key,e.target.value)}><option value="">Scegli supplica</option>{r.options.map(x=><option key={x.key} value={x.key} disabled={Object.entries(choice.replacements??{}).some(([k,v])=>k!==r.key&&v===x.key)}>{x.name}</option>)}</select></label>)}
 </details>;
}

export function WarlockVersatilitySummary({before,patch,choice}){
 if(!choice?.kind)return null;
 const old=before.incantesimi?.[Number(choice.from)],next=patch.incantesimi?.[Number(choice.from)],pactLabels={chain:"Catena",blade:"Lama",tome:"Tomo",talisman:"Talismano"};
 return <div data-testid="warlock-versatility-summary" className="space-y-1"><p>Versatilità Occulta: {choice.kind==="pact"?"nuovo Dono del Patto · "+(pactLabels[choice.pact]??choice.pact):(old?.nome??old?.name)+" → "+(next?.nome??next?.name)}</p>{Object.entries(choice.replacements??{}).map(([k,v])=><p key={k}>Supplica: {invocationLabel(k.replace(/^feat:/,""))} → {invocationLabel(v)}</p>)}</div>;
}
