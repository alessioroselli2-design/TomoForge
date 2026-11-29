import React from "react";
import {artworkWindowFor} from "@/lib/cardArtworkWindows";
import {artworkFraming,artworkPlacement,artworkAmbientColors,artworkAmbientGradient} from "@/lib/artworkFraming";
export function FramedArtwork({card={},src,style,onLoad,onError,...props}){
 const [size,setSize]=React.useState(null);
 const framing=artworkFraming(card.appearance);
 const box=artworkWindowFor(card.type);
 const position=size&&size.src===src?artworkPlacement(size.w,size.h,box.w*5,box.h*7,card.appearance):null;
 const standard=framing.zoom===100&&framing.x===50&&framing.y===50;
 const custom=position&&!standard;
 const imgStyle=custom?{position:"absolute",left:position.x/(box.w*5)*100+"%",top:position.y/(box.h*7)*100+"%",width:position.width/(box.w*5)*100+"%",height:position.height/(box.h*7)*100+"%",maxWidth:"none",maxHeight:"none",objectFit:"fill",right:"auto",bottom:"auto"}:{width:"100%",height:"100%",objectFit:"cover",objectPosition:framing.x+"% "+framing.y+"%"};
 return <>
  {custom&&position.background&&<span data-artwork-fill aria-hidden="true" style={{position:"absolute",inset:0,backgroundImage:artworkAmbientGradient(size?.colors),pointerEvents:"none"}}/>}
  <img {...props} src={src} style={{...style,...imgStyle}} onLoad={event=>{setSize({src,w:event.currentTarget.naturalWidth,h:event.currentTarget.naturalHeight,colors:artworkAmbientColors(event.currentTarget)});onLoad?.(event);}} onError={onError}/>
 </>;
}
