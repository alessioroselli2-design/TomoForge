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

it.each([["hostile",true],["object",false]])('records the real target (%s) when Blessed Strikes replaces Divine Strike',async(target,creature)=>{
 const attrs={...sandboxCharacter('Chierico',8,'Dominio della Vita'),colpi_benedetti_gioco:true,equipaggiamento:['Mazza']},change=jest.fn();
 const localCatalog={edition:'2014',classes:[{name:'Chierico',source,progression:[]}],weapons:[{name:'Mazza',id:'mace',source,category:'semplice_mischia'}]};
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const label=(title)=>[...container.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector("select");
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("change",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={localCatalog} onChange={change}/>));
  const btn=container.querySelector('[data-testid="play-attack"]');expect(btn.textContent).toMatch(/ATTACCA \(1\)/);
  await act(async()=>btn.click());await set(label("Arma"),"mace");await set(label("Bersaglio reale"),target);await set(label("Esito del tiro"),"hit");
  const save=[...container.querySelectorAll("button")].find(b=>b.textContent==="REGISTRA ESITO");expect(save.disabled).toBe(false);await act(async()=>save.click());
  const patch=change.mock.calls[0][0];expect(patch.turno_gioco.attacks[0]).toMatchObject({outcome:"hit",targetCreature:creature});
  const {blessedStrikeCandidates}=require("@/lib/blessedStrikes");expect(blessedStrikeCandidates({...attrs,...patch})).toHaveLength(creature?1:0);
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('opens the actual detailed attack form for a Cavaliere dell’Eco without unrelated features',async()=>{
 const {manifestEcho}=require('@/lib/echoKnight');
 const base={classe:'Guerriero',sottoclasse:'Cavaliere dell’Eco',livello:5,regolamento:'2014',for:16,des:12,cos:14,punti_ferita:40,pf_attuali:40,equipaggiamento:['Stocco']};
 const attrs={...base,...manifestEcho(base,{distances:[3],visible:true,clear:true})};
 const cat={...catalog,classes:[{name:'Guerriero',source,progression:[{level:5,label:'Attacco Extra'}]}]};
 const onChange=jest.fn(),container=document.createElement('div'),root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.startsWith(prefix))?.querySelector(tag);
 const set=async(element,value)=>{expect(element).toBeTruthy();await act(async()=>{const proto=element.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(element,value);element.dispatchEvent(new Event('input',{bubbles:true}));element.dispatchEvent(new Event('change',{bubbles:true}));});};
 document.body.appendChild(container);try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={cat} onChange={onChange}/>));
  const btn=container.querySelector('[data-testid="play-attack"]');expect(btn.textContent).toBe('ATTACCA (2)');
  await act(async()=>btn.click());expect(byLabel('Origine dell’attacco','select')).toBeTruthy();
  await set(byLabel('Origine dell’attacco','select'),'1');await set(byLabel('Bersaglio dall’Eco','input'),'Orco');await set(byLabel('Distanza effettiva del bersaglio dall’Eco','input'),'1.5');
  const box=Array.from(container.querySelectorAll('label')).find(e=>e.textContent.includes('Bersaglio valido dallo spazio')).querySelector('input');await act(async()=>box.click());
  await set(byLabel('Arma','select'),'stocco');await set(byLabel('Esito del tiro','select'),'hit');
  const record=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');expect(record.disabled).toBe(false);await act(async()=>record.click());
  expect(onChange.mock.calls[0][0].turno_gioco.attacks[0]).toMatchObject({echoOrigin:1,echoTarget:'Orco'});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('base Fighter 11 actually records three individual Extra Attacks even without a fighting style or subclass special privilege',async()=>{
 const attrs={...sandboxCharacter('Guerriero',11),equipaggiamento:['Stocco'],sottoclasse:''},local={...catalog,classes:[{name:'Guerriero',source,progression:[{level:5,label:'Attacco Extra (2 attacchi)'},{level:11,label:'Attacco Extra (3 attacchi)'}]}]},updates=jest.fn();
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=React.useState(attrs);return <CombatAttackPanel attributes={a} sourceRefs={[]} catalog={local} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>;}
 const label=(prefix,tag)=>[...host.querySelectorAll('label')].find(x=>x.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{await act(async()=>root.render(<Harness/>));for(let i=0;i<3;i++){await act(async()=>host.querySelector('[data-testid="play-attack"]').click());await set(label('Arma','select'),'stocco');await set(label('Esito del tiro','select'),'hit');const b=[...host.querySelectorAll('button')].find(x=>x.textContent==='REGISTRA ESITO');expect(b.disabled).toBe(false);await act(async()=>b.click());}expect(updates).toHaveBeenCalledTimes(3);expect(updates.mock.calls[2][0].turno_gioco.attacks).toHaveLength(3);expect(host.querySelector('[data-testid="play-attack"]').disabled).toBe(true);}finally{await act(async()=>root.unmount());host.remove();}
});

it('Focused Aim UI spends actual Ki on a missed attack, corrects the result and opens the infused bonus attack',async()=>{
 const {setMonkOption}=require('@/lib/optionalMonk');let attrs={...sandboxCharacter('Monaco',5),equipaggiamento:['Bastone Ferrato']};attrs={...attrs,...setMonkOption(attrs,'aim',true),...setMonkOption({...attrs,...setMonkOption(attrs,'aim',true)},'fueled',true)};
 const local={edition:'2014',classes:[{name:'Monaco',source,progression:[{level:5,label:'Attacco Extra'}]}],weapons:[{name:'Bastone Ferrato',id:'staff',source,category:'semplice_mischia',damageDice:'1d6',damageType:'contundente'}]};const updates=jest.fn(),host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=React.useState(attrs);return <CombatAttackPanel attributes={a} sourceRefs={[]} catalog={local} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>;}
 const label=(prefix,tag)=>[...host.querySelectorAll('label')].find(x=>x.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{await act(async()=>root.render(<Harness/>));await act(async()=>host.querySelector('[data-testid="play-attack"]').click());await set(label('Arma','select'),'staff');await set(label('Risultato naturale','input'),'2');await set(label('Esito del tiro','select'),'miss');await act(async()=>label('Usa Ki per aumentare il tiro','input').click());await set(label('Punti Ki (1–3)','input'),'3');await set(label('CA effettiva del bersaglio','input'),'12');const b=[...host.querySelectorAll('button')].find(x=>x.textContent==='REGISTRA ESITO');expect(b.disabled).toBe(false);await act(async()=>b.click());expect(updates).toHaveBeenCalledTimes(1);expect(updates.mock.calls[0][0].turno_gioco.attacks[0]).toMatchObject({outcome:'hit',focusedAim:{points:3}});expect(host.textContent).toContain('ATTACCO INFUSO DI KI · ATTACCO BONUS');}finally{await act(async()=>root.unmount());host.remove();}
});

it('Solamnia actual checkbox before attack, critical extra dice and Wisdom save are persisted together',async()=>{
 const attrs={...sandboxCharacter('Guerriero',6,'Campione'),ambientazione_regole:'dragonlance',talenti:['Scudiero di Solamnia',{nome:'Cavaliere della Spada',caratteristica:'sag'}]},onChange=jest.fn();
 const localCatalog={edition:'2014',classes:[{name:'Guerriero',source,progression:[{level:5,label:'Attacco Extra'}]}],weapons:[{name:'Spada Lunga',id:'sword',source,category:'guerra_mischia',damageDice:'1d8',damageType:'tagliente',properties:'Versatile (1d10)'}]};
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={localCatalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  await set(byLabel('Arma','select'),'sword');
  await act(async()=>byLabel('Colpo Preciso · vantaggio','input').click());
  await set(byLabel('Esito del tiro','select'),'critical');
  await set(byLabel('Colpo Preciso d8 1','input'),'4');await set(byLabel('Colpo Preciso d8 2','input'),'6');
  await act(async()=>byLabel('Colpo Demoralizzante (TS','input').click());
  await set(byLabel('Creatura colpita','input'),'Orco');await set(byLabel('Totale TS Saggezza','input'),'7');
  const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');expect(button.disabled).toBe(false);await act(async()=>button.click());
  expect(onChange).toHaveBeenCalledTimes(1);expect(onChange.mock.calls[0][0].turno_gioco.attacks[0]).toMatchObject({roll:'advantage',solamniaPrecise:{damage:10,spent:true},solamniaSword:{target:'Orco',success:false}});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('automatically exposes the separate Improved Smite dice after a Paladin 11 critical and records them without a slot',async()=>{
 const attrs={...sandboxCharacter('Paladino',11,'Giuramento di Devozione'),equipaggiamento:['Spada lunga']},onChange=jest.fn();
 const cat={edition:'2014',classes:[{name:'Paladino',source,progression:[{level:5,label:'Attacco Extra'}]}],weapons:[{name:'Spada lunga',id:'sword',source,category:'guerra_mischia',damageDice:'1d8',damageType:'tagliente'}]};
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={cat} onChange={onChange}/>));await act(async()=>container.querySelector('[data-testid="play-attack"]').click());await set(byLabel('Arma','select'),'sword');await set(byLabel('Esito del tiro','select'),'critical');
  expect(container.querySelector('[data-testid="improved-divine-smite"]').textContent).toContain('2d8 radioso');const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');
  await set(byLabel('d8 Punizione Migliorata · 1','input'),'4');expect(button.disabled).toBe(true);await set(byLabel('d8 Punizione Migliorata · 2','input'),'7');expect(button.disabled).toBe(false);await act(async()=>button.click());expect(onChange).toHaveBeenCalledTimes(1);expect(onChange.mock.calls[0][0]).toMatchObject({turno_gioco:{attacks:[{outcome:'critical',improvedSmite:{dice:2,rolls:[4,7],total:11,type:'radioso'}}]}});expect(onChange.mock.calls[0][0]).not.toHaveProperty('slot_incantesimi');
 }finally{await act(async()=>root.unmount());container.remove();}
});
it('actually calculates Stars Druid weapon attack with precommitted Cosmic Omen and real AC',async()=>{
 const {rollCosmicOmen,applyCosmicOmen}=require('@/lib/starryForm');
 const base={...sandboxCharacter('Druido',6,'Circolo delle Stelle'),for:14,equipaggiamento:['Bastone Ferrato']};
 const c={edition:'2014',classes:[{name:'Druido',source,progression:[]}],subclasses:[{name:'Circolo delle Stelle',parent:'Druido',source}],weapons:[{name:'Bastone Ferrato',id:'staff',source,category:'semplice_mischia',damageDice:'1d6',damageType:'contundente',properties:'Versatile (1d8)'}]};
 const b={...base,...rollCosmicOmen(base,4,[],c)},attrs={...b,...applyCosmicOmen(b,{event:'attack',target:'self',roll:3,beforeRoll:true},[],c).patch},onChange=jest.fn(),container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.startsWith(prefix))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={c} onChange={onChange}/>));await act(async()=>container.querySelector('[data-testid="play-attack"]').click());await set(byLabel('Arma','select'),'staff');await set(byLabel('Risultato naturale','input'),'9');await set(byLabel('Bersaglio del colpo','input'),'Guardia');await set(byLabel('CA effettiva del bersaglio','input'),'17');
  expect(container.querySelector('[data-testid="cosmic-omen-weapon-preview"]').textContent).toContain('17 contro CA 17: colpito');expect(byLabel('Esito del tiro','select').disabled).toBe(true);
  const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');expect(button.disabled).toBe(false);await act(async()=>button.click());expect(onChange).toHaveBeenCalledTimes(1);expect(onChange.mock.calls[0][0]).toMatchObject({presagio_cosmico_gioco:{last:{applied:{via:'sheet',total:17}}},turno_gioco:{attacks:[{outcome:'hit',omenModifier:3,omenAC:17,omenTarget:'Guardia'}]}});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('opens real attack facts for an Artificer multiclass even without imported Extra Attack progression',async()=>{
 const {multiclassComposition}=require('@/lib/classFeatures');
 const attrs={...multiclassComposition([{classe:'Artefice',livello:9,sottoclasse:'Fabbro da Battaglia'},{classe:'Warlock',livello:3}]),regolamento:'2014',for:14,des:16,cos:14,int:18,car:16,punti_ferita:80,pf_attuali:50,equipaggiamento:[{nome:'Spada Lunga',magico:true}]};
 const sword={name:'Spada Lunga',id:'s',source,category:'guerra_mischia',damageDice:'1d8',damageType:'tagliente'},cat={edition:'2014',classes:[{name:'Artefice',source,progression:[]}],subclasses:[{name:'Fabbro da Battaglia',parent:'Artefice',source,progression:[]}],weapons:[sword]};
 const onChange=jest.fn(),container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const byLabel=(prefix,tag)=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.startsWith(prefix))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={cat} onChange={onChange}/>));await act(async()=>container.querySelector('[data-testid="play-attack"]').click());expect(onChange).not.toHaveBeenCalled();await set(byLabel('Arma','select'),'s');await set(byLabel('Creatura colpita dall’arma magica','input'),'Orco');await set(byLabel('Esito del tiro','select'),'critical');const btn=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');expect(btn.disabled).toBe(false);await act(async()=>btn.click());expect(onChange.mock.calls[0][0].turno_gioco.attacks[0]).toMatchObject({magicalAttack:true,smithTarget:'Orco',outcome:'critical'});}finally{await act(async()=>root.unmount());container.remove();}
});

it.each([['Chierico','Dominio della Morte',2],['Chierico','Dominio della Tempesta',6],['Warlock','Il Genio',1],['Warlock','Il Non Morto',1],['Warlock',"L’Imperituro",1],['Guerriero','Arciere Arcano',3],['Guerriero','Cavaliere Errante',3],['Guerriero','Cavaliere Runico',3],['Guerriero','Guerriero Psionico',3]])('keeps detailed attack registration for %s / %s at class level %i without unrelated prerequisites',async(classe,sottoclasse,livello)=>{
 const attrs={classe,sottoclasse,livello,regolamento:'2014',for:16,des:16,cos:14,int:16,sag:16,car:16,punti_ferita:50,pf_attuali:50,equipaggiamento:['Mazza']};
 const cat={edition:'2014',classes:[{name:classe,source,progression:[]}],subclasses:[{name:sottoclasse,parent:classe,source,progression:[]}],weapons:[{name:'Mazza',id:'m',source,category:'semplice_mischia',damageDice:'1d6',damageType:'contundente'}]};
 const onChange=jest.fn(),container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 try{await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={cat} onChange={onChange}/>));await act(async()=>container.querySelector('[data-testid="play-attack"]').click());expect(onChange).not.toHaveBeenCalled();expect(Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO')).toBeTruthy();}finally{await act(async()=>root.unmount());container.remove();}
});

it('records the real object target for Battle Master so creature-only maneuvers cannot be offered',async()=>{
 const attrs={...sandboxCharacter('Guerriero',3,'Maestro di Battaglia'),equipaggiamento:['Mazza'],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{'battle-maneuvers':['trip','grapple-strike','precision']},short:false,long:false}},onChange=jest.fn();
 const localCatalog={edition:'2014',classes:[{name:'Guerriero',source,progression:[]}],subclasses:[{name:'Maestro di Battaglia',parent:'Guerriero',source,progression:[{level:3,label:'Superiorità in Combattimento'}]}],featureInventory:[{name:'Colpo Afferrante',parent:'Guerriero',subclass:'Maestro di Battaglia',source:{edition:'2014',title:'Calderone Omnicomprensivo di Tasha',page:43}}],weapons:[{name:'Mazza',id:'mace',source,category:'semplice_mischia',damageDice:'1d6'}]};
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 const label=prefix=>Array.from(container.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector('select');
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('change',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={localCatalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  await set(label('Arma'),'mace');await set(label('Bersaglio reale'),'object');await set(label('Esito del tiro'),'hit');
  const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='REGISTRA ESITO');
  expect(button.disabled).toBe(false);await act(async()=>button.click());expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0].turno_gioco.attacks[0]).toMatchObject({outcome:'hit',targetCreature:false,hostileTarget:false});
 }finally{await act(async()=>root.unmount());container.remove();}
});

it('opens detailed attack even for one attack when the worn propulsion armor supplies a gauntlet',async()=>{
 const {multiclassComposition}=require('@/lib/classFeatures');
 const key='armatura a propulsione arcana',armor={card_id:'armor',name:'Mezza Armatura',type:'armor'};
 const attrs={...multiclassComposition([{classe:'Guerriero',livello:2},{classe:'Artefice',livello:14,sottoclasse:'Alchimista'}]),for:16,des:14,cos:14,int:18,sag:12,car:10,punti_ferita:80,pf_attuali:80,classe_armatura:16,equipaggiamento_attivo:{armor},infusioni_artefice:{version:1,known:[key],active:[{key,target:armor.card_id,item:armor.name,name:'Armatura a Propulsione Arcana',attune:true,attuned:true}],replacedAt:0}};
 const localCatalog={edition:'2014',classes:[{name:'Guerriero',source,progression:[]}],weapons:[]},onChange=jest.fn(),container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 try{
  await act(async()=>root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={localCatalog} onChange={onChange}/>));
  await act(async()=>container.querySelector('[data-testid="play-attack"]').click());
  expect(onChange).not.toHaveBeenCalled();expect(container.querySelector('option[value="tf:propulsion-gauntlet"]')).not.toBeNull();
 }finally{await act(async()=>root.unmount());container.remove();}
});
