import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ClassFeaturesPanel from "./ClassFeaturesPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual optional training and rage form choose movement without another action",async()=>{
 const attrs={...sandboxCharacter("Barbaro",7,"Cammino del Berserker"),velocita:"12 m",competenze:["Atletica"]},host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <ClassFeaturesPanel attributes={a} sourceRefs={[]} catalog={{edition:"2014"}} onChange={p=>{change(p);set(old=>({...old,...p}));}}/>}
 const set=async(el,v)=>{await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));const panel=host.querySelector('[data-testid="optional-barbarian"]');
  expect(panel.querySelector("select").textContent).not.toContain("Atletica");
  await set(panel.querySelector("select"),"Natura");await act(async()=>panel.querySelector("button").click());expect(change.mock.calls[0][0]).toMatchObject({competenze:["Atletica","Natura"]});
  await act(async()=>panel.querySelector('input[type="checkbox"]').click());expect(change.mock.calls[1][0]).toMatchObject({balzo_istintivo_gioco:true});
  await act(async()=>host.querySelector('[data-testid="class-open-rage"]').click());const rage=host.querySelector('[data-testid="class-feature-rage"]');
  await set(rage.querySelector('input[type="number"]'),"4");await act(async()=>rage.querySelector('[data-testid="class-use-rage"]').click());expect(change.mock.calls[2][0]).toMatchObject({turno_gioco:{instinctivePounce:{meters:4,maximum:6},bonus:true,action:false}});
 }finally{await act(async()=>root.unmount());host.remove();}
});
