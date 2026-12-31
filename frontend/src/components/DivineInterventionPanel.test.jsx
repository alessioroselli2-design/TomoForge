import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import DivineInterventionPanel from "./DivineInterventionPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual cleric panel spends action, records success and DM effect, then unlocks after seven game days",async()=>{
 const attrs=sandboxCharacter("Chierico",10),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <DivineInterventionPanel attrs={a} refs={[]} onChange={p=>{change(p);set(old=>({...old,...p}));}}/>}
 const label=(title,tag="input")=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});};
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<Harness/>));await set(label("Aiuto effettivamente richiesto","textarea"),"Proteggere il villaggio");await set(label("Risultato effettivo"),"7");
  expect(button("INVOCA INTERVENTO · AZIONE").disabled).toBe(false);await act(async()=>button("INVOCA INTERVENTO · AZIONE").click());
  expect(change.mock.calls[0][0]).toMatchObject({turno_gioco:{action:true},intervento_divino_gioco:{days:7,cooldown:"days"}});
  expect(host.textContent).toContain("7 giorni rimanenti");
  await set(label("Effetto effettivamente deciso","textarea"),"Protezione del Master");await act(async()=>button("REGISTRA AIUTO").click());
  expect(host.textContent).toContain("Protezione del Master");
  await set(label("Giorni di gioco trascorsi"),"7");await act(async()=>button("REGISTRA GIORNI TRASCORSI").click());
  expect(change.mock.calls[2][0]).toMatchObject({intervento_divino_gioco:{cooldown:"ready",days:0}});
 }finally{await act(async()=>root.unmount());host.remove();}
});
