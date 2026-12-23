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
const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent===title);expect(btn).toBeTruthy();await act(async()=>btn.click());};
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
