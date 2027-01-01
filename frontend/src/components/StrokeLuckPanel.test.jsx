import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import StrokeLuckPanel from './StrokeLuckPanel';
import {sandboxCharacter} from '@/lib/classSandbox';
global.IS_REACT_ACT_ENVIRONMENT=true;
test('table-only actual miss needs both confirmations; saves one reserve and prevents duplicate use',async()=>{
 const base=sandboxCharacter('Ladro',20,'Furfante'),host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 const Harness=()=>{const [a,set]=useState(base);return <StrokeLuckPanel attrs={a} refs={[]} apply={fn=>{const p=fn(a);change(p);set({...a,...p});return true;}}/>};
 const label=title=>[...host.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(title))?.querySelector('input');
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));});};
 const button=()=>[...host.querySelectorAll('button')].find(b=>b.textContent==='TRASFORMA IN COLPO');
 try{
  await act(async()=>root.render(<Harness/>));await set(label('Attacco effettivo'),'Raggio speciale');await set(label('Bersaglio effettivo'),'Guardia');expect(button().disabled).toBe(true);
  await act(async()=>label('Attacco mancato effettuato').click());expect(button().disabled).toBe(true);await act(async()=>label('Bersaglio entro portata').click());expect(button().disabled).toBe(false);await act(async()=>button().click());
  expect(change).toHaveBeenCalledTimes(1);expect(change.mock.calls[0][0]).toMatchObject({colpo_fortuna_gioco:{last:{target:'Guardia',attack:'Raggio speciale',outcome:'hit'}}});expect(change.mock.calls[0][0]).not.toHaveProperty('turno_gioco');expect(host.textContent).toContain('Utilizzo non disponibile');expect(button()).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});
