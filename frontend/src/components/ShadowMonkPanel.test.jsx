import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ShadowMonkPanel from "./ShadowMonkPanel";
import CombatAttackPanel from "./CombatAttackPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Shadow Monk sheet records teleport and advantage on next melee attack",async()=>{
 const attrs={classe:"Monaco",sottoclasse:"Via dell'Ombra",livello:6,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,velocita:"9 m",equipaggiamento:["Spada Corta"]},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <><ShadowMonkPanel attrs={a} onChange={change}/><CombatAttackPanel attributes={a} catalog={catalog} onChange={change}/></>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t)&&b.querySelector(tag))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>{change(field("Luce di partenza","select"),"dim");change(field("Luce alla destinazione","select"),"dark");change(field("Destinazione"),"A");change(field("Distanza (m)"),"18");[...host.querySelectorAll('input[type="checkbox"]')].forEach(e=>e.click());});
  expect(button("TELETRASPORTATI").disabled).toBe(false);await act(async()=>button("TELETRASPORTATI").click());expect(host.textContent).toContain("Vantaggio pronto");
  await act(async()=>button("ATTACCA (2)").click());await act(async()=>{change(field("Arma","select"),"s");change(field("Esito del tiro","select"),"hit");});
  expect(host.textContent).toContain("vantaggio sul primo attacco");await act(async()=>button("REGISTRA ESITO").click());expect(updates.mock.calls.at(-1)[0].turno_gioco.attacks[0].roll).toBe("advantage");
 }finally{await act(async()=>root.unmount());host.remove();}
});
