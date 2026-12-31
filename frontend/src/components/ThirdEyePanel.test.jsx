import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ThirdEyePanel from "./ThirdEyePanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual third eye choice, action and precise perceptive range",async()=>{
 const attrs=sandboxCharacter("Mago",10,"Scuola di Divinazione"),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <ThirdEyePanel attrs={a} refs={[]} onChange={p=>{change(p);set(old=>({...old,...p}));}}/>}
 const set=async(el,v)=>{await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));const button=host.querySelector("button");
  expect(button.disabled).toBe(true);await set(host.querySelector("select"),"invisibility");await act(async()=>button.click());
  expect(change.mock.calls[0][0]).toMatchObject({turno_gioco:{action:true},terzo_occhio_gioco:{mode:"invisibility",active:true}});
  await set(host.querySelector("input"),"3");expect(host.textContent).toContain("Entro la portata");
  await set(host.querySelector("input"),"3.1");expect(host.textContent).toContain("Oltre la portata");expect(host.querySelector("button")).toBeNull();
 }finally{await act(async()=>root.unmount());host.remove();}
});
