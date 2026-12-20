import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter} from "react-router-dom";
import Campaigns from "./Campaigns";
import {api} from "@/lib/api";
import {readCampaigns,campaignKey,createCampaign,writeCampaigns} from "@/lib/campaigns";

jest.mock("@/lib/api",()=>({api:{get:jest.fn()},artworkUrl:path=>"/test/"+path}));
jest.mock("@/context/AuthContext",()=>({useAuth:()=>({user:{user_id:"test-owner"}})}));
jest.mock("@/components/Navbar",()=>()=> <nav/>);

describe("Campaign workspace",()=>{
 let host,root,previousAct;
 const render=async(path="/campagne")=>act(async()=>root.render(<MemoryRouter initialEntries={[path]}><Campaigns/></MemoryRouter>));
 const byTest=id=>host.querySelector('[data-testid="'+id+'"]');
 const click=async(element)=>act(async()=>element.click());
 const button=(label)=>[...host.querySelectorAll("button")].find(el=>el.textContent.trim()===label);
 const fill=async(element,value)=>act(async()=>{
  const proto=element.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:element.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto,"value").set.call(element,value);
  element.dispatchEvent(new Event(element.tagName==="SELECT"?"change":"input",{bubbles:true}));
 });
 const submit=async(form)=>act(async()=>form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
 beforeEach(()=>{
  previousAct=global.IS_REACT_ACT_ENVIRONMENT;global.IS_REACT_ACT_ENVIRONMENT=true;
  localStorage.clear();jest.clearAllMocks();
  host=document.createElement("div");document.body.appendChild(host);root=createRoot(host);
 });
 afterEach(async()=>{
  await act(async()=>root.unmount());host.remove();global.IS_REACT_ACT_ENVIRONMENT=previousAct;localStorage.clear();
 });
 test("create a campaign, save and edit entries, complete a quest, and reopen without losing progress",async()=>{
  await render();
  await click(byTest("new-campaign"));
  let form=byTest("campaign-form");
  await fill(form.querySelector("input"),"Viaggio a Barovia");
  await fill(form.querySelectorAll("input")[1],"Barovia");
  await submit(form);
  expect(host.querySelector("h1").textContent).toBe("Viaggio a Barovia");
  expect(api.get).not.toHaveBeenCalled();
  await click(byTest("campaign-tab-sessions"));
  await click(byTest("campaign-add-entry"));
  form=byTest("campaign-entry-form");
  await fill(form.querySelector("input"),"Prima sessione");
  await fill(form.querySelector("input[type=date]"),"2026-12-20");
  await fill(form.querySelector("textarea"),"Visita al villaggio.");
  await submit(form);
  expect(host.textContent).toContain("Prima sessione");
  await click(host.querySelector('[aria-label="Modifica Prima sessione"]'));
  form=byTest("campaign-entry-form");
  await fill(form.querySelector("textarea"),"Visita e incontro.");
  await submit(form);
  await click(byTest("campaign-tab-quests"));
  await click(byTest("campaign-add-entry"));
  form=byTest("campaign-entry-form");
  await fill(form.querySelector("input"),"Trova il sentiero");
  await submit(form);
  await click(button("COMPLETA"));
  expect(readCampaigns("test-owner",localStorage)[0].entries.quests[0].status).toBe("completed");
  await click(button("TUTTE LE CAMPAGNE"));
  expect(host.querySelector("h1").textContent).toBe("Le tue campagne");
  await click(byTest("open-campaign"));
  expect(host.textContent).toContain("Visita e incontro.");
  expect(host.textContent).toContain("Non ci sono missioni in corso.");
  expect(readCampaigns("test-owner",localStorage)[0].entries.sessions[0].date).toBe("2026-12-20");
 });
 test("links real collection cards without writes, opens character sheet and removes only the reference",async()=>{
  const c=createCampaign("campaign-a",{title:"Campagna",setting:"",summary:""});
  writeCampaigns("test-owner",localStorage,[c]);
  api.get.mockResolvedValue({data:[{id:"char",name:"Druido",type:"character",artwork_path:"portrait.jpg"},{id:"spell",name:"Cura ferite",type:"spell"}]});
  await render("/campagne?id=campaign-a");
  await click(byTest("campaign-tab-party"));
  await click(button("COLLEGA / APRI SCHEDE"));
  expect(host.querySelector('select[aria-label="Categoria delle carte"]').value).toBe("character");
  expect(host.querySelector('[aria-label="Collega Cura ferite"]')).toBeNull();
  await click(host.querySelector('[aria-label="Collega Druido"]'));
  expect(readCampaigns("test-owner",localStorage)[0].cards).toEqual([{id:"char",name:"Druido",type:"character"}]);
  expect(host.querySelector('a[href="/carta/char/scheda"]')).not.toBeNull();
  await click(host.querySelector('[aria-label="Scollega Druido"]'));
  expect(readCampaigns("test-owner",localStorage)[0].cards).toEqual([]);
  expect(api.get).toHaveBeenCalledWith("/cards",expect.objectContaining({timeout:15000}));
 });
 test("a corrupt journal is displayed as an error without initialization or overwriting",async()=>{
  localStorage.setItem(campaignKey("test-owner"),"{bad");
  await render();
  expect(host.querySelector('[role="alert"]').textContent).toContain("Nessun dato verrà sovrascritto");
  expect(byTest("new-campaign")).toBeNull();
  expect(localStorage.getItem(campaignKey("test-owner"))).toBe("{bad");
 });
 test("an unavailable collection preserves linked card labels and offers retry",async()=>{
  let c=createCampaign("campaign-a",{title:"Campagna",setting:"",summary:""});
  c={...c,cards:[{id:"char",name:"Druido",type:"character"}]};
  writeCampaigns("test-owner",localStorage,[c]);
  api.get.mockRejectedValue(new Error("network"));
  await render("/campagne?id=campaign-a");
  await click(byTest("campaign-tab-cards"));
  expect(host.textContent).toContain("Druido");
  expect(host.textContent).toContain("I collegamenti salvati restano intatti");
  expect(readCampaigns("test-owner",localStorage)[0].cards).toEqual(c.cards);
 });
});
