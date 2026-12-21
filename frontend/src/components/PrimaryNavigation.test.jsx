import React, {act} from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter} from "react-router-dom";
import PrimaryNavigation,{isNavigationHub} from "./PrimaryNavigation";

global.IS_REACT_ACT_ENVIRONMENT=true;
describe("Primary navigation",()=>{
  let container,root;
  beforeEach(()=>{container=document.createElement("div");document.body.appendChild(container);root=createRoot(container)});
  afterEach(async()=>{await act(async()=>root.unmount());container.remove()});
  it("links all five mobile destinations and marks the active hub",async()=>{
    await act(async()=>root.render(<MemoryRouter initialEntries={["/campagne?id=1"]}><PrimaryNavigation mobile/></MemoryRouter>));
    const links=[...container.querySelectorAll("a")];
    expect(links.map(a=>a.getAttribute("href"))).toEqual(["/collezione","/personaggi","/crea","/campagne","/dungeon-master"]);
    expect(container.querySelector('[aria-current="page"]').getAttribute("href")).toBe("/campagne");
  });
  it("keeps persistent navigation out of editor and gameplay sheet",()=>{
    expect(isNavigationHub("/collezione")).toBe(true);
    expect(isNavigationHub("/personaggi")).toBe(true);
    expect(isNavigationHub("/crea")).toBe(false);
    expect(isNavigationHub("/carta/1/modifica")).toBe(false);
    expect(isNavigationHub("/carta/1/scheda")).toBe(false);
  });
});
