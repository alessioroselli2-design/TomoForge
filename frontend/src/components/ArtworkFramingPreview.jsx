import React from "react";
import {FramedArtwork} from "./FramedArtwork";
import {artworkWindowFor,artworkWindowStyle} from "@/lib/cardArtworkWindows";
import {artworkFraming} from "@/lib/artworkFraming";
import {beginArtworkGesture,moveArtworkGesture} from "@/lib/artworkGesture";

export function ArtworkFramingPreview({card,src,onChange,onDimensions,disabled=false}){
 const [dimensions,setDimensions]=React.useState(null);
 const [failed,setFailed]=React.useState(false);
 const pointers=React.useRef(new Map());
 const gesture=React.useRef(null);
 const workingAppearance=React.useRef(null);
 const gestureChanged=React.useRef(false);
 const box=artworkWindowFor(card.type);
 const contained=artworkFraming(card.appearance).zoom<100;
 const interactive=!!dimensions&&!failed&&!disabled&&!contained;

 React.useEffect(()=>{
  if(!interactive){pointers.current.clear();gesture.current=null;workingAppearance.current=null;}
 },[interactive]);

 const localPoint=(event,rect)=>({x:event.clientX-rect.left,y:event.clientY-rect.top});
 const rebase=(rect)=>{
  gestureChanged.current=false;
  gesture.current=beginArtworkGesture({iw:dimensions.w,ih:dimensions.h,w:rect.width,h:rect.height,
   appearance:workingAppearance.current,type:card.type,points:[...pointers.current.values()]});
 };
 const down=event=>{
  if(!interactive||event.button!==0||pointers.current.size>=2)return;
  event.preventDefault();
  const rect=event.currentTarget.getBoundingClientRect();
  if(pointers.current.size===0)workingAppearance.current=card.appearance;
  pointers.current.set(event.pointerId,localPoint(event,rect));
  try{event.currentTarget.setPointerCapture(event.pointerId);}catch{/* Capture may be unavailable in older browsers. */}
  rebase(rect);
 };
 const move=event=>{
  if(!interactive||!pointers.current.has(event.pointerId))return;
  event.preventDefault();
  pointers.current.set(event.pointerId,localPoint(event,event.currentTarget.getBoundingClientRect()));
  const start=gesture.current;
  let patch=moveArtworkGesture(start,[...pointers.current.values()]);
  // Returning to the starting crop restores it rather than leaving the last
  // intermediate position. A simple tap must never change automatic mode.
  if(!patch&&start&&gestureChanged.current){
   patch={artwork_mode:"manual",artwork_zoom:start.zoom,artwork_x:start.x,artwork_y:start.y};
  }
  if(!patch||Object.keys(patch).every(key=>workingAppearance.current?.[key]===patch[key]))return;
  gestureChanged.current=true;
  workingAppearance.current={...workingAppearance.current,...patch};
  onChange(patch);
 };
 const end=event=>{
  if(!pointers.current.delete(event.pointerId))return;
  if(interactive&&pointers.current.size)rebase(event.currentTarget.getBoundingClientRect());
  else{gesture.current=null;workingAppearance.current=null;}
 };
 return <div className="my-3 mx-auto w-full max-w-[480px]">
  <div className="border border-gold-deep/50 p-1 bg-obsidian">
   <div data-testid="artwork-gesture-preview" role="group" aria-label="Anteprima interattiva dell'illustrazione"
    className="relative overflow-hidden"
    style={{aspectRatio:`${box.w*5} / ${box.h*7}`,touchAction:interactive?"none":"auto",cursor:interactive?"grab":"default",userSelect:"none"}}
    onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
    <div style={{position:"absolute",inset:0,overflow:"hidden",clipPath:artworkWindowStyle(card.type).clipPath,pointerEvents:"none"}}>
     <FramedArtwork card={card} src={src} alt="Inquadratura della carta" crossOrigin="anonymous" draggable={false}
      style={{display:"block",pointerEvents:"none",userSelect:"none",visibility:failed?"hidden":"visible"}}
      onLoad={event=>{const image=event.currentTarget;const size={src,w:image.naturalWidth,h:image.naturalHeight};setDimensions(size);setFailed(false);onDimensions?.(size);}}
      onError={()=>{setFailed(true);setDimensions(null);onDimensions?.(null);}}/>
    </div>
    {failed&&<div className="absolute inset-0 flex items-center justify-center p-2 text-center text-xs text-muted-foreground">Anteprima non disponibile</div>}
   </div>
  </div>
  {interactive&&<p className="mt-2 text-center text-xs text-muted-foreground">Trascina per spostare · Usa due dita per lo zoom</p>}
 </div>;
}
