import React from "react";
import {useLocation,useNavigate,Link} from "react-router-dom";
import {Gift,ArrowLeft,Search,Copy,Share2,Shield,Sword,Package,CheckCircle2,LockKeyhole,Sparkles} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import {Button} from "@/components/ui/button";
import {CardFront} from "@/components/TradingCard";
import {api,artworkUrl} from "@/lib/api";
import {toast} from "sonner";
import {rewardCode,rewardLink,rewardCards,rememberPendingReward,clearPendingReward,rewardReturnPath,rewardLinkMode,readMysteryLedger,writeMysteryLedger,isSealedMystery} from "@/lib/rewardLinks";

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

const libraryTypes={weapon:"weapon",armor:"armor",shield:"armor",magic_item:"item"};
const itemKey=c=>c.kind+":"+c.id;
async function shareRewardLink(link, title, description){
 try{
  if(typeof navigator.share==="function"){await navigator.share({title,text:description,url:link});}
  else{await navigator.clipboard.writeText(link);toast.success("Collegamento copiato");}
 }catch(e){if(e?.name!=="AbortError")toast.error("Apri Mostra collegamenti e copia il collegamento manualmente.");}
}
async function copyRewardLink(link){
 try{await navigator.clipboard.writeText(link);toast.success("Collegamento copiato");}
 catch{toast.error("Apri Mostra collegamenti e copia il collegamento manualmente.");}
}
function MysteryLedger({rows,onRemove}){
 if(!rows.length)return null;
 return <details className={panel} data-testid="mystery-ledger">
  <summary className="cursor-pointer text-gold font-heading text-lg"><LockKeyhole className="inline w-5 h-5 mr-2"/> Misteri consegnati ({rows.length})</summary>
  <p className="text-sm text-muted-foreground">Solo per il Master: il registro rimane in questo browser. Conserva i collegamenti di rivelazione per usarli anche da un altro dispositivo. La consegna vale 24 ore; la rivelazione è valida un anno.</p>
  {rows.map(row=>{
   const live=Date.now()/1000<row.revealExpires,claimLive=Date.now()/1000<row.expires;
   const revealLink=rewardLink(window.location.origin,row.revealToken,"reveal"),claimLink=rewardLink(window.location.origin,row.token,"mystery");
   return <article key={row.token} className="border border-gold-deep/40 p-3 space-y-2 bg-obsidian/35">
    <div><h3 className="font-heading text-lg text-gold break-words">{row.title}</h3><p className="text-sm">Identità segreta: {row.sourceName}</p></div>
    {live?<Button type="button" className="bg-gold text-obsidian whitespace-normal w-full" onClick={()=>shareRewardLink(revealLink,"Rivelazione TomoForge","Il Master ha svelato il mistero della tua carta.")}><Sparkles className="w-4 h-4 mr-2"/> CONDIVIDI RIVELAZIONE</Button>:<p className="text-sm text-muted-foreground">Il link della rivelazione è scaduto.</p>}
    {claimLive&&<Button type="button" variant="outline" className="w-full" onClick={()=>shareRewardLink(claimLink,"Carta misteriosa TomoForge","Hai ricevuto una carta misteriosa dal Master.")}>CONDIVIDI DI NUOVO LA CONSEGNA</Button>}
    <details><summary className="cursor-pointer text-sm text-gold">Mostra collegamenti</summary>
     {live&&<div className="space-y-2 mt-2"><label className="block text-xs text-gold">Link privato di rivelazione<textarea aria-label="Link privato di rivelazione" readOnly value={revealLink} className={field+" text-sm min-h-[85px]"} onFocus={e=>e.target.select()}/></label><Button type="button" variant="outline" onClick={()=>copyRewardLink(revealLink)}>COPIA RIVELAZIONE</Button></div>}
     {claimLive&&<div className="space-y-2 mt-2"><label className="block text-xs text-gold">Link consegna<textarea aria-label="Link consegna misteriosa" readOnly value={claimLink} className={field+" text-sm min-h-[85px]"} onFocus={e=>e.target.select()}/></label><Button type="button" variant="outline" onClick={()=>copyRewardLink(claimLink)}>COPIA CONSEGNA</Button></div>}
    </details>
    <button type="button" className="text-xs text-muted-foreground min-h-9" onClick={()=>{if(window.confirm("Rimuovere il mistero dal registro di questo browser? Conserva prima il link di rivelazione."))onRemove(row.token);}}>Rimuovi dal registro</button>
   </article>;
  })}
 </details>;
}
function SendReward({userId}){
 const [source,setSource]=React.useState("library");
 const [cards,setCards]=React.useState([]),[status,setStatus]=React.useState("idle"),[retry,setRetry]=React.useState(0);
 const [search,setSearch]=React.useState(""),[category,setCategory]=React.useState("all"),[limit,setLimit]=React.useState(12);
 const [selected,setSelected]=React.useState([]),[share,setShare]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState("");
 const [mystery,setMystery]=React.useState(false),[title,setTitle]=React.useState("Oggetto misterioso"),[hint,setHint]=React.useState("");
 const [ledger,setLedger]=React.useState(()=>readMysteryLedger(userId)),[ledgerWarning,setLedgerWarning]=React.useState("");
 const maxSelected=mystery?1:5;
 const lock=React.useRef(false),alive=React.useRef(true);
 const librarySearch=source==="library"?search.trim():"",libraryCategory=source==="library"?category:"all";
 React.useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 React.useEffect(()=>{
  const controller=new AbortController();setCards([]);setStatus("loading");
  if(source==="library"&&librarySearch.length<2){setStatus("idle");return()=>controller.abort();}
  const run=async()=>{
   try{
    const options={signal:controller.signal,timeout:20000};
    const queryTypes=libraryCategory==="weapon"?"weapon":libraryCategory==="armor"?"armor,shield":libraryCategory==="item"?"magic_item":"weapon,armor,shield,magic_item";
    const {data}=source==="library"?await api.get("/library",{...options,params:{q:librarySearch,types:queryTypes,limit:30,include_unverified:false}}):await api.get("/cards",options);
    if(controller.signal.aborted)return;
    const rows=source==="library"?(data.records||[]).filter(r=>r.id&&r.name&&r.is_trusted!==false&&libraryTypes[r.reference_type]).map(r=>({kind:"library",id:r.id,name:r.name,type:libraryTypes[r.reference_type]})):rewardCards(data).map(c=>({...c,kind:"card"}));
    setCards(rows);setStatus("ready");
   }catch{if(!controller.signal.aborted)setStatus("error");}
  };
  const timer=setTimeout(run,source==="library"?300:0);
  return()=>{clearTimeout(timer);controller.abort();};
 },[source,librarySearch,libraryCategory,retry]);
 const visible=cards.filter(c=>(category==="all"||c.type===category)&&c.name.toLocaleLowerCase("it").includes(search.trim().toLocaleLowerCase("it")));
 const toggle=card=>{setSelected(items=>items.some(c=>itemKey(c)===itemKey(card))?items.filter(c=>itemKey(c)!==itemKey(card)):items.length<maxSelected?[...items,card]:items);setShare(null);setError("");};
 const create=async()=>{
  if(lock.current||!selected.length||(mystery&&(selected.length!==1||!title.trim())))return;
  lock.current=true;setBusy(true);setError("");
  try{
   const items=selected.map(({kind,id})=>({kind,id}));
   const {data}=await api.post(mystery?"/rewards/mystery/create":"/rewards/create",mystery?{item:items[0],title:title.trim(),hint:hint.trim()}:{items},{timeout:20000});
   if(!rewardCode(data?.token)||!Number.isFinite(data?.expires_at))throw Error("Risposta non valida");
   if(mystery){
    if(!rewardCode(data.reveal_token)||!Number.isFinite(data.reveal_expires_at))throw Error("Risposta non valida");
    const row={title:title.trim(),sourceName:selected[0].name,token:data.token,revealToken:data.reveal_token,expires:data.expires_at,revealExpires:data.reveal_expires_at};
    // Persist before the page is left; even if rendering is interrupted the
    // Master's separate release capability remains in the same browser.
    const next=[row,...readMysteryLedger(userId).filter(m=>m.token!==row.token)];
    const saved=writeMysteryLedger(userId,next);
    if(alive.current){setLedger(saved?next:[row,...ledger]);setLedgerWarning(saved?"":"Il browser non ha salvato il registro. Copia subito il link privato di rivelazione da Misteri consegnati.");}
   }
   if(alive.current)setShare({link:rewardLink(window.location.origin,data.token,mystery?"mystery":"receive"),mystery});
  }catch(e){if(alive.current)setError(apiError(e,"Non è stato possibile creare il collegamento. Riprova."));}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 };
 const shareLink=()=>shareRewardLink(share.link,share.mystery?"Carta misteriosa TomoForge":"Bottino TomoForge",share.mystery?"Hai ricevuto una carta misteriosa dal Master.":"Il Master ti ha assegnato un bottino!");
 const copyLink=()=>copyRewardLink(share.link);
 const removeMystery=token=>{const next=ledger.filter(row=>row.token!==token);if(writeMysteryLedger(userId,next)){setLedger(next);}else{setLedgerWarning("Non è stato possibile aggiornare il registro in questo browser.");}};
 return <><section className={panel} data-testid="reward-send">
  <h2 className="font-heading text-2xl text-gold">Prepara il bottino</h2>
  {!share&&<>
   <div className="grid grid-cols-2 gap-2">
    <Button type="button" disabled={busy} variant={!mystery?"default":"outline"} onClick={()=>setMystery(false)}>BOTTINO NORMALE</Button>
    <Button type="button" disabled={busy} variant={mystery?"default":"outline"} className="whitespace-normal" onClick={()=>{if(selected.length>1){setError("Scegli una sola carta per consegnare un mistero.");return;}setMystery(true);setError("");}}><LockKeyhole className="w-4 h-4 mr-1"/> MISTERIOSO</Button>
   </div>
   {mystery&&<p className="text-sm text-muted-foreground">Scegli una sola ricompensa. Il giocatore riceverà un sigillo misterioso senza conoscerne la vera identità.</p>}
   <div className="grid grid-cols-2 gap-2"><Button type="button" disabled={busy} variant={source==="library"?"default":"outline"} onClick={()=>{setSource("library");setLimit(12);}}>BIBLIOTECA</Button><Button type="button" disabled={busy} variant={source==="card"?"default":"outline"} onClick={()=>{setSource("card");setLimit(12);}}>COLLEZIONE</Button></div>
   <label className="flex items-center border border-border px-3 min-h-11 gap-2"><Search className="w-4 h-4 text-gold"/><input className="bg-transparent outline-none flex-1 min-w-0 text-base" aria-label="Cerca carte ricompensa" placeholder="Cerca arma, armatura, oggetto…" maxLength={120} value={search} disabled={busy} onChange={e=>{setSearch(e.target.value);setLimit(12);}}/></label>
   <select aria-label="Categoria ricompensa" className={field} disabled={busy} value={category} onChange={e=>{setCategory(e.target.value);setLimit(12);}}><option value="all">Tutte le ricompense</option><option value="weapon">Armi</option><option value="armor">Armature e scudi</option><option value="item">Oggetti</option></select>
   {source==="library"&&<p className="text-sm text-muted-foreground">Cerca nella biblioteca verificata. Non occorre forgiare le carte e non si usano crediti IA.</p>}
   {status==="loading"&&<p role="status">Ricerca…</p>}
   {status==="error"&&<div role="alert"><p>Risultati non disponibili.</p><Button variant="outline" type="button" onClick={()=>setRetry(r=>r+1)}>RIPROVA</Button></div>}
   {status==="ready"&&<>{!visible.length&&<p className="text-sm text-muted-foreground">Nessun risultato. Prova un altro nome o categoria.</p>}
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{visible.slice(0,limit).map(card=>{const chosen=selected.some(c=>itemKey(c)===itemKey(card));const Icon=icons[card.type]||Gift;return <button type="button" key={itemKey(card)} aria-pressed={chosen} disabled={busy||(!chosen&&selected.length>=maxSelected)} onClick={()=>toggle(card)} className={"text-left border p-2 min-w-0 disabled:opacity-50 "+(chosen?"border-gold bg-gold/10":"border-gold-deep/40 bg-obsidian/35")}>{source==="card"?<RewardThumb card={card}/>:<Icon className="w-6 h-6 text-gold mb-1"/>}<strong className="block mt-1 text-gold break-words">{card.name}</strong><span className="text-xs text-muted-foreground">{types[card.type]}{chosen?" · Selezionata":""}</span></button>;})}</div>{visible.length>limit&&<Button variant="outline" type="button" onClick={()=>setLimit(n=>n+12)}>MOSTRA ALTRI RISULTATI</Button>}</>}
  </>}
  <div className="border border-gold-deep/50 p-3 space-y-3">
   <h3 className="font-heading text-lg text-gold">Bottino selezionato ({selected.length}/{maxSelected})</h3>
   {!selected.length?<p className="text-sm text-muted-foreground">{mystery?"Seleziona una carta da mantenere segreta.":"Seleziona fino a 5 ricompense, anche da entrambe le fonti."}</p>:<ul className="space-y-2">{selected.map(c=><li key={itemKey(c)} className="flex items-center justify-between gap-2 border-b border-border pb-2"><span className="text-sm break-words">{c.name} <span className="text-xs text-muted-foreground">· {c.kind==="card"?"Collezione":"Biblioteca"}</span></span>{!share&&<button type="button" className="text-gold text-xs min-h-10 shrink-0" disabled={busy} onClick={()=>toggle(c)}>Rimuovi</button>}</li>)}</ul>}
   {mystery&&!share&&<div className="border border-gold-deep/40 p-3 space-y-2">
    <label className="block text-sm text-gold">Nome visibile al giocatore<input aria-label="Nome misterioso" value={title} disabled={busy} maxLength={80} onChange={e=>setTitle(e.target.value)} className={field} placeholder="Oggetto misterioso"/></label>
    <label className="block text-sm text-gold">Indizio pubblico (facoltativo)<textarea aria-label="Indizio pubblico" value={hint} disabled={busy} maxLength={360} onChange={e=>setHint(e.target.value)} className={field+" min-h-[75px]"} placeholder="Una tenue luce filtra tra le incisioni…"/></label>
    <p className="text-xs text-muted-foreground">Non inserire il vero nome o le proprietà segrete in questi campi.</p>
   </div>}
   {!share?<Button type="button" className="bg-gold text-obsidian w-full whitespace-normal" disabled={busy||!selected.length||(mystery&&!title.trim())} onClick={create}>{busy?"CREAZIONE…":mystery?"CREA CARTA MISTERIOSA":"CREA LINK DEL BOTTINO"}</Button>:<>
    <p className="text-gold"><CheckCircle2 className="inline w-5 h-5 mr-1"/> {share.mystery?"Mistero pronto":"Bottino pronto"}</p><p className="text-sm text-muted-foreground">Il link vale 24 ore, una volta per account. Invialo soltanto ai giocatori desiderati.</p>{share.mystery&&<p className="text-sm text-gold">Quando sarà il momento, apri Misteri consegnati per inviare la rivelazione. I poteri restano segreti fino ad allora.</p>}
    <div className="flex flex-wrap gap-2"><Button type="button" onClick={shareLink} className="bg-gold text-obsidian"><Share2 className="w-4 h-4 mr-1"/> CONDIVIDI LINK</Button><Button type="button" variant="outline" onClick={copyLink}><Copy className="w-4 h-4 mr-1"/> COPIA</Button></div>
    <details><summary className="text-gold cursor-pointer text-sm">Mostra collegamento</summary><textarea aria-label="Collegamento della ricompensa" className={field+" min-h-[90px] text-sm break-all"} readOnly value={share.link} onFocus={e=>e.target.select()}/></details>
    <Button type="button" variant="outline" onClick={()=>{setShare(null);setSelected([]);setError("");setTitle("Oggetto misterioso");setHint("");}}>NUOVO BOTTINO</Button>
   </>}
  </div>
  {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
 </section>{ledgerWarning&&<p role="alert" className="border border-gold-deep/50 p-3 text-sm text-gold">{ledgerWarning}</p>}<MysteryLedger rows={ledger} onRemove={removeMystery}/></>;
}
const responseCards=data=>Array.isArray(data?.cards)?data.cards:data?.card?[data.card]:[];
function ReceiveReward({initial,initialMode,returnPath}){
 const navigate=useNavigate();
 const [value,setValue]=React.useState(initial),[preview,setPreview]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState("");
 const [claimed,setClaimed]=React.useState(false);
 const lock=React.useRef(false),alive=React.useRef(true);
 const code=rewardCode(value);
 const currentMode=preview?.mode||initialMode||rewardLinkMode(value);
 const check=React.useCallback(async (token,mode="receive")=>{
  if(!token||lock.current)return;
  lock.current=true;setBusy(true);setError("");setClaimed(false);setPreview(null);
  try{const {data}=await api.post(mode==="reveal"?"/rewards/mystery/reveal-preview":mode==="mystery"?"/rewards/mystery/preview":"/rewards/preview",{token},{timeout:20000});const cards=responseCards(data);if(!cards.length||cards.some(c=>!c.id))throw Error("Risposta non valida");if(alive.current){setPreview({cards,code:token,mode});setClaimed(Boolean(data.already_received));}}
  catch(e){if(alive.current)setError(apiError(e,"Ricompensa non disponibile. Controlla il collegamento."));}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 },[]);
 React.useEffect(()=>{alive.current=true;if(initial){clearPendingReward(initial);check(initial,initialMode);}return()=>{alive.current=false;};},[initial,initialMode,check]);
 const claim=async()=>{
  if(!preview||lock.current||claimed)return;lock.current=true;setBusy(true);setError("");
  try{const {data}=await api.post(preview.mode==="reveal"?"/rewards/mystery/reveal":preview.mode==="mystery"?"/rewards/mystery/claim":"/rewards/claim",{token:preview.code},{timeout:20000});const cards=responseCards(data);if(!cards.length||cards.some(c=>!c.id))throw Error("Risposta non valida");if(alive.current){setPreview({cards,code:preview.code,mode:preview.mode});setClaimed(true);toast.success(preview.mode==="reveal"?"Mistero rivelato!":preview.mode==="mystery"?"Carta misteriosa ricevuta!":"Bottino ricevuto!");}}
  catch(e){if(alive.current)setError(apiError(e,"Salvataggio non confermato. Puoi riprovare senza duplicare le carte."));}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 };
 return <section className={panel} data-testid="reward-receive">
  <h2 className="font-heading text-2xl text-gold">{currentMode==="reveal"?(claimed?"Mistero rivelato":"Rivelazione del Master"):currentMode==="mystery"?(claimed?"Carta misteriosa ricevuta":"Carta misteriosa"):claimed?"Bottino ricevuto":"Il tuo bottino"}</h2>
  {!initial&&!preview&&<form className="space-y-2" onSubmit={e=>{e.preventDefault();check(code,rewardLinkMode(value));}}>
   <p className="text-sm text-muted-foreground">Apri direttamente il link ricevuto dal Master. In alternativa, puoi incollarlo qui.</p>
   <label className="block text-sm text-gold">Collegamento del Master<textarea className={field+" min-h-[75px] text-sm"} value={value} onChange={e=>{setValue(e.target.value);setError("");}} placeholder="Incolla il collegamento ricevuto…" maxLength={8192} disabled={busy}/></label>
   <Button type="submit" className="bg-gold text-obsidian" disabled={!code||busy}>APRI BOTTINO</Button>
  </form>}
  {busy&&!preview&&<p role="status">Apertura del bottino…</p>}
  {preview&&<div className="space-y-3">
   {currentMode==="reveal"&&!claimed&&<p className="text-sm text-gold"><Sparkles className="inline w-4 h-4 mr-1"/> Il Master ha svelato la vera identità. Conferma per trasformare la carta già ricevuta.</p>}
   {currentMode==="mystery"&&isSealedMystery(preview.cards[0])&&<p className="text-sm text-muted-foreground"><LockKeyhole className="inline w-4 h-4 mr-1"/> La vera natura della carta resterà nascosta finché il Master non ti invierà la rivelazione.</p>}
   {preview.cards.length===1?<div className="space-y-2"><div className="max-w-[280px] w-full mx-auto"><CardFront card={preview.cards[0]}/></div><h3 className="font-heading text-lg text-gold text-center break-words">{preview.cards[0].name}</h3>{claimed&&<Button type="button" variant="outline" className="w-full" onClick={()=>navigate("/carta/"+encodeURIComponent(preview.cards[0].id))}>APRI CARTA</Button>}</div>:
    <div className="divide-y divide-border border border-gold-deep/40">{preview.cards.map(card=>{const Icon=icons[card.type]||Gift;return <div key={card.id} className="p-3"><div className="flex items-center gap-3"><Icon className="w-5 h-5 text-gold shrink-0"/><div className="min-w-0 flex-1"><h3 className="font-heading text-lg text-gold break-words">{card.name}</h3><span className="text-xs text-muted-foreground">{types[card.type]}</span></div>{claimed&&<Button type="button" variant="outline" onClick={()=>navigate("/carta/"+encodeURIComponent(card.id))}>APRI</Button>}</div>{!claimed&&<details className="mt-1"><summary className="text-xs text-gold cursor-pointer">Anteprima carta</summary><div className="max-w-[280px] w-full mx-auto mt-2"><CardFront card={card}/></div></details>}</div>;})}</div>}
   {claimed?<div className="space-y-2"><p className="text-gold"><CheckCircle2 className="inline w-5 h-5 mr-1"/> {currentMode==="reveal"?"La carta originale è stata rivelata, senza crearne un’altra.":currentMode==="mystery"?"La carta è nella tua collezione.":"Il bottino è stato aggiunto alla tua collezione."}</p><Button type="button" className="bg-gold text-obsidian w-full" onClick={()=>navigate(returnPath)}>{returnPath.startsWith("/carta/")?"TORNA ALLA SCHEDA":"VAI ALLA CAMPAGNA"}</Button></div>:
    <Button className="bg-gold text-obsidian w-full" type="button" disabled={busy} onClick={claim}>{busy?"ATTENDI…":currentMode==="reveal"?"RIVELA LA CARTA":currentMode==="mystery"?"RITIRA CARTA MISTERIOSA":"RITIRA BOTTINO"}</Button>}
  </div>}
  {error&&<><p role="alert" className="text-red-300 text-sm">{error}</p>{initial&&!preview&&<Button type="button" variant="outline" disabled={busy} onClick={()=>check(initial,initialMode)}>RIPROVA</Button>}</>}
 </section>;
}
export default function Rewards(){
 const location=useLocation(),navigate=useNavigate();
 const {user,loading,authError,checkAuth}=useAuth();
 const initial=rewardCode(location.hash);
 const params=new URLSearchParams(location.search);
 const mode=!initial&&params.get("mode")==="send"?"send":"receive";
 const initialMode=initial&&["mystery","reveal"].includes(params.get("mode"))?params.get("mode"):undefined;
 const back=mode==="send"?"/dungeon-master":rewardReturnPath(params.get("from"));
 const [authMessage,setAuthMessage]=React.useState("");
 return <div className="min-h-screen bg-obsidian">{user&&<Navbar/>}<main className="mx-auto max-w-4xl px-4 py-6 space-y-5">
  {user&&<button type="button" className="flex items-center gap-2 text-xs text-gold" onClick={()=>navigate(back)}><ArrowLeft className="w-4 h-4"/> {mode==="send"?"DUNGEON MASTER":back.startsWith("/carta/")?"SCHEDA PERSONAGGIO":"CAMPAGNE"}</button>}
  <header className="flex items-center gap-3"><Gift className="w-9 h-9 text-gold shrink-0"/><div><h1 className="font-heading text-3xl text-gold">Ricompense del Master</h1></div></header>
  {loading&&!user?<p role="status">Apertura del tomo…</p>:!user?<section className={panel}><h2 className="font-heading text-xl text-gold">Accedi a TomoForge</h2><p className="text-sm">{initial?"Accedi per aprire il bottino ricevuto. Tornerai qui automaticamente.":"Accedi per continuare."}</p>{authError?<Button type="button" onClick={checkAuth}>RIPROVA CONNESSIONE</Button>:<Button type="button" className="bg-gold text-obsidian" onClick={()=>{if(initial&&!rememberPendingReward(initial,initialMode)){setAuthMessage("Il browser non consente di conservare il collegamento. Dopo l’accesso, riaprilo dal messaggio del Master.");return;}navigate("/");}}>ACCEDI</Button>}{authMessage&&<><p role="alert" className="text-sm">{authMessage}</p><Link to="/" className="text-gold underline">Vai all’accesso</Link></>}</section>:
   mode==="send"?<SendReward key={user.user_id} userId={user.user_id}/>:<ReceiveReward key={user.user_id+":"+initial+":"+initialMode} initial={initial} initialMode={initialMode} returnPath={back}/>}
 </main></div>;
}
