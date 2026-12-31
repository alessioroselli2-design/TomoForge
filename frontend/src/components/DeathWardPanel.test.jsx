import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import DeathWardPanel from "./DeathWardPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("records an external ward without slots, then confirms and negates actual non-damaging death",async()=>{
 const card={id:"w",type:"spell",name:"Interdizione alla morte",attributes:{livello:4,tempo_lancio:"1 azione",durata:"8 ore",death_ward_verified:true}};
 const catalog={edition:"2014",baseSpells:[card]},attrs={classe:"Guerriero",livello:4,regolamento:"2014",punti_ferita:20,pf_attuali:5};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <DeathWardPanel attrs={a} catalog={catalog} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));
  const input=host.querySelector('input[maxlength="80"]');
  await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,"Chierico alleato");input.dispatchEvent(new Event("input",{bubbles:true}));});
  await act(async()=>button("REGISTRA PROTEZIONE RICEVUTA").click());
  expect(updates.mock.calls[0][0].effetti_attivi[0].death_ward.self).toBe(true);expect(updates.mock.calls[0][0]).not.toHaveProperty("slot_incantesimi");
  expect(host.textContent).toContain("attiva su di te");
  await act(async()=>button("REGISTRA MORTE ISTANTANEA").click());expect(updates).toHaveBeenCalledTimes(1);
  await act(async()=>button("ANNULLA L’EFFETTO MORTALE").click());expect(updates.mock.calls[1][0]).toEqual({effetti_attivi:[]});
 }finally{await act(async()=>root.unmount());host.remove();}
});
