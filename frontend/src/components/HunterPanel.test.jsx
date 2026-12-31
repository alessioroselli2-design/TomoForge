import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import HunterPanel from "./HunterPanel";
import CombatAttackPanel from "./CombatAttackPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Hunter sheet learns permanent option and resolves Whirlwind separately from Attack",async()=>{
 const attrs={classe:"Esploratore",sottoclasse:"Cacciatore",livello:15,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,velocita:"9 m",equipaggiamento:["Spada Corta"]},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <><HunterPanel attrs={a} catalog={catalog} onChange={change}/><CombatAttackPanel attributes={a} catalog={catalog} onChange={change}/></>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));
  await act(async()=>change(host.querySelector('[aria-label="Scelta Cacciatore livello 11"]'),"whirlwind"));
  await act(async()=>button("APPRENDI PRIVILEGIO 11").click());
  expect(updates.mock.calls[0][0].cacciatore_gioco.choices[11]).toBe("whirlwind");
  await act(async()=>{change(field("Arma in equipaggiamento","select"),"s");change(field("Creatura 1"),"A");change(field("Distanza da te (m)"),"1.5");});
  expect(button("REGISTRA AZIONE ATTACCO MULTIPLO").disabled).toBe(false);
  await act(async()=>button("REGISTRA AZIONE ATTACCO MULTIPLO").click());
  expect(button("ATTACCA (0)").disabled).toBe(true);
  await act(async()=>button("ATTACCO MULTIPLO (1)").click());
  await act(async()=>change(field("Bersaglio ancora da attaccare","select"),"A"));
  await act(async()=>change(field("Esito del tiro","select"),"hit"));
  expect(button("REGISTRA ESITO").disabled).toBe(false);await act(async()=>button("REGISTRA ESITO").click());
  expect(host.textContent).toContain("Attacco Multiplo");expect(updates.mock.calls.at(-1)[0].turno_gioco.attacks[0].hunterMulti).toBe(true);
 }finally{await act(async()=>root.unmount());host.remove();}
});
