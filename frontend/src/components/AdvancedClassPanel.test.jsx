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
