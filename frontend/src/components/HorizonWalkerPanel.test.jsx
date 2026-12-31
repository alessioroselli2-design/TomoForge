import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import HorizonWalkerPanel from "./HorizonWalkerPanel";
import CombatAttackPanel from "./CombatAttackPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Horizon sheet registers marked creature in bonus action, then resolves the weapon hit",async()=>{
 const attrs={classe:"Esploratore",sottoclasse:"Viandante dell'Orizzonte",livello:11,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,equipaggiamento:["Spada Corta"]},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <><HorizonWalkerPanel attrs={a} onChange={change}/><CombatAttackPanel attributes={a} catalog={catalog} onChange={change}/></>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("ATTACCA (2)");
  expect(button("DESIGNA CREATURA").disabled).toBe(true);
  await act(async()=>{change(field("Creatura visibile"),"A");change(field("Distanza (m)"),"9");field(" La creatura è visibile")?.click();});
  const visible=[...host.querySelectorAll("label")].find(l=>l.textContent.includes("La creatura è visibile")).querySelector("input");
  if(!visible.checked)await act(async()=>visible.click());
  expect(button("DESIGNA CREATURA").disabled).toBe(false);
  await act(async()=>button("DESIGNA CREATURA").click());
  expect(host.textContent).toContain("A: prossimo colpo con arma");
  expect(updates.mock.calls[0][0].orizzonte_gioco.mark.target).toBe("A");
  expect(updates.mock.calls[0][0].turno_gioco.bonus).toBe(true);
  await act(async()=>button("ATTACCA (2)").click());
  expect(host.textContent).toContain("Creatura bersaglio (Viandante dell’Orizzonte)");
 }finally{await act(async()=>root.unmount());host.remove();}
});
