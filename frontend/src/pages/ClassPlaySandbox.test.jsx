import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter} from "react-router-dom";
import {api} from "@/lib/api";
import ClassPlaySandbox from "./ClassPlaySandbox";
jest.mock("@/lib/api",()=>({api:{get:jest.fn(),post:jest.fn(),put:jest.fn(),delete:jest.fn()},artworkUrl:()=>null}));
jest.mock("@/components/Navbar",()=>()=>null);
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
global.IS_REACT_ACT_ENVIRONMENT=true;
const src={title:"Manuale del Giocatore",edition:"2014",page:76};
const catalog={edition:"2014",classes:[{name:"Ladro",source:src,progression:[{level:1,label:"Attacco Furtivo"}]}],subclasses:[],weapons:[{name:"Stocco",id:"stocco",category:"guerra_mischia",finesse:true,thrown:false,twoHanded:false,heavy:false,properties:"Accurata",source:src}],spells:[]};
test("local sandbox uses real session, switches profiles, resets and never writes card data",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);const root=createRoot(node);
 api.get.mockResolvedValue({data:catalog});
 const click=async selector=>act(async()=>node.querySelector(selector).click());
 try{
  await act(async()=>root.render(<MemoryRouter><ClassPlaySandbox/></MemoryRouter>));
  expect(node.textContent).toContain("Chierico dimostrativo");
  await click('[data-testid="demo-Ladro"]');
  expect(node.textContent).toContain("Ladro dimostrativo");
  expect(node.querySelector('[data-testid="play-save"]')).toBeNull();
  expect(node.querySelector('[data-testid="receive-reward-character"]')).toBeNull();
  const select=node.querySelector("select");
  expect(select.options.length).toBe(13);
  const oldHP=node.querySelector('[data-testid="play-hp"]').textContent;
  await click('[data-testid="play-damage"]');
  // The damage dialog must not bypass the class rules; only the resolved
  // event changes hit points.
  expect(node.querySelector('[data-testid="play-hp"]').textContent).toBe(oldHP);
  expect(node.querySelector('[data-testid="damage-rules-panel"]')).toBeTruthy();
  await click('[data-testid="apply-resolved-damage"]');
  expect(node.querySelector('[data-testid="play-hp"]').textContent).not.toBe(oldHP);
  expect(node.querySelector('[data-testid="damage-rules-panel"]')).toBeNull();
  await act(async()=>[...node.querySelectorAll("button")].find(b=>b.textContent.includes("RIPRISTINA LA PROVA")).click());
  expect(node.querySelector('[data-testid="play-hp"]').textContent).toBe(oldHP);
  await act(async()=>{select.value="Paladino";select.dispatchEvent(new Event("change",{bubbles:true}));});
  expect(node.textContent).toContain("Paladino dimostrativo");
  expect(api.get.mock.calls.every(([url])=>url==="/library/class-play-catalog")).toBe(true);
  expect(api.post).not.toHaveBeenCalled();expect(api.put).not.toHaveBeenCalled();expect(api.delete).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());node.remove();}
});

test("compact shared game panel: cleric channel, spell, concentration and sorcerer conversion/rest",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);const root=createRoot(node);
 api.get.mockClear();api.post.mockClear();api.put.mockClear();api.delete.mockClear();
 const spell=(id,name,duration)=>({id,type:"spell",name,attributes:{livello:1,tempo_lancio:"1 azione",durata:duration}});
 api.get.mockResolvedValue({data:{...catalog,classes:[...catalog.classes,{name:"Chierico",source:src},{name:"Stregone",source:src}],spells:[spell("bless","Benedizione","Concentrazione, fino a 1 minuto"),spell("missile","Dardo Incantato","Istantanea")]}});
 const byId=id=>node.querySelector('[data-testid="'+id+'"]');
 const click=async id=>{expect(byId(id)).toBeTruthy();await act(async()=>byId(id).click());};
 const press=async text=>{const btn=[...node.querySelectorAll("button")].find(b=>b.textContent.trim()===text&&!b.closest("[hidden]"));expect(btn).toBeTruthy();await act(async()=>btn.click());};
 try{
  await act(async()=>root.render(<MemoryRouter><ClassPlaySandbox/></MemoryRouter>));
  expect(byId("play-tab-combat").getAttribute("aria-pressed")).toBe("true");
  expect(node.querySelector("#play-section-spells").hidden).toBe(true);
  expect(byId("class-pool-channel").textContent).toBe("1/1");
  await click("class-open-channel");await click("class-use-channel");
  expect(byId("class-pool-channel").textContent).toBe("0/1");
  expect(byId("class-open-channel").disabled).toBe(true);
  expect(byId("play-attack").disabled).toBe(true);
  await click("play-tab-rest");await click("play-short-rest");await press("CONFERMA RIPOSO");
  await click("play-tab-combat");expect(byId("class-pool-channel").textContent).toBe("1/1");
  await click("turn-next-round");
  await click("play-tab-spells");expect(node.querySelector("#play-section-combat").hidden).toBe(true);
  await press("BenedizioneLivello 1");await press("LANCIA INCANTESIMO");
  expect(byId("play-slot-summary").textContent).toContain("3/4");
  expect(byId("turn-actions").textContent).toContain("Benedizione");
  expect(byId("play-attack").disabled).toBe(true);
  await click("demo-Stregone");
  expect(byId("class-pool-sorcery").textContent).toBe("5/5");
  await click("class-open-sorcery");await click("class-use-sorcery");
  expect(byId("class-pool-sorcery").textContent).toBe("3/5");
  expect(byId("class-open-sorcery").disabled).toBe(true);
  expect(byId("play-attack").disabled).toBe(false);
  expect(byId("play-slot-summary").textContent).toContain("L1 5/5");
  expect(byId("play-slot-summary").textContent).toContain("(+1 creato)");
  await click("play-tab-rest");await click("play-long-rest");await press("CONFERMA RIPOSO");
  await click("play-tab-combat");expect(byId("class-pool-sorcery").textContent).toBe("5/5");
  expect(byId("play-slot-summary").textContent).toContain("L1 4/4");
  expect(byId("play-slot-summary").textContent).not.toContain("creato");
  expect(api.post).not.toHaveBeenCalled();expect(api.put).not.toHaveBeenCalled();expect(api.delete).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());node.remove();}
});

test("cleric chooses actual attacks and spells, with automatic action economy and independent reaction",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);const root=createRoot(node);
 api.get.mockClear();api.post.mockClear();api.put.mockClear();api.delete.mockClear();
 const spell=(id,name,time)=>({id,type:"spell",name,attributes:{livello:1,tempo_lancio:time,durata:"Istantanea"}});
 api.get.mockResolvedValue({data:{...catalog,classes:[...catalog.classes,{name:"Chierico",source:src}],spells:[spell("word","Parola Guaritrice","1 azione bonus"),spell("cure","Cura Ferite","1 azione")]}});
 const byId=id=>node.querySelector('[data-testid="'+id+'"]');
 const click=async id=>{expect(byId(id)).toBeTruthy();await act(async()=>byId(id).click());};
 const button=text=>[...node.querySelectorAll("button")].find(b=>b.textContent.trim()===text&&!b.closest("[hidden]"));
 const press=async text=>{const btn=button(text);expect(btn).toBeTruthy();await act(async()=>btn.click());};
 try{
  await act(async()=>root.render(<MemoryRouter><ClassPlaySandbox/></MemoryRouter>));
  expect(byId("turn-action")).toBeNull();expect(byId("turn-bonus")).toBeNull();
  expect(byId("play-attack").disabled).toBe(false);
  await click("play-attack");
  expect(byId("play-attack").disabled).toBe(true);
  expect(byId("turn-reaction").disabled).toBe(false);
  expect(byId("class-open-channel").disabled).toBe(true);
  await click("play-tab-spells");
  await press("Parola GuaritriceLivello 1");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(false);
  await press("LANCIA INCANTESIMO");
  expect(byId("play-slot-summary").textContent).toContain("3/4");
  await press("GRIMORIO");await press("Parola GuaritriceLivello 1");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  await press("TORNA AL GRIMORIO");await press("Cura FeriteLivello 1");
  expect(button("LANCIA INCANTESIMO").disabled).toBe(true);
  expect(byId("play-slot-summary").textContent).toContain("3/4");
  await click("turn-reaction");expect(byId("turn-reaction").disabled).toBe(true);
  await click("turn-next-round");
  expect(byId("turn-reaction").disabled).toBe(false);
  await click("play-tab-combat");expect(byId("play-attack").disabled).toBe(false);
  await click("play-tab-spells");await press("TORNA AL GRIMORIO");
  await press("Parola GuaritriceLivello 1");expect(button("LANCIA INCANTESIMO").disabled).toBe(false);
  await press("LANCIA INCANTESIMO");await click("play-tab-combat");
  expect(byId("play-attack").disabled).toBe(false);await click("play-attack");expect(byId("play-attack").disabled).toBe(true);
  expect(api.post).not.toHaveBeenCalled();expect(api.put).not.toHaveBeenCalled();expect(api.delete).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());node.remove();}
});

test("multiclass laboratory selects verified rogue/fighter split, displays class levels, shared privileges and reset",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);const root=createRoot(node);
 api.get.mockResolvedValue({data:{...catalog,classes:[...catalog.classes,{name:"Guerriero",source:src,progression:[{level:2,label:"Azione Impetuosa"},{level:5,label:"Attacco Extra"}]}]}});
 const byId=id=>node.querySelector('[data-testid="'+id+'"]');
 const click=async id=>{expect(byId(id)).toBeTruthy();await act(async()=>byId(id).click());};
 try{
  await act(async()=>root.render(<MemoryRouter><ClassPlaySandbox/></MemoryRouter>));
  await click("demo-multiclass");
  expect(byId("multiclass-split").textContent).toContain("Livello 5");
  expect(byId("multi-level-0").value).toBe("3");expect(byId("multi-level-1").value).toBe("2");
  expect(byId("class-features").textContent).toContain("Ladro · Livello 3");
  expect(byId("class-features").textContent).toContain("Guerriero · Livello 2");
  expect(byId("class-feature-sneak").textContent).toContain("2d6");
  expect(byId("class-pool-surge").textContent).toBe("1/1");
  await click("class-use-surge");expect(byId("class-pool-surge").textContent).toBe("0/1");
  await act(async()=>{byId("multi-level-1").value="5";byId("multi-level-1").dispatchEvent(new Event("change",{bubbles:true}));});
  expect(byId("multiclass-split").textContent).toContain("Livello 8");
  expect(byId("play-attack").textContent).toContain("(2)");
  expect(byId("class-pool-surge").textContent).toBe("1/1");
  await click("multi-add-class");
  expect(byId("multi-class-2")).toBeTruthy();
  await act(async()=>{byId("multi-class-2").value="Stregone";byId("multi-class-2").dispatchEvent(new Event("change",{bubbles:true}));});
  await act(async()=>{byId("multi-level-2").value="3";byId("multi-level-2").dispatchEvent(new Event("change",{bubbles:true}));});
  expect(byId("multiclass-split").textContent).toContain("Livello 11");
  expect(byId("class-features").textContent).toContain("Stregone · Livello 3");
  expect(byId("class-pool-sorcery").textContent).toBe("3/3");
  expect(byId("play-slot-summary").textContent).toContain("4/4");
  await click("multi-remove-2");
  expect(byId("multiclass-split").textContent).toContain("Livello 8");
  await click("demo-level-up");
  await act(async()=>{byId("multiclass-level-choice").value="Guerriero";byId("multiclass-level-choice").dispatchEvent(new Event("change",{bubbles:true}));});
  for(const [id,value] of [["ability-advance-mode","scores"],["ability-advance-first","for"],["ability-advance-second","for"]]){
   await act(async()=>{byId(id).value=value;byId(id).dispatchEvent(new Event("change",{bubbles:true}));});
  }
  await click("review-multi-level");await click("confirm-multi-level");
  expect(byId("multi-level-0").value).toBe("3");expect(byId("multi-level-1").value).toBe("6");
  expect(byId("multiclass-split").textContent).toContain("Livello 9");
  expect(api.post).not.toHaveBeenCalled();expect(api.put).not.toHaveBeenCalled();expect(api.delete).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());node.remove();}
});
