import {exhaustionEffectiveHPMax,exhaustionHPBaseKnown} from "@/lib/exhaustionRules";
import {gameVitals} from "@/lib/characterPlay";
import {movementSpeedText} from "@/lib/classMovementSpeed";
import {arcanaSpellDisplay} from "@/lib/arcanaCleric";
import {activePolymorph} from "@/lib/shapechanger";
import {activeWildForm} from "@/lib/wildShapeRules";
import {liveCheckScore} from "@/lib/wildChecks";
import {zealotChoiceEntries} from "@/lib/zealotMechanics";
import {combatArmorClass} from "@/lib/warMagic";
import {trainingGroups} from "@/lib/proficiencyRules";
import {rangerExplorationEntries} from "@/lib/rangerExploration";
import {withClassSlots,multiclassContexts,hasMulticlass,mixedCasterValues,missingCastingSummary,liveCastingFields} from "@/lib/classFeatures";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {starryEligibility,sharedWildShape,adjustWildShape} from "@/lib/starryForm";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Loader2, Pencil, Printer, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import Navbar from "@/components/Navbar";
import useDynamicEquipment from "@/lib/useDynamicEquipment";
import CharacterPlayPanel from "@/components/CharacterPlayPanel";
import CharacterLevelUpPanel from "@/components/CharacterLevelUpPanel";
import MulticlassLevelUpPanel from "@/components/MulticlassLevelUpPanel";
import {levelUpRows} from "@/lib/multiclassLevelUp";
import { nextCharacterLevel } from "@/lib/characterLevelUp";
import { CardHistoryPanel } from "@/components/CardHistoryPanel";
import { Button } from "@/components/ui/button";

// Bound only manual lookup/updates; artwork and imports can legitimately take longer.
const MANUAL_TIMEOUT = 30_000;
const manualRequest = { timeout: MANUAL_TIMEOUT };
const isTimeout = (error) => ["ECONNABORTED", "ETIMEDOUT"].includes(error?.code);

const ABILITIES = [
  ["for", "FOR", "Forza"],
  ["des", "DES", "Destrezza"],
  ["cos", "COS", "Costituzione"],
  ["int", "INT", "Intelligenza"],
  ["sag", "SAG", "Saggezza"],
  ["car", "CAR", "Carisma"],
];

const asList = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value !== "string") return [];
  return value.split(/\n|,/).map((item) => item.trim()).filter(Boolean);
};

const asScore = (value) => {
  const match = String(value ?? "").match(/-?\d+/);
  return match ? Number(match[0]) : null;
};

const formatMod = (value) => {
  const score = asScore(value);
  if (score === null) return "—";
  const mod = Math.floor((score - 10) / 2);
  return `${mod >= 0 ? "+" : ""}${mod}`;
};

const derivedProficiency = (level) => {
  const parsed = asScore(level);
  return parsed && parsed > 0 ? `+${2 + Math.floor((Math.min(parsed, 20) - 1) / 4)}` : "—";
};

const fieldLabel = (field) => ({
  dadi_vita: "Dadi vita",
  competenze: "Competenze",
  tiri_salvezza: "Tiri salvezza",
  velocita: "Velocità",
  velocita_base_gioco: "Origine della velocità",
  linguaggi: "Linguaggi",
  tratti_razza: "Tratti della specie",
  abilita_sottoclasse: "Privilegi di sottoclasse",
}[field] || field.replaceAll("_", " "));

const displayValue = (value) => {
  if (value === undefined || value === null || value === "") return "—";
  if (Array.isArray(value)) return value.map((entry) => (entry && typeof entry === "object" ? entry.nome || entry.name || (entry.livello!==undefined&&entry.totale!==undefined?`Liv. ${entry.livello}: ${entry.totale} slot`:"voce") : entry)).join(", ") || "—";
  if (typeof value === "object" && value.version===1 && ["race","entered"].includes(value.origin))return value.origin==="race"?"Base importata dal manuale":"Base inserita";
  if (typeof value === "object") return value.testo || value.descrizione || value.nome || "—";
  return String(value);
};

const ValueList = ({ title, values, empty = "Nessun dato inserito." }) => (
  <section className="border border-gold-deep/45 bg-card/75 p-5">
    <h2 className="font-label text-xs tracking-[0.18em] text-gold">{title}</h2>
    {values.length ? (
      <ul className="mt-3 space-y-2">
        {values.map((item, index) => (
          <li key={`${String(item)}-${index}`} className="tf-wrap-anywhere border-l-2 border-gold-deep/60 pl-3 font-body text-sm leading-relaxed text-foreground/90">
            {typeof item === "object"
              ? <><strong className="text-gold">{item.nome || item.name || "Voce"}</strong>{item.livello ? ` (liv. ${item.livello})` : ""}{item.descrizione || item.description ? ` — ${item.descrizione || item.description}` : ""}{item.source_refs?.length>0&&<span className="block text-xs text-muted-foreground mt-1">{item.source_refs.map(ref=>`${ref.source_title||ref.filename||"Manuale"} p.${ref.page||ref.physical_page_start||"?"}`).join(" · ")}</span>}</>
              : item}
          </li>
        ))}
      </ul>
    ) : <p className="mt-3 font-body text-sm text-muted-foreground">{empty}</p>}
  </section>
);

export default function CharacterSheet() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [card, setCard] = useState(null);
  const [linkedRecords, setLinkedRecords] = useState([]);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [libraryNotice, setLibraryNotice] = useState("");
  const [manualPreview, setManualPreview] = useState(null);
  const [completionNotice,setCompletionNotice]=useState("");
  const manualPreviewRef=useRef(null);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [previewingManual, setPreviewingManual] = useState(false);
  const [manualReloadNeeded, setManualReloadNeeded] = useState(false);
  const [manualReloading, setManualReloading] = useState(false);
  const manualLock = useRef(false);
  const [gameDraft,setGameDraft]=useState(null);
  const [gameSaving,setGameSaving]=useState(false);
  const [gameConflict,setGameConflict]=useState(false);
  const saveLock=useRef(false);
  const [levelUpOpen,setLevelUpOpen]=useState(false);
  const [multiLevelMode,setMultiLevelMode]=useState(false);
  const [levelUpSaving,setLevelUpSaving]=useState(false);
  const [levelUpNotice,setLevelUpNotice]=useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/cards/${id}`);
      if (data.type !== "character") {
        toast.error("Questa carta non è un personaggio");
        navigate(`/carta/${id}`, { replace: true });
        return;
      }
      setCard(data);
    } catch (error) {
      toast.error("Personaggio non trovato");
      navigate("/collezione", { replace: true });
    }
  }, [id, navigate]);

  useEffect(() => { setGameDraft(null);setGameConflict(false);setLevelUpOpen(false);setLevelUpNotice("");load(); }, [load]);
  useEffect(()=>{if(!gameDraft&&!levelUpOpen)return;const warn=e=>{e.preventDefault();e.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[gameDraft,levelUpOpen]);

  useEffect(()=>{if(manualPreview)manualPreviewRef.current?.scrollIntoView?.({behavior:"smooth",block:"start"});},[manualPreview]);
  const attributes = card?.attributes || {};
  const gameAttributes=withClassSlots({...attributes,...(gameDraft||{})},card?.source_refs);
  const dynamic=useDynamicEquipment(gameAttributes,card?.id);
  const dynamicReady=dynamic.enabled&&dynamic.status==="ready",polymorph=activePolymorph(gameAttributes),wild=polymorph??activeWildForm(gameAttributes);
  const gameDirty=gameDraft!==null;
  const gameLocked=gameDirty||gameSaving||gameConflict||manualReloadNeeded||levelUpOpen||levelUpSaving;
  const savedCardId=card?.id;
  const linkedIdsKey=JSON.stringify(card?.reference_ids||[]);
  const lookups = useMemo(() => [
    { query: attributes.classe, types: "class,subclass,class_feature" },
    { query: attributes.sottoclasse, types: "subclass,class_feature" },
    { query: attributes.razza, types: "race,subrace" },
    { query: attributes.sottorazza, types: "subrace" },
  ].filter((entry) => String(entry.query || "").trim()), [attributes.classe, attributes.sottoclasse, attributes.razza, attributes.sottorazza]);

  useEffect(() => {
    const linkedIds=JSON.parse(linkedIdsKey);
    if (!savedCardId || (!lookups.length && !linkedIds.length)) {
      setLinkedRecords([]);
      setLibraryNotice("");
      setLoadingLinks(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    const request = { ...manualRequest, signal: controller.signal };
    setLoadingLinks(true);
    const requests = linkedIds.length
      ? linkedIds.map((referenceId) => api.get(`/library/${referenceId}`, request))
      : lookups.map((entry) => api.get("/library", {
        ...request,
        params: { q: entry.query, types: entry.types, include_unverified: true },
      }));
    Promise.all(requests)
      .then((responses) => {
        if (!active) return;
        const unique = new Map();
        responses.flatMap((response) => response.data.records || [response.data]).forEach((record) => unique.set(record.id, record));
        setLinkedRecords([...unique.values()].slice(0, 12));
        const unavailable = responses
          .filter((response) => response.data.status === "unavailable")
          .map((response) => response.data.message)
          .find(Boolean);
        setLibraryNotice(unavailable || "");
      })
      .catch((error) => {
        if (active) {
          controller.abort();
          setLinkedRecords([]);
          setLibraryNotice(isTimeout(error)
            ? "La biblioteca non ha risposto entro 30 secondi. Puoi riprovare con Completa dai manuali."
            : "La biblioteca non è disponibile in questo momento: nessun dato è stato applicato.");
        }
      })
      .finally(() => { if (active) setLoadingLinks(false); });
    return () => { active = false; controller.abort(); };
  }, [savedCardId, linkedIdsKey, lookups]);

  if (!card) {
    return (
      <div className="min-h-screen bg-obsidian"><Navbar /><div className="flex justify-center py-32"><Loader2 className="h-6 w-6 animate-spin text-gold" /></div></div>
    );
  }

  const level = attributes.livello || "—";
  const proficiency = attributes.bonus_competenza || derivedProficiency(level);
  const multi=multiclassContexts(attributes,card.source_refs);
  const isMulti=hasMulticlass(attributes);
  const mixedCasting=mixedCasterValues(gameAttributes,card.source_refs,dynamic);
  const castingSummary={...attributes,...missingCastingSummary(attributes,card.source_refs),...liveCastingFields(gameAttributes,card.source_refs,dynamic)};
  const abilityNames={for:"Forza",des:"Destrezza",cos:"Costituzione",int:"Intelligenza",sag:"Saggezza",car:"Carisma"};
  const signedValue=v=>v==null?"—":(v>=0?"+":"")+v;
  const casterText=(project,fallback)=>mixedCasting.length?mixedCasting.map(c=>`${c.name}: ${project(c)}`).join(" · "):fallback||"—";
  const castingDC=casterText(c=>c.dc??"—",castingSummary.cd_incantesimi);

  const identity=[attributes.razza,attributes.sottorazza,...(multi.length?multi.map((c,index)=>c.name+" "+c.level+(c.sub?" · "+(attributes.livelli_classi[index]?.sottoclasse||""):"")):[attributes.classe,attributes.sottoclasse])].filter(Boolean).join(" · ");
  const capabilities = [...asList(attributes.abilita_sottoclasse), ...asList(attributes.privilegi), ...rangerExplorationEntries(attributes,card.source_refs),...zealotChoiceEntries(attributes,card.source_refs)];
  const sourceRecords = linkedRecords.filter((record) => record.source_refs?.length);

  const changeGame=patch=>{if(saveLock.current||gameConflict||levelUpOpen||!Object.keys(patch).length)return;setGameDraft(old=>({...old,...patch}));};
  const saveGame=async()=>{if(saveLock.current||!gameDraft||gameConflict)return;saveLock.current=true;setGameSaving(true);try{const draft=withClassSlots({...attributes,...gameDraft},card.source_refs);let unified={};if(starryEligibility(draft,card.source_refs).ok){try{if(sharedWildShape(draft).merged)unified=adjustWildShape(draft);}catch{/* Conflicting legacy counters need manual review. Keep original values. */}}const {data}=await api.put(`/cards/${id}`,{attributes:{...draft,...unified},version:card.version});setCard(data);setGameDraft(null);setManualPreview(null);toast.success("Sessione salvata");return true;}catch(e){if(e.response?.status===409){setGameConflict(true);toast.error("Scheda aggiornata altrove: le modifiche locali sono ancora visibili.");}else toast.error("Salvataggio non riuscito: le modifiche restano da salvare.");return false;}finally{saveLock.current=false;setGameSaving(false);}};
  const discardGame=()=>{if(!window.confirm("Annullare le modifiche non salvate della sessione?"))return;setGameDraft(null);};
  const reloadGame=()=>{if(gameDirty&&!window.confirm("Ricaricare la scheda e scartare le modifiche locali?"))return;setGameDraft(null);setGameConflict(false);load();};
  const returnToCard=async()=>{if(gameSaving||gameConflict||levelUpOpen||levelUpSaving||manualReloadNeeded)return;if(gameDirty&&!(await saveGame()))return;navigate("/carta/"+id);};
  const leaveGame=path=>{if(gameSaving||levelUpSaving||levelUpOpen||manualReloadNeeded)return;if(gameDirty&&!window.confirm("Uscire senza salvare le modifiche della sessione?"))return;navigate(path);};
  const canMultiLevel=levelUpRows(attributes,card.source_refs).length>0;
  const openLevelUp=(addClass=false)=>{
    if(gameLocked||saveLock.current||manualLock.current||historyBusy||manualPreview||!nextCharacterLevel(attributes))return;
    setLevelUpNotice("");
    setMultiLevelMode(isMulti||addClass===true);
    setLevelUpOpen(true);
  };
  const saveLevelUp=async patch=>{
    if(!levelUpOpen||levelUpSaving||saveLock.current||manualLock.current||gameDirty||gameConflict||manualReloadNeeded||historyBusy)return;
    saveLock.current=true;
    setLevelUpSaving(true);
    try{
      const {data}=await api.put(`/cards/${id}`,{attributes:{...attributes,...patch},version:card.version},manualRequest);
      setCard(data);
      setManualPreview(null);
      setLevelUpOpen(false);
      setLevelUpNotice("Avanzamento salvato. Puoi verificare qui i nuovi privilegi.");
      toast.success("Livello aggiornato");
    }catch(error){
      if(error.response?.status===409||isTimeout(error)||!error.response||error.response.status>=500){
        setLevelUpOpen(false);
        setManualReloadNeeded(true);
        setLevelUpNotice("Salvataggio non confermato. Ricarica la scheda prima di riprovare, per evitare un doppio avanzamento.");
        toast.error("Ricarica la scheda prima di riprovare.");
      }else toast.error(error.response?.data?.detail||"Avanzamento non salvato. Le modifiche restano in anteprima.");
    }finally{
      saveLock.current=false;
      setLevelUpSaving(false);
    }
  };
  const previewManualCompletion = async () => {
    if (gameLocked || manualReloadNeeded || manualLock.current) return;
    manualLock.current = true;
    setManualPreview(null);
    setPreviewingManual(true);
    setCompletionNotice("");
    try {
      const { data } = await api.get(`/cards/${id}/manual-completion-preview`, manualRequest);
      if (!(data.changes || []).length) {
        setCompletionNotice("Nessun nuovo dato certo disponibile. I valori già compilati non vengono sovrascritti.");
        toast.message("Non ci sono nuovi dati certi da applicare dai manuali disponibili");
        return;
      }
      setManualPreview(data);
    } catch (error) {
      setCompletionNotice(isTimeout(error)
        ? "I manuali non hanno risposto entro 30 secondi. Nessun aggiornamento è stato applicato: puoi riprovare."
        : "Impossibile calcolare l’aggiornamento. Riprova con la connessione attiva.");
      toast.error(error.response?.data?.detail || "Impossibile calcolare l’aggiornamento dai manuali");
    } finally {
      manualLock.current = false;
      setPreviewingManual(false);
    }
  };

  const completeFromManuals = async () => {
    if (!manualPreview || gameLocked || manualReloadNeeded || manualLock.current) return;
    manualLock.current = true;
    setCompletionNotice("");
    setCompleting(true);
    try {
      const { data } = await api.post(`/cards/${id}/manual-completion`, { version: manualPreview.version }, manualRequest);
      setCard(data);
      setManualPreview(null);
      setCompletionNotice("Completamento applicato. PF, slot già configurati e scelte manuali sono rimasti protetti.");
      toast.success("Applicati i dati certi: tiri, PF e scelte restano protetti");
    } catch (error) {
      if (error.response?.status === 409 || isTimeout(error) || !error.response || error.response.status >= 500) {
        // The server might already have committed the write. Never resend it
        // automatically or allow editing with an old version.
        setManualPreview(null);
        setManualReloadNeeded(true);
        setCompletionNotice(error.response?.status === 409
          ? "La scheda è cambiata altrove. Ricarica la versione salvata prima di riprovare."
          : "Non è stato possibile confermare il salvataggio. Ricarica la scheda per verificare se le modifiche sono state applicate.");
        toast.error("Ricarica la scheda prima di riprovare.");
      } else {
        toast.error(error.response?.data?.detail || "Impossibile aggiornare la scheda");
      }
    } finally {
      manualLock.current = false;
      setCompleting(false);
    }
  };

  const reloadAfterManualUpdate = async () => {
    if (manualLock.current) return;
    manualLock.current = true;
    setManualReloading(true);
    try {
      const { data } = await api.get(`/cards/${id}`, manualRequest);
      if (data.type !== "character") throw new Error("Scheda non disponibile");
      setCard(data);
      setManualPreview(null);
      setManualReloadNeeded(false);
      setLevelUpNotice("");
      setCompletionNotice("Scheda ricaricata. Verifica i dati salvati prima di un nuovo completamento.");
    } catch {
      setCompletionNotice("Ricaricamento non riuscito. Riprova quando la connessione è disponibile.");
    } finally {
      manualLock.current = false;
      setManualReloading(false);
    }
  };

  const restoreHistory = async (action) => {
    if(gameLocked||manualLock.current||historyBusy)return;
    setHistoryBusy(true);
    try {
      const { data } = await api.post(`/cards/${id}/history/${action}`, { version: card.version });
      setCard(data.card);
      setManualPreview(null);
      toast.success(action === "undo" ? "Ultima modifica annullata" : "Modifica ripristinata");
    } catch (error) {
      if (error.response?.status === 409) {
        await load();
        toast.error("La scheda era cambiata in un’altra schermata: ho ricaricato la versione salvata. Verifica i dati prima di riprovare.");
      } else {
        toast.error(error.response?.data?.detail || "Impossibile aggiornare la cronologia");
      }
    } finally {
      setHistoryBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian">
      <Navbar />
      <main data-testid="character-sheet" className="character-sheet-page mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button data-testid="return-character-card" disabled={gameSaving||gameConflict||levelUpOpen||levelUpSaving||manualReloadNeeded} onClick={returnToCard} className="flex items-center gap-1.5 font-label text-xs tracking-widest text-muted-foreground transition-colors hover:text-gold">
            <ArrowLeft className="h-4 w-4" /> {gameDirty?"SALVA E TORNA ALLA CARTA":"TORNA AL PERSONAGGIO"}
          </button>
          <div className="flex flex-wrap gap-2">
            <Button disabled={gameSaving||levelUpSaving||levelUpOpen||manualReloadNeeded} onClick={() => leaveGame(`/carta/${id}/modifica`)} variant="outline" className="rounded-none border-gold-deep/50 bg-transparent font-label text-[11px] tracking-wide text-gold hover:bg-secondary">
              <Pencil className="mr-1.5 h-3.5 w-3.5" /> MODIFICA DATI
            </Button>
            <Button data-testid="print-character-sheet" disabled={gameLocked} onClick={() => window.print()} className="rounded-none bg-gold font-label text-[11px] tracking-wide text-obsidian hover:bg-gold-deep">
              <Printer className="mr-1.5 h-3.5 w-3.5" /> STAMPA / SALVA PDF
            </Button>
          </div>
        </div>

        <div className="no-print mt-5 flex flex-wrap items-center gap-3">
          <Button data-testid="open-level-up" type="button" disabled={(isMulti&&!canMultiLevel)||gameLocked||completing||historyBusy||previewingManual||manualReloading||!!manualPreview||!nextCharacterLevel(attributes)} onClick={()=>openLevelUp()} className="rounded-none bg-gold font-label text-xs tracking-wide text-obsidian hover:bg-gold-deep">SALI DI LIVELLO</Button>
          {Number(attributes.livello)===20&&<span className="text-sm text-muted-foreground">Livello massimo raggiunto.</span>}
          {!isMulti&&canMultiLevel&&<Button type="button" data-testid="open-new-class-level" variant="outline" disabled={gameLocked||completing||historyBusy||previewingManual||manualReloading||!!manualPreview} onClick={()=>openLevelUp(true)}>AVANZA IN UNA NUOVA CLASSE</Button>}
          {gameDirty&&<span className="text-sm text-muted-foreground">Salva la sessione prima di salire di livello.</span>}
          {!nextCharacterLevel(attributes)&&Number(attributes.livello)!==20&&<span className="text-sm text-muted-foreground">Inserisci il livello nella scheda prima di proseguire.</span>}
          {levelUpNotice&&<p role="status" className="text-sm text-gold">{levelUpNotice}</p>}
          {manualReloadNeeded&&levelUpNotice&&<Button type="button" variant="outline" disabled={manualReloading} onClick={reloadAfterManualUpdate}>RICARICA SCHEDA</Button>}
          {(!isMulti||multi.length>=2)&&levelUpNotice&&!manualReloadNeeded&&!levelUpOpen&&!manualPreview&&<Button data-testid="level-up-check-privileges" type="button" variant="outline" disabled={gameLocked||completing||previewingManual} onClick={previewManualCompletion} className="rounded-none border-gold-deep/60 font-label text-xs text-gold">VERIFICA NUOVI PRIVILEGI</Button>}
        </div>
        {levelUpOpen&&(multiLevelMode?<MulticlassLevelUpPanel key={`${card.id}-${card.version}`} card={card} busy={levelUpSaving} onCancel={()=>setLevelUpOpen(false)} onSave={saveLevelUp}/>:<CharacterLevelUpPanel key={`${card.id}-${card.version}`} card={card} busy={levelUpSaving} onCancel={()=>setLevelUpOpen(false)} onSave={saveLevelUp}/>)}
        <CharacterPlayPanel key={card.id} characterId={card.id} attributes={gameAttributes} dynamic={dynamic} sourceRefs={card.source_refs} dirty={gameDirty} busy={gameSaving||completing||historyBusy||previewingManual||manualReloadNeeded||manualReloading||levelUpOpen||levelUpSaving} conflict={gameConflict} onChange={changeGame} onSave={saveGame} onDiscard={discardGame} onReload={reloadGame}/>
        <section className="tf-sheet-a4 mt-7">
        <header className="border border-gold-deep/70 bg-[linear-gradient(135deg,#24160d,#110f0d)] p-6 sm:p-8">
          <p className="font-label text-[10px] tracking-[0.3em] text-gold/70">SCHEDA DEL PERSONAGGIO</p>
          <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
               <h1 className="tf-wrap-anywhere font-display text-4xl tf-gold-text sm:text-6xl">{card.name || "Personaggio senza nome"}</h1>
               <p className="tf-wrap-anywhere mt-2 font-body text-base text-foreground/80">{identity || "Aggiungi razza e classe per completare l’identità."}</p>
               {wild&&<p className="tf-wrap-anywhere mt-1 font-body text-sm text-gold">{polymorph?"Metamorfosi":"Forma Selvatica"} attiva: {wild.name} · PF normali {gameVitals(gameAttributes).base?.current??attributes.pf_attuali??attributes.punti_ferita}/{exhaustionEffectiveHPMax(gameAttributes)??attributes.punti_ferita}</p>}
               <p className="tf-wrap-anywhere mt-1 font-body text-sm text-muted-foreground">Background: {attributes.background || "—"} · Allineamento: {attributes.allineamento || "—"}</p>
            </div>
            <div className="grid grid-cols-3 divide-x divide-gold-deep/50 border border-gold-deep/50 bg-obsidian/55 text-center">
              <div className="px-4 py-3"><p className="font-label text-[9px] tracking-widest text-gold/75">LIVELLO</p><p className="mt-1 font-heading text-2xl text-foreground">{level}</p></div>
              <div className="px-4 py-3"><p className="font-label text-[9px] tracking-widest text-gold/75">CA</p><p className="mt-1 font-heading text-2xl text-foreground">{polymorph?polymorph.form.ac:combatArmorClass(gameAttributes,card.source_refs,dynamic)??"—"}</p>{(dynamic.enabled||wild)&&<p className="text-[9px] text-gold">In gioco</p>}</div>
              <div className="px-4 py-3"><p className="font-label text-[9px] tracking-widest text-gold/75">PF</p><p className="mt-1 font-heading text-2xl text-foreground">{wild||exhaustionHPBaseKnown(gameAttributes)?gameVitals(gameAttributes).max??"—":attributes.punti_ferita || "—"}</p>{wild&&<p className="text-[9px] text-gold">Della forma</p>}</div>
            </div>
          </div>
        </header>

        <div className="tf-print-abilities mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ABILITIES.map(([key, short, label]) => {const score=wild?liveCheckScore(gameAttributes,key,dynamic):dynamicReady?(dynamic.scores[key]??attributes[key]):attributes[key];return (
            <div key={key} className="border border-gold-deep/55 bg-card p-4 text-center">
              <p className="font-label text-[10px] tracking-[0.22em] text-gold">{short}</p>
              <p className="mt-1 font-heading text-3xl text-foreground">{score||"—"}</p>
              <p className="mt-1 font-body text-sm text-muted-foreground">{formatMod(score)} · {label}</p>{(wild||dynamicReady)&&asScore(score)!==asScore(attributes[key])&&<p className="text-xs text-gold">Base {attributes[key]}</p>}
            </div>
          );})}
        </div>

        <div className="tf-print-columns tf-print-front-columns mt-6 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <div className="space-y-6">
            <section className="border border-gold-deep/45 bg-card/75 p-5">
              <h2 className="font-label text-xs tracking-[0.18em] text-gold">VALORI DI GIOCO</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  ["Bonus competenza", polymorph?"+2":proficiency],
                  ["Dadi vita", polymorph?"—":attributes.dadi_vita || "—"],
                  ["PF attuali", wild||exhaustionHPBaseKnown(gameAttributes)?gameVitals(gameAttributes).current??"—":attributes.pf_attuali || "—"],
                  ["PF temporanei", gameAttributes.pf_temporanei || "—"],
                  ["Velocità", wild?wild.form.speed:movementSpeedText(gameAttributes,card.source_refs,dynamic) || "—"],
                  ["CD incantesimi", polymorph?"—":castingDC],
                ].map(([label, value]) => (
                  <div key={label} className="border border-border/80 bg-obsidian/45 px-3 py-3">
                    <p className="font-label text-[9px] tracking-widest text-gold/70">{label.toUpperCase()}</p>
                    <p className="tf-wrap-anywhere mt-1 font-body text-base text-foreground">{value}</p>
                  </div>
                ))}
              </div>
            </section>

            <ValueList title="COMPETENZE E TIRI SALVEZZA" values={trainingGroups(attributes).filter(r=>["Abilità","Tiri salvezza"].includes(r.label)).flatMap(r=>r.values)} />
            <ValueList title="ARMI E TRUCCHI DA COMBATTIMENTO" values={asList(attributes.armi_trucchi)} empty="Aggiungi attacchi, armi o trucchi dal personaggio." />
          </div>

          <div className="space-y-6">
            <ValueList title="PRIVILEGI DI CLASSE" values={capabilities} />
            <ValueList title="TRATTI DELLA SPECIE" values={asList(attributes.tratti_razza)} />
            <ValueList title="TALENTI" values={asList(attributes.talenti)} />
            <section className="border border-gold-deep/45 bg-card/75 p-5">
              <h2 className="font-label text-xs tracking-[0.18em] text-gold">ADDESTRAMENTO E COMPETENZE NELL’EQUIPAGGIAMENTO</h2>
              <div className="mt-3 space-y-2 font-body text-sm">
                <p className="tf-wrap-anywhere"><strong>Armature:</strong> {trainingGroups(attributes).find(r=>r.label==="Armature").values.join(" · ") || "—"}</p>
                <p className="tf-wrap-anywhere"><strong>Armi:</strong> {trainingGroups(attributes).find(r=>r.label==="Armi").values.join(" · ") || "—"}</p>
                <p className="tf-wrap-anywhere"><strong>Strumenti:</strong> {trainingGroups(attributes).find(r=>r.label==="Strumenti").values.join(" · ") || "—"}</p>
              </div>
            </section>
          </div>
        </div>
        </section>

        <section className="tf-sheet-a4 mt-7">
          <div className="tf-print-columns tf-print-back-columns grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
            <div className="space-y-6">
              <section className="border border-gold-deep/45 bg-card/75 p-5">
                <h2 className="font-label text-xs tracking-[0.18em] text-gold">CARATTERISTICA DA INCANTATORE</h2>
                <div className="mt-3 grid grid-cols-3 gap-3">
                  {[
                    ["Caratteristica", casterText(c=>abilityNames[c.ability],castingSummary.caratteristica_incantatore)],
                    ["Modificatore", casterText(c=>signedValue(c.attack==null?null:c.attack-(2+Math.floor((Number(attributes.livello)-1)/4))),castingSummary.modificatore_incantatore)],
                    ["Bonus attacco", casterText(c=>signedValue(c.attack),castingSummary.bonus_attacco_incantesimi)],
                    ["CD tiro salvezza", castingDC],
                  ].map(([label, value]) => (
                    <div key={label} className="border border-border/80 bg-obsidian/45 px-3 py-3">
                      <p className="font-label text-[9px] tracking-widest text-gold/70">{label.toUpperCase()}</p>
                      <p className="tf-wrap-anywhere mt-1 font-body text-base text-foreground">{value}</p>
                    </div>
                  ))}
                </div>
              </section>
              <section className="border border-gold-deep/45 bg-card/75 p-5">
                <h2 className="font-label text-xs tracking-[0.18em] text-gold">SLOT INCANTESIMI</h2>
                {(attributes.slot_incantesimi || []).filter((slot) => slot && (slot.livello || slot.totale)).length ? (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {attributes.slot_incantesimi.filter((slot) => slot && (slot.livello || slot.totale)).map((slot, index) => (
                      <div key={`${slot.livello}-${index}`} className="border border-border/70 bg-obsidian/45 px-3 py-2 font-body text-sm">
                        <span>Livello {slot.livello || index + 1}</span>
                        <span className="float-right text-gold">{Math.max(0, Number(slot.totale || 0) - Number(slot.usati || 0))}/{slot.totale || 0}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="mt-3 font-body text-sm text-muted-foreground">Nessuno slot inserito.</p>}
              </section>
              <ValueList title="TRUCCHETTI E INCANTESIMI PREPARATI" values={[...asList(attributes.incantesimi),...arcanaSpellDisplay(attributes)]} empty="Aggiungi gli incantesimi scelti dal personaggio." />
            </div>
            <div className="space-y-6">
              <ValueList title="ASPETTO" values={asList(attributes.aspetto)} empty="Descrivi l’aspetto del personaggio." />
              <ValueList title="STORIA E TRATTI CARATTERIALI" values={[card.description, card.story].filter(Boolean)} empty="Aggiungi note, storia e tratti al personaggio." />
              <section className="border border-gold-deep/45 bg-card/75 p-5">
                <h2 className="font-label text-xs tracking-[0.18em] text-gold">LINGUE</h2>
                <p className="tf-wrap-anywhere mt-3 font-body text-sm leading-relaxed text-foreground/90">{(trainingGroups(attributes,card.source_refs).find(r=>r.label==="Linguaggi")?.values??asList(attributes.linguaggi)).join(" · ") || "Nessuna lingua inserita."}</p>
                {trainingGroups(attributes,card.source_refs).find(r=>r.label==="Lingue parlate (Ki)")?.values.map(v=><p key={v} data-testid="monk-spoken-languages" className="tf-wrap-anywhere mt-2 text-sm text-gold">{v}</p>)}
              </section>
              <ValueList title="EQUIPAGGIAMENTO" values={asList(attributes.equipaggiamento)} empty="Aggiungi l’equipaggiamento del personaggio." />
              <section className="border border-gold-deep/45 bg-card/75 p-5">
                <h2 className="font-label text-xs tracking-[0.18em] text-gold">DENARI E SINTONIA</h2>
                <p className="tf-wrap-anywhere mt-3 font-body text-sm"><strong>Denari:</strong> {attributes.denari || "—"}</p>
                <p className="tf-wrap-anywhere mt-2 font-body text-sm"><strong>Sintonia:</strong> {asList(attributes.sintonia).join(" · ") || "—"}</p>
              </section>
            </div>
          </div>
        </section>

        <section className="no-print mt-6 border border-sky-700/45 bg-sky-950/15 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-label text-[10px] tracking-[0.2em] text-sky-200">CARTE COLLEGATE DALLA BIBLIOTECA</p>
              <p className="mt-1 font-body text-sm text-muted-foreground">Razza, classe e sottoclasse vengono cercate nella tua biblioteca. Puoi applicare solo i campi certi mancanti oppure aprire un record nel laboratorio carte.</p>
            </div>
            <div className="flex items-center gap-2">
              {loadingLinks && <Loader2 className="h-4 w-4 animate-spin text-sky-200" />}
              <Button size="sm" data-testid="complete-sheet-from-manuals" onClick={previewManualCompletion} disabled={(isMulti&&multi.length<2) || gameLocked || loadingLinks || completing || previewingManual } className="rounded-none bg-sky-700 text-[10px] font-label tracking-wide text-white hover:bg-sky-600">
                {(completing || previewingManual) ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <BookOpen className="mr-1 h-3 w-3" />} COMPLETA DAI MANUALI
              </Button>
            </div>
          </div>
          {completionNotice&&<p role="status" className="mt-3 border border-sky-700/50 p-3 text-sm text-sky-100">{completionNotice}</p>}
          {manualReloadNeeded && (
            <Button size="sm" data-testid="reload-manual-update" onClick={reloadAfterManualUpdate} disabled={manualReloading}
              className="mt-3 rounded-none bg-sky-700 text-xs text-white hover:bg-sky-600">
              {manualReloading && <Loader2 className="mr-1 h-3 w-3 animate-spin" />} RICARICA SCHEDA
            </Button>
          )}
          {linkedRecords.length ? (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {linkedRecords.map((record) => (
                <div key={record.id} className="flex items-center justify-between gap-3 border border-sky-900/70 bg-obsidian/45 p-3">
                  <div className="min-w-0">
                    <p className="font-heading text-base text-foreground">{record.name}</p>
                    <p className="mt-0.5 font-body text-[11px] text-muted-foreground">
                      {record.reference_type?.replaceAll("_", " ")} · {(record.source_refs || []).map((ref) => `${ref.filename || "Manuale"} p.${ref.page || "?"}`).join(" · ")}
                    </p>
                    <p className={`mt-1 font-body text-[11px] ${record.is_trusted === false ? "text-amber-200" : "text-sky-100/75"}`}>
                      {record.is_trusted === false ? `BLOCCATO: ${record.review_reason || "da verificare prima dell’uso."}` : "Fonte verificata"}
                    </p>
                  </div>
                  <Button size="sm" disabled={record.is_trusted === false} onClick={() => navigate(`/crea?referenceId=${encodeURIComponent(record.id)}`)} className="shrink-0 rounded-none bg-sky-700 text-[10px] font-label tracking-wide text-white hover:bg-sky-600 disabled:bg-slate-700">
                    <Sparkles className="mr-1 h-3 w-3" /> CARTA
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 font-body text-sm text-muted-foreground">{libraryNotice || "Aggiungi classe o razza al personaggio per trovare i riferimenti. Se un contenuto non è ancora nella biblioteca, la scheda non lo inventa."}</p>
          )}
          {linkedRecords.length > 0 && libraryNotice && (
            <p className="mt-4 border-l-2 border-amber-500/60 pl-3 font-body text-xs leading-relaxed text-amber-100/80">{libraryNotice}</p>
          )}
          {sourceRecords.length > 0 && (
            <p className="mt-4 border-t border-sky-900/60 pt-3 font-body text-[11px] text-sky-100/70">
              Fonti disponibili: {sourceRecords.flatMap((record) => record.source_refs).map((ref) => `${ref.filename} p.${ref.page}`).filter((value, index, array) => array.indexOf(value) === index).join(" · ")}
            </p>
          )}
        </section>

        {manualPreview && (
          <section ref={manualPreviewRef} data-testid="manual-update-preview" className="no-print scroll-mt-24 mt-6 border border-sky-600/65 bg-sky-950/25 p-5">
            <p className="font-label text-[10px] tracking-[0.2em] text-sky-200">ANTEPRIMA AGGIORNAMENTO NORMATIVO</p>
            <h2 className="mt-1 font-heading text-2xl text-foreground">Verifica cosa cambierà</h2>
            <p className="mt-1 font-body text-xs leading-relaxed text-muted-foreground">
              Verranno aggiunti solo i campi certi ancora vuoti. I tiri, i PF e le scelte già inserite non verranno sostituiti.
            </p>
            <ul className="mt-4 space-y-2">
              {manualPreview.changes.map((change) => (
                <li key={change.field} className="border border-sky-900/60 bg-obsidian/45 px-3 py-2 font-body text-xs">
                  <strong className="text-sky-100">{fieldLabel(change.field)}:</strong>
                  <span className="ml-2 text-muted-foreground">{displayValue(change.before)}</span>
                  <span className="mx-2 text-sky-300">→</span>
                  <span className="text-foreground">{displayValue(change.after)}</span>
                  {change.rule_source && (
                    <span className="mt-1 block text-sky-100/75">
                      {change.rule_source.derived_rule||"Fonte verificata"} · {change.rule_source.name}: {(change.rule_source.source_refs || []).map((ref) => `${ref.filename || "Manuale"} p.${ref.page || "?"}`).join(" · ")}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button data-testid="confirm-manual-update" onClick={completeFromManuals} disabled={completing||gameLocked||previewingManual} className="rounded-none bg-sky-700 font-label text-[10px] tracking-wide text-white hover:bg-sky-600">
                {completing && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />} APPLICA MODIFICHE
              </Button>
              <Button data-testid="cancel-manual-update" variant="outline" onClick={() => setManualPreview(null)} disabled={completing} className="rounded-none border-sky-700/60 bg-transparent font-label text-[10px] tracking-wide text-sky-100 hover:bg-sky-950">
                ANNULLA
              </Button>
            </div>
          </section>
        )}

        <div className="no-print mt-6">
          <CardHistoryPanel
            history={card.change_history || []}
            busy={historyBusy||gameLocked}
            onUndo={() => restoreHistory("undo")}
            onRedo={() => restoreHistory("redo")}
          />
        </div>

        {(card.description || card.story) && (
          <section className="no-print mt-6 border border-gold-deep/45 bg-card/75 p-5">
            <h2 className="font-label text-xs tracking-[0.18em] text-gold">NOTE DEL PERSONAGGIO</h2>
            {card.description && <p className="tf-wrap-anywhere mt-3 whitespace-pre-wrap font-body leading-relaxed text-foreground/90">{card.description}</p>}
            {card.story && <p className="tf-wrap-anywhere mt-3 whitespace-pre-wrap border-t border-border/70 pt-3 font-body text-sm leading-relaxed text-muted-foreground">{card.story}</p>}
          </section>
        )}
      </main>
    </div>
  );
}




