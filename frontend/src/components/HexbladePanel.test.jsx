import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import HexbladePanel from "./HexbladePanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Hexblade panel targets visible creature, consumes bonus and automatically heals at its death",async()=>{
 const attrs={classe:"Warlock",sottoclasse:"Lama del Sortilegio",livello:6,regolamento:"2014",car:16,pf_attuali:18,punti_ferita:40},updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <HexbladePanel attrs={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const input=async(el,v)=>await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));
  await input(host.querySelector('input[maxlength="100"]'),"Goblin");
  await input(host.querySelector('input[type="number"]'),"6");await act(async()=>host.querySelector('input[type="checkbox"]').click());
  await act(async()=>button("MALEDICI").click());expect(updates.mock.calls[0][0].turno_gioco.bonus).toBe(true);
  expect(host.textContent).toContain("Bersaglio: Goblin");
  await act(async()=>button("REGISTRA MORTE DEL BERSAGLIO").click());expect(updates.mock.calls[1][0].pf_attuali).toBe("27");
 }finally{await act(async()=>root.unmount());host.remove();}
});
