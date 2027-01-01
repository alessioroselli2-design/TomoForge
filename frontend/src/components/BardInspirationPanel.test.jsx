import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import BardInspirationPanel from "./BardInspirationPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Bard sheet records a granted die and ally weapon damage without spending bard reaction",async()=>{
 const attrs={classe:"Bardo",sottoclasse:"Collegio del Valore",livello:14,regolamento:"2014",des:16,for:12,sag:16,car:18,pf_attuali:24,punti_ferita:24};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=p=>{updates(p);set(old=>({...old,...p}));};return <BardInspirationPanel attrs={a} onChange={change}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t)&&b.querySelector(tag))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));expect(button("CONCEDI ISPIRAZIONE").disabled).toBe(true);
  await act(async()=>{change(field("Destinatario"),"A");change(field("Distanza (m)"),"18");[...host.querySelectorAll('input[type="checkbox"]')].forEach(e=>e.click());});
  expect(button("CONCEDI ISPIRAZIONE").disabled).toBe(false);await act(async()=>button("CONCEDI ISPIRAZIONE").click());
  expect(host.textContent).toContain("Ispirazione Bardica · 3/4");expect(host.textContent).toContain("A · d10");
  await act(async()=>change(field("Destinatario","select"),"A"));
  await act(async()=>change(field("Tipo di utilizzo","select"),"damage"));
  await act(async()=>{change(field("Dado effettivo d10"),"5");change(field("Danno dell’arma già tirato"),"8");[...host.querySelectorAll("label")].find(r=>r.textContent.includes("Danno effettivo da arma")).querySelector("input").click();});
  expect(button("REGISTRA UTILIZZO").disabled).toBe(false);await act(async()=>button("REGISTRA UTILIZZO").click());
  expect(host.textContent).toContain("A: 8 + 5 = 13");expect(updates.mock.calls.at(-1)[0].turno_gioco).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});
test("actual bard UI applies magic healing to one named creature, with no second action or pool",async()=>{
 const attrs={classe:"Bardo",sottoclasse:"Collegio della Sapienza",livello:4,regolamento:"2014",des:16,for:12,sag:16,car:18,pf_attuali:24,punti_ferita:24};
 const catalog={edition:"2014",baseSpells:[{id:"heal",name:"Cura Ferite",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea"}},{id:"light",name:"Luce",attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 ora"}}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <BardInspirationPanel attrs={a} catalog={catalog} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t)&&b.querySelector(tag))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));
  await act(async()=>{change(field("Destinatario"),"A");change(field("Distanza (m)"),"18");[...host.querySelectorAll('input[type="checkbox"]')].forEach(e=>e.click());});
  await act(async()=>button("CONCEDI ISPIRAZIONE").click());
  expect(host.textContent).toContain("Magica");
  await act(async()=>change(field("Destinatario","select"),"A"));
  await act(async()=>change(field("Tipo di utilizzo","select"),"spell-heal"));
  expect(field("Incantesimo verificato","select").textContent).not.toContain("Luce");
  await act(async()=>{change(field("Dado effettivo d6"),"4");change(field("PF ripristinati"),"8");change(field("Incantesimo verificato","select"),"heal");change(field("Creatura bersaglio"),"B");});
  expect(button("REGISTRA UTILIZZO").disabled).toBe(false);await act(async()=>button("REGISTRA UTILIZZO").click());
  expect(host.textContent).toContain("A → B (Cura Ferite): 8 + 4 = 12");expect(Object.keys(updates.mock.calls.at(-1)[0])).toEqual(["ispirazione_bardica_gioco"]);
  expect(host.textContent).toContain("Ispirazione Bardica · 3/4");
 }finally{await act(async()=>root.unmount());host.remove();}
});
