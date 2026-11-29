import {SPELL_ARTWORK_WINDOW} from "./spellArtworkWindow";

// Inner edges traced on the approved master references. The lower-rail
// adjustments are below these windows and do not affect their coordinates.
// Mirroring the measured left contour preserves the engraved symmetry.
function symmetricWindow(width,height,half,centerTop,centerBottom){
 const right=half.slice().reverse().map(([x,y])=>[width-x,y]);
 const lowerY=half[0][1], shoulder=(width/2-half[0][0])*.58;
 const path=[...half,[width/2,centerTop],...right,
 [width/2+shoulder,lowerY-3],[width/2,centerBottom],[width/2-shoulder,lowerY-3]];
 const xs=path.map(p=>p[0]),ys=path.map(p=>p[1]);
 const l=Math.min(...xs),t=Math.min(...ys),r=Math.max(...xs),b=Math.max(...ys);
 return Object.freeze({x:l/width,y:t/height,w:(r-l)/width,h:(b-t)/height,
 points:Object.freeze(path.map(([x,y])=>Object.freeze([(x-l)/(r-l),(y-t)/(b-t)])))});
}
// Shared 1051x1472 opening: feature, race, feat, item, weapon, armor.
const COMMON=symmetricWindow(1051,1472,[
 [478,644],[138,644],[115,641],[98,634],[92,625],[84,628],[77,630],
 [71,622],[68,611],[78,605],[72,599],[62,601],[53,589],[46,566],
 [46,516],[57,499],[46,484],[46,409],[55,389],[46,378],
 [46,316],[50,302],[57,290],[69,281],[78,277],[72,270],[81,263],
 [95,257],[112,251],[145,248],[154,252],[164,263],[176,250],
 [199,247],[216,243],[237,252],[243,240],[257,234],[281,229],
 [475,229],[493,231],[506,237]
],245,623);
// Class master (1024x1434); subclass shares this exact art window.
const CLASS=symmetricWindow(1024,1434,[
 [466,669],[134,669],[111,667],[96,660],[90,650],[84,654],[76,655],
 [67,647],[65,638],[77,630],[72,622],[61,626],[51,614],[44,592],
 [44,542],[55,524],[44,509],[44,433],[54,412],[44,399],
 [44,331],[48,315],[58,301],[68,294],[79,291],[72,283],[82,274],
 [99,267],[118,263],[146,262],[162,277],[178,262],[202,261],
 [223,257],[238,269],[244,255],[259,250],[280,245],
 [466,245],[485,250],[497,256]
],266,650);
// Monster master (1051x1472); character/custom use the same opening.
const MONSTER=symmetricWindow(1051,1472,[
 [478,594],[151,594],[129,591],[115,585],[112,578],[104,582],[96,579],
 [90,570],[87,561],[98,551],[90,548],[78,551],[69,563],[64,557],
 [60,545],[61,536],[54,529],[55,514],[63,494],[51,480],
 [51,409],[62,392],[51,384],[51,310],[56,289],[64,275],[75,269],
 [85,265],[78,259],[84,251],[105,244],[145,241],[164,253],
 [180,239],[208,236],[232,242],[243,231],[267,224],[290,220],
 [478,220],[495,223],[510,232]
],241,576);

export function artworkWindowFor(type){
 if(type==="spell")return SPELL_ARTWORK_WINDOW;
 if(type==="class"||type==="subclass")return CLASS;
 if(["feature","race","feat","item","weapon","armor"].includes(type))return COMMON;
 return MONSTER;
}
const pct=n=>`${(100*n).toFixed(5)}%`;
export function artworkWindowStyle(type,legacy=false){
 const box=artworkWindowFor(type),left=pct(box.x),top=pct(box.y),width=pct(box.w),height=pct(box.h);
 const clipPath=`polygon(${box.points.map(([x,y])=>pct(x)+" "+pct(y)).join(",")})`;
 return legacy?{"--tf-art-left":left,"--tf-art-top":top,"--tf-art-width":width,"--tf-art-height":height,clipPath,borderRadius:0}:
 {left,top,width,height,clipPath,borderRadius:0,overflow:"hidden"};
}
export function traceArtworkWindow(ctx,box,x,y,w,h){
 ctx.beginPath();
 box.points.forEach(([px,py],i)=>i?ctx.lineTo(x+px*w,y+py*h):ctx.moveTo(x+px*w,y+py*h));
 ctx.closePath();
}
