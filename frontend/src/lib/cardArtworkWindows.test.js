import {artworkWindowFor,artworkWindowStyle,traceArtworkWindow} from "./cardArtworkWindows";
import {SPELL_ARTWORK_WINDOW} from "./spellArtworkWindow";
test("six master categories share their measured window, other masters keep their own",()=>{
 const common=artworkWindowFor("race");
 ["feature","feat","item","weapon","armor"].forEach(type=>expect(artworkWindowFor(type)).toBe(common));
 expect(artworkWindowFor("class")).toBe(artworkWindowFor("subclass"));
 expect(artworkWindowFor("monster")).toBe(artworkWindowFor("character"));
 expect(artworkWindowFor("class")).not.toBe(common);
 expect(artworkWindowFor("monster")).not.toBe(common);
 expect(artworkWindowFor("spell")).toBe(SPELL_ARTWORK_WINDOW);
});
test.each(["class","monster","race","spell"])("%s clip is bounded and native path uses the same points",type=>{
 const box=artworkWindowFor(type);
 expect(box.points.every(([x,y])=>x>=0&&x<=1&&y>=0&&y<=1)).toBe(true);
 expect(artworkWindowStyle(type).clipPath).toContain("polygon(");
 const ctx={beginPath:jest.fn(),moveTo:jest.fn(),lineTo:jest.fn(),closePath:jest.fn()};
 traceArtworkWindow(ctx,box,0,0,100,100);
 expect(ctx.lineTo).toHaveBeenCalledTimes(box.points.length-1);
 expect(ctx.closePath).toHaveBeenCalledTimes(1);
});
