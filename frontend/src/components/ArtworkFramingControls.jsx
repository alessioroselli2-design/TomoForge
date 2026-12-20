import React from "react";
import {artworkFraming,defaultArtworkFraming,automaticArtworkFocus} from "@/lib/artworkFraming";
import {ArtworkFramingPreview} from "./ArtworkFramingPreview";
import {artworkWindowFor} from "@/lib/cardArtworkWindows";
import {artworkUrl} from "@/lib/api";
const whole={artwork_mode:"manual",artwork_zoom:0,artwork_x:50,artwork_y:50};

export function ArtworkFramingControls({card,onChange,disabled=false}){
 const [open,setOpen]=React.useState(false);
 const [dimensions,setDimensions]=React.useState(null);
 const src=card.artwork_path?artworkUrl(card.artwork_path):null;
 const values=artworkFraming(card.appearance);
 const automatic=values.mode==="auto";
 const contained=!automatic&&values.zoom<100;
 const atDefault=automatic&&values.zoom===100;
 const enterManual=()=>{
  const box=artworkWindowFor(card.type);
  const focus=automatic&&src&&dimensions?.src===src?automaticArtworkFocus(dimensions.w,dimensions.h,box.w*5,box.h*7,card.type):values;
  onChange({artwork_mode:"manual",artwork_zoom:Math.max(100,values.zoom),artwork_x:focus.x,artwork_y:focus.y});
 };
 return <details className="border border-gold-deep/40 p-3" onToggle={event=>setOpen(event.currentTarget.open)}>
  <summary className="cursor-pointer font-label text-xs text-gold">ZOOM E INQUADRATURA (FACOLTATIVO)</summary>
  <div className="my-3 flex flex-wrap gap-2">
   <button type="button" disabled={disabled||atDefault} aria-pressed={automatic} className="border border-gold-deep/50 px-3 py-2 text-xs text-gold disabled:opacity-60" onClick={()=>onChange(defaultArtworkFraming)}>AUTOMATICA</button>
   <button type="button" disabled={disabled||contained&&values.zoom===0} aria-pressed={contained&&values.zoom===0} className="border border-gold-deep/50 px-3 py-2 text-xs text-gold disabled:opacity-60" onClick={()=>onChange(whole)}>MOSTRA TUTTA</button>
   <button type="button" disabled={disabled||!automatic&&!contained} aria-pressed={!automatic&&!contained} className="border border-gold-deep/50 px-3 py-2 text-xs text-gold disabled:opacity-60" onClick={enterManual}>INQUADRATURA MANUALE</button>
  </div>
  {open&&src&&<ArtworkFramingPreview key={src} card={card} src={src} onChange={onChange} onDimensions={setDimensions} disabled={disabled}/>}
  {contained?<p className="my-2 text-xs text-muted-foreground">L'illustrazione resta intera o conserva il precedente adattamento, anche se possono apparire margini. Per zoomare senza margini scegli Automatica o Inquadratura manuale.</p>:<>
   <label className="block py-2 text-xs text-foreground">Zoom: {values.zoom}%
    <input type="range" disabled={disabled} min="100" max="150" step="1" value={values.zoom} onChange={event=>onChange({artwork_mode:values.mode,artwork_zoom:Number(event.target.value)})} className="block w-full accent-amber-500" data-testid="artwork_zoom"/>
   </label>
   <div className="flex justify-between text-[10px] text-muted-foreground"><span>Più scena (100%)</span><span>Primo piano (150%)</span></div>
   <p className="my-2 text-xs text-muted-foreground">Il riquadro resta pieno. 100% mostra la porzione più ampia possibile senza lasciare margini.{automatic?" Il punto di inquadratura è automatico.":""}</p>
  </>}
  {!automatic&&[["Orizzontale","artwork_x",values.x],["Verticale","artwork_y",values.y]].map(([label,key,value])=><label key={key} className="block py-2 text-xs text-foreground">{label}: {value}%<input type="range" disabled={disabled} min="0" max="100" step="1" value={value} onChange={event=>onChange({artwork_mode:"manual",[key]:Number(event.target.value)})} className="block w-full accent-amber-500" data-testid={key}/></label>)}
  <p className="mt-2 text-xs text-muted-foreground">Salva per conservare la scelta anche in stampa.</p>
 </details>;
}
