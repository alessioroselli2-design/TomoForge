import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import CommandUndeadPanel from "./CommandUndeadPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual command panel controls visible undead, consumes action and records actual hourly liberation",async()=>{
 const attrs=sandboxCharacter("Mago",14,"Scuola di Necromanzia"),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <CommandUndeadPanel attrs={a} refs={[]} onChange={p=>{change(p);set(old=>({...old,...p}));}}/>}
 const label=(title,tag="input")=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<Harness/>));await set(label("Nome del bersaglio"),"Mummia");await act(async()=>label("È effettivamente un non morto").click());await act(async()=>label("È effettivamente visibile").click());
  await set(label("Distanza in metri"),"10");await set(label("Intelligenza effettiva"),"12");
  await set(label("Esito del Master","select"),"failure");expect(button("REGISTRA COMANDO").disabled).toBe(false);await act(async()=>button("REGISTRA COMANDO").click());
  expect(change.mock.calls[0][0]).toMatchObject({turno_gioco:{action:true},comando_non_morti_gioco:{active:{name:"Mummia"}}});
  await set(label("Ora effettivamente trascorsa","select"),"1");await set(label("Esito del Master","select"),"success");
  expect(button("REGISTRA TS ORARIO").disabled).toBe(false);await act(async()=>button("REGISTRA TS ORARIO").click());
  expect(change.mock.calls[1][0]).toMatchObject({comando_non_morti_gioco:{active:null,immune:["Mummia"]}});
 }finally{await act(async()=>root.unmount());host.remove();}
});
