import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import EldritchBeamInputs from './EldritchBeamInputs';
import {eldritchBeamPlan} from '@/lib/eldritchBeams';
import {chooseRangerEnemy} from '@/lib/rangerExploration';
global.IS_REACT_ACT_ENVIRONMENT=true;
const pick=(host,n)=>[...host.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(n))?.querySelector('input,select');
const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
test('real four-ray UI exposes Ranger Foe Slayer once, changes one miss to hit, and records the shared calculation',async()=>{
 const source={edition:'2014'},card={id:'beam',type:'spell',name:'Deflagrazione Occulta',attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',gittata:'36 m',scuola:'Invocazione',attacco_incantesimo:'ranged',tipi_danno:['forza'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack',per:'beam'}}},catalog={edition:'2014',baseSpells:[{...card,source}],baseSpellAccess:[{name:card.name,spellLevel:0,classes:['warlock'],coreIndexed:true}]};
 const a={classe:'Ranger',livello:20,regolamento:'2014',for:14,des:16,cos:14,int:12,sag:18,car:18,punti_ferita:100,pf_attuali:85,talenti:[{nome:'Iniziato Alla Magia',automazione:'magic-initiate',classe_talento:'warlock',trucchetti_talento:[{name:card.name,level:0,id:card.id}]}]},attrs={...a,...chooseRangerEnemy(a,{type:'undead'})},options={catalog},plan=eldritchBeamPlan(attrs,card,options),host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [v,setValue]=useState(null);return <EldritchBeamInputs plan={plan} attrs={attrs} card={card} options={options} value={v} onChange={setValue}/>;}
 try{await act(async()=>root.render(<Harness/>));await act(async()=>host.querySelector('input[type="checkbox"]').click());const row=i=>[...host.querySelectorAll('b')].find(x=>x.textContent===`Raggio ${i}`).parentElement;
 for(let i=1;i<=4;i++){const q=row(i);await set(pick(q,'Bersaglio'),'Creatura '+i);await set(pick(q,'Distanza (m)'),30);await set(pick(q,'CA effettiva'),15);await set(pick(q,'d20'),[2,8,1,8][i-1]);}
 const f=row(1).querySelector('[data-testid="foe-slayer"]');await set(pick(f,'Applica il modificatore'),'attack');await set(pick(f,'Tipo o razza'),JSON.stringify(['undead','']));expect(pick(row(2).querySelector('[data-testid="foe-slayer"]'),'Applica il modificatore').disabled).toBe(true);await set(pick(row(1),'d10 forza 1'),5);await set(pick(row(2),'d10 forza 1'),6);await set(pick(row(4),'d10 forza 1'),4);expect(host.querySelector('[data-testid="eldritch-beams-result"]').textContent).toContain('15');expect(row(1).textContent).toContain('12 → 16');}finally{await act(async()=>root.unmount());host.remove();}
});
