import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import WildWebPanel from "./WildWebPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
import {catalog} from "@/lib/wildShapeFixtures";
import {applyClassFeature} from "@/lib/classFeatures";
import {nextRound} from "@/lib/characterLivingCards";
import {api} from "@/lib/api";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("real web UI consumes recharge, restores via physical d6 and tracks a separate destructible web",async()=>{
 const web={id:"web",kind:"web",name:"Ragnatela",attackBonus:5,range:9,longRange:18,rechargeMin:5,escapeDC:12,objectAc:10,objectHp:5,immunity:["contundente","veleno","psichico"],vulnerability:["fuoco"]};
 const spider={...catalog.records[3],id:"spider",name:"Ragno Gigante",specialProfiles:[web]};
 let a=sandboxCharacter("Druido",6,"Circolo della Luna");a={...a,...applyClassFeature(a,"wild-shape",{catalog:{...catalog,records:[spider]},recordId:spider.id})};a={...a,...nextRound(a)};
 const changes=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [attrs,setAttrs]=useState(a);return <><WildWebPanel attrs={attrs} onChange={patch=>{changes(patch);setAttrs(old=>({...old,...patch}));}}/><button onClick={()=>setAttrs(old=>({...old,...nextRound(old)}))}>NEXT</button></>}
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const label=(prefix,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(prefix))?.querySelector(tag),button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<Harness/>));
  await set(label("Creatura bersaglio","input"),"Goblin");
  await set(label("Distanza effettiva","input"),"8");
  await set(label("Primo d20","input"),"12");
  await set(label("CA effettiva","input"),"15");
  expect(host.querySelector('[data-testid="web-attack-preview"]').textContent).toContain("Bersaglio trattenuto");
  await act(async()=>button("REGISTRA LANCIO RAGNATELA").click());
  expect(changes.mock.calls[0][0].ragnatele_forma[0]).toMatchObject({target:"Goblin",hp:5});
  expect(host.textContent).toContain("Goblin · Ragnatela attiva · 5/5 PF");
  await set(label("d6 effettivo","input"),"6");expect(button("REGISTRA RICARICA").disabled).toBe(true);
  await act(async()=>button("NEXT").click());
  expect(button("REGISTRA RICARICA").disabled).toBe(false);await act(async()=>button("REGISTRA RICARICA").click());
  expect(host.textContent).toContain("Ragnatela · pronta");
  await act(async()=>button("DANNI ALLA RETE").click());
  await set(label("Danno prima","input"),"3");await set(label("Tipo di danno","select"),"Fuoco");expect(host.textContent).toContain("Rete distrutta");
  await act(async()=>button("REGISTRA DANNI ALLA RETE").click());
  expect(changes.mock.calls[2][0]).toEqual({ragnatele_forma:[]});expect(api.get).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());host.remove();}
});
