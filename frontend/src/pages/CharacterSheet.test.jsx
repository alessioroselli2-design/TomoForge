import React, { act } from "react";
import { readFileSync } from "fs";
import { resolve } from "path";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { api } from "@/lib/api";
import CharacterSheet from "./CharacterSheet";
import {addDirectReward} from "@/lib/directRewards";
import {proposeEvolution} from "@/lib/cardEvolutions";

global.IS_REACT_ACT_ENVIRONMENT = true;

jest.mock("@/lib/api", () => ({
  api: { get: jest.fn(), put: jest.fn(), post: jest.fn() },
}));

jest.mock("@/components/Navbar", () => () => <nav />);
jest.mock("@/context/AuthContext", () => ({useAuth:()=>({user:{user_id:"sheet-test"}})}));

jest.mock("sonner", () => ({
  toast: {
    error: jest.fn(),
    message: jest.fn(),
    success: jest.fn(),
  },
}));

const emptyCharacter = {
  id: "empty-character",
  type: "character",
  name: "",
  attributes: {},
};

const typicalCharacter = {
  id: "typical-character",
  type: "character",
  name: "Lia della Torre",
  attributes: {
    livello: "5",
    razza: "Elfa",
    classe: "Maga",
    classe_armatura: "14",
    punti_ferita: "32",
    for: "8",
    des: "14",
    cos: "13",
    int: "18",
    sag: "12",
    car: "10",
    incantesimi: ["Dardo incantato", "Scudo"],
    equipaggiamento: ["Bastone", "Libro degli incantesimi"],
  },
};

const richCharacter = {
  id: "rich-character",
  type: "character",
  name: "Alyndra-la-Custode-della-Conoscenza-Senza-Confini",
  description: "Una storia molto lunga che deve restare nel riquadro anche quando il testo continua oltre una riga normale.",
  attributes: {
    ...typicalCharacter.attributes,
    privilegi: Array.from({ length: 10 }, (_, index) => `Privilegio ${index + 1}`),
    incantesimi: Array.from({ length: 18 }, (_, index) => `Incantesimo di prova ${index + 1}`),
    equipaggiamento: Array.from({ length: 18 }, (_, index) => `Equipaggiamento di prova ${index + 1}`),
    linguaggi: ["Comune", "Elfico", "Draconico", "Infernale"],
    competenze_armi: "Arco-lungo-con-un-identificatore-molto-lungo-senza-spazi",
  },
};

describe("CharacterSheet printable layout", () => {
  let container;
  let root;

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    api.get.mockImplementation((path) => {
      if (path.startsWith("/cards/")) return Promise.resolve({ data: typicalCharacter });
      return Promise.resolve({ data: { records: [] } });
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  const renderSheet = async (card,extra={}) => {
    api.get.mockImplementation((path) => {
      if (Object.hasOwn(extra,path)) return Promise.resolve({data:extra[path]});
      if (path.startsWith("/cards/")) return Promise.resolve({ data: card });
      return Promise.resolve({ data: { records: [] } });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={[`/carta/${card.id}/scheda`]}>
          <Routes>
            <Route path="/carta/:id/scheda" element={<CharacterSheet />} />
            <Route path="/carta/:id" element={<div data-testid="returned-card"/>}/>
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
      await Promise.resolve();
    });
  };

  it.each([
    ["empty", emptyCharacter],
    ["typical", typicalCharacter],
    ["rich", richCharacter],
  ])("keeps both printable A4 faces available for a %s character", async (_scenario, card) => {
    await renderSheet(card);

    expect(container.querySelector('[data-testid="character-sheet"]')).not.toBeNull();
    expect(container.querySelectorAll(".tf-sheet-a4")).toHaveLength(2);
    expect(container.querySelectorAll(".tf-print-columns")).toHaveLength(2);
    expect(container.querySelectorAll(".tf-print-abilities")).toHaveLength(1);
    expect(container.querySelector('[data-testid="print-character-sheet"]')).not.toBeNull();
  });

  it("shows a verified active wild form in the actual printable sheet without overwriting base character attributes", async () => {
    const {catalog}=require("@/lib/wildShapeFixtures"),{applyClassFeature}=require("@/lib/classFeatures");
    const attrs={...typicalCharacter.attributes,classe:"Druido",livello:6,sottoclasse:"Circolo delle Stelle",regolamento:"2014",for:8,des:10,cos:16,int:14,sag:18,car:10,pf_attuali:25};
    const patch=applyClassFeature(attrs,"wild-shape",{catalog,recordId:"Lupo"});
    await renderSheet({...typicalCharacter,attributes:{...attrs,...patch}});
    const face=container.querySelector(".tf-sheet-a4"),scores=face.querySelector(".tf-print-abilities");
    expect(face.textContent).toContain("Forma Selvatica attiva: Lupo");
    expect(scores.children[0].textContent).toContain("12");
    expect(scores.children[0].textContent).toContain("Base 8");
    expect(scores.children[4].textContent).toContain("18");
    expect(face.textContent).toContain("Della forma");
    expect(face.textContent).toContain("12 m");
    expect(api.put).not.toHaveBeenCalled();
  });

  it("keeps the last rich spell and equipment entry in the document instead of clipping the lists", async () => {
    await renderSheet(richCharacter);

    expect(container.textContent).toContain("Incantesimo di prova 18");
    expect(container.textContent).toContain("Equipaggiamento di prova 18");
    expect(container.textContent).toContain("Arco-lungo-con-un-identificatore-molto-lungo-senza-spazi");
    expect(container.querySelectorAll(".tf-wrap-anywhere").length).toBeGreaterThan(0);

    const faces = container.querySelectorAll(".tf-sheet-a4");
    const sectionsAfterBack = [];
    for (let sibling = faces[1].nextElementSibling; sibling; sibling = sibling.nextElementSibling) {
      if (sibling.tagName === "SECTION") sectionsAfterBack.push(sibling);
    }
    expect(sectionsAfterBack).not.toHaveLength(0);
    expect(sectionsAfterBack.every((section) => section.classList.contains("no-print"))).toBe(true);
  });

  const click = async (testId) => {
    const button = container.querySelector(`[data-testid="${testId}"]`);
    expect(button).not.toBeNull();
    await act(async () => { button.click(); });
  };

  const setField = async (testId,value) => {
    const node=container.querySelector(`[data-testid="${testId}"]`);
    expect(node).not.toBeNull();
    await act(async()=>{
      const prototype=node.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype,"value").set.call(node,value);
      node.dispatchEvent(new Event(node.tagName==="SELECT"?"change":"input",{bubbles:true}));
    });
  };

  it("activates Starry Form directly in play, uses the shared resource, calculates real dice, advances and saves atomically", async()=>{
    const character={...typicalCharacter,version:4,attributes:{...typicalCharacter.attributes,classe:"Druido",sottoclasse:"Circolo delle Stelle",sag:"18",risorse_gioco:[{id:"wild",nome:"Forma Selvatica",totale:2,usati:0,recupero:"breve"}]}};
    await renderSheet(character);
    expect(container.querySelector('[data-testid="starry-uses"]').textContent).toBe("2/2");
    await click("starry-open");
    await click("starry-select-archer");
    await click("starry-activate");
    expect(container.querySelector('[data-testid="starry-active"]').textContent).toBe("Arciere attivo");
    expect(container.querySelector('[data-testid="starry-uses"]').textContent).toBe("1/2");
    expect(container.querySelector('[data-testid="starry-remaining"]').textContent).toBe("100");
    await setField("starry-roll-0","6");
    expect(container.querySelector('[data-testid="starry-roll-total"]').textContent).toBe("10");
    await click("starry-next-round");
    expect(container.querySelector('[data-testid="starry-remaining"]').textContent).toBe("99");
    expect(api.put).not.toHaveBeenCalled();
    api.put.mockImplementationOnce((_path,body)=>Promise.resolve({data:{...character,attributes:body.attributes,version:5}}));
    await click("play-save");
    expect(api.put).toHaveBeenCalledTimes(1);
    const payload=api.put.mock.calls[0][1];
    expect(payload.version).toBe(4);
    expect(payload.attributes).toMatchObject({classe_armatura:"14",punti_ferita:"32",risorse_gioco:[{id:"wild",nome:"Forma Selvatica",totale:2,usati:1,recupero:"breve"}],trasformazione_attiva:{variant:"archer",remaining_rounds:99}});
    expect(payload.attributes.effetti_attivi).toEqual([]);
    expect(container.querySelector('[data-testid="starry-active"]').textContent).toBe("Arciere attivo");
    await click("starry-end");
    expect(container.querySelector('[data-testid="starry-active"]')).toBeNull();
    expect(container.querySelector('[data-testid="starry-uses"]').textContent).toBe("1/2");
  });

  it("saves the actual optional initial Starry Archer hit in the shared turn without consuming a second use",async()=>{
    const character={...typicalCharacter,version:4,attributes:{...typicalCharacter.attributes,classe:"Druido",sottoclasse:"Circolo delle Stelle",sag:"18",risorse_gioco:[{id:"wild",nome:"Forma Selvatica",totale:2,usati:0,recupero:"breve"}]}};
    await renderSheet(character);await click("starry-open");await click("starry-select-archer");await click("starry-activate");
    await setField("starry-attack-target","Orco");await setField("starry-attack-distance","18");await setField("starry-attack-ac","14");await setField("starry-attack-first","12");await setField("starry-roll-0","6");
    expect(container.querySelector('[data-testid="starry-attack-outcome"]').textContent).toContain("colpito");
    await click("starry-attack-submit");expect(container.querySelector('[data-testid="starry-last-attack"]').textContent).toContain("10 danni radiosi");
    expect(container.querySelector('[data-testid="starry-attack-submit"]').disabled).toBe(true);
    api.put.mockImplementationOnce((_path,body)=>Promise.resolve({data:{...character,attributes:body.attributes,version:5}}));await click("play-save");
    expect(api.put.mock.calls[0][1].attributes).toMatchObject({risorse_gioco:[{id:"wild",nome:"Forma Selvatica",totale:2,usati:1,recupero:"breve"}],turno_gioco:{bonus:true,lastStarryArcher:{target:"Orco",outcome:"hit",damage:10,initial:true}}});
  });

  it("casts prepared cards from the single grimoire with their saved duration and concentration, no redundant prompts",async()=>{
    const character={...typicalCharacter,version:4,attributes:{...typicalCharacter.attributes,classe:"Druido",sottoclasse:"Circolo delle Stelle",incantesimi:["Dissolvi Magie","Incantesimo di prova"],slot_incantesimi:[{livello:3,totale:3,usati:0}],risorse_gioco:[{id:"old",nome:"Forma selvatica / forma siderale",totale:2,usati:0,recupero:"breve"},{id:"new",nome:"Forma Selvatica",totale:2,usati:1,recupero:"breve"}]}};
    const cards=[{id:"dispel",type:"spell",name:"Dissolvi Magie",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea"}},{id:"timed",type:"spell",name:"Incantesimo di prova",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 minuto"}}];
    await renderSheet(character,{"/cards":cards});
    const living=container.querySelector('[data-testid="living-cards"]');
    const press=async (label,scope=living)=>{
      const button=[...scope.querySelectorAll("button")].find(b=>b.textContent.trim()===label);
      expect(button).toBeDefined();
      await act(async()=>button.click());
    };
    expect(container.querySelector('[data-testid="starry-uses"]').textContent).toBe("1/2");
    await click("play-tab-spells");
    expect(living.querySelector('[data-testid="grimoire-slots"]').textContent).toContain("3/3");
    await press("Dissolvi MagieLivello 3");
    expect(living.textContent).not.toContain("Confermo che");
    expect(living.querySelector('select[aria-label="Durata in gioco"]')).toBeNull();
    expect(living.textContent).toContain("Senza concentrazione");
    await press("LANCIA INCANTESIMO");
    expect(living.textContent).toContain("Nessun effetto attivo");
    await press("GRIMORIO");
    expect(living.querySelector('[data-testid="grimoire-slots"]').textContent).toContain("2/3");
    await press("Incantesimo di provaLivello 3");
    expect(living.textContent).toContain("10 round");
    const launch=[...living.querySelectorAll("button")].find(b=>b.textContent.trim()==="LANCIA INCANTESIMO");
    expect(launch.disabled).toBe(true);
    expect(living.textContent).toContain("Azione già utilizzata");
    await click("turn-next-round");
    expect(launch.disabled).toBe(false);
    await press("LANCIA INCANTESIMO");
    expect(living.textContent).toContain("10 round rimanenti");
    await click("turn-next-round");
    expect(living.textContent).toContain("9 round rimanenti");
    api.put.mockImplementationOnce((_path,body)=>Promise.resolve({data:{...character,attributes:body.attributes,version:5}}));
    await click("play-save");
    const saved=api.put.mock.calls[0][1].attributes;
    expect(saved.risorse_gioco).toHaveLength(1);
    expect(saved.risorse_gioco[0].usati).toBe(1);
    expect(saved.slot_incantesimi[0].usati).toBe(2);
    expect(saved.effetti_attivi[0]).toMatchObject({remaining_rounds:9,concentration:true});
    expect(saved.turno_gioco).toMatchObject({round:3,action:false,bonus:false,reaction:false});
  });

  it("takes a physical hit-die roll, updates matching slots and saves exactly once without overwriting game state",async()=>{
    const slots=[{livello:1,totale:4,usati:2,recupero:"lungo"},{livello:2,totale:3,usati:1,recupero:"lungo"},{livello:3,totale:2,usati:2,recupero:"lungo"}];
    const character={...typicalCharacter,version:4,attributes:{...typicalCharacter.attributes,classe:"Druido",sottoclasse:"Circolo delle Stelle",dadi_vita:"5d8",cos:"16",pf_attuali:"20",pf_temporanei:"3",slot_incantesimi:slots}};
    const rules={version:4,hit_die:"d8",current:{slot_incantesimi:slots.map(r=>({...r,usati:0}))},next:{slot_incantesimi:slots.map(r=>({...r,usati:0,totale:r.livello===3?3:r.totale}))}};
    await renderSheet(character,{[`/cards/${character.id}/level-up-preview`]:rules});
    await click("open-level-up");
    expect(container.querySelector('[data-testid="level-up-hp-mode"]').value).toBe("roll");
    expect(container.querySelector('[data-testid="review-level-up"]').disabled).toBe(true);
    expect(container.querySelector('[data-testid="level-up-slot-mode"]')).toBeNull();
    expect(container.textContent).toContain("Slot incantesimi · automatici");
    await setField("level-up-roll","6");
    expect(container.querySelector('[data-testid="level-up-hp-total"]').textContent).toContain("32 → 41");
    await click("review-level-up");
    expect(api.put).not.toHaveBeenCalled();
    api.put.mockImplementationOnce((_path,body)=>Promise.resolve({data:{...character,attributes:body.attributes,version:5}}));
    await click("confirm-level-up");
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(api.put).toHaveBeenCalledWith(`/cards/${character.id}`,{version:4,attributes:{...character.attributes,livello:"6",punti_ferita:"41",pf_attuali:"29",dadi_vita:"6d8",bonus_competenza:"+3",caratteristica_incantatore:"Saggezza",modificatore_incantatore:"+1",cd_incantesimi:"12",bonus_attacco_incantesimi:"+4",slot_incantesimi:slots.map(r=>({...r,totale:r.livello===3?3:r.totale}))}},{timeout:30000});
    expect(container.querySelector('[data-testid="character-level-up"]')).toBeNull();
    expect(container.querySelector('[data-testid="level-up-check-privileges"]')).not.toBeNull();
  });

  it("saves a real multiclass card by advancing only the selected class, exactly once",async()=>{
    const character={...typicalCharacter,version:4,attributes:{...typicalCharacter.attributes,classe:"Ladro",sottoclasse:"Furfante",livello:5,cos:"14",des:"16",for:"16",pf_attuali:"20",dadi_vita:"3d8 + 2d10",regolamento:"2014",livelli_classi:[{classe:"Ladro",livello:3,sottoclasse:"Furfante"},{classe:"Guerriero",livello:2,sottoclasse:""}]}};
    const catalog={edition:"2014",classes:[],subclasses:[{id:"s",name:"Campione",parent:"Guerriero",source:{edition:"2014"}}]};
    await renderSheet(character,{"/library/class-play-catalog":catalog});
    await click("open-level-up");
    await setField("multiclass-level-choice","Guerriero");
    await setField("multiclass-level-subclass","Campione");
    await click("review-multi-level");
    expect(api.put).not.toHaveBeenCalled();
    api.put.mockImplementationOnce((_path,body)=>Promise.resolve({data:{...character,attributes:body.attributes,version:5}}));
    await click("confirm-multi-level");
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(api.put.mock.calls[0][1].attributes).toMatchObject({livello:6,punti_ferita:"40",pf_attuali:"28",livelli_classi:[{classe:"Ladro",livello:3,sottoclasse:"Furfante"},{classe:"Guerriero",livello:3,sottoclasse:"Campione"}]});
  });

  it("enables trusted manual completion on a valid multiclass sheet and projects the imported base speed",async()=>{
    const character={...typicalCharacter,version:4,attributes:{...typicalCharacter.attributes,classe:"Monaco",livello:11,regolamento:"2014",des:16,cos:14,for:14,sag:16,velocita:"",livelli_classi:[{classe:"Monaco",livello:6},{classe:"Barbaro",livello:5}]}};
    const marker={version:1,origin:"race",reference_id:"race"};
    const changes=[{field:"velocita",before:"",after:"9 m"},{field:"velocita_base_gioco",before:null,after:marker}];
    await renderSheet(character,{"/library/class-play-catalog":{edition:"2014",classes:[],subclasses:[]}});
    expect(container.querySelector('[data-testid="complete-sheet-from-manuals"]').disabled).toBe(false);
    api.get.mockResolvedValueOnce({data:{version:4,changes}});
    await click("complete-sheet-from-manuals");
    expect(container.textContent).toContain("Base importata dal manuale");
    api.post.mockResolvedValueOnce({data:{...character,version:5,attributes:{...character.attributes,velocita:"9 m",velocita_base_gioco:marker}}});
    await click("confirm-manual-update");
    expect(container.textContent).toContain("16,5 m");
    expect(api.post).toHaveBeenCalledWith(`/cards/${character.id}/manual-completion`,{version:4},{timeout:30000});
  });

  it("shows subclass owners when an existing character uses accepted class aliases",async()=>{
    const character={...typicalCharacter,attributes:{...typicalCharacter.attributes,classe:"Rogue",sottoclasse:"Furfante",livello:6,regolamento:"2014",livelli_classi:[{classe:"Rogue",livello:3,sottoclasse:"Furfante"},{classe:"Fighter",livello:3,sottoclasse:"Campione"}]}};
    await renderSheet(character,{"/library/class-play-catalog":{edition:"2014",classes:[],subclasses:[]}});
    expect(container.textContent).toContain("Ladro 3 · Furfante · Guerriero 3 · Campione");
  });

  it("displays separate spell DC and attack for different multiclass casting abilities",async()=>{
    const character={...typicalCharacter,attributes:{...typicalCharacter.attributes,classe:"Druido",livello:5,sag:16,int:18,cd_incantesimi:"99",regolamento:"2014",livelli_classi:[{classe:"Druido",livello:3},{classe:"Mago",livello:2}]}};
    await renderSheet(character,{"/library/class-play-catalog":{edition:"2014",classes:[],subclasses:[]}});
    expect(container.textContent).toContain("Druido: 14 · Mago: 15");
    expect(container.textContent).toContain("Druido: +6 · Mago: +7");
    expect(api.put).not.toHaveBeenCalled();
  });

  it("displays calculated passive checks for a multiclass character without rolling or saving",async()=>{
    const character={...typicalCharacter,attributes:{...typicalCharacter.attributes,classe:"Ladro",sottoclasse:"Furfante",livello:5,sag:"16",int:"12",regolamento:"2014",talenti:["Osservatore"],competenze:["Percezione"],maestria_abilita:["Percezione"],livelli_classi:[{classe:"Ladro",livello:3,sottoclasse:"Furfante"},{classe:"Bardo",livello:2,sottoclasse:""}]}};
    await renderSheet(character,{"/library/class-play-catalog":{edition:"2014",classes:[],subclasses:[]}});
    expect(container.querySelector('[data-testid="passive-check"]').textContent).toContain("24");
    const choose=container.querySelector('select[aria-label="Tipo di tiro"]').closest("details").querySelectorAll("select");
    const ability=Array.from(choose).find(el=>Array.from(el.options).some(opt=>opt.value==="Indagare"));
    expect(ability).not.toBeNull();
    await act(async()=>{ability.value="Indagare";ability.dispatchEvent(new Event("change",{bubbles:true}));});
    expect(container.querySelector('[data-testid="passive-check"]').textContent).toContain("17");
    expect(api.put).not.toHaveBeenCalled();
  });

  it("adds Dungeon Delver advantage from the actual secret-door context only",async()=>{
    const character={...typicalCharacter,attributes:{...typicalCharacter.attributes,classe:"Ladro",livello:5,sag:"16",regolamento:"2014",talenti:["Esperto di Dungeon"],competenze:["Percezione"]}};
    await renderSheet(character,{"/library/class-play-catalog":{edition:"2014",classes:[],subclasses:[]}});
    expect(container.querySelector('[data-testid="passive-check"]').textContent).toContain("16");
    const fact=container.querySelector('[aria-label="Circostanza Esperto di Dungeon"]');
    expect(fact).not.toBeNull();
    await act(async()=>{fact.value="secret";fact.dispatchEvent(new Event("change",{bubbles:true}));});
    expect(container.querySelector('[data-testid="passive-check"]').textContent).toContain("21");
    expect(container.textContent).toContain("Vantaggio · Esperto di Dungeon");
    expect(api.put).not.toHaveBeenCalled();
  });

  it("prevents a second advancement after a timeout; fixed HP requires a deliberate choice",async()=>{
    const character={...typicalCharacter,version:4,attributes:{...typicalCharacter.attributes,dadi_vita:"d6",sottoclasse:"Scuola di Invocazione"}};
    await renderSheet(character,{[`/cards/${character.id}/level-up-preview`]:{version:4,current:{},next:{},hit_die:"d6"}});
    await click("open-level-up");
    await setField("level-up-hp-mode","fixed");
    await click("review-level-up");
    api.put.mockRejectedValueOnce({code:"ECONNABORTED"});
    await click("confirm-level-up");
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-testid="open-level-up"]').disabled).toBe(true);
    expect(container.textContent).toContain("Salvataggio non confermato");
  });

  it("bounds manual lookups and releases the preview button after a timeout", async () => {
    await renderSheet(typicalCharacter);
    expect(api.get).toHaveBeenCalledWith("/library", expect.objectContaining({ timeout: 30000 }));
    api.get.mockRejectedValueOnce({ code: "ECONNABORTED" });
    await click("complete-sheet-from-manuals");
    expect(api.get).toHaveBeenCalledWith(`/cards/${typicalCharacter.id}/manual-completion-preview`, { timeout: 30000 });
    expect(container.textContent).toContain("entro 30 secondi");
    expect(container.querySelector('[data-testid="complete-sheet-from-manuals"]').disabled).toBe(false);
    expect(api.post).not.toHaveBeenCalled();
  });

  it("does not retry a possibly committed update before reloading the saved version", async () => {
    await renderSheet({ ...typicalCharacter, version: 3 });
    api.get.mockResolvedValueOnce({ data: { version: 3, changes: [{ field: "dadi_vita", before: "", after: "d6" }] } });
    await click("complete-sheet-from-manuals");
    api.post.mockRejectedValueOnce({ code: "ECONNABORTED" });
    await click("confirm-manual-update");
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith(`/cards/${typicalCharacter.id}/manual-completion`, { version: 3 }, { timeout: 30000 });
    expect(container.querySelector('[data-testid="manual-update-preview"]')).toBeNull();
    expect(container.querySelector('[data-testid="complete-sheet-from-manuals"]').disabled).toBe(true);
    api.get.mockResolvedValueOnce({ data: { ...typicalCharacter, version: 4 } });
    await click("reload-manual-update");
    expect(api.get).toHaveBeenCalledWith(`/cards/${typicalCharacter.id}`, { timeout: 30000 });
    expect(container.querySelector('[data-testid="reload-manual-update"]')).toBeNull();
    expect(container.querySelector('[data-testid="complete-sheet-from-manuals"]').disabled).toBe(false);
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it("shows a direct gift only on the chosen character and outside printable faces",async()=>{
    addDirectReward("sheet-test",{characterId:typicalCharacter.id,characterName:typicalCharacter.name,title:"Pozione",hint:"",names:["Pozione"],mystery:false,state:"pending",cards:[],token:"claim."+"a".repeat(64),expires:Date.now()/1000+3600});
    await renderSheet(typicalCharacter);
    const inbox=container.querySelector('[data-testid="direct-reward-inbox"]');
    expect(inbox).not.toBeNull();
    expect(inbox.textContent).toContain("RITIRA RICOMPENSA");
    expect(inbox.closest(".no-print")).not.toBeNull();
    expect(inbox.closest(".tf-sheet-a4")).toBeNull();
  });

  it("shows a proposed evolution only on the chosen character and outside printable faces",async()=>{
    proposeEvolution("sheet-test",{id:"proposal",cardId:"staff",cardName:"Bastone",characterId:typicalCharacter.id,characterName:typicalCharacter.name,stage:"Risvegliato",power:"Una luce.",event:"Santuario",at:Date.now(),state:"pending"});
    await renderSheet(typicalCharacter);
    const inbox=container.querySelector('[data-testid="evolution-inbox"]');
    expect(inbox).not.toBeNull();
    expect(inbox.textContent).toContain("EVOLVI CARTA");
    expect(inbox.closest(".no-print")).not.toBeNull();
  });

  it("loads equipped source, displays dynamic AC and persists only base data and settings",async()=>{
    const armor={id:"hide",type:"item",name:"Pelle",attributes:{},reference_ids:["ref_hide"]};
    const record={id:"ref_hide",is_trusted:true,attributes:{tipo:"Armatura (cuoio borchiato)",stadi_evolutivi:{dormiente:["+1 CA"],risvegliato:["+2 CA al posto di +1"],esaltato:["+3 CA al posto di +2"]}}};
    const character={...typicalCharacter,version:3,attributes:{...typicalCharacter.attributes,equipaggiamento_attivo:{armor:{card_id:armor.id,name:armor.name,type:armor.type}},effetti_equipaggiamento:{enabled:true,baseAc:12,attuned:[{id:armor.id,name:armor.name}],weapons:{}}}};
    await renderSheet(character,{"/cards/hide":armor,"/library/ref_hide":record,"/cards":[armor]});
    expect(api.get).toHaveBeenCalledWith("/library/ref_hide",expect.objectContaining({timeout:15000}));
    expect(container.querySelector(".tf-sheet-a4 header").textContent).toContain("CA15In gioco");
    await act(async()=>container.querySelector('[data-testid="equipment-play"] > button').click());
    expect(container.querySelector('[data-testid="dynamic-ac"]').textContent).toBe("15");
    await act(async()=>container.querySelector('button[aria-label="Armatura: Pelle"]').click());
    await act(async()=>Array.from(container.querySelectorAll("button")).find(b=>b.textContent==="RIPONI").click());
    expect(container.querySelector('[data-testid="dynamic-ac"]').textContent).toBe("12");
    api.put.mockResolvedValueOnce({data:{...character,version:4,attributes:{...character.attributes,equipaggiamento_attivo:{}}}});
    await click("play-save");
    expect(api.put).toHaveBeenCalledWith("/cards/"+character.id,{version:3,attributes:expect.objectContaining({classe_armatura:"14",equipaggiamento_attivo:{}})});
  });

  it("equip and put away immediately update AC without an activation step",async()=>{
    const armor={id:"plates",type:"armor",name:"Armatura di piastre",attributes:{classe_armatura:"18"}};
    const character={...typicalCharacter,version:3,attributes:{...typicalCharacter.attributes,equipaggiamento:[armor.name]}};
    await renderSheet(character,{"/cards/plates":armor,"/cards":[armor]});
    expect(container.querySelector('[data-testid="equipment-ca"]').textContent).toBe("14");
    await act(async()=>container.querySelector('[data-testid="equipment-play"] > button').click());
    expect(container.textContent).not.toContain("ATTIVA EFFETTI");
    await act(async()=>container.querySelector('button[aria-label="Armatura: spazio libero"]').click());
    await act(async()=>Array.from(container.querySelectorAll("button")).find(b=>b.textContent.includes("Armatura di piastre")).click());
    await act(async()=>Array.from(container.querySelectorAll("button")).find(b=>b.textContent==="EQUIPAGGIA CARTA").click());
    expect(container.querySelector('[data-testid="equipment-ca"]').textContent).toBe("18");
    expect(container.querySelector(".tf-sheet-a4 header").textContent).toContain("CA18In gioco");
    await act(async()=>Array.from(container.querySelectorAll("button")).find(b=>b.textContent==="RIPONI").click());
    expect(container.querySelector('[data-testid="equipment-ca"]').textContent).toBe("14");
    expect(api.put).not.toHaveBeenCalled();
  });

  it("saves equipment before returning to the character card, keeping the base CA",async()=>{
    const armor={id:"plates",type:"armor",name:"Armatura di piastre",attributes:{classe_armatura:"18"}};
    const character={...typicalCharacter,version:3,attributes:{...typicalCharacter.attributes,equipaggiamento:[armor.name]}};
    await renderSheet(character,{"/cards/plates":armor,"/cards":[armor]});
    await act(async()=>container.querySelector('[data-testid="equipment-play"] > button').click());
    await act(async()=>container.querySelector('button[aria-label="Armatura: spazio libero"]').click());
    await act(async()=>Array.from(container.querySelectorAll("button")).find(b=>b.textContent.includes("Armatura di piastre")).click());
    await act(async()=>Array.from(container.querySelectorAll("button")).find(b=>b.textContent==="EQUIPAGGIA CARTA").click());
    const next={...character,version:4,attributes:{...character.attributes,equipaggiamento_attivo:{armor:{card_id:armor.id,name:armor.name,type:armor.type}}}};
    api.put.mockResolvedValueOnce({data:next});
    expect(container.querySelector('[data-testid="return-character-card"]').textContent).toContain("SALVA E TORNA ALLA CARTA");
    await act(async()=>container.querySelector('[data-testid="return-character-card"]').click());
    expect(api.put).toHaveBeenCalledWith("/cards/"+character.id,{version:3,attributes:expect.objectContaining({classe_armatura:"14",equipaggiamento_attivo:next.attributes.equipaggiamento_attivo})});
    expect(container.querySelector('[data-testid="returned-card"]')).not.toBeNull();
  });

  it("locks the native print layout to a marginless two-face A4 geometry", () => {
    const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");

    expect(css).toMatch(/@page\s*\{[\s\S]*size:\s*A4 portrait;[\s\S]*margin:\s*0;/);
    expect(css).toMatch(/body\s*\{\s*margin:\s*0 !important;/);
    expect(css).toMatch(/\.character-sheet-page \.tf-sheet-a4\s*\{[\s\S]*width:\s*210mm !important;[\s\S]*min-height:\s*297mm;[\s\S]*margin:\s*0 !important;/);
    expect(css).toMatch(/\[data-testid="character-sheet"\]\s*\{[\s\S]*width:\s*210mm !important;[\s\S]*max-width:\s*none !important;/);
    expect(css).toMatch(/\.tf-print-abilities\s*\{[\s\S]*repeat\(6, minmax\(0, 1fr\)\) !important;/);
    expect(css).toMatch(/\.tf-print-front-columns\s*\{[\s\S]*minmax\(0, 1\.1fr\) minmax\(0, \.9fr\) !important;/);
    expect(css).toMatch(/\.tf-print-back-columns\s*\{[\s\S]*minmax\(0, 1\.15fr\) minmax\(0, \.85fr\) !important;/);
  });
});




