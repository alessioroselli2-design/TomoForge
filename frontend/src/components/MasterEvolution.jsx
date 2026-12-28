import React from "react";
import {Link} from "react-router-dom";
import {Sparkles,Search} from "lucide-react";
import {api} from "@/lib/api";
import {Button} from "@/components/ui/button";
import {directCharacterCards} from "@/lib/directRewards";
import {evolvableCard,evolutionHistory,MAX_EVOLUTIONS,proposeEvolution,readEvolutionProposals,subscribeEvolutions,cancelEvolutionProposal,linkedEvolutionReferences,validOfficialProgression,officialCurrentIndex,officialProposalFields,evolutionModeLabel,manualSourceLabel,dynamicEvolutionKinds,validDynamicEvolution} from "@/lib/cardEvolutions";
const field="min-h-11 w-full border border-border bg-input p-3 text-base";
const panel="border border-gold-deep/50 bg-card/80 p-4 sm:p-5 space-y-3";
export default function MasterEvolution({userId}){
 const [cards,setCards]=React.useState([]),[characters,setCharacters]=React.useState([]),[status,setStatus]=React.useState("loading"),[retry,setRetry]=React.useState(0);
 const [search,setSearch]=React.useState(""),[cardId,setCardId]=React.useState(""),[recipient,setRecipient]=React.useState("");
 const [stage,setStage]=React.useState("Risvegliato"),[power,setPower]=React.useState(""),[event,setEvent]=React.useState("");
 const [effectKind,setEffectKind]=React.useState(""),[effectValue,setEffectValue]=React.useState("");
 const [mode,setMode]=React.useState("custom"),[manualState,setManualState]=React.useState({cardId:"",status:"idle",options:[]});
 const [manualId,setManualId]=React.useState(""),[start,setStart]=React.useState("0"),[manualRetry,setManualRetry]=React.useState(0);
 const [rows,setRows]=React.useState([]),[error,setError]=React.useState(""),[sent,setSent]=React.useState(null);
 React.useEffect(()=>{
  let active=true;setStatus("loading");const controller=new AbortController();
  api.get("/cards",{signal:controller.signal,timeout:20000}).then(({data})=>{
   if(!active)return;
   const chars=directCharacterCards(data);setCards((Array.isArray(data)?data:[]).filter(evolvableCard));setCharacters(chars);setRecipient(chars.length===1?chars[0].id:"");setStatus("ready");
  }).catch(()=>{if(active)setStatus("error");});return()=>{active=false;controller.abort();};
 },[retry]);
 React.useEffect(()=>{
  const refresh=()=>{try{setRows(readEvolutionProposals(userId));}catch(e){setError(e.message);}};
  refresh();return subscribeEvolutions(userId,refresh);
 },[userId]);
 const card=cards.find(c=>c.id===cardId),character=characters.find(c=>c.id===recipient);
 const filtered=cards.filter(c=>c.name.toLocaleLowerCase("it").includes(search.trim().toLocaleLowerCase("it")));
 const pending=rows.some(r=>r.cardId===cardId&&r.state==="pending");
 React.useEffect(()=>{
  if(mode!=="official"||!cardId)return;
  const selected=cards.find(c=>c.id===cardId);
  let live=true;const controller=new AbortController();
  setManualId("");setStart("0");
  setManualState({cardId,status:"loading",options:[]});
  const ids=linkedEvolutionReferences(selected);
  if(!ids.length){setManualState({cardId,status:"unlinked",options:[]});return;}
  Promise.allSettled(ids.map(id=>api.get("/library/"+encodeURIComponent(id)+"/evolutions",{signal:controller.signal,timeout:15000}))).then(results=>{
   if(!live)return;
   const options=results.filter(r=>r.status==="fulfilled").map(r=>r.value.data?.progression).filter(p=>validOfficialProgression(selected,p));
   const last=[...evolutionHistory(selected)].reverse().find(e=>e.mode==="official");
   const available=last?options.filter(p=>p.referenceId===last.manual.referenceId):options;
   setManualState({cardId,status:available.length?"ready":results.some(r=>r.status==="rejected")?"error":"unavailable",options:available});
   if(available.length===1)setManualId(available[0].referenceId);
  });
  return()=>{live=false;controller.abort();};
 },[mode,cardId,cards,manualRetry]);
 const manual=manualState.cardId===cardId?manualState.options.find(p=>p.referenceId===manualId):null;
 let officialFields=null,manualIssue="",savedIndex=null;
 if(mode==="official"&&manual&&card){
  try{
   savedIndex=officialCurrentIndex(card,manual);
   const from=savedIndex===null?Number(start):savedIndex;
   if(from>=manual.stages.length-1)manualIssue="La carta ha già raggiunto l’ultima fase prevista da questa fonte.";
   else officialFields=officialProposalFields(card,manual,from);
  }catch(e){manualIssue=e.message;}
 }
 const effect=effectKind?{kind:effectKind,value:effectValue.trim()===""?NaN:Number(effectValue)}:null;
 const canSend=Boolean(card&&character&&!pending&&(mode==="official"?officialFields:stage.trim()&&power.trim()&&(!effect||validDynamicEvolution(effect))));
 const submit=e=>{
  e.preventDefault();if(!canSend)return;
  setError("");
  try{
   if(evolutionHistory(card,true).length>=MAX_EVOLUTIONS)throw Error("La carta ha raggiunto il limite di evoluzioni.");
   const row={id:globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2),cardId:card.id,cardName:card.name,characterId:character.id,characterName:character.name,...(mode==="official"?officialFields:{mode:"custom",stage:stage.trim(),power:power.trim(),...(effect?{dynamicEffect:effect}:{})}),event:event.trim(),at:Date.now(),state:"pending"};
   proposeEvolution(userId,row);setSent(row);setCardId("");setPower("");setEvent("");setEffectKind("");setEffectValue("");
  }catch(e){setError(e.message);}
 };
 return <>
  <section className={panel} data-testid="master-evolution">
   <h2 className="font-heading text-2xl text-gold">Risveglia una carta</h2>
   {status==="loading"?<p role="status">Apertura della collezione…</p>:status==="error"?<><p>Non è stato possibile caricare i personaggi e le carte.</p><Button onClick={()=>setRetry(n=>n+1)}>RIPROVA</Button></>:sent?<div className="space-y-3"><p role="status" className="text-gold">Evoluzione inviata a {sent.characterName}.</p><Link className="flex items-center justify-center min-h-11 bg-gold text-obsidian px-3 text-sm font-medium" to={"/carta/"+encodeURIComponent(sent.characterId)+"/scheda"}>APRI SCHEDA PERSONAGGIO</Link><Button type="button" variant="outline" className="w-full" onClick={()=>setSent(null)}>NUOVA EVOLUZIONE</Button></div>:
    !cards.length||!characters.length?<p className="text-sm text-muted-foreground">Occorrono un personaggio e almeno un’arma, un’armatura o un oggetto non sigillato nella collezione. Puoi usare una ricompensa già ritirata, senza generare immagini.</p>:
    <form className="space-y-3" onSubmit={submit}>
     <label className="flex items-center border border-border px-3 min-h-11 gap-2"><Search className="w-4 h-4 text-gold"/><input className="bg-transparent outline-none flex-1 min-w-0 text-base" aria-label="Cerca carta da evolvere" placeholder="Cerca nella collezione…" value={search} onChange={e=>{setSearch(e.target.value);setCardId("");}} maxLength={120}/></label>
     <label className="block text-sm text-gold">Carta da evolvere<select aria-label="Carta da evolvere" className={field} value={cardId} onChange={e=>setCardId(e.target.value)}><option value="">Scegli una carta</option>{filtered.map(c=><option key={c.id} value={c.id}>{c.name} · {c.type==="weapon"?"Arma":c.type==="armor"?"Armatura":"Oggetto"}</option>)}</select></label>
     <label className="block text-sm text-gold">Personaggio<select aria-label="Personaggio destinatario" className={field} value={recipient} onChange={e=>setRecipient(e.target.value)}><option value="">Scegli il personaggio</option>{characters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
     <fieldset className="space-y-2">
      <legend className="text-sm text-gold mb-1">Tipo di evoluzione</legend>
      <div className="grid grid-cols-2 gap-2">
       <Button type="button" variant={mode==="custom"?"default":"outline"} aria-pressed={mode==="custom"} className="min-h-12 whitespace-normal" onClick={()=>{setMode("custom");setError("");}}>PERSONALIZZATA</Button>
       <Button type="button" variant={mode==="official"?"default":"outline"} aria-pressed={mode==="official"} className="min-h-12 whitespace-normal" onClick={()=>{setMode("official");setError("");}}>DA MANUALE</Button>
      </div>
     </fieldset>
     {mode==="custom"?<>
      <label className="block text-sm text-gold">Nome della fase<input aria-label="Nome della fase" className={field} value={stage} onChange={e=>setStage(e.target.value)} maxLength={50} placeholder="Risvegliato"/></label>
      <label className="block text-sm text-gold">Nuovo potere<textarea aria-label="Nuovo potere" className={field+" min-h-[76px]"} value={power} onChange={e=>setPower(e.target.value)} maxLength={180} placeholder="Es. +1 agli attacchi con incantesimi"/></label>
      <details className="border border-gold-deep/40 p-3"><summary className="text-sm text-gold cursor-pointer">Bonus numerico in gioco (facoltativo)</summary><div className="mt-2 space-y-2"><select aria-label="Tipo bonus numerico" className={field} value={effectKind} onChange={e=>{setEffectKind(e.target.value);setEffectValue("");}}><option value="">Nessuno</option>{Object.entries(dynamicEvolutionKinds).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select>{effectKind&&<input aria-label="Valore bonus numerico" className={field} type="number" inputMode="numeric" min={effectKind.endsWith("_min")?1:0} max={effectKind.endsWith("_min")?30:5} value={effectValue} onChange={e=>setEffectValue(e.target.value)} placeholder="Valore finale"/>}<p className="text-xs text-muted-foreground">Il valore sostituisce il bonus dello stesso tipo di questa carta. Si applica con equipaggiamento attivo ed effetti abilitati; conferma la sintonia.</p></div></details>
     </>:<div className="border border-gold-deep/40 p-3 space-y-3">
      {!card?<p className="text-sm text-muted-foreground">Scegli una carta per verificare la sua fonte.</p>:
       manualState.cardId!==cardId||manualState.status==="loading"?<p role="status">Verifica delle fasi nel manuale…</p>:
       manualState.status==="unlinked"?<p className="text-sm text-muted-foreground">Questa carta non è collegata a un riferimento della biblioteca. Collegala dal suo editor per usare una progressione ufficiale.</p>:
       manualState.status==="error"?<><p role="alert">Non è stato possibile verificare tutte le fonti.</p><Button type="button" variant="outline" onClick={()=>setManualRetry(n=>n+1)}>RIPROVA</Button></>:
       manualState.status==="unavailable"?<p className="text-sm text-muted-foreground">Nessuna progressione completa e verificata riconosciuta nella fonte collegata. Non verranno inventati poteri.</p>:<>
        <label className="block text-sm text-gold">Fonte del manuale<select aria-label="Fonte del manuale" className={field} value={manualId} onChange={e=>{setManualId(e.target.value);setStart("0");}}><option value="">Scegli la fonte</option>{manualState.options.map(p=><option key={p.referenceId} value={p.referenceId}>{p.name} · {manualSourceLabel(p)}</option>)}</select></label>
        {manual&&<>
         <p className="text-xs text-muted-foreground break-words">{manualSourceLabel(manual)}</p>
         {savedIndex===null?<label className="block text-sm text-gold">Fase attuale<select aria-label="Fase attuale" className={field} value={start} onChange={e=>setStart(e.target.value)}>{manual.stages.map((s,i)=><option value={i} key={s.stage}>{s.stage}</option>)}</select></label>:<p className="text-sm">Fase attuale: <strong>{manual.stages[savedIndex]?.stage}</strong></p>}
         {officialFields&&<div className="space-y-2"><p className="text-gold font-heading">Prossima fase: {officialFields.stage}</p><p className="text-sm whitespace-pre-wrap break-words">{officialFields.power}</p></div>}
         {manualIssue&&<p className="text-sm text-muted-foreground">{manualIssue}</p>}
        </>}
       </>}
     </div>}
     <label className="block text-sm text-gold">Evento dell’avventura (facoltativo)<textarea aria-label="Evento dell’avventura" className={field+" min-h-[76px]"} value={event} onChange={e=>setEvent(e.target.value)} maxLength={300} placeholder="Es. La prima costellazione si è accesa presso il santuario." /></label>
     <p className="text-xs text-muted-foreground">{mode==="official"?"La fase è ricavata dalla tua fonte verificata; consultala per le condizioni e gli effetti cumulativi. Il testo salvato sulla carta può comparire nel QR; Gli effetti passivi riconosciuti si aggiornano nella scheda se attivi gli effetti dell’equipaggiamento.":"Il potere si aggiunge alla carta originale (Homebrew). Solo i bonus numerici dichiarati si applicano automaticamente agli effetti dell’equipaggiamento. Usa solo note condivisibili."}</p>
     {pending&&<p className="text-sm text-gold">Questa carta ha già un’evoluzione da accettare.</p>}
     <Button type="submit" className="w-full min-h-11 bg-gold text-obsidian whitespace-normal" disabled={!canSend}><Sparkles className="w-4 h-4 mr-1"/> INVIA EVOLUZIONE</Button>
    </form>}
   {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
  </section>
  {rows.some(r=>r.state==="pending")&&<section className={panel}><h2 className="font-heading text-xl text-gold">Evoluzioni in attesa</h2>{rows.filter(r=>r.state==="pending").map(r=><article key={r.id} className="border border-gold-deep/40 p-3"><p className="text-gold break-words">{r.cardName} · {r.stage}</p><p className="text-sm text-muted-foreground">{r.characterName} · {evolutionModeLabel(r)}</p><Link className="inline-flex min-h-11 items-center text-gold underline text-sm" to={"/carta/"+encodeURIComponent(r.characterId)+"/scheda"}>APRI SCHEDA</Link><button type="button" className="block text-xs text-muted-foreground min-h-10 underline" onClick={()=>{if(!window.confirm("Annullare la proposta? Le carte già aggiornate non verranno modificate."))return;try{cancelEvolutionProposal(userId,r.id);if(sent?.id===r.id)setSent(null);}catch(e){setError(e.message);}}}>Annulla proposta</button></article>)}</section>}
 </>;
}
