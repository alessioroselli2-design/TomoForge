import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import MoonHealingPanel from "./MoonHealingPanel";
import {sandboxMultiCharacter} from "@/lib/classSandbox";
import {gameClassContexts,applyClassFeature} from "@/lib/classFeatures";
import {changeVitals,gameVitals} from "@/lib/characterPlay";
import {nextRound} from "@/lib/characterLivingCards";
import {catalog,source} from "@/lib/wildShapeFixtures";
import {api} from "@/lib/api";
jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
global.IS_REACT_ACT_ENVIRONMENT=true;
test("Moon shape UI rolls actual healing dice and spends slot and bonus while preserving base HP",async()=>{
 const rules={...catalog.rules,moon:{...catalog.rules.moon,healing:{source,action:"bonus",sides:8,dicePerSlot:1}}};
 let a={...sandboxMultiCharacter([{classe:"Druido",livello:6,sottoclasse:"Circolo della Luna"},{classe:"Warlock",livello:3}]),punti_ferita:50,pf_attuali:35};
 const merge=(a,p)=>({...a,...p});a=merge(a,applyClassFeature(a,"wild-shape",{catalog:{...catalog,rules},recordId:"Orso bruno"}));a=merge(a,changeVitals(a,"damage",9));a=merge(a,nextRound(a));
 const patch=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [attrs,set]=useState(a);return <MoonHealingPanel attrs={attrs} context={gameClassContexts(attrs)[0]} refs={[]} apply={fn=>{const p=fn(attrs);patch(p);set({...attrs,...p});return true;}}/>}
 const set=async(el,v)=>{await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));const slots=host.querySelector("select");
  const pact=[...slots.options].find(o=>o.textContent.includes("Patto"));
  await set(slots,pact.value);const rolls=host.querySelectorAll('input[type="number"]');expect(rolls).toHaveLength(2);
  await set(rolls[0],"7");await set(rolls[1],"6");expect(host.textContent).toContain("Recupero: 9 PF della forma");
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="CURA LA FORMA").click());
  const p=patch.mock.calls[0][0];expect(gameVitals(merge(a,p))).toMatchObject({current:34,base:{current:35}});expect(p.turno_gioco.bonus).toBe(true);expect(p.slot_incantesimi[Number(pact.value)].usati).toBe(1);expect(api.get).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());host.remove();}
});
