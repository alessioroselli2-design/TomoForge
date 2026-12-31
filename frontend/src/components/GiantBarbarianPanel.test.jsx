import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ClassFeaturesPanel from "./ClassFeaturesPanel";
import CombatAttackPanel from "./CombatAttackPanel";
import GiantBarbarianPanel from "./GiantBarbarianPanel";
import {toast} from "sonner";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const source={edition:"2014"},attrs={classe:"Barbaro",sottoclasse:"Via del Gigante",livello:14,regolamento:"2014",for:18,des:13,cos:14,int:10,sag:14,car:10,punti_ferita:100,pf_attuali:80,classe_armatura:15,equipaggiamento:["Ascia"],equipaggiamento_attivo:{main:{card_id:"axe-card",name:"Ascia",type:"weapon"}}};
const catalog={edition:"2014",classes:[{name:"Barbaro",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{id:"axe",name:"Ascia",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente",properties:""}]};
test("Giant selected size and actual held elemental weapon are part of the rage UI and actual attack",async()=>{
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <><ClassFeaturesPanel attributes={a} sourceRefs={[]} catalog={catalog} onChange={change}/><GiantBarbarianPanel attrs={a} refs={[]} catalog={catalog} onChange={change}/><CombatAttackPanel attributes={a} sourceRefs={[]} catalog={catalog} onChange={change}/></>;}
 const label=(title,tag="input",scope=host)=>[...scope.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const click=async(el)=>{expect(el).toBeTruthy();await act(async()=>el.click());};
 try{
  await act(async()=>root.render(<Harness/>));await click(host.querySelector('[data-testid="class-open-rage"]'));
  const rage=host.querySelector('[data-testid="class-feature-rage"]');
  await set(label("Spazio per la crescita","select",rage),"yes");await set(label("Taglia in Ira","select",rage),"huge");await set(label("Mannaia Elementale","select",rage),"axe");await set(label("Elemento","select",rage),"fuoco");
  await click(rage.querySelector('[data-testid="class-use-rage"]'));
  expect(updates.mock.calls[0][0].gigante_barbaro_gioco).toMatchObject({size:"huge",infusion:{id:"axe",element:"fuoco"}});
  expect(host.textContent).toContain("Portata aggiuntiva +3 m");
  const fight=host.querySelector('[data-testid="combat-attack-panel"]');await click(fight.querySelector('[data-testid="play-attack"]'));await set(label("Arma","select",fight),"axe");await set(label("Esito del tiro","select",fight),"hit");
  await set(label("d6 elementale 1","input",fight),3);await set(label("d6 elementale 2","input",fight),5);
  const register=[...fight.querySelectorAll("button")].find(b=>b.textContent==="REGISTRA ESITO");expect(register.disabled).toBe(false);await click(register);
  expect(updates.mock.calls[1][0].turno_gioco.attacks[0]).toMatchObject({giantCleave:{total:8,dice:2,type:"fuoco"},weaponReach:4.5});
  expect(toast.error).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());host.remove();}
});
