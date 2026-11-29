const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))&&v!=null?Math.max(min,Math.min(max,Number(v))):fallback;
export function artworkFraming(appearance={}){
 return {zoom:clamp(appearance.artwork_zoom,0,150,100),x:clamp(appearance.artwork_x,0,100,50),y:clamp(appearance.artwork_y,0,100,50)};
}
export const defaultArtworkFraming={artwork_zoom:100,artwork_x:50,artwork_y:50};
// 0 = whole original, 100 = cover, 150 = closer. Always preserve aspect ratio.
export function artworkPlacement(iw,ih,w,h,framing){
 if(!(iw>0&&ih>0&&w>0&&h>0))return null;
 const {zoom,x,y}=artworkFraming(framing);
 const contain=Math.min(w/iw,h/ih),cover=Math.max(w/iw,h/ih);
 const scale=zoom<=100?contain+(cover-contain)*zoom/100:cover*zoom/100;
 const width=iw*scale,height=ih*scale;
 return {x:(w-width)*x/100,y:(h-height)*y/100,width,height,background:width<w-.01||height<h-.01};
}
