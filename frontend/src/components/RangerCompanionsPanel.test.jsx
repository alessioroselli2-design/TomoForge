import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import RangerCompanionsPanel from "./RangerCompanionsPanel";
import {nextRound} from "@/lib/characterLivingCards";
import {toast} from "sonner";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const source={edition:"2014"},base={classe:"Ranger",livello:15,regolamento:"2014",for:13,des:16,cos:14,int:10,sag:16,car:10,punti_ferita:80,pf_attuali:50,classe_armatura:15,slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"},{livello:3,totale:3,usati:0,recupero:"lungo"}]};
const c={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]}],
beastCompanions:[{id:"wolf",name:"Lupo",source,size:"medium",cr:.25,hp:11,ac:13,hitDice:2,die:8,scores:{for:12,des:15,cos:12,int:3,sag:12,car:6},speed:"12 m",attackProfiles:{attacks:[{id:"0",name:"Morso",mode:"melee",range:1.5,count:2,sides:4,fixed:2,attackBonus:4,damageType:"perforante"}],multiattack:null}}]};
async function harness(subclass){
 const rootNode=document.createElement("div");document.body.appendChild(rootNode);const root=createRoot(rootNode),updates=jest.fn();
 function Harness(){const [a,set]=useState({...base,sottoclasse:subclass});return <><RangerCompanionsPanel attrs={a} refs={[]} catalog={c} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/><button onClick={()=>set(old=>({...old,...nextRound(old)}))}>NEXT</button></>;}
 const label=(title,tag="input",scope=rootNode)=>[...scope.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const button=title=>[...rootNode.querySelectorAll("button")].find(b=>b.textContent===title);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const click=async(el)=>{expect(el).toBeTruthy();await act(async()=>el.click());};
 await act(async()=>root.render(<Harness/>));return {rootNode,updates,label,button,set,click,cleanup:async()=>{await act(async()=>root.unmount());rootNode.remove();}};
}
test("Drakewarden mobile panel summons, commands, bites, and displays actual damage",async()=>{
 const q=await harness("Guardiano dei Draghi");
 try{
  await q.set(q.label("Nome del drago"),"Draco");await q.set(q.label("Spazio d’apparizione"),"Ponte");await q.set(q.label("Distanza (m)"),9);await q.click(q.label("Spazio libero"));
  await q.set(q.label("Essenza Draconica","select"),"fuoco");await q.click(q.button("Evoca drago (azione)"));
  expect(q.updates.mock.calls[0][0]).toMatchObject({turno_gioco:{action:true},ranger_compagno_gioco:{companion:{name:"Draco",hp:80,element:"fuoco"}}});
  expect(q.rootNode.textContent).toContain("80/80 PF · CA 19");
  const controls=q.rootNode.querySelector("fieldset");
  await q.set(q.label("Azione del compagno","select",controls),"attack");await q.set(q.label("Metodo del comando","select",controls),"bonus");await q.click(q.button("Registra comando"));
  expect(q.updates.mock.calls[1][0].turno_gioco.bonus).toBe(true);
  await q.set(q.label("Evento","select",controls),"attack");await q.set(q.label("Attacco","select",controls),"bite");await q.set(q.label("Bersaglio","input",controls),"Orco");await q.set(q.label("Distanza (m)","input",controls),1.5);await q.set(q.label("CA effettiva","input",controls),12);await q.set(q.label("Primo d20 effettivo","input",controls),10);
  await q.set(q.label("Dado danno · d6 1","input",controls),4);await q.set(q.label("Essenza Draconica · d6 1","input",controls),3);await q.set(q.label("Essenza Draconica · d6 2","input",controls),5);
  await q.click(q.button("Registra attacco compagno"));
  expect(q.updates.mock.calls[2][0].ranger_compagno_gioco.last).toMatchObject({target:"Orco",damage:9,extra:8,outcome:"hit"});
  expect(q.rootNode.textContent).toContain("9 perforante + 8 fuoco");
  expect(toast.error).not.toHaveBeenCalled();
 }finally{await q.cleanup();}
});
test("classic Beast Master visible source selection, attack command preserves one personal attack",async()=>{
 const q=await harness("Signore delle Bestie");
 try{
  await q.set(q.label("Tipo di compagno","select"),"classic");await q.click(q.button("Conferma privilegio"));
  await q.set(q.label("Bestia","select"),"wolf");await q.set(q.label("Posizione"),"Porta");await q.click(q.label("Bestia non ostile"));await q.click(q.button("Lega compagno"));
  expect(q.updates.mock.calls[1][0].ranger_compagno_gioco.companion).toMatchObject({name:"Lupo",id:"wolf",hp:60});
  expect(q.rootNode.textContent).toContain("60/60 PF · CA 18");
  const controls=q.rootNode.querySelector("fieldset");await q.set(q.label("Azione del compagno","select",controls),"attack");await q.set(q.label("Metodo del comando","select",controls),"attack");await q.click(q.button("Registra comando"));
  expect(q.updates.mock.calls[2][0]).toMatchObject({turno_gioco:{action:true,attacks:[{companionAttack:"classic",foregone:true}]}});
 }finally{await q.cleanup();}
});
test("optional primal sea form is a specific choice and requires actual free space",async()=>{
 const q=await harness("Signore delle Bestie");
 try{
  await q.set(q.label("Tipo di compagno","select"),"sea");await q.click(q.button("Conferma privilegio"));
  await q.set(q.label("Nome del compagno"),"Lontra");await q.set(q.label("Spazio d’apparizione"),"Riva");await q.set(q.label("Distanza (m)"),1.5);await q.click(q.label("Spazio libero"));
  await q.click(q.button("Evoca bestia"));
  expect(q.updates.mock.calls[1][0].ranger_compagno_gioco.companion).toMatchObject({name:"Lontra",mode:"sea",hp:80});
  expect(q.rootNode.textContent).toContain("Anfibia");
 }finally{await q.cleanup();}
});
