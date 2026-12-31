import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import MonsterSlayerPanel from "./MonsterSlayerPanel";
import CombatAttackPanel from "./CombatAttackPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Slayer sheet designates visible prey and exposes actual attack registration",async()=>{
 const attrs={classe:"Esploratore",sottoclasse:"Uccisore di Mostri",livello:15,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,equipaggiamento:["Spada Corta"]},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <><MonsterSlayerPanel attrs={a} onChange={change}/><CombatAttackPanel attributes={a} catalog={catalog} onChange={change}/></>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));expect(button("DESIGNA PREDA").disabled).toBe(true);
  await act(async()=>{change(field("Creatura visibile"),"A");change(field("Distanza (m)"),"18");[...host.querySelectorAll('input[type="checkbox"]')][0].click();});
  expect(button("DESIGNA PREDA").disabled).toBe(false);await act(async()=>button("DESIGNA PREDA").click());
  expect(updates.mock.calls[0][0].uccisore_mostri_gioco.prey.target).toBe("A");expect(host.textContent).toContain("Preda: A");
  await act(async()=>button("ATTACCO DI OPPORTUNITÀ").click());
  expect(host.textContent).toContain("Contrattacco dell’Uccisore");
 }finally{await act(async()=>root.unmount());host.remove();}
});
