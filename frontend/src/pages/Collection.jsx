import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Plus, Printer, Compass, Check, CheckCheck, Layers, RotateCw, X, Loader2, Wand2, Sparkles, FileText } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { CARD_TYPES } from "@/lib/cardTypes";
import Navbar from "@/components/Navbar";
import { CardFront } from "@/components/TradingCard";
import {PersonalDecksPanel,usePersonalDecks} from "@/components/PersonalDecks";
import {deckCards,changeDeck,availableDeckCards,mergeDeckSelection} from "@/lib/personalDecks";
import LibraryCoverageReadiness from "@/components/LibraryCoverageReadiness";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/context/AuthContext";
import { getPrintSheetPositions, PRINT_FORMATS, setA4PrintPreferences } from "@/lib/printFormats";

const EMPTY_IMG = "https://images.pexels.com/photos/7978240/pexels-photo-7978240.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";

// Keep the last successful collection in memory only, scoped to the authenticated owner.
let collectionCache = { owner: null, entries: new Map() };
function cachedCards(owner, key) {
  if (!owner) return undefined;
  if (collectionCache.owner !== owner) collectionCache = { owner, entries: new Map() };
  return collectionCache.entries.get(key);
}
export function DeferredCard({card}){
 const host=useRef(null);
 const [visible,setVisible]=useState(()=>typeof IntersectionObserver==="undefined");
 useEffect(()=>{
  if(!host.current || typeof IntersectionObserver === "undefined")return;
  const observer=new IntersectionObserver(entries=>{
   setVisible(entries.some(entry=>entry.isIntersecting));
  },{rootMargin:"320px"});
  observer.observe(host.current);
  return()=>observer.disconnect();
 },[]);
 return <div ref={host} className="w-full h-full">{visible?<CardFront card={card}/>:<div aria-hidden="true" className="w-full h-full bg-card border border-gold-deep/30"/>}</div>;
}
export default function Collection() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { user } = useAuth();
  const owner = user?.user_id;
  const [cards, setCards] = useState(() => cachedCards(owner, JSON.stringify(["all", ""])) || []);
  const [loading, setLoading] = useState(() => !cachedCards(owner, JSON.stringify(["all", ""])));
  const [libraryBlockers, setLibraryBlockers] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState("all");
  const [deckPanel,setDeckPanel]=useState(false);
  const [offlineProgress,setOfflineProgress]=useState(null);
  const offlineBusy=useRef(false);
  const [activeDeckId,setActiveDeckId]=useState(null);
  const [addingDeckId,setAddingDeckId]=useState(null);
  const gridRef=useRef(null);
  const deckStore=usePersonalDecks(owner);
  const activeDeck=deckStore.decks.find(d=>d.id===activeDeckId);
  const addingDeck=deckStore.decks.find(d=>d.id===addingDeckId);
  const [loadedKey,setLoadedKey]=useState(null);
  const [search, setSearch] = useState("");
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState([]);
  const [exporting, setExporting] = useState(false);
  const [exportingPress, setExportingPress] = useState(false);
  const [progress, setProgress] = useState(0);
  const [format, setFormat] = useState("standard");
  const [includeBack, setIncludeBack] = useState(true);
  const cardRefs = useRef({});
  const sheetContainerRef = useRef(null);

  const toggleSelect = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const visibleCards=addingDeck?availableDeckCards(cards,addingDeck):deckCards(cards,activeDeck);
  const selectAll = () => {if(!exporting)setSelected(prev=>addingDeck?mergeDeckSelection(prev,visibleCards):visibleCards.map(c=>c.id));};

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelected([]);
  };

  const chosenCards = visibleCards.filter((c) => selected.includes(c.id));
  const currentKey=JSON.stringify([owner,filter,search.trim()]);
  const readyToPrint=!loading&&!loadFailed&&loadedKey===currentKey;
  const openDeck=id=>{setAddingDeckId(null);setActiveDeckId(id);setFilter("all");setSearch("");exitSelectMode();};
  const startAdd=deck=>{setActiveDeckId(null);setAddingDeckId(deck.id);setFilter("all");setSearch("");setSelected([]);setSelectMode(true);};
  const confirmAdd=()=>{if(!addingDeck||!selected.length||!readyToPrint)return;const id=addingDeck.id;if(deckStore.update(ds=>changeDeck(ds,id,{add:selected}))){toast.success("Carte aggiunte al mazzo");openDeck(id);}};
  useEffect(()=>{if(addingDeckId)gridRef.current?.scrollIntoView?.({behavior:"smooth",block:"start"});},[addingDeckId]);
  const downloadOffline=async deck=>{if(offlineBusy.current)return;offlineBusy.current=true;setOfflineProgress({done:0,total:deck.cardIds.length});try{const {downloadDeckOffline}=await import("@/components/OfflineDeckDownload");await downloadDeckOffline(owner,deck,(done,total)=>setOfflineProgress({done,total}));toast.success("Mazzo disponibile offline");}catch(e){toast.error(e?.message||"Scaricamento offline non riuscito");}finally{offlineBusy.current=false;setOfflineProgress(null);}};
  const printDeck=deck=>{setActiveDeckId(deck.id);setFilter("all");setSearch("");setSelectMode(true);setSelected(deck.cardIds);};
  useEffect(()=>{setActiveDeckId(null);setAddingDeckId(null);setSelected([]);setSelectMode(false);},[owner]);
  const totalSteps = chosenCards.length * (exportingPress || includeBack ? 2 : 1);
  const perPage = PRINT_FORMATS[format].cols * PRINT_FORMATS[format].rows;

  const openCoverageReviews = useCallback((types, sourceFilename) => {
    const params = new URLSearchParams({
      types,
      ...(sourceFilename ? { source: sourceFilename } : {}),
    });
    navigate(`/revisioni?${params.toString()}`);
  },[navigate]);

  const exportPressDeck = async () => {
    if (!chosenCards.length || exporting || !readyToPrint) return;
    setExporting(true);
    setExportingPress(true);
    setProgress(0);
    try {
      const [{default:jsPDF},{PRESS_SPEC,addPressCardPages}]=await Promise.all([import("jspdf"),import("@/lib/pressExport")]);
      const pdf = new jsPDF({orientation:"portrait",unit:"mm",format:[PRESS_SPEC.pageWidth,PRESS_SPEC.pageHeight],compress:true});
      for (let i=0;i<chosenCards.length;i++) {
        const card=chosenCards[i], el=cardRefs.current[card.id];
        if (!el) throw new Error("Anteprima di stampa non disponibile");
        await addPressCardPages(pdf,el,card,{first:i===0});
        setProgress((i+1)*2);
      }
      pdf.save("tomeforge-mazzo-tipografia.pdf");
      toast.success(`PDF tipografia: ${chosenCards.length} carte`);
      exitSelectMode();
    } catch (e) { toast.error(e?.message?.startsWith("Artwork non disponibile:")?e.message:"Generazione mazzo tipografia fallita"); }
    finally { setExporting(false); setExportingPress(false); setProgress(0); }
  };

  const exportPrintSheet = async () => {
    if (!readyToPrint || exporting) return;
    if (!chosenCards.length) {
      toast.error("Seleziona almeno una carta");
      return;
    }
    setExporting(true);
    const { w: cardW, h: cardH, cols, rows } = PRINT_FORMATS[format];
    const perPage = cols * rows;
    try {
      const [{default:jsPDF},{addPrintSheetCard}]=await Promise.all([import("jspdf"),import("@/lib/cardExport")]);
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      setA4PrintPreferences(pdf,includeBack);
      const pages = Math.ceil(chosenCards.length / perPage);
      let step = 0;
      let firstPage = true;

      for (let p = 0; p < pages; p++) {
        const group = chosenCards.slice(p * perPage, (p + 1) * perPage);
        if (!firstPage) pdf.addPage();
        firstPage = false;
        // Front page
        for (let i = 0; i < group.length; i++) {
          step += 1; setProgress(step);
          const el = cardRefs.current[group[i].id];
          if (!el) throw new Error("Anteprima di stampa non disponibile");
           const { x, y } = getPrintSheetPositions(format, group.length)[i];
           await addPrintSheetCard(pdf, el, group[i], { x, y, w: cardW, h: cardH });
        }
        // Mirrored back page for duplex printing
        if (includeBack) {
          pdf.addPage();
          for (let i = 0; i < group.length; i++) {
            step += 1; setProgress(step);
             const { x, y } = getPrintSheetPositions(format, group.length, true)[i];
             await addPrintSheetCard(pdf, null, group[i], { x, y, w: cardW, h: cardH }, true);
          }
        }
      }
      pdf.save(includeBack?"tomeforge-a4-fronte-retro.pdf":"tomeforge-a4-solo-fronte.pdf");
      toast.success(`Foglio pronto: ${chosenCards.length} carte`);
      exitSelectMode();
    } catch (e) {
      toast.error(e?.message?.startsWith("Artwork non disponibile:")?e.message:"Generazione foglio fallita");
    } finally {
      setExporting(false);
      setProgress(0);
    }
  };

  const load = useCallback(async (signal) => {
    const cacheKey = JSON.stringify([filter, search.trim()]);
    const cached = cachedCards(owner, cacheKey);
    setLoadedKey(null);
    if (cached) setCards(cached);
    else setCards([]);
    setLoading(!cached);
    setLoadFailed(false);
    try {
      const params = {};
      if (filter !== "all") params.type = filter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/cards", { params, signal,timeout:15000 });
      if(!signal.aborted) {
        if (owner && collectionCache.owner === owner) {
          if (collectionCache.entries.size >= 8) collectionCache.entries.clear();
          collectionCache.entries.set(cacheKey, res.data);
        }
        setCards(res.data);
        setLoadedKey(JSON.stringify([owner,filter,search.trim()]));
      }
    } catch (e) {
      if(!signal.aborted) {
        setLoadFailed(!cached);
        toast.error("Impossibile aggiornare la collezione");
      }
    } finally {
      if(!signal.aborted)setLoading(false);
    }
  }, [filter, search, owner]);

  useEffect(() => {
    const controller=new AbortController();
    const t=setTimeout(()=>load(controller.signal),search.trim()?250:0);
    return()=>{clearTimeout(t);controller.abort();};
  }, [load,search,reloadKey]);

  return (
    <div className="min-h-screen bg-obsidian">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <p className="font-label text-xs tracking-[0.3em] text-gold/70 mb-2">IL TUO GRIMORIO</p>
          <h1 className="font-display text-4xl sm:text-5xl tf-gold-text tf-title-3d">{t("collection")}</h1>
        </motion.div>

        <Button data-testid="collection-campaigns" variant="outline" className="mt-4 mr-2 rounded-none border-gold-deep/50 text-gold font-label text-xs" onClick={()=>navigate("/campagne")}><Compass className="w-4 h-4 mr-2"/> CAMPAGNE</Button>
        <Button data-testid="collection-gallery" variant="outline" className="mt-4 rounded-none border-gold-deep/50 text-gold font-label text-xs" onClick={()=>navigate("/galleria")}>GALLERIA ARTWORK</Button>
        <Button data-testid="toggle-decks" variant="outline" className="mt-4 ml-2 rounded-none border-gold-deep/50 text-gold font-label text-xs" onClick={()=>setDeckPanel(v=>!v)} disabled={exporting}><Layers className="w-4 h-4 mr-2"/> I MIEI MAZZI</Button>
        <a href="/offline.html" data-testid="offline-reader" className="inline-flex items-center mt-4 ml-2 border border-gold-deep/50 px-3 py-2 text-gold font-label text-xs">MAZZI OFFLINE</a>
        {offlineProgress&&<div role="status" className="mt-4 border border-gold-deep/50 p-3 text-gold">Scaricamento mazzo: {offlineProgress.done}/{offlineProgress.total} carte. Mantieni aperta questa pagina.</div>}
        {deckPanel&&!addingDeck&&<PersonalDecksPanel store={deckStore} activeId={activeDeckId} onOpen={openDeck} onPrint={printDeck} onAdd={startAdd} onOffline={downloadOffline} onSelect={()=>setSelectMode(true)} onRemoveSelection={()=>setSelected([])} selectedIds={chosenCards.map(c=>c.id)} disabled={exporting||!!offlineProgress||!readyToPrint}/>}
        {activeDeck&&<div className="mt-4 flex flex-wrap items-center gap-2 text-gold"><strong>MAZZO: {activeDeck.name}</strong><Button type="button" variant="outline" size="sm" onClick={()=>openDeck(null)} disabled={exporting}>MOSTRA TUTTE</Button>{readyToPrint&&filter==="all"&&!search.trim()&&visibleCards.length<activeDeck.cardIds.length&&<p className="w-full text-xs text-muted-foreground">Alcune carte non sono più disponibili nella collezione. La stampa usa soltanto quelle presenti.</p>}</div>}
        {!addingDeck&&<section className="mt-6 border border-gold-deep/40 bg-card/65 p-5 sm:p-6" aria-label="Azioni rapide">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-label text-[10px] tracking-[0.25em] text-gold/70">IL LABORATORIO DEL TOMO</p>
              <h2 className="mt-1 font-heading text-2xl text-foreground sm:text-3xl">Dall’idea alla carta stampata.</h2>
              <p className="mt-2 max-w-2xl font-body text-sm leading-relaxed text-muted-foreground">
                Crea una nuova leggenda, evoca il contenuto con l’AI o prepara subito il tuo prossimo foglio A4.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-5 border-t border-border/70 pt-3 font-label text-[10px] tracking-widest text-muted-foreground lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <span><strong className="block text-lg text-gold">{loading || loadFailed ? "—" : visibleCards.length}</strong> CARTE</span>
              <span><strong className="block text-lg text-gold">{loading || loadFailed ? "—" : new Set(visibleCards.map((card) => card.type)).size}</strong> TIPI</span>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-4">
            <button data-testid="quick-create" onClick={() => navigate("/crea")}
              className="group flex items-center justify-between border border-gold-deep/50 bg-obsidian/50 px-4 py-3 text-left transition-colors hover:border-gold hover:bg-gold/10">
              <span><strong className="block font-label text-[11px] tracking-widest text-gold">FORGIA UNA CARTA</strong><small className="mt-1 block font-body text-xs text-muted-foreground">Parti da un tipo e dai vita all’idea.</small></span>
              <Plus className="h-5 w-5 text-gold transition-transform group-hover:rotate-90" />
            </button>
            <button data-testid="quick-ai" onClick={() => navigate("/crea")}
              className="group flex items-center justify-between border border-gold-deep/50 bg-obsidian/50 px-4 py-3 text-left transition-colors hover:border-gold hover:bg-gold/10">
              <span><strong className="block font-label text-[11px] tracking-widest text-gold">EVOCA CON L’AI</strong><small className="mt-1 block font-body text-xs text-muted-foreground">Contenuto e artwork in un solo laboratorio.</small></span>
              <Wand2 className="h-5 w-5 text-gold transition-transform group-hover:-rotate-12" />
            </button>
            <button data-testid="quick-character" onClick={() => navigate("/crea?type=character")}
              className="group flex items-center justify-between border border-sky-700/50 bg-sky-950/20 px-4 py-3 text-left transition-colors hover:border-sky-300 hover:bg-sky-900/30">
              <span><strong className="block font-label text-[11px] tracking-widest text-sky-200">CREA PERSONAGGIO</strong><small className="mt-1 block font-body text-xs text-muted-foreground">Salva i dati per carta e scheda.</small></span>
              <FileText className="h-5 w-5 text-sky-200 transition-transform group-hover:scale-110" />
            </button>
            <button data-testid="quick-print" onClick={() => setSelectMode(true)}
              className="group flex items-center justify-between border border-gold-deep/50 bg-obsidian/50 px-4 py-3 text-left transition-colors hover:border-gold hover:bg-gold/10">
              <span><strong className="block font-label text-[11px] tracking-widest text-gold">PREPARA LA STAMPA</strong><small className="mt-1 block font-body text-xs text-muted-foreground">Scegli carte, formato e retro A4.</small></span>
              <Printer className="h-5 w-5 text-gold transition-transform group-hover:-translate-y-1" />
            </button>
          </div>
        </section>}

                {/* Controls */}
        {addingDeck&&<div ref={gridRef} className="mt-6 scroll-mt-24 border border-gold-deep/50 bg-card p-4 space-y-3" data-testid="deck-add-mode"><h2 className="font-heading text-xl text-gold">Aggiungi carte a {addingDeck.name}</h2><p className="text-sm text-muted-foreground">Tocca le carte da aggiungere. Puoi cambiare categoria o cercare per nome senza perdere la selezione. Le carte già nel mazzo non sono mostrate.</p><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={()=>openDeck(addingDeck.id)}>ANNULLA</Button><Button type="button" data-testid="confirm-deck-add-top" disabled={!selected.length||!readyToPrint} onClick={confirmAdd} className="bg-gold text-obsidian">CONFERMA AGGIUNTA ({selected.length})</Button></div></div>}
        <div className="mt-8 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input data-testid="search-input" value={search} disabled={exporting} onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca per nome…"
              className="pl-9 bg-input border-border rounded-none font-body focus-visible:ring-gold" />
          </div>
          {!addingDeck&&<div className="flex flex-wrap items-center gap-2">
            <Button data-testid="collection-create" onClick={() => navigate("/crea")}
              className="rounded-none bg-gold text-obsidian hover:bg-gold-deep font-label text-[11px] tracking-widest h-9 transition-colors">
              <Plus className="w-4 h-4 mr-1.5" /> NUOVA CARTA
            </Button>
            {!selectMode&&!exporting&&<Button data-testid="dm-mode" onClick={()=>navigate("/dungeon-master")} variant="outline" className="rounded-none border-gold-deep/50 text-gold font-label text-[11px] h-9">DUNGEON MASTER</Button>}
            {!selectMode&&!exporting&&<Button data-testid="batch-create" onClick={()=>navigate("/creazione-multipla")} variant="outline" className="rounded-none border-gold-deep/50 text-gold font-label text-[11px] h-9">CREA PIÙ CARTE</Button>}
            {!selectMode ? (
              <Button data-testid="print-sheet-toggle" onClick={() => setSelectMode(true)} variant="outline"
                className="rounded-none border-gold-deep/50 bg-transparent text-gold hover:bg-secondary font-label text-[11px] tracking-widest h-9 transition-colors">
                <Printer className="w-4 h-4 mr-1.5" /> {t("printSheet").toUpperCase()}
              </Button>
            ) : (
              <Button data-testid="print-sheet-cancel" disabled={exporting} onClick={exitSelectMode} variant="outline"
                className="rounded-none border-border bg-transparent text-muted-foreground hover:text-crimson font-label text-[11px] tracking-widest h-9 transition-colors">
                <X className="w-4 h-4 mr-1.5" /> ANNULLA
              </Button>
            )}
          </div>}
        </div>

        {addingDeck&&<div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!readyToPrint} onClick={selectAll}>SELEZIONA TUTTE VISIBILI</Button><Button size="sm" variant="outline" onClick={()=>setSelected([])}>AZZERA SELEZIONE</Button></div>}
        {selectMode && !addingDeck && (
          <div data-testid="select-hint" className="mt-3 border border-gold-deep/40 bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-body text-sm text-foreground/80">
                Tocca le carte da includere · <span className="text-gold">{chosenCards.length}</span> selezionate
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" data-testid="select-all-btn" onClick={selectAll}
                  className="rounded-none border-gold-deep/50 bg-transparent text-gold hover:bg-secondary font-label text-[10px] tracking-widest h-8 transition-colors">
                  <CheckCheck className="w-3.5 h-3.5 mr-1" /> {t("selectAll").toUpperCase()}
                </Button>
                <Button size="sm" variant="outline" data-testid="deselect-all-btn" disabled={exporting} onClick={() => setSelected([])}
                  className="rounded-none border-border bg-transparent text-muted-foreground hover:text-crimson font-label text-[10px] tracking-widest h-8 transition-colors">
                  <X className="w-3.5 h-3.5 mr-1" /> {t("deselectAll").toUpperCase()}
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 border-t border-border/50">
              <div className="flex items-center gap-2 pt-2">
                <span className="font-label text-[10px] tracking-widest text-gold/70 flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {t("format").toUpperCase()}</span>
                {Object.entries(PRINT_FORMATS).map(([id, f]) => (
                  <button key={id} data-testid={`format-${id}`} onClick={() => setFormat(id)}
                    className={`px-3 py-1 rounded-none border font-label text-[10px] tracking-widest uppercase transition-colors ${format === id ? "bg-gold text-obsidian border-gold" : "border-border text-muted-foreground hover:text-gold hover:border-gold-deep"}`}>
                    {f.label} <span className="opacity-60">{f.cols * f.rows}/pag</span>
                  </button>
                ))}
              </div>
              <button data-testid="include-back-toggle" onClick={() => setIncludeBack((v) => !v)}
                className={`mt-2 flex items-center gap-2 px-3 py-1 rounded-none border font-label text-[10px] tracking-widest uppercase transition-colors ${includeBack ? "bg-gold text-obsidian border-gold" : "border-border text-muted-foreground hover:text-gold hover:border-gold-deep"}`}>
                <RotateCw className="w-3.5 h-3.5" /> {includeBack ? "FRONTE/RETRO ATTIVO" : "SOLO FRONTE"}
              </button>
            </div>
            <div className="border-t border-border/40 pt-3 space-y-2">
              <Button data-testid="export-press-deck-btn" onClick={exportPressDeck} disabled={exporting || !chosenCards.length || !readyToPrint} variant="outline"
                className="w-full justify-start rounded-none border-gold-deep/50 text-gold font-label text-[11px]">
                <FileText className="w-4 h-4 mr-2" /> {exportingPress ? `TIPOGRAFIA ${progress}/${totalSteps}` : "ESPORTA MAZZO PER TIPOGRAFIA"}
              </Button>
              <p className="font-body text-xs text-muted-foreground">PDF RGB, una pagina per faccia, fronte/retro in coppia. Taglio Standard 63,5 × 88,9 mm, abbondanza 3 mm; indipendente dalle impostazioni A4. Confermare profilo colore, raggio angoli e specifiche con la tipografia.</p>
            </div>
            <p className="font-body text-xs text-muted-foreground/80 border-t border-border/40 pt-2">
              Il PDF mantiene le dimensioni fisiche selezionate: {PRINT_FORMATS[format].cols}×{PRINT_FORMATS[format].rows} carte per A4.
              {chosenCards.length < perPage && " Le posizioni non selezionate restano bianche: seleziona altre carte per riempire la griglia."}
              {includeBack && " Stampa sullo stesso foglio: fronte/retro, lato lungo, scala 100% (dimensioni effettive), senza adattamento alla pagina. Le pagine sono accoppiate e le posizioni dei dorsi speculari; verifica la registrazione della stampante con una prova."}
            </p>
          </div>
        )}

        {/* Type filters */}
        <div className="mt-4 flex flex-wrap gap-2">
          <FilterChip active={filter === "all"} onClick={() => {if(!exporting)setFilter("all");}} label="Tutte" testid="filter-all" />
          {CARD_TYPES.map((t) => (
            <FilterChip key={t.id} active={filter === t.id} onClick={() => {if(!exporting)setFilter(t.id);}} label={t.label} Icon={t.icon} testid={`filter-${t.id}`} />
          ))}
        </div>

        {/* Grid */}
        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-card border border-border animate-pulse" style={{ aspectRatio: "2.5/3.5" }} />
              ))}
            </div>
          ) : loadFailed ? (
            <div role="alert" className="border border-gold-deep/40 bg-card p-5">
              <p>Collezione temporaneamente non disponibile. Le carte salvate non sono state cancellate.</p>
              <Button onClick={() => setReloadKey((key) => key + 1)} variant="outline" className="mt-3">RIPROVA</Button>
            </div>
          ) : visibleCards.length === 0 ? (
            addingDeck?<div className="p-6 border border-gold-deep/40 text-muted-foreground">Nessun’altra carta da aggiungere con questi filtri.</div>:activeDeck?<div className="p-6 border border-gold-deep/40 text-muted-foreground">Nessuna carta nel mazzo con questi filtri. Torna alla collezione, seleziona le carte e aggiungile dal pannello dei mazzi.</div>:<EmptyState navigate={navigate} search={search} filter={filter} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
              {visibleCards.map((card, i) => {
                const isSel = selected.includes(card.id);
                return (
                  <motion.button
                    key={card.id}
                    data-testid={`card-${card.id}`}
                    disabled={exporting||!!addingDeck&&!readyToPrint}
                    aria-pressed={selectMode?isSel:undefined}
                    onClick={() => (selectMode ? toggleSelect(card.id) : navigate(`/carta/${card.id}`))}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: Math.min(i * 0.04, 0.5) }}
                    whileHover={{ y: -6 }}
                    className="text-left group relative touch-manipulation"
                    style={{ aspectRatio: "2.5/3.5" }}
                  >
                    <div className={`w-full h-full transition-shadow duration-300 group-hover:shadow-[0_14px_40px_-8px_rgba(212,175,55,0.35)] ${selectMode && isSel ? "ring-2 ring-gold" : ""} ${selectMode && !isSel ? "opacity-70" : ""}`}>
                      <DeferredCard card={card} />
                    </div>
                    {selectMode && (
                      <div className={`absolute top-2 right-2 w-7 h-7 flex items-center justify-center border-2 transition-colors ${isSel ? "bg-gold border-gold" : "bg-obsidian/70 border-gold-deep/60"}`}>
                        {isSel && <Check className="w-4 h-4 text-obsidian" />}
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
        {user?.is_premium && (
          <section className="mt-6" aria-label="Stato della biblioteca privata">
            {/* Compact blocker summary — visible once coverage data has loaded */}
            {libraryBlockers !== null && (libraryBlockers.to_review > 0 || libraryBlockers.translation_pending > 0 || libraryBlockers.missing > 0) && (
              <div
                data-testid="library-blocker-summary"
                className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 border border-amber-700/45 bg-amber-950/15 px-4 py-2.5"
              >
                <span className="font-label text-[9px] tracking-widest text-amber-300">BIBLIOTECA NON ANCORA COMPLETA</span>
                {libraryBlockers.to_review > 0 && (
                  <span className="font-body text-[11px] text-amber-200">{libraryBlockers.to_review} da rivedere</span>
                )}
                {libraryBlockers.translation_pending > 0 && (
                  <span className="font-body text-[11px] text-amber-200">{libraryBlockers.translation_pending} traduzion{libraryBlockers.translation_pending === 1 ? "e" : "i"} in sospeso</span>
                )}
                {libraryBlockers.missing > 0 && (
                  <span className="font-body text-[11px] text-amber-200">{libraryBlockers.missing} categor{libraryBlockers.missing === 1 ? "ia" : "ie"} senza record</span>
                )}
              </div>
            )}
            <LibraryCoverageReadiness
              defer={loading}
              onOpenReviews={openCoverageReviews}
              onTotalsChange={setLibraryBlockers}
            />
          </section>
        )}
      </main>

      {/* Floating export bar */}
      {addingDeck&&selected.length>0&&<div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-card border border-gold-deep p-3 shadow-xl"><Button data-testid="confirm-deck-add" disabled={!readyToPrint} onClick={confirmAdd} className="bg-gold text-obsidian whitespace-nowrap">CONFERMA AGGIUNTA ({selected.length})</Button></div>}
      {selectMode && !addingDeck && chosenCards.length > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 bg-card border border-gold-deep px-5 py-3 shadow-2xl shadow-black/60">
          <span className="font-label text-xs tracking-widest text-gold">{chosenCards.length} SELEZIONATE</span>
          <Button data-testid="export-sheet-btn" onClick={exportPrintSheet} disabled={exporting||!readyToPrint}
            className="rounded-none bg-gold text-obsidian hover:bg-gold-deep font-label text-xs tracking-widest h-9 transition-colors">
            {exporting ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Printer className="w-4 h-4 mr-1.5" />}
            {exporting ? `${progress}/${totalSteps}` : t("exportPdf").toUpperCase()}
          </Button>
        </motion.div>
      )}

      {/* Off-screen render of selected cards for capture */}
      <div ref={sheetContainerRef} style={{ position: "fixed", left: -99999, top: 0 }} aria-hidden="true">
        {!addingDeck&&chosenCards.map((card) => (
          <div key={card.id}>
            <div ref={(el) => { if (el) cardRefs.current[card.id] = el; }} style={{ width: 340, height: 476, marginBottom: 8 }}>
              <CardFront card={card} exportMode />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const FilterChip = ({ active, onClick, label, Icon, testid }) => (
  <button data-testid={testid} onClick={onClick}
    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-none border font-label text-[11px] tracking-widest uppercase transition-colors ${active ? "bg-gold text-obsidian border-gold" : "bg-transparent text-muted-foreground border-border hover:border-gold-deep hover:text-gold"}`}>
    {Icon && <Icon className="w-3.5 h-3.5" />} {label}
  </button>
);

const EmptyState = ({ navigate, search, filter }) => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
    className="flex flex-col items-center text-center py-16 border border-dashed border-gold-deep/30 bg-card/40">
    <img src={EMPTY_IMG} alt="Grimorio vuoto" className="w-48 h-32 object-cover mb-6 opacity-70 border border-gold-deep/40" />
    <h3 className="font-heading text-2xl text-foreground">
      {search || filter !== "all" ? "Nessuna carta trovata" : "Il tuo tomo è ancora vuoto"}
    </h3>
    <p className="font-body text-muted-foreground mt-2 max-w-md">
      {search || filter !== "all" ? "Prova a modificare i filtri o la ricerca." : "Evoca la tua prima carta e dai vita alle tue leggende."}
    </p>
    <Button data-testid="empty-create" onClick={() => navigate("/crea")}
      className="mt-6 rounded-none bg-gold text-obsidian hover:bg-gold-deep font-label tracking-widest transition-colors">
      <Plus className="w-4 h-4 mr-1.5" /> CREA UNA CARTA
    </Button>
    {!search && filter === "all" && (
      <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-3 px-5 text-left sm:grid-cols-3">
        <OnboardingStep
          icon={Plus}
          title="1 · FORGIA"
          description="Scegli il tipo di carta e inizia dai tuoi campi."
          action="CREA ORA"
          onClick={() => navigate("/crea")}
        />
        <OnboardingStep
          icon={Wand2}
          title="2 · EVOCA"
          description="Genera contenuto e artwork oppure usa le tue idee."
          action="APRI L’EDITOR"
          onClick={() => navigate("/crea")}
        />
        <OnboardingStep
          icon={Printer}
          title="3 · STAMPA"
          description="Esporta PNG, PDF o un foglio A4 quando la collezione prende forma."
          action="SCOPRI I FORMATI"
          muted
        />
      </div>
    )}
  </motion.div>
);

const OnboardingStep = ({ icon: Icon, title, description, action, onClick, muted }) => (
  <div className="border border-gold-deep/35 bg-obsidian/50 p-4">
    <Icon className="h-5 w-5 text-gold" />
    <h4 className="mt-3 font-label text-[11px] tracking-widest text-gold">{title}</h4>
    <p className="mt-2 min-h-[42px] font-body text-xs leading-relaxed text-muted-foreground">{description}</p>
    {onClick ? (
      <button onClick={onClick} className="mt-4 font-label text-[10px] tracking-widest text-gold hover:text-gold-deep">
        {action} →
      </button>
    ) : (
      <span className="mt-4 inline-flex items-center gap-1 font-label text-[10px] tracking-widest text-muted-foreground">
        <FileText className="h-3 w-3" /> {action}
      </span>
    )}
  </div>
);
