import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import EnchantmentPanel from "./EnchantmentPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("actual character sheet can stage Hypnotic Gaze from the Master's result and shows incapacitation",async()=>{
 const attrs=sandboxCharacter("Mago",6,"Scuola di Ammaliamento"),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <EnchantmentPanel attrs={a} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const change=async(el,value)=>await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});
 const getButton=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));const gaze=host.querySelector("details");
  await change(gaze.querySelector("input"),"Goblin");
  await change(gaze.querySelector('input[type="number"]'),"1.5");
  for(const checkbox of gaze.querySelectorAll('input[type="checkbox"]'))await act(async()=>checkbox.click());
  await change(gaze.querySelector("select"),"failure");
  const button=getButton("USA SGUARDO");expect(button.disabled).toBe(false);await act(async()=>button.click());
  expect(updates.mock.calls[0][0].ammaliamento_gioco.active).toMatchObject([{name:"Goblin",expiresRound:2}]);
  expect(host.textContent).toContain("affascinata, incapacitata, velocità 0");
 }finally{await act(async()=>root.unmount());host.remove();}
});
