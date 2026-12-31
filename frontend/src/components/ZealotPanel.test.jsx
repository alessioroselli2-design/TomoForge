import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import {ZealousPresencePanel,DivineFuryChoicePanel} from "./ZealotPanel";
import {sandboxMultiCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
test("chooses permanent Divine Fury and records Zealous Presence on a real named other creature only",async()=>{
 const attrs=sandboxMultiCharacter([{classe:"Barbaro",livello:10,sottoclasse:"Cammino Dello Zelota"},{classe:"Ladro",livello:2}]);const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);const change=patch=>{updates(patch);set(old=>({...old,...patch}));};return <><DivineFuryChoicePanel attrs={a} onChange={change}/><ZealousPresencePanel attrs={a} onChange={change}/></>}
 const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent===title);expect(btn).toBeTruthy();expect(btn.disabled).toBe(false);await act(async()=>btn.click());};
 const set=async(el,value)=>{expect(el).toBeTruthy();const setter=Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set;await act(async()=>{setter.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{await act(async()=>root.render(<Harness/>));await set(host.querySelector('[data-testid="divine-fury-choice"]'),"necrotico");await click("REGISTRA SCELTA");expect(updates.mock.calls[0][0]).toEqual({furia_divina_tipo:"necrotico"});expect(host.querySelector('[data-testid="divine-fury-choice"]')).toBeNull();await click("USA PRESENZA ZELANTE");
 await set(host.querySelector('input[maxlength="100"]'),"Lea");await set(host.querySelector('input[max="18"]'),"15");await click("REGISTRA PRESENZA ZELANTE");expect(updates.mock.calls[1][0]).toMatchObject({turno_gioco:{bonus:true,zealousPresence:[{name:"Lea",distance:15,hears:true}]},risorse_gioco:[{id:"tf:zealous-presence",usati:1,totale:1}]});expect(host.textContent).toContain("Attiva su: Lea");
 }finally{await act(async()=>root.unmount());host.remove();}
});
