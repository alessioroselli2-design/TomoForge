import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import DrunkenMonkPanel from "./DrunkenMonkPanel";
import CombatAttackPanel from "./CombatAttackPanel";
import {recordClassAttack} from "@/lib/combatActions";
import {classContext} from "@/lib/classFeatures";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Drunken Master sheet commits five Flurry attacks and records distinct creature",async()=>{
 const attrs={classe:"Monaco",sottoclasse:"Via del Maestro Ubriaco",livello:17,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,velocita:"9 m"},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[]},hit={weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
 const initial={...attrs,...recordClassAttack(attrs,classContext(attrs),catalog,hit)};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(initial);const change=p=>{updates(p);set(old=>({...old,...p}));};return <><DrunkenMonkPanel attrs={a} catalog={catalog} onChange={change}/><CombatAttackPanel attributes={a} catalog={catalog} onChange={change}/></>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t)&&b.querySelector(tag))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("ATTIVA FRENESIA").click());
  expect(updates.mock.calls[0][0].turno_gioco.bonusAttack.remaining).toBe(5);expect(host.textContent).toContain("5 colpi rimanenti");
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes("RAFFICA DI COLPI")&&b.textContent.includes("5")).click());
  await act(async()=>{change(field("Creatura distinta della Frenesia Intossicata"),"A");change(field("Esito del tiro","select"),"hit");});
  expect(button("REGISTRA ESITO").disabled).toBe(false);await act(async()=>button("REGISTRA ESITO").click());
  expect(updates.mock.calls.at(-1)[0].turno_gioco.attacks.at(-1).drunkenTarget).toBe("A");expect(host.textContent).toContain("4 colpi rimanenti");
 }finally{await act(async()=>root.unmount());host.remove();}
});
