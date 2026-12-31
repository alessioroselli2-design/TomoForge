import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import SunSoulPanel from "./SunSoulPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Sun Soul sheet records radiant bolt and opens bonus bolts",async()=>{
 const attrs={classe:"Monaco",sottoclasse:"Via dell'Anima Solare",livello:6,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,velocita:"9 m"},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <SunSoulPanel attrs={a} catalog={catalog} onChange={change}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t)&&b.querySelector(tag))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>{change(field("Creatura bersaglio"),"A");change(field("Distanza (m)"),"9");change(field("Primo d20 effettivo"),"15");change(field("CA del bersaglio"),"15");});await act(async()=>change(field("d6 radioso · 1"),"4"));
  expect(button("REGISTRA DARDO").disabled).toBe(false);await act(async()=>button("REGISTRA DARDO").click());
  expect(updates.mock.calls[0][0].turno_gioco.attacks[0].sunDamage).toBe(7);await act(async()=>button("2 DARDI BONUS · 1 KI").click());expect(updates.mock.calls[1][0].turno_gioco.bonusAttack.remaining).toBe(2);
 }finally{await act(async()=>root.unmount());host.remove();}
});
