import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import FeatUtilityPanel from "./FeatUtilityPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual healer panel registers kit and applies real d6 to the character's HP",async()=>{
 const attrs={classe:"Guerriero",livello:6,regolamento:"2014",int:15,pf_attuali:18,punti_ferita:40,talenti:["Guaritore"]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <FeatUtilityPanel attrs={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const input=async(el,v)=>await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));const nums=host.querySelectorAll('input[type="number"]');
  await input(nums[0],"10");await act(async()=>button("REGISTRA BORSE").click());
  await input(nums[1],"5");await act(async()=>button("USA BORSA").click());
  expect(updates.mock.calls[1][0].pf_attuali).toBe("33");expect(host.textContent).toContain("9 utilizzi rimasti");
 }finally{await act(async()=>root.unmount());host.remove();}
});
