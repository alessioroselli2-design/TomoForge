import React from "react";
import {Button} from "@/components/ui/button";
import {scribeCraftQuote,completeScribeCraft,scribeCraftState} from "@/lib/scribeCraftingRules";
import {gameSlots} from "@/lib/characterPlay";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
const blank={method:"dmg",minutes:"",cost:"",formula:"",formulaAvailable:false,materialSupplied:false,alreadyTracked:false,slotsSpent:"",slotIndex:""};
export default function ScribeCraftPanel({attrs,card,catalog,refs,dynamic,disabled,apply,newId}){
 const [form,setForm]=React.useState(blank);
 const update=(k,v)=>setForm(s=>k==="method"?{...blank,method:v}:{...s,[k]:v});
 const options={...form,catalog,sourceRefs:refs,dynamic,completed:true};
 let quote,state;try{quote=scribeCraftQuote(attrs,card,options);state=scribeCraftState(attrs);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!quote)return null;
 const slots=gameSlots(attrs).filter(s=>Number(s.level)===quote.level&&s.used<s.total);
 const minOK=String(form.minutes).trim()!==""&&Number(form.minutes)>=quote.minutes&&String(form.cost).trim()!==""&&Number(form.cost)>=quote.gold;
 const actualDailySlots=quote.dailySlots?Math.max(quote.dailySlots,Math.ceil(Number(form.minutes||0)/480)):0;
 const ready=quote.available&&minOK&&(!quote.material||form.materialSupplied)&&(form.method!=="dmg"||form.formulaAvailable&&form.formula.trim())&&(form.alreadyTracked||Number(form.minutes)<=480)&&(!actualDailySlots||(form.alreadyTracked?Number(form.slotsSpent)===actualDailySlots:actualDailySlots===1&&form.slotIndex!==""));
 return <details className="space-y-2 border border-gold-deep/40 p-2" data-testid="scribe-craft-scroll"><summary className="text-sm text-gold cursor-pointer">Scrivano Arcano · fabbrica una pergamena ordinaria</summary>
 <p className="text-xs">Il Calamo dimezza tempo e oro di fabbricazione. È una pergamena magica ordinaria nell’equipaggiamento, non quella potenziata gratuita del riposo lungo.</p>
 <label className="block">Procedura della campagna<select aria-label="Procedura della campagna" className={field} value={form.method} onChange={e=>update("method",e.target.value)}><option value="dmg">Guida del Dungeon Master</option><option value="xge">Guida di Xanathar</option></select></label>
 <p data-testid="scribe-craft-quote">{card.name} · liv. {quote.level===0?"trucchetto":quote.level} · {quote.rarity}<br/>Tempo: {quote.minutes/60} ore di lavoro ({quote.workdays} giornate da 8 ore) · {quote.gold.toLocaleString("it-IT")} mo<br/><span className="text-xs">Ordinario: {quote.ordinaryMinutes/60} ore · {quote.ordinaryGold.toLocaleString("it-IT")} mo</span></p>
 {quote.method==="dmg"&&<p className="text-xs">Livello personaggio minimo {quote.minLevel}; formula effettiva necessaria.{quote.dailySlots>0?" "+quote.dailySlots+" slot di livello "+quote.level+" nei giorni di lavoro.":""}</p>}
 {quote.method==="xge"&&<p className="text-xs">Competenza Arcano necessaria. Ogni settimana lavorativa: 10% di probabilità di complicazioni, gestite dal Master.{quote.level===0?" Il trucchetto funziona come al livello personaggio 1.":""}</p>}
 {quote.material&&<p className="text-xs">Componenti dell’incantesimo fornite a parte{quote.materialConsumed?" e consumate una sola volta":""}; il privilegio non ne dimezza il costo.</p>}
 {quote.reason&&<p className="text-sm text-amber-200">{quote.reason}</p>}
 {quote.available&&<><label className="block">Minuti effettivi di lavoro<input type="number" min={quote.minutes} className={field} value={form.minutes} onChange={e=>update("minutes",e.target.value)}/></label>
 <label className="block">Mo effettive di fabbricazione<input type="number" min={quote.gold} step="any" className={field} value={form.cost} onChange={e=>update("cost",e.target.value)}/></label>
 {form.method==="dmg"&&<><label className="block">Formula effettiva<input className={field} maxLength="100" value={form.formula} onChange={e=>update("formula",e.target.value)}/></label><label className="block"><input type="checkbox" checked={form.formulaAvailable} onChange={e=>update("formulaAvailable",e.target.checked)}/> Ho la formula effettivamente disponibile</label></>}
 {quote.material&&<label className="block"><input type="checkbox" checked={form.materialSupplied} onChange={e=>update("materialSupplied",e.target.checked)}/> Ho fornito le componenti materiali richieste</label>}
 <label className="block"><input type="checkbox" checked={form.alreadyTracked} onChange={e=>update("alreadyTracked",e.target.checked)}/> Tempo e riposi effettivi già trascorsi e registrati</label>
 {Number(form.minutes)>480&&!form.alreadyTracked&&<p className="text-xs">Per più giornate, registra la costruzione dopo il tempo e i riposi realmente effettuati; il registro non inventa riposi o slot.</p>}
 {actualDailySlots>0&&(form.alreadyTracked?<label className="block">Slot realmente spesi nei giorni di lavoro<input className={field} type="number" min={actualDailySlots} max={actualDailySlots} value={form.slotsSpent} onChange={e=>update("slotsSpent",e.target.value)}/></label>:quote.dailySlots===1?<label className="block">Slot effettivo da spendere<select aria-label="Slot di fabbricazione" className={field} value={form.slotIndex} onChange={e=>update("slotIndex",e.target.value)}><option value="">Scegli</option>{slots.map(s=><option key={s.index} value={s.index}>Livello {s.level} · {s.total-s.used} disponibili · {s.recovery}</option>)}</select></label>:null)}
 <Button type="button" className="w-full" variant="outline" disabled={disabled||!ready} onClick={()=>{if(apply(a=>completeScribeCraft(a,card,{...options,id:newId()}),"Pergamena fabbricata nell’equipaggiamento"))setForm({...blank,method:form.method});}}>REGISTRA PERGAMENA FABBRICATA</Button></>}
 {state.last&&<p data-testid="scribe-craft-last" className="text-xs text-gold">Ultima: {state.last.name} · {state.last.mo} mo e {state.last.minutes/60} ore.</p>}
 </details>;
}
