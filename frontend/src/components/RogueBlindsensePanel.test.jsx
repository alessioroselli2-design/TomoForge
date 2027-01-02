import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import RogueBlindsensePanel from './RogueBlindsensePanel';
import {sandboxMultiCharacter} from '@/lib/classSandbox';
global.IS_REACT_ACT_ENVIRONMENT=true;
it('records a hidden creature at the exact Rogue range without spending any action or treating it as visible',async()=>{
 const attrs=sandboxMultiCharacter([{classe:'Ladro',livello:14,sottoclasse:'Furfante'},{classe:'Guerriero',livello:2}]);const updates=jest.fn(),container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=prefix=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector('input');
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<RogueBlindsensePanel attrs={attrs} refs={[]} onChange={updates}/>));await set(byLabel('Creatura effettiva'),'Creatura fittizia');await set(byLabel('Distanza effettiva'),'3.1');await act(async()=>byLabel('Creatura nascosta').click());
  expect(container.querySelector('[data-testid="rogue-blindsense-preview"]').textContent).toContain('non rivela');await set(byLabel('Distanza effettiva'),'3');expect(container.querySelector('[data-testid="rogue-blindsense-preview"]').textContent).toContain('non la vedi');await act(async()=>[...container.querySelectorAll('button')].find(x=>x.textContent==='REGISTRA PERCEZIONE').click());expect(updates).toHaveBeenCalledTimes(1);expect(updates.mock.calls[0][0]).toMatchObject({percezione_cieca_gioco:{version:1,last:{located:true,hidden:true,distance:3}}});expect(updates.mock.calls[0][0]).not.toHaveProperty('turno_gioco');
 }finally{await act(async()=>root.unmount());container.remove();}
});
