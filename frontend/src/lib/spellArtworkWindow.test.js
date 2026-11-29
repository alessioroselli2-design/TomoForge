import {SPELL_ARTWORK_WINDOW, spellArtworkWindowStyle,traceSpellArtworkWindow} from "./spellArtworkWindow";
test("spell artwork follows the full inner window and respects the ornament notches",()=>{
 const {x,y,w,h,points}=SPELL_ARTWORK_WINDOW;
 expect(x).toBeLessThan(.05);expect(y).toBeLessThan(.18);
 expect(x+w).toBeGreaterThan(.95);expect(y+h).toBeGreaterThan(.465);
 expect(points.every(([px,py])=>px>=0&&px<=1&&py>=0&&py<=1)).toBe(true);
 expect(spellArtworkWindowStyle.clipPath).toMatch(/^polygon\(/);
 const ctx={beginPath:jest.fn(),moveTo:jest.fn(),lineTo:jest.fn(),closePath:jest.fn()};
 traceSpellArtworkWindow(ctx,20,30,100,50);
 expect(ctx.moveTo).toHaveBeenCalledWith(20+points[0][0]*100,30+points[0][1]*50);
 expect(ctx.lineTo).toHaveBeenCalledTimes(points.length-1);
 expect(ctx.closePath).toHaveBeenCalledTimes(1);
});
