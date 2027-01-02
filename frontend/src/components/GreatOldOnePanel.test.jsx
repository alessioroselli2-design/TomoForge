import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import GreatOldOnePanel from "./GreatOldOnePanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("Grande Antico panel resolves real incoming disadvantage and records next-target advantage",async()=>{
 const attrs={classe:"Warlock",sottoclasse:"Il Grande Antico",livello:6,regolamento:"2014",car:16,pf_attuali:18,punti_ferita:40,classe_armatura:14},updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <GreatOldOnePanel attrs={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const set=async(el,v)=>await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});
 const get=prefix=>[...host.querySelectorAll("label")].find(l=>l.textContent.startsWith(prefix)).querySelector("input");
 try{
  await act(async()=>root.render(<Harness/>));
  await set(get("Creatura che ti attacca"),"Goblin");
  await set(get("Primo d20"),"19");await set(get("Secondo d20"),"4");await set(get("Bonus al tiro"),"5");
  await act(async()=>button("USA INTERDIZIONE").click());
  expect(updates.mock.calls[0][0].turno_gioco.reaction).toBe(true);
  expect(host.textContent).toContain("Prossimo attacco con vantaggio contro Goblin");
 }finally{await act(async()=>root.unmount());host.remove();}
});
