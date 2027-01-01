import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import AstralMonkPanel from "./AstralMonkPanel";
import ElementalMonkPanel from "./ElementalMonkPanel";
import CombatAttackPanel from "./CombatAttackPanel";
import LivingCardsPanel from "./LivingCardsPanel";
import {api} from "@/lib/api";
import {toast} from "sonner";
import {elementalKi} from "@/lib/elementalMonk";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
jest.mock("@/components/TradingCard",()=>({CardFront:({card})=><div>{card.name} originale</div>}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const source={edition:"2014"},base={classe:"Monaco",livello:17,regolamento:"2014",for:8,des:16,cos:14,int:10,sag:20,car:10,punti_ferita:100,pf_attuali:80,classe_armatura:17};
const spell={id:"ref:burning",type:"spell",referenceOnly:true,reference_ids:["burning"],name:"Mani Brucianti",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
const c={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[],gear:[],baseSpells:[spell],baseSpellAccess:[]};
const helper=()=>{
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();
 const label=(title,tag="input",scope=host)=>[...scope.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const click=async(el)=>{expect(el).toBeTruthy();await act(async()=>el.click());};
 const btn=(t,scope=host)=>[...scope.querySelectorAll("button")].find(b=>b.textContent.includes(t));
 const cleanup=async()=>{await act(async()=>root.unmount());host.remove();};
 return {host,root,updates,label,set,click,btn,cleanup};
};
test("astral activation and real unarmed attack UI use Wisdom and force with actual dice",async()=>{
 const {host,root,updates,label,set,click,btn,cleanup}=helper();
 function Harness(){const [a,setA]=useState({...base,sottoclasse:"Via del Sé Astrale"}),change=p=>{updates(p);setA(old=>({...old,...p}));};return <><AstralMonkPanel attrs={a} onChange={change}/><CombatAttackPanel attributes={a} catalog={c} sourceRefs={[]} onChange={change}/></>;}
 try{await act(async()=>root.render(<Harness/>));await set(label("Evocazione","select"),"awakened");await click(btn("Evoca · azione bonus"));expect(host.textContent).toContain("+2 CA");await click(host.querySelector('[data-testid="play-attack"]'));const fight=host.querySelector('[data-testid="combat-attack-panel"]');await set(label("Arma","select",fight),"unarmed");await click(label("Colpo con Braccia Astrali","input",fight));await set(label("Caratteristica","select",fight),"sag");await set(label("Esito del tiro","select",fight),"hit");await click(label("Braccia Potenziate","input",fight));await set(label("d10 astrale 1","input",fight),7);await click(btn("REGISTRA ESITO",fight));expect(updates.mock.calls[1][0].turno_gioco.attacks[0]).toMatchObject({astralArms:true,weaponDamageType:"forza",astralEmpowered:{total:7}});expect(toast.error).not.toHaveBeenCalled();}finally{await cleanup();}
});
test("elemental discipline learned in actual sheet appears in grimoire and spends Ki without slots",async()=>{
 const {host,root,updates,label,set,click,btn,cleanup}=helper();api.get.mockResolvedValue({data:[]});
 function Harness(){const [a,setA]=useState({...base,sottoclasse:"Via dei Quattro Elementi"}),change=p=>{updates(p);setA(old=>({...old,...p}));};return <><ElementalMonkPanel attrs={a} onChange={change}/><LivingCardsPanel embedded attributes={a} catalog={c} onChange={change}/></>;}
 try{await act(async()=>root.render(<Harness/>));await set(label("Nuova disciplina","select"),"cinder");await click(btn("Apprendi disciplina"));const card=[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Mani Brucianti"));await click(card);expect(host.textContent).toContain("Colpo della Cenere Turbinante");const ki=label("Ki aggiuntivi (0–4)");await set(ki,2);const cast=btn("LANCIA SENZA SLOT");expect(cast.disabled).toBe(false);await click(cast);expect(elementalKi({...base,sottoclasse:"Via dei Quattro Elementi",...updates.mock.calls[0][0],...updates.mock.calls[1][0]}).pool.available).toBe(13);expect(updates.mock.calls[1][0].slot_incantesimi).toBeUndefined();expect(toast.error).not.toHaveBeenCalled();}finally{await cleanup();}
});
test("Mercy real UI heals self and records necrotic unarmed hit",async()=>{
 const {host,root,updates,label,set,click,btn,cleanup}=helper();
 const MercyPanel=require("./MercyMonkPanel").default;
 function Harness(){const [a,setA]=useState({...base,sottoclasse:"Via della Misericordia"}),change=p=>{updates(p);setA(old=>({...old,...p}));};return <><MercyPanel attrs={a} onChange={change}/><CombatAttackPanel attributes={a} catalog={c} sourceRefs={[]} onChange={change}/><button onClick={()=>change(require("@/lib/characterLivingCards").nextRound(a))}>Prossimo test round</button></>;}
 try{await act(async()=>root.render(<Harness/>));await set(label("d10 cura 1"),7);await click(btn("Guarisci"));expect(Number(updates.mock.calls[0][0].pf_attuali)).toBe(92);await click(btn("Prossimo test round"));await click(host.querySelector('[data-testid="play-attack"]'));const fight=host.querySelector('[data-testid="combat-attack-panel"]');await set(label("Arma","select",fight),"unarmed");await set(label("Esito del tiro","select",fight),"hit");await click(label("Mano del Dolore","input",fight));await set(label("Creatura colpita","input",fight),"Orco");await set(label("d10 necrotico 1","input",fight),7);await click(btn("REGISTRA ESITO",fight));expect(updates.mock.calls[2][0].turno_gioco.attacks[0].mercyHarm).toMatchObject({name:"Orco",total:12});expect(toast.error).not.toHaveBeenCalled();}finally{await cleanup();}
});
test("Ascendant Dragon actual UI substitutes one attack for breath",async()=>{
 const {host,root,updates,label,set,click,btn,cleanup}=helper(),DragonPanel=require("./AscendantDragonMonkPanel").default;
 function Harness(){const [a,setA]=useState({...base,sottoclasse:"Via del Drago Ascendente"}),change=p=>{updates(p);setA(old=>({...old,...p}));};return <DragonPanel attrs={a} catalog={c} onChange={change}/>;}
 try{await act(async()=>root.render(<Harness/>));for(let i=1;i<=3;i++)await set(label("d10 danno "+i),i);await click(btn("Usa Soffio"));expect(updates.mock.calls[0][0].turno_gioco.attacks[0]).toMatchObject({foregone:true,dragonBreath:true});expect(toast.error).not.toHaveBeenCalled();}finally{await cleanup();}
});
