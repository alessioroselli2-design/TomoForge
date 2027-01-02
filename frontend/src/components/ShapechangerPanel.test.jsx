import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ShapechangerPlay,{ShapechangerActivation} from "./ShapechangerPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
import {activePolymorph} from "@/lib/shapechanger";
import {catalog as beasts} from "@/lib/wildShapeFixtures";
import {api} from "@/lib/api";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("actual Wizard sheet picks a verified flying beast, transforms without slot, and shows creature HP",async()=>{
 const spell={id:"poly",type:"spell",name:"Metamorfosi",attributes:{livello:4,scuola:"Trasmutazione",tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"Sì",classi:"Mago"}};
 const catalog={edition:"2014",baseSpells:[spell]},attrs={...sandboxCharacter("Mago",10,"Scuola di Trasmutazione"),punti_ferita:50,pf_attuali:50,incantesimi:[]};
 api.get.mockResolvedValue({data:beasts});const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return activePolymorph(a)?<ShapechangerPlay attrs={a} onChange={change}/>:<ShapechangerActivation attrs={a} catalog={catalog} onChange={change}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(t));
 const click=async t=>await act(async()=>button(t).click());
 try{
  await act(async()=>root.render(<Harness/>));await click("SCEGLI BESTIA");
  await act(async()=>{const sel=host.querySelector('select[aria-label="Bestia per Mutarforma"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(sel,"Aquila");sel.dispatchEvent(new Event("change",{bubbles:true}));});
  await click("TRASFORMATI");expect(host.textContent).toContain("Metamorfosi · Aquila");expect(updates.mock.calls[0][0]).not.toHaveProperty("slot_incantesimi");
  expect(host.textContent).toContain("PF normali conservati: 50/50");
  await click("TERMINA CONCENTRAZIONE");expect(host.textContent).toContain("Mutarforma · esaurito");
 }finally{await act(async()=>root.unmount());host.remove();}
});
