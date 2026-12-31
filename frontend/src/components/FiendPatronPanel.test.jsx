import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import FiendPatronPanel from "./FiendPatronPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("Fiend panel applies actual hostile drop and selects resistance from a real rest choice",async()=>{
 const attrs={classe:"Warlock",sottoclasse:"L'Immondo",livello:10,regolamento:"2014",car:16,pf_attuali:18,punti_ferita:40},updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <FiendPatronPanel attrs={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const set=async(el,v)=>await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));
  await set(host.querySelector('input[maxlength="100"]'),"Goblin");
  await act(async()=>host.querySelector('input[type="checkbox"]').click());
  await act(async()=>button("REGISTRA BENEDIZIONE").click());
  expect(updates.mock.calls[0][0].pf_temporanei).toBe("13");
  await set(host.querySelector("select"),"fuoco");
  await act(async()=>button("REGISTRA RESILIENZA").click());expect(host.textContent).toContain("Resilienza Immonda · fuoco");
 }finally{await act(async()=>root.unmount());host.remove();}
});
