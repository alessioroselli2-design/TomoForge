import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ArcaneWardPanel from "./ArcaneWardPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("the actual ward panel displays its own HP and applies a valid projected ward once",async()=>{
 const attrs={...sandboxCharacter("Mago",6,"Scuola di Abiurazione"),interdizione_arcana_gioco:{version:1,hp:10}};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <ArcaneWardPanel attrs={a} onChange={p=>{change(p);set(old=>({...old,...p}));}}/>}
 const label=title=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector("input");
 const set=async(el,v)=>{await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});};
 const button=()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="PROIETTA INTERDIZIONE");
 try{
  await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("10 / 15 PF");
  await set(label("Altra creatura"),"Alleata");await set(label("Distanza in metri"),"8");await set(label("Danni subiti"),"13");
  expect(button().disabled).toBe(true);await act(async()=>label("Creatura visibile").click());
  expect(button().disabled).toBe(false);await act(async()=>button().click());
  expect(change.mock.calls[0][0]).toMatchObject({interdizione_arcana_gioco:{version:1,hp:0},turno_gioco:{reaction:true}});
  expect(host.textContent).toContain("Alleata: 10 assorbiti · 3 residui");expect(button()).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});
