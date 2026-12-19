/* Offline asset preparation: keep original master geometry and preserve
 * every pixel outside the calibrated parchment-only regions. Run with sharp:
 * node prepareParchmentMasters.cjs <v18 directory> <v19 directory>
 */
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const W = 2040, H = 2856;
const PAPER = [249, 229, 186];
const names = [
 'front-master-v17', 'master-classe-5x7-senza-muscolo-e-anello-20261118',
 'master-incantesimo-5x7-v1', 'master-privilegi-5x7', 'master-razze-5x7',
 'master-talento-5x7', 'master-oggetto-magico-5x7', 'master-arma-5x7',
 'master-armatura-5x7'
];
const clamp = (v, min=0, max=1) => Math.max(min, Math.min(max,v));
const smooth = t => { t=clamp(t); return t*t*(3-2*t); };
const rect = (x0,y0,x1,y1) => [Math.round(x0*W),Math.round(y0*H),Math.round(x1*W),Math.round(y1*H)];
const at=(x,y)=>(y*W+x)*3;
const median = values => { values.sort((a,b)=>a-b); return values[Math.floor(values.length/2)]; };

// Source rectangles are measured on the native 2040-by-2856 master. Each
// old label patch is replaced using the untouched paper on the same scanline.
// Smooth blending and small native grain retain the original shading.
function repair(data, [x0,y0,x1,y1,topFade=3,bottomFade=10,donorX=null], feather=10) {
 const src=Buffer.from(data);
 for(let y=y0;y<y1;y++) {
   const colors = [[],[],[]], right=[[],[],[]];
   for(let dy=-3;dy<=3;dy++)for(let dx=1;dx<=8;dx++)for(let q=0;q<3;q++){
     colors[q].push(src[at(x0-dx,y+dy)+q]);
     right[q].push(src[at(x1+dx,y+dy)+q]);
   }
   const a=colors.map(median),b=right.map(median);
   for(let x=x0;x<x1;x++){
     let mix=smooth(Math.min(x-x0,x1-1-x)/(donorX===null?feather:24))*smooth((y-y0)/topFade)*smooth((y1-1-y)/bottomFade);
     const t=(x-x0)/(x1-x0);
     const i=at(x,y);
     // Grain from a clean adjacent sample, zero mean; not a flat opaque fill.
     const grain=((Math.imul(x+17,73856093)^Math.imul(y+11,19349663)) & 3)*.65-1;
     if(donorX!==null)mix*=paperWeight(src[i],src[i+1],src[i+2]);
     for(let q=0;q<3;q++){
       const clean=donorX===null?a[q]*(1-t)+b[q]*t+grain:src[at(donorX+Math.floor((x-x0)/(x1-x0)*120),y)+q];
       data[i+q]=Math.round(src[i+q]*(1-mix)+clamp(clean,0,255)*mix);
     }
   }
 }
}
const ghostRepairs = [
 // Subtitle residue, deliberately clear of the engraved rule.
 [719,298,759,334], [894,296,958,334],
 // First stat row: CA / PF / CD Inc.
 [322,1196,497,1267],[916,1196,1104,1267],[1497,1196,1759,1267],
 // Six ability headings.
 [152,1466,343,1535],[458,1466,658,1535],
 [750,1466,968,1535],[1044,1466,1260,1535],
 [1344,1466,1550,1535],[1662,1466,1875,1535],
 // Two detail heading panels and old descending glyphs.
 [150,1722,550,1791,3,13,610],[1033,1722,1450,1791,3,13,1480],
 [300,1780,359,1797,3,2],[1195,1780,1255,1797,3,2]
];

const title=rect(.29,.036,.71,.143);
const artClass=rect(.045,.191,.955,.452);
const artCommon=rect(.045,.173,.955,.429);
const thirds=(y0,y1)=>[[.045,.337],[.365,.638],[.665,.955]].map(([x0,x1])=>rect(x0,y0,x1,y1));
const quarters=(y0,y1)=>[[.045,.269],[.294,.487],[.513,.706],[.731,.955]].map(([x0,x1])=>rect(x0,y0,x1,y1));
const common=[title,artCommon,...thirds(.461,.539),rect(.045,.572,.955,.938)];
const zones={
 'master-classe-5x7-senza-muscolo-e-anello-20261118':[title,artClass,...thirds(.493,.617),rect(.045,.653,.955,.925)],
 'master-incantesimo-5x7-v1':[title,artClass,...quarters(.49,.573),
   ...[[.045,.332],[.36,.639],[.667,.955]].map(([a,b])=>rect(a,.601,b,.657)),
   rect(.045,.691,.955,.832),rect(.075,.862,.925,.923)]
};
function paperWeight(r,g,b) {
 // Smooth confidence in pale parchment. Burgundy gems, dark ink, copper,
 // black lines, and saturated gold do not receive the paper colour offset.
 return smooth((r-208)/35)*smooth((g-170)/49)*smooth((b-105)/55);
}
function normalizePanel(data,[x0,y0,x1,y1]){
 const samples=[[],[],[]],dx=x1-x0,dy=y1-y0;
 for(let y=Math.round(y0+dy*.23);y<y1-dy*.23;y+=5)
 for(let x=Math.round(x0+dx*.23);x<x1-dx*.23;x+=5){
   const i=at(x,y);
   if(paperWeight(data[i],data[i+1],data[i+2])>.94)
     for(let q=0;q<3;q++)samples[q].push(data[i+q]);
 }
 if(samples[0].length<30)throw new Error('No safe paper sample');
 const base=samples.map(median);
 const delta=PAPER.map((v,q)=>v-base[q]);
 const fade=Math.min(40,Math.floor(dy*.22),Math.floor(dx*.18));
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const i=at(x,y);
   const p=paperWeight(data[i],data[i+1],data[i+2]);
   const alpha=p*smooth(Math.min(x-x0,y-y0,x1-1-x,y1-1-y)/fade);
   for(let q=0;q<3;q++)data[i+q]=clamp(Math.round(data[i+q]+delta[q]*alpha),0,255);
 }
 return {base,delta};
}
(async()=>{
 const [src,dest]=process.argv.slice(2);
 if(!src||!dest)throw new Error('Input and output master directories required');
 await fs.mkdir(dest,{recursive:true});
 for(const name of names){
   const source=path.join(src,name+'.webp');
   const {data,info}=await sharp(source).removeAlpha().raw().toBuffer({resolveWithObject:true});
   if(info.width!==W||info.height!==H||info.channels!==3)throw new Error(name+' has unexpected dimensions');
   if(name==='front-master-v17'){
     for(const repairRect of ghostRepairs)repair(data,repairRect);
   }else{
     if(name.startsWith("master-classe-"))repair(data,[145,1532,445,1720,25,30],32);
     console.log(name,(zones[name]||common).map(zone=>normalizePanel(data,zone)));
   }
   // Keep the app mobile-friendly: native 2040 x 2856 WebP, high quality.
   // All unmasked source pixels are unchanged before WebP encoding.
   const output=path.join(dest,name+'.webp');
   await sharp(data,{raw:{width:W,height:H,channels:3}})
      .webp({quality:98,effort:4,smartSubsample:true}).toFile(output);
   console.log(output,(await fs.stat(output)).size);
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
