import React from "react";
import {artworkWindowFor} from "@/lib/cardArtworkWindows";
import {artworkFraming,artworkPlacement,automaticArtworkFocus,artworkAmbientColors,artworkAmbientGradient} from "@/lib/artworkFraming";
export function FramedArtwork({card={},src,style,onLoad,onError,...props}){
 const [size,setSize]=React.useState(null);
 const framing=artworkFraming(card.appearance);
 const box=artworkWindowFor(card.type);
 const placeholder=props["data-is-placeholder"]===true||src?.includes("artwork-placeholder.svg");
 const position=!placeholder&&size&&size.src===src?artworkPlacement(size.w,size.h,box.w*5,box.h*7,card.appearance,card.type):null;
 const automatic=framing.mode==="auto";
 const standard=placeholder||automatic||(framing.mode==="manual"&&framing.zoom===100&&framing.x===50&&framing.y===50);
 const focus=automatic&&size?.src===src?automaticArtworkFocus(size.w,size.h,box.w*5,box.h*7,card.type):{x:framing.x,y:framing.y};
 const custom=position&&!standard;
 const imgStyle=custom?{position:"absolute",left:position.x/(box.w*5)*100+"%",top:position.y/(box.h*7)*100+"%",width:position.width/(box.w*5)*100+"%",height:position.height/(box.h*7)*100+"%",maxWidth:"none",maxHeight:"none",objectFit:"fill",right:"auto",bottom:"auto"}:{width:"100%",height:"100%",objectFit:standard?"cover":"contain",objectPosition:focus.x+"% "+focus.y+"%"};
 return <>
  {custom&&position.background&&<span data-artwork-fill aria-hidden="true" style={{position:"absolute",inset:0,backgroundImage:artworkAmbientGradient(size?.colors?.[position.direction],position.direction),pointerEvents:"none"}}/>}
  <img {...props} src={src} style={{...style,...imgStyle}} onLoad={event=>{const image=event.currentTarget;setSize({src,w:image.naturalWidth,h:image.naturalHeight,colors:placeholder?null:{horizontal:artworkAmbientColors(image),vertical:artworkAmbientColors(image,"vertical")}});onLoad?.(event);}} onError={onError}/>
 </>;
}
