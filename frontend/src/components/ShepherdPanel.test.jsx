import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ShepherdPanel from "./ShepherdPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("Shepherd panel evokes actual Bear aura and applies chosen self temporary HP",async()=>{
 const attrs={classe:"Druido",sottoclasse:"Circolo del Pastore",livello:6,regolamento:"2014",sag:16,pf_attuali:24,punti_ferita:30},updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <ShepherdPanel attrs={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 try{
  await act(async()=>root.render(<Harness/>));
  const el=host.querySelector('input[type="number"]');await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,"6");el.dispatchEvent(new Event("input",{bubbles:true}));});
  await act(async()=>host.querySelector('input[type="checkbox"]').click());await act(async()=>button("EVOCA TOTEM").click());
  expect(updates.mock.calls[0][0].pf_temporanei).toBe("11");expect(updates.mock.calls[0][0].turno_gioco.bonus).toBe(true);
  expect(host.textContent).toContain("Orso · aura 9 m");expect(host.textContent).toContain("10 round");
 }finally{await act(async()=>root.unmount());host.remove();}
});
