import React,{act} from "react";
import {createRoot} from "react-dom/client";
import MulticlassLevelUpPanel from "./MulticlassLevelUpPanel";
import {sandboxMultiCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/useClassPlayCatalog",()=>()=>({data:null,status:"idle"}));
test("selecting Lore Bard at class level 3 requires all three new skill choices before review/save",async()=>{
 const attrs={...sandboxMultiCharacter([{classe:"Bardo",livello:2},{classe:"Guerriero",livello:2}]),competenze:["Percezione"],abilita:["Storia"]};
 const catalog={edition:"2014",classes:[],subclasses:[{name:"Collegio della Sapienza",parent:"Bardo",source:{edition:"2014",title:"Manuale"}}]};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),save=jest.fn();
 const byTest=id=>host.querySelector('[data-testid="'+id+'"]');
 const label=prefix=>Array.from(host.querySelectorAll("label")).find(e=>e.textContent.startsWith(prefix));
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("change",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<MulticlassLevelUpPanel card={{attributes:attrs}} demo demoCatalog={catalog} onSave={save} onCancel={()=>{}}/>));
  await set(byTest("multiclass-level-choice"),"Bardo");await set(byTest("multiclass-level-subclass"),"Collegio della Sapienza");
  expect(byTest("review-multi-level").disabled).toBe(true);
  expect(label("Competenza 1").querySelector("select").textContent).not.toContain("Percezione");
  expect(label("Competenza 1").querySelector("select").textContent).not.toContain("Storia");
  await set(label("Competenza 1").querySelector("select"),"Arcano");
  expect(label("Competenza 2").querySelector("select").textContent).not.toContain("Arcano");
  await set(label("Competenza 2").querySelector("select"),"Natura");await set(label("Competenza 3").querySelector("select"),"Indagare");
  expect(byTest("review-multi-level").disabled).toBe(false);await act(async()=>byTest("review-multi-level").click());
  expect(host.textContent).toContain("Nuove competenze: Arcano · Natura · Indagare");
  await act(async()=>byTest("confirm-multi-level").click());expect(save).toHaveBeenCalledTimes(1);expect(save.mock.calls[0][0].competenze).toEqual(["Percezione","Arcano","Natura","Indagare"]);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("entering Bard as a second class requires one skill and one musical instrument and saves only legal grants",async()=>{
 const attrs={classe:"Mago",livello:4,sottoclasse:"Scuola di Invocazione",regolamento:"2014",for:14,des:14,cos:14,int:16,sag:14,car:16,punti_ferita:25,pf_attuali:18,competenze:["Arcano"],strumenti:"Flauto"};
 const catalog={edition:"2014",classes:[],subclasses:[]};
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),save=jest.fn();
 const byTest=id=>host.querySelector('[data-testid="'+id+'"]');
 const label=prefix=>Array.from(host.querySelectorAll("label")).find(e=>e.textContent.startsWith(prefix));
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("change",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<MulticlassLevelUpPanel card={{attributes:attrs}} demo demoCatalog={catalog} onSave={save} onCancel={()=>{}}/>));
  await set(byTest("multiclass-level-choice"),"Bardo");
  expect(byTest("review-multi-level").disabled).toBe(true);
  expect(label("Nuova competenza").querySelector("select").textContent).not.toContain("Arcano");
  expect(Array.from(label("Nuovo strumento").querySelector("select").options).map(o=>o.value)).not.toContain("Flauto");
  await set(label("Nuova competenza").querySelector("select"),"Persuasione");
  expect(byTest("review-multi-level").disabled).toBe(true);
  await set(label("Nuovo strumento").querySelector("select"),"Liuto");
  expect(byTest("review-multi-level").disabled).toBe(false);await act(async()=>byTest("review-multi-level").click());
  await act(async()=>byTest("confirm-multi-level").click());
  expect(save.mock.calls[0][0]).toMatchObject({competenze:["Arcano","Persuasione"],strumenti:"Flauto, Liuto",competenze_armature:["Armature leggere"]});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("optional Tasha cantrip replacement belongs only to the class receiving its ASI and appears in review",async()=>{
 const attrs={...sandboxMultiCharacter([{classe:'Druido',livello:3,sottoclasse:'Circolo delle Stelle'},{classe:'Chierico',livello:3,sottoclasse:'Dominio della Vita'}]),incantesimi:[{nome:'Produrre Fiamma',reference_id:'fire',classe_incantatrice:'druid',livello_incantesimo:0},{nome:'Guida',reference_id:'guide',classe_incantatrice:'cleric',livello_incantesimo:0}]};
 const src={edition:'2014'},spell=(id,name)=>({id:`reference:${id}`,name,reference_ids:[id],type:'spell',source:src,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea'}});
 const catalog={edition:'2014',classes:[],subclasses:[],baseSpells:[spell('fire','Produrre Fiamma'),spell('guide','Guida'),spell('resist','Resistenza')],baseSpellAccess:[{name:'Produrre Fiamma',spellLevel:0,classes:['druid']},{name:'Guida',spellLevel:0,classes:['cleric','druid']},{name:'Resistenza',spellLevel:0,classes:['cleric','druid']}]};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),save=jest.fn();const get=id=>host.querySelector('[data-testid="'+id+'"]');
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('change',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<MulticlassLevelUpPanel card={{attributes:attrs}} demo demoCatalog={catalog} onSave={save} onCancel={()=>{}}/>));await set(get('multiclass-level-choice'),'Druido');await set(get('ability-advance-mode'),'scores');await set(get('ability-advance-first'),'sag');await set(get('ability-advance-second'),'sag');
  expect([...get('versatile-cantrip-from').options].map(o=>o.textContent)).not.toContain('Guida');await set(get('versatile-cantrip-from'),'0');expect(get('review-multi-level').disabled).toBe(true);await set(get('versatile-cantrip-to'),'resist');expect(get('review-multi-level').disabled).toBe(false);await act(async()=>get('review-multi-level').click());
  expect(host.textContent).toContain('Trucchetto sostituito: Produrre Fiamma → Resistenza');await act(async()=>get('confirm-multi-level').click());expect(save.mock.calls[0][0].incantesimi).toEqual([{nome:'Resistenza',reference_id:'resist',classe_incantatrice:'druid',livello_incantesimo:0},attrs.incantesimi[1]]);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test('actual Bard ASI changes only a Bard-origin expertise and previews the replacement',async()=>{
 const attrs={...sandboxMultiCharacter([{classe:'Bardo',livello:3,sottoclasse:'Collegio della Sapienza'},{classe:'Ladro',livello:2}]),competenze:['Persuasione','Furtività','Arcano'],maestria_abilita:['persuasione','furtivita'],maestria_origini:{persuasione:'bard',furtivita:'rogue'}};
 const catalog={edition:'2014',classes:[],subclasses:[]};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),save=jest.fn();const get=id=>host.querySelector('[data-testid="'+id+'"]');
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('change',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<MulticlassLevelUpPanel card={{attributes:attrs}} demo demoCatalog={catalog} onSave={save} onCancel={()=>{}}/>));await set(get('multiclass-level-choice'),'Bardo');await set(get('ability-advance-mode'),'scores');await set(get('ability-advance-first'),'car');await set(get('ability-advance-second'),'car');
  expect([...get('bard-expertise-from').options].map(o=>o.value)).toEqual(['','persuasione']);
  await set(get('bard-expertise-from'),'persuasione');expect(get('review-multi-level').disabled).toBe(true);
  await set(get('bard-expertise-to'),'Arcano');expect(get('review-multi-level').disabled).toBe(false);
  await act(async()=>get('review-multi-level').click());expect(host.textContent).toContain('Maestria di Bardo sostituita: persuasione → Arcano');
  await act(async()=>get('confirm-multi-level').click());expect(save.mock.calls[0][0]).toMatchObject({maestria_abilita:['arcano','furtivita'],maestria_origini:{arcano:'bard',furtivita:'rogue'}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test('Bard class level replacement excludes Cleric records and higher shared spell tiers, persists exact new spell',async()=>{
 const attrs={...sandboxMultiCharacter([{classe:'Bardo',livello:1},{classe:'Chierico',livello:7}]),incantesimi:[{nome:'Charme su Persone',classe_incantatrice:'bard',livello_incantesimo:1,card_id:'old'},{nome:'Benedizione',classe_incantatrice:'cleric',livello_incantesimo:1,card_id:'cleric'}]};
 const spell=(id,name,livello)=>({id,name,type:'spell',source:{edition:'2014'},attributes:{livello,tempo_lancio:'1 azione',durata:'Istantanea'}});
 const cards=[spell('old','Charme su Persone',1),spell('cleric','Benedizione',1),spell('new','Eroismo',1),spell('higher','Frantumare',2)];
 const catalog={edition:'2014',classes:[],subclasses:[],baseSpells:cards,baseSpellAccess:cards.map(r=>({name:r.name,spellLevel:r.attributes.livello,classes:r.id==='cleric'?['cleric']:['bard'],coreIndexed:true}))};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),save=jest.fn();const get=id=>host.querySelector('[data-testid="'+id+'"]');const input=name=>host.querySelector('[aria-label="'+name+'"]');
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('change',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<MulticlassLevelUpPanel card={{attributes:attrs}} demo demoCatalog={catalog} onSave={save} onCancel={()=>{}}/>));await set(get('multiclass-level-choice'),'Bardo');
  expect([...input('Incantesimo da sostituire').options].map(o=>o.value)).toEqual(['','0']);await set(input('Incantesimo da sostituire'),'0');expect(get('review-multi-level').disabled).toBe(true);
  expect([...input('Nuovo incantesimo conosciuto').options].map(o=>o.value)).toEqual(['','new']);await set(input('Nuovo incantesimo conosciuto'),'new');expect(get('review-multi-level').disabled).toBe(false);await act(async()=>get('review-multi-level').click());
  expect(host.textContent).toContain('Incantesimo conosciuto sostituito: Charme su Persone → Eroismo');await act(async()=>get('confirm-multi-level').click());expect(save.mock.calls[0][0].incantesimi).toEqual([{nome:'Eroismo',classe_incantatrice:'bard',livello_incantesimo:1,preparato:true,card_id:'new'},attrs.incantesimi[1]]);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test('new magic choices are offered at the selected class level, can be combined with a replacement and appear in review',async()=>{
 const attrs={...sandboxMultiCharacter([{classe:'Bardo',livello:1},{classe:'Chierico',livello:7}]),incantesimi:[{nome:'Charme su Persone',classe_incantatrice:'bard',livello_incantesimo:1,card_id:'old'},{nome:'Benedizione',classe_incantatrice:'cleric',livello_incantesimo:1,card_id:'cleric'}]};
 const spell=(id,name,livello)=>({id,name,type:'spell',source:{edition:'2014'},attributes:{livello,tempo_lancio:'1 azione',durata:'Istantanea'}});
 const cards=[spell('old','Charme su Persone',1),spell('cleric','Benedizione',1),spell('new','Eroismo',1),spell('extra','Onda Tonante',1),spell('higher','Frantumare',2)];
 const catalog={edition:'2014',classes:[],subclasses:[],baseSpells:cards,baseSpellAccess:cards.map(r=>({name:r.name,spellLevel:r.attributes.livello,classes:r.id==='cleric'?['cleric']:['bard'],coreIndexed:true}))};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),save=jest.fn();const get=id=>host.querySelector('[data-testid="'+id+'"]');const input=name=>host.querySelector('[aria-label="'+name+'"]');
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('change',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<MulticlassLevelUpPanel card={{attributes:attrs}} demo demoCatalog={catalog} onSave={save} onCancel={()=>{}}/>));await set(get('multiclass-level-choice'),'Bardo');
  await set(input('Incantesimo da sostituire'),'0');await set(input('Nuovo incantesimo conosciuto'),'new');
  const select=input('Nuovi incantesimi conosciuti');expect([...select.options].map(o=>o.value)).toEqual(['','old','extra']);
  await set(select,'extra');const group=get('level-spell-grant-known');await act(async()=>[...group.querySelectorAll('button')].find(x=>x.textContent==='AGGIUNGI SCELTA').click());expect(group.textContent).toContain('1/1');expect(input('Nuovi incantesimi conosciuti')).toBeNull();
  await act(async()=>get('review-multi-level').click());expect(host.textContent).toContain('Nuove scelte di magia: Onda Tonante');await act(async()=>get('confirm-multi-level').click());expect(save.mock.calls[0][0].incantesimi.map(r=>[r.nome,r.classe_incantatrice])).toEqual([['Eroismo','bard'],['Benedizione','cleric'],['Onda Tonante','bard']]);
 }finally{await act(async()=>root.unmount());host.remove();}
});
