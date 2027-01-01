import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import GoodberryPanel from './GoodberryPanel';
import {sandboxCharacter} from '@/lib/classSandbox';
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock('sonner',()=>({toast:{error:jest.fn()}}));
test('actual berry panel eats one with an action, clamps self HP and records a real delivery without external healing',async()=>{
 const base={...sandboxCharacter('Druido',6,'Circolo delle Stelle'),punti_ferita:44,pf_attuali:43,bacche_benefiche_gioco:{version:1,serial:1,batches:[{id:1,quantity:7,remaining:14400,level:1,life:true,per:4}],last:null}};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(base);return <GoodberryPanel attrs={a} refs={[]} onChange={p=>{change(p);set(v=>({...v,...p}));}}/>}
 const label=title=>[...host.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(title))?.querySelector('input,select');
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));});};
 const button=title=>[...host.querySelectorAll('button')].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button('MANGIA UNA BACCA · AZIONE').click());expect(change.mock.calls[0][0]).toMatchObject({turno_gioco:{action:true},bacche_benefiche_gioco:{last:{amount:4,restored:1},batches:[{quantity:6}]}});expect(button('MANGIA UNA BACCA · AZIONE').disabled).toBe(true);
  await set(label('Creatura effettiva'),'Alleato');await set(label('Bacche consegnate'),'2');await act(async()=>label('Consegna avvenuta').click());await act(async()=>button('REGISTRA CONSEGNA').click());expect(change.mock.calls[1][0]).toMatchObject({bacche_benefiche_gioco:{last:{kind:'transfer',target:'Alleato',quantity:2,amount:0,per:4},batches:[{quantity:4}]}});expect(change.mock.calls[1][0]).not.toHaveProperty('pf_attuali');
 }finally{await act(async()=>root.unmount());host.remove();}
});
