import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import DurableSummonsPanel,{DurableSummonInputs} from "./DurableSummonsPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
import {activateSpell} from "@/lib/characterLivingCards";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("summon damage independently depletes temporary HP and then base HP in the real character panel",async()=>{
 const card={type:"spell",id:"f",name:"Trova Famiglio",attributes:{livello:1,scuola:"Evocazione",tempo_lancio:"1 ora",durata:"Istantanea",concentrazione:"No",classi:"Mago"}};
 const catalog={edition:"2014",baseSpells:[card]},base={...sandboxCharacter("Mago",14,"Scuola di Evocazione"),incantesimi:[card.name]};
 const attrs={...base,...activateSpell(base,card,{catalog,id:"f",completedLongCast:true,durableSummons:{mode:"new",rows:[{name:"Gufo",hp:10}]}})};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <DurableSummonsPanel attrs={a} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const click=async title=>{const b=button(title);expect(b).toBeTruthy();await act(async()=>b.click());};
 const change=async(el,value)=>await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("PF temporanei: 30");await click("GESTISCI Gufo");
  await change(host.querySelector('input[type="number"]'),"34");await click("REGISTRA DANNO");
  expect(updates.mock.calls[0][0].evocazioni_perduranti_gioco.rows[0]).toMatchObject({temp:0,hp:6,lastDamage:{absorbed:30,remainder:4}});
  expect(host.textContent).toContain("30 assorbiti, 4 rimanenti");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Mighty summoner input shows chosen verified species and automatic bonus from the manual HD",async()=>{
 const plan={mighty:true,durable:false,key:"animals",groups:[{count:1,maxCR:2}],type:"bestia",records:[{id:"wolf",name:"Lupo",kind:"beast",cr:.25,baseHP:11,hitDice:2}]};
 const {id}=plan.records[0];const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();
 function Harness(){const [value,setValue]=React.useState({mode:"new",group:"0",rows:[{name:"Lupo A",creatureId:id,hp:"",cr:""}]});return <DurableSummonInputs plan={plan} value={value} onChange={v=>{updates(v);setValue(v);}}/>}
 try{await act(async()=>root.render(<Harness/>));expect(host.textContent).toContain("Bonus del Pastore: +4 PF.");expect(host.textContent).toContain("Lupo · GS 1/4 · 11 PF · 2 DV");}finally{await act(async()=>root.unmount());host.remove();}
});
