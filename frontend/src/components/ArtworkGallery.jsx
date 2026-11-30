import React from "react";
import { Images, Download, Search } from "lucide-react";
import { api, artworkUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";

const titleOf=(item)=>item.card_name||item.filename?.replace(/\.[^.]+$/,"")||"Illustrazione";
const sourceOf=item=>item.source==="generated"?"Generata con AI":"Caricata";
const norm=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
async function downloadArtwork(item){
 const path=item.artwork_path.split("/").map(encodeURIComponent).join("/");
 const response=await api.get("/files/"+path,{responseType:"blob"});
 const url=URL.createObjectURL(response.data);
 try{
  const a=document.createElement("a");
  a.href=url;a.download=item.filename||"artwork.png";document.body.appendChild(a);a.click();a.remove();
 }finally{setTimeout(()=>URL.revokeObjectURL(url),30000);}
}

export function ArtworkGallery({onSelect}){
 const [items,setItems]=React.useState([]);
 const [next,setNext]=React.useState(null);
 const [busy,setBusy]=React.useState(true);
 const [failed,setFailed]=React.useState(false);
 const [query,setQuery]=React.useState("");
 const [filter,setFilter]=React.useState("all");
 const [opened,setOpened]=React.useState(null);
 const [downloading,setDownloading]=React.useState(false);
 const [retry,setRetry]=React.useState(0);
 const request=React.useRef(null);
 const load=React.useCallback(async(offset)=>{
  if(request.current)return;
  const controller=new AbortController();request.current=controller;
  setBusy(true);setFailed(false);
  try{
   const {data}=await api.get("/artworks",{params:{offset,limit:12},signal:controller.signal});
   if(controller.signal.aborted)return;
   setItems(old=>Array.from(new Map([...(offset?old:[]),...(Array.isArray(data.items)?data.items:[])].map(item=>[item.artwork_path,item])).values()));
   setNext(data.next_offset??null);
  }catch(error){if(!controller.signal.aborted)setFailed(true);}
  finally{if(request.current===controller){request.current=null;setBusy(false);}}
 },[]);
 React.useEffect(()=>{load(0);return()=>{request.current?.abort();request.current=null;};},[load,retry]);
 const shown=items.filter(item=>(filter==="all"||item.source===filter)&&norm(titleOf(item)+" "+item.filename).includes(norm(query)));
 const save=async(item)=>{
  if(downloading)return;
  setDownloading(true);
  try{await downloadArtwork(item);}catch{toast.error("Impossibile scaricare l'illustrazione.");}
  finally{setDownloading(false);}
 };
 return <div className="space-y-4" data-testid="artwork-gallery">
  <div className="flex flex-col sm:flex-row gap-2">
   <label className="relative flex-1"><Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" aria-hidden="true"/>
    <input aria-label="Cerca nelle immagini caricate" placeholder="Cerca nelle immagini caricate" value={query} onChange={event=>setQuery(event.target.value)} className="w-full border border-border bg-input pl-9 pr-3 py-2 text-sm"/>
   </label>
   <select aria-label="Origine delle immagini" value={filter} onChange={event=>setFilter(event.target.value)} className="bg-input border border-border px-3 py-2 text-sm">
    <option value="all">Tutte</option><option value="generated">Generate con AI</option><option value="uploaded">Caricate</option>
   </select>
  </div>
  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
   {shown.map(item=><article key={item.artwork_path} className="min-w-0 border border-gold-deep/40 bg-card p-2" data-testid="gallery-item">
    <button type="button" className="block w-full text-left" onClick={()=>setOpened(item)} aria-label={"Mostra "+titleOf(item)}>
     <div className="aspect-video bg-obsidian"><img src={artworkUrl(item.artwork_path)} loading="lazy" decoding="async" referrerPolicy="no-referrer" alt={titleOf(item)} className="w-full h-full object-contain"/></div>
     <p className="mt-2 text-sm font-heading text-gold break-words">{titleOf(item)}</p>
     <p className="text-[11px] text-muted-foreground">{sourceOf(item)}</p>
    </button>
    {onSelect&&<Button type="button" data-testid="choose-gallery-artwork" className="mt-2 w-full bg-gold text-obsidian rounded-none text-xs" onClick={()=>onSelect(item)}>USA IMMAGINE</Button>}
   </article>)}
  </div>
  {busy&&<p role="status" className="text-sm text-gold">Caricamento illustrazioni…</p>}
  {failed&&<div role="alert" className="text-sm text-muted-foreground">Galleria non disponibile. <Button type="button" variant="outline" onClick={()=>next!==null?load(next):setRetry(n=>n+1)}>RIPROVA</Button></div>}
  {!busy&&!failed&&!shown.length&&<p className="text-sm text-muted-foreground">{items.length?"Nessuna corrispondenza nelle immagini caricate.":next!==null?"Nessuna illustrazione in questa pagina.":"La tua galleria è ancora vuota."}</p>}
  {next!==null&&<Button type="button" variant="outline" disabled={busy} className="w-full rounded-none" onClick={()=>load(next)}>CARICA ALTRE IMMAGINI</Button>}
  <p className="text-xs text-muted-foreground">{items.length} immagini caricate. Riutilizzarle non richiede crediti AI.</p>
  <Dialog open={!!opened} onOpenChange={open=>{if(!open)setOpened(null);}}>
   {opened&&<DialogContent className="max-w-[min(94vw,760px)] max-h-[90dvh] overflow-y-auto rounded-none bg-obsidian border-gold-deep/50">
    <DialogHeader><DialogTitle className="pr-5 text-gold">{titleOf(opened)}</DialogTitle><DialogDescription>{sourceOf(opened)} · Originale senza cornice</DialogDescription></DialogHeader>
    <img src={artworkUrl(opened.artwork_path)} referrerPolicy="no-referrer" alt={titleOf(opened)} className="mx-auto max-w-full max-h-[60dvh] object-contain"/>
    <div className="flex flex-wrap gap-2">
     <Button type="button" variant="outline" disabled={downloading} onClick={()=>save(opened)}><Download className="w-4 h-4 mr-2"/> {downloading?"SCARICAMENTO…":"SCARICA ORIGINALE"}</Button>
     {onSelect&&<Button type="button" className="bg-gold text-obsidian" onClick={()=>onSelect(opened)}>USA IMMAGINE</Button>}
    </div>
   </DialogContent>}
  </Dialog>
 </div>;
}
export function ArtworkGalleryPicker({onSelect,disabled=false}){
 const [open,setOpen]=React.useState(false);
 return <Dialog open={open} onOpenChange={setOpen}>
  <DialogTrigger asChild><Button type="button" disabled={disabled} data-testid="open-artwork-gallery" variant="outline" className="rounded-none border-gold-deep/50 text-gold font-label text-xs"><Images className="w-4 h-4 mr-2"/> SCEGLI DALLA GALLERIA</Button></DialogTrigger>
  <DialogContent className="max-w-[min(94vw,900px)] max-h-[90dvh] overflow-y-auto rounded-none bg-obsidian border-gold-deep/50">
   <DialogHeader><DialogTitle className="text-gold pr-5">Le tue illustrazioni</DialogTitle><DialogDescription>Scegli un artwork già salvato, senza generarne uno nuovo.</DialogDescription></DialogHeader>
   {open&&<ArtworkGallery onSelect={item=>{onSelect(item);setOpen(false);}}/>}
  </DialogContent>
 </Dialog>;
}
