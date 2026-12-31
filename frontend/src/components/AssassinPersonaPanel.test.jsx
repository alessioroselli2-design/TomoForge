import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import AssassinPersonaPanel from "./AssassinPersonaPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual social panel records the completed false identity, then adopts it without changing unrelated sheet fields",async()=>{
 const attrs=sandboxCharacter("Ladro",13,"Assassino"),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <AssassinPersonaPanel attrs={a} refs={[]} onChange={p=>{change(p);set(old=>({...old,...p}));}}/>}
 const label=title=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector("input");
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});};
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<Harness/>));await set(label("Nome della nuova identità"),"Mercante");await set(label("Storia inventata"),"Viaggio");await set(label("Professione"),"Commerciante");await set(label("Affiliazioni"),"Nessuna");
  await set(label("Giorni effettivi"),"7");await set(label("Monete d’oro"),"25");
  expect(button("REGISTRA IDENTITÀ CREATA").disabled).toBe(true);
  await act(async()=>label("Nuova identità inventata").click());expect(button("REGISTRA IDENTITÀ CREATA").disabled).toBe(false);
  await act(async()=>button("REGISTRA IDENTITÀ CREATA").click());expect(Object.keys(change.mock.calls[0][0])).toEqual(["identita_assassino_gioco"]);
  await act(async()=>button("ADOTTA IDENTITÀ").click());expect(host.textContent).toContain("Identità in uso: Mercante");
  await act(async()=>button("TERMINA IDENTITÀ").click());expect(host.textContent).not.toContain("Identità in uso");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("study and impersonation enable the actual Inganno check only to avoid detection of this ruse",async()=>{
 const CheckRulesPanel=require("./CheckRulesPanel").default;
 const attrs=sandboxCharacter("Ladro",13,"Assassino"),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>set(old=>({...old,...p}));return <><AssassinPersonaPanel attrs={a} refs={[]} onChange={change}/><CheckRulesPanel attrs={a} refs={[]} onChange={change}/></>}
 const label=(title,tag="input")=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<Harness/>));await set(label("Persona realmente studiata"),"Nobile di Barovia");await set(label("Ore effettive"),"3");await set(label("Osservazioni sulla parlata"),"Accento");await set(label("Osservazioni sulla calligrafia"),"Lettere");await set(label("Osservazioni sui modi"),"Saluto");
  expect(button("REGISTRA STUDIO COMPLETATO").disabled).toBe(false);await act(async()=>button("REGISTRA STUDIO COMPLETATO").click());
  await act(async()=>button("IMITA PERSONA").click());await set(label("Abilità","select"),"Inganno");
  expect(label("Secondo d20")).toBeUndefined();await act(async()=>label("Prova per evitare").click());
  expect(host.textContent).toContain("Vantaggio · Impostore");await set(label("Risultato naturale"),"3");await set(label("Secondo d20"),"14");
  expect(host.querySelector('[data-testid="check-result"]').textContent).toContain("17");
  await set(label("Abilità","select"),"Persuasione");expect(label("Prova per evitare")).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});
