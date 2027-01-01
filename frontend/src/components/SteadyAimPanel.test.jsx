import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import SteadyAimPanel from "./SteadyAimPanel";
import CombatAttackPanel from "./CombatAttackPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual optional aim consumes bonus and the next attack receives the advantage while speed remains zero",async()=>{
 const attrs={...sandboxCharacter("Ladro",3,"Assassino"),equipaggiamento:["Stocco"],velocita:"9 m"},source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[]}],weapons:[{name:"Stocco",id:"r",source,category:"guerra_mischia",finesse:true,properties:"Accurata"}]};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(attrs);const save=p=>{change(p);set(old=>({...old,...p}));};return <><SteadyAimPanel attrs={a} refs={[]} onChange={save}/><CombatAttackPanel attributes={a} sourceRefs={[]} catalog={catalog} onChange={save}/></>;}
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const label=title=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector("select");
 try{
  await act(async()=>root.render(<Harness/>));const panel=host.querySelector('[data-testid="steady-aim"]');await act(async()=>panel.querySelector('input[type="checkbox"]').click());await set(panel.querySelector('input[type="number"]'),"0");await act(async()=>panel.querySelector("button").click());
  expect(change.mock.calls[1][0]).toMatchObject({turno_gioco:{bonus:true,steadyAim:{pending:true}}});
  await act(async()=>host.querySelector('[data-testid="play-attack"]').click());await set(label("Arma"),"r");await set(label("Esito del tiro"),"hit");
  const natural=[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith("Risultato naturale"))?.querySelector("input");
  if(natural)await set(natural,"15");
  const button=[...host.querySelectorAll("button")].find(b=>b.textContent==="REGISTRA ESITO");expect(button.disabled).toBe(false);await act(async()=>button.click());expect(change.mock.calls[2][0]).toMatchObject({turno_gioco:{steadyAim:{pending:false},attacks:[{roll:"advantage"}]}});
  expect(panel.textContent).toContain("Velocità 0");expect(panel.textContent).toContain("Vantaggio utilizzato");
 }finally{await act(async()=>root.unmount());host.remove();}
});
