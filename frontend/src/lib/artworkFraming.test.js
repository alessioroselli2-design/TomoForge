import {artworkPlacement,artworkFraming,artworkAmbientGradient,defaultArtworkFraming} from "./artworkFraming";
import {artworkWindowFor} from "./cardArtworkWindows";

test("historical defaults and newly selected gallery images fit automatically",()=>{
 for(const appearance of [undefined,{}, {artwork_zoom:100,artwork_x:50,artwork_y:50,artwork_mode:null},defaultArtworkFraming]){
  expect(artworkFraming(appearance).mode).toBe("auto");
  const p=artworkPlacement(600,900,900,400,appearance);
  expect(p.height).toBeCloseTo(400);expect(p.width/p.height).toBeCloseTo(2/3);expect(p.background).toBe(true);
  expect(p.x).toBeCloseTo((900-p.width)/2);
 }
});

test("non-default historical manual adjustments and explicit centered crop stay unchanged",()=>{
 const p=artworkPlacement(600,900,900,400,{artwork_zoom:0});
 expect(p.height).toBeCloseTo(400);expect(p.width/p.height).toBeCloseTo(2/3);
 const normal=artworkPlacement(600,900,900,400,{artwork_mode:"manual",artwork_zoom:100});
 expect(normal.width).toBeCloseTo(900);expect(normal.background).toBe(false);
 expect(artworkFraming({artwork_zoom:-4,artwork_x:120})).toEqual({mode:"manual",zoom:0,x:100,y:50});
 expect(artworkFraming({artwork_zoom:100,artwork_y:25}).mode).toBe("manual");
 expect(artworkFraming({artwork_mode:"manual",artwork_zoom:100}).mode).toBe("manual");
});

const inside=(x,y,points)=>{
 let yes=false;
 points.forEach(([ax,ay],i)=>{
  const [bx,by]=points[(i+1)%points.length];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)yes=!yes;
 });
 return yes;
};
test.each(["spell","monster","character","class","subclass","feature","race","feat","item","weapon","armor","custom"])("fits original portrait, square and landscape inside %s engraved outline, with the same proportions in print",type=>{
 const box=artworkWindowFor(type),w=box.w*5,h=box.h*7;
 for(const [iw,ih] of [[600,900],[1000,1000],[2100,900],[3500,900]]){
  const p=artworkPlacement(iw,ih,w,h,{},box.points);
  expect(p.width/p.height).toBeCloseTo(iw/ih);
  expect(p.x).toBeGreaterThanOrEqual(-1e-10);expect(p.y).toBeGreaterThanOrEqual(-1e-10);
  // Sample just inside the full fitted image, including against jewel notches.
  for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
   expect(inside((p.x+p.width*(.0001+.9998*i/20))/w,(p.y+p.height*(.0001+.9998*j/20))/h,box.points)).toBe(true);
  }
  const print=artworkPlacement(iw,ih,w*68,h*68,{},box.points);
  for(const key of ["x","y","width","height"])expect(print[key]).toBeCloseTo(p[key]*68);
  expect(print.background).toBe(p.background);
 }
});

test("the uncovered area is a directional color-only gradient, not a second image",()=>{
 const fill=artworkAmbientGradient(["#123456","#234567","#345678"]);
 expect(fill).toBe("linear-gradient(90deg,#123456 0%,#234567 50%,#345678 100%)");
 expect(fill).not.toContain("url(");
 expect(artworkAmbientGradient(["#123456","#234567","#345678"],"vertical")).toContain("180deg");
 expect(artworkPlacement(3000,500,900,400,{}).direction).toBe("vertical");
});
