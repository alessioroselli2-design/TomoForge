import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import BlessedStrikesPanel from "./BlessedStrikesPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
import {blessedCantripEvent} from "@/lib/blessedStrikes";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("optional replacement and actual cantrip damage rider, only once",async()=>{
 const attrs=sandboxCharacter("Chierico",8,"Dominio della Luce"),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn(),card={id:"f",type:"spell",name:"Fiamma Sacra",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea"}},catalog={edition:"2014",baseSpells:[card]};
 function Harness(){const [a,set]=useState(attrs);return <><BlessedStrikesPanel attrs={a} refs={[]} onChange={p=>{change(p);set(old=>({...old,...p}));}}/><button data-testid="damage" onClick={()=>set(old=>({...old,...blessedCantripEvent(old,card,0,{total:5,outcome:"failure"},null,{catalog,id:"demo"})}))}>damage</button></>}
 const set=async(el,v)=>{await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));const panel=host.querySelector('[data-testid="blessed-strikes"]');await act(async()=>panel.querySelector("button").click());expect(change.mock.calls[0][0]).toEqual({colpi_benedetti_gioco:true});expect(panel.querySelector("select")).toBeNull();
  await act(async()=>host.querySelector('[data-testid="damage"]').click());await set(panel.querySelector("select"),"cantrip:0");const inputs=panel.querySelectorAll("input");await set(inputs[0],"Orco");await set(inputs[1],"5");await set(inputs[2],"4");await act(async()=>panel.querySelector("button").click());
  expect(change.mock.calls[1][0]).toMatchObject({turno_gioco:{lastBlessedStrike:{target:"Orco",damage:4,type:"radioso"}}});expect(panel.textContent).toContain("4 danni radiosi");expect(panel.querySelector("select")).toBeNull();
 }finally{await act(async()=>root.unmount());host.remove();}
});
