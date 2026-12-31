import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { CardQRGraphic } from "@/components/DynamicCardQR";
import { publicDescriptionUrl } from "./cardDescription";
import { drawQRVector, readQRMatrix, PRINT_QR_MM } from "./printQR";
import { setA4PrintPreferences } from "./printFormats";

export function addQRStickerPages(pdf,entries){
 setA4PrintPreferences(pdf,false);
 const cols=5,rows=7,perPage=cols*rows,cellW=38,cellH=38;
 entries.forEach(({name,matrix},i)=>{
   if(i>0&&i%perPage===0)pdf.addPage();
   const n=i%perPage,x=10+(n%cols)*cellW+(cellW-PRINT_QR_MM)/2,y=15+Math.floor(n/cols)*cellH;
   drawQRVector(pdf,matrix,x,y,PRINT_QR_MM);
   pdf.setFontSize(7);pdf.setTextColor(0,0,0);
   const lines=pdf.splitTextToSize(String(name||"Carta"),cellW-3).slice(0,2);
   pdf.text(lines,x+PRINT_QR_MM/2,y+PRINT_QR_MM+4,{align:"center"});
 });
}

export function printQRStickers(pdf,cards){
 const entries=cards.map(card=>({name:card.name,url:publicDescriptionUrl(card)})).filter(e=>e.url);
 if(!entries.length)throw new Error("Seleziona almeno una carta salvata");
 const container=document.createElement("div");
 const root=createRoot(container);
 try{
   flushSync(()=>root.render(<>{entries.map(({url},i)=><CardQRGraphic key={i} value={url}/>)}</>));
   const svgs=Array.from(container.querySelectorAll("svg"));
   if(svgs.length!==entries.length)throw new Error("Generazione QR non riuscita");
   addQRStickerPages(pdf,entries.map((entry,i)=>({...entry,matrix:readQRMatrix(svgs[i])})));
 }finally{root.unmount();}
 return entries.length;
}
