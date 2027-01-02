import React,{act} from "react";
import {createRoot} from "react-dom/client";
import ArtificerSpecialtiesPanel from "./ArtificerSpecialtiesPanel";
import {classState} from "@/lib/classFeatures";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const base={classe:"Artefice",sottoclasse:"Alchimista",livello:9,regolamento:"2014",int:18,for:12,des:12,punti_ferita:50,pf_attuali:20,equipaggiamento:["Strumenti da Alchimista","Fiala"],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
async function harness(initial,run){
 const container=document.createElement("div");document.body.appendChild(container);const root=createRoot(container),report=jest.fn();
 function Fixture(){const [attrs,setAttrs]=React.useState(initial);return <ArtificerSpecialtiesPanel attrs={attrs} refs={[]} catalog={{edition:"2014"}} onChange={patch=>{report(patch);setAttrs(a=>({...a,...patch}));}}/>;}
 const label=(title,tag)=>[...container.querySelectorAll("label")].find(r=>r.textContent.trim().startsWith(title))?.querySelector(tag??"input,select");
 const set=async(title,value)=>{const e=label(title);expect(e).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(e,value);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const check=async title=>{const e=label(title,"input");expect(e).toBeTruthy();await act(async()=>e.click());};
 const click=async title=>{const e=[...container.querySelectorAll("button")].find(b=>b.textContent===title);expect(e).toBeTruthy();expect(e.disabled).toBe(false);await act(async()=>e.click());};
 try{await act(async()=>root.render(<Fixture/>));await run({container,report,set,check,click});}finally{await act(async()=>root.unmount());container.remove();}
}
test("Actual Alchemist panel prepares free elixir and consumes it in the sheet",async()=>{
 const a={...base,privilegi_classe_gioco:{...classState(base),long:true}};
 await harness(a,async({container,report,set,click})=>{
 expect(container.querySelector('[data-testid="artificer-alchemist"]')).toBeTruthy();
 await set("d6 effettivo","1");await click("CREA ELISIR");
 expect(report.mock.calls[0][0].alchimista_gioco.elixirs[0].kind).toBe("healing");
 await set("Elisir da consumare","1");await set("Totale dei 2d4","6");await set("Reagenti Ristorativi · totale 2d6","7");await click("CONSUMA ELISIR");
 expect(report.mock.calls[1][0]).toMatchObject({pf_attuali:"30",pf_temporanei:"11",turno_gioco:{action:true}});
 });
});
test("Actual Artillerist panel creates one cannon and does not render unrelated specialties",async()=>{
 await harness({...base,sottoclasse:"Artigliere",equipaggiamento:["Strumenti da Intagliatore"]},async({container,report,set,check,click})=>{
 expect(container.querySelector('[data-testid="artificer-artillerist"]')).toBeTruthy();
 await set("Configurazione","protector");await set("Dimensione","tiny");await set("Distanza dallo spazio (m)","1.5");await check("Spazio libero");await click("CREA CANNONE");
 expect(report.mock.calls[0][0].artigliere_gioco.cannons[0]).toMatchObject({kind:"protector",hp:45});
 expect(container.querySelector('[data-testid="artificer-alchemist"]')).toBeNull();
 });
});
test("Actual Armorer panel makes equipped armor arcane and adds field PF",async()=>{
 await harness({...base,sottoclasse:"Armaiolo",equipaggiamento:["Strumenti da Fabbro","Corazza"],equipaggiamento_attivo:{armor:{name:"Corazza",card_id:"a",type:"armor"}}},async({container,report,click})=>{
 expect(container.querySelector('[data-testid="artificer-armorer"]')).toBeTruthy();await click("RENDI ARCANA L’ARMATURA INDOSSATA");
 expect(report.mock.calls[0][0].armaiolo_gioco.armor.id).toBe("a");await click("CAMPO DIFENSIVO (AZIONE BONUS)");expect(report.mock.calls[1][0].pf_temporanei).toBe("9");
 });
});
