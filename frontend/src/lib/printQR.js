// Uniform Standard QR size (mm), including the four-module white quiet zone.
// The same card-width-relative CSS size applies to every front category.
export const PRINT_QR_MM = 6.5;
export const PRINT_QR_CSS_WIDTH = `${PRINT_QR_MM/63.5*100}cqw`;
export const QR_QUIET_MODULES = 4;

// Read the exact SVG rectangle relative to its live card front. This keeps
// PNG and vector PDF aligned with the original category-specific preview slot.
export function cardQRBounds(source) {
 const svg=source?.querySelector?.("[data-card-qr] svg");
 if(!svg)return null;
 const root=svg.closest?.("[data-front-category]")||source;
 const card=root.getBoundingClientRect?.(),qr=svg.getBoundingClientRect?.();
 if(!card?.width||!card?.height||!qr?.width||!qr?.height)
   throw new Error("Posizione QR non disponibile");
 const bounds={x:(qr.left-card.left)/card.width,y:(qr.top-card.top)/card.height,
   w:qr.width/card.width,h:qr.height/card.height};
 if(bounds.x<0||bounds.y<0||bounds.x+bounds.w>1.001||bounds.y+bounds.h>1.001)
   throw new Error("QR fuori dalla carta");
 return bounds;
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
export function paintCardQR(canvas,source) {
 const matrix=readQRMatrix(source?.querySelector?.("[data-card-qr] svg"));
 if(!matrix)return;
 const bounds=cardQRBounds(source);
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
 // Cover the rounded PNG pixels too, but keep the exact vector square.
 // The subpixel white underlay ensures no residual dark modules at its edges.
 const pixel=Math.max(bounds.w/canvas.width,bounds.h/canvas.height);
 const x=bounds.x+qr.x*bounds.w,y=bounds.y+qr.y*bounds.h;
 pdf.setFillColor(255,255,255);pdf.rect(x-pixel,y-pixel,size+2*pixel,size+2*pixel,"F");
 drawQRVector(pdf,matrix,x,y,size);
}
