import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter} from "react-router-dom";
import Rewards from "./Rewards";
import {api} from "@/lib/api";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn(),post:jest.fn()},artworkUrl:path=>"/art/"+path}));
jest.mock("@/context/AuthContext",()=>({useAuth:()=>({user:{user_id:"test"},loading:false})}));
jest.mock("@/components/Navbar",()=>()=>null);
jest.mock("@/components/TradingCard",()=>({CardFront:({card})=><div>{card.name} originale</div>}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const code="abc."+"f".repeat(64);
const card={id:"card",type:"weapon",name:"Spada",attributes:{danno:"1d8"}};
const potion={id:"potion",type:"item",name:"Pozione"};
let host,root;
beforeEach(()=>{jest.clearAllMocks();host=document.createElement("div");document.body.appendChild(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();});
const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent.trim()===title);expect(btn).toBeTruthy();await act(async()=>btn.click());};
test("creates one link for selected equipment, with no automatic generation",async()=>{
 api.get.mockResolvedValue({data:[card,potion,{id:"char",type:"character",name:"PG"}]});
 api.post.mockResolvedValue({data:{token:code,expires_at:123456}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=send"]}><Rewards/></MemoryRouter>));
 await click("COLLEZIONE");await act(async()=>{await new Promise(r=>setTimeout(r,20));});
 expect(api.post).not.toHaveBeenCalled();expect(host.textContent).not.toContain("PG");
 for(const name of ["Spada","Pozione"]){const choice=[...host.querySelectorAll("button")].find(b=>b.textContent.includes(name));await act(async()=>choice.click());}
 await click("CREA LINK DEL BOTTINO");
 expect(api.post).toHaveBeenCalledWith("/rewards/create",{items:[{kind:"card",id:"card"},{kind:"card",id:"potion"}]},{timeout:20000});
 expect(host.querySelector('textarea[aria-label="Collegamento della ricompensa"]').value).toContain("/ricompense#"+code);
});
test("opening a link previews automatically, then claims bundle only on confirmation",async()=>{
 api.post.mockResolvedValue({data:{cards:[card,potion],already_received:false}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense#"+code]}><Rewards/></MemoryRouter>));
 expect(api.get).not.toHaveBeenCalled();
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/preview"]);
 expect(host.querySelector("textarea")).toBeNull();
 await click("RITIRA BOTTINO");
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/preview","/rewards/claim"]);
 expect(host.textContent).toContain("Il bottino è stato aggiunto alla tua collezione.");
});
test("opens mystery delivery without revealing secret, claims only on confirmation",async()=>{
 const hidden={id:"mystery",type:"item",name:"Anello sconosciuto",attributes:{_tomeforge_mystery:{state:"sealed"}}};
 api.post.mockResolvedValue({data:{cards:[hidden],already_received:false}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=mystery#"+code]}><Rewards/></MemoryRouter>));
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/mystery/preview"]);
 expect(host.textContent).toContain("Anello sconosciuto");
 await click("RITIRA CARTA MISTERIOSA");
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/mystery/preview","/rewards/mystery/claim"]);
});
test("reveals the existing card only after confirmation",async()=>{
 const revealed={id:"mystery",type:"item",name:"Anello delle Stelle"};
 api.post.mockResolvedValue({data:{cards:[revealed],already_received:false}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=reveal#"+code]}><Rewards/></MemoryRouter>));
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/mystery/reveal-preview"]);
 await click("RIVELA LA CARTA");
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/mystery/reveal-preview","/rewards/mystery/reveal"]);
 expect(host.textContent).toContain("La carta originale è stata rivelata");
});
test("Master creates a mystery and stores only his own release link",async()=>{
 localStorage.clear();
 api.get.mockResolvedValue({data:[card]});
 const release="release."+"a".repeat(64);
 api.post.mockResolvedValue({data:{token:code,reveal_token:release,expires_at:Date.now()/1000+3600,reveal_expires_at:Date.now()/1000+86400}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=send"]}><Rewards/></MemoryRouter>));
 await click("MISTERIOSO");await click("COLLEZIONE");
 await act(async()=>{await new Promise(r=>setTimeout(r,20));});
 const choice=[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Spada"));
 await act(async()=>choice.click());
 await click("CREA CARTA MISTERIOSA");
 expect(api.post).toHaveBeenCalledWith("/rewards/mystery/create",{item:{kind:"card",id:"card"},title:"Oggetto misterioso",hint:""},{timeout:20000});
 expect(host.querySelector('textarea[aria-label="Collegamento della ricompensa"]').value).toContain("?mode=mystery#"+code);
 expect(host.querySelector('textarea[aria-label="Link privato di rivelazione"]').value).toContain("?mode=reveal#"+release);
});
test("iOS share contains only a URL and opens the delivery and release directly",async()=>{
 localStorage.clear();
 api.get.mockResolvedValue({data:[card]});
 const release="release."+"a".repeat(64);
 api.post.mockResolvedValue({data:{token:code,reveal_token:release,expires_at:Date.now()/1000+3600,reveal_expires_at:Date.now()/1000+86400}});
 const oldShare=navigator.share;
 Object.defineProperty(navigator,"share",{value:jest.fn().mockResolvedValue(undefined),configurable:true});
 try {
  await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=send"]}><Rewards/></MemoryRouter>));
  await click("MISTERIOSO");await click("COLLEZIONE");
  await act(async()=>{await new Promise(r=>setTimeout(r,20));});
  const choice=[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Spada"));
  await act(async()=>choice.click());
  await click("CREA CARTA MISTERIOSA");
  const delivery=window.location.origin+"/ricompense?mode=mystery#"+code;
  const revelation=window.location.origin+"/ricompense?mode=reveal#"+release;
  await click("CONDIVIDI LINK");
  expect(navigator.share).toHaveBeenLastCalledWith({url:delivery});
  await click("CONDIVIDI RIVELAZIONE");
  expect(navigator.share).toHaveBeenLastCalledWith({url:revelation});
  expect([...host.querySelectorAll("a")].find(a=>a.textContent==="APRI RIVELAZIONE").href).toBe(revelation);
  expect([...host.querySelectorAll("a")].find(a=>a.textContent==="APRI COLLEGAMENTO").href).toBe(delivery);
 } finally {
  Object.defineProperty(navigator,"share",{value:oldShare,configurable:true});
 }
});
