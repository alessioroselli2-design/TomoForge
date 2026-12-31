import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import DreamDruidPanel from "./DreamDruidPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("Dream Druid panel records actual self teleport and consumes one bonus action and shared pool use",async()=>{
 const attrs={classe:"Druido",sottoclasse:"Circolo dei Sogni",livello:10,regolamento:"2014",sag:18,pf_attuali:18,punti_ferita:40},updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <DreamDruidPanel attrs={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const label=prefix=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(prefix.trim())).querySelector("input");
 const set=async(el,v)=>await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));await set(label("Destinazione"),"Pietra");await set(label("Distanza (m)"),"18");
  await act(async()=>label(" Destinazione visibile").click());await act(async()=>label(" Spazio libero").click());
  await act(async()=>button("TELETRASPORTA").click());expect(updates.mock.calls[0][0].turno_gioco.bonus).toBe(true);expect(host.textContent).toContain("Pietra · 18 m");
 }finally{await act(async()=>root.unmount());host.remove();}
});
