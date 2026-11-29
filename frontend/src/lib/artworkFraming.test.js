import {artworkPlacement,artworkFraming,artworkAmbientGradient} from "./artworkFraming";
test("whole portrait fits inside landscape with scenic fill and no deformation",()=>{
 const p=artworkPlacement(600,900,900,400,{artwork_zoom:0});
 expect(p.height).toBeCloseTo(400);expect(p.width/p.height).toBeCloseTo(2/3);expect(p.background).toBe(true);
 const normal=artworkPlacement(600,900,900,400,{});
 expect(normal.width).toBeCloseTo(900);expect(normal.background).toBe(false);
 expect(artworkFraming({artwork_zoom:-4,artwork_x:120})).toEqual({zoom:0,x:100,y:50});
});

test("the uncovered area is a color-only gradient, not a second image",()=>{
 const fill=artworkAmbientGradient(["#123456","#234567","#345678"]);
 expect(fill).toBe("linear-gradient(90deg,#123456 0%,#234567 50%,#345678 100%)");
 expect(fill).not.toContain("url(");
});
