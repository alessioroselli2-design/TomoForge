import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter} from "react-router-dom";
import {api} from "@/lib/api";
import Characters from "./Characters";

global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
jest.mock("@/context/AuthContext",()=>({useAuth:()=>({user:{user_id:"test-owner"}})}));
jest.mock("@/components/Navbar",()=>()=> <nav/>);

const card={id:"hero",type:"character",name:"Nim",attributes:{classe:"Druido",sottoclasse:"Circolo delle Stelle",livello:"6",classe_armatura:"13",pf_attuali:"0",punti_ferita:"40"}};
describe("Characters hub",()=>{
  let container,root;
  beforeEach(()=>{jest.clearAllMocks();container=document.createElement("div");document.body.appendChild(container);root=createRoot(container)});
  afterEach(async()=>{await act(async()=>root.unmount());container.remove()});
  const render=async()=>act(async()=>{root.render(<MemoryRouter><Characters/></MemoryRouter>);await Promise.resolve()});
  it("loads characters only, preserves zero current HP and directly opens their sheet",async()=>{
    api.get.mockResolvedValue({data:[card,{id:"spell",type:"spell",name:"ignored"}]});
    await render();
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith("/cards",expect.objectContaining({params:{type:"character"},timeout:15000}));
    expect(container.textContent).toContain("0 / 40");
    expect(container.textContent).not.toContain("ignored");
    expect(container.querySelector('[data-testid="character-sheet-hero"]').getAttribute("href")).toBe("/carta/hero/scheda");
  });
  it("renders a recoverable failure and can retry without changing data",async()=>{
    api.get.mockRejectedValueOnce(Error("offline"));
    await render();
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    api.get.mockResolvedValueOnce({data:[card]});
    await act(async()=>{container.querySelector('[role="alert"] button').click();});
    expect(container.querySelector('[data-testid="character-entry-hero"]')).not.toBeNull();
    expect(api.get).toHaveBeenCalledTimes(2);
  });
  it("keeps an explicit empty state with a character creation link",async()=>{
    api.get.mockResolvedValue({data:[]});
    await render();
    expect(container.textContent).toContain("Il tuo gruppo è ancora vuoto");
    expect(container.querySelector('a[href="/crea?type=character"]')).not.toBeNull();
  });
});
