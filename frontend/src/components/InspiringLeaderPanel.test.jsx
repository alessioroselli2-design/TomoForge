import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import InspiringLeaderPanel from "./InspiringLeaderPanel";
import {sandboxMultiCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("actual feat panel selects self and ally and prevents incomplete ten-minute speech",async()=>{
 const attrs={...sandboxMultiCharacter([{classe:"Bardo",livello:6},{classe:"Guerriero",livello:4}]),car:16,talenti:["Condottiero Ispiratore"],pf_temporanei:4};
 const changes=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <InspiringLeaderPanel attrs={a} refs={[]} onChange={patch=>{changes(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("13 PF temporanei");
  await act(async()=>label("Includi te stesso","input").click());await act(async()=>button("AGGIUNGI CREATURE").click());
  await set(label("Creatura amichevole","input"),"Alleato");await set(label("Distanza effettiva","input"),"6");
  await act(async()=>label("Ti vede","input").click());await act(async()=>label("Ti comprende","input").click());
  expect(button("REGISTRA DISCORSO").disabled).toBe(true);
  await act(async()=>label("Discorso di 10 minuti","input").click());
  expect(button("REGISTRA DISCORSO").disabled).toBe(false);await act(async()=>button("REGISTRA DISCORSO").click());
  expect(changes.mock.calls[0][0].pf_temporanei).toBe("13");expect(changes.mock.calls[0][0].condottiero_ispiratore_gioco.recipients).toHaveLength(2);
  expect(host.textContent).toContain("Hai già ricevuto il beneficio");
  await act(async()=>button("RIPOSO COMPLETATO").click());
  expect(changes.mock.calls[1][0].condottiero_ispiratore_gioco.recipients).toMatchObject([{self:true}]);
 }finally{await act(async()=>root.unmount());host.remove();}
});
