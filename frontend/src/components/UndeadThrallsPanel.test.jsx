import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import UndeadThrallsPanel from "./UndeadThrallsPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
import {activateSpell} from "@/lib/characterLivingCards";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("actual command and health changes are visible and persisted by the character panel",async()=>{
 const spell={id:"animate",type:"spell",name:"Animare Morti",attributes:{livello:3,scuola:"Necromanzia",tempo_lancio:"1 minuto",durata:"Istantanea",concentrazione:"No",classi:"Mago"}};
 const catalog={edition:"2014",baseSpells:[spell]};
 let attrs={...sandboxCharacter("Mago",6,"Scuola di Necromanzia"),incantesimi:[spell.name]};
 attrs={...attrs,...activateSpell(attrs,spell,{catalog,id:"one",completedLongCast:true,animateDead:{mode:"create",targets:[{name:"Z",kind:"zombie",inRange:true}]}})};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <UndeadThrallsPanel attrs={a} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const labelInput=text=>[...host.querySelectorAll("label")].find(l=>l.textContent.includes(text)).querySelector("input");
 const change=async(el,value)=>await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("input",{bubbles:true}));});
 const click=async text=>await act(async()=>button(text).click());
 try{
  await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("PF 28/28");
  await act(async()=>host.querySelector('input[type="checkbox"]').click());
  await change(labelInput("Ordine mentale"),"Sorveglia");
  await click("ORDINA");
  expect(updates.mock.calls[0][0].turno_gioco.bonus).toBe(true);
  expect(host.textContent).toContain("Ordine: Sorveglia");
  await click("GESTISCI Z");await change(labelInput("PF effettivi"),"10");await click("DANNI");
  expect(host.textContent).toContain("PF 18/28");
  expect(updates.mock.calls[1][0].servitori_non_morti_gioco.rows[0].current).toBe(18);
 }finally{await act(async()=>root.unmount());host.remove();}
});
