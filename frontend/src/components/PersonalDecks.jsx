import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { readDecks,writeDecks,createDeck,changeDeck,removeDeck } from "@/lib/personalDecks";

export function usePersonalDecks(owner){
 const [state,setState]=React.useState({owner:null,decks:[],error:false});
 React.useEffect(()=>{
  if(!owner){setState({owner:null,decks:[],error:false});return;}
  try{setState({owner,decks:readDecks(owner,localStorage),error:false});}
  catch{setState({owner,decks:[],error:true});}
 },[owner]);
 const ready=!!owner&&state.owner===owner&&!state.error;
 const update=operation=>{
  if(!ready)return false;
  try{
   // Re-read before writing to avoid replacing changes made in another tab.
   const next=operation(readDecks(owner,localStorage));
   writeDecks(owner,next,localStorage);
   setState({owner,decks:next,error:false});
   return true;
  }catch(e){toast.error(e?.message||"Impossibile salvare il mazzo");return false;}
 };
 return {decks:state.owner===owner?state.decks:[],ready,error:state.owner===owner&&state.error,update};
}

export function PersonalDecksPanel({store,activeId,onOpen,onPrint,onAdd,onOffline,onSelect,onRemoveSelection,selectedIds,disabled=false}){
 const [name,setName]=React.useState("");
 const [editing,setEditing]=React.useState(null);
 const [rename,setRename]=React.useState("");
 const [confirmId,setConfirmId]=React.useState(null);
 const active=store.decks.find(d=>d.id===activeId);
 const create=()=>{
  const id=typeof crypto.randomUUID==="function"?crypto.randomUUID():Date.now()+"-"+Math.random().toString(36).slice(2);
  if(store.update(decks=>createDeck(decks,id,name,selectedIds))){
   setName("");toast.success("Mazzo creato");onOpen(id);
  }
 };
 return <section aria-label="Mazzi personalizzati" data-testid="personal-decks" className="mt-4 border border-gold-deep/40 bg-card p-4 space-y-3">
  <h2 className="font-heading text-xl text-gold">I tuoi mazzi</h2>
  <p className="text-sm text-muted-foreground">Una carta può appartenere a più mazzi. I mazzi sono salvati su questo dispositivo, per il tuo account.</p>
  {store.error&&<p role="alert" className="text-sm text-crimson">Archivio locale non disponibile. Nessun mazzo è stato sovrascritto.</p>}
  <div className="flex flex-wrap gap-2">
   <Input aria-label="Nome nuovo mazzo" data-testid="new-deck-name" value={name} onChange={e=>setName(e.target.value)} maxLength={80} placeholder="Es. Incantesimi del Druido" className="flex-1 min-w-[150px] rounded-none"/>
   <Button type="button" disabled={!store.ready||disabled||!name.trim()} data-testid="create-deck" onClick={create} className="rounded-none bg-gold text-obsidian">{selectedIds.length?"CREA CON SELEZIONE":"NUOVO MAZZO"}</Button>
  </div>
  {selectedIds.length>0&&<p className="text-xs text-gold">{selectedIds.length} carte selezionate: puoi aggiungerle a qualsiasi mazzo.</p>}
  <div className="space-y-2">
   {store.decks.map(deck=><article key={deck.id} data-testid={"deck-"+deck.id} className={"p-3 border "+(activeId===deck.id?"border-gold bg-gold/5":"border-border")}>
    {editing===deck.id?<div className="flex flex-wrap gap-2">
      <Input aria-label="Nuovo nome del mazzo" value={rename} onChange={e=>setRename(e.target.value)} maxLength={80} className="flex-1"/>
      <Button type="button" disabled={disabled||!rename.trim()} onClick={()=>{if(store.update(ds=>changeDeck(ds,deck.id,{name:rename})))setEditing(null);}}>SALVA</Button>
      <Button type="button" variant="outline" onClick={()=>setEditing(null)}>ANNULLA</Button>
     </div>:<div className="flex flex-wrap justify-between items-center gap-2">
      <button type="button" disabled={disabled} onClick={()=>onOpen(deck.id)} className="text-left min-w-0"><strong className="text-gold break-words">{deck.name}</strong><span className="block text-xs text-muted-foreground">{deck.cardIds.length} carte nel mazzo</span></button>
      <div className="flex flex-wrap gap-2">
       <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={()=>onOpen(deck.id)}>APRI</Button>
       <Button type="button" size="sm" data-testid={"add-deck-"+deck.id} disabled={disabled||!store.ready} onClick={()=>onAdd(deck)} className="bg-gold text-obsidian">+ AGGIUNGI CARTE</Button>
       <Button type="button" size="sm" variant="outline" data-testid={"print-deck-"+deck.id} disabled={disabled||!deck.cardIds.length} onClick={()=>onPrint(deck)}>STAMPA MAZZO</Button>
       <Button type="button" size="sm" variant="outline" data-testid={"offline-deck-"+deck.id} disabled={disabled||!deck.cardIds.length} onClick={()=>onOffline(deck)}>SCARICA OFFLINE</Button>
       {!!selectedIds.length&&<Button type="button" size="sm" variant="outline" disabled={disabled} onClick={()=>{if(store.update(ds=>changeDeck(ds,deck.id,{add:selectedIds})))toast.success("Carte aggiunte al mazzo");}}>AGGIUNGI SELEZIONATE</Button>}
       <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={()=>{setEditing(deck.id);setRename(deck.name);}}>RINOMINA</Button>
       <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={()=>setConfirmId(deck.id)}>ELIMINA</Button>
      </div>
     </div>}
    {confirmId===deck.id&&<div className="mt-2 text-sm space-y-2"><p>Eliminare solo questo mazzo? Le carte originali restano nella collezione.</p><Button type="button" size="sm" disabled={disabled} onClick={()=>{if(store.update(ds=>removeDeck(ds,deck.id))){setConfirmId(null);if(activeId===deck.id)onOpen(null);}}}>CONFERMA</Button> <Button type="button" variant="outline" size="sm" onClick={()=>setConfirmId(null)}>ANNULLA</Button></div>}
   </article>)}
  </div>
  {active&&<div className="flex flex-wrap gap-2 border-t border-border pt-3">
   <Button type="button" variant="outline" disabled={disabled} onClick={()=>onOpen(null)}>TUTTA LA COLLEZIONE</Button>
   <Button type="button" variant="outline" disabled={disabled} onClick={onSelect}>SELEZIONA CARTE</Button>
   {!!selectedIds.length&&<Button type="button" variant="outline" disabled={disabled} onClick={()=>{if(store.update(ds=>changeDeck(ds,active.id,{remove:selectedIds})))onRemoveSelection();}}>RIMUOVI SELEZIONATE DAL MAZZO</Button>}
  </div>}
 </section>;
}
