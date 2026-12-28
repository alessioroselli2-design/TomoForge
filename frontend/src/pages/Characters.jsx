import React, { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Heart, Plus, Search, Shield, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { recentCards, characterSubtitle } from "@/lib/tomeOverview";

const displayNumber=value=>(typeof value==="string"||typeof value==="number")&&String(value).trim()?String(value):"—";

function CharacterEntry({card}) {
  const attrs=card.attributes||{};
  const id=encodeURIComponent(card.id);
  return (
    <article data-testid={"character-entry-"+card.id} className="min-w-0 border border-gold-deep/50 bg-gradient-to-br from-card to-[#21190f] p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center border border-gold-deep/60 bg-obsidian/80 text-gold"><UserRound className="h-6 w-6" strokeWidth={1.6}/></span>
        <div className="min-w-0 flex-1"><h2 className="font-heading text-2xl leading-tight text-gold break-words">{card.name||"Personaggio senza nome"}</h2><p className="mt-1 text-sm text-foreground/80 break-words">{characterSubtitle(card)}</p>{typeof attrs.sottoclasse==="string"&&attrs.sottoclasse.trim()&&<p className="mt-1 text-xs text-foreground/70 break-words">{attrs.sottoclasse}</p>}</div>
      </div>
      <dl className="mt-4 grid grid-cols-2 divide-x divide-gold-deep/30 border border-gold-deep/40 bg-obsidian/55">
        <div className="flex items-center gap-2 min-w-0 px-3 py-2"><Shield className="w-5 h-5 shrink-0 text-gold/80"/><div><dt className="text-xs text-foreground/70">CA</dt><dd className="font-heading text-xl leading-tight text-foreground">{displayNumber(attrs.classe_armatura)}</dd></div></div>
        <div className="flex items-center gap-2 min-w-0 px-3 py-2"><Heart className="w-5 h-5 shrink-0 text-red-300"/><div><dt className="text-xs text-foreground/70">PF {attrs.pf_attuali!==undefined&&attrs.pf_attuali!==null&&String(attrs.pf_attuali).trim()?"attuali / max":"massimi"}</dt><dd className="font-heading text-xl leading-tight text-foreground">{attrs.pf_attuali!==undefined&&attrs.pf_attuali!==null&&String(attrs.pf_attuali).trim()?displayNumber(attrs.pf_attuali)+" / ":""}{displayNumber(attrs.punti_ferita)}</dd></div></div>
      </dl>
      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
        <Link data-testid={"character-sheet-"+card.id} to={`/carta/${id}/scheda`} className="flex min-h-11 items-center justify-center gap-2 bg-gold px-3 text-center text-sm font-semibold text-obsidian hover:bg-gold-deep"><BookOpen className="w-4 h-4 shrink-0"/> Scheda <ArrowRight className="w-4 h-4 shrink-0"/></Link>
        <Link to={`/carta/${id}`} className="flex min-h-11 items-center justify-center border border-gold-deep/60 px-4 text-sm text-gold hover:bg-gold/10">Carta</Link>
      </div>
    </article>
  );
}

export default function Characters(){
  const {user}=useAuth();
  const owner=user?.user_id;
  const [snapshot,setSnapshot]=useState({owner:null,status:"loading",cards:[]});
  const [attempt,setAttempt]=useState(0);
  const [search,setSearch]=useState("");
  useEffect(()=>{
    if(!owner)return;
    const controller=new AbortController();
    setSnapshot(old=>old.owner===owner&&old.status==="ready"?old:{owner,status:"loading",cards:[]});
    api.get("/cards",{params:{type:"character"},timeout:15000,signal:controller.signal}).then(({data})=>{
      if(!Array.isArray(data))throw Error("Dati personaggi non validi");
      if(!controller.signal.aborted)setSnapshot({owner,status:"ready",cards:recentCards(data.filter(c=>c?.type==="character"),data.length)});
    }).catch(()=>{if(!controller.signal.aborted)setSnapshot({owner,status:"error",cards:[]})});
    return()=>controller.abort();
  },[owner,attempt]);
  const status=snapshot.owner===owner?snapshot.status:"loading";
  const cards=status==="ready"?snapshot.cards:[];
  const query=search.trim().toLocaleLowerCase("it");
  const visible=cards.filter(card=>!query||[card.name,characterSubtitle(card),card.attributes?.sottoclasse].some(v=>typeof v==="string"&&v.toLocaleLowerCase("it").includes(query)));
  return (
    <div className="min-h-screen bg-obsidian">
      <Navbar/>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gold-deep/35 pb-5">
          <div><h1 className="font-display tf-gold-text text-3xl sm:text-5xl">Personaggi</h1><p className="mt-2 text-sm text-foreground/75">Apri direttamente le schede e riprendi la partita.</p></div>
          <Link to="/crea?type=character" className="flex min-h-11 items-center justify-center gap-2 bg-gold px-4 font-label text-xs font-medium text-obsidian hover:bg-gold-deep"><Plus className="w-4 h-4"/> Nuovo personaggio</Link>
        </div>
        {status==="loading"?<p role="status" className="mt-6 border border-gold-deep/35 p-5 text-gold">Caricamento dei personaggi…</p>:
         status==="error"?<div role="alert" className="mt-6 border border-gold-deep/35 p-5"><p>Impossibile caricare i personaggi. Nessun dato è stato modificato.</p><button className="mt-3 min-h-11 border border-gold-deep/70 px-4 text-gold" onClick={()=>setAttempt(a=>a+1)}>Riprova</button></div>:
         <>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <label className="flex w-full max-w-sm items-center gap-2 border border-gold-deep/40 bg-card px-3 min-h-11"><Search className="w-4 h-4 shrink-0 text-gold"/><input aria-label="Cerca personaggi" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cerca nome o classe…" className="min-w-0 flex-1 bg-transparent py-2 outline-none text-base"/></label>
            <p className="text-sm text-foreground/75">{query?`${visible.length} di ${cards.length}`:`${cards.length}`} {cards.length===1?"personaggio":"personaggi"}</p>
          </div>
          {visible.length?<div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visible.map(card=><CharacterEntry card={card} key={card.id}/>)}</div>:
           <div className="mt-4 border border-dashed border-gold-deep/45 p-7 text-center"><UserRound className="w-8 h-8 mx-auto text-gold"/><h2 className="mt-3 font-heading text-2xl text-gold">{query?"Nessun personaggio trovato":"Il tuo gruppo è ancora vuoto"}</h2><p className="mt-1 text-sm text-foreground/75">{query?"Prova un altro nome o classe.":"Crea il tuo primo personaggio nella fucina."}</p>{!query&&<Link to="/crea?type=character" className="mt-4 inline-flex min-h-11 items-center bg-gold px-4 text-sm font-semibold text-obsidian">Crea personaggio</Link>}</div>}
         </>}
      </main>
    </div>
  )
}
