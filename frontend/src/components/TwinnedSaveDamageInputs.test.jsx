import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import TwinnedSaveDamageInputs from './TwinnedSaveDamageInputs';
import {twinnedSaveDamagePlan} from '@/lib/twinnedSaveDamage';
import {multiclassComposition} from '@/lib/classFeatures';
global.IS_REACT_ACT_ENVIRONMENT=true;
const pick=(host,n,i=0)=>[...host.querySelectorAll('label')].filter(l=>l.textContent.trim().startsWith(n))[i]?.querySelector('input,select');
const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
test('two distinct saving throws render only one shared dice set, then show full and half damage',async()=>{
 const spell={id:'whisper',type:'spell',name:'Sussurri Dissonanti',source:{edition:'2014'},attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:'18 metri',tiro_salvezza:'saggezza',bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:false,tipi_danno:['psichico'],danno_dadi_verificati:{count:3,sides:6,up:1,mode:'save',saveSuccess:'half',fixed:0}}};
 const catalog={edition:'2014',baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:1,classes:['bard'],coreIndexed:true}]},attrs={...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Bardo',livello:3}]),regolamento:'2014',for:12,des:12,cos:14,int:12,sag:16,car:18,incantesimi:[{nome:spell.name,classe_incantatrice:'bard',livello_incantesimo:1,card_id:spell.id}]},options={catalog,metamagic:'twinned'},plan=twinnedSaveDamagePlan(attrs,spell,1,options);
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 function Harness(){const [v,setValue]=useState(null);return <TwinnedSaveDamageInputs plan={plan} attrs={attrs} card={spell} value={v} options={options} onChange={x=>{change(x);setValue(x);}}/>}
 try{await act(async()=>root.render(<Harness/>));await set(pick(host,'Nome della creatura'),'Orco uno');await set(pick(host,'Distanza (m)'),18);await set(pick(host,'Primo d20'),8);await set(pick(host,'Modificatore TS'),3);await set(pick(host,'Nome della creatura',1),'Orco due');await set(pick(host,'Distanza (m)',1),18);await set(pick(host,'Primo d20',1),15);await set(pick(host,'Modificatore TS',1),2);expect([...host.querySelectorAll('label')].filter(l=>l.textContent.trim().startsWith('d6 ·'))).toHaveLength(3);await set(pick(host,'d6 · 1'),6);await set(pick(host,'d6 · 2'),3);await set(pick(host,'d6 · 3'),4);expect(host.querySelector('[data-testid="twinned-save-damage-preview"]').textContent).toContain('Orco uno: 13 · Orco due: 6');await set(pick(host,'Distanza (m)',1),19);expect(host.querySelector('[data-testid="twinned-save-damage-preview"]')).toBeNull();}finally{await act(async()=>root.unmount());host.remove();}
});
