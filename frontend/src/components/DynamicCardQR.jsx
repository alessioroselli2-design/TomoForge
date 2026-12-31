import React from "react";
import {QRCodeSVG} from "qrcode.react";
import {cardQRBounds,QR_QUIET_MODULES} from "@/lib/printQR";
import {publicDescriptionUrl} from "@/lib/cardDescription";
import {needsDetailsQR} from "@/lib/cardQR";
export function CardQRGraphic({value}){
 return <QRCodeSVG value={value} size={320} level="M" boostLevel={false} marginSize={QR_QUIET_MODULES} bgColor="#ffffff" fgColor="#000000" style={{display:"block",width:"100%",height:"100%"}}/>;
}
export function DynamicCardQR({card}){
 const marker=React.useRef(null);
 const [needed,setNeeded]=React.useState(false);
 const url=publicDescriptionUrl(card);
 React.useLayoutEffect(()=>{
  if(!url)return;
  const root=marker.current?.closest("[data-front-category]");
  if(!root)return;
  let active=true,frame;
  const measure=()=>{if(active)setNeeded(needsDetailsQR(card,root));};
  const update=()=>{if(!active)return;if(typeof requestAnimationFrame==="function"){if(typeof cancelAnimationFrame==="function")cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);}else measure();};
  measure();update();document.fonts?.ready?.then(update);
  const resize=typeof ResizeObserver!=="undefined"?new ResizeObserver(update):null;
  resize?.observe(root);
  const changes=typeof MutationObserver!=="undefined"?new MutationObserver(records=>{if(records.some(r=>!marker.current?.contains(r.target)))update();}):null;
  changes?.observe(root,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["style","data-qr-full"]});
  return()=>{active=false;resize?.disconnect();changes?.disconnect();if(typeof cancelAnimationFrame==="function")cancelAnimationFrame(frame);};
 },[card,url]);
 if(!url)return null;
 const {x,y,w}=cardQRBounds(card.type);
 return <><span ref={marker} hidden aria-hidden="true"/>{needed&&<a data-card-qr href={url} target="_blank" rel="noopener noreferrer" title="Apri la descrizione completa" aria-label="Apri la descrizione completa" style={{position:"absolute",left:`${x*100}%`,top:`${y*100}%`,width:`${w*100}%`,aspectRatio:"1",display:"block",background:"#ffffff",zIndex:30}}><CardQRGraphic value={url}/></a>}</>;
}
