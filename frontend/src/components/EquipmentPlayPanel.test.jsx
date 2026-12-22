import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import EquipmentPlayPanel from "./EquipmentPlayPanel";
import {api} from "@/lib/api";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn()},artworkUrl:path=>"/test-artwork/"+path}));
jest.mock("@/components/TradingCard",()=>({CardFront:({card})=><div>{card.name} originale</div>}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("opens collection once, equips, moves and stores the original card without changing inventory",async()=>{
 const attrs={equipaggiamento:["Spada lunga"],classe_armatura:"14"};
 const cards=[{id:"s",type:"weapon",name:"Spada lunga",artwork_path:"s.webp",attributes:{danno:"1d8"}},{id:"p",type:"item",name:"Pozione"},{id:"spell",type:"spell",name:"Scudo magico"}];
 api.get.mockResolvedValue({data:cards});
 const updates=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <EquipmentPlayPanel attributes={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));expect(btn).toBeTruthy();await act(async()=>btn.click());};
 const clickLabel=async label=>{const el=host.querySelector('[aria-label="'+label+'"]');expect(el).toBeTruthy();await act(async()=>el.click());};
 try{
  await act(async()=>root.render(<Harness/>));expect(api.get).not.toHaveBeenCalled();
  await click("Armeria del personaggio");expect(api.get).toHaveBeenCalledTimes(1);
  await clickLabel("Mano principale: spazio libero");
  await click("Spada lunga");await click("MOSTRA CARTA ORIGINALE");
  expect(host.textContent).toContain("Spada lunga originale");
  await click("EQUIPAGGIA CARTA");
  expect(updates.mock.calls[0][0]).toEqual({equipaggiamento_attivo:{main:{card_id:"s",name:"Spada lunga",type:"weapon"}}});
  expect(host.textContent).toContain("1 carta equipaggiata");
  await clickLabel("Mano secondaria: spazio libero");
  // Select the picker candidate, distinct from the already-equipped tile.
  const choice=[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Spada lunga")&&!b.hasAttribute("aria-label"));
  expect(choice).toBeTruthy();await act(async()=>choice.click());
  expect([...host.querySelectorAll("button")].find(b=>b.textContent.includes("EQUIPAGGIA CARTA")).disabled).toBe(true);
  const move=[...host.querySelectorAll("label")].find(l=>l.textContent.includes("Sposta la carta"));
  await act(async()=>move.querySelector("input").click());await click("EQUIPAGGIA CARTA");
  expect(updates.mock.calls[1][0].equipaggiamento_attivo).toEqual({off:{card_id:"s",name:"Spada lunga",type:"weapon"}});
  await click("RIPONI");expect(updates.mock.calls[2][0]).toEqual({equipaggiamento_attivo:{}});
  expect(host.querySelector('[aria-label="Mano principale: spazio libero"]')).toBeTruthy();
  expect(host.querySelector('[aria-label="Mano secondaria: spazio libero"]')).toBeTruthy();
  expect(api.get).toHaveBeenCalledTimes(1);
 }finally{await act(async()=>root.unmount());host.remove();}
});
test("new equipment enters the sheet only after the user confirms",async()=>{
 api.get.mockClear();api.get.mockResolvedValue({data:[{id:"p",type:"item",name:"Pozione",attributes:{rarita:"Comune"}}]});
 const updates=jest.fn();
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));expect(btn).toBeTruthy();await act(async()=>btn.click());};
 try{
  await act(async()=>root.render(<EquipmentPlayPanel attributes={{equipaggiamento:["Corda"]}} onChange={updates}/>));
  await click("Armeria del personaggio");
  await act(async()=>host.querySelector('[aria-label="Oggetto pronto I: spazio libero"]').click());
  const filter=[...host.querySelectorAll("label")].find(l=>l.textContent.includes("Solo carte"));
  await act(async()=>filter.querySelector("input").click());
  await click("Pozione");
  expect([...host.querySelectorAll("button")].find(b=>b.textContent.includes("EQUIPAGGIA CARTA")).disabled).toBe(true);
  expect(updates).not.toHaveBeenCalled();
  const confirm=[...host.querySelectorAll("label")].find(l=>l.textContent.includes("Aggiungi anche"));
  await act(async()=>confirm.querySelector("input").click());
  await click("EQUIPAGGIA CARTA");
  expect(updates.mock.calls[0][0]).toEqual({equipaggiamento:["Corda","Pozione"],equipaggiamento_attivo:{ready1:{card_id:"p",name:"Pozione",type:"item"}}});
 }finally{await act(async()=>root.unmount());host.remove();}
});
