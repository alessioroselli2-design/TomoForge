import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import TransmuterPanel from "./TransmuterPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("actual character sheet creates a stone after the eight-hour event and records the other holder",async()=>{
 const attrs=sandboxCharacter("Mago",6,"Scuola di Trasmutazione"),updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <TransmuterPanel attrs={a} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(t));
 const click=async t=>await act(async()=>button(t).click());
 const change=async(el,value)=>await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));const detail=host.querySelectorAll("details")[1];
  await change(detail.querySelectorAll("select")[1],"constitution");await click("REGISTRA CREAZIONE");
  expect(updates.mock.calls[0][0]).toMatchObject({turno_gioco:{round:4801},trasmutatore_gioco:{stone:{holder:"self",benefit:"constitution"}}});
  await click("REGISTRA CAMBIO");
  const block=detail.querySelector(".border");await change(block.querySelector("select"),"other");
  await change(block.querySelector("input"),"Compagno");await click("AGGIORNA PORTATORE");
  expect(updates.mock.calls[1][0].trasmutatore_gioco.stone).toMatchObject({holder:"other",name:"Compagno",benefit:"constitution"});
 }finally{await act(async()=>root.unmount());host.remove();}
});
