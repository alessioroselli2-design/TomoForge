import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import OptionalDivinePowerPanel from "./OptionalDivinePowerPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("only shows actually spent eligible slots and consumes a bonus action and shared Channel Divinity",async()=>{
 const attrs={...sandboxCharacter("Chierico",6,"Dominio della Vita"),slot_incantesimi:[{livello:1,totale:4,usati:1,recupero:"lungo"},{livello:3,totale:3,usati:1,recupero:"lungo"}]},host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <OptionalDivinePowerPanel attrs={a} refs={[]} onChange={p=>{change(p);set(old=>({...old,...p}));}}/>}
 try{
  await act(async()=>root.render(<Harness/>));expect(host.querySelector("select")).toBeNull();await act(async()=>host.querySelector('input[type="checkbox"]').click());const select=host.querySelector("select"),button=host.querySelector("button");
  expect(Array.from(select.options).map(o=>o.value)).toEqual(["","0"]);expect(button.disabled).toBe(true);
  await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(select,"0");select.dispatchEvent(new Event("change",{bubbles:true}));});expect(button.disabled).toBe(false);
  await act(async()=>button.click());expect(change.mock.calls[1][0]).toMatchObject({turno_gioco:{bonus:true},slot_incantesimi:[{livello:1,usati:0},{livello:3,usati:1}]});
  expect(host.textContent).toContain("Incanalare Divinità 1/2");expect(host.textContent).toContain("Utilizzi 1/2");
 }finally{await act(async()=>root.unmount());host.remove();}
});
