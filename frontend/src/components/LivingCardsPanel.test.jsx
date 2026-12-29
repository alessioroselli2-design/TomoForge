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
 const card={type:"spell",id:"a",name:"Luce stellare",attributes:{livello:"1",durata:"1 round",concentrazione:"Sì"}};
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

