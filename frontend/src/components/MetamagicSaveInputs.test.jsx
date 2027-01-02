import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import MetamagicSaveInputs,{PendingMetamagicSaveInputs} from './MetamagicSaveInputs';
import {resolveHeightenedSave} from '@/lib/metamagicSaves';
global.IS_REACT_ACT_ENVIRONMENT=true;
const pick=(host,text)=>[...host.querySelectorAll('label')].find(l=>l.textContent.startsWith(text))?.querySelector('input,textarea,select');
const change=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
test('Careful selection turns actual names into individual automatic-save records',async()=>{
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),changeValue=jest.fn();
 function Harness(){const [v,set]=useState({});return <MetamagicSaveInputs plan={{kind:'careful',limit:3}} value={v} onChange={x=>{changeValue(x);set(x);}} preview={v.targets?.length?{kind:'careful',targets:v.targets,limit:3,success:true,baseDamage:6}:null}/>;}
 try{await act(async()=>root.render(<Harness/>));await change(pick(host,'Creature protette'),'Alleato\nCompagno');expect(changeValue).toHaveBeenLastCalledWith({text:'Alleato\nCompagno',targets:['Alleato','Compagno']});expect(host.textContent).toContain('6 danni ciascuno, prima di difese individuali');}finally{await act(async()=>root.unmount());host.remove();}
});
test('pending Heightened resolution takes two natural dice or one after advantage cancels disadvantage',async()=>{
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),resolved=jest.fn(),pending={kind:'heightened',spell:'Blocca Persone',target:'Guardia',caster:'sorcerer',dc:14,pending:true};
 try{await act(async()=>root.render(<PendingMetamagicSaveInputs event={pending} onResolve={v=>resolved(resolveHeightenedSave(pending,v))}/>));const button=host.querySelector('button');expect(button.disabled).toBe(true);await change(pick(host,'Primo d20'),'15');await change(pick(host,'Secondo d20'),'4');await change(pick(host,'Modificatore'),'2');expect(button.disabled).toBe(false);await act(async()=>button.click());expect(resolved).toHaveBeenCalledWith(expect.objectContaining({mode:'disadvantage',die:4,total:6,success:false}));await act(async()=>host.querySelector('input[type=checkbox]').click());expect(pick(host,'Secondo d20')).toBeUndefined();await act(async()=>button.click());expect(resolved).toHaveBeenLastCalledWith(expect.objectContaining({mode:'normal',die:15,total:17,success:true}));}finally{await act(async()=>root.unmount());host.remove();}
});
