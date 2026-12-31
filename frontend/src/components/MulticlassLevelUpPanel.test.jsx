import React,{act} from "react";
import {createRoot} from "react-dom/client";
import MulticlassLevelUpPanel from "./MulticlassLevelUpPanel";
import {sandboxMultiCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/useClassPlayCatalog",()=>()=>({data:null,status:"idle"}));
test("selecting Lore Bard at class level 3 requires all three new skill choices before review/save",async()=>{
 const attrs={...sandboxMultiCharacter([{classe:"Bardo",livello:2},{classe:"Guerriero",livello:2}]),competenze:["Percezione"],abilita:["Storia"]};
 const catalog={edition:"2014",classes:[],subclasses:[{name:"Collegio della Sapienza",parent:"Bardo",source:{edition:"2014",title:"Manuale"}}]};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),save=jest.fn();
 const byTest=id=>host.querySelector('[data-testid="'+id+'"]');
 const label=prefix=>Array.from(host.querySelectorAll("label")).find(e=>e.textContent.startsWith(prefix));
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("change",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<MulticlassLevelUpPanel card={{attributes:attrs}} demo demoCatalog={catalog} onSave={save} onCancel={()=>{}}/>));
  await set(byTest("multiclass-level-choice"),"Bardo");await set(byTest("multiclass-level-subclass"),"Collegio della Sapienza");
  expect(byTest("review-multi-level").disabled).toBe(true);
  expect(label("Competenza 1").querySelector("select").textContent).not.toContain("Percezione");
  expect(label("Competenza 1").querySelector("select").textContent).not.toContain("Storia");
  await set(label("Competenza 1").querySelector("select"),"Arcano");
  expect(label("Competenza 2").querySelector("select").textContent).not.toContain("Arcano");
  await set(label("Competenza 2").querySelector("select"),"Natura");await set(label("Competenza 3").querySelector("select"),"Indagare");
  expect(byTest("review-multi-level").disabled).toBe(false);await act(async()=>byTest("review-multi-level").click());
  expect(host.textContent).toContain("Nuove competenze: Arcano · Natura · Indagare");
  await act(async()=>byTest("confirm-multi-level").click());expect(save).toHaveBeenCalledTimes(1);expect(save.mock.calls[0][0].competenze).toEqual(["Percezione","Arcano","Natura","Indagare"]);
 }finally{await act(async()=>root.unmount());host.remove();}
});
