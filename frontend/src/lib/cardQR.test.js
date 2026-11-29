import {needsDetailsQR} from "./cardQR";
test("only saved cards with additional or clipped information show QR",()=>{
 const root=document.createElement("div");root.innerHTML='<p data-qr-full="Una frase completa">Una frase completa</p>';
 const card={id:"saved",description:"Una frase completa"};
 expect(needsDetailsQR(card,root)).toBe(false);
 expect(needsDetailsQR({...card,story:"Una storia ulteriore"},root)).toBe(true);
 expect(needsDetailsQR({...card,attributes:{azioni:[{nome:"Morso",descrizione:"Attacco potente"}]}},root)).toBe(true);
 root.querySelector("p").textContent="Una frase";
 expect(needsDetailsQR(card,root)).toBe(true);
 expect(needsDetailsQR({...card,id:""},root)).toBe(false);
});
