import React,{act} from "react";
import {createRoot} from "react-dom/client";
import RedemptionPaladinPanel from "./RedemptionPaladinPanel";
import {classState} from "@/lib/classFeatures";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
test("End turn automatically applies Protective Spirit healing and advances exactly once",async()=>{
 const a={classe:"Paladino",sottoclasse:"Giuramento di Redenzione",livello:15,regolamento:"2014",for:18,des:12,cos:14,int:12,sag:12,car:18,punti_ferita:100,pf_attuali:40};
 const attrs={...a,privilegi_classe_gioco:{...classState(a),items:{"battle-combat":["active"]}}};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 try{await act(async()=>root.render(<RedemptionPaladinPanel attrs={attrs} refs={[]} onChange={change}/>));
  const input=[...host.querySelectorAll("label")].find(r=>r.textContent.startsWith("Risultato effettivo d6")).querySelector("input");
  await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,"4");input.dispatchEvent(new Event("input",{bubbles:true}));});
  const end=[...host.querySelectorAll("button")].find(b=>b.textContent.includes("TERMINA TURNO"));
  expect(end.disabled).toBe(false);await act(async()=>end.click());
  expect(change).toHaveBeenCalledTimes(1);expect(change.mock.calls[0][0]).toMatchObject({pf_attuali:"51",turno_gioco:{round:2},redenzione_gioco:{spiritRound:1}});
 }finally{await act(async()=>root.unmount());host.remove();}
});
