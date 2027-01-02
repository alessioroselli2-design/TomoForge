import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import KenseiPanel from "./KenseiPanel";
import CombatAttackPanel from "./CombatAttackPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Kensei sheet learns melee/ranged weapon and exposes real shot action",async()=>{
 const attrs={classe:"Monaco",sottoclasse:"Via del Kensei",livello:6,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,velocita:"9 m",equipaggiamento:["Spada Lunga","Arco Lungo"]},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Spada Lunga",id:"s",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente"},{name:"Arco Lungo",id:"b",source,category:"guerra_distanza",heavy:true,twoHanded:true,properties:"Pesante, Munizioni (gittata 45/180 m)",damageDice:"1d8",damageType:"perforante"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <><KenseiPanel attrs={a} catalog={catalog} onChange={change}/><CombatAttackPanel attributes={a} catalog={catalog} onChange={change}/></>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t)&&b.querySelector(tag))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>change(field("Nuova arma","select"),"s"));await act(async()=>button("APPRENDI ARMA").click());
  await act(async()=>change(field("Nuova arma","select"),"b"));await act(async()=>button("APPRENDI ARMA").click());expect(host.textContent).toContain("Spada Lunga · Arco Lungo");
  await act(async()=>button("ATTIVA TIRO DEL KENSEI").click());await act(async()=>button("ATTACCA (2)").click());
  await act(async()=>change(field("Arma","select"),"b"));await act(async()=>change(field("Esito del tiro","select"),"hit"));await act(async()=>change(field("Tiro del Kensei d4 · 1"),"4"));
  expect(button("REGISTRA ESITO").disabled).toBe(false);await act(async()=>button("REGISTRA ESITO").click());
  expect(updates.mock.calls.at(-1)[0].turno_gioco.attacks[0].kenseiShot.total).toBe(4);
 }finally{await act(async()=>root.unmount());host.remove();}
});
