import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import CreationBardPanel from "./CreationBardPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("Creation panel actually creates a named object, spends the resource and displays duration",async()=>{
 const attrs={classe:"Bardo",sottoclasse:"Collegio della Creazione",livello:6,regolamento:"2014",des:16,for:12,sag:16,car:18,pf_attuali:24,punti_ferita:24},updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <CreationBardPanel attrs={a} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.trim().startsWith(t)&&b.querySelector(tag))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));
  await act(async()=>{change(field("Nome oggetto"),"Ponte");change(field("Taglia","select"),"large");change(field("Valore (mo)"),"120");change(field("Distanza (m)"),"3");field("Oggetto non magico").click();field("Spazio libero visibile").click();field("Superficie o liquido").click();});
  await act(async()=>button("CREA OGGETTO").click());
  expect(updates.mock.calls[0][0].creazione_bardo_gioco.items[0]).toMatchObject({name:"Ponte",size:"large",rounds:1800});
  expect(host.textContent).toContain("Ponte · Grande · 1800 round");expect(button("CREA OGGETTO").disabled).toBe(true);
 }finally{await act(async()=>root.unmount());host.remove();}
});
