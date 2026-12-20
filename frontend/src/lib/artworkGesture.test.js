import {beginArtworkGesture,moveArtworkGesture} from "./artworkGesture";
import {artworkPlacement,defaultArtworkFraming} from "./artworkFraming";
import {artworkWindowFor} from "./cardArtworkWindows";

const portrait={iw:600,ih:900,w:400,h:180,type:"class",appearance:defaultArtworkFraming};
const begin=(points,overrides={})=>beginArtworkGesture({...portrait,...overrides,points});
const p=(x,y)=>({x,y});

test("portrait drag starts from actual automatic framing and does not change zoom",()=>{
 const start=begin([p(200,90)]);
 expect(start.y).toBe(8);
 expect(moveArtworkGesture(start,[p(200,90)])).toBeNull();
 const patch=moveArtworkGesture(start,[p(200,60)]);
 expect(patch).toEqual({artwork_mode:"manual",artwork_zoom:100,artwork_x:50,artwork_y:15});
 expect(moveArtworkGesture(start,[p(200,200)])?.artwork_y).toBe(0);
 expect(moveArtworkGesture(start,[p(200,-1000)])?.artwork_y).toBe(100);
 expect(moveArtworkGesture(start,[p(300,90)])).toBeNull();
});

test("pinch zoom preserves the image point under an off-center pinch and limits zoom",()=>{
 const manual={artwork_mode:"manual",artwork_zoom:110,artwork_x:40,artwork_y:35};
 const start=begin([p(80,60),p(180,60)],{appearance:manual});
 const patch=moveArtworkGesture(start,[p(75,60),p(185,60)]);
 expect(patch.artwork_zoom).toBe(121);
 const result=artworkPlacement(portrait.iw,portrait.ih,portrait.w,portrait.h,patch,portrait.type);
 expect(Math.abs(result.x+start.u*result.width-130)).toBeLessThan(2);
 expect(Math.abs(result.y+start.v*result.height-60)).toBeLessThan(4);
 expect(moveArtworkGesture(start,[p(0,60),p(400,60)]).artwork_zoom).toBe(150);
 expect(moveArtworkGesture(start,[p(129,60),p(131,60)]).artwork_zoom).toBe(100);
 expect(moveArtworkGesture(start,[p(130,60)])).toBeNull();
});

test("whole-image mode remains unchanged and all category crops fill the complete window",()=>{
 expect(begin([p(100,50)],{appearance:{artwork_mode:"manual",artwork_zoom:0}})).toBeNull();
 for(const type of ["class","subclass","spell","race","monster","character","feature","feat","item","weapon","armor","custom"]){
  const box=artworkWindowFor(type),w=box.w*500,h=box.h*700;
  for(const [iw,ih] of [[600,900],[2100,900],[900,900]]){
   const start=begin([p(w*.25,h*.5),p(w*.75,h*.5)],{type,w,h,iw,ih});
   const patch=moveArtworkGesture(start,[p(w*.05,h*.5),p(w*.95,h*.5)]);
   expect(patch.artwork_zoom).toBe(150);
   const result=artworkPlacement(iw,ih,w,h,patch,type);
   expect(result.background).toBe(false);
   expect(result.x).toBeLessThanOrEqual(1e-6);
   expect(result.y).toBeLessThanOrEqual(1e-6);
   expect(result.width+result.x).toBeGreaterThanOrEqual(w-1e-6);
   expect(result.height+result.y).toBeGreaterThanOrEqual(h-1e-6);
  }
 }
});
