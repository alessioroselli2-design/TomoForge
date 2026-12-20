import React from "react";
import {artworkFraming,defaultArtworkFraming} from "@/lib/artworkFraming";
const whole={artwork_mode:"manual",artwork_zoom:0,artwork_x:50,artwork_y:50};
export function ArtworkFramingControls({card,onChange,disabled=false}){
 const values=artworkFraming(card.appearance);
 return <details className="border border-gold-deep/40 p-3">
  <summary className="cursor-pointer font-label text-xs text-gold">REGOLA INQUADRATURA (FACOLTATIVO)</summary>
  <p className="my-2 text-xs text-muted-foreground">{values.mode==="auto"?"Automatica: riempie la cornice con un ritaglio orientato al soggetto, senza deformarlo. Per conservare tutto l'originale scegli Mostra tutta.":"Manuale: puoi ingrandire o spostare l'illustrazione."} Salva per conservare la scelta anche in stampa.</p>
  {values.mode==="manual"&&[["Dimensione", "artwork_zoom",values.zoom,150],["Orizzontale","artwork_x",values.x,100],["Verticale","artwork_y",values.y,100]].map(([label,key,value,max])=><label key={key} className="block py-2 text-xs text-foreground">{label}: {value}%<input type="range" disabled={disabled} min="0" max={max} step="1" value={value} onChange={event=>onChange({artwork_mode:"manual",[key]:Number(event.target.value)})} className="block w-full accent-amber-500" data-testid={key}/></label>)}
  <div className="flex flex-wrap gap-2">
   <button type="button" disabled={disabled||values.mode==="auto"} aria-pressed={values.mode==="auto"} className="border border-gold-deep/50 px-3 py-2 text-xs text-gold disabled:opacity-60" onClick={()=>onChange(defaultArtworkFraming)}>AUTOMATICA · CINEMATICA</button>
   <button type="button" disabled={disabled} className="border border-gold-deep/50 px-3 py-2 text-xs text-gold" onClick={()=>onChange(whole)}>MOSTRA TUTTA</button>
   <button type="button" disabled={disabled} className="border border-gold-deep/50 px-3 py-2 text-xs text-gold" onClick={()=>onChange({...whole,artwork_zoom:100})}>PERSONALIZZA RITAGLIO</button>
  </div>
 </details>;
}
