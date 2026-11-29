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

// A smooth, image-derived ambient colour wash. Never draw a second recognizable
// copy of the artwork in the uncovered area. The editor and print share these stops.
const fallbackAmbient=Object.freeze(["#20252a","#343a3c","#20252a"]);
export function artworkAmbientColors(image){
 try{
  const w=image.naturalWidth,h=image.naturalHeight;
  if(!w||!h)return fallbackAmbient;
  const tile=document.createElement("canvas");tile.width=3;tile.height=1;
  const ctx=tile.getContext("2d");
  if(!ctx?.getImageData)return fallbackAmbient;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(image,0,0,3,1);
  const rgba=ctx.getImageData(0,0,3,1).data;
  return [0,4,8].map(i=>"#"+[rgba[i],rgba[i+1],rgba[i+2]].map(v=>Math.round(v*.72+8).toString(16).padStart(2,"0")).join(""));
 }catch{return fallbackAmbient;}
}
export function artworkAmbientGradient(colors=fallbackAmbient){
 return `linear-gradient(90deg,${colors[0]} 0%,${colors[1]} 50%,${colors[2]} 100%)`;
}
