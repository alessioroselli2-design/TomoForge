import React,{act} from "react";
import {createRoot} from "react-dom/client";
import UndeadPatronsPanel from "./UndeadPatronsPanel";
import DeathSavesPanel from "./DeathSavesPanel";
import {DamageRulesPanel} from "./AdvancedClassPanel";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const a={classe:"Warlock",sottoclasse:"Il Non Morto",livello:14,regolamento:"2014",car:18,cos:14,punti_ferita:80,pf_attuali:50,classe_armatura:15};
async function harness(initial,Component,run){
 const container=document.createElement("div");document.body.appendChild(container);const root=createRoot(container),report=jest.fn();
 function Fixture(){const [attrs,setAttrs]=React.useState(initial);return <Component attrs={attrs} amount={12} refs={[]} catalog={{edition:"2014"}} onChange={patch=>{report(patch);setAttrs(a=>({...a,...patch}));}}/>;}
 const label=(title,tag)=>[...container.querySelectorAll("label")].find(r=>r.textContent.trim().startsWith(title))?.querySelector(tag??"input,select");
 const set=async(title,value)=>{const e=label(title);expect(e).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,value);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const check=async title=>{const e=label(title,"input");expect(e).toBeTruthy();await act(async()=>e.click());};
 const click=async title=>{const e=[...container.querySelectorAll("button")].find(b=>b.textContent===title);expect(e).toBeTruthy();expect(e.disabled).toBe(false);await act(async()=>e.click());};
 try{await act(async()=>root.render(<Fixture/>));await run({container,report,set,check,click});}finally{await act(async()=>root.unmount());container.remove();}
}
test("Dread form actual UI sends temporary HP, bonus action and limited resource",async()=>{
 await harness(a,UndeadPatronsPanel,async({container,report,set,click})=>{
 expect(container.querySelector('[data-testid="undead-patron"]')).toBeTruthy();await set("d10 PF temporanei","7");await click("ASSUMI FORMA (AZIONE BONUS)");
 expect(report.mock.calls[0][0]).toMatchObject({pf_temporanei:"21",turno_gioco:{bonus:true},patrono_non_morto_gioco:{dread:10,dreadUsed:1}});
 });
});
test("Undying death save actual UI heals on a successful roll",async()=>{
 await harness({...a,sottoclasse:"L'Imperituro",pf_attuali:0},DeathSavesPanel,async({report,set,click})=>{
 await set("d20","15");await set("Sfidare la Morte (facoltativo)","6");await click("REGISTRA TIRO CONTRO MORTE");
 expect(report.mock.calls[0][0]).toMatchObject({pf_attuali:"8",tiri_salvezza_morte:null,patrono_imperituro_gioco:{defyUsed:true}});
 });
});
test("Undying direct hostile undead attack in real damage panel cannot damage on failed WIS save",async()=>{
 await harness({...a,sottoclasse:"L'Imperituro"},DamageRulesPanel,async({report,set,check,click})=>{
 await set("Evento","melee-hit");await set("Tipo di danno","Tagliente");
 await check("In Mezzo ai Morti");await set("Non morto","Zombi");await set("TS Saggezza","5");await set("Modificatore TS","0");
 await click("APPLICA DANNI");expect(report.mock.calls[0][0].patrono_imperituro_gioco.last).toMatchObject({target:"Zombi",success:false});expect(report.mock.calls[0][0].pf_attuali).toBeUndefined();
 });
});
