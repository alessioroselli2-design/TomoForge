import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import GloomStalkerPanel from "./GloomStalkerPanel";
import CombatAttackPanel from "./CombatAttackPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Gloom sheet registers first combat turn and exposes three real attacks",async()=>{
 const attrs={classe:"Esploratore",sottoclasse:"Cacciatore delle Tenebre",livello:5,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,equipaggiamento:["Spada Corta"]},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <><GloomStalkerPanel attrs={a} onChange={change}/><CombatAttackPanel attributes={a} catalog={catalog} onChange={change}/></>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 try{
  await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("ATTACCA (2)");
  await act(async()=>button("REGISTRA PRIMO TURNO DEL COMBATTIMENTO").click());
  expect(host.textContent).toContain("ATTACCA (3)");
  expect(updates.mock.calls[0][0].cacciatore_tenebre_gioco.firstRound).toBe(1);
 }finally{await act(async()=>root.unmount());host.remove();}
});
