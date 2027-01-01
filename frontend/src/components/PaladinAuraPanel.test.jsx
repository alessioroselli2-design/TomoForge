import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import PaladinAuraPanel from './PaladinAuraPanel';
import {sandboxMultiCharacter} from '@/lib/classSandbox';
global.IS_REACT_ACT_ENVIRONMENT=true;
it('checks actual friendly creature, class-level distance and fear immunity without asking for dice or actions',async()=>{
 const attrs={...sandboxMultiCharacter([{classe:'Paladino',livello:10,sottoclasse:'Giuramento di Devozione'},{classe:'Guerriero',livello:8}]),car:18};const updates=jest.fn();
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<PaladinAuraPanel attrs={attrs} refs={[]} apply={fn=>{updates(fn(attrs));return true;}}/>));const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO DELL’AURA');
  await set(byLabel('Creatura amica','input'),'Alleato');await set(byLabel('Distanza effettiva','input'),'3.1');await act(async()=>byLabel('Creatura effettivamente amica','input').click());await set(byLabel('Tipo di tiro salvezza','select'),'fear');expect(button.disabled).toBe(true);
  await set(byLabel('Distanza effettiva','input'),'3');expect(button.disabled).toBe(false);expect(container.querySelector('[data-testid="paladin-aura-preview"]').textContent).toContain('Immunità alla paura');await act(async()=>button.click());expect(updates).toHaveBeenCalledTimes(1);expect(updates.mock.calls[0][0]).toMatchObject({aura_paladino_gioco:{version:1,last:{target:'Alleato',distance:3,range:3,against:'fear',immune:true}}});expect(updates.mock.calls[0][0]).not.toHaveProperty('turno_gioco');
 }finally{await act(async()=>root.unmount());container.remove();}
});
