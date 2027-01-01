import {
  CARD_CANVAS_SIZE,
  coverCrop,
  addCharacterSheetPdfPages,
  addPrintSheetCard,
  addSingleCardA4PdfPages,
  addSingleCardPdfPages,
  createCardPng,
  getCardExportLayout,
  renderCardBackCanvas,
  renderCardCanvas,
  sheetPrivilegeItems,
} from "./cardExport";
import {artworkWindowFor} from "./cardArtworkWindows";
import {artworkPlacement} from "./artworkFraming";

const abilities = {
  for: "18",
  des: "14",
  cos: "16",
  int: "12",
  sag: "10",
  car: "8",
};

const createContext = (operations, gradients) => ({
  font: "10px serif",
  fillStyle: "",
  strokeStyle: "",
  textAlign: "left",
  textBaseline: "alphabetic",
  scale: (x, y) => operations.push({ name: "scale", x, y }),
  fillRect(x, y, w, h) {
    operations.push({ name: "fillRect", x, y, w, h, fillStyle: this.fillStyle });
  },
  strokeRect: (x, y, w, h) => operations.push({ name: "strokeRect", x, y, w, h }),
  fillText: (text, x, y, maxWidth) => operations.push({
    name: "fillText", text: String(text), x, y, maxWidth,
  }),
  drawImage: (...args) => operations.push({ name: "drawImage", args }),
  measureText(text) {
    const size = Number((this.font.match(/([\d.]+)px/) || [, 10])[1]);
    return { width: String(text).length * size * 0.48 };
  },
  createLinearGradient: () => {
    const gradient = {
      stops: [],
      addColorStop(offset, color) {
        this.stops.push({ offset, color });
      },
    };
    gradients.push(gradient);
    return gradient;
  },
  createRadialGradient: () => ({
    addColorStop: jest.fn(),
  }),
  setTransform: jest.fn(),
  save: jest.fn(),
  clip: jest.fn(),
  restore: jest.fn(),
  translate: jest.fn(),
  rotate: jest.fn(),
  beginPath: jest.fn(),
  closePath: jest.fn(),
  arc: jest.fn(),
  moveTo: jest.fn(),
  lineTo: jest.fn(),
  quadraticCurveTo: jest.fn(),
  bezierCurveTo: jest.fn(),
  stroke() {
    operations.push({ name: "stroke", strokeStyle: this.strokeStyle });
  },
  fill() {
    operations.push({ name: "fill", fillStyle: this.fillStyle });
  },
});

const makeExportElement = () => {
  const artwork = { complete: true, naturalWidth: 680, naturalHeight: 952 };
  const qr = { toDataURL: () => "data:image/png;base64,qr" };
  return {
    querySelectorAll: () => [artwork],
    querySelector: (selector) => ((selector === "img" || selector === ".tf-v3-picture img") ? artwork : selector === "[data-card-qr] canvas" ? qr : null),
  };
};

describe("card export renderers", () => {
  let createElement;
  let canvases;
  let previousImage;

  beforeEach(() => {
    previousImage = global.Image;
    global.Image = class BackImageMock {
      complete = false;
      naturalWidth = 0;
      set src(value) {
        this._src = value;
        this.naturalWidth = 750;
        this.complete = true;
        this.onload?.();
      }
      get src() { return this._src; }
    };
    canvases = [];
    createElement = jest.spyOn(document, "createElement").mockImplementation((tag) => {
      if (tag !== "canvas") return { style: {} };
      const operations = [];
      const gradients = [];
      const context = createContext(operations, gradients);
      const canvas = {
        width: 0, height: 0,
        getContext: () => context,
        toDataURL: () => `data:image/png;base64,card-${canvases.length + 1}`,
        operations, gradients,
      };
      canvases.push(canvas);
      return canvas;
    });
  });

  afterEach(() => {
    createElement.mockRestore();
    global.Image = previousImage;
  });

  const written = (canvas) => canvas.operations.filter((op) => op.name === "fillText").map((op) => op.text).join(" ");

  it.each([
    ["class", "Druido", {}, "classi-hd/cls-04-druido", .26, 340*.158, 476*.101],
    ["subclass", "Circolo delle Stelle", {parent_class:"Druid"}, "classi-hd/cls-04-druido", .26, 340*.158, 476*.101],
    ["character", "Alba", {classe:"Druid"}, "classi-hd/cls-04-druido", .26, 54, 476*.09],
    ["spell", "Luce", {school:"Evocation"}, "scuole-hd/scl-06-invocazione", .255, 340*.158, 476*.101],
  ])("prints the full HD %s emblem at its original center", async (type,name,attributes,asset,ratio,cx,cy) => {
    const front = await createCardPng(makeExportElement(), {type,name,attributes});
    const draws = front.operations.filter(op => op.name === "drawImage" && op.args[0]?.src === `/emblemi/${asset}-hd.png`);
    expect(draws).toHaveLength(1);
    const [image,x,y,w,h] = draws[0].args;
    expect(draws[0].args).toHaveLength(5);
    expect(image.complete).toBe(true);
    expect(w).toBeCloseTo(340*ratio);
    expect(h).toBeCloseTo(w);
    expect(x+w/2).toBeCloseTo(cx);
    expect(y+h/2).toBeCloseTo(cy);
  });

  it("keeps both Fighter primary icons below the heading and above their value", async () => {
    const front = await createCardPng(makeExportElement(), {
      type:"class",name:"Guerriero",attributes:{abilita_primaria:"Forza o Destrezza",tiri_salvezza:"Forza, Costituzione",competenze:"Armature e scudi",dado_vita:"d10"}
    });
    const icons=front.operations.filter(op=>op.name==="drawImage" && /\/icone-caratteristiche\/(forza|destrezza)\.png$/.test(op.args[0]?.src||""));
    expect(icons).toHaveLength(2);
    const start=476*.483, end=start+476*.14;
    const value=front.operations.find(op=>op.name==="fillText"&&op.text==="Forza o Destrezza");
    expect(value).toBeDefined();
    for(const {args:[,x,y,w,h]} of icons){
      expect(y-start).toBeCloseTo(26);
      expect(w).toBeCloseTo(18);
      expect(h).toBeCloseTo(w);
      expect(value.y-(y+h)).toBeGreaterThan(8);
      expect(value.y).toBeLessThan(end-5);
    }
  });

  it("renders new monster front with its six abilities, sourced stats and actual dice formula", async () => {
    const card = {
      id: "drago", type: "monster", name: "Drago Cremisi",
      attributes: { ...abilities, classe_armatura: "18", punti_ferita: "152", velocita: "12 m", tipo_creatura: "Drago", danno: "2d10 + 6", grado_sfida: "9" },
      description: "Un guardiano antico dalle scaglie cremisi.",
    };
    const front = await renderCardCanvas(makeExportElement(), card);
    const text = written(front);
    expect(front.artworkDrawn).toBe(true);
    expect(front.width).toBe(CARD_CANVAS_SIZE.width * CARD_CANVAS_SIZE.scale);
    expect(front.height).toBe(CARD_CANVAS_SIZE.height * CARD_CANVAS_SIZE.scale);
    ["Drago Cremisi", "CA", "18", "PF", "152", "12 m", "2d10+6",
      "FOR", "DES", "COS", "INT", "SAG", "CAR"].forEach((fragment) => expect(text).toContain(fragment));
    expect(front.operations.some((entry) => entry.name === "drawImage" && entry.args.at(-2) === 340 && entry.args.at(-1) === 476)).toBe(true);
    // Preview and the printed canvas must carry both original medallions.
    const statAssets=front.operations.filter(op=>op.name==="drawImage")
      .map(op=>op.args[0]?.src)
      .filter(src=>typeof src==="string" && src.includes("/card-art/stat-"));
    expect(statAssets).toEqual(["/card-art/stat-ca-clean-v24.svg","/card-art/stat-pf-clean-v24.svg"]);
    expect(text).toContain("Un guardiano antico");
    expect(front.operations.some((op) => op.name === "fillText" && op.y > 472)).toBe(false);
    expect(text).not.toContain("MOSTRO");
    // Every recorded movement mode is preserved by the print renderer.
    expect(text).toContain("12 m");
    expect(front.operations.some(op=>op.name==="drawImage" && op.args[0]?.src==="/card-art/front-restored-v19/front-master-v17.webp")).toBe(true);
  });

  it.each(["d4","d6","d8","d10","d12","d20"])("uses the correct %s illustrated jewel in export canvas", async(die)=>{
    const card={type:"class",name:"Classe",attributes:{dado_vita:die,abilita_primaria:"Forza"}};
    const element=makeExportElement();
    element.getAttribute=name=>name==="data-front-version"?"7":null;
    const canvas=await renderCardCanvas(element,card);
    const images=canvas.operations.filter(op=>op.name==="drawImage").map(op=>op.args[0]?.src);
    expect(images).toContain(`/card-art/dadi-vita/${die}.png`);
    expect(canvas.operations.some(op=>op.name==="drawImage" && op.args[0]?.src===`/card-art/dadi-vita/${die}.png`)).toBe(true);
    // The artwork is drawn once as the entire PNG: destination x/y/w/h only.
    const dieDraw=canvas.operations.find(op=>op.name==="drawImage"&&op.args[0]?.src===`/card-art/dadi-vita/${die}.png`);
    expect(dieDraw.args).toHaveLength(5);
    expect(dieDraw.args[3]).toBeCloseTo(340*.283);
    expect(dieDraw.args[4]).toBeCloseTo(340*.283);
    // The approved image contains the inscription; export must not overprint it.
    expect(canvas.operations.some(op=>op.name==="fillText" && op.text===die && op.y>335)).toBe(false);
    expect(images).not.toContain("/card-art/class-d10-gem-v26.svg");
  });

  it("prints the approved exact master image for a live v7 card, with no separate filigree", async () => {
    const el=makeExportElement();
    el.getAttribute=(name)=>name==="data-front-version"?"7":null;
    const card={id:"dragon",type:"monster",name:"Drago Rosso Adulto",
      attributes:{tipo_creatura:"Drago",grado_sfida:"17",classe_armatura:"19",punti_ferita:"256",
        velocita:"12 m",for:"27",des:"10",cos:"25",int:"16",sag:"13",car:"21"}};
    const front=await renderCardCanvas(el,card);
    const drawings=front.operations.filter(op=>op.name==="drawImage");
    expect(drawings[0].args[0].src).toBe("/card-art/front-restored-v19/front-master-v17.webp");
    expect(drawings.map(op=>op.args[0]?.src)).not.toContain("/card-art/front-detail-repair-v8.webp");
    expect(written(front)).toContain("Drago Rosso Adulto");
    const dragonDraw=drawings.at(-1).args;
    expect(dragonDraw[0].src).toBe("/emblemi/mostri/mst-05-drago.png");
    expect(dragonDraw).toHaveLength(5); // entire image, destination rectangle only
    const [,left,top,width,height]=dragonDraw;
    expect(width).toBeCloseTo(340*.265);
    expect(height).toBeCloseTo(width);
    expect(left+width/2).toBeCloseTo(54);
    expect(top+height/2).toBeCloseTo(476*.09);

    const statDraws=drawings.filter(op=>/stat-(ca|pf)-clean-v24\.svg$/.test(op.args[0]?.src||""));
    expect(statDraws).toHaveLength(2);
    expect(statDraws[0].args.slice(-2)).toEqual([17,17]);
    expect(statDraws[1].args.slice(-2)).toEqual([17,17]);
    // Rune centers share the same baseline in the printed and preview versions.
    expect(statDraws[0].args.at(-3)).toBeCloseTo(195+19);
    expect(statDraws[1].args.at(-3)).toBeCloseTo(195+19);
    expect(statDraws[1].args.at(-4)-statDraws[0].args.at(-4)).toBeGreaterThan(90);
    expect(written(front)).toContain("17");
    expect(written(front)).not.toContain("MOSTRI");
    expect(front.width).toBe(CARD_CANVAS_SIZE.width*CARD_CANVAS_SIZE.scale);
  });

// Exactly one approved jewel and one full formula in the print renderer.
  describe("premium spells printed from source data",()=>{
  it.each([["8d6","d6"],["2d10+3","d10"],["3d8","d8"]])(
    "prints %s with the %s master and no invented damage",async(formula,die)=>{
      const element=makeExportElement();
      element.getAttribute=name=>name==="data-front-version"?"7":null;
      const front=await renderCardCanvas(element,{type:"spell",name:"Test",attributes:{danno:formula}});
      expect(front.operations.filter(op=>op.name==="drawImage").map(op=>op.args[0]?.src))
        .toContain(`/card-art/spell-dice/${die}-${["d12","d20"].includes(die)?"clean-v32":"blank-v31"}.webp`);
      expect(written(front)).toContain(formula);
      // On the approved v7 renderer the jewel and its formula share one area.
      expect(front.operations.some(op=>op.name==="drawImage" &&
        op.args.at(-4)===239 && op.args.at(-3)===342 &&
        op.args.at(-2)===78 && op.args.at(-1)===81)).toBe(true);
      expect(front.operations.some(op=>op.name==="fillRect" &&
        op.x===252 && op.y===420)).toBe(false);
    });
});

  it("renders the spell-specific front without legacy color customization or fake dice", async () => {
    const card = {
      id: "fireball", type: "spell", name: "Palla di Fuoco",
      attributes: { livello: "3", scuola: "Invocazione", tempo_lancio: "1 azione", gittata: "45 m", danno: "8d6 fuoco" },
      description: "Un'esplosione di energia ignea investe la zona.",
      appearance: { title_effect: "rainbow", front_background_start: "#ff0000" },
    };
    const front = await renderCardCanvas(makeExportElement(), card);
    const text = written(front);
    ["Palla di Fuoco", "Invocazione", "8d6", "LIV.", "Lancio", "Gittata"].forEach((value) => expect(text).toContain(value));
    expect(front.gradients.flatMap(g => g.stops.map(s => s.color))).not.toContain("#ff0000");
    expect(front.operations.some(op => op.name==="drawImage" && op.args[0]?.src==="/card-art/front-restored-v19/front-master-v17.webp")).toBe(true);
  });

  it("keeps unchanged official backs, including the silver Personaggio variant", async () => {
    const back = await renderCardBackCanvas({ type: "character", back: { variant: "silver" } });
    const op = back.operations.find((entry) => entry.name === "drawImage");
    expect(op.args[0].src).toBe("/dorsi/personaggio-argento.jpg");
    expect(back.operations.some((entry) => entry.name === "fillText")).toBe(false);
  });

  it("uses an undistorted full-card crop on a nonstandard reverse", async()=>{
    global.Image=class TallBackMock{
      complete=false;naturalWidth=750;naturalHeight=1200;
      set src(value){this._src=value;this.complete=true;this.onload?.();}
      get src(){return this._src;}
    };
    const back=await renderCardBackCanvas({type:"spell"});
    expect(back.operations.find(op=>op.name==="drawImage").args.slice(1)).toEqual([0,75,750,1050,0,0,1020,1428]);
  });
  it("fills the full Class and Monster reverse without a black surround",async()=>{
    for(const [type,expected] of [["class",[8,27,708,991.2]],["monster",[6,7,738,1033.2]]]){
      const back=await renderCardBackCanvas({type});
      const op=back.operations.find(o=>o.name==="drawImage");
      expect(op.args.slice(1,5)).toEqual(expected);
      expect(op.args.slice(5)).toEqual([0,0,1020,1428]);
      expect(back.operations.filter(o=>o.name==="drawImage")).toHaveLength(1);
    }
  });
  it("extends the blank master before drawing dynamic contents",async()=>{
    const front=await renderCardCanvas(makeExportElement(),{type:"monster",name:"Drago",attributes:{}});
    const draws=front.operations.filter(o=>o.name==="drawImage"&&o.args[0]?.src==="/card-art/front-restored-v19/front-master-v17.webp");
    expect(draws).toHaveLength(3);
    expect(draws[2].args.at(-3)+draws[2].args.at(-1)).toBeCloseTo(476);
  });

  it("shares one renderer between PNG, card PDF, duplex sheet, and A4 PDF", async () => {
    const card = { id: "person", type: "character", name: "Thalion",
      attributes: { ...abilities, classe: "Druido", livello: "5" }, back: { variant: "silver" } };
    const pdf = { addImage: jest.fn(), addPage: jest.fn(), setDrawColor:jest.fn(), setLineWidth:jest.fn(), setLineDashPattern:jest.fn(), line:jest.fn() };
    const element = makeExportElement();
    const png = await createCardPng(element, card);
    const single = await addSingleCardPdfPages(pdf, element, card);
    const sheet = await addPrintSheetCard(pdf, element, card, {x: 12,y: 18,w:63.5,h:88.9});
    const a4 = await addSingleCardA4PdfPages(pdf, element, card);
    expect(written(png)).toContain("Thalion");
    expect(written(single.front)).toContain("Thalion");
    expect(written(sheet)).toContain("Thalion");
    expect(written(a4.front)).toContain("Thalion");
    expect(single.back.operations.find(op => op.name === "drawImage").args[0].src).toBe("/dorsi/personaggio-argento.jpg");
    expect(a4.back.operations.find(op => op.name === "drawImage").args[0].src).toBe("/dorsi/personaggio-argento.jpg");
    expect(getCardExportLayout(card).abilities).toHaveLength(6);
    expect(pdf.addImage).toHaveBeenCalledWith(expect.any(String), "PNG", 12, 18, 63.5, 88.9);
    expect(pdf.addImage).toHaveBeenCalledWith(expect.any(String), "PNG", 73.25, 104.05, 63.5, 88.9);
  });

  it("keeps both advanced class levels in the PNG and all card PDF formats", async () => {
    const card = { type: "character", name: "Collaudo", attributes: {...abilities, classe: "Ladro", livello: 6,
      sottoclasse: "Furfante", regolamento: "2014", livelli_classi: [
        {classe: "Ladro", livello: 3, sottoclasse: "Furfante"},
        {classe: "Guerriero", livello: 3, sottoclasse: "Campione"},
      ]}, back: {variant: "silver"} };
    const pdf = {addImage: jest.fn(), addPage: jest.fn(), setDrawColor: jest.fn(), setLineWidth: jest.fn(), setLineDashPattern: jest.fn(), line: jest.fn()};
    const element = makeExportElement();
    const png = await createCardPng(element, card);
    const single = await addSingleCardPdfPages(pdf, element, card);
    const sheet = await addPrintSheetCard(pdf, element, card, {x: 12, y: 18, w: 63.5, h: 88.9});
    const a4 = await addSingleCardA4PdfPages(pdf, element, card);
    for (const front of [png, single.front, sheet, a4.front]) {
      expect(written(front)).toContain("Ladro 3 • Guerriero 3");
      expect(written(front)).toContain("LIV. 6");
      expect(written(front)).toContain("Furfante • Campione");
    }
    const pages = await addCharacterSheetPdfPages(pdf, card);
    expect(pages).toHaveLength(1);
    for (const text of ["Ladro 3", "Guerriero 3", "Ladro: Furfante", "Guerriero: Campione"]) {
      expect(written(pages[0])).toContain(text);
    }
  });

  it("prints the correct CD per spellcasting class on an A4 character sheet",async()=>{
    const card={type:"character",name:"Incantatore",attributes:{classe:"Druido",livello:5,sag:16,int:18,cd_incantesimi:"99",regolamento:"2014",livelli_classi:[{classe:"Druido",livello:3},{classe:"Mago",livello:2}]}};
    const pdf={addImage:jest.fn(),addPage:jest.fn()};
    const pages=await addCharacterSheetPdfPages(pdf,card);
    expect(pages).toHaveLength(1);
    expect(written(pages[0])).toContain("Druido: 14 Mago: 15");
    expect(written(pages[0])).not.toContain(" 99 ");
  });

  it("prints Ranger choices on a multiclass character sheet",async()=>{
    const card={type:"character",name:"Esploratore",attributes:{classe:"Ladro",livello:5,regolamento:"2014",livelli_classi:[{classe:"Ladro",livello:2},{classe:"Ranger",livello:3}], ranger_esplorazione_gioco:{enemies:[{type:"undead",races:[],language:""}],terrains:["forest"]}}};
    const pages=await addCharacterSheetPdfPages({addImage:jest.fn(),addPage:jest.fn()},card);
    expect(written(pages[0])).toContain("Nemico prescelto: Non morti");
    expect(written(pages[0])).toContain("Esploratore nato: Foresta");
  });

  it("fits three class levels into the approved first-page identity box",async()=>{
    const card={type:"character",name:"Tre classi",attributes:{classe:"Bardo",livello:8,regolamento:"2014",livelli_classi:[{classe:"Bardo",livello:3},{classe:"Ladro",livello:2},{classe:"Guerriero",livello:3}]}};
    const pages=await addCharacterSheetPdfPages({addImage:jest.fn(),addPage:jest.fn()},card);
    expect(pages).toHaveLength(1);
    for(const text of ["Bardo 3","Ladro 2","Guerriero 3"])expect(written(pages[0])).toContain(text);
  });

  it("keeps all thirteen class levels on the character sheet and its overflow pages", async () => {
    const names = ["Ladro", "Guerriero", "Barbaro", "Bardo", "Chierico", "Druido", "Monaco", "Paladino", "Ranger", "Stregone", "Warlock", "Mago", "Artefice"];
    const rows = names.map(classe => ({classe, livello: 1}));
    const card = { type: "character", name: "Composizione lunga", attributes: {classe: "Ladro", livello: 13,
      regolamento: "2014", livelli_classi: rows} };
    const pdf = {addImage: jest.fn(), addPage: jest.fn()};
    const pages = await addCharacterSheetPdfPages(pdf, card);
    expect(pages.length).toBeGreaterThan(1);
    const allText = pages.map(written).join(" ");
    names.forEach(name => expect(allText).toContain(`${name} 1`));
    expect(pdf.addImage).toHaveBeenCalledTimes(pages.length);
  });

  it("moves every long character-sheet list entry to additional A4 pages", async () => {
    const card = {
      id: "long-character-sheet",
      type: "character",
      name: "Personaggio con inventario esteso",
      attributes: {
        ...abilities,
        privilegi: Array.from({ length: 24 }, (_, index) => `Privilegio ${index + 1}`),
        incantesimi: Array.from({ length: 24 }, (_, index) => `Incantesimo ${index + 1}`),
        equipaggiamento: Array.from({ length: 24 }, (_, index) => `Equipaggiamento ${index + 1}`),
      },
    };
    const pdf = {
      addImage: jest.fn(),
      addPage: jest.fn(),
    };

    const pages = await addCharacterSheetPdfPages(pdf, card);
    const text = canvases
      .flatMap((canvas) => canvas.operations)
      .filter((entry) => entry.name === "fillText")
      .map((entry) => entry.text)
      .join(" ");

    expect(pages.length).toBeGreaterThan(1);
    expect(pdf.addImage).toHaveBeenCalledTimes(pages.length);
    expect(pdf.addPage).toHaveBeenCalledTimes(pages.length - 1);
    expect(text).toContain("Privilegio 24");
    expect(text).toContain("Incantesimo 24");
    expect(text).toContain("Equipaggiamento 24");
  });

  it("keeps a short character sheet on one A4 page", async () => {
    const card = {
      id: "short-character-sheet",
      type: "character",
      name: "Personaggio breve",
      attributes: { ...abilities, privilegi: ["Privilegio"], incantesimi: ["Incantesimo"], equipaggiamento: ["Equipaggiamento"] },
    };
    const pdf = {
      addImage: jest.fn(),
      addPage: jest.fn(),
    };

    const pages = await addCharacterSheetPdfPages(pdf, card);

    expect(pages).toHaveLength(1);
    expect(pdf.addPage).not.toHaveBeenCalled();
    expect(pdf.addImage).toHaveBeenCalledTimes(1);
  });


  it("prints a manually reduced artwork only once, with ambient color filling the sides", async () => {
    const artwork={complete:true,naturalWidth:600,naturalHeight:900};
    const element={querySelectorAll:()=>[artwork],querySelector:sel=>(sel==="img"||sel===".tf-v3-picture img")?artwork:null};
    const front=await renderCardCanvas(element,{type:"race",name:"Hadozee",appearance:{artwork_zoom:0}});
    expect(front.operations.filter(e=>e.name==="drawImage"&&e.args[0]===artwork)).toHaveLength(1);
    expect(front.artworkDrawn).toBe(true);
  });

  it.each(["spell","monster","class","subclass","character","feature","race","feat","item","weapon","armor","custom"])("fills the %s automatic window without bands, using the same focus as preview", async (type) => {
    const artwork = { complete: true, naturalWidth: 270, naturalHeight: 200 };
    const element = {querySelectorAll: () => [artwork], querySelector: sel => (sel === "img" || sel === ".tf-v3-picture img") ? artwork : null};
    const front = await renderCardCanvas(element, { type, name: "Tempesta", attributes: { livello: "3" } });
    const op = front.operations.find(e => e.name === "drawImage" && e.args[0] === artwork);
    expect(op.args).toHaveLength(5);
    const box=artworkWindowFor(type);
    const p=artworkPlacement(270,200,box.w*front.width,box.h*front.height,{},type);
    const expected=[box.x*front.width+p.x,box.y*front.height+p.y,p.width,p.height];
    op.args.slice(-4).forEach((v,i)=>expect(v).toBeCloseTo(expected[i]));
    expect(op.args[3]/op.args[4]).toBeCloseTo(270/200);
    expect(front.operations.filter(e=>e.name==="drawImage"&&e.args[0]===artwork)).toHaveLength(1);
    expect(front.artworkDrawn).toBe(true);
  });

  it("uses the top-biased crop for a vertical Barbarian in print",async()=>{
    const artwork={complete:true,naturalWidth:600,naturalHeight:900};
    const element={querySelectorAll:()=>[artwork],querySelector:sel=>(sel==="img"||sel===".tf-v3-picture img")?artwork:null};
    const front=await renderCardCanvas(element,{type:"class",name:"Barbaro"});
    const op=front.operations.find(e=>e.name==="drawImage"&&e.args[0]===artwork);
    const box=artworkWindowFor("class");
    const [,x,y,w,h]=op.args;
    expect(w).toBeCloseTo(box.w*front.width);
    expect(y).toBeCloseTo(box.y*front.height+(box.h*front.height-h)*.08);
    expect(y+h*.13).toBeGreaterThan(box.y*front.height);
    expect(y+h*.13).toBeLessThan((box.y+box.h)*front.height);
    expect(front.artworkDrawn).toBe(true);
  });

  it("prints auto zoom with its original focus and no uncovered margin",async()=>{
    const artwork={complete:true,naturalWidth:2100,naturalHeight:900};
    const element={querySelectorAll:()=>[artwork],querySelector:sel=>(sel==="img"||sel===".tf-v3-picture img")?artwork:null};
    const appearance={artwork_mode:"auto",artwork_zoom:135};
    const front=await renderCardCanvas(element,{type:"class",name:"Barbaro",appearance});
    const op=front.operations.find(e=>e.name==="drawImage"&&e.args[0]===artwork);
    const box=artworkWindowFor("class");
    const p=artworkPlacement(2100,900,box.w*front.width,box.h*front.height,appearance,"class");
    expect(p.background).toBe(false);
    const expected=[box.x*front.width+p.x,box.y*front.height+p.y,p.width,p.height];
    op.args.slice(-4).forEach((value,i)=>expect(value).toBeCloseTo(expected[i]));
    expect(front.artworkDrawn).toBe(true);
  });

  it("honors deliberately centered manual cover in print",async()=>{
    const artwork={complete:true,naturalWidth:600,naturalHeight:900};
    const element={querySelectorAll:()=>[artwork],querySelector:sel=>(sel==="img"||sel===".tf-v3-picture img")?artwork:null};
    const front=await renderCardCanvas(element,{type:"class",name:"Barbaro",appearance:{artwork_mode:"manual",artwork_zoom:100}});
    const op=front.operations.find(e=>e.name==="drawImage"&&e.args[0]===artwork);
    expect(op.args).toHaveLength(9);
    expect(op.args[4]).toBeLessThan(900);
  });

  it("recovers saved artwork missing from the DOM before adding a PDF page",async()=>{
    global.Image=class RecoveryImage {
      complete=false;naturalWidth=0;naturalHeight=0;
      set src(value){this._src=value;this.complete=true;this.naturalWidth=1200;this.naturalHeight=500;this.onload?.();}
      get src(){return this._src;}
    };
    const element={querySelectorAll:()=>[],querySelector:()=>null};
    const pdf={addImage:jest.fn(),setDrawColor:jest.fn(),setLineWidth:jest.fn(),setLineDashPattern:jest.fn(),line:jest.fn()};
    const canvas=await addPrintSheetCard(pdf,element,{type:"item",name:"Spada",artwork_path:"artwork/a/original.webp"},{x:0,y:0,w:63.5,h:88.9});
    expect(canvas.artworkDrawn).toBe(true);
    expect(canvas.operations.some(op=>op.name==="drawImage"&&op.args[0]?.src?.includes("/files/artwork/a/original.webp"))).toBe(true);
    expect(pdf.addImage).toHaveBeenCalledTimes(1);
  });

  it("never adds a blank saved artwork to a PDF when recovery fails",async()=>{
    global.Image=class RecoveryImage {
      complete=false;naturalWidth=0;naturalHeight=0;
      set src(value){this._src=value;this.complete=true;this.naturalWidth=value.includes("/files/")?0:750;this.naturalHeight=this.naturalWidth;this.onload?.();}
      get src(){return this._src;}
    };
    const element={querySelectorAll:()=>[],querySelector:()=>null};
    const pdf={addImage:jest.fn()};
    await expect(addPrintSheetCard(pdf,element,{type:"item",name:"Spada",artwork_path:"artwork/a/missing.webp"},{x:0,y:0,w:63.5,h:88.9})).rejects.toThrow("Artwork non disponibile: Spada");
    expect(pdf.addImage).not.toHaveBeenCalled();
  });

  it("keeps the card and export functional when an artwork fails to load", async () => {
    const artwork = { complete: true, naturalWidth: 0 };
    const element = {querySelectorAll: () => [artwork], querySelector: sel => (sel === "img" || sel === ".tf-v3-picture img") ? artwork : null};
    const front = await renderCardCanvas(element, { type: "item", name: "Spada", description: "Oggetto arcano." });
    expect(front.artworkDrawn).toBe(false);
    expect(front.operations.some(op => op.name === "drawImage" && op.args[0]?.src === "/card-art/front-restored-v19/front-master-v17.webp")).toBe(true);
    expect(written(front)).toContain("Spada");
  });
 it("prints the permanent Divine Fury choice on the existing character sheet without altering the approved layout",async()=>{
  const card={type:"character",name:"Zelota Ladro",attributes:{classe:"Barbaro",sottoclasse:"Cammino Dello Zelota",livello:5,regolamento:"2014",furia_divina_tipo:"necrotico",livelli_classi:[{classe:"Barbaro",livello:3,sottoclasse:"Cammino Dello Zelota"},{classe:"Ladro",livello:2}]}};
  const pages=await addCharacterSheetPdfPages({addImage:jest.fn(),addPage:jest.fn()},card),txt=pages.map(written).join(" ");expect(txt).toContain("Furia Divina: danni necrotici");expect(txt).toContain("Barbaro 3");expect(txt).toContain("Ladro 2");
 });
 it("prints acquired weapon, armor, skills, saves and instruments without changing the existing grid",async()=>{
  const card={type:"character",name:"Bardo Guerriero",attributes:{classe:"Bardo",livello:5,regolamento:"2014",livelli_classi:[{classe:"Bardo",livello:3},{classe:"Guerriero",livello:2}],competenze:["Percezione","Arcano","Natura"],tiri_salvezza:["Carisma","Destrezza"],competenze_armature:["Armature leggere","Armature medie","Scudi"],competenza_armature:"Armature leggere",competenze_armi:["Armi semplici","Armi da guerra"],strumenti:"Liuto, Flauto",maestria_abilita:["arcano"]}};
  const pages=await addCharacterSheetPdfPages({addImage:jest.fn(),addPage:jest.fn()},card),txt=pages.map(written).join(" ");
  for(const name of ["Percezione","Arcano","Natura","Carisma","Destrezza","Armature medie","Scudi","Armi semplici","Armi da guerra","Liuto","Flauto"])expect(txt).toContain(name);
 });
test("renders automatic CD and unlocked privileges on the actual A4 canvas, even when saved fields were empty",async()=>{
 const attrs={...abilities,classe:"Ladro",livello:9,regolamento:"2014",razza:"Mezzelfo",int:18,livelli_classi:[{classe:"Ladro",livello:3,sottoclasse:""},{classe:"Mago",livello:6,sottoclasse:"Cantore della Lama"}],talenti:["Robusto"]};
 const pages=await addCharacterSheetPdfPages({addImage:jest.fn(),addPage:jest.fn()},{type:"character",name:"Collaudo",attributes:attrs});const all=pages.map(written).flat().join(" ");
 for(const name of ["16","Recupero Arcano","Canto della Lama","Talento: Robusto"])expect(all).toContain(name);
 expect(attrs.cd_incantesimi).toBeUndefined();
});

test('A4 uses only exact unlocked class and subclass progression, not unselected options or other versions',async()=>{
 const attrs={...abilities,classe:"Ladro",livello:9,regolamento:"2014",razza:"Mezzelfo",sottoclasse:"",livelli_classi:[{classe:"Ladro",livello:3,sottoclasse:""},{classe:"Mago",livello:6,sottoclasse:"Cantore della Lama"}],privilegi:["Attacco Furtivo"],slot_incantesimi:[{livello:2,totale:2,usati:1,recupero:"breve"},{livello:2,totale:3,usati:1,recupero:"lungo"}]};
 const src={edition:"2014",title:"Manuale",page:100};
 const catalog={edition:"2014",classes:[{name:"Ladro",source:src,progression:[{level:1,label:"Maestria, Attacco Furtivo, Gergo Ladresco"},{level:5,label:"Schivata Prodigiosa"}]}],subclasses:[{name:"Cantore della Lama",parent:"Mago",source:src,progression:[{level:6,label:"Attacco Extra (Cantore della Lama)"},{level:10,label:"Canto della Difesa"}]},{name:"Canto della Lama",parent:"Mago",source:src,progression:[{level:6,label:"Attacco Extra revisionato"}]}],featureInventory:[{name:"Opzione non scelta",parent:"Ladro",level:1,source:src}]};
 const items=sheetPrivilegeItems(attrs,[],catalog);expect(items).toEqual(expect.arrayContaining(["Gergo Ladresco","Attacco Extra (Cantore della Lama)"]));expect(items.filter(s=>s==="Attacco Furtivo")).toHaveLength(1);
 for(const missing of ["Schivata Prodigiosa","Canto della Difesa","Attacco Extra revisionato","Opzione non scelta"])expect(items).not.toContain(missing);
 const pages=await addCharacterSheetPdfPages({addImage:jest.fn(),addPage:jest.fn()},{type:"character",name:"Collaudo",attributes:attrs},catalog),txt=pages.map(written).join(" ");expect(txt).toContain("Attacco Extra");expect(txt).toContain("(Patto)");expect(txt).toContain("L2: 2/3");expect(txt).toContain("Manuale · p. 100");
});

test("the approved A4 stat grid prints effective class movement rather than the stored racial base",async()=>{
 const attrs={classe:"Monaco",livello:11,regolamento:"2014",velocita:"9 m",velocita_base_gioco:{version:1,origin:"entered"},des:16,sag:16,cos:14,livelli_classi:[{classe:"Monaco",livello:6},{classe:"Barbaro",livello:5}]};
 const pages=await addCharacterSheetPdfPages({addImage:jest.fn(),addPage:jest.fn()},{type:"character",name:"Monaco Barbaro",attributes:attrs});
 expect(pages.map(written).join(" ")).toContain("VELOCITÀ: 16,5 m");expect(attrs.velocita).toBe("9 m");
});


});


 test("spell artwork cover preserves aspect ratio",()=>{
 const crop=coverCrop(600,900,900,400);
 expect(crop.sw).toBeCloseTo(600);expect(crop.sh).toBeCloseTo(400/1.5);
 expect(crop.sy).toBeCloseTo((900-crop.sh)/2);expect(crop.sw/crop.sh).toBeCloseTo(900/400);
 expect(coverCrop(0,900,900,400)).toBeNull();
 });


test("A4 sheet lists unlocked multiclass features and chosen talents without duplicating manual privileges",()=>{
 const attrs={...abilities,classe:"Ladro",livello:9,regolamento:"2014",razza:"Mezzelfo",sottoclasse:"",livelli_classi:[{classe:"Ladro",livello:3,sottoclasse:""},{classe:"Mago",livello:6,sottoclasse:"Cantore della Lama"}],privilegi:["Attacco Furtivo"],talenti:["Robusto"]};
 const items=sheetPrivilegeItems(attrs);expect(items.filter(x=>x==="Attacco Furtivo")).toHaveLength(1);
 expect(items).toEqual(expect.arrayContaining(["Attacco Furtivo","Recupero Arcano","Canto della Lama","Talento: Robusto"]));
 expect(items).not.toContain("Schivata Prodigiosa");
 expect(sheetPrivilegeItems({...attrs,regolamento:"2024",privilegi:["Privilegio manuale"]})).toEqual(["Privilegio manuale","Talento: Robusto"]);
});
