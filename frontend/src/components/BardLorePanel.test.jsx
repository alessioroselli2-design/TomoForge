import React,{act} from "react";
import {createRoot} from "react-dom/client";
import BardLorePanel from "./BardLorePanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("records an actual Cutting Words damage roll without changing a player's HP",async()=>{
 const attrs=sandboxCharacter("Bardo",5,"Collegio della Sapienza"),updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const label=prefix=>Array.from(host.querySelectorAll("label")).find(e=>e.textContent.trim().startsWith(prefix));
 const set=async(prefix,value,tag="input")=>{const el=label(prefix).querySelector(tag);await act(async()=>{const proto=tag==="select"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(tag==="select"?"change":"input",{bubbles:true}));});};
 const submit=()=>Array.from(host.querySelectorAll("button")).find(b=>b.textContent.includes("REGISTRA PAROLE"));
 try{
  await act(async()=>root.render(<BardLorePanel attrs={attrs} refs={[]} onChange={updates}/>));
  expect(submit().disabled).toBe(true);
  await set("Tiro della creatura","damage","select");await set("Creatura","Goblin");await set("Distanza","12");
  await act(async()=>label("La creatura è visibile").querySelector("input").click());
  await set("La creatura può sentirti","yes","select");await set("Immunità","no","select");
  await set("Danni tirati","7");await set("Risultato del d8","6");
  expect(host.textContent).toContain("Goblin: danni 1");expect(submit().disabled).toBe(false);
  expect(updates).not.toHaveBeenCalled();await act(async()=>submit().click());
  expect(updates.mock.calls[0][0]).toMatchObject({risorse_gioco:[{nome:"Ispirazione Bardica",usati:1}],turno_gioco:{reaction:true}});
  expect(updates.mock.calls[0][0]).not.toHaveProperty("pf_attuali");
 }finally{await act(async()=>root.unmount());host.remove();}
});
