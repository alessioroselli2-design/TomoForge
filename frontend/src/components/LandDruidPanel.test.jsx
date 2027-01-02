import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import LandDruidPanel from "./LandDruidPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("Land panel records actual beast save and 24-hour immunity",async()=>{
 const attrs={classe:"Druido",sottoclasse:"Circolo della Terra",livello:14,regolamento:"2014",sag:18,pf_attuali:18,punti_ferita:40},updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LandDruidPanel attrs={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const label=prefix=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(prefix)).querySelector("input,select");
 const set=async(el,v)=>await act(async()=>{const p=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));await set(label("Creatura attaccante"),"Lupo");await set(label("Tipo reale"),"beast");await set(label("Totale effettivo"),"18");
  await act(async()=>button("REGISTRA ESITO RIFUGIO").click());
  expect(updates.mock.calls[0][0].terra_druido_gioco.immune[0]).toEqual({name:"Lupo",remaining:14400});
  expect(host.textContent).toContain("TS riuscito: immune 24 ore");
 }finally{await act(async()=>root.unmount());host.remove();}
});
