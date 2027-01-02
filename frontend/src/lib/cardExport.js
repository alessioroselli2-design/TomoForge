import {sheetClassProgression} from "./sheetClassProgression";
import {knownInvocations,invocationLabel} from "./warlockInvocations";
import {zealotChoiceEntries} from "@/lib/zealotMechanics";
import {trainingGroups} from "./proficiencyRules";
import {rangerExplorationEntries} from "@/lib/rangerExploration";
import { resolveCharacterPresentation } from "@/lib/characterCardPresentation";
import {LIVE_CASTER_ROWS} from "@/lib/castingPresentationRows";
import { multiclassContexts,mixedCasterValues,gameClassContexts,classFeatures,missingCastingSummary } from "@/lib/classFeatures";
import { passiveClassRules } from "@/lib/advancedClassRules";
import { normalizeRuleName } from "@/lib/transformationState";
import { buildFrontBlueprint } from "@/lib/cardFrontBlueprint";
import { getFrontStatIcon } from "@/lib/frontStatIcons";
import { getClassPrimaryAbilityIcons } from "@/lib/classPrimaryAbilityIcons";
import { ORNATE_FRAME_URL } from "@/lib/ornateFrame";
import { FRONT_MASTER_URL, MASTER_REGIONS, MONSTER_EMBLEM_BOUNDS, CHARACTER_EMBLEM_BOUNDS } from "@/lib/frontMaster";
import { getFrontEmblem } from "@/lib/frontEmblems";
import { categoryFrontLayout, restoredFrontMaster } from "@/lib/frontCategoryLayouts";
import { fitClassDescription } from "@/lib/classDescriptionFit";
import { getApprovedBack } from "@/lib/cardBacks";
import { getBackCrop, frontMasterSlices, drawCutGuides } from "@/lib/cardPrintGeometry";
import { colorFrontExterior , prepareFrontBackground, paintNativeFrontBackground} from "@/lib/frontExterior";
import { resolveFrontLayers } from "@/lib/frameColorProof";
import html2canvas from "html2canvas";
import { artworkUrl } from "@/lib/api";
import { waitForExportImage, loadExportArtwork } from "@/lib/exportArtwork";
import {artworkFraming,artworkPlacement,artworkAmbientColors} from "@/lib/artworkFraming";
import { SPELL_ARTWORK_WINDOW } from "@/lib/spellArtworkWindow";
import { artworkWindowFor, traceArtworkWindow } from "@/lib/cardArtworkWindows";
import { setA4PrintPreferences } from "@/lib/printFormats";
import {captureExportHeading,paintExportHeading} from "@/lib/exportHeading";
import {captureExportBadge,paintExportBadge} from "@/lib/exportBadge";
import {captureExportBody,paintExportBody,fitBodyText} from "@/lib/exportBody";

const ABILITIES = ["for", "des", "cos", "int", "sag", "car"];

const waitForImages = async (element) => {
  const images = Array.from(element?.querySelectorAll("img") || []);
  await Promise.all(images.map(img=>waitForExportImage(img)));
};

// A single data blueprint drives both the interactive card and every physical export.
export const CARD_CANVAS_SIZE = Object.freeze({ width: 340, height: 476, scale: 3 });

export const SINGLE_CARD_A4_BOUNDS = Object.freeze({
  x: 73.25, y: 104.05, w: 63.5, h: 88.9,
});

export const getCardExportLayout = (card) => {
  const blueprint = buildFrontBlueprint(card);
  return {
    abilities: blueprint.abilities.map(({ label, value }) => [label, value]),
    fields: blueprint.highlights.map(({ label, value }) => [label, value]),
  };
};

const drawFittedText = (ctx, text, x, y, maxWidth, size, family, weight = "400") => {
  let currentSize = size;
  const minSize = Math.min(8, size);
  do {
    ctx.font = `${weight} ${currentSize}px ${family}`;
    currentSize -= 0.5;
  } while (currentSize > minSize && ctx.measureText(text).width > maxWidth);
  ctx.font = `${weight} ${Math.max(minSize, currentSize)}px ${family}`;
  ctx.fillText(text, x, y, maxWidth);
};



const wrapTextLines = (ctx, text, maxWidth) => {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";

  const pushWord = (word) => {
    let segment = "";
    Array.from(word).forEach((character) => {
      const next = segment + character;
      if (segment && ctx.measureText(next).width > maxWidth) {
        lines.push(segment);
        segment = character;
      } else {
        segment = next;
      }
    });
    if (segment) line = segment;
  };

  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      if (ctx.measureText(word).width > maxWidth) pushWord(word);
      else line = word;
    } else {
      if (!line && ctx.measureText(word).width > maxWidth) pushWord(word);
      else line = next;
    }
  });
  if (line) lines.push(line);
  return lines;
};

const drawWrappedText = (ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) => {
  wrapTextLines(ctx, text, maxWidth)
    .slice(0, maxLines)
    .forEach((value, index) => ctx.fillText(value, x, y + index * lineHeight, maxWidth));
};


/* Convert a pre-framed symbol into a soft inset so its baked-in metal rim
   never sits on top of the gold ring already engraved into the master.
   This reproduces the CSS radial mask in PNG and PDF output. */
function drawIntegratedMedallion(ctx, image, source, dest, fadeStart=.26, fadeEnd=.40) {
  const tile=document.createElement("canvas");
  tile.width=source.cell;tile.height=source.cell;
  const layer=tile.getContext("2d");
  const cropSize=source.cell/(source.zoom||1);
  const inset=(source.cell-cropSize)/2;
  layer.drawImage(image,source.x+inset,source.y+inset,cropSize,cropSize,
    0,0,source.cell,source.cell);
  const middle=source.cell/2;
  const feather=layer.createRadialGradient(middle,middle,source.cell*fadeStart,
    middle,middle,source.cell*fadeEnd);
  feather.addColorStop(0,"rgba(0,0,0,1)");
  feather.addColorStop(1,"rgba(0,0,0,0)");
  layer.globalCompositeOperation="destination-in";
  layer.fillStyle=feather;
  layer.fillRect(0,0,source.cell,source.cell);
  layer.globalCompositeOperation="source-over";
  ctx.drawImage(tile,dest.x-dest.size/2,dest.y-dest.size/2,dest.size,dest.size);
}

/* Print the same exact approved frame seen in the editor, with real text and
   true artwork, rather than drawing a second approximation of the design.
   Legacy projects lacking a v7 preview still use the original safe renderer. */
async function renderApprovedMaster(element,card,proofMaster=null) {
 const data=buildFrontBlueprint(card), {width,height,scale}=CARD_CANVAS_SIZE;
 const canvas=document.createElement("canvas");canvas.width=width*scale;canvas.height=height*scale;
 const ctx=canvas.getContext("2d");ctx.scale(scale,scale);
 const master=proofMaster||new Image();
 if(!proofMaster)await new Promise((resolve,reject)=>{
   master.onload=resolve;master.onerror=()=>reject(new Error("Fronte artistico non disponibile"));
   master.src=restoredFrontMaster(categoryFrontLayout(data.type).master||FRONT_MASTER_URL);
   if(master.complete&&master.naturalWidth>0)resolve();
 });
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(master,0,0,width,height);
 // Stretch ONLY a blank master strip, not the rendered card or its contents.
 const mw=master.naturalWidth||master.width||width,mh=master.naturalHeight||master.height||mw*7/5;
 frontMasterSlices(data.type).forEach(s=>ctx.drawImage(master,0,s.sourceY*mh,mw,s.sourceH*mh,0,s.y*height,width,s.h*height));
 const layout=categoryFrontLayout(data.type);
 // V17 is clean already. The old repair would misalign and blur the new artwork.
 const art=element.querySelector(".tf-v3-picture img");
 const artworkDrawn=art?.getAttribute?.("data-is-placeholder")!=="true" &&
   !art?.getAttribute?.("src")?.includes("artwork-placeholder") &&
   paintWindowArtwork(canvas,art,artworkWindowFor(data.type),card.appearance,data.type);
 // The card image, header badge and stat icons all use the same engraved
 // master coordinates as the CSS preview; never offset the source artwork.
 const icon=(data.type==="monster" || data.type==="character") ? null : await loadFrontEmblem(data.emblem);
 if(icon&&data.emblem) {
   if(data.emblem.sprite==="class-original"||
      (data.type==="spell"&&data.emblem.sprite==="school-original")){
     // Use the complete original square PNG, at the same size and center as the CSS card.
     const badgeSize = width * (data.type === "spell" ? 0.255 : 0.26);
     const center = data.type === "character" ? MASTER_REGIONS.emblem : {x:width*.158, y:height*.101};
     ctx.drawImage(icon,center.x-badgeSize/2,center.y-badgeSize/2,badgeSize,badgeSize);
   } else {
     const s=data.emblem,m=MASTER_REGIONS.emblem;
     drawIntegratedMedallion(ctx,icon,
       {x:s.col*s.cell,y:s.row*s.cell,cell:s.cell,zoom:1.2},
       {x:m.x,y:m.y,size:m.r*2},
       .35,.48);
   }
 }
 ctx.fillStyle="#29180e";ctx.textAlign="center";
 if(data.type==="class"){
   drawFittedText(ctx,data.name,width*.5,height*.088,146,
     data.name.length>=17?16:19,"'Cormorant Garamond',Georgia,serif","700");
   ctx.fillStyle="#4a2b1a";
   drawFittedText(ctx,data.subtitle,width*.5,height*.117,142,10,
     "'Spectral',Georgia,serif","400");
 } else {
   drawFittedText(ctx,data.name,MASTER_REGIONS.title.x,MASTER_REGIONS.title.y+5,
     Math.min(MASTER_REGIONS.title.w,150),data.name.length>=27?14:data.name.length>=17?16:17.25,"'Cormorant Garamond',Georgia,serif","700");
   ctx.fillStyle="#4a2b1a";
   drawFittedText(ctx,data.subtitle,MASTER_REGIONS.subtitle.x,MASTER_REGIONS.subtitle.y-4,
     Math.min(MASTER_REGIONS.subtitle.w,142),7.7,"'Spectral',Georgia,serif","400");
 }
 if(data.badge){
   ctx.fillStyle="#fff2db";ctx.font="700 8px Georgia,serif";
   const isLevel=data.badge.top==="LIV.";
   ctx.fillText(data.badge.top,MASTER_REGIONS.badge.x,isLevel?31:37);
   drawFittedText(ctx,data.badge.value,MASTER_REGIONS.badge.x,isLevel?54:51,44,22,"Georgia,serif","700");
 }
 const statY=data.type==="class"?height*.483:MASTER_REGIONS.stats.y;
 const statImages=await Promise.all(data.highlights.map(async it=>{
   const src=data.type==="class"?null:getFrontStatIcon(it.label);
   if(!src)return null;
   const im=new Image();try {
     await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=reject;im.src=src;
       if(im.complete&&im.naturalWidth>0)resolve()});
     return im;
   } catch {return null;}
 }));
 const sx=data.type==="class"?width*.056:MASTER_REGIONS.stats.x;
 const statWidths=data.type==="class"?[.331,.326,.343]:[.32,.35,.33];
 const widths=statWidths.map(f=>f*(data.type==="class"?width*.889:MASTER_REGIONS.stats.w));
 const primaryImages=data.type==="class" ? await Promise.all(data.highlights.slice(0,3).map(async it=>
   it.label==="Abilità primaria" ? Promise.all(getClassPrimaryAbilityIcons(it.fullValue||it.value).map(async info=>
     loadFrontEmblem({src:info.src}).catch(()=>null))) : [])) : [];
 data.highlights.slice(0,3).forEach((it,i)=>{
   const cellW=widths[i]||widths[2],cx=sx+widths.slice(0,i).reduce((a,b)=>a+b,0)+cellW/2,icon=statImages[i];
   const labelCenter=cx;
   const max=cellW-12;
   let valueCenter=cx,valueMaxWidth=max;
   if(data.type==="class"){
     // The new master has the headings printed; only values and selected
     // primary PNGs may be drawn. No baked-in shield/swords duplication.
     const primary=primaryImages[i]||[];
     const start=cx-cellW/2;
     if(i===0&&primary.length>1){
       // Same as the DOM: two 18px originals below the engraved heading,
       // with the unmodified one-line ability value centered underneath.
       const size=18,gap=6,items=primary.slice(0,2);
       const iconStart=cx-(items.length*size+(items.length-1)*gap)/2;
       items.forEach((asset,j)=>{if(asset)ctx.drawImage(asset,iconStart+j*(size+gap),statY+26,size,size);});
       ctx.textAlign="center";ctx.fillStyle="#23160d";
       drawFittedText(ctx,it.value,cx,statY+57,cellW-6,8.2,"Georgia,serif","700");
       return;
     }
     if(i===0&&primary.length===1){
       // Exactly one original 26px PNG; icon and value are one centered row.
       const size=26,gap=6,text=String(it.value||"");
       ctx.font="700 8.6px Georgia,serif";
       const textMax=Math.max(12,cellW-size-gap-8);
       const textActual=Math.min(ctx.measureText(text).width,textMax);
       const iconX=cx-(size+gap+textActual)/2;
       if(primary[0])ctx.drawImage(primary[0],iconX,statY+24,size,size);
       ctx.textAlign="left";ctx.fillStyle="#23160d";
       drawFittedText(ctx,text,iconX+size+gap,statY+41,textMax,8.6,"Georgia,serif","700");
       return;
     }
     // The other Class cells are unchanged (their shield/swords are engraved).
     const x=start+(i===0?5:34),textWidth=Math.max(10,cellW-(x-start)-5);
     const fontSize=i===2?8.2:i===0?8.6:9;
     ctx.textAlign="left";ctx.fillStyle="#23160d";
     const fit=fitBodyText(ctx,it.value,textWidth,31,"Georgia,serif","700",fontSize,5,3);
     ctx.font=`700 ${fit.size}px Georgia,serif`;
     const top=statY+40-(fit.lines.length-1)*fit.lineHeight/2;
     fit.lines.forEach((line,n)=>ctx.fillText(line,x,top+n*fit.lineHeight,textWidth));
     return;
   }
   if(icon&&data.type!=="class"){
     // Exactly the same centered [rune + 5px gap + value] flex group as CSS.
     const runeSize=17,gap=5;
     ctx.font="700 14px Georgia,serif";
     const renderedTextWidth=Math.min(ctx.measureText(it.value).width,max-runeSize-gap);
     const groupWidth=runeSize+gap+renderedTextWidth;
     const runeLeft=cx-groupWidth/2;
     ctx.drawImage(icon,runeLeft,statY+19,runeSize,runeSize);
     valueCenter=runeLeft+runeSize+gap+renderedTextWidth/2;
     valueMaxWidth=Math.max(12,renderedTextWidth);
   }
   ctx.textAlign="center";ctx.fillStyle="#51301c";
   drawFittedText(ctx,it.label,labelCenter,statY+11,max,it.label==="Vel."?7.5:9,"Georgia,serif","700");
   ctx.fillStyle="#1d140c";
   if(it.label==="Vel.") {
     // Full movement modes, no ellipsis or line clipped by the parchment border.
     ctx.font="700 7.8px Georgia,serif";
     const lines=wrapTextLines(ctx,it.value,max-3).slice(0,3);
     const first=statY+(lines.length===1?30:lines.length===2?26:21);
     lines.forEach((line,n)=>ctx.fillText(line,labelCenter,first+n*8,max-3));
   } else {
     drawFittedText(ctx,it.value,valueCenter,statY+32,valueMaxWidth,icon?14:13,"Georgia,serif","700");
   }
 });
 data.abilities.slice(0,6).forEach((it,i)=>{
   const cx=MASTER_REGIONS.abilities.x+(i+.5)*MASTER_REGIONS.abilities.w/6;
   ctx.fillStyle="#402418";ctx.textAlign="center";ctx.font="700 8px Georgia,serif";
   ctx.fillText(it.label,cx,MASTER_REGIONS.abilities.y+15);
   ctx.fillStyle="#23150f";
   drawFittedText(ctx,it.value,cx,MASTER_REGIONS.abilities.y+32,MASTER_REGIONS.abilities.w/6-5,10,"Georgia,serif","700");
 });
 const details=layout.showDetails ? data.details.slice(0,2) : [];
 details.forEach((d,i)=>{
   const x=MASTER_REGIONS.detail.x+8+i*152;
   const detailW=data.spellDieAsset&&i===1?87:136;
   ctx.fillStyle="#2d190e";ctx.textAlign="left";
   drawFittedText(ctx,d.label,x,MASTER_REGIONS.detail.y+12,detailW,9,"Georgia,serif","700");
   ctx.font="9px Spectral,Georgia,serif";
   drawWrappedText(ctx,d.value,x,MASTER_REGIONS.detail.y+27,detailW,11,2);
 });
 const desc=(["class","character"].includes(data.type)?data.displayFullDescription:data.description)||(data.type==="character"?"":"I dettagli appariranno dopo la selezione di un record.");
 if(data.type==="class"){
   // Print exactly the maximum number of complete sentences that fit.
   // No scrollable text and no sentence cut at an arbitrary character count.
   const x=width*.078,y=height*.66+6,w=width*.62,h=height*.255-8,fontSize=8.5,lineHeight=9.6;
   ctx.font=`${fontSize}px Spectral,Georgia,serif`;
   const fitted=fitClassDescription(desc,text=>
     wrapTextLines(ctx,text,w).length*lineHeight<=h);
   const lines=wrapTextLines(ctx,fitted,w);
   ctx.fillStyle="#2d190e";ctx.textAlign="left";
   lines.forEach((line,i)=>ctx.fillText(line,x,y+i*lineHeight,w));
   if(data.classDieAsset){
     const jewel=await loadFrontEmblem({src:data.classDieAsset});
     if(jewel){
       // The PNG already includes its entire gem, number and single metal rim.
       // Never clip, mask, crop or draw a second ring around this Class die.
       const diameter=width*.283,x=width*.833,y=height*.762;
       ctx.drawImage(jewel,x-diameter/2,y-diameter/2,diameter,diameter);
     }
   }
 } else {
   ctx.fillStyle="#2d190e";ctx.textAlign="left";ctx.font="700 10px Georgia,serif";
   if(data.showDescriptionLabel)ctx.fillText(data.descriptionLabel||"Descrizione",MASTER_REGIONS.description.x+8,MASTER_REGIONS.description.y+11);
   ctx.font="10px Spectral,Georgia,serif";
   if(data.type==="character"){
     const x=MASTER_REGIONS.description.x+6,y=MASTER_REGIONS.description.y+30,w=249,h=81,lineHeight=11.8;
     const fitted=fitClassDescription(desc,value=>wrapTextLines(ctx,value,w).length*lineHeight<=h);
     wrapTextLines(ctx,fitted,w).forEach((line,i)=>ctx.fillText(line,x,y+i*lineHeight,w));
   }else{
     drawWrappedText(ctx,desc,MASTER_REGIONS.description.x+8,
       MASTER_REGIONS.description.y+(data.showDescriptionLabel?27:17),
       data.spellDieAsset?201:(card?.id?244:287),12,5);
   }
 }
 if(data.type==="monster"&&data.dice){
   ctx.fillStyle="#3c2013";ctx.textAlign="left";
   drawFittedText(ctx,data.dice,MASTER_REGIONS.description.x+16,
     MASTER_REGIONS.description.y+103,66,10,"Georgia,serif","700");
 }
 if(data.spellDieAsset){
   const jewel=await loadFrontEmblem({src:data.spellDieAsset});
   // The art has its original die label engraved; draw the actual spell formula
   // on a separate parchment slip, never overprint the ruby image.
   if(jewel)ctx.drawImage(jewel,239,342,78,81);
   // A single print-layer formula at the geometric center, matching Safari.
   // No detached parchment label and no pre-engraved text in the spell gem.
   ctx.textAlign="center";ctx.fillStyle="#fff2d6";
   ctx.shadowColor="#26051a";ctx.shadowBlur=2;ctx.shadowOffsetY=1;
   drawFittedText(ctx,data.dice,278,389,64,18,"Georgia,serif","700");
   ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 }
 const qr=element.querySelector('[data-card-qr] canvas');
 if(card?.id&&qr)try {
   const qrX=data.type==="class"?286:(data.spellDieAsset?280:278);
   const qrY=data.type==="class"?415:(data.spellDieAsset?285:414);
   const qrSize=data.type==="class"?22:(data.spellDieAsset?33:42);
   ctx.fillStyle="#fff";ctx.fillRect(qrX,qrY,qrSize,qrSize);
   ctx.drawImage(qr,qrX+3,qrY+3,qrSize-6,qrSize-6);
   ctx.strokeStyle="#b37c38";ctx.lineWidth=1;ctx.strokeRect(qrX,qrY,qrSize,qrSize);
 }catch{}
 canvas.artworkDrawn=artworkDrawn;return canvas;
}

// Premium front v3: the same badge, medallion and parchment information shown
// in CardFront is drawn at physical card size for PNG and both PDF print paths.
const loadFrontEmblem = async (emblem) => {
  if (!emblem) return null;
  const img = new Image();
  try {
    await new Promise((resolve,reject) => {
      img.onload=resolve; img.onerror=reject; img.src=emblem.src;
      if(img.complete && img.naturalWidth>0)resolve();
    });
    return img;
  } catch { return null; }
};
const canvasBox=(ctx,x,y,w,h,fill,stroke="#a3773f")=>{
  ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
  ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
};
// Take the approved Spell DOM as the source of truth, not the old v17 raster.
// Clone into a fixed 5:7 box so exports work even when the source is offscreen.
// All other categories stay on their existing dedicated canvas renderer.
// Canvas cover avoids the html2canvas object-fit limitation on Safari.
export function coverCrop(iw,ih,w,h){
 if(!(iw>0&&ih>0&&w>0&&h>0))return null;
 const fit=Math.max(w/iw,h/ih),sw=w/fit,sh=h/fit;
 return {sx:(iw-sw)/2,sy:(ih-sh)/2,sw,sh};
}
function paintWindowArtwork(canvas,image,box,appearance,type){
 if(!image?.complete||!box)return false;
 const x=box.x*canvas.width,y=box.y*canvas.height,w=box.w*canvas.width,h=box.h*canvas.height;
 const crop=coverCrop(image.naturalWidth,image.naturalHeight,w,h);
 if(!crop)return false;
 const ctx=canvas.getContext("2d");ctx.save();
 try{
  ctx.setTransform(1,0,0,1,0,0);
  traceArtworkWindow(ctx,box,x,y,w,h);
  ctx.clip();
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  const frame=artworkFraming(appearance);
  if(frame.mode==="manual"&&frame.zoom===100&&frame.x===50&&frame.y===50){ctx.drawImage(image,crop.sx,crop.sy,crop.sw,crop.sh,x,y,w,h);return true;}
  const placement=artworkPlacement(image.naturalWidth,image.naturalHeight,w,h,appearance,type);
  if(placement.background){const colors=artworkAmbientColors(image,placement.direction);const gradient=placement.direction==="vertical"?ctx.createLinearGradient(x,y,x,y+h):ctx.createLinearGradient(x,y,x+w,y);colors.forEach((color,i)=>gradient.addColorStop(i/2,color));ctx.fillStyle=gradient;ctx.fillRect(x,y,w,h);}
  ctx.drawImage(image,x+placement.x,y+placement.y,placement.width,placement.height);
  return true;
 }catch{return false;}finally{ctx.restore();}
}
function paintDynamicQR(canvas,source){
 const qr=source.querySelector?.("[data-card-qr] canvas");
 const bounds=source.getBoundingClientRect?.(),rect=qr?.getBoundingClientRect?.();
 if(!qr||!bounds?.width||!bounds?.height||!rect?.width)return;
 const ctx=canvas.getContext("2d");ctx.save();
 try{ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
 const x=(rect.left-bounds.left)/bounds.width*canvas.width,y=(rect.top-bounds.top)/bounds.height*canvas.height;
 const w=rect.width/bounds.width*canvas.width,h=rect.height/bounds.height*canvas.height;
 ctx.fillStyle="#fff";ctx.fillRect(x-1,y-1,w+2,h+2);ctx.drawImage(qr,x,y,w,h);
 }finally{ctx.restore();}
}
async function renderApprovedSpell(element, card,proofBackground=null) {
 const source=element.matches?.('[data-front-category="spell"]')
   ? element : element.querySelector?.('[data-front-category="spell"]');
 if(!source)throw new Error("Anteprima Incantesimo non disponibile");
 const {width,height,scale}=CARD_CANVAS_SIZE;
 const stage=document.createElement("div");
 Object.assign(stage.style,{
   position:"fixed",left:"0",top:"0",width:`${width}px`,height:`${height}px`,
   pointerEvents:"none",zIndex:"-2147483647",
 });
 const clone=source.cloneNode(true);
 Object.assign(clone.style,{width:"100%",height:"100%"});
 // cloneNode does not preserve canvas pixels (the QR code) on its own.
 const originalCanvas=source.querySelectorAll("canvas");
 const clonedCanvas=clone.querySelectorAll("canvas");
 originalCanvas.forEach((original,i)=>{
   const destination=clonedCanvas[i];
   if(!destination)return;
   destination.width=original.width;destination.height=original.height;
   destination.getContext("2d")?.drawImage(original,0,0);
 });
 stage.appendChild(clone);
 document.body.appendChild(stage);
 try {
   const background=proofBackground||await prepareFrontBackground(clone,"spell");
  if(proofBackground){clone.style.backgroundImage="none";clone.style.backgroundColor="transparent";}
   await waitForImages(clone);
   if(document.fonts?.ready)await document.fonts.ready;
   const heading=captureExportHeading(clone);
   const badge=captureExportBadge(clone);
   const body=captureExportBody(clone,"spell");
   const picture=clone.querySelector(".tf-spell-picture"),artwork=picture?.querySelector("img");
   const box=picture?SPELL_ARTWORK_WINDOW:null;
   if(artwork)artwork.style.visibility="hidden";
   clone.querySelectorAll("[data-artwork-fill]").forEach(el=>el.style.visibility="hidden");
   const canvas=await html2canvas(clone,{
     scale,width,height,backgroundColor:null,useCORS:true,logging:false,
     scrollX:0,scrollY:0,
   });
   paintNativeFrontBackground(canvas,background);
   paintExportHeading(canvas,heading);
   paintExportBadge(canvas,badge);
   paintExportBody(canvas,body);
   canvas.artworkDrawn=!!card?.artwork_path && paintWindowArtwork(canvas,artwork,box,card.appearance,"spell");
   paintDynamicQR(canvas,source);
   return canvas;
 } finally {stage.remove();}
}
// Privilegi use their own approved DOM composition. Capture the real card
// for PNG, single PDF, A4 and duplex, exactly as for Incantesimi.
async function renderApprovedFeature(element, card,proofBackground=null) {
 const source=element.matches?.('[data-front-category="feature"]')
   ? element : element.querySelector?.('[data-front-category="feature"]');
 if(!source)throw new Error("Anteprima Privilegio di classe non disponibile");
 const {width,height,scale}=CARD_CANVAS_SIZE;
 const stage=document.createElement("div");
 Object.assign(stage.style,{
   position:"fixed",left:"0",top:"0",width:String(width)+"px",height:String(height)+"px",
   pointerEvents:"none",zIndex:"-2147483647",
 });
 const clone=source.cloneNode(true);
 Object.assign(clone.style,{width:"100%",height:"100%"});
 const originalCanvas=source.querySelectorAll("canvas");
 const clonedCanvas=clone.querySelectorAll("canvas");
 originalCanvas.forEach((original,i)=>{
   const destination=clonedCanvas[i];
   if(!destination)return;
   destination.width=original.width;destination.height=original.height;
   destination.getContext("2d")?.drawImage(original,0,0);
 });
 stage.appendChild(clone);document.body.appendChild(stage);
 try {
   const background=proofBackground||await prepareFrontBackground(clone,"feature");
  if(proofBackground){clone.style.backgroundImage="none";clone.style.backgroundColor="transparent";}
   await waitForImages(clone);
   if(document.fonts?.ready)await document.fonts.ready;
   const heading=captureExportHeading(clone);
   const badge=captureExportBadge(clone);
   const artwork=clone.querySelector(".tf-feature-artwork img");
   if(artwork)artwork.style.visibility="hidden";
   clone.querySelectorAll("[data-artwork-fill]").forEach(el=>el.style.visibility="hidden");
   const canvas=await html2canvas(clone,{
     scale,width,height,backgroundColor:null,useCORS:true,logging:false,
     scrollX:0,scrollY:0,
   });
   paintNativeFrontBackground(canvas,background);
   paintExportHeading(canvas,heading);
   paintExportBadge(canvas,badge);
   canvas.artworkDrawn=paintWindowArtwork(canvas,artwork,artworkWindowFor("feature"),card.appearance,"feature");
   paintDynamicQR(canvas,source);
   return canvas;
 } finally {stage.remove();}
}
// Race uses the actual same DOM layout for preview, PNG, PDF and A4.
async function renderApprovedRace(element,card,proofBackground=null){
 const source=element.matches?.('[data-front-category="race"]')
  ? element : element.querySelector?.('[data-front-category="race"]');
 if(!source)throw new Error("Anteprima Razza non disponibile");
 const {width,height,scale}=CARD_CANVAS_SIZE;
 const stage=document.createElement("div");
 Object.assign(stage.style,{position:"fixed",left:"0",top:"0",
  width:width+"px",height:height+"px",pointerEvents:"none",zIndex:"-2147483647"});
 const clone=source.cloneNode(true);
 Object.assign(clone.style,{width:"100%",height:"100%"});
 stage.appendChild(clone);document.body.appendChild(stage);
 try{
  const background=proofBackground||await prepareFrontBackground(clone,"race");
  if(proofBackground){clone.style.backgroundImage="none";clone.style.backgroundColor="transparent";}
   await waitForImages(clone);
  if(document.fonts?.ready)await document.fonts.ready;
   const heading=captureExportHeading(clone);
   const badge=captureExportBadge(clone);
  const artwork=clone.querySelector(".tf-race-illustration img");
   if(artwork)artwork.style.visibility="hidden";
   clone.querySelectorAll("[data-artwork-fill]").forEach(el=>el.style.visibility="hidden");
   const canvas=await html2canvas(clone,{scale,width,height,backgroundColor:null,
    useCORS:true,logging:false,scrollX:0,scrollY:0});
  paintNativeFrontBackground(canvas,background);
   paintExportHeading(canvas,heading);
   paintExportBadge(canvas,badge);
   canvas.artworkDrawn=paintWindowArtwork(canvas,artwork,artworkWindowFor("race"),card.appearance,"race");
   paintDynamicQR(canvas,source);
  return canvas;
 }finally{stage.remove();}
}
// Capture the same dedicated DOM for these four categories; no legacy atlas or QR.
async function renderApprovedCategory(element,card,proofBackground=null){
 const selector='[data-category-master="approved"]';
 const source=element.matches?.(selector)?element:element.querySelector?.(selector);
 if(!source)throw new Error("Anteprima categoria non disponibile");
 const {width,height,scale}=CARD_CANVAS_SIZE;
 const sourceWidth=source.clientWidth||width,sourceHeight=source.clientHeight||height;
 const stage=document.createElement("div");
 Object.assign(stage.style,{position:"fixed",left:"0",top:"0",width:sourceWidth+"px",height:sourceHeight+"px",pointerEvents:"none",zIndex:"-2147483647"});
 const clone=source.cloneNode(true);
 Object.assign(clone.style,{width:"100%",height:"100%"});
 stage.appendChild(clone);document.body.appendChild(stage);
 try{
  // Isolated proof path: the regular editor and every normal export still use
  // the approved master and exterior geometry. The proof is a separate asset.
  const background=proofBackground||await prepareFrontBackground(clone,clone.getAttribute("data-front-category"));
  if(proofBackground){clone.style.backgroundImage="none";clone.style.backgroundColor="transparent";}
   await waitForImages(clone);
  if(document.fonts?.ready)await document.fonts.ready;
   const heading=captureExportHeading(clone);
   const badge=captureExportBadge(clone);
   const body=captureExportBody(clone,"category");
  const artwork=clone.querySelector(".tf-category-artwork img");
   if(artwork)artwork.style.visibility="hidden";
   clone.querySelectorAll("[data-artwork-fill]").forEach(el=>el.style.visibility="hidden");
   const capture=await html2canvas(clone,{scale:width*scale/sourceWidth,width:sourceWidth,height:sourceHeight,backgroundColor:null,useCORS:true,logging:false,scrollX:0,scrollY:0});
  const canvas=document.createElement("canvas");canvas.width=width*scale;canvas.height=height*scale;
  canvas.getContext("2d").drawImage(capture,0,0,canvas.width,canvas.height);
  paintNativeFrontBackground(canvas,background);
   paintExportHeading(canvas,heading);
   paintExportBadge(canvas,badge);
   paintExportBody(canvas,body);
   canvas.artworkDrawn=paintWindowArtwork(canvas,artwork,artworkWindowFor(clone.getAttribute("data-front-category")),card.appearance,card.type);
   paintDynamicQR(canvas,source);
  return canvas;
 }finally{stage.remove();}
}
// Existing renderer remains untouched for Class, Monster and all other types.
async function renderRawCardCanvas(element,card,frontLayers){
 if(!element)throw new Error("Card render unavailable");
 await waitForImages(element);
 if(document.fonts?.ready)await document.fonts.ready;
 // Old callers/fixtures without the new DOM keep the legacy safe path.
 // Every live Spell card is rendered from the approved DOM through html2canvas.
 if(card?.type==="spell" && (element.matches?.('[data-front-category="spell"]') ||
   element.querySelector?.('[data-front-category="spell"]')))
   return renderApprovedSpell(element,card,frontLayers?.background);
 if(card?.type==="feature" && (element.matches?.('[data-front-category="feature"]') ||
   element.querySelector?.('[data-front-category="feature"]')))
   return renderApprovedFeature(element,card,frontLayers?.background);
 if(card?.type==="race" && (element.matches?.('[data-front-category="race"]') ||
   element.querySelector?.('[data-front-category="race"]')))
   return renderApprovedRace(element,card,frontLayers?.background);
 if(["feat","item","weapon","armor"].includes(card?.type) &&
   (element.matches?.('[data-category-master="approved"]')||element.querySelector?.('[data-category-master="approved"]')))
   return renderApprovedCategory(element,card,frontLayers?.background);
 return renderApprovedMaster(element,card,frontLayers?.background);
}

export async function renderCardCanvas(element,card,frontLayers){
 card=await resolveCharacterPresentation(card);
 const canRender=frontLayers===undefined&&typeof document.createElement("canvas").getContext("2d")?.getImageData==="function";
 frontLayers=await resolveFrontLayers(card?.type,frontLayers,canRender);
 if(frontLayers && frontLayers.type!==card?.type)throw new Error("Master di prova incompatibile con la categoria");
 const raw=await renderRawCardCanvas(element,card,frontLayers);
 // A saved artwork must never silently disappear from an export. The DOM
 // preview may have removed its failed <img> or Safari may have failed to
 // decode a clone. Recover the original from its authenticated file URL.
 if(card?.artwork_path && raw.artworkDrawn!==true){
   try{
     const original=await loadExportArtwork(artworkUrl(card.artwork_path));
     raw.artworkDrawn=paintWindowArtwork(raw,original,artworkWindowFor(card.type),card.appearance,card.type);
   }catch{raw.artworkDrawn=false;}
   if(!raw.artworkDrawn)throw new Error(`Artwork non disponibile: ${card.name||"carta"}. Riprova l'esportazione.`);
 }
 const canvas=await colorFrontExterior(raw,card?.type,frontLayers?.trim);
 canvas.artworkDrawn=raw.artworkDrawn;
 if (["monster","character"].includes(card?.type)) {
   const emblem = getFrontEmblem(card);
   if (emblem) {
     const image = await loadFrontEmblem(emblem);
     if (!image) throw new Error(`Simbolo non disponibile: ${emblem.label}`);
     // The master context is already scaled for print. Paint above the exterior rail.
     const {width, height} = CARD_CANVAS_SIZE;
     const bounds = card.type==="character" ? CHARACTER_EMBLEM_BOUNDS : MONSTER_EMBLEM_BOUNDS;
     const size = width * bounds.width;
     canvas.getContext("2d").drawImage(image, width * bounds.left, height * bounds.top, size, size);
   }
 }
 return canvas;
}

// Dedicated back renderer for duplex sheets and card PDFs. Keeping the back
// independent from DOM capture prevents motto and wordmark clipping on iOS.
export async function renderCardBackCanvas(card) {
  // The same official artwork is used in preview, PNG, individual PDF and A4.
  // Load it explicitly to avoid a blank canvas on Safari/iPhone.
  const { scale, width, height } = CARD_CANVAS_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  const art = getApprovedBack(card);
  const image = new Image();
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error(`Dorso ufficiale non disponibile: ${art.src}`));
    image.src = art.src;
    if (image.complete && image.naturalWidth > 0) resolve();
  });
  const iw=image.naturalWidth||canvas.width,ih=image.naturalHeight||iw*7/5;
  const crop=getBackCrop(art.file,iw,ih);
  ctx.drawImage(image,crop.x,crop.y,crop.w,crop.h,0,0,canvas.width,canvas.height);
  return canvas;
}

// These adapters keep the user-facing export routes on the same dedicated
// canvas path as the regression tests, rather than reintroducing DOM capture.
export const createCardPng = renderCardCanvas;
export const createCardBackPng = (card) => renderCardBackCanvas(card);

export async function addSingleCardPdfPages(pdf, element, card) {
  const front = await renderCardCanvas(element, card);
  pdf.addImage(front.toDataURL("image/png"), "PNG", 0, 0, 63.5, 88.9);
  const back = await renderCardBackCanvas(card);
  pdf.addPage([63.5, 88.9], "portrait");
  pdf.addImage(back.toDataURL("image/png"), "PNG", 0, 0, 63.5, 88.9);
  return { front, back };
}

export async function addPrintSheetCard(pdf, element, card, bounds, back = false, frontLayers) {
  const canvas = back
    ? await renderCardBackCanvas(card)
    : await renderCardCanvas(element, card, frontLayers);
  pdf.addImage(canvas.toDataURL("image/png"), "PNG", bounds.x, bounds.y, bounds.w, bounds.h);
  drawCutGuides(pdf,bounds);
  return canvas;
}

export async function addSingleCardA4PdfPages(pdf, element, card, frontLayers) {
  setA4PrintPreferences(pdf,true);
  const front = await addPrintSheetCard(pdf, element, card, SINGLE_CARD_A4_BOUNDS, false, frontLayers);
  pdf.addPage();
  const back = await addPrintSheetCard(pdf, null, card, SINGLE_CARD_A4_BOUNDS, true);
  return { front, back };
}

// A character sheet is intentionally a separate fixed-coordinate renderer:
// unlike a trading card it needs the whole A4 surface and must remain stable
// when saved as a browser PDF on desktop or mobile.
export const CHARACTER_SHEET_CANVAS_SIZE = Object.freeze({ width: 794, height: 1123, scale: 2 });

const sheetValue = (value, fallback = "—") => hasSheetValue(value) ? String(value) : fallback;
const hasSheetValue = (value) => value !== undefined && value !== null && String(value).trim() !== "";

const sheetListItems = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return value.split(/\n|,/);
  return [];
};

// Print unlocked, locally verified grants in the existing privilege box. A
// saved hand-entered privilege stays intact; the same named automatic grant
// must not appear twice. Unrecognized or other-edition characters keep their
// original manual data instead of inheriting 2014 mechanics.
export function sheetPrivilegeItems(attrs={},sourceRefs=[],catalog=null){
 const items=[...sheetListItems(attrs.privilegi?.length?attrs.privilegi:attrs.abilita_sottoclasse),...rangerExplorationEntries(attrs,sourceRefs),...zealotChoiceEntries(attrs,sourceRefs)];
 const label=item=>typeof item==="string"?item.trim():item?.nome||item?.name||"";
 const seen=new Set(items.map(item=>normalizeRuleName(label(item))).filter(Boolean));
 const add=(name,aliases=[])=>{const key=normalizeRuleName(name);if(!key)return;const keys=[key,...aliases.map(normalizeRuleName)],duplicate=keys.some(x=>seen.has(x));for(const value of keys)seen.add(value);if(!duplicate)items.push(name);};
 if(gameClassContexts(attrs,sourceRefs).some(c=>c.edition==="2014")){
  // Resource state can be malformed in an old character; do not make the
  // entire PDF unavailable because of one counter or optional passive state.
  try{for(const feature of classFeatures(attrs,sourceRefs))add(feature.label,feature.aliases??[]);}catch{/* preserve manual grants */}
  try{for(const passive of passiveClassRules(attrs,sourceRefs))add(passive.name);}catch{/* preserve manual grants */}
  try{for(const invocation of knownInvocations(attrs,sourceRefs))add(invocationLabel(invocation));}catch{/* preserve manual grants */}
  for(const row of sheetClassProgression(attrs,catalog,sourceRefs))add(row.name);
 }
 for(const talent of sheetListItems(attrs.talenti)){const name=label(talent);if(name&&!seen.has(normalizeRuleName(name)))add("Talento: "+name);}
 return items;
}

const sheetTextLines = (items = []) => sheetListItems(items)
  .map((item) => typeof item === "string" ? item.trim() : item?.nome || item?.name || "")
  .filter(Boolean)
  .join(" · ") || "—";

const sheetBox = (ctx, x, y, width, height, label, value, color = "#d4af37") => {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.font = "700 9px 'Cinzel', Georgia, serif";
  ctx.fillText(label.toUpperCase(), x + 10, y + 15, width - 20);
  ctx.fillStyle = "#201b15";
  ctx.font = "600 16px 'Spectral', Georgia, serif";
  drawWrappedText(ctx, String(value || "—"), x + 10, y + 35, width - 20, 17, Math.max(1, Math.floor((height - 28) / 17)));
};

const sheetListLines = (ctx, value, width) => {
  ctx.font = "600 16px 'Spectral', Georgia, serif";
  return wrapTextLines(ctx, sheetTextLines(value), width);
};

const drawSheetBoxLines = (ctx, x, y, width, height, label, lines, color = "#d4af37") => {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.font = "700 9px 'Cinzel', Georgia, serif";
  ctx.fillText(label.toUpperCase(), x + 10, y + 15, width - 20);
  ctx.fillStyle = "#201b15";
  ctx.font = "600 16px 'Spectral', Georgia, serif";
  const maxLines = Math.max(1, Math.floor((height - 28) / 17));
  lines.slice(0, maxLines).forEach((line, index) => {
    ctx.fillText(line, x + 10, y + 35 + index * 17, width - 20);
  });
};

const createCharacterSheetCanvas = async (card, catalog=null) => {
  if (document.fonts?.ready) await document.fonts.ready;
  const { width, height, scale } = CHARACTER_SHEET_CANVAS_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  const attrs = card.attributes || {};
  ctx.fillStyle = "#f5edd7";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#5f4720";
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.strokeStyle = "#b69347";
  ctx.lineWidth = 1;
  ctx.strokeRect(27, 27, width - 54, height - 54);

  ctx.fillStyle = "#34220e";
  ctx.font = "700 30px 'Cinzel Decorative', Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("SCHEDA DEL PERSONAGGIO", width / 2, 70);
  ctx.font = "italic 15px 'Spectral', Georgia, serif";
  ctx.fillStyle = "#765925";
  ctx.fillText("TomeForge · dati regolamentari e scelte dell'avventuriero", width / 2, 94);
  ctx.textAlign = "left";

  sheetBox(ctx, 48, 118, 382, 58, "Nome", sheetValue(card.name));
  sheetBox(ctx, 444, 118, 302, 58, "Livello", sheetValue(attrs.livello));
  const composition = multiclassContexts(attrs, card.source_refs);
  const identitySections = [];
  if (composition.length) {
    // Keep class levels and subclass owners on paper, even for long splits.
    // Two rows fit above the abilities; the existing A4 overflow renderer
    // carries every remaining row instead of clipping the composition.
    sheetBox(ctx, 48, 188, 224, 75, "Razza", sheetValue(attrs.razza));
    const classValues = composition.map(({name, level}) => `${name} ${level}`);
    const subclassValues = composition.flatMap(({name, sub}, index) =>
      sub ? [`${name}: ${attrs.livelli_classi[index].sottoclasse}`] : []);
    for (const [label, values, x, boxWidth] of [
      ["Classi", classValues, 284, 224], ["Sottoclassi", subclassValues, 520, 226],
    ]) {
      ctx.font = "600 16px 'Spectral', Georgia, serif";
      // Three or more short class/level labels can share the same line;
      // keep each class and its level together, preserving the approved box.
      let lines=[];
      if(label==="Classi"&&values.length>2){
        let current="";
        for(const value of values){const next=current?current+" · "+value:value;if(current&&ctx.measureText(next).width>boxWidth-20){lines.push(current);current=value;}else current=next;}
        if(current)lines.push(current);
      }else lines=(values.length?values:["—"]).flatMap(value=>wrapTextLines(ctx,value,boxWidth-20));
      drawSheetBoxLines(ctx, x, 188, boxWidth, 75, label, lines);
      identitySections.push({label, height: 75, lines});
    }
  } else {
    sheetBox(ctx, 48, 188, 224, 58, "Razza", sheetValue(attrs.razza));
    sheetBox(ctx, 284, 188, 224, 58, "Classe", sheetValue(attrs.classe));
    sheetBox(ctx, 520, 188, 226, 58, "Sottoclasse", sheetValue(attrs.sottoclasse));
  }

  const abilityY = 268;
  const abilityWidth = 111;
  ABILITIES.forEach((ability, index) => {
    const x = 48 + index * (abilityWidth + 6);
    ctx.fillStyle = "#34220e";
    ctx.fillRect(x, abilityY, abilityWidth, 77);
    ctx.strokeStyle = "#b69347";
    ctx.strokeRect(x, abilityY, abilityWidth, 77);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f5d77a";
    ctx.font = "700 11px 'Cinzel', Georgia, serif";
    ctx.fillText(ability.toUpperCase(), x + abilityWidth / 2, abilityY + 22);
    ctx.fillStyle = "#fff8e7";
    ctx.font = "700 30px 'Spectral', Georgia, serif";
    ctx.fillText(sheetValue(attrs[ability]), x + abilityWidth / 2, abilityY + 57);
  });
  ctx.textAlign = "left";

  sheetBox(ctx, 48, 365, 168, 60, "Classe armatura", sheetValue(attrs.classe_armatura));
  sheetBox(ctx, 228, 365, 168, 60, "Punti ferita", sheetValue(attrs.punti_ferita));
  sheetBox(ctx, 408, 365, 168, 60, "Bonus competenza", sheetValue(attrs.bonus_competenza));
  const mixedCasting=card[LIVE_CASTER_ROWS]??mixedCasterValues(attrs,card.source_refs);
  if(mixedCasting.length){
    const label="CD incantesimi",height=75;
    ctx.font="600 16px 'Spectral', Georgia, serif";
    const lines=mixedCasting.flatMap(c=>wrapTextLines(ctx,`${c.name}: ${c.dc??"—"}`,138));
    drawSheetBoxLines(ctx,588,365,158,height,label,lines);
    identitySections.push({label,height,lines});
  }else sheetBox(ctx, 588, 365, 158, 60, "CD incantesimi", sheetValue(attrs.cd_incantesimi||missingCastingSummary(attrs,card.source_refs).cd_incantesimi));

  // The approved stat boxes remain in place. The unused line below the
  // left-hand boxes carries the projected speed without moving any artwork.
  if(hasSheetValue(attrs.velocita)){
    ctx.fillStyle="#765925";
    ctx.font="600 12px 'Spectral', Georgia, serif";
    const speedLines=wrapTextLines(ctx,"VELOCITÀ: "+sheetValue(attrs.velocita),338);
    ctx.fillText(speedLines[0],48,439,338);
    identitySections.push({label:"Velocità",height:45,lines:speedLines});
  }
  const trainingHeight=118,trainingLabel="Competenze";
  ctx.font="600 16px 'Spectral', Georgia, serif";
  const trainingLines=trainingGroups(attrs).filter(r=>r.values.length).flatMap(r=>wrapTextLines(ctx,r.label+": "+r.values.join(" · "),318));
  drawSheetBoxLines(ctx,48,448,338,trainingHeight,trainingLabel,trainingLines.length?trainingLines:["—"]);
  identitySections.push({label:trainingLabel,height:trainingHeight,lines:trainingLines});

  const slotLabel="Slot incantesimi",slotHeight=118;
  const slotValues=(Array.isArray(attrs.slot_incantesimi)?attrs.slot_incantesimi:[]).map(slot=>`L${slot?.livello||"?"}: ${Math.max(0,Number(slot?.totale||0)-Number(slot?.usati||0))}/${slot?.totale||0}${slot?.recupero==="breve"?" (Patto)":slot?.recupero==="manuale"?" (manuale)":slot?.origine==="tf:sorcery"?" (stregoneria)":""}`);
  const slotLines=sheetListLines(ctx,slotValues,318);
  drawSheetBoxLines(ctx,408,448,338,slotHeight,slotLabel,slotLines);
  identitySections.push({label:slotLabel,height:slotHeight,lines:slotLines});
  const listSections = [
    {
      label: "Privilegi",
      value: sheetPrivilegeItems(attrs,card.source_refs,catalog),
      x: 48,
      y: 586,
      width: 338,
      height: 140,
    },
    {
      label: "Incantesimi",
      value: attrs.incantesimi,
      x: 408,
      y: 586,
      width: 338,
      height: 140,
    },
    {
      label: "Equipaggiamento",
      value: attrs.equipaggiamento,
      x: 48,
      y: 746,
      width: 338,
      height: 140,
    },
  ].map((section) => ({
    ...section,
    lines: sheetListLines(ctx, section.value, section.width - 20),
  }));
  listSections.forEach((section) => {
    drawSheetBoxLines(ctx, section.x, section.y, section.width, section.height, section.label, section.lines);
  });
  sheetBox(ctx, 408, 746, 338, 140, "Note / tratti", sheetValue(attrs.tratti || card.description));

  ctx.strokeStyle = "#b69347";
  ctx.strokeRect(48, 908, 698, 138);
  ctx.fillStyle = "#765925";
  ctx.font = "700 10px 'Cinzel', Georgia, serif";
  ctx.fillText("FONTI NORMATIVE COLLEGATE", 60, 928);
  ctx.fillStyle = "#34220e";
  ctx.font = "14px 'Spectral', Georgia, serif";
  const sourceNames=[...(card.source_refs||[]).map(reference=>`${reference.filename||"Manuale"} · p. ${reference.page||"?"}`),...sheetClassProgression(attrs,catalog,card.source_refs).map(r=>`${r.source.title||"Manuale"} · p. ${r.source.page||"?"}`)];
  const sources=[...new Map(sourceNames.map(v=>[normalizeRuleName(v),v])).values()].join("  |  ")||"Nessuna fonte normativa collegata.";
  const sourceLines=wrapTextLines(ctx,sources,674);
  sourceLines.slice(0,4).forEach((line,i)=>ctx.fillText(line,60,953+i*18,674));
  identitySections.push({label:"Fonti normative",height:96,lines:sourceLines});

  ctx.fillStyle = "#765925";
  ctx.font = "italic 11px 'Spectral', Georgia, serif";
  ctx.textAlign = "center";
  if([...identitySections,...listSections].some(section=>section.lines.length>Math.max(1,Math.floor((section.height-28)/17))))ctx.fillText("Altre voci nelle pagine successive.",width/2,1065);
  ctx.fillText("I valori inseriti o tirati dall'avventuriero non vengono sostituiti dai riferimenti.", width / 2, 1081);
  ctx.textAlign = "left";
  return { canvas, listSections: [...identitySections, ...listSections] };
};

const drawSheetFrame = (ctx, title, subtitle) => {
  const { width, height } = CHARACTER_SHEET_CANVAS_SIZE;
  ctx.fillStyle = "#f5edd7";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#5f4720";
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.strokeStyle = "#b69347";
  ctx.lineWidth = 1;
  ctx.strokeRect(27, 27, width - 54, height - 54);
  ctx.fillStyle = "#34220e";
  ctx.font = "700 30px 'Cinzel Decorative', Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(title, width / 2, 70);
  ctx.font = "italic 15px 'Spectral', Georgia, serif";
  ctx.fillStyle = "#765925";
  ctx.fillText(subtitle, width / 2, 94);
  ctx.textAlign = "left";
};

const createCharacterSheetOverflowCanvas = (card, sections, pageNumber) => {
  const { width, height, scale } = CHARACTER_SHEET_CANVAS_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  drawSheetFrame(ctx, "CONTENUTI AGGIUNTIVI", `${card.name || "Personaggio"} · pagina ${pageNumber}`);

  const contentX = 48;
  const contentWidth = width - 96;
  const contentBottom = height - 77;
  const lineHeight = 20;
  const sectionHeaderHeight = 30;
  let y = 132;
  ctx.font = "600 16px 'Spectral', Georgia, serif";

  sections.forEach((section) => {
    if (!section.lines.length) return;
    if (y + sectionHeaderHeight + lineHeight > contentBottom) {
      y = contentBottom;
      return;
    }
    ctx.fillStyle = "#765925";
    ctx.font = "700 12px 'Cinzel', Georgia, serif";
    ctx.fillText(section.label.toUpperCase(), contentX, y, contentWidth);
    y += sectionHeaderHeight;
    ctx.fillStyle = "#201b15";
    ctx.font = "600 16px 'Spectral', Georgia, serif";
    section.lines.forEach((line) => {
      if (y + lineHeight > contentBottom) return;
      ctx.fillText(line, contentX + 12, y, contentWidth - 12);
      y += lineHeight;
    });
  });

  ctx.fillStyle = "#765925";
  ctx.font = "italic 11px 'Spectral', Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Continua nella pagina successiva se sono presenti altre voci.", width / 2, height - 42);
  ctx.textAlign = "left";
  return canvas;
};

const paginateSheetOverflow = (sections) => {
  const contentBottom = CHARACTER_SHEET_CANVAS_SIZE.height - 77;
  const lineHeight = 20;
  const sectionHeaderHeight = 30;
  const pages = [];
  let page = [];
  let y = 132;

  const pushPage = () => {
    if (page.length) pages.push(page);
    page = [];
    y = 132;
  };

  sections.forEach((section) => {
    let remaining = section.lines;
    while (remaining.length) {
      if (y + sectionHeaderHeight + lineHeight > contentBottom) pushPage();
      const availableLines = Math.floor((contentBottom - y - sectionHeaderHeight) / lineHeight);
      if (availableLines < 1) {
        pushPage();
        continue;
      }
      const lines = remaining.slice(0, availableLines);
      page.push({ label: section.label, lines });
      y += sectionHeaderHeight + lines.length * lineHeight;
      remaining = remaining.slice(lines.length);
      if (remaining.length && y + sectionHeaderHeight + lineHeight > contentBottom) pushPage();
    }
  });
  pushPage();
  return pages;
};

export async function renderCharacterSheetCanvases(card,catalog=null) {
  card=await resolveCharacterPresentation(card);
  if (document.fonts?.ready) await document.fonts.ready;
  const { canvas, listSections } = await createCharacterSheetCanvas(card,catalog);
  const overflowSections = listSections.map((section) => {
    const maxLines = Math.max(1, Math.floor((section.height - 28) / 17));
    return { label: section.label, lines: section.lines.slice(maxLines) };
  }).filter((section) => section.lines.length);
  if (!overflowSections.length) return [canvas];

  const overflowPages = paginateSheetOverflow(overflowSections);
  return [
    canvas,
    ...overflowPages.map((sections, index) => createCharacterSheetOverflowCanvas(card, sections, index + 2)),
  ];
}

export async function renderCharacterSheetCanvas(card) {
  const [canvas] = await renderCharacterSheetCanvases(card);
  return canvas;
}

export async function addCharacterSheetPdfPages(pdf, card, catalog=null) {
  const sheets = await renderCharacterSheetCanvases(card,catalog);
  sheets.forEach((sheet, index) => {
    if (index) pdf.addPage();
    pdf.addImage(sheet.toDataURL("image/png"), "PNG", 0, 0, 210, 297);
  });
  return sheets;
}

export async function addCharacterSheetPdfPage(pdf, card) {
  const sheet = await renderCharacterSheetCanvas(card);
  pdf.addImage(sheet.toDataURL("image/png"), "PNG", 0, 0, 210, 297);
  return sheet;
}

