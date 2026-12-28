import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {createCampaign,writeCampaigns,campaignKey} from "@/lib/campaigns";
import TomeOverview from "./TomeOverview";

global.IS_REACT_ACT_ENVIRONMENT=true;
describe("Tome dashboard",()=>{
  let container,root;
  const owner="dashboard-test";
  const cards=[{id:"hero",type:"character",name:"Nim",attributes:{classe:"Druido",livello:"5"},updated_at:"2026-12-01"},{id:"spell",type:"spell",name:"Luce",updated_at:"2026-12-02"}];
  beforeEach(()=>{container=document.createElement("div");document.body.appendChild(container);root=createRoot(container);writeCampaigns(owner,localStorage,[createCampaign("camp-id",{title:"Barovia",setting:"",summary:""},10)])});
  afterEach(async()=>{await act(async()=>root.unmount());container.remove();localStorage.removeItem(campaignKey(owner))});
  it("reads only local campaign and already-loaded cards, links to the exact destinations",async()=>{
    const navigate=jest.fn();
    await act(async()=>root.render(<TomeOverview cards={cards} ready owner={owner} navigate={navigate}/>));
    expect(container.textContent).toContain("Barovia");
    expect(container.textContent).toContain("Luce");
    await act(async()=>container.querySelector('[data-testid="resume-character"]').click());
    expect(navigate).toHaveBeenLastCalledWith("/carta/hero/scheda");
    await act(async()=>container.querySelector('[data-testid="resume-campaign"]').click());
    expect(navigate).toHaveBeenLastCalledWith("/campagne?id=camp-id");
  });
  it("does not display stale cached cards or another user's local campaign",async()=>{
    await act(async()=>root.render(<TomeOverview cards={cards} ready={false} owner="other-owner" navigate={()=>{}}/>));
    expect(container.textContent).not.toContain("Nim");
    expect(container.textContent).not.toContain("Barovia");
  });
});
