import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {DamageRulesPanel} from "./AdvancedClassPanel";
import {sandboxMultiCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("War Mage can defend against unseen attack, spending reaction and preserving HP",async()=>{
 const attrs={...sandboxMultiCharacter([{classe:"Guerriero",livello:3,sottoclasse:"Campione"},{classe:"Mago",livello:2,sottoclasse:"Magia della Guerra"}]),classe_armatura:16};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 const byTest=id=>host.querySelector('[data-testid="'+id+'"]');
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<DamageRulesPanel attrs={attrs} amount="12" refs={[]} onChange={change}/>));
  await set(byTest("damage-kind"),"unseen-hit");await set(byTest("damage-reaction"),"arcane-deflection");
  expect(byTest("apply-resolved-damage").disabled).toBe(true);
  await set(Array.from(host.querySelectorAll("label")).find(e=>e.textContent.startsWith("Totale del tiro per colpire")).querySelector("input"),"17");
  expect(byTest("resolved-damage").textContent).toContain("0 danni effettivi");
  expect(byTest("apply-resolved-damage").disabled).toBe(false);await act(async()=>byTest("apply-resolved-damage").click());
  expect(change.mock.calls[0][0]).toMatchObject({turno_gioco:{reaction:true,arcaneDeflectionUntil:2}});
  expect(change.mock.calls[0][0]).not.toHaveProperty("pf_attuali");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Shadow Magic failed save offers the real Half-Orc endurance fallback and only the selected successful resource is spent",async()=>{
 const attrs={...sandboxMultiCharacter([{classe:"Stregone",livello:1,sottoclasse:"Magia delle Ombre"},{classe:"Guerriero",livello:2}]),razza:"Mezzorco",punti_ferita:40,pf_attuali:5,pf_temporanei:2,car:16};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();const byTest=id=>host.querySelector('[data-testid="'+id+'"]');
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(e=>e.textContent.startsWith(title))?.querySelector(tag);
 try{await act(async()=>root.render(<DamageRulesPanel attrs={attrs} amount="7" refs={[]} onChange={change}/>));await set(byTest("damage-type"),"Fuoco");await set(label("Privilegio quando scendi","select"),"strength-of-grave");expect(byTest("apply-resolved-damage").disabled).toBe(true);await set(label("d20 Forza della Tomba","input"),"1");expect(byTest("resolved-damage").textContent).toContain("TS fallito");await set(label("Dopo il TS fallito","select"),"relentless-endurance");expect(byTest("resolved-damage").textContent).toContain("rimani a 1 PF");expect(byTest("apply-resolved-damage").disabled).toBe(false);await act(async()=>byTest("apply-resolved-damage").click());expect(change.mock.calls[0][0]).toMatchObject({pf_attuali:"1",pf_temporanei:"0",risorse_gioco:[{id:"tf:relentless-endurance",usati:1}]});expect(change.mock.calls[0][0].risorse_gioco.some(r=>r.id==="tf:strength-of-grave"&&r.usati)).toBe(false);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Redemption damage panel requires real creature and reflects only damage taken",async()=>{
 const attrs={classe:"Paladino",sottoclasse:"Giuramento di Redenzione",livello:20,regolamento:"2014",for:18,des:12,cos:14,int:12,sag:12,car:18,punti_ferita:100,pf_attuali:50};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn(),byTest=id=>host.querySelector('[data-testid="'+id+'"]');
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{await act(async()=>root.render(<DamageRulesPanel attrs={attrs} amount="19" refs={[]} onChange={change}/>));
  await set(byTest("damage-kind"),"melee-hit");
  expect(byTest("apply-resolved-damage").disabled).toBe(true);
  await set([...host.querySelectorAll("label")].find(e=>e.textContent.startsWith("Nome della creatura")).querySelector("input"),"Orco");
  expect(byTest("resolved-damage").textContent).toContain("9 danni effettivi");
  expect(byTest("resolved-damage").textContent).toContain("4 danni radiosi");
  await act(async()=>byTest("apply-resolved-damage").click());
  expect(change.mock.calls[0][0]).toMatchObject({pf_attuali:"41",redenzione_gioco:{lastReflection:{target:"Orco",damage:4}}});
 }finally{await act(async()=>root.unmount());host.remove();}
});
