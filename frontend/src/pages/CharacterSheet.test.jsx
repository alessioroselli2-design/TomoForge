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

