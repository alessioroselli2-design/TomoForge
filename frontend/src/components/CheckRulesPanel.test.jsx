import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import CheckRulesPanel from './CheckRulesPanel';
import {multiclassComposition} from '@/lib/classFeatures';

global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock('sonner',()=>({toast:{error:jest.fn()}}));

it('Ranger choices persist in the character draft and automate matching skill checks',async()=>{
 const attrs={...multiclassComposition([{classe:'Ladro',livello:2},{classe:'Ranger',livello:3}]),for:12,des:16,cos:14,int:14,sag:16,car:10,competenze:['Sopravvivenza'],pf_attuali:18};
 const updates=jest.fn(),host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <CheckRulesPanel attrs={a} refs={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>;}
 const label=(prefix,tag)=>Array.from(host.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const button=title=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent===title);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));expect(host.querySelector('[data-testid="ranger-exploration"]')).toBeTruthy();
  await set(label('Nemico da scegliere','select'),'undead');await act(async()=>button('SCEGLI NEMICO').click());
  await set(label('Terreno da scegliere','select'),'forest');await act(async()=>button('SCEGLI TERRENO').click());
  expect(updates.mock.calls[1][0].ranger_esplorazione_gioco).toMatchObject({enemies:[{type:'undead'}],terrains:['forest']});
  await set(label('Abilità','select'),'Sopravvivenza');await set(label('Scopo reale','select'),'track');await set(label('Tipo della creatura','select'),'undead');await set(label('Terreno a cui','select'),'forest');
  expect(host.querySelector('[data-testid="passive-check"]').textContent).toContain('24');
  await set(label('Risultato naturale','input'),'3');await set(label('Secondo d20','input'),'12');
  expect(host.querySelector('[data-testid="check-result"]').textContent).toContain('21');
  expect(updates).toHaveBeenCalledTimes(2);
 }finally{await act(async()=>root.unmount());host.remove();}
});

it('actual form acute sense selection gives a matching perception advantage and passive score',async()=>{
 const {sandboxCharacter}=require('@/lib/classSandbox'),{applyClassFeature}=require('@/lib/classFeatures'),{catalog}=require('@/lib/wildShapeFixtures');
 const wolf={...catalog.records[0],skills:"Percezione +3",combatTraits:{packTactics:true,acuteSenses:["hearing","smell"]}};
 let attrs={...sandboxCharacter("Druido",4,"Circolo delle Stelle"),sag:18,competenze:[]};
 attrs={...attrs,...applyClassFeature(attrs,"wild-shape",{catalog:{...catalog,records:[wolf]},recordId:wolf.id})};
 const updates=jest.fn(),host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const label=(prefix,tag)=>Array.from(host.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CheckRulesPanel attrs={attrs} refs={[]} onChange={updates}/>));
  expect(host.querySelector('[data-testid="passive-check"]').textContent).toContain("16");
  await set(host.querySelector('select[aria-label="Senso della forma"]'),"smell");
  expect(host.querySelector('[data-testid="passive-check"]').textContent).toContain("21");
  await set(label("Risultato naturale","input"),"2");await set(label("Secondo d20","input"),"15");
  expect(host.querySelector('[data-testid="check-result"]').textContent).toContain("21");
  expect(host.textContent).toContain("Sensi acuti della forma");
  expect(updates).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());host.remove();}
});
