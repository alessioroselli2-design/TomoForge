import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import LivingCardsPanel from "./LivingCardsPanel";
import {api} from "@/lib/api";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
jest.mock("@/components/TradingCard",()=>({CardFront:({card})=><div>{card.name} originale</div>}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("opens collection only on demand, shows the original card and stages a cast and countdown",async()=>{
 const attrs={incantesimi:["Luce stellare"],slot_incantesimi:[{livello:1,totale:2,usati:0}],pf_attuali:"12"};
 const card={type:"spell",id:"a",name:"Luce stellare",attributes:{livello:"1",tempo_lancio:"1 azione",durata:"1 round",concentrazione:"Sì"}};
 api.get.mockResolvedValue({data:[card,{type:"item",id:"x",name:"Oggetto"}]});
 const updates=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));expect(btn).toBeTruthy();await act(async()=>btn.click());};
 try{
  await act(async()=>root.render(<Harness/>));
  expect(api.get).not.toHaveBeenCalled();
  await click("Carte viventi");expect(api.get).not.toHaveBeenCalled();
  await click("GRIMORIO");expect(api.get).toHaveBeenCalledTimes(1);
  await click("Luce stellare");
  await click("MOSTRA CARTA ORIGINALE");expect(host.textContent).toContain("Luce stellare originale");
  expect(host.querySelector('select[aria-label="Durata in gioco"]')).toBeNull();
  expect(host.textContent).toContain("Concentrazione richiesta");
  expect(host.textContent).toContain("1 round");
  expect(host.textContent).not.toContain("Confermo che");
  await click("LANCIA INCANTESIMO");
  expect(updates).toHaveBeenCalledTimes(1);
  expect(updates.mock.calls[0][0].slot_incantesimi[0].usati).toBe(1);
  expect(host.textContent).toContain("Concentrazione:");
  expect(host.textContent).toContain("1 round rimanenti");
  await click("AVANZA DI UN ROUND");
  expect(host.textContent).toContain("Nessun effetto attivo.");
  expect(api.get).toHaveBeenCalledTimes(1);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("an active concentration disables the launch until explicitly ended without spending a slot",async()=>{
 const existing={id:"old",kind:"spell",name:"Benedizione",duration_label:"1 minuto",concentration:true,mode:"rounds",remaining_rounds:5,note:""};
 const attrs={incantesimi:["Luce stellare"],slot_incantesimi:[{livello:1,totale:2,usati:0}],pf_attuali:"12",effetti_attivi:[existing]};
 const card={type:"spell",id:"a",name:"Luce stellare",attributes:{livello:"1",tempo_lancio:"1 azione",durata:"1 round",concentrazione:"Sì"}};
 api.get.mockResolvedValue({data:[card]});
 const updates=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const click=async title=>{const btn=button(title);expect(btn).toBeTruthy();await act(async()=>btn.click());};
 try{
  await act(async()=>root.render(<Harness/>));
  await click("Carte viventi");await click("GRIMORIO");await click("Luce stellare");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  expect(host.textContent).toContain("Concentrazione già occupata da Benedizione");
  await click("LANCIA INCANTESIMO");expect(updates).not.toHaveBeenCalled();
  await click("TERMINA CONCENTRAZIONE");
  expect(updates.mock.calls[0][0]).toEqual({effetti_attivi:[]});
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);
  await click("LANCIA INCANTESIMO");
  expect(updates.mock.calls[1][0].slot_incantesimi[0].usati).toBe(1);
  expect(updates.mock.calls[1][0].turno_gioco.action).toBe(true);
 }finally{await act(async()=>root.unmount());host.remove();}
});


test("domain spells are playable from the verified catalogue without owning or forging a card",async()=>{
 const source={edition:"2014"};
 const card={type:"spell",id:"reference:fire",reference_ids:["fire"],referenceOnly:true,name:"Palla di Fuoco",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
 const catalog={edition:"2014",subclassSpells:[card],spellAccess:[{name:card.name,parent:"Chierico",subclass:"Dominio della Luce",classLevel:5,spellLevel:3,mode:"prepared",source}]};
 const attrs={classe:"Chierico",sottoclasse:"Dominio della Luce",livello:5,regolamento:"2014",pf_attuali:18,incantesimi:[],slot_incantesimi:[{livello:3,totale:2,usati:0}]};
 api.get.mockResolvedValue({data:[]});
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));
  expect(button("Palla di Fuoco")).toBeTruthy();
  await act(async()=>button("Palla di Fuoco").click());
  expect(host.textContent).toContain("Sempre preparato");
  expect(button("AGGIUNGI AL GRIMORIO")).toBeUndefined();
  expect(button("MOSTRA CARTA ORIGINALE")).toBeUndefined();
  await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0].slot_incantesimi[0].usati).toBe(1);
  expect(updates.mock.calls[0][0].incantesimi).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});
