import React from "react";
import {useNavigate} from "react-router-dom";
import {ArrowLeft,CheckCircle2,Search,Loader2,Layers} from "lucide-react";
import {api} from "@/lib/api";
import Navbar from "@/components/Navbar";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {toast} from "sonner";
const MAX=20;
const filters=[["spell","Incantesimi"],["monster","Mostri"],["class","Classi"],["subclass","Sottoclassi"],["class_feature,ability","Privilegi"],["race,subrace","Razze"],["feat","Talenti"],["magic_item","Oggetti magici"],["weapon","Armi"],["armor,shield","Armature e scudi"]];
export default function BatchCards(){
 const navigate=useNavigate();
 const [query,setQuery]=React.useState("");
 const [type,setType]=React.useState("spell");
 const [results,setResults]=React.useState([]);
 const [selected,setSelected]=React.useState([]);
 const [searching,setSearching]=React.useState(false);
 const [saving,setSaving]=React.useState(false);
 const [message,setMessage]=React.useState("");
 const [created,setCreated]=React.useState(null);
 const lock=React.useRef(false),requestRef=React.useRef(null);
 React.useEffect(()=>()=>requestRef.current?.abort(),[]);
 const search=async e=>{
  e.preventDefault();if(query.trim().length<2||saving)return;
  requestRef.current?.abort();const controller=new AbortController();requestRef.current=controller;
  setSearching(true);setMessage("");setResults([]);
  try{
   const {data}=await api.get("/library",{params:{q:query.trim(),types:type,limit:30,include_unverified:false},signal:controller.signal,timeout:20000});
   if(controller.signal.aborted)return;
   setResults((data.records||[]).filter(record=>record.is_trusted!==false&&record.id));
   if(!data.records?.length)setMessage("Nessun risultato verificato per questa ricerca.");
  }catch(e){if(!controller.signal.aborted)setMessage("Ricerca non riuscita. Riprova con la connessione attiva.");}
  finally{if(!controller.signal.aborted)setSearching(false);}
 };
 const resetResults=()=>{requestRef.current?.abort();setSearching(false);setResults([]);setMessage("");};
 const toggle=record=>setSelected(old=>old.some(item=>item.id===record.id)?old.filter(item=>item.id!==record.id):old.length<MAX?[...old,record]:old);
 const create=async()=>{
  if(lock.current||!selected.length||created)return;
  lock.current=true;setSaving(true);setMessage("");
  try{
   const {data}=await api.post("/cards/batch",{reference_ids:selected.map(r=>r.id)},{timeout:30000});
   setCreated(data);toast.success("Creazione multipla completata");
  }catch(e){setMessage(typeof e.response?.data?.detail==="string"?e.response.data.detail:"Salvataggio non confermato. Puoi riprovare senza duplicare le carte del lotto.");}
  finally{lock.current=false;setSaving(false);}
 };
 return <div className="min-h-screen bg-obsidian"><Navbar/><main className="mx-auto max-w-4xl px-4 py-6 space-y-5">
  <button type="button" disabled={saving} onClick={()=>navigate("/collezione")} className="text-xs font-label text-gold flex items-center gap-2"><ArrowLeft className="w-4 h-4"/> COLLEZIONE</button>
  <header><h1 className="font-heading text-3xl text-gold">Creazione multipla</h1><p className="text-sm text-muted-foreground mt-2">Scegli fino a 20 contenuti verificati della biblioteca. Le carte saranno create senza illustrazioni; potrai aggiungerle successivamente. Nessuna generazione AI automatica.</p></header>
  {!created?<><form onSubmit={search} className="border border-gold-deep/50 bg-card p-4 space-y-3">
   <label htmlFor="batch-category" className="text-sm text-gold">Categoria</label><select id="batch-category" value={type} disabled={saving} onChange={e=>{setType(e.target.value);resetResults();}} className="w-full bg-input border border-border p-3">{filters.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>
   <label htmlFor="batch-query" className="text-sm text-gold">Nome del contenuto</label><div className="flex gap-2"><Input id="batch-query" value={query} maxLength={120} disabled={saving} onChange={e=>{setQuery(e.target.value);resetResults();}} placeholder="Es. Cura, Fulmine…" className="min-w-0 bg-input"/><Button type="submit" disabled={saving||searching||query.trim().length<2} className="bg-gold text-obsidian">{searching?<Loader2 className="w-4 h-4 animate-spin"/>:<Search className="w-4 h-4"/>} CERCA</Button></div>
  </form>
  {results.length>0&&<section className="space-y-2"><h2 className="font-heading text-xl text-gold">Risultati verificati</h2>{results.map(record=>{const checked=selected.some(r=>r.id===record.id);return <label key={record.id} className="flex items-start gap-3 border border-border bg-card p-3"><input type="checkbox" checked={checked} disabled={saving||(!checked&&selected.length>=MAX)} onChange={()=>toggle(record)} className="mt-1 h-5 w-5 accent-amber-500"/><span className="min-w-0"><strong className="block text-gold break-words">{record.name}</strong><span className="text-xs text-muted-foreground">{record.reference_type} · {(record.source_refs||[]).map(ref=>ref.source_title||ref.filename).filter(Boolean).slice(0,2).join(" · ")}</span></span></label>})}</section>}
  <section className="border border-gold-deep/50 bg-card p-4 space-y-3"><h2 className="font-heading text-xl text-gold flex items-center gap-2"><Layers className="w-5 h-5"/> Selezionate ({selected.length}/{MAX})</h2><p className="text-xs text-muted-foreground">La selezione resta anche quando cambi categoria. Una carta già creata con questa funzione viene riutilizzata senza duplicarla; le carte create singolarmente non vengono toccate.</p>
   {selected.map(record=><div key={record.id} className="flex items-center justify-between gap-2 border-b border-border py-2"><span className="break-words">{record.name}</span><button type="button" disabled={saving} onClick={()=>toggle(record)} className="text-xs text-gold underline">Rimuovi</button></div>)}
   <Button type="button" data-testid="confirm-batch-create" disabled={saving||!selected.length} onClick={create} className="w-full bg-gold text-obsidian">{saving?"SALVATAGGIO…":"CREA "+selected.length+" CARTE"}</Button>
  </section></>:<section className="border border-gold-deep/50 bg-card p-4 space-y-3"><CheckCircle2 className="w-7 h-7 text-gold"/><h2 className="font-heading text-xl text-gold">Creazione completata</h2><p>{created.created} nuove carte · {created.reused} già create con questa funzione</p>{created.cards.map(card=><div key={card.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2"><strong>{card.name}</strong><Button size="sm" variant="outline" onClick={()=>navigate("/carta/"+encodeURIComponent(card.id)+"/modifica")}>MODIFICA / ARTWORK</Button></div>)}<Button onClick={()=>navigate("/collezione")} className="w-full bg-gold text-obsidian">APRI COLLEZIONE</Button><Button variant="outline" onClick={()=>{setCreated(null);setSelected([]);setResults([]);setQuery("");}}>NUOVO LOTTO</Button></section>}
  {message&&<p role="status" className="border border-gold-deep/40 p-3 text-gold">{message}</p>}
 </main></div>;
}
