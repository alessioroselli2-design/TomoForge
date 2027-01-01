import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import LivingCardsPanel from "./LivingCardsPanel";
import {api} from "@/lib/api";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn()}}));
jest.mock("@/components/TradingCard",()=>({CardFront:({card})=><div>{card.name} originale</div>}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
test("opens collection only on demand, shows the original card and stages a cast and countdown",async()=>{
 const attrs={incantesimi:["Luce stellare"],slot_incantesimi:[{livello:1,totale:2,usati:0}],pf_attuali:"12"};
 const card={type:"spell",id:"a",name:"Luce stellare",attributes:{livello:"1",tempo_lancio:"1 azione",durata:"1 round",concentrazione:"Sì"}};
 api.get.mockResolvedValue({data:[card,{type:"item",id:"x",name:"Oggetto"}]});
 const updates=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));expect(btn).toBeTruthy();await act(async()=>btn.click());};
 try{
  await act(async()=>root.render(<Harness/>));
  expect(api.get).not.toHaveBeenCalled();
  await click("Carte viventi");expect(api.get).not.toHaveBeenCalled();
  await click("GRIMORIO");expect(api.get).toHaveBeenCalledTimes(1);
  await click("Luce stellare");
  await click("MOSTRA CARTA ORIGINALE");expect(host.textContent).toContain("Luce stellare originale");
  expect(host.querySelector('select[aria-label="Durata in gioco"]')).toBeNull();
  expect(host.textContent).toContain("Concentrazione richiesta");
  expect(host.textContent).toContain("1 round");
  expect(host.textContent).not.toContain("Confermo che");
  await click("LANCIA INCANTESIMO");
  expect(updates).toHaveBeenCalledTimes(1);
  expect(updates.mock.calls[0][0].slot_incantesimi[0].usati).toBe(1);
  expect(host.textContent).toContain("Concentrazione:");
  expect(host.textContent).toContain("1 round rimanenti");
  await click("AVANZA DI UN ROUND");
  expect(host.textContent).toContain("Nessun effetto attivo.");
  expect(api.get).toHaveBeenCalledTimes(1);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("a new concentration spell is blocked until the old one is explicitly ended",async()=>{
 const existing={id:"old",kind:"spell",name:"Benedizione",duration_label:"1 minuto",concentration:true,mode:"rounds",remaining_rounds:5,note:""};
 const attrs={incantesimi:["Luce stellare"],slot_incantesimi:[{livello:1,totale:2,usati:0}],pf_attuali:"12",effetti_attivi:[existing]};
 const card={type:"spell",id:"a",name:"Luce stellare",attributes:{livello:"1",tempo_lancio:"1 azione",durata:"1 round",concentrazione:"Sì"}};
 api.get.mockResolvedValue({data:[card]});
 const updates=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const click=async title=>{const btn=button(title);expect(btn).toBeTruthy();await act(async()=>btn.click());};
 try{
  await act(async()=>root.render(<Harness/>));
  await click("Carte viventi");await click("GRIMORIO");await click("Luce stellare");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  expect(host.textContent).toContain("Prima termina la concentrazione su Benedizione");
  expect(updates).not.toHaveBeenCalled();
  await click("TERMINA CONCENTRAZIONE");
  expect(updates.mock.calls[0][0].effetti_attivi).toEqual([]);expect(updates.mock.calls[0][0].slot_incantesimi).toBeUndefined();
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);
  await click("LANCIA INCANTESIMO");
  expect(updates).toHaveBeenCalledTimes(2);
  expect(updates.mock.calls[1][0].slot_incantesimi[0].usati).toBe(1);
  expect(updates.mock.calls[1][0].turno_gioco.action).toBe(true);
  expect(updates.mock.calls[1][0].effetti_attivi).toHaveLength(1);
  expect(updates.mock.calls[1][0].effetti_attivi[0].name).toBe("Luce stellare");
 }finally{await act(async()=>root.unmount());host.remove();}
});


test("domain spells are playable from the verified catalogue without owning or forging a card",async()=>{
 const source={edition:"2014"};
 const card={type:"spell",id:"reference:fire",reference_ids:["fire"],referenceOnly:true,name:"Palla di Fuoco",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
 const catalog={edition:"2014",subclassSpells:[card],spellAccess:[{name:card.name,parent:"Chierico",subclass:"Dominio della Luce",classLevel:5,spellLevel:3,mode:"prepared",source}]};
 const attrs={classe:"Chierico",sottoclasse:"Dominio della Luce",livello:5,regolamento:"2014",pf_attuali:18,incantesimi:[],slot_incantesimi:[{livello:3,totale:2,usati:0}]};
 api.get.mockResolvedValue({data:[]});
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));
  expect(button("Palla di Fuoco")).toBeTruthy();
  await act(async()=>button("Palla di Fuoco").click());
  expect(host.textContent).toContain("Sempre preparato");
  expect(button("AGGIUNGI AL GRIMORIO")).toBeUndefined();
  expect(button("MOSTRA CARTA ORIGINALE")).toBeUndefined();
  await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0].slot_incantesimi[0].usati).toBe(1);
  expect(updates.mock.calls[0][0].incantesimi).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});


test("a wizard can keep a spell in the book without preparing it or creating a collection card",async()=>{
 const card={type:"spell",id:"reference:magic",reference_ids:["magic"],referenceOnly:true,name:"Dardo Incantato",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",scuola:"Invocazione"}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:["wizard","sorcerer"],coreIndexed:true}]};
 const attrs={classe:"Mago",livello:1,int:16,regolamento:"2014",pf_attuali:18,incantesimi:[],slot_incantesimi:[{livello:1,totale:2,usati:0}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));
  const filter=host.querySelector('input[type="checkbox"]');
  await act(async()=>filter.click());
  await act(async()=>button("Dardo Incantato").click());
  await act(async()=>button("AGGIUNGI SOLO AL LIBRO").click());
  expect(updates.mock.calls[0][0].incantesimi[0]).toMatchObject({preparato:false,origine_libro:"livello",reference_id:"magic"});
  expect(button("LANCIA INCANTESIMO")).toBeUndefined();
  await act(async()=>button("PREPARA INCANTESIMO").click());
  expect(button("LANCIA INCANTESIMO")).toBeTruthy();
  await act(async()=>button("RIMUOVI DALLA PREPARAZIONE").click());
  expect(updates.mock.calls[2][0].incantesimi[0].preparato).toBe(false);
  expect(button("PREPARA INCANTESIMO")).toBeTruthy();
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("ritual casting from the verified catalogue remains available with no ordinary slots",async()=>{
 const card={type:"spell",id:"reference:detect",reference_ids:["detect"],referenceOnly:true,name:"Individuazione del Magico",attributes:{livello:1,tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"Sì",rituale:true}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:["cleric"],coreIndexed:true}]};
 const attrs={classe:"Chierico",livello:1,sag:16,regolamento:"2014",pf_attuali:18,incantesimi:[card.name],slot_incantesimi:[{livello:1,totale:2,usati:2}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));
  await act(async()=>button(card.name).click());
  expect(button("REGISTRA RITUALE COMPLETATO").disabled).toBe(false);
  await act(async()=>button("REGISTRA RITUALE COMPLETATO").click());
  expect(updates).toHaveBeenCalledTimes(1);
  expect(updates.mock.calls[0][0].slot_incantesimi).toBeUndefined();
  expect(updates.mock.calls[0][0].effetti_attivi[0]).toMatchObject({name:card.name,remaining_rounds:100});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("multiclass duplicate spell preparation is a separate choice and retains the original",async()=>{
 const card={type:"spell",id:"reference:cure",reference_ids:["cure"],referenceOnly:true,name:"Cura Ferite",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:["cleric","druid"],coreIndexed:true}]};
 const attrs={classe:"Chierico",livello:2,regolamento:"2014",sag:16,livelli_classi:[{classe:"Chierico",livello:1},{classe:"Druido",livello:1}],pf_attuali:18,incantesimi:[{nome:card.name,classe_incantatrice:"cleric",livello_incantesimo:1,reference_id:"cure"}],slot_incantesimi:[{livello:1,totale:3,usati:0}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));
  await act(async()=>button(card.name).click());
  expect(button("PREPARA · DRUIDO")).toBeTruthy();
  await act(async()=>button("PREPARA · DRUIDO").click());
  expect(updates.mock.calls[0][0].incantesimi.map(x=>x.classe_incantatrice)).toEqual(["cleric","druid"]);
  expect(button("PREPARA · DRUIDO")).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Fortunato on a reviewed spell attack records the selected d20 and slot together",async()=>{
 const card={type:"spell",id:"reference:ray",reference_ids:["ray"],referenceOnly:true,name:"Raggio di Infermità",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",attacco_incantesimo:"ranged"}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:["wizard"],coreIndexed:true}]};
 const attrs={classe:"Mago",livello:5,int:18,regolamento:"2014",pf_attuali:18,incantesimi:[card.name],talenti:["Fortunato"],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const label=prefix=>Array.from(host.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix));
 const set=async(prefix,value)=>{const el=label(prefix).querySelector('input');await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));});};
 const button=title=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button(card.name).click());
  await act(async()=>label('Usa 1 punto fortuna').querySelector('input').click());
  expect(button('LANCIA INCANTESIMO').disabled).toBe(true);
  await set('Primo d20','4');await set('d20 aggiuntivo','18');await set('CA bersaglio','17');
  expect(host.textContent).toContain('d20 18 · totale 25 · colpito');
  expect(button('LANCIA INCANTESIMO').disabled).toBe(false);
  await act(async()=>button('LANCIA INCANTESIMO').click());
  expect(updates).toHaveBeenCalledTimes(1);
  expect(updates.mock.calls[0][0]).toMatchObject({slot_incantesimi:[{usati:1}],risorse_gioco:[{nome:'Fortunato',usati:1,totale:3}],turno_gioco:{lastLuckySpellAttack:{natural:18,total:25,outcome:'hit'}}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Prescelto dagli Dèi can rescue a reviewed Divine Soul attack spell and consumes the correct resource",async()=>{
 const card={type:"spell",id:"reference:ray",reference_ids:["ray"],referenceOnly:true,name:"Raggio di Infermità",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",attacco_incantesimo:"ranged"}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:["sorcerer"],coreIndexed:true}]};
 const attrs={classe:"Stregone",sottoclasse:"Anima Divina",livello:5,car:18,regolamento:"2014",pf_attuali:18,incantesimi:[card.name],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const label=prefix=>Array.from(host.querySelectorAll('label')).find(e=>e.textContent.trim().startsWith(prefix));
 const set=async(prefix,value)=>{const el=label(prefix).querySelector('input');await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));});};
 const button=title=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button(card.name).click());
  await act(async()=>label('Applica 2d4 dopo').querySelector('input').click());
  expect(button('LANCIA INCANTESIMO').disabled).toBe(true);
  await set('d20 effettivo','8');await set('Primo d4','2');await set('Secondo d4','3');await set('CA effettiva','18');
  expect(host.textContent).toContain('Totale 15 + 5 = 20 · Colpito');
  expect(button('LANCIA INCANTESIMO').disabled).toBe(false);expect(updates).not.toHaveBeenCalled();
  await act(async()=>button('LANCIA INCANTESIMO').click());
  expect(updates).toHaveBeenCalledTimes(1);
  expect(updates.mock.calls[0][0]).toMatchObject({slot_incantesimi:[{usati:1}],risorse_gioco:[{nome:'Prescelto dagli Dèi',usati:1,totale:1}],turno_gioco:{lastFavoredSpellAttack:{natural:8,total:20,outcome:'hit',bonus:5}}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("War Mage records only actual dispelled spells and charges the slot once",async()=>{
 const card={type:"spell",id:"reference:dispel",reference_ids:["dispel"],referenceOnly:true,name:"Dissolvi Magie",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:3,classes:["wizard"],coreIndexed:true}]};
 const attrs={classe:"Mago",sottoclasse:"Magia della Guerra",livello:6,int:16,regolamento:"2014",punti_ferita:28,pf_attuali:18,incantesimi:[card.name],slot_incantesimi:[{livello:3,totale:3,usati:0,recupero:"lungo"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button(card.name).click());
  expect(host.textContent).toContain("Impulsi di Potere · 1/3");
  const el=Array.from(host.querySelectorAll("label")).find(e=>e.textContent.startsWith("Numero di incantesimi effettivamente terminati")).querySelector("input");
  await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,"2");el.dispatchEvent(new Event("input",{bubbles:true}));});
  expect(updates).not.toHaveBeenCalled();expect(button("LANCIA INCANTESIMO").disabled).toBe(false);
  await act(async()=>button("LANCIA INCANTESIMO").click());expect(updates).toHaveBeenCalledTimes(1);
  expect(updates.mock.calls[0][0]).toMatchObject({risorse_gioco:[{nome:"Impulso di Potere",totale:3,usati:0}],slot_incantesimi:[{livello:3,usati:1}],turno_gioco:{action:true}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Moonbeam cast opens its active-effect damage calculator, uses saved slot dice and never spends another slot",async()=>{
 const {sandboxMultiCharacter}=require("@/lib/classSandbox");
 const moon={id:"moon",type:"spell",name:"Bagliore Lunare",attributes:{livello:2,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì",classi:"Druido",danno_periodico_verificato:{count:2,sides:10,up:1,mode:"save",saveSuccess:"half",fixed:0,triggers:["start","enter"],damageTypes:["radioso"],save:"costituzione",move:{action:"action",meters:18,later:true},shapechanger:true}}};
 const catalog={edition:"2014",baseSpells:[moon]};
 const attrs={...sandboxMultiCharacter([{classe:"Druido",livello:5},{classe:"Guerriero",livello:2}]),sag:18,incantesimi:[{nome:moon.name,classe_incantatrice:"druid",livello_incantesimo:2}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 api.get.mockResolvedValue({data:[moon]});
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} catalog={catalog} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>;}
 const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));expect(btn).toBeTruthy();expect(btn.disabled).toBe(false);await act(async()=>btn.click());};
 const change=async(el,value)=>{expect(el).toBeTruthy();const setter=Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set;await act(async()=>{setter.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await click("Carte viventi");await click("GRIMORIO");await click("Bagliore Lunare");
  expect(host.textContent).toContain("Incantesimo persistente");await click("LANCIA INCANTESIMO");
  expect(updates.mock.calls[0][0].effetti_attivi[0].periodic_spell).toMatchObject({caster:"druid",slotLevel:2,dc:15});
  expect(host.textContent).toContain("Danni persistenti");
  const panel=[...host.querySelectorAll("details")].find(d=>d.textContent.includes("Danni persistenti"));expect(panel).toBeTruthy();
  await change(panel.querySelector("select"),"start");
  await change(panel.querySelector('input[maxlength="100"]'),"Orco");
  await change([...panel.querySelectorAll("select")][1],"success");
  const dice=[...panel.querySelectorAll('input[max="10"]')];expect(dice).toHaveLength(2);await change(dice[0],"5");await change(dice[1],"6");
  expect(panel.textContent).toContain("5 danni (radioso)");expect(panel.textContent).toContain("CD 15");
  await click("REGISTRA DANNO DELL’EFFETTO");
  expect(updates.mock.calls[1][0]).not.toHaveProperty("slot_incantesimi");expect(updates.mock.calls[1][0].turno_gioco.periodicDamage[0].total).toBe(5);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Death Ward requires a real recipient and shows who is protected",async()=>{
 const ward={id:"ward",type:"spell",name:"Interdizione alla morte",attributes:{livello:4,tempo_lancio:"1 azione",durata:"8 ore",concentrazione:"No",gittata:"Contatto",classi:"Chierico",death_ward_verified:true}};
 const catalog={edition:"2014",baseSpells:[ward]},attrs={classe:"Chierico",livello:7,regolamento:"2014",pf_attuali:18,incantesimi:[ward.name],slot_incantesimi:[{livello:4,totale:1,usati:0}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[ward]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));
  await act(async()=>button(ward.name).click());
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  const target=host.querySelector('select[aria-label="Bersaglio Interdizione alla morte"]');
  await act(async()=>{target.value="self";target.dispatchEvent(new Event("change",{bubbles:true}));});
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);
  await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0].effetti_attivi[0].death_ward).toEqual({version:1,self:true,others:[]});
  expect(host.textContent).toContain("Bersagli: Tu");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Maestro Duellante records a missed spell attack reroll with one shared use in the real grimoire",async()=>{
 const {sandboxMultiCharacter}=require("@/lib/classSandbox");
 const card={id:"firebolt",type:"spell",name:"Dardo di Fuoco",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago",attacco_incantesimo:"ranged"}};
 const catalog={edition:"2014",baseSpells:[card]},attrs={...sandboxMultiCharacter([{classe:"Ladro",livello:17,sottoclasse:"Spadaccino"},{classe:"Mago",livello:3}]),incantesimi:[{nome:card.name,classe_incantatrice:"wizard",livello_incantesimo:0}],int:16};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[card]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button(card.name).click());
  await act(async()=>label("Ripeti un effettivo","input").click());
  await set(label("d20 del tiro realmente","input"),"1");await set(label("Primo nuovo d20","input"),"7");await set(label("Secondo nuovo d20","input"),"20");await set(label("CA effettiva","input"),"18");
  expect(host.querySelector('[data-testid="master-duelist-result"]').textContent).toContain("Critico");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0].turno_gioco.lastDuelistSpellAttack).toMatchObject({natural:20,outcome:"critical"});
  expect(host.textContent).toContain("Maestro Duellante: d20 20");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Beast Spells grimoire blocks material components at Druid 18 while permitting verified ordinary healing",async()=>{
 const {sandboxMultiCharacter}=require("@/lib/classSandbox"),{catalog:wildCatalog}=require("@/lib/wildShapeFixtures"),{applyClassFeature}=require("@/lib/classFeatures"),{nextRound}=require("@/lib/characterLivingCards");
 const cure={id:"c",type:"spell",name:"Cura Ferite",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",classi:"Druido",casting_components_verified:{verbal:true,somatic:true,material:false,materialExempt:true}}};
 const moon={id:"m",type:"spell",name:"Bagliore Lunare",attributes:{...cure.attributes,livello:2,durata:"1 minuto",concentrazione:"Sì",casting_components_verified:{verbal:true,somatic:true,material:true,materialExempt:true}}};
 const catalog={edition:"2014",baseSpells:[cure,moon],baseSpellAccess:[{name:cure.name,spellLevel:1,classes:["druid"],coreIndexed:true},{name:moon.name,spellLevel:2,classes:["druid"],coreIndexed:true}]};
 let attrs={...sandboxMultiCharacter([{classe:"Druido",livello:18,sottoclasse:"Circolo della Luna"},{classe:"Guerriero",livello:2}]),incantesimi:[cure,moon].map(c=>({nome:c.name,classe_incantatrice:"druid",livello_incantesimo:c.attributes.livello}))};
 attrs={...attrs,...applyClassFeature(attrs,"wild-shape",{catalog:wildCatalog,recordId:"Lupo"})};attrs={...attrs,...nextRound(attrs)};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[cure,moon]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button(moon.name).click());
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);expect(host.textContent).toContain("non puoi fornire componenti materiali");
  expect(updates).not.toHaveBeenCalled();await act(async()=>button("TORNA AL GRIMORIO").click());await act(async()=>button(cure.name).click());expect(button("LANCIA INCANTESIMO").disabled).toBe(false);
  await act(async()=>button("LANCIA INCANTESIMO").click());expect(updates.mock.calls[0][0].slot_incantesimi.find(r=>r.livello===1).usati).toBe(1);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("actual grimoire resolves a Wizard 10 dispel with the proficiency bonus and stores the result during the same cast",async()=>{
 const {sandboxMultiCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"dispel",name:"Dissolvi Magie",attributes:{livello:3,scuola:"Abiurazione",tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago, Chierico"}};
 const catalog={edition:"2014",baseSpells:[card]};
 const attrs={...sandboxMultiCharacter([{classe:"Guerriero",livello:2},{classe:"Mago",livello:10,sottoclasse:"Scuola di Abiurazione"}]),int:16,incantesimi:[{nome:card.name,classe_incantatrice:"wizard",livello_incantesimo:3}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} embedded catalog={catalog} demoCards={[card]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("Dissolvi Magie").click());
  await act(async()=>label("Registra gli incantesimi effettivi","input").click());
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  await set(label("Tipo di bersaglio","select"),"creature");await set(label("Bersaglio effettivo","input"),"Mago nemico");
  await set(label("Incantesimo 1","input"),"Protezione");await set(label("Livello effettivo","input"),"4");
  await set(label("d20 effettivo","input"),"7");expect(host.textContent).toContain("Abiurazione Migliorata +4");
  expect(host.querySelector('[data-testid="dispel-check-result"]').textContent).toContain("1/1");
  await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0].turno_gioco.lastDispel).toMatchObject({ended:1,entries:[{total:14,dc:14,success:true}]});
  expect(host.querySelector('[data-testid="last-dispel"]').textContent).toContain("Mago nemico");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("the actual grimoire converts surprise to critical and calculates doubled real spell damage after Death Strike",async()=>{
 const {sandboxMultiCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"fire",name:"Dardo di Fuoco",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago",attacco_incantesimo:"ranged",danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
 const catalog={edition:"2014",baseSpells:[card]};
 const attrs={...sandboxMultiCharacter([{classe:"Ladro",livello:17,sottoclasse:"Assassino"},{classe:"Mago",livello:1}]),int:16,des:18,incantesimi:[{nome:card.name,classe_incantatrice:"wizard",livello_incantesimo:0}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} embedded catalog={catalog} demoCards={[card]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("Dardo di Fuoco").click());
  await act(async()=>label("Risolvi il singolo attacco","input").click());
  await set(label("Creatura bersaglio di Assassinare","input"),"Goblin");
  await set(label("Primo turno del bersaglio","select"),"surprised");
  await set(label("Primo d20 Assassinare","input"),"3");await set(label("Secondo d20 Assassinare","input"),"12");
  await set(label("CA effettiva del bersaglio","input"),"15");
  expect(host.querySelector('[data-testid="assassin-spell-preview"]').textContent).toContain("Critico");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  await set(label("Totale effettivo TS","input"),"10");
  const dice=[...host.querySelectorAll("label")].filter(l=>l.textContent.trim().startsWith("d10 ·")).map(l=>l.querySelector("input"));
  expect(dice).toHaveLength(8);for(const d of dice)await set(d,"5");
  expect(host.querySelector('[data-testid="spell-damage-result"]').textContent).toContain("80");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0].turno_gioco).toMatchObject({lastSpellDamage:{total:80},lastAssassinSpell:{outcome:"critical",deathStrike:{multiplier:2}}});
  expect(host.querySelector('[data-testid="last-assassin-spell"]').textContent).toContain("Goblin");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Divinazione Esperta on the actual grimoire selects the previously spent lower slot, not the cast slot",async()=>{
 const {sandboxMultiCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"see",name:"Vedere Invisibilità",attributes:{livello:2,scuola:"Divinazione",tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"No",classi:"Mago"}};
 const catalog={edition:"2014",baseSpells:[card]};
 const attrs={...sandboxMultiCharacter([{classe:"Mago",livello:6,sottoclasse:"Scuola di Divinazione"},{classe:"Warlock",livello:3}]),int:16,incantesimi:[{nome:card.name,classe_incantatrice:"wizard",livello_incantesimo:2}],slot_incantesimi:[{livello:1,totale:4,usati:1,recupero:"lungo"},{livello:2,totale:3,usati:1,recupero:"lungo"},{livello:3,totale:3,usati:0,recupero:"lungo"},{livello:2,totale:2,usati:1,recupero:"breve",origine:"tf:pact"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} embedded catalog={catalog} demoCards={[card]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("change",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("Vedere Invisibilità").click());
  await set(host.querySelector('[aria-label="Slot da consumare"]'),"2");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  const target=[...host.querySelectorAll("label")].find(l=>l.textContent.startsWith("Slot inferiore da recuperare")).querySelector("select");
  await set(target,"3");expect(button("LANCIA INCANTESIMO").disabled).toBe(false);
  await act(async()=>button("LANCIA INCANTESIMO").click());expect(updates.mock.calls[0][0].slot_incantesimi.map(r=>r.usati)).toEqual([1,1,1,0]);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Portento in the real grimoire replaces single spell attack, critical damage and daily die consumed together",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox"),{recordPortentDice}=require("@/lib/portent");
 const card={type:"spell",id:"fire",name:"Dardo di Fuoco",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago",attacco_incantesimo:"ranged",danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
 const catalog={edition:"2014",baseSpells:[card]};
 const a={...sandboxCharacter("Mago",6,"Scuola di Divinazione"),int:16,incantesimi:[card.name]},attrs={...a,...recordPortentDice(a,[20,1])};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} embedded catalog={catalog} demoCards={[card]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("Dardo di Fuoco").click());
  await set(label("Portento · prima del tiro","select"),"0");
  await set(label("Bersaglio effettivo dell’attacco","input"),"Goblin");
  expect(host.querySelector('[data-testid="portent-spell-preview"]').textContent).toContain("Critico");
  const dice=[...host.querySelectorAll("label")].filter(l=>l.textContent.trim().startsWith("d10 ·")).map(l=>l.querySelector("input"));
  expect(dice).toHaveLength(4);for(const d of dice)await set(d,"5");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0]).toMatchObject({portento_gioco:{spent:[{value:20}]},turno_gioco:{lastPortentSpell:{outcome:"critical"},lastSpellDamage:{total:20}}});
  expect(host.querySelector('[data-testid="last-portent-spell"]').textContent).toContain("Goblin");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Evoker grimoire tracks selected protected creatures and adds the actual Wizard Intelligence modifier once",async()=>{
 const {sandboxMultiCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"fire",name:"Palla di Fuoco",attributes:{livello:3,scuola:"Invocazione",tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago, Stregone",richiede_tiro_salvezza:true,danno_dadi_verificati:{count:8,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
 const catalog={edition:"2014",baseSpells:[card]};
 const attrs={...sandboxMultiCharacter([{classe:"Mago",livello:10,sottoclasse:"Scuola di Invocazione"},{classe:"Stregone",livello:5}]),int:16,incantesimi:[{nome:card.name,classe_incantatrice:"wizard",livello_incantesimo:3},{nome:card.name,classe_incantatrice:"sorcerer",livello_incantesimo:3}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} embedded catalog={catalog} demoCards={[card]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:el.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("Palla di Fuoco").click());
  await set(label("Plasmare Incantesimi","textarea"),"Compagno A, Compagno B");
  await set(label("Classe effettiva del lancio","select"),"wizard");
  await set(label("Esito al tavolo","select"),"success");
  const dice=[...host.querySelectorAll("label")].filter(l=>l.textContent.trim().startsWith("d6 ·")).map(l=>l.querySelector("input"));
  expect(dice).toHaveLength(8);for(const d of dice)await set(d,"4");
  expect(host.querySelector('[data-testid="spell-damage-result"]').textContent).toContain("17");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0].turno_gioco).toMatchObject({lastSpellDamage:{total:17},lastSculpt:{targets:["Compagno A","Compagno B"],zeroDamage:true}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Saturazione Magica first actual Wizard cast uses maximum damage without physical damage dice or recoil",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"fire",name:"Palla di Fuoco",attributes:{livello:3,scuola:"Invocazione",tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago",richiede_tiro_salvezza:true,danno_dadi_verificati:{count:8,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
 const catalog={edition:"2014",baseSpells:[card]},attrs={...sandboxCharacter("Mago",14,"Scuola di Invocazione"),int:16,incantesimi:[card.name]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} embedded catalog={catalog} demoCards={[card]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("Palla di Fuoco").click());
  await act(async()=>label("Massimizza i danni","input").click());
  const select=label("Esito al tavolo","select");await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(select,"failure");select.dispatchEvent(new Event("change",{bubbles:true}));});
  expect(host.querySelector('[data-testid="spell-damage-result"]').textContent).toContain("51");
  expect(host.textContent).toContain("nessun contraccolpo");
  await act(async()=>button("LANCIA INCANTESIMO").click());expect(updates.mock.calls[0][0]).toMatchObject({saturazione_magica_gioco:{uses:1},turno_gioco:{lastSpellDamage:{total:51},lastOverchannel:{damage:0}}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Necromancer actual damage cast and confirmed kill recover capped HP once without a second action",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"ray",name:"Raggio Necrotico",attributes:{livello:1,scuola:"Necromanzia",tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago",attacco_incantesimo:"ranged",danno_dadi_verificati:{count:2,sides:6,up:1,fixed:0,mode:"attack"}}};
 const catalog={edition:"2014",baseSpells:[card]},attrs={...sandboxCharacter("Mago",6,"Scuola di Necromanzia"),incantesimi:[card.name],punti_ferita:50,pf_attuali:20};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} embedded catalog={catalog} demoCards={[card]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("Raggio Necrotico").click());
  await set(label("Esito al tavolo","select"),"hit");
  const dice=[...host.querySelectorAll("label")].filter(l=>l.textContent.trim().startsWith("d6 ·")).map(l=>l.querySelector("input"));for(const d of dice)await set(d,"5");
  await act(async()=>label("Una creatura è stata effettivamente uccisa","input").click());await set(label("Creatura uccisa","input"),"Goblin");
  await set(label("Tipo reale della creatura","select"),"other");
  await act(async()=>button("LANCIA INCANTESIMO").click());expect(updates.mock.calls[0][0]).toMatchObject({pf_attuali:"23",raccolto_macabro_gioco:{last:{target:"Goblin",healed:3}},turno_gioco:{action:true}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Animare Morti appears automatically in level-six Necromancer book, prepares then registers actual distinct remains",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"animate",name:"Animare Morti",attributes:{livello:3,scuola:"Necromanzia",tempo_lancio:"1 minuto",durata:"Istantanea",concentrazione:"No",classi:"Mago, Chierico"}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:3,classes:["wizard","cleric"],coreIndexed:true}]};
 const attrs={...sandboxCharacter("Mago",6,"Scuola di Necromanzia"),incantesimi:[]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const click=async title=>{const b=button(title);expect(b).toBeTruthy();await act(async()=>b.click());};
 const change=async(el,value)=>await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));await click("Animare Morti");
  expect(host.textContent).toContain("già nel libro");await click("PREPARA INCANTESIMO");
  expect(updates.mock.calls[0][0].incantesimi[0].origine_libro).toBe("servitori-non-morti");
  expect(button("REGISTRA LANCIO COMPLETATO").disabled).toBe(true);
  await change(host.querySelector('select[aria-label="Tipo Animare Morti"]'),"create");
  expect(host.textContent).toContain("fino a 2 nuovi non morti");
  await change(host.querySelector('input[aria-label="Nome non morto 1"]'),"Ossa 1");
  await act(async()=>host.querySelector('[data-testid="animate-dead-inputs"] input[type="checkbox"]').click());
  await click("REGISTRA LANCIO COMPLETATO");
  expect(updates).toHaveBeenCalledTimes(2);
  expect(updates.mock.calls[1][0].servitori_non_morti_gioco.rows[0]).toMatchObject({name:"Ossa 1",current:19,remaining:14400,damageBonus:3});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Creare Non Morti exposes only slot-eligible creature groups and actual night/material requirements",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"create",name:"Creare Non Morti",attributes:{livello:6,scuola:"Necromanzia",tempo_lancio:"1 minuto",durata:"Istantanea",concentrazione:"No",classi:"Mago"}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:6,classes:["wizard"],coreIndexed:true}]};
 const attrs={...sandboxCharacter("Mago",17,"Scuola di Necromanzia"),incantesimi:[{nome:card.name,classe_incantatrice:"wizard",livello_incantesimo:6}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const change=async(el,value)=>await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});
 const selectLabel=text=>[...host.querySelectorAll("label")].find(l=>l.textContent.includes(text)).querySelector("select");
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("Creare Non Morti").click());
  expect(host.textContent).toContain("3 Ghoul");expect(host.textContent).not.toContain("Mummia");
  await change(host.querySelector('select[aria-label="Slot da consumare"]'),"8");
  expect(host.textContent).toContain("2 Mummia");await change(selectLabel("Tipo di non morti"),"mummy");
  await change(host.querySelector('select[aria-label="Tipo Creare Non Morti"]'),"create");
  expect(button("REGISTRA LANCIO COMPLETATO").disabled).toBe(true);
  await change(host.querySelector('input[aria-label="Nome non morto 1"]'),"M1");
  const section=host.querySelector('[data-testid="animate-dead-inputs"]');
  for(const checkbox of section.querySelectorAll('input[type="checkbox"]'))await act(async()=>checkbox.click());
  const onyx=[...section.querySelectorAll("label")].find(l=>l.textContent.includes("Pietre di onice")).querySelector("input");
  await change(onyx,"1");
  expect(button("REGISTRA LANCIO COMPLETATO").disabled).toBe(false);await act(async()=>button("REGISTRA LANCIO COMPLETATO").click());
  expect(updates.mock.calls[0][0].servitori_non_morti_gioco.rows[0]).toMatchObject({name:"M1",kind:"mummy",current:75});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Ammaliamento Condiviso in the actual grimoire registers two independently resolved humanoids and a single slot",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"charm",name:"Charme su Persone",attributes:{livello:1,scuola:"Ammaliamento",tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"No",gittata:"9 m",classi:"Mago",bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:true,tiro_salvezza:"Saggezza",richiede_tiro_salvezza:true}};
 const catalog={edition:"2014",baseSpells:[card]};
 const attrs={...sandboxCharacter("Mago",10,"Scuola di Ammaliamento"),incantesimi:[card.name]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[card]} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const change=async(el,value)=>await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button("Charme su Persone").click());
  const section=host.querySelector('[data-testid="split-enchantment"]');expect(section).toBeTruthy();await act(async()=>section.querySelector('input[type="checkbox"]').click());
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  for(let i=1;i<=2;i++){await change(section.querySelector('input[aria-label="Bersaglio Ammaliamento '+i+'"]'),"Creatura "+i);await change(section.querySelectorAll("select")[2*(i-1)],"humanoid");await change(section.querySelector('select[aria-label="Esito Ammaliamento '+i+'"]'),i===1?"failure":"success");}
  const boxes=section.querySelectorAll('input[type="checkbox"]');await act(async()=>boxes[1].click());await act(async()=>boxes[2].click());
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);await act(async()=>button("LANCIA INCANTESIMO").click());
  const p=updates.mock.calls[0][0];expect(p.slot_incantesimi[0].usati).toBe(1);expect(p.effetti_attivi[0].split_enchantment.targets).toMatchObject([{name:"Creatura 1",outcome:"failure"},{name:"Creatura 2",outcome:"success"}]);
  expect(host.querySelector('[data-testid="last-split-enchantment"]').textContent).toContain("TS fallito");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Alterare Ricordi attaches to a real Charm Person cast and uses the next actual action once",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"charm",name:"Charme Su Persone",attributes:{livello:1,scuola:"Ammaliamento",tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"No",gittata:"9 m",classi:"Mago",bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:true,tiro_salvezza:"Saggezza",richiede_tiro_salvezza:true}};
 const catalog={edition:"2014",baseSpells:[card]};
 const attrs={...sandboxCharacter("Mago",14,"Scuola di Ammaliamento"),incantesimi:[card.name]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} catalog={catalog} demoCards={[card]} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const click=async title=>{const b=button(title);expect(b).toBeTruthy();await act(async()=>b.click());};
 const change=async(el,value)=>await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));await click("Carte viventi");await click("GRIMORIO");await click("Charme Su Persone");
  const section=host.querySelector('[data-testid="memory-charm-inputs"]');await act(async()=>section.querySelector('input[type="checkbox"]').click());
  await change(section.querySelector('input[aria-label="Bersaglio Alterare Ricordi"]'),"Creatura A");
  await act(async()=>section.querySelectorAll('input[type="checkbox"]')[1].click());
  await click("LANCIA INCANTESIMO");
  expect(updates.mock.calls[0][0].effetti_attivi[0].alter_memory).toMatchObject({target:"Creatura A",used:false,elapsed:0});
  await click("AVANZA DI UN ROUND");
  const panel=host.querySelector('[data-testid="memory-action-panel"]');expect(panel.textContent).toContain("6 s");
  await change(panel.querySelector('input[type="number"]'),"1");
  await act(async()=>panel.querySelector('input[type="checkbox"]').click());
  await change(panel.querySelector("select"),"failure");
  await click("ALTERA RICORDI");
  expect(updates.mock.calls[2][0].alter_ricordi_gioco).toMatchObject({target:"Creatura A",forgotten:1});
  expect(host.textContent).toContain("Azione già utilizzata");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Evocazioni Perduranti attaches 30 temporary HP to a real creature cast and does not alter player HP",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"elem",name:"Evoca Elementale",attributes:{livello:5,scuola:"Evocazione",tempo_lancio:"1 minuto",durata:"1 ora",concentrazione:"Sì",classi:"Mago",gittata:"27 m"}};
 const catalog={edition:"2014",baseSpells:[card]};
 const attrs={...sandboxCharacter("Mago",14,"Scuola di Evocazione"),incantesimi:[card.name]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} catalog={catalog} demoCards={[card]} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const click=async title=>{const b=button(title);expect(b).toBeTruthy();await act(async()=>b.click());};
 const change=async(el,value)=>await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));await click("Carte viventi");await click("GRIMORIO");await click("Evoca Elementale");
  const section=host.querySelector('[data-testid="durable-summon-inputs"]');expect(section).toBeTruthy();
  expect(button("REGISTRA LANCIO COMPLETATO").disabled).toBe(true);
  await change(section.querySelector("select"),"new");
  await change(section.querySelector('input[aria-label="Nome creatura evocata 1"]'),"Elementale A");
  await change(section.querySelectorAll("select")[1],"5");
  await change(section.querySelector('input[type="number"]'),"100");
  expect(button("REGISTRA LANCIO COMPLETATO").disabled).toBe(false);await click("REGISTRA LANCIO COMPLETATO");
  const p=updates.mock.calls[0][0];expect(p.slot_incantesimi[4].usati).toBe(1);expect(p).not.toHaveProperty("pf_temporanei");
  expect(p.evocazioni_perduranti_gioco.rows[0]).toMatchObject({name:"Elementale A",hp:100,temp:30,slotLevel:5});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Illusionist's automatic Minor Illusion appears in the actual grimoire and records sound and image in a single cast",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox");
 const card={type:"spell",id:"minor",name:"Illusione Minore",attributes:{livello:0,scuola:"Illusione",tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"No",classi:"Mago",gittata:"9 m"}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:0,classes:["wizard"],coreIndexed:true}]};
 const attrs={...sandboxCharacter("Mago",6,"Scuola di Illusione"),incantesimi:[]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} catalog={catalog} demoCards={[]} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const click=async title=>{const b=button(title);expect(b).toBeTruthy();await act(async()=>b.click());};
 const change=async(el,value)=>await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("input",{bubbles:true}));});
 try{
  await act(async()=>root.render(<Harness/>));await click("Carte viventi");await click("GRIMORIO");await click("Illusione Minore");
  expect(host.textContent).toContain("Appreso grazie all’Illusionista");
  const section=host.querySelector('[data-testid="minor-illusion-inputs"]');await act(async()=>section.querySelector('input[type="checkbox"]').click());
  await change(section.querySelectorAll('input[type="text"], input:not([type])')[0],"Cassa");
  await change(section.querySelector('input[type="number"]'),"90");
  await change(section.querySelectorAll('input[type="text"], input:not([type])')[1],"Tintinnio");
  await click("LANCIA INCANTESIMO");
  const p=updates.mock.calls[0][0];expect(p).not.toHaveProperty("slot_incantesimi");expect(p.illusione_gioco.bonus).toBe(card.name);
  expect(p.effetti_attivi[0].illusion_verified.depiction).toEqual({image:"Cassa",sound:"Tintinnio",cm:90});
  expect(host.textContent).toContain("Cassa · Tintinnio");
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Pietra del Trasmutatore changes benefit in the actual verified spell cast, not an extra action",async()=>{
 const {sandboxCharacter}=require("@/lib/classSandbox"),{createTransmuterStone}=require("@/lib/transmuterRules");
 const card={type:"spell",id:"trans",name:"Volare",attributes:{livello:3,scuola:"Trasmutazione",tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"Sì",classi:"Mago",gittata:"Contatto"}};
 const catalog={edition:"2014",baseSpells:[card]};
 const base={...sandboxCharacter("Mago",6,"Scuola di Trasmutazione"),incantesimi:[card.name]};
 const attrs={...base,...createTransmuterStone(base,{holder:"self",benefit:"fuoco",completed:true})};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel attributes={a} catalog={catalog} demoCards={[card]} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const click=async title=>{const b=button(title);expect(b).toBeTruthy();await act(async()=>b.click());};
 try{
  await act(async()=>root.render(<Harness/>));await click("Carte viventi");await click("GRIMORIO");await click("Volare");
  const section=host.querySelector('[data-testid="stone-cast-inputs"]');expect(section).toBeTruthy();
  await act(async()=>{const sel=section.querySelector("select");Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(sel,"freddo");sel.dispatchEvent(new Event("change",{bubbles:true}));});
  await click("LANCIA INCANTESIMO");
  const p=updates.mock.calls[0][0];expect(p.trasmutatore_gioco.stone.benefit).toBe("freddo");expect(p.slot_incantesimi[2].usati).toBe(1);expect(p.turno_gioco.action).toBe(true);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Redemption capstone spell workflow records actual named creatures before spending a slot",async()=>{
 const source={edition:"2014"},card={type:"spell",id:"bless",name:"Benedizione",attributes:{livello:1,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì"}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:["paladin"],coreIndexed:true}]};
 const attrs={classe:"Paladino",sottoclasse:"Giuramento di Redenzione",livello:20,regolamento:"2014",car:18,punti_ferita:100,pf_attuali:50,incantesimi:["Benedizione"],slot_incantesimi:[{livello:1,totale:4,usati:0}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(b=>b.textContent.startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLTextAreaElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{await act(async()=>root.render(<LivingCardsPanel embedded attributes={attrs} catalog={catalog} demoCards={[card]} onChange={updates}/>));
  await act(async()=>button("Benedizione").click());
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  await set(label("Altre creature bersaglio","select"),"named");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  await set(label("Nomi, uno per riga","textarea"),"A\nB");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);
  await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0]).toMatchObject({redenzione_gioco:{excluded:["A","B"]},slot_incantesimi:[{livello:1,totale:4,usati:1}]});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Arcane Trickster Magical Ambush derives save outcome from the actual two totals in the spellbook",async()=>{
 const card={type:"spell",id:"a",name:"Incantesimo A",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",scuola:"Ammaliamento",richiede_tiro_salvezza:true,danno_dadi_verificati:{count:2,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:["wizard"],coreIndexed:true}]};
 const attrs={classe:"Ladro",sottoclasse:"Mistificatore Arcano",livello:17,regolamento:"2014",int:16,des:18,punti_ferita:100,pf_attuali:50,incantesimi:[card.name],slot_incantesimi:[{livello:1,totale:4,usati:0}]};
 const change=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(b=>b.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("input",{bubbles:true}));});};
 try{await act(async()=>root.render(<LivingCardsPanel embedded attributes={attrs} catalog={catalog} demoCards={[card]} onChange={change}/>));
  await act(async()=>button(card.name).click());await act(async()=>label("Sono nascosto","input").click());expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  await set(label("Creatura bersaglio","input"),"Orco");await set(label("Primo totale","input"),"19");await set(label("Secondo totale","input"),"12");
  await set(label("d6 · 1","input"),"6");await set(label("d6 · 2","input"),"5");
  expect(host.textContent).toContain("TS 12 contro CD 17: fallito");expect(button("LANCIA INCANTESIMO").disabled).toBe(false);await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(change.mock.calls[0][0]).toMatchObject({turno_gioco:{lastMagicalAmbush:{target:"Orco",total:12,success:false},lastSpellDamage:{total:11}},slot_incantesimi:[{livello:1,totale:4,usati:1}]});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Wildfire grimoire requires actual Enhanced Bond d8 and uses spirit origin without extra slot/action",async()=>{
 const {summonWildfire}=require("@/lib/wildfireDruid"),{nextRound}=require("@/lib/characterLivingCards");
 const card={type:"spell",id:"wildfire-fireball",name:"Palla di Fuoco",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",gittata:"45 m",tipi_danno:["fuoco"],danno_dadi_verificati:{count:8,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:3,classes:["druid"]}]};
 let attrs={classe:"Druido",sottoclasse:"Circolo della Fiamma",livello:14,regolamento:"2014",sag:18,punti_ferita:80,pf_attuali:50,incantesimi:[card.name],slot_incantesimi:[{livello:3,totale:3,usati:0,recupero:"lungo"}]};
 attrs={...attrs,...summonWildfire(attrs,{position:"Ponte",distance:9,visible:true,unoccupied:true})};attrs={...attrs,...nextRound(attrs)};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[card]} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button(card.name).click());
  expect(host.textContent).toContain("Legame Migliorato");expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  await set(label("Origine effettiva","select"),"spirit");await set(label("d8 effettivo","input"),6);
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);await act(async()=>button("LANCIA INCANTESIMO").click());
  expect(updates.mock.calls[0][0].slot_incantesimi[0].usati).toBe(1);
  expect(updates.mock.calls[0][0].circolo_fiamma_gioco.last).toMatchObject({kind:"bond",bonus:6,origin:"spirit"});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Fey reinforcement from the visible grimoire summons level-three spirit without concentration or slot",async()=>{
 const card={type:"spell",id:"fey",name:"Evoca Folletto",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 ora",concentrazione:"Sì"}};
 const catalog={edition:"2014",subclassSpells:[card],spellAccess:[{name:card.name,parent:"Esploratore",subclass:"Viandante Fatato",classLevel:11,spellLevel:3,mode:"prepared",source:{edition:"2014"}}]};
 const attrs={classe:"Ranger",sottoclasse:"Viandante Fatato",livello:15,regolamento:"2014",sag:16,punti_ferita:80,pf_attuali:50,slot_incantesimi:[{livello:3,totale:3,usati:0,recupero:"lungo"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<LivingCardsPanel embedded attributes={attrs} catalog={catalog} demoCards={[card]} onChange={updates}/>));
  await act(async()=>button(card.name).click());
  expect(button("LANCIA SENZA SLOT ·").disabled).toBe(true);
  await set(label("Umore","select"),"angry");await set(label("Posizione d’apparizione","input"),"Ponte");await set(label("Distanza (m)","input"),15);
  await act(async()=>label("Spazio visibile","input").click());await act(async()=>label("Spazio libero","input").click());
  await act(async()=>label("Rinforzi Fatati: senza concentrazione","input").click());
  expect(button("LANCIA SENZA SLOT ·").disabled).toBe(false);await act(async()=>button("LANCIA SENZA SLOT ·").click());
  expect(updates.mock.calls[0][0].effetti_attivi[0]).toMatchObject({remaining_rounds:10,concentration:false,fey_summon:{hp:30,mood:"angry"}});
  expect(updates.mock.calls[0][0].slot_incantesimi).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("owner catalogue invocation-only spell appears and uses actual d4 without consuming Pact slot",async()=>{
 const source={edition:"2014"};const card={type:"spell",id:"reference:vigor",referenceOnly:true,name:"Vita Falsata",source,attributes:{livello:1,tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"No"}};
 const catalog={edition:"2014",invocationSpells:[card],baseSpells:[],baseSpellAccess:[]};
 const attrs={classe:"Warlock",livello:3,regolamento:"2014",car:16,cos:14,punti_ferita:20,pf_attuali:18,incantesimi:[],suppliche_conosciute:["vigor"],slot_incantesimi:[{livello:2,totale:2,usati:0,recupero:"breve"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{await act(async()=>root.render(<Harness/>));await act(async()=>button("Vita Falsata").click());const launch=button("LANCIA CON VIGORE IMMONDO");expect(launch.disabled).toBe(true);const input=host.querySelector('[data-testid="invocation-vigor-die"]');await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,"3");input.dispatchEvent(new Event("input",{bubbles:true}));});expect(launch.disabled).toBe(false);await act(async()=>launch.click());expect(updates.mock.calls[0][0].pf_temporanei).toBe("7");expect(updates.mock.calls[0][0].slot_incantesimi).toBeUndefined();expect(updates.mock.calls[0][0].turno_gioco.lastInvocationCast.name).toBe("Vigore Immondo");}finally{await act(async()=>root.unmount());host.remove();}
});

test("actual Deflagrazione UI derives a hit from d20 and CA, then records per-ray damage with Agonizing",async()=>{
 const source={edition:"2014"};const card={type:"spell",id:"reference:beam",referenceOnly:true,name:"Deflagrazione Occulta",source,attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",gittata:"36 m",attacco_incantesimo:"ranged",tipi_danno:["forza"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack",per:"beam"}}};
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:0,classes:["warlock"]}]},attrs={classe:"Warlock",livello:2,regolamento:"2014",car:16,cos:14,punti_ferita:20,pf_attuali:18,trucchetti:[card.name],suppliche_conosciute:["agonizing","repelling"]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));});};
 try{await act(async()=>root.render(<Harness/>));await act(async()=>button("Deflagrazione Occulta").click());const panel=host.querySelector('[data-testid="eldritch-beams"]');await act(async()=>panel.querySelector('input[type="checkbox"]').click());const label=v=>[...panel.querySelectorAll("label")].find(l=>l.textContent.startsWith(v))?.querySelector("input");await set(label("Bersaglio"),"Goblin");await set(label("Distanza"),"20");await set(label("CA effettiva"),"13");await set(label("d20"),"12");expect(panel.textContent).toContain("17 contro CA 13: colpito");await set(label("d10 forza"),"6");await set(label("Spinta"),"3");expect(panel.textContent).toContain("9 forza");await act(async()=>button("LANCIA INCANTESIMO").click());expect(updates.mock.calls[0][0].turno_gioco.lastEldritchBeams[0]).toMatchObject({name:"Goblin",force:9,push:3,outcome:"hit"});}finally{await act(async()=>root.unmount());host.remove();}
});

test("Cecchino Magico in the real grimoire ignores three-quarters cover, rejects total cover and saves the real spell hit",async()=>{
 const card={type:'spell',id:'s',name:'Dardo di Fuoco',attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:'36 m',attacco_incantesimo:'ranged',danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack'}}};
 const catalog={edition:'2014',baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:0,classes:['wizard']}]};
 const attrs={classe:'Mago',livello:4,regolamento:'2014',int:16,punti_ferita:25,pf_attuali:24,talenti:[{nome:'Cecchino Magico',classe_talento:'wizard',trucchetti_talento:[{id:'s',name:card.name,level:0}]}]};
 const changes=jest.fn(),host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const button=title=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes(title));
 const label=(title,tag)=>[...host.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(title))?.querySelector(tag);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,String(value));el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 try{
  await act(async()=>root.render(<LivingCardsPanel embedded attributes={attrs} catalog={catalog} demoCards={[]} onChange={changes}/>));await act(async()=>button(card.name).click());
  expect(host.querySelector('[data-testid="spell-sniper-range"]').textContent).toContain('72 m');
  await act(async()=>label('Registra tiro effettivo','input').click());
  await set(label('Bersaglio','input'),'Orco');await set(label('Primo d20 effettivo','input'),10);await set(label('CA bersaglio senza','input'),14);await set(host.querySelector('[data-testid="spell-sniper-distance"]'),70);
  await set(host.querySelector('[data-testid="spell-sniper-cover"]'),'full');expect(button('LANCIA INCANTESIMO').disabled).toBe(true);
  await set(host.querySelector('[data-testid="spell-sniper-cover"]'),'three-quarters');
  expect(host.textContent).toContain('Totale 15 contro CA 14');await set(label('d10 · 1','input'),7);
  expect(button('LANCIA INCANTESIMO').disabled).toBe(false);await act(async()=>button('LANCIA INCANTESIMO').click());
  expect(changes.mock.calls[0][0]).toMatchObject({turno_gioco:{lastSpellDamage:{total:7,outcome:'hit'}}});
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Star Map state in grimoire blocks its granted spell until a real one-hour recreation",async()=>{
 const source={edition:'2014'},card={id:'guide',type:'spell',name:'Guida',attributes:{livello:0,tempo_lancio:'1 azione',durata:'1 minuto',concentrazione:'Sì'}};
 const catalog={edition:'2014',subclassSpells:[card],spellAccess:[{name:card.name,parent:'Druido',subclass:'Circolo delle Stelle',classLevel:2,spellLevel:0,mode:'prepared',source,requires:'star-map'}]};
 const attrs={classe:'Druido',sottoclasse:'Circolo delle Stelle',livello:6,sag:18,punti_ferita:44,pf_attuali:35,regolamento:'2014',incantesimi:[]};
 const changes=jest.fn(),host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={p=>{changes(p);set(old=>({...old,...p}));}}/>;}
 const button=title=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes(title));
 const click=async title=>{const b=button(title);expect(b).toBeTruthy();await act(async()=>b.click());};
 try{
  await act(async()=>root.render(<Harness/>));expect(button(card.name)).toBeTruthy();await click('REGISTRA CARTA SMARRITA');expect(changes.mock.calls[0][0].carta_celeste_smarrita).toBe(true);
  expect(button('REGISTRA CARTA RICREATA').disabled).toBe(true);const minutes=host.querySelector('[data-testid="star-map-minutes"]');
  const set=async n=>act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(minutes,String(n));minutes.dispatchEvent(new Event('input',{bubbles:true}));});
  await set(59);expect(button('REGISTRA CARTA RICREATA').disabled).toBe(true);await set(60);await click('REGISTRA CARTA RICREATA');
  expect(changes.mock.calls[1][0]).toMatchObject({carta_celeste_smarrita:false,carta_celeste_riposta:false,turno_gioco:{round:601}});expect(button(card.name)).toBeTruthy();
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Scribes fast ritual works from actual non-prepared Wizard book, no slot consumption",async()=>{
 const ritual={type:"spell",id:"reference:detect",reference_ids:["detect"],referenceOnly:true,name:"Individuazione del Magico",attributes:{livello:1,tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"Sì",rituale:true,scuola:"Divinazione"}};
 const catalog={edition:"2014",baseSpells:[ritual],baseSpellAccess:[{name:ritual.name,spellLevel:1,classes:["wizard"],coreIndexed:true}]};
 const attrs={classe:"Mago",sottoclasse:"Ordine degli Scribi",livello:3,int:16,regolamento:"2014",pf_attuali:18,incantesimi:[{nome:ritual.name,classe_incantatrice:"wizard",livello_incantesimo:1,preparato:false,origine_libro:"livello"}],slot_incantesimi:[{livello:1,totale:4,usati:4,recupero:"lungo"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button(ritual.name).click());
  expect(button("LANCIA RITUALE ACCELERATO").disabled).toBe(true);
  await act(async()=>[...host.querySelectorAll("label")].find(r=>r.textContent.includes("Impugno il mio Libro")).querySelector("input").click());
  expect(button("LANCIA RITUALE ACCELERATO").disabled).toBe(false);
  await act(async()=>button("LANCIA RITUALE ACCELERATO").click());
  expect(updates.mock.calls[0][0]).toMatchObject({scribi_gioco:{ritualUsed:true},turno_gioco:{round:1,action:true,slotSpell:false},effetti_attivi:[{name:ritual.name}]});
  expect(updates.mock.calls[0][0].slot_incantesimi).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});

test("Scribes unprepared book spell can actually be read from its personal scroll",async()=>{
 const spell={type:"spell",id:"reference:scroll-fire",reference_ids:["scroll-fire"],referenceOnly:true,name:"Mani Brucianti",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",tipi_danno:["fuoco"],danno_dadi_verificati:{count:3,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
 const catalog={edition:"2014",baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:1,classes:["wizard"],coreIndexed:true}]};
 const attrs={classe:"Mago",sottoclasse:"Ordine degli Scribi",livello:10,int:18,regolamento:"2014",pf_attuali:50,incantesimi:[{nome:spell.name,classe_incantatrice:"wizard",livello_incantesimo:1,preparato:false,origine_libro:"livello"}],scribi_gioco:{version:1,quill:true,ritualUsed:false,scroll:{id:spell.id,name:spell.name,level:1,effectiveLevel:2}},slot_incantesimi:[{livello:1,totale:4,usati:4,recupero:"lungo"}]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>}
 const button=title=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(title));
 try{
  await act(async()=>root.render(<Harness/>));await act(async()=>button(spell.name).click());
  expect(host.textContent).toContain("Pergamena dello Scrivano · livello 2");
  expect(button("LEGGI PERGAMENA DELLO SCRIVANO").disabled).toBe(false);
  await act(async()=>button("LEGGI PERGAMENA DELLO SCRIVANO").click());
  expect(updates.mock.calls[0][0]).toMatchObject({scribi_gioco:{scroll:null},turno_gioco:{action:true,slotSpell:false}});
  expect(updates.mock.calls[0][0].slot_incantesimi).toBeUndefined();
 }finally{await act(async()=>root.unmount());host.remove();}
});

test('deep gnome innate spells appear in the default personal grimoire and cast without an ordinary slot',async()=>{
 const source={edition:'2014',title:'Fixture SCAG',page:115};
 const spell={name:'Anti-Individuazione',id:'reference:anti',reference_ids:['anti'],type:'spell',referenceOnly:true,source,attributes:{livello:3,tempo_lancio:'1 azione',durata:'8 ore',concentrazione:'No'}};
 const catalog={edition:'2014',classes:[{name:'Guerriero',source}],baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:3,classes:['wizard'],coreIndexed:true}]};
 const attrs={classe:'Guerriero',livello:4,regolamento:'2014',razza:'Gnomo delle Profondità',int:16,pf_attuali:40,talenti:['Magia degli Svirfneblin']};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();
 function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>;}
 const click=async title=>{const btn=[...host.querySelectorAll('button')].find(b=>b.textContent.includes(title));expect(btn).toBeTruthy();await act(async()=>btn.click());};
 try{await act(async()=>root.render(<Harness/>));await click('GRIMORIO');expect([...host.querySelectorAll('input[type=checkbox]')].some(x=>x.checked&&x.parentElement.textContent.includes('Solo incantesimi'))).toBe(true);await click('Anti-Individuazione');expect(host.textContent).toContain('senza componente materiale');await click('LANCIA SENZA SLOT · a volontà');expect(updates).toHaveBeenCalledTimes(1);expect(updates.mock.calls[0][0].slot_incantesimi).toBeUndefined();expect(updates.mock.calls[0][0].svirfneblin_gioco.lastCast.materialFree).toBe(true);}finally{await act(async()=>root.unmount());host.remove();}
});

test('Primal Awareness spell absent from base index is automatically visible in Ranger personal grimoire and has a free use',async()=>{
 const {setRangerOption}=require('@/lib/optionalRanger');
 const source={edition:'2014',title:'Fixture Tasha',page:65};const spell={name:'Percezione delle Bestie',id:'reference:beast',reference_ids:['beast'],type:'spell',referenceOnly:true,source,attributes:{livello:2,tempo_lancio:'1 azione',durata:'Concentrazione, fino a 1 ora',concentrazione:'Sì'}};
 const catalog={edition:'2014',classes:[{name:'Ranger',source}],baseSpells:[],subclassSpells:[spell],baseSpellAccess:[]};let attrs={classe:'Ranger',livello:5,regolamento:'2014',sag:16,pf_attuali:40,incantesimi:[],slot_incantesimi:[{livello:2,totale:2,usati:0,recupero:'lungo'}]};attrs={...attrs,...setRangerOption(attrs,'primal',true)};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),updates=jest.fn();function Harness(){const [a,set]=useState(attrs);return <LivingCardsPanel embedded attributes={a} catalog={catalog} demoCards={[]} onChange={patch=>{updates(patch);set(old=>({...old,...patch}));}}/>;}
 const click=async title=>{const btn=[...host.querySelectorAll('button')].find(b=>b.textContent.includes(title));expect(btn).toBeTruthy();await act(async()=>btn.click());};
 try{await act(async()=>root.render(<Harness/>));await click('GRIMORIO');await click(spell.name);await click('LANCIA SENZA SLOT · 1/1');expect(updates).toHaveBeenCalledTimes(1);expect(updates.mock.calls[0][0].slot_incantesimi).toBeUndefined();expect(updates.mock.calls[0][0].risorse_gioco).toContainEqual({id:'tf:ranger-primal-beasts',nome:'Consapevolezza Primitiva · Percezione delle Bestie',totale:1,usati:1,recupero:'lungo'});}finally{await act(async()=>root.unmount());host.remove();}
});

test('normal action spell does not inherit the outside-reaction default: Ranger Foe Slayer appears on all selectable rays',async()=>{
 const {chooseRangerEnemy}=require('@/lib/rangerExploration');
 const source={edition:'2014'},spell={id:'beam',type:'spell',name:'Deflagrazione Occulta',source,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:'36 m',attacco_incantesimo:'ranged',tipi_danno:['forza'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack',per:'beam'}}};
 const catalog={edition:'2014',classes:[{name:'Ranger',source}],baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:0,classes:['warlock'],coreIndexed:true}]};
 let attrs={classe:'Ranger',livello:20,regolamento:'2014',for:14,des:16,cos:14,int:12,sag:18,car:18,punti_ferita:100,pf_attuali:85,talenti:[{nome:'Iniziato Alla Magia',automazione:'magic-initiate',classe_talento:'warlock',trucchetti_talento:[{name:spell.name,level:0,id:spell.id}]}]};attrs={...attrs,...chooseRangerEnemy(attrs,{type:'undead'})};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 try{await act(async()=>root.render(<LivingCardsPanel embedded attributes={attrs} catalog={catalog} demoCards={[]} onChange={jest.fn()}/>));const button=[...host.querySelectorAll('button')].find(b=>b.textContent.includes(spell.name));expect(button).toBeTruthy();await act(async()=>button.click());const beam=host.querySelector('[data-testid="eldritch-beams"]');expect(beam).toBeTruthy();await act(async()=>beam.querySelector('input[type="checkbox"]').click());expect(beam.querySelectorAll('[data-testid="foe-slayer"]')).toHaveLength(4);}finally{await act(async()=>root.unmount());host.remove();}
});

test('a real reaction spell still defaults to outside the character turn',async()=>{
 const spell={id:'shield',type:'spell',name:'Scudo',attributes:{livello:1,tempo_lancio:'1 reazione',durata:'1 round',concentrazione:'No'}};
 const attrs={classe:'Mago',livello:1,int:16,regolamento:'2014',pf_attuali:18,incantesimi:[spell.name],slot_incantesimi:[{livello:1,totale:2,usati:0}]};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 try{await act(async()=>root.render(<LivingCardsPanel embedded attributes={attrs} demoCards={[spell]} onChange={jest.fn()}/>));const button=[...host.querySelectorAll('button')].find(b=>b.textContent.includes(spell.name));expect(button).toBeTruthy();await act(async()=>button.click());expect(host.querySelector('select[aria-label="Momento della reazione"]').value).toBe('outside');}finally{await act(async()=>root.unmount());host.remove();}
});
