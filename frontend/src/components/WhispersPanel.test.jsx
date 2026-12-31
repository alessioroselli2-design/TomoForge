import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import WhispersPanel from "./WhispersPanel";
import {recordClassAttack} from "@/lib/combatActions";
import {classContext} from "@/lib/classFeatures";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Whispers panel records all real Psychic Blades dice on registered hit",async()=>{
 const attrs={classe:"Bardo",sottoclasse:"Collegio dei Sussurri",livello:3,regolamento:"2014",des:16,for:12,sag:16,car:18,pf_attuali:24,punti_ferita:24,velocita:"9 m",equipaggiamento:["Spada Corta"]},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Bardo",source,progression:[]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
 const initial={...attrs,...recordClassAttack(attrs,classContext(attrs),catalog,{weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false})};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(initial);const change=p=>{updates(p);set(old=>({...old,...p}));};return <WhispersPanel attrs={a} onChange={change}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t)&&b.querySelector(tag))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("Lame Psichiche · 2d6");
  await act(async()=>change(field("Colpo riuscito nel tuo turno","select"),"0"));
  await act(async()=>{change(field("d6 effettivo · 1"),"3");change(field("d6 effettivo · 2"),"5");});
  expect(button("APPLICA LAME PSICHICHE").disabled).toBe(false);await act(async()=>button("APPLICA LAME PSICHICHE").click());
  expect(updates.mock.calls[0][0].turno_gioco.psychicBlades.total).toBe(8);expect(host.textContent).toContain("Ispirazione 3/4");
 }finally{await act(async()=>root.unmount());host.remove();}
});
