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
test("Maestro Trasmutatore Panacea consumes the real stone and restores the character's HP",async()=>{
 const {createTransmuterStone}=require("@/lib/transmuterRules");
 const base={...sandboxCharacter("Mago",14,"Scuola di Trasmutazione"),punti_ferita:50,pf_attuali:17},attrs={...base,...createTransmuterStone(base,{holder:"self",benefit:"fuoco",completed:true})},updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <TransmuterPanel attrs={a} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(t));
 try{
  await act(async()=>root.render(<Harness/>));const detail=[...host.querySelectorAll("details")].find(d=>d.querySelector("summary").textContent.includes("Maestro Trasmutatore"));
  await act(async()=>{const sel=detail.querySelector("select");Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(sel,"panacea");sel.dispatchEvent(new Event("change",{bubbles:true}));});
  await act(async()=>detail.querySelector('input[type="checkbox"]').click());await act(async()=>button("CONSUMA PIETRA").click());
  expect(updates.mock.calls[0][0]).toMatchObject({pf_attuali:"50",trasmutatore_gioco:{stone:null,destroyed:true}});
  expect(detail.textContent).toContain("Pietra consumata");
 }finally{await act(async()=>root.unmount());host.remove();}
});
