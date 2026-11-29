// Trace the actual inner engraving of the approved spell master, not its
// rectangular bounding box. Coordinates measured on the 1051 × 1472 reference
// view; normalized once for any card resolution. The same path is used by
// the editor and native PNG/PDF canvas. Keep the ornamental gems visible.
const MASTER_W=1051, MASTER_H=1472;
const FRAME_POINTS=[
 [46,326],[49,316],[55,310],[64,306],[76,303],[74,294],[81,286],
 [94,278],[110,273],[136,270],[150,271],[165,287],[180,273],
 [205,270],[224,266],[239,275],[246,265],[260,258],[281,255],
 [480,255],[497,257],[507,265],[525,276],[543,264],[553,257],[570,255],
 [770,255],[790,259],[804,267],[812,275],[828,266],[845,270],[870,273],
 [885,287],[901,271],[916,270],[941,274],[957,280],[969,289],[977,299],
 [975,303],[988,307],[996,315],[1005,327],
 [1005,393],[1001,406],[994,419],[1001,430],[1005,445],
 [1005,516],[994,535],[1005,551],[1005,606],[1002,620],[995,633],
 [987,641],[978,644],[980,653],[975,662],[966,670],[951,677],[938,679],
 [938,684],[923,688],[573,688],[557,686],[546,677],[525,665],
 [504,677],[493,686],[478,688],[128,688],[113,684],[113,679],[100,677],
 [85,670],[76,662],[71,653],[73,644],[64,641],[56,633],[49,620],[46,606],
 [46,551],[57,535],[46,516],[46,445],[50,430],[57,419],[50,406],[46,393],
];
const left=46,top=255,right=1005,bottom=688;
export const SPELL_ARTWORK_WINDOW=Object.freeze({
 x:left/MASTER_W,y:top/MASTER_H,w:(right-left)/MASTER_W,h:(bottom-top)/MASTER_H,
 points:Object.freeze(FRAME_POINTS.map(([x,y])=>Object.freeze([(x-left)/(right-left),(y-top)/(bottom-top)]))),
});
const pct=n=>`${(n*100).toFixed(5)}%`;
export const spellArtworkWindowStyle=Object.freeze({
 left:pct(SPELL_ARTWORK_WINDOW.x),top:pct(SPELL_ARTWORK_WINDOW.y),
 width:pct(SPELL_ARTWORK_WINDOW.w),height:pct(SPELL_ARTWORK_WINDOW.h),
 clipPath:`polygon(${SPELL_ARTWORK_WINDOW.points.map(([x,y])=>pct(x)+" "+pct(y)).join(",")})`,
});
export function traceSpellArtworkWindow(ctx,x,y,w,h){
 ctx.beginPath();
 SPELL_ARTWORK_WINDOW.points.forEach(([px,py],i)=>{
  if(i===0)ctx.moveTo(x+px*w,y+py*h);
  else ctx.lineTo(x+px*w,y+py*h);
 });
 ctx.closePath();
}
