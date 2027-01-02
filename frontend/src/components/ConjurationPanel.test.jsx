import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ConjurationPanel from "./ConjurationPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("actual character sheet creates a valid object and immediately removes it on the recorded damage event",async()=>{
 const attrs=sandboxCharacter("Mago",6,"Scuola di Evocazione"),updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <ConjurationPanel attrs={a} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const change=async(el,value)=>await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("input",{bubbles:true}));});
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));const detail=host.querySelector("details");
  await change(detail.querySelector("input"),"Corda");
  const numbers=detail.querySelectorAll('input[type="number"]');await change(numbers[0],"45");await change(numbers[1],"2");
  for(const checkbox of detail.querySelectorAll('input[type="checkbox"]'))await act(async()=>checkbox.click());
  expect(button("EVOCA OGGETTO").disabled).toBe(false);await act(async()=>button("EVOCA OGGETTO").click());
  expect(updates.mock.calls[0][0].evocazione_gioco.object).toMatchObject({name:"Corda",remaining:600});
  await act(async()=>button("HA INFLITTO DANNI").click());
  expect(updates.mock.calls[1][0].evocazione_gioco.object).toBeNull();
 }finally{await act(async()=>root.unmount());host.remove();}
});
