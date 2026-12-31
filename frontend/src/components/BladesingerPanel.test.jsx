import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import BladesingerPanel from "./BladesingerPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual panel records physical equipment, activates one use, and exposes remaining rounds",async()=>{
 const attrs={classe:"Mago",sottoclasse:"Canto della Lama",livello:6,regolamento:"2014",int:16,pf_attuali:24,punti_ferita:24};
 const onChange=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <BladesingerPanel attrs={a} onChange={patch=>{onChange(patch);set(old=>({...old,...patch}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const select=async(el,v)=>await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("change",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));
  expect(button("ATTIVA MELODIA").disabled).toBe(true);
  const [armor,shield]=host.querySelectorAll("select");await select(armor,"none");await select(shield,"no");
  await act(async()=>button("ATTIVA MELODIA").click());
  expect(onChange.mock.calls[0][0].turno_gioco.bonus).toBe(true);
  expect(host.textContent).toContain("Attiva · 10 round");
  await act(async()=>button("TERMINA MELODIA").click());
  expect(onChange.mock.calls[1][0].privilegi_classe_gioco.active.bladesong).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});
