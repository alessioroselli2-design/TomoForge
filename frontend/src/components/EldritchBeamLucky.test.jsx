import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import EldritchBeamInputs from './EldritchBeamInputs';
import {eldritchBeamPlan} from '@/lib/eldritchBeams';
import {classFeatures,adjustClassPool} from '@/lib/classFeatures';
global.IS_REACT_ACT_ENVIRONMENT=true;
const pick=(host,n)=>[...host.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(n))?.querySelector('input,select');
const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
test('real ray picker uses independent Lucky dice and disables other rays when the shared pool is exhausted',async()=>{
 const source={edition:'2014'},card={id:'beam',type:'spell',name:'Deflagrazione Occulta',attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',gittata:'36 m',scuola:'Invocazione',attacco_incantesimo:'ranged',tipi_danno:['forza'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack',per:'beam'}}},catalog={edition:'2014',baseSpells:[{...card,source}],baseSpellAccess:[{name:card.name,spellLevel:0,classes:['warlock'],coreIndexed:true}]};
 let attrs={classe:'Warlock',livello:11,regolamento:'2014',car:18,cos:14,punti_ferita:50,pf_attuali:50,trucchetti:[card.name],talenti:['Fortunato'],suppliche_conosciute:['agonizing']};attrs={...attrs,...adjustClassPool(attrs,classFeatures(attrs).find(f=>f.id==='lucky'),2)};const options={catalog},plan=eldritchBeamPlan(attrs,card,options),host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [v,setValue]=useState(null);return <EldritchBeamInputs plan={plan} attrs={attrs} card={card} options={options} value={v} onChange={setValue}/>;}
 try{await act(async()=>root.render(<Harness/>));await act(async()=>host.querySelector('input[type="checkbox"]').click());const row=i=>[...host.querySelectorAll('b')].find(x=>x.textContent===`Raggio ${i}`).parentElement;
 for(let i=1;i<=3;i++){const q=row(i);await set(pick(q,'Bersaglio'),'Creatura '+i);await set(pick(q,'Distanza (m)'),30);await set(pick(q,'CA effettiva'),15);await set(pick(q,'d20'),[2,1,1][i-1]);}
 const f=row(1).querySelector('[data-testid="eldritch-lucky"]');await act(async()=>f.querySelector('input[type="checkbox"]').click());expect(row(2).querySelector('[data-testid="eldritch-lucky"] input[type="checkbox"]').disabled).toBe(true);await set(pick(f,'d20 Fortunato'),10);await set(pick(row(1),'d10 forza 1'),6);expect(host.querySelector('[data-testid="eldritch-beams-result"]').textContent).toContain('10');
 }finally{await act(async()=>root.unmount());host.remove();}
});
