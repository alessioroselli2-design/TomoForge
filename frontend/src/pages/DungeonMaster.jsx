import React from "react";
import {useNavigate} from "react-router-dom";
import {ArrowLeft,Search,Loader2,Swords} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {api} from "@/lib/api";
import {toast} from "sonner";
import {MAX_ENCOUNTERS,MAX_COMBATANTS,CONDITIONS,integer,createEncounter,newCombatant,addCombatants,updateCombatant,setMaxHp,changeHp,toggleCondition,startCombat,advanceTurn,removeCombatant,orderCombatants,readEncounters,writeEncounters} from "@/lib/dmEncounters";
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
const panel="border border-gold-deep/40 bg-card p-4 space-y-3";
const field="w-full bg-input border border-border rounded-none p-2 text-sm";
function NumericEdit({label,value,min=0,max=9999,onSave}){
 const [draft,setDraft]=React.useState(value??"");
 React.useEffect(()=>setDraft(value??""),[value]);
 return <form className="flex items-end gap-2" onSubmit={e=>{e.preventDefault();const n=integer(draft,min,max);if(n!==null)onSave(n);}}>
  <label className="text-xs text-muted-foreground flex-1">{label}<Input aria-label={label} type="number" inputMode="numeric" min={min} max={max} step="1" value={draft} onChange={e=>setDraft(e.target.value)} className="mt-1 bg-input"/></label>
  <Button type="submit" size="sm" variant="outline" disabled={integer(draft,min,max)===null||integer(draft,min,max)===value}>OK</Button>
 </form>;
}
function Combatant({row,active,onApply}){
 const [amount,setAmount]=React.useState("1");
 const [note,setNote]=React.useState(row.notes);
 React.useEffect(()=>setNote(row.notes),[row.notes]);
 const valid=integer(amount)!==null;
 return <article data-testid={"dm-combatant-"+row.id} className={"border p-3 space-y-3 "+(active?"border-amber-400 bg-amber-950/25":"border-border bg-obsidian/35")}>
  <header className="flex flex-wrap justify-between items-center gap-2"><div><p className="text-[10px] uppercase tracking-widest text-muted-foreground">{row.side==="mostro"?"Mostro":row.side==="pg"?"Personaggio":"PNG"}{active?" · TURNO ATTIVO":""}</p><h3 className="font-heading text-xl text-gold break-words">{row.name}</h3></div><div className="text-right"><strong className="text-xl tabular-nums">{row.initiative??"—"}</strong><p className="text-xs text-muted-foreground">Iniziativa</p></div></header>
  <div className="grid grid-cols-3 gap-2 text-center"><div className="border border-border p-2"><p className="text-xs text-muted-foreground">PF</p><strong className="text-lg tabular-nums">{row.hp??"—"}/{row.maxHp??"—"}</strong></div><div className="border border-border p-2"><p className="text-xs text-muted-foreground">PF temp.</p><strong className="text-lg">{row.temp}</strong></div><div className="border border-border p-2"><p className="text-xs text-muted-foreground">CA</p><strong className="text-lg">{row.ac??"—"}</strong></div></div>
  {row.maxHp>0&&<div className="h-2 bg-secondary"><div className="h-full bg-red-700" style={{width:(100*row.hp/row.maxHp)+"%"}}/></div>}
  {row.hp===0&&<p className="text-xs text-red-300">0 PF — risolvi gli effetti secondo le regole del tavolo.</p>}
  <label className="block text-xs text-muted-foreground">Quantità<Input type="number" aria-label={"Quantità "+row.name} inputMode="numeric" min="0" max="9999" step="1" value={amount} onChange={e=>setAmount(e.target.value)} className="mt-1 max-w-[130px] bg-input"/></label>
  <div className="flex flex-wrap gap-2"><Button type="button" size="sm" disabled={!valid||row.maxHp===null} onClick={()=>onApply(e=>changeHp(e,row.id,"damage",amount))} className="bg-red-900 text-white">DANNI</Button><Button type="button" size="sm" disabled={!valid||row.maxHp===null} onClick={()=>onApply(e=>changeHp(e,row.id,"heal",amount))} className="bg-gold text-obsidian">CURA</Button><Button type="button" size="sm" variant="outline" disabled={!valid} onClick={()=>onApply(e=>changeHp(e,row.id,"temp",amount))}>PF TEMP.</Button></div>
  {row.conditions.length>0&&<p className="text-sm text-amber-200">{row.conditions.join(" · ")}</p>}
  <details className="border-t border-border pt-3"><summary className="cursor-pointer text-sm text-gold">Iniziativa, condizioni e note</summary><div className="mt-3 space-y-3">
   <NumericEdit label={"Iniziativa "+row.name} value={row.initiative} min={-30} max={99} onSave={n=>onApply(e=>updateCombatant(e,row.id,{initiative:n}))}/>
   <NumericEdit label="PF massimi" value={row.maxHp} min={1} onSave={n=>onApply(e=>setMaxHp(e,row.id,n))}/>
   <NumericEdit label="CA" value={row.ac} max={99} onSave={n=>onApply(e=>updateCombatant(e,row.id,{ac:n}))}/>
   <div className="flex flex-wrap gap-2">{CONDITIONS.map(condition=><button type="button" key={condition} aria-pressed={row.conditions.includes(condition)} onClick={()=>onApply(e=>toggleCondition(e,row.id,condition))} className={"border p-2 text-xs "+(row.conditions.includes(condition)?"border-amber-400 bg-amber-950 text-amber-100":"border-border text-muted-foreground")}>{condition}</button>)}</div>
   <label className="block text-xs text-muted-foreground">Note e durata condizioni<textarea value={note} maxLength={1000} onChange={e=>setNote(e.target.value)} className={field+" mt-1 min-h-[70px]"}/></label>
   <Button type="button" variant="outline" size="sm" disabled={note===row.notes} onClick={()=>onApply(e=>updateCombatant(e,row.id,{notes:note}))}>SALVA NOTE</Button>
   <button type="button" onClick={()=>{if(window.confirm("Rimuovere "+row.name+" dall’incontro?"))onApply(e=>removeCombatant(e,row.id));}} className="block text-xs underline text-red-300">Rimuovi partecipante</button>
  </div></details>
 </article>;
}
function EncounterManager({owner}){
 const navigate=useNavigate();
 const [encounters,setEncounters]=React.useState([]);
 const [activeId,setActiveId]=React.useState("");
 const [ready,setReady]=React.useState(false);
 const [storageError,setStorageError]=React.useState("");
 const [title,setTitle]=React.useState("");
 const [manual,setManual]=React.useState({name:"",side:"pg",hp:"",ac:""});
 const [query,setQuery]=React.useState("");
 const [results,setResults]=React.useState([]);
 const [searching,setSearching]=React.useState(false);
 const [adding,setAdding]=React.useState(false);
 const [quantity,setQuantity]=React.useState("1");
 const [message,setMessage]=React.useState("");
 const [characters,setCharacters]=React.useState([]);
 const [loadingCharacters,setLoadingCharacters]=React.useState(false);
 const request=React.useRef(null),lock=React.useRef(false),state=React.useRef([]);
 React.useEffect(()=>{try{const list=readEncounters(owner,localStorage);state.current=list;setEncounters(list);setActiveId(list[0]?.id||"");setReady(true);}catch(e){setStorageError("Archivio locale non leggibile. Nessun dato verrà sovrascritto.");}return()=>request.current?.abort();},[owner]);
 const encounter=encounters.find(e=>e.id===activeId);
 const persist=next=>{try{writeEncounters(owner,localStorage,next);state.current=next;setEncounters(next);return true;}catch(e){toast.error("Salvataggio locale non riuscito: "+e.message);return false;}};
 const edit=(fn,id=activeId)=>{try{const current=state.current.find(e=>e.id===id);if(!current)throw Error("Incontro non disponibile");const next=fn(current);return persist(state.current.map(e=>e.id===id?next:e));}catch(e){toast.error(e.message);return false;}};
 const create=()=>{try{const next=createEncounter(uid(),title);if(persist([...state.current,next])){setActiveId(next.id);setTitle("");setResults([]);}}catch(e){toast.error(e.message);}};
 const search=async e=>{e.preventDefault();if(query.trim().length<2||adding)return;request.current?.abort();const controller=new AbortController();request.current=controller;setSearching(true);setResults([]);setMessage("");try{const {data}=await api.get("/library",{params:{q:query.trim(),types:"monster",limit:20,include_unverified:false},signal:controller.signal,timeout:20000});if(!controller.signal.aborted){setResults((data.records||[]).filter(r=>r.reference_type==="monster"&&r.is_trusted!==false));if(!data.records?.length)setMessage("Nessun mostro verificato trovato.");}}catch(e){if(!controller.signal.aborted)setMessage("Ricerca non riuscita.");}finally{if(!controller.signal.aborted)setSearching(false);}};
 const addMonster=async record=>{if(lock.current||!encounter)return;const count=integer(quantity,1,10);if(count===null)return;const target=encounter.id;if(encounter.combatants.length+count>MAX_COMBATANTS){toast.error("Massimo 40 partecipanti");return;}lock.current=true;setAdding(true);try{const {data}=await api.post("/library/"+encodeURIComponent(record.id)+"/apply",null,{timeout:20000});if(data.card_type!=="monster")throw Error("Fonte non valida");const src={name:data.name,attributes:data.attributes,reference_id:record.id};edit(e=>{const used=e.combatants.filter(c=>c.sourceId===record.id).length;return addCombatants(e,Array.from({length:count},(_,i)=>newCombatant(uid(),src,"mostro",count>1||used?" "+(used+i+1):"")));},target);}catch(e){toast.error("Mostro non aggiunto. Verifica la connessione e la fonte.");}finally{lock.current=false;setAdding(false);}};
 const loadCharacters=async()=>{if(loadingCharacters)return;setLoadingCharacters(true);try{const {data}=await api.get("/cards",{params:{type:"character"},timeout:20000});setCharacters((Array.isArray(data)?data:[]).filter(c=>c.type==="character"));}catch(e){toast.error("Personaggi non disponibili");}finally{setLoadingCharacters(false);}};
 const addManual=e=>{e.preventDefault();try{const hp=integer(manual.hp,1),ac=integer(manual.ac,0,99);if(!manual.name.trim()||hp===null||ac===null)throw Error("Inserisci nome, PF massimi e CA");if(edit(old=>addCombatants(old,[newCombatant(uid(),{name:manual.name,attributes:{punti_ferita:hp,classe_armatura:ac}},manual.side)])))setManual({name:"",side:"pg",hp:"",ac:""});}catch(e){toast.error(e.message);}};
 return <div className="min-h-screen bg-obsidian"><Navbar/><main className="mx-auto max-w-4xl px-4 py-6 space-y-5">
 <button type="button" onClick={()=>navigate("/collezione")} className="flex items-center gap-2 text-xs font-label text-gold"><ArrowLeft className="w-4 h-4"/> COLLEZIONE</button>
 <header className="flex items-center gap-3"><Swords className="w-8 h-8 text-gold"/><div><h1 className="font-heading text-3xl text-gold">Dungeon Master</h1><p className="text-sm text-muted-foreground">Prepara gli incontri e gestisci il combattimento.</p></div></header>
 <section className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-heading text-xl text-gold">Ricompense dei giocatori</h2><p className="text-sm text-muted-foreground">Consegna bottino dalla biblioteca o dalla collezione.</p></div><Button type="button" variant="outline" onClick={()=>navigate("/ricompense?mode=send")}>CONSEGNA RICOMPENSA</Button><Button type="button" variant="outline" onClick={()=>navigate("/ricompense?mode=evolve")}>EVOLVI UNA CARTA</Button></div></section>
 <p className="text-xs text-muted-foreground">Gli incontri si salvano automaticamente in questo browser, per il tuo account. Non modificano le carte originali. Se cancelli i dati del browser puoi perdere gli incontri.</p>
 {storageError&&<p role="alert" className="text-red-300">{storageError}</p>}
 {ready&&<><section className={panel}><h2 className="font-heading text-xl text-gold">I tuoi incontri</h2><form onSubmit={e=>{e.preventDefault();create();}} className="flex flex-wrap gap-2"><Input aria-label="Nome incontro" value={title} onChange={e=>setTitle(e.target.value)} maxLength={80} placeholder="Es. Imboscata nel bosco" className="flex-1 min-w-[160px]"/><Button disabled={!title.trim()||encounters.length>=MAX_ENCOUNTERS||adding} type="submit" className="bg-gold text-obsidian">NUOVO INCONTRO</Button></form>
 {encounters.length>0&&<><select aria-label="Incontro attivo" className={field} disabled={adding} value={activeId} onChange={e=>{setActiveId(e.target.value);setResults([]);}}>{encounters.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select><button type="button" disabled={adding} onClick={()=>{if(!encounter||!window.confirm("Eliminare l’incontro "+encounter.name+"?"))return;const next=state.current.filter(e=>e.id!==activeId);if(persist(next))setActiveId(next[0]?.id||"");}} className="text-xs text-red-300 underline">Elimina incontro selezionato</button></>}
 </section>
 {encounter&&<><section className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-heading text-xl text-gold">{encounter.name}</h2><p className="text-sm">{encounter.round?"Round "+encounter.round:"Preparazione"} · {encounter.combatants.length}/{MAX_COMBATANTS}</p></div><Button data-testid="dm-next-turn" disabled={!encounter.combatants.length||encounter.combatants.some(c=>c.initiative===null)} className="bg-gold text-obsidian" onClick={()=>edit(advanceTurn)}>{encounter.round?"TURNO SUCCESSIVO":"INIZIA COMBATTIMENTO"}</Button></div>
 <p className="text-xs text-muted-foreground">Imposta l’iniziativa per tutti. A parità, si mantiene l’ordine di inserimento. Nessun partecipante viene saltato automaticamente.</p>
 {encounter.round>0&&<Button type="button" size="sm" variant="outline" onClick={()=>{if(window.confirm("Terminare il combattimento? PF e condizioni resteranno salvati."))edit(e=>({...e,round:0,turnId:null}));}}>TERMINA COMBATTIMENTO</Button>}
 {orderCombatants(encounter).map(row=><Combatant key={row.id} row={row} active={row.id===encounter.turnId} onApply={edit}/>)}</section>
 <section className={panel}><h2 className="font-heading text-xl text-gold">Aggiungi mostri dal bestiario</h2><form onSubmit={search} className="flex gap-2"><Input value={query} maxLength={120} onChange={e=>{request.current?.abort();setSearching(false);setQuery(e.target.value);setResults([]);setMessage("");}} placeholder="Es. Goblin" aria-label="Cerca mostro" className="min-w-0"/><Button type="submit" disabled={searching||adding||query.trim().length<2}>{searching?<Loader2 className="w-4 h-4 animate-spin"/>:<Search className="w-4 h-4"/>} CERCA</Button></form>
 <label className="block text-xs text-muted-foreground">Numero di copie (1–10)<Input type="number" min="1" max="10" inputMode="numeric" value={quantity} onChange={e=>setQuantity(e.target.value)} className="max-w-[120px] mt-1"/></label>
 {results.map(r=><div key={r.id} className="flex items-center justify-between gap-2 border border-border p-3"><strong>{r.name}</strong><Button type="button" size="sm" variant="outline" disabled={adding||integer(quantity,1,10)===null} onClick={()=>addMonster(r)}>{adding?"CARICAMENTO…":"AGGIUNGI"}</Button></div>)}{message&&<p role="status" className="text-sm text-gold">{message}</p>}
 </section><section className={panel}><h2 className="font-heading text-xl text-gold">Personaggi dalla collezione</h2><Button type="button" variant="outline" disabled={loadingCharacters} onClick={loadCharacters}>{loadingCharacters?"CARICAMENTO…":"MOSTRA PERSONAGGI"}</Button>{characters.map(c=><div className="flex items-center justify-between gap-2 border border-border p-3" key={c.id}><strong>{c.name}</strong><Button size="sm" variant="outline" onClick={()=>edit(e=>addCombatants(e,[newCombatant(uid(),c,"pg")]))}>AGGIUNGI</Button></div>)}<p className="text-xs text-muted-foreground">Importa una copia con i PF massimi e la CA della carta. Non sincronizza i danni con la scheda del giocatore.</p></section>
 <section className={panel}><h2 className="font-heading text-xl text-gold">Aggiungi manualmente</h2><form onSubmit={addManual} className="space-y-2"><Input aria-label="Nome partecipante" value={manual.name} onChange={e=>setManual(v=>({...v,name:e.target.value}))} maxLength={80} placeholder="Nome del partecipante"/><select aria-label="Tipo partecipante" className={field} value={manual.side} onChange={e=>setManual(v=>({...v,side:e.target.value}))}><option value="pg">Personaggio</option><option value="png">PNG</option><option value="mostro">Mostro</option></select><div className="grid grid-cols-2 gap-2"><label className="text-xs text-muted-foreground">PF massimi<Input type="number" min="1" max="9999" value={manual.hp} onChange={e=>setManual(v=>({...v,hp:e.target.value}))}/></label><label className="text-xs text-muted-foreground">CA<Input type="number" min="0" max="99" value={manual.ac} onChange={e=>setManual(v=>({...v,ac:e.target.value}))}/></label></div><Button type="submit" className="bg-gold text-obsidian">AGGIUNGI PARTECIPANTE</Button></form></section></>}
 </>}
 </main></div>;
}
export default function DungeonMaster(){const {user}=useAuth();return user?.user_id?<EncounterManager key={user.user_id} owner={user.user_id}/>:null;}

