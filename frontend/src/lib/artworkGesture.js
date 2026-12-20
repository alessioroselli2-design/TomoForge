import {artworkFraming,artworkPlacement,automaticArtworkFocus} from "./artworkFraming";

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const center=points=>points.length===2?{x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2}:points[0];
const distance=points=>points.length===2?Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y):1;

// Capture the image point beneath the finger(s), using the exact same crop
// geometry as the card and exports. A change in finger count starts a new gesture.
export function beginArtworkGesture({iw,ih,w,h,appearance,type,points}){
 const framing=artworkFraming(appearance);
 if(framing.zoom<100||![1,2].includes(points.length))return null;
 const placement=artworkPlacement(iw,ih,w,h,appearance,type);
 if(!placement)return null;
 const focus=framing.mode==="auto"?automaticArtworkFocus(iw,ih,w,h,type):framing;
 const mid=center(points);
 return {iw,ih,w,h,type,zoom:framing.zoom,x:focus.x,y:focus.y,count:points.length,
  center:mid,distance:Math.max(1,distance(points)),u:(mid.x-placement.x)/placement.width,v:(mid.y-placement.y)/placement.height};
}

export function moveArtworkGesture(start,points){
 if(!start||points.length!==start.count)return null;
 const mid=center(points);
 const zoom=start.count===2?clamp(Math.round(start.zoom*Math.max(1,distance(points))/start.distance),100,150):start.zoom;
 if(zoom===start.zoom&&mid.x===start.center.x&&mid.y===start.center.y)return null;
 const placement=artworkPlacement(start.iw,start.ih,start.w,start.h,{artwork_mode:"manual",artwork_zoom:zoom},start.type);
 const position=(desired,overflow,original)=>overflow>1e-6?Math.round(clamp(-desired/overflow*100,0,100)):original;
 const x=position(mid.x-start.u*placement.width,placement.width-start.w,start.x);
 const y=position(mid.y-start.v*placement.height,placement.height-start.h,start.y);
 if(zoom===start.zoom&&x===start.x&&y===start.y)return null;
 return {artwork_mode:"manual",artwork_zoom:zoom,artwork_x:x,artwork_y:y};
}
