import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import TotemBarbarianPanel from "./TotemBarbarianPanel";
import {applyClassFeature,sustainRage} from "@/lib/classFeatures";
import {nextRound} from "@/lib/characterLivingCards";
import {toast} from "sonner";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const a={classe:"Barbaro",sottoclasse:"Cammino del Combattente Totemico",livello:14,regolamento:"2014",for:18,des:13,cos:14,int:10,sag:14,car:10,punti_ferita:100,pf_attuali:80};
test("class panel allows different animals and shows rituals, tiger skills and flight",async()=>{
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();
 function Fixture(){const [attrs,setAttrs]=useState(a);return <><TotemBarbarianPanel attrs={attrs} onChange={p=>{updates(p);setAttrs(old=>({...old,...p}));}}/><button onClick={()=>setAttrs(old=>{const b={...old,...applyClassFeature(old,"rage")},c={...b,...sustainRage(b)};return {...c,...nextRound(c)};})}>Ira</button></>;}
 const label=(title,tag="input")=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(el,String(value));el.dispatchEvent(new Event("change",{bubbles:true}));});};
 const click=async(el)=>{expect(el).toBeTruthy();await act(async()=>el.click());};
 const btn=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 try{
  await act(async()=>root.render(<Fixture/>));expect(host.textContent).toContain("Comunione con la Natura");
  await set(label("Spirito Totemico","select"),"eagle");await click(btn("Scegli Spirito Totemico"));
  await set(label("Aspetto della Bestia","select"),"tiger");await click(label("Atletica"));await click(label("Furtività"));await click(btn("Scegli Aspetto della Bestia"));
  await set(label("Sintonia Totemica","select"),"eagle");await click(btn("Scegli Sintonia Totemica"));await click(btn("Ira"));
  expect(updates.mock.calls[2][0].totem_barbaro_gioco).toMatchObject({spirit:"eagle",aspect:"tiger",attunement:"eagle",skills:["Atletica","Furtività"]});
  expect(host.textContent).toContain("Volo attivo");await click(btn("Scatto Totemico · azione bonus"));expect(btn("Scatto Totemico · azione bonus").disabled).toBe(true);
  expect(toast.error).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());host.remove();}
});
