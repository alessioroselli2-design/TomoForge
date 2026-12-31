import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import DeathSavesPanel from "./DeathSavesPanel";
import {sandboxMultiCharacter} from "@/lib/classSandbox";
import {nextRound} from "@/lib/characterLivingCards";
global.IS_REACT_ACT_ENVIRONMENT=true;
test("on the interactive sheet a real natural one records two failures, next round permits natural20 recovery",async()=>{
 const attrs={...sandboxMultiCharacter([{classe:"Druido",livello:3},{classe:"Guerriero",livello:2}]),punti_ferita:30,pf_attuali:0};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <><DeathSavesPanel attrs={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/><button onClick={()=>set(old=>({...old,...nextRound(old)}))}>Turno successivo</button></>}
 const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent===title);expect(btn).toBeTruthy();expect(btn.disabled).toBe(false);await act(async()=>btn.click());};
 const roll=async v=>{const input=[...host.querySelectorAll("label")].find(l=>l.textContent==="d20").querySelector("input");await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,v);input.dispatchEvent(new Event("input",{bubbles:true}));});};
 try{await act(async()=>root.render(<Harness/>));await roll("1");await click("REGISTRA TIRO CONTRO MORTE");expect(host.textContent).toContain("Fallimenti: 2/3");expect(updates.mock.calls[0][0].tiri_salvezza_morte.failures).toBe(2);expect(host.textContent).toContain("prossimo turno");await click("Turno successivo");await roll("20");await click("REGISTRA TIRO CONTRO MORTE");expect(updates.mock.calls[1][0]).toMatchObject({pf_attuali:"1",tiri_salvezza_morte:null});expect(host.textContent).toContain("recuperi 1 PF");}finally{await act(async()=>root.unmount());host.remove();}
});

test("deferred Zealot death is distinguished from unconsciousness and actual death",async()=>{
 const {applyClassFeature}=require("@/lib/classFeatures"),{changeVitals}=require("@/lib/characterPlay"),{resolveDeathSave}=require("@/lib/deathSaves");
 const base={...sandboxMultiCharacter([{classe:"Barbaro",livello:14,sottoclasse:"Cammino dello Zelota"},{classe:"Guerriero",livello:2}]),punti_ferita:100,pf_attuali:5,pf_temporanei:0};
 const rage={...base,...applyClassFeature(base,"rage")};let a={...rage,...changeVitals(rage,"damage",5)};a={...a,...nextRound(a)};a={...a,...resolveDeathSave(a,{roll:1}).patch};a={...a,...changeVitals(a,"damage",1)};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 try{await act(async()=>root.render(<DeathSavesPanel attrs={a} onChange={jest.fn()}/>));expect(host.textContent).toContain("resti cosciente a 0 PF");expect(host.textContent).toContain("devi recuperare almeno 1 PF");expect(host.textContent).not.toContain("Personaggio morto");expect(host.textContent).not.toContain("REGISTRA STABILIZZAZIONE");}finally{await act(async()=>root.unmount());host.remove();}
});
