import { artworkWindowFor } from "./cardArtworkWindows";

// Standard trim 63.5 × 88.9 mm. The 20 mm square includes the four-module
// white quiet zone. Other card formats scale proportionally with their trim.
export const PRINT_QR_MM = 20;
export const QR_QUIET_MODULES = 4;
const CARD_W_MM=63.5, CARD_H_MM=88.9;

// Put the QR on the lower/right part of the illustration, not over a gem,
// description, rule text, stat block or the approved decorative frame.
export function cardQRBounds(type) {
 const art=artworkWindowFor(type),w=PRINT_QR_MM/CARD_W_MM,h=PRINT_QR_MM/CARD_H_MM;
 return {x:art.x+art.w-w-.075,y:art.y+(art.h-h)/2,w,h};
}

// qrcode.react's SVG uses contiguous horizontal dark-module runs. Parse
// the actual generated vector, including the margin in the SVG viewBox.
// Validate every command so a library format change fails rather than
// silently producing a different, unscannable QR.
export function readQRMatrix(svg) {
 if(!svg)return null;
 const view=String(svg.getAttribute("viewBox")||"").trim().split(/\s+/).map(Number);
 const modules=view[2];
 if(view.length!==4||view[0]!==0||view[1]!==0||modules!==view[3]||
   !Number.isInteger(modules)||modules<29||modules>185||(modules-29)%4!==0)
   throw new Error("Geometria QR non valida");
 const path=svg.querySelector('path[fill="#000000"]')?.getAttribute("d")||"";
 const commands=/M(\d+)[ ,]+(\d+)\s*h(\d+)v1H(\d+)z/g;
 let match,consumed=0;
 const runs=[];
 while((match=commands.exec(path))){
   if(match.index!==consumed)throw new Error("Tracciato QR non valido");
   consumed=commands.lastIndex;
   const [,sx,sy,sw,back]=match,x=Number(sx),y=Number(sy),w=Number(sw);
   if(Number(back)!==x||w<1||x<QR_QUIET_MODULES||y<QR_QUIET_MODULES||
    x+w>modules-QR_QUIET_MODULES||y>=modules-QR_QUIET_MODULES)
    throw new Error("Margine QR non valido");
   runs.push({x,y,w});
 }
 if(!runs.length||consumed!==path.length)throw new Error("Tracciato QR non valido");
 return {modules,runs};
}

// PNG: paint the matrix directly on the final HD canvas, with integer
// pixel boundaries. Never scale up the old thumbnail or interpolate modules.
export function paintCardQR(canvas,source,type) {
 const matrix=readQRMatrix(source?.querySelector?.("[data-card-qr] svg"));
 if(!matrix)return;
 const bounds=cardQRBounds(type);
 const {x,y,w,h}=bounds,m=matrix.modules;
 const left=Math.round(x*canvas.width),top=Math.round(y*canvas.height);
 const size=Math.round(Math.min(w*canvas.width,h*canvas.height));
 const edge=i=>Math.round(i*size/m);
 const ctx=canvas.getContext("2d");ctx.save();
 try{
   ctx.setTransform(1,0,0,1,0,0);
   ctx.fillStyle="#ffffff";ctx.fillRect(left,top,size,size);
   ctx.fillStyle="#000000";
   for(const run of matrix.runs){
     ctx.fillRect(left+edge(run.x),top+edge(run.y),edge(run.x+run.w)-edge(run.x),edge(run.y+1)-edge(run.y));
   }
 }finally{ctx.restore();}
 canvas.cardQR={matrix,bounds};
}

// PDF: redraw the same code as actual vector rectangles, not a PNG image.
export function drawQRVector(pdf,matrix,x,y,size) {
 const {modules,runs}=matrix;
 const unit=size/modules;
 pdf.setFillColor(255,255,255);pdf.rect(x,y,size,size,"F");
 pdf.setFillColor(0,0,0);
 for(const run of runs)pdf.rect(x+run.x*unit,y+run.y*unit,run.w*unit,unit,"F");
}

export function addVectorCardQR(pdf,canvas,bounds) {
 if(!canvas?.cardQR)return;
 const {matrix,bounds:qr}=canvas.cardQR;
 const size=Math.min(qr.w*bounds.w,qr.h*bounds.h);
 // Cover the rounded PNG pixels too, but keep the exact 20 mm vector square.
 // The subpixel white underlay ensures no residual dark modules at its edges.
 const pixel=Math.max(bounds.w/canvas.width,bounds.h/canvas.height);
 const x=bounds.x+qr.x*bounds.w,y=bounds.y+qr.y*bounds.h;
 pdf.setFillColor(255,255,255);pdf.rect(x-pixel,y-pixel,size+2*pixel,size+2*pixel,"F");
 drawQRVector(pdf,matrix,x,y,size);
}
