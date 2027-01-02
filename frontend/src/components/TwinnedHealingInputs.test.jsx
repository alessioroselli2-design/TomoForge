import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import TwinnedHealingInputs from './TwinnedHealingInputs';
global.IS_REACT_ACT_ENVIRONMENT=true;
const pick=(host,n,i=0)=>[...host.querySelectorAll('label')].filter(l=>l.textContent.trim().startsWith(n))[i]?.querySelector('input,select');
const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
test('the two healing target rows retain distinct actual rolls and contact facts',async()=>{
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),change=jest.fn();const plan={casters:[{id:'cleric',name:'Chierico'}],touch:true,range:1.5,dice:1,sides:8,fixed:null,grave:false};
 function Harness(){const [v,setValue]=useState(null);return <TwinnedHealingInputs plan={plan} value={v} onChange={x=>{change(x);setValue(x);}}/>;}
 try{await act(async()=>root.render(<Harness/>));await act(async()=>pick(host,'Me stesso').click());await set(pick(host,'Totale 1d8'),4);await set(pick(host,'Nome della creatura'),'Alleato');await act(async()=>pick(host,'Contatto effettivo').click());await set(pick(host,'Totale 1d8',1),5);expect(change).toHaveBeenLastCalledWith([expect.objectContaining({self:true,roll:'4'}),expect.objectContaining({self:false,name:'Alleato',roll:'5',touched:true})]);}finally{await act(async()=>root.unmount());host.remove();}
});
