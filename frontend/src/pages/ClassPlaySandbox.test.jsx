import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter} from "react-router-dom";
import {api} from "@/lib/api";
import ClassPlaySandbox from "./ClassPlaySandbox";
jest.mock("@/lib/api",()=>({api:{get:jest.fn(),post:jest.fn(),put:jest.fn(),delete:jest.fn()},artworkUrl:()=>null}));
jest.mock("@/components/Navbar",()=>()=>null);
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
global.IS_REACT_ACT_ENVIRONMENT=true;
const src={title:"Manuale del Giocatore",edition:"2014",page:76};
const catalog={edition:"2014",classes:[{name:"Ladro",source:src,progression:[{level:1,label:"Attacco Furtivo"}]}],subclasses:[],weapons:[{name:"Stocco",id:"stocco",category:"guerra_mischia",finesse:true,thrown:false,twoHanded:false,heavy:false,properties:"Accurata",source:src}],spells:[]};
test("local sandbox uses real session, switches profiles, resets and never writes card data",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);const root=createRoot(node);
 api.get.mockResolvedValue({data:catalog});
 const click=async selector=>act(async()=>node.querySelector(selector).click());
 try{
  await act(async()=>root.render(<MemoryRouter><ClassPlaySandbox/></MemoryRouter>));
  expect(node.textContent).toContain("Ladro dimostrativo");
  expect(node.querySelector('[data-testid="play-save"]')).toBeNull();
  expect(node.querySelector('[data-testid="receive-reward-character"]')).toBeNull();
  const select=node.querySelector("select");
  expect(select.options.length).toBe(13);
  const oldHP=node.querySelector('[data-testid="play-hp"]').textContent;
  await click('[data-testid="play-damage"]');
  expect(node.querySelector('[data-testid="play-hp"]').textContent).not.toBe(oldHP);
  await act(async()=>[...node.querySelectorAll("button")].find(b=>b.textContent.includes("RIPRISTINA LA PROVA")).click());
  expect(node.querySelector('[data-testid="play-hp"]').textContent).toBe(oldHP);
  await act(async()=>{select.value="Paladino";select.dispatchEvent(new Event("change",{bubbles:true}));});
  expect(node.textContent).toContain("Paladino dimostrativo");
  expect(api.get.mock.calls.every(([url])=>url==="/library/class-play-catalog")).toBe(true);
  expect(api.post).not.toHaveBeenCalled();expect(api.put).not.toHaveBeenCalled();expect(api.delete).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());node.remove();}
});
