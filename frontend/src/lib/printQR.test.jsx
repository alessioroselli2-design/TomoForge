import React from "react";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import {CardQRGraphic} from "@/components/DynamicCardQR";
import {publicDescriptionUrl} from "./cardDescription";
import {cardQRBounds,readQRMatrix,paintCardQR,addVectorCardQR,drawQRVector} from "./printQR";
import {getPrintSheetPositions} from "./printFormats";

function withQR(value,fn){
 const host=document.createElement("div"),root=createRoot(host);
 try{
   flushSync(()=>root.render(<a data-card-qr><CardQRGraphic value={value}/></a>));
   host.getBoundingClientRect=()=>({left:0,top:0,width:635,height:889});
   const svg=host.querySelector("svg");
   svg.getBoundingClientRect=()=>({left:479.44,top:707.659,width:120,height:120});
   return fn(host,svg);
 }finally{root.unmount();}
}
const card={id:"84a120ae-33f2-4c12-9eb3-82a87b124f98"};
const url=publicDescriptionUrl(card,{compact:false});
test("the exported QR uses the exact original bottom-right preview bounds",()=>{
 withQR(url,(source,svg)=>{
   const b=cardQRBounds(source);
   expect(b.w*63.5).toBeCloseTo(12,8);
   expect(b.h*88.9).toBeCloseTo(12,8);
   expect(b.x+b.w).toBeCloseTo(.944,8);
   expect(b.y+b.h).toBeCloseTo(.931,8);
   // A reduced slot on cards with a nearby die is also exported faithfully.
   svg.getBoundingClientRect=()=>({left:534.44,top:762.659,width:65,height:65});
   expect(cardQRBounds(source).w*63.5).toBeCloseTo(6.5,8);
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
     expect(w).toBeCloseTo(12,8);expect(h).toBeCloseTo(12,8);expect(mode).toBe("F");
     expect(pdf.rect.mock.calls.length).toBe(canvas.cardQR.matrix.runs.length+2);
   }
   pdf.rect.mockClear();drawQRVector(pdf,canvas.cardQR.matrix,10,15,12);
   expect(pdf.rect.mock.calls[0]).toEqual([10,15,12,12,"F"]);
 });
});
test("no dynamic QR means no extra art or PDF marks",()=>{
 const canvas={width:1020,height:1428,getContext:jest.fn()};
 paintCardQR(canvas,document.createElement("div"));
 expect(canvas.getContext).not.toHaveBeenCalled();
 const pdf={rect:jest.fn()};addVectorCardQR(pdf,canvas,{x:0,y:0,w:63.5,h:88.9});
 expect(pdf.rect).not.toHaveBeenCalled();
});
