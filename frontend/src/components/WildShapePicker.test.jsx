import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {api} from "@/lib/api";
import WildShapePicker from "./WildShapePicker";
import {classContext} from "@/lib/classFeatures";
import {catalog} from "@/lib/wildShapeFixtures";

jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
global.IS_REACT_ACT_ENVIRONMENT=true;
test("loads verified choices only, no eligibility checkbox, displays imported stats",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);
 const root=createRoot(node),activate=jest.fn(),attrs={classe:"Druido",livello:6,sottoclasse:"Circolo delle Stelle",int:12,sag:18,car:12};
 api.get.mockResolvedValue({data:catalog});
 try{
  await act(async()=>root.render(<WildShapePicker context={classContext(attrs)} attrs={attrs} onActivate={activate} onCancel={()=>{}}/>));
  expect(api.get).toHaveBeenCalledWith("/library/wild-shape-options",expect.objectContaining({params:{edition:"2014"}}));
  const select=node.querySelector("select");
  expect(Array.from(select.options).map(x=>x.value)).toEqual(["","Lupo","Coccodrillo"]);
  expect(node.querySelector("input[type=checkbox]")).toBeNull();
  const button=node.querySelector('[data-testid="class-use-wild-shape"]');
  expect(button.disabled).toBe(true);
  await act(async()=>{select.value="Lupo";select.dispatchEvent(new Event("change",{bubbles:true}));});
  expect(node.textContent).toContain("11/11");expect(node.textContent).toContain("Velocità: 12 m");expect(button.disabled).toBe(false);
  await act(async()=>button.click());expect(activate).toHaveBeenCalledWith("Lupo",catalog);
 }finally{await act(async()=>root.unmount());node.remove();}
});
test("failed source request never permits manual approval or spending",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);const root=createRoot(node);
 api.get.mockRejectedValue(new Error("offline"));
 try {
  await act(async()=>root.render(<WildShapePicker context={{id:"druid",level:6,edition:"2014",sub:""}} attrs={{}} onActivate={()=>{}} onCancel={()=>{}}/>));
  expect(node.textContent).toContain("Biblioteca non raggiungibile");expect(node.querySelector('[data-testid="class-use-wild-shape"]')).toBeNull();
 }finally{await act(async()=>root.unmount());node.remove();}
});
