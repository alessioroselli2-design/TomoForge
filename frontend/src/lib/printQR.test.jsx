import React from "react";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import {CardQRGraphic,DynamicCardQR} from "@/components/DynamicCardQR";
import {publicDescriptionUrl} from "./cardDescription";
import {PRINT_QR_MM,PRINT_QR_CSS_WIDTH,cardQRBounds,readQRMatrix,paintCardQR,addVectorCardQR,drawQRVector} from "./printQR";
import {getPrintSheetPositions} from "./printFormats";

function withQR(value,fn){
 const host=document.createElement("div"),root=createRoot(host);
 try{
   flushSync(()=>root.render(<a data-card-qr><CardQRGraphic value={value}/></a>));
   host.getBoundingClientRect=()=>({left:0,top:0,width:635,height:889});
   const svg=host.querySelector("svg");
   svg.getBoundingClientRect=()=>({left:538.25,top:767.993,width:65,height:65});
   return fn(host,svg);
 }finally{root.unmount();}
}
const card={id:"84a120ae-33f2-4c12-9eb3-82a87b124f98"};
const url=publicDescriptionUrl(card,{compact:false});
test("all front QR components share the same 6.5 mm card-relative width",()=>{
 expect(PRINT_QR_MM).toBe(6.5);
 expect(parseFloat(PRINT_QR_CSS_WIDTH)*63.5/100).toBeCloseTo(6.5,8);
 for(const className of ["tf-spell-qr","tf-dynamic-qr","tf-v3-qr"]){
   const host=document.createElement("div"),root=createRoot(host);
   try{
     flushSync(()=>root.render(<div data-front-category="spell"><DynamicCardQR card={{...card,story:"Dettagli aggiuntivi"}} className={className}/></div>));
     const qr=host.querySelector("[data-card-qr]");
     expect(qr?.className).toBe(className);
     expect(qr.style.getPropertyValue("--tf-qr-width")).toBe(PRINT_QR_CSS_WIDTH);
   }finally{root.unmount();}
 }
});
test("the exported QR uses the exact lower-right preview bounds at 6.5 mm",()=>{
 withQR(url,(source)=>{
   const b=cardQRBounds(source);
   expect(b.w*63.5).toBeCloseTo(6.5,8);
   expect(b.h*88.9).toBeCloseTo(6.5,8);
   expect(b.x+b.w).toBeCloseTo(.95,8);
   expect(b.y+b.h).toBeCloseTo(.937,8);
 });
});
test("actual SVG uses pure colors and four clear modules, compact URL does not increase density",()=>{
 let oldSize;
 withQR(url,(_,svg)=>{
   expect(svg.querySelector('path[fill="#ffffff"]')).not.toBeNull();
   const matrix=readQRMatrix(svg);oldSize=matrix.modules;
   for(const run of matrix.runs){
     expect(run.x).toBeGreaterThanOrEqual(4);expect(run.y).toBeGreaterThanOrEqual(4);
     expect(run.x+run.w).toBeLessThanOrEqual(matrix.modules-4);
     expect(run.y).toBeLessThan(matrix.modules-4);
   }
 });
 withQR(publicDescriptionUrl(card,{compact:true}),(_,svg)=>expect(readQRMatrix(svg).modules).toBeLessThan(oldSize));
});
test("HD PNG paints integer edges, PDF writes the same matrix as vector on all nine A4 positions",()=>{
 withQR(url,(source,svg)=>{
   const ctx={save:jest.fn(),restore:jest.fn(),setTransform:jest.fn(),fillRect:jest.fn()};
   const canvas={width:1020,height:1428,getContext:()=>ctx};
   paintCardQR(canvas,source);
   expect(canvas.cardQR.matrix).toEqual(readQRMatrix(svg));
   expect(ctx.fillRect.mock.calls.length).toBe(canvas.cardQR.matrix.runs.length+1);
   expect(ctx.fillRect.mock.calls.every(args=>args.every(Number.isInteger))).toBe(true);
   const pdf={rect:jest.fn(),setFillColor:jest.fn()};
   for(const bounds of getPrintSheetPositions("standard",9)){
     pdf.rect.mockClear();
     addVectorCardQR(pdf,canvas,bounds);
     const [, ,w,h,mode]=pdf.rect.mock.calls[1];
     expect(w).toBeCloseTo(6.5,8);expect(h).toBeCloseTo(6.5,8);expect(mode).toBe("F");
     expect(pdf.rect.mock.calls.length).toBe(canvas.cardQR.matrix.runs.length+2);
   }
   pdf.rect.mockClear();drawQRVector(pdf,canvas.cardQR.matrix,10,15,6.5);
   expect(pdf.rect.mock.calls[0]).toEqual([10,15,6.5,6.5,"F"]);
 });
});
test("no dynamic QR means no extra art or PDF marks",()=>{
 const canvas={width:1020,height:1428,getContext:jest.fn()};
 paintCardQR(canvas,document.createElement("div"));
 expect(canvas.getContext).not.toHaveBeenCalled();
 const pdf={rect:jest.fn()};addVectorCardQR(pdf,canvas,{x:0,y:0,w:63.5,h:88.9});
 expect(pdf.rect).not.toHaveBeenCalled();
});
