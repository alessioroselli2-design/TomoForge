import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import SwordsBardPanel from "./SwordsBardPanel";
import {recordClassAttack} from "@/lib/combatActions";
import {classContext} from "@/lib/classFeatures";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Swords panel applies Master Defensive Flourish to registered hit",async()=>{
 const attrs={classe:"Bardo",sottoclasse:"Collegio delle Spade",livello:14,regolamento:"2014",des:16,for:12,sag:16,car:18,pf_attuali:24,punti_ferita:24,velocita:"9 m",equipaggiamento:["Scimitarra"]},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Bardo",source,progression:[]}],subclasses:[{name:"Collegio delle Spade",parent:"Bardo",source,progression:[{level:6,label:"Attacco Extra"}]}],weapons:[{name:"Scimitarra",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"tagliente"}]};
 const initial={...attrs,...recordClassAttack(attrs,classContext(attrs),catalog,{weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false})};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(initial);const change=p=>{updates(p);set(old=>({...old,...p}));};return <SwordsBardPanel attrs={a} catalog={catalog} onChange={change}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("Ispirazione Bardica 4/4");
  await act(async()=>{change(field("Colpo con arma","select"),"0");change(field("Creatura colpita"),"A");change(field("Virtuosismo","select"),"defensive");[...host.querySelectorAll('input[type="checkbox"]')][0].click();});
  await act(async()=>change(field("Risultato effettivo del d6"),"5"));
  expect(button("APPLICA VIRTUOSISMO").disabled).toBe(false);await act(async()=>button("APPLICA VIRTUOSISMO").click());
  expect(updates.mock.calls[0][0].turno_gioco.bladeFlourish).toMatchObject({kind:"defensive",damage:5,master:true});expect(host.textContent).toContain("Ispirazione Bardica 4/4");
 }finally{await act(async()=>root.unmount());host.remove();}
});
