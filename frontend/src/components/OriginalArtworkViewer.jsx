import React from "react";
import { Image } from "lucide-react";
import { artworkUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

// The existing saved asset is displayed unchanged, without card masks or crops.
// No generation, upload, database write or public sharing is involved.
export function OriginalArtworkViewer({card}) {
  const [open,setOpen]=React.useState(false);
  const [dimensions,setDimensions]=React.useState(null);
  const [failed,setFailed]=React.useState(false);
  if(!card?.artwork_path)return null;
  return <Dialog open={open} onOpenChange={value=>{
    setOpen(value);
    if(value){setFailed(false);setDimensions(null);}
  }}>
    <DialogTrigger asChild>
      <Button type="button" data-testid="view-original-artwork" variant="outline"
        className="w-full rounded-none border-gold-deep/50 bg-transparent text-gold hover:bg-secondary font-label text-[11px] tracking-wide">
        <Image className="mr-2 h-4 w-4" aria-hidden="true"/> MOSTRA ARTWORK ORIGINALE
      </Button>
    </DialogTrigger>
    <DialogContent className="max-w-[min(94vw,760px)] max-h-[90dvh] overflow-y-auto rounded-none border-gold-deep/50 bg-obsidian p-4 sm:p-6">
      <DialogHeader>
        <DialogTitle className="pr-6 font-heading text-gold">Artwork originale</DialogTitle>
        <DialogDescription>{card.name} · Immagine salvata, senza ritaglio né cornice.</DialogDescription>
      </DialogHeader>
      {open&&!failed&&<img data-testid="original-artwork-image" src={artworkUrl(card.artwork_path)}
        alt={`Illustrazione originale di ${card.name || "questa carta"}`}
        referrerPolicy="no-referrer" draggable={false}
        className="mx-auto block max-w-full rounded-none"
        style={{width:"auto",height:"auto",maxHeight:"65dvh",objectFit:"contain",objectPosition:"center"}}
        onLoad={event=>setDimensions([event.currentTarget.naturalWidth,event.currentTarget.naturalHeight])}
        onError={()=>setFailed(true)}/>}
      {failed&&<p role="alert" className="text-sm text-muted-foreground">Immagine originale non disponibile. Riapri la finestra per riprovare.</p>}
      {dimensions&&<p className="text-center text-xs text-muted-foreground">{dimensions[0]} × {dimensions[1]} pixel</p>}
      <p className="text-xs text-muted-foreground">Questa visualizzazione non modifica la carta e non consuma crediti AI.</p>
    </DialogContent>
  </Dialog>;
}
