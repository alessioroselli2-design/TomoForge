import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import OpenHandPanel from "./OpenHandPanel";
import {recordClassAttack} from "@/lib/combatActions";
import {applyClassFeature,classContext} from "@/lib/classFeatures";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("actual Open Hand panel applies real Flurry technique and displays no-reaction target",async()=>{
 const attrs={classe:"Monaco",sottoclasse:"Via della Mano Aperta",livello:3,regolamento:"2014",des:16,for:12,sag:16,pf_attuali:24,punti_ferita:24,velocita:"9 m"},source={edition:"2014"};
 const catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:1,label:"Arti Marziali"}]}],weapons:[]},hit={weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
 const b={...attrs,...recordClassAttack(attrs,classContext(attrs),catalog,hit)},c={...b,...applyClassFeature(b,"ki",{choice:"Raffica di Colpi",catalog})},initial={...c,...recordClassAttack(c,classContext(c),catalog,{...hit,channel:"bonus",bonusFeature:"flurry"})};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(initial);const change=p=>{updates(p);set(old=>({...old,...p}));};return <OpenHandPanel attrs={a} onChange={change}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 const field=(t,tag="input")=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(t)&&b.querySelector(tag))?.querySelector(tag);
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>{change(field("Colpo riuscito","select"),"1");change(field("Creatura colpita"),"A");change(field("Tecnica","select"),"no-reaction");});
  expect(button("APPLICA TECNICA").disabled).toBe(false);await act(async()=>button("APPLICA TECNICA").click());
  expect(updates.mock.calls[0][0].mano_aperta_gioco.noReactions[0].target).toBe("A");expect(host.textContent).toContain("A non può effettuare reazioni");
 }finally{await act(async()=>root.unmount());host.remove();}
});
