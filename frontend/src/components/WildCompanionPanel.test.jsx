import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import WildCompanionPanel from "./WildCompanionPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("enables optional campaign rule, summons real familiar and presents the shared resource",async()=>{
 const attrs=sandboxCharacter("Druido",6,"Circolo delle Stelle"),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <WildCompanionPanel attrs={a} refs={[]} onChange={p=>{change(p);set(old=>({...old,...p}));}}/>}
 const set=async(el,v)=>{await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>host.querySelector('input[type="checkbox"]').click());expect(host.textContent).toContain("Durata 3 ore");
  const button=host.querySelector("button");expect(button.disabled).toBe(true);
  await set(host.querySelector('input:not([type="checkbox"])'),"Nox");await set(host.querySelector("select"),"Gufo");await set(host.querySelector('input[type="number"]'),"3");await act(async()=>host.querySelectorAll('input[type="checkbox"]')[1].click());
  expect(button.disabled).toBe(false);await act(async()=>button.click());expect(change.mock.calls[1][0]).toMatchObject({turno_gioco:{action:true},compagno_selvatico_gioco:{name:"Nox",form:"Gufo",remaining:1800,distance:3}});
  expect(host.textContent).toContain("Folletto");expect(host.textContent).toContain("Forma Selvatica 1/2");
 }finally{await act(async()=>root.unmount());host.remove();}
});
