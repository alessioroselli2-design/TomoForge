const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))&&v!=null?Math.max(min,Math.min(max,Number(v))):fallback;
// Legacy cards with the old centered 100% default never had an explicit
// crop choice. Preserve every non-default legacy adjustment, and distinguish
// future deliberate centered crops from the automatic mode.
export function artworkFraming(appearance={}){
 const zoom=clamp(appearance?.artwork_zoom,0,150,100),x=clamp(appearance?.artwork_x,0,100,50),y=clamp(appearance?.artwork_y,0,100,50);
 const mode=appearance?.artwork_mode==="manual"?"manual":appearance?.artwork_mode==="auto"?"auto":
  zoom===100&&x===50&&y===50?"auto":"manual";
 return {mode,zoom,x,y};
}
export const defaultArtworkFraming={artwork_mode:"auto",artwork_zoom:100,artwork_x:50,artwork_y:50};

// Maximum centered, aspect-preserving rectangle that stays inside the
// engraved window, including the inward tips of the decorative jewels.
// The limiting scale is the minimum weighted L-infinity distance from the
// center to each boundary segment (endpoints and changes of dominant axis).
function safeContain(iw,ih,w,h,points){
 let fit=Math.min(w/iw,h/ih);
 if(!points?.length)return fit;
 const relative=([x,y])=>[(x-.5)*w*2/iw,(y-.5)*h*2/ih];
 points.forEach((point,i)=>{
  const [ax,ay]=relative(point),[bx,by]=relative(points[(i+1)%points.length]);
  const dx=bx-ax,dy=by-ay;
  const candidates=[0,1];
  for(const [numerator,denominator] of [[-ax,dx],[-ay,dy],[ay-ax,dx-dy],[-ay-ax,dx+dy]]){
   if(denominator!==0){const t=numerator/denominator;if(t>0&&t<1)candidates.push(t);}
  }
  for(const t of candidates)fit=Math.min(fit,Math.max(Math.abs(ax+t*dx),Math.abs(ay+t*dy)));
 });
 return fit;
}

// Auto is the largest uncut original in the engraved window. Manual zoom
// retains its previous meaning: 0 = contain, 100 = cover, 150 = closer.
export function artworkPlacement(iw,ih,w,h,appearance,points){
 if(!(iw>0&&ih>0&&w>0&&h>0))return null;
 const {mode,zoom,x,y}=artworkFraming(appearance);
 const contain=Math.min(w/iw,h/ih),cover=Math.max(w/iw,h/ih);
 const scale=mode==="auto"?safeContain(iw,ih,w,h,points):zoom<=100?contain+(cover-contain)*zoom/100:cover*zoom/100;
 const width=iw*scale,height=ih*scale;
 const horizontal=mode==="auto"?50:x,vertical=mode==="auto"?50:y;
 return {x:(w-width)*horizontal/100,y:(h-height)*vertical/100,width,height,background:width<w*(1-1e-8)||height<h*(1-1e-8),
  direction:(w-width)/w>=(h-height)/h?"horizontal":"vertical"};
}

// A smooth, image-derived ambient colour wash. Never draw a second recognizable
// copy of the artwork in the uncovered area. The editor and print share these stops.
const fallbackAmbient=Object.freeze(["#20252a","#343a3c","#20252a"]);
export function artworkAmbientColors(image,direction="horizontal"){
 try{
  const w=image.naturalWidth,h=image.naturalHeight;
  if(!w||!h)return fallbackAmbient;
  const tile=document.createElement("canvas");tile.width=direction==="vertical"?1:3;tile.height=direction==="vertical"?3:1;
  const ctx=tile.getContext("2d");
  if(!ctx?.getImageData)return fallbackAmbient;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(image,0,0,tile.width,tile.height);
  const rgba=ctx.getImageData(0,0,tile.width,tile.height).data;
  return [0,4,8].map(i=>"#"+[rgba[i],rgba[i+1],rgba[i+2]].map(v=>Math.round(v*.72+8).toString(16).padStart(2,"0")).join(""));
 }catch{return fallbackAmbient;}
}
export function artworkAmbientGradient(colors=fallbackAmbient,direction="horizontal"){
 return `linear-gradient(${direction==="vertical"?180:90}deg,${colors[0]} 0%,${colors[1]} 50%,${colors[2]} 100%)`;
}
