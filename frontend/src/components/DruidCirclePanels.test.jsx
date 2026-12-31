import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import SporeDruidPanel from "./SporeDruidPanel";
import WildfireDruidPanel from "./WildfireDruidPanel";
import {nextRound} from "@/lib/characterLivingCards";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
const a={classe:"Druido",livello:14,regolamento:"2014",sag:18,cos:14,punti_ferita:80,pf_attuali:50};
const arrange=async(Panel,sub)=>{
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();
 function Harness(){const [attrs,setAttrs]=useState({...a,sottoclasse:sub});return <><Panel attrs={attrs} refs={[]} onChange={p=>{updates(p);setAttrs(old=>({...old,...p}));}}/><button onClick={()=>setAttrs(old=>({...old,...nextRound(old)}))}>NEXT</button></>;}
 const label=(prefix,tag="input")=>Array.from(host.querySelectorAll("label")).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const button=title=>Array.from(host.querySelectorAll("button")).find(b=>b.textContent===title);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const click=async(el)=>{expect(el).toBeTruthy();await act(async()=>el.click());};
 await act(async()=>root.render(<Harness/>));return {host,root,updates,label,button,set,click,cleanup:async()=>{await act(async()=>root.unmount());host.remove();}};
};
test("Spore sheet activation and actual Halo save use shared counters without manual rules",async()=>{
 const q=await arrange(SporeDruidPanel,"Circolo delle Spore");
 try{
  await q.click(q.button("ATTIVA ENTITÀ SIMBIOTICA (AZIONE)"));
  expect(q.updates.mock.calls[0][0].pf_temporanei).toBe("56");
  await q.set(q.label("Creatura"),"Orco");await q.set(q.label("Distanza (m)"),"1.5");await q.click(q.label("Creatura visibile"));await q.set(q.label("Primo d20 effettivo"),"2");await q.set(q.label("Modificatore TS"),"3");await q.set(q.label("d10 effettivo 1"),"4");await q.set(q.label("d10 effettivo 2"),"7");await q.click(q.button("ALONE (REAZIONE)"));
  expect(q.updates.mock.calls[1][0].circolo_spore_gioco.last).toMatchObject({target:"Orco",damage:11});
  expect(q.host.textContent).toContain("11 danni");
 }finally{await q.cleanup();}
});
test("Wildfire sheet summons and commands real spirit, saving actual outcome",async()=>{
 const q=await arrange(WildfireDruidPanel,"Circolo della Fiamma");
 try{
  await q.set(q.label("Posizione d’apparizione"),"Ponte");await q.set(q.label("Distanza dal druido"),"9");await q.click(q.label("Visibile al druido"));await q.click(q.label("Spazio libero"));await q.click(q.button("EVOCA (AZIONE)"));
  expect(q.updates.mock.calls[0][0].circolo_fiamma_gioco.spirit).toMatchObject({hp:75});
  expect(q.host.textContent).toContain("75/75 PF");
  await q.set(q.label("Azione","select"),"seed");await q.set(q.label("Bersaglio"),"Gnoll");await q.set(q.label("Distanza dallo spirito"),"10");await q.click(q.label("Bersaglio visibile al druido"));await q.set(q.label("CA effettiva"),"15");await q.set(q.label("Primo d20"),"17");await q.set(q.label("d6 effettivo"),"4");await q.click(q.button("REGISTRA TURNO SPIRITO"));
  expect(q.updates.mock.calls[1][0].circolo_fiamma_gioco.last).toMatchObject({target:"Gnoll",outcome:"hit",damage:9});
  expect(q.updates.mock.calls[1][0].turno_gioco.bonus).toBe(true);
 }finally{await q.cleanup();}
});
