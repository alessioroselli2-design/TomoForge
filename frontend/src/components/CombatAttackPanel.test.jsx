import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import CombatAttackPanel from './CombatAttackPanel';
import {sandboxCharacter} from '@/lib/classSandbox';
import {toast} from 'sonner';

global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock('sonner',()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const source={edition:'2014',title:'Manuale'};
const catalog={edition:'2014',classes:[{name:'Ladro',source,progression:[{level:1,label:'Attacco Furtivo'}]}],weapons:[{name:'Stocco',id:'stocco',source,category:'guerra_mischia',finesse:true,properties:'Accurata'}]};

it('records a physical attack with the chosen Lucky d20 and one spent point',async()=>{
 const attrs={...sandboxCharacter('Ladro',5),talenti:['Fortunato']},onChange=jest.fn();
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.startsWith(prefix))?.querySelector(tag);
 const set=async(element,value)=>{expect(element).toBeTruthy();await act(async()=>{const proto=element.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(element,value);element.dispatchEvent(new Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={catalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  await set(byLabel('Arma','select'),'stocco');
  await set(byLabel('Tipo di tiro','select'),'disadvantage');
  const toggle=byLabel(' Usa 1 punto fortuna','input')??byLabel('Usa 1 punto fortuna','input');
  await act(async()=>toggle.click());
  await set(byLabel('Risultato naturale','input'),'2');
  await set(byLabel('Secondo d20','input'),'20');
  await set(byLabel('d20 aggiuntivo','input'),'9');
  await set(byLabel('Dado da usare','select'),'second');
  await set(byLabel('Esito del tiro','select'),'hit');
  const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');
  expect(button.disabled).toBe(false);
  expect(onChange).not.toHaveBeenCalled();
  await act(async()=>button.click());
  expect(toast.error).not.toHaveBeenCalled();
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0]).toMatchObject({turno_gioco:{attacks:[{naturalRoll:20,outcome:'critical',roll:'disadvantage',luckyUsed:true}]},risorse_gioco:[{nome:'Fortunato',usati:1,totale:3}]});
 }finally{await act(async()=>root.unmount());container.remove();}
});


it('registers an incoming Lucky attack without applying damage or a reaction',async()=>{
 const attrs={...sandboxCharacter('Ladro',5),talenti:['Fortunato'],classe_armatura:'15'},onChange=jest.fn();
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const set=async(prefix,value)=>{const el=Array.from(container.querySelectorAll('label')).find(e=>e.textContent.startsWith(prefix)).querySelector('input');await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={catalog} onChange={onChange}/>));
  await set('d20 effettivo','18');await set('Il tuo d20','4');await set('Bonus al tiro','5');
  expect(container.textContent).toContain('d20 4 · totale 9 · Mancato');
  const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA PUNTO FORTUNA');
  expect(button.disabled).toBe(false);await act(async()=>button.click());
  expect(onChange.mock.calls[0][0]).toMatchObject({risorse_gioco:[{nome:'Fortunato',usati:1,totale:3}]});
  expect(onChange.mock.calls[0][0]).not.toHaveProperty('pf_attuali');expect(onChange.mock.calls[0][0]).not.toHaveProperty('turno_gioco');
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('records the actual failed weapon attack after Divine Soul 2d4 recovery',async()=>{
 const attrs={...sandboxCharacter('Stregone',5,'Anima Divina'),equipaggiamento:['Pugnale']},onChange=jest.fn();
 const localCatalog={edition:'2014',classes:[{name:'Stregone',source,progression:[]}],weapons:[{name:'Pugnale',id:'pugnale',source,category:'semplice_mischia',finesse:true,properties:'Accurata'}]};
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(element,value)=>{expect(element).toBeTruthy();await act(async()=>{const proto=element.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(element,value);element.dispatchEvent(new Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={localCatalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  await set(byLabel('Arma','select'),'pugnale');
  await set(byLabel('Risultato naturale','input'),'7');
  await set(byLabel('Esito del tiro','select'),'miss');
  await act(async()=>byLabel('Applica 2d4','input').click());
  const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');
  expect(button.disabled).toBe(true);
  await set(byLabel('Primo d4','input'),'2');
  await set(byLabel('Secondo d4','input'),'3');
  await set(byLabel('CA effettiva','input'),'16');
  expect(container.textContent).toContain('Totale 13 + 5 = 18 · Colpito');
  expect(button.disabled).toBe(false);expect(onChange).not.toHaveBeenCalled();
  await act(async()=>button.click());expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0]).toMatchObject({turno_gioco:{attacks:[{naturalRoll:7,outcome:'hit',favoredBonus:5,attackTotal:18}]},risorse_gioco:[{nome:'Prescelto dagli Dèi',usati:1,totale:1}]});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('records Swashbuckler actual isolation and Fancy Footwork from a melee attack',async()=>{
 const attrs=sandboxCharacter('Ladro',5,'Spadaccino'),onChange=jest.fn();
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(element,value)=>{expect(element).toBeTruthy();await act(async()=>{const proto=element.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(element,value);element.dispatchEvent(new Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={catalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  await set(byLabel('Arma','select'),'stocco');
  await set(byLabel('Esito del tiro','select'),'hit');
  await set(byLabel('Distanza del bersaglio da te','input'),'1.5');
  await set(byLabel('Altre creature','select'),'no');
  await set(byLabel('Creatura attaccata in mischia','input'),'Goblin');
  const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');
  expect(button.disabled).toBe(false);await act(async()=>button.click());expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0]).toMatchObject({turno_gioco:{attacks:[{mobileTarget:'Goblin',rakishDuel:true,outcome:'hit',roll:'normal'}]}});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('automatically requires Divine Fury dice on the first actual creature hit and persists the permanent choice',async()=>{
 const {applyClassFeature}=require('@/lib/classFeatures');const base={...sandboxCharacter('Barbaro',5,'Cammino Dello Zelota'),equipaggiamento:['Ascia Bipenne']};const attrs={...base,...applyClassFeature(base,'rage')};
 const localCatalog={edition:'2014',classes:[{name:'Barbaro',source,progression:[{level:5,label:'Attacco Extra'}]}],weapons:[{name:'Ascia Bipenne',id:'axe',source,category:'guerra_mischia',damageDice:'1d12',properties:'Pesante, Due Mani',damageType:'tagliente'}]};const updates=jest.fn(),container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={localCatalog} onChange={updates}/>));await act(async()=>container.querySelector('[data-testid="play-attack"]').click());await set(byLabel('Arma','select'),'axe');await set(byLabel('Esito del tiro','select'),'critical');
 const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');expect(button.disabled).toBe(true);expect(container.textContent).toContain('Furia Divina · 2d6 + 2');
 await set(byLabel('Scelta permanente','select'),'radioso');await set(byLabel('Furia Divina d6 · 1','input'),'3');await set(byLabel('Furia Divina d6 · 2','input'),'5');expect(container.textContent).toContain('10 danni radiosi aggiuntivi');expect(button.disabled).toBe(false);await act(async()=>button.click());expect(updates).toHaveBeenCalledTimes(1);expect(updates.mock.calls[0][0]).toMatchObject({furia_divina_tipo:'radioso',turno_gioco:{attacks:[{outcome:'critical',divineFury:{type:'radioso',total:10,bonus:2,rolls:[3,5]}}]}});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('Maestro Duellante actually records the rerolled critical on the single attack',async()=>{
 const attrs=sandboxCharacter('Ladro',17,'Spadaccino'),onChange=jest.fn(),container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(element,value)=>{expect(element).toBeTruthy();await act(async()=>{const proto=element.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(element,value);element.dispatchEvent(new Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={catalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  await set(byLabel('Arma','select'),'stocco');
  await set(byLabel('Risultato naturale','input'),'1');
  await set(byLabel('Esito del tiro','select'),'miss');
  await act(async()=>byLabel('Usa il privilegio','input').click());
  await set(byLabel('Primo nuovo d20','input'),'4');await set(byLabel('Secondo nuovo d20','input'),'20');await set(byLabel('CA effettiva','input'),'18');
  await set(byLabel('Creatura attaccata','input'),'Goblin');
  expect(container.querySelector('[data-testid="master-duelist-result"]').textContent).toContain('Critico');
  const apply=[...container.querySelectorAll('button')].find(b=>b.textContent==='REGISTRA ESITO');
  expect(apply.disabled).toBe(false);await act(async()=>apply.click());
  expect(onChange.mock.calls[0][0]).toMatchObject({turno_gioco:{attacks:[{naturalRoll:20,outcome:'critical',roll:'advantage',masterDuelist:true}]},risorse_gioco:[{id:'tf:master-duelist',usati:1}]});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('turns an actual hit on a surprised creature into a critical and resolves Death Strike before registering',async()=>{
 const attrs=sandboxCharacter('Ladro',17,'Assassino'),onChange=jest.fn();
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(element,value)=>{expect(element).toBeTruthy();await act(async()=>{const proto=element.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(element,value);element.dispatchEvent(new Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={catalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  await set(byLabel('Arma','select'),'stocco');
  await act(async()=>byLabel('Registra lo stato','input').click());
  await set(byLabel('Creatura bersaglio di Assassinare','input'),'Avversario');
  await set(byLabel('Primo turno del bersaglio','select'),'surprised');
  await set(byLabel('Esito del tiro','select'),'hit');
  expect(container.textContent).toContain('Colpo Mortale · TS COS CD 17');
  const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');
  expect(button.disabled).toBe(true);
  await set(byLabel('Totale effettivo del tiro salvezza','input'),'14');
  expect(container.textContent).toContain('TS fallito · raddoppia tutti i danni effettivi');
  expect(button.disabled).toBe(false);await act(async()=>button.click());
  expect(onChange.mock.calls[0][0]).toMatchObject({turno_gioco:{attacks:[{roll:'advantage',outcome:'critical',assassinAttack:{status:'surprised'},deathStrike:{dc:17,multiplier:2}}]}});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('pure Diviner can use detailed attack form to consume Portento before any weapon d20 is rolled',async()=>{
 const {recordPortentDice}=require("@/lib/portent");
 const a={...sandboxCharacter('Mago',6,'Scuola di Divinazione'),equipaggiamento:['Pugnale']},attrs={...a,...recordPortentDice(a,[20,1])},onChange=jest.fn();
 const localCatalog={edition:'2014',classes:[{name:'Mago',source,progression:[]}],weapons:[{name:'Pugnale',id:'pugnale',source,category:'semplice_mischia',finesse:true,properties:'Accurata'}]};
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=prefix=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector('select');
 const set=async(element,value)=>{expect(element).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(element,value);element.dispatchEvent(new Event('change',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={localCatalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  await set(byLabel('Arma'),'pugnale');await set(byLabel('Portento · prima del tiro'),'0');
  expect(container.textContent).toContain('Portento · d20 20');
  const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');
  expect(button.disabled).toBe(false);await act(async()=>button.click());
  expect(onChange.mock.calls[0][0]).toMatchObject({portento_gioco:{spent:[{value:20}]},turno_gioco:{attacks:[{portent:20,outcome:'critical'}]}});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('opens detailed weapon attacks for a Bladesinger even without other conditional class features',async()=>{
 const attrs={...sandboxCharacter('Mago',6,'Canto della Lama'),equipaggiamento:['Stocco']},onChange=jest.fn();
 const localCatalog={edition:'2014',classes:[{name:'Mago',source,progression:[]}],subclasses:[{name:'Canto della Lama',parent:'Mago',source,progression:[{level:6,label:'Attacco Extra'}]}],weapons:catalog.weapons};
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={localCatalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  expect(container.textContent).toContain('REGISTRA ESITO');
  expect(onChange).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());container.remove();}
});

it("records a Redemption capstone miss against the actual creature and not just hits",async()=>{
 const attrs={...sandboxCharacter("Paladino",20),sottoclasse:"Giuramento di Redenzione",equipaggiamento:["Stocco"]},onChange=jest.fn();
 const cat={...catalog,classes:[{name:"Paladino",source,progression:[{level:5,label:"Attacco Extra"}]}]};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(e=>e.textContent.startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={cat} onChange={onChange}/>));
  await act(async()=>host.querySelector('[data-testid="play-attack"]').click());
  await set(label("Arma","select"),"stocco");await set(label("Esito del tiro","select"),"miss");
  const save=[...host.querySelectorAll("button")].find(b=>b.textContent==="REGISTRA ESITO");
  expect(save.disabled).toBe(true);
  await set(label("Creatura bersaglio (Emissario","input"),"Orco");
  expect(save.disabled).toBe(false);
  await act(async()=>save.click());
  expect(onChange.mock.calls[0][0]).toMatchObject({redenzione_gioco:{excluded:["Orco"]},turno_gioco:{attacks:[{outcome:"miss"}]}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

it('records Gathered Swarm through the actual attack panel, once per own turn',async()=>{
 const attrs={classe:"Ranger",sottoclasse:"Custode degli Sciami",livello:11,regolamento:"2014",for:13,des:16,cos:14,int:10,sag:16,car:10,punti_ferita:75,pf_attuali:50,classe_armatura:15,equipaggiamento:["Stocco"]},onChange=jest.fn();
 const rangerCatalog={...catalog,classes:[{name:"Ranger",source,progression:[{level:5,label:"Attacco Extra"}]}]};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent===title);
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={rangerCatalog} onChange={onChange}/>));
  await act(async()=>host.querySelector('[data-testid="play-attack"]').click());
  await set(label("Arma","select"),"stocco");await set(label("Esito del tiro","select"),"hit");
  await set(label("Creatura effettivamente colpita","input"),"Orco");
  await set(label("Sciame","select"),"damage");
  expect(button("REGISTRA ESITO").disabled).toBe(true);
  await set(label("d8 effettivo","input"),7);
  expect(button("REGISTRA ESITO").disabled).toBe(false);await act(async()=>button("REGISTRA ESITO").click());
  expect(onChange.mock.calls[0][0]).toMatchObject({turno_gioco:{attacks:[{gatheredSwarm:{target:"Orco",total:7}}]},ranger_tasha_gioco:{swarmRound:1}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

it('opens detailed attack for a pure Druid with active Symbiotic Entity',async()=>{
 const {activateSymbiotic}=require("@/lib/sporeDruid");
 let attrs={classe:"Druido",sottoclasse:"Circolo delle Spore",livello:6,regolamento:"2014",for:13,des:16,cos:14,int:10,sag:16,car:10,punti_ferita:50,pf_attuali:50,classe_armatura:13,equipaggiamento:["Stocco"]};
 const {nextRound}=require("@/lib/characterLivingCards");attrs={...attrs,...activateSymbiotic(attrs)};attrs={...attrs,...nextRound(attrs)};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={{...catalog,classes:[{name:"Druido",source,progression:[]}]}} onChange={change}/>));
  await act(async()=>host.querySelector('[data-testid="play-attack"]').click());
  await set(label("Arma","select"),"stocco");await set(label("Esito del tiro","select"),"hit");
  expect(host.textContent).toContain("Entità Simbiotica · 1d6 necrotico");await set(label("d6 effettivo 1","input"),4);
  const b=[...host.querySelectorAll("button")].find(b=>b.textContent==="REGISTRA ESITO");expect(b.disabled).toBe(false);await act(async()=>b.click());
  expect(change.mock.calls[0][0].turno_gioco.attacks[0].sporeDamage.total).toBe(4);
 }finally{await act(async()=>root.unmount());host.remove();}
});
