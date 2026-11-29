import React from "react";
import {QRCodeCanvas} from "qrcode.react";
import {publicDescriptionUrl} from "@/lib/cardDescription";
import {needsDetailsQR} from "@/lib/cardQR";
export function DynamicCardQR({card,className="tf-dynamic-qr"}){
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
 return <><span ref={marker} hidden aria-hidden="true"/>{needed&&<a className={className} data-card-qr href={url} target="_blank" rel="noopener noreferrer" title="Apri la descrizione completa" aria-label="Apri la descrizione completa"><QRCodeCanvas value={url} size={46} level="M" marginSize={1} bgColor="#ffffff" fgColor="#10131c"/></a>}</>;
}
