import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import WildAttackPanel from "./WildAttackPanel";
import {sandboxCharacter} from "@/lib/classSandbox";
import {catalog,source} from "@/lib/wildShapeFixtures";
import {applyClassFeature} from "@/lib/classFeatures";
import {nextRound} from "@/lib/characterLivingCards";
import {api} from "@/lib/api";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("actual form attack UI records one verified multiattack, real dice and named targets",async()=>{
 const p={id:"1",name:"Morso",mode:"melee",attackBonus:6,range:1.5,longRange:null,count:1,sides:8,fixed:4,damageType:"perforante",weapon:true,strengthBased:true,manualRider:false};
 const bear={...catalog.records[3],combatTraits:{packTactics:false,acuteSenses:[]},attackProfiles:{attacks:[p,{...p,id:"2",name:"Artigli",count:2,sides:6,damageType:"tagliente"}],multiattack:["1","2"]}};
 const c={...catalog,rules:{...catalog.rules,moon:{...catalog.rules.moon,primalStrike:{source,level:6}}},records:[bear]};
 let a=sandboxCharacter("Druido",6,"Circolo della Luna");a={...a,...applyClassFeature(a,"wild-shape",{catalog:c,recordId:bear.id})};a={...a,...nextRound(a)};
 const onChange=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [attrs,set]=useState(a);return <WildAttackPanel attrs={attrs} refs={[]} onChange={patch=>{onChange(patch);set(v=>({...v,...patch}));}}/>}
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const labels=(prefix,tag)=>[...host.querySelectorAll("label")].filter(l=>l.textContent.trim().startsWith(prefix)).map(l=>l.querySelector(tag));
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<Harness/>));
  await set(host.querySelector('select[aria-label="Tipo azione forma"]'),"multiattack");
  expect(host.querySelector('select[aria-label="Attacco forma 1"]').value).toBe("1");
  expect(host.querySelector('select[aria-label="Attacco forma 2"]').value).toBe("2");
  await set(labels("Bersaglio effettivo","input")[0],"Goblin A");
  await set(labels("Bersaglio effettivo","input")[1],"Goblin B");
  await set(labels("Distanza effettiva","input")[0],"1.5");
  await set(labels("Distanza effettiva","input")[1],"1.5");
  await set(labels("Primo d20","input")[0],"12");
  await set(labels("Primo d20","input")[1],"20");
  await set(labels("CA effettiva","input")[0],"15");
  await set(labels("CA effettiva","input")[1],"15");
  expect(host.querySelectorAll('[data-testid="wild-attack-preview"]')[1].textContent).toContain("4d6+4");
  await set(labels("d8 ·","input")[0],"5");
  for(let i=0;i<4;i++)await set(labels("d6 ·","input")[i],"4");
  expect(button("REGISTRA ATTACCHI DELLA FORMA").disabled).toBe(false);
  await act(async()=>button("REGISTRA ATTACCHI DELLA FORMA").click());
  expect(onChange.mock.calls[0][0].turno_gioco).toMatchObject({action:true,attacks:[{formTarget:"Goblin A",outcome:"hit",resolvedWeaponDamage:9,magicalAttack:true},{formTarget:"Goblin B",outcome:"critical",resolvedWeaponDamage:20}]});
  expect(host.textContent).toContain("Colpo Primordiale");expect(button("REGISTRA ATTACCHI DELLA FORMA").disabled).toBe(true);
  expect(api.get).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("wolf actual ally and distance activate pack tactics, require both d20 and actual prone saving throw",async()=>{
 const p={id:"w",name:"Morso",mode:"melee",attackBonus:4,range:1.5,longRange:null,count:2,sides:4,fixed:2,damageType:"perforante",weapon:true,strengthBased:false,manualRider:false,rider:{kind:"prone",ability:"for",dc:11}};
 const wolf={...catalog.records[0],combatTraits:{packTactics:true,acuteSenses:["hearing","smell"]},attackProfiles:{attacks:[p],multiattack:null}};
 let a=sandboxCharacter("Druido",4,"Circolo delle Stelle");a={...a,...applyClassFeature(a,"wild-shape",{catalog:{...catalog,records:[wolf]},recordId:wolf.id})};a={...a,...nextRound(a)};
 const onChange=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const label=(prefix,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<WildAttackPanel attrs={a} refs={[]} onChange={onChange}/>));
  await set(host.querySelector('select[aria-label="Attacco forma 1"]'),"w");
  await set(label("Bersaglio effettivo","input"),"Goblin");
  await set(label("Distanza effettiva","input"),"1.5");
  await act(async()=>label("Un alleato","input").click());
  await set(label("Primo d20","input"),"2");await set(label("Secondo d20","input"),"16");
  await set(label("CA effettiva","input"),"15");
  expect(host.querySelector('[data-testid="wild-attack-preview"]').textContent).toContain("d20 16");
  expect(host.textContent).toContain("TS FOR CD 11");
  expect(button("REGISTRA ATTACCHI DELLA FORMA").disabled).toBe(true);
  await set(label("Esito reale del tiro salvezza","select"),"failure");
  expect(button("REGISTRA ATTACCHI DELLA FORMA").disabled).toBe(false);await act(async()=>button("REGISTRA ATTACCHI DELLA FORMA").click());
  expect(onChange.mock.calls[0][0].turno_gioco.attacks[0]).toMatchObject({formTarget:"Goblin",roll:"advantage",formRider:{prone:true,dc:11},formDistance:1.5});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("actual bear attack applies Assassinare and Colpo Mortale with retained rogue privileges",async()=>{
 const {sandboxMultiCharacter}=require("@/lib/classSandbox");
 const p={id:"1",name:"Morso",mode:"melee",attackBonus:6,range:1.5,longRange:null,count:1,sides:8,fixed:4,damageType:"perforante",weapon:true,strengthBased:true,manualRider:false};
 const bear={...catalog.records[3],scores:{for:19,des:10,cos:16,int:2,sag:13,car:7},combatTraits:{packTactics:false,acuteSenses:[]},attackProfiles:{attacks:[p],multiattack:null}};
 let a=sandboxMultiCharacter([{classe:"Druido",livello:2,sottoclasse:"Circolo della Luna"},{classe:"Ladro",livello:17,sottoclasse:"Assassino"}]);a={...a,...applyClassFeature(a,"wild-shape",{catalog:{...catalog,records:[bear]},recordId:bear.id})};a={...a,...nextRound(a)};
 const onChange=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const label=(prefix,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<WildAttackPanel attrs={a} refs={[]} onChange={onChange}/>));
  await set(host.querySelector('select[aria-label="Attacco forma 1"]'),"1");
  await set(label("Bersaglio effettivo","input"),"Goblin");await set(label("Distanza effettiva","input"),"1.5");
  await set(label("Assassinare · primo turno","select"),"surprised");await set(label("Primo d20","input"),"2");await set(label("Secondo d20","input"),"16");
  await set(label("CA effettiva","input"),"15");expect(host.querySelector('[data-testid="wild-attack-preview"]').textContent).toContain("Critico");
  expect(button("REGISTRA ATTACCHI DELLA FORMA").disabled).toBe(true);
  await set(label("Totale effettivo TS","input"),"12");expect(button("REGISTRA ATTACCHI DELLA FORMA").disabled).toBe(false);
  await act(async()=>button("REGISTRA ATTACCHI DELLA FORMA").click());
  expect(onChange.mock.calls[0][0].turno_gioco.attacks[0]).toMatchObject({outcome:"critical",roll:"advantage",deathStrike:{dc:14,multiplier:2}});
 }finally{await act(async()=>root.unmount());host.remove();}
});
