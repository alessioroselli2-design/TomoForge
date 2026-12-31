import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import CelestialPatronPanel from "./CelestialPatronPanel";
import {changeVitals} from "@/lib/characterPlay";
import {nextRound} from "@/lib/characterLivingCards";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("Celestial panel offers actual death-save replacement and restores half HP without an action",async()=>{
 const attrs={classe:"Warlock",sottoclasse:"Il Celestiale",livello:14,regolamento:"2014",car:16,pf_attuali:18,punti_ferita:40};
 const zero={...attrs,...changeVitals(attrs,"damage",18)},a={...zero,...nextRound(zero)};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [s,set]=useState(a);return <CelestialPatronPanel attrs={s} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=t=>[...host.querySelectorAll("button")].find(b=>b.textContent===t);
 try{
  await act(async()=>root.render(<Harness/>));
  expect(host.textContent).toContain("recuperi 20 PF");
  await act(async()=>button("USA VENDETTA INCANDESCENTE").click());
  expect(updates.mock.calls[0][0].pf_attuali).toBe("20");
  expect(updates.mock.calls[0][0].tiri_salvezza_morte).toBeNull();
  expect(updates.mock.calls[0][0].turno_gioco).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});
