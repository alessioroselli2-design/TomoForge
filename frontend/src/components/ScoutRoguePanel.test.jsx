import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ScoutRoguePanel from "./ScoutRoguePanel";
import CombatAttackPanel from "./CombatAttackPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Scout sheet activates first round and exposes Sudden Strike after Attack",async()=>{
 const attrs={classe:"Ladro",sottoclasse:"Esploratore (Ladro)",livello:17,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,velocita:"9 m",equipaggiamento:["Spada Corta"]},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[{level:1,label:"Attacco Furtivo"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <><ScoutRoguePanel attrs={a} onChange={change}/><CombatAttackPanel attributes={a} catalog={catalog} onChange={change}/></>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("Survivalista");
  await act(async()=>button("REGISTRA INIZIO COMBATTIMENTO").click());
  await act(async()=>button("ATTACCA (1)").click());
  await act(async()=>change(field("Arma","select"),"s"));
  await act(async()=>change(field("Creatura bersaglio (Esploratore del Ladro)"),"A"));
  await act(async()=>change(field("Esito del tiro","select"),"hit"));
  expect(button("REGISTRA ESITO").disabled).toBe(false);await act(async()=>button("REGISTRA ESITO").click());
  expect(host.textContent).toContain("Vantaggio per tutti contro A");expect(host.textContent).toContain("COLPO IMPROVVISO");
 }finally{await act(async()=>root.unmount());host.remove();}
});
