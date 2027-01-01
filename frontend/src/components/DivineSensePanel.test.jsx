import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import DivineSensePanel from './DivineSensePanel';
import {sandboxCharacter} from '@/lib/classSandbox';
import {applyClassFeature} from '@/lib/classFeatures';
global.IS_REACT_ACT_ENVIRONMENT=true;
it('provides location and creature type but not identity, blocks total cover and spends no additional action',async()=>{
 const base=sandboxCharacter('Paladino',6,'Giuramento di Devozione'),attrs={...base,...applyClassFeature(base,'divine-sense')},updates=jest.fn();const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const byLabel=(prefix,tag)=>Array.from(host.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<DivineSensePanel attrs={attrs} refs={[]} apply={fn=>{updates(fn(attrs));return true;}}/>));await set(byLabel('Tipo effettivo','select'),'undead');await set(byLabel('Distanza effettiva','input'),'18');await act(async()=>byLabel('Creatura dietro copertura totale','input').click());expect(host.querySelector('[data-testid="divine-sense-preview"]').textContent).toContain('Nessuna presenza');await act(async()=>byLabel('Creatura dietro copertura totale','input').click());await set(byLabel('Posizione della creatura','input'),'Dietro il ponte');expect(host.querySelector('[data-testid="divine-sense-preview"]').textContent).toContain('Non morto · Dietro il ponte');await act(async()=>[...host.querySelectorAll('button')].find(x=>x.textContent==='REGISTRA PERCEZIONE DIVINA').click());expect(updates).toHaveBeenCalledTimes(1);expect(updates.mock.calls[0][0]).toMatchObject({percezione_divina_gioco:{last:{detected:true,kind:'undead',position:'Dietro il ponte'}}});expect(updates.mock.calls[0][0]).not.toHaveProperty('turno_gioco');
 }finally{await act(async()=>root.unmount());host.remove();}
});
