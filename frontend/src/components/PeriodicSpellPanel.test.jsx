import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import PeriodicSpellPanel from './PeriodicSpellPanel';
import {sandboxMultiCharacter} from '@/lib/classSandbox';
import {activateSpell} from '@/lib/characterLivingCards';
import {rollCosmicOmen,applyCosmicOmen} from '@/lib/starryForm';
global.IS_REACT_ACT_ENVIRONMENT=true;
const pick=(host,n)=>[...host.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(n))?.querySelector('input,select');
const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
test('real periodic Moonbeam UI attaches the declared Omen, autofills the named target and uses the original DC and damage dice',async()=>{
 const source={edition:'2014'},moon={id:'moon',type:'spell',name:'Bagliore Lunare',source,attributes:{livello:2,tempo_lancio:'1 azione',durata:'1 minuto',concentrazione:'Sì',classi:'Druido',danno_periodico_verificato:{fixed:0,count:2,sides:10,up:1,mode:'save',saveSuccess:'half',triggers:['start','enter'],damageTypes:['radioso'],save:'costituzione',move:{action:'action',meters:18,later:true},shapechanger:true}}},catalog={edition:'2014',subclasses:[{name:'Circolo delle Stelle',parent:'Druido',source}],baseSpells:[moon]};
 let attrs={...sandboxMultiCharacter([{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Guerriero',livello:1}]),sag:18,incantesimi:[{nome:moon.name,classe_incantatrice:'druid',livello_incantesimo:2}]};
 attrs={...attrs,...activateSpell(attrs,moon,{catalog,id:'moon-effect',slot:attrs.slot_incantesimi.findIndex(r=>r.livello===3)})};
 attrs={...attrs,...rollCosmicOmen(attrs,3,[],catalog)};attrs={...attrs,...applyCosmicOmen(attrs,{event:'save',target:'visible',name:'Orco',distance:6,roll:3,beforeRoll:true},[],catalog).patch};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();
 function Harness(){const [a,setA]=useState(attrs);return <PeriodicSpellPanel attrs={a} effect={a.effetti_attivi[0]} catalog={catalog} refs={[]} onChange={p=>{updates(p);setA(old=>({...old,...p}));}}/>}
 try{await act(async()=>root.render(<Harness/>));await set(pick(host,'Evento reale'),'start');const toggle=host.querySelector('[data-testid="cosmic-omen-save-spell"] input[type="checkbox"]');expect(toggle).toBeTruthy();await act(async()=>toggle.click());expect(pick(host,'Creatura soggetta al danno').value).toBe('Orco');expect(pick(host,'Esito del tiro salvezza')).toBeUndefined();await set(pick(host,'Totale reale del tiro senza Presagio'),16);expect(host.querySelector('[data-testid="cosmic-omen-save-preview"]').textContent).toContain('TS 13 / CD 15');await set(pick(host,'d10 · 1'),3);await set(pick(host,'d10 · 2'),4);await set(pick(host,'d10 · 3'),5);expect(host.textContent).toContain('Orco: 12 danni');const button=[...host.querySelectorAll('button')].find(b=>b.textContent.includes('REGISTRA DANNO DELL’EFFETTO'));expect(button.disabled).toBe(false);await act(async()=>button.click());expect(updates).toHaveBeenCalledTimes(1);expect(updates.mock.calls[0][0]).toMatchObject({presagio_cosmico_gioco:{last:{applied:{via:'table',before:16,total:13}}},turno_gioco:{reaction:true,periodicDamage:[{target:'Orco',total:12,outcome:'failure'}]}});expect(updates.mock.calls[0][0].slot_incantesimi).toBeUndefined();}
 finally{await act(async()=>root.unmount());host.remove();}
});
