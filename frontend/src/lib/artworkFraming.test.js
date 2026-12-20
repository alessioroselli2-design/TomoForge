import {artworkPlacement,artworkFraming,artworkAmbientGradient,defaultArtworkFraming,automaticArtworkFocus} from "./artworkFraming";
import {artworkWindowFor} from "./cardArtworkWindows";

test("historical defaults and newly selected gallery images use cinematic full bleed",()=>{
 for(const appearance of [undefined,{}, {artwork_zoom:100,artwork_x:50,artwork_y:50,artwork_mode:null},defaultArtworkFraming]){
  expect(artworkFraming(appearance).mode).toBe("auto");
  const p=artworkPlacement(600,900,900,400,appearance,"class");
  expect(p.width).toBeCloseTo(900);expect(p.width/p.height).toBeCloseTo(2/3);
  expect(p.background).toBe(false);expect(p.x).toBeCloseTo(0);
  expect(p.y).toBeCloseTo((400-p.height)*.08);
 }
});

test("non-default historical manual adjustments and explicit centered crop stay unchanged",()=>{
 const p=artworkPlacement(600,900,900,400,{artwork_zoom:0},"class");
 expect(p.height).toBeCloseTo(400);expect(p.width/p.height).toBeCloseTo(2/3);
 expect(p.background).toBe(true);
 const normal=artworkPlacement(600,900,900,400,{artwork_mode:"manual",artwork_zoom:100},"class");
 expect(normal.width).toBeCloseTo(900);expect(normal.background).toBe(false);
 expect(normal.y).toBeCloseTo((400-normal.height)*.5);
 expect(artworkFraming({artwork_zoom:-4,artwork_x:120})).toEqual({mode:"manual",zoom:0,x:100,y:50});
 expect(artworkFraming({artwork_zoom:100,artwork_y:25}).mode).toBe("manual");
 expect(artworkFraming({artwork_mode:"manual",artwork_zoom:100}).mode).toBe("manual");
});

test.each(["spell","monster","character","class","subclass","feature","race","feat","item","weapon","armor","custom"])("fills %s engraved outline from portraits, squares and panoramas without distortion or bands, with the same proportions in print",type=>{
 const box=artworkWindowFor(type),w=box.w*5,h=box.h*7;
 for(const [iw,ih] of [[600,900],[1000,1000],[2100,900],[3500,900]]){
  const p=artworkPlacement(iw,ih,w,h,{},type);
  expect(p.width/p.height).toBeCloseTo(iw/ih);
  expect(p.x).toBeLessThanOrEqual(1e-10);expect(p.y).toBeLessThanOrEqual(1e-10);
  expect(p.x+p.width).toBeGreaterThanOrEqual(w-1e-10);
  expect(p.y+p.height).toBeGreaterThanOrEqual(h-1e-10);
  expect(p.background).toBe(false);
  const print=artworkPlacement(iw,ih,w*68,h*68,{},type);
  for(const key of ["x","y","width","height"])expect(print[key]).toBeCloseTo(p[key]*68);
  expect(print.background).toBe(p.background);
 }
});

test("portrait figures prioritize the upper subject; landscapes and items stay centered",()=>{
 expect(automaticArtworkFocus(600,900,900,400,"class")).toEqual({x:50,y:8});
 expect(automaticArtworkFocus(1200,900,900,400,"character")).toEqual({x:50,y:22});
 expect(automaticArtworkFocus(600,900,900,400,"item")).toEqual({x:50,y:50});
 expect(automaticArtworkFocus(2100,900,900,400,"monster")).toEqual({x:50,y:50});
 const p=artworkPlacement(600,900,900,400,{},"class");
 // Barbarian regression: the face near 13% of the portrait is visible, rather
 // than being chopped off by the old vertically centered cover.
 expect(p.y+p.height*.13).toBeGreaterThan(0);
 expect(p.y+p.height*.13).toBeLessThan(400);
});

test("the optional manual whole-image background remains a color-only gradient",()=>{
 const fill=artworkAmbientGradient(["#123456","#234567","#345678"]);
 expect(fill).toBe("linear-gradient(90deg,#123456 0%,#234567 50%,#345678 100%)");
 expect(fill).not.toContain("url(");
 expect(artworkAmbientGradient(["#123456","#234567","#345678"],"vertical")).toContain("180deg");
 expect(artworkPlacement(3000,500,900,400,{artwork_zoom:0}).direction).toBe("vertical");
});


test.each(["class","monster","character","spell","weapon"])("automatic zoom retains full bleed and its focus for %s",type=>{
 for(const [iw,ih] of [[600,900],[1000,1000],[2100,900]]){
  const base=artworkPlacement(iw,ih,900,400,{artwork_mode:"auto",artwork_zoom:100},type);
  const close=artworkPlacement(iw,ih,900,400,{artwork_mode:"auto",artwork_zoom:135},type);
  const focus=automaticArtworkFocus(iw,ih,900,400,type);
  expect(close.width).toBeCloseTo(base.width*1.35);
  expect(close.height).toBeCloseTo(base.height*1.35);
  expect(close.x).toBeCloseTo((900-close.width)*focus.x/100);
  expect(close.y).toBeCloseTo((400-close.height)*focus.y/100);
  expect(close.background).toBe(false);
  expect(close.x+close.width).toBeGreaterThanOrEqual(900-1e-10);
  expect(close.y+close.height).toBeGreaterThanOrEqual(400-1e-10);
 }
 expect(artworkFraming({artwork_mode:"auto",artwork_zoom:20}).zoom).toBe(100);
});
