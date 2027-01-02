import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import TashaPaladinOathPanel from "./TashaPaladinOathPanel";
import LunarSorceryPanel from "./LunarSorceryPanel";
import LivingCardsPanel from "./LivingCardsPanel";
import {api} from "@/lib/api";
import {toast} from "sonner";
import {nextRound} from "@/lib/characterLivingCards";
import {lunarPool} from "@/lib/lunarSorcery";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
jest.mock("@/components/TradingCard",()=>({CardFront:({card})=><div>{card.name} originale</div>}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const source={edition:"2014",verification:"owner_rule_visual_20261231"},base={classe:"Stregone",sottoclasse:"Stregoneria Lunare",livello:18,regolamento:"2014",for:8,des:16,cos:14,int:10,sag:12,car:18,punti_ferita:80,pf_attuali:50,classe_armatura:15,slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
const card=(name,livello,scuola)=>({id:"ref:"+name,name,type:"spell",referenceOnly:true,reference_ids:[name],attributes:{livello,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",scuola}});
const ray=card("Raggio di Infermità",1,"Necromanzia"),fire=card("Fiamma Sacra",0,"Invocazione");
const catalog={edition:"2014",classes:[{name:"Stregone",source}],baseSpells:[ray,fire],baseSpellAccess:[],spellAccess:[ray,fire].map(c=>({id:c.id,name:c.name,parent:"Stregone",subclass:"Stregoneria Lunare",spellLevel:c.attributes.livello,classLevel:1,mode:"prepared",originBonus:true,source}))};
const getHelper=()=>{
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();
 const label=(title,tag="input",scope=host)=>[...scope.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const click=async(el)=>{expect(el).toBeTruthy();await act(async()=>el.click());};
 const btn=(t,scope=host)=>[...scope.querySelectorAll("button")].find(b=>b.textContent.includes(t));
 const cleanup=async()=>{await act(async()=>root.unmount());host.remove();};
 return {host,root,updates,label,set,click,btn,cleanup};
};
test("watchers real panel spends shared channel, enables initiative and mental save effects",async()=>{
 const {host,root,updates,click,btn,cleanup}=getHelper();
 const a={...base,classe:"Paladino",sottoclasse:"Giuramento delle Sentinelle",livello:20,car:20};
 function Harness(){const [v,setV]=useState(a),change=p=>{updates(p);setV(old=>({...old,...p}));};return <TashaPaladinOathPanel attrs={v} onChange={change}/>;}
 try{await act(async()=>root.render(<Harness/>));await click(btn("Attiva Volontà"));expect(updates.mock.calls[0][0].giuramenti_tasha_gioco.wills.self).toBe(true);expect(host.textContent).toContain("Incanalare Divinità 0/1");expect(host.textContent).toContain("+6 iniziativa");expect(toast.error).not.toHaveBeenCalled();}finally{await cleanup();}
});
test("Lunar phase choice exposes real free grimoire casting and dual Sacred Flame",async()=>{
 const {host,root,updates,label,set,click,btn,cleanup}=getHelper();api.get.mockResolvedValue({data:[]});
 function Harness(){const [a,setA]=useState(base),change=p=>{updates(p);setA(old=>({...old,...p}));};return <><LunarSorceryPanel attrs={a} catalog={catalog} onChange={change}/><LivingCardsPanel embedded attributes={a} catalog={catalog} onChange={change}/><button onClick={()=>change(nextRound(a))}>Round test</button></>;}
 try{await act(async()=>root.render(<Harness/>));await set(label("Fase lunare","select"),"new");await click(btn("Scegli fase"));await click(btn("Raggio di Infermità"));const free=btn("LANCIA SENZA SLOT");expect(free.disabled).toBe(false);await click(free);const state={...base,...updates.mock.calls[0][0],...updates.mock.calls[1][0]};expect(lunarPool(state,"lunar-free-new").pool.available).toBe(0);expect(state.slot_incantesimi[0].usati).toBe(0);
 await click(btn("Round test"));await click(btn("GRIMORIO"));await click(btn("Fiamma Sacra"));await click(label("Fuoco Lunare"));await set(label("Distanza tra creature"),1.5);
 const rows=[...host.querySelectorAll("fieldset")].filter(r=>r.querySelector("legend")?.textContent.startsWith("Creatura "));
 expect(rows).toHaveLength(2);for(let i=0;i<2;i++){await set(label("Nome","input",rows[i]),i?"Drago":"Orco");await set(label("Distanza dal personaggio","input",rows[i]),6);await click(label("Creatura visibile","input",rows[i]));await set(label("d20 effettivo","input",rows[i]),i?20:3);await set(label("Modificatore TS","input",rows[i]),0);}
 for(let i=1;i<=4;i++)await set(label("d8 radioso "+i),i);await click(btn("LANCIA INCANTESIMO"));expect(updates.mock.calls.at(-1)[0].turno_gioco.lastMoonFire.targets.map(r=>r.damage)).toEqual([10,0]);expect(toast.error).not.toHaveBeenCalled();
 }finally{await cleanup();}
});
