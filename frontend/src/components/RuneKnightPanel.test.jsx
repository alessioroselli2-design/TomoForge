import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import RuneKnightPanel from "./RuneKnightPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
import {learnRune} from "@/lib/runeKnight";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("selecting a rune replacement is available only on a gained fighter level and consumes it once",async()=>{
 let attrs=sandboxCharacter("Guerriero",7,"Cavaliere Runico");attrs={...attrs,...learnRune(attrs,"cloud")};attrs={...attrs,...learnRune(attrs,"fire"),runa_sostituzione_livello:7};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <RuneKnightPanel attrs={a} refs={[]} onChange={p=>{change(p);set(old=>({...old,...p}));}}/>}
 const set=async(el,v)=>{await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("change",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));const detail=[...host.querySelectorAll("details")].find(d=>d.querySelector("summary")?.textContent.includes("Sostituisci"));
  expect(detail).toBeTruthy();const selects=detail.querySelectorAll("select"),button=detail.querySelector("button");expect(button.disabled).toBe(true);
  await set(selects[0],"cloud");await set(selects[1],"hill");expect(button.disabled).toBe(false);await act(async()=>button.click());expect(change.mock.calls[0][0]).toMatchObject({runa_sostituzione_livello:null,rune_gioco:{learned:["hill","fire"]}});
  expect(host.textContent).not.toContain("Sostituisci una runa al nuovo livello");
 }finally{await act(async()=>root.unmount());host.remove();}
});
