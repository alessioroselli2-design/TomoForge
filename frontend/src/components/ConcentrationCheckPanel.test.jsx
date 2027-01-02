import React,{act} from "react";
import {createRoot} from "react-dom/client";
import ConcentrationCheckPanel from "./ConcentrationCheckPanel";
import {sandboxMultiCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("class features including Arcane Deflection and Shroud are offered and applied during the actual concentration check",async()=>{
 const attrs={...sandboxMultiCharacter([{classe:"Mago",livello:14,sottoclasse:"Magia della Guerra"},{classe:"Guerriero",livello:1}]),effetti_attivi:[{id:"spell",name:"Benedizione",kind:"spell",mode:"rounds",remaining_rounds:10,note:"",duration_label:"1 minuto",concentration:true}],prove_concentrazione:[{effect:"spell",dc:12}]};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 const label=prefix=>Array.from(host.querySelectorAll("label")).find(e=>e.textContent.startsWith(prefix));
 const button=title=>Array.from(host.querySelectorAll("button")).find(b=>b.textContent.includes(title));
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<ConcentrationCheckPanel attrs={attrs} refs={[]} onChange={change}/>));
  await set(host.querySelector('[aria-label="d20 concentrazione"]'),"5");
  await set(label("Privilegio sul tiro").querySelector("select"),"arcane-deflection");
  expect(host.textContent).toContain("Sudario di Deviazione");
  await act(async()=>button("AGGIUNGI BERSAGLIO").click());
  await set(label("Creatura 1").querySelector("input"),"Goblin");
  await set(label("Distanza creatura 1").querySelector("input"),"10");
  expect(host.textContent).toContain("Concentrazione mantenuta");
  expect(change).not.toHaveBeenCalled();await act(async()=>button("REGISTRA").click());
  expect(change.mock.calls[0][0]).toMatchObject({prove_concentrazione:[],turno_gioco:{reaction:true,lastDeflectingShroud:{targets:[{name:"Goblin",distance:10}],damage:7}}});
 }finally{await act(async()=>root.unmount());host.remove();}
});
