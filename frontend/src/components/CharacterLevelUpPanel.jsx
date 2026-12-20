import { useEffect, useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { buildLevelUpPatch, hitPointSuggestion, manualSlotRows, nextCharacterLevel, standardProficiency, suggestedSlots } from "@/lib/characterLevelUp";

const label="block font-body text-sm text-foreground";
const field="mt-1 w-full min-h-11 rounded-none border border-gold-deep/50 bg-obsidian px-3 py-2 text-base text-foreground";
const btn="rounded-none border-gold-deep/60 font-label text-xs tracking-wide";
const display=value=>value===undefined||value===null||value===""?"—":String(value);
const names={livello:"Livello",punti_ferita:"PF massimi",pf_attuali:"PF attuali",bonus_competenza:"Bonus competenza",cd_incantesimi:"CD incantesimi",bonus_attacco_incantesimi:"Attacco incantesimi",dadi_vita:"Dadi vita"};

export default function CharacterLevelUpPanel({card,busy,onCancel,onSave}){
 const attrs=card.attributes||{};
 const next=nextCharacterLevel(attrs);
 const [rules,setRules]=useState(null);
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");
 const [stale,setStale]=useState(false);
 const [choices,setChoices]=useState(()=>({
  gain: String(hitPointSuggestion(attrs)?.gain??""),
  increaseCurrent:true,
  applyProficiency:!String(attrs.bonus_competenza??"").trim()||Number(attrs.bonus_competenza)===standardProficiency(next-1),
  slotMode:"keep",slotTotals:{},newSlotLevel:"",newSlotTotal:"",newSlotRecovery:"lungo",
 }));
 const [review,setReview]=useState(false);
 const set=(key,value)=>setChoices(c=>({...c,[key]:value}));
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  api.get(`/cards/${card.id}/level-up-preview`,{timeout:30000,signal:controller.signal}).then(({data})=>{
   if(!active)return;
   if(data.version!==card.version){
    setStale(true);setNotice("La scheda è stata modificata altrove: annulla e ricarica la pagina.");return;
   }
   setRules(data);
   const suggestion=hitPointSuggestion(card.attributes||{},data);
   setChoices(old=>({...old,gain:old.gain||String(suggestion?.gain??"")}));
  }).catch(()=>{if(active)setNotice("Progressione dai manuali non disponibile. Puoi inserire i valori manualmente.")})
   .finally(()=>{if(active)setLoading(false)});
  return()=>{active=false;controller.abort()};
 },[card.id,card.version,card.attributes]);
 const suggestion=hitPointSuggestion(attrs,rules);
 const automaticSlots=suggestedSlots(attrs,rules);
 const rows=manualSlotRows(attrs);
 let patch=null,error="";
 try{patch=buildLevelUpPatch(attrs,choices,rules||{})}catch(e){error=e.message}
 const blocked=busy||stale;
 return <section data-testid="character-level-up" className="no-print mt-5 border border-gold-deep/75 bg-card p-4 sm:p-6 space-y-4">
  <header className="flex items-center justify-between gap-3">
   <div><h2 className="font-heading text-2xl text-gold">Avanzamento di livello</h2><p className="text-sm text-muted-foreground">{card.name} · Livello {attrs.livello} → {next}</p></div>
   <ArrowUp className="w-7 h-7 shrink-0 text-gold"/>
  </header>
  {loading&&<p role="status" className="text-sm text-muted-foreground"><Loader2 className="mr-2 inline h-4 w-4 animate-spin"/>Verifica della progressione nei manuali…</p>}
  {notice&&<p role="status" className="text-sm text-amber-200">{notice}</p>}
  {!review?<>
   <div className="border border-border p-3 space-y-3">
    <h3 className="font-heading text-lg text-gold">Punti ferita</h3>
    <p className="text-sm text-muted-foreground">PF massimi attuali: {display(attrs.punti_ferita)}</p>
    {suggestion&&<p className="text-sm">Incremento medio suggerito ({suggestion.die} + modificatore di Costituzione): <strong>{suggestion.gain} PF</strong></p>}
    <label className={label}>Aumento PF massimi
     <input className={field} data-testid="level-up-hp" type="number" inputMode="numeric" min="1" max="9999" step="1" value={choices.gain} disabled={blocked} onChange={e=>set("gain",e.target.value)}/>
    </label>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={choices.increaseCurrent} disabled={blocked} onChange={e=>set("increaseCurrent",e.target.checked)}/> Aumenta anche i PF attuali della stessa quantità, senza recuperare le ferite già subite (0 PF resta 0).</label>
   </div>
   <div className="border border-border p-3 space-y-2">
    <h3 className="font-heading text-lg text-gold">Competenza</h3>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={choices.applyProficiency} disabled={blocked} onChange={e=>set("applyProficiency",e.target.checked)} className="mt-1"/> Applica il bonus standard +{standardProficiency(next)}. Se CD e attacco magico corrispondono alla formula precedente, si aggiornano insieme.</label>
    {attrs.bonus_competenza && Number(attrs.bonus_competenza)!==standardProficiency(next-1)&&<p className="text-sm text-amber-200">Bonus personalizzato rilevato: viene conservato salvo tua scelta.</p>}
   </div>
   <div className="border border-border p-3 space-y-3">
    <h3 className="font-heading text-lg text-gold">Slot incantesimi</h3>
    <label className={label}>Gestione slot
     <select className={field} value={choices.slotMode} disabled={blocked} onChange={e=>set("slotMode",e.target.value)}>
      <option value="keep">Mantieni gli slot attuali</option>
      {automaticSlots&&<option value="suggested">Applica progressione verificata</option>}
      {rows&&<option value="manual">Aggiorna manualmente</option>}
     </select>
    </label>
    {automaticSlots&&choices.slotMode==="keep"&&<p className="text-sm text-gold">Progressione verificata disponibile: selezionala per vedere i nuovi slot.</p>}
    {!automaticSlots&&!loading&&<p className="text-sm text-muted-foreground">Non sostituiamo configurazioni personalizzate o progressioni non confermate.</p>}
    {choices.slotMode==="suggested"&&automaticSlots&&<ul className="text-sm space-y-1">{automaticSlots.map((r,i)=><li key={i}>Liv. {r.livello}: {r.totale} slot · {r.usati??0} usati</li>)}</ul>}
    {choices.slotMode==="manual"&&rows&&<>
     {rows.map((r,i)=><label className={label} key={r.key}>Liv. {r.level} · {r.recovery} · {r.used} usati
      <input className={field} type="number" inputMode="numeric" min={r.total} max="99" step="1" disabled={blocked} value={choices.slotTotals[i]??r.total} onChange={e=>setChoices(c=>({...c,slotTotals:{...c.slotTotals,[i]:e.target.value}}))}/>
     </label>)}
     <div className="grid gap-2 sm:grid-cols-3">
      <label className={label}>Nuovo livello slot<select className={field} value={choices.newSlotLevel} disabled={blocked} onChange={e=>set("newSlotLevel",e.target.value)}><option value="">Nessuno</option>{Array.from({length:9},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label>
      <label className={label}>Quantità<input className={field} type="number" inputMode="numeric" min="1" max="99" step="1" disabled={blocked} value={choices.newSlotTotal} onChange={e=>set("newSlotTotal",e.target.value)}/></label>
      <label className={label}>Recupero<select className={field} value={choices.newSlotRecovery} disabled={blocked} onChange={e=>set("newSlotRecovery",e.target.value)}><option value="lungo">Riposo lungo</option><option value="breve">Riposo breve</option><option value="manuale">Manuale</option></select></label>
     </div>
    </>}
   </div>
   <p className="border-l-2 border-gold-deep pl-3 text-sm text-muted-foreground">Dopo il salvataggio, usa “Completa dai manuali” per verificare nuovi privilegi disponibili. Talenti, caratteristiche, incantesimi scelti, risorse di gioco e PF temporanei non vengono sostituiti.</p>
   {error&&<p role="status" className="text-sm text-amber-200">{error}</p>}
   <div className="flex flex-wrap gap-2"><Button type="button" disabled={blocked||!patch} onClick={()=>setReview(true)} className="rounded-none bg-gold text-obsidian hover:bg-gold-deep" data-testid="review-level-up">RIVEDI MODIFICHE</Button><Button type="button" variant="outline" className={btn} disabled={busy} onClick={onCancel}>ANNULLA</Button></div>
  </>:<>
   <h3 className="font-heading text-lg text-gold">Conferma le modifiche</h3>
   {patch&&<ul className="space-y-2 text-sm">
    {Object.entries(patch).filter(([k,v])=>k!=="slot_incantesimi"&&String(attrs[k]??"")!==String(v)).map(([k,v])=><li key={k} className="flex flex-wrap justify-between gap-2 border-b border-border py-2"><span>{names[k]||k}</span><strong>{display(attrs[k])} → {display(v)}</strong></li>)}
    {patch.slot_incantesimi&&<li className="border-b border-border py-2"><strong>Slot dopo l’avanzamento</strong>{patch.slot_incantesimi.map((r,i)=><p key={i}>Liv. {r.livello}: {r.totale} totali, {r.usati??0} usati · {r.recupero||"lungo"}</p>)}</li>}
   </ul>}
   <p className="text-sm text-muted-foreground">Le modifiche saranno salvate insieme. Potrai annullarle dalla cronologia della scheda.</p>
   <div className="flex flex-wrap gap-2"><Button type="button" data-testid="confirm-level-up" disabled={blocked||!patch} className="rounded-none bg-gold text-obsidian hover:bg-gold-deep" onClick={()=>onSave(patch)}>{busy?"SALVATAGGIO…":"CONFERMA AVANZAMENTO"}</Button><Button type="button" variant="outline" className={btn} disabled={busy} onClick={()=>setReview(false)}>INDIETRO</Button><Button type="button" variant="outline" className={btn} disabled={busy} onClick={onCancel}>ANNULLA</Button></div>
  </>}
 </section>
}
