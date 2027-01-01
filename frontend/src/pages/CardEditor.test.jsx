import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { api } from "@/lib/api";
import CardEditor from "./CardEditor";

global.IS_REACT_ACT_ENVIRONMENT = true;

jest.mock("@/lib/api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  },
}));

jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: { is_premium: true } }),
}));

jest.mock("@/components/Navbar", () => () => <nav />);
jest.mock("@/components/LibraryCoverageReadiness", () => () => null);
jest.mock("@/components/PremiumDialog", () => ({
  PremiumDialog: ({ open }) => (open ? <div /> : null),
}));
jest.mock("@/components/CardAppearanceControls", () => ({
  CardAppearanceControls: () => <div />,
}));
jest.mock("@/components/ReferenceUpdatesPanel", () => ({
  ReferenceUpdatesPanel: () => <div />,
}));
let mockUseRealAttributes=false;
jest.mock("@/components/AttributeEditor", () => ({
  __esModule: true,
  default: (props) => mockUseRealAttributes?require("react").createElement(jest.requireActual("@/components/AttributeEditor").default,props):<div />,
}));
jest.mock("@/components/TradingCard", () => ({
  CardFront: () => <div />,
  CardBack: () => <div />,
}));

jest.mock("framer-motion", () => ({
  motion: {
    div: ({ children, animate, initial, layout, transition, ...props }) => <div {...props}>{children}</div>,
  },
}));

jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

jest.mock("@/components/ui/button", () => ({
  Button: ({ children, ...props }) => <button {...props}>{children}</button>,
}));

jest.mock("@/components/ui/input", () => ({
  Input: (props) => <input {...props} />,
}));

jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props) => <textarea {...props} />,
}));

jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }) => <label {...props}>{children}</label>,
}));

jest.mock("@/components/ui/select", () => {
  const React = require("react");
  const SelectContext = React.createContext(null);
  return {
    Select: ({ children, onValueChange }) => (
      <SelectContext.Provider value={onValueChange}>{children}</SelectContext.Provider>
    ),
    SelectContent: ({ children }) => <div>{children}</div>,
    SelectItem: ({ children, ...props }) => <div {...props}>{children}</div>,
    SelectTrigger: ({ children, ...props }) => {
      const onValueChange = React.useContext(SelectContext);
      return <button {...props} onClick={() => onValueChange?.("class")}>{children}</button>;
    },
    SelectValue: ({ children }) => <span>{children}</span>,
  };
});

jest.mock("@/components/ui/accordion", () => ({
  Accordion: ({ children }) => <div>{children}</div>,
  AccordionContent: ({ children }) => <div>{children}</div>,
  AccordionItem: ({ children }) => <div>{children}</div>,
  AccordionTrigger: ({ children }) => <button type="button">{children}</button>,
}));

jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, ...props }) => (
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onCheckedChange?.(event.target.checked)}
      {...props}
    />
  ),
}));

describe("CardEditor preload dashboard", () => {
  let container;
  let root;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseRealAttributes=false;
    Element.prototype.scrollIntoView = jest.fn();
    api.post.mockResolvedValue({ data: {} });
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  it("derives new level-one starting HP, dice, proficiency, slots and spell values without entering them",async()=>{
    mockUseRealAttributes=true;
    api.get.mockResolvedValue({data:{edition:"2014",classes:[],subclasses:[]}});
    api.post.mockResolvedValue({data:{id:"fresh-druid"}});
    container=document.createElement("div");document.body.appendChild(container);root=createRoot(container);
    await act(async()=>root.render(<MemoryRouter initialEntries={["/crea?type=character"]}><Routes><Route path="/crea" element={<CardEditor/>}/><Route path="/carta/:id" element={<div data-testid="saved-card"/>}/></Routes></MemoryRouter>));
    const byId=id=>container.querySelector('[data-testid="'+id+'"]');
    const change=async(id,value)=>{const node=byId(id);expect(node).toBeTruthy();await act(async()=>{const proto=node.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(node,value);node.dispatchEvent(new Event(node.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
    await change("name-field","Druido nuovo");await change("attr-classe","Druido");await change("attr-livello","1");await change("attr-cos","14");await change("attr-sag","16");
    await change("starting-startingSkills-0","Arcano");await change("starting-startingSkills-1","Natura");
    expect(byId("attr-punti_ferita").placeholder).toBe("10 (automatico)");
    expect(byId("attr-bonus_competenza").placeholder).toBe("+2 (automatico)");
    await act(async()=>byId("save-btn").click());const call=api.post.mock.calls.find(([p])=>p==="/cards");expect(call[1].attributes).toMatchObject({punti_ferita:"10",pf_attuali:"10",dadi_vita:"1d8",bonus_competenza:"+2",cd_incantesimi:"13",bonus_attacco_incantesimi:"+5",slot_incantesimi:[{livello:1,totale:2,usati:0,recupero:"lungo"}]});
  });

  it("forges an actual multiclass character card from Nuovo personaggio",async()=>{
    mockUseRealAttributes=true;
    api.get.mockResolvedValue({data:{edition:"2014",classes:[],subclasses:[]}});
    api.post.mockResolvedValue({data:{id:"new-multi-card"}});
    container=document.createElement("div");document.body.appendChild(container);root=createRoot(container);
    await act(async()=>root.render(<MemoryRouter initialEntries={["/crea?type=character"]}><Routes><Route path="/crea" element={<CardEditor/>}/><Route path="/carta/:id" element={<div data-testid="saved-card"/>}/></Routes></MemoryRouter>));
    const byId=id=>container.querySelector('[data-testid="'+id+'"]');
    const change=async(id,value)=>{const node=byId(id);expect(node).toBeTruthy();await act(async()=>{const proto=node.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(node,value);node.dispatchEvent(new Event(node.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
    await change("name-field","Ladro Guerriero test");
    await act(async()=>byId("add-multiclass").click());
    await change("multi-class-1","Guerriero");
    await change("multi-level-0","3");await change("multi-level-1","2");
    await act(async()=>byId("save-btn").click());expect(api.post.mock.calls.some(([p])=>p==="/cards")).toBe(false);
    for(const [i,skill] of ["Acrobazia","Atletica","Inganno","Furtività"].entries())await change("starting-startingSkills-"+i,skill);
    await change("attr-des","16");await change("attr-cos","14");await change("attr-for","14");await change("attr-punti_ferita","40");
    await act(async()=>byId("save-btn").click());
    const call=api.post.mock.calls.find(([path])=>path==="/cards");
    expect(call).toBeTruthy();
    expect(call[1]).toMatchObject({type:"character",name:"Ladro Guerriero test",attributes:{livello:5,classe:"Ladro",livelli_classi:[{classe:"Ladro",livello:3},{classe:"Guerriero",livello:2}],dadi_vita:"3d8 + 2d10"}});
  });

  it("forges a fresh multiclass card with distinct class training selected before saving",async()=>{
    mockUseRealAttributes=true;
    api.get.mockResolvedValue({data:{edition:"2014",classes:[],subclasses:[]}});
    api.post.mockResolvedValue({data:{id:"trained-multi-card"}});
    container=document.createElement("div");document.body.appendChild(container);root=createRoot(container);
    await act(async()=>root.render(<MemoryRouter initialEntries={["/crea?type=character"]}><Routes><Route path="/crea" element={<CardEditor/>}/><Route path="/carta/:id" element={<div data-testid="saved-card"/>}/></Routes></MemoryRouter>));
    const byId=id=>container.querySelector('[data-testid="'+id+'"]');
    const change=async(node,value)=>{expect(node).toBeTruthy();await act(async()=>{const proto=node.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(node,value);node.dispatchEvent(new Event(node.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
    await change(byId("name-field"),"Ladro Bardo Ranger");await act(async()=>byId("add-multiclass").click());
    await change(byId("multi-class-1"),"Bardo");await act(async()=>byId("multi-add-class").click());await change(byId("multi-class-2"),"Ranger");
    for(const [i,skill] of ["Acrobazia","Atletica","Inganno","Furtività"].entries())await change(byId("starting-startingSkills-"+i),skill);
    await change(byId("attr-des"),"16");await change(byId("attr-sag"),"14");await change(byId("attr-car"),"14");await change(byId("attr-punti_ferita"),"30");
    await act(async()=>byId("save-btn").click());expect(api.post.mock.calls.some(([p])=>p==="/cards")).toBe(false);
    const labels=prefix=>Array.from(byId("creation-multiclass-training").querySelectorAll("label")).filter(e=>e.textContent.startsWith(prefix)).map(e=>e.querySelector("select"));
    await change(labels("Nuova competenza")[0],"Percezione");await change(labels("Nuovo strumento")[0],"Liuto");
    expect(Array.from(labels("Nuova competenza")[1].options).map(o=>o.value)).not.toContain("Percezione");
    await change(labels("Nuova competenza")[1],"Natura");await act(async()=>byId("save-btn").click());
    const call=api.post.mock.calls.find(([p])=>p==="/cards");expect(call).toBeTruthy();
    expect(call[1].attributes).toMatchObject({livello:3,competenze:["Acrobazia","Atletica","Inganno","Furtività","Percezione","Natura"],competenze_armature:["Armature leggere","Armature medie","Scudi"],competenze_armi:["Armi semplici","Balestre a mano","Spade corte","Spade lunghe","Stocchi","Armi da guerra"],strumenti:"Arnesi da scasso, Liuto",tiri_salvezza:["Destrezza","Intelligenza"]});
    expect(call[1]).not.toHaveProperty("trainingDraft");
  });

  it("requires and saves the real permanent Divine Fury choice on a new multiclass character",async()=>{
    mockUseRealAttributes=true;
    api.get.mockResolvedValue({data:{edition:"2014",classes:[],subclasses:[{name:"Cammino Dello Zelota",parent:"Barbaro",source:{edition:"2014",title:"Xanathar"}}]}});
    api.post.mockResolvedValue({data:{id:"zealot-multi-card"}});
    container=document.createElement("div");document.body.appendChild(container);root=createRoot(container);
    await act(async()=>root.render(<MemoryRouter initialEntries={["/crea?type=character"]}><Routes><Route path="/crea" element={<CardEditor/>}/><Route path="/carta/:id" element={<div data-testid="saved-card"/>}/></Routes></MemoryRouter>));
    const byId=id=>container.querySelector('[data-testid="'+id+'"]');
    const change=async(id,value)=>{const node=byId(id);expect(node).toBeTruthy();await act(async()=>{const proto=node.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(node,value);node.dispatchEvent(new Event(node.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
    await change("name-field","Ladro Zelota test");await act(async()=>byId("add-multiclass").click());await change("multi-class-1","Barbaro");await change("multi-level-1","3");await change("multi-sub-1","Cammino Dello Zelota");
    for(const [i,skill] of ["Acrobazia","Atletica","Inganno","Furtività"].entries())await change("starting-startingSkills-"+i,skill);
    await change("attr-for","16");await change("attr-des","16");await change("attr-cos","14");await change("attr-punti_ferita","45");
    expect(byId("divine-fury-choice")).toBeTruthy();await act(async()=>byId("save-btn").click());expect(api.post.mock.calls.some(([p])=>p==="/cards")).toBe(false);
    await change("divine-fury-choice","radioso");await act(async()=>byId("save-btn").click());const call=api.post.mock.calls.find(([p])=>p==="/cards");expect(call).toBeTruthy();expect(call[1].attributes).toMatchObject({furia_divina_tipo:"radioso",livelli_classi:[{classe:"Ladro",livello:1},{classe:"Barbaro",livello:3,sottoclasse:"Cammino Dello Zelota"}]});
  });

  it("shows completed manual status without redundant preload", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({
          data: {
            manuals: [{
              filename: "manuale_giocatore.pdf",
              title: "Manuale del Giocatore",
              source_language: "it",
              page_count: 320,
              requires_ocr: false,
              job: { status: "completed", percent: 100, records_imported: 42, records_updated: 3, records_flagged: 5 },
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    expect(api.get.mock.calls.some(([path])=>path==="/library/manuals")).toBe(false);
    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    await act(async () => {
      container.querySelector('[data-testid="toggle-library-diagnostics"]').click();
      await Promise.resolve();
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    expect(container.querySelector('[data-testid="preload-dashboard"]')).not.toBeNull();
    expect(container.textContent).toContain("Manuale del Giocatore");
    expect(container.textContent).toContain("COMPLETATO");
    expect(container.textContent).toContain("Avvia il precaricamento quando serve");
  });

  it("starts a Spanish manual only on explicit request", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({
          data: {
            manuals: [{
              filename: "manuale_es.pdf",
              title: "Manual Español",
              source_language: "es",
              page_count: 100,
              requires_ocr: false,
              job: null,
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    expect(api.get.mock.calls.some(([path])=>path==="/library/manuals")).toBe(false);
    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    await act(async () => {
      container.querySelector('[data-testid="toggle-library-diagnostics"]').click();
      await Promise.resolve();
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(container.querySelector('[data-testid="grant-translation-consent-manuale_es.pdf"]')).toBeNull();
    expect(container.textContent).not.toContain("CONSENSO RICHIESTO");
    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    await act(async () => {
      container.querySelector('[data-testid="start-library-preload"]').click();
      await Promise.resolve();
    });
    expect(api.post).toHaveBeenCalledWith("/library/preload");
  });

  it("shows retry button when a job has failed", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({
          data: {
            manuals: [{
              filename: "manuale_err.pdf",
              title: "Manuale Errore",
              source_language: "it",
              requires_ocr: false,
              job: {
                status: "failed",
                last_error: "ocr_pages_unavailable",
                pages_needing_ocr: [12, 13],
              },
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    expect(api.get.mock.calls.some(([path])=>path==="/library/manuals")).toBe(false);
    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    await act(async () => {
      container.querySelector('[data-testid="toggle-library-diagnostics"]').click();
      await Promise.resolve();
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(container.querySelector('[data-testid="retry-preload-manuale_err.pdf"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="missing-ocr-pages-manuale_err.pdf"]')).not.toBeNull();
    expect(container.textContent).toContain("ERRORE");
    expect(container.textContent).toContain("Pagine: 12, 13");
    expect(container.textContent).toContain("ritentare automaticamente queste pagine");

    await act(async () => {
      container.querySelector('[data-testid="retry-preload-manuale_err.pdf"]').click();
      await Promise.resolve();
    });

    expect(api.post).toHaveBeenCalledWith("/library/preload", {
      filename: "manuale_err.pdf",
      retry: true,
    });
  });

  it("explains when a manual needs its source PDF replaced instead of offering retry", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({
          data: {
            manuals: [{
              filename: "manuale_mostri.pdf",
              title: "Manuale dei Mostri",
              source_language: "it",
              requires_ocr: false,
              job: {
                status: "failed",
                last_error: "manual_source_duplicate:Manuale_del_giocatore.pdf",
              },
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    expect(api.get.mock.calls.some(([path])=>path==="/library/manuals")).toBe(false);
    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    await act(async () => {
      container.querySelector('[data-testid="toggle-library-diagnostics"]').click();
      await Promise.resolve();
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(container.textContent).toContain("non è il Manuale dei Mostri");
    expect(container.querySelector('[data-testid="retry-preload-manuale_mostri.pdf"]')).toBeNull();
  });

  it("shows translation retry countdown when translation_retry_at is set", async () => {
    const retryAt = new Date(Date.now() + 45000).toISOString(); // 45 s in the future
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({
          data: {
            manuals: [{
              filename: "manuale_rl.pdf",
              title: "Manuale Rate-Limited",
              source_language: "es",
              requires_ocr: false,
              job: {
                status: "processing",
                last_error: "translation_rate_limited",
                translation_retry_at: retryAt,
                translation_retry_attempt: 1,
                percent: 50,
                current_page: 5,
                page_count: 10,
              },
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    expect(api.get.mock.calls.some(([path])=>path==="/library/manuals")).toBe(false);
    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    await act(async () => {
      container.querySelector('[data-testid="toggle-library-diagnostics"]').click();
      await Promise.resolve();
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    const countdown = container.querySelector('[data-testid="translation-retry-countdown"]');
    expect(countdown).not.toBeNull();
    expect(countdown.textContent).toMatch(/Traduzione in ripresa/);
    expect(countdown.textContent).toContain("tentativo 1");
  });

  it("does not show translation retry countdown when translation_retry_at is absent", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({
          data: {
            manuals: [{
              filename: "manuale_ok.pdf",
              title: "Manuale OK",
              source_language: "it",
              requires_ocr: false,
              job: {
                status: "processing",
                last_error: "",
                translation_retry_at: null,
                translation_retry_attempt: 0,
                percent: 60,
                current_page: 6,
                page_count: 10,
              },
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    expect(api.get.mock.calls.some(([path])=>path==="/library/manuals")).toBe(false);
    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    await act(async () => {
      container.querySelector('[data-testid="toggle-library-diagnostics"]').click();
      await Promise.resolve();
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(container.querySelector('[data-testid="translation-retry-countdown"]')).toBeNull();
  });

  it("starts OCR only on explicit request", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({
          data: {
            manuals: [{
              filename: "scansione_es.pdf",
              title: "Manuale Scansione Spagnolo",
              source_language: "es",
              page_count: 80,
              requires_ocr: true,
              job: null,
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    expect(api.get.mock.calls.some(([path])=>path==="/library/manuals")).toBe(false);
    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    await act(async () => {
      container.querySelector('[data-testid="toggle-library-diagnostics"]').click();
      await Promise.resolve();
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    // No consent gate must block the import flow
    expect(container.querySelector('[data-testid="grant-translation-consent-scansione_es.pdf"]')).toBeNull();
    expect(container.textContent).not.toContain("CONSENSO RICHIESTO");
    // Preload starts only after the dedicated action.
    expect(api.post).not.toHaveBeenCalledWith("/library/preload");
    await act(async () => {
      container.querySelector('[data-testid="start-library-preload"]').click();
      await Promise.resolve();
    });
    expect(api.post).toHaveBeenCalledWith("/library/preload");
    // Dashboard is rendered — the user sees status immediately
    expect(container.querySelector('[data-testid="preload-dashboard"]')).not.toBeNull();
    expect(container.textContent).toContain("Manuale Scansione Spagnolo");
  });

  it("switches from the progress bar to COMPLETATO after the polling interval fires", async () => {
    jest.useFakeTimers();

    let manualsCallCount = 0;
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        manualsCallCount += 1;
        if (manualsCallCount === 1) {
          return Promise.resolve({
            data: {
              manuals: [{
                filename: "manuale_poll.pdf",
                title: "Manuale Polling",
                source_language: "it",
                page_count: 200,
                requires_ocr: false,
                job: { status: "processing", percent: 40, current_page: 80, page_count: 200 },
              }],
            },
          });
        }
        return Promise.resolve({
          data: {
            manuals: [{
              filename: "manuale_poll.pdf",
              title: "Manuale Polling",
              source_language: "it",
              page_count: 200,
              requires_ocr: false,
              job: { status: "completed", percent: 100, records_imported: 30, records_updated: 2, records_flagged: 4 },
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
    });

    expect(manualsCallCount).toBe(0);
    await act(async () => {container.querySelector('[data-testid="toggle-library-diagnostics"]').click();});
    // Flush the explicitly requested status.
    await act(async () => { await Promise.resolve(); });
    await act(async () => { await Promise.resolve(); });
    await act(async () => { await Promise.resolve(); });

    // The initial state should show the job as in-progress
    expect(container.textContent).toContain("ELABORAZIONE IN CORSO");

    // Active manual status is refreshed once per minute to limit mobile traffic.
    await act(async () => {
      jest.advanceTimersByTime(59000);
    });
    expect(manualsCallCount).toBe(1);
    expect(container.textContent).toContain("ELABORAZIONE IN CORSO");
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });

    // Flush the promise chain from the second API call
    await act(async () => { await Promise.resolve(); });
    await act(async () => { await Promise.resolve(); });
    await act(async () => { await Promise.resolve(); });

    jest.useRealTimers();

    // Dashboard now shows the completed state
    expect(container.textContent).toContain("COMPLETATO");
    expect(container.textContent).not.toContain("ELABORAZIONE IN CORSO");

    // records_imported and records_flagged counts are visible
    expect(container.textContent).toContain("30"); // records_imported
    expect(container.textContent).toContain("4");  // records_flagged
  });
});

describe("CardEditor review scope", () => {
  let container;
  let root;

  beforeEach(() => {
    jest.clearAllMocks();
    Element.prototype.scrollIntoView = jest.fn();
    api.post.mockResolvedValue({ data: {} });
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      if (path === "/library") {
        return Promise.resolve({
          data: {
            records: [{
              id: "review-1",
              name: "Classe da rivedere",
              reference_type: "class",
              source_refs: [{ filename: "manuale del giocatore.pdf", page: 12 }],
              source_language: "es",
              source_name: "Clase original",
              translation_status: "translated",
              needs_review: true,
              is_trusted: false,
            }],
          },
        });
      }
      if (path === "/library/review-1/review") {
        return Promise.resolve({
          data: {
            id: "review-1",
            name: "Classe da rivedere",
            source_language: "es",
            source_name: "Clase original",
            source_refs: [{ filename: "manuale del giocatore.pdf", page: 12, language: "es" }],
            translation_status: "translated",
            review_status: "pending",
            review_notes: "",
            needs_review: true,
            is_trusted: false,
            review_reason: "Traduzione automatica non ancora verificata da una persona.",
            original: { name: "Clase original", full_text: "Testo originale spagnolo." },
            translation: { name: "Classe da rivedere", full_text: "Testo tradotto in italiano." },
            review_history: [{
              reviewer_id: "owner-1",
              reviewer_name: "Mago",
              reviewer_email: "mago@example.com",
              reviewed_at: "2026-08-22T11:00:00+00:00",
              review_status: "needs_review",
              review_notes: "Controllare il termine tecnico.",
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
    api.patch.mockResolvedValue({
      data: {
        id: "review-1",
        name: "Classe da rivedere",
        source_language: "es",
        source_name: "Clase original",
        source_refs: [{ filename: "manuale del giocatore.pdf", page: 12, language: "es" }],
        translation_status: "translated",
        review_status: "verified",
        review_notes: "Confrontata con il manuale.",
        needs_review: false,
        is_trusted: true,
        review_history: [{
          reviewer_id: "owner-1",
          reviewer_name: "Mago",
          reviewer_email: "mago@example.com",
          reviewed_at: "2026-08-22T11:05:00+00:00",
          review_status: "verified",
          review_notes: "Confrontata con il manuale.",
        }, {
          reviewer_id: "owner-1",
          reviewer_name: "Mago",
          reviewer_email: "mago@example.com",
          reviewed_at: "2026-08-22T11:00:00+00:00",
          review_status: "needs_review",
          review_notes: "Controllare il termine tecnico.",
        }],
      },
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  it("requests only review records from the selected manual and categories", async () => {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?reviewTypes=class%2Cfeat&reviewManual=manuale%20del%20giocatore.pdf"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    expect(api.get).toHaveBeenCalledWith("/library", {
      params: {
        types: "class,feat",
        review_only: true,
        include_unverified: true,
        source_filename: "manuale del giocatore.pdf",
      },
      signal:expect.anything(),timeout:15000,
    });
    expect(container.textContent).toContain("Classe da rivedere");
  });

  it("shows privilege progression and filters it by class and level", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") return Promise.resolve({ data: { manuals: [] } });
      if (path === "/library") {
        return Promise.resolve({
          data: {
            records: [{
              id: "feature-1",
              name: "Superiorità in combattimento",
              reference_type: "class_feature",
              parent_class: "Guerriero",
              parent_subclass: "Maestro della Battaglia",
              level: "3",
              source_refs: [{ filename: "Manuale.pdf", page: 73 }],
              is_trusted: true,
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?type=feature"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    const classFilter = container.querySelector('[data-testid="reference-class-filter"]');
    const levelFilter = container.querySelector('[data-testid="reference-level-filter"]');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(classFilter, "Guerriero");
      classFilter.dispatchEvent(new Event("input", { bubbles: true }));
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(levelFilter, "3");
      levelFilter.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    expect(api.get).toHaveBeenCalledWith("/library", {
      params: {
        types: "class_feature,ability",
        parent_class: "Guerriero",
        level: "3",
      },
      signal:expect.anything(),timeout:15000,
    });
    expect(container.textContent).toContain(
      "Classe: Guerriero · Sottoclasse: Maestro della Battaglia · Livello 3",
    );
  });

  it("keeps the review scope when the card type changes", async () => {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?reviewTypes=class%2Cfeat&reviewManual=manuale%20del%20giocatore.pdf"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    const typeSelect = container.querySelector('[data-testid="type-select"]');
    expect(typeSelect).not.toBeNull();

    await act(async () => {
      typeSelect.click();
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    const libraryCalls = api.get.mock.calls.filter(([path]) => path === "/library");
    expect(libraryCalls).toHaveLength(2);
    expect(libraryCalls[1]).toEqual(["/library", {
      params: {
        types: "class,feat",
        review_only: true,
        include_unverified: true,
        source_filename: "manuale del giocatore.pdf",
      },
      signal:expect.anything(),timeout:15000,
    }]);
  });

  it("changes card category with the native touch selector", async () => {
    const previousMatchMedia = window.matchMedia;
    window.matchMedia = jest.fn(() => ({ matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn() }));
    try {
      await act(async () => {
        root.render(<MemoryRouter initialEntries={["/crea"]}><Routes><Route path="/crea" element={<CardEditor />} /></Routes></MemoryRouter>);
        await Promise.resolve();
      });
      const select = container.querySelector('[data-testid="type-select"]');
      expect(select.tagName).toBe("SELECT");
      await act(async () => {
        select.value = "monster";
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });
      expect(select.value).toBe("monster");
      await act(async () => {
        select.value = "class";
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });
      expect(select.value).toBe("class");
    } finally {
      window.matchMedia = previousMatchMedia;
    }
  });

  it("hides the retry translation button for a record with review_status verified", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      if (path === "/library") {
        return Promise.resolve({
          data: {
            records: [{
              id: "verified-1",
              name: "Classe verificata",
              reference_type: "class",
              source_refs: [{ filename: "manuale del giocatore.pdf", page: 5 }],
              source_language: "es",
              source_name: "Clase verificada",
              translation_status: "failed",
              needs_review: false,
              review_status: "verified",
              is_trusted: true,
            }],
          },
        });
      }
      if (path === "/library/verified-1/review") {
        return Promise.resolve({
          data: {
            id: "verified-1",
            name: "Classe verificata",
            source_language: "es",
            source_name: "Clase verificada",
            source_refs: [{ filename: "manuale del giocatore.pdf", page: 5, language: "es" }],
            translation_status: "failed",
            review_status: "verified",
            review_notes: "Confermata manualmente.",
            needs_review: false,
            is_trusted: true,
            review_reason: null,
            original: { name: "Clase verificada", full_text: "Testo originale." },
            translation: { name: "Classe verificata", full_text: "Testo tradotto." },
            review_history: [{
              reviewer_id: "owner-1",
              reviewer_name: "Mago",
              reviewer_email: "mago@example.com",
              reviewed_at: "2026-08-22T12:00:00+00:00",
              review_status: "verified",
              review_notes: "Confermata manualmente.",
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?reviewTypes=class&reviewManual=manuale%20del%20giocatore.pdf"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    await act(async () => {
      container.querySelector('[data-testid="source-reference-verified-1"]').click();
      await Promise.resolve();
    });

    expect(api.get).toHaveBeenCalledWith("/library/verified-1/review");
    expect(container.querySelector('[data-testid="reference-source-panel"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="retry-reference-translation-verified-1"]')).toBeNull();
  });

  it("compares a Spanish original with its translation and confirms it from review", async () => {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?reviewTypes=class&reviewManual=manuale%20del%20giocatore.pdf"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    await act(async () => {
      container.querySelector('[data-testid="source-reference-review-1"]').click();
      await Promise.resolve();
    });

    expect(api.get).toHaveBeenCalledWith("/library/review-1/review");
    expect(container.querySelector('[data-testid="reference-review-panel"]')).not.toBeNull();
    expect(container.textContent).toContain("Testo originale spagnolo.");
    expect(container.textContent).toContain("Testo tradotto in italiano.");
    expect(container.textContent).toContain("manuale del giocatore.pdf · pagina 12");
    expect(container.querySelector('[data-testid="reference-review-history"]')).not.toBeNull();
    expect(container.textContent).toContain("Controllare il termine tecnico.");

    await act(async () => {
      const correctedName = container.querySelector('[data-testid="reference-corrected-name"]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(
        correctedName,
        "Barbaro furioso",
      );
      correctedName.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await act(async () => {
      container.querySelector('[data-testid="approve-reference"]').click();
      await Promise.resolve();
    });

    expect(api.patch).toHaveBeenCalledWith("/library/review-1/review", {
      review_status: "verified",
      review_notes: "",
      corrected_name: "Barbaro furioso",
    });
    expect(container.querySelector('[data-testid="reference-review-panel"]')).toBeNull();
    expect(container.textContent).toContain("Confrontata con il manuale.");
    expect(container.textContent).toContain("2 decisioni");
  });

  it("shows Fonte verificata (not BLOCCATO) for a record with verified review_status and failed translation_status", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      if (path === "/library") {
        return Promise.resolve({
          data: {
            records: [{
              id: "verified-failed-1",
              name: "Classe Verificata Traduzione Fallita",
              reference_type: "class",
              source_refs: [{ filename: "manuale del giocatore.pdf", page: 10 }],
              source_language: "es",
              source_name: "Clase verificada",
              translation_status: "failed",
              review_status: "verified",
              needs_review: false,
              is_trusted: true,
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?reviewTypes=class&reviewManual=manuale%20del%20giocatore.pdf"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    expect(container.textContent).toContain("Classe Verificata Traduzione Fallita");
    expect(container.textContent).toContain("Fonte verificata");
    expect(container.textContent).not.toContain("BLOCCATO");

    const applyBtn = container.querySelector('[data-testid="apply-reference-verified-failed-1"]');
    expect(applyBtn).not.toBeNull();
    expect(applyBtn.disabled).toBe(false);

    const applyLabel = applyBtn.closest('[data-testid="apply-reference-verified-failed-1"]')
      ?.parentElement?.textContent;
    expect(applyLabel).not.toContain("BLOCCATO");
  });

  it("replaces a previous spell through the general library without leaving the forge", async () => {
    api.get.mockImplementation((path,config)=>{
      if(path==="/library"){
        const q=config?.params?.q||"";
        return Promise.resolve({data:{records:[{id:q.startsWith("Palla")?"fireball":"burning",name:q.startsWith("Palla")?"Palla di Fuoco":"Mani Infuocate",reference_type:"spell",is_trusted:true}]}});
      }
      return Promise.resolve({data:{}});
    });
    api.post.mockImplementation(path=>Promise.resolve({data:path.includes("/fireball/")?{name:"Palla di Fuoco",description:"Esplosione",attributes:{livello:"3",danno:"8d6"},reference_id:"fireball"}:{name:"Mani Infuocate",description:"Cono",attributes:{livello:"1",danno:"3d6"},reference_id:"burning"}}));
    await act(async()=>{root.render(<MemoryRouter initialEntries={["/crea?type=spell"]}><Routes><Route path="/crea" element={<CardEditor/>}/></Routes></MemoryRouter>);});
    const input=container.querySelector('[data-testid="reference-search"]');
    const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,"value").set;
    const search=async value=>{
      await act(async()=>{setter.call(input,value);input.dispatchEvent(new Event("input",{bubbles:true}));});
      await act(async()=>{await new Promise(resolve=>setTimeout(resolve,420));});
    };
    await search("Mani");
    await act(async()=>{container.querySelector('[data-testid="apply-reference-burning"]').click();});
    expect(container.querySelector('[data-testid="name-field"]').value).toBe("Mani Infuocate");
    await search("Palla");
    await act(async()=>{container.querySelector('[data-testid="apply-reference-fireball"]').click();});
    expect(container.querySelector('[data-testid="name-field"]').value).toBe("Palla di Fuoco");
    expect(container.querySelector('[data-testid="desc-field"]').value).toBe("Esplosione");
    expect(api.post).not.toHaveBeenCalledWith("/cards",expect.anything());
  });

  it("clicking APPLICA on a verified+failed record calls POST /library/{id}/apply and succeeds", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      if (path === "/library") {
        return Promise.resolve({
          data: {
            records: [{
              id: "verified-failed-1",
              name: "Classe Verificata Traduzione Fallita",
              reference_type: "class",
              source_refs: [{ filename: "manuale del giocatore.pdf", page: 10 }],
              source_language: "es",
              source_name: "Clase verificada",
              translation_status: "failed",
              review_status: "verified",
              needs_review: false,
              is_trusted: true,
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    api.post.mockImplementation((path) => {
      if (path === "/library/verified-failed-1/apply") {
        return Promise.resolve({
          data: {
            reference_id: "verified-failed-1",
            name: "Classe Verificata Traduzione Fallita",
            card_type: "class",
            reference_type: "class",
            attributes: {},
            description: "Descrizione della classe.",
            story: "",
            source_refs: [{ filename: "manuale del giocatore.pdf", page: 10, language: "es" }],
            rule_source: { source_kind: "library", source_id: "verified-failed-1" },
            content_language: "it",
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?reviewTypes=class&reviewManual=manuale%20del%20giocatore.pdf"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    const applyBtn = container.querySelector('[data-testid="apply-reference-verified-failed-1"]');
    expect(applyBtn).not.toBeNull();
    expect(applyBtn.disabled).toBe(false);

    await act(async () => {
      applyBtn.click();
      await Promise.resolve();
    });

    expect(api.post).toHaveBeenCalledWith("/library/verified-failed-1/apply");

    const { toast } = require("sonner");
    expect(toast.success).toHaveBeenCalledWith("Contenuto applicato dalla biblioteca privata");
  });

  it("apply button is disabled for a record with is_trusted false (needs_review)", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      if (path === "/library") {
        return Promise.resolve({
          data: {
            records: [{
              id: "untrusted-1",
              name: "Classe non verificata",
              reference_type: "class",
              source_refs: [{ filename: "manuale del giocatore.pdf", page: 3 }],
              source_language: "es",
              source_name: "Clase original",
              translation_status: "translated",
              review_status: "needs_review",
              needs_review: true,
              is_trusted: false,
              review_reason: "Traduzione automatica non ancora verificata.",
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?reviewTypes=class&reviewManual=manuale%20del%20giocatore.pdf"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    const applyBtn = container.querySelector('[data-testid="apply-reference-untrusted-1"]');
    expect(applyBtn).not.toBeNull();
    expect(applyBtn.disabled).toBe(true);
    expect(container.textContent).toContain("BLOCCATO");
    expect(container.textContent).not.toContain("APPLICA");
    expect(api.post).not.toHaveBeenCalledWith("/library/untrusted-1/apply");
  });

  it("shows 'Traduzione non disponibile' in the source panel when translation_status is failed and text is absent", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      if (path === "/library") {
        return Promise.resolve({
          data: {
            records: [{
              id: "failed-trans-1",
              name: "Classe traduzione fallita",
              reference_type: "class",
              source_refs: [{ filename: "manuale del giocatore.pdf", page: 7 }],
              source_language: "es",
              source_name: "Clase traduccion fallida",
              translation_status: "failed",
              review_status: "needs_review",
              needs_review: true,
              is_trusted: false,
            }],
          },
        });
      }
      if (path === "/library/failed-trans-1/review") {
        return Promise.resolve({
          data: {
            id: "failed-trans-1",
            name: "Classe traduzione fallita",
            source_language: "es",
            source_name: "Clase traduccion fallida",
            source_refs: [{ filename: "manuale del giocatore.pdf", page: 7, language: "es" }],
            translation_status: "failed",
            review_status: "needs_review",
            needs_review: true,
            is_trusted: false,
            review_reason: "Traduzione automatica fallita.",
            original: { name: "Clase traduccion fallida", full_text: "Testo spagnolo originale." },
            translation: null,
            full_text: null,
            review_history: [],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?reviewTypes=class&reviewManual=manuale%20del%20giocatore.pdf"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    await act(async () => {
      container.querySelector('[data-testid="source-reference-failed-trans-1"]').click();
      await Promise.resolve();
    });

    expect(api.get).toHaveBeenCalledWith("/library/failed-trans-1/review");
    expect(container.querySelector('[data-testid="reference-source-panel"]')).not.toBeNull();
    const translationArticle = container.querySelector('[data-testid="reference-translation"]');
    expect(translationArticle).not.toBeNull();
    expect(translationArticle.textContent).toContain("Traduzione non disponibile.");
  });

  it("shows translation-failed-verified-notice badge when review_status is verified and translation_status is failed", async () => {
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      if (path === "/library") {
        return Promise.resolve({
          data: {
            records: [{
              id: "verified-badge-1",
              name: "Classe Verificata Errore",
              reference_type: "class",
              source_refs: [{ filename: "manuale del giocatore.pdf", page: 2 }],
              source_language: "es",
              source_name: "Clase verificada",
              translation_status: "failed",
              translation_error: "provider_rate_limited",
              review_status: "verified",
              needs_review: false,
              is_trusted: true,
            }],
          },
        });
      }
      if (path === "/library/verified-badge-1/review") {
        return Promise.resolve({
          data: {
            id: "verified-badge-1",
            name: "Classe Verificata Errore",
            source_language: "es",
            source_name: "Clase verificada",
            source_refs: [{ filename: "manuale del giocatore.pdf", page: 2, language: "es" }],
            translation_status: "failed",
            translation_error: "provider_rate_limited",
            review_status: "verified",
            review_notes: "Verificata manualmente.",
            needs_review: false,
            is_trusted: true,
            review_reason: null,
            original: { name: "Clase verificada", full_text: "Testo spagnolo." },
            translation: { name: "Classe Verificata Errore", full_text: "Testo italiano verificato." },
            review_history: [{
              reviewer_id: "owner-1",
              reviewer_name: "Mago",
              reviewer_email: "mago@example.com",
              reviewed_at: "2026-08-22T12:00:00+00:00",
              review_status: "verified",
              review_notes: "Verificata manualmente.",
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?reviewTypes=class&reviewManual=manuale%20del%20giocatore.pdf"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    await act(async () => {
      container.querySelector('[data-testid="source-reference-verified-badge-1"]').click();
      await Promise.resolve();
    });

    expect(api.get).toHaveBeenCalledWith("/library/verified-badge-1/review");
    expect(container.querySelector('[data-testid="reference-source-panel"]')).not.toBeNull();
    const badge = container.querySelector('[data-testid="translation-failed-verified-notice"]');
    expect(badge).not.toBeNull();
    expect(badge.textContent).toContain("La traduzione automatica ha avuto un errore ma il tuo contenuto manuale è confermato.");
    // Retry translation button must NOT appear for verified records
    expect(container.querySelector('[data-testid="retry-reference-translation-verified-badge-1"]')).toBeNull();
  });
});

describe("CardEditor spell apply guard", () => {
  let container;
  let root;

  beforeEach(() => {
    jest.clearAllMocks();
    Element.prototype.scrollIntoView = jest.fn();
    api.post.mockResolvedValue({ data: {} });
    api.get.mockImplementation((path) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      return Promise.resolve({ data: {} });
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  it("disables the apply button for a spell with is_trusted: false", async () => {
    api.get.mockImplementation((path, config) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      if (path === "/library" && config?.params?.types === "spell") {
        return Promise.resolve({
          data: {
            records: [{
              id: "spell-blocked-1",
              name: "Incantesimo Bloccato",
              attributes: { livello: "3", scuola: "Evocazione" },
              source_refs: [{ filename: "manuale.pdf", page: 42 }],
              is_trusted: false,
              review_reason: "Traduzione non ancora verificata",
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?type=spell"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    const spellSearch = container.querySelector('[data-testid="spell-search"]');
    expect(spellSearch).not.toBeNull();

    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => {
      nativeInputValueSetter.call(spellSearch, "Bloccato");
      spellSearch.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    const applyBtn = container.querySelector('[data-testid="apply-spell-spell-blocked-1"]');
    expect(applyBtn).not.toBeNull();
    expect(applyBtn.disabled).toBe(true);
    expect(container.textContent).toContain("BLOCCATO");
    expect(container.textContent).toContain("Traduzione non ancora verificata");
    expect(api.post).not.toHaveBeenCalledWith("/library/spell-blocked-1/apply");
  });

  it("calls POST /library/{id}/apply when clicking the apply button for a trusted spell", async () => {
    api.get.mockImplementation((path, config) => {
      if (path === "/library/manuals") {
        return Promise.resolve({ data: { manuals: [] } });
      }
      if (path === "/library" && config?.params?.types === "spell") {
        return Promise.resolve({
          data: {
            records: [{
              id: "spell-trusted-1",
              name: "Palla di Fuoco",
              attributes: { livello: "3", scuola: "Evocazione", classi: "Mago, Stregone" },
              source_refs: [{ filename: "manuale.pdf", page: 55 }],
              is_trusted: true,
            }, {
              id: "spell-source-copy",
              name: "Palla di Fuoco (fonte storica)",
              is_trusted: false,
              review_state: "source_only",
            }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    api.post.mockImplementation((path) => {
      if (path === "/library/spell-trusted-1/apply") {
        return Promise.resolve({
          data: {
            name: "Palla di Fuoco",
            description: "Lancia una palla di fuoco.",
            story: "",
            attributes: { livello: "3", scuola: "Evocazione" },
            reference_id: "spell-trusted-1",
            rule_source: { source_kind: "spell", source_id: "spell-trusted-1" },
            source_refs: [{ filename: "manuale.pdf", page: 55, language: "it" }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/crea?type=spell"]}>
          <Routes>
            <Route path="/crea" element={<CardEditor />} />
          </Routes>
        </MemoryRouter>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    const spellSearch = container.querySelector('[data-testid="spell-search"]');
    expect(spellSearch).not.toBeNull();

    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => {
      nativeInputValueSetter.call(spellSearch, "Palla");
      spellSearch.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    const applyBtn = container.querySelector('[data-testid="apply-spell-spell-trusted-1"]');
    expect(applyBtn).not.toBeNull();
    expect(applyBtn.disabled).toBe(false);
    expect(container.querySelector('[data-testid="apply-spell-spell-source-copy"]')).toBeNull();
    expect(container.textContent).toContain("Mago, Stregone");
    expect(container.textContent).toContain("APPLICA");

    await act(async () => {
      applyBtn.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(api.post).toHaveBeenCalledWith("/library/spell-trusted-1/apply");
    expect(container.querySelector('[data-testid="spell-concentrazione-switch"]')).toBeNull();
    expect(container.querySelector('[data-testid="spell-rituale-switch"]')).toBeNull();
    expect(container.querySelector('[data-testid="spell-auto-traits"]')).not.toBeNull();

  });
});