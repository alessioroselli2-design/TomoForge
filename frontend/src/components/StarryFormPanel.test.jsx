import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import StarryFormPanel from './StarryFormPanel';
import {sandboxCharacter} from '@/lib/classSandbox';
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock('sonner',()=>({toast:{error:jest.fn()}}));
test('level six actual Cosmic Omen panel requires prior timing and named visible target, persists modifier and reaction',async()=>{
 const base=sandboxCharacter('Druido',6,'Circolo delle Stelle'),catalog={edition:'2014',subclasses:[{name:'Circolo delle Stelle',parent:'Druido',source:{edition:'2014'}}]},host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(base);return <StarryFormPanel attributes={a} sourceRefs={[]} catalog={catalog} onChange={p=>{change(p);set(v=>({...v,...p}));}}/>}
 const panel=()=>host.querySelector('[data-testid="cosmic-omen"]'),label=title=>[...panel().querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(title))?.querySelector('input,select');
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 const button=title=>[...panel().querySelectorAll('button')].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<Harness/>));await set(label('Risultato d6'),'4');await act(async()=>button('REGISTRA PRESAGIO').click());await set(label('Tiro da modificare'),'save');await set(label('Bersaglio'),'visible');await set(label('Creatura effettiva visibile'),'Alleato');await set(label('Distanza in metri'),'9');await set(label('Risultato d6'),'3');expect(button('APPLICA PRIMA DEL TIRO').disabled).toBe(true);
  await act(async()=>label('La creatura deve ancora effettuare').click());expect(button('APPLICA PRIMA DEL TIRO').disabled).toBe(false);await act(async()=>button('APPLICA PRIMA DEL TIRO').click());expect(change.mock.calls[1][0]).toMatchObject({turno_gioco:{reaction:true},presagio_cosmico_gioco:{last:{name:'Alleato',modifier:3,beforeRoll:true}}});expect(panel().querySelector('[data-testid="cosmic-omen-last"]').textContent).toContain('+3');expect(button('APPLICA PRIMA DEL TIRO').disabled).toBe(true);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test('declared incoming Omen resolves the opponent attack using current equipped AC and persists the actual miss',async()=>{
 const {rollCosmicOmen,applyCosmicOmen}=require('@/lib/starryForm');
 const catalog={edition:'2014',subclasses:[{name:'Circolo delle Stelle',parent:'Druido',source:{edition:'2014'}}]},dyn={enabled:true,status:'ready',hasActive:true,ac:16};let base={...sandboxCharacter('Druido',6,'Circolo delle Stelle'),classe_armatura:13};base={...base,...rollCosmicOmen(base,3,[],catalog)};base={...base,...applyCosmicOmen(base,{event:'attack',target:'visible',name:'Orco',distance:6,roll:3,beforeRoll:true},[],catalog).patch};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [a,set]=useState(base);return <StarryFormPanel attributes={a} sourceRefs={[]} catalog={catalog} dynamic={dyn} onChange={p=>{change(p);set(v=>({...v,...p}));}}/>}
 const pick=(host,n)=>[...host.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(n))?.querySelector('input,select');
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));});};
 try{await act(async()=>root.render(<Harness/>));const q=host.querySelector('[data-testid="cosmic-omen-incoming"]');expect(q).toBeTruthy();expect(q.textContent).toContain('CA 16');await set(pick(q,'d20 effettivo'),10);await set(pick(q,'Totale reale prima del Presagio'),17);expect(q.querySelector('[data-testid="cosmic-omen-incoming-result"]').textContent).toContain('17 → 14 contro CA 16: mancato');await act(async()=>q.querySelector('button').click());expect(change).toHaveBeenCalledTimes(1);expect(change.mock.calls[0][0].presagio_cosmico_gioco.last.applied.incoming).toMatchObject({outcome:'miss',ac:16});expect(host.querySelector('[data-testid="cosmic-omen-last"]').textContent).toContain('non registrare danni');}
 finally{await act(async()=>root.unmount());host.remove();}
});
