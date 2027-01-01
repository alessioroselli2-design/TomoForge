import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import RangerBasePanel from './RangerBasePanel';
import {sandboxCharacter} from '@/lib/classSandbox';
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock('sonner',()=>({toast:{error:jest.fn()}}));
test('actual Ranger trail and invisible creature position are recorded without pretending it is sight or consuming actions',async()=>{
 const base=sandboxCharacter('Ranger',18),host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(base);return <RangerBasePanel attrs={a} refs={[]} onChange={p=>{change(p);set(v=>({...v,...p}));}}/>}
 const label=title=>[...host.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(title))?.querySelector('input,select');
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 const button=title=>[...host.querySelectorAll('button')].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<Harness/>));await set(label('Chi tenta di seguire'),'Guardia');expect(host.textContent).toContain('Non può seguire le tue tracce');await act(async()=>button('REGISTRA TENTATIVO').click());expect(change.mock.calls[0][0]).toMatchObject({ranger_tracce_gioco:{last:{blocked:true,tracker:'Guardia'}}});expect(change.mock.calls[0][0]).not.toHaveProperty('turno_gioco');
  await set(label('Creatura effettiva'),'Bersaglio invisibile');await set(label('Distanza dalla creatura'),'9');await act(async()=>label('Creatura invisibile').click());expect(button('REGISTRA SENSI FERINI').disabled).toBe(true);await set(label('Posizione percepita'),'Dietro la porta');await act(async()=>button('REGISTRA SENSI FERINI').click());expect(change.mock.calls[1][0]).toMatchObject({ranger_sensi_ferini_gioco:{last:{located:true,position:'Dietro la porta'}}});expect(host.querySelector('[data-testid="ranger-feral-last"]').textContent).toContain('Non costituisce vista');expect(change.mock.calls[1][0]).not.toHaveProperty('turno_gioco');
 }finally{await act(async()=>root.unmount());host.remove();}
});
