import React from "react";
import {useLocation,useNavigate,Link} from "react-router-dom";
import {Gift,ArrowLeft,Search,Copy,Share2,Shield,Sword,Package,CheckCircle2} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import {Button} from "@/components/ui/button";
import {CardFront} from "@/components/TradingCard";
import {api,artworkUrl} from "@/lib/api";
import {toast} from "sonner";
import {rewardCode,rewardLink,rewardCards} from "@/lib/rewardLinks";

const field="min-h-11 w-full border border-border bg-input p-3 text-base";
const panel="border border-gold-deep/50 bg-card/80 p-4 sm:p-5 space-y-3";
const types={weapon:"Arma",armor:"Armatura o scudo",item:"Oggetto"};
const icons={weapon:Sword,armor:Shield,item:Package};
const apiError=(e,fallback)=>typeof e?.response?.data?.detail==="string"?e.response.data.detail:fallback;

function RewardThumb({card}){
 const [failed,setFailed]=React.useState(false);
 const Icon=icons[card.type]||Gift;
 const path=card.artwork_path;
 React.useEffect(()=>setFailed(false),[path]);
 return <div className="relative flex items-center justify-center bg-obsidian/80 aspect-[5/3] overflow-hidden">{path&&!failed?<img src={artworkUrl(path)} alt="" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-contain" onError={()=>setFailed(true)}/>:<Icon aria-hidden="true" className="text-gold-deep w-10 h-10"/>}</div>;
}

function SendReward(){
 const [cards,setCards]=React.useState([]),[status,setStatus]=React.useState("loading"),[retry,setRetry]=React.useState(0);
 const [search,setSearch]=React.useState(""),[category,setCategory]=React.useState("all"),[limit,setLimit]=React.useState(12);
 const [selected,setSelected]=React.useState(null),[share,setShare]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState("");
 const lock=React.useRef(false),alive=React.useRef(true);
 React.useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 React.useEffect(()=>{
  const controller=new AbortController();setStatus("loading");
  api.get("/cards",{signal:controller.signal,timeout:15000}).then(({data})=>{
   if(!Array.isArray(data))throw Error("Risposta non valida");
   if(!controller.signal.aborted){setCards(rewardCards(data));setStatus("ready");}
  }).catch(()=>{if(!controller.signal.aborted)setStatus("error");});
  return()=>controller.abort();
 },[retry]);
 const visible=cards.filter(c=>(category==="all"||c.type===category)&&c.name.toLocaleLowerCase("it").includes(search.trim().toLocaleLowerCase("it")));
 const choose=card=>{setSelected(card);setShare(null);setError("");};
 const create=async()=>{
  if(lock.current||!selected)return;
  lock.current=true;setBusy(true);setError("");
  try{
   const {data}=await api.post("/rewards/create",{card_id:selected.id},{timeout:15000});
   if(!rewardCode(data?.token)||!Number.isFinite(data?.expires_at))throw Error("Risposta non valida");
   if(alive.current)setShare({link:rewardLink(window.location.origin,data.token)});
  }catch(e){if(alive.current)setError(apiError(e,"Non è stato possibile creare il collegamento. Riprova."));}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 };
 const shareLink=async()=>{
  try{
   if(typeof navigator.share==="function"){await navigator.share({title:"Ricompensa TomoForge",text:"Hai ricevuto una carta!",url:share.link});}
   else{await navigator.clipboard.writeText(share.link);toast.success("Collegamento copiato");}
  }catch(e){if(e?.name!=="AbortError")toast.error("Copia manualmente il collegamento qui sotto.");}
 };
 const copyLink=async()=>{try{await navigator.clipboard.writeText(share.link);toast.success("Collegamento copiato");}catch{toast.error("Seleziona e copia il collegamento qui sotto.");}};
 return <section className={panel} data-testid="reward-send">
  <h2 className="font-heading text-2xl text-gold">Consegna una ricompensa</h2>
  {!selected?<>
   <label className="flex items-center border border-border px-3 min-h-11 gap-2"><Search className="w-4 h-4 text-gold"/><input className="bg-transparent outline-none flex-1 min-w-0 text-base" aria-label="Cerca carte ricompensa" placeholder="Cerca una carta…" value={search} onChange={e=>{setSearch(e.target.value);setLimit(12);}}/></label>
   <select aria-label="Categoria ricompensa" className={field} value={category} onChange={e=>{setCategory(e.target.value);setLimit(12);}}><option value="all">Tutte le ricompense</option><option value="weapon">Armi</option><option value="armor">Armature e scudi</option><option value="item">Oggetti</option></select>
   {status==="loading"&&<p role="status">Caricamento delle carte…</p>}
   {status==="error"&&<div role="alert"><p>Collezione non disponibile.</p><Button variant="outline" type="button" onClick={()=>setRetry(r=>r+1)}>RIPROVA</Button></div>}
   {status==="ready"&&<>{!visible.length&&<p className="text-sm text-muted-foreground">Nessuna carta disponibile. <Link className="text-gold underline" to="/creazione-multipla">Crea carte senza IA</Link>.</p>}
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{visible.slice(0,limit).map(card=><button type="button" key={card.id} onClick={()=>choose(card)} className="text-left border border-gold-deep/40 p-2 min-w-0 bg-obsidian/35"><RewardThumb card={card}/><strong className="block mt-2 text-gold break-words">{card.name}</strong><span className="text-xs text-muted-foreground">{types[card.type]}</span></button>)}</div>{visible.length>limit&&<Button variant="outline" type="button" onClick={()=>setLimit(n=>n+12)}>MOSTRA ALTRE CARTE</Button>}</>}
  </>:<>
   <Button type="button" variant="outline" disabled={busy} onClick={()=>{setSelected(null);setShare(null);setError("");}}>CAMBIA CARTA</Button>
   <div className="max-w-[300px] w-full mx-auto"><CardFront card={selected}/></div>
   <h3 className="font-heading text-xl text-gold break-words">{selected.name}</h3>
   {!share?<><p className="text-sm">Il giocatore riceverà una copia nella propria collezione. La tua carta resterà intatta. Il collegamento scade dopo 24 ore e può essere utilizzato una volta per account.</p><Button type="button" className="bg-gold text-obsidian w-full whitespace-normal" disabled={busy} onClick={create}>{busy?"CREAZIONE…":"CREA COLLEGAMENTO RICOMPENSA"}</Button></>:<>
    <div className="border border-gold-deep/50 p-3 space-y-2"><p className="text-gold font-heading text-lg"><CheckCircle2 className="inline w-5 h-5 mr-1"/> Ricompensa pronta</p><p className="text-sm text-muted-foreground">Invia solo ai giocatori desiderati: chi possiede il collegamento può ricevere la carta.</p><textarea aria-label="Collegamento della ricompensa" className={field+" min-h-[90px] text-sm break-all"} readOnly value={share.link} onFocus={e=>e.target.select()}/><div className="flex flex-wrap gap-2"><Button type="button" onClick={shareLink} className="bg-gold text-obsidian"><Share2 className="w-4 h-4 mr-1"/> CONDIVIDI</Button><Button type="button" variant="outline" onClick={copyLink}><Copy className="w-4 h-4 mr-1"/> COPIA</Button></div></div>
   </>}
  </>}
  {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
 </section>;
}
function ReceiveReward({initial}){
 const navigate=useNavigate();
 const [value,setValue]=React.useState(initial),[preview,setPreview]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState("");
 const [claimed,setClaimed]=React.useState(false);
 const lock=React.useRef(false),alive=React.useRef(true);
 React.useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const code=rewardCode(value);
 const check=async e=>{
  e.preventDefault();if(!code||lock.current)return;
  lock.current=true;setBusy(true);setError("");setClaimed(false);setPreview(null);
  try{const {data}=await api.post("/rewards/preview",{token:code},{timeout:15000});if(!data?.card?.id)throw Error("Risposta non valida");if(alive.current){setPreview({card:data.card,code});setClaimed(Boolean(data.already_received));}}
  catch(e){if(alive.current)setError(apiError(e,"Ricompensa non disponibile. Controlla il collegamento."));}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 };
 const claim=async()=>{
  if(!preview||lock.current||claimed)return;lock.current=true;setBusy(true);setError("");
  try{const {data}=await api.post("/rewards/claim",{token:preview.code},{timeout:15000});if(!data?.card?.id)throw Error("Risposta non valida");if(alive.current){setPreview({card:data.card,code:preview.code});setClaimed(true);toast.success("Ricompensa ricevuta!");}}
  catch(e){if(alive.current)setError(apiError(e,"Salvataggio non confermato. Puoi riprovare senza duplicare la carta."));}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 };
 return <section className={panel} data-testid="reward-receive">
  <h2 className="font-heading text-2xl text-gold">Ricevi una ricompensa</h2>
  <form className="space-y-2" onSubmit={check}>
   <label className="block text-sm text-gold">Collegamento del Master<textarea className={field+" min-h-[75px] text-sm"} value={value} onChange={e=>{setValue(e.target.value);setPreview(null);setClaimed(false);setError("");}} placeholder="Incolla il collegamento ricevuto…" maxLength={4096} disabled={busy}/></label>
   {value.trim()&&!code&&<p className="text-xs text-muted-foreground">Incolla un collegamento Ricompense di TomoForge valido.</p>}
   <Button type="submit" className="bg-gold text-obsidian" disabled={!code||busy}>{busy?"ATTENDI…":"APRI RICOMPENSA"}</Button>
  </form>
  {preview&&<div className="space-y-3">
   <div className="max-w-[300px] w-full mx-auto"><CardFront card={preview.card}/></div>
   <h3 className="font-heading text-xl text-gold break-words">{preview.card.name}</h3>
   {claimed?<div className="space-y-2"><p className="text-gold"><CheckCircle2 className="inline w-5 h-5 mr-1"/> La carta è nella tua collezione.</p><Button type="button" className="bg-gold text-obsidian" onClick={()=>navigate("/carta/"+encodeURIComponent(preview.card.id))}>APRI LA TUA CARTA</Button></div>:
    <><p className="text-sm text-muted-foreground">La carta sarà aggiunta al tuo account solo dopo la conferma.</p><Button className="bg-gold text-obsidian w-full" type="button" disabled={busy} onClick={claim}>{busy?"RICEZIONE…":"RICEVI LA CARTA"}</Button></>}
  </div>}
  {error&&<p role="alert" className="text-red-300 text-sm">{error}</p>}
 </section>;
}
export default function Rewards(){
 const location=useLocation(),navigate=useNavigate();
 const {user,loading,authError,checkAuth}=useAuth();
 const initial=rewardCode(location.hash);
 const [mode,setMode]=React.useState(()=>initial?"receive":new URLSearchParams(location.search).get("mode")==="send"?"send":"receive");
 return <div className="min-h-screen bg-obsidian">{user&&<Navbar/>}<main className="mx-auto max-w-4xl px-4 py-6 space-y-5">
  {user&&<button type="button" className="flex items-center gap-2 text-xs text-gold" onClick={()=>navigate("/collezione")}><ArrowLeft className="w-4 h-4"/> COLLEZIONE</button>}
  <header className="flex items-center gap-3"><Gift className="w-9 h-9 text-gold shrink-0"/><div><h1 className="font-heading text-3xl text-gold">Ricompense del Master</h1><p className="text-sm text-muted-foreground">Consegna le carte del bottino ai tuoi giocatori.</p></div></header>
  {loading&&!user?<p role="status">Apertura del tomo…</p>:!user?<section className={panel}><h2 className="font-heading text-xl text-gold">Accedi a TomoForge</h2><p className="text-sm">Dopo l’accesso, riapri il collegamento che hai ricevuto dal Master. La ricompensa verrà salvata nella tua collezione.</p>{authError?<Button type="button" onClick={checkAuth}>RIPROVA CONNESSIONE</Button>:<Button type="button" className="bg-gold text-obsidian" onClick={()=>navigate("/")}>ACCEDI</Button>}</section>:
   <><div className="grid grid-cols-2 gap-2"><Button type="button" variant={mode==="send"?"default":"outline"} onClick={()=>setMode("send")}>CONSEGNA</Button><Button type="button" variant={mode==="receive"?"default":"outline"} onClick={()=>setMode("receive")}>RICEVI</Button></div>{mode==="send"?<SendReward key={user.user_id}/>:<ReceiveReward key={user.user_id+":"+initial} initial={initial}/>}</>}
 </main></div>;
}
